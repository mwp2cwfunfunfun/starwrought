/**
 * Awareness, settled (0.48.0; rulings 533 to 560): what a Seek, a Hide and a Point Out change, worked
 * out ON THE ONE WRITER'S CLIENT (the active GM's; ./awareness.mjs) and nowhere else.
 *
 * ONE ROLL, READ AGAINST MANY CREATURES. The row is used on the ordinary road (documents/item.mjs):
 * it is paid, raised, counted and rolled as any Maneuver, and its check card is posted with
 *
 *   flags.starwrought.awareness = { word, tokenUuid }
 *
 * This client hears the card arrive, reads the roll off it, reads each creature's own number here
 * (a character's Threshold, an adversary's typed number; never one a player's client sent), works
 * out a degree for each creature (combat/awareness-rules.mjs), writes the records in one keyed
 * request, and says what happened in a card of its own:
 *
 *   SEEK   the seeker's Awareness, against the Stealth of each creature within 30 feet that is not
 *          Observed by it. A Success moves that creature one state toward Observed, a Critical
 *          Success two. The GM's card says every degree; the seeker's players get a card of what
 *          was found, or that nothing was (ruling 555).
 *   HIDE   the hider's Stealth, against the Awareness of each creature that can locate it and that
 *          it has Concealment or at least Lesser Cover from (the map's reader, canvas/perception.mjs,
 *          so this screen must be showing the scene). A Success makes it Hidden to that creature.
 *          The GM alone is told (ruling 538, Mike: "The GM only").
 *   POINT OUT  no roll: the creature pointed at becomes Hidden rather than Undetected, or Concealed
 *          rather than Hidden, to each ally of the pointer that can hear or see it.
 *
 * A FIGHTER'S OWN MOVE (`settleMove`): the mover's client says a move was made, with the Sneak's
 * roll when it was one, and what every other creature now knows of the mover is judged where the
 * move ends. Moving without Sneak while Hidden is detected (ruling 537); a Sneak's one Stealth
 * roll is read against the Awareness of each creature the mover was Hidden or Undetected to;
 * ending in the open is detected whatever the roll; a stored Concealed ends with the cover and
 * the concealment (ruling 548). Only in an encounter (ruling 550). The GM alone is told.
 *
 * AN ADVERSARY'S SEEK, HIDE AND SNEAK ARE ROLLED BY THE PLAYERS (ruling 541, Mike: "The players roll"):
 * a request card names each creature a player runs that is concerned, its player rolls the other
 * side's check (Stealth against a Seek, Awareness against a Hide), and this client reads that roll
 * against the adversary's own number and turns the degree round
 * (./cards/awareness-request.mjs draws the card and makes the roll).
 *
 * "WRONG-FOOTED TO THAT CREATURE UNTIL YOUR NEXT OPPORTUNITY" (a Critical Failure on Hide) is held
 * for the pair beside its record (helpers/awareness.mjs, `wrongFootedBetween`), only in an
 * encounter (ruling 557), and ended here as the hider's next Opportunity begins, by the clock's
 * one sweep (rules/effects-state.mjs, `addClockSweep`).
 *
 * THIS RUNS UNASKED, so nothing is taken on a card's word: the card's author must own the creature
 * that rolled (or be a GM), the creature must be a token of a scene, and a roll is settled once
 * (the record card names the roll it settled, and the request is keyed).
 *
 * A DIE THROWN AGAIN REPLACES THE FIRST (a Hero Point, a Talent's reroll): the GM's card of a
 * settled roll keeps what it wrote (`undo`: each record as it was before), and when the card of
 * the same roll thrown again arrives, those records are put back, where they still stand as the
 * first die left them, and the Wrong-Footed entries that card put on are taken off, BEFORE the new
 * die is read (`takeBack`). So a player who throws a failed Stealth again against an adversary's
 * Seek is read by the new die alone, and a Seek thrown again never steps a creature twice.
 */

import * as SW from "../config.mjs";
import { SwCheck } from "../dice/check.mjs";
import {
  OBSERVED, SEEK_RANGE, AWARENESS_MANEUVERS, canLocate, degreesAgainst, hideOutcome, isUnseen, knowsOf, moveOutcome, placeOf,
  pointedOut, readWrongFooted, seekSteps, staysUnseen, wrongFootedOver, areFoes, avoidOutcome
} from "../combat/awareness-rules.mjs";
import { awarenessOf, creatureInSquare, isCreatureToken, knownBetween, othersOf, stateBetween } from "../helpers/awareness.mjs";
import { addAwarenessHandler, applyAwareness, awarenessSettled, isAwarenessWriter, setWrongFooted } from "./awareness.mjs";
import { hidingFacts, perceivedAt, viewing, actingReveals } from "../canvas/perception.mjs";
import { gapBetween } from "../canvas/geometry.mjs";
import { postAwarenessCard, stateName } from "./cards/awareness.mjs";
import { postEncounterEnd } from "./cards/awareness-end.mjs";
import { resolveActor, resolveTokenDoc } from "./cards/shared.mjs";
import { sameBody } from "./cards/give.mjs";
import { immunityRecord } from "../rules/prevent.mjs";
import { addClockSweep, sayLine } from "../rules/effects-state.mjs";

const SYS = SW.SYSTEM_ID;
const SOCKET = `system.${SYS}`;
const L = key => game.i18n.localize(key);
const F = (key, data) => game.i18n.format(key, data);
const esc = value => foundry.utils.escapeHTML(String(value ?? ""));

/** The request card's kind (./cards/awareness-request.mjs draws it). */
export const AWARENESS_REQUEST = "awarenessRequest";

/** The words this module settles from a creature's own roll, as its card arrives. */
const ROLLED_WORDS = Object.freeze(["seek", "hide"]);

/** The words a request to the players may carry: those, and a Sneak, which is settled as it moves. */
const REQUEST_WORDS = Object.freeze([...ROLLED_WORDS, "sneak"]);

/* -------------------------------------------- */
/*  Small readers                                */
/* -------------------------------------------- */

/** The name of a Constellation, by its slug. */
function checkName(slug) {
  return SW.getConstellation(slug)?.name ?? String(slug ?? "");
}

/** A degree by its name. */
function degreeName(degree) {
  return L(SW.DEGREES[degree]?.label ?? "");
}

/** The roll a check card carries: its total and the die's own face, or null. */
function rollOf(message) {
  const source = message?.rolls?.[0];
  if (!source) return null;
  try {
    const roll = Roll.fromData(source.toJSON());
    const total = Number(roll.total);
    if (!Number.isFinite(total)) return null;
    return { total, natural: roll.dice?.[0]?.results?.[0]?.result ?? null };
  } catch {
    return null;
  }
}

/** The key of a Defense whose Constellation this slug is, or null. */
function defenseKeyOf(slug) {
  for (const [key, def] of Object.entries(SW.DEFENSES)) {
    if ((key === slug) || (def?.slug === slug)) return key;
  }
  return null;
}

/**
 * A creature's own number for a Constellation, as the roll of another creature meets it: a
 * Defense's Threshold through the fold every read of one uses (the roller as the other party, so
 * what the pair holds against each other counts); a Skill's as 10 and the creature's own check
 * total; an adversary's typed number, with what its Conditions put on it. Null when no number
 * comes back.
 * @param {Actor} actor                  Whose number.
 * @param {string} slug                  The Constellation.
 * @param {object} [options]
 * @param {Actor|null} [options.against]            The creature whose roll meets it.
 * @param {TokenDocument|null} [options.againstToken]
 * @param {string[]} [options.traits]    The Maneuver's traits.
 * @param {string|null} [options.check]  The Constellation that roll is of.
 * @returns {number|null}
 */
