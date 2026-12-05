/**
 * Conditions, registered as Foundry status effects, and the static effect id each is created under.
 * Imports SYSTEM_ID from system.mjs for the padded id; nothing here imports the barrel, so there
 * is no import cycle.
 *
 * Pure at module scope, as every file in module/config/ is: no `game`, `CONFIG`, `foundry` or `ui`
 * outside a function body, because assets/build_foundry.mjs and the self-test import these from
 * plain Node (config.mjs says why).
 *
 * THE REGISTRY (0.33.0; rulings 322 and 323). Mike, 2026-11-18: "can we build a conditions.xlsx
 * that includes every condition, and the automation effects (if any) of it?", and by question:
 * the workbook is the source the system reads, and a new row makes a new Condition. So the list is
 * no longer fixed at import. `CONDITIONS` is a LIVE registry, emptied and refilled in place as
 * `TERRAIN_KINDS` is (./terrain.mjs): it always holds the BUILT-INS below, the Conditions the
 * system's own code knows by id, and `registerConditions(rows)` lays the workbook's rows over
 * them and adds the rows that match none (Supine is the first).
 *
 *   A BUILT-IN keeps its id, its `name` (an i18n key: `${name}Hint` and the English word that
 *   ends it are still read), its static status id and its `numeric`, whatever a row says. A row
 *   gives it a `label` (the name as the sheet prints it), its `effect` and `flavor` (the sheet's
 *   Effect and Description columns, 0.35.0), what it `includes`, its `rules` and, when the cell
 *   is filled, its icon.
 *   A NEW CONDITION takes its id from its name (letters and digits, lower-cased), is numeric when
 *   its row's Takes is N, and gets a static status id from a hash of its id alone, so adding a
 *   row never moves another's.
 *
 * Every registration REBUILDS from the built-ins plus the rows given: a row deleted from the sheet
 * is gone at the next one, and `registerConditions([])` is the system as it shipped before the
 * workbook.
 */

import { SYSTEM_ID } from "./system.mjs";

/** The icon a Condition made by a row wears when its Icon cell is empty. */
export const DEFAULT_CONDITION_ICON = "icons/svg/aura.svg";

/**
 * The Conditions the system's own code knows by id.
 * `numeric` conditions carry a value (Frightened 2, Fatigued 1, Stunned 1, Wounded 3).
 * `zone` conditions are Exposed, one per Zone (0.5.1): the token status mirrors
 * `system.zones.<zone>.exposed`, and toggling the status from the palette writes the Zone.
 * `criticalZone` conditions are Critically Hit, one per Zone (0.40.1): the same mirror, of
 * `system.zones.<zone>.critical`. A record's derived `mirror` is true for either family.
 * `rulesPage` names the Rules Reference journal page the condition's row and card title open.
 * `statusId` is the static ActiveEffect id when the default (see statusEffectId) would collide.
 * `system` (0.33.0) marks the ones the system itself puts on and takes off from other data: the
 * workbook holds their text and nothing else. THE FLAG IS THIS TABLE'S ALONE since 0.49.0: the
 * sheet's System column is gone (Mike, 2026-12-04: "since we have [RESOLVE] grammar for this
 * now"), and a row says the same thing with its own `[RESOLVE ...]` block (`declared`, below).
 * `aliases` (0.33.0) are other names a row or a cell may write it by: the handbook's table prints
 * "Blind" for `blinded`.
 */
