/**
 * The rules engine's index (0.9.0; rulings 118 to 120).
 *
 * A Talent, an action or a Constellation Item carries `system.rules`, the parsed rules of its
 * Automation cell. An Actor who owns a hundred Items should not be walked by every hook that wants
 * to know whether any of them carries an aura, so the character and npc data models call
 * `collectRules` first thing in `prepareDerivedData` and keep the answer as `system.rules`:
 *
 *   { all: [{ rule, item }], byKind: { <kind id>: [{ rule, item }] }, unknown: [{ rule, item, reason }] }
 *
 * `all` is every usable rule; `byKind` the same entries filed under the canonical id of their kind
 * (an alias in a stored rule resolves to the id; a kind not in use has no key, so read through
 * `rulesOfKind`); `unknown` what the engine must skip and the sheet may show: an entry the client
 * wrote with `error` when a GM typed a line that did not parse, or a rule whose kind is no longer
 * registered. The item in each entry is the Item document itself, so a hook can reach the
 * carrier's name, its Constellation and its chosen option without a second lookup.
 *
 * ONE HOOK POINT READS THE INDEX: `modifiers` (0.10.0; ruling 124), through `ruleModifiers` below.
 * The check engine calls it once per roll (`baseModifiers` in dice/check/modifiers.mjs, the non-Defense branch) and
 * the character's Defense pass calls it once per Defense (`prepareDefenses` in data/character/defenses.mjs, so a
 * bonus to Guard moves the Threshold on the sheet and the Guard roll alike, and a Defense roll,
 * which rolls the Defense's own folded modifiers, carries it once and never twice). The dispatch
 * is generic: the engine walks the registry and asks each kind that declares `hooks.modifiers`
 * for the modifiers its own rules put on this roll, and knows nothing of any kind's syntax. A
 * second kind that wants the same moment adds no engine code; a NEW moment is still defined with
 * the first kind that needs it (ruling 119 stands). The framework was built empty by instruction
 * (Mike, 2026-10-03: "do NOT survey the talents yet or build ANY of the automation hooks. just
 * build the framework"); the `bonus` kind, for Humanity, is the first to read what this module
 * files, and the aura for Torchbearer is next.
 *
 * CHARACTER EFFECTS (0.16.0; the sheet's Effects panel, in the spirit of Fantasy Grounds' Character
 * Effects, Mike's ask). Two additions, both read here and written nowhere in this file: a STATE
 * per rule line on its owner (`flags.starwrought.rules.state.<carrier>:<line>`, `"skip"` or
 * `"off"`, absent meaning on), applied by `rulesOfKind` so an Off line reaches no hook point and
 * a Skip line is dropped by the dispatchers once and then cleared through a `per: "state"` mark;
 * and CUSTOM EFFECTS, the rows of a character's `system.effects`, each indexed by `collectRules`
 * through a pseudo-Item (`effectCarrier`) so every kind reads them as a Talent's lines, a one-roll
 * effect spent through a `per: "effect"` mark. The marks are written by `writeRuleMarks`
 * (module/rules/scene.mjs) where the callers already write FIRST and ONCE; the state and the rows
 * are written by module/rules/effects-state.mjs.
 *
 * Pure over the documents: no writes, no Foundry globals at module scope, so `assets/test_rules.mjs`
 * drives it with a plain `{ items: [...] }` from Node.
 */

import { KINDS, kindOf } from "./kinds/index.mjs";
import { flagKey, ruleCarrierKey, ATTRIBUTES, slugify, plainName, CONDITIONS, conditionLabel } from "../config.mjs";
// 0.33.0: the Conditions a creature has, closed over what each includes, and the row's item type.
import { conditionSetOf, closeConditions, VIA_TORSO } from "./condition-set.mjs";
// 0.48.0: awareness. The three states that are Conditions, held for one pair of creatures at a time.
import { AWARENESS_CONDITIONS } from "../combat/awareness-rules.mjs";
import { CONDITION_ROW } from "./syntax.mjs";
// 0.41.0: an Exploration Activity's INIT line is Begin the encounter's, never a roll's.
import { isInitLine } from "./activity.mjs";
// 0.22.0: what a Maneuver gives. The table and the pending result's carrier are pure data (./given.mjs).
import { buildTable, sameGiven, givenCarrier, GIVE_DEGREES } from "./given.mjs";
// 0.24.0: the owner's rank against an alteration's condition, when a Maneuver is used (pure).
import { rankMeets } from "./operators.mjs";
import { PART_ACTS } from "./parts.mjs";
// 0.35.0: immunity to a trait. The word the `prevent` hook point is asked with, and the reading
// of a thing's traits as groups of alternatives (pure).
import { TRAIT as TRAIT_IMMUNITY } from "./kinds/prevent.mjs";
import { traitKeysOf, coveredGroup, immunityWords } from "./immunity.mjs";

/**
 * The Item types that may carry rules. A Constellation Item is included now, before any carries
 * one, so that a rule authored on a Constellation one day (a Flare effect, say) is collected by the
 * same pass without a second edit here. Equipment is not: a weapon's traits are read by the weapon
 * trait parser in the Item model, and a sword with an Automation cell is a design the book does
 * not have.
 */
export const RULE_ITEM_TYPES = Object.freeze(["talent", "action", "constellation"]);

/**
 * Is this Item an Exploration Activity (0.41.0)? The model's own flag when the Item carries one,
 * else its category, which is what the model derives the flag from (a plain object in the
 * self-test, or an Item read before its own data was prepared).
 */
function isExplorationActivity(item) {
  if (!item || (item.type !== "action")) return false;
  return item.system?.isExploration ?? (item.system?.category === "Exploration Mode");
}

/**
 * CHARACTER EFFECTS (0.16.0): the pseudo-Item type of a custom effect's carrier. A character's
 * `system.effects` rows (a label, a line or two in the grammar, a duration) are indexed by
 * `collectRules` as if each were a Talent with that cell, through `effectCarrier` below, so every
 * hook point reads them as it reads a Talent's lines and no kind learns what a custom effect is.
 */
export const EFFECT_CARRIER_TYPE = "effect";

/** The three durations a custom effect may have (the `duration` field of a `system.effects` row). */
export const EFFECT_DURATIONS = Object.freeze(["always", "roll", "encounter"]);

/**
 * The carrier of one custom effect: the shape a kind's hook reads off a Talent (`id`, `name`,
 * `type`, `system.rules`, and the two fields the `prevent` and `reroll` kinds look at, `reaction`
 * and `glyph`, both the passive answer), with the row itself under `effect`. Its id is
 * `effect:<row id>`, which no Item id can be, so a rule's `source`, its FIRST/ONCE mark and its
 * state key are its own. Pure.
 * @param {{id: string, label?: string, text?: string, duration?: string, rules?: object[]}} effect
 * @returns {object}
 */
export function effectCarrier(effect) {
  const id = String(effect?.id ?? "");
  return {
    id: `effect:${id}`,
    name: String(effect?.label ?? "").trim() || "Custom effect",
    type: EFFECT_CARRIER_TYPE,
    effect: { id, label: effect?.label ?? "", text: effect?.text ?? "", duration: effect?.duration ?? "always" },
    system: { rules: Array.isArray(effect?.rules) ? effect.rules : [], automation: effect?.text ?? "", reaction: false, glyph: "", cost: "passive" }
  };
}

/* -------------------------------------------- */
/*  A Condition's carrier (0.33.0)              */
/* -------------------------------------------- */

/**
 * THE CONDITIONS' OWN LINES (0.33.0; rulings 322 to 328). A Condition's row of the Conditions
 * workbook carries lines in the grammar (`[EFFECT DEF: -N condition]` on Frightened), and they act
 * for whoever HAS the Condition: `collectRules` adds one carrier for each Condition in the
 * creature's set (./condition-set.mjs), read as a Talent with that cell would be, so every hook
 * point reads a Condition's lines as it reads a Talent's and no kind learns a second path.
 *
 * The carrier's `type` is the row's item type (`CONDITION_ROW`), its id `condition:<id>`, which no
 * Item id can be, so one Condition is ONE circumstance under the stacking rule however the
 * creature came to have it (the status, an including Condition, a Torso Wound). `condition` says
 * what is held: `{ id, value, against, via, direct }`, `against` the uuids of the creatures it is
 * held against and nobody else (null when held against everyone).
 *
 * A Condition's lines have NO On / Skip / Off (ruling 334): the Condition is the switch.
 */
export const CONDITION_CARRIER_TYPE = CONDITION_ROW;

/** The plain words for what a Condition comes through, for a label: "Prone", "Torso". */
function viaWords(via) {
  return (via ?? []).map(v => (v === VIA_TORSO) ? "Torso" : conditionLabel(v)).filter(Boolean);
}

/**
 * The carrier of one Condition a creature has.
 * @param {object} record  The Condition's registry record (config/conditions.mjs).
 * @param {{value?: number, against?: string[]|null, via?: string[], direct?: boolean}} held
 * @returns {object}
 */
