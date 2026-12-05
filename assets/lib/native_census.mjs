/**
 * The build's census of what the system's own code runs (0.40.0; rulings 407, 408, 416 to 419).
 *
 * A row the system runs says so with a `[RESOLVE <word>]` block (module/rules/kinds/resolve.mjs).
 * A row that carries none is still run by its NAME, as it was through 0.39.0, until the blocks
 * have shipped and Mike says to end it (ruling 416). So the build says, on every run, which rows
 * are which: a row with no rules at all is on no other list, which is why this walks the
 * documents the build is about to write and not the cells that parsed.
 *
 * Pure: it imports the system's own readers (`nativeOf`, `reactionRunBy`), the same functions the
 * running system asks, so the build and the table cannot disagree about what a row is. It writes
 * nothing and reads no file; `build_foundry.mjs` prints what it returns and the self-test drives it.
 *
 * WHAT IT SAYS
 *
 *   errors     stop the build:
 *                - two `RESOLVE` blocks on one row (a row is run by one thing);
 *                - a block on an Activity's or an Endeavor's row (those have no word yet).
 *   warnings   never stop it:
 *                - a row named for one word whose block says another (the block is the one read);
 *                - a line that takes the whole use (MARK, PERMIT, SUBORDINATE) on a row the
 *                  system runs: the row's own code runs and the line is read by nothing;
 *                - two Basic rows run as one word (ruling 417: the first stands);
 *                - `[RESOLVE posture]` on a Talent that is not filed under Evade or Guard.
 *   lines      the summary, printed as it is: how many rows declare their word, which are still
 *              run by their name, which are run by their own cell in place of the word they are
 *              named for (0.46.0, ruling 508), and which words no row is run as.
 */

import * as SW from "../../foundry/starwrought/module/config.mjs";
import { nativeOf } from "../../foundry/starwrought/module/rules/cost.mjs";
import { reactionRunBy, postureDefenseOf } from "../../foundry/starwrought/module/helpers/answers.mjs";
import { MANEUVER_FAMILY, REACTION_FAMILY, POSTURE_WORD, nativeEntry, itemWords, writtenWord, cellRunWordOf } from "../../foundry/starwrought/module/rules/native.mjs";

/** The row types of an actions sheet that are not Maneuvers. */
const NOT_MANEUVERS = Object.freeze({ activity: "An Activity", endeavor: "An Endeavor" });

/** A row's word as a cell writes it, in its block. */
function block(word) {
  return `[RESOLVE ${writtenWord(word)}]`;
}

/** "an Activity" or "an Endeavor" for a row's type cell, else null. */
function notManeuver(actionType) {
  const key = String(actionType ?? "").trim().toLowerCase();
  return Object.hasOwn(NOT_MANEUVERS, key) ? NOT_MANEUVERS[key] : null;
}

/**
 * @param {Array<{source?: string, name: string, type: "action"|"talent", actionType?: string, basic?: boolean, system: object}>} rows
 *        The documents the build is about to write: every shipping action and Talent. `system`
 *        is the document's own (`rules`, and for a Talent `root`, `bloodlineRoot`, `constellation`,
 *        `cost`, `reaction`); `actionType` is the row's Type cell (Maneuver, Activity, Endeavor);
 *        `basic` says a Maneuver every character has straight from the compendium.
 * @param {{takesUse?: (kind: string) => boolean, constellationName?: (slug: string) => string}} [options]
 *        `takesUse` answers for a kind whose line takes the whole use of a Maneuver (a kind with
 *        a `use` hook); `constellationName` prints a Constellation's slug as the book does.
 * @returns {{errors: string[], warnings: string[], lines: string[], declared: object[], byName: object[], byCell: object[], unused: string[]}}
 */