const BUILT_INS = Object.freeze({
  offGuard: { id: "offGuard", name: "STARWROUGHT.Condition.offGuard", img: "icons/svg/downgrade.svg" },
  wrongFooted: { id: "wrongFooted", name: "STARWROUGHT.Condition.wrongFooted", img: "icons/svg/target.svg" },
  frightened: { id: "frightened", name: "STARWROUGHT.Condition.frightened", img: "icons/svg/terror.svg", numeric: true },
  prone: { id: "prone", name: "STARWROUGHT.Condition.prone", img: "icons/svg/falling.svg" },
  grabbed: { id: "grabbed", name: "STARWROUGHT.Condition.grabbed", img: "icons/svg/net.svg" },
  restrained: { id: "restrained", name: "STARWROUGHT.Condition.restrained", img: "icons/svg/padlock.svg" },
  heedless: { id: "heedless", name: "STARWROUGHT.Condition.heedless", img: "icons/svg/explosion.svg" },
  stunned: { id: "stunned", name: "STARWROUGHT.Condition.stunned", img: "icons/svg/daze.svg", numeric: true },
  slowed: { id: "slowed", name: "STARWROUGHT.Condition.slowed", img: "icons/svg/clockwork.svg", numeric: true },
  /**
   * Fatigued N (PHB v4.21, Conditions): -N Condition (maximum of 3, FATIGUED_MAX) to all four
   * Defenses and attack rolls (Evade and Guard only through v4.15), and no Exploration Mode
   * Activity but Travel; lowered by 1 by every ten minutes of uninterrupted rest (0.36.0, ruling
   * 372: the short rest, from the sheet's button or the Fatigued card's own, the table's word that
   * the ten minutes have passed) and ended by a night's rest (ruling 373). The end of the Combat
   * clears nothing (ruling 81). Raised by 1 on a failed Wind check and by 2 on a critical failure.
   */
  fatigued: { id: "fatigued", name: "STARWROUGHT.Condition.fatigued", img: "icons/svg/unconscious.svg", numeric: true },
  blinded: { id: "blinded", name: "STARWROUGHT.Condition.blinded", img: "icons/svg/blind.svg", aliases: ["blind"] },
  deafened: { id: "deafened", name: "STARWROUGHT.Condition.deafened", img: "icons/svg/deaf.svg", aliases: ["deaf"] },
  concealed: { id: "concealed", name: "STARWROUGHT.Condition.concealed", img: "icons/svg/light-off.svg" },
  hidden: { id: "hidden", name: "STARWROUGHT.Condition.hidden", img: "icons/svg/mystery-man.svg" },
  undetected: { id: "undetected", name: "STARWROUGHT.Condition.undetected", img: "icons/svg/invisible.svg" },
  unconscious: { id: "unconscious", name: "STARWROUGHT.Condition.unconscious", img: "icons/svg/unconscious.svg" },
  dying: { id: "dying", name: "STARWROUGHT.Condition.dying", img: "icons/svg/skull.svg", numeric: true, system: true },
  /** Any Zone carries a Wound. The Wounds themselves are per Zone on the actor (PHB v4.10). */
  wounded: { id: "wounded", name: "STARWROUGHT.Condition.wounded", img: "icons/svg/blood.svg", system: true },
  /** At 0 Vigor: every Hit Wounds the Zone it strikes, a Critical Hit twice; Grazes never Wound. */
  spent: { id: "spent", name: "STARWROUGHT.Condition.spent", img: "icons/svg/degen.svg", system: true },
  /** The Bind: a neutral Bind, or one someone Controls. The effect carries the particulars (0.5.1). */
  bound: { id: "bound", name: "STARWROUGHT.Condition.bound", img: "icons/svg/combat.svg", rulesPage: "The Bind", system: true },
  // "starwroughtcontrolled" and "starwroughtcontrolling" share their first sixteen characters, so
  // these two name their ids: a shared id would make the palette treat one as the other.
  controlled: { id: "controlled", name: "STARWROUGHT.Condition.controlled", img: "icons/svg/downgrade.svg", rulesPage: "The Bind", statusId: "starwroughtctrld", system: true },
  controlling: { id: "controlling", name: "STARWROUGHT.Condition.controlling", img: "icons/svg/upgrade.svg", rulesPage: "The Bind", statusId: "starwroughtctrlg", system: true },
  /** A Maneuver of three or more actions begun: one spent, the rest reserved. */
  preparing: { id: "preparing", name: "STARWROUGHT.Condition.preparing", img: "icons/svg/hazard.svg", system: true },
  dead: { id: "dead", name: "STARWROUGHT.Condition.dead", img: "icons/svg/skull.svg", system: true },
  /**
   * Exposed, one status per Zone (PHB v4.10: "the following condition is placed on you: Exposed
   * [Zone Name]"). Mirrors of `system.zones.<zone>.exposed`, never the record of it: the Zone is
   * the truth and `SwActor#setExposed` keeps the status in step, while the palette hooks in
   * starwrought.mjs carry a toggle on the token back to the Zone.
   */
  exposedHead: { id: "exposedHead", name: "STARWROUGHT.Condition.exposedHead", img: "icons/svg/eye.svg", zone: "head", rulesPage: "Exposed", statusId: "starwroughtxHead", system: true },
  exposedTorso: { id: "exposedTorso", name: "STARWROUGHT.Condition.exposedTorso", img: "icons/svg/bones.svg", zone: "torso", rulesPage: "Exposed", statusId: "starwroughtxTors", system: true },
  exposedArms: { id: "exposedArms", name: "STARWROUGHT.Condition.exposedArms", img: "icons/svg/thrust.svg", zone: "arms", rulesPage: "Exposed", statusId: "starwroughtxArms", system: true },
  exposedLegs: { id: "exposedLegs", name: "STARWROUGHT.Condition.exposedLegs", img: "icons/svg/leg.svg", zone: "legs", rulesPage: "Exposed", statusId: "starwroughtxLegs", system: true },
  /**
   * Critically Hit, one status per Zone (0.40.1; rulings 420 to 428). Mike, 2026-12-02: "I have
   * just made a condition called "critically hit"", with its row's Takes set to Zone. Mirrors of
   * `system.zones.<zone>.critical`, the Zone's Critical Hit effect that runs until a Recenter
   * (0.26.0), exactly as the four above mirror `exposed`: the Zone is the truth,
   * `SwActor#setCriticalEffect` keeps the status in step, and the hooks in starwrought.mjs carry a
   * toggle on the token back to the Zone. `criticalZone`, never `zone`: `zone` means "an Exposed
   * Zone's status" wherever it is read, and a second meaning there would light the wrong status.
   * One icon for the four (the four body icons are Exposed's); the row's Icon cell replaces it.
   */
  criticallyHitHead: { id: "criticallyHitHead", name: "STARWROUGHT.Condition.criticallyHitHead", img: "icons/svg/lightning.svg", criticalZone: "head", statusId: "starwroughtcHead", system: true },
  criticallyHitTorso: { id: "criticallyHitTorso", name: "STARWROUGHT.Condition.criticallyHitTorso", img: "icons/svg/lightning.svg", criticalZone: "torso", statusId: "starwroughtcTors", system: true },
  criticallyHitArms: { id: "criticallyHitArms", name: "STARWROUGHT.Condition.criticallyHitArms", img: "icons/svg/lightning.svg", criticalZone: "arms", statusId: "starwroughtcArms", system: true },
  criticallyHitLegs: { id: "criticallyHitLegs", name: "STARWROUGHT.Condition.criticallyHitLegs", img: "icons/svg/lightning.svg", criticalZone: "legs", statusId: "starwroughtcLegs", system: true }
});

