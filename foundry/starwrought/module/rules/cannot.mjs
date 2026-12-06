/**
 * What a creature cannot use or do, and why. Three readers:
 *
 *   unusableDefenses(actor)   which Defenses it cannot answer with       (0.38.0)
 *   forbiddenMoves(actor)     which kinds of movement it cannot make     (0.45.0)
 *   onlyManeuvers(actor)      the only Maneuvers it may use, if a MUST   (0.45.0)
 *
 * each over the lines a Condition's row carries, and each naming the Condition the creature HAS.
 * The second half of this header is the first reader's, as it was written.
 *
 * Which Defenses a creature cannot use, and why (0.38.0; rulings 385 to 392). The `cannot` kind
 * (./kinds/cannot.mjs) reads the line a Condition's row carries, `[EFFECT CANNOT: evade]`; this
 * module asks it of a creature. Mike, 2026-11-19: "Grabbed currently is hard-coded to 'cannot
 * Evade' ... I would like to make that an automation grammar to prevent the use of a Defense."
 *
 * ONE READER, `unusableDefenses(actor)`, asked by the two Defense passes
 * (data/character/defenses.mjs, `prepareDefenses`; data/actor.mjs, the adversary's model), which
 * write its answer onto `system.defenses[key].unavailable`: a Condition's id, or null. Every reader
 * of an unusable Defense already looks there (the Combat window, the coordinator, a Maneuver's
 * request card, the Threshold reads), and each is generic over the Defense's key, so a row may
 * take any of the four away.
 *
 * THE ROW IS THE WORD (ruling 386; ruling 329's rule): a Condition whose row carries no `CANNOT`
 * line takes no Defense away, Grabbed included. THE OLD RULE IS A GUARD, NOT GONE: through 0.37.0
 * the code made Evade unusable while a creature was Grabbed or Restrained, and that stands for
 * each of the two only while NO ROW of the workbook describes it (the Conditions file could not be
 * read), so such a world keeps what the system always did.
 *
 * WHAT IT IS ABOUT (ruling 389): answering. See ./kinds/cannot.mjs.
 *
 * THE REGISTRY IS IMPORTED FIRST (the lesson of 0.37.0's review): the reader needs the engine,
 * the engine imports the registry and the registry imports the kinds, so this module may be the
 * first of the rules that anything imports.
 *
 * KEEP THIS MODULE FREE OF FOUNDRY GLOBALS AT MODULE SCOPE: the self-test imports it from Node.
 */

import "./kinds/index.mjs";
import { rulesOfKind, isConditionCarrier } from "./engine.mjs";
import { conditionSetOf, heldIds } from "./condition-set.mjs";
import { effectsOn } from "./effect-list.mjs";
import { lyingOf, standsStill, NO_SPEED } from "./move-kinds.mjs";
import { MOVE_WORDS } from "./kinds/cannot.mjs";
// 0.48.0: a selected Maneuver that is another kind of movement to whatever forbids it (a Sneak is a Move).
import { movesAs } from "./move-kinds.mjs";
import { DEFENSES, CONDITIONS, conditionHasRow, conditionsSayMovement } from "../config.mjs";

// What `forbiddenMoves` names in a Condition's place for a mover with no Speed and no Crawl (0.49.1).
export { NO_SPEED };

/** The two Conditions the code itself took Evade away for, through 0.37.0, in the order it named them. */
export const EVADE_BY_HAND = Object.freeze(["restrained", "grabbed"]);

/**
 * The Condition a carrier's line is shown as coming from (ruling 392): the Condition the creature
 * HAS. A creature that is only Restrained reads "Restrained", though the line is Grabbed's row's
 * (Restrained counts as Grabbed through Includes); one that has Grabbed itself reads "Grabbed".
 *
 * A carrier knows only the Condition it comes through NEXT. With the creature's whole set handed
 * in (`held`: ./condition-set.mjs, `conditionSetOf(actor).held`) the chain is walked up to the
 * Condition the creature has itself, however many rows lie between (the review of 0.38.0); with
 * none the nearest one is named. What a Condition comes through may also be a Torso Wound, which
 * is no Condition: then the name reached so far stands.
 * @param {object} item  A Condition's carrier (./engine.mjs, `conditionCarrier`).
 * @param {Map<string, {direct?: boolean, via?: string[]}>|null} [held]
 * @returns {string}  A Condition's id.
 */
