/**
 * A row's `[LIMIT ...]` block, held to what the build can see and the grammar cannot (0.44.0;
 * rulings 470 to 487; foundry/starwrought/module/rules/limit.mjs).
 *
 * No kind can tell an Activity's row from a Maneuver's while it parses (both are `itemType:
 * "action"`), nor read the row's Frequency cell, nor know which rows the system runs itself. The
 * build knows all three, so it says here:
 *
 *   ERRORS (the build stops)
 *     a LIMIT block on an Activity's or an Endeavor's row: only a Maneuver's uses are counted
 *     two LIMIT blocks on one row: a row has one limit
 *
 *   WARNINGS
 *     a LIMIT block on a row the system runs itself, Pass excepted: its uses are not counted yet
 *     a LIMIT block beside a `LIMIT:` on the row's own PERMIT or SUBORDINATE line: the block stands
 *     a Frequency cell that reads as a limit and differs from the block: two things written that
 *     disagree
 *
 * NEVER a note for a row with a Frequency and no block (Mike, 2026-12-02: the build says what is
 * wrong with what is written, never what could be written).
 *
 * Pure: no file is read and nothing is printed. The self-test drives it.
 */

import { limitsWritten, limitWords, limitCell, frequencyAsLimit, sameLimit, COUNTED_NATIVES } from "../../foundry/starwrought/module/rules/limit.mjs";
import { nativeWordOf, cellRunWordOf, MANEUVER_FAMILY } from "../../foundry/starwrought/module/rules/native.mjs";
import { resolverOf } from "../../foundry/starwrought/module/documents/maneuvers.mjs";

/** The row modes, as assets/lib/activity_build.mjs names them. */
const EXPLORATION = "exploration";
const DOWNTIME = "downtime";

/**
 * @param {object} row
 * @param {string} row.source     Where the row is, for a message.
 * @param {"exploration"|"downtime"|null} row.mode  The row's Type cell: Activity, Endeavor, else a Maneuver.
 * @param {string} row.name       The row's name.
 * @param {object[]} [row.rules]  The row's parsed rules.
 * @param {string} [row.frequency]  The row's Frequency cell, as typed.
 * @returns {{errors: string[], warnings: string[]}}
 */
export function readRowLimit({ source = "", mode = null, name = "", rules = [], frequency = "" } = {}) {
  const errors = [];
  const warnings = [];
  const written = limitsWritten(rules);
  if (!written.blocks.length) return { errors, warnings };
  const block = written.blocks[0];
  const cell = limitCell(block);

  if (mode === EXPLORATION || mode === DOWNTIME) {
    errors.push(`${source}: a LIMIT block is written on ${mode === DOWNTIME ? "an Endeavor's" : "an Activity's"} row. Only a Maneuver's uses are counted against a limit; take the block out`);
    return { errors, warnings };
  }
  if (written.blocks.length > 1) {
    errors.push(`${source}: the row has ${written.blocks.length} LIMIT blocks; a row has one limit, so keep one`);
    return { errors, warnings };
  }

  // A row run by its own cell (0.46.0, ruling 508: Gain Control with its own CHECK block) is a
  // plain row, whose uses are counted as any other's. So is a row the system only SETTLES after
  // it has been used as a plain row (0.48.0: Seek, Hide, Point Out; their resolver says so).
  const row = { name, system: { rules } };
  const found = cellRunWordOf(row, MANEUVER_FAMILY) ? null : nativeWordOf(row, MANEUVER_FAMILY);
  const native = (found && (typeof resolverOf(found.word)?.awareness !== "string")) ? found : null;
  if (native && !COUNTED_NATIVES.includes(native.word)) {
    warnings.push(`${source}: a LIMIT block is written on a row the system's own code runs (${native.entry?.name ?? native.word}), and such a row's uses are not counted yet (only Pass's are); nothing reads ${cell}`);
  }
  if (written.lines.length) {
    const tag = String(written.lines[0].kind ?? "").toUpperCase();
    warnings.push(`${source}: the row carries a LIMIT block and a LIMIT on its ${tag} line; the block is the row's limit and the one counted, so take \`LIMIT: ${written.lines[0].limit.per}\` off the ${tag} line`);
  }
  const said = frequencyAsLimit(frequency);
  if (said && !sameLimit(said, block)) {
    warnings.push(`${source}: the LIMIT block says "${limitWords(block)}" and the row's Frequency cell ("${String(frequency).trim()}") reads as "${limitWords(said)}"; the block is the one counted, so mend whichever is wrong`);
  }
  return { errors, warnings };
}
