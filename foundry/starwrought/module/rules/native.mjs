/**
 * The words of `[RESOLVE <word>]` (0.40.0; rulings 407, 408, 416 to 419): what the system's own
 * code runs, by the word a row declares. Mike, 2026-12-02, of Strike's cell: "for native functions
 * like Strike and Cast, I think I should have a RESOLVE grammar ... That way it is explicit when an
 * action uses a built-in/native automation", and of its reach: "Anything that has complex code
 * that will not otherwise be fully specified in the Automation column".
 *
 * Through 0.39.0 the system knew such a row by its NAME: a row named Strike Struck, a Talent named
 * Parry was the Parry Reaction, and a rename quietly made either a plain row. The word says it in
 * the cell now, and this module is the one list of the words.
 *
 * TWO FAMILIES. A Maneuver word is written on a Maneuver's own row (`[RESOLVE strike]`); a
 * Reaction word on the row of the Talent that gives the Reaction (`[RESOLVE parry]`, and
 * `[RESOLVE give ground]` on Evade Training, the Root that grants it). `posture` is the general
 * Posture rule (ruling 408): a free answer on the Defense whose Constellation the Talent is filed
 * under, with a Zone of the defender's choice Exposed.
 *
 * A word is read by its slug, so `gain control`, `Gain Control` and `gain-control` are one word.
 *
 * THE BLOCK WINS OVER THE NAME, AND THE NAME STILL STANDS WHERE THERE IS NO BLOCK (ruling 416):
 * shipped content was built before the word existed, so `nativeWordOf` answers the Item's own
 * block first and its name second, and says which (`declared`). Ending that fallback is a later
 * step, once the sheets ship with the blocks.
 *
 * THE NAME GIVES WAY TO THE CELL (0.46.0; ruling 508; Mike, of Gain Control: "take that out of
 * RESOLVE"). A word may say what a cell must carry for a row of its name, with no RESOLVE block,
 * to say for itself what it does (`cell`): Gain Control gives way to a cell that declares its
 * own check AND carries a line that sets the Bind, since such a row says both what it rolls and
 * what the roll does. A CHECK ALONE DOES NOT GIVE WAY (the review of 0.46.0): Mike's own built
 * row carried his draft, a `[CHECK ...]` block and lines that did not read yet, and would have
 * rolled and changed no Bind where the system's code had run it the day before.
 * `cellRunWordOf` is that one test. `nativeWordOf` still answers the word by the name (it
 * is how the row is FOUND, by the Bind line's button and Parry's free attempt); `nativeOf`
 * (./cost.mjs), which is what every reader of "does the system run this row" asks, answers no.
 *
 * A THIRD FAMILY, THE CONDITIONS (0.49.0; rulings 561, 562, 564). Mike, 2026-12-04, deleting the
 * Conditions sheet's System column: "since we have [RESOLVE] grammar for this now". A Condition
 * word is written on that Condition's own row of the Conditions sheet (`[RESOLVE dying]`), and it
 * is a MARKER ONLY: the word must be the row's own Condition, and nothing is run or not run by it
 * (the system knows its Conditions by id; renaming one stays a code change). Sixteen words. Ten
 * are Conditions the system alone puts on and takes off (`alone`); six carry lines on their rows
 * and have code of their own behind them too (ruling 564: the code gives the Condition an effect
 * on its holder, or runs its value, that no line of its row says). Each carries one plain line
 * saying what the code does (`does`), which the sheet shows under the Condition.
 * AN ITEM IS NEVER A CONDITION: `nativeWordOf` passes the family by whatever it is asked, so a
 * Maneuver named "Hidden" is run by nothing.
 *
 * The code says "native" where the cell says RESOLVE: every kind's parse context already carries
 * a `resolve` function, the resolver of a target's name, which is something else.
 *
 * This module imports nothing but the name rules, so the kind's file, the table of what each word
 * runs (documents/maneuvers.mjs), the build and the self-test may each import it first.
 *
 * KEEP THIS MODULE FREE OF FOUNDRY GLOBALS AT MODULE SCOPE (the build imports it from Node).
 */

import { slugify, plainName } from "../config/names.mjs";

/** A word written on a Maneuver's own row. */
export const MANEUVER_FAMILY = "maneuver";

/** A word written on the row of the Talent that gives a Reaction. */
export const REACTION_FAMILY = "reaction";

