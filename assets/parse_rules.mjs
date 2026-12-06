#!/usr/bin/env node
/**
 * parse_rules.mjs: the one parse of every Automation cell (0.16.0).
 *
 *   assets/trees.json + assets/actions.json + assets/backgrounds.json + assets/roster.json
 *     -> the same four files, with `rules` beside every non-empty `automation`, the chassis facts
 *        the Roots' feature lines state written onto the roster's records, and every
 *        `@Maneuver[Name]` marker in an Effect expanded into the Maneuver's block
 *
 * Runs right after xlsx_to_trees.py and before inject.py (build_all.mjs, every step-running mode),
 * so every consumer downstream (the web app, the plates, the compendium docx, the Foundry build)
 * reads one parse rather than each making its own. The grammar is the system's
 * (foundry/starwrought/module/rules/grammar.mjs, pure, imported from plain Node; ruling 120:
 * Python holds no parser), the resolver is the shared one in assets/lib/rule_targets.mjs, which
 * build_foundry.mjs also imports, and a cell that does not parse FAILS the pipeline here naming
 * the Constellation, the Talent and the line, as build_foundry.mjs failed through 0.15.0 (ruling
 * 118), before any file is written: nothing half-read reaches the app or the pack sources. A line
 * that reads but is on its way out (0.17.0: a bare effect line, which belongs in `[EFFECT ...]`; an
 * `[AURA ... visible]`) is WARNED about once per cell; the 0.13.0 operator form is refused.
 *
 * THE CHASSIS FACTS. A Root's feature lines are the authoring of what the chassis confers
 * ([VIGOR 8], [SIZE Medium], [SPEED 6], [SENSES ...], [TRAIT Human], [LANGUAGE Common, Serrovine],
 * a Calling's [VIGOR opening 12]), and since 0.40.0 they are the ONLY source (ruling 413): no
 * workbook has an index to carry them, and the converter writes an Ancestry's and a Culture's
 * record with the facts empty. This step writes every one of them, each run: an Ancestry's Vigor
 * (a Root with no [VIGOR n] is an ERROR, since nothing else says it), its Size and Speed (Medium
 * and 6 ft where the Root states none, with a warning), its Senses, Traits and Reach, and the
 * chassis line in brackets at the end of its tree's `meta`; a Culture's languages and traits. A
 * fact the Root stops stating is gone from the record on the next run, never left over.
 *
 * THE MARKER. `@Maneuver[Name]` in a Talent's or a Background's Effect prints the named Maneuver's
 * block (its name with the cost glyphs, its Trigger and Requirements when it has them, then its
 * Effect) in place of the marker, from the matching row of assets/actions.json, so the Maneuver is
 * authored once, on its sheet. The text as written is kept beside it as `effectSource`. A name
 * that is no row is an ERROR naming the cell.
 *
 * THE CONDITIONS (0.33.0). The converter stages the rows of data/conditions.xlsx; this step reads
 * their cells first, lays them over the system's own Conditions and writes assets/conditions.json
 * and the roster's `conditions` block together (assets/lib/conditions_build.mjs, and the section
 * below).
 *
 * Usage:  node assets/parse_rules.mjs               every cell
 *         node assets/parse_rules.mjs --lenient     the content loop: an unread line is stored, not fatal
 *         node assets/parse_rules.mjs --conditions  the Conditions workbook alone; nothing else is parsed or written
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { parseAutomation, ruleEntries, isNotApplicableCell } from "../foundry/starwrought/module/rules/grammar.mjs";
import { knownKinds } from "../foundry/starwrought/module/rules/kinds/index.mjs";
import { plainName, costGlyphs, registerTerrainKinds, registerConditions } from "../foundry/starwrought/module/config.mjs";
import { buildResolver } from "./lib/rule_targets.mjs";
// 0.33.0: the Conditions workbook's rows, read (the cells, the registry, the two outputs).
import { buildConditions, registryRows } from "./lib/conditions_build.mjs";
import { travelWordOf } from "./lib/activity_build.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ASSETS = HERE;
/** The converter's staged Conditions rows, and the file this step writes from them. */
const CONDITIONS_STAGED = path.join(HERE, "..", "build", "conditions.staged.json");
const CONDITIONS_OUT = path.join(ASSETS, "conditions.json");

