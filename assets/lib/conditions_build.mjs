/**
 * conditions_build.mjs: the Conditions workbook, read (0.33.0; rulings 322 and 323).
 *
 * `data/conditions.xlsx` is the ONLY source for what a Condition says and does. The converter
 * stages its rows as it found them (assets/xlsx_to_trees.py, build/conditions.staged.json) and
 * knows nothing of the grammar or of which Conditions the system has; this module is the rest:
 *
 *   1. every Automation cell parsed with the system's grammar, as a Condition's row
 *      (`itemType: "condition"`: CHECK, SKILL, ATK, DEF, INIT, with `-N` for the Condition's own value;
 *      since 0.35.0 `IMMUNE: TRAIT(<Trait>)`, since 0.37.0 `COST: <n>; IF: TRAIT(<Trait>)`, since
 *      0.38.0 `CANNOT: <Defense>`, since 0.45.0 `CANNOT: <kinds of movement>` and
 *      `MUST: <Maneuver>`, and since 0.49.0 `SPEED` and the row's own `[RESOLVE ...]` block);
 *   2. the rows laid over the system's own Conditions (`registerConditions`), which refuses a row
 *      it cannot take and says which rows made NEW Conditions;
 *   3. the checks only the whole sheet can make: every Condition the system has must have a row,
 *      every name must be one a cell can write, an "against X" needs a Condition that takes X;
 *   4. the two outputs, built together: `assets/conditions.json` (every row with its rules) and
 *      the roster's `conditions` block (`[name, effect]` for the Listed rows, which the web app,
 *      the compendium docx and the Rules Reference journal read).
 *
 * TWO TEXTS SINCE 0.35.0 (Mike, 2026-11-19: "to bring it in line with other spreadsheets"): a
 * row's `effect` is the rules text players read, and its `description` is one line of flavor.
 * Through 0.34.0 a row had one text, `description`, and it was the rules. A file or a staged row of
 * that shape is read as an Effect with no flavor (`textsOf`), in the one place every reader
 * passes through, so nothing downstream ever sees the old meaning of the word. The roster's block
 * keeps its two slots, name and Effect: the web app, the compendium docx and the smoke test read
 * it by position.
 *
 * Nothing is written here: the caller (assets/parse_rules.mjs) writes both outputs only when
 * `errors` is empty, so a workbook with a slip in it never leaves a half-written file.
 *
 * A LINE THAT CANNOT BE READ (0.45.0; ruling 492, Mike: "Skip unread lines, list them"; ruling
 * 501). With `lenient` (the Conditions build and the content loop) such a line does not stop the
 * build: it is stored on its row as an error entry, `{ error, line, text }`, the shape an Item's
 * unread line has, beside the lines of the row that did read, and is listed under `unread`. In
 * play the engine skips it and the sheet shows it red under its Condition. A FAULT IN THE
 * SHEET'S STRUCTURE still stops the build either way (a Condition the system needs with no row,
 * a name a cell cannot write, "against X" on a row that takes no X, lines on a row that
 * describes four statuses). Without `lenient` (a release) the first unread line stops it, as
 * it always has.
 *
 * THE ROW'S OWN `[RESOLVE ...]` BLOCK (0.49.0; rulings 561, 562, 565, 568, 569). Mike,
 * 2026-12-04, deleting the sheet's System and Notes columns: "since we have [RESOLVE] grammar for
 * this now". The row of a Condition the system's own code runs may say so in its cell. The block
 * is a marker: it is never required, a row without it is run just the same, and nothing here
 * reports a missing one (one line of the summary counts them, `census`). The two rows that
 * describe four statuses each (Exposed, Critically Hit) still carry no lines, and may carry that
 * one block. `system` on a built record is the system's own table's word since then (the
 * registry's flag, true for a family's row), never a column's, so a sheet with or without the
 * retired column builds the same file.
 *
 * Imported by assets/parse_rules.mjs; pure Node, no Foundry.
 */

import { parseAutomation, ruleEntries, isNotApplicableCell } from "../../foundry/starwrought/module/rules/grammar.mjs";
import { CONDITION_ROW } from "../../foundry/starwrought/module/rules/syntax.mjs";
import { readVisible } from "../../foundry/starwrought/module/rules/visible.mjs";
import { readEffectName } from "../../foundry/starwrought/module/rules/effect-list.mjs";
// The registry is the config's CONDITIONS (module/rules/effects.mjs exports a list of condition
// WORDS under the same name; it is not that).
import {
  CONDITIONS as REGISTRY, registerConditions, conditionLabel, conditionRowName, readInclude, hasConditionTextX,
  slugify, plainName
} from "../../foundry/starwrought/module/config.mjs";
// Which rolls a scope reaches (0.36.0), for the "counts once" warning.
import { SCOPES, scopeReaches } from "../../foundry/starwrought/module/rules/kinds/bonus.mjs";
// 0.38.0: the two Conditions the code took Evade away for, and what a Condition counts as.
import { EVADE_BY_HAND, MOVES_BY_HAND } from "../../foundry/starwrought/module/rules/cannot.mjs";
// 0.45.0: the six kinds of movement a `CANNOT` line may name.
import { MOVE_WORDS, ALL_MOVEMENT, moveNames } from "../../foundry/starwrought/module/rules/kinds/cannot.mjs";
import { closeConditions, heldIds } from "../../foundry/starwrought/module/rules/condition-set.mjs";
// 0.39.0: what a row says of its own value as rounds pass (`UNTIL: each round -1`).
import { fadesOf, fadesDisagree } from "../../foundry/starwrought/module/rules/clock.mjs";
// 0.48.0: the three awareness states that are Conditions, whose rows read "X counts as".
import { AWARENESS_CONDITIONS as AWARENESS_ROWS } from "../../foundry/starwrought/module/combat/awareness-rules.mjs";
// 0.49.0: the Conditions the system's own code runs, by the word their rows may declare.
import { conditionWordOf, writtenWord } from "../../foundry/starwrought/module/rules/native.mjs";

