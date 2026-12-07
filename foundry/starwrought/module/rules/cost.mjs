/**
 * Where a Maneuver's cost is settled, and whether a Condition raises it (0.37.0; rulings 375 to
 * 384; the reach of a raise since 0.53.0, ruling 608). The `cost` kind (./kinds/cost.mjs) reads the
 * line that says how many more actions a thing with a trait costs a creature; this module asks it
 * of a creature (`costRaise`), prices a thing (`priced`), and says WHICH THINGS a raise reaches, in
 * one place, for three readers that must agree:
 *
 *  - the charge: wherever actions are paid (the list under THE ROADS);
 *  - the Maneuvers tab and the adversary sheet (helpers/situation.mjs): the "+1" beside a row's
 *    cost, and whether the row can still be paid for;
 *  - the build (assets/build_foundry.mjs): its warning when a `COST` line names a trait carried
 *    by something the raise does not reach.
 *
 * So the tab never promises a raise the system does not charge (the second reader of the design,
 * 2026-11-19).
 *
 * MIKE'S RULING (2026-12-06; 608): "Heedless' extra action should always apply to all maneuvers
 * with the Concentrate trait." Through 0.52.1 a raise reached a plain row and Recenter alone (my
 * readings, rulings 380 to 384), so Mark Prey, whose `MARK` line acts when the row is used, cost
 * its printed ❶ while Heedless. Since 0.53.0 ANYTHING THAT COSTS ACTIONS AND CARRIES THE TRAIT IS
 * RAISED, WHEREVER IT IS PAID, and a row that performs other Maneuvers is raised ONCE for its own
 * traits and theirs together (his answer: "either one, once"; helpers/content.mjs, `useTraits`).
 *
 * WHAT THE SYSTEM RUNS FOR A ROW is asked here too, since 0.40.0 (`nativeOf`): the word the row
 * declares with `[RESOLVE <word>]`, else the word its name is while shipped rows carry no block
 * (./native.mjs), and the entry of documents/maneuvers.mjs that word names.
 *
 * THE ROADS, in the order `SwItem##useManeuver` takes them, each with WHERE ITS PRICE IS ASKED:
 *   builtin    the system runs the Maneuver in its own code and pays there: Raise a Shield and the
 *              visor (`SwItem#raise`, `#toggleVisor`), Reload (`SwActor#reloadWeapon`), the
 *              system's own Gain Control (documents/actor/bind.mjs), Strike (the weapon's Strike,
 *              documents/actor/attack.mjs), Rush, Leap and Squeeze (selected, then the drag).
 *              Reached. PASS IS NOT: it is no Maneuver and costs nothing (`unraised`).
 *   recenter   Recenter's own method (`SwActor#recenterCost`), since 0.37.0.
 *   use        an owned row whose rule acts when it is used (MARK, PERMIT, SUBORDINATE): priced
 *              in `##useWithRules`, for the row and what it performs together. Paid in full even
 *              at three: its Finish would run the whole use again.
 *   elsewhere  paid by the drag (documents/movement.mjs), by the spell (documents/actor/cast.mjs),
 *              by an attack of the row's own (`attackWith`), or from a button on a card
 *              (documents/cards/reroll.mjs, position.mjs): each prices where it pays. CLOSE IS
 *              NOT REACHED BY ITS OWN TRAITS: the drag is priced as the Step it is (`unraised`).
 *   reaction   a Reaction pays its own half at the click (`##useManeuver`), priced there.
 *   passive    an Activity or an Endeavor costs no actions. Nothing to raise.
 *   row        everything else: `##chargePlan` settles the cost, and the raise is added there.
 *
 * AND WHAT IS NO ROW: a weapon's Strike and a spell's Cast (the Strike or Cast row's traits and
 * the weapon's or the spell's), a Reaction or a Posture answered in the Combat window (the Talent
 * that grants it; helpers/answers.mjs), a token drag (the row the drag is read as).
 *
 * A THING MADE AS PART OF A ROW IS NEVER RAISED AT ITS OWN DOOR: the row's click priced the use
 * for all of it (`partOf`, a part's free Strike, a prepaid drag).
 *
 * THE READER LIVES HERE TOO (`costRaise`, with `carriesTrait`, `raiseWords` and `raiseReason`),
 * not in the kind's file: it reads the actor's rule index, which is the engine's, and the engine
 * imports the registry, which imports the kind. This module imports the registry FIRST, so it may
 * be the first module of the rules that anything imports (the review of 0.37.0).
 *
 * KEEP THIS MODULE FREE OF FOUNDRY GLOBALS AT MODULE SCOPE: the self-test and the build import it
 * from Node, and hand it plain objects shaped like an action Item (`{ name, type, system }`).
 */

