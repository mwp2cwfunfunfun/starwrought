/**
 * The `travel` rule kind (0.41.0; ruling 429): an Exploration Activity's Travel Speed, said on the
 * Activity's own row.
 *
 *   [TRAVEL SPEED full]      Travel
 *   [TRAVEL SPEED double]    Hustle
 *   [TRAVEL SPEED half]      Search, Avoid Notice, Scout, Defend, Look Harmless, Investigate
 *
 * A feature block. Through 0.40.1 the sheet's Movement Speed column said it; a row that still has
 * the column is read from it where it has no block, and the block wins (ruling 437). The words and
 * their reading are ../activity.mjs's, which this file only wraps.
 *
 * The stored rule: `{ kind: "travel", line, text, speed }`, `speed` a key of SW.ACTIVITY_SPEEDS.
 *
 * NO HOOK, as `check` and `resolve` have none. The block is a declaration: the party's road reads
 * the plan off the Item (`system.activityPlan`, ../activity.mjs `activityPlanOf`).
 *
 * ON AN ACTION'S ROW. No parse context can tell an Activity's row from a Maneuver's, so the kind
 * refuses a Talent, a Condition and a custom effect, and the build refuses a Maneuver's and an
 * Endeavor's row (assets/lib/activity_build.mjs).
 *
 * This file imports ../syntax.mjs and ../activity.mjs alone, neither of which reaches the registry.
 *
 * KEEP THIS MODULE FREE OF FOUNDRY GLOBALS AT MODULE SCOPE (the build imports it from Node).
 */

import { RuleSyntaxError } from "../syntax.mjs";
import { readTravel, travelSummary } from "../activity.mjs";

const EXAMPLE = "[TRAVEL SPEED half]";

export default {
  id: "travel",
  aliases: [],

  /**
   * @param {string} args      The block's data, after the keyword.
   * @param {object} context   The grammar's context; `form` and `itemType` are read from it.
   */
  parse(args, context = {}) {
    if (context?.form && (context.form !== "feature")) {
      throw new RuleSyntaxError(`TRAVEL is a block of its own, not an effect: \`${EXAMPLE}\``);
    }
    if (context?.itemType && (context.itemType !== "action")) {
      throw new RuleSyntaxError("TRAVEL SPEED is written on an Exploration Activity's own row: it says how fast a member travels while on that Activity");
    }
    return readTravel(args);
  },

  /** `travels at half Speed on this Activity`. */
  summary(rule) {
    return travelSummary(rule);
  },

  hooks: {}
};