/**
 * The two FAMILIES of built-ins that mirror a Zone, four statuses each, which ONE row of the
 * workbook describes together (0.40.1): the squeezed name of that row, to the field that names
 * the Zone on each of its four. A cell never names one of the eight as a Condition (the word
 * index leaves them out); `[VISIBLE exposed]` and `[VISIBLE critically hit]` read the Zone itself
 * (module/rules/visible.mjs).
 */
const MIRROR_FAMILIES = Object.freeze({ exposed: "zone", criticallyhit: "criticalZone" });

/** Is this built-in a mirror of a Zone (an Exposed status, or a Critically Hit one)? */
const mirrors = record => !!(record?.zone || record?.criticalZone);

/**
 * Does a squeezed name begin a mirror family's? "exposed", "exposedhead", "criticallyhitarms".
 * @param {string} key  Lower-cased, spaces and hyphens out.
 * @returns {"exposed"|"criticallyhit"|null}
 */
export function mirrorFamilyOf(key) {
  const text = String(key ?? "").trim().toLowerCase().replace(/[\s-]+/g, "");
  return Object.keys(MIRROR_FAMILIES).find(family => text.startsWith(family)) ?? null;
}

/** The four Zones, in the order the Exposed built-ins list them. */
const MIRROR_ZONES = Object.freeze(["head", "torso", "arms", "legs"]);

/**
 * A Zone's own state as a cell or a name WRITES it (0.40.1): `exposed`, `exposed legs`,
 * `exposed-legs`, `exposedLegs`, `Exposed: Legs` (as the status prints it), `critically hit`,
 * `critically-hit arms`, `criticallyHitArms`. Read by its WORDS, never by letters squeezed
 * together (the review of 0.40.1: squeezed, `ex posed` and `critic ally hit` read as the word), so
 * a slip is still an error. Unlike `mirrorFamilyOf`, which is the registry's test for a NAME a
 * Condition may not take, this is the grammar's reading of what was typed.
 * @param {string} written
 * @returns {{family: "exposed"|"criticallyHit", zone: string|null, extra: string}|null}
 *   null when the text does not begin with a family's word. `extra` is what follows it that is no
 *   Zone ("nerve" of `exposed nerve`), "" when the shape is exact: the word alone, or the word and
 *   one Zone.
 */
export function zoneStateOf(written) {
  const text = String(written ?? "").trim().toLowerCase();
  if (!text || /^[:-]|[:-]$/.test(text)) return null;
  const tokens = text.split(/[\s:-]+/).filter(Boolean);
  const first = tokens[0] ?? "";
  let family = null;
  let rest = [];
  if (first === "exposed") { family = "exposed"; rest = tokens.slice(1); }
  else if (first === "criticallyhit") { family = "criticallyHit"; rest = tokens.slice(1); }
  else if ((first === "critically") && (tokens[1] === "hit")) { family = "criticallyHit"; rest = tokens.slice(2); }
  else {
    // One word with the Zone run on, as a status's own id is written: `exposedLegs`.
    for (const [word, name] of [["exposed", "exposed"], ["criticallyhit", "criticallyHit"]]) {
      const zone = first.startsWith(word) ? first.slice(word.length) : "";
      if (MIRROR_ZONES.includes(zone)) { family = name; rest = [zone, ...tokens.slice(1)]; break; }
    }
  }
  if (!family) return null;
  if (!rest.length) return { family, zone: null, extra: "" };
  if ((rest.length === 1) && MIRROR_ZONES.includes(rest[0])) return { family, zone: rest[0], extra: "" };
  return { family, zone: null, extra: rest.join(" ") };
}

/**
 * The words a NEW Condition may not be named, each because it already means something where a
 * Condition's name is read: the words a `[VISIBLE ...]` block reads before it asks for a
 * Condition (module/rules/visible.mjs), the words of a name (module/rules/effect-list.mjs), and
 * "exposed" and "criticallyhit", which are a Zone's own (0.40.1 for the second). Compared squeezed
 * (lower-cased, spaces and hyphens out). The self-test holds this list against the VISIBLE words,
 * so the two cannot drift.
 */
export const RESERVED_CONDITION_NAMES = Object.freeze([
  "bind", "spell", "spells", "shield", "shieldraised", "raisedshield", "rigid", "freehand", "handfree", "holding",
  "weapon", "meleeweapon", "rangedweapon", "foe", "ally", "creature", "encounter", "effect", "effects",
  "and", "or", "not", "self", "target", "mine", "used", "with", "na", "n/a", "none", "exposed", "criticallyhit",
  // 0.35.0: the two words `IMMUNE:` reads that are no Condition. A row named "Expose" would take
  // the id the `prevent` kind keeps for an Exposed Zone (an open hole through 0.34.0), and one
  // named "Trait" the id it keeps for immunity to a trait.
  "expose", "trait",
  // 0.48.0: the two words `[VISIBLE ...]` reads for what Hide needs. A row named "Cover" or
  // "Concealment" would be read as the word and never as the Condition. ("Taking Cover" is a name
  // of its own.) And `x`, which `IFT: X` reads as the creature a Condition is about.
  "concealment", "cover", "x"
]);

/**
 * The words a new Condition's name may not BEGIN with: a `[VISIBLE ...]` block reads the phrase
 * they open as something else (`weapon loaded`, `foe in reach`, `effect Blessed`, `bind, neutral`,
 * `not prone`), so a Condition called "Weapon Bound" could never be asked for.
 */
