/**
 * The build's reading of an Exploration Activity (0.41.0; rulings 429 to 440).
 *
 * An Activity says its Travel Speed, the check it rolls on the road and the Constellation it
 * offers for Initiative in its Automation cell: `[TRAVEL SPEED half]`, `[CHECK Endure]`,
 * `[INIT OPTION Endure]`, and what it gives the other members as `[EFFECT INIT: 1 situation; FOR:
 * allies]`. Through 0.40.1 three columns of the sheet said the first three (Movement Speed, Check,
 * Initiative) and the row's name the fourth.
 *
 * THE BLOCK WINS, AND A COLUMN IS STILL READ WHERE THERE IS NO BLOCK (ruling 437). `readActionRow`
 * asks the system's own reader, `activityPlanOf` (module/rules/activity.mjs), with the row's
 * columns as the stored fields, so the build and the running system cannot disagree about what an
 * Activity is. Where a block and a column both speak and differ, that is a warning and the block
 * is the one read.
 *
 * No kind can tell an Activity's row from a Maneuver's while it parses (both are `itemType:
 * "action"`), so the row's mode is judged here, where the Type cell is known:
 *
 *   errors     stop the build:
 *                - a TRAVEL SPEED or an INIT OPTION block on a Maneuver's or an Endeavor's row;
 *                - a CHECK block on an Endeavor's row (an Endeavor rolls nothing through the system);
 *                - two TRAVEL SPEED blocks, two INIT OPTION blocks or two CHECK blocks on an Activity;
 *                - an Activity's CHECK block with `vs` or `or` (ruling 436: the GM applies the roll);
 *                - an Activity's INIT line that carries more than a value, a type and a FOR.
 *   warnings   never stop it:
 *                - a block and a column that disagree;
 *                - a line that is read only on a character who owns the row, on an Activity no
 *                  Talent grants: nothing reads it.
 *
 * It says what is wrong with what is written, never what could be written: an Activity with no
 * TRAVEL SPEED block, or one whose prose rolls a check with no CHECK block, is no finding.
 *
 * Pure: it writes nothing and reads no file. `build_foundry.mjs` prints what it returns,
 * `parse_rules.mjs` asks `travelWordOf` for the Speed the web app and the compendium document
 * print, and the self-test drives both.
 */

import { ACTIVITY_CHOICE, ACTIVITY_SPEEDS } from "../../foundry/starwrought/module/config.mjs";
import { activityPlanOf, giftProblem, isInitLine } from "../../foundry/starwrought/module/rules/activity.mjs";
import { RELEVANT } from "../../foundry/starwrought/module/rules/check.mjs";

/** The row modes: an Exploration Activity, a Downtime Endeavor, or (null) a Maneuver. */
export const EXPLORATION = "exploration";
export const DOWNTIME = "downtime";

/**
 * The kinds whose lines are read off the Items a character OWNS and nowhere else. On an Activity
 * that no Talent grants there is no owner, so such a line is read by nothing. (An INIT line is the
 * exception: Begin the encounter reads it off the Activity itself.)
 */
const OWNED_ONLY = Object.freeze(["bonus", "prevent", "reroll", "ignore", "substitute"]);

const titled = word => (word ? word[0].toUpperCase() + word.slice(1) : "");
const live = rules => (Array.isArray(rules) ? rules.filter(rule => rule && (typeof rule === "object") && !rule.error) : []);
const rowWord = mode => (mode === DOWNTIME ? "an Endeavor's" : "a Maneuver's");

/**
 * The Travel Speed word a row's TRAVEL SPEED block states, for the tables that print a Speed
 * column (the web app, the compendium document): "Half", or "" when the row has no such block.
 * @param {object[]} rules  The row's parsed rules.
 * @returns {string}
 */
export function travelWordOf(rules) {
  const rule = live(rules).find(r => r.kind === "travel");
  const speed = String(rule?.speed ?? "");
  return Object.hasOwn(ACTIVITY_SPEEDS, speed) ? titled(speed) : "";
}

/**
 * One row of an actions sheet, read for what the road needs and held to what its mode may carry.
 *
 * @param {object} row
 * @param {string} row.source                  Where the row is, for a message.
 * @param {"exploration"|"downtime"|null} row.mode  The row's Type cell: Activity, Endeavor, else a Maneuver.
 * @param {boolean} [row.basic]                No Talent grants the row, so no character owns it.
 * @param {object[]} [row.rules]               The row's parsed rules.
 * @param {{travel?: string, check?: string, initiative?: string}} [row.columns]
 *        The sheet's own columns, already read: a key of SW.ACTIVITY_SPEEDS; a Constellation's
 *        slug, "" or SW.ACTIVITY_CHOICE.
 * @param {{check?: string, relevant?: boolean}} [row.guess]
 *        What the row's Constellation column and Effect read as, where there is no Check column:
 *        the slug it rolls, and whether the Effect asks for a Relevant Check.
 * @param {string} [row.effect]                What Begin the encounter does for the row by its name (scout, defend).
 * @param {(slug: string) => string} [row.nameOf]  A Constellation's printed name.
 * @returns {{errors: string[], warnings: string[],
 *   exploration: {travel: string, check: string, initiative: string, effect: string}|null,
 *   check: {enabled: boolean, constellation: string, defense: string}|null,
 *   declared: {travel: boolean, check: boolean, initiative: boolean, gives: boolean}|null}}
 */