export function thresholdOf(actor, slug, { against = null, againstToken = null, traits = [], check = null } = {}) {
  if (!actor) return null;
  try {
    const defense = defenseKeyOf(slug);
    if (defense && (typeof actor.defenseThresholdFor === "function")) {
      const read = actor.defenseThresholdFor({
        defense, permitted: [defense],
        threat: { threat: "check", melee: false, traits: traits ?? [], check: check || null },
        attacker: againstToken ?? against ?? null
      });
      const n = Number(read?.threshold);
      return Number.isFinite(n) ? n : null;
    }
    if (actor.type === "character") {
      const total = SwCheck.previewTotal(actor, {
        kind: "check", slug,
        ...(against ? { targetActor: against, targetUuid: againstToken?.uuid ?? "" } : {})
      });
      return Number.isFinite(Number(total)) ? 10 + Number(total) : null;
    }
    const n = Number(actor.system?.checkNumber?.(slug)?.threshold);
    return Number.isFinite(n) ? n : null;
  } catch (err) {
    console.error(`STARWROUGHT | ${actor.name}'s number for ${slug} could not be read`, err);
    return null;
  }
}

/** The started Combat a token is a fighter in, by membership, or null. */
function fightOf(token) {
  for (const combat of game.combats ?? []) {
    if (!combat?.started) continue;
    const sceneId = token?.parent?.id ?? null;
    if (combat.combatants.some(c => (c.tokenId === token.id) && ((c.sceneId ?? combat.scene?.id ?? sceneId) === sceneId))) return combat;
  }
  return null;
}

/** The users a creature's players are: its owners who are no GM. */
function playersOf(actor) {
  return game.users.filter(u => !u.isGM && actor?.testUserPermission?.(u, "OWNER")).map(u => u.id);
}

/** The GM's card of a roll, a request's roll or a Point Out that this client has settled, or null. */
function settledCard(key) {
  if (!key) return null;
  for (const message of game.messages?.contents ?? []) {
    const own = message.flags?.[SYS];
    if ((own?.kind === "awareness") && (own.settles === key)) return message;
  }
  return null;
}

/** One settling at a time for a key, on this client. */
const working = new Map();

function once(key, task) {
  if (working.has(key)) return working.get(key);
  const run = Promise.resolve().then(task).finally(() => working.delete(key));
  working.set(key, run);
  return run;
}

/* -------------------------------------------- */
/*  Who is concerned                             */
/* -------------------------------------------- */

/**
 * The creatures a Seek or a Hide is read against, as this client can tell.
 *  - `seek`: every other creature within 30 feet that the seeker does not have Observed, by what
 *    it KNOWS (a creature the dark alone hides is found by light, not by looking harder). Never a
 *    token the players are not shown.
 *  - `hide`: every creature that can locate the hider and that it has Concealment or at least
 *    Lesser Cover from, which only the map can say: `told` is false on a screen that is not
 *    showing the scene.
 * @param {"seek"|"hide"} word
 * @param {TokenDocument} token  The seeker, or the hider.
 * @returns {{told: boolean, list: TokenDocument[]}}
 */
export function concernedBy(word, token) {
  if (!token?.parent || !isCreatureToken(token)) return { told: true, list: [] };
  if (word === "seek") {
    const list = othersOf(token).filter(other => {
      if (other.hidden || (knownBetween(other, token) === OBSERVED)) return false;
      try { return gapBetween(token, other) <= SEEK_RANGE; } catch { return false; }
    });
    return { told: true, list };
  }
  if (word === "hide") {
    const facts = hidingFacts(token);
    if (!facts) return { told: false, list: [] };
    return { told: true, list: facts.from.filter(f => staysUnseen({ cap: f.cap, cover: f.cover, sight: f.sight })).map(f => f.observer) };
  }
  return { told: true, list: [] };
}

/* -------------------------------------------- */
/*  What a result writes                         */
/* -------------------------------------------- */

/**
 * The operations, the Wrong-Footed entries and the GM's notes of one creature's degree.
 * @param {"seek"|"hide"} word
 * @param {TokenDocument} acting   The seeker, or the hider.
 * @param {TokenDocument} other    The creature the roll was read against.
 * @param {string} degree          The ACTING creature's degree.
 * @param {{combat: Combat|null, from: string|null}} context
 */
function outcomeOf(word, acting, other, degree, { combat = null } = {}) {
  const out = { operations: [], wrongFooted: [], notes: [] };
  if (word === "seek") {
    const steps = seekSteps(degree);
    // A creature a Seek brings from Undetected to Hidden is FOUND: the seeker knows where it is
    // (that is what Hidden means), so the record takes its place and the player's screen its
    // marker (the review of 0.48.0; through the first cut the record had no place, so the creature
    // was on the tracker and nowhere on the map, and "Strike at a square" had nothing to aim by).
    // The place is kept only where the result is Hidden (combat/awareness-rules.mjs, `nextRecord`).
    if (steps) out.operations.push({ subject: other.id, observer: acting.id, op: "step", steps, at: restingPlace(other) });
    if (degree === "critFail") out.notes.push(esc(F("STARWROUGHT.Awareness.seekCritFail", { creature: other.name, name: acting.name })));
    return out;
  }
  const result = hideOutcome(degree);
  if (result.hidden) out.operations.push({ subject: acting.id, observer: other.id, op: "hide" });
  if (result.wrongFooted) {
    if (combat) {
      out.wrongFooted.push({ subject: acting.id, observer: other.id, combat: combat.id, opened: combat._stats?.modifiedTime ?? null });
      out.notes.push(esc(F("STARWROUGHT.Awareness.wrongFootedOn", { name: acting.name, creature: other.name })));
    } else {
      out.notes.push(esc(F("STARWROUGHT.Awareness.wrongFootedOutside", { creature: other.name })));
    }
  }
  return out;
}

/**
 * Write what a settling gathered and say it: the records in one keyed request, then the GM's
 * card with what changed, then the Wrong-Footed entries, which name that card as the one that
 * says so. Null when the key was settled on this client already.
 * @returns {Promise<{card: ChatMessage|null, changes: object[]}|null>}
 */
async function writeAndSay(scene, gathered, { key, title, lines = [], actor = null, flags = {} }) {
  const result = await applyAwareness(scene, gathered.operations, { key });
  if (result?.repeated) return null;
  const changes = result?.changes ?? [];
  // What this card wrote, record by record, so the same roll thrown again can put it back.
  const undo = changes.map(c => ({ subject: c.subject, observer: c.observer, to: c.to, was: c.was ?? null }));
  const card = await postAwarenessCard({ scene, title, lines, changes, notes: gathered.notes, actor, flags: { ...flags, undo } });
  if (gathered.wrongFooted.length) {
    await setWrongFooted(scene, { on: gathered.wrongFooted.map(entry => ({ ...entry, from: card?.id ?? null })) });
  }
  return { card, changes };
}

/**
 * A die thrown again replaces the first: put back what the first die's card wrote, and take off
 * the Wrong-Footed entries it put on, before the new die is read. A record that something else
 * has changed since is left as it is (the rules' `restore`). Answers whether a settled first die
 * was found.
 * @param {Scene} scene
 * @param {string|null} replacedId  The check card the new one replaces (`rerollOf`).
 * @returns {Promise<boolean>}
 */
async function takeBack(scene, replacedId) {
  if (!scene || !replacedId) return false;
  const card = settledCard(`roll:${replacedId}`) ?? settledCard(`asked:${replacedId}`);
  if (!card) return false;
  const undo = Array.isArray(card.flags?.[SYS]?.undo) ? card.flags[SYS].undo : [];
  // The newest change first, so two changes to one record unwind in order.
  const operations = [...undo].reverse().map(u => ({ subject: u?.subject, observer: u?.observer, op: "restore", expect: u?.to, record: u?.was ?? null }));
  if (operations.length) await applyAwareness(scene, operations, { key: `undo:${card.id}` });
  const off = [];
  for (const token of scene.tokens) {
    const wf = awarenessOf(token)?.wf;
    if (!wf || (typeof wf !== "object")) continue;
    for (const [observer, raw] of Object.entries(wf)) {
      if (readWrongFooted(raw)?.from === card.id) off.push({ subject: token.id, observer });
    }
  }
  if (off.length) await setWrongFooted(scene, { off });
  return true;
}

