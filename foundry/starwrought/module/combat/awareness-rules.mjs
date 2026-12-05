/**
 * STARWROUGHT: awareness, the arithmetic and nothing else (0.48.0; rulings 533 to 560).
 *
 * PURE: this file imports the degree table (config/degrees.mjs, itself pure) and touches no
 * Foundry global, so the self-test (assets/test_rules.mjs) drives it from plain Node, as it drives
 * ./bind-rules.mjs and ./cover-rules.mjs. The callers only read tokens and write: one writer keeps
 * the records (documents/awareness.mjs), each client draws from them (canvas/awareness.mjs), the
 * rules read the pair at the moment of a roll (rules/engine.mjs).
 *
 * THE RULES (PHB v4.25, Awareness). "The states below describe one observer's knowledge of
 * another creature." OBSERVED: the foe knows exactly where you are. CONCEALED: it knows your
 * squares, but something keeps it from seeing all of you. HIDDEN: it knows that you are present,
 * not what squares you occupy. UNDETECTED: it has no idea if you are even present. "You remain
 * Hidden or Undetected to a creature only while you have Concealment or at least Lesser Cover
 * from it. The moment you have none, you are Observed by that creature ... while you are moving,
 * only where you finish matters." Dim light conceals; darkness hides. "Sight is the only sense
 * that finds anything precisely."
 *
 * MIKE'S DECISIONS (2026-12-04; rulings 533 to 542):
 *  - Awareness is by creature, "even allies should not automatically be able to see hidden
 *    allies", and each player's screen shows what their own creatures know.
 *  - Undetected: no token and no tracker row. Hidden: no token, a marker where it was last seen,
 *    its tracker row. Concealed: the token with a badge.
 *  - A creature that attacks while Hidden or Undetected is at least Hidden to its targets, and
 *    "Staying hidden" decides the rest. Its target answers with a basic Defense only.
 *  - A Hidden or Undetected creature that moves without Sneak is detected like a failed Sneak.
 *  - Cover from walls is graded by how much of the body is blocked.
 *
 * TWO THINGS MAKE A STATE, and only one of them is stored (ruling 544):
 *
 *   KNOWLEDGE    what the observer has learned, changed by Hide, Sneak, Seek, Point Out, an
 *                attack and the GM. One record for each observer on the SUBJECT's token:
 *                  flags.starwrought.awareness.to.<observer token id> = { state, at }
 *                With no record the BASELINE stands: the worst of the Hidden, Undetected and
 *                Concealed statuses on the subject itself, which mean "to everyone" (ruling 543),
 *                else Observed. `at` is where the observer last knew the subject to be, kept only
 *                for a Hidden record (the marker on the map).
 *   ENVIRONMENT  what the light, the fog and the observer's own eyes allow, worked out when it
 *                is asked on a client that shows the scene, and never stored: dim light and a
 *                concealment Region cap the state at Concealed; darkness, and a Blinded observer,
 *                at Hidden.
 *
 * The state is the worse of the two.
 */

import { degreeOf, invertDegree } from "../config/degrees.mjs";

/** The four states, from the best known to the least. */
export const AWARENESS_STATES = Object.freeze(["observed", "concealed", "hidden", "undetected"]);

/** The three that are Conditions (the Conditions sheet's rows); Observed is the absence of one. */
export const AWARENESS_CONDITIONS = Object.freeze(["concealed", "hidden", "undetected"]);

/** The state with no record and no status. */
export const OBSERVED = "observed";

/** How well lit a place is, as the rules read it. `magical` is a darkness source. */
export const LIGHT_LEVELS = Object.freeze(["bright", "dim", "dark", "magical"]);

/** The senses the rules read (the Talents' own words; rules/kinds/features.mjs stores the key). */
export const SENSE_KEYS = Object.freeze(["low-light", "darkvision"]);