export function reasonOf(item, held = null) {
  let id = String(item?.condition?.id ?? "");
  let direct = item?.condition?.direct === true;
  let via = Array.isArray(item?.condition?.via) ? item.condition.via : [];
  const seen = new Set([id]);
  while (!direct) {
    const next = via.find(through => (typeof through === "string") && Object.hasOwn(CONDITIONS, through) && !seen.has(through));
    if (!next) break;
    id = next;
    seen.add(id);
    const entry = (held instanceof Map) ? held.get(id) : null;
    if (!entry) break;
    direct = entry.direct === true;
    via = Array.isArray(entry.via) ? entry.via : [];
  }
  return id;
}

/**
 * The old rule, for a Condition no row describes: Evade cannot be used while Restrained or
 * Grabbed. Asked of what the creature HAS (./condition-set.mjs), as it was since 0.33.0.
 * @param {object} actor
 * @returns {string|null}
 */
function evadeByHand(actor) {
  const waiting = EVADE_BY_HAND.filter(id => !conditionHasRow(id));
  if (!waiting.length) return null;
  let held;
  try {
    held = new Set(heldIds(conditionSetOf(actor)));
  } catch {
    return null;
  }
  return waiting.find(id => held.has(id)) ?? null;
}

/**
 * The Defenses this creature cannot use now, each with the Condition that takes it away.
 *
 * Only a Condition's lines are read (ruling 388). A Condition held only against one creature (an
 * "against X" inclusion) is passed over: the sheet's answer has no other party (stated, not
 * built). Of two Conditions that take one Defense away the first is named.
 *
 * A calculation: nothing is spent, nothing is written, and every client answers the same.
 * @param {object|null} actor
 * @returns {Record<string, string|null>}  For each key of `DEFENSES`: a Condition's id, or null.
 */
export function unusableDefenses(actor) {
  const out = Object.fromEntries(Object.keys(DEFENSES).map(key => [key, null]));
  if (!actor) return out;
  // This runs inside both Defense passes, so nothing here may throw: a rule or a carrier of a
  // shape it does not know is passed over (the review of 0.38.0).
  let entries;
  try {
    entries = rulesOfKind(actor, "cannot");
  } catch {
    entries = [];
  }
  // The creature's own set, read only when a carrier comes through another Condition.
  let held;
  const heldSet = () => {
    if (held === undefined) {
      try { held = conditionSetOf(actor).held; } catch { held = null; }
    }
    return held;
  };
  for (const entry of Array.isArray(entries) ? entries : []) {
    try {
      const rule = entry?.rule;
      const item = entry?.item;
      if (!rule || !isConditionCarrier(item)) continue;
      const key = (typeof rule.defense === "string") ? rule.defense : "";
      if (!Object.hasOwn(out, key) || out[key]) continue;
      if (Array.isArray(item.condition?.against)) continue;
      out[key] = reasonOf(item, (item.condition?.direct === true) ? null : heldSet()) || null;
    } catch {
      continue;
    }
  }
  if (!out.evade) out.evade = evadeByHand(actor);
  return out;
}

// ---------------------------------------------------------------------------------------------
// What a creature cannot DO (0.45.0; rulings 488 to 502)
// ---------------------------------------------------------------------------------------------

/**
 * The kinds of movement the code itself stopped through 0.44.0, by the Condition's name: a Prone
 * creature could only Crawl, and a Supine one could not move at all.
 */
export const MOVES_BY_HAND = Object.freeze({
  supine: Object.freeze([...MOVE_WORDS]),
  prone: Object.freeze(MOVE_WORDS.filter(kind => kind !== "crawl"))
});

/** Every kind of movement, none forbidden. */
function noneForbidden() {
  return Object.fromEntries(MOVE_WORDS.map(kind => [kind, null]));
}

/** The Condition carriers' rules of one kind on this creature, never throwing. */
function conditionLines(actor, kind) {
  let entries;
  try {
    entries = rulesOfKind(actor, kind);
  } catch {
    entries = [];
  }
  const out = [];
  for (const entry of Array.isArray(entries) ? entries : []) {
    try {
      const rule = entry?.rule;
      const item = entry?.item;
      if (!rule || rule.error || !isConditionCarrier(item)) continue;
      // A Condition held only against one creature is passed over: there is no other party to a
      // drag or to a use (stated, not built), as for a Defense.
      if (Array.isArray(item.condition?.against)) continue;
      out.push({ rule, item });
    } catch {
      continue;
    }
  }
  return out;
}

/** The creature's own set, read once and only when asked. */
function heldReader(actor) {
  let held;
  return () => {
    if (held === undefined) {
      try { held = conditionSetOf(actor).held; } catch { held = null; }
    }
    return held;
  };
}

