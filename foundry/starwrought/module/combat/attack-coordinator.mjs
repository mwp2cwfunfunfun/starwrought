/**
 * The attack coordinator (0.5.0 brief, "Coordination"): the one client that runs a declared Blow
 * from declaration to resolution, and the protocol every other client talks to it with. Since
 * 0.12.0 the wire itself is attack-socket.mjs (delivery, correlation, timeout) and what an attack
 * is comes from attack-source.mjs; this file is how the table agrees: election, the phases, the
 * private commitments, the reveal and the resolution.
 *
 * The table's steps (PHB v4.10, The Exchange, as the brief words them):
 *  1. The attacker declares a Maneuver at one or more targets; once declared it is locked.
 *  2. Every defender commits, in private, a Defense (Evade or Guard) and an answer built on it:
 *     nothing, a Reaction they own, or a Posture ⓿↺ with the Zone it Exposes.
 *  3. When every defender has committed, every commitment reveals at once.
 *  4. The players roll: a player-controlled attacker once, read against every Threshold; a
 *     player-controlled defender of an adversary's Blow against the adversary's Attack Threshold.
 *  5. Each pairing resolves to Miss, Graze, Hit or Critical Hit with today's full card.
 *
 * Three rules shape this file:
 *  - One writer. The coordinator is `game.users.activeGM` when a GM is connected, otherwise the
 *    attacker's user. Every mutation is a socket request to it; it alone validates, changes the
 *    phase, bumps the revision, writes the card and broadcasts the new state. A client that is the
 *    coordinator calls the handler directly.
 *  - Privacy is memory, not whispers. A commitment before the reveal exists in exactly two places:
 *    this client's memory (mirrored to the client-scope setting `attackPrivate` so a reload
 *    restores it) and the committing user's own prompt. It reaches no flag, document or message
 *    until the reveal. The public state (brief, "Data shapes") lives in the card's flags.
 *  - Thresholds are never trusted from a client. A client submits semantic choices; the
 *    coordinator computes every Threshold from actor data when it resolves, and strips an
 *    adversary's number from everything players receive.
 */

import * as SW from "../config.mjs";
import { AttackWorkflow, ACTIONS, TERMINAL_PHASES } from "./attack-workflow.mjs";
import { renderAttackCard, updateAttackCard, mayControl } from "./attack-card.mjs";
import { SwCheck } from "../dice/check.mjs";
import { isLegalAnswer, refusedDefense, postureName, postureBonus, postureZone, postureRule, answerItem } from "../helpers/answers.mjs";
// The traits of the Strike or the Cast row, for what a declaration is paid at (0.53.0).
import { nativeTraitsNow } from "../helpers/content.mjs";
import { gapBetween } from "../canvas/geometry.mjs";
// COVER (0.47.0; walls since 0.48.0): what the system finds between two creatures, one finder for
// an attack and for hiding.
import { coverSourcesBetween, actingReveals, viewing } from "../canvas/perception.mjs";
// AWARENESS (0.48.0): who the attacker is unseen by as the attack is declared, and what the
// attack reveals once it has resolved.
import { isUnseen } from "./awareness-rules.mjs";
import { stateBetween, creatureInSquare } from "../helpers/awareness.mjs";
import { requestAwareness, hasAwarenessWriter } from "../documents/awareness.mjs";
import { postAwarenessCard } from "../documents/cards/awareness.mjs";
// 0.47.0: cover. The arithmetic is cover-rules.mjs's; the grades a Condition adds are read by
// rules/cover.mjs (`coverStepOf`).
import { coverRecord, coverOnCard, coverMayApply, isCoverRecord, readCoverPayload, gradeOf, coverZones } from "./cover-rules.mjs";
import { coverStepOf } from "../rules/cover.mjs";
import { AttackSocket, SOCKET } from "./attack-socket.mjs";
import { resolveSource, maneuverFrom, costOf, meleeAnswers, attackThreshold, describe, resolveArgs, rollBlind } from "./attack-source.mjs";
import { threatContext, writeRuleMarks, sceneContextFor, encounterContext } from "../rules/scene.mjs";
import { ruleModifiers, conditionModifiers } from "../rules/engine.mjs";
// 0.35.0: a defender immune to a trait the attack carries (a Condition's `IMMUNE: TRAIT(...)`).
import { immunityRecord } from "../rules/prevent.mjs";
// 0.47.0: an Effect that lasts `UNTIL: attack` ends once an attack's dice are in.
import { endEventWindows } from "../rules/effects-state.mjs";
// What an attack does to the Binds around it (0.27.0), pure.
import { attackBindPlan } from "./bind-rules.mjs";
// 0.52.0 (the review): a part's Strike cancelled before any die gives its part back.
import { withPartBack } from "../rules/parts.mjs";
import { writeParts } from "../documents/parts.mjs";

/** The socket channel, defined by the transport (attack-socket.mjs) and re-exported for callers. */
export { SOCKET };

/** The custom hook every client fires after a state broadcast; the prompt listens. */
export const HOOK = "starwrought.attack";

/** How long a card update waits for the matching socket broadcast before it stands in for it. */
const SYNC_GRACE = 1500;

/** Rejection reasons on the wire, and the string the requester shows for each. */
const REASONS = Object.freeze({
  stale: "STARWROUGHT.Attack.stale",
  notYours: "STARWROUGHT.Attack.notYours",
  noCoordinator: "STARWROUGHT.Attack.noCoordinator",
  missing: "STARWROUGHT.Attack.missing",
  wrongPhase: "STARWROUGHT.Attack.wrongPhase",
  illegal: "STARWROUGHT.Attack.illegalAnswer",
  gmOnly: "STARWROUGHT.Attack.gmOnly",
  // 0.47.0: the GM's cover, pressed for a defender whose die is already in.
  coverLate: "STARWROUGHT.Cover.tooLate",
  coverGm: "STARWROUGHT.Cover.gmOnly",
  meleeOnly: "STARWROUGHT.Prompt.meleeOnly",
  noTargets: "STARWROUGHT.Attack.noTargets",
  alreadyDeclared: "STARWROUGHT.Attack.alreadyDeclared",
  noActor: "STARWROUGHT.Notify.noActor",
  noWeapon: "STARWROUGHT.Notify.noWeapon",
  noSpell: "STARWROUGHT.Cast.notASpell",
  npcCast: "STARWROUGHT.Cast.npc",
  illegalDefense: "STARWROUGHT.Attack.illegalDefense",
  unusableDefense: "STARWROUGHT.Attack.unusableDefense",
  basicOnly: "STARWROUGHT.Reaction.basicOnly",
  // 0.48.0: a Reaction or a Posture against an attacker the defender cannot see.
  unaware: "STARWROUGHT.Attack.unawareRefused",
  badRoll: "STARWROUGHT.Attack.badRoll",
  timeout: "STARWROUGHT.Attack.timeout",
  error: "STARWROUGHT.Attack.failed"
});

/* -------------------------------------------- */
/*  Small helpers                               */
/* -------------------------------------------- */

const localize = key => game.i18n.localize(key);
const format = (key, data) => game.i18n.format(key, data);

/** The Actor behind a uuid that names an Actor or a Token (the system's convention everywhere). */
function resolveActor(uuid) {
  if (!uuid) return null;
  let doc = null;
  try { doc = fromUuidSync(uuid); } catch { return null; }
  if (!doc) return null;
  if (doc.documentName === "Actor") return doc;
  return doc.actor ?? null;
}

/** The TokenDocument behind a Token uuid, or an Actor's first token on the scene. */
function resolveTokenDoc(uuid) {
  if (!uuid) return null;
  let doc = null;
  try { doc = fromUuidSync(uuid); } catch { return null; }
  if (!doc) return null;
  if (doc.documentName === "Token") return doc;
  if (doc.documentName === "Actor") return doc.getActiveTokens(false, true)[0] ?? null;
  return null;
}

/** A setting that may not be registered yet, read without throwing. */
function setting(key, fallback) {
  try { return game.settings.get(SW.SYSTEM_ID, key); } catch { return fallback; }
}

/** The non-GM users who own an actor: the players whose decision it is. */
function controllersOf(actor) {
  return game.users.filter(u => !u.isGM && actor.testUserPermission(u, "OWNER")).map(u => u.id);
}

/**
 * An actor as the workflow records it. `isPlayer` is `announcesSpends` (a character, or anything
 * a player owns), the brief's definition of player-controlled.
 */
function snapshot(actor, tokenDoc) {
  return {
    actorUuid: actor.uuid,
    tokenUuid: tokenDoc?.uuid ?? "",
    // The token's name, not the actor's: the token name is the one the GM chose to show.
    name: tokenDoc?.name ?? actor.name,
    isPlayer: !!actor.announcesSpends,
    controllerUserIds: controllersOf(actor)
  };
}

/** The Posture a client committed, in the shape the record keeps, or null. */
function normalizePosture(posture) {
  if (!posture || (typeof posture !== "object") || !posture.talentId) return null;
  return { talentId: String(posture.talentId), zone: posture.zone ? String(posture.zone) : null };
}

/** The roll a client submitted, checked for the pieces resolution needs, or null. */
function normalizeRollData(rollData) {
  if (!rollData || (typeof rollData !== "object")) return null;
  if (!rollData.roll || (typeof rollData.roll !== "object")) return null;
  const total = Number(rollData.total ?? rollData.roll.total);
  if (!Number.isFinite(total)) return null;
  const natural = Number.isFinite(Number(rollData.natural)) ? Number(rollData.natural) : null;
  return {
    roll: rollData.roll,
    total,
    natural,
    formula: String(rollData.formula ?? rollData.roll.formula ?? ""),
    modifiers: Array.isArray(rollData.modifiers) ? rollData.modifiers : []
  };
}

/* -------------------------------------------- */
/*  The coordinator                             */
/* -------------------------------------------- */

export class AttackCoordinator {
  /** The state model, for callers that reach this class through `game.starwrought.attacks`. */
  static Workflow = AttackWorkflow;

  /** Live workflows by id: the full record on the coordinator, the latest public state elsewhere. */
  static #workflows = new Map();

  /** Coordinator only: commitments before the reveal, by workflow id then target id. */
  static #private = new Map();

  /** Coordinator only, memory only: the revision at which the current phase (or a reset) began. */
  static #meta = new Map();

  /** Posture Exposures this client has applied, keyed on workflow, target and reveal revision. */
  static #applied = new Set();

  /** Deferred catch-ups from card updates, by workflow id (see #syncFromMessage). */
  static #syncTimers = new Map();

  /**
   * Coordinator only: the resolution loop in flight per workflow, so a second caller (two rolls
   * landing within one card write of each other, or an adoption mid-resolution) joins it instead
   * of starting another and posting every pairing twice (review, 2026-10-01).
   */
  static #resolving = new Map();

  static #registered = false;

  /* -------------------------------------------- */
  /*  Registration and recovery                   */
  /* -------------------------------------------- */