/**
 * THE MUST CENSUS (0.45.0; the review): what each `MUST` line names, held to the sheets of actions
 * as they are NOW. The Conditions build resolves a name against the actions of the last build,
 * and nothing watched it afterwards: a Maneuver renamed, switched off, or that is no Maneuver at
 * all left the creature able to use nothing but Pass, in silence. Asked by
 * assets/build_foundry.mjs, where the Conditions and the actions are both known. Warnings, never
 * failures: the cells read. Pass is always allowed, and is never asked about.
 * @param {object} input
 * @param {Array<{slug: string, name: string, source: string}>} input.asked  Each name of each `MUST` line, with where it is written.
 * @param {Array<{name: string, type?: string, enabled?: boolean}>} input.actions  The `actions` list of assets/actions.json.
 * @returns {string[]}
 */
export function mustCensus({ asked = [], actions = [] } = {}) {
  const out = [];
  const said = new Set();
  const isType = (row, word) => String(row?.type ?? "").trim().toLowerCase() === word;
  for (const entry of Array.isArray(asked) ? asked : []) {
    const slug = String(entry?.slug ?? "");
    if (!slug || (slug === "pass")) continue;
    const key = `${entry.source}:${slug}`;
    if (said.has(key)) continue;
    said.add(key);
    const lead = `${entry.source}: MUST names "${String(entry.name ?? slug)}"`;
    const rows = (Array.isArray(actions) ? actions : []).filter(action => slugify(plainName(action?.name ?? "")) === slug);
    if (!rows.length) {
      out.push(`${lead}, and no sheet of actions has a row of that name now: the creature could use nothing but Pass. Mend the name in the Condition's cell, or add the row`);
      continue;
    }
    const maneuvers = rows.filter(row => !isType(row, "activity") && !isType(row, "endeavor"));
    if (!maneuvers.length) {
      out.push(`${lead}, and that row is ${isType(rows[0], "activity") ? "an Activity" : "an Endeavor"}, not a Maneuver: nothing in an encounter uses it, so the creature could use nothing but Pass`);
      continue;
    }
    if (!maneuvers.some(row => row.enabled !== false)) {
      out.push(`${lead}, and that row is not enabled (its Enabled? cell is not Yes): it does not ship, so in Foundry the creature could use nothing but Pass until it does`);
    }
  }
  return out;
}

/** The words of a kind of roll, for a message. */
const KIND_WORDS = Object.freeze({ check: "checks", initiative: "Initiative", attack: "attacks", defense: "Defenses" });

/**
 * THE TWO ROWS THAT DESCRIBE FOUR STATUSES EACH (0.40.1; rulings 421 and 424). "Exposed" has
 * always been one row for the four statuses that mirror the Zones; "Critically Hit", which Mike
 * made a Condition on 2026-12-02 with its Takes set to Zone, is the second, for the four that
 * mirror the Zones' Critical Hit effects. Neither is a Condition a cell names, so neither passes
 * the name checks below, and each is written to conditions.json under a pseudo-id of its own.
 * Keyed by the row's name squeezed (lower-cased, spaces and hyphens out).
 */
const FAMILY_ROWS = Object.freeze({
  exposed: { id: "exposed", name: "Exposed", own: "an Exposed Zone is the Zone's own" },
  criticallyhit: { id: "criticallyHit", name: "Critically Hit", own: "what a Critical Hit does to a Zone is the system's own" }
});

/** The family a row's name stands for, or null: "Exposed", "Critically Hit", "critically-hit". */
function familyRowOf(name) {
  return FAMILY_ROWS[String(name ?? "").toLowerCase().replace(/[\s-]+/g, "")] ?? null;
}