/** A word written on a Condition's own row of the Conditions sheet (0.49.0). */
export const CONDITION_FAMILY = "condition";

/** The two families an Item's row may declare. A Condition's word is never an Item's. */
export const ITEM_FAMILIES = Object.freeze([MANEUVER_FAMILY, REACTION_FAMILY]);

/** The general Posture rule's word (ruling 408). No Talent is a Posture by its name alone. */
export const POSTURE_WORD = "posture";

/**
 * @typedef {object} NativeWord
 * @property {string} word        The word, as a slug: what a rule stores and every table is keyed by.
 * @property {string} name        The word as the book prints it ("Gain Control").
 * @property {string} family      `MANEUVER_FAMILY`, `REACTION_FAMILY` or `CONDITION_FAMILY`.
 * @property {readonly string[]} aliases  Other slugs that read as this word.
 * @property {boolean} byName     Does an Item of this name stand for the word while it declares
 *                                no block? False for `posture` alone.
 * @property {string|null} cell   What a cell must carry (a key of `CELL_TESTS`) for a row of
 *                                this name, with no RESOLVE block, to be run by its own cell
 *                                and not by the word (0.46.0). Null for a word that never
 *                                gives way.
 * @property {string|null} does   A Condition's word alone (0.49.0): what the system's own code
 *                                does for the Condition, in one plain line. Null for the rest.
 * @property {boolean} alone      A Condition's word alone: the system alone puts the Condition on
 *                                and takes it off. False for one whose row carries lines too.
 * @property {boolean} zones      A Condition's word alone: one row stands for four statuses, one
 *                                for each Zone (Exposed, Critically Hit).
 */

/** @returns {NativeWord} */
function entry(word, name, family, { aliases = [], byName = true, cell = null, does = null, alone = false, zones = false } = {}) {
  return Object.freeze({ word, name, family, aliases: Object.freeze([...aliases]), byName, cell, does, alone, zones });
}

/** A Condition's word: the Condition's name, and what the system's own code does for it. */
function condition(word, name, does, options = {}) {
  return entry(word, name, CONDITION_FAMILY, { ...options, does });
}

/**
 * Every word, in the order the document lists them: twenty Maneuvers, eleven Reactions, sixteen
 * Conditions. A new word is a row here, its entry in the table of what it runs
 * (documents/maneuvers.mjs for a Maneuver; `REACTIONS` in config/exchange.mjs for a Reaction,
 * which the self-test holds level with this list; for a Condition the self-test holds the ten
 * `alone` words level with the registry's own `system` flag), its row in AUTOMATION_GRAMMAR.md,
 * and its check.
 * @type {readonly NativeWord[]}
 */
