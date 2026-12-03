/**
 * The `visible` rule kind (0.28.0, rulings 281 to 289; under this word since 0.40.0, ruling 409):
 * when the Maneuvers tab lists a Maneuver, written where the system can check it. Mike,
 * 2026-11-15, of the Maneuvers tab: "I would like to only show Maneuvers that the system detects
 * are applicable ... if you are not Prone or Supine, you cannot Stand", and by question: the
 * conditions are written "In your sheets". And on 2026-12-02, of the word the block had worn
 * until then: this one, "since that is what it really is doing, anyway". The block decides what
 * is LISTED and never what may be done.
 *
 *   [VISIBLE <condition> or <condition> ...]
 *
 *   [VISIBLE prone or supine]                                     Stand, Kip Up
 *   [VISIBLE free hand or weapon grapple][VISIBLE creature in reach]  Grapple
 *   [VISIBLE grabbed or restrained]                               Escape
 *   [VISIBLE not prone]                                           Drop Prone
 *
 * A feature block, on a Maneuver's own row and nowhere else (a Maneuver a Talent grants is a copy
 * of its row, so it carries the block too). Every block on the row must hold; inside one, `or`
 * gives alternatives and `not` turns a word round. The words, their reading and the three answers
 * (true, false, cannot tell) are ../visible.mjs's, which this file only wraps.
 *
 * The stored rule: `{ kind: "visible", line, text, any: [{ test, not?, ... }] }`.
 *
 * NO HOOK. Nothing here is asked at a roll and nothing is ever refused: the block decides whether
 * the Maneuvers tab LISTS the row (module/apps/actor-sheet.mjs, through `maneuverStatus`), and a
 * player who shows every Maneuver may still use one that does not apply. The Maneuvers the system
 * itself runs carry their conditions in code (the `visible` words of each entry of `RESOLVERS`,
 * documents/maneuvers.mjs), and a block in the cell replaces those.
 *
 * KEEP THIS MODULE FREE OF FOUNDRY GLOBALS AT MODULE SCOPE (the build imports it from Node).
 */

import { RuleSyntaxError } from "../syntax.mjs";
import { readVisible, visibleWords } from "../visible.mjs";

const EXAMPLE = "[VISIBLE prone or supine]";

export default {
  id: "visible",
  aliases: [],

  /**
   * @param {string} args      The block's data, after the keyword.
   * @param {object} context   The grammar's context; `form` and `itemType` are read from it.
   */
  parse(args, context = {}) {
    if (context?.form && (context.form !== "feature")) {
      throw new RuleSyntaxError(`VISIBLE is a block of its own, not an effect: \`${EXAMPLE}\``);
    }
    if (context?.itemType && (context.itemType !== "action")) {
      throw new RuleSyntaxError("VISIBLE is written on the Maneuver's own row: it says when the Maneuvers tab lists that Maneuver");
    }
    return readVisible(args);
  },

  /** `listed while: Prone or Supine`; `listed while: a foe in reach`. */
  summary(rule) {
    return `listed while: ${visibleWords(rule)}`;
  },

  hooks: {}
};