/** The operations a writer is asked for (documents/awareness.mjs). */
export const AWARENESS_OPS = Object.freeze(["set", "step", "atLeast", "hide", "reveal", "clear", "restore"]);

const own = (object, key) => Object.hasOwn(object ?? {}, key);

/** Is this word one of the four states? */
export function isState(word) {
  return AWARENESS_STATES.includes(String(word ?? "").toLowerCase());
}

/** A state from whatever was handed in: one of the four, else Observed. */
export function stateOf(word) {
  const state = String(word ?? "").toLowerCase();
  return AWARENESS_STATES.includes(state) ? state : OBSERVED;
}

/** Where a state stands: 0 for Observed, 3 for Undetected. */
export function rankOf(state) {
  return AWARENESS_STATES.indexOf(stateOf(state));
}

/** The worse (less known) of two states. */
export function worse(a, b) {
  return AWARENESS_STATES[Math.max(rankOf(a), rankOf(b))];
}

/** The better (more known) of two states. */
export function better(a, b) {
  return AWARENESS_STATES[Math.min(rankOf(a), rankOf(b))];
}

/**
 * A state moved toward Observed by some steps (Seek: "Undetected becomes Hidden, Hidden becomes
 * Concealed, Concealed becomes Observed"). Never past Observed; a step of nought changes nothing.
 */
export function stepToward(state, steps = 1) {
  const n = Math.max(0, Math.floor(Number(steps) || 0));
  return AWARENESS_STATES[Math.max(0, rankOf(state) - n)];
}

/** Can the observer tell which squares the subject is in (Observed or Concealed)? Then its token is drawn. */
export function canLocate(state) {
  return rankOf(state) <= 1;
}

/** Is the subject Hidden or Undetected to the observer? */
export function isUnseen(state) {
  return rankOf(state) >= 2;
}

/** Does the observer know the subject is there at all (anything but Undetected)? Then it is listed. */
export function knowsOf(state) {
  return stateOf(state) !== "undetected";
}

/**
 * The state "to everyone" a creature's own statuses give (ruling 543): the worst of the three
 * that it carries, else Observed.
 * @param {Iterable<string>|null} statuses  The subject's statuses (an Actor's `statuses`).
 */
export function baselineOf(statuses) {
  let state = OBSERVED;
  for (const id of statuses ?? []) {
    const word = String(id ?? "").toLowerCase();
    if (AWARENESS_CONDITIONS.includes(word)) state = worse(state, word);
  }
  return state;
}

/** A place, tidy: `{ x, y, elevation }` in the scene's own units, or null. */
export function placeOf(raw) {
  if (!raw || (typeof raw !== "object")) return null;
  const x = Number(raw.x);
  const y = Number(raw.y);
  if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
  const elevation = Number(raw.elevation);
  return { x, y, elevation: Number.isFinite(elevation) ? elevation : 0 };
}

/**
 * One observer's record, tidy, or null for none (the baseline stands). A record may say Observed:
 * that is one observer who has found a creature whose status hides it from everyone else.
 * @param {object|null} raw
 * @returns {{state: string, at: {x: number, y: number, elevation: number}|null}|null}
 */
export function readRecord(raw) {
  if (!raw || (typeof raw !== "object") || !isState(raw.state)) return null;
  const state = stateOf(raw.state);
  return { state, at: (state === "hidden") ? placeOf(raw.at) : null };
}

/**
 * Every record on a subject's token, by observer token id. Read from the token's flag as it is
 * stored (`flags.starwrought.awareness`), own keys only, a key that holds no record passed over.
 * @param {object|null} flag  The `awareness` flag.
 * @returns {Object<string, {state: string, at: object|null}>}
 */
export function recordsOf(flag) {
  const out = {};
  const to = flag?.to;
  if (!to || (typeof to !== "object")) return out;
  for (const id of Object.keys(to)) {
    const record = readRecord(to[id]);
    if (record) out[id] = record;
  }
  return out;
}