/**
 * Where two of a row's lines reach one roll (0.36.0; ruling 367): `[{ a, b, what, covers }]`, the
 * two lines' numbers, the rolls they share in words, and whether one of them is a bare CHECK
 * (which covers the other wholly). ONE CONDITION COUNTS ONCE on a roll, the strongest bonus and
 * the strongest penalty of its lines, so two lines of one sign that both reach a roll mean the
 * weaker does nothing there. Lines of opposite signs both stand and are not listed, nor are two
 * lines to one same target (they were always one), nor two lines to two different named targets
 * (they never meet).
 *
 * Where each target reaches, as the engine counts it (module/rules/kinds/bonus.mjs):
 *  - a scope by the roll's kind (`SCOPES`); and two scopes that share no kind still meet in two
 *    places: every Defense (`DEF`) and `INIT` on the default Initiative, which is rolled with
 *    Awareness; and `SKILL` and `INIT` on an Initiative rolled with a Skill ALONE (a SKILL line
 *    never reaches the default Initiative, nor an adversary's), which is said in those words so
 *    nobody deletes an INIT line a SKILL line does not cover (the review of 0.36.0);
 *  - a line to one Defense on that Defense, and on the default Initiative when it is Awareness;
 *  - a line to a Constellation or a Maneuver by name on the checks made with it, which a bare
 *    CHECK and a SKILL line both reach, and for a Constellation on the attacks and the Initiative
 *    rolled with it.
 * @param {object[]} rules  The row's parsed rules.
 */
export function overlappingLines(rules) {
  const describe = rule => {
    const to = rule?.to ?? {};
    const slug = String(to.slug ?? "");
    if (to.type === "scope") return { scope: slug };
    if (Object.hasOwn(DEFENSES, slug)) return { defense: slug, name: DEFENSES[slug].name };
    return { target: slug, name: String(to.name ?? slug), maneuver: to.type === "action" };
  };
  const meet = (x, y) => {
    if (x.scope && y.scope) {
      const pair = [x.scope, y.scope];
      if (pair.includes("checks") && pair.includes("initiative")) return "Initiative rolled with a Skill";
      if (pair.includes("defenses") && pair.includes("initiative")) return "Initiative rolled with Awareness";
      const shared = (SCOPES[x.scope]?.kinds ?? []).filter(k => (SCOPES[y.scope]?.kinds ?? []).includes(k) && KIND_WORDS[k]);
      return shared.length ? shared.map(k => KIND_WORDS[k]).join(", ") : null;
    }
    const [scope, other] = x.scope ? [x.scope, y] : (y.scope ? [y.scope, x] : [null, null]);
    if (!scope) return null;
    if (other.defense) {
      if (scopeReaches(scope, "defense")) return other.name;
      return ((scope === "initiative") && (other.defense === "awareness")) ? "Initiative rolled with Awareness" : null;
    }
    if ((scope === "rolls") || (scope === "checks")) return `checks ${other.maneuver ? "to" : "with"} ${other.name}`;
    if (other.maneuver) return null;
    if (scope === "attacks") return `attacks made with ${other.name}`;
    if (scope === "initiative") return `Initiative rolled with ${other.name}`;
    return null;
  };
  const bonus = (rules ?? []).filter(r => (r?.kind === "bonus") && Number.isFinite(r.value) && r.to?.slug);
  const out = [];
  for (let i = 0; i < bonus.length; i += 1) {
    for (let j = i + 1; j < bonus.length; j += 1) {
      const [a, b] = [bonus[i], bonus[j]];
      if ((Math.sign(a.value) !== Math.sign(b.value)) || ((a.to.type === b.to.type) && (a.to.slug === b.to.slug))) continue;
      const [da, db] = [describe(a), describe(b)];
      const what = meet(da, db);
      if (what) out.push({ a: a.line, b: b.line, what, covers: (da.scope === "rolls") || (db.scope === "rolls") });
    }
  }
  return out;
}

/**
 * A bare X in a text: the capital letter standing alone, as the four rows that take a creature
 * wrote it through 0.35.0 ("X Controls your weapon", "X’s choice"). Never the one inside `[X]`.
 */
const BARE_X = /(^|[^\[\w])X(?![\w\]])/;

/** The suffix the reference tables print after a Condition's name, by what it takes. */
const SUFFIX = Object.freeze({ n: " N", zone: " [Zone]", x: " [X]" });

/** The four Defenses, which a row's `DEF: ..., evade` names and a `--conditions` run may have no tree for. */
const DEFENSES = Object.freeze({
  evade: { type: "constellation", slug: "evade", name: "Evade", category: "Defense" },
  guard: { type: "constellation", slug: "guard", name: "Guard", category: "Defense" },
  endure: { type: "constellation", slug: "endure", name: "Endure", category: "Defense" },
  awareness: { type: "constellation", slug: "awareness", name: "Awareness", category: "Defense" }
});

/** A row's name as the reference tables print it: "Frightened N", "Exposed [Zone]", "Bound [X]". */
export function listedName(name, takes) {
  return `${name}${SUFFIX[String(takes ?? "").toLowerCase()] ?? ""}`;
}

/** A row's text as the roster's tables hold one: its paragraphs with a blank line between. */
export function listedText(text) {
  return String(text ?? "").split(/\n+/).map(s => s.trim()).filter(Boolean).join("\n\n");
}

/**
 * A row's two texts, whatever shape it was written in: `{ effect, description }`, the rules text
 * and the flavor line. A record with no `effect` key was built before 0.35.0, when its one text,
 * `description`, WAS the rules: it is read as an Effect with no flavor.
 * @param {object} row  A staged row, or a record of conditions.json.
 * @returns {{effect: string, description: string}}
 */