export function conditionCarrier(record, { value = 1, against = null, via = [], direct = true, bys = [] } = {}) {
  const through = direct ? [] : viaWords(via);
  const label = record.label ?? record.id;
  return {
    id: `condition:${record.id}`,
    name: through.length ? `${label} (${through.join(", ")})` : label,
    type: CONDITION_CARRIER_TYPE,
    // `bys` (0.48.0): everyone who put it there, for a line that waits on `IFT: X`.
    condition: {
      id: record.id, value: Math.max(1, Number(value) || 1), against: against ? [...against] : null, via: [...(via ?? [])], direct: direct === true,
      bys: [...(bys ?? [])]
    },
    system: { rules: Array.isArray(record.rules) ? record.rules : [], automation: "", reaction: false, glyph: "", cost: "passive" }
  };
}

/**
 * The carriers of every Condition a creature has that carries lines: those held against everyone,
 * then those held against one creature alone. A Condition with no lines gives none.
 * @param {object} actor
 * @param {Object<string, object>} [registry]
 * @returns {object[]}
 */
export function conditionCarriers(actor, registry = CONDITIONS) {
  const set = conditionSetOf(actor, registry);
  const out = [];
  for (const [id, held] of set.held) {
    const record = registry[id];
    if (!record?.rules?.length) continue;
    out.push(conditionCarrier(record, { value: held.value, via: held.via, direct: held.direct, bys: held.bys }));
  }
  for (const [id, who] of set.against) {
    const record = registry[id];
    if (!record?.rules?.length) continue;
    const via = [...new Set([...who.values()].flatMap(w => w.via ?? []))];
    out.push(conditionCarrier(record, { value: 1, against: [...who.keys()], via, direct: false }));
  }
  return out;
}

/** Is this carrier a Condition's? */
export function isConditionCarrier(item) {
  return item?.type === CONDITION_CARRIER_TYPE;
}

/* -------------------------------------------- */
/*  The pair: awareness at a roll (0.48.0)      */
/* -------------------------------------------- */

/**
 * AWARENESS IS HELD FOR ONE PAIR OF CREATURES, AND READ AT THE MOMENT OF A ROLL (0.48.0; rulings
 * 533, 543, 544). A creature is Concealed, Hidden or Undetected TO one observer, by what that
 * observer knows (a record on the token) and by what the light and the fog allow there and then,
 * which is never stored. So these Conditions are no part of a creature's prepared set: preparing a
 * sheet would freeze the light of one moment, on the screen of whoever prepared it. They are worked
 * out here, when a roll or a Threshold read names its OTHER PARTY, and held against that creature
 * alone for the length of the question.
 *
 * The engine stays pure: the Foundry side (./scene.mjs, `awarenessPairFor`) hands in a reader, and
 * with none (the self-test, the build) no pair is ever known.
 *
 *   pair.self   how the other party perceives the roller ("observed", "concealed", ...).
 *   pair.other  how the roller perceives the other party.
 *
 * What the roller then holds AGAINST THE OTHER PARTY ALONE:
 *   - its own state to it, when that is one of the three (the row's lines that wait on `IFT: X`:
 *     Concealed's +2 and Hidden's +4 to Evade and Guard);
 *   - whatever the row of the OTHER party's state says under "X counts as" (Hidden and Undetected:
 *     Wrong-Footed, which includes Off-Guard against that creature);
 *   - Wrong-Footed itself, while a Hide or a Sneak of the roller's that failed critically against
 *     that creature still stands (`pair.wrongFooted`).
 *
 * Only the `modifiers` hook point reads them (`ruleModifiers`, `conditionModifiers`), since only a
 * roll has another party. A Condition the roller already holds, against everyone or against this
 * creature, keeps its own carrier, and the pair adds only the lines that wait on X, so nothing is
 * counted twice (one Condition is one circumstance: the carriers share an id).
 */
let pairReader = null;

/**
 * Hand in the reader of the pair: `(actor, other) -> { self, other } | null`, null when the two
 * are not two tokens of one scene. One reader; the last one handed in stands.
 */
export function setPairReader(reader) {
  pairReader = (typeof reader === "function") ? reader : null;
}

/**
 * The awareness of a roll's two parties, or null: no reader, no other party, or a `staticOnly`
 * ask (the sheet's own numbers know no other party). Never throws.
 * @param {object} actor
 * @param {RollContext} context
 * @returns {{self: string, other: string}|null}
 */
export function pairAwareness(actor, context) {
  if (!pairReader || !actor || context?.staticOnly) return null;
  const other = context?.other;
  if (!other || (!other.actor && !other.uuid && !other.tokenUuid)) return null;
  try {
    const pair = pairReader(actor, other);
    return (pair && (typeof pair === "object")) ? pair : null;
  } catch (error) {
    console.error("STARWROUGHT | the awareness of a roll's two parties could not be read:", error);
    return null;
  }
}

/**
 * The uuid of a roll's other party's ACTOR: its own, its actor's, or its token's actor's. The
 * last is new with the review of 0.48.0: a party may be known by its token alone (a Maneuver's
 * check with one token targeted and no Defense read; a reroll), and for such a party the pair was
 * read (`pairAwareness` takes a token) while its carriers were skipped, so a line that waits on X
 * was missed. Null when nobody can be named. Never throws, and asks Foundry only inside the call.
 * @param {object|null} other  A roll's other party, `{ actor, uuid, tokenUuid }`.
 * @returns {string|null}
 */
export function otherActorUuid(other) {
  const direct = other?.uuid ?? other?.actor?.uuid ?? null;
  if (direct) return String(direct);
  if (!other?.tokenUuid || (typeof globalThis.fromUuidSync !== "function")) return null;
  try {
    const uuid = globalThis.fromUuidSync(String(other.tokenUuid))?.actor?.uuid ?? null;
    return uuid ? String(uuid) : null;
  } catch {
    return null;
  }
}

/**
 * The carriers of what the roller holds against the roll's other party alone, by awareness.
 * @param {object} actor
 * @param {RollContext} context
 * @param {{self: string, other: string}|null} pair   From `pairAwareness`.
 * @param {Object<string, object>} [registry]
 * @returns {object[]}  Condition carriers, each held against the other party's uuid.
 */
export function pairCarriers(actor, context, pair, registry = CONDITIONS) {
  const otherUuid = otherActorUuid(context?.other);
  if (!pair || !otherUuid) return [];
  const uuid = String(otherUuid);
  const against = [];
  if (AWARENESS_CONDITIONS.includes(pair.self) && registry[pair.self]) against.push([pair.self, uuid]);
  if (AWARENESS_CONDITIONS.includes(pair.other)) {
    for (const id of registry[pair.other]?.xCountsAs ?? []) against.push([id, uuid]);
  }
  // A Hide or a Sneak that failed critically (ruling 557): Wrong-Footed to that creature until
  // the roller's next Opportunity, held for the pair and never as a status of the roller's.
  if ((pair.wrongFooted === true) && registry.wrongFooted) against.push(["wrongFooted", uuid]);
  if (!against.length) return [];
  const set = closeConditions({ against }, registry);
  const have = conditionSetOf(actor, registry);
  const out = [];
  for (const [id, who] of set.against) {
    const record = registry[id];
    if (!record?.rules?.length || !who.has(uuid)) continue;
    // Held against this creature already (a Feint's Wrong-Footed): that carrier answers.
    if (have.against.get(id)?.has(uuid)) continue;
    // Held against everyone already (the status is on the token): that carrier answers for every
    // line but those that wait on X, which only the pair can answer.
    const rules = have.held.has(id) ? record.rules.filter(r => r?.x === true) : record.rules;
    if (!rules.length) continue;
    const via = who.get(uuid)?.via ?? [];
    out.push(conditionCarrier({ ...record, rules }, { value: 1, against: [uuid], via, direct: via.length === 0 }));
  }
  return out;
}

/** The entries of one kind on the pair's carriers, shaped as `rulesOfKind`'s are. */
function pairEntries(carriers, kindId, actor, scene) {
  const out = [];
  for (const carrier of carriers ?? []) {
    for (const rule of carrier.system?.rules ?? []) {
      if (!rule || (typeof rule !== "object") || rule.error) continue;
      if (kindOf(rule.kind)?.id !== kindId) continue;
      out.push({ rule, item: carrier, owner: actor, ownerToken: scene?.token ?? null });
    }
  }
  return out;
}

/**
 * The state key of one rule line on its carrier (0.16.0): `<carrier id>:<line>`, dots replaced,
 * since the key is a path under `flags.starwrought.rules.state`. The same shape the FIRST/ONCE
 * marks use, so a line is one thing wherever the flags name it.
 * @param {object} item  The carrier (an Item or an effect carrier).
 * @param {object} rule  The stored rule.
 * @returns {string}
 */
export function ruleStateKey(item, rule) {
  return flagKey(`${ruleCarrierKey(item)}:${rule?.line ?? 0}`);
}