/** What one observer KNOWS of a subject: its record's state, else the baseline. */
export function knownState(record, baseline = OBSERVED) {
  const read = readRecord(record);
  return read ? read.state : stateOf(baseline);
}

/**
 * The record after an operation, and what changed. THE ONE PLACE A RECORD IS WORKED OUT, so every
 * writer agrees. A record that would only repeat the baseline is dropped (null), except a Hidden
 * one that carries a place, which is kept for its marker.
 *
 *   { op: "set", state, at? }       the GM's hand, a migration
 *   { op: "step", steps }           Seek: toward Observed
 *   { op: "atLeast", state, at? }   at least this well known: an attack declared, Point Out
 *   { op: "hide", at }              Hide: Hidden, for an observer that could locate the subject
 *   { op: "reveal" }                Observed: detected, or no cover and no concealment left
 *   { op: "clear" }                 the record goes and the baseline stands
 *   { op: "restore", expect, record }  a die thrown again: the record as it was before the first
 *                                   die (`record`, or null for none), and ONLY while the state is
 *                                   still what that die made it (`expect`); else nothing changes
 *
 * `at` is kept only on a Hidden record. A state that becomes Hidden from one the observer could
 * locate takes the place given; one that was already Hidden keeps the place it had unless a new
 * one is given; one that comes UP to Hidden from Undetected takes a place only if one is given.
 *
 * @param {object|null} record   The record as stored, or null.
 * @param {string} baseline      What the subject's own statuses give.
 * @param {object} operation
 * @returns {{record: {state: string, at: object|null}|null, from: string, to: string, changed: boolean}}
 */
export function nextRecord(record, baseline, operation) {
  const before = readRecord(record);
  const base = stateOf(baseline);
  const from = before ? before.state : base;
  const op = String(operation?.op ?? "");
  const given = placeOf(operation?.at);
  const same = (a, b) => (!a && !b) || (!!a && !!b && (a.state === b.state) && samePlace(a.at, b.at));
  if (op === "restore") {
    // What something else has changed since is left alone: the first die's result is taken back
    // only where it still stands.
    if (!isState(operation?.expect) || (from !== stateOf(operation.expect))) return { record: before, from, to: from, changed: false };
    const was = readRecord(operation?.record);
    const place = (was?.state === "hidden") ? (was.at ?? null) : null;
    // As everywhere: a record that would only repeat the baseline is not kept.
    const next = (was && ((was.state !== base) || !!place)) ? { state: was.state, at: place } : null;
    return { record: next, from, to: next ? next.state : base, changed: !same(before, next) };
  }
  let to = from;
  if (op === "set") to = isState(operation?.state) ? stateOf(operation.state) : from;
  else if (op === "step") to = stepToward(from, operation?.steps ?? 1);
  else if (op === "atLeast") to = isState(operation?.state) ? better(from, operation.state) : from;
  else if (op === "hide") {
    // Hide changes nothing for an observer that could not locate the subject: its record, and the
    // place it last knew, stand as they are.
    if (!canLocate(from)) return { record: before, from, to: from, changed: false };
    to = "hidden";
  }
  else if (op === "reveal") to = OBSERVED;
  else if (op === "clear") to = base;

  let at = null;
  if (to === "hidden") at = given ?? ((from === "hidden") ? (before?.at ?? null) : null);
  const keep = (op !== "clear") && ((to !== base) || ((to === "hidden") && !!at));
  const next = keep ? { state: to, at } : null;
  return { record: next, from, to, changed: !same(before, next) };
}

/** Are two places the same place (or both none)? */
export function samePlace(a, b) {
  const p = placeOf(a);
  const q = placeOf(b);
  if (!p || !q) return !p && !q;
  return (p.x === q.x) && (p.y === q.y) && (p.elevation === q.elevation);
}

// ---------------------------------------------------------------------------------------------
// The environment