export const RESERVED_CONDITION_FIRST_WORDS = Object.freeze([
  "weapon", "foe", "foes", "enemy", "enemies", "ally", "allies", "creature", "creatures", "effect", "effects", "bind", "not"
]);

/**
 * May a NEW Condition carry this name? False when the name, or the word it begins with, already
 * means something else where a Condition is read (the two lists above; "exposed" and "critically
 * hit" are a Zone's own, and so is any name that begins with either: "Exposed Flank").
 * @param {string} label  The row's name, its suffix already off.
 * @returns {boolean}
 */
export function conditionNameFree(label) {
  const key = squeeze(label);
  if (!key || RESERVED_CONDITION_NAMES.includes(key) || mirrorFamilyOf(key)) return false;
  const words = String(label ?? "").trim().toLowerCase().split(/[\s-]+/);
  if (RESERVED_CONDITION_FIRST_WORDS.includes(words[0])) return false;
  if (((words[0] === "melee") || (words[0] === "ranged")) && (words[1] === "weapon")) return false;
  return true;
}

/** The values a row's Takes cell may hold: nothing, a value, a Zone, or a creature. */
export const CONDITION_TAKES = Object.freeze(["", "n", "zone", "x"]);

/**
 * The Conditions, keyed by id: the live registry (the header, THE REGISTRY). Each record is frozen:
 * `{ id, name, label, img, numeric, zone, criticalZone, mirror, rulesPage, statusId, system,
 * aliases, builtIn, takes, effect, flavor, includes: [{ id, against }], rules, declared, listed }`.
 * `declared` (0.49.0) is true when the row carries its `[RESOLVE ...]` block, which says the
 * system's own code runs the Condition; the block is LIFTED OUT of `rules` here, so no reader of
 * a Condition's lines ever meets it. `mirror`
 * (0.40.1) is true for a status that mirrors a Zone, an Exposed one (`zone`) or a Critically Hit
 * one (`criticalZone`): no cell names it and no rule reads it. `effect` is the rules text players
 * read and `flavor` the row's one line of flavor (0.35.0; the sheet's Effect and Description
 * columns). There is no `description` on a record: through 0.34.0 that word meant the rules text,
 * and a reader left on it should find nothing rather than the flavor line.
 * @type {Object<string, object>}
 */
export const CONDITIONS = {};

/** Lower-cased, spaces and hyphens out: the form a Condition's name is compared in. */
function squeeze(word) {
  return String(word ?? "").trim().toLowerCase().replace(/[\s-]+/g, "");
}

/** The English word that ends a built-in's i18n key: "offGuard", "prone". */
function keyWord(record) {
  return String(record?.name ?? "").split(".").at(-1);
}

/** "offGuard" as it is printed: "Off-Guard". */
function titled(word) {
  const spaced = String(word ?? "").replace(/([a-z])([A-Z])/g, "$1-$2");
  return spaced ? spaced[0].toUpperCase() + spaced.slice(1) : "";
}

/** The squeezed word a built-in is found by, to its id: the id, its key's word, its aliases. */
const BUILT_IN_WORDS = (() => {
  const out = new Map();
  for (const [id, record] of Object.entries(BUILT_INS)) {
    if (mirrors(record)) continue;
    for (const word of [id, keyWord(record), ...(record.aliases ?? [])]) {
      const key = squeeze(word);
      if (key) out.set(key, id);
    }
  }
  return out;
})();

/**
 * The four statuses of each mirror family, by the family's squeezed row name: the one "Exposed"
 * row of the workbook describes the first four together, the one "Critically Hit" row the others.
 */
const FAMILY_IDS = Object.freeze(Object.fromEntries(Object.entries(MIRROR_FAMILIES).map(
  ([family, field]) => [family, Object.freeze(Object.values(BUILT_INS).filter(c => c[field]).map(c => c.id))]
)));

/**
 * The family a sheet MAY leave without a row (0.40.1, ruling 424), to the id it is reported under:
 * Critically Hit became a Condition after the sheets that ship were written, so a sheet with no
 * such row still builds, the four running on the system's own text. Exposed is no such family: a
 * sheet without its row is refused, as it always was.
 */
const OPTIONAL_FAMILIES = Object.freeze({ criticallyhit: "criticallyHit" });

/** The live word index: squeezed word to id, for every Condition a cell may name (never a Zone's). */
let WORDS = new Map();

/**
 * Does any registered row say what a creature cannot DO (0.45.0; ruling 495): a `CANNOT` line that
 * names kinds of movement, or a `MUST` line? Noted by `registerConditions` each time it runs.
 */
let SAYS_MOVEMENT = false;

/** Is this stored rule one that says what a creature cannot do (never an unread line's error entry)? */
function saysMovement(rule) {
  return ((rule?.kind === "cannot") && Array.isArray(rule.moves)) || (rule?.kind === "must");
}

/** A built-in as the registry holds it before any row is laid over it. */
function builtInRecord(record) {
  return {
    id: record.id, name: record.name, label: null, img: record.img,
    numeric: record.numeric === true, zone: record.zone ?? null, criticalZone: record.criticalZone ?? null,
    mirror: mirrors(record), rulesPage: record.rulesPage ?? null,
    statusId: record.statusId ?? null, system: record.system === true,
    aliases: [...(record.aliases ?? [])], builtIn: true,
    takes: record.numeric ? "n" : (mirrors(record) ? "zone" : ""), effect: "", flavor: "", includes: [], rules: [], listed: true,
    // 0.49.0: does the row carry its `[RESOLVE ...]` block? False for a built-in no row describes.
    declared: false,
    // 0.48.0: what the creature X counts as, against whoever has this Condition to X (the sheet's
    // "X counts as" column: Hidden and Undetected say Wrong-Footed). Ids; empty for a row without.
    xCountsAs: []
  };
}