  /**
   * Hook up everything but the socket, which starwrought.mjs registers at `ready` with
   * `game.socket.on("system.starwrought", AttackCoordinator.onSocket)`.
   */
  static register() {
    if (AttackCoordinator.#registered) return;
    AttackCoordinator.#registered = true;
    Hooks.on("userConnected", (user, connected) => AttackCoordinator.onUserConnected(user, connected));
    // A client that missed a broadcast (reconnecting, say) still receives the card's document
    // update; the flags are the persisted public state, so they refresh the local copy.
    Hooks.on("createChatMessage", message => AttackCoordinator.#syncFromMessage(message));
    Hooks.on("updateChatMessage", message => AttackCoordinator.#syncFromMessage(message));
    // An unfinished attack ends with its card and with its Combat (0.23.0, ruling 237; Mike: "the
    // Exchange window sometimes shows old attacks/defenses in it"). Through 0.22.0 neither was
    // heard, so an attack whose card or encounter was gone stayed in every window for the session
    // and came back at every reload.
    Hooks.on("deleteChatMessage", message => AttackCoordinator.#onCardDeleted(message));
    Hooks.on("deleteCombat", combat => AttackCoordinator.#onCombatDeleted(combat));
  }

  /**
   * At `ready`: rebuild the live workflows from the chat log (every message whose
   * `flags.starwrought.attackWorkflow.phase` is not complete or cancelled), restore this client's
   * private commitments from the `attackPrivate` setting, take up whatever this client should be
   * coordinating, and tell this client's prompt what is outstanding.
   *
   * Since 0.23.0 an unfinished attack is resumed only while it is not expired
   * (`AttackWorkflow.expired`, rulings 237 and 238): declared in a Combat that still exists, or,
   * with no Combat, coordinated right now by another connected user. Through 0.22.0 every
   * unfinished card came back, however old ("it is always there. like if i load my world now, they
   * will still be there"). An expired card is never loaded here; the client the election names
   * for it writes "cancelled" onto the card, once, so every other client's log agrees. That is
   * also the one-time cleaning of the cards left by earlier versions, which name no Combat.
   */
  static async rebuild() {
    AttackCoordinator.#workflows.clear();
    AttackCoordinator.#meta.clear();
    AttackCoordinator.#private.clear();
    const stored = setting("attackPrivate", {}) ?? {};
    const expired = [];

    for (const message of game.messages) {
      const flags = message.flags?.[SW.SYSTEM_ID]?.attackWorkflow;
      if (!flags?.id || TERMINAL_PHASES.includes(flags.phase)) continue;
      // A card is believed only from a hand that could have written it (review, 2026-10-01).
      if (!AttackCoordinator.#trustedCard(message, flags)) continue;
      if (AttackWorkflow.expired(flags, AttackCoordinator.#factsFor(flags))) {
        expired.push(message);
        continue;
      }
      const record = foundry.utils.deepClone(flags);
      record.messageId ||= message.id;
      record.log = Array.isArray(record.log) ? record.log : [];
      AttackCoordinator.#workflows.set(record.id, record);
      // Strict until the next change: nothing is known about what moved before the reload.
      AttackCoordinator.#meta.set(record.id, { phaseRevision: record.revision ?? 0 });
      if (stored[record.id] && (typeof stored[record.id] === "object")) {
        AttackCoordinator.#private.set(record.id, foundry.utils.deepClone(stored[record.id]));
      }
    }
    // Commitments for workflows that have finished are of no use to anyone.
    await AttackCoordinator.#savePrivate();

    for (const workflow of [...AttackCoordinator.#workflows.values()]) {
      try {
        await AttackCoordinator.#takeUp(workflow);
      } catch (err) {
        console.error(`STARWROUGHT | attack workflow ${workflow.id} could not be resumed`, err);
      }
    }
    for (const workflow of AttackCoordinator.#workflows.values()) {
      Hooks.callAll(HOOK, { type: "prompt", workflow: AttackCoordinator.get(workflow.id) });
    }

    // The expired cards, written last so nothing above waits on them. One writer each: the user
    // the election names for the card. A card nobody connected may write is left as it is, unloaded,
    // for the next load of a client that can.
    for (const message of expired) {
      const flags = message.flags?.[SW.SYSTEM_ID]?.attackWorkflow;
      if (AttackCoordinator.coordinatorFor(flags) !== game.user.id) continue;
      await AttackCoordinator.#expireCard(message, "STARWROUGHT.Attack.expired");
    }
  }

  /**
   * The running Combat an attacker is a fighter in, by id, or "": the one this client views when
   * the attacker is in it, else any started Combat that holds the attacker. Asked by membership and
   * not through `actor.inEncounter`, which reads the VIEWED Combat alone: the coordinator is often
   * the GM's client, and a GM looking at another scene must not stamp a fighter's attack as
   * belonging to no encounter.
   * @param {Actor} attacker
   * @returns {string}
   */
  static #combatOf(attacker) {
    const holds = combat => !!combat?.started && combat.combatants.some(c => c.actor?.id === attacker?.id);
    if (holds(game.combat)) return game.combat.id;
    return game.combats?.find(holds)?.id ?? "";
  }

  /**
   * The same answer for a caller outside the coordinator (0.29.0): is this actor a fighter in a
   * running Combat, by membership? A Strike with no target asks it on the attacker's own client
   * before it uses a shot, so that the two doors to "does this Strike use a shot" (this one, and
   * the declaration's `resolveSource`) read one rule.
   * @param {Actor} actor
   * @returns {string}  The Combat's id, or "".
   */
  static encounterOf(actor) {
    return AttackCoordinator.#combatOf(actor);
  }

  /* -------------------------------------------- */
  /*  Shots (0.29.0)                              */
  /* -------------------------------------------- */

  /**
   * The shot writes in flight, by weapon uuid: the tail of each weapon's chain.
   * @type {Map<string, Promise<boolean>>}
   */
  static #shotQueue = new Map();

  /**
   * THE COORDINATOR IS THE ONE WRITER OF A DECLARED STRIKE'S SHOT (0.29.0; the review's finding).
   * The first build had the attacker's client take the shot after the declaration's reply and the
   * coordinator give it back from its own copy of the count: two clients writing absolute numbers,
   * so a second declaration that replaced the first before the first's write had landed gave
   * nothing back and then took a second shot. Now the take and the give-back are both written
   * here, on the client that holds the record, one after another for a weapon (a chain for each),
   * each reading the count as it stands when its turn comes. A take is queued in the same
   * synchronous stretch that registers the record, so a cancellation of that record, which must
   * find it registered, is always queued behind it.
   * @param {Item} weapon   The attacker's weapon.
   * @param {number} delta  -1 to take a shot, +1 to give one back.
   * @returns {Promise<boolean>}  Whether the count moved.
   */
  static #queueShot(weapon, delta) {
    const key = weapon?.uuid;
    if (!key) return Promise.resolve(false);
    const run = async () => {
      try {
        if (!weapon.isOwner || !weapon.system?.takesAmmunition) return false;
        const magazine = Number(weapon.system.magazine) || 0;
        const shots = Number(weapon.system.shots) || 0;
        const next = Math.max(0, Math.min(magazine, shots + delta));
        if (next === shots) return false;
        // swAnnounced: the attack's own cards are the record; the audit speaks only of a count
        // corrected by hand.
        await weapon.update({ "system.loaded": next }, { swAnnounced: true });
        return true;
      } catch (error) {
        console.error("STARWROUGHT | a shot could not be written:", error);
        return false;
      }
    };
    const tail = (AttackCoordinator.#shotQueue.get(key) ?? Promise.resolve(false)).then(run, run);
    AttackCoordinator.#shotQueue.set(key, tail);
    tail.then(() => { if (AttackCoordinator.#shotQueue.get(key) === tail) AttackCoordinator.#shotQueue.delete(key); });
    return tail;
  }

  /**
   * What `AttackWorkflow.expired` needs to know about this table, for a record or a card's flags:
   * whether the Combat it names still exists, and whether another connected user is its stored
   * coordinator (so the attack is live in that user's session, whatever this client remembers).
   * @param {object} record
   * @returns {{combatExists: boolean, heldElsewhere: boolean}}
   */
  static #factsFor(record) {
    const holder = record?.coordinatorUserId ? game.users.get(record.coordinatorUserId) : null;
    return {
      combatExists: !!record?.combatId && !!game.combats?.get(record.combatId),
      heldElsewhere: !!holder?.active && (holder.id !== game.user.id)
    };
  }

  /**
   * Write "cancelled" straight onto an unfinished card this client holds no record for (an expired
   * one at load), the way `noteReroll` writes a finished one: the flags are read again first, so a
   * card another client closed a moment ago is left alone and two writers are harmless. Nothing is
   * refunded (ruling 237): the round its actions were paid in is gone.
   * @param {ChatMessage} message
   * @param {string} logKey  The line the card's log gets.
   */
  static async #expireCard(message, logKey) {
    const doc = game.messages.get(message?.id);
    const flags = doc?.flags?.[SW.SYSTEM_ID]?.attackWorkflow;
    if (!flags?.id || TERMINAL_PHASES.includes(flags.phase)) return;
    if (!(doc.isAuthor || game.user.isGM)) return;
    const next = foundry.utils.deepClone(flags);
    next.phase = "cancelled";
    next.revision = (next.revision ?? 0) + 1;
    next.log = [...(Array.isArray(next.log) ? next.log : []), localize(logKey)];
    next.messageId = doc.id;
    try {
      await updateAttackCard(next);
    } catch (err) {
      console.error(`STARWROUGHT | attack workflow ${flags.id}: the expired card could not be closed`, err);
    }
  }

  /**
   * An attack's chat card was deleted (one card, or Clear Chat Log): the attack is over on every
   * client (ruling 237). The record is marked cancelled in memory first, so a resolution loop in
   * flight stops at its next look, a catch-up waiting on the card's last update is dropped, and
   * `#persist` writes no card back (it never re-creates one a workflow has already had). Nothing
   * is refunded and nothing is said: deleting the card is the GM tidying up.
   */
  static #onCardDeleted(message) {
    const id = message?.flags?.[SW.SYSTEM_ID]?.attackWorkflow?.id;
    if (!id) return;
    const timer = AttackCoordinator.#syncTimers.get(id);
    if (timer) {
      clearTimeout(timer);
      AttackCoordinator.#syncTimers.delete(id);
    }
    const workflow = AttackCoordinator.#workflows.get(id);
    if (!workflow || (workflow.messageId && (workflow.messageId !== message.id))) return;
    AttackCoordinator.#drop(workflow);
  }

  /**
   * A Combat was deleted: its unfinished attacks are cancelled (ruling 237). The coordinator of
   * each writes the card, with no refund (the pool it would return to is gone with the encounter),
   * and every other client learns it from the card as it learns everything. An attack nobody
   * connected can write for is dropped here and expired at the next load of a client that can.
   */
  static async #onCombatDeleted(combat) {
    for (const workflow of [...AttackCoordinator.#workflows.values()]) {
      if (TERMINAL_PHASES.includes(workflow.phase) || !workflow.combatId || (workflow.combatId !== combat?.id)) continue;
      const elected = AttackCoordinator.coordinatorFor(workflow);
      if (elected === game.user.id) {
        try {
          await AttackCoordinator.#cancel(workflow, "STARWROUGHT.Attack.encounterEnded", { refund: false });
        } catch (err) {
          console.error(`STARWROUGHT | attack workflow ${workflow.id} could not be closed with its encounter`, err);
        }
      } else if (!elected) {
        AttackCoordinator.#drop(workflow);
      }
    }
  }

  /**
   * Take an attack out of this client's memory without writing its card, and tell the window: the
   * card is gone, or nobody connected may write it.
   */
  static #drop(workflow) {
    const pub = AttackCoordinator.get(workflow.id);
    workflow.phase = "cancelled";
    AttackCoordinator.#forget(workflow.id);
    Hooks.callAll(HOOK, { type: "cancelled", workflow: pub ? { ...pub, phase: "cancelled" } : null });
  }

  /**
   * A user came or went. A workflow whose coordinator has gone is taken up by whoever the
   * election now names, if that is this client; everyone else re-evaluates their prompts (the
   * `noCoordinator` line comes and goes with the GM).
   */
  static async onUserConnected(user, connected) {
    for (const workflow of [...AttackCoordinator.#workflows.values()]) {
      if (TERMINAL_PHASES.includes(workflow.phase)) continue;
      const elected = AttackCoordinator.coordinatorFor(workflow);
      if ((elected === game.user.id) && (workflow.coordinatorUserId !== game.user.id)) {
        try {
          await AttackCoordinator.#takeUp(workflow);
        } catch (err) {
          console.error(`STARWROUGHT | attack workflow ${workflow.id} could not be taken up`, err);
        }
      } else if (user.isGM && (elected === game.user.id) && (workflow.phase === "defending")
        && AttackWorkflow.waitingForGm(workflow, { gmActive: false }).length) {
        // A GM came or went while this client coordinates a Blow with an adversary still to
        // answer (0.12.0, ruling 162): nothing answers in its place. The card is written again so
        // its "waiting for a GM" line is true, and the prompt goes out so a GM who just connected
        // is asked at once.
        try {
          AttackCoordinator.#bump(workflow);
          await AttackCoordinator.#persist(workflow);
          await AttackCoordinator.#broadcast(workflow, "prompt");
        } catch (err) {
          console.error(`STARWROUGHT | attack workflow ${workflow.id}: the waiting line could not be refreshed`, err);
        }
      } else if (!connected || (elected !== game.user.id)) {
        Hooks.callAll(HOOK, { type: "state", workflow: AttackCoordinator.get(workflow.id) });
      }
    }
  }

  /**
   * Become, or go on being, the coordinator of a workflow this client is elected for.
   *
   * Adoption (the stored coordinator is gone): the public state carries on; the private
   * commitments do not, so a workflow still in `defending` resets ("Defenses reset: choose
   * again", brief, "Visibility"). A workflow past the reveal needs nothing private and resumes
   * where it stood: the die if it is still awaited, the resolution if every roll is in.
   */
  static async #takeUp(workflow) {
    if (AttackCoordinator.coordinatorFor(workflow) !== game.user.id) return;
    let changed = false;

    if (workflow.coordinatorUserId !== game.user.id) {
      if (!AttackCoordinator.#canWriteCard(workflow, game.user)) return;
      workflow.coordinatorUserId = game.user.id;
      workflow.log.push(format("STARWROUGHT.Attack.adopted", { name: game.user.name }));
      AttackCoordinator.#private.delete(workflow.id);
      changed = true;
    }

    // The record says committed but this client holds no commitment for it: the private half of
    // the defense phase is lost, so the phase starts over.
    if (workflow.phase === "defending") {
      const store = AttackCoordinator.#private.get(workflow.id) ?? {};
      const lost = workflow.targets.some(t => t.committed && !store[t.id]);
      if (lost) {
        AttackCoordinator.#clearCommitments(workflow);
        workflow.log.push(localize("STARWROUGHT.Attack.reset"));
        changed = true;
      }
    }

    if (changed) {
      AttackCoordinator.#bump(workflow, { phase: true });
      await AttackCoordinator.#persist(workflow);
    }
    await AttackCoordinator.#broadcast(workflow, "prompt");
    await AttackCoordinator.#advanceIfReady(workflow);
  }

  /* -------------------------------------------- */
  /*  Election                                    */
  /* -------------------------------------------- */

  /**
   * The user coordinating a workflow right now: the stored coordinator while connected, else the
   * active GM, else the attacker's user when they are connected and may write the card. Null when
   * nobody can (the GM authored the card and left): requests are refused with `noCoordinator`
   * until a GM returns and adopts it.
   * @param {object} workflow
   * @returns {string|null} a user id
   */
  static coordinatorFor(workflow) {
    if (!workflow) return null;
    const stored = workflow.coordinatorUserId ? game.users.get(workflow.coordinatorUserId) : null;
    if (stored?.active) return stored.id;
    const gm = game.users.activeGM;
    if (gm) return gm.id;
    const initiator = workflow.initiatingUserId ? game.users.get(workflow.initiatingUserId) : null;
    if (initiator?.active && AttackCoordinator.#canWriteCard(workflow, initiator)) return initiator.id;
    return null;
  }

  /** Is this client the coordinator of a workflow? */
  static isCoordinator(workflow) {
    return !!workflow && (AttackCoordinator.coordinatorFor(workflow) === game.user.id);
  }

  /** Only a message's author or a GM may update a ChatMessage: the card's writer must be one. */
  static #canWriteCard(workflow, user) {
    if (!user) return false;
    const message = workflow.messageId ? game.messages.get(workflow.messageId) : null;
    if (!message) return true;
    return user.isGM || (message.author?.id === user.id);
  }

  /**
   * The GM controls: the GM's, or, at a table with no GM connected, the coordinator's. One
   * definition, in attack-card.mjs, so the card, the click handler and this check agree on who
   * sees and who may press them (review, 2026-10-01).
   */
  static #mayControl(user, workflow) {
    return mayControl(user, workflow);
  }

  /* -------------------------------------------- */
  /*  Reading                                     */
  /* -------------------------------------------- */

  /**
   * One live workflow as this user may see it: the public state, with a character's Threshold
   * only where the visibility policy allows (brief, "Visibility").
   * @param {string} id
   * @param {object} [options]
   * @param {User|null} [options.forUser]  Defaults to this client's user.
   * @returns {object|null}
   */
  static get(id, { forUser = game.user } = {}) {
    const workflow = AttackCoordinator.#workflows.get(id);
    if (!workflow) return null;
    return AttackWorkflow.projectFor(workflow, forUser ?? null, {
      showPcThresholds: !!setting("attackShowPcThresholds", false)
    });
  }

  /**
   * Is this record an attack still in play? Not finished, and its card still in the log: a card
   * that was deleted takes its attack with it (0.23.0), while a card not yet posted (the instant
   * between the record and its first write) is still to come.
   */
  static #inPlay(workflow) {
    if (!workflow || TERMINAL_PHASES.includes(workflow.phase)) return false;
    return !workflow.messageId || !!game.messages.get(workflow.messageId);
  }

  /** Every live workflow, as this user may see them. */
  static live({ forUser = game.user } = {}) {
    return [...AttackCoordinator.#workflows.values()]
      .filter(w => AttackCoordinator.#inPlay(w))
      .map(w => AttackCoordinator.get(w.id, { forUser }));
  }

  /** Everything this user still has to do, across every live workflow. */
  static outstanding(user = game.user) {
    const out = [];
    for (const workflow of AttackCoordinator.#workflows.values()) {
      if (!AttackCoordinator.#inPlay(workflow)) continue;
      out.push(...AttackWorkflow.outstandingFor(workflow, user));
    }
    return out;
  }

  /** The shared projection: no private state, no adversary Thresholds. */
  static #public(workflow) {
    return AttackWorkflow.projectFor(workflow, null);
  }

  /* -------------------------------------------- */
  /*  Entry: declare                              */
  /* -------------------------------------------- */

  /**
   * Declare a Maneuver (brief, "Entry points"): `SwActor#rollAttack` calls this instead of rolling
   * when there is a target; an adversary's `attackWith` likewise; `SwActor#castSpell` for a spell
   * (0.12.0); the Intercept and Riposte entries for a Reaction Strike. Targets are snapshotted
   * now; changing Foundry targets afterwards changes nothing. What the attack is (the Threat, the
   * permitted Defenses, the cost) is read by the coordinator from the attacker's own Items
   * (attack-source.mjs), never from this payload.
   * @param {object} spec
   * @param {Actor} spec.attacker
   * @param {string|null} [spec.weaponId]   The weapon Item, for a character's Strike.
   * @param {string|null} [spec.attackId]   The attack row's action Item, for an adversary's.
   * @param {string|null} [spec.talentId]   The spell Talent, for a Cast (0.12.0).
   * @param {string} [spec.strike]          quick | deliberate | committed (a Strike).
   * @param {string} [spec.cast]            quick | focused | committed (a Cast).
   * @param {string|null} [spec.reaction]   "intercept" or "riposte": a Reaction Strike, answered by
   *                                        a basic Defense alone (ruling 161).
   * @param {Token[]} spec.targets          Token placeables (or TokenDocuments) with actors.
   * @param {boolean} [spec.prepared]       A Prepared Maneuver being finished: already paid.
   * @param {boolean} [spec.free]           A Strike a Reaction paid for.
   * @param {boolean} [spec.thrown]         Throw it; inferred from distance when omitted.
   * @param {{x: number, y: number}|null} [spec.square]  STRIKE AT A SQUARE (0.48.0; ruling 554): a
   *                                        point of the attacker's scene in place of targets. The
   *                                        coordinator says what stands there: something the
   *                                        attacker knows of, and the attack is declared against
   *                                        it; nothing, and the answer is `{ missed: true }`.
   * @returns {Promise<object|null>} the public state; `{ missed: true }` for a square with nothing
   *          in it; null when nothing was declared
   */
  static async declare({
    attacker, weaponId = null, attackId = null, talentId = null, strike, cast = null, reaction = null,
    targets = [], prepared = false, free = false, thrown, square = null, partOf = "", part = null
  } = {}) {
    if (!attacker) return null;
    if (!attacker.isOwner) {
      ui.notifications.warn(localize("STARWROUGHT.Notify.notOwner"));
      return null;
    }
    const at = (square && Number.isFinite(Number(square.x)) && Number.isFinite(Number(square.y)))
      ? { x: Number(square.x), y: Number(square.y) } : null;
    const tokens = (targets ?? []).filter(t => t && (t.actor ?? t.document?.actor));
    if (!tokens.length && !at) {
      ui.notifications.warn(localize("STARWROUGHT.Attack.noTargets"));
      return null;
    }
    const payload = {
      attackerUuid: attacker.uuid,
      attackerTokenUuid: attacker.tokenOnScene?.()?.uuid ?? "",
      weaponId: weaponId || null,
      attackId: attackId || null,
      talentId: talentId || null,
      strike: SW.STRIKE_KINDS[strike] ? strike : SW.DEFAULT_STRIKE,
      cast: SW.CAST_KINDS[cast] ? cast : null,
      reaction: ["intercept", "riposte"].includes(reaction) ? reaction : null,
      prepared: !!prepared,
      free: !!free,
      // The Maneuver a free Strike is a part of (0.52.0; rules/parts.mjs): a name for the card to
      // print and nothing else. The cost, the kind and the weapon are read as always.
      partOf: String(partOf ?? "").slice(0, 80),
      // Which part of which use (the review of 0.52.0): a Blow cancelled before any die was
      // thrown gives the part back (`#refundStrike`), as an ordinary Strike gets its actions back.
      part: (part && Number.isInteger(part.index)) ? { nonce: String(part.nonce ?? "").slice(0, 32), index: part.index } : null,
      thrown: (thrown === undefined || thrown === null) ? null : !!thrown,
      targets: tokens.map(t => {
        const doc = t.document ?? t;
        return { tokenUuid: doc.uuid ?? "", actorUuid: (t.actor ?? doc.actor).uuid };
      }),
      // Only where no target was named: a Strike at a square is a guess, never a second target.
      square: tokens.length ? null : at
    };
    const reply = await AttackCoordinator.request("declare", { workflowId: null, expectedRevision: null, payload });
    if (!reply?.ok) return null;
    if (reply.missed) return { missed: true };
    return reply.public ?? AttackCoordinator.get(reply.workflowId);
  }

  /* -------------------------------------------- */
  /*  Requests and the socket                     */
  /* -------------------------------------------- */

  /**
   * Send a mutating request to the coordinator and await its reply (brief, "Data shapes":
   * `{ type: "attack", requestId, workflowId, expectedRevision, action, payload, userId }`). A
   * client that is the coordinator handles it directly. A rejection is shown to the requester.
   * @param {string} action   declare | commitDefense | submitRoll | cancel | resetDefenses |
   *                          resendPrompts | requestState
   * @param {object} options
   * @param {string|null} options.workflowId
   * @param {number|null} options.expectedRevision
   * @param {object} [options.payload]
   * @returns {Promise<{ok: boolean, reason?: string, revision?: number, public?: object, private?: object}>}
   */
  static async request(action, { workflowId = null, expectedRevision = null, payload = {} } = {}) {
    const requestId = foundry.utils.randomID();
    const message = {
      type: "attack", requestId, workflowId, expectedRevision, action,
      payload: payload ?? {}, userId: game.user.id
    };
    const to = (action === "declare")
      ? (game.users.activeGM?.id ?? game.user.id)
      : AttackCoordinator.coordinatorFor(AttackCoordinator.#workflows.get(workflowId));
    let reply;
    if (!to) {
      reply = { type: "attack:reply", requestId, ok: false, reason: "noCoordinator", workflowId };
    } else {
      message.to = to;
      // The transport (attack-socket.mjs) delivers to the coordinator alone and waits for its
      // reply; a client that is the coordinator handles the request directly.
      reply = (to === game.user.id)
        ? await AttackCoordinator.#handle(message)
        : await AttackSocket.send(message);
    }
    AttackCoordinator.#notifyRejection(reply);
    return reply;
  }

  /** Rejections are visible, never silent (brief, "Coordination"). */
  static #notifyRejection(reply) {
    if (!reply || reply.ok) return;
    const key = REASONS[reply.reason] ?? REASONS.error;
    const text = reply.reasonData ? format(key, reply.reasonData) : localize(key);
    ui.notifications.warn(text);
  }

  /**
   * The socket handler: starwrought.mjs registers it at `ready`. The transport
   * (attack-socket.mjs) routes a request for this user to `#handle` with the server-vouched sender
   * as its `userId`, settles a reply against its request, and hands a state broadcast to
   * `#onState`. Written against the class name rather than `this` so it may be passed unbound.
   * @param {object} message
   * @param {string} [senderId]  The emitting user's id, supplied by the server.
   */
  static onSocket(message, senderId) {
    AttackSocket.dispatch(message, senderId, {
      onRequest: request => AttackCoordinator.#handle(request),
      onState: (state, sender) => AttackCoordinator.#onState(state, sender)
    });
  }

  /**
   * A state broadcast (`{ type: "attack:state", workflowId, revision, event, public }`), from the
   * coordinator or from this client's own emit. Every client keeps the latest public state, applies
   * the reveal's Postures for actors it owns, and fires the `starwrought.attack` hook the prompt
   * listens to.
   */
  static #onState(message, sender = null) {
    const claimed = message?.public;
    if (!claimed?.id) return;
    const current = AttackCoordinator.#workflows.get(claimed.id);
    // The socket is a relay any connected client may write to, so a broadcast is a wake-up and
    // never a source of state. The state is the card's flags: only the author or a GM may update
    // a ChatMessage, and the coordinator writes the card before every broadcast, so the document
    // reaches each client ahead of the socket message (review, 2026-10-01). This client's own
    // local call from #broadcast carries no sender and its own state, and passes the same test.
    const pub = (sender === null) && (claimed.coordinatorUserId === game.user.id)
      ? claimed
      : AttackCoordinator.#fromCard(current, claimed);
    if (!pub) return;
    // The coordinator's own record is the richer one; everyone else keeps the projection. A
    // record this client coordinated before the GM adopted the Blow is stale and yields too.
    const mine = !!current && (current.coordinatorUserId === game.user.id) && (pub.coordinatorUserId === game.user.id);
    if (!mine && (!current || ((pub.revision ?? 0) >= (current.revision ?? 0)))) {
      AttackCoordinator.#workflows.set(pub.id, foundry.utils.deepClone(pub));
    }
    AttackCoordinator.#applyReveal(pub);
    Hooks.callAll(HOOK, { type: message.event ?? "state", workflow: pub });
    if (TERMINAL_PHASES.includes(pub.phase)) AttackCoordinator.#forget(pub.id);
  }

  /**
   * The public state the card bears out for a broadcast, or null: the card this client already
   * knows for the workflow (else the one the broadcast names), carrying the same workflow id at a
   * revision no older than the one claimed. A workflow this client has never seen is taken only
   * from a card its coordinator could have authored (#trustedCard).
   */
  static #fromCard(current, claimed) {
    const doc = game.messages.get(current?.messageId ?? claimed.messageId ?? "");
    const flags = doc?.flags?.[SW.SYSTEM_ID]?.attackWorkflow;
    if (!flags || (flags.id !== claimed.id)) return null;
    if ((flags.revision ?? 0) < (claimed.revision ?? 0)) return null;
    if (!current && !AttackCoordinator.#trustedCard(doc, flags)) return null;
    return foundry.utils.deepClone(flags);
  }

  /**
   * Could this card have been written by a coordinator? The server guarantees who authored a
   * message, so the author must be a GM, or the user who declared the Blow (the coordinator at a
   * table with no GM connected) and then only for an attacker that user owns. Anything else is a
   * message a player dressed up as a card, and is ignored (review, 2026-10-01).
   */
  static #trustedCard(doc, flags) {
    const author = doc?.author;
    if (!author) return false;
    if (author.isGM) return true;
    if (author.id !== flags?.initiatingUserId) return false;
    const attacker = resolveActor(flags?.attacker?.actorUuid);
    return !!attacker && attacker.testUserPermission(author, "OWNER");
  }

  /**
   * The card's flags are the persisted public state, and every client receives the document
   * update, so a client that missed a broadcast catches up here. The coordinator writes the card
   * before it broadcasts, so the update normally arrives a moment before the socket message: this
   * path waits a beat and yields when the broadcast has brought the same revision, and fires the
   * hook itself only when it has not.
   */
  static #syncFromMessage(message) {
    const flags = message?.flags?.[SW.SYSTEM_ID]?.attackWorkflow;
    if (!flags?.id || !AttackCoordinator.#isNewer(flags)) return;
    const pub = foundry.utils.deepClone(flags);
    const prior = AttackCoordinator.#syncTimers.get(pub.id);
    if (prior) clearTimeout(prior);
    const timer = setTimeout(() => {
      AttackCoordinator.#syncTimers.delete(pub.id);
      if (!AttackCoordinator.#isNewer(pub)) return;
      AttackCoordinator.#onState({ type: "attack:state", workflowId: pub.id, revision: pub.revision, event: "state", public: pub });
    }, SYNC_GRACE);
    AttackCoordinator.#syncTimers.set(pub.id, timer);
  }

  /** Would this public state tell this client something it does not know? */
  static #isNewer(pub) {
    const current = AttackCoordinator.#workflows.get(pub.id);
    if (current && (current.coordinatorUserId === game.user.id)) return false;
    if (current) return (pub.revision ?? 0) > (current.revision ?? 0);
    return !TERMINAL_PHASES.includes(pub.phase);
  }

  /** Broadcast the new state to every client, this one included (an emit does not echo). */
  static async #broadcast(workflow, event) {
    const message = {
      type: "attack:state",
      workflowId: workflow.id,
      revision: workflow.revision,
      event,
      public: AttackCoordinator.#public(workflow)
    };
    AttackSocket.broadcast(message);
    AttackCoordinator.#onState(message);
  }

  /* -------------------------------------------- */
  /*  Handling requests (coordinator side)        */
  /* -------------------------------------------- */

  /**
   * Validate and apply one request, in the brief's order: the workflow exists and is live; the
   * expected revision is current; the phase allows the action; the user may perform it; the
   * choice is legal. Only then mutate, bump the revision, persist, re-render and broadcast.
   * @returns {Promise<object>} the reply
   */
  static async #handle(message) {
    const base = { type: "attack:reply", requestId: message.requestId, to: message.userId, workflowId: message.workflowId ?? null };
    const user = game.users.get(message.userId);
    if (!user) return { ...base, ok: false, reason: "notYours" };

    try {
      if (message.action === "declare") {
        return { ...base, ...(await AttackCoordinator.#handleDeclare(message.payload ?? {}, user)) };
      }

      // 1. The workflow exists and is not complete or cancelled.
      const workflow = AttackCoordinator.#workflows.get(message.workflowId);
      if (!workflow || TERMINAL_PHASES.includes(workflow.phase)) return { ...base, ok: false, reason: "missing" };
      if (!AttackCoordinator.isCoordinator(workflow)) return { ...base, ok: false, reason: "noCoordinator" };
      if (workflow.coordinatorUserId !== game.user.id) await AttackCoordinator.#takeUp(workflow);
      const spec = ACTIONS[message.action];
      if (!spec) return { ...base, ok: false, reason: "wrongPhase" };

      // 2. The request was made against the current state. A die is measured against the answer
      // it was thrown at, not the phase line (0.26.0): the attacker throws one for each defender,
      // and a sibling's die, or another GM taking the attack up, makes none of them wrong.
      const current = (message.action === "submitRoll")
        ? AttackCoordinator.#rollCurrent(workflow, message)
        : AttackCoordinator.#revisionCurrent(workflow, message.expectedRevision, message.action);
      if (!current) {
        return { ...base, ok: false, reason: "stale", revision: workflow.revision, public: AttackCoordinator.#public(workflow) };
      }
      // 3. The phase allows the action.
      if (!AttackWorkflow.actionAllowed(message.action, workflow.phase)) {
        return { ...base, ok: false, reason: "wrongPhase", revision: workflow.revision };
      }
      // 4 and 5 are the action's own: who may do it, and whether the choice is legal.
      switch (message.action) {
        case "commitDefense":
          return { ...base, ...(await AttackCoordinator.#commitDefense(workflow, message.payload ?? {}, user)) };
        case "submitRoll":
          return { ...base, ...(await AttackCoordinator.#submitRoll(workflow, message.payload ?? {}, user)) };
        case "cancel":
        case "resetDefenses":
        case "resendPrompts":
          return { ...base, ...(await AttackCoordinator.#gmControl(workflow, message.action, user)) };
        case "setCover":
          return { ...base, ...(await AttackCoordinator.#setCover(workflow, message.payload ?? {}, user)) };
        case "requestState":
          return {
            ...base, ok: true, revision: workflow.revision,
            public: AttackCoordinator.#public(workflow),
            private: AttackCoordinator.#privateFor(workflow, user)
          };
        default:
          return { ...base, ok: false, reason: "wrongPhase" };
      }
    } catch (err) {
      console.error("STARWROUGHT | attack request failed", err);
      return { ...base, ok: false, reason: "error" };
    }
  }

  /**
   * "That attack has moved on": a request is stale when it was made against a revision older
   * than the one at which the current phase began, or than a reset (brief, "Coordination"). A
   * sibling defender's commitment or roll since then does not make yours stale: your choice still
   * applies, and refusing it would be a lie. The phase revision lives in memory, so after a reload
   * the check is strict until the next change. Cancel and Resend prompts cannot be made wrong by
   * being late and are never stale; `requestState` reads only.
   */
  static #revisionCurrent(workflow, expected, action) {
    // Nor can the GM's cover (0.47.0): it is gated by its own pairing, whose die is not yet in.
    if (["requestState", "cancel", "resendPrompts", "setCover"].includes(action)) return true;
    if (!Number.isInteger(expected)) return false;
    if (expected > workflow.revision) return false;
    const meta = AttackCoordinator.#metaFor(workflow);
    return expected >= meta.phaseRevision;
  }

  /**
   * Is a submitted die still good (0.26.0)? Read against the reveal of the pairing it was thrown
   * for (`AttackWorkflow.rollCurrent`); a submission that names no pairing, an older client's or a
   * macro's, falls back to the phase line.
   */
  static #rollCurrent(workflow, message) {
    const expected = message.expectedRevision;
    if (!Number.isInteger(expected) || (expected > workflow.revision)) return false;
    const target = AttackWorkflow.targetOf(workflow, message.payload?.targetId);
    if (target?.revealed) return AttackWorkflow.rollCurrent(target, expected);
    return AttackCoordinator.#revisionCurrent(workflow, expected, message.action);
  }

  static #metaFor(workflow) {
    let meta = AttackCoordinator.#meta.get(workflow.id);
    if (!meta) {
      meta = { phaseRevision: workflow.revision ?? 0 };
      AttackCoordinator.#meta.set(workflow.id, meta);
    }
    return meta;
  }

  /** Every change bumps the revision; a phase change or a reset also moves the staleness line. */
  static #bump(workflow, { phase = false } = {}) {
    workflow.revision = (workflow.revision ?? 0) + 1;
    if (phase) AttackCoordinator.#metaFor(workflow).phaseRevision = workflow.revision;
  }

  /* -------------------------------------------- */

  /** Create the record and its card (brief, "The coordinator authors the card"). */
  static async #handleDeclare(payload, user) {
    const attacker = resolveActor(payload.attackerUuid);
    if (!attacker) return { ok: false, reason: "noActor" };
    if (!attacker.testUserPermission(user, "OWNER")) return { ok: false, reason: "notYours" };

    // One Blow at a time (0.5.3; Mike: "my partner clicked attack twice, and it popped up two
    // defense boxes"). A Blow of this attacker's that nobody has answered yet is replaced by the
    // new declaration, since a second click means one attack; one that is further along is kept
    // and the new one refused, because a defender has committed or a die may be in flight. A
    // Reaction Strike (Intercept, the Riposte; 0.12.0) answers a Blow already in play and is never
    // counted here, in either direction: it neither replaces the attacker's own live Blow nor is
    // replaced by it.
    const isReaction = ["intercept", "riposte"].includes(payload.reaction);
    // COVER the GM had already set on a Blow this declaration replaces is kept for the same
    // defender (the review of 0.47.0): a second click is the same attack, and the cover the GM
    // set so the defender could see the numbers would otherwise be lost without a word.
    const keptCover = new Map();
    for (const live of [...AttackCoordinator.#workflows.values()]) {
      if (isReaction) break;
      if (TERMINAL_PHASES.includes(live.phase) || (live.attacker?.actorUuid !== attacker.uuid)) continue;
      if (live.maneuver?.reaction) continue;
      const untouched = (live.phase === "defending") && !live.targets.some(t => t.committed);
      if (!untouched) {
        return {
          ok: false, reason: "alreadyDeclared",
          reasonData: { name: attacker.name, targets: live.targets.map(t => t.name).join(", ") }
        };
      }
      for (const t of live.targets ?? []) {
        if (t.cover?.set) keptCover.set(t.tokenUuid || t.actorUuid, coverZones(t.cover.base));
      }
      await AttackCoordinator.#cancel(live, "STARWROUGHT.Attack.replaced");
    }

    const targets = [];
    for (const row of (payload.targets ?? [])) {
      const tokenDoc = resolveTokenDoc(row?.tokenUuid);
      const actor = tokenDoc?.actor ?? resolveActor(row?.actorUuid);
      if (!actor) continue;
      targets.push({ actor, tokenDoc });
    }
    // STRIKE AT A SQUARE (0.48.0; ruling 554): no target was named, only a place. What stands
    // there is this client's to say, from the scene's own tokens: a creature the attacker knows
    // of, and the attack is declared against it and names it (a right guess is unmistakable);
    // nothing, and the Strike is spent on nothing, which the attacker's client pays for and says.
    if (!targets.length && payload.square) {
      const found = AttackCoordinator.#squareTarget(resolveTokenDoc(payload.attackerTokenUuid) ?? attacker.tokenOnScene?.() ?? null, payload.square);
      if (!found) return { ok: true, missed: true };
      targets.push({ actor: found.actor, tokenDoc: found, guessed: true });
    }
    if (!targets.length) return { ok: false, reason: "noTargets" };

    // SHOTS (0.29.0): a shot write for this weapon still in flight (the take of a Blow just
    // declared, the give-back of one just replaced) lands before the count is read below. Nothing
    // is awaited when nothing is in flight, so from here to the record's registration is one
    // synchronous stretch.
    const shotKey = payload.weaponId ? (attacker.items.get(payload.weaponId)?.uuid ?? "") : "";
    for (let pending = AttackCoordinator.#shotQueue.get(shotKey); pending; pending = AttackCoordinator.#shotQueue.get(shotKey)) {
      await pending;
      if (AttackCoordinator.#shotQueue.get(shotKey) === pending) AttackCoordinator.#shotQueue.delete(shotKey);
    }

    // What the attack is (0.12.0, attack-source.mjs): read from the attacker's own Items, so the
    // Threat, the permitted Defenses and the cost are never the declaring client's to say.
    const attackerToken = resolveTokenDoc(payload.attackerTokenUuid) ?? attacker.tokenOnScene?.() ?? null;
    // The encounter this attack belongs to (0.23.0, ruling 237), by membership. It also says
    // whether a Strike uses a shot (0.29.0): only in an encounter.
    const combatId = AttackCoordinator.#combatOf(attacker);
    // WHAT IT IS PAID AT (0.53.0; ruling 608) is read here too: the traits of the Strike or the
    // Cast row (the attacker's own, else the Basic Maneuver as it is held now), and for an
    // Intercept the traits of the Talent that grants the Reaction.
    const source = resolveSource(attacker, payload, {
      attackerToken, targetDoc: targets[0].tokenDoc ?? null, inEncounter: !!combatId,
      rowTraits: nativeTraitsNow(attacker, payload.talentId ? "cast" : "strike"),
      reactionTraits: (payload.reaction === "intercept") ? (answerItem(attacker, { reaction: "intercept" })?.system?.traits ?? []) : []
    });
    if (source.error) return { ok: false, reason: source.error, reasonData: source.errorData };
    const maneuver = maneuverFrom(source, payload);

    const workflow = AttackWorkflow.create({
      id: foundry.utils.randomID(),
      coordinatorUserId: game.user.id,
      initiatingUserId: user.id,
      attacker: snapshot(attacker, attackerToken),
      maneuver,
      targets: targets.map(({ actor, tokenDoc }) => snapshot(actor, tokenDoc)),
      // An attack ends with its Combat.
      combatId
    });
    // AWARENESS (0.48.0; rulings 535 and 536): who cannot see this attack coming. The attacker
    // is Hidden or Undetected TO THAT DEFENDER as the attack is declared (what the defender
    // knows, what the light allows, a Blinded defender), so it answers with a basic Defense alone
    // (`AttackWorkflow.profileFor`), and it is Wrong-Footed to the attacker for this attack, which
    // the Threshold reads for itself from the pair (rules/engine.mjs). Read once, here: what the
    // attack then reveals is written only when it has resolved (`#settleAwareness`).
    workflow.targets.forEach((target, index) => {
      const doc = targets[index]?.tokenDoc ?? null;
      target.guessed = targets[index]?.guessed === true;
      try {
        target.unaware = !!attackerToken && !!doc && (attackerToken.parent === doc.parent) && (attackerToken.id !== doc.id)
          && isUnseen(stateBetween(attackerToken, doc));
      } catch (err) {
        console.error("STARWROUGHT | whether a defender can see its attacker could not be read", err);
        target.unaware = false;
      }
      if (target.guessed) workflow.log.push(format("STARWROUGHT.Attack.guessedLog", { attacker: workflow.attacker.name, name: target.name }));
    });
    // COVER (0.47.0; rulings 518 and 527): what the system finds for each defender as the
    // attack is declared. Never allowed to stop the declaration: with anything amiss the
    // defender has no cover found, and the GM sets it.
    if (coverMayApply(workflow.maneuver.threat)) {
      workflow.targets.forEach((target, index) => {
        const kept = keptCover.get(target.tokenUuid || target.actorUuid) ?? null;
        target.cover = AttackCoordinator.#coverFound(attackerToken, targets[index]?.actor ?? null, targets[index]?.tokenDoc ?? null, kept);
        if (kept) workflow.log.push(format("STARWROUGHT.Cover.logSet", { name: target.name, grade: localize(SW.COVER[gradeOf(target.cover.base)].label) }));
      });
    }
    AttackCoordinator.#workflows.set(workflow.id, workflow);
    AttackCoordinator.#meta.set(workflow.id, { phaseRevision: 0 });

    // Declared, and straight into the defense phase: the card is the first thing anyone sees.
    // Nothing is committed for anyone (0.12.0, ruling 159): with no GM connected an adversary
    // defender waits for one, and the card says so.
    AttackWorkflow.transition(workflow, "defending");
    AttackCoordinator.#bump(workflow, { phase: true });
    // The shot leaves the weapon as the Blow is declared (0.29.0, ruling 290), queued here with
    // no await since the record was registered, so a replacement's give-back queues behind it.
    // The record keeps what happened: a shot that could not be taken is not one to give back.
    if (workflow.maneuver.shot) {
      const took = source.weapon ? await AttackCoordinator.#queueShot(source.weapon, -1) : false;
      if (!took) workflow.maneuver.shot = false;
    }
    await AttackCoordinator.#persist(workflow);
    await AttackCoordinator.#broadcast(workflow, "prompt");
    await AttackCoordinator.#advanceIfReady(workflow);

    return { ok: true, workflowId: workflow.id, revision: workflow.revision, public: AttackCoordinator.#public(workflow) };
  }

  /* -------------------------------------------- */

  /**
   * A defender's commitment (brief, step 2): a Defense that answers a Blow and one answer built on
   * it, revalidated against the rules layer (`isLegalAnswer`), never trusted from the prompt.
   */
  static async #commitDefense(workflow, payload, user) {
    const target = AttackWorkflow.targetOf(workflow, payload.targetId);
    if (!target) return { ok: false, reason: "wrongPhase" };
    // Already answered: a second prompt, or the GM answered for an absent player first (0.12.0).
    if (target.committed) return { ok: false, reason: "stale", revision: workflow.revision };
    const actor = resolveActor(target.actorUuid);
    if (!actor) return { ok: false, reason: "noActor" };

    // 4. The decision belongs to the defender's owner (a GM owns everything).
    if (!actor.testUserPermission(user, "OWNER")) return { ok: false, reason: "notYours" };

    // 5. The choice is legal: Evade or Guard; nothing, an owned Reaction or an owned Posture,
    //    never both; a Posture that Exposes a Zone of the defender's choice names it (PHB v4.21,
    //    Answering an Attack; Drop Flat Exposes nothing, Kneel names its own).
    const defense = String(payload.defense ?? "");
    const reaction = payload.reaction ? String(payload.reaction) : null;
    const posture = normalizePosture(payload.posture);
    const defenseLabel = SW.DEFENSES[defense] ? localize(SW.DEFENSES[defense].label) : defense;
    // What this Maneuver may be answered with (0.12.0, `profileFor`): the Threat's two Defenses,
    // a basic Defense alone for a Reaction Strike, the melee-only Reactions only against a melee Blow.
    // Since 0.48.0 for THIS defender: one the attacker is unseen by answers with a basic Defense alone.
    const profile = AttackWorkflow.profileFor(workflow.maneuver, target);
    const melee = meleeAnswers(workflow.maneuver);
    if (!profile.defenses.includes(defense)) {
      return { ok: false, reason: "illegalDefense", reasonData: { name: actor.name, defense: defenseLabel, threat: localize(SW.THREATS[workflow.maneuver?.threat]?.label ?? SW.THREATS.blow.label) } };
    }
    // A Defense this defender cannot use now, while another the Threat permits can be used
    // (0.38.0; ruling 387; a Condition's `CANNOT` line): refused by name. The window disables
    // the option from its own copy of the actor, which may be a moment behind this one, so the
    // rule is asked again here (helpers/answers.mjs, `refusedDefense`, the window's own).
    const unusable = refusedDefense(actor, defense, profile.defenses);
    if (unusable) {
      return { ok: false, reason: "unusableDefense", reasonData: { name: actor.name, defense: defenseLabel, reason: localize(SW.conditionNameKey(unusable)) } };
    }
    if (profile.basicOnly && (reaction || posture)) {
      return profile.unaware
        ? { ok: false, reason: "unaware", reasonData: { name: actor.name } }
        : { ok: false, reason: "basicOnly" };
    }
    // A Reaction that answers a melee Blow only (Slip the Line, Parry, Deflecting Palms;
    // SW.REACTIONS `melee`) is refused against an arrow or a spell, by name.
    if (reaction && SW.REACTIONS[reaction]?.melee && !melee) {
      return { ok: false, reason: "meleeOnly", reasonData: { name: localize(SW.REACTIONS[reaction].label) } };
    }
    const illegal = { ok: false, reason: "illegal", reasonData: { name: actor.name, defense: defenseLabel } };
    if (!isLegalAnswer(actor, defense, { reaction, posture }, { permitted: profile.defenses, basicOnly: profile.basicOnly, melee })) return illegal;

    const store = AttackCoordinator.#storeFor(workflow.id);
    store[target.id] = {
      defense,
      reaction,
      // The Posture's name as the table reads it: a root-granted one ("Set Your Feet ⓿↺") is
      // named by the Reaction table, not by the root Talent it rides on (0.5.3); its Zone the one
      // chosen, the one its row names (Kneel's Arms), or none (Drop Flat).
      posture: posture ? {
        talentId: posture.talentId, name: postureName(actor, posture) ?? "", zone: postureZone(actor, posture),
        drawback: postureRule(actor, posture)?.rule.drawback ?? null
      } : null,
      userId: user.id
    };
    await AttackCoordinator.#savePrivate();
    target.committed = true;
    AttackCoordinator.#bump(workflow);
    await AttackCoordinator.#persist(workflow);
    await AttackCoordinator.#broadcast(workflow, "state");
    await AttackCoordinator.#advanceIfReady(workflow);

    return {
      ok: true, revision: workflow.revision,
      public: AttackCoordinator.#public(workflow),
      private: { [target.id]: store[target.id] }
    };
  }

  /** The gap in feet between the attacker's token and a target's, edge to edge, or null off the map. */
  static #gapFor(workflow, target) {
    if (!canvas?.ready) return null;
    const a = resolveTokenDoc(workflow.attacker?.tokenUuid);
    const b = resolveTokenDoc(target?.tokenUuid);
    if (!a || !b) return null;
    try { return gapBetween(a, b); } catch { return null; }
  }

  /* -------------------------------------------- */

  /**
   * A roll from the roller's client (brief, "The roll and the resolution"): the die thrown blind,
   * handed over as `{ roll: Roll JSON, total, natural, formula, modifiers }`. Every die fills its
   * own pairing and no other (0.26.0; PHB v4.25, Area Attacks: "the PC rolls once per target";
   * through 0.25.0 a player attacker's one roll filled every pairing the attacker rolled). A
   * submission that names no pairing fills the first one still waiting on the attacker.
   */
  static async #submitRoll(workflow, payload, user) {
    let target = AttackWorkflow.targetOf(workflow, payload.targetId);
    if (!target) target = workflow.targets.find(t => (t.roller === "attacker") && !t.roll) ?? null;
    if (!target) return { ok: false, reason: "wrongPhase" };
    if (target.roll) return { ok: false, reason: "stale", revision: workflow.revision };

    // 4. The die belongs to the roller's owner.
    const rollerUuid = (target.roller === "attacker") ? workflow.attacker.actorUuid : target.actorUuid;
    const roller = resolveActor(rollerUuid);
    if (!roller) return { ok: false, reason: "noActor" };
    if (!roller.testUserPermission(user, "OWNER")) return { ok: false, reason: "notYours" };

    // 5. The roll is a roll.
    const rollData = normalizeRollData(payload.rollData);
    if (!rollData) return { ok: false, reason: "badRoll" };

    // The whole roll, on its own pairing, so a coordinator rebuilt from the card can still read it
    // against the Threshold. `workflow.attackRoll` is never written again: it is read only for a
    // card from before 0.26.0 (`AttackWorkflow.rollDataFor`).
    target.roll = rollData;
    AttackCoordinator.#bump(workflow);
    await AttackCoordinator.#persist(workflow);
    await AttackCoordinator.#broadcast(workflow, "state");
    await AttackCoordinator.#advanceIfReady(workflow);
    return { ok: true, revision: workflow.revision, public: AttackCoordinator.#public(workflow) };
  }

  /* -------------------------------------------- */

  /**
   * Cancel a Blow: the GM's control, or a declaration replaced by the attacker's next (0.5.3), or
   * its encounter ending (0.23.0). Logged on the card, the private store dropped, the Strike's
   * actions returned when no die was thrown, the card written and the cancellation broadcast,
   * then forgotten.
   * @param {object} workflow
   * @param {string} [logKey]  The line the card's log gets.
   * @param {object} [options]
   * @param {boolean} [options.refund=true]  Give the Strike's actions back. False when the
   *   encounter is over (ruling 237): through 0.22.0 the refund was skipped then only by which
   *   Combat happened to be viewed, and could land in another encounter's pool.
   * @returns {Promise<object>} the public state
   */
  static async #cancel(workflow, logKey = "STARWROUGHT.Attack.cancelled", { refund = true } = {}) {
    AttackWorkflow.transition(workflow, "cancelled");
    workflow.log.push(localize(logKey));
    AttackCoordinator.#bump(workflow, { phase: true });
    AttackCoordinator.#private.delete(workflow.id);
    await AttackCoordinator.#savePrivate();
    if (refund) await AttackCoordinator.#refundStrike(workflow);
    await AttackCoordinator.#persist(workflow);
    const pub = AttackCoordinator.#public(workflow);
    await AttackCoordinator.#broadcast(workflow, "cancelled");
    AttackCoordinator.#forget(workflow.id);
    return pub;
  }

  /**
   * A Strike pays when it declares (0.5.3; a character's in rollAttack, an adversary's in
   * attackWith). A Blow cancelled before any die was thrown gives those actions back, said in a
   * card; a Prepared or free Strike paid elsewhere and is left alone, as is a Blow already rolled.
   */
  static async #refundStrike(workflow) {
    const maneuver = workflow.maneuver ?? {};
    if (workflow.attackRoll || (workflow.targets ?? []).some(t => t.roll)) return;
    const attacker = resolveActor(workflow.attacker?.actorUuid);
    if (!attacker?.isOwner) return;
    // The shot comes back with the Strike (0.29.0): the record says whether the declaration took
    // one, for a Strike that paid and for one already paid (a finished preparation, a Reaction's)
    // alike. Queued behind that take (`#queueShot`), and never more than the weapon holds. It does
    // not wait on which Combat this client views: the record is the word.
    let shotBack = "";
    const weapon = (maneuver.shot && maneuver.weaponId) ? attacker.items.get(maneuver.weaponId) : null;
    if (weapon && (await AttackCoordinator.#queueShot(weapon, +1))) {
      shotBack = format("STARWROUGHT.Loaded.shotBack", { weapon: foundry.utils.escapeHTML(weapon.name) });
    }
    // What it cost (attack-source.mjs): the Strike's or the Cast's actions, Intercept's ❶↺,
    // nothing for a Prepared or free one or a Riposte. Actions are returned to a fighter whose
    // attack was declared in a Combat that is still running: asked of the record (`combatId`,
    // 0.23.0) and not of `attacker.inEncounter`, which reads the Combat THIS client views, so
    // through 0.28.0 a GM looking at another Combat cancelled a player's Blow and returned nothing.
    const counted = !!workflow.combatId && !!game.combats?.get(workflow.combatId)?.started && !!attacker.system?.actions;
    const cost = counted ? costOf(maneuver) : 0;
    const named = describe(maneuver);
    // THE PART COMES BACK WITH THE STRIKE (0.52.0, the review; ruling 600; rules/parts.mjs): a
    // Strike made as a part of a Maneuver cost nothing, so there are no actions to return, and
    // what is returned is the part, pending again on the record of the use that named it. Only
    // while that record still stands (the Opportunity it was made in has not ended), and only a
    // part that is marked made. Through the one writer of that record on this client.
    let partBack = "";
    const claimed = maneuver.part;
    if (maneuver.partOf && claimed && Number.isInteger(claimed.index)) {
      const written = await writeParts(attacker, now => ((now && (now.nonce === claimed.nonce) && (now.parts?.[claimed.index]?.state === "done"))
        ? withPartBack(now, claimed.index) : null))
        .catch(err => { console.error("STARWROUGHT | a cancelled Strike's part could not be given back", err); return null; });
      if (written) {
        partBack = format("STARWROUGHT.Parts.strikeBack", {
          name: foundry.utils.escapeHTML(attacker.name),
          strike: `${named.kindLabel} ${named.glyph}`.trim(),
          parent: foundry.utils.escapeHTML(String(maneuver.partOf))
        });
      }
    }
    if (!cost && !shotBack && !partBack) return;
    const per = Number(attacker.actionsPerRound) || SW.ACTIONS_PER_ROUND;
    const value = Math.min(per, (attacker.system?.actions?.value ?? 0) + cost);
    if (cost) await attacker.update({ "system.actions.value": value }, { swAnnounced: true });
    const lines = [];
    if (cost) {
      lines.push(format("STARWROUGHT.Attack.refunded", {
        name: foundry.utils.escapeHTML(attacker.name),
        strike: `${named.kindLabel} ${named.glyph}`.trim(),
        n: cost, left: value, per
      }));
    }
    if (partBack) lines.push(partBack);
    if (shotBack) lines.push(shotBack);
    await ChatMessage.create({
      speaker: ChatMessage.getSpeaker({ actor: attacker }),
      content: `<div class="starwrought action-card sw-refund-card">
        <h3><i class="fa-solid fa-rotate-left"></i> ${
          localize(cost ? "STARWROUGHT.Attack.refundedTitle" : partBack ? "STARWROUGHT.Parts.strikeBackTitle" : "STARWROUGHT.Loaded.shotBackTitle")}</h3>
        ${lines.map(line => `<p>${line}</p>`).join("")}</div>`,
      whisper: attacker.hasPlayerOwner ? [] : ChatMessage.getWhisperRecipients("GM").map(u => u.id)
    });
  }

  /**
   * The GM controls (brief, "Coordination"), each logged on the card: cancel; resetDefenses (every
   * commitment cleared, back to `defending`); resendPrompts. An absent player is answered for from
   * the GM's own prompt (0.12.0, `gmDefendAbsent`), explicitly and per defender; nothing here
   * commits a Defense for anyone.
   */
  static async #gmControl(workflow, action, user) {
    if (!AttackCoordinator.#mayControl(user, workflow)) return { ok: false, reason: "gmOnly" };

    switch (action) {
      case "cancel": {
        const pub = await AttackCoordinator.#cancel(workflow);
        return { ok: true, revision: pub.revision, public: pub };
      }
      case "resetDefenses": {
        AttackCoordinator.#clearCommitments(workflow);
        if (workflow.phase !== "defending") AttackWorkflow.transition(workflow, "defending");
        workflow.log.push(localize("STARWROUGHT.Attack.reset"));
        AttackCoordinator.#bump(workflow, { phase: true });
        await AttackCoordinator.#savePrivate();
        await AttackCoordinator.#persist(workflow);
        await AttackCoordinator.#broadcast(workflow, "prompt");
        await AttackCoordinator.#advanceIfReady(workflow);
        break;
      }
      case "resendPrompts": {
        workflow.log.push(localize("STARWROUGHT.Attack.resent"));
        AttackCoordinator.#bump(workflow);
        await AttackCoordinator.#persist(workflow);
        await AttackCoordinator.#broadcast(workflow, "prompt");
        break;
      }
      default:
        return { ok: false, reason: "wrongPhase" };
    }
    return { ok: true, revision: workflow.revision, public: AttackCoordinator.#public(workflow) };
  }

  /* -------------------------------------------- */
  /*  Cover (0.47.0)                              */
  /* -------------------------------------------- */

  /**
   * WHAT THE SYSTEM FINDS FOR ITSELF (0.47.0; Mike: the GM sets cover "except in cases where it
   * can be automated"; rulings 518 and 527; walls since 0.48.0, ruling 540): a creature standing
   * in the straight line between the two, a raised shield that gives cover, and a wall by how
   * much of the defender it keeps from the attacker. The finder is canvas/perception.mjs's,
   * shared with hiding; a wall is found only where this client is showing the scene.
   * @returns {Array<{kind: string, name: string, grade?: string}>}
   */
  static #coverSources(attackerToken, defender, defenderToken) {
    return coverSourcesBetween(attackerToken, defenderToken, { subject: defender });
  }

  /**
   * A pairing's cover record: what the system finds, or the Zones the GM set (`set`), with the
   * grades a Condition adds as the defender stands now (Taking Cover; rules/cover.mjs). Never
   * throws: with anything amiss the defender has no cover.
   */
  static #coverFound(attackerToken, defender, defenderToken, set = null) {
    try {
      const step = coverStepOf(defender);
      return coverRecord({
        sources: AttackCoordinator.#coverSources(attackerToken, defender, defenderToken),
        set, step: step.step, by: step.by.map(b => b.name)
      });
    } catch (err) {
      console.error("STARWROUGHT | a pairing's cover could not be read", err);
      return coverRecord({ set });
    }
  }

  /**
   * The grades a Condition adds, read again as the defender stands now (at the reveal, and as
   * the pairing resolves): Taking Cover may have gone on or off since the attack was declared.
   * The base, what the system found or the GM set, is left as it is.
   */
  static #refreshCover(target, defender) {
    if (!isCoverRecord(target?.cover) || !defender) return;
    try {
      const step = coverStepOf(defender);
      target.cover = { ...target.cover, step: step.step, by: step.by.map(b => b.name) };
    } catch (err) {
      console.error("STARWROUGHT | the grades a Condition adds to cover could not be read", err);
    }
  }

  /**
   * THE GM SETS A DEFENDER'S COVER (0.47.0; rulings 518 and 531): the Zones covered, or `auto`
   * for what the system finds (read again, as the tokens stand now). The GM alone, whoever
   * coordinates: with no GM connected only what the system finds applies. From the declaration
   * until that defender's die is rolled; nothing about the phase moves, so no commitment and no
   * die in flight is made stale. The Threshold on the record is free of cover, so there is
   * nothing to count again: the card and the Combat window read the new bonus.
   */
  static async #setCover(workflow, payload, user) {
    if (!user?.isGM) return { ok: false, reason: "coverGm" };
    const target = AttackWorkflow.targetOf(workflow, payload.targetId);
    if (!target || !coverMayApply(workflow.maneuver?.threat)) return { ok: false, reason: "wrongPhase" };
    if (target.roll || target.outcome) return { ok: false, reason: "coverLate" };
    const read = readCoverPayload(payload);
    if (!read.ok) return { ok: false, reason: "wrongPhase" };
    const defender = resolveActor(target.actorUuid);
    const attackerToken = resolveTokenDoc(workflow.attacker?.tokenUuid) ?? resolveActor(workflow.attacker?.actorUuid)?.tokenOnScene?.() ?? null;
    const defenderToken = resolveTokenDoc(target.tokenUuid) ?? defender?.tokenOnScene?.() ?? null;
    target.cover = AttackCoordinator.#coverFound(attackerToken, defender, defenderToken, read.set);
    const grade = localize(SW.COVER[gradeOf(target.cover.base)].label);
    workflow.log.push(format(read.set ? "STARWROUGHT.Cover.logSet" : "STARWROUGHT.Cover.logAuto", { name: target.name, grade }));
    AttackCoordinator.#bump(workflow);
    await AttackCoordinator.#persist(workflow);
    await AttackCoordinator.#broadcast(workflow, "state");
    return { ok: true, revision: workflow.revision, public: AttackCoordinator.#public(workflow) };
  }

  /* -------------------------------------------- */
  /*  Commitments                                 */
  /* -------------------------------------------- */

  /** This workflow's private commitments, created on first use. */
  static #storeFor(workflowId) {
    let store = AttackCoordinator.#private.get(workflowId);
    if (!store) {
      store = {};
      AttackCoordinator.#private.set(workflowId, store);
    }
    return store;
  }

  /** The commitments this user may know of: their own, and those of defenders they control. */
  static #privateFor(workflow, user) {
    const store = AttackCoordinator.#private.get(workflow.id) ?? {};
    const out = {};
    for (const [targetId, commitment] of Object.entries(store)) {
      if (commitment.userId === user.id) { out[targetId] = commitment; continue; }
      const target = AttackWorkflow.targetOf(workflow, targetId);
      const actor = target ? resolveActor(target.actorUuid) : null;
      if (actor?.testUserPermission(user, "OWNER")) out[targetId] = commitment;
    }
    return out;
  }

  /** Mirror the private store to this client's own browser so a reload restores it. */
  static async #savePrivate() {
    try {
      await game.settings.set(SW.SYSTEM_ID, "attackPrivate", Object.fromEntries(AttackCoordinator.#private));
    } catch (err) {
      console.warn("STARWROUGHT | private attack commitments could not be mirrored", err);
    }
  }

  /**
   * Clear every commitment, revealed answer, Threshold and roll: the defense phase starts over.
   * A Posture revealed in the meantime had its Zone Exposed; that is taken back where this client
   * owns the actor, so a reset does not leave two Zones open for one Blow (review, 2026-10-01).
   * Reset is refused once a die has been paid for (ACTIONS.resetDefenses), so nothing spent needs
   * refunding here.
   */
  static #clearCommitments(workflow) {
    AttackCoordinator.#private.delete(workflow.id);
    for (const target of workflow.targets) {
      const zone = target.revealed?.posture?.zone;
      if (zone && (zone in SW.ZONES)) {
        const actor = resolveActor(target.actorUuid);
        if (actor?.isOwner) {
          actor.setExposed(zone, false, { announced: true })
            .catch(err => console.error(`STARWROUGHT | ${actor.name}: the Posture's Zone could not be closed again`, err));
        }
      }
      target.committed = false;
      target.revealed = null;
      target.threshold = null;
      target.roll = null;
      target.outcome = null;
      target.resolutionMessageId = null;
    }
    workflow.attackRoll = null;
  }

  /* -------------------------------------------- */
  /*  Advancing: reveal and resolve               */
  /* -------------------------------------------- */

  /**
   * The gates that move a Blow on by themselves: every commitment in, every roll in. A workflow
   * found mid-resolution (a coordinator rebuilt from the card) picks up where it stood.
   */
  static async #advanceIfReady(workflow) {
    if ((workflow.phase === "defending") && AttackWorkflow.allCommitted(workflow)) {
      await AttackCoordinator.#reveal(workflow);
    }
    // A card persisted at `revealed` (the coordinator went down between the reveal's two writes,
    // or another client adopted it in that window) has nothing left to wait for: the dice are
    // next (review, 2026-10-01).
    if (workflow.phase === "revealed") {
      AttackWorkflow.transition(workflow, "rolling");
      AttackCoordinator.#bump(workflow, { phase: true });
      await AttackCoordinator.#persist(workflow);
      await AttackCoordinator.#broadcast(workflow, "prompt");
    }
    if ((workflow.phase === "rolling") && AttackWorkflow.allRolled(workflow)) {
      await AttackCoordinator.#resolve(workflow);
    } else if (workflow.phase === "resolving") {
      await AttackCoordinator.#finishResolving(workflow);
    }
  }

  /**
   * The reveal (brief, step 3): every commitment becomes public at once, each with the Threshold
   * it makes (a character's shown by policy, an adversary's withheld), then the Blow waits on the
   * dice. Postures Expose their Zones now: the coordinator for actors it owns, otherwise the owning
   * client when the revealed state reaches it (see #applyReveal). The private store is emptied:
   * what it held is on the card.
   */
  static async #reveal(workflow) {
    const store = AttackCoordinator.#private.get(workflow.id) ?? {};
    AttackWorkflow.transition(workflow, "revealed");
    AttackCoordinator.#bump(workflow, { phase: true });

    const permitted = AttackWorkflow.profileFor(workflow.maneuver).defenses;
    for (const target of workflow.targets) {
      const commitment = store[target.id];
      // No Defense is ever chosen by the system (0.12.0, ruling 159): the reveal fires only once
      // every defender has committed, so a missing commitment is a programming error.
      if (!commitment?.defense) throw new Error(`STARWROUGHT | attack workflow ${workflow.id}: no commitment for ${target.name}`);
      const actor = resolveActor(target.actorUuid);
      const reading = AttackCoordinator.#thresholdFor(actor, commitment, permitted, threatContext(workflow.maneuver),
        resolveTokenDoc(workflow.attacker?.tokenUuid) ?? resolveActor(workflow.attacker?.actorUuid));
      // THE ANSWER IS JUDGED HERE, ONCE (0.38.0; ruling 391), and what the read says stands is
      // what is revealed: the Defense it settled on, and the Reaction or the Posture only if the
      // read kept it. A Defense that became unusable after it was committed (Grabbed arrived
      // while another defender was still choosing) is answered with the other one, basic, and
      // the card says so. Through 0.37.0 the Defense moved while the committed Reaction and
      // Posture were revealed as they were, so the Reaction was paid for and the Posture's Zone
      // Exposed for an answer the Threshold had thrown away, and the note was printed nowhere.
      target.revealed = {
        defense: reading?.key ?? commitment.defense,
        reaction: (reading && !reading.reaction) ? null : (commitment.reaction ?? null),
        posture: (reading && !reading.posture) ? null : (commitment.posture ?? null),
        note: reading?.note ?? null,
        // The revision this reveal happened at: the owning clients apply its Postures once, keyed on it.
        revision: workflow.revision
      };
      target.threshold = reading?.threshold ?? null;
      // The grades a Condition adds to this defender's cover, as they stand at the reveal (0.47.0).
      AttackCoordinator.#refreshCover(target, actor);
    }
    await AttackCoordinator.#persist(workflow);
    await AttackCoordinator.#broadcast(workflow, "state");
    // The GM may have cancelled while the card was being written.
    if (workflow.phase !== "revealed") return;

    AttackWorkflow.transition(workflow, "rolling");
    AttackCoordinator.#bump(workflow, { phase: true });
    await AttackCoordinator.#persist(workflow);
    await AttackCoordinator.#broadcast(workflow, "prompt");

    AttackCoordinator.#private.delete(workflow.id);
    await AttackCoordinator.#savePrivate();
  }

  /**
   * Apply a reveal's Postures on this client (brief, "The roll and the resolution"): each client
   * Exposes the Zone for the actors it owns, once per reveal, with `posture: true` so Recenter
   * leaves it and the end of the round clears it; a Drop Flat (PHB v4.21) drops the defender Prone
   * instead, and a Kneel's rooted Speed is the card's note (the table's to hold). The coordinator
   * applies for what it owns; another owner steps in only where the coordinator does not own the
   * actor.
   *
   * DROP FLAT'S PRONE GOES ON ONCE ITS PAIRING HAS RESOLVED (0.33.0; ruling 330; Mike, by
   * question: "The +4 alone"). Through 0.32.1 it went on at the reveal, which changed no number
   * because Prone changed none. Prone's row of the Conditions workbook now makes a creature
   * Off-Guard (-2 to Evade and Guard) and gives +2 Evade against a ranged Attack, and the attack
   * that triggered Drop Flat must meet the +4 and nothing of Prone's: Prone counts from the next
   * attack. So the Zone is Exposed at the reveal, as ever, and Prone waits for the pairing's
   * outcome, which this client sees on the state the resolution broadcasts.
   */
  static #applyReveal(pub) {
    const revealing = ["revealed", "rolling"].includes(pub?.phase);
    if (!revealing && (pub?.phase !== "complete")) return;
    const coordinator = pub.coordinatorUserId ? game.users.get(pub.coordinatorUserId) : null;
    const iCoordinate = pub.coordinatorUserId === game.user.id;
    for (const target of (pub.targets ?? [])) {
      const posture = target.revealed?.posture;
      if (!posture) continue;
      const zone = (revealing && (posture.zone in SW.ZONES)) ? posture.zone : null;
      const prone = (posture.drawback === "prone") && !!target.outcome;
      if (!zone && !prone) continue;
      const key = `${pub.id}:${target.id}:${target.revealed.revision ?? pub.revision}`;
      const zoneDue = !!zone && !AttackCoordinator.#applied.has(`${key}:zone`);
      const proneDue = prone && !AttackCoordinator.#applied.has(`${key}:prone`);
      if (!zoneDue && !proneDue) continue;
      const actor = resolveActor(target.actorUuid);
      if (!actor?.isOwner) continue;
      if (!iCoordinate && coordinator?.active && actor.testUserPermission(coordinator, "OWNER")) continue;
      if (zoneDue) {
        AttackCoordinator.#applied.add(`${key}:zone`);
        actor.setExposed(zone, true, { posture: true })
          .catch(err => console.error(`STARWROUGHT | ${actor.name}: the Posture's Zone could not be Exposed`, err));
      }
      if (proneDue) {
        AttackCoordinator.#applied.add(`${key}:prone`);
        Promise.resolve(actor.setCondition?.("prone", true))
          .catch(err => console.error(`STARWROUGHT | ${actor.name}: Drop Flat could not make them Prone`, err));
      }
    }
  }

  /**
   * A defender's Threshold with the committed answer folded in, from actor data on this client
   * (brief, "Thresholds": never trusted from a client). `SwActor#defenseThresholdFor` is the
   * authority; the arithmetic below stands in only if it is missing, folding the +2 into the
   * Defense's own stack, where v4.21's stacking adds it.
   * `threat` (0.13.0) is the Maneuver's Threat and reach for the Automation rules' `AGAINST`; the
   * reading's `marks` are what a FIRST or ONCE rule asks the recipient to remember, written by the
   * coordinator once the pairing resolves (never at the reveal, which may be read again).
   * @returns {{key: string, threshold: number, note: string|null, marks: Array}|null}
   */
  static #thresholdFor(actor, { defense, reaction = null, posture = null } = {}, permitted = null, threat = null, attacker = null, { conditionShift = null, frozen = false } = {}) {
    if (!actor) return null;
    const allowed = (Array.isArray(permitted) && permitted.length) ? permitted : [...SW.THREATS.blow.defenses];
    if (typeof actor.defenseThresholdFor === "function") {
      // `attacker` (0.15.0): the other party, for a rule about who is attacking (`MARKED`).
      // `conditionShift` (0.33.0): a reroll's, the total an adversary's Conditions put on the
      // first reading; the answer's own is handed back for the card to keep.
      // `frozen` (0.38.0; ruling 391): a revealed answer, or a resolved card read again. The read
      // stays on the Defense given and re-judges nothing about whether it can be used.
      const reading = actor.defenseThresholdFor({ defense, reaction, posture, permitted: frozen ? [defense] : allowed, threat, attacker, conditionShift, frozen });
      if (reading && Number.isFinite(Number(reading.threshold))) {
        return {
          key: reading.key ?? defense, threshold: Number(reading.threshold),
          // What stands of the answer (0.38.0): the read drops a Reaction or a Posture it cannot
          // honour (the Defense cannot be used, a Head Wound, a Talent since removed).
          reaction: reading.reaction ?? null, posture: reading.posture ?? null,
          note: [reading.unavailable, reading.note].filter(Boolean).join(" ") || null, marks: reading.marks ?? [],
          conditionShift: Number.isFinite(reading.conditionShift) ? reading.conditionShift : null
        };
      }
    }
    const defenses = actor.system?.defenses ?? {};
    let key = allowed.includes(defense) ? defense : allowed[0];
    let note = null;
    // Not judged again once `frozen`, and what was built on a Defense that cannot be used falls
    // away, as in the authority above (0.38.0). The note is a Condition's name, never its id.
    if (!frozen && defenses[key]?.unavailable) {
      const reason = defenses[key].unavailable;
      key = allowed.find(d => (d !== key) && !defenses[d]?.unavailable) ?? key;
      note = localize(SW.conditionNameKey(reason));
      reaction = null;
      posture = null;
    }
    const def = defenses[key];
    let threshold = Number(def?.threshold ?? 10);
    const extra = [];
    if (reaction && SW.REACTIONS[reaction]?.bonus) {
      extra.push({ label: localize(SW.REACTIONS[reaction].label), value: SW.REACTIONS[reaction].bonus, type: "situation" });
    }
    if (posture) extra.push({ label: posture.name ?? localize("STARWROUGHT.Reaction.posture"), value: postureBonus(actor, posture), type: "situation" });
    if (extra.length) {
      if (Array.isArray(def?.modifiers)) {
        const { total } = SW.resolveModifiers([...def.modifiers, ...extra]);
        threshold = 10 + total + (def.sizeMod ?? 0);
      } else {
        threshold += SW.resolveModifiers(extra).total;
      }
    }
    return { key, threshold, reaction, posture, note, marks: [] };
  }

