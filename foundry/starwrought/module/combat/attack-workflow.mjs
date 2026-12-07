/**
 * The attack workflow's state model (0.5.0 brief: declare, commit, reveal, roll, resolve).
 *
 * One declared Blow is one workflow: an attacker, a Maneuver (a weapon and a Strike, or an
 * adversary's attack row), and one pairing per target. Every rule about the SHAPE of that record
 * lives here, so the coordinator (attack-coordinator.mjs), the prompt and the card all read the
 * same answers to the same questions: which phases there are and which may follow which, who
 * throws the die for a pairing (PHB v4.10: the players roll everything), what each user still has
 * to do, and what of the record may be shown to whom.
 *
 * Nothing here touches a document or the socket. The coordinator is the only writer of a
 * workflow; this module only describes and transforms plain objects.
 *
 * KEEP THIS MODULE FREE OF FOUNDRY GLOBALS AT MODULE SCOPE, like config.mjs: the scratchpad
 * test imports it from plain Node and asserts the transition table, `rollerFor`, `outstandingFor`
 * and `projectFor` without a browser.
 */

import * as SW from "../config.mjs";
// 0.47.0: a pairing's cover (pure, as this module is).
import { coverFor, isCoverRecord } from "./cover-rules.mjs";

/* -------------------------------------------- */
/*  Phases                                      */
/* -------------------------------------------- */

/**
 * The phases, in the order a Blow passes through them (brief, "Coordination"):
 * declared -> defending -> revealed -> rolling -> resolving -> complete; cancelled from anywhere.
 */
export const PHASES = Object.freeze([
  "declared", "defending", "revealed", "rolling", "resolving", "complete", "cancelled"
]);

/** Follow-up phases the brief reserves for later releases (a Zone to Expose, a Bind to take). Unused. */
export const RESERVED_PHASES = Object.freeze(["choosing"]);

/** A workflow in one of these phases is finished: nothing more happens to it. */
export const TERMINAL_PHASES = Object.freeze(["complete", "cancelled"]);

/**
 * The legal transitions. `defending` is re-entered from `revealed` and `rolling` by the GM's
 * Reset defenses (every commitment cleared, the roll with it); nothing leaves `complete` or
 * `cancelled`. `declared` exists for the instant between the record and its card.
 */
export const TRANSITIONS = Object.freeze({
  declared: Object.freeze(["defending", "cancelled"]),
  defending: Object.freeze(["revealed", "cancelled"]),
  revealed: Object.freeze(["rolling", "defending", "cancelled"]),
  rolling: Object.freeze(["resolving", "defending", "cancelled"]),
  resolving: Object.freeze(["complete", "cancelled"]),
  complete: Object.freeze([]),
  cancelled: Object.freeze([])
});

/* -------------------------------------------- */
/*  Actions                                     */
/* -------------------------------------------- */

const LIVE_PHASES = Object.freeze(PHASES.filter(p => !TERMINAL_PHASES.includes(p)));

/**
 * The requests a client may send the coordinator (brief, "Data shapes": the socket request's
 * `action`), the phases each is allowed in, and whether it is a GM control. `declare` has no
 * phase: it creates the workflow. `requestState` is read-only and allowed anywhere.
 */
export const ACTIONS = Object.freeze({
  declare: Object.freeze({ phases: null, gm: false }),
  commitDefense: Object.freeze({ phases: Object.freeze(["defending"]), gm: false }),
  submitRoll: Object.freeze({ phases: Object.freeze(["rolling"]), gm: false }),
  cancel: Object.freeze({ phases: LIVE_PHASES, gm: true }),
  // Reset is for the choosing: once a die has been paid for (a Strike's actions, a Reaction's ❶
  // charged before the Defense roll), only Cancel remains (review, 2026-10-01).
  resetDefenses: Object.freeze({ phases: Object.freeze(["defending", "revealed"]), gm: true }),
  resendPrompts: Object.freeze({ phases: LIVE_PHASES, gm: true }),
  // 0.47.0 (ruling 531): the GM sets a defender's cover against this attack, from the
  // declaration until that defender's die is rolled. The coordinator asks for a GM itself.
  setCover: Object.freeze({ phases: Object.freeze(["defending", "revealed", "rolling"]), gm: true }),
  // No `useStances` since 0.12.0 (ruling 159): nothing answers for a defender but a commitment,
  // the defender's own or the GM's explicit one for them (`gmDefendAbsent`).
  requestState: Object.freeze({ phases: PHASES, gm: false })
});