export const NATIVE_WORDS = Object.freeze([
  entry("strike", "Strike", MANEUVER_FAMILY),
  entry("cast", "Cast", MANEUVER_FAMILY),
  entry("move", "Move", MANEUVER_FAMILY),
  entry("step", "Step", MANEUVER_FAMILY),
  entry("crawl", "Crawl", MANEUVER_FAMILY),
  entry("rush", "Rush", MANEUVER_FAMILY),
  entry("leap", "Leap", MANEUVER_FAMILY),
  entry("squeeze", "Squeeze", MANEUVER_FAMILY),
  entry("close", "Close", MANEUVER_FAMILY),
  entry("recenter", "Recenter", MANEUVER_FAMILY),
  entry("pass", "Pass", MANEUVER_FAMILY),
  // A row named Gain Control whose cell declares its check and sets the Bind is run by it (0.46.0).
  entry("gain-control", "Gain Control", MANEUVER_FAMILY, { cell: "bind" }),
  entry("reload", "Reload", MANEUVER_FAMILY),
  entry("raise-a-shield", "Raise a Shield", MANEUVER_FAMILY),
  entry("lower-the-visor", "Lower the Visor", MANEUVER_FAMILY, { aliases: ["lower-visor"] }),
  entry("raise-the-visor", "Raise the Visor", MANEUVER_FAMILY, { aliases: ["raise-visor"] }),
  // AWARENESS (0.48.0; ruling 539, Mike: "RESOLVE words"): one roll read against many creatures.
  entry("seek", "Seek", MANEUVER_FAMILY),
  entry("hide", "Hide", MANEUVER_FAMILY),
  entry("point-out", "Point Out", MANEUVER_FAMILY),
  entry("sneak", "Sneak", MANEUVER_FAMILY),

  entry("give-ground", "Give Ground", REACTION_FAMILY),
  entry("set-your-feet", "Set Your Feet", REACTION_FAMILY),
  entry("sidestep", "Sidestep", REACTION_FAMILY),
  entry("slip-the-line", "Slip the Line", REACTION_FAMILY),
  entry("drop-flat", "Drop Flat", REACTION_FAMILY),
  entry("parry", "Parry", REACTION_FAMILY),
  entry("riposte", "Riposte", REACTION_FAMILY),
  entry("kneel-behind-the-shield", "Kneel Behind the Shield", REACTION_FAMILY),
  entry("deflecting-palms", "Deflecting Palms", REACTION_FAMILY),
  entry("intercept", "Intercept", REACTION_FAMILY),
  entry(POSTURE_WORD, "Posture", REACTION_FAMILY, { byName: false }),

  // THE CONDITIONS (0.49.0). First the ten the system alone puts on and takes off, in the order
  // the sheet lists them; then the six whose rows carry lines and that have code behind them too.
  condition("bound", "Bound", "put on and taken off with the Bind itself, while neither fighter Controls it", { alone: true }),
  condition("controlled", "Controlled", "put on and taken off with the Bind itself, while the other fighter Controls it: the Zone they chose is Exposed, and attacks with the bound implement take -2", { alone: true }),
  condition("controlling", "Controlling", "put on and taken off with the Bind itself, while this fighter Controls it", { alone: true }),
  condition("critically-hit", "Critically Hit", "one status for each Zone, put on by a Critical Hit's damage with that Zone's own effect and taken off by a Recenter", { alone: true, zones: true, aliases: ["criticallyhit"] }),
  condition("dead", "Dead", "put on when a Dying creature dies: it takes no Opportunity, gives no cover and no Support, and its other Conditions stop counting rounds", { alone: true }),
  condition("dying", "Dying", "put on by the Torso's or the Head's last Wound and counted by the system, which asks for its Recovery check as each round starts; the Head's last Wound also puts Unconscious on", { alone: true }),
  condition("exposed", "Exposed", "one status for each Zone, kept level with the Zone itself, which the attack and the damage read", { alone: true, zones: true }),
  condition("preparing", "Preparing", "put on while a Maneuver of three or more actions is Prepared, and taken off when it is finished, abandoned or expires", { alone: true }),
  condition("spent", "Spent", "put on at 0 Vigor and taken off when Vigor returns: while it stands every Hit Wounds", { alone: true }),
  condition("wounded", "Wounded", "put on while any Zone carries a Wound: the Wounds themselves are counted on the Zones", { alone: true }),
  condition("blinded", "Blinded", "whatever a Blinded creature looks at is at best Hidden to it, and it cannot tell who is near", { aliases: ["blind"] }),
  condition("concealed", "Concealed", "who perceives the creature: the status on its token counts as Concealed to everyone, and each screen draws it so"),
  condition("hidden", "Hidden", "who perceives the creature: the status on its token counts as Hidden to everyone; it is not drawn for those it is Hidden to, gives no cover, draws no Intercept, and an attack may reveal it"),
  condition("undetected", "Undetected", "who perceives the creature: the status on its token counts as Undetected to everyone; it is drawn for nobody it is Undetected to and no guess at a square finds it"),
  condition("fatigued", "Fatigued", "raised by a failed Wind check, to a maximum of 3; lowered by ten minutes' rest and ended by a night's; a Fatigued creature is held to Travel on the road"),
  condition("unconscious", "Unconscious", "an Unconscious creature takes no Opportunity, perceives nothing, and gives no cover and no Support")
]);

/** Slug (the word's own, or an alias) to its entry. A Map, so no word is read off a prototype. */
const BY_SLUG = new Map();
for (const item of NATIVE_WORDS) {
  BY_SLUG.set(item.word, item);
  for (const alias of item.aliases) BY_SLUG.set(alias, item);
}

/**
 * The entry a slug names, by the word or one of its aliases; null for anything else.
 * @param {string} slug
 * @returns {NativeWord|null}
 */
export function nativeEntry(slug) {
  return (typeof slug === "string") ? (BY_SLUG.get(slug) ?? null) : null;
}