/**
 * The state of every rule line on an actor, by state key (0.16.0): `"skip"` or `"off"`; a line
 * absent from the map is on. Read off `flags.starwrought.rules.state`; written by
 * module/rules/effects-state.mjs (the sheet's switch) and cleared by `writeRuleMarks` (a skip
 * spent). A plain object in a test, so the engine reads it the same from Node.
 * @param {object} actor
 * @returns {Object<string, string>}
 */
export function ruleStates(actor) {
  const state = actor?.flags?.starwrought?.rules?.state;
  return (state && (typeof state === "object")) ? state : {};
}

/**
 * The results pending on an actor (0.22.0): what Maneuvers have GIVEN it and it has not yet used,
 * one per Maneuver, as stored under `flags.starwrought.rules.given`. A plain object in a test.
 * @param {object} actor
 * @returns {object[]}  The entries (./given.mjs, `pendingEntry`), in key order.
 */
export function givenResults(actor) {
  const given = actor?.flags?.starwrought?.rules?.given;
  if (!given || (typeof given !== "object")) return [];
  return Object.keys(given).sort().map(key => given[key]).filter(e => e && (typeof e === "object") && e.id);
}

/**
 * @typedef {object} RuleEntry
 * @property {object} rule   An entry of the Item's `system.rules`.
 * @property {object} item   The Item that carries it (or an effect carrier, `effectCarrier`).
 * @property {string} [reason]  On an `unknown` entry: why the engine skips it.
 * @property {boolean} [skip]   From `rulesOfKind`: the line's state is Skip (0.16.0): the next
 *                              roll it would touch goes without it, then the state clears.
 */

/**
 * Collect and file every rule on an Actor's Items. `actor.items` may be Foundry's Collection
 * (iterable over its documents) or a plain array; an Item of another type, an Item whose
 * `system.rules` is not an array and an entry that is not an object are passed over without
 * comment, since a half-migrated world is not an error the engine should shout about on every
 * prepare.
 * @param {{items?: Iterable<object>}} actor
 * @returns {{all: RuleEntry[], byKind: Object<string, RuleEntry[]>, unknown: RuleEntry[]}}
 */
export function collectRules(actor) {
  const all = [];
  const unknown = [];
  // A null-prototype index, so a kind id that happens to be an Object.prototype name
  // ("constructor" passes KIND_WORD) files its rules instead of landing on a function (review).
  const byKind = Object.create(null);

  // The carriers: every Item of a rule-bearing type, then (0.16.0) a carrier per custom effect on
  // the character's `system.effects`, each read as a Talent with that cell would be.
  const carriers = [];
  for (const item of actor?.items ?? []) {
    if (RULE_ITEM_TYPES.includes(item?.type)) carriers.push(item);
  }
  const effects = actor?.system?.effects;
  if (Array.isArray(effects)) {
    for (const effect of effects) {
      if (effect && (typeof effect === "object") && effect.id) carriers.push(effectCarrier(effect));
    }
  }
  // 0.22.0: a result a Maneuver GAVE this actor and that is still pending
  // (`flags.starwrought.rules.given.<maneuver>`, written by documents/cards/give.mjs), read as a
  // one-roll effect whose single rule is a resolved `give` (./given.mjs, `givenCarrier`). In the
  // flags and not in `system.effects`, because the sheet's form rewrites those rows on every change.
  for (const entry of givenResults(actor)) carriers.push(givenCarrier(entry));
  // 0.33.0: the lines of every Condition the creature has (a character and an adversary alike).
  for (const carrier of conditionCarriers(actor)) carriers.push(carrier);

  for (const item of carriers) {
    const rules = item.system?.rules;
    if (!Array.isArray(rules)) continue;

    for (const rule of rules) {
      if (!rule || (typeof rule !== "object")) continue;
      // A line the client could not parse: saved with its message so the sheet can show it, and
      // skipped here so no hook ever sees half a rule (ruling 118).
      if (rule.error) {
        unknown.push({ rule, item, reason: String(rule.error) });
        continue;
      }
      const kind = kindOf(rule.kind);
      if (!kind) {
        unknown.push({ rule, item, reason: `unknown rule kind "${rule.kind ?? ""}"` });
        continue;
      }
      // 0.41.0 (ruling 438): an Exploration Activity's INIT line acts once, when the encounter
      // begins, through the Party Sheet's Begin the encounter, which reads it off the Activity and
      // writes it on the members' Combatants. A copy of the Activity on a character's sheet files
      // no such line: filed, Scout's `INIT: 1 situation; FOR: allies` would reach every ally on
      // the scene at every Initiative, on top of the one the Combatant already carries.
      if (isInitLine(rule) && isExplorationActivity(item)) continue;
      const entry = { rule, item };
      all.push(entry);
      (byKind[kind.id] ??= []).push(entry);
    }
  }

  return { all, byKind, unknown };
}

/**
 * The usable rules of one kind on an Actor, by id or alias. Reads the index the data model
 * prepared when there is one (`actor.system.rules.byKind`), else collects on the spot, so the
 * answer is the same from a prepared document and from a plain object in a test. Always an array,
 * so a hook can iterate without a guard; `SwActor#rulesOfKind` is this with `this`.
 *
 * THE STATE SWITCH (0.16.0; Fantasy Grounds' Active State, Mike's ask): each line has a state on
 * its owner, On, Skip or Off (`ruleStates`). An Off line is dropped here, so no hook point ever
 * sees it; a Skip line comes back with `skip: true`, and the dispatchers below drop what it would
 * have contributed and ask the caller to clear the state once the roll resolves. The index itself
 * holds every line (the sheet lists them all); the filter is at the one reading every hook uses.
 * @param {object} actor
 * @param {string} kind
 * @returns {RuleEntry[]}
 */
export function rulesOfKind(actor, kind) {
  const id = kindOf(kind)?.id ?? String(kind ?? "").trim().toLowerCase();
  if (!id) return [];
  const prepared = actor?.system?.rules?.byKind;
  const byKind = (prepared && (typeof prepared === "object")) ? prepared : collectRules(actor).byKind;
  const entries = Object.hasOwn(byKind, id) ? byKind[id] : [];
  const states = ruleStates(actor);
  if (!Object.keys(states).length) return entries;
  const out = [];
  for (const entry of entries) {
    // A Condition's line has no switch (0.33.0, ruling 334): a state left under its key by hand
    // is never read.
    const state = isConditionCarrier(entry.item) ? null : states[ruleStateKey(entry.item, entry.rule)];
    if (state === "off") continue;
    out.push(state === "skip" ? { ...entry, skip: true } : entry);
  }
  return out;
}

/* -------------------------------------------- */
/*  Tracing an entry's contribution (0.16.0)    */
/* -------------------------------------------- */

/**
 * Does the dispatcher need to know which entry a hook's answer came from? Yes for a Skip line
 * (its answer is dropped and its state cleared) and for a custom effect that lasts one roll (its
 * answer is applied and the effect removed). A kind's hook takes a list of entries and returns a
 * flat list of answers with no pointer back, and the kinds are not changed for this (they come one
 * at a time, with Mike); so when any entry on this actor needs tracing the dispatcher calls the
 * hook ONCE PER ENTRY and reads the answer by the call, and otherwise once with every entry as
 * before. The kinds' hooks are independent per entry (each loops its entries and answers for each
 * alone), which is what makes the two calls equal. Other tokens' entries are traced too: the mark
 * then names their owner, and `writeRuleMarks` writes it there.
 */
function needsTrace(entry) {
  return (entry?.skip === true) || (entry?.item?.effect?.duration === "roll");
}

/**
 * The marks an entry's answer asks for beyond the kind's own: a Skip line's state cleared
 * (`per: "state"`), a one-roll custom effect spent (`per: "effect"`), each naming the owner when
 * the entry is another token's.
 */
function traceMarks(entry, actor) {
  const marks = [];
  const owner = (entry.owner && (entry.owner !== actor) && entry.owner.uuid) ? { owner: String(entry.owner.uuid) } : {};
  if (entry.skip === true) marks.push({ key: ruleStateKey(entry.item, entry.rule), per: "state", ...owner });
  if (entry.item?.effect?.duration === "roll") marks.push({ key: String(entry.item.effect.id ?? ""), per: "effect", ...owner });
  return marks;
}

/** Push a mark once: two lines of one Skip carrier, or two answers of one line, ask for one write. */
function addMark(marks, mark) {
  if (!mark?.key || !mark?.per) return;
  if (marks.some(m => (m.key === mark.key) && (m.per === mark.per) && (m.owner === mark.owner))) return;
  marks.push(mark);
}