/**
 * A sense's key from the words a sheet uses for it: `low-light` for "low-light vision", "Low
 * Light Vision", "lowlight"; `darkvision` for "Darkvision", "dark vision"; null for anything else
 * (a sense the rules do not read is not wrong, and is not reported).
 */
export function senseKeyOf(text) {
  const word = String(text ?? "").toLowerCase().replace(/[^a-z]/g, "");
  if (!word) return null;
  if (word.startsWith("lowlight")) return "low-light";
  if (word.startsWith("darkvision")) return "darkvision";
  return null;
}

/**
 * The keys in a list of senses, each a string that may itself list several ("darkvision,
 * tremorsense 30 ft"). Each key once. A list is parted at a comma, a semicolon, a new line, a
 * slash, an ampersand and the word `and` (the review of 0.48.0: "low-light vision and
 * darkvision" was read as low-light vision alone, by its first words).
 * @param {Iterable<string>|string|null} texts
 * @returns {string[]}
 */
export function senseKeysOf(texts) {
  const list = (typeof texts === "string") ? [texts] : [...(texts ?? [])];
  const out = [];
  for (const text of list) {
    for (const part of String(text ?? "").split(/[,;\n\/&]|\band\b/i)) {
      const key = senseKeyOf(part);
      if (key && !out.includes(key)) out.push(key);
    }
  }
  return out;
}

/**
 * What the light allows (the book's Light table, and the Talents' senses): bright light nothing;
 * dim light Concealed, unless the observer has low-light vision or darkvision; darkness Hidden,
 * unless it has darkvision ("nonmagical darkness as though it were bright light"); magical
 * darkness Hidden to everyone.
 * @param {string} level              One of LIGHT_LEVELS; anything else reads as bright.
 * @param {Iterable<string>} [senses] The observer's sense keys.
 * @returns {string} The best state the light allows.
 */
export function lightCap(level, senses = []) {
  const keys = new Set(senses ?? []);
  const light = String(level ?? "").toLowerCase();
  if (light === "magical") return "hidden";
  if (light === "dark") return keys.has("darkvision") ? OBSERVED : "hidden";
  if (light === "dim") return (keys.has("darkvision") || keys.has("low-light")) ? OBSERVED : "concealed";
  return OBSERVED;
}

/**
 * The light at a place, from what the map's sources say of it (ruling 546): `magical` inside a
 * darkness source; `bright` under the scene's global light, or within the bright radius of a
 * light the place is inside; `dim` inside a light and beyond its bright radius; `dark` inside no
 * light at all. Whether the place is "inside" a source (its walls, its priority against a
 * darkness source) is the map's to say (canvas/perception.mjs).
 * @param {object} [facts]
 * @param {boolean} [facts.darkness]  The place is inside a darkness source.
 * @param {boolean} [facts.global]    The scene's global light reaches it.
 * @param {Array<{bright: number, distance: number}>} [facts.lights]  Each light the place is
 *        inside: its bright radius, and how far the place is from its origin, in one unit.
 * @returns {"bright"|"dim"|"dark"|"magical"}
 */
export function lightLevel({ darkness = false, global = false, lights = [] } = {}) {
  if (darkness === true) return "magical";
  if (global === true) return "bright";
  let best = "dark";
  for (const light of (Array.isArray(lights) ? lights : [])) {
    const bright = Math.abs(Number(light?.bright) || 0);
    const distance = Math.abs(Number(light?.distance) || 0);
    if ((bright > 0) && (distance <= bright)) return "bright";
    best = "dim";
  }
  return best;
}

/**
 * The points of a straight line a Concealment Region is asked about (ruling 547): both ends, and
 * points between them never further apart than `spacing`, up to `most` steps. Two ends at one
 * place are one step. Each point carries its elevation, a straight line between the ends'.
 * @param {{x: number, y: number, elevation?: number}} a
 * @param {{x: number, y: number, elevation?: number}} b
 * @param {number} spacing  The furthest two neighbours may be apart.
 * @param {number} [most]   The most steps (so `most + 1` points).
 * @returns {Array<{x: number, y: number, elevation: number}>}
 */
