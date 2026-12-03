/**
 * The `initiative` rule kind (0.41.0; rulings 430, 432 to 435): the Constellation an Exploration
 * Activity OFFERS for Initiative, said on the Activity's own row. Mike, 2026-12-03: "I want make
 * sure when someone is using that exploration activity, it gives them an option to roll initiative
 * with Endure."
 *
 *   [INIT OPTION Endure]      Hustle: the member may roll Endure for Initiative
 *   [INIT OPTION Stealth]     Avoid Notice
 *   [INIT OPTION relevant]    Investigate: the Constellation the member picked for the Activity
 *
 * A feature block, and an OFFER: the member's usual Constellation (Awareness, unless the
 * character's default is another) is always the other choice, asked at the roll (ruling 430).
 *
 * `INIT` IS ALSO AN EFFECT TAG, as `CHECK` is both: `[EFFECT INIT: 1 situation]` is a bonus to
 * Initiative (the `bonus` kind) and stays one. The two are told apart where `CHECK`'s two are
 * (../features.mjs `readBlock`, ../grammar.mjs, ../effects.mjs), and each written as the other is
 * told the right one.
 *
 * The stored rule: `{ kind: "initiative", line, text, relevant, constellation, name }`.
 *
 * NO HOOK. The party's road reads the plan off the Item (`system.activityPlan`), Begin the
 * encounter writes the offer onto the member's Combatant, and the Combatant and the roll read it
 * there (documents/combat.mjs).
 *
 * ON AN ACTION'S ROW, for the reason ./travel.mjs gives: the build refuses a Maneuver's and an
 * Endeavor's row.
 *
 * This file imports ../syntax.mjs, ../activity.mjs and ../check.mjs alone, none of which reaches
 * the registry.
 *
 * KEEP THIS MODULE FREE OF FOUNDRY GLOBALS AT MODULE SCOPE (the build imports it from Node).
 */

import { RuleSyntaxError } from "../syntax.mjs";
import { readInitOption, initSummary, INIT_BONUS_FORM } from "../activity.mjs";
import { isBonusShape } from "../check.mjs";

const EXAMPLE = "[INIT OPTION Endure]";

export default {
  id: "initiative",
  aliases: [],

  /**
   * @param {string} args      The block's data, after the keyword.
   * @param {object} context   The grammar's context; `form`, `itemType` and `resolve` are read.
   */
  parse(args, context = {}) {
    // A bonus to Initiative written as a block is told the effect form first, whatever the
    // carrier, as CHECK's is (the review of 0.34.0).
    if (isBonusShape(args)) throw new RuleSyntaxError(INIT_BONUS_FORM);
    if (context?.form && (context.form !== "feature")) {
      throw new RuleSyntaxError(`what an Activity offers for Initiative is a block of its own, not an effect: \`${EXAMPLE}\``);
    }
    if (context?.itemType && (context.itemType !== "action")) {
      throw new RuleSyntaxError("INIT OPTION is written on an Exploration Activity's own row: it says which Constellation a member on that Activity may roll for Initiative. A bonus to Initiative is an effect, `[EFFECT INIT: 1 situation]`");
    }
    return readInitOption(args, context);
  },

  /** `offers Endure for Initiative (the member's usual Constellation is the other choice)`. */
  summary(rule) {
    return initSummary(rule);
  },

  hooks: {}
};