/** "Tess finds Bandit: now Hidden." for each creature a Seek moved; "finds nothing" with none. */
function foundLines(scene, seeker, changes) {
  const lines = [];
  for (const change of changes ?? []) {
    if ((change.observer !== seeker.id) || (change.from === change.to)) continue;
    lines.push(esc(F("STARWROUGHT.Awareness.found", {
      name: seeker.name, creature: scene.tokens.get(change.subject)?.name ?? "?", state: stateName(change.to)
    })));
  }
  return lines.length ? lines : [esc(F("STARWROUGHT.Awareness.foundNothing", { name: seeker.name }))];
}

const TITLES = Object.freeze({
  seek: "STARWROUGHT.Awareness.seekTitle",
  hide: "STARWROUGHT.Awareness.hideTitle",
  "point-out": "STARWROUGHT.Awareness.pointTitle",
  sneak: "STARWROUGHT.Awareness.sneakTitle",
  avoid: "STARWROUGHT.Awareness.avoidTitle",
  search: "STARWROUGHT.Awareness.searchTitle"
});

/* -------------------------------------------- */
/*  A creature's own roll                        */
/* -------------------------------------------- */

/**
 * Settle the check card of a Seek or a Hide a creature rolled for itself. On the writer's client,
 * once for a card.
 * @param {ChatMessage} message
 * @returns {Promise<ChatMessage|null>}  The GM's card.
 */
export async function settleAwarenessRoll(message) {
  const own = message?.flags?.[SYS];
  const mark = own?.awareness;
  if (!isAwarenessWriter() || (own?.kind !== "check") || !ROLLED_WORDS.includes(mark?.word) || mark.from) return null;
  const token = resolveTokenDoc(mark.tokenUuid);
  const actor = token?.actor ?? null;
  const scene = token?.parent ?? null;
  if (!token || !actor || !scene || !isCreatureToken(token)) return null;
  // The roll is the creature's own: posted by one of its owners (or a GM), about that creature.
  const author = message.author ?? null;
  if (!author || !(author.isGM || actor.testUserPermission(author, "OWNER"))) return null;
  const rolledBy = resolveActor(own.actorUuid);
  if (!rolledBy || !sameBody(rolledBy, actor)) return null;
  const key = `roll:${message.id}`;
  return once(key, async () => {
    if (settledCard(key)) return null;
    const roll = rollOf(message);
    if (!roll) return null;
    const word = mark.word;
    const title = F(TITLES[word], { name: token.name });
    const flags = { settles: key, from: message.id, word };
    // The same roll thrown again: the first die's result goes before anybody is asked about.
    const again = await takeBack(scene, own.rerollOf ?? null);
    const concerned = concernedBy(word, token);
    if (!concerned.told) {
      return postAwarenessCard({ scene, title, notes: [esc(L("STARWROUGHT.Awareness.hideNotJudged"))], actor, flags });
    }
    const theirs = AWARENESS_MANEUVERS[word].against;
    const traits = Array.isArray(own.itemTraits) ? own.itemTraits : [];
    const against = [];
    for (const other of concerned.list) {
      const threshold = thresholdOf(other.actor, theirs, { against: actor, againstToken: token, traits, check: own.slug ?? AWARENESS_MANEUVERS[word].rolls });
      if (threshold !== null) against.push({ id: other.id, threshold });
    }
    const degrees = degreesAgainst(roll.total, roll.natural, against);
    const combat = fightOf(token);
    const gathered = { operations: [], wrongFooted: [], notes: again ? [esc(L("STARWROUGHT.Awareness.thrownAgain"))] : [] };
    const lines = [esc(F("STARWROUGHT.Awareness.rolled", { name: token.name, total: roll.total, check: checkName(own.slug ?? AWARENESS_MANEUVERS[word].rolls) }))];
    for (const entry of degrees) {
      const other = scene.tokens.get(entry.id);
      if (!other) continue;
      lines.push(esc(F("STARWROUGHT.Awareness.against", { creature: other.name, check: checkName(theirs), threshold: entry.threshold, degree: degreeName(entry.degree) })));
      const out = outcomeOf(word, token, other, entry.degree, { combat });
      gathered.operations.push(...out.operations);
      gathered.wrongFooted.push(...out.wrongFooted);
      gathered.notes.push(...out.notes);
    }
    if (!degrees.length) {
      gathered.notes.push(esc(F((word === "seek") ? "STARWROUGHT.Awareness.seekNobody" : "STARWROUGHT.Awareness.hideNobody", { name: token.name, feet: SEEK_RANGE })));
    }
    const said = await writeAndSay(scene, gathered, { key, title, lines, actor, flags });
    if (!said) return null;
    // The seeker's players are told what was found, or that nothing was (ruling 555).
    if (word === "seek") {
      const players = playersOf(actor);
      if (players.length) {
        await postAwarenessCard({
          scene, title, lines: foundLines(scene, token, said.changes), actor,
          flags: { from: message.id, word, audience: "seeker" },
          to: [...players, ...ChatMessage.getWhisperRecipients("GM").map(u => u.id)]
        });
      }
    }
    return said.card;
  });
}

/* -------------------------------------------- */
/*  A roll the players made for an adversary's   */
/* -------------------------------------------- */

/** The record a request card carries, when its author may have posted it; else null. */
export function requestRecordOf(message) {
  const own = message?.flags?.[SYS];
  const record = own?.awarenessRequest;
  if ((own?.kind !== AWARENESS_REQUEST) || !record || !REQUEST_WORDS.includes(record.word)) return null;
  const user = resolveActor(record.userUuid);
  const author = message.author ?? null;
  if (!user || !author || !(author.isGM || user.testUserPermission(author, "OWNER"))) return null;
  return record;
}

/** The roll cards that answer a request for one creature, oldest first. */
export function requestRolls(requestId, tokenId) {
  const out = [];
  for (const message of game.messages?.contents ?? []) {
    const own = message.flags?.[SYS];
    if ((own?.kind === "check") && (own.awareness?.from === requestId) && (own.awareness?.tokenId === tokenId)) out.push(message);
  }
  return out;
}

/**
 * Settle one player's roll for an adversary's Seek or Hide (ruling 541). The player rolled the
 * other side's check; the adversary's own number is read here, and the degree turned round.
 * @param {ChatMessage} message  The player's check card.
 * @returns {Promise<ChatMessage|null>}
 */