/**
 * The entry a cell's word names, read by its slug: `gain control`, `Gain Control` and
 * `gain-control` are one word. Null when the system runs nothing by that word.
 * @param {string} written
 * @returns {NativeWord|null}
 */
export function readNativeWord(written) {
  return nativeEntry(slugify(String(written ?? "")));
}

/**
 * The words of a family (all three, with none named), as slugs, in the list's order.
 * @param {string} [family]
 * @returns {string[]}
 */
export function nativeWords(family) {
  return NATIVE_WORDS.filter(item => !family || (item.family === family)).map(item => item.word);
}

/** The words an Item's row may declare (a Maneuver's, a Reaction's), in the list's order. */
export function itemWords() {
  return NATIVE_WORDS.filter(item => ITEM_FAMILIES.includes(item.family)).map(item => item.word);
}

/** Lower-cased, with spaces, hyphens and every other mark out: the form a Condition's name is matched in. */
function squeezed(text) {
  return String(text ?? "").toLowerCase().replace(/[^a-z0-9]+/g, "");
}

/** The four Zones a Zone's own status is named for (`exposedHead`, "Critically Hit: Arms"). */
const ZONE_WORDS = Object.freeze(["head", "torso", "arms", "legs"]);

/**
 * The Condition word a Condition's name stands for (0.49.0), or null when the system's own code
 * runs nothing for a Condition of that name: the row's name as the sheet writes it ("Critically
 * Hit", "Bound [X]", "Fatigued N", "Blind"), or a status's own id (`dying`, `exposedHead`,
 * `criticallyHitArms`). A Zone's status is its family's word. Matched whole, never by how a name
 * begins: "Hidden Blade" is no Condition's word.
 * @param {string} name  A row's name, a Condition's label or a Condition's id.
 * @returns {NativeWord|null}
 */
export function conditionWordOf(name) {
  // The suffix the handbook's table prints after a name is no part of it ("Bound [X]", "Fatigued N").
  const bare = String(name ?? "").replace(/\s*\[[^\]]*\]\s*$/, "").replace(/\s+N$/, "");
  const key = squeezed(bare);
  if (!key) return null;
  for (const item of NATIVE_WORDS) {
    if (item.family !== CONDITION_FAMILY) continue;
    for (const candidate of [item.word, ...item.aliases]) {
      const word = squeezed(candidate);
      if (key === word) return item;
      if (item.zones && key.startsWith(word) && ZONE_WORDS.includes(key.slice(word.length))) return item;
    }
  }
  return null;
}

/**
 * A word as a cell writes it: the book's name in lower case (`gain control`).
 * @param {NativeWord|string|null} item  An entry, or a slug.
 * @returns {string}
 */
export function writtenWord(item) {
  const found = (typeof item === "string") ? nativeEntry(item) : item;
  return found ? found.name.toLowerCase() : String(item ?? "");
}

/**
 * The word nearest to what was written, for "did you mean": the fewest single-letter changes,
 * and only when that is few enough to be a slip (one letter for a word of five letters or fewer,
 * else a third of its letters, two at least). EVERY word is looked at, whichever row the block
 * sits on (the review): `pary` on a Maneuver's row is Parry, a Reaction, and saying so is more
 * use than offering Pass; the caller says which row the word belongs on. Words as near as each
 * other go to the family named.
 * @param {string} written
 * @param {string} [prefer]  The family that wins a tie: the row's own.
 * @param {object} [options]
 * @param {string} [options.only]  Look at one family alone (0.49.0): what a word of another
 *                                 family is offered on this row, when it is a slip for one of its own.
 * @returns {NativeWord|null}
 */
export function nearestNativeWord(written, prefer, { only = null } = {}) {
  const slug = slugify(String(written ?? ""));
  if (!slug) return null;
  let best = null;
  let bestDistance = Infinity;
  for (const item of NATIVE_WORDS) {
    if (only && (item.family !== only)) continue;
    for (const candidate of [item.word, ...item.aliases]) {
      const d = editDistance(slug, candidate);
      const tie = (d === bestDistance) && !!prefer && (item.family === prefer) && (best?.family !== prefer);
      if ((d < bestDistance) || tie) {
        best = item;
        bestDistance = d;
      }
    }
  }
  const allowed = (slug.length <= 5) ? 1 : Math.max(2, Math.floor(slug.length / 3));
  return (best && (bestDistance <= allowed)) ? best : null;
}