export function textsOf(row) {
  const old = !row || !Object.hasOwn(row, "effect");
  return {
    effect: String((old ? row?.description : row.effect) ?? "").trim(),
    description: old ? "" : String(row.description ?? "").trim()
  };
}

/**
 * The Listed rows as the reference tables hold them: `[name with its suffix, the Effect]`. The
 * roster's block, and what the journal's Conditions page is built from (assets/build_foundry.mjs,
 * which adds the flavor line), so the two cannot drift.
 * @param {object[]} conditions  Records with `name`, `takes`, `listed` and their texts.
 * @returns {Array<[string, string]>}
 */
export function listedRows(conditions) {
  return (conditions ?? []).filter(c => c && (c.listed !== false)).map(c => [listedName(c.name, c.takes), listedText(textsOf(c).effect)]);
}

const escapeHtml = s => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/**
 * THE CONDITIONS PAGE'S ROWS (0.35.0; Mike: the flavor line shows in the journal and on the
 * sheet): the Listed rows as `listedRows` gives them, with a row's flavor line in italics above
 * its Effect. A row with no flavor is EXACTLY its `listedRows` row, so a sheet with no
 * Description column prints the page it always printed. The flavor is the one text escaped here:
 * the Effect is printed as the roster's tables always printed it.
 * @param {object[]} conditions  Records with `name`, `takes`, `listed` and their texts.
 * @returns {Array<[string, string]>}  `[name with its suffix, html]`.
 */
export function pageRows(conditions) {
  return (conditions ?? []).filter(c => c && (c.listed !== false)).map(c => {
    const { effect, description } = textsOf(c);
    const text = listedText(effect);
    return [listedName(c.name, c.takes), description ? `<em>${escapeHtml(description)}</em><br>${text}` : text];
  });
}

/**
 * The registry's rows from a conditions.json (or the staged rows once parsed): what
 * `registerConditions` takes. Used by every tool that must know the Conditions before it parses a
 * cell (parse_rules, build_foundry, the red-cell tool).
 * @param {{conditions?: object[]}|null} json
 * @returns {object[]}
 */
export function registryRows(json) {
  return (json?.conditions ?? []).map(c => ({
    name: c.name, takes: c.takes, ...textsOf(c), includes: c.includes, rules: c.rules,
    system: c.system === true, icon: c.icon, listed: c.listed !== false, ...(c.statusId ? { statusId: c.statusId } : {}),
    // 0.48.0: the sheet's "X counts as" column, on a record that has one.
    ...((Array.isArray(c.xCountsAs) && c.xCountsAs.length) ? { xCountsAs: c.xCountsAs } : {})
  }));
}

/**
 * Read the staged rows.
 * @param {object} input
 * @param {{source?: string[], conditions?: object[]}} input.staged  The converter's staged rows.
 * @param {(name: string) => object|null} [input.resolve]  The build's resolver (Constellations and
 *        Maneuvers by name), which a `DEF: ..., evade` is resolved with; the four Defenses are
 *        known here whatever it answers.
 * @param {boolean} [input.lenient=false]  Go on past a line that cannot be read (0.45.0): it is
 *        stored on its row as an error entry and listed under `unread`, not under `errors`.
 * @returns {{errors: string[], warnings: string[], unread: string[], created: string[], json: object|null, block: Array|null, rules: number, cells: number, census?: string|null}}
 *          `json` and `block` are null when `errors` is not empty. `rules` counts the rows' LINES
 *          (a `[RESOLVE ...]` block is a marker, counted by `census` alone). THE REGISTRY IS LEFT HOLDING
 *          THESE ROWS when there are no errors, and holding the system's own Conditions alone
 *          when there are (whatever it held before: the caller registers what it wants next, as
 *          assets/parse_rules.mjs registers the last conditions.json built).
 */