/* -------------------------------------------- */
/*  The files                                   */
/* -------------------------------------------- */

/**
 * The converter writes these with Python's `json.dump(indent=1, ensure_ascii=False)` in text mode,
 * which on Windows means CRLF line endings and no newline at the end. The same shape is written
 * back here, each file keeping the line ending it had, so a run that adds nothing changes nothing
 * and the diff of a run that does is the rules alone.
 */
function load(name, fallback = undefined) {
  const file = path.join(ASSETS, name);
  // `--conditions` reads the trees, the actions and the backgrounds only to resolve a name a
  // Condition's line may write (`DEF: -2 situation, evade`), and writes none of them: a checkout
  // that has not built them yet still builds its Conditions.
  if ((fallback !== undefined) && !fs.existsSync(file)) return { file, name, data: fallback, crlf: true };
  const text = fs.readFileSync(file, "utf8");
  return { file, name, data: JSON.parse(text), crlf: text.includes("\r\n") };
}

function save({ file, data, crlf }) {
  let text = JSON.stringify(data, null, 1);
  if (crlf) text = text.replace(/\n/g, "\r\n");
  fs.writeFileSync(file, text, "utf8");
}

const conditionsMode = process.argv.includes("--conditions");
const trees = load("trees.json", conditionsMode ? {} : undefined);
const actions = load("actions.json", conditionsMode ? { actions: [] } : undefined);
const backgrounds = load("backgrounds.json", conditionsMode ? [] : undefined);
const roster = load("roster.json");

const sheetActions = actions.data.actions ?? [];
const resolve = buildResolver({ trees: trees.data, sheetActions, roster: roster.data });

// The terrain kinds (0.18.0) are the roster's hand-kept `terrainKinds` block, registered before any
// cell is parsed so `[EFFECT IGNORE: terrain, mud]` is checked against the roster and an unknown
// kind's message lists the roster's names. The block's shape is build_foundry.mjs's to refuse in
// detail (it fails the build); here a block that will not register fails the step the same way.
try {
  if (!registerTerrainKinds(roster.data.terrainKinds)) {
    throw new Error("the block is missing or empty (rows of [name, description, difficulty, colour])");
  }
} catch (error) {
  // A Condition's row reads no terrain kind, so the Conditions build does not stop for this.
  if (!conditionsMode) {
    console.error(`RULE ERRORS (nothing written):\n  - roster.json terrainKinds: ${error.message}`);
    process.exit(1);
  }
}

const errors = [];
const warnings = [];
const tally = { rules: 0, cells: 0, kinds: new Set(), warned: 0, roots: 0, markers: 0, unread: 0, unreadCells: 0 };

/* -------------------------------------------- */
/*  The Conditions (0.33.0)                     */
/* -------------------------------------------- */

/**
 * THE CONDITIONS WORKBOOK, read before any other cell (rulings 322 and 323), so a Talent's
 * `IFT: EFFECT(supine)` and a Maneuver's `[EFFECT APPLY: Supine]` mean the Condition its row made.
 * The converter staged the rows (build/conditions.staged.json); `buildConditions` parses their
 * cells, lays them over the system's own Conditions and builds the two outputs, which are written
 * TOGETHER and only when the whole sheet reads: assets/conditions.json, and the roster's
 * `conditions` block (saved with the roster below, or at once by `--conditions`).
 *
 *   A sheet that does not read: the release pipeline stops, as for any cell. With `--lenient`
 *   (the content loop, and since 0.45.0 the Conditions build; ruling 492) a LINE that cannot be
 *   read does not stop it: the sheet is built with that line stored on its row as an error, and
 *   the line is listed under its own banner. A fault in the sheet's STRUCTURE (ruling 501)
 *   still fails the sheet: `--conditions` stops, and the content loop, like a run with no staged
 *   file at all, leaves conditions.json as it was and reads the Conditions from it, so the other
 *   workbooks' cells are still checked against the last good set.
 *
 * `--conditions` is this part ALONE: no tree, action or background cell is parsed and none of
 * their files is written, so it runs while those workbooks are still being authored.
 */