/**
 * Call a kind's hook for the entries, by the call shape `needsTrace` wants: one call with every
 * entry when none is traced, else one per entry. Returns `[{ entry, result, touched }]`: `entry`
 * null for the untraced batch; `result` what to take; `touched` whether the entry's rule reached
 * this roll at all, which for a traced entry under a `momentOnly` ask is read with the half-split
 * lifted, counting applied answers alone since 0.21.0 (an offer is a box this branch never draws)
 * (a static Skip line on a Defense roll was dropped by the sheet's pass and must still clear
 * here; a one-roll DEF effect folded into the Threshold must still be spent by the Defense roll),
 * while `result` keeps the split so nothing is counted twice. A hook that throws is reported once
 * and contributes nothing (a roll never dies over a rule).
 */
function callHook(kind, point, hook, entries, context, actor) {
  const run = (batch, ctx) => {
    try {
      const result = hook(batch, ctx, actor);
      return Array.isArray(result) ? result : [];
    } catch (error) {
      console.error(`STARWROUGHT | the "${kind.id}" kind's ${point} hook failed:`, error);
      return null;
    }
  };
  if (!entries.some(needsTrace)) {
    const result = run(entries, context);
    return result ? [{ entry: null, result, touched: result.length > 0 }] : [];
  }
  const out = [];
  for (const entry of entries) {
    const result = run([entry], context);
    if (!result) continue;
    let touched = result.length > 0;
    if (needsTrace(entry) && context?.momentOnly && !touched) {
      // What the sheet's Defense pass folded in is asked AS THAT PASS ASKED IT (0.36.0): a static
      // rule for this Defense, with no Item. Through 0.35.1 the look was at this roll's own kind
      // with the split lifted, so a static line to Skill checks answered a Defense rolled as a
      // check (a Wind roll's Endure) though the Defense's number never held it: a one-roll custom
      // effect was used up, and a Skip cleared, by a roll that did not apply the line.
      // WITH NO ROLL'S RANK, as that pass has none (the review of 0.36.0): with this roll's rank
      // handed on, a static line with `IF: RANK(roll ...)` answered here though no Defense's number
      // ever held it, and a one-roll effect was used up by a roll that did not apply the line.
      const whole = run([entry], { ...context, kind: "defense", item: null, rank: undefined, momentOnly: false, staticOnly: true });
      // Only an APPLIED answer says the rule reached this roll (0.21.0, the review of ruling
      // 222's neighbours). With the split lifted a bonus to a Maneuver answers a check made
      // without that Maneuver's Item with an OFFER (ruling 122), and on this branch no box is
      // ever drawn for it: counting it spent a one-roll custom effect, and cleared a Skip, on a
      // Wind roll that neither applied nor offered the bonus.
      touched = !!whole && whole.some(m => m && (typeof m === "object") && (m.offer !== true));
    }
    out.push({ entry, result: entry.skip === true ? [] : result, touched });
  }
  return out;
}

/* -------------------------------------------- */
/*  The `modifiers` hook point (0.10.0)         */
/* -------------------------------------------- */

/**
 * @typedef {object} RuleModifier
 * @property {string} label      The card's line ("Humanity").
 * @property {number} value      Signed, never 0.
 * @property {string} [type]     situation | condition | gear; untyped when absent.
 * @property {boolean} [offer]   True: offered unticked in the roll dialog rather than applied.
 * @property {string} [key]      On an offer, the checkbox's name; unique per offer.
 * @property {string} [hint]     On an offer, the tooltip.
 */

/**
 * @typedef {object} RollContext
 * @property {string} kind              "check" | "attack" | "defense" | "initiative".
 * @property {string} slug              The Constellation slug supplying the Proficiency Bonus ("" when none).
 * @property {object|null} item         The Item behind the roll (a Maneuver, a weapon, a Talent), when there is one.
 * @property {string} [rank]            The roll's own rank, Handling included (`IF(Rank=Untrained)` reads it; 0.13.0).
 * @property {{threat: string, melee: boolean, traits: string[]}|null} [threat]  The Threat a Defense answers
 *                                      in the attack flow (`AGAINST`) with the attack's traits (`IF(Trait=...)`,
 *                                      0.14.0), null when the roll answers nothing or nobody knows.
 * @property {object|null} [scene]      Where the tokens stand (`FOR`, `WHILE`, `SEEN`): { token, tokens: [{ actor,
 *                                      token }], relation(a, b), gap(a, b), sees(a, b) }, built by
 *                                      module/rules/scene.mjs on a client with a canvas, or a fake in a test;
 *                                      null when unknown.
 * @property {{combat: string|null, round: number}|null} [encounter]  The Combat and round (`FIRST`, `ONCE`).
 * @property {{actor: object|null, uuid: string|null, tokenUuid: string|null, name: string}|null} [other]
 *                                      The roll's other party (0.15.0, `MARKED`): the attacker a Defense
 *                                      answers, the defender a Strike's pairing resolves against, the roller
 *                                      whose check reads this Threshold; null when nobody is known.
 * @property {boolean} [staticOnly]     Answer only the rules that need none of the above (the sheet's
 *                                      Defense pass, which has no token and no Threat).
 * @property {boolean} [momentOnly]     Answer only the rules that do (a Defense roll or a Threshold read in
 *                                      the attack flow, whose static rules the sheet already folded in).
 * @property {boolean} [pairingOnly]    Answer only the rules about the other party (a Strike's pairing as it
 *                                      resolves; the blind die had everything else).
 * @property {boolean} [read]           A Threshold read with no dialog: a claim applies only when armed.
 * @property {boolean} [leavePending]   This total is itself the roll and nothing is written after it (the
 *                                      tracker's own Initiative die, 0.22.0): a result pending on the actor
 *                                      is left where it is, neither carried nor used up.
 */

/**
 * The modifiers every registered kind's rules put on one roll, in two lists: `applied` goes on
 * the roll as the sheet's own terms do, `offered` is shown unticked in the roll dialog for the
 * player to claim (the Load Strain Climb-or-Swim precedent, PHB v4.11, ruling R2; `previewTotal`
 * ignores offers). A kind takes part by declaring `hooks.modifiers(entries, context, actor)`,
 * where `entries` are its own rules on this actor from `rulesOfKind`, and returns RuleModifiers.
 *
 * The engine's whole knowledge of a kind at this moment is in this function: a kind without the
 * hook is skipped, a kind with no rules on this actor is not asked, a hook that throws is reported
 * once to the console and contributes nothing (a roll never dies over a rule), a modifier without
 * a numeric non-zero `value` is dropped, and an offer without a `key` gets a stable one of the
 * engine's making (`<kind>-<n>`, counting that kind's offers on this roll; a key two offers share
 * is suffixed, so the dialog's checkboxes never collide). Typed stacking is not done here: the
 * caller's `SW.resolveModifiers` pass treats what comes back as it treats every other term.
 * Since 0.13.0 the entries handed to a kind are the actor's own rules AND the rules of the other
 * tokens on the scene whose `FOR` names someone other than the owner (Torchbearer's `FOR(allies,
 * 15ft)` on an ally's Defense), each entry carrying `owner` and `ownerToken` (the actor's own carry
 * the actor and `context.scene?.token`), when the caller gives a `scene`; and a modifier may carry
 * `mark: { key, per }`, a FIRST or ONCE the recipient should remember once the roll resolves, which
 * the dispatcher lifts into `marks` for the caller to write (module/rules/scene.mjs,
 * `writeRuleMarks`); a preview never writes one.
 * @param {object} actor
 * @param {RollContext} context
 * @returns {{applied: RuleModifier[], offered: RuleModifier[], marks: Array<{key: string, per: string}>}}
 */