import { plainName, actionCostOptions } from "../config.mjs";
import { kindOf } from "./kinds/index.mjs";
import { rulesOfKind, isConditionCarrier } from "./engine.mjs";
import { COST_RAISE_MAX } from "./kinds/cost.mjs";
import { traitGroups, traitKeysOf } from "./immunity.mjs";
import { MANEUVER_FAMILY, nativeWordOf, cellRunWordOf } from "./native.mjs";
import { RESOLVERS, resolverOf } from "../documents/maneuvers.mjs";

/**
 * What the system's own code runs for this Maneuver (0.40.0; rulings 407 and 416), or null for a
 * row the table resolves by hand. The row's `[RESOLVE <word>]` block is the word; a row with no
 * block is still known by its name, as every row was through 0.39.0 (`declared` says which).
 *
 * THE ONE READING: the use (`SwItem##useManeuver`), where the cost is paid (`paidElsewhere`,
 * `costRoad`), the Maneuvers tab (helpers/situation.mjs) and the build all ask this, so a row that
 * declares a word is that word everywhere at once.
 *
 * @param {object|null} item  An action Item, or plain data shaped like one.
 * @param {object} [options]
 * @param {string} [options.actorType="character"]  Who is using it: an entry that is a
 *        character's alone (Reload) runs nothing for anyone else, whose row is a plain Maneuver.
 * @returns {{word: string, name: string, declared: boolean, resolver: object, runs: boolean, elsewhere: string|null, awareness: string|null}|null}
 *          `runs`: the system does the Maneuver itself and pays there; `elsewhere`: the i18n key of
 *          the line a row says when the drag or the spell pays for it; `awareness` (0.48.0): the
 *          row is used as a plain row and the system settles what it changes afterwards.
 *
 * THE NAME GIVES WAY TO THE CELL (0.46.0; ruling 508): a row named Gain Control that declares
 * its own `[CHECK ...]` block and no RESOLVE block is run by its cell (./native.mjs,
 * `cellRunWordOf`), so this answers null for it and it is a plain row to every reader here: it
 * is charged, raised, counted and listed as any Maneuver used from its own row.
 */
export function nativeOf(item, { actorType = "character" } = {}) {
  if (cellRunWordOf(item, MANEUVER_FAMILY)) return null;
  const found = nativeWordOf(item, MANEUVER_FAMILY);
  const resolver = found ? resolverOf(found.word) : null;
  if (!resolver) return null;
  const runs = (typeof resolver.run === "function") && !(resolver.characterOnly && (actorType !== "character"));
  return {
    word: found.word, name: found.entry.name, declared: found.declared, resolver, runs,
    elsewhere: (!runs && resolver.elsewhere) ? resolver.elsewhere : null,
    // 0.48.0: a row the system SETTLES after it is used as a plain row (Seek, Hide, Point Out).
    // Neither run nor paid elsewhere: every reader of the cost treats it as any row.
    awareness: (!runs && (typeof resolver.awareness === "string")) ? resolver.awareness : null
  };
}

/**
 * Does a thing carry a trait OUTRIGHT (ruling 384)? A trait written "Auditory or Visual" says the
 * thing works one way or the other, so it is neither trait for a cost: only a trait written alone
 * counts. (An immunity reads the same list the other way round: such a thing is stopped only by
 * immunity to both, ./immunity.mjs.)
 * @param {string[]|null|undefined} traits  The thing's traits, as its Item stores them.
 * @param {string} key  A trait's key (`traitKey`).
 * @returns {boolean}
 */
export function carriesTrait(traits, key) {
  if (!key) return false;
  return traitGroups(traits).some(group => (group.length === 1) && (group[0] === key));
}