/**
 * A 16-character static ActiveEffect id for a Condition a row made: a hash of its id alone (FNV-1a,
 * twice, in base 36), so a new row never moves another's id and two ids that share their first
 * letters (the padded built-in formula keeps only five) cannot collide. Letters and digits only,
 * which is what a document id may be.
 * @param {string} id  The new Condition's id.
 * @returns {string}
 */
export function newStatusId(id) {
  const text = String(id ?? "");
  const hash = seed => {
    let h = seed >>> 0;
    for (let i = 0; i < text.length; i += 1) {
      h ^= text.charCodeAt(i);
      h = Math.imul(h, 0x01000193) >>> 0;
    }
    return h.toString(36).padStart(7, "0").slice(-7);
  };
  return `sw${hash(0x811c9dc5)}${hash(0x01234567)}`.padEnd(16, "0").slice(0, 16);
}

/** The id a NEW Condition gets from its name: its letters and digits, lower-cased ("Supine" is `supine`). */
export function newConditionId(name) {
  return String(name ?? "").toLowerCase().replace(/[^a-z0-9]+/g, "");
}

/**
 * A row's name without the suffix the handbook's table prints after it: "Frightened N",
 * "Exposed [Zone]", "Wrong-Footed [X]", "Bound [X]" are Frightened, Exposed, Wrong-Footed, Bound.
 */
export function conditionRowName(name) {
  return String(name ?? "").replace(/\s*\[[^\]]*\]\s*$/, "").replace(/\s+N$/, "").trim();
}

/**
 * Read one entry of a row's Includes: `Off-Guard`, or `Off-Guard against X` (only against the
 * creature that put this Condition on). Null for an empty entry.
 * @param {string|{name?: string, id?: string, against?: boolean}} entry
 * @returns {{name: string, against: boolean}|null}
 */
export function readInclude(entry) {
  if (entry && (typeof entry === "object")) {
    const name = String(entry.name ?? entry.id ?? "").trim();
    return name ? { name, against: entry.against === true } : null;
  }
  const text = String(entry ?? "").trim();
  if (!text) return null;
  const against = /\s+against\s+x$/i.test(text);
  return { name: text.replace(/\s+against\s+x$/i, "").trim(), against };
}

/**
 * Fill the registry from the workbook's rows (content/conditions.json's records, or the build's
 * own), replacing whatever it held: `CONDITIONS` is emptied and refilled in place with the
 * built-ins, each row laid over the built-in it names or added as a new Condition. Throws on a row
 * it cannot take (no name, a reserved name, two rows for one Condition, an Includes that names no
 * Condition); nothing is changed when it throws.
 *
 * A row: `{ name, takes?, effect?, description?, includes?, rules?, icon?, listed?, statusId? }`.
 * `effect` is the rules text and `description` the flavor line (0.35.0); a row with no `effect`
 * key was built before then, when `description` was the rules, and is read so. `includes` is a
 * list of names (or `{ name, against }`), `rules` the parsed Automation lines. A `system` key on a
 * row is read by nothing since 0.49.0 (the sheet's column is retired): which Conditions the
 * system runs is this file's own table. A `resolve` rule among `rules` is the row's `[RESOLVE
 * ...]` block: it sets the record's `declared` and is taken out of its `rules`.
 * `xCountsAs` (0.48.0) is a list of names, on a row whose Takes is X: what the creature X counts
 * as against whoever has this Condition to it ("Hidden to X": X is Wrong-Footed against you).
 *
 * @param {Array<object>} rows
 * @returns {{created: string[], matched: string[], missing: string[], optional: string[]}}  The
 *          ids of the Conditions rows made, of the built-ins rows described, and of the built-ins
 *          no row describes (a Zone's Exposed status counts as described by the one "Exposed" row,
 *          reported as `exposed`). `optional` (0.40.1) is the families a sheet may leave without a
 *          row and did (`criticallyHit`): said by the build as a warning, never a refusal.
 */