const conditionsOnly = conditionsMode;
// Declared here, above the Conditions step that reads it; what it means for the other cells is
// said where they are parsed, below.
const lenient = process.argv.includes("--lenient");
const conditionNotes = { written: null, created: [], failed: [], unread: [], summary: "" };

function readJson(file) {
  try { return JSON.parse(fs.readFileSync(file, "utf8")); } catch { return null; }
}

(function conditionsStep() {
  const staged = fs.existsSync(CONDITIONS_STAGED) ? readJson(CONDITIONS_STAGED) : null;
  const lastGood = () => {
    const kept = readJson(CONDITIONS_OUT);
    if (!kept) return;
    try { registerConditions(registryRows(kept)); }
    catch (error) { warnings.push(`assets/conditions.json could not be registered (${error.message}); the cells are read against the system's own Conditions`); }
  };
  if (!staged) {
    if (conditionsOnly) {
      console.error("CONDITION ERRORS (nothing written):\n  - no staged rows (build/conditions.staged.json): run `python assets/xlsx_to_trees.py --conditions` first, or `node assets/build_all.mjs --conditions` for both");
      process.exit(1);
    }
    lastGood();
    return;
  }
  const built = buildConditions({ staged, resolve, lenient });
  for (const w of built.warnings) warnings.push(w);
  conditionNotes.unread = built.unread ?? [];
  if (built.errors.length) {
    conditionNotes.failed = built.errors;
    lastGood();
    return;
  }
  conditionNotes.written = built;
  conditionNotes.created = built.created;
  conditionNotes.summary = `conditions: ${built.json.conditions.length} Conditions (${built.block.length} listed), ${built.rules} rule${built.rules === 1 ? "" : "s"} on ${built.cells} row${built.cells === 1 ? "" : "s"}`
    + (conditionNotes.unread.length ? `, ${conditionNotes.unread.length} line${conditionNotes.unread.length === 1 ? "" : "s"} unread` : "")
    + (built.created.length ? `, ${built.created.length} new` : "");
})();

/**
 * Write the Conditions' two outputs, in the order that leaves a failure recoverable (the review
 * of 0.33.0): the roster's block goes out FIRST (with the roster, by `saveRoster` here or by the
 * caller's own save), then conditions.json, and only then are the staged rows used up. A write
 * that fails part way leaves the staged rows in place, so the next run does the whole of it again.
 * `block`: put the block on the roster in memory. `saveRoster`: save the roster now (the
 * `--conditions` run). `file`: write conditions.json and use the staged rows up.
 */
function writeConditions({ block = false, saveRoster = false, file = false } = {}) {
  const built = conditionNotes.written;
  if (!built) return;
  if (block) {
    const before = (roster.data.conditions ?? []).length;
    if (built.block.length < before) {
      console.log(`WARNING: roster.json had ${before} conditions rows, the sheet lists ${built.block.length}; the sheet wins, so confirm nothing was dropped by accident`);
    }
    roster.data.conditions = built.block; // an existing key keeps its position in the file
  }
  if (saveRoster) save(roster);
  if (!file) return;
  // The line ending the roster has, as every generated JSON beside it (see `load`).
  const text = JSON.stringify(built.json, null, 1);
  fs.writeFileSync(CONDITIONS_OUT, roster.crlf ? text.replace(/\n/g, "\r\n") : text, "utf8");
  // The staged rows are used up: a later run with no Conditions workbook reads conditions.json.
  try { fs.unlinkSync(CONDITIONS_STAGED); } catch { /* already gone */ }
  for (const name of built.created) {
    console.log(`NEW CONDITION: "${name}" is made by its row (the system has no Condition of that name). If it is a slip for another row's name, mend the row.`);
  }
  console.log(`wrote assets/conditions.json and the roster's conditions block: ${conditionNotes.summary.replace(/^conditions: /, "")}`);
  // 0.49.0 (ruling 565): which rows say the system's own code runs their Condition. A count, and
  // never a finding: a row without its `[RESOLVE ...]` block is run just the same.
  if (built.census) console.log(built.census);
}