/**
 * How many more actions does a thing with these traits cost this creature now, and by which
 * Conditions? The reader every place that settles a cost asks (the `cost` kind, ./kinds/cost.mjs).
 *
 * ONE CONDITION COUNTS ONCE, its largest line that matches; TWO CONDITIONS ADD (ruling 381). A
 * Condition held only against one creature (an "against X" inclusion; ./engine.mjs,
 * `conditionCarriers`) is passed over: a cost has no other party. Only a Condition's lines are
 * read (ruling 379): a `cost` rule stored on anything else is not this version's to apply. A
 * stored value above the kind's ceiling (a hand-edited file; the parse refuses one) counts as the
 * ceiling.
 *
 * A calculation: nothing is spent, nothing is written, and every client answers the same.
 * @param {object|null} actor
 * @param {string[]|null|undefined} traits  The traits of the thing being used.
 * @returns {{extra: number, by: Array<{id: string, name: string, value: number, trait: string, traitName: string}>}}
 */
export function costRaise(actor, traits) {
  const none = { extra: 0, by: [] };
  if (!actor || !Array.isArray(traits) || !traits.length) return none;
  let entries;
  try {
    entries = rulesOfKind(actor, "cost");
  } catch {
    return none;
  }
  const byCarrier = new Map();
  for (const { rule, item } of entries ?? []) {
    if (!rule || !isConditionCarrier(item)) continue;
    const stored = Math.floor(Number(rule.value));
    if (!Number.isFinite(stored) || (stored <= 0) || !rule.trait) continue;
    const value = Math.min(stored, COST_RAISE_MAX);
    if (Array.isArray(item.condition?.against)) continue;
    if (!carriesTrait(traits, String(rule.trait))) continue;
    const key = String(item.condition?.id ?? item.id ?? item.name ?? "");
    const held = byCarrier.get(key);
    if (held && (held.value >= value)) continue;
    byCarrier.set(key, { id: key, name: String(item.name ?? key), value, trait: String(rule.trait), traitName: String(rule.name ?? rule.trait) });
  }
  const by = [...byCarrier.values()];
  return { extra: by.reduce((n, b) => n + b.value, 0), by };
}

/**
 * The raise in a few words, for a spend's label: "Heedless +1"; two Conditions, "Heedless +1,
 * Dazed +1". Empty when nothing is raised. Plain English, as every summary of the grammar is.
 * @param {{by?: Array<{name: string, value: number}>}} raise
 * @returns {string}
 */
export function raiseWords(raise) {
  return (raise?.by ?? []).map(b => `${b.name} +${b.value}`).join(", ");
}

/**
 * The raise as a reason, for a card's own line: "Heedless: Concentrate takes 1 extra action"; two
 * Conditions are joined by a semicolon. Empty when nothing is raised.
 * @param {{by?: Array<{name: string, value: number, traitName: string}>}} raise
 * @returns {string}
 */
export function raiseReason(raise) {
  return (raise?.by ?? [])
    .map(b => `${b.name}: ${b.traitName} takes ${b.value} extra action${b.value === 1 ? "" : "s"}`)
    .join("; ");
}

/**
 * Does any Condition on this creature raise a cost at all (0.53.0)? Asked first by the places that
 * must look a row up before they can know its traits (a Strike's row, a drag's row, what a row
 * performs): with no `COST` line in play nothing is looked up for nothing.
 * @param {object|null} actor
 * @returns {boolean}
 */
export function raisesCosts(actor) {
  if (!actor) return false;
  try {
    return (rulesOfKind(actor, "cost") ?? []).some(({ rule, item }) => !!rule && isConditionCarrier(item));
  } catch {
    return false;
  }
}