  /** An adversary's Attack Threshold: the attack row's own number (attack-source.mjs). */
  static #attackThreshold(attacker, maneuver, options = {}) {
    return attackThreshold(attacker, maneuver, options);
  }

  /**
   * The attacker's rules about one defender (0.15.0, ruling 175): asked with `pairingOnly`, so
   * only a rule that needs the other party (`MARKED`, and since 0.31.0 `IFT: EFFECT(...)`, which
   * reads this defender's own Effects off `other.actor`) answers; the blind die carried the rest. A
   * character's rules only: an adversary rolls flat. The Item and the slug are the attack's, as
   * `resolveArgs` reads them, so a `bonus ... Attacks, MARKED` and a Constellation-targeted one
   * both match as they would on the die.
   * @returns {{applied: Array, marks: Array}}
   */
  static #pairingModifiers(attacker, attackerToken, defender, defenderToken, maneuver) {
    const none = { applied: [], marks: [] };
    if (!attacker || (attacker.type !== "character") || !defender) return none;
    try {
      const args = resolveArgs(attacker, maneuver);
      const item = args.weapon ?? args.talent ?? null;
      const slug = args.slug ?? (maneuver?.ranged ? SW.RANGED_SLUG : SW.MELEE_SLUG);
      const other = {
        actor: defender, uuid: defender.uuid, tokenUuid: defenderToken?.uuid ?? null,
        name: String(defenderToken?.name ?? defender.name ?? "")
      };
      const result = ruleModifiers(attacker, {
        kind: "attack", slug, item, rank: attacker.system?.proficiency?.(slug)?.rank ?? "untrained",
        threat: null, other, scene: sceneContextFor(attacker, attackerToken ?? null), encounter: encounterContext(),
        pairingOnly: true
      });
      return { applied: result.applied ?? [], marks: result.marks ?? [] };
    } catch (err) {
      console.error("STARWROUGHT | the pairing's rules could not be read", err);
      return none;
    }
  }

  /**
   * The Threshold a resolved card's die was read against, computed again from actor data for a
   * reroll (0.5.3) of a card that hid it: the defender's Defense with the revealed answer folded
   * in for an attack card, the adversary's Attack Threshold for a Defense card. Null when the
   * actors are gone. The GM's client asks, so an adversary's number never reaches a player.
   * @param {object} flags  A check card's `flags.starwrought`.
   * @returns {number|null}
   */
  static thresholdForCard(flags) {
    if (!flags) return null;
    if (flags.kind === "attack") {
      const defender = resolveActor(flags.defenderUuid);
      // The card's Defense is the one the die met, and a reroll meets it again (0.38.0; ruling
      // 391): it alone is permitted and nothing about whether it can be used is judged again.
      // Through 0.37.0 all four were permitted, so a Defense the creature had since become
      // unable to use moved to the first other one, Awareness, and lost its Reaction's bonus.
      // The Threat the first die answered and what the defender's Conditions put on its Threshold
      // then (0.33.0, ruling 335): both from the card, so the reroll meets the same number. A card
      // from before 0.33.0 carries neither and is read as it stands, as it always was.
      // A card with no Defense a reader knows (an old or a hand-made one) is read as the result
      // card itself reads it: the Reaction's own Defense, else Evade (dice/check.mjs,
      // `resolveAgainst`). With the one Defense permitted, an unknown one had the read throw.
      const defense = SW.DEFENSES[flags.defense] ? flags.defense
        : (SW.DEFENSES[SW.REACTIONS[flags.reaction]?.defense] ? SW.REACTIONS[flags.reaction].defense : "evade");
      const reading = AttackCoordinator.#thresholdFor(defender, {
        defense, reaction: flags.reaction ?? null, posture: flags.posture ?? null
      }, [defense], flags.threat ?? null, resolveActor(flags.actorUuid),
      { conditionShift: Number.isFinite(flags.conditionShift) ? flags.conditionShift : null, frozen: true });
      // COVER (0.47.0): the bonus the first die met is on the card, and a reroll meets it again.
      // Only here, where the hidden number is read afresh from the defender: a Threshold the card
      // printed already holds it, and a Defense card carries it as a modifier of the pairing.
      const cover = Number(flags.cover?.bonus) || 0;
      return Number.isFinite(reading?.threshold) ? (reading.threshold + cover) : null;
    }
    if (flags.kind === "defense") {
      // A Defense card from before 0.5.3 carries no attack row; its number cannot be read again,
      // and the default 10 would be a guess dressed as a Threshold.
      if (!flags.attackId) return null;
      const attacker = resolveActor(flags.attackerUuid);
      // The card says whether the attack was made with a Controlled implement (0.27.0): the Bind
      // ended as the attack resolved, so reading it again would read 2 too high. A card from
      // before 0.27.0 says nothing and is read live, as it always was.
      const controlled = (typeof flags.controlledAttack === "boolean") ? { controlled: flags.controlledAttack } : {};
      // And what its Conditions put on its attacks then (0.33.0), for the same reason.
      const conditions = Number.isFinite(flags.conditionShift) ? { conditions: flags.conditionShift } : {};
      return attacker ? AttackCoordinator.#attackThreshold(attacker, { attackId: flags.attackId }, { ...controlled, ...conditions }) : null;
    }
    return null;
  }

  /**
   * A pairing's resolution card was rerolled (0.5.3): the attack card that carried its outcome
   * follows the new card. Runs on every client from the `starwrought.reroll` hook; only one that
   * may write the card (its author, or a GM) does so, and only once the Blow is complete, so this
   * is a note in the record and never a step of the flow: the row's outcome, its printed total
   * (0.26.0) and its resolution card move, the revision advances, the log says so.
   *
   * A reroll is one pairing's (0.26.0): every die fills its own pairing, so there are no sibling
   * cards to throw again with it. Through 0.25.0 `siblingResolutions` named every card a player
   * attacker's one die had filled (0.5.3; ruling 155), and they were rerolled together.
   */
  static async noteReroll({ oldId, result, reason = "" } = {}) {
    const newId = result?.message?.id ?? null;
    if (!oldId || !newId) return;
    // The new card must say it replaced the old one: the hook is local, but the card is the record.
    if (game.messages.get(newId)?.flags?.[SW.SYSTEM_ID]?.rerollOf !== oldId) return;
    for (const doc of game.messages.contents) {
      const pub = doc.flags?.[SW.SYSTEM_ID]?.attackWorkflow;
      const index = pub?.targets?.findIndex(t => t.resolutionMessageId === oldId) ?? -1;
      if (index < 0) continue;
      if (!(doc.isAuthor || game.user.isGM)) return;
      if (!TERMINAL_PHASES.includes(pub.phase)) return;
      const next = foundry.utils.deepClone(pub);
      const target = next.targets[index];
      const outcome = result?.outcome;
      target.outcome = (typeof outcome === "string") ? outcome : (outcome?.key ?? target.outcome ?? null);
      target.resolutionMessageId = newId;
      // The row prints the die that stands: the new one, as a summary (the first die's Roll data
      // would be the wrong die to keep).
      if (Number.isFinite(result?.total)) {
        target.roll = { total: result.total, natural: result.natural ?? null, formula: target.roll?.formula ?? "" };
      }
      next.revision = (next.revision ?? 0) + 1;
      next.log = [...(next.log ?? []), reason
        ? format("STARWROUGHT.Attack.rerolled", { name: target.name ?? "", reason })
        : format("STARWROUGHT.Attack.rerolledPlain", { name: target.name ?? "" })];
      next.messageId = doc.id;
      try {
        await updateAttackCard(next);
      } catch (err) {
        console.error("STARWROUGHT | the attack card could not follow a reroll", err);
      }
      return;
    }
  }

  /**
   * Resolution (brief, step 5): one `SwCheck.resolveAgainst` per pairing, so every pairing gets
   * today's full card (Position, the damage buttons, the Reaction line) and the attack card's rows
   * get the outcomes. Persisted after each pairing, so a coordinator rebuilt mid-way resolves only
   * what is left. Then complete.
   */
  static async #resolve(workflow) {
    AttackWorkflow.transition(workflow, "resolving");
    AttackCoordinator.#bump(workflow, { phase: true });
    await AttackCoordinator.#persist(workflow);
    await AttackCoordinator.#broadcast(workflow, "state");
    await AttackCoordinator.#finishResolving(workflow);
  }

  /**
   * Resolve every pairing not yet resolved, then complete. The GM may cancel while this runs (each
   * pairing awaits the card it posts), so the phase is checked before every step: a cancelled
   * Blow resolves nothing more and is never marked complete.
   */
  static #finishResolving(workflow) {
    const inFlight = AttackCoordinator.#resolving.get(workflow.id);
    if (inFlight) return inFlight;
    const run = AttackCoordinator.#finishResolvingNow(workflow)
      .finally(() => AttackCoordinator.#resolving.delete(workflow.id));
    AttackCoordinator.#resolving.set(workflow.id, run);
    return run;
  }

  /**
   * What this attack does to the Binds around it (0.27.0; PHB v4.25, Ending a Bind; rulings 270,
   * 273, 276), decided ONCE, with every die in and before the first result card: the attacker's own
   * Bind ends (the bound implement, another weapon, a Cast), and a defender who Controls someone
   * else loses the line to this third party. Every attack of every source passes through here; the
   * rules lived in a character's weapon Strike alone through 0.26.1, so an adversary's attack, a
   * Cast and an adversary's Intercept ended nothing.
   *
   * The plan is kept on the record (`workflow.bind`) for three reasons: each pairing reads the
   * same answer (a sweep at a third party and at the partner must not find the Bind gone when the
   * partner's pairing is read); what outlives the Bind for this attack (the Controlled implement's
   * -2 on an adversary's Threshold, the Zone a Control held open) rides from it onto each card;
   * and a coordinator rebuilt in the middle of the resolution does not decide again from Binds
   * that have already ended.
   *
   * Every end names the Bind it decided about (`endBind({ id })`), so one that lands late cannot
   * clear a Bind formed a moment later from the new card. This client writes what it may: the GM's
   * writes everything; with no GM connected the attacker's player's writes its own, and an end on
   * a body nobody here owns is named in the attack card's log and waits.
   *
   * Two steps, so the plan is on the card BEFORE any Bind is ended (the review of 2026-11-15):
   * `#planBinds` decides and `#endPlannedBinds` writes. A coordinator rebuilt between the two
   * finds the plan, and runs the ends again while no pairing has resolved; an end names its Bind,
   * so a repeat does nothing.
   * @param {object} workflow
   * @returns {boolean}  Whether a plan was built just now.
   */
  static #planBinds(workflow) {
    if (workflow.bind) return false;
    const attacker = resolveActor(workflow.attacker.actorUuid);
    const maneuver = workflow.maneuver ?? {};
    const actorOf = target => resolveActor(target.actorUuid);
    const plan = attackBindPlan({
      attacker: {
        uuid: attacker?.uuid ?? "",
        bind: attacker?.system?.bind ?? null,
        shields: attacker?.items?.filter(i => (i.type === "shield") && i.system.held).map(i => i.name) ?? []
      },
      defenders: workflow.targets.map(target => {
        const actor = actorOf(target);
        return { id: target.id, uuid: actor?.uuid ?? "", bind: actor?.system?.bind ?? null };
      }),
      maneuver: {
        source: maneuver.source ?? "weapon",
        name: maneuver.weaponName ?? "",
        rowCount: (attacker?.system?.attacks ?? []).length
      }
    });
    workflow.bind = plan;
    return true;
  }

  /** End the Binds the attack's plan names, by identity, where this client may write the body. */
  static async #endPlannedBinds(workflow) {
    for (const end of workflow.bind?.ends ?? []) {
      const actor = resolveActor(end.uuid);
      const bind = actor?.system?.bind;
      // Nothing to end, or another Bind by now (this one ended, and a new one formed since).
      if (!bind?.state || (end.bindId && ((bind.id ?? "") !== end.bindId))) continue;
      if (!actor.isOwner) {
        const line = format("STARWROUGHT.Bind.notWritten", { name: actor.name });
        if (!workflow.log.includes(line)) workflow.log.push(line);
        continue;
      }
      try {
        await actor.endBind({ id: end.bindId, reason: end.reason });
      } catch (err) {
        console.error(`STARWROUGHT | attack workflow ${workflow.id}: ${actor.name}'s Bind could not be ended`, err);
      }
    }
  }

  /**
   * AN ATTACK ENDS WHAT LASTS "UNTIL: attack" ON THE ATTACKER (0.47.0; rulings 520 and 526):
   * Taking Cover. Called with every die in, beside the Binds, so an attack that was cancelled
   * ends nothing. Harmless twice: a window that has gone is not there to end. This client is
   * the GM's, or with no GM the attacker's own, so it may write the attacker; where it may
   * not, nothing is ended (rules/effects-state.mjs, `endEventWindows`).
   */
  static async #endAttackWindows(workflow) {
    const attacker = resolveActor(workflow.attacker.actorUuid);
    if (!attacker) return;
    // The body in the fight as well (the review of 0.47.0): an unlinked adversary attacked
    // with from its sidebar sheet is its base actor, and Taking Cover sits on its token's own.
    const body = resolveTokenDoc(workflow.attacker?.tokenUuid)?.actor ?? null;
    for (const actor of new Set([body, attacker].filter(Boolean))) {
      try {
        await endEventWindows(actor, "attack");
      } catch (err) {
        console.error(`STARWROUGHT | attack workflow ${workflow.id}: what ${actor.name}'s attack ends could not be ended`, err);
      }
    }
  }

  /** The resolution loop itself; #finishResolving sees that only one runs per workflow. */
  static async #finishResolvingNow(workflow) {
    const showPcThresholds = !!setting("attackShowPcThresholds", false);
    // The Binds this attack ends, before the first card (0.27.0). The plan is written to the card
    // BEFORE anything is ended: a coordinator rebuilt in between would otherwise decide again, from
    // Binds that are gone, and lose what rides on the cards. The ends run for a plan built just
    // now, and again for one found on a rebuilt record while no pairing has resolved (a repeat
    // ends nothing: each names its Bind).
    if (workflow.phase === "resolving") {
      const fresh = AttackCoordinator.#planBinds(workflow);
      if (fresh && workflow.bind.ends.length) {
        AttackCoordinator.#bump(workflow);
        await AttackCoordinator.#persist(workflow);
        await AttackCoordinator.#broadcast(workflow, "state");
      }
      const untouched = !workflow.targets.some(t => t.outcome || t.resolutionMessageId);
      if (fresh || untouched) {
        await AttackCoordinator.#endPlannedBinds(workflow);
        await AttackCoordinator.#endAttackWindows(workflow);
      }
    }
    if (workflow.phase !== "resolving") return;
    for (const target of workflow.targets) {
      if (workflow.phase !== "resolving") return;
      if (target.outcome || target.resolutionMessageId) continue;
      try {
        await AttackCoordinator.#resolvePairing(workflow, target, showPcThresholds);
      } catch (err) {
        console.error(`STARWROUGHT | attack workflow ${workflow.id}: pairing ${target.id} did not resolve`, err);
        workflow.log.push(format("STARWROUGHT.Attack.resolveFailed", { name: target.name }));
      }
      if (workflow.phase !== "resolving") return;
      AttackCoordinator.#bump(workflow);
      await AttackCoordinator.#persist(workflow);
      await AttackCoordinator.#broadcast(workflow, "state");
    }
    if (workflow.phase !== "resolving") return;

    // What the attack reveals (0.48.0): once, now that every pairing has resolved.
    await AttackCoordinator.#settleAwareness(workflow);

    AttackWorkflow.transition(workflow, "complete");
    AttackCoordinator.#bump(workflow, { phase: true });
    await AttackCoordinator.#persist(workflow);
    await AttackCoordinator.#broadcast(workflow, "complete");
    AttackCoordinator.#forget(workflow.id);
  }

  /**
   * WHAT STANDS IN A SQUARE STRUCK AT (0.48.0; ruling 554): the creature whose space holds the
   * point, the nearest by its middle when two do. Never the attacker, a token the players are not
   * shown, or a party's marker; and never a creature the attacker has no idea is there (the
   * Undetected row: it "cannot target you at all"), so a guess finds what is Hidden to the
   * attacker, and anything it can see.
   * @param {TokenDocument|null} attackerToken
   * @param {{x: number, y: number}} square  A point of the attacker's scene, in pixels.
   * @returns {TokenDocument|null}
   */
  static #squareTarget(attackerToken, square) {
    // One reading, shared with Point Out (helpers/awareness.mjs).
    return creatureInSquare(attackerToken, square);
  }

  /**
   * WHAT AN ATTACK REVEALS (0.48.0; ruling 535, Mike: "Revealed unless covered"). Written ONCE,
   * when the attack has resolved, so a cancelled or a replaced declaration reveals nothing.
   *
   * For each defender that did not know where the attacker was (Hidden or Undetected to it, by
   * what it KNOWS: a record, or the status on the attacker's token):
   *  - it now knows something is there, and where the attack came from (at least Hidden, with the
   *    attacker's place);
   *  - and "Staying hidden" decides the rest: with no concealment and no cover from that
   *    defender, the attacker is Observed by it. Its own shield is nothing to hide behind
   *    (ruling 549).
   * An attacker the defender could not see only because of the dark has nothing stored to
   * change: the light still decides. Only the attack's own defenders learn anything.
   *
   * The map is read on this client. Where it is not showing the scene, the attacker is left
   * Hidden and the GM is told it was not judged. With no GM connected nothing is written
   * (ruling 552). The GM alone is told what changed (ruling 538). Never throws.
   */
  static async #settleAwareness(workflow) {
    try {
      const attackerToken = resolveTokenDoc(workflow.attacker?.tokenUuid);
      const scene = attackerToken?.parent ?? null;
      if (!attackerToken || !scene || !game.user.isGM || !hasAwarenessWriter()) return;
      const read = viewing(scene);
      const operations = [];
      const unjudged = [];
      for (const target of workflow.targets ?? []) {
        const defenderToken = resolveTokenDoc(target.tokenUuid);
        if (!defenderToken || (defenderToken.parent !== scene) || (defenderToken.id === attackerToken.id)) continue;
        // One reading, shared with a Maneuver read against a creature's Defense (0.51.0;
        // canvas/perception.mjs, `actingReveals`).
        const told = actingReveals(attackerToken, defenderToken, { read });
        if (!told) continue;
        operations.push(...told.operations);
        if (told.unjudged) unjudged.push(defenderToken.name);
      }
      if (!operations.length) return;
      const escape = value => foundry.utils.escapeHTML(String(value ?? ""));
      const title = format("STARWROUGHT.Awareness.attackTitle", { name: workflow.attacker?.name ?? "" });
      const notes = unjudged.length ? [escape(format("STARWROUGHT.Awareness.notJudged", { name: workflow.attacker?.name ?? "", observers: unjudged.join(", ") }))] : [];
      const result = await requestAwareness(scene, operations, {
        key: `attack:${workflow.id}`,
        // Where this GM's client is not the writer, the writer posts the card from what it
        // changed (the review of 0.48.0): this client gets no changes back to say.
        say: { title, notes, actorUuid: attackerToken.actor?.uuid ?? null, from: workflow.messageId ?? null }
      });
      if (!result || result.sent) return;
      await postAwarenessCard({
        scene, title, changes: result.changes ?? [], notes,
        actor: attackerToken.actor ?? null,
        flags: { from: workflow.messageId ?? null }
      });
    } catch (err) {
      console.error(`STARWROUGHT | attack workflow ${workflow.id}: what the attack reveals could not be settled`, err);
    }
  }

  /**
   * One pairing. The Threshold is computed here, from actor data, at the moment of resolution:
   *  - the attacker rolled (a player's Strike, or adversary against adversary): the defender's
   *    Defense Threshold with the revealed answer folded in; shown on the card only for a
   *    character and only when the world setting allows (the flags are shared by every client);
   *  - the defender rolled (an adversary's Blow at a character): the adversary's Attack Threshold,
   *    never shown.
   * The Reaction's ❶ (PHB v4.10, Answering an Attack) is charged when the Blow resolves, by this
   * client when it owns the defender, else the card's Charge button; a Defense roll paid it before
   * the die, as `SwCheck.roll` does for every Defense roll.
   */
  static async #resolvePairing(workflow, target, showPcThresholds) {
    const attacker = resolveActor(workflow.attacker.actorUuid);
    const defender = resolveActor(target.actorUuid);
    if (!attacker || !defender) throw new Error("an actor of the pairing is gone");
    const attackerToken = resolveTokenDoc(workflow.attacker.tokenUuid) ?? attacker.tokenOnScene?.() ?? null;
    const defenderToken = resolveTokenDoc(target.tokenUuid) ?? defender.tokenOnScene?.() ?? null;
    const maneuver = workflow.maneuver;
    const profile = AttackWorkflow.profileFor(maneuver);
    const revealed = target.revealed;
    // No Defense is ever chosen by the system (0.12.0, ruling 159): a pairing with no revealed
    // commitment is a programming error, never resolved against a default.
    if (!revealed?.defense) throw new Error(`the pairing ${target.id} has no revealed Defense`);
    const rollData = AttackWorkflow.rollDataFor(workflow, target);
    if (!rollData?.roll) throw new Error("the pairing has no roll");

    // COVER (0.47.0; rulings 516 to 532): what this defender has against this attack, read as
    // the pairing resolves. The base is what the system found or the GM set; the grades a
    // Condition adds are read again now. It counts against a Blow, and against a Blast answered
    // with Evade (`coverOnCard` answers null otherwise). What the card keeps is what was really
    // applied, so its damage card, its note and a reroll all read the same thing.
    AttackCoordinator.#refreshCover(target, defender);
    const cover = coverOnCard(target.cover, { threat: maneuver.threat ?? "blow", defense: revealed.defense });
    const coverBonus = Number(cover?.bonus) || 0;

    let kind, threshold, showThreshold, speakerActor;
    let pairingModifiers = [];
    // What a reroll of this pairing's card must meet again (0.33.0, ruling 335).
    const threat = threatContext(maneuver);
    let conditionShift = null;
    if (target.roller === "attacker") {
      kind = "attack";
      // `frozen`: the answer was revealed and stands (0.38.0; ruling 391). The numbers are read as
      // they are now; which Defense answers, and with what, is no longer judged.
      const reading = AttackCoordinator.#thresholdFor(defender, revealed, profile.defenses, threat, attackerToken ?? attacker, { frozen: true });
      conditionShift = reading?.conditionShift ?? null;
      threshold = reading?.threshold ?? target.threshold ?? 10;
      target.threshold = threshold;
      showThreshold = !!target.isPlayer && showPcThresholds;
      speakerActor = attacker;
      // A FIRST(round) or ONCE(encounter) rule that moved this Threshold is remembered on the
      // defender now (0.13.0): the coordinator is the GM's client when one is connected, which
      // may write any actor; the attacker's client otherwise, which may not write an adversary
      // it does not own, and then the mark is not written (AUTOMATION_GRAMMAR.md, section 6).
      if (reading?.marks?.length) {
        await writeRuleMarks(defender, reading.marks).catch(err => console.error("STARWROUGHT | the rule marks could not be written", err));
      }
      // The attacker's rules about THIS defender (0.15.0, ruling 175; `MARKED`): the one blind
      // die knew nobody, so they are read per pairing here and added to the pairing's total,
      // listed on its card and kept in its flags for a reroll.
      const pairing = AttackCoordinator.#pairingModifiers(attacker, attackerToken, defender, defenderToken, maneuver);
      pairingModifiers = pairing.applied;
      if (pairing.marks.length) {
        await writeRuleMarks(attacker, pairing.marks).catch(err => console.error("STARWROUGHT | the rule marks could not be written", err));
      }
    } else {
      kind = "defense";
      // The Controlled implement's -2 is the plan's (0.27.0): the Bind it came from ended before
      // this card, so a live read would lose it for every defender of the attack.
      // The adversary's Conditions as they stand now (0.33.0): read once here, and kept on the card.
      // READ FOR THIS DEFENDER (the review of 0.48.0): the sheet's `attackShift` holds only the
      // lines that need no moment, so an attack line that asks about the attack or about the
      // creature a Condition is held to (`IFT: RANGED`, and since 0.48.0 `IFT: X` on Hidden's
      // row) never reached an adversary's Attack Threshold. The whole reading is asked here, with
      // the defender as the other party, as an adversary's Defense is read.
      conditionShift = Number(attacker.system?.attackShift) || 0;
      if (attacker.type !== "character") {
        try {
          const lines = conditionModifiers(attacker, {
            kind: "attack", slug: "", item: null,
            other: { actor: defender, uuid: defender.uuid, tokenUuid: defenderToken?.uuid ?? null, name: String(defenderToken?.name ?? defender.name ?? "") }
          });
          conditionShift = Number(SW.resolveModifiers(lines).total) || 0;
        } catch (err) {
          console.error("STARWROUGHT | an adversary's Conditions could not be read for this defender", err);
        }
      }
      threshold = AttackCoordinator.#attackThreshold(attacker, maneuver, { controlled: !!workflow.bind?.controlledAttack, conditions: conditionShift });
      showThreshold = false;
      speakerActor = defender;
      // The defender rolled: cover is a modifier of the pairing on its Defense roll (0.47.0).
      // Added here and not in the roll window, which was opened before the GM may have set it;
      // `resolveAgainst` adds a pairing's modifiers to either die, lists them, and a reroll
      // hands them back.
      if (coverBonus) pairingModifiers = [{ label: localize(SW.COVER[cover.grade].label), value: coverBonus, type: "situation", source: "cover" }];
    }

    const reaction = (SW.REACTIONS[revealed.reaction]?.kind === "reaction") ? revealed.reaction : null;

    // IMMUNITY TO A TRAIT (0.35.0; rulings 353 and 355). The defender is immune to a trait this
    // attack carries (a Condition's row: `[EFFECT IMMUNE: TRAIT(Visual)]`). Asked here, on the
    // coordinator, as the pairing resolves, which is when the attack would land: the defender has
    // committed a Defense and the dice are rolled, as for any attack (the system says it and goes
    // on). The result card says so and offers no damage; nothing else about the pairing changes.
    const immune = (Array.isArray(maneuver.traits) && maneuver.traits.length)
      ? immunityRecord(defender, defenderToken?.name ?? target.name ?? defender.name, maneuver.traits, { other: attacker, key: "attack" })
      : null;

    // `resolveAgainst` charges the Reaction's ❶ itself on an attack when this client owns the
    // defender (`SwCheck.chargeReaction`, owner-gated) and writes `reactionCharged` to the card,
    // else the card offers the Charge button; a Defense roll paid it before the die. Charging here
    // as well would pay it twice.
    const result = await SwCheck.resolveAgainst({
      attacker, defender, attackerToken, defenderToken,
      // What the attack is (attack-source.mjs): the weapon, the Strike and the throw, or the
      // spell Talent, its Cast and its outcome rows.
      ...resolveArgs(attacker, maneuver),
      rollData,
      kind,
      defense: revealed.defense,
      reaction,
      posture: revealed.posture ?? null,
      // The attacker rolled: the die meets the Defense with the cover on it (0.47.0). The
      // record's own Threshold (`target.threshold`) stays free of cover.
      threshold: (kind === "attack") ? (threshold + coverBonus) : threshold,
      showThreshold,
      speakerActor,
      pairingModifiers,
      cover,
      // What outlives the Bind for this attack (0.27.0, ruling 276): the Zone the attacker's
      // Control held open on this defender, and whether the attack was made with a Controlled
      // implement. Both ride on the card, since the Bind itself ended before it.
      controlZone: workflow.bind?.zones?.[target.id] ?? null,
      controlledAttack: !!workflow.bind?.controlledAttack,
      threat,
      conditionShift,
      immune
    });

    const outcome = result?.outcome;
    target.outcome = (typeof outcome === "string") ? outcome : (outcome?.key ?? null);
    target.resolutionMessageId = result?.message?.id ?? null;
    // The row's printed total is the pairing's own (0.26.0): the die with the modifiers read for
    // this defender at resolution, which the die alone did not carry.
    if (Number.isFinite(result?.total) && target.roll && (target.roll.total !== result.total)) {
      target.roll = { ...target.roll, total: result.total };
    }
  }

  /* -------------------------------------------- */
  /*  Persistence                                 */
  /* -------------------------------------------- */

  /**
   * Write the public state to the card (`flags.starwrought.attackWorkflow`) through the card
   * module, which creates the message on the first call and updates it afterwards. The flags are
   * the persistence model, so if the card module left them behind this revision, they are written
   * here as well.
   */
  static async #persist(workflow) {
    // A workflow that has had a card never gets a second one (0.23.0): the card module creates a
    // message it cannot find, under the same id, which would write a deleted card back into the log.
    if (workflow.messageId && !game.messages.get(workflow.messageId)) return;
    const pub = AttackCoordinator.#public(workflow);
    let message = null;
    try {
      message = await updateAttackCard(pub);
    } catch (err) {
      console.error(`STARWROUGHT | attack workflow ${workflow.id}: the card could not be written`, err);
    }
    // The card's id is kept only once the card exists (0.23.0). The card module names the id before
    // it creates the message, so a create that failed used to leave the workflow holding the id of
    // no message, harmlessly, since the next write tried again; with the guard above that id would
    // now stop every later write and hide the attack from every window.
    if (!workflow.messageId) {
      const id = message?.id ?? pub.messageId ?? null;
      if (id && game.messages.get(id)) workflow.messageId = id;
    }

    const doc = workflow.messageId ? game.messages.get(workflow.messageId) : null;
    const stored = doc?.flags?.[SW.SYSTEM_ID]?.attackWorkflow;
    if (doc && (stored?.revision !== workflow.revision) && (doc.isAuthor || game.user.isGM)) {
      try {
        // The state as it stands NOW (0.26.0): the workflow may have moved on while the card was
        // being written (two dice submitted close together), and the snapshot taken before that
        // write would put the flags a revision behind, where clients ignore the broadcast.
        const fresh = AttackCoordinator.#public(workflow);
        await doc.update({ [`flags.${SW.SYSTEM_ID}.attackWorkflow`]: { ...fresh, messageId: workflow.messageId } });
      } catch (err) {
        console.error(`STARWROUGHT | attack workflow ${workflow.id}: the flags could not be written`, err);
      }
    }
  }

  /** The card's HTML for one user, for a caller that wants to show it outside chat. */
  static async render(id, { forUser = game.user } = {}) {
    const workflow = AttackCoordinator.#workflows.get(id);
    if (!workflow) return "";
    return renderAttackCard(AttackCoordinator.#public(workflow), { forUser });
  }

  /** A finished workflow leaves memory; its card remains the record. */
  static #forget(id) {
    AttackCoordinator.#workflows.delete(id);
    AttackCoordinator.#meta.delete(id);
    if (AttackCoordinator.#private.delete(id)) AttackCoordinator.#savePrivate();
  }

  /* -------------------------------------------- */
  /*  The roll, on the roller's client            */
  /* -------------------------------------------- */

  /**
   * Throw the die for a pairing (brief, step 4), on the roller's own client, and hand the result
   * to the coordinator. Blind: no Threshold is read here; the coordinator reads the roll against
   * every pairing it fills.
   *  - The attacker's roll: `rollAttack` with the Strike locked and `postCard: false`, so the
   *    whole modifier assembly (Handling, the Strike Attribute, Unwieldy, Support, Control) is
   *    reused and the Strike's actions are spent in `beforeRoll` as today (a Prepared Committed
   *    Strike is already paid). `blind` and `workflow` tell `rollAttack` not to declare again.
   *  - Adversary against adversary: the GM rolls the attacker flat (`flatBonus: 0`), the one place
   *    the brief flags to revise.
   *  - A defender's roll: `rollDefense` with the committed answer, which forces kind "defense",
   *    folds the Reaction's or Posture's +2 and pays the Reaction before the die.
   *
   * One die at a time for each roller (0.26.0): a player attacker throws one die for each
   * defender, and each die is its own roll, so a bonus that applies once (a `LIMIT: round` line,
   * a pending result an ally gave, an armed claim) must be used up by the first before the second
   * is built. The dice of one roller therefore queue on this client, each waiting for the
   * coordinator's reply to the one before; a second click on a pairing already being rolled joins
   * the first instead of throwing a die the coordinator would refuse.
   * @param {string} workflowId
   * @param {string|null} [targetId]  Omitted, the first pairing awaiting the attacker's die.
   * @param {object} [options]
   * @param {boolean} [options.dialog=true]  False rolls with no dialog (a Shift-click, the
   *   sheets' convention): the roll's own modifiers, no offers ticked.
   * @returns {Promise<object|null>} the coordinator's reply, or null when nothing was rolled
   */
  static rollFor(workflowId, targetId = null, { dialog = true } = {}) {
    const workflow = AttackCoordinator.#workflows.get(workflowId);
    const target = AttackCoordinator.#awaitingRoll(workflow, targetId);
    if (!target) {
      ui.notifications.warn(localize("STARWROUGHT.Attack.stale"));
      return Promise.resolve(null);
    }
    const key = `${workflow.id}|${target.id}`;
    const joined = AttackCoordinator.#rolling.get(key);
    if (joined) return joined;

    const rollerUuid = (target.roller === "attacker") ? workflow.attacker.actorUuid : target.actorUuid;
    const before = AttackCoordinator.#rollQueues.get(rollerUuid) ?? Promise.resolve();
    const run = before.then(() => AttackCoordinator.#rollNow(workflow.id, target.id, { dialog }));
    AttackCoordinator.#rolling.set(key, run);
    // The queue's tail never rejects, so one failed die does not stop the dice behind it.
    const tail = run.catch(err => console.error("STARWROUGHT | an attack flow roll failed", err)).then(() => {
      AttackCoordinator.#rolling.delete(key);
      if (AttackCoordinator.#rollQueues.get(rollerUuid) === tail) AttackCoordinator.#rollQueues.delete(rollerUuid);
    });
    AttackCoordinator.#rollQueues.set(rollerUuid, tail);
    return run;
  }

  /** The dice being thrown on this client, by pairing, and each roller's queue of them (0.26.0). */
  static #rolling = new Map();
  static #rollQueues = new Map();

  /** The pairing a roll is for: the one named, else the first still waiting; null when none waits. */
  static #awaitingRoll(workflow, targetId) {
    if (!workflow || (workflow.phase !== "rolling")) return null;
    let target = targetId ? AttackWorkflow.targetOf(workflow, targetId) : null;
    if (!target) {
      target = workflow.targets.find(t => (t.roller === "attacker") && !t.roll)
        ?? workflow.targets.find(t => !t.roll) ?? null;
    }
    return (target && !target.roll) ? target : null;
  }

  /** One die, thrown and handed to the coordinator. The state is read again: the die may have queued. */
  static async #rollNow(workflowId, targetId, { dialog = true } = {}) {
    const workflow = AttackCoordinator.#workflows.get(workflowId);
    const target = AttackCoordinator.#awaitingRoll(workflow, targetId);
    if (!target) {
      ui.notifications.warn(localize("STARWROUGHT.Attack.stale"));
      return null;
    }
    // Nobody to read the die: say so before it is thrown, not after its bonuses are spent.
    if (!AttackCoordinator.coordinatorFor(workflow)) {
      ui.notifications.warn(localize(REASONS.noCoordinator ?? REASONS.error));
      return null;
    }

    const attacker = resolveActor(workflow.attacker.actorUuid);
    const defender = resolveActor(target.actorUuid);
    const attackerToken = resolveTokenDoc(workflow.attacker.tokenUuid);
    const maneuver = workflow.maneuver;
    const link = { id: workflow.id, targetId: target.id };
    // The revision this die is built against, read before any dialog opens: a Reset defenses and a
    // re-reveal while the dialog is up move the phase line past it, and the coordinator must then
    // refuse the late roll as stale rather than read it against the new answer (review, 2026-10-01).
    const expectedRevision = workflow.revision;
    let result = null;

    if (target.roller === "attacker") {
      if (!attacker) return void ui.notifications.warn(localize("STARWROUGHT.Notify.noActor"));
      if (!attacker.isOwner) return void ui.notifications.warn(localize("STARWROUGHT.Attack.notYours"));
      // The attacker's die, by what the attack is (attack-source.mjs): a weapon's Strike, a
      // spell's Cast, or the flat d20 of an adversary against an adversary.
      const first = !workflow.targets.some(t => (t.roller === "attacker") && t.roll);
      result = await rollBlind(attacker, maneuver, target, link, { dialog, first });
    } else {
      if (!defender) return void ui.notifications.warn(localize("STARWROUGHT.Notify.noActor"));
      if (!defender.isOwner) return void ui.notifications.warn(localize("STARWROUGHT.Attack.notYours"));
      const revealed = target.revealed;
      // No Defense is ever chosen by the system (0.12.0): a Defense roll with nothing revealed is refused.
      if (!revealed?.defense) return void ui.notifications.warn(localize("STARWROUGHT.Attack.missing"));
      result = await defender.rollDefense(revealed.defense, {
        workflow: link,
        reaction: revealed.reaction ?? null,
        posture: revealed.posture ?? null,
        strike: maneuver.strike,
        // The Threat answered (0.13.0), for the Automation rules' AGAINST.
        threat: threatContext(maneuver),
        attacker: attackerToken?.object ?? attacker ?? undefined,
        postCard: false,
        dialog
      });
    }

    // The dialog was dismissed, or the Strike became a Prepared Maneuver: nothing to hand over.
    if (!result?.roll) return null;
    const rollData = {
      roll: result.roll.toJSON(),
      total: result.total ?? result.roll.total,
      natural: result.natural ?? null,
      formula: result.roll.formula,
      modifiers: result.modifiers ?? []
    };
    return AttackCoordinator.request("submitRoll", {
      workflowId,
      expectedRevision,
      payload: { targetId: target.id, rollData }
    });
  }
}