export function ruleModifiers(actor, context = {}) {
  const applied = [];
  const offered = [];
  const marks = [];
  const keys = new Set();
  const scene = context?.scene ?? null;
  // AWARENESS (0.48.0): what the roller holds against the roll's other party alone, read now.
  const pair = pairAwareness(actor, context);
  const paired = pair ? pairCarriers(actor, context, pair) : [];
  // `otherUuid`: the other party's actor where it is known by its token alone, for the carriers
  // just made, which are held against that actor (the review of 0.48.0).
  if (pair) context = { ...context, awareness: pair, otherUuid: otherActorUuid(context.other) };

  for (const kind of KINDS.values()) {
    const hook = kind.hooks?.modifiers;
    if (typeof hook !== "function") continue;
    const entries = rulesOfKind(actor, kind.id).map(e => ({ ...e, owner: actor, ownerToken: scene?.token ?? null }));
    entries.push(...pairEntries(paired, kind.id, actor, scene));
    // Other tokens' rules that reach this actor (0.13.0): a FOR naming anyone but the owner. The
    // relation and the range are the kind's to check; the engine only knows the operator's shape.
    if (scene?.tokens) {
      for (const other of scene.tokens) {
        if (!other?.actor || (other.actor === actor) || (other.token && scene.token && (other.token.id === scene.token.id))) continue;
        for (const e of rulesOfKind(other.actor, kind.id)) {
          const who = e.rule?.for?.who;
          if (who && (who !== "self")) entries.push({ ...e, owner: other.actor, ownerToken: other.token ?? null });
        }
      }
    }
    if (!entries.length) continue;

    let offers = 0;
    // One call, or one per entry when a Skip line or a one-roll effect must be traced (0.16.0,
    // `callHook`): a traced entry whose rule reached this roll asks for its marks, and a Skip's
    // answer is already dropped.
    for (const { entry, result, touched } of callHook(kind, "modifiers", hook, entries, context, actor)) {
      const extra = (entry && touched) ? traceMarks(entry, actor) : [];
      // A one-roll effect's mark rides on its offer when the kind gave none, so a ticked box
      // spends it as a claim's would; a Skip's state clears whether or not a box is ticked.
      for (const m of extra) {
        if ((m.per === "state") || !result.some(mod => mod?.offer === true)) addMark(marks, m);
      }
      for (const mod of result) {
        if (!mod || (typeof mod !== "object")) continue;
        const value = (typeof mod.value === "string") ? Number(mod.value.trim() || NaN) : mod.value;
        if ((typeof value !== "number") || !Number.isFinite(value) || (value === 0)) continue;
        const clean = { ...mod, value, label: String(mod.label ?? kind.id) };
        let validMark = (clean.mark && (typeof clean.mark === "object") && clean.mark.key && clean.mark.per)
          ? { key: String(clean.mark.key), per: String(clean.mark.per) } : null;
        delete clean.mark;
        if (mod.offer === true) {
          let key = String(mod.key ?? "") || `${kind.id}-${offers}`;
          offers += 1;
          if (keys.has(key)) {
            let n = 2;
            while (keys.has(`${key}-${n}`)) n += 1;
            key = `${key}-${n}`;
          }
          keys.add(key);
          // An offer keeps its marks for the dialog (0.15.0): an armed claim is spent only when the
          // player leaves its box ticked, so the dialog, not the engine, files them. BOTH ride: the
          // kind's own (the claim's spend) and the traced one-roll effect's, since a ticked claim on
          // a one-roll custom effect spends the claim and the effect alike (0.18.1; through 0.18.0
          // the effect's mark was dropped whenever the kind gave one, and the row never left).
          const offerMarks = [...(validMark ? [validMark] : []), ...extra.filter(m => m.per === "effect").map(m => ({ key: m.key, per: m.per }))];
          offered.push({
            ...clean, offer: true, key, hint: String(mod.hint ?? ""), ticked: mod.ticked === true,
            ...(offerMarks.length ? { mark: offerMarks[0], marks: offerMarks } : {})
          });
        } else {
          if (validMark) addMark(marks, validMark);
          delete clean.offer;
          delete clean.ticked;
          applied.push(clean);
        }
      }
    }
  }

  return { applied, offered, marks };
}

/**
 * The modifiers a creature's CONDITIONS ALONE put on one roll or Threshold (0.33.0; ruling 324):
 * `ruleModifiers` with the entries held to the Condition carriers, no scene and no offers. It is
 * what an adversary's numbers read: an adversary's own Talents stay unread, as they have always
 * been (it rolls flat and carries typed Thresholds), and no player's aura reaches it, but a
 * Frightened 2 Bandit is at -2 and an Off-Guard one is easier to hit. A character's weapon rows
 * read it too, for the standing attack lines of the Conditions it has.
 *
 * The context is `ruleModifiers`': `kind`, `slug`, `threat`, `other`, and `staticOnly` or
 * `momentOnly` to ask for one half. Nothing is marked: a Condition's line has no LIMIT.
 * @param {object} actor
 * @param {RollContext} context
 * @returns {RuleModifier[]}  The applied modifiers.
 */
export function conditionModifiers(actor, context = {}) {
  const applied = [];
  // AWARENESS (0.48.0): an adversary too is Hidden to one creature and Wrong-Footed to another.
  const pair = pairAwareness(actor, context);
  const paired = pair ? pairCarriers(actor, context, pair) : [];
  for (const kind of KINDS.values()) {
    const hook = kind.hooks?.modifiers;
    if (typeof hook !== "function") continue;
    const entries = rulesOfKind(actor, kind.id).filter(e => isConditionCarrier(e.item)).map(e => ({ ...e, owner: actor, ownerToken: null }));
    entries.push(...pairEntries(paired, kind.id, actor, null));
    if (!entries.length) continue;
    let result;
    try {
      result = hook(entries, { ...context, scene: null, ...(pair ? { awareness: pair, otherUuid: otherActorUuid(context.other) } : {}) }, actor);
    } catch (error) {
      console.error(`STARWROUGHT | the "${kind.id}" kind's modifiers hook failed on a Condition's lines:`, error);
      continue;
    }
    for (const mod of Array.isArray(result) ? result : []) {
      if (!mod || (typeof mod !== "object") || (mod.offer === true)) continue;
      const value = Number(mod.value);
      if (!Number.isFinite(value) || (value === 0)) continue;
      const clean = { ...mod, value, label: String(mod.label ?? kind.id) };
      delete clean.mark;
      applied.push(clean);
    }
  }
  return applied;
}

/* -------------------------------------------- */
/*  The `substitutions` hook point (0.21.0)     */
/* -------------------------------------------- */

/**
 * @typedef {object} RuleSubstitution
 * @property {string} key         Stable per rule line; the roll dialog's checkbox and the card's record name it.
 * @property {object} item        The Talent (or the custom effect's carrier) whose rule this is.
 * @property {string} label       The carrier's plain name ("Cooperative Instinct").
 * @property {string|null} attribute   The Attribute the check is made with instead, a key of SW.ATTRIBUTES;
 *                                null when the check keeps its own.
 * @property {{constellation: string, name: string}|null} proficiency  The Constellation whose Proficiency
 *                                Bonus is borrowed; null when the check keeps its own.
 * @property {boolean} certain    The roll is known to be the check the rule names (always true in
 *                                0.21.0: a swap is offered only from the Maneuver's own Item).
 * @property {Array<{key: string, per: string}>} marks  What to remember if THIS swap is the one the die is
 *                                thrown with: the rule's own LIMIT, and a one-roll custom effect's removal.
 */

/**
 * The swaps the registered kinds' rules offer on one check, before its base terms are assembled
 * (the `substitutions` hook point, defined with the `substitute` kind; ruling 221). Calculated in
 * category (../README.md): the hook answers with data on any client, and nothing is written here.
 * A kind takes part by declaring `hooks.substitutions(entries, context, actor)`, `entries` its own
 * rules on this actor from `rulesOfKind` (an Off line never arrives), and returns candidates that
 * say WHICH two terms a swap would put in place of the check's own. The check engine prices each
 * (dice/check/modifiers.mjs), offers them in the roll dialog and ticks the one whose assembled
 * total is strictly the best; at most one stands on a roll.
 *
 * The dispatch is `ruleModifiers`' twin, with two differences. Only the roller's OWN rules are
 * asked: a swap is the owner's own roll, and the kind refuses FOR. And a candidate keeps its marks
 * (`marks`), as an offered modifier does: a LIMIT is spent, and a one-roll custom effect removed,
 * only when that candidate is the one rolled, which the check engine knows and this function does
 * not. What comes back in the top-level `marks` is what the roll owes whichever way it goes: a
 * Skip line that would have offered a swap is dropped and its state cleared (`per: "state"`).
 *
 * A kind without the hook is skipped, a kind with no rules on this actor is not asked, a hook
 * that throws is reported once and contributes nothing, and a candidate that names no carrier,
 * names an Attribute the system does not have, or swaps nothing is dropped. A key two candidates
 * share is suffixed, so the dialog's checkboxes never collide.
 * @param {object} actor
 * @param {{kind: string, slug: string, item: object|null, rank?: string, encounter?: object|null}} context
 *        `rank` is the check's OWN rank, before any swap (a `RANK(roll ...)` on a USE line reads it).
 * @returns {{candidates: RuleSubstitution[], marks: Array<{key: string, per: string}>}}
 */