/**
 * WHAT A THING IS PAID AT (0.53.0; ruling 608; Mike, 2026-12-06: "Heedless' extra action should
 * always apply to all maneuvers with the Concentrate trait"): its listed cost, and whatever this
 * creature's Conditions add for the traits it carries. The one function every place that pays
 * actions asks: a row (`SwItem##chargePlan`, `#useWithRules`), a Strike and a Cast
 * (documents/actor/attack.mjs, cast.mjs; the attack record keeps the answer), a Reaction or a
 * Posture (helpers/answers.mjs), a drag (documents/movement.mjs), and the system's own Maneuvers.
 *
 * `n` is what is paid; `listed` is the VERSION, which every reading of "which version was used"
 * keeps (`IF: COST(<n>)`, a Strike's kind, a Cast's kind: ruling 380). A raise of nought answers
 * the listed cost with `raise.extra === 0`, so a caller may test `price.extra`.
 * @param {object|null} actor
 * @param {number} listed  The thing's own cost.
 * @param {string[]|null|undefined} traits  The traits of the thing, and of whatever it performs.
 * @returns {{n: number, listed: number, extra: number, raise: {extra: number, by: object[]}, words: string, reason: string}}
 */
export function priced(actor, listed, traits) {
  const base = Math.max(0, Math.floor(Number(listed) || 0));
  const raise = costRaise(actor, Array.isArray(traits) ? traits : []);
  return { n: base + raise.extra, listed: base, extra: raise.extra, raise, words: raiseWords(raise), reason: raiseReason(raise) };
}

/**
 * Is this Maneuver's cost taken somewhere other than its own row (0.23.0, ruling 235)? The i18n
 * key of the line its card says, or null. By the word the row is run by (`nativeOf`: Cast, Close,
 * Move, Step and Crawl; Rush, Leap and Squeeze select since 0.43.0 and are run, not paid elsewhere);
 * by an attack of its own, which `attackWith` pays for; or by a rule that acts from a
 * button on a card, asked of the registry rather than a list of kinds (a `reroll`'s button, as
 * Quick Tongue's; a `prevent`'s Reaction button): such a Maneuver pays when that button is pressed,
 * so its row must not pay as well. (In documents/item.mjs through 0.36.0.)
 * @param {object} item  An action Item, or its plain data.
 * @returns {string|null}
 */
export function paidElsewhere(item) {
  // The row's word, declared or (for now) named; an own key only, so a Maneuver named
  // "Constructor" is no row of the table (the review of 0.37.0).
  const named = nativeOf(item)?.elsewhere ?? null;
  if (named) return named;
  if (item?.system?.attack?.enabled) return "STARWROUGHT.Cost.paidByAttack";
  // A `prevent` pays from the Expose card's button only when its carrier is a Reaction (the kind
  // offers no button for any other, rules/kinds/prevent.mjs), so a carrier without the trait still
  // pays from its row; a `card` kind's button pays whatever the carrier is.
  const fromCard = (item?.system?.rules ?? []).some(rule => {
    const hooks = kindOf(rule?.kind)?.hooks;
    // A kind that also acts when the Item is used (0.25.0: `subordinate`, whose card button uses
    // the Item) is paid on that one path, whichever door opened it: its button is no second place
    // of payment, and its row must not say that it is.
    if (hooks?.use) return false;
    return !!(hooks?.card || (hooks?.prevent && (item?.system?.reaction === true)));
  });
  return fromCard ? "STARWROUGHT.Cost.paidFromCard" : null;
}

/** Does a rule on this Item act when the Item is used (a kind with a `use` hook)? */
function actsOnUse(item) {
  return (item?.system?.rules ?? []).some(rule => typeof kindOf(rule?.kind)?.hooks?.use === "function");
}

/**
 * The road a Maneuver's cost takes (the header), and whether a raise is read on it.
 * @param {object} item  An action Item, or its plain data.
 * @param {object} [options]
 * @param {string} [options.actorType="character"]  A built-in that is a character's alone (Reload)
 *        is a plain row for anyone else.
 * @param {boolean} [options.owned]  Is the Item on an actor? Only an OWNED row with a use rule is
 *        paid in `##useWithRules`; a Basic Maneuver used straight from the compendium is charged
 *        as a row. Defaults to whether the Item has an `actor`.
 * @returns {{road: "builtin"|"recenter"|"use"|"elsewhere"|"reaction"|"passive"|"row"|"none", reached: boolean, tracked: boolean}}
 *          `reached` (0.53.0): every road that pays actions, but for the two words a raise never
 *          reaches by the row's own traits (`unraised` in documents/maneuvers.mjs: Pass and Close).
 *          `tracked` (0.53.0, the review): the payment is counted only while "Track the six-action
 *          round" is on, so with the setting off nothing is raised and a sheet shows no mark: a row
 *          paid from its own row, a row whose line acts when it is used, and the words the table
 *          marks so (the drags, a selected Rush, Leap or Squeeze, Reload, Gain Control). A Strike,
 *          a Cast, a Reaction, a raised shield, the visor and Recenter pay whatever the setting says.
 */