/**
 * The only Maneuvers this creature may use (a `MUST` line on a Condition it has), or null when
 * nothing holds it to any.
 *
 * The lines of ONE Condition add: a second line names more Maneuvers. TWO Conditions that each
 * carry a `MUST` allow only what both allow (ruling 498), which may be nothing but Pass. PASS IS
 * ALWAYS ALLOWED (ruling 493) and is not in the list: ask `mustAllows`.
 *
 * A calculation: nothing is spent, nothing is written, and every client answers the same.
 * @param {object|null} actor
 * @returns {{only: Array<{slug: string, name: string}>, by: string, bys: string[]}|null}  `by` is
 *          the Condition the creature has (the first, of several), for the words.
 */
export function onlyManeuvers(actor) {
  if (!actor) return null;
  try {
    const lines = conditionLines(actor, "must");
    if (!lines.length) return null;
    const heldSet = heldReader(actor);
    // One list for each Condition, in the order the carriers come.
    const lists = new Map();
    for (const { rule, item } of lines) {
      // A stored rule that names nothing holds nobody to anything (the review of 0.45.0): the
      // grammar never stores one, so it is a hand-edited file's, and reading it as "nothing but
      // Pass" would freeze the creature.
      const named = (Array.isArray(rule.only) ? rule.only : [])
        .map(entry => ({ slug: String(entry?.slug ?? ""), name: String(entry?.name ?? entry?.slug ?? "") }))
        .filter(entry => entry.slug);
      if (!named.length) continue;
      const id = String(item.condition?.id ?? "");
      if (!lists.has(id)) {
        lists.set(id, { by: reasonOf(item, (item.condition?.direct === true) ? null : heldSet()) || id, only: [] });
      }
      const list = lists.get(id);
      for (const entry of named) {
        if (!list.only.some(e => e.slug === entry.slug)) list.only.push(entry);
      }
    }
    const all = [...lists.values()];
    if (!all.length) return null;
    const only = all[0].only.filter(entry => all.every(list => list.only.some(e => e.slug === entry.slug)));
    return { only, by: all[0].by, bys: [...new Set(all.map(list => list.by))] };
  } catch {
    return null;
  }
}

/**
 * Does a `MUST` allow this row? Always, with no `MUST`. Pass always (ruling 493). Else a row whose
 * RESOLVE word, or whose name, is one the line names.
 * @param {{only: Array<{slug: string}>}|null} must  `onlyManeuvers`' answer.
 * @param {object} row
 * @param {string} [row.word]  The row's RESOLVE word (../native.mjs), or "".
 * @param {string} [row.slug]  The slug of the row's plain name.
 * @returns {boolean}
 */
export function mustAllows(must, { word = "", slug = "" } = {}) {
  if (!must) return true;
  const keys = [String(word ?? ""), String(slug ?? "")].filter(Boolean);
  if (keys.includes("pass")) return true;
  const only = Array.isArray(must.only) ? must.only : [];
  return keys.some(key => only.some(entry => entry?.slug === key));
}

/**
 * The kinds of movement this creature cannot make now, each with the Condition that forbids it.
 *
 * THE ROWS, ONCE A SHEET SAYS ANY (ruling 495; ../config/conditions.mjs, `conditionsSayMovement`):
 * every `CANNOT` line of a Condition the creature has that names kinds of movement, then a `MUST`,
 * which forbids every kind it does not name (ruling 494). UNTIL THEN THE CODE'S OWN RULES, by the
 * Condition's name, as through 0.44.0: Supine every kind, Prone every kind but a Crawl
 * (`MOVES_BY_HAND`), read off what the creature HAS, closed over what a Condition counts as, with
 * Supine also as the named Effect a world may still carry (./move-kinds.mjs, `lyingOf`).
 *
 * SPEED 0 MEANS NO MOVEMENT AT ALL (0.49.1; ruling 572, Mike, 2026-12-05). A creature with no
 * Speed and no Crawl (./move-kinds.mjs, `standsStill`) cannot make any of the six kinds, and each
 * kind no Condition already forbids names `NO_SPEED` in a Condition's place. It is answered HERE,
 * and not by each reader, so the drag, the ruler, the selection, the Maneuvers tab, the Overview
 * and Move Together cannot disagree. A CREATURE THE FINAL LEGS WOUND HAS PUT DOWN IS NOT ONE
 * (ruling 574): it has a Crawl, and the drag's reader still says so itself
 * (documents/movement.mjs, `lyingFor`, `legless`).
 *
 * A calculation: nothing is spent, nothing is written, and every client answers the same.
 * @param {object|null} actor
 * @returns {Record<string, string|null>}  For each of `MOVE_WORDS`: a Condition's id, `NO_SPEED`,
 *          or null.
 */