export async function settleRequestedRoll(message) {
  const own = message?.flags?.[SYS];
  const mark = own?.awareness;
  if (!isAwarenessWriter() || (own?.kind !== "check") || !mark?.from || !mark.tokenId) return null;
  const requestMessage = game.messages.get(mark.from);
  const request = requestRecordOf(requestMessage);
  if (!request) return null;
  const row = (request.rows ?? []).find(r => r.tokenId === mark.tokenId);
  const acting = resolveTokenDoc(request.userTokenUuid);
  const scene = acting?.parent ?? null;
  const other = scene?.tokens?.get(mark.tokenId) ?? null;
  if (!row || !acting || !other || !isCreatureToken(acting) || !isCreatureToken(other)) return null;
  // The roll is that creature's own: posted by one of its owners (or a GM), about that creature.
  const author = message.author ?? null;
  if (!author || !(author.isGM || other.actor.testUserPermission(author, "OWNER"))) return null;
  const rolledBy = resolveActor(own.actorUuid);
  if (!rolledBy || !sameBody(rolledBy, other.actor)) return null;
  // One request gives one roll for each creature: the first card stands, or THE SETTLED ROLL
  // thrown again. Through the first cut a second roll, which is ignored, could be thrown again
  // and that die was settled on top of the first (the review of 0.48.0): only a roll whose own
  // record card stands may be replaced.
  const cards = requestRolls(mark.from, mark.tokenId);
  const rethrown = !!own.rerollOf && cards.some(card => card.id === own.rerollOf) && !!settledCard(`asked:${own.rerollOf}`);
  if (cards.length && (cards[0].id !== message.id) && !rethrown) return null;
  const key = `asked:${message.id}`;
  return once(key, async () => {
    if (settledCard(key)) return null;
    const roll = rollOf(message);
    if (!roll) return null;
    const word = request.word;
    // The adversary's own number, for what IT rolls; the player rolled the other side's check.
    const acts = AWARENESS_MANEUVERS[word].rolls;
    const answers = AWARENESS_MANEUVERS[word].against;
    const threshold = thresholdOf(acting.actor, acts, { against: other.actor, againstToken: other, traits: request.traits ?? [], check: answers });
    if (threshold === null) return null;
    const [entry] = degreesAgainst(roll.total, roll.natural, [{ id: other.id, threshold }], { inverted: true });
    if (!entry) return null;
    const title = F(TITLES[word], { name: acting.name });
    const lines = [
      esc(F("STARWROUGHT.Awareness.rolled", { name: other.name, total: roll.total, check: checkName(answers) })),
      esc(F("STARWROUGHT.Awareness.againstTheirs", { name: acting.name, check: checkName(acts), threshold, degree: degreeName(entry.degree) }))
    ];
    // The same roll thrown again: the first die's result goes before this one is read.
    const again = await takeBack(scene, own.rerollOf ?? null);
    // What the request found may have moved while the player rolled: a Hide still needs the
    // creature to be one that can locate the hider; a Seek, one the seeker has not Observed.
    // A Sneak: the sneaker is still Hidden or Undetected to this creature.
    const stands = (word === "hide") ? canLocate(stateBetween(acting, other))
      : (word === "sneak") ? isUnseen(knownBetween(acting, other))
        : (knownBetween(other, acting) !== OBSERVED);
    const gathered = !stands ? { operations: [], wrongFooted: [], notes: [esc(L("STARWROUGHT.Awareness.requestMoved"))] }
      : (word === "sneak") ? sneakAnswered(acting, other, entry.degree, { creep: request.creep === true, combat: fightOf(acting) })
        : outcomeOf(word, acting, other, entry.degree, { combat: fightOf(acting) });
    if (again) gathered.notes.unshift(esc(L("STARWROUGHT.Awareness.thrownAgain")));
    const said = await writeAndSay(scene, gathered, { key, title, lines, actor: acting.actor, flags: { settles: key, from: message.id, request: mark.from, word } });
    return said?.card ?? null;
  });
}

/* -------------------------------------------- */
/*  A fighter's own move                         */
/* -------------------------------------------- */

/**
 * Where a move ends: this client's own copy of the movement when it is the one the mover's client
 * named (so the place is not taken on a player's word), else what that client said, else where
 * the token was sent. Never where the token is drawn: its document reports the place it has
 * glided to so far.
 */
function endOf(mover, message) {
  try {
    const movement = mover.movement ?? null;
    const ids = movement ? [movement.id, ...(movement.chain ?? [])].filter(Boolean) : [];
    if (movement && message?.movementId && ids.includes(message.movementId)) {
      const end = placeOf(movement.pending?.waypoints?.at(-1) ?? movement.destination ?? null);
      if (end) return end;
    }
  } catch {
    // A movement with no such fields: what the mover's client said stands.
  }
  return placeOf(message?.destination) ?? restingPlace(mover);
}

/** Where a token was last sent, whatever it has glided to. */
function restingPlace(token) {
  const source = token?._source ?? {};
  return {
    x: Number(source.x ?? token?.x) || 0,
    y: Number(source.y ?? token?.y) || 0,
    elevation: Number(source.elevation ?? token?.elevation) || 0
  };
}

/** The same roll thrown again, the newest: a die thrown again stands in the first's place. */
function newestThrow(card) {
  let current = card;
  for (let i = 0; current && (i < 10); i++) {
    const next = game.messages.contents.find(m => (m.flags?.[SYS]?.kind === "check") && (m.flags[SYS].rerollOf === current.id));
    if (!next) break;
    current = next;
  }
  return current;
}

/** Has a move already been settled as the Sneak one of these cards rolled? One roll, one move. */
function sneakUsed(ids) {
  return game.messages.contents.some(m => {
    const own = m.flags?.[SYS];
    return (own?.kind === "awareness") && Array.isArray(own.sneakCards) && own.sneakCards.some(id => ids.includes(id));
  });
}

/**
 * The Sneak a move was, as the mover's client says and this client can CHECK (0.48.0; ruling 551):
 *  - a creature's own: the roll's card, a check card of the word `sneak` for this token, posted
 *    by one of the creature's owners about that creature, and used by no move before; the same
 *    roll thrown again stands in its place;
 *  - an adversary's, which throws no die (ruling 541): any creature that is no character, said
 *    by the GM or by its owner. The players roll once it has moved.
 * Null for anything else, and the move is then no Sneak.
 */
function sneakOf(message, mover, sender) {
  const spec = message?.sneak;
  if (!spec || (typeof spec !== "object")) return null;
  if (spec.card) {
    const named = game.messages.get(String(spec.card)) ?? null;
    const card = newestThrow(named);
    const own = card?.flags?.[SYS];
    const mark = own?.awareness;
    if (!named || !card || (own?.kind !== "check") || (mark?.word !== "sneak") || mark.from || (mark.tokenUuid !== mover.uuid)) return null;
    const author = card.author ?? null;
    if (!author || !(author.isGM || mover.actor.testUserPermission(author, "OWNER"))) return null;
    const rolledBy = resolveActor(own.actorUuid);
    if (!rolledBy || !sameBody(rolledBy, mover.actor)) return null;
    const cards = [...new Set([named.id, card.id])];
    if (sneakUsed(cards)) return null;
    const roll = rollOf(card);
    if (!roll) return null;
    return {
      roll, creep: mark.creep === true, cards,
      slug: own.slug ?? AWARENESS_MANEUVERS.sneak.rolls,
      traits: Array.isArray(own.itemTraits) ? own.itemTraits : []
    };
  }
  // Whatever is no character throws no die for a Sneak, a companion a player runs included
  // (documents/item.mjs sends every such creature down that road, and it has paid): through the
  // first cut only a GM's creature that no player owns was believed, so a player's companion that
  // Sneaked was judged as having moved openly (the review of 0.48.0). The sender owns the mover
  // (`settleMove` asked), and a character's Sneak always has its card.
  if (mover.actor.type !== "character") {
    return { adversary: true, creep: spec.creep === true, itemUuid: String(spec.itemUuid ?? "") };
  }
  return null;
}

/**
 * A SNEAK'S DIE THROWN AGAIN AFTER ITS MOVE WAS JUDGED changes nothing: the move was read on the
 * die that stood when it was made (`newestThrow`), and one roll is one move. Through the first
 * cut that was silent, so a reroll looked as if it had counted (the review of 0.48.0). The GM is
 * told, and sets what each creature knows by hand if the new die should stand.
 * @param {ChatMessage} message  A check card of the word `sneak` that replaces another.
 * @returns {Promise<ChatMessage|null>}
 */