export function ruleSubstitutions(actor, context = {}) {
  const candidates = [];
  const marks = [];
  const keys = new Set();
  if (!actor) return { candidates, marks };

  for (const kind of KINDS.values()) {
    const hook = kind.hooks?.substitutions;
    if (typeof hook !== "function") continue;
    const entries = rulesOfKind(actor, kind.id).map(e => ({ ...e, owner: actor }));
    if (!entries.length) continue;

    let unnamed = 0;
    for (const { entry, result, touched } of callHook(kind, "substitutions", hook, entries, context, actor)) {
      const extra = (entry && touched) ? traceMarks(entry, actor) : [];
      // A Skip line's answer is already dropped by `callHook`; its state clears with this roll.
      for (const m of extra) {
        if (m.per === "state") addMark(marks, m);
      }
      for (const c of result) {
        if (!c || (typeof c !== "object") || !c.item) continue;
        const attribute = ((typeof c.attribute === "string") && Object.hasOwn(ATTRIBUTES, c.attribute)) ? c.attribute : null;
        if ((c.attribute !== null) && (c.attribute !== undefined) && !attribute) continue;
        const borrowed = (c.proficiency && (typeof c.proficiency === "object") && c.proficiency.constellation)
          ? { constellation: String(c.proficiency.constellation), name: String(c.proficiency.name ?? c.proficiency.constellation) }
          : null;
        if (!attribute && !borrowed) continue;
        let key = String(c.key ?? "") || `${kind.id}-${unnamed++}`;
        if (keys.has(key)) {
          let n = 2;
          while (keys.has(`${key}-${n}`)) n += 1;
          key = `${key}-${n}`;
        }
        keys.add(key);
        const own = (c.mark && (typeof c.mark === "object") && c.mark.key && c.mark.per)
          ? [{ key: String(c.mark.key), per: String(c.mark.per) }] : [];
        candidates.push({
          key,
          item: c.item,
          label: String(c.label ?? c.item.name ?? kind.id),
          attribute,
          proficiency: borrowed,
          certain: c.certain !== false,
          marks: [...own, ...extra.filter(m => m.per === "effect").map(m => ({ key: m.key, per: m.per }))]
        });
      }
    }
  }

  return { candidates, marks };
}

/* -------------------------------------------- */
/*  The `gives` hook point (0.22.0)             */
/* -------------------------------------------- */

/**
 * What each degree of a Maneuver's check gives another character (the `gives` hook point, defined
 * with the `give` kind; rulings 223 to 230). Calculated in category (../README.md): the hooks
 * answer with data on any client and nothing is written here. The check engine asks once, after
 * the die, for a check made from an action Item, and writes the answer into the card's flags; the
 * press of the card's button is the one moment anything is given (documents/cards/give.mjs).
 *
 * A kind takes part by declaring `hooks.gives(entries, context, actor)`. The entries are TWO sets
 * of its own rules, each marked with where it came from:
 *
 *   from: "item"   the rules on the Item behind the roll, owned or not: a basic Maneuver is used
 *                  straight from the compendium and is never on the roller, so the roller's index
 *                  does not hold them. The `give` kind reads these (the Maneuver's own lines).
 *   from: "own"    the roller's own rules, from `rulesOfKind` (an Off line never arrives). The
 *                  `alter` kind reads these (a Talent's change to what that Maneuver gives).
 *
 * and an answer is a list of `{ line }` and `{ alteration }` (./given.mjs), which `buildTable`
 * turns into the results by degree. The hook is asked once per entry, so the engine knows which
 * entry said what: a Skip line's answer is left out of the table and its state clears, and a
 * one-roll custom effect is removed, each ONLY when the line CHANGES what the degree rolled gives
 * (`context.degree`): a line shadowed by an earlier one for the same degree, and an alteration of
 * a result that was not there, change nothing and are not spent. The table itself is whole, every
 * degree, because a reroll reads it for its own degree with no Item to ask. What this roll did not
 * spend comes back as `traces`, each with the degrees it changes and the marks it owes, for the
 * card to keep: a reroll that lands on one of those degrees files them then
 * (documents/cards/reroll.mjs).
 *
 * @param {object} actor  The roller.
 * @param {{item: object|null, rank?: string, degree?: string|null, encounter?: object|null}} context
 *        `item` the Item behind the roll, `rank` the rank ROLLED (ruling 217), `degree` the degree
 *        rolled, or null when the check was made against no Threshold.
 * @returns {{table: Object<string, object|null>|null, notes: object, marks: Array<{key: string, per: string}>, traces: Array<{degrees: string[], marks: Array<{key: string, per: string}>}>}}
 *          `table` is null when the Maneuver gives nothing on any degree.
 */
export function ruleGives(actor, context = {}) {
  const marks = [];
  const none = { table: null, notes: {}, marks, traces: [] };
  const item = context?.item ?? null;
  // Only a Maneuver's Item gives: the lines are written on its row and nowhere else.
  if (!actor || !item || (item.type !== "action") || !Array.isArray(item.system?.rules)) return none;
  const maneuver = slugify(plainName(item.name ?? ""));
  const asked = { ...context, maneuver };

  // The Item's own lines carry a state only when the Item is the roller's (a copy on the sheet,
  // whose lines the Effects tab switches); a compendium Item's are always on.
  const owned = (item.parent && (item.parent === actor)) || [...(actor.items ?? [])].includes(item);
  const states = owned ? ruleStates(actor) : {};

  // Every answer in the order it was asked for, each with the entry that gave it.
  const answers = [];
  for (const kind of KINDS.values()) {
    const hook = kind.hooks?.gives;
    if (typeof hook !== "function") continue;
    const entries = [];
    for (const rule of item.system.rules) {
      if (!rule || (typeof rule !== "object") || rule.error || (kindOf(rule.kind)?.id !== kind.id)) continue;
      const state = states[ruleStateKey(item, rule)];
      if (state === "off") continue;
      entries.push({ rule, item, owner: actor, from: "item", ...(state === "skip" ? { skip: true } : {}) });
    }
    for (const e of rulesOfKind(actor, kind.id)) entries.push({ ...e, owner: actor, from: "own" });

    for (const entry of entries) {
      let result;
      try {
        result = hook([entry], asked, actor);
      } catch (error) {
        console.error(`STARWROUGHT | the "${kind.id}" kind's gives hook failed:`, error);
        continue;
      }
      if (!Array.isArray(result)) continue;
      const answer = { entry, lines: [], alterations: [], skip: entry.skip === true };
      for (const a of result) {
        if (!a || (typeof a !== "object")) continue;
        if (a.line && (typeof a.line === "object") && GIVE_DEGREES.includes(a.line.degree)) answer.lines.push(a.line);
        else if (a.alteration && (typeof a.alteration === "object")) answer.alterations.push(a.alteration);
      }
      if (answer.lines.length || answer.alterations.length) answers.push(answer);
    }
  }

  // What stands: every answer but a Skip line's, in order.
  const tableOf = keep => {
    const kept = answers.filter(keep);
    return buildTable(kept.flatMap(a => a.lines), kept.flatMap(a => a.alterations));
  };
  const standing = tableOf(a => !a.skip);

  // The traced entries, each with the degrees it CHANGES: a Skip line by what the table would
  // give with it put back, a one-roll custom effect by what the table would give without it.
  // So a line shadowed by an earlier one, and an alteration that changed nothing, touch nothing.
  const traces = [];
  for (const answer of answers) {
    if (!needsTrace(answer.entry)) continue;
    const other = answer.skip ? tableOf(a => !a.skip || (a === answer)) : tableOf(a => !a.skip && (a !== answer));
    const degrees = GIVE_DEGREES.filter(d => !sameGiven(standing, other, d));
    const own = traceMarks(answer.entry, actor);
    if (degrees.length && own.length) traces.push({ degrees, marks: own });
  }
  const degree = context?.degree ?? null;
  if (degree) {
    for (const trace of traces) {
      if (!trace.degrees.includes(degree)) continue;
      for (const m of trace.marks) addMark(marks, m);
    }
  }

  // A Maneuver whose every line is skipped still "gives": the card then says nothing, and the
  // Skip is spent by the degree its line would have answered.
  if (!answers.some(a => a.lines.length)) return none;
  return { table: standing.table, notes: standing.notes, marks, traces };
}

/* -------------------------------------------- */
/*  The `applies` hook point (0.32.0)           */
/* -------------------------------------------- */

/**
 * What using a Maneuver puts on a creature, and takes off (the `applies` hook point, the seventh,
 * defined with the `apply` kind; rulings 311 to 321). Calculated in category (../README.md): the
 * hooks answer with data on any client and nothing is written here. `SwItem#use` asks for a
 * Maneuver with no check, as its cost is paid; the check engine asks once, after the die, for a
 * check made from an action Item, and writes the lines into the card's flags. What lands on the
 * creature using the Maneuver is written by that caller at once; what lands on another creature
 * waits for the press of the card's button (documents/cards/apply.mjs).
 *
 * A kind takes part by declaring `hooks.applies(entries, context, actor)`. The entries are its
 * own rules ON THE ITEM behind the use, owned or not (a Basic Maneuver is used straight from the
 * compendium and is in nobody's index), and an answer is a list of `{ line }` (./applied.mjs):
 * every line whose rank conditions hold, each with the degree and the cost it waits on, which the
 * caller chooses from with `linesFor`. The answer is whole, every degree, because a reroll reads
 * it for its own degree with no Item to ask.
 *
 * A line switched Off on an owned copy never arrives. A line on Skip is left out of `lines` and
 * comes back under `skipped` with the mark that clears its state, for the caller to file when the
 * line would have stood for this use.
 *
 * @param {object} actor  The creature using the Maneuver.
 * @param {{item: object|null, rank?: string|null}} context
 *        `item` the Maneuver's Item, `rank` the rank ROLLED (ruling 217), null for a use with no check.
 * @returns {{lines: object[], skipped: Array<{line: object, marks: Array<{key: string, per: string}>}>}}
 */