/**
 * The Conditions' lines that could not be read and did not stop the build (0.45.0; `--lenient`),
 * under a banner of their own, so the list stays in front of the author. Nothing when there is none.
 */
function sayUnreadConditions() {
  const lines = conditionNotes.unread;
  if (!lines.length) return;
  const rows = new Set(lines.map(line => String(line).replace(/, line \d+:.*$/s, ""))).size;
  console.log("");
  console.log("=".repeat(72));
  console.log(`CONDITION LINES NOT READ (a warning in this mode): ${lines.length} line${lines.length === 1 ? "" : "s"} on ${rows} row${rows === 1 ? "" : "s"} did not read.`);
  console.log("Each is stored on its Condition as an error: it does nothing in play and shows in red under the");
  console.log("Condition on a sheet's Effects tab. The rest of the row stands. The full pipeline (a release)");
  console.log("stops on the first of them until the cell is mended.");
  console.log("=".repeat(72));
  for (const e of lines) console.log(`  - ${e}`);
  console.log("");
}

if (conditionsOnly) {
  for (const w of warnings) console.log(`WARNING: ${w}`);
  if (conditionNotes.failed.length) {
    console.error("CONDITION ERRORS (nothing written):");
    for (const e of conditionNotes.failed) console.error(`  - ${e}`);
    // What else did not read, so one run says all of it.
    for (const e of conditionNotes.unread) console.error(`  - ${e}`);
    process.exit(1);
  }
  sayUnreadConditions();
  writeConditions({ block: true, saveRoster: true, file: true });
  process.exit(0);
}

/**
 * `--lenient` (2026-11-07; the content loop passes it): a cell line the grammar cannot read does
 * NOT stop the step. Mike, with new sheets half-authored ("there are some duplicates and other
 * missing items in terms of the spreadsheets, but let's make a new build anyway"): a `[Medicine
 * trained]` on a Background before the Medicine sheet exists, a `[MANEUVER Rally]` before Rally's
 * row, a note-to-self typed in a cell. Each such line is stored on its carrier as the client
 * stores a GM's unparsed textarea line, `{ error, line, text }` (ruleEntries), which the Item
 * sheet shows in red and the engine skips (ruling 118's shape, the build's refusal lifted), and
 * every one is printed under an AUTOMATION ERRORS banner so the list stays in front of the author.
 * The full pipeline (a release) still fails on the first such line, as it always has.
 * (`lenient` itself is declared above the Conditions step, which reads it first.)
 */
const unread = [];
/** The carriers whose cell did not read in a strict run: their lines are errors already. */
const failedCells = new Set();

/* -------------------------------------------- */
/*  The cells                                   */
/* -------------------------------------------- */

/**
 * Parse one cell and write its rules onto the carrier. A line that does not parse is an error in
 * build_foundry's words (`automation: <source>, line <n>: <message> ("<text>")`); a cell the
 * grammar warns about (whatever warns next; the 0.17.0 bare line and `visible` are errors since
 * 0.18.0) is warned about once, quoting its first such line; a `[MANEUVER ...]` naming a row that
 * is not enabled is an error on an enabled carrier (Foundry could not grant it) and a warning on
 * one that is off.
 * @param {object} carrier    A node, an action or a background: `automation` in, `rules` out.
 * @param {object} context    `{ itemName, constellation, itemType, source }`.
 */