export function linePoints(a, b, spacing, most = 24) {
  const ax = Number(a?.x) || 0, ay = Number(a?.y) || 0, az = Number(a?.elevation) || 0;
  const bx = Number(b?.x) || 0, by = Number(b?.y) || 0, bz = Number(b?.elevation) || 0;
  const gap = Math.max(1e-9, Math.abs(Number(spacing) || 0) || 1);
  const cap = Math.max(1, Math.floor(Number(most) || 1));
  const steps = Math.max(1, Math.min(cap, Math.ceil(Math.hypot(bx - ax, by - ay) / gap)));
  const out = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    out.push({ x: ax + (bx - ax) * t, y: ay + (by - ay) * t, elevation: az + (bz - az) * t });
  }
  return out;
}

/**
 * The best state the environment allows for one pair (rulings 544 to 547): the worst of what the
 * light allows, Concealed when a concealment Region stands on the line between the two, and
 * Hidden when the observer is Blinded ("Your foe is blind" is the table's own example of Hidden).
 * @param {object} [facts]
 * @param {string} [facts.light]         The light where the subject stands.
 * @param {Iterable<string>} [facts.senses]  The observer's sense keys.
 * @param {boolean} [facts.concealment]  A concealment Region on the line.
 * @param {boolean} [facts.blinded]      The observer is Blinded.
 * @returns {string}
 */
export function environmentCap({ light = "bright", senses = [], concealment = false, blinded = false } = {}) {
  let cap = lightCap(light, senses);
  if (concealment === true) cap = worse(cap, "concealed");
  if (blinded === true) cap = worse(cap, "hidden");
  return cap;
}

/** The state: the worse of what is known and what the environment allows (ruling 544). */
export function effectiveState(known, cap = OBSERVED) {
  return worse(known, cap);
}

/**
 * A wall's cover by how much of the body it blocks (ruling 540; Mike: "Graded by how much is
 * blocked"): none blocked is no cover; under a third Lesser; under two thirds Cover; more
 * Greater; all of it Total. The thirds are exact: a third blocked is Cover, two thirds Greater.
 * @param {number} blocked  Sample points of the body the observer's line does not reach.
 * @param {number} total    Sample points asked.
 * @returns {"none"|"lesser"|"standard"|"greater"|"total"}
 */
export function wallGrade(blocked, total) {
  const all = Math.floor(Number(total) || 0);
  const cut = Math.floor(Number(blocked) || 0);
  if ((all <= 0) || (cut <= 0)) return "none";
  if (cut >= all) return "total";
  if (cut * 3 < all) return "lesser";
  if (cut * 3 < all * 2) return "standard";
  return "greater";
}

/** The cover grades that are "at least Lesser Cover". */
const SOME_COVER = Object.freeze(["lesser", "standard", "greater", "total"]);

/**
 * "You remain Hidden or Undetected to a creature only while you have Concealment or at least
 * Lesser Cover from it." Concealment is what the environment gives (anything but Observed as its
 * cap); cover is what stands between the two, a shield the subject carries left out by the caller
 * (ruling 549); and an observer with no sight line to any part of the subject has it behind
 * Total Cover.
 * @param {object} [facts]
 * @param {string} [facts.cap]    The environment's cap for the pair.
 * @param {string} [facts.cover]  The grade of the cover between them.
 * @param {boolean} [facts.sight] The observer has a sight line to some part of the subject.
 * @returns {boolean}
 */
export function staysUnseen({ cap = OBSERVED, cover = "none", sight = true } = {}) {
  if (stateOf(cap) !== OBSERVED) return true;
  if (SOME_COVER.includes(String(cover ?? ""))) return true;
  return sight === false;
}