/**
 * The kinds of outstanding action `outstandingFor` reports (brief, "Outstanding actions").
 * `gmDefendAbsent` (0.12.0): a player-controlled defender who has not committed, listed for the
 * GM so an absent player's character can be answered for, explicitly and per defender.
 */
export const OUTSTANDING_KINDS = Object.freeze(["defend", "rollAttack", "rollDefense", "gmDefend", "gmDefendAbsent"]);

/* -------------------------------------------- */
/*  Helpers                                     */
/* -------------------------------------------- */

/** A deep copy of plain data (uuids, numbers, roll JSON): nothing here holds a document. */
function clone(value) {
  if (value === undefined || value === null) return value ?? null;
  return (typeof structuredClone === "function") ? structuredClone(value) : JSON.parse(JSON.stringify(value));
}

/**
 * Does this user control the actor a snapshot describes? For a player-controlled actor the
 * controlling players alone (the GM gets a `gmDefendAbsent` row for them, secondary, rather than
 * the same prompt row); a character nobody but the GM owns, and every adversary, is the GM's.
 */
function controls(user, snapshot) {
  if (!user || !snapshot) return false;
  const ids = Array.isArray(snapshot.controllerUserIds) ? snapshot.controllerUserIds : [];
  if (snapshot.isPlayer && ids.length) return ids.includes(user.id);
  return !!user.isGM;
}

/* -------------------------------------------- */
/*  The model                                   */
/* -------------------------------------------- */