function parseCell(carrier, context) {
  const text = String(carrier.automation ?? "");
  // An empty cell, or one that says only "no automation" (N/A; 0.26.1), carries no rules and is
  // not counted. The converter blanks such a cell; a JSON written by hand may still hold it.
  if (!text.trim() || isNotApplicableCell(text)) {
    delete carrier.rules;
    return;
  }
  const parsed = parseAutomation(text, { ...context, resolve });
  for (const e of parsed.errors) {
    (lenient ? unread : errors).push(`automation: ${context.source}, line ${e.line}: ${e.message} ("${e.text}")`);
  }
  if (parsed.errors.length) {
    failedCells.add(carrier);
    if (!lenient) return;
    // Lenient: the lines that read are rules, the rest error entries, all on the carrier.
    tally.unread += parsed.errors.length;
    tally.unreadCells += 1;
    for (const rule of parsed.rules) tally.kinds.add(rule.kind);
    tally.rules += parsed.rules.length;
    tally.cells += 1;
    carrier.rules = ruleEntries(parsed);
    return;
  }
  // The grammar's warnings, one per cell, the first such line quoted.
  if (parsed.warnings.length) {
    tally.warned += 1;
    const first = parsed.warnings[0];
    warnings.push(`${context.source}, line ${first.line}: ${first.message} ("${first.text}")`);
  }
  for (const rule of parsed.rules) {
    tally.kinds.add(rule.kind);
    if ((rule.kind === "maneuver") && (rule.enabled === false)) {
      const message = `${context.source}: [MANEUVER ${rule.name}] names a Maneuver whose row is not enabled `
        + `(Enabled? on its row in the actions workbooks); Foundry cannot grant it`;
      (carrier.enabled === false ? warnings : errors).push(message);
    }
  }
  tally.rules += parsed.rules.length;
  tally.cells += 1;
  carrier.rules = parsed.rules;
}

for (const [treeName, tree] of Object.entries(trees.data)) {
  for (const node of tree.nodes ?? []) {
    parseCell(node, {
      itemName: node.name, constellation: treeName, itemType: "talent", source: `${treeName} / ${node.name}`
    });
  }
}

for (const action of sheetActions) {
  const group = action.sheet || action.type || "";
  const workbook = action.workbook ? `data/${action.workbook}` : "data/actions.xlsx";
  parseCell(action, {
    itemName: action.name, constellation: group, itemType: "action", source: `${workbook} / ${group} / ${action.name}`
  });
  // An Activity's Travel Speed is its `[TRAVEL SPEED ...]` block since 0.41.0 (ruling 429), where a
  // Movement Speed column said it before. The web app and the compendium document print a Speed
  // column from the record's `speed`, so the block's word is written there: the block wins
  // (ruling 437), and a column that says something else is a warning. A row with no block keeps
  // what its column said. The Foundry build reads the block itself (assets/lib/activity_build.mjs).
  if (String(action.type ?? "").trim().toLowerCase() === "activity") {
    const word = travelWordOf(action.rules);
    const column = String(action.speed ?? "").trim();
    if (word && column && (column.toLowerCase() !== word.toLowerCase())) {
      warnings.push(`${workbook} / ${group} / ${action.name}: the TRAVEL SPEED block says "${word.toLowerCase()}" and the row's Movement Speed column says "${column}"; the block is the one read, so mend whichever is wrong`);
    }
    if (word) action.speed = word;
  }
}

for (const background of backgrounds.data) {
  parseCell(background, {
    itemName: background.name, constellation: "Backgrounds", itemType: "background", source: `Backgrounds / ${background.name}`
  });
}

/* -------------------------------------------- */
/*  The chassis facts                           */
/* -------------------------------------------- */

const titled = word => (word ? word[0].toUpperCase() + word.slice(1) : word);

/** The Root of a tree and its rules; null when the tree or its Root is missing. */
function rootOf(treeName) {
  const tree = trees.data[treeName];
  const root = (tree?.nodes ?? []).find(n => n.root);
  return root ? { tree, root, rules: root.rules ?? [] } : null;
}

/** The one rule of a kind on a Root, or an error when it is written twice. */
function single(rules, kind, where, keyword, predicate = () => true) {
  const found = rules.filter(r => (r.kind === kind) && predicate(r));
  if (found.length > 1) errors.push(`${where}: the Root carries [${keyword}] ${found.length} times; one states the fact`);
  return found[0];
}

/** How a record says "no senses": the table's null marker first, which is what is written. */
const NO_SENSES = ["—", "-", "none"];

/** The lines of a Root's cell the content loop stored as unread, quoted for a message. */
function unreadLines(root) {
  const bad = (root.rules ?? []).filter(r => r && r.error).map(r => `"${r.text}"`);
  return bad.length ? `; ${bad.length === 1 ? "a line" : `${bad.length} lines`} of that cell did not read (${bad.join(", ")})` : "";
}