// ---------------------------------------------------------------------------------------------
// What a player's screen shows

/**
 * What a viewer with several creatures sees of one subject: the best view among them (ruling
 * 560). With no creature to see through, Observed: the caller decides whose eyes stand in.
 * @param {Iterable<string>} states  The subject's state to each of the viewer's creatures.
 */
export function viewOf(states) {
  let best = null;
  for (const state of states ?? []) best = (best === null) ? stateOf(state) : better(best, state);
  return best ?? OBSERVED;
}

/** What a screen does with a view: the token, the badge, the marker, the tracker row. */
export function shownAs(state) {
  const view = stateOf(state);
  return {
    state: view,
    token: canLocate(view),
    badge: view === "concealed",
    marker: view === "hidden",
    listed: knowsOf(view)
  };
}

// ---------------------------------------------------------------------------------------------
// What the Maneuvers do

/** Seek "covers everything within 30 feet". */
export const SEEK_RANGE = 30;

/**
 * The Maneuvers the system settles against many creatures at once (documents/maneuvers.mjs names
 * each on its row's word): what each rolls, and what the creatures on the other side roll when
 * the players roll for an adversary's (ruling 541).
 */
export const AWARENESS_MANEUVERS = Object.freeze({
  seek: Object.freeze({ rolls: "awareness", against: "stealth" }),
  hide: Object.freeze({ rolls: "stealth", against: "awareness" }),
  "point-out": Object.freeze({ rolls: null, against: null }),
  // Rolled when it is selected and settled when its move is made (`moveOutcome`).
  sneak: Object.freeze({ rolls: "stealth", against: "awareness" })
});

/**
 * "Wrong-Footed to that creature until your next Opportunity" (Hide's and Sneak's Critical
 * Failure), held for one pair beside the pair's record, on the SUBJECT's token:
 *   flags.starwrought.awareness.wf.<observer token id> = { combat, opened, from }
 * `combat` is the encounter it was put on in (it is not tracked outside one, ruling 557);
 * `opened` the Combat's own stamp as its writer saw it, so the Opportunity that was already
 * beginning then does not end it; `from` the card that says so.
 * @returns {{combat: string, opened: number|null, from: string|null}|null}
 */
export function readWrongFooted(raw) {
  if (!raw || (typeof raw !== "object") || (typeof raw.combat !== "string") || !raw.combat) return null;
  const opened = Number(raw.opened);
  return { combat: raw.combat, opened: Number.isFinite(opened) ? opened : null, from: raw.from ? String(raw.from) : null };
}

/**
 * Does a Wrong-Footed entry end as its creature's Opportunity begins? Yes for an entry of that
 * Combat, unless it was put on since the turn change that began this Opportunity (`at`, the
 * change's own stamp): one put on in the first moment of an Opportunity lasts to the next.
 * @param {object|null} entry  As stored.
 * @param {{combat?: string|null, at?: number|null}} turn  The Combat, and the change's stamp.
 * @returns {boolean}
 */
export function wrongFootedOver(entry, { combat = null, at = null } = {}) {
  const read = readWrongFooted(entry);
  if (!read || !combat || (read.combat !== combat)) return false;
  const stamp = Number(at);
  if ((at !== null) && (at !== undefined) && Number.isFinite(stamp) && (read.opened !== null) && (read.opened >= stamp)) return false;
  return true;
}

/** Seek: a Success moves the creature one state toward Observed, a Critical Success two. */
export function seekSteps(degree) {
  return (degree === "critSuccess") ? 2 : (degree === "success") ? 1 : 0;
}

/**
 * Hide, against one creature that can locate you: a Success or a Critical Success makes you
 * Hidden to it; a Critical Failure leaves you Wrong-Footed to it.
 * @returns {{hidden: boolean, wrongFooted: boolean}}
 */