export function costRoad(item, { actorType = "character", owned = !!item?.actor } = {}) {
  if (!item || (item.type !== "action")) return { road: "none", reached: false, tracked: false };
  const native = nativeOf(item, { actorType });
  const never = native?.resolver?.unraised === true;
  const tracked = native?.resolver?.tracked === true;
  if (native?.runs) {
    return native.resolver.raised ? { road: "recenter", reached: true, tracked: false } : { road: "builtin", reached: !never, tracked };
  }
  if (owned && actsOnUse(item)) return { road: "use", reached: true, tracked: true };
  // Paid elsewhere by the row's word (a drag), by an attack of its own or from a card's button:
  // only the word says whether the setting gates it.
  if (paidElsewhere(item)) return { road: "elsewhere", reached: !never, tracked };
  if (item.system?.reaction === true) return { road: "reaction", reached: true, tracked: false };
  if (!actionCostOptions(item.system ?? {}).length) return { road: "passive", reached: false, tracked: false };
  return { road: "row", reached: true, tracked: true };
}

/**
 * What a Condition adds to this Maneuver's cost for this creature now: nothing on a road the raise
 * does not reach, else `costRaise` of the row's traits. The one function the charge and the
 * sheets share.
 * @param {object|null} actor
 * @param {object} item
 * @param {object} [options]
 * @param {boolean} [options.owned]
 * @param {string[]|null} [options.traits]  THE TRAITS OF THE USE (0.53.0), for an owned row that
 *        performs other Maneuvers as part of itself: its own and theirs (helpers/content.mjs,
 *        `useTraits`, which reads the rows and so cannot be asked from here). Read on the `use`
 *        road alone; without them, and on every other road, the row's own traits.
 * @returns {{extra: number, by: object[], road: string, tracked: boolean}}  `tracked`: `costRoad`'s.
 */
export function rowRaise(actor, item, { owned = !!item?.actor, traits = null } = {}) {
  const { road, reached, tracked } = costRoad(item, { actorType: actor?.type ?? "character", owned });
  if (!reached || !actor) return { extra: 0, by: [], road, tracked };
  const read = ((road === "use") && Array.isArray(traits)) ? traits : (item.system?.traits ?? []);
  return { ...costRaise(actor, read), road, tracked };
}

/** Why a word is never raised by its row's own traits, in the build's words (`unraised`). */
const NEVER_WHY = Object.freeze({
  pass: "a Pass costs nothing and is never raised",
  close: "a Close is priced as the Step it is"
});

/**
 * What the build says of the `COST` lines (0.37.0): a trait nothing shipping carries outright (a
 * misspelling, or content not written yet), and a trait carried by something the raise does not
 * reach. Since 0.53.0 that is little: Pass, Close, and a Talent that costs no actions. Warnings,
 * never failures: the cells read.
 * @param {object} args
 * @param {Array<{trait: string, name: string, source: string}>} [args.asked]  Every COST rule.
 * @param {object[]} [args.rows]    The shipping action documents, `{ name, type, system }`.
 * @param {Array<{name: string, what: string, traits: string[], reached?: boolean}>} [args.others]
 *        Whatever else carries traits: weapons and Talents, each with what it is in words. `reached`
 *        (0.53.0): it costs actions somewhere the raise is asked (a weapon's Strike, a spell's Cast,
 *        a Reaction, a Talent used as a Maneuver); without it the thing is named as not reached.
 * @returns {string[]}
 */