/**
 * What the system runs for this Item, and whether the Item says so itself.
 *
 * The Item's own `[RESOLVE <word>]` block is read first (`declared: true`); with none, an Item
 * whose name is a word's stands for it (`declared: false`), as every such row did through 0.39.0.
 * A row named for one word that declares another is the word it declares.
 *
 * @param {object|null} item     An Item, or plain data shaped like one (`{ name, system: { rules } }`).
 * @param {string} family        `MANEUVER_FAMILY` for an action Item, `REACTION_FAMILY` for a Talent.
 * @returns {{word: string, declared: boolean, entry: NativeWord}|null}
 */
export function nativeWordOf(item, family) {
  if (!item) return null;
  const rules = item.system?.rules;
  if (Array.isArray(rules)) {
    for (const rule of rules) {
      if (!rule || rule.error || (rule.kind !== "resolve")) continue;
      const found = nativeEntry(rule.what);
      if (found && ITEM_FAMILIES.includes(found.family) && (!family || (found.family === family))) return { word: found.word, declared: true, entry: found };
    }
  }
  // An Item is never a Condition (0.49.0): a Maneuver named "Hidden" or a Talent named "Bound"
  // is run by nothing, whatever family is asked for.
  const named = nativeEntry(slugify(plainName(item.name ?? "")));
  if (named && named.byName && ITEM_FAMILIES.includes(named.family) && (!family || (named.family === family))) return { word: named.word, declared: false, entry: named };
  return null;
}

/**
 * The Bind's three Conditions, as ./applied.mjs lists them (`BIND_CONDITIONS`; the self-test
 * holds the two level). Kept here so that this module imports nothing but the name rules.
 */
const BIND_LINE_CONDITIONS = Object.freeze(["bound", "controlling", "controlled"]);

/**
 * What a cell must carry for the name to give way, by an entry's `cell`. Asked of the rules
 * that READ (an unread line is no part of what a cell says).
 */
const CELL_TESTS = Object.freeze({
  // Its own check, and at least one line that sets the Bind: what it rolls, and what the roll does.
  bind: rules => rules.some(rule => rule.kind === "check")
    && rules.some(rule => (rule.kind === "apply") && (rule.op === "apply") && BIND_LINE_CONDITIONS.includes(String(rule.effect?.condition ?? "")))
});

/**
 * Is this Item run by its own CELL in place of the word it is named for (0.46.0; ruling 508)?
 * Yes when it is named for a word that gives way (`cell`), declares no RESOLVE block of any
 * word, and its cell carries what that word gives way to (`CELL_TESTS`). The entry, else null.
 *
 * A RESOLVE block that did not read (a mistyped word, kept as an error by the lenient build)
 * still says the author meant the system's code, so such a row does not give way either.
 *
 * The one test: `nativeOf` (./cost.mjs) answers "not run by the system" for such a row, the
 * build's census lists it apart, and `SwActor#gainControl` uses it through its own cell.
 * @param {object|null} item  An Item, or plain data shaped like one.
 * @param {string} [family]
 * @returns {NativeWord|null}
 */
export function cellRunWordOf(item, family) {
  if (!item) return null;
  const all = (Array.isArray(item.system?.rules) ? item.system.rules : []).filter(rule => rule && (typeof rule === "object"));
  if (all.some(rule => (rule.kind === "resolve") || (rule.error && /^\s*\[\s*RESOLVE\b/i.test(String(rule.text ?? ""))))) return null;
  const named = nativeEntry(slugify(plainName(item.name ?? "")));
  if (!named || !named.byName || !named.cell || (family && (named.family !== family))) return null;
  const test = CELL_TESTS[named.cell];
  return (test && test(all.filter(rule => !rule.error))) ? named : null;
}

/** The fewest single-letter insertions, deletions and substitutions that turn `a` into `b`. */
function editDistance(a, b) {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  let previous = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i += 1) {
    const current = [i];
    for (let j = 1; j <= b.length; j += 1) {
      const cost = (a[i - 1] === b[j - 1]) ? 0 : 1;
      current[j] = Math.min(previous[j] + 1, current[j - 1] + 1, previous[j - 1] + cost);
    }
    previous = current;
  }
  return previous[b.length];
}