export function hideOutcome(degree) {
  return { hidden: (degree === "success") || (degree === "critSuccess"), wrongFooted: degree === "critFail" };
}

/**
 * Sneak, against one creature you are Hidden or Undetected to: a Success keeps the state; a
 * Failure is detected; a Critical Failure also leaves you Wrong-Footed to it, except for a Creep.
 * @returns {{detected: boolean, wrongFooted: boolean}}
 */
export function sneakOutcome(degree, { creep = false } = {}) {
  const failed = (degree === "fail") || (degree === "critFail");
  return { detected: failed, wrongFooted: (degree === "critFail") && !creep };
}

/**
 * WHAT A CREATURE'S OWN MOVE DOES TO WHAT ONE OTHER CREATURE KNOWS OF IT (0.48.0; rulings 537,
 * 548, 550 and 551; the Sneak row), judged where the move ENDS:
 *
 *  - Observed already: nothing.
 *  - A stored Concealed ends with the cover and the concealment (ruling 548): Observed when the
 *    mover has neither from this creature there (`why: "bare"`). No roll is read against it.
 *  - Hidden or Undetected, and the move was NO Sneak (`degree` null): detected, like a failed
 *    Sneak (ruling 537, Mike: "Detected, like a failed Sneak").
 *  - Hidden or Undetected, and the move was a Sneak: a Success keeps the state, unless the move
 *    ENDS IN THE OPEN ("your destination must provide Concealment or at least Lesser Cover.
 *    Otherwise, it detects you regardless of your check"); a Failure is detected; a Critical
 *    Failure also leaves the mover Wrong-Footed to this creature, except for a Creep.
 *
 * DETECTED: "treats you as Observed if it can see you clearly, Concealed if Concealment still
 * applies, or Hidden if it can sense your presence but cannot see you". With a sight line to the
 * mover it is Observed (what the light and the fog then allow is worked out when asked, so
 * Concealed is never stored for it). With none, it knows where the mover is, Hidden at the place
 * the move ended, if it stands within Seek's reach of that place; further off it has neither
 * seen nor heard the move, and nothing changes (`why: "far"`).
 *
 * @param {object} [facts]
 * @param {string} [facts.known]   What this creature knew of the mover before the move.
 * @param {boolean} [facts.stays]  The mover has concealment or at least Lesser Cover from it where the move ends (`staysUnseen`).
 * @param {boolean} [facts.sight]  Its eye reaches some part of the mover there.
 * @param {boolean} [facts.near]   It stands within Seek's reach of where the move ends.
 * @param {string|null} [facts.degree]  The Sneak's degree against it, the MOVER's; null for a move that was no Sneak.
 * @param {boolean} [facts.creep]  The Sneak was a Creep.
 * @returns {{to: "observed"|"hidden"|null, wrongFooted: boolean, why: "seen"|"kept"|"bare"|"open"|"failed"|"unsneaked"|"far"}}
 *          `to`: what the record becomes, null for no change.
 */
export function moveOutcome({ known = OBSERVED, stays = false, sight = true, near = true, degree = null, creep = false } = {}) {
  const from = stateOf(known);
  if (from === OBSERVED) return { to: null, wrongFooted: false, why: "seen" };
  if (!isUnseen(from)) {
    return stays ? { to: null, wrongFooted: false, why: "kept" } : { to: OBSERVED, wrongFooted: false, why: "bare" };
  }
  const sneaking = (degree !== null) && (degree !== undefined);
  const result = sneaking ? sneakOutcome(degree, { creep }) : { detected: true, wrongFooted: false };
  const detected = result.detected || !stays;
  if (!detected) return { to: null, wrongFooted: false, why: "kept" };
  const why = !sneaking ? "unsneaked" : result.detected ? "failed" : "open";
  if (sight) return { to: OBSERVED, wrongFooted: result.wrongFooted, why };
  if (near) return { to: "hidden", wrongFooted: result.wrongFooted, why };
  return { to: null, wrongFooted: result.wrongFooted, why: "far" };
}