export function costCensus({ asked = [], rows = [], others = [] } = {}) {
  const warnings = [];
  const byTrait = new Map();
  for (const a of asked) {
    if (!a?.trait) continue;
    const entry = byTrait.get(a.trait) ?? byTrait.set(a.trait, { name: a.name ?? a.trait, sources: [] }).get(a.trait);
    if (a.source && !entry.sources.includes(a.source)) entry.sources.push(a.source);
  }
  for (const [trait, { name, sources }] of byTrait) {
    let reached = 0;
    const missed = [];
    const free = [];
    for (const row of rows) {
      if (!carriesTrait(row?.system?.traits, trait)) continue;
      // A row a Talent grants is owned when it is used, so a use rule takes it; a BASIC row is
      // used straight from the compendium and charged as a row whatever rule it carries (the
      // review of 0.37.0: with every row read as owned, a basic row with a use rule was named as
      // not reached when it is).
      const { road, reached: ok } = costRoad(row, { owned: row?.system?.basic !== true });
      if (ok) reached += 1;
      else if (road === "passive") free.push(plainName(row.name ?? ""));
      else {
        const word = nativeOf(row)?.word ?? "";
        missed.push(`${plainName(row.name ?? "")} (${NEVER_WHY[word] ?? "it is never raised"})`);
      }
    }
    for (const other of others) {
      if (!carriesTrait(other?.traits, trait)) continue;
      if (other.reached === true) reached += 1;
      else missed.push(`${plainName(other.name ?? "")} (${other.what ?? "it costs no actions"})`);
    }
    const by = sources.length ? ` (asked by ${sources.join(", ")})` : "";
    if (!reached && !missed.length) {
      warnings.push(free.length
        ? `COST with TRAIT(${name}): only Maneuvers that cost no actions carry the trait "${trait}" (${free.join(", ")}), so nothing costs more yet${by}`
        : `COST with TRAIT(${name}): no shipping Maneuver carries the trait "${trait}" outright, so nothing costs more yet${by}`);
    }
    if (missed.length) {
      warnings.push(`COST with TRAIT(${name}) does not reach ${missed.join(", ")}: a COST line raises whatever is paid in actions${by}`);
    }
  }
  return warnings;
}

/**
 * The traits the system keeps for the words whose payment is made in its own code (a `RESOLVERS`
 * entry's `traits`: what stands in when the row cannot be read), by word. Recenter alone through
 * 0.52.1; since 0.53.0 every word a Strike, a Cast, a drag, a Reload or a shield is priced by.
 * @type {Readonly<Record<string, readonly string[]>>}
 */
export const KEPT_TRAITS = Object.freeze(Object.fromEntries(
  Object.entries(RESOLVERS).filter(([, r]) => Array.isArray(r.traits)).map(([word, r]) => [word, r.traits])));

/**
 * Do the traits the system keeps for such a word (`KEPT_TRAITS`) still agree with the shipping
 * row that word runs? One warning for each that does not. The row is the one that DECLARES the
 * word, else the one named for it.
 * @param {object[]} rows  The shipping action documents.
 * @param {Readonly<Record<string, readonly string[]>>} [kept]
 * @returns {string[]}
 */
export function builtInTraitNotes(rows = [], kept = KEPT_TRAITS) {
  const warnings = [];
  const actions = rows.filter(r => r?.type === "action").map(r => ({ row: r, native: nativeWordOf(r, MANEUVER_FAMILY) }));
  for (const [word, traits] of Object.entries(kept ?? {})) {
    const row = (actions.find(a => (a.native?.word === word) && a.native.declared) ?? actions.find(a => a.native?.word === word))?.row;
    if (!row) continue;
    const want = [...traitKeysOf([...traits])].sort().join(", ");
    const have = [...traitKeysOf(row.system?.traits ?? [])].sort().join(", ");
    if (want !== have) {
      warnings.push(`${plainName(row.name)}: the traits kept for when its row cannot be read (${want || "none"}) differ from the row's (${have || "none"}); update the "${word}" entry's traits in module/documents/maneuvers.mjs`);
    }
  }
  return warnings;
}

/**
 * The costs a row may be paid at, each with the raise on it: what the tab's "cannot pay" test
 * compares with the actions left (rules/visible.mjs, `maneuverStatus`, which stays pure and is
 * handed these as plain numbers).
 * @param {number[]} options  `actionCostOptions(system)`.
 * @param {number} extra
 * @returns {number[]}
 */
export function raisedCosts(options, extra) {
  const n = Math.max(0, Math.floor(Number(extra) || 0));
  return (options ?? []).map(cost => cost + n);
}