export function registerConditions(rows) {
  const next = {};
  for (const record of Object.values(BUILT_INS)) next[record.id] = builtInRecord(record);
  const words = new Map(BUILT_IN_WORDS);
  const seen = new Set();
  const created = [];
  const matched = [];
  const pending = [];

  for (const row of Array.isArray(rows) ? rows : []) {
    if (!row || (typeof row !== "object")) continue;
    const label = conditionRowName(row.name);
    if (!label) throw new Error("a Condition needs a name (the row's Condition cell)");
    const key = squeeze(label);
    const takes = squeeze(row.takes);
    if (!CONDITION_TAKES.includes(takes)) throw new Error(`"${label}": Takes is blank, N, Zone or X, not "${row.takes}"`);
    // Two texts since 0.35.0. A row with no `effect` key is the older shape (one text, the rules).
    const older = !Object.hasOwn(row, "effect");
    const effect = String((older ? row.description : row.effect) ?? "").trim();
    const flavor = older ? "" : String(row.description ?? "").trim();
    // THE ROW'S OWN `[RESOLVE ...]` BLOCK (0.49.0; ruling 561) is a marker, never a line: lifted
    // out here, the one place the build and the client both pass through, so nothing that reads
    // a Condition's lines (the carriers, the clock, what it forbids, the sheet's list) meets it.
    // A block that did not read stays among the lines as the error entry it is.
    const every = Array.isArray(row.rules) ? row.rules : [];
    const isBlock = rule => !!rule && (typeof rule === "object") && !rule.error && (rule.kind === "resolve");
    const declared = every.some(isBlock);
    const rules = declared ? every.filter(rule => !isBlock(rule)) : every;
    const icon = String(row.icon ?? "").trim();
    const listed = row.listed !== false;
    const includes = (Array.isArray(row.includes) ? row.includes : []).map(readInclude).filter(Boolean);
    // "X counts as" (0.48.0): names, read once every row is known, as Includes are.
    const counts = (Array.isArray(row.xCountsAs) ? row.xCountsAs : [])
      .map(entry => String(((entry && (typeof entry === "object")) ? (entry.name ?? entry.id) : entry) ?? "").trim()).filter(Boolean);
    if (counts.length && (takes !== "x") && !Object.hasOwn(FAMILY_IDS, key)) {
      throw new Error(`"${label}": X counts as says "${counts.join(", ")}", and this Condition's Takes is not X: there is no creature for X to be`);
    }

    // The one "Exposed" row describes the four statuses that mirror the Zones, and the one
    // "Critically Hit" row the four that mirror their Critical Hit effects (0.40.1). The row gives
    // them its texts and its icon and nothing else: no label (each keeps its own name, "Exposed:
    // Head"), no lines and no Includes, which the build refuses on such a row. Its one block
    // (`[RESOLVE exposed]`, 0.49.0) is noted on all four.
    if (Object.hasOwn(FAMILY_IDS, key)) {
      if (seen.has(key)) throw new Error(`two rows describe the Condition "${label}"`);
      seen.add(key);
      for (const id of FAMILY_IDS[key]) {
        next[id] = { ...next[id], effect, flavor, listed, declared, ...(icon ? { img: icon } : {}) };
        matched.push(id);
      }
      continue;
    }

    const builtIn = words.get(key) ?? null;
    if (builtIn && next[builtIn]?.builtIn) {
      if (seen.has(builtIn)) throw new Error(`two rows describe the Condition "${label}"`);
      seen.add(builtIn);
      next[builtIn] = { ...next[builtIn], label, takes: takes || next[builtIn].takes, effect, flavor, rules, declared, listed, ...(icon ? { img: icon } : {}) };
      words.set(key, builtIn);
      matched.push(builtIn);
      pending.push({ id: builtIn, label, includes, counts });
      continue;
    }

    // A new Condition (ruling 323). A name that begins with a family's is said first, by what it
    // is (the review of 0.40.1). There is no "marked System" refusal since 0.49.0: the sheet has
    // no such column, and a new Condition is never one the system runs.
    const begun = mirrorFamilyOf(key);
    if (begun) {
      const own = (begun === "exposed") ? "Exposed" : "Critically Hit";
      throw new Error(`"${label}" cannot name a Condition: ${own} is the system's own, and ONE row named ${own} describes its four statuses (Head, Torso, Arms, Legs)`);
    }
    const id = newConditionId(label);
    if (!id || !/^[a-z]/.test(id)) throw new Error(`"${label}" cannot name a Condition: a name begins with a letter`);
    // Asked of the name AND of the id it makes: the id drops every mark, so "Trai't" would
    // otherwise take the word `trait`, and "Expo'se" the kind's own `expose` (the review of 0.35.0).
    if (!conditionNameFree(label) || !conditionNameFree(id)) {
      throw new Error(`"${label}" cannot name a Condition: the word already means something else where a Condition is read`);
    }
    if (takes === "zone") throw new Error(`"${label}": only the system's own Conditions take a Zone (Exposed, Critically Hit)`);
    if (next[id] || seen.has(id)) throw new Error(`two rows describe the Condition "${label}"`);
    // The id is the name's letters and digits, and a cell reads a Condition by that same squeezed
    // word. A name that differs from another Condition's only by a mark the id drops (an
    // apostrophe: "Off'Guard") would take that Condition's word and be read in its place by every
    // cell that names it (the review of 0.33.0): refused, naming the Condition it would shadow.
    const shadowed = words.get(id) ?? Object.keys(next).find(k => k.toLowerCase() === id) ?? null;
    if (shadowed) {
      throw new Error(`"${label}" would be read as the Condition "${next[shadowed]?.label ?? titled(keyWord(next[shadowed])) ?? shadowed}" wherever a cell names it: the two names differ only by a mark; rename the row`);
    }
    seen.add(id);
    next[id] = {
      id, name: label, label, img: icon || DEFAULT_CONDITION_ICON,
      numeric: takes === "n", zone: null, criticalZone: null, mirror: false, rulesPage: null,
      statusId: String(row.statusId ?? "").trim() || newStatusId(id), system: false,
      aliases: [], builtIn: false, takes, effect, flavor, includes: [], rules, declared: false, listed, xCountsAs: []
    };
    words.set(key, id);
    words.set(id, id);
    created.push(id);
    pending.push({ id, label, includes, counts });
  }

  // Includes are read once every row is known, so a row may name one that comes after it.
  for (const { id, label, includes, counts } of pending) {
    const out = [];
    for (const entry of includes) {
      const target = words.get(squeeze(conditionRowName(entry.name))) ?? null;
      if (!target) throw new Error(`"${label}" includes "${entry.name}", which is no Condition`);
      if (target === id) throw new Error(`"${label}" includes itself`);
      if (!out.some(e => (e.id === target) && (e.against === entry.against))) out.push({ id: target, against: entry.against });
    }
    // "X counts as" (0.48.0): each name a Condition, never this one.
    const as = [];
    for (const name of counts ?? []) {
      const target = words.get(squeeze(conditionRowName(name))) ?? null;
      if (!target || next[target]?.mirror) throw new Error(`"${label}": X counts as "${name}", which is no Condition`);
      if (target === id) throw new Error(`"${label}": X cannot count as ${label} itself`);
      if (!as.includes(target)) as.push(target);
    }
    next[id] = { ...next[id], includes: out, xCountsAs: as };
  }

  const statusIds = new Map();
  for (const record of Object.values(next)) {
    const sid = record.statusId ?? `${SYSTEM_ID}${record.id}`.padEnd(16, "0").slice(0, 16);
    if (!/^[A-Za-z0-9]{16}$/.test(sid)) throw new Error(`the Condition "${record.label ?? record.id}" has the status id "${sid}", which is not 16 letters and digits`);
    if (statusIds.has(sid)) throw new Error(`the Conditions "${record.label ?? record.id}" and "${statusIds.get(sid)}" share the status id "${sid}"`);
    statusIds.set(sid, record.label ?? record.id);
  }

  for (const id of Object.keys(CONDITIONS)) delete CONDITIONS[id];
  for (const [id, record] of Object.entries(next)) {
    CONDITIONS[id] = Object.freeze({
      ...record, includes: Object.freeze(record.includes.map(e => Object.freeze({ ...e }))), xCountsAs: Object.freeze([...(record.xCountsAs ?? [])])
    });
  }
  WORDS = words;
  SAYS_MOVEMENT = Object.values(next).some(record => (Array.isArray(record.rules) ? record.rules : []).some(saysMovement));
  const missing = Object.values(BUILT_INS).filter(c => !mirrors(c) && !seen.has(c.id)).map(c => c.id);
  const optional = [];
  for (const family of Object.keys(FAMILY_IDS)) {
    if (seen.has(family)) continue;
    if (Object.hasOwn(OPTIONAL_FAMILIES, family)) optional.push(OPTIONAL_FAMILIES[family]);
    else missing.push(family);
  }
  return { created, matched, missing, optional };
}

