/**
 * The `limit` rule kind (0.44.0; rulings 470 to 487): how often a Maneuver may be used, written on
 * the Maneuver's own row. Mike, 2026-12-03: "What automation grammar should we use to specify how
 * often maneuvers can be used?", and of what a limit does: "don't refuse... just notify".
 *
 *   [LIMIT <n> <window>]              opportunity, round, encounter or day
 *   [LIMIT <n> <window> per target]   counted for each creature targeted
 *
 *   [LIMIT 1 round]                   Kip Up, Tumbling Retreat
 *   [LIMIT 1 encounter]               Battle Cry
 *   [LIMIT 1 encounter per target]    Talk Them Down
 *
 * A feature block, on a Maneuver's own row and nowhere else (a Maneuver a Talent grants is a copy
 * of its row, so it carries the block too). The words, the records and their sweep are ../limit.mjs's,
 * which this file only wraps. `LIMIT:` with a colon, after an effect tag and a semicolon, is the
 * COMPONENT it always was: how often that one line counts.
 *
 * The stored rule: `{ kind: "limit", line, text, n, per, target }`.
 *
 * NO HOOK, and nothing is ever refused. The use counts itself where it becomes final
 * (documents/actor/limits.mjs, `countUse`), the Maneuvers tab leaves a used-up row out
 * (../visible.mjs, `maneuverStatus`), and a use past the limit goes ahead and is said.
 *
 * KEEP THIS MODULE FREE OF FOUNDRY GLOBALS AT MODULE SCOPE (the build imports it from Node).
 */

import { RuleSyntaxError } from "../syntax.mjs";
import { readLimit, limitWords } from "../limit.mjs";

const EXAMPLE = "[LIMIT 1 round]";

export default {
  id: "limit",
  aliases: [],

  /**
   * @param {string} args      The block's data, after the keyword.
   * @param {object} context   The grammar's context; `form` and `itemType` are read from it.
   */
  parse(args, context = {}) {
    if (context?.form && (context.form !== "feature")) {
      throw new RuleSyntaxError(`how often a Maneuver's own row may be used is a block of its own, not an effect: \`${EXAMPLE}\``);
    }
    if (context?.itemType && (context.itemType !== "action")) {
      throw new RuleSyntaxError("a LIMIT block is written on a Maneuver's own row: it says how often that Maneuver may be used. After an effect and a semicolon, `LIMIT: round` limits that one line");
    }
    return readLimit(args);
  },

  /** `may be used once a round`; `may be used once an encounter for each target`. */
  summary(rule) {
    return `may be used ${limitWords(rule)}`;
  },

  hooks: {}
};