async function sneakThrownLate(message) {
  const own = message?.flags?.[SYS];
  if (!isAwarenessWriter() || (own?.kind !== "check") || (own.awareness?.word !== "sneak") || own.awareness.from || !own.rerollOf) return null;
  // Every die this one stands in the place of, back to the first.
  const earlier = [];
  let id = own.rerollOf;
  for (let i = 0; id && (i < 10); i++) {
    earlier.push(id);
    id = game.messages.get(id)?.flags?.[SYS]?.rerollOf ?? null;
  }
  if (!sneakUsed(earlier)) return null;
  const token = resolveTokenDoc(own.awareness.tokenUuid);
  if (!token?.parent || !isCreatureToken(token)) return null;
  return postAwarenessCard({
    scene: token.parent, title: F(TITLES.sneak, { name: token.name }), actor: token.actor,
    notes: [esc(F("STARWROUGHT.Awareness.sneakThrownLate", { name: token.name }))],
    flags: { from: message.id, word: "sneak" }
  });
}

/**
 * Write one creature's part of a move into what is gathered: the record's change, the
 * Wrong-Footed entry, and whose name goes under which reason.
 */
function moveWrites(gathered, why, { mover, other, out, at, combat }) {
  if (out.to === OBSERVED) gathered.operations.push({ subject: mover.id, observer: other.id, op: "reveal" });
  else if (out.to === "hidden") gathered.operations.push({ subject: mover.id, observer: other.id, op: "set", state: "hidden", at });
  if (out.wrongFooted) {
    if (combat) {
      gathered.wrongFooted.push({ subject: mover.id, observer: other.id, combat: combat.id, opened: combat._stats?.modifiedTime ?? null });
      gathered.notes.push(esc(F("STARWROUGHT.Awareness.wrongFootedOn", { name: mover.name, creature: other.name })));
    } else {
      gathered.notes.push(esc(F("STARWROUGHT.Awareness.wrongFootedOutside", { creature: other.name })));
    }
  }
  if (Array.isArray(why[out.why])) why[out.why].push(other.name);
}

/** The reasons of a move, as the GM's notes: who detected it for moving openly, who it ended in the open to, who it is no longer Concealed to, who was too far. */
function moveNotes(why, mover) {
  const notes = [];
  const say = (key, names) => { if (names.length) notes.push(esc(F(key, { name: mover.name, creatures: names.join(", ") }))); };
  say("STARWROUGHT.Awareness.moveUnsneaked", why.unsneaked);
  say("STARWROUGHT.Awareness.moveOpen", why.open);
  say("STARWROUGHT.Awareness.moveBare", why.bare);
  say("STARWROUGHT.Awareness.moveFar", why.far);
  return notes;
}

/**
 * Tell the one writer that a fighter has made a move of its own (the mover's client, once the
 * move is charged; documents/movement.mjs). With no GM connected nothing is settled (ruling 552).
 * @param {object} spec
 * @param {TokenDocument} spec.token
 * @param {string|null} [spec.movementId]   The movement's id, which names the move once.
 * @param {{x: number, y: number, elevation?: number}|null} [spec.destination]  Where it ends.
 * @param {{card: string, creep: boolean, itemUuid?: string}|null} [spec.sneak]  The Sneak it was.
 */
export function requestMoveSettle({ token, movementId = null, destination = null, sneak = null } = {}) {
  const scene = token?.parent ?? null;
  const gm = game.users.activeGM;
  if (!scene || !gm) return false;
  const message = {
    type: "awareness:moved", to: gm.id, sceneId: scene.id, tokenId: token.id,
    movementId: movementId ?? null, destination: destination ?? null, sneak: sneak ?? null, key: foundry.utils.randomID()
  };
  if (isAwarenessWriter()) settleMove(message, game.user).catch(err => console.error("STARWROUGHT | who perceives a mover could not be settled", err));
  else game.socket.emit(SOCKET, message, { recipients: [gm.id] });
  return true;
}

/**
 * SETTLE A FIGHTER'S OWN MOVE (0.48.0; rulings 537, 548, 550 and 551), on the writer's client,
 * once for the whole move: what every other creature now knows of the mover, judged where the
 * move ENDS (combat/awareness-rules.mjs, `moveOutcome`).
 *  - Only in an encounter, for a creature that fights in it (ruling 550).
 *  - A move that was no Sneak is detected by whoever the mover was Hidden or Undetected to.
 *  - A Sneak's one roll is read against the Awareness of each such creature; a Success keeps the
 *    state unless the move ends in the open.
 *  - A stored Concealed ends where the mover has neither cover nor concealment left.
 *  - An adversary's Sneak throws no die: a request goes to the players whose creatures it was
 *    Hidden or Undetected to, and each roll is settled as it arrives (`settleRequestedRoll`).
 * The GM alone is told (ruling 538). The map is asked, so on a screen that is not showing the
 * scene nothing is changed and the GM is told that.
 * @param {object} message  `{ sceneId, tokenId, movementId?, destination?, sneak?, key }`.
 * @param {User} sender     Who said so, by the server's stamp.
 * @returns {Promise<ChatMessage|null>}  The GM's card, when there is something to say.
 */
export async function settleMove(message, sender) {
  if (!isAwarenessWriter()) return null;
  const scene = game.scenes?.get(String(message?.sceneId ?? "")) ?? null;
  const mover = scene?.tokens?.get(String(message?.tokenId ?? "")) ?? null;
  if (!scene || !mover || mover.hidden || !isCreatureToken(mover)) return null;
  if (!sender || !(sender.isGM || mover.actor.testUserPermission(sender, "OWNER"))) return null;
  const combat = fightOf(mover);
  if (!combat) return null;
  const id = String(message.movementId ?? message.key ?? "");
  if (!id) return null;
  const key = `move:${mover.id}:${id}`;
  return once(key, async () => {
    if (awarenessSettled(key)) return null;
    const sneak = sneakOf(message, mover, sender);
    const title = F(sneak ? TITLES.sneak : "STARWROUGHT.Awareness.moveTitle", { name: mover.name });
    const flags = { settles: key, word: sneak ? "sneak" : "move", ...(sneak?.cards ? { sneakCards: sneak.cards } : {}) };
    const lines = [];
    if (sneak?.roll) {
      lines.push(esc(F("STARWROUGHT.Awareness.sneakRolled", {
        name: mover.name, total: sneak.roll.total, check: checkName(sneak.slug),
        version: L(sneak.creep ? "STARWROUGHT.Actions.sneakCreep" : "STARWROUGHT.Actions.sneakQuick")
      })));
    }
    const at = endOf(mover, message);
    const seen = perceivedAt(mover, at);
    if (!seen) {
      // Off the scene shown the map cannot be asked: nothing is changed, and the GM is told whom
      // the mover was not Observed by, to set by hand.
      const unsure = othersOf(mover).filter(other => !other.hidden && (knownBetween(mover, other) !== OBSERVED)).map(other => other.name);
      await applyAwareness(scene, [], { key });
      if (!unsure.length) return null;
      return postAwarenessCard({
        scene, title, lines, actor: mover.actor, flags,
        notes: [esc(F("STARWROUGHT.Awareness.moveNotJudged", { name: mover.name, creatures: unsure.join(", ") }))]
      });
    }
    const gathered = { operations: [], wrongFooted: [], notes: [] };
    const why = { unsneaked: [], open: [], bare: [], far: [] };
    const asked = [];
    const theirs = AWARENESS_MANEUVERS.sneak.against;
    for (const fact of seen) {
      const other = fact.observer;
      const known = knownBetween(mover, other);
      if (known === OBSERVED) continue;
      let degree = null;
      if (sneak && isUnseen(known)) {
        // An adversary's: the players roll, each for their own creature; one no player runs is
        // not rolled against, and the request's own note names it. BUT A MOVE THAT ENDS IN THE
        // OPEN IS JUDGED NOW, with no die (the review of 0.48.0): "Otherwise, it detects you
        // regardless of your check", so no roll could keep it, and through the first cut such a
        // creature stayed unseen until its player rolled, and for good to one no player runs.
        if (sneak.adversary) {
          if (staysUnseen({ cap: fact.cap, cover: fact.cover, sight: fact.sight })) {
            asked.push(other);
            continue;
          }
          const out = moveOutcome({ known, stays: false, sight: fact.sight, near: fact.gap <= SEEK_RANGE, degree: "success", creep: sneak.creep === true });
          moveWrites(gathered, why, { mover, other, out, at, combat });
          continue;
        }
        const threshold = thresholdOf(other.actor, theirs, { against: mover.actor, againstToken: mover, traits: sneak.traits, check: sneak.slug });
        const [entry] = (threshold === null) ? [] : degreesAgainst(sneak.roll.total, sneak.roll.natural, [{ id: other.id, threshold }]);
        // A creature whose number could not be read is left as it was, never detected by default.
        if (!entry) continue;
        degree = entry.degree;
        lines.push(esc(F("STARWROUGHT.Awareness.against", { creature: other.name, check: checkName(theirs), threshold, degree: degreeName(degree) })));
      }
      const out = moveOutcome({
        known, stays: staysUnseen({ cap: fact.cap, cover: fact.cover, sight: fact.sight }),
        sight: fact.sight, near: fact.gap <= SEEK_RANGE, degree, creep: sneak?.creep === true
      });
      moveWrites(gathered, why, { mover, other, out, at, combat });
    }
    gathered.notes.unshift(...moveNotes(why, mover));
    if (asked.length) {
      let item = null;
      try { item = sneak.itemUuid ? await fromUuid(sneak.itemUuid) : null; } catch { item = null; }
      const { postAwarenessRequest } = await import("./cards/awareness-request.mjs");
      await postAwarenessRequest({ word: "sneak", user: mover.actor, token: mover, item, concerned: asked, creep: sneak.creep });
    }
    // A move that changed nothing, and was no Sneak of the mover's own rolling, says nothing.
    if (!gathered.operations.length && !gathered.wrongFooted.length && !gathered.notes.length && !sneak?.roll) {
      await applyAwareness(scene, [], { key });
      return null;
    }
    const said = await writeAndSay(scene, gathered, { key, title, lines, actor: mover.actor, flags });
    return said?.card ?? null;
  });
}