// The registry as the system ships with no workbook read: the built-ins alone.
registerConditions([]);

/** Do any rows stand over the built-ins? False until a workbook's rows are registered. */
export function conditionsRegistered() {
  return Object.values(CONDITIONS).some(c => !c.builtIn || c.label !== null);
}

/**
 * THE SWITCH FROM THE CODE'S MOVEMENT RULES TO THE SHEET'S (0.45.0; ruling 495). Through 0.44.0
 * the system's own code knew Prone and Supine by name: a Prone creature Crawls, a Supine one's
 * drag is refused. Since 0.45.0 a Condition's row says it (`[EFFECT CANNOT: move, step]`,
 * `[EFFECT MUST: escape]`). The sheets built before then say nothing of movement, so the code's
 * rules stand UNTIL A REGISTERED SHEET FIRST SAYS ANY SUCH LINE, on any row; from then on the
 * rows alone decide, for every Condition, and Prone and Supine stop only what their own rows
 * say. The switch is for the whole sheet, and the Conditions build warns when Prone or Supine
 * then stops less than the code did.
 *
 * One reader asks it: `forbiddenMoves` (module/rules/cannot.mjs).
 * @returns {boolean}
 */
export function conditionsSayMovement() {
  return SAYS_MOVEMENT;
}

/** The ids of the built-ins, the Conditions the system's own code knows. */
export function builtInConditionIds() {
  return Object.keys(BUILT_INS);
}

/**
 * A Condition by the name a cell writes (0.28.0; the `prevent` kind's own reading since 0.13.0,
 * shared with `visible`): the id, the name the workbook gives it, the English name that ends a
 * built-in's i18n key, or an alias, with case, spaces and hyphens ignored, so `prone`,
 * `Off-Guard`, `off guard`, `offGuard` and `Blind` all read. The Exposed-by-Zone statuses, and
 * since 0.40.1 the Critically Hit ones, are mirrors of a Zone and never a Condition a rule names.
 * Null for a word that is none.
 * @param {string} word
 * @returns {string|null}  A key of CONDITIONS.
 */
export function conditionIdOf(word) {
  const key = squeeze(word);
  return (key && WORDS.get(key)) || null;
}

/** A Condition's name as it is printed: the workbook's, else a built-in's own ("Off-Guard"). */
export function conditionLabel(id) {
  const record = CONDITIONS[id];
  if (!record) return titled(id) || String(id ?? "");
  return record.label || titled(keyWord(record)) || String(id);
}

/**
 * What to show for a Condition's name on a screen, for the caller to localize: the workbook's name
 * ("Blind"), which localizes to itself, else a built-in's i18n key (an Exposed Zone's, and every
 * built-in before a workbook is read).
 */
export function conditionNameKey(id) {
  const record = CONDITIONS[id];
  return record ? (record.label || record.name) : String(id ?? "");
}

/**
 * The rules text players read for a Condition: its row's Effect, or "" when the workbook gives
 * none (a caller may then fall back to the built-in's `${name}Hint` string). `conditionDescription`
 * through 0.34.0, when the sheet's one text column was headed Description; retired by name in
 * 0.35.0, so that a caller left on the old word fails at import instead of showing flavor as rules.
 */
export function conditionEffect(id) {
  return String(CONDITIONS[id]?.effect ?? "");
}

