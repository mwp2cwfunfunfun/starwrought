/**
 * The `resolve` rule kind (0.40.0; rulings 407, 408, 416 to 419): a row says that the system's own
 * code runs it. Mike, 2026-12-02: "for native functions like Strike and Cast, I think I should have
 * a RESOLVE grammar ... That way it is explicit when an action uses a built-in/native automation".
 *
 *   [RESOLVE <word>]
 *
 *   [RESOLVE strike]            the Strike row: a chooser of what is in hand, then the weapon's Strike
 *   [RESOLVE gain control]      the Gain Control row
 *   [RESOLVE move]              the Move row: the drag on the map is the Move, and pays for it
 *   [RESOLVE parry]             on the Parry Talent's own row: the Parry Reaction
 *   [RESOLVE give ground]       on Evade Training, the Root that grants Give Ground
 *   [RESOLVE posture]           on a free Reaction Talent: the general Posture rule
 *
 * A feature block. A Maneuver word is read on a Maneuver's own row and a Reaction word on a
 * Talent's own row; each is refused on the other, and both everywhere else. The words and their
 * reading are ../native.mjs's, which this file only wraps.
 *
 * The stored rule: `{ kind: "resolve", line, text, what, name, family }`, `what` the word's slug.
 *
 * NO HOOK, ON PURPOSE, as `check` has none. The block is a declaration: the use reads the word off
 * the Item (`nativeOf` in ../cost.mjs, through `nativeWordOf`), and the Combat window reads a
 * Talent's (`reactionKeyOf` in helpers/answers.mjs). A kind with a `use` hook would take the whole
 * use, and one with a `card` hook would be called paid from its card.
 *
 * This file imports ../syntax.mjs and ../native.mjs alone, neither of which reaches the registry.
 *
 * KEEP THIS MODULE FREE OF FOUNDRY GLOBALS AT MODULE SCOPE (the build imports it from Node).
 */

import { RuleSyntaxError } from "../syntax.mjs";
import { MANEUVER_FAMILY, REACTION_FAMILY, POSTURE_WORD, readNativeWord, nearestNativeWord, nativeWords, writtenWord, nativeEntry } from "../native.mjs";

const EXAMPLE = "[RESOLVE strike]";

/** A family's words as a cell writes them, joined for a message. */
function listed(family) {
  return nativeWords(family).map(writtenWord).join(", ");
}

export default {
  id: "resolve",
  aliases: [],

  /**
   * @param {string} args      The block's data, after the keyword.
   * @param {object} context   The grammar's context; `form` and `itemType` are read from it.
   */
  parse(args, context = {}) {
    if (context?.form && (context.form !== "feature")) {
      throw new RuleSyntaxError(`RESOLVE is a block of its own, not an effect: \`${EXAMPLE}\``);
    }
    const type = context?.itemType ?? null;
    const family = (type === "action") ? MANEUVER_FAMILY : (type === "talent") ? REACTION_FAMILY : null;
    if (type && !family) {
      throw new RuleSyntaxError("RESOLVE is written on a Maneuver's own row, or on the row of the Talent that gives a Reaction: it says the system's own code runs that row");
    }

    const written = String(args ?? "").trim();
    if (!written) {
      throw new RuleSyntaxError(`RESOLVE names what the system's own code runs, as in \`${EXAMPLE}\`${family ? `: ${listed(family)}` : ""}`);
    }
    if (written.includes(",") || /(^|\s)(or|and)(\s|$)/i.test(written)) {
      throw new RuleSyntaxError(`RESOLVE takes one word: a row is run by one thing, as in \`${EXAMPLE}\``);
    }

    const found = readNativeWord(written);
    if (!found) {
      // The nearest word of either family, with a word on where it is written when that is not
      // this row (`pary` on a Maneuver's row is Parry, which a Talent's row carries).
      const near = nearestNativeWord(written, family ?? undefined);
      const where = !(near && family && (near.family !== family)) ? ""
        : (near.family === MANEUVER_FAMILY) ? " That is a Maneuver the system runs, written on that Maneuver's own row."
          : " That is a Reaction, written on the row of the Talent that gives it.";
      const hint = near ? `; did you mean \`[RESOLVE ${writtenWord(near)}]\`?${where}` : ".";
      const words = family
        ? `The words on ${(family === MANEUVER_FAMILY) ? "a Maneuver's" : "a Talent's"} row: ${listed(family)}`
        : `The words: ${listed(MANEUVER_FAMILY)} (on a Maneuver's row); ${listed(REACTION_FAMILY)} (on a Talent's row)`;
      throw new RuleSyntaxError(`"${written}" is not something the system runs by a word${hint} ${words}`);
    }

    if (family && (found.family !== family)) {
      const own = writtenWord(found);
      throw new RuleSyntaxError((found.family === MANEUVER_FAMILY)
        ? `"${own}" is a Maneuver the system runs, so \`[RESOLVE ${own}]\` is written on that Maneuver's own row. On a Talent's row RESOLVE names a Reaction: ${listed(REACTION_FAMILY)}`
        : `"${own}" is a Reaction, so \`[RESOLVE ${own}]\` is written on the row of the Talent that gives it. On a Maneuver's row RESOLVE names: ${listed(MANEUVER_FAMILY)}`);
    }

    return { what: found.word, name: found.name, family: found.family };
  },

  /**
   * `run by the system's own code: Strike`; `the Parry Reaction, run by the system's own code`.
   * A stored rule whose word has since left the list is read by nothing (`nativeWordOf` passes
   * it by and the row's name decides), and the line says so.
   */
  summary(rule) {
    const found = nativeEntry(rule?.what);
    const name = found?.name ?? String(rule?.name ?? rule?.what ?? "");
    if (!found) return `"${name}" is no longer a word the system runs anything by, so this block is read by nothing`;
    if ((found?.word ?? rule?.what) === POSTURE_WORD) {
      return "a Posture by the system's general rule: a free answer on the Defense this Talent is filed under, with a Zone Exposed";
    }
    if ((found?.family ?? rule?.family) === REACTION_FAMILY) return `the ${name} Reaction, run by the system's own code`;
    return `run by the system's own code: ${name}`;
  },

  hooks: {}
};