export function buildConditions({ staged, resolve = null, lenient = false } = {}) {
  const errors = [];
  const warnings = [];
  // The lines that could not be read and did not stop the build (`lenient`), in the errors' words.
  const unread = [];
  const source = staged?.source ?? [];
  const rows = Array.isArray(staged?.conditions) ? staged.conditions : [];
  const resolver = name => {
    const found = (typeof resolve === "function") ? resolve(name) : null;
    return found ?? DEFENSES[String(name ?? "").trim().toLowerCase()] ?? null;
  };
  let rules = 0;
  let cells = 0;

  // 1. The cells.
  const parsedRows = [];
  for (const row of rows) {
    const name = conditionRowName(row.name);
    const where = `${row.workbook ? `data/${row.workbook}` : "data/conditions.xlsx"} / Conditions / ${name}`;
    const takes = String(row.takes ?? "").trim().toLowerCase();
    const text = String(row.automation ?? "");
    let parsed = { rules: [], errors: [], warnings: [] };
    // A row that describes four statuses together (Exposed, Critically Hit) carries no lines (the
    // review of 0.40.1: read as lines, a `-N` there was told to put N in the row's Takes cell,
    // which the next build then refused). THE ONE THING ITS CELL MAY HOLD is its own
    // `[RESOLVE ...]` block (0.49.0; ruling 569): the cell is read, and anything in it but that
    // block, a line that does not read among them, is the structural error it always was.
    const ownFamily = familyRowOf(name);
    // The word this row's block would be, when the system's own code runs the Condition.
    const ownWord = conditionWordOf(name);
    if (ownFamily && text.trim() && !isNotApplicableCell(text)) {
      const read = parseAutomation(text, { resolve: resolver, itemName: name, constellation: "Conditions", itemType: CONDITION_ROW, takes });
      if (read.errors.length || !read.rules.length || read.rules.some(rule => rule.kind !== "resolve")) {
        errors.push(`${where}: the ${ownFamily.name} row describes the four Zones' statuses together and carries no lines; ${ownFamily.own}. `
          + `Its cell holds \`[RESOLVE ${writtenWord(ownWord)}]\`, N/A or nothing`);
      } else {
        parsed = read;
      }
    } else if (text.trim() && !isNotApplicableCell(text)) {
      parsed = parseAutomation(text, { resolve: resolver, itemName: name, constellation: "Conditions", itemType: CONDITION_ROW, takes });
      for (const e of parsed.errors) (lenient ? unread : errors).push(`automation: ${where}, line ${e.line}: ${e.message} ("${e.text}")`);
      if (parsed.warnings.length) warnings.push(`${where}, line ${parsed.warnings[0].line}: ${parsed.warnings[0].message} ("${parsed.warnings[0].text}")`);
      // The row's LINES are counted; its `[RESOLVE ...]` block is a marker and no line (0.49.0).
      const lines = parsed.rules.filter(rule => rule.kind !== "resolve");
      if ((lenient || !parsed.errors.length) && lines.length) { rules += lines.length; cells += 1; }
    }
    // ONE BLOCK TO A ROW (0.49.0): on a Condition's row the block can only name the row's own
    // Condition, so a second one says nothing, and a cell that carries two was pasted twice.
    const blocks = parsed.rules.filter(rule => rule.kind === "resolve");
    if (blocks.length > 1) {
      errors.push(`${where}: the row has ${blocks.length} RESOLVE blocks; the block says one thing, that the system's own code runs ${name}, so keep one`);
    }
    // An `against X` is the creature that put the INCLUDING Condition on: that Condition takes X.
    const includes = (Array.isArray(row.includes) ? row.includes : []).map(readInclude).filter(Boolean);
    if (includes.some(i => i.against) && (takes !== "x")) {
      errors.push(`${where}: Includes says "against X", and this Condition's Takes is not X: there is no creature for X to be`);
    }
    // "X COUNTS AS" (0.48.0; ruling 558): on a row that takes X, what the creature X counts as
    // against whoever has this Condition to it ("Hidden to X": X is Wrong-Footed against you).
    // Read for the three awareness rows, which are held for one pair of creatures at a time; on
    // any other row the cell is carried and said to be unread.
    const counts = (Array.isArray(row.xCountsAs) ? row.xCountsAs : []).map(n => String(n ?? "").trim()).filter(Boolean);
    if (counts.length && ownFamily) {
      warnings.push(`${where}: the ${ownFamily.name} row describes the four Zones' statuses together, and its X counts as is read by nothing; ${ownFamily.own}`);
    } else if (counts.length && (takes !== "x")) {
      errors.push(`${where}: X counts as says "${counts.join(", ")}", and this Condition's Takes is not X: there is no creature for X to be`);
    } else if (counts.length && !AWARENESS_ROWS.includes(name.toLowerCase())) {
      warnings.push(`${where}: X counts as is not read on this row yet: it is read on the Concealed, Hidden and Undetected rows, where X is the creature that does not see you`);
    }
    // `[X]` in a row's texts is the creature the Condition is about (0.35.1; Mike). Two slips are
    // said, and neither stops the build: the placeholder on a row that takes no creature, where
    // nothing can fill it; and a row that takes one and still writes it as a bare X with no `[X]`
    // anywhere, the form of every such row through 0.35.0. A row with one `[X]` is taken to mean
    // any bare X it also has (Mike: "There might be a day where I want to just have an "X"").
    const written = `${textsOf(row).effect}\n${textsOf(row).description}`;
    if (hasConditionTextX(written) && (takes !== "x")) {
      warnings.push(`${where}: the text writes [X], and this Condition's Takes is not X: there is no creature for [X] to be, so it prints as typed`);
    } else if ((takes === "x") && !hasConditionTextX(written) && BARE_X.test(written)) {
      warnings.push(`${where}: the text writes a bare X and no [X]: write [X] where the creature's name should appear (a bare X is printed as the letter)`);
    }
    // ONE CONDITION COUNTS ONCE ON A ROLL (0.36.0; ruling 367). Through 0.35.1 two lines of one
    // row that reached one roll were both counted, and this warned that they would add. Now the
    // stronger alone applies, so the warning says which lines meet, and where: the weaker one does
    // nothing there. One line for the row, however many pairs.
    const meets = overlappingLines(parsed.rules);
    if (meets.length) {
      const pairs = meets.map(m => `lines ${m.a} and ${m.b} both reach ${m.what}`).join("; ");
      warnings.push(`${where}: ${pairs}. A Condition counts once on a roll, so only the stronger of two such lines applies there`
        + (meets.some(m => m.covers) ? "; a bare CHECK reaches every roll and Threshold, so a line of the same size beside it can go" : ""));
    }
    // ONE CLOCK TO A CONDITION (0.39.0; ruling 398). `UNTIL: each round -1` lowers the Condition's
    // own value, which is one number, so two lines that say different things of it cannot both
    // be right: the build stops rather than pick one. Two that agree are one too many, and said.
    const fades = fadesOf(parsed.rules);
    const fadeLines = parsed.rules.filter(rule => rule?.until?.each === true).map(rule => rule.line).join(" and ");
    if (fadesDisagree(parsed.rules)) {
      errors.push(`${where}: lines ${fadeLines}: two lines say different things of how the value drops (UNTIL: each ... on both). A Condition has one value and one clock: keep the UNTIL on one line`);
    } else if (fades.length > 1) {
      warnings.push(`${where}: lines ${fadeLines}: ${fades.length} lines carry the same UNTIL: each ... ; the Condition has one value, so once is enough`);
    }
    // A Condition THE SYSTEM ALONE RUNS (Dying, Wounded) is put on and taken off by the system's
    // own rules. A value that drops as rounds pass would take it off at 0 behind those rules, so
    // it is said (the review of 0.39.0), and it still builds: the row is the word. Asked of the
    // system's own list since 0.49.0 (the sheet's System column is retired).
    if (fades.length && ownWord?.alone) {
      warnings.push(`${where}: the system alone puts ${name} on and takes it off, and its value is told to drop as rounds pass (UNTIL: each ...): at 0 the clock would take the Condition off behind the system's own rules for it`);
    }
    // What the row carries: its lines as read. With `lenient` a line that did not read rides
    // beside them as an error entry (the engine skips it, the sheet shows it red); without, a
    // row with such a line carries nothing, and the build stops below.
    parsedRows.push({
      row, name, takes, where, includes, counts: ownFamily ? [] : counts, rules: lenient ? ruleEntries(parsed) : (parsed.errors.length ? [] : parsed.rules),
      // 0.49.0: does the system's own code run this Condition, and does the row say so?
      runs: !!ownWord, declared: blocks.length > 0
    });
  }

  // 2. The registry. Nothing is changed when it refuses a row.
  let answer = null;
  if (!errors.length) {
    try {
      answer = registerConditions(parsedRows.map(p => ({
        name: p.name, takes: p.takes, ...textsOf(p.row), includes: p.includes, rules: p.rules,
        icon: p.row.icon, listed: p.row.listed !== false,
        ...(p.counts.length ? { xCountsAs: p.counts } : {})
      })));
    } catch (error) {
      errors.push(`${source.join(", ") || "data/conditions.xlsx"} / Conditions: ${error.message}`);
    }
  }

  // 3. What only the whole sheet can say.
  if (answer) {
    if (answer.missing.length) {
      const names = answer.missing.map(id => FAMILY_ROWS[id]?.name ?? conditionLabel(id));
      errors.push(`${source.join(", ") || "data/conditions.xlsx"} / Conditions: no row for ${names.join(", ")}. `
        + `Every Condition the system has needs its row: the workbook is the only source for what a Condition says`);
    }
    // A FAMILY A SHEET MAY LEAVE WITHOUT A ROW (0.40.1, ruling 424): Critically Hit became a
    // Condition after the sheets that ship were written. Said, and it builds: the four statuses
    // run on the system's own text until the row is there.
    for (const id of answer.optional ?? []) {
      const family = Object.values(FAMILY_ROWS).find(f => f.id === id);
      if (!family) continue;
      warnings.push(`${source.join(", ") || "data/conditions.xlsx"} / Conditions: no row for ${family.name}. `
        + `The system puts its four statuses on by itself (${family.name}: Head, Torso, Arms, Legs) and they read the system's own text until the sheet has the row: `
        + `add one named ${family.name}, with Takes Zone, to say what players read`);
    }
    for (const p of parsedRows) {
      const family = familyRowOf(p.name);
      if (family) {
        // (Lines on such a row were refused where the cells are read, above.)
        // Two things the row says that nothing reads: said, never refused. A blank Takes is said
        // too (the review of 0.40.1): the tables print the row as taking a Zone either way.
        if (p.includes.length) warnings.push(`${p.where}: the ${family.name} row describes the four Zones' statuses together, and its Includes is read by nothing; ${family.own}`);
        if (p.takes !== "zone") warnings.push(`${p.where}: Takes is ${p.takes ? `"${p.takes}"` : "blank"}, and ${family.name} takes a Zone: the system keeps one status for each Zone whatever the cell says`);
        continue;
      }
      // A name a cell cannot write would be a Condition nothing could ever ask for.
      let id = null;
      try {
        const read = readEffectName(p.name);
        id = read.condition;
        if (!id) errors.push(`${p.where}: the name reads as a named Effect and not as this Condition; rename the row`);
      } catch (error) {
        errors.push(`${p.where}: the name cannot be written in a cell (${error.message}); rename the row`);
      }
      if (!id) continue;
      try {
        const term = readVisible(p.name).any?.[0] ?? null;
        const asCondition = (term?.test === "condition") && (term.id === id) && !term.not;
        const asSupine = (term?.test === "supine") && (id === "supine");
        if (!asCondition && !asSupine) errors.push(`${p.where}: \`[VISIBLE ${p.name.toLowerCase()}]\` would read the name as something else; rename the row`);
      } catch (error) {
        errors.push(`${p.where}: \`[VISIBLE ${p.name.toLowerCase()}]\` cannot read the name (${error.message}); rename the row`);
      }
      // A row that says N and a Condition the system counts no value for (a built-in keeps its own).
      if ((p.takes === "n") && !REGISTRY[id]?.numeric) {
        errors.push(`${p.where}: Takes is N, and the system keeps no value for ${conditionLabel(id)}: its \`-N\` lines would always count 1`);
      }
    }
  }

  // A failed sheet leaves the registry as the system ships it, never this sheet's and never an
  // earlier one's: every failure, whichever step found it.
  if (errors.length || !answer) {
    registerConditions([]);
    return { errors, warnings, unread, created: [], json: null, block: null, rules: 0, cells: 0 };
  }

  // 3b. A DEFENSE A CONDITION TAKES AWAY (0.38.0; rulings 386 and 388). Two things said, neither
  //     of which stops the build.
  //  - Through 0.37.0 the system's own code made Evade unusable while Grabbed or Restrained. The
  //    row says it now (`[EFFECT CANNOT: evade]`), so a sheet in which no such line reaches one
  //    of the two has lost that rule without a word: said once, naming whichever it is. Asked of
  //    what each COUNTS AS (Restrained includes Grabbed), with the rows just registered.
  //  - A `CANNOT` line on a Condition that takes X takes the Defense away against everyone.
  const lost = [];
  for (const id of EVADE_BY_HAND) {
    if (!REGISTRY[id]) continue;
    let held = [];
    try { held = [...heldIds(closeConditions({ direct: [[id, { value: 1 }]] }, REGISTRY))]; } catch { held = [id]; }
    const reached = held.some(h => (REGISTRY[h]?.rules ?? []).some(rule => (rule?.kind === "cannot") && (rule.defense === "evade")));
    if (!reached) lost.push(conditionLabel(id));
  }
  if (lost.length) {
    warnings.push(`${source.join(", ") || "data/conditions.xlsx"} / Conditions: no CANNOT line takes Evade away while ${lost.join(" or ")}. `
      + `Through 0.37.0 the system did that in its own code; the row says it now, so as built ${lost.join(" and ")} take${lost.length === 1 ? "s" : ""} no Defense away. `
      + `Write [EFFECT CANNOT: evade] in the Grabbed row's Automation cell (a Condition that counts as Grabbed inherits it), or leave it if that is meant`);
  }
  for (const p of parsedRows) {
    // A Defense line alone (0.45.0): a kind of movement has no other party to be against.
    if ((p.takes === "x") && p.rules.some(rule => (rule?.kind === "cannot") && (typeof rule.defense === "string"))) {
      warnings.push(`${p.where}: a CANNOT line on a Condition that takes X takes the Defense away against everyone, not against X alone (which has no word yet)`);
    }
  }

  // 3b2. COVER (0.47.0; the review). Two things said of what is written, neither of which stops
  //      the build: a COVER line on a Condition that takes X makes cover better against every
  //      attacker (the line has no "against X"), and of two COVER lines on one row the largest
  //      alone counts.
  for (const p of parsedRows) {
    const covers = p.rules.filter(rule => rule?.kind === "cover");
    if (!covers.length) continue;
    if (p.takes === "x") {
      warnings.push(`${p.where}: a COVER line on a Condition that takes X makes cover better against every attacker, not against X alone (which has no word yet)`);
    }
    if (covers.length > 1) {
      warnings.push(`${p.where}: ${covers.length} COVER lines on one row: the largest alone counts (+${Math.max(...covers.map(rule => Number(rule.step) || 0))}), so the others can go`);
    }
  }

  // 3b3. THE THREE AWARENESS ROWS (0.48.0; the review). A creature is usually Concealed, Hidden
  //       or Undetected TO ONE CREATURE (a record, the light), and what such a pair gives is the
  //       row's bonus lines alone, read at the roll. Any other line on those rows (a Defense taken
  //       away, a cost raised, an immunity, what is forbidden, cover made better) acts only while
  //       the Condition is a STATUS on the token, which means "to everyone": said once for a row,
  //       naming the lines, and it builds.
  const TAG_OF = { cannot: "CANNOT", cost: "COST", prevent: "IMMUNE", must: "MUST", cover: "COVER" };
  for (const p of parsedRows) {
    if (!AWARENESS_ROWS.includes(String(p.name ?? "").toLowerCase())) continue;
    const tags = [...new Set(p.rules.filter(rule => rule && !rule.error && Object.hasOwn(TAG_OF, rule.kind)).map(rule => TAG_OF[rule.kind]))];
    if (!tags.length) continue;
    warnings.push(`${p.where}: ${tags.join(", ")} on ${p.name} act${tags.length === 1 ? "s" : ""} only while ${p.name} is a status on the token, which means to everyone. `
      + `A creature that is ${p.name} to one creature alone (a Hide, a Sneak, the light) takes the row's bonus lines and nothing else`);
  }

  // 3c. WHAT A CONDITION FORBIDS (0.45.0; ruling 495). Through 0.44.0 the system's own code
  //     stopped a Prone creature's every movement but a Crawl, and a Supine creature's every
  //     movement. A sheet that says ANY such thing (a `CANNOT` line with kinds of movement, or a
  //     `MUST`) takes over from the code for every Condition, so a sheet in which Prone or
  //     Supine then stops less than the code did has lost part of that rule without a word:
  //     said, naming the kinds, and it builds. Asked of what each COUNTS AS, with the rows
  //     just registered. A sheet that says nothing of movement leaves the code's rules standing.
  const saysMovement = rule => ((rule?.kind === "cannot") && Array.isArray(rule.moves)) || (rule?.kind === "must");
  if (parsedRows.some(p => p.rules.some(saysMovement))) {
    for (const [id, kinds] of Object.entries(MOVES_BY_HAND)) {
      if (!REGISTRY[id]) continue;
      let held = [];
      try { held = [...heldIds(closeConditions({ direct: [[id, { value: 1 }]] }, REGISTRY))]; } catch { held = [id]; }
      const stopped = new Set();
      for (const h of held) {
        for (const rule of REGISTRY[h]?.rules ?? []) {
          if ((rule?.kind === "cannot") && Array.isArray(rule.moves)) for (const kind of rule.moves) stopped.add(kind);
          if (rule?.kind === "must") {
            for (const kind of MOVE_WORDS) if (!(rule.only ?? []).some(entry => entry?.slug === kind)) stopped.add(kind);
          }
        }
      }
      const free = kinds.filter(kind => !stopped.has(kind));
      if (!free.length) continue;
      const label = conditionLabel(id);
      const cell = `[EFFECT CANNOT: ${(kinds.length === MOVE_WORDS.length) ? ALL_MOVEMENT : kinds.join(", ")}]`;
      warnings.push(`${source.join(", ") || "data/conditions.xlsx"} / Conditions: the sheet says what a Condition forbids, so its rows alone decide what stops movement. `
        + `Through 0.44.0 the system's own code stopped a ${label} creature's ${moveNames(kinds)}; as built ${label} no longer stops ${moveNames(free)}. `
        + `Write ${cell} in the ${label} row's Automation cell, or leave it if that is meant`);
    }
  }

  // 4. The outputs.
  const conditions = parsedRows.map(p => {
    // A family's row is written under the family's own id (`exposed`, `criticallyHit`), which is
    // no key of the registry: the row stands for four.
    const family = familyRowOf(p.name);
    const id = family ? family.id : readEffectName(p.name).condition;
    const record = REGISTRY[id] ?? null;
    return {
      id,
      name: p.name,
      // A family's row takes a Zone whatever its cell says (the warning above), so the tables
      // print "Critically Hit [Zone]" and never the cell's slip.
      takes: family ? "zone" : p.takes,
      // The flavor line, then the rules text, in the sheet's own order (0.35.0).
      description: textsOf(p.row).description,
      effect: textsOf(p.row).effect,
      includes: p.includes,
      // "X counts as" (0.48.0), as written; left out of a record that has none, so a sheet
      // without the column builds the file it always built.
      ...(p.counts.length ? { xCountsAs: p.counts } : {}),
      automation: String(p.row.automation ?? ""),
      rules: p.rules,
      // The system's own table's word (0.49.0), never a column's: true for the Conditions the
      // system alone puts on and takes off, a family's row among them (its pseudo-id is no key
      // of the registry). A sheet with the retired System column and one without build the same.
      system: family ? true : (record?.system === true),
      listed: p.row.listed !== false,
      icon: String(p.row.icon ?? ""),
      notes: String(p.row.notes ?? ""),
      builtIn: !!family || (record?.builtIn === true),
      // A new Condition's static status id is fixed here, so every client and every build agree.
      ...((record && !record.builtIn) ? { statusId: record.statusId } : {})
    };
  });
  const block = listedRows(conditions);
  // THE CENSUS (0.49.0; ruling 565): of the Conditions the system's own code runs, how many rows
  // say so with their block, and which do not. ONE LINE OF THE SUMMARY, a count and never a
  // finding: the block is a marker, a row without it is run just the same, and nothing asks for it.
  const run = parsedRows.filter(p => p.runs);
  const unsaid = run.filter(p => !p.declared).map(p => p.name);
  const census = !run.length ? null
    : `conditions: ${run.length - unsaid.length} of ${run.length} Conditions the system runs say so with a RESOLVE block`
      + (unsaid.length ? ` (without one, and run just the same: ${unsaid.join(", ")})` : "");
  return { errors, warnings, unread, created: answer.created.map(id => conditionLabel(id)), json: { source, conditions }, block, rules, cells, census };
}