/** A Condition's one line of flavor: its row's Description (0.35.0), or "". */
export function conditionFlavor(id) {
  return String(CONDITIONS[id]?.flavor ?? "");
}

/**
 * `[X]` IN A CONDITION'S TEXT IS THE CREATURE IT IS ABOUT (0.35.1; rulings 361 to 365). Mike, of
 * Bound's "Your implement is in a neutral Bind with X's": "should we make it some sort of
 * variable?", then "There might be a day where I want to just have an "X" somewhere though ...
 * since we use brackets for automation, how about [X]". So a row whose Takes is X writes `[X]`
 * where the creature's name should appear, and a bare X stays the letter it is.
 *
 * Where a text is shown FOR ONE CREATURE (a sheet's tooltip, the token's hover card) the caller
 * fills it with `fillConditionText`; a reference table has no creature in mind and prints the text
 * as typed (Mike). Who the creature is belongs to the caller, which has the Actor
 * (module/helpers/effects.mjs, `conditionCreature`).
 */
export const CONDITION_TEXT_X = "[X]";
const TEXT_X = /\[\s*x\s*\]/gi;

/** Does this Condition take a creature (its row's Takes is X)? Then `[X]` in its texts is that creature. */
export function conditionTakesCreature(id) {
  return String(CONDITIONS[id]?.takes ?? "").toLowerCase() === "x";
}

/** Does a text write the placeholder at all? */
export function hasConditionTextX(text) {
  return /\[\s*x\s*\]/i.test(String(text ?? ""));
}

/**
 * A Condition's text with every `[X]` filled in. Pure, and it escapes nothing: the caller escapes
 * the result, so a name with a mark in it is as safe as the text.
 * @param {string} text  The row's Effect or Description, as typed.
 * @param {object} [fill]
 * @param {string} [fill.x]         The creature's name. Printed as it stands.
 * @param {string} [fill.fallback]  What to say when nobody is named ("that creature"): given a
 *        capital where the placeholder begins a sentence, and nowhere else.
 * @returns {string}  The text; unchanged when it writes no `[X]`, or when neither is given.
 */
export function fillConditionText(text, { x = "", fallback = "" } = {}) {
  const source = String(text ?? "");
  const name = String(x ?? "").trim();
  const other = String(fallback ?? "").trim();
  if (!name && !other) return source;
  return source.replace(TEXT_X, (match, offset) => {
    if (name) return name;
    const before = source.slice(0, offset);
    const opens = !before.trim() || /[.!?]["')\u2019\u201d]*\s+$/.test(before) || /\n\s*$/.test(before);
    return opens ? other[0].toUpperCase() + other.slice(1) : other;
  });
}

/** The names a cell may write a Condition by, in order, for a message: "prone, grabbed, ...". */
export function conditionWords() {
  return Object.values(CONDITIONS).filter(c => !c.mirror).map(c => (c.builtIn ? keyWord(c) : c.id).toLowerCase());
}

/**
 * Does the registry hold rule lines for this Condition? Lines that READ: one the lenient
 * Conditions build stored as an error entry (0.45.0) is no line.
 */
export function conditionHasRules(id) {
  return (CONDITIONS[id]?.rules ?? []).some(rule => rule && !rule.error);
}

/**
 * Does this Condition's row carry its `[RESOLVE ...]` block (0.49.0)? The row's own word that the
 * system's code runs the Condition; false for a row without one, which is run just the same.
 */
export function conditionDeclared(id) {
  return CONDITIONS[id]?.declared === true;
}

/** Is this one of the Conditions the system alone puts on and takes off (this file's own table)? */
export function conditionIsSystems(id) {
  return CONDITIONS[id]?.system === true;
}

/**
 * Does a ROW of the workbook describe this Condition? Then the row, and never the code, says what
 * the Condition does (ruling 329): its lines, or nothing at all when its cell is blank or `N/A`.
 * A built-in no row describes (the Conditions file could not be read, or the build has not been
 * run) is the system's own, and the numbers the code had for it stand.
 * @param {string} id
 * @returns {boolean}
 */
export function conditionHasRow(id) {
  const record = CONDITIONS[id];
  return !!record && (!record.builtIn || (record.label !== null));
}

/** Zone key -> the Exposed condition that mirrors it. */
export const ZONE_CONDITIONS = Object.freeze(Object.fromEntries(
  Object.values(BUILT_INS).filter(c => c.zone).map(c => [c.zone, c.id])
));

/** Zone key -> the Critically Hit condition that mirrors its Critical Hit effect (0.40.1). */
export const CRITICAL_CONDITIONS = Object.freeze(Object.fromEntries(
  Object.values(BUILT_INS).filter(c => c.criticalZone).map(c => [c.criticalZone, c.id])
));

/**
 * The static ActiveEffect id a condition is created under, the one Foundry's token palette looks
 * for (`Actor#toggleStatusEffect` matches on `_id`, and the HUD lights a status only when the
 * effect carries it). Sixteen alphanumeric characters: the system id and the condition id, padded,
 * except where a condition names its own because the padded form would collide. The system's own
 * `SwActor#setCondition` creates under the same id, so a status set by the rules and one toggled
 * from the token are the same effect and never a pair (0.5.1, "one Bind, one effect"). A Condition
 * a row made carries a hashed id of its own (`newStatusId`, 0.33.0).
 * @param {string} id  A key of CONDITIONS.
 * @returns {string}
 */
export function statusEffectId(id) {
  return CONDITIONS[id]?.statusId ?? `${SYSTEM_ID}${id}`.padEnd(16, "0").slice(0, 16);
}