export function forbiddenMoves(actor) {
  const out = byConditions(actor);
  let still = false;
  try {
    still = standsStill(actor?.system);
  } catch {
    still = false;
  }
  if (still) {
    for (const kind of MOVE_WORDS) if (!out[kind]) out[kind] = NO_SPEED;
  }
  return out;
}

/** What the creature's Conditions forbid: `forbiddenMoves` before the Speed is asked. */
function byConditions(actor) {
  const out = noneForbidden();
  if (!actor) return out;
  if (!conditionsSayMovement()) {
    try {
      const lying = lyingOf(effectsOn(actor));
      for (const id of ["supine", "prone"]) {
        if (!lying[id]) continue;
        for (const kind of MOVES_BY_HAND[id]) if (!out[kind]) out[kind] = id;
      }
    } catch {
      return noneForbidden();
    }
    return out;
  }
  try {
    const heldSet = heldReader(actor);
    for (const { rule, item } of conditionLines(actor, "cannot")) {
      if (!Array.isArray(rule.moves)) continue;
      let reason;
      for (const kind of rule.moves) {
        if (!Object.hasOwn(out, kind) || out[kind]) continue;
        reason ??= reasonOf(item, (item.condition?.direct === true) ? null : heldSet()) || String(item.condition?.id ?? "") || null;
        out[kind] = reason;
      }
    }
    const must = onlyManeuvers(actor);
    if (must) {
      for (const kind of MOVE_WORDS) {
        if (!out[kind] && !mustAllows(must, { word: kind, slug: kind })) out[kind] = must.by;
      }
    }
  } catch {
    // What was read so far stands.
  }
  return out;
}

/**
 * Is a row of the Maneuvers tab forbidden to this creature, and by what (0.45.0)? A `MUST` is
 * asked first, so a Restrained character's Move reads "only Escape" and not "cannot Move"; then
 * a kind of movement its Conditions forbid. Pure: the caller reads the two facts once for the tab.
 * @param {object} row
 * @param {string} [row.slug]         The slug of the row's plain name.
 * @param {string|null} [row.native]  The word the system's own code runs the row by (../native.mjs).
 * @param {object} [facts]
 * @param {Record<string, string|null>|null} [facts.cannot]  `forbiddenMoves`' answer.
 * @param {object|null} [facts.must]                         `onlyManeuvers`' answer.
 * @returns {{by: string, only: string[]}|{by: string, kind: string}|null}
 */
export function rowForbidden({ slug = "", native = null } = {}, { cannot = null, must = null } = {}) {
  const word = String(native ?? "");
  if (must && !mustAllows(must, { word, slug })) {
    return { by: String(must.by ?? ""), only: (Array.isArray(must.only) ? must.only : []).map(entry => String(entry?.name ?? entry?.slug ?? "")) };
  }
  // The Sneak row is forbidden with the Move (0.48.0): "Prone: cannot Move".
  const as = movesAs(word);
  const kind = MOVE_WORDS.includes(as) ? as : null;
  if (kind && cannot && (typeof cannot === "object") && cannot[kind]) return { by: String(cannot[kind]), kind };
  return null;
}

/** The words a creature's Reactions are blocked with while a `MUST` holds it (a lang key, as a Head Wound's is). */
export const MUST_BLOCKS = "STARWROUGHT.Reaction.onlyBasic";

/**
 * REACTIONS AND POSTURES UNDER A `MUST` (0.45.0; ruling 491, Mike: "No, a basic Defense only";
 * ruling 500): a creature held to a few Maneuvers answers an attack with a basic Defense alone.
 * Asked by the two Reactions passes (data/character/offense.mjs, data/actor.mjs), which block
 * the creature's Reactions with it as a Head Wound blocks them; the Head's own reason comes
 * first, and then nothing is read here. Never throws: it runs inside prepare.
 * @param {object|null} actor
 * @param {string|null} [head]  The Head's reason, when it has one.
 * @returns {{blocked: string|null, by: string|null}}  `blocked`: a lang key; `by`: the Condition's id.
 */
export function blockedByMust(actor, head = null) {
  if (head) return { blocked: null, by: null };
  let must = null;
  try {
    must = onlyManeuvers(actor);
  } catch {
    must = null;
  }
  return must ? { blocked: MUST_BLOCKS, by: String(must.by ?? "") || null } : { blocked: null, by: null };
}

/** Can this creature neither Move nor Step (so that its only way along the ground is a Crawl)? */
export function cannotWalk(cannot) {
  return !!(cannot?.move && cannot?.step);
}