/**
 * What one player's roll makes of an adversary's Sneak, against that player's creature: the
 * adversary has moved, so the creature is asked about where it stands now.
 */
function sneakAnswered(acting, other, degree, { creep = false, combat = null } = {}) {
  const gathered = { operations: [], wrongFooted: [], notes: [] };
  const at = restingPlace(acting);
  const fact = perceivedAt(acting, at)?.find(f => f.observer.id === other.id) ?? null;
  if (!fact) {
    gathered.notes.push(esc(F("STARWROUGHT.Awareness.moveNotJudged", { name: acting.name, creatures: other.name })));
    return gathered;
  }
  const why = { unsneaked: [], open: [], bare: [], far: [] };
  const out = moveOutcome({
    known: knownBetween(acting, other), stays: staysUnseen({ cap: fact.cap, cover: fact.cover, sight: fact.sight }),
    sight: fact.sight, near: fact.gap <= SEEK_RANGE, degree, creep
  });
  moveWrites(gathered, why, { mover: acting, other, out, at, combat });
  gathered.notes.unshift(...moveNotes(why, acting));
  return gathered;
}

/* -------------------------------------------- */
/*  As an encounter begins                       */
/* -------------------------------------------- */

/** The words Begin the encounter may ask to have settled: Avoid Notice, and Search. */
const BEGIN_WORDS = Object.freeze(["avoid", "search"]);

/**
 * Ask the writer to settle what the party's Activities do as an encounter begins (0.48.0; ruling
 * 556): the GM's client that pressed Begin the encounter (helpers/party.mjs), once its card is up.
 * @param {object} spec
 * @param {Scene} spec.scene
 * @param {Combat|null} [spec.combat]
 * @param {Array<{tokenId: string, word: "avoid"|"search", total: number, natural: number|null, slug: string, time: number|null}>} spec.members
 *        One entry for each token of a member whose Activity is Avoid Notice or Search and who has
 *        a roll remembered from the road: that roll.
 */
export function requestEncounterStart({ scene, combat = null, members = [] } = {}) {
  const gm = game.users.activeGM;
  if (!scene || !gm || !game.user.isGM || !members.length) return false;
  const message = { type: "awareness:begin", to: gm.id, sceneId: scene.id, combatId: combat?.id ?? null, members, key: foundry.utils.randomID() };
  if (isAwarenessWriter()) settleEncounterStart(message, game.user).catch(err => console.error("STARWROUGHT | who perceives whom as the encounter begins could not be settled", err));
  else game.socket.emit(SOCKET, message, { recipients: [gm.id] });
  return true;
}

/**
 * SETTLE THE START OF AN ENCOUNTER (ruling 556), on the writer's client, on a GM's word alone:
 *  - AVOID NOTICE: the member's Stealth roll from the road is read against the Awareness of each
 *    enemy on the scene (a token hidden from the players included: the GM alone is told). Where
 *    it beats one and the member has concealment or at least Lesser Cover from it, the member
 *    starts Undetected to it.
 *  - SEARCH: the member's Awareness roll from the road is a free Seek, settled as one.
 * One roll is settled once for a Combat: Begin pressed again with the same roll changes nothing.
 * @param {object} message  `{ sceneId, combatId?, members, key }`.
 * @param {User} sender     Who asked, by the server's stamp.
 * @returns {Promise<ChatMessage[]>}  The GM's cards.
 */
export async function settleEncounterStart(message, sender) {
  if (!isAwarenessWriter() || !sender?.isGM) return [];
  const scene = game.scenes?.get(String(message?.sceneId ?? "")) ?? null;
  if (!scene) return [];
  const combat = game.combats?.get(String(message?.combatId ?? "")) ?? null;
  const cards = [];
  for (const raw of (Array.isArray(message.members) ? message.members : [])) {
    const token = scene.tokens.get(String(raw?.tokenId ?? "")) ?? null;
    const word = String(raw?.word ?? "");
    const total = Number(raw?.total);
    if (!token || !isCreatureToken(token) || !BEGIN_WORDS.includes(word) || !Number.isFinite(total)) continue;
    const natural = ((raw.natural === null) || (raw.natural === undefined) || !Number.isFinite(Number(raw.natural))) ? null : Number(raw.natural);
    const slug = String(raw.slug ?? "") || ((word === "avoid") ? "stealth" : "awareness");
    const key = `begin:${combat?.id ?? "none"}:${token.id}:${word}:${raw.time ?? ""}`;
    const card = await once(key, () => {
      if (settledCard(key)) return null;
      const spec = { key, slug, combat, roll: { total, natural } };
      return (word === "avoid") ? avoidSettled(scene, token, spec) : searchSettled(scene, token, spec);
    }).catch(err => {
      console.error(`STARWROUGHT | ${token.name}'s Activity could not be settled as the encounter began`, err);
      return null;
    });
    if (card) cards.push(card);
  }
  return cards;
}