export function readActionRow({ source = "", mode = null, basic = true, rules = [], columns = {}, guess = {}, effect = "", nameOf = slug => slug } = {}) {
  const errors = [];
  const warnings = [];
  const own = live(rules);
  const travels = own.filter(rule => rule.kind === "travel");
  const offers = own.filter(rule => rule.kind === "initiative");
  const checks = own.filter(rule => rule.kind === "check");

  if (mode !== EXPLORATION) {
    if (travels.length) {
      errors.push(`${source}: a TRAVEL SPEED block is written on ${rowWord(mode)} row. Only an Exploration Activity has a Travel Speed (a row whose Type cell says Activity); take the block out`);
    }
    if (offers.length) {
      errors.push(`${source}: an INIT OPTION block is written on ${rowWord(mode)} row. Only an Exploration Activity offers a Constellation for Initiative (a row whose Type cell says Activity); take the block out`);
    }
    if ((mode === DOWNTIME) && checks.length) {
      errors.push(`${source}: a CHECK block is written on an Endeavor's row. An Endeavor rolls no check through the system; take the block out`);
    }
    return { errors, warnings, exploration: null, check: null, declared: null };
  }

  const said = slug => ((slug === ACTIVITY_CHOICE) ? "relevant" : (nameOf(slug) || slug));

  if (travels.length > 1) errors.push(`${source}: the row has ${travels.length} TRAVEL SPEED blocks; an Activity has one Travel Speed, so keep one`);
  if (offers.length > 1) {
    errors.push(`${source}: the row has ${offers.length} INIT OPTION blocks; an Activity offers one Constellation for Initiative, and the member's usual one is always the other choice, so keep one`);
  }
  if (checks.length > 1) errors.push(`${source}: the row has ${checks.length} CHECK blocks; an Activity rolls one check, so keep one`);
  const check = checks[0];
  if (check) {
    if (check.against) {
      errors.push(`${source}: an Activity's CHECK block names what is rolled and nothing after it, as in \`[CHECK Endure]\`: the GM applies the roll, so take the \`vs\` and what follows it out`);
    }
    if ((check.rolls !== RELEVANT) && Array.isArray(check.rolls) && (check.rolls.length > 1)) {
      errors.push(`${source}: an Activity's CHECK block names one Constellation, as in \`[CHECK Endure]\`, or \`[CHECK relevant]\` for the member's own pick; a choice written with \`or\` is not read on an Activity's row`);
    }
  }

  // The gift (ruling 438): Begin the encounter reads an INIT line off the Activity itself, for the
  // party members who are there, so the line may say its value, its type and its FOR and no more.
  for (const rule of own.filter(isInitLine)) {
    const problem = giftProblem(rule);
    if (problem) errors.push(`${source}: an Activity's INIT line is read once, when the encounter begins: ${problem} ("${rule.text ?? ""}")`);
  }

  // A line that only an owner's rolls read, on a row nobody owns.
  if (basic) {
    for (const rule of own) {
      if (!OWNED_ONLY.includes(rule.kind) || isInitLine(rule)) continue;
      warnings.push(`${source}: this line is read on a character who owns the row, and no Talent grants this Activity, so nothing reads it ("${rule.text ?? ""}"). The effect line an Activity's own row carries is \`[EFFECT INIT: ...]\`, which Begin the encounter reads`);
    }
  }

  const stored = {
    travel: String(columns.travel ?? ""),
    check: String(columns.check ?? "") || String(guess.check ?? ""),
    initiative: String(columns.initiative ?? ""),
    effect: String(effect ?? "")
  };
  const plan = activityPlanOf(own, stored, {});

  // A block and a column that disagree: the block is the one read (ruling 437).
  if (plan.declared.travel && stored.travel && (stored.travel !== plan.travel)) {
    warnings.push(`${source}: the TRAVEL SPEED block says "${plan.travel}" and the row's Movement Speed column says "${titled(stored.travel)}"; the block is the one read, so mend whichever is wrong`);
  }
  if (plan.declared.check && stored.check && (stored.check !== plan.check)) {
    const from = columns.check ? "Check column says" : "Constellation column and Effect read as";
    warnings.push(`${source}: the Activity's CHECK block says "${said(plan.check)}" and the row's ${from} "${said(stored.check)}"; the block is the one read, so mend whichever is wrong`);
  }
  if (plan.declared.initiative && stored.initiative && (stored.initiative !== plan.initiative)) {
    warnings.push(`${source}: the INIT OPTION block says "${said(plan.initiative)}" and the row's Initiative column says "${said(stored.initiative)}"; the block is the one read, so mend whichever is wrong`);
  }

  // The Item's own check, for a copy used from a sheet: the Constellation the Activity rolls, or
  // (no Constellation named) the Relevant Check picker. A row with no block that names none keeps
  // the older reading: an Effect that asks for a Relevant Check opens the picker.
  const named = plan.check && (plan.check !== ACTIVITY_CHOICE);
  const relevant = (plan.check === ACTIVITY_CHOICE) || (!plan.declared.check && !!guess.relevant);
  return {
    errors,
    warnings,
    exploration: { travel: plan.travel, check: plan.check, initiative: plan.initiative, effect: stored.effect },
    check: named ? { enabled: true, constellation: plan.check, defense: "" }
      : relevant ? { enabled: true, constellation: "", defense: "" } : null,
    declared: plan.declared
  };
}