/**
 * An Ancestry's display line: "Ancestry constellation • Might (Medium • Vigor 8 • 6 ft)". The
 * converter writes the Category and the Key Attribute; the chassis line in brackets is the
 * record's facts, so it is added here, where they are read (through 0.39.0 the converter built it
 * from the index's columns). Rebuilt from what precedes the brackets, so the step is the same run
 * twice.
 */
function ancestryMeta(tree, record) {
  const base = String(tree.meta ?? "").replace(/\s*\([^()]*\)\s*$/, "");
  const senses = String(record.senses ?? "").trim();
  const bits = [record.size, `Vigor ${record.vigor}`, record.speed];
  if (senses && !NO_SENSES.includes(senses.toLowerCase())) bits.push(senses.toLowerCase());
  tree.meta = `${base} (${bits.filter(Boolean).join(" • ")})`;
}

/**
 * An Ancestry's record, from its Root's blocks and nothing else (0.40.0; ruling 413). Every fact
 * is written each run, so the record is what the Root says today.
 */
function ancestryFacts(record) {
  const treeName = record.tree ?? record.name;
  const found = rootOf(treeName);
  if (!found) return;
  const { tree, root, rules } = found;
  const where = treeName;
  // A Root whose cell stopped a strict run is listed line by line already; say nothing more.
  if (!lenient && failedCells.has(root)) return;

  const vigor = single(rules, "vigor", where, "VIGOR", r => r.scope === "level");
  if (rules.some(r => (r.kind === "vigor") && (r.scope === "opening"))) {
    warnings.push(`${where}: an Ancestry's Vigor is per level; [VIGOR opening N] is a Calling's and is ignored here`);
  }
  if (!vigor) {
    errors.push(`${where}: the Root carries no [VIGOR n] block, so the Ancestry has no Vigor per level and cannot be built. `
      + `Write it in the Root's Automation cell beside the other chassis blocks, as [TRAIT ${treeName}][SIZE Medium][SPEED 6][VIGOR 8]`
      + unreadLines(root));
    return;
  }
  record.vigor = vigor.value;
  record.hp = vigor.value; // mirrored for readers not yet moved, as it has been since v4.10

  const size = single(rules, "size", where, "SIZE");
  if (!size) warnings.push(`${where}: the Root carries no [SIZE ...] block; Medium is assumed (write [SIZE Medium] to say so)`);
  record.size = size ? titled(size.size) : "Medium";

  const speed = single(rules, "speed", where, "SPEED", r => r.mode === "set");
  if (!speed) warnings.push(`${where}: the Root carries no [SPEED n] block; a Speed of 6 ft is assumed (write [SPEED 6] to say so)`);
  record.speed = `${speed ? speed.feet : 6} ft`;

  // Natural Reach (0.30.0, ruling 301): a Root's `[REACH N]`, for the cards to print. The record
  // carries it when the Root sets one and not otherwise (with no block, Natural Reach is the Size's).
  const reach = single(rules, "reach", where, "REACH", r => r.mode === "set");
  if (reach) record.reach = `${reach.feet} ft`;
  else delete record.reach;

  const senses = rules.filter(r => r.kind === "sense").map(r => r.name);
  record.senses = senses.length ? senses.join(", ") : NO_SENSES[0];

  record.traits = rules.filter(r => r.kind === "trait").map(r => r.name);

  // An Ancestry record carries no languages today (only a Culture grants a language); a Root that
  // states them is written as the cultures' field, for a reader that wants it.
  const languages = rules.filter(r => r.kind === "language").flatMap(r => r.languages ?? []);
  if (languages.length) record.languages = languages.join(", ");
  else delete record.languages;

  ancestryMeta(tree, record);
  tally.roots += 1;
}