export function ruleApplies(actor, context = {}) {
  const out = { lines: [], skipped: [] };
  const item = context?.item ?? null;
  // Only a Maneuver's Item applies: the lines are written on its row and nowhere else.
  if (!actor || !item || (item.type !== "action") || !Array.isArray(item.system?.rules)) return out;
  const maneuver = slugify(plainName(item.name ?? ""));
  const asked = { ...context, maneuver };

  // The Item's own lines carry a state only when the Item is the user's (a copy on the sheet).
  const owned = (item.parent && (item.parent === actor)) || [...(actor.items ?? [])].includes(item);
  const states = owned ? ruleStates(actor) : {};

  const valid = line => !!line && (typeof line === "object")
    && ((line.op === "apply") || (line.op === "remove"))
    && !!line.effect && (typeof line.effect === "object") && !!line.effect.slug
    && ((line.degree === null) || (line.degree === undefined) || GIVE_DEGREES.includes(line.degree));

  for (const kind of KINDS.values()) {
    const hook = kind.hooks?.applies;
    if (typeof hook !== "function") continue;
    for (const rule of item.system.rules) {
      if (!rule || (typeof rule !== "object") || rule.error || (kindOf(rule.kind)?.id !== kind.id)) continue;
      const state = states[ruleStateKey(item, rule)];
      if (state === "off") continue;
      const entry = { rule, item, owner: actor, from: "item", ...(state === "skip" ? { skip: true } : {}) };
      let result;
      try {
        result = hook([entry], asked, actor);
      } catch (error) {
        console.error(`STARWROUGHT | the "${kind.id}" kind's applies hook failed:`, error);
        continue;
      }
      if (!Array.isArray(result)) continue;
      for (const a of result) {
        if (!valid(a?.line)) continue;
        if (entry.skip) out.skipped.push({ line: a.line, marks: traceMarks(entry, actor) });
        else out.lines.push(a.line);
      }
    }
  }
  return out;
}

/* -------------------------------------------- */
/*  The `prevent` hook point (0.13.0)           */
/* -------------------------------------------- */

/**
 * @typedef {object} Preventer
 * @property {object} item           The Talent carrying the rule.
 * @property {object} owner          Whose Talent it is (the recipient for their own).
 * @property {object|null} ownerToken
 * @property {boolean} reaction      The carrier is a ↺ Talent: offered as that Reaction, not applied.
 * @property {{key: string, per: string}|null} mark  A FIRST or ONCE to remember on the recipient.
 * @property {string} [trait]        Asked with `effect: "trait"` (0.35.0): the trait's key this
 *                                   preventer makes the recipient immune to, and `name` as written.
 * @property {string} [name]
 */

/**
 * The rules that would stop an effect landing on an actor now (the `prevent` hook point, defined
 * with the `prevent` kind). Triggered in category (../README.md): the hook itself answers with
 * data and writes nothing, and the caller that asked, in module/rules/prevent.mjs, is the one
 * client that acts on the answer (refusing the Condition write and posting the card, or offering
 * the Expose button). The dispatch is `ruleModifiers`' twin: every kind with `hooks.prevent`, its
 * own rules and the other tokens' FOR rules, try/catch, the answer validated.
 * @param {object} actor
 * @param {{effect: string, threat?: object|null, other?: object|null, scene?: object|null, encounter?: object|null}} context
 *        `effect` a condition id, "expose", or "trait" (0.35.0: immunity to a trait, with the keys
 *        of the thing's traits in `threat.traits`); `other` the creature doing the thing, which a
 *        Condition held against one creature alone is read by.
 * @returns {Preventer[]}
 */
export function rulePreventers(actor, context = {}) {
  const out = [];
  const skipped = [];
  const scene = context?.scene ?? null;
  for (const kind of KINDS.values()) {
    const hook = kind.hooks?.prevent;
    if (typeof hook !== "function") continue;
    const entries = rulesOfKind(actor, kind.id).map(e => ({ ...e, owner: actor, ownerToken: scene?.token ?? null }));
    if (scene?.tokens) {
      for (const other of scene.tokens) {
        if (!other?.actor || (other.actor === actor) || (other.token && scene.token && (other.token.id === scene.token.id))) continue;
        for (const e of rulesOfKind(other.actor, kind.id)) {
          const who = e.rule?.for?.who;
          if (who && (who !== "self")) entries.push({ ...e, owner: other.actor, ownerToken: other.token ?? null });
        }
      }
    }
    if (!entries.length) continue;
    for (const { entry, result, touched } of callHook(kind, "prevent", hook, entries, context, actor)) {
      // A Skip line that would have prevented this effect is dropped and asks to clear (0.16.0).
      // The answer is a list of preventers with no slot for a mark of nobody's, so the marks ride
      // on the returned array as `marks`, for the one client that acts (module/rules/prevent.mjs)
      // to write beside the preventer's own. A one-roll custom effect is never a preventer's
      // concern here: it is spent by a roll, and a prevention is not one.
      if (entry && touched && (entry.skip === true)) {
        for (const m of traceMarks(entry, actor)) {
          if (m.per === "state") addMark(skipped, m);
        }
      }
      for (const p of result) {
        if (!p || (typeof p !== "object") || !p.item) continue;
        out.push({
          item: p.item, owner: p.owner ?? actor, ownerToken: p.ownerToken ?? null,
          reaction: p.reaction === true,
          mark: (p.mark && p.mark.key && p.mark.per) ? { key: String(p.mark.key), per: String(p.mark.per) } : null,
          // Immunity to a trait (0.35.0): which trait this preventer answers for, and its name.
          ...(p.trait ? { trait: String(p.trait), name: String(p.name ?? p.trait) } : {})
        });
      }
    }
  }
  out.marks = skipped;
  return out;
}

/**
 * Is a creature immune to a thing that carries these traits (0.35.0; rulings 353 and 357)? Asked
 * of the `prevent` hook point with `effect: "trait"` and every key the traits name, then read as
 * groups of alternatives (./immunity.mjs): separate traits are each a way the thing works, so
 * immunity to one is immunity to it; one trait written "Auditory or Visual" needs both.
 *
 * No scene and no encounter are handed over: a trait immunity is written on a Condition's row with
 * no component, so it asks nothing about where anybody stands or which round it is, and EVERY
 * CLIENT ANSWERS THE SAME (the roller's, the writer's, the coordinator's, a GM on another scene).
 * A Reaction's answer is passed over: a ↺ carrier's immunity would be an offer, and none is made.
 *
 * @param {object} actor   The creature the thing would land on.
 * @param {string[]} traits  The thing's traits, as its Item stores them.
 * @param {{other?: object|null}} [context]  `other`: the creature doing the thing, which a
 *        Condition held against one creature alone is read by.
 * @returns {{covered: Array<{trait: string, name: string, by: string}>, traits: string, by: string}|null}
 *          The traits it is immune by ("Visual"; "Auditory and Visual") and what makes it so
 *          ("Blinded"), or null.
 */
export function ruleTraitImmunity(actor, traits, { other = null } = {}) {
  const keys = traitKeysOf(traits);
  if (!actor || !keys.length) return null;
  const immune = new Map();
  for (const p of rulePreventers(actor, { effect: TRAIT_IMMUNITY, threat: { traits: keys }, other, scene: null, encounter: null })) {
    if (p.reaction || !p.trait || immune.has(p.trait)) continue;
    immune.set(p.trait, { name: p.name ?? p.trait, by: plainName(p.item?.name ?? "") });
  }
  const covered = coveredGroup(traits, immune);
  return covered ? { covered, ...immunityWords(covered) } : null;
}

/* -------------------------------------------- */
/*  The `use` hook point (0.15.0)               */
/* -------------------------------------------- */

/**
 * @typedef {object} RuleUse
 * @property {object} item            The Talent used.
 * @property {object} [write]         An update to apply to the owner (`{ [path]: value }`).
 * @property {string} [say]           A line for the card.
 * @property {string} [refuse]        Why nothing happens (a notice; nothing is written or paid).
 */

/**
 * What the kinds do when the owner USES a Talent (the `use` hook point, defined with the `mark`
 * kind; ruling 176). Triggered in category (../README.md): the hook answers with data, and the one
 * client that used the Talent (its owner's, in `SwItem#use`) pays the cost, applies the writes and
 * posts the card. Only the rules ON THE USED ITEM are handed to a kind: a Talent's use is its
 * own business, never another Talent's. The dispatch is `ruleModifiers`' twin: every kind with
 * `hooks.use`, try/catch, the answer validated.
 * @param {object} actor
 * @param {object} item
 * @param {{target?: object|null, encounter?: object|null}} context
 * @returns {RuleUse[]}
 */
/**
 * Does this Item carry a rule of a kind that acts when the Item is used (`mark`)? The sheet shows
 * the Use control for it even when the Talent's name carries no cost glyph (a row whose Effect
 * says "You gain the Oathbound ❶ Maneuver" with a plain name pays nothing and still marks).
 * @param {object} item
 * @returns {boolean}
 */