export function nativeCensus(rows, { takesUse = () => false, constellationName = slug => String(slug ?? "") } = {}) {
  const errors = [];
  const warnings = [];
  const declared = [];
  const byName = [];
  const byCell = [];
  const used = new Set();
  const basics = new Map();

  for (const row of rows ?? []) {
    if (!row || ((row.type !== "action") && (row.type !== "talent"))) continue;
    const source = String(row.source ?? row.name ?? "");
    const system = row.system ?? {};
    const rules = (Array.isArray(system.rules) ? system.rules : []).filter(rule => rule && (typeof rule === "object") && !rule.error);
    const blocks = rules.filter(rule => rule.kind === "resolve");
    if (blocks.length > 1) {
      errors.push(`${source}: the row has ${blocks.length} RESOLVE blocks; a row is run by one thing, so keep one`);
    }
    const item = { name: row.name, type: row.type, system };

    if (row.type === "action") {
      const other = notManeuver(row.actionType);
      if (other) {
        if (blocks.length) {
          errors.push(`${source}: a RESOLVE block is written on a Maneuver's row, or on the row of the Talent that gives a Reaction. ${other} the system runs has no word yet, so take the block out`);
        }
        continue;
      }
      // A row run by its own cell (0.46.0, ruling 508): named for a word the system runs, its
      // cell declares its own check and sets the Bind, with no RESOLVE block, so the cell is
      // what runs. The word is spoken for, and the row is listed apart. (A cell with a check
      // and no line that sets the Bind does NOT take over: the row stays the system's, among
      // the rows run by their name, and the Effects census says its CHECK block is unread.)
      const own = cellRunWordOf(item, MANEUVER_FAMILY);
      if (own) {
        used.add(own.word);
        byCell.push({ source, name: row.name, type: row.type, word: own.word, how: "cell" });
        continue;
      }
      const native = nativeOf(item);
      if (!native) continue;
      used.add(native.word);
      (native.declared ? declared : byName).push({ source, name: row.name, type: row.type, word: native.word, how: native.declared ? "declared" : "name" });

      const named = nativeEntry(SW.slugify(SW.plainName(row.name ?? "")));
      if (native.declared && named && named.byName && (named.family === MANEUVER_FAMILY) && (named.word !== native.word)) {
        warnings.push(`${source}: the row is named for ${named.name} and its block says ${block(native.word)}; the block is the one read, so the row is run as ${native.name}. Rename the row, or mend the block`);
      }
      if (native.runs) {
        const taker = rules.find(rule => (rule.kind !== "resolve") && takesUse(rule.kind));
        if (taker) {
          warnings.push(`${source}: the system runs this row as ${native.name}${native.declared ? ` (${block(native.word)})` : ", by its name"}, so its ${String(taker.kind).toUpperCase()} line is read by nothing`);
        }
      }
      if (row.basic) {
        const list = basics.get(native.word) ?? basics.set(native.word, []).get(native.word);
        list.push(source);
      }
      continue;
    }

    // A Talent: a Reaction, by its block, its name, its Root or the general Posture rule.
    const word = blocks.length ? nativeEntry(blocks[0].what) : null;
    if (word?.word === POSTURE_WORD) {
      const slug = String(system.constellation ?? "");
      if ((slug !== "evade") && (slug !== "guard")) {
        // The same reading the Item window's note asks (`postureDefenseOf`).
        const isDefense = !!postureDefenseOf(item);
        warnings.push(`${source}: ${block(POSTURE_WORD)} is the general Posture rule, for a Talent of Evade or Guard; this one is filed under ${constellationName(slug) || "no Constellation"}, ${isDefense ? "where it is offered as a free +2 with a Zone Exposed all the same" : "so it is offered nowhere"}`);
      }
    }
    const run = reactionRunBy(item);
    if (!run) continue;
    used.add(run.word);
    ((run.how === "declared") ? declared : byName).push({ source, name: row.name, type: row.type, word: run.word, how: run.how });
    const key = SW.slugify(SW.plainName(row.name ?? ""));
    const named = nativeEntry(key);
    if ((run.how === "declared") && named && named.byName && (named.family === REACTION_FAMILY) && (named.word !== run.word)) {
      warnings.push(`${source}: the Talent is named for ${named.name} and its block says ${block(run.word)}; the block is the one read, so the Talent gives ${nativeEntry(run.word)?.name ?? run.word}. Rename the Talent, or mend the block`);
    }
  }

  for (const [word, sources] of basics) {
    if (sources.length < 2) continue;
    warnings.push(`${block(word)}: ${sources.length} Basic rows are run as ${nativeEntry(word)?.name ?? word} (${sources.join(", ")}); for a character who owns none of them the first stands, so keep one`);
  }

  // The words an ITEM's row may declare (0.49.0): a Condition's word is written on the Conditions
  // sheet, which the Conditions build counts for itself, and is never "unused" here.
  const unused = itemWords().filter(word => !used.has(word));
  const lines = [];
  const total = declared.length + byName.length;
  if (total) {
    const names = byName.map(entry => (entry.how === "root") ? `${entry.name} (its Root grants ${nativeEntry(entry.word)?.name ?? entry.word})`
      : (entry.how === "rule") ? `${entry.name} (a free Reaction of its Defense)`
        : entry.name);
    lines.push(`resolve: ${declared.length} of ${total} rows the system runs declare it with a RESOLVE block${byName.length ? `; ${byName.length} are still run by their name (${names.join(", ")})` : ""}`);
  } else {
    lines.push("resolve: no shipping row is run by the system's own code");
  }
  if (byCell.length) {
    // Not a `resolve:` line: the report files those as things to look at, and this is none.
    lines.push(`own cell: ${byCell.length} ${byCell.length === 1 ? "row is" : "rows are"} run by ${byCell.length === 1 ? "its" : "their"} own cell in place of the system's code for the name (${byCell.map(entry => entry.name).join(", ")})`);
  }
  if (unused.length) lines.push(`resolve: no shipping row is run as: ${unused.map(writtenWord).join(", ")}`);
  return { errors, warnings, lines, declared, byName, byCell, unused };
}