/** A Culture's record: its languages and traits, from its Root's blocks and nothing else. */
function cultureFacts(record) {
  const treeName = record.tree ?? record.name;
  const found = rootOf(treeName);
  if (!found) return;
  const { root, rules } = found;
  const where = treeName;
  if (!lenient && failedCells.has(root)) return;

  const languages = rules.filter(r => r.kind === "language").flatMap(r => r.languages ?? []);
  if (!languages.length) {
    warnings.push(`${where}: the Root states no [LANGUAGE ...] block, so the Culture grants no language. `
      + `Write it in the Root's Automation cell, as [LANGUAGE Common, Serrovine]` + unreadLines(root));
  }
  record.languages = languages.join(", ");
  record.traits = rules.filter(r => r.kind === "trait").map(r => r.name);
  tally.roots += 1;
}
/** The roster's hand-kept callings rows: [name, training, openingVigor, attribute, ability]. */
function callingFacts(row) {
  const name = row[0];
  const found = rootOf(name);
  if (!found) return;
  const { rules } = found;
  const vigor = single(rules, "vigor", name, "VIGOR opening", r => r.scope === "opening");
  if (rules.some(r => (r.kind === "vigor") && (r.scope === "level"))) {
    warnings.push(`${name}: a Calling's Vigor is Opening Vigor, paid once; write [VIGOR opening N] (the per-level [VIGOR N] is an Ancestry's and is ignored here)`);
  }
  if (!vigor) return;
  const current = row[2];
  if ((current !== undefined) && (current !== null) && (current !== "") && (Number(current) !== vigor.value)) {
    errors.push(`${name}: the roster's callings row reads ${current} Opening Vigor but the Root's [VIGOR opening] says ${vigor.value}; correct the row`);
    return;
  }
  row[2] = vigor.value;
  tally.roots += 1;
}

for (const record of roster.data.ancestries ?? []) if (record && (typeof record === "object")) ancestryFacts(record);
for (const record of roster.data.cultures ?? []) if (record && (typeof record === "object") && !Array.isArray(record)) cultureFacts(record);
for (const row of roster.data.callings ?? []) if (Array.isArray(row)) callingFacts(row);

/* -------------------------------------------- */
/*  The @Maneuver[Name] marker                  */
/* -------------------------------------------- */

const MARKER = /@Maneuver\[([^\]]+)\]/g;
const actionsByName = new Map();
for (const action of sheetActions) {
  const key = plainName(action.name).toLowerCase();
  if (!actionsByName.has(key)) actionsByName.set(key, action);
}

/** Blank-line separated prose as paragraphs; single breaks stay breaks. */
function paragraphs(html) {
  const text = String(html ?? "").trim();
  if (!text) return "";
  return text.split(/(?:\s*<br\s*\/?>\s*){2,}/).map(s => s.trim()).filter(Boolean).map(s => `<p>${s}</p>`).join("");
}

/** The Maneuver's block: name and glyphs, Trigger and Requirements when present, then its Effect. */
function maneuverBlock(action) {
  const glyphs = costGlyphs(action);
  let out = `<div class="sw-maneuver-block"><p><strong>${plainName(action.name)}${glyphs ? ` ${glyphs}` : ""}</strong></p>`;
  if (String(action.trigger ?? "").trim()) out += `<p><strong>Trigger</strong> ${String(action.trigger).trim()}</p>`;
  if (String(action.requirements ?? "").trim()) out += `<p><strong>Requirements</strong> ${String(action.requirements).trim()}</p>`;
  out += paragraphs(action.effect);
  return `${out}</div>`;
}

/**
 * Expand the markers of one carrier's Effect. The text as written is kept as `effectSource`, and
 * is what a rerun expands from, so the step is the same run twice.
 */
function expandMarkers(carrier, where) {
  const source = carrier.effectSource ?? carrier.effect ?? "";
  MARKER.lastIndex = 0;
  if (!MARKER.test(source)) {
    delete carrier.effectSource;
    return;
  }
  let failed = false;
  const expanded = source.replace(MARKER, (whole, name) => {
    const action = actionsByName.get(plainName(name).trim().toLowerCase());
    if (!action) {
      errors.push(`${where}: @Maneuver[${name.trim()}] names no row of the actions workbooks (data/actions_*.xlsx)`);
      failed = true;
      return whole;
    }
    tally.markers += 1;
    return maneuverBlock(action);
  });
  if (failed) return;
  carrier.effectSource = source;
  carrier.effect = expanded;
}