export class AttackWorkflow {
  /**
   * Build a new workflow record in the `declared` phase (brief, "Data shapes").
   * @param {object} spec
   * @param {string} spec.id
   * @param {string} spec.coordinatorUserId
   * @param {string} spec.initiatingUserId
   * @param {{actorUuid: string, tokenUuid: string, name: string, isPlayer: boolean,
   *          controllerUserIds: string[]}} spec.attacker
   * @param {{weaponId: string|null, weaponName: string, strike: string, glyph: string, label: string,
   *          thrown: boolean|null, prepared: boolean, free: boolean, attackId: string|null,
   *          ranged: boolean}} spec.maneuver
   * @param {Array<{actorUuid: string, tokenUuid: string, name: string, isPlayer: boolean,
   *          controllerUserIds: string[], id?: string}>} spec.targets
   * @returns {object}
   */
  static create({ id, coordinatorUserId, initiatingUserId, attacker, maneuver, targets = [], combatId = "" }) {
    // The source (0.12.0, attack-source.mjs): a weapon or an attack row is a Blow with a Strike;
    // a spell is a Cast with no Strike at all. A record from before 0.12.0 names no source and
    // reads as the Blow it was.
    const source = (maneuver?.source === "spell") ? "spell"
      : (maneuver?.source === "attack") ? "attack"
      : (maneuver?.weaponId ? "weapon" : (maneuver?.attackId ? "attack" : (maneuver?.source ?? "weapon")));
    const spell = (source === "spell") && maneuver?.spell ? { ...maneuver.spell } : null;
    const strike = (source === "spell") ? null : (SW.STRIKE_KINDS[maneuver?.strike] ? maneuver.strike : SW.DEFAULT_STRIKE);
    const kind = strike ? SW.STRIKE_KINDS[strike] : null;
    const castKind = spell ? (SW.CAST_KINDS[spell.cast] ?? SW.CAST_KINDS[SW.DEFAULT_CAST]) : null;
    const reaction = ["intercept", "riposte"].includes(maneuver?.reaction) ? maneuver.reaction : null;
    const threat = SW.THREATS[maneuver?.threat] ? maneuver.threat : "blow";
    const permitted = Array.isArray(maneuver?.defenses) ? maneuver.defenses.filter(d => SW.DEFENSES[d]) : [];
    const defenses = permitted.length ? [...permitted] : [...SW.THREATS[threat].defenses];
    const attackerSnapshot = {
      actorUuid: attacker?.actorUuid ?? "",
      tokenUuid: attacker?.tokenUuid ?? "",
      name: attacker?.name ?? "",
      isPlayer: !!attacker?.isPlayer,
      controllerUserIds: [...(attacker?.controllerUserIds ?? [])]
    };
    return {
      id,
      revision: 0,
      phase: "declared",
      coordinatorUserId,
      initiatingUserId,
      // The encounter the attack was declared in (0.23.0, ruling 237): the running Combat's id when
      // the attacker is a fighter in it, else "". An attack ends with its Combat; `expired` reads it.
      combatId: (typeof combatId === "string") ? combatId : "",
      // What this attack does to the Binds around it (0.27.0; combat/bind-rules.mjs,
      // `attackBindPlan`): null until every die is in, then decided once, before the first result
      // card, and kept here so each pairing reads the same answer and a coordinator rebuilt in the
      // middle of the resolution does not decide it again from Binds that are already gone.
      bind: null,
      attacker: attackerSnapshot,
      maneuver: {
        source,
        weaponId: maneuver?.weaponId ?? null,
        weaponName: maneuver?.weaponName ?? "",
        strike,
        glyph: maneuver?.glyph ?? SW.ACTION_GLYPHS[(kind ?? castKind)?.cost] ?? "",
        label: maneuver?.label ?? "",
        // 0.52.0: the Maneuver this Strike is a part of, by name, for the card to say (rules/parts.mjs).
        partOf: (typeof maneuver?.partOf === "string") ? maneuver.partOf.slice(0, 80) : "",
        // Which part of which use, so a Blow cancelled before any die can give it back (the review).
        part: (maneuver?.part && Number.isInteger(maneuver.part.index))
          ? { nonce: String(maneuver.part.nonce ?? ""), index: maneuver.part.index } : null,
        thrown: maneuver?.thrown ?? null,
        prepared: !!maneuver?.prepared,
        free: !!maneuver?.free || (reaction === "riposte"),
        attackId: maneuver?.attackId ?? null,
        // Whether the Blow is ranged: a melee-only Reaction (Slip the Line, Parry, Deflecting
        // Palms; PHB v4.21) answers a melee Blow alone. A Cast is never melee.
        ranged: (source === "spell") ? true : !!maneuver?.ranged,
        // 0.29.0: the Strike used a shot from a ranged weapon (attack-source.mjs, `resolveSource`).
        // The coordinator takes it from the weapon as the Blow is declared and gives it back when
        // the Blow is cancelled before any die: one writer, in the order of the records. `unloaded`
        // is the other answer: the weapon was empty, the Strike goes on, and the attacker's client
        // says so on a card.
        shot: (source === "weapon") && !!maneuver?.shot,
        unloaded: (source === "weapon") && !!maneuver?.unloaded,
        // 0.12.0: a Reaction Strike (Intercept, the Riposte) is answered by a basic Defense alone
        // (a Reaction never triggers a Reaction); the Threat names the two Defenses that answer.
        reaction,
        basicOnly: !!reaction || !!maneuver?.basicOnly,
        threat,
        defenses,
        spell,
        // The attack's traits (0.14.0): the weapon's, the attack Item's or the spell Talent's, as
        // declared, for the Automation rules' `IF(Trait=...)` on the defender's side.
        traits: Array.isArray(maneuver?.traits) ? maneuver.traits.map(t => String(t)) : [],
        // 0.53.0: what the declaration was paid at, a Condition's raise included, and why (the
        // words a card prints). The attacker pays this number and a Blow cancelled before any die
        // returns it (attack-source.mjs, `maneuverFrom` and `costOf`). Null on a record with none.
        cost: ((maneuver?.cost !== null) && (maneuver?.cost !== undefined) && Number.isFinite(Number(maneuver.cost)))
          ? Math.max(0, Number(maneuver.cost)) : null,
        raised: (typeof maneuver?.raised === "string") ? maneuver.raised.replace(/[<>&"]/g, "").slice(0, 120) : ""
      },
      targets: targets.map((target, index) => {
        const snapshot = {
          actorUuid: target.actorUuid ?? "",
          tokenUuid: target.tokenUuid ?? "",
          name: target.name ?? "",
          isPlayer: !!target.isPlayer,
          controllerUserIds: [...(target.controllerUserIds ?? [])]
        };
        const who = AttackWorkflow.rollerFor({ attacker: attackerSnapshot, defender: snapshot });
        return {
          id: target.id ?? `t${index + 1}`,
          ...snapshot,
          committed: false,
          revealed: null,
          roller: who.roller,
          rollType: who.rollType,
          roll: null,
          outcome: null,
          threshold: null,
          // COVER (0.47.0; ./cover-rules.mjs): what this defender has against this attack. The
          // coordinator fills it as the attack is declared (what the system finds) and the GM
          // may set it. THE THRESHOLD ABOVE STAYS FREE OF IT: the bonus is added wherever the
          // number is read (`coverOf`), so a change after the reveal needs no recount.
          cover: isCoverRecord(target.cover) ? clone(target.cover) : null,
          resolutionMessageId: null,
          // AWARENESS (0.48.0; ruling 536): the attacker is Hidden or Undetected TO THIS DEFENDER
          // as the attack is declared, so it answers with a basic Defense alone (`profileFor`).
          // The coordinator fills it. Nothing secret: the defender's own prompt says so.
          unaware: target.unaware === true,
          // The attacker struck at a square and this defender stood in it (ruling 554).
          guessed: target.guessed === true
        };
      }),
      attackRoll: null,
      log: [],
      messageId: null
    };
  }

  /* -------------------------------------------- */
  /*  The profile                                 */
  /* -------------------------------------------- */

  /**
   * What the defenders of a Maneuver may answer with (0.12.0): the two Defenses its Threat permits
   * (a Blow Evade or Guard; a spell's Threat, or the Defenses its sheet names), whether only a
   * basic Defense answers (a Reaction Strike), whether the melee-only Reactions apply, and whether
   * the resolution offers Position (never for a spell). A record from before 0.12.0 names none of
   * this and reads as a Blow.
   *
   * FOR ONE DEFENDER (0.48.0; ruling 536, Mike: "A basic Defense only"): hand the target row in
   * as well, and a defender the attacker is Hidden or Undetected to (`target.unaware`) answers
   * with a basic Defense alone, whatever the Maneuver. `unaware` says that was why. With no
   * target the answer is the Maneuver's own, as it always was.
   * @param {object} maneuver
   * @param {object|null} [target]  One of the workflow's target rows.
   * @returns {{defenses: string[], basicOnly: boolean, unaware: boolean, melee: boolean, canPosition: boolean, source: string}}
   */
  static profileFor(maneuver, target = null) {
    const m = maneuver ?? {};
    const source = m.source ?? "weapon";
    const threat = SW.THREATS[m.threat] ? m.threat : "blow";
    const named = Array.isArray(m.defenses) ? m.defenses.filter(d => SW.DEFENSES[d]) : [];
    const unaware = target?.unaware === true;
    return {
      source,
      defenses: named.length ? [...named] : [...SW.THREATS[threat].defenses],
      basicOnly: !!m.basicOnly || !!m.reaction || unaware,
      unaware,
      melee: (source !== "spell") && !m.ranged,
      canPosition: source !== "spell"
    };
  }

  /* -------------------------------------------- */
  /*  Phases                                      */
  /* -------------------------------------------- */

  /** May a workflow in `from` move to `to`? */
  static canTransition(from, to) {
    return (TRANSITIONS[from] ?? []).includes(to);
  }

  /**
   * Move a workflow to its next phase, or throw: an illegal transition is a programming error,
   * never something the table should see.
   * @param {object} workflow
   * @param {string} to
   * @returns {object} the workflow
   */
  static transition(workflow, to) {
    if (!AttackWorkflow.canTransition(workflow.phase, to)) {
      throw new Error(`STARWROUGHT | attack workflow ${workflow.id}: no transition ${workflow.phase} -> ${to}`);
    }
    workflow.phase = to;
    return workflow;
  }

  /** Finished: complete or cancelled. */
  static isTerminal(phase) {
    return TERMINAL_PHASES.includes(phase);
  }

  /** Still in play. */
  static isLive(workflow) {
    return !!workflow && PHASES.includes(workflow.phase) && !TERMINAL_PHASES.includes(workflow.phase);
  }

  /** Is this request allowed in this phase? Unknown actions are not. */
  static actionAllowed(action, phase) {
    const spec = ACTIONS[action];
    if (!spec) return false;
    if (spec.phases === null) return true;
    return spec.phases.includes(phase);
  }

  /** Is this request one of the GM controls? */
  static actionNeedsGm(action) {
    return !!ACTIONS[action]?.gm;
  }

  /* -------------------------------------------- */
  /*  Who rolls                                   */
  /* -------------------------------------------- */

  /**
   * Who throws the die for a pairing (brief, "Who rolls"; PHB v4.10: the players roll everything).
   *  - A player-controlled attacker rolls Attack, once for each defender (0.26.0; PHB v4.25, Area
   *    Attacks: "the PC rolls once per target", and Mike's ruling that every attack at several
   *    targets is read the same way; through 0.25.0 one die was read against every defender).
   *    Player against player is not an opposed roll.
   *  - An adversary's Blow at a player-controlled defender: the defender rolls Defense against the
   *    adversary's Attack Threshold.
   *  - Adversary against adversary: isolated. The GM rolls the attacker's Attack flat (the
   *    adversary model has no attack modifier) against the defender's Threshold through the same
   *    engine. Flagged `isolated` so nothing about it shapes the player-facing path.
   * @param {{attacker: {isPlayer: boolean}, defender?: {isPlayer: boolean}, target?: {isPlayer: boolean}}} pairing
   * @returns {{roller: "attacker"|"defender", rollType: "attack"|"defense", isolated: boolean}}
   */
  static rollerFor(pairing) {
    const attackerIsPlayer = !!pairing?.attacker?.isPlayer;
    const defender = pairing?.defender ?? pairing?.target ?? null;
    const defenderIsPlayer = !!defender?.isPlayer;
    if (attackerIsPlayer) return { roller: "attacker", rollType: "attack", isolated: false };
    if (defenderIsPlayer) return { roller: "defender", rollType: "defense", isolated: false };
    return { roller: "attacker", rollType: "attack", isolated: true };
  }

  /* -------------------------------------------- */
  /*  Pairings                                    */
  /* -------------------------------------------- */

  /** One target row by its id. */
  static targetOf(workflow, targetId) {
    return workflow?.targets?.find(t => t.id === targetId) ?? null;
  }

  /**
   * What a pairing's cover comes to against this attack (0.47.0; ./cover-rules.mjs, `coverFor`):
   * the Zones covered, the grade, the bonus and whether it counts, by the attack's Threat and
   * the Defense that answers. The one reading for the coordinator, the card and the Combat
   * window. `defense` is the revealed one unless another is asked about (a preview).
   * @param {object} workflow  The record, or its public state.
   * @param {object} target
   * @param {{defense?: string|null}} [options]
   */
  static coverOf(workflow, target, { defense = undefined } = {}) {
    return coverFor(target?.cover ?? null, {
      threat: workflow?.maneuver?.threat ?? "blow",
      defense: (defense === undefined) ? (target?.revealed?.defense ?? null) : defense
    });
  }

  /** Has every defender committed? (The reveal fires the moment this is true.) */
  static allCommitted(workflow) {
    return !!workflow?.targets?.length && workflow.targets.every(t => !!t.committed);
  }

  /** Has every pairing its roll? (Resolution fires the moment this is true.) */
  static allRolled(workflow) {
    return !!workflow?.targets?.length && workflow.targets.every(t => !!t.roll);
  }

  /**
   * The roll a pairing resolves with: the pairing's own die, whoever threw it (0.26.0: the
   * attacker throws one for each defender). A record from before 0.26.0 kept the attacker's one
   * die on the workflow and a summary on each row; that die still reads for a card the upgrade
   * caught between its roll and its resolution.
   */
  static rollDataFor(workflow, target) {
    if (!workflow || !target) return null;
    if (target.roll?.roll) return target.roll;
    return (target.roller === "attacker") ? (workflow.attackRoll ?? null) : (target.roll ?? null);
  }

  /**
   * Is a die thrown against `expected` still good for this pairing (0.26.0)? A die is built
   * against the answer the reveal made public, so it is stale only when that answer is newer than
   * the revision it was thrown at: a sibling's die landing first, or another GM taking the attack
   * up, moves the workflow's revision and changes nothing this die was read against. (Reset
   * defenses is refused once the dice are being thrown, so the answer cannot change under an open
   * roll dialog.)
   * @param {object} target
   * @param {number} expected  The workflow's revision when the roll began.
   * @returns {boolean}
   */
  static rollCurrent(target, expected) {
    const revealedAt = target?.revealed?.revision;
    if (!Number.isInteger(expected) || !Number.isInteger(revealedAt)) return false;
    return expected >= revealedAt;
  }

  /* -------------------------------------------- */
  /*  Outstanding actions                         */
  /* -------------------------------------------- */

  /**
   * What this user still has to do on a workflow (brief, "Outstanding actions"): the prompt lists
   * these, the card shows the viewer's one, and Resend prompts re-emits them.
   *  - `defending`: `defend` for each uncommitted player-controlled defender this user controls;
   *    `gmDefend` for each uncommitted adversary defender, the GM's to declare; `gmDefendAbsent`
   *    (0.12.0) for the GM on each uncommitted player-controlled defender the GM does not control,
   *    so an absent player's character is answered for explicitly, never by a default.
   *  - `rolling`: `rollAttack` for each pairing that waits on the attacker's die (0.26.0: one die
   *    for each defender); `rollDefense` for each pairing whose defender rolls.
   *  - Any other phase: nothing. The coordinator does the resolving.
   * @param {object} workflow            A workflow record or its public projection.
   * @param {{id: string, isGM: boolean}} user
   * @returns {Array<{workflowId: string, kind: string, targetId: string}>}
   */
  static outstandingFor(workflow, user) {
    const out = [];
    if (!workflow || !user || !Array.isArray(workflow.targets)) return out;
    const workflowId = workflow.id;

    if (workflow.phase === "defending") {
      for (const target of workflow.targets) {
        if (target.committed) continue;
        if (target.isPlayer) {
          if (controls(user, target)) out.push({ workflowId, kind: "defend", targetId: target.id });
          else if (user.isGM) out.push({ workflowId, kind: "gmDefendAbsent", targetId: target.id });
        } else if (user.isGM) {
          out.push({ workflowId, kind: "gmDefend", targetId: target.id });
        }
      }
      return out;
    }

    if (workflow.phase === "rolling") {
      for (const target of workflow.targets) {
        if (target.roll || target.outcome) continue;
        if (target.roller === "attacker") {
          // One die for each defender (0.26.0), so one row for each pairing still waiting.
          if (controls(user, workflow.attacker)) {
            out.push({ workflowId, kind: "rollAttack", targetId: target.id });
          }
        } else if (controls(user, target)) {
          out.push({ workflowId, kind: "rollDefense", targetId: target.id });
        }
      }
    }
    return out;
  }

  /**
   * The defenders nobody connected can answer for (0.12.0, ruling 162): with no GM connected, an
   * uncommitted adversary waits for one; nothing answers in its place. The caller passes whether
   * a GM is active, since this module reads no Foundry global.
   * @param {object} workflow
   * @param {{gmActive: boolean}} options
   * @returns {object[]} the waiting target rows
   */
  static waitingForGm(workflow, { gmActive } = {}) {
    if (gmActive || (workflow?.phase !== "defending")) return [];
    return (workflow.targets ?? []).filter(t => !t.committed && !t.isPlayer);
  }

  /* -------------------------------------------- */
  /*  Visibility                                  */
  /* -------------------------------------------- */

  /**
   * May this user see a defender's Threshold (brief, "Visibility")? An adversary's never: players
   * see outcomes, not the number, so it is not even projected. A player-controlled defender's is
   * the defender's own and the GM's always, and the attacker's only when the world setting
   * `attackShowPcThresholds` is on. `user === null` is the shared projection (the card's flags and
   * the state broadcast): it carries a character's Threshold, and the render hook prunes it per
   * viewer; an adversary's is still withheld there.
   * @param {object} workflow
   * @param {object} target
   * @param {{id: string, isGM: boolean}|null} user
   * @param {{showPcThresholds?: boolean}} [policy]
   * @returns {boolean}
   */
  static thresholdVisibleTo(workflow, target, user, { showPcThresholds = false } = {}) {
    if (!target?.isPlayer) return false;
    if (target.threshold === null || target.threshold === undefined) return false;
    if (user === null) return true;
    if (!user) return false;
    if (user.isGM) return true;
    if ((target.controllerUserIds ?? []).includes(user.id)) return true;
    if (showPcThresholds && (workflow?.attacker?.controllerUserIds ?? []).includes(user.id)) return true;
    return false;
  }

  /**
   * Is an unfinished attack over (0.23.0, ruling 237; Mike: an unfinished attack is cancelled when
   * its Combat is deleted, and a reload resumes only attacks of a Combat that still exists)? The one
   * reading, asked when a world loads and when a Combat is deleted:
   *  - a finished attack (complete or cancelled) is never expired, it is simply done;
   *  - an attack declared in an encounter is expired once that Combat is gone;
   *  - an attack with no Combat (declared outside an encounter, or written before 0.23.0) is expired
   *    unless another connected user is coordinating it right now (ruling 238): a player who
   *    reloads in the middle of someone else's attack must not drop it, and neither must a GM who
   *    logs in while a player's client holds a Blow waiting for one.
   * Pure: the caller says whether the Combat exists and who is connected.
   * @param {object|null} record
   * @param {{combatExists?: boolean, heldElsewhere?: boolean}} [facts]
   * @returns {boolean}
   */
  static expired(record, { combatExists = false, heldElsewhere = false } = {}) {
    if (!record) return true;
    if (TERMINAL_PHASES.includes(record.phase)) return false;
    if (record.combatId) return !combatExists;
    return !heldElsewhere;
  }

  /**
   * The public projection of a workflow (brief, "Data shapes"): what the card's flags and the
   * state broadcast carry, and what a client may hold. Whatever else the coordinator keeps on its
   * record (a `private` map of commitments before the reveal, an adversary's Threshold) is left
   * behind here: the projection is built field by field, never by copying the record.
   * @param {object} workflow
   * @param {{id: string, isGM: boolean}|null} [user]  The viewer; null for the shared projection.
   * @param {{showPcThresholds?: boolean}} [policy]
   * @returns {object|null}
   */
  static projectFor(workflow, user = null, policy = {}) {
    if (!workflow) return null;
    return {
      id: workflow.id,
      revision: workflow.revision ?? 0,
      phase: workflow.phase,
      coordinatorUserId: workflow.coordinatorUserId ?? null,
      initiatingUserId: workflow.initiatingUserId ?? null,
      combatId: workflow.combatId ?? "",
      // The Bind plan (0.27.0): who was Bound, why each Bind ended and which Zone a Control held
      // open. Nothing in it is secret, and a reload must find it.
      bind: workflow.bind ? clone(workflow.bind) : null,
      attacker: clone(workflow.attacker),
      maneuver: clone(workflow.maneuver),
      targets: (workflow.targets ?? []).map(target => ({
        id: target.id,
        actorUuid: target.actorUuid ?? "",
        tokenUuid: target.tokenUuid ?? "",
        name: target.name ?? "",
        isPlayer: !!target.isPlayer,
        controllerUserIds: [...(target.controllerUserIds ?? [])],
        committed: !!target.committed,
        revealed: clone(target.revealed),
        roller: target.roller,
        rollType: target.rollType,
        roll: clone(target.roll),
        outcome: target.outcome ?? null,
        threshold: AttackWorkflow.thresholdVisibleTo(workflow, target, user, policy) ? target.threshold : null,
        // 0.47.0: nothing of a pairing's cover is secret (it is what stands on the map).
        cover: clone(target.cover ?? null),
        resolutionMessageId: target.resolutionMessageId ?? null,
        // 0.48.0: whether this defender could see the attack coming, and whether it was a guess.
        unaware: target.unaware === true,
        guessed: target.guessed === true
      })),
      attackRoll: clone(workflow.attackRoll),
      log: [...(workflow.log ?? [])],
      messageId: workflow.messageId ?? null
    };
  }
}