/** Avoid Notice, for one member's token: Undetected to each enemy it beat and has something to hide behind from. */
async function avoidSettled(scene, token, { key, slug, roll }) {
  const actor = token.actor;
  const title = F(TITLES.avoid, { name: token.name });
  const flags = { settles: key, word: "avoid" };
  const lines = [esc(F("STARWROUGHT.Awareness.roadRolled", { name: token.name, total: roll.total, check: checkName(slug) }))];
  const seen = perceivedAt(token, null, { hidden: true });
  if (!seen) {
    // NOT JUDGED IS NOT SETTLED (the review of 0.48.0): the card says so and carries no key, so
    // Begin pressed again once the GM is showing the scene judges the same roll. Through the
    // first cut the "not judged" card counted as the roll's settling, and nothing ever judged it.
    return postAwarenessCard({ scene, title, lines, notes: [esc(F("STARWROUGHT.Awareness.avoidNotJudged", { name: token.name }))], actor, flags: { word: "avoid" } });
  }
  const theirs = AWARENESS_MANEUVERS.hide.against;
  const gathered = { operations: [], wrongFooted: [], notes: [] };
  const open = [];
  let foes = 0;
  for (const fact of seen) {
    const other = fact.observer;
    if (!areFoes(token.disposition, other.disposition)) continue;
    foes++;
    const threshold = thresholdOf(other.actor, theirs, { against: actor, againstToken: token, check: slug });
    const [entry] = (threshold === null) ? [] : degreesAgainst(roll.total, roll.natural, [{ id: other.id, threshold }]);
    if (!entry) continue;
    lines.push(esc(F("STARWROUGHT.Awareness.against", { creature: other.name, check: checkName(theirs), threshold, degree: degreeName(entry.degree) })));
    const out = avoidOutcome(entry.degree, { stays: staysUnseen({ cap: fact.cap, cover: fact.cover, sight: fact.sight }) });
    if (out.undetected) gathered.operations.push({ subject: token.id, observer: other.id, op: "set", state: "undetected" });
    else if (out.why === "open") open.push(other.name);
  }
  if (!foes) gathered.notes.push(esc(F("STARWROUGHT.Awareness.avoidNobody", { name: token.name })));
  if (open.length) gathered.notes.push(esc(F("STARWROUGHT.Awareness.avoidOpen", { name: token.name, creatures: open.join(", ") })));
  const said = await writeAndSay(scene, gathered, { key, title, lines, actor, flags });
  return said?.card ?? null;
}

/** Search, for one member's token: its road roll is a free Seek, read and said as a Seek is. */
async function searchSettled(scene, token, { key, slug, roll, combat }) {
  const actor = token.actor;
  const title = F(TITLES.search, { name: token.name });
  const flags = { settles: key, word: "search" };
  const theirs = AWARENESS_MANEUVERS.seek.against;
  const against = [];
  for (const other of concernedBy("seek", token).list) {
    const threshold = thresholdOf(other.actor, theirs, { against: actor, againstToken: token, check: slug });
    if (threshold !== null) against.push({ id: other.id, threshold });
  }
  const degrees = degreesAgainst(roll.total, roll.natural, against);
  const gathered = { operations: [], wrongFooted: [], notes: [] };
  const lines = [esc(F("STARWROUGHT.Awareness.roadRolled", { name: token.name, total: roll.total, check: checkName(slug) }))];
  for (const entry of degrees) {
    const other = scene.tokens.get(entry.id);
    if (!other) continue;
    lines.push(esc(F("STARWROUGHT.Awareness.against", { creature: other.name, check: checkName(theirs), threshold: entry.threshold, degree: degreeName(entry.degree) })));
    const out = outcomeOf("seek", token, other, entry.degree, { combat });
    gathered.operations.push(...out.operations);
    gathered.notes.push(...out.notes);
  }
  if (!degrees.length) gathered.notes.push(esc(F("STARWROUGHT.Awareness.seekNobody", { name: token.name, feet: SEEK_RANGE })));
  const said = await writeAndSay(scene, gathered, { key, title, lines, actor, flags });
  if (!said) return null;
  // The searcher's players are told what was found, or that nothing was, as a Seek's are (ruling 555).
  const players = playersOf(actor);
  if (players.length) {
    await postAwarenessCard({
      scene, title, lines: foundLines(scene, token, said.changes), actor,
      flags: { word: "search", audience: "seeker" },
      to: [...players, ...ChatMessage.getWhisperRecipients("GM").map(u => u.id)]
    });
  }
  return said.card;
}

/* -------------------------------------------- */
/*  Point Out                                    */
/* -------------------------------------------- */

/**
 * Ask the writer to settle a Point Out (the pointer's own client, once the row has been used).
 * @param {object} spec
 * @param {TokenDocument} spec.token        The pointer.
 * @param {string|null} [spec.targetId]     The creature pointed at, by its token's id.
 * @param {{x: number, y: number}|null} [spec.square]  Or the square pointed at.
 * @param {Item|null} [spec.item]           The row used, for its traits.
 */
export function requestPointOut({ token, targetId = null, square = null, item = null } = {}) {
  const scene = token?.parent ?? null;
  const gm = game.users.activeGM;
  if (!scene || !gm) return false;
  const message = {
    type: "awareness:point", to: gm.id, sceneId: scene.id, tokenId: token.id,
    targetId: targetId ?? null, square: square ?? null,
    traits: [...(item?.system?.traits ?? [])], key: foundry.utils.randomID()
  };
  if (isAwarenessWriter()) settlePointOut(message, game.user).catch(err => console.error("STARWROUGHT | a Point Out could not be settled", err));
  else game.socket.emit(SOCKET, message, { recipients: [gm.id] });
  return true;
}

/**
 * Settle a Point Out, on the writer's client: "It becomes Hidden rather than Undetected, or
 * Concealed rather than Hidden, to any ally who can hear or see you."
 * @param {object} message  `{ sceneId, tokenId, targetId?, square?, traits?, key }`.
 * @param {User} sender     Who asked, by the server's stamp.
 */
export async function settlePointOut(message, sender) {
  if (!isAwarenessWriter()) return null;
  const scene = game.scenes?.get(String(message?.sceneId ?? "")) ?? null;
  const pointer = scene?.tokens?.get(String(message?.tokenId ?? "")) ?? null;
  if (!scene || !pointer || !isCreatureToken(pointer)) return null;
  if (!sender || !(sender.isGM || pointer.actor.testUserPermission(sender, "OWNER"))) return null;
  const key = `point:${String(message.key ?? "")}`;
  return once(key, async () => {
    if (!message.key || settledCard(key)) return null;
    const title = F(TITLES["point-out"], { name: pointer.name });
    const flags = { settles: key, word: "point-out" };
    // The creature: the one named, when the pointer knows it is there; else what stands in the square.
    let creature = message.targetId ? (scene.tokens.get(String(message.targetId)) ?? null) : null;
    if (creature && (!isCreatureToken(creature) || creature.hidden || (creature.id === pointer.id) || !knowsOf(stateBetween(creature, pointer)))) creature = null;
    if (!creature && message.square) creature = creatureInSquare(pointer, message.square);
    if (!creature) {
      return postAwarenessCard({ scene, title, notes: [esc(F("STARWROUGHT.Awareness.pointNothing", { name: pointer.name }))], actor: pointer.actor, flags });
    }
    const traits = Array.isArray(message.traits) ? message.traits.map(String) : [];
    const operations = [];
    const notes = [];
    const at = { x: creature.x, y: creature.y, elevation: creature.elevation ?? 0 };
    for (const ally of othersOf(pointer)) {
      if ((ally.id === creature.id) || ally.hidden || (ally.disposition !== pointer.disposition)) continue;
      // "Who can hear or see you": the Maneuver's own traits say which senses carry it, and an
      // ally with none of them left is told nothing.
      const immune = traits.length ? immunityRecord(ally.actor, ally.name, traits, { other: pointer.actor }) : null;
      if (immune) {
        notes.push(esc(F("STARWROUGHT.Awareness.pointImmune", { ally: ally.name, name: pointer.name })));
        continue;
      }
      const from = knownBetween(creature, ally);
      const to = pointedOut(from);
      if (to !== from) operations.push({ subject: creature.id, observer: ally.id, op: "atLeast", state: to, at });
    }
    const lines = [esc(F("STARWROUGHT.Awareness.pointLine", { name: pointer.name, creature: creature.name }))];
    const result = await applyAwareness(scene, operations, { key });
    if (result?.repeated) return null;
    if (!(result?.changes ?? []).length) notes.push(esc(F("STARWROUGHT.Awareness.pointNobody", { name: pointer.name })));
    return postAwarenessCard({ scene, title, lines, changes: result?.changes ?? [], notes, actor: pointer.actor, flags });
  });
}