/** Point Out: "Hidden rather than Undetected, or Concealed rather than Hidden". Nothing else moves. */
export function pointedOut(state) {
  const from = stateOf(state);
  return (from === "undetected") ? "hidden" : (from === "hidden") ? "concealed" : from;
}

// ---------------------------------------------------------------------------------------------
// As an encounter begins, and as it ends

/**
 * Are two tokens foes, by their dispositions (Foundry's numbers: Friendly 1, Hostile -1; Neutral 0
 * and Secret -2 are nobody's foe)? The reading the Intercept has always used.
 */
export function areFoes(a, b) {
  const x = Number(a);
  const y = Number(b);
  return ((x === 1) && (y === -1)) || ((x === -1) && (y === 1));
}

/**
 * AVOID NOTICE AS THE ENCOUNTER BEGINS (0.48.0; ruling 556): the member's Stealth roll from the
 * road, read against one enemy's Awareness. Beaten, and with concealment or at least Lesser Cover
 * from that enemy (or no sight line at all), the member starts Undetected to it; beaten with
 * neither, it is seen all the same (`why: "open"`); a Failure changes nothing, and leaves nobody
 * Wrong-Footed.
 * @param {string} degree  The member's degree against that enemy.
 * @param {object} [facts]
 * @param {boolean} [facts.stays]  `staysUnseen` for the pair, where the member stands.
 * @returns {{undetected: boolean, why: "beaten"|"open"|"failed"}}
 */
export function avoidOutcome(degree, { stays = false } = {}) {
  const beaten = (degree === "success") || (degree === "critSuccess");
  if (!beaten) return { undetected: false, why: "failed" };
  return stays ? { undetected: true, why: "beaten" } : { undetected: false, why: "open" };
}

/**
 * WHO IS STILL UNSEEN, creature by creature (0.48.0; ruling 559: nothing is revealed by itself
 * when an encounter ends, and the GM is told who is still hidden). From the pairs of a scene,
 * each with what the observer KNOWS of the subject, the subjects that are Hidden or Undetected to
 * somebody, in the order first met, with whom.
 * @param {Array<{subject: string, observer: string, state: string}>} pairs
 * @returns {Array<{subject: string, hidden: string[], undetected: string[]}>}
 */
export function stillUnseen(pairs) {
  const groups = new Map();
  for (const pair of (Array.isArray(pairs) ? pairs : [])) {
    const state = stateOf(pair?.state);
    if (!isUnseen(state) || !own(pair, "subject") || !own(pair, "observer")) continue;
    const subject = String(pair.subject);
    if (!groups.has(subject)) groups.set(subject, { subject, hidden: [], undetected: [] });
    const list = groups.get(subject)[state];
    const observer = String(pair.observer);
    if (!list.includes(observer)) list.push(observer);
  }
  return [...groups.values()];
}

/**
 * One roll read separately against many creatures. With `inverted` the roll is the OTHER side's
 * (a player rolls for their character against an adversary's number, ruling 541), and each degree
 * is turned round so that it is still the acting creature's.
 * @param {number} total
 * @param {number|null} natural
 * @param {Array<{id: string, threshold: number}>} against
 * @param {{inverted?: boolean}} [options]
 * @returns {Array<{id: string, threshold: number, degree: string}>}
 */
export function degreesAgainst(total, natural, against, { inverted = false } = {}) {
  const out = [];
  for (const entry of (Array.isArray(against) ? against : [])) {
    const threshold = Number(entry?.threshold);
    if (!Number.isFinite(threshold) || !own(entry, "id")) continue;
    const degree = degreeOf(Number(total) || 0, threshold, natural ?? null);
    out.push({ id: String(entry.id), threshold, degree: inverted ? invertDegree(degree) : degree });
  }
  return out;
}