for (const [treeName, tree] of Object.entries(trees.data)) {
  for (const node of tree.nodes ?? []) expandMarkers(node, `${treeName} / ${node.name}`);
}
for (const background of backgrounds.data) expandMarkers(background, `Backgrounds / ${background.name}`);

// A BLOODLINE'S CARD PRINTS ITS ROOT'S EFFECT (0.51.0). The roster's `ancestries[].bloodlines` is
// the converter's copy of each Bloodline Root's Effect, taken as written, before any marker is
// expanded; the Bloodline chassis in Foundry, the web app and the compendium docx print that
// copy. So a `@Maneuver[...]` marker on a Bloodline's Root was printed raw there, while the
// Talent itself showed the Maneuver's block. Glimmerblood Gnome was the first Root to carry one
// (Mike's sheet, 2026-12-06). The expanded text is carried across here, after the expansion.
for (const record of roster.data.ancestries ?? []) {
  if (!record || (typeof record !== "object") || !Array.isArray(record.bloodlines)) continue;
  const nodes = trees.data[record.tree ?? record.name]?.nodes ?? [];
  for (const pair of record.bloodlines) {
    if (!Array.isArray(pair)) continue;
    const node = nodes.find(n => n.name === pair[0]);
    if (node && node.effectSource && (typeof node.effect === "string")) pair[1] = node.effect;
  }
}

/* -------------------------------------------- */
/*  The verdict                                 */
/* -------------------------------------------- */

// The Conditions workbook (0.33.0): a sheet that does not read stops a release as any cell does;
// the content loop goes on with conditions.json as it was, and says so.
if (conditionNotes.failed.length && !lenient) errors.push(...conditionNotes.failed);

for (const w of warnings) console.log(`WARNING: ${w}`);
if (errors.length) {
  console.error("RULE ERRORS (nothing written):");
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}
if (conditionNotes.failed.length) {
  console.log("");
  console.log("=".repeat(72));
  console.log(`CONDITION ERRORS (a warning in content mode): the Conditions workbook did not read, so`);
  console.log("assets/conditions.json and the roster's conditions block are left as they were.");
  console.log("=".repeat(72));
  for (const e of conditionNotes.failed) console.log(`  - ${e}`);
  // What else did not read, so one run says all of it, as the Conditions build alone does
  // (the review of 0.45.0: a fault in the sheet's structure hid the lines that wait).
  for (const e of conditionNotes.unread) console.log(`  - ${e}`);
  console.log("");
}

// The Conditions' own unread lines (0.45.0), when the sheet was built past them.
if (conditionNotes.written) sayUnreadConditions();

const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
if (unread.length) {
  console.log("");
  console.log("=".repeat(72));
  console.log(`AUTOMATION ERRORS (a warning in content mode): ${plural(unread.length, "line")} on ${plural(tally.unreadCells, "cell")} did not read.`);
  console.log("Each is stored on its Item as an error, shown in red on the Item sheet's Automation panel and skipped");
  console.log("in play; the full pipeline (a release) stops on the first of them until the cell is mended.");
  console.log("=".repeat(72));
  for (const e of unread) console.log(`  - ${e}`);
  console.log("");
}

// The Conditions' outputs go out with the rest: the block with the roster, then conditions.json
// once every other file is saved, and the staged rows used up last.
writeConditions({ block: true });

save(trees);
save(actions);
save(backgrounds);
save(roster);
writeConditions({ file: true });

const kinds = tally.rules ? `${plural(tally.kinds.size, "kind")} in use` : `${plural(knownKinds().length, "kind")} defined, none in use`;
console.log(`rules: ${plural(tally.rules, "rule")} on ${plural(tally.cells, "cell")} (${kinds}), `
  + `${plural(tally.warned, "cell")} warned${unread.length ? `, ${plural(unread.length, "line")} unread on ${plural(tally.unreadCells, "cell")}` : ""}; `
  + `chassis: facts from ${plural(tally.roots, "root")}; markers: ${tally.markers} expanded`
  + (conditionNotes.summary ? `; ${conditionNotes.summary}` : ""));