/* -------------------------------------------- */
/*  Wrong-Footed to one creature, on the clock   */
/* -------------------------------------------- */

/**
 * The clock's sweep for "Wrong-Footed to that creature until your next Opportunity" (ruling 557):
 * as a fighter's Opportunity begins, what it was Wrong-Footed to since before that turn change
 * goes; and all of a Combat's go when the encounter ends. Said to the GM alone, as the card that
 * put it on was.
 */
async function sweepWrongFooted(combat, turn, { sink = null, over = false } = {}) {
  if (!isAwarenessWriter() || !combat) return;
  const ended = [];
  const consider = (token, test) => {
    const wf = awarenessOf(token)?.wf;
    if (!wf || (typeof wf !== "object")) return;
    const off = [];
    for (const [observer, raw] of Object.entries(wf)) {
      const entry = readWrongFooted(raw);
      // An entry that does not read, or whose Combat is gone, is taken off whenever it is met.
      if (!entry || !game.combats?.get(entry.combat) || test(raw)) off.push({ subject: token.id, observer, from: entry?.from ?? null });
    }
    if (off.length) ended.push({ token, off });
  };
  if (over) {
    for (const scene of game.scenes ?? []) {
      for (const token of scene.tokens) consider(token, raw => readWrongFooted(raw)?.combat === combat.id);
    }
  } else if (turn?.began) {
    const token = combat.combatants.get(turn.began)?.token ?? null;
    if (token) consider(token, raw => wrongFootedOver(raw, { combat: combat.id, at: turn.at ?? null }));
  }
  for (const { token, off } of ended) {
    await setWrongFooted(token.parent, { off });
    const names = off.map(o => token.parent.tokens.get(o.observer)?.name).filter(Boolean).join(", ");
    if (!names) continue;
    // The GM's alone, whatever became of the card that put it on (ruling 538; the review).
    sayLine(sink, token.actor, F(over ? "STARWROUGHT.Awareness.wrongFootedEnded" : "STARWROUGHT.Awareness.wrongFootedOver", { name: token.name, creatures: names }), { from: off[0].from, gm: true });
  }
}

/**
 * The clock's sweep for the END OF AN ENCOUNTER (ruling 559): nothing is revealed by itself, and
 * the GM is told who is still hidden, with a button that reveals them all
 * (./cards/awareness-end.mjs).
 */
async function sweepStillHidden(combat, turn, { over = false } = {}) {
  if (!over || !isAwarenessWriter() || !combat) return;
  await postEncounterEnd(combat);
}

/* -------------------------------------------- */
/*  Wiring                                       */
/* -------------------------------------------- */

let registered = false;

/**
 * WHAT A MANEUVER REVEALS (0.51.0; ruling 590, Mike: "it should reveal the user"). A Maneuver
 * whose check was read against a creature's Defense counts as an attack on that creature for who
 * perceives whom: if the creature did not know where the user was, it knows now, and the user is
 * Observed by it unless it still has concealment or cover from it ("Revealed unless covered",
 * ruling 535; canvas/perception.mjs, `actingReveals`, the attack flow's own reading).
 *
 * The check card carries the mark (`flags.starwrought.reveals`: the user's token and the
 * target's), put there by the Maneuver's one roll function (documents/item.mjs) and, for an
 * adversary's Maneuver a player rolled against, on the adversary's result card
 * (cards/check-request.mjs). Settled HERE, on the one writer's client, as the card arrives:
 * once for a card, never for a reroll (the act was revealed by the first die), only for a card
 * its roller's own owner (or a GM) posted. Only that one creature learns anything. The GM alone
 * is told (ruling 538), and only when something changed. With no GM connected nothing is written
 * (ruling 552). Never throws into the roll.
 * @param {ChatMessage} message
 */
export async function settleManeuverReveal(message) {
  const own = message?.flags?.[SYS];
  const mark = own?.reveals;
  if (!isAwarenessWriter() || (own?.kind !== "check") || !mark || own.rerollOf) return null;
  const token = resolveTokenDoc(mark.tokenUuid);
  const other = resolveTokenDoc(mark.to);
  const actor = token?.actor ?? null;
  const scene = token?.parent ?? null;
  if (!token || !other || !actor || !scene || (other.parent !== scene) || (other.id === token.id)) return null;
  if (!isCreatureToken(token) || !isCreatureToken(other)) return null;
  // The card is the acting creature's own: posted by one of its owners (or a GM), about it.
  const author = message.author ?? null;
  if (!author || !(author.isGM || actor.testUserPermission(author, "OWNER"))) return null;
  const rolledBy = resolveActor(own.actorUuid);
  if (!rolledBy || !sameBody(rolledBy, actor)) return null;
  const key = `maneuver:${message.id}`;
  return once(key, async () => {
    if (settledCard(key)) return null;
    const told = actingReveals(token, other, { read: viewing(scene) });
    if (!told) return null;
    const result = await applyAwareness(scene, told.operations, { key });
    if (result?.repeated) return null;
    const changes = result?.changes ?? [];
    const notes = told.unjudged ? [esc(F("STARWROUGHT.Awareness.notJudged", { name: token.name, observers: other.name }))] : [];
    if (!changes.length && !notes.length) return null;
    let maneuver = "";
    try { maneuver = SW.plainName(fromUuidSync(own.itemUuid)?.name ?? ""); } catch { maneuver = ""; }
    const undo = changes.map(c => ({ subject: c.subject, observer: c.observer, to: c.to, was: c.was ?? null }));
    return postAwarenessCard({
      scene,
      // A Maneuver used straight from the compendium may give no name here (its index not read).
      title: maneuver
        ? F("STARWROUGHT.Awareness.maneuverTitle", { name: token.name, maneuver })
        : F("STARWROUGHT.Awareness.actedTitle", { name: token.name }),
      changes, notes, actor,
      flags: { settles: key, from: message.id, undo }
    });
  });
}

/** Hear the cards arrive, serve a Point Out, and join the clock. Idempotent; called once at ready. */
export function registerAwarenessSettling() {
  if (registered) return;
  registered = true;
  Hooks.on("createChatMessage", message => {
    if (!isAwarenessWriter()) return;
    const own = message?.flags?.[SYS];
    // A Maneuver read against a creature's Defense reveals its user to that creature (0.51.0).
    if (own?.reveals && (own.kind === "check")) {
      settleManeuverReveal(message).catch(err => console.error("STARWROUGHT | what a Maneuver revealed could not be settled", err));
    }
    const mark = own?.awareness;
    if (!mark || (own.kind !== "check")) return;
    // A Sneak's own roll is read when its move is made (`settleMove`), never as it arrives; one
    // thrown again after that move is only said.
    if (!mark.from && (mark.word === "sneak")) {
      sneakThrownLate(message).catch(err => console.error("STARWROUGHT | a Sneak thrown again could not be said", err));
      return;
    }
    const settle = mark.from ? settleRequestedRoll : settleAwarenessRoll;
    settle(message).catch(err => console.error("STARWROUGHT | what a roll changed of who perceives whom could not be settled", err));
  });
  addAwarenessHandler("awareness:point", (message, sender) => settlePointOut(message, sender));
  addAwarenessHandler("awareness:moved", (message, sender) => settleMove(message, sender));
  addAwarenessHandler("awareness:begin", (message, sender) => settleEncounterStart(message, sender));
  addClockSweep(sweepWrongFooted);
  addClockSweep(sweepStillHidden);
}