export function usableByRule(item) {
  const rules = item?.system?.rules;
  if (!Array.isArray(rules)) return false;
  return rules.some(r => r?.kind && (typeof kindOf(r.kind)?.hooks?.use === "function"));
}

export function ruleUses(actor, item, context = {}) {
  const out = [];
  if (!actor || !item) return out;
  // The owner's alterations of the used Maneuver (0.24.0): an `ALTER: <Maneuver>.<property>` on one
  // of the owner's Talents changes what using it does, so a `use` hook is handed them and no kind
  // reads another kind's rules for itself. Asked once, only when a hook is about to be called.
  let alterations = null;
  for (const kind of KINDS.values()) {
    const hook = kind.hooks?.use;
    if (typeof hook !== "function") continue;
    // An Off line is already gone (`rulesOfKind`); a Skip line is read as On here, since a Use is
    // deliberate and a custom effect's carrier is no Item to use (0.16.0).
    const entries = rulesOfKind(actor, kind.id).filter(e => (e?.item === item) && (e.item?.type !== EFFECT_CARRIER_TYPE)).map(e => ({ ...e, owner: actor, skip: false }));
    if (!entries.length) continue;
    alterations ??= alterationsOf(actor, item);
    let result;
    try {
      result = hook(entries, { ...context, item, alterations }, actor);
    } catch (error) {
      console.error(`STARWROUGHT | the "${kind.id}" kind's use hook failed:`, error);
      continue;
    }
    if (!Array.isArray(result)) continue;
    for (const u of result) {
      if (!u || (typeof u !== "object") || !u.item) continue;
      const write = (u.write && (typeof u.write === "object") && !Array.isArray(u.write)) ? u.write : null;
      // 0.24.0: `warn`, lines the Item's card prints as warnings (a requirement the table should
      // look at; the use still happens), and `marks`, a LIMIT to file as FIRST and ONCE are filed.
      const warn = Array.isArray(u.warn) ? u.warn.map(w => String(w ?? "")).filter(Boolean) : [];
      const marks = Array.isArray(u.marks) ? u.marks.filter(m => m && (typeof m.key === "string") && (typeof m.per === "string")).map(m => ({ key: m.key, per: m.per })) : [];
      // 0.25.0: `perform`, the Maneuver this use performs as part of itself (the `subordinate`
      // kind; Mike's Subordinate Maneuver rule). The Item's own use then posts no card and pays
      // nothing itself: documents/item.mjs hands the cost and the marks to the subordinate's use.
      // 0.52.0: a part may be one of the system's own acts, a Strike of a kind, a Move or a Step
      // (rules/parts.mjs), and a row's answers are its parts in the order of its lines. The acts
      // are that module's list (`PART_ACTS`, 0.53.0: an Interact too), never one kept here.
      const act = PART_ACTS.includes(u.perform?.act) ? u.perform.act : null;
      const perform = (u.perform && (typeof u.perform === "object") && u.perform.slug)
        ? {
          slug: String(u.perform.slug), name: String(u.perform.name ?? u.perform.slug),
          ...(act ? { act, strike: (act === "strike") ? String(u.perform.strike ?? "quick") : null } : {})
        } : null;
      out.push({ item: u.item, write, say: u.say ? String(u.say) : "", refuse: u.refuse ? String(u.refuse) : "", warn, marks, perform });
    }
  }
  return out;
}

/**
 * The owner's `alter` rules that name this Maneuver, as a `use` hook reads them (0.24.0): the
 * property, and what it is set to. An Off line is gone. A Skip line comes back `skipped`, for the
 * hook to leave out this once, and a custom effect that lasts one roll comes back to be applied
 * and used up; each carries the `marks` that say so (a `per: "state"` mark clears the Skip, a
 * `per: "effect"` mark removes the row), which the hook hands back with a use that counted, so a
 * refused use or one outside an encounter spends neither. (The used Item's OWN lines still read a
 * Skip as On: a Use is deliberate.) A line with a rank condition holds when the owner's rank
 * meets it; one about the rank rolled cannot hold, since a use has no roll.
 * @param {object} actor
 * @param {object} item  The Maneuver being used.
 * @returns {Array<{property: string, movement: string|null, per: string|null, nothing: boolean, until: object|null, label: string, skipped: boolean, marks: Array<{key: string, per: string}>}>}
 */
export function alterationsOf(actor, item) {
  const slug = slugify(plainName(item?.name ?? ""));
  if (!slug) return [];
  const out = [];
  for (const entry of rulesOfKind(actor, "alter")) {
    const rule = entry?.rule;
    if (!rule?.to?.slug || (rule.to.slug !== slug) || (rule.to.type === "constellation")) continue;
    const whens = Array.isArray(rule.when) ? rule.when : (rule.when ? [rule.when] : []);
    let holds = true;
    for (const w of whens) {
      if (!w?.constellation || w.roll || w.trait || w.outcome || (typeof actor?.system?.proficiency !== "function")) { holds = false; break; }
      if (!rankMeets(actor.system.proficiency(w.constellation)?.rank ?? "untrained", w.op ?? "=", w.rank)) { holds = false; break; }
    }
    if (!holds) continue;
    out.push({
      property: String(rule.property ?? "").trim().toLowerCase(),
      movement: rule.movement ?? null,
      // 0.25.0: the limit a `limit` alteration sets ("round" | "encounter"), null on every other.
      per: rule.per ?? null,
      nothing: rule.nothing === true,
      until: rule.until ?? null,
      label: plainName(entry.item?.name ?? ""),
      skipped: entry.skip === true,
      marks: needsTrace(entry) ? traceMarks(entry, actor).map(m => ({ key: m.key, per: m.per })) : []
    });
  }
  return out;
}

/* -------------------------------------------- */
/*  The `card` hook point (0.15.0)              */
/* -------------------------------------------- */

/**
 * @typedef {object} RuleCardOffer
 * @property {object} item      The Talent offering.
 * @property {string} label     The button's text ("Quick Tongue ❶↺: reroll").
 * @property {string} action    The button's `data-action`, which the chat dispatch knows ("ruleReroll",
 *                              and since 0.25.0 "ruleUse": use the offering Item, the row's own path).
 * @property {string} [icon]    The button's icon, a Font Awesome class list; the reroll's when absent.
 */

/**
 * What the kinds offer on a posted card of the actor's roll (the `card` hook point, defined with
 * the `reroll` kind; ruling 177). Triggered in category: the hook answers with data, the chat
 * render pass (documents/chat.mjs) draws the buttons for the owner or the GM, and the presser's
 * client acts (documents/cards/reroll.mjs). The context is the card's flags, so a reload rebuilds
 * the same buttons from the same record.
 * @param {object} actor
 * @param {object} flags  The card's `flags.starwrought`.
 * @param {{encounter?: object|null}} [extra]
 * @returns {RuleCardOffer[]}
 */
export function ruleCardOffers(actor, flags, extra = {}) {
  const out = [];
  if (!actor || !flags) return out;
  for (const kind of KINDS.values()) {
    const hook = kind.hooks?.card;
    if (typeof hook !== "function") continue;
    // As in `ruleUses`: Off dropped, Skip read as On (a button is pressed on purpose), and a custom
    // effect's carrier offers no button, having no Item to pay or to name on the card (0.16.0).
    // 0.25.0: a Maneuver's entries carry the owner's alterations of it (`ALTER: <Maneuver>.limit`),
    // as a `use` hook is handed them, so an offer and the use it leads to read one limit.
    // Whatever the carrier is, as `ruleUses` hands them (an `ALTER` names its Maneuver by name, so
    // a carrier nothing alters gets an empty list).
    const altered = new Map();
    const alterationsFor = item => {
      if (!item) return [];
      if (!altered.has(item)) altered.set(item, alterationsOf(actor, item));
      return altered.get(item);
    };
    const entries = rulesOfKind(actor, kind.id).filter(e => e.item?.type !== EFFECT_CARRIER_TYPE)
      .map(e => ({ ...e, owner: actor, skip: false, alterations: alterationsFor(e.item) }));
    if (!entries.length) continue;
    let result;
    try {
      result = hook(entries, { ...flags, ...extra }, actor);
    } catch (error) {
      console.error(`STARWROUGHT | the "${kind.id}" kind's card hook failed:`, error);
      continue;
    }
    if (!Array.isArray(result)) continue;
    for (const o of result) {
      if (!o || (typeof o !== "object") || !o.item || !o.action) continue;
      // 0.25.0: an offer may name its icon (a Font Awesome class list); the reroll's is the default.
      const icon = (typeof o.icon === "string") && /^[a-z0-9 -]+$/i.test(o.icon) ? o.icon : "";
      out.push({ item: o.item, label: String(o.label ?? o.item.name ?? kind.id), action: String(o.action), ...(icon ? { icon } : {}) });
    }
  }
  return out;
}
