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
 *   [RESOLVE dying]             on the Dying row of the Conditions sheet (0.49.0)
 *
 * A feature block. A Maneuver word is read on a Maneuver's own row and a Reaction word on a
 * Talent's own row; each is refused on the other, and both everywhere else. The words and their
 * reading are ../native.mjs's, which this file only wraps.
 *
 * ON A CONDITION'S ROW (0.49.0; rulings 561 and 562). Mike, 2026-12-04, deleting the Conditions
 * sheet's System column: "since we have [RESOLVE] grammar for this now", and by question: "Also
 * the partly coded" and "No, a marker only". The block is read on the row of a Condition the
 * system's own code runs, and its word must be THAT ROW'S OWN CONDITION (`conditionWordOf` of the
 * row's name): `[RESOLVE dying]` on Dying's row and nowhere else. It runs nothing and stops
 * nothing: the system knows its Conditions by id, whatever a cell says. Every refusal there ends
 * by saying the one block that reads on that row, or that the row takes none.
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

import { RuleSyntaxError, CONDITION_ROW } from "../syntax.mjs";
import { MANEUVER_FAMILY, REACTION_FAMILY, CONDITION_FAMILY, POSTURE_WORD, readNativeWord, nearestNativeWord, nativeWords, writtenWord, nativeEntry, conditionWordOf } from "../native.mjs";

const EXAMPLE = "[RESOLVE strike]";

/** A family's words as a cell writes them, joined for a message. */
function listed(family) {
  return nativeWords(family).map(writtenWord).join(", ");
}

/** What a word of each family is, and where it is written: said of a word met on another row. */
const WORD_IS = Object.freeze({
  [MANEUVER_FAMILY]: "a Maneuver the system runs",
  [REACTION_FAMILY]: "a Reaction",
  [CONDITION_FAMILY]: "a Condition the system runs"
});
const WRITTEN_ON = Object.freeze({
  [MANEUVER_FAMILY]: "on that Maneuver's own row",
  [REACTION_FAMILY]: "on the row of the Talent that gives it",
  [CONDITION_FAMILY]: "on that Condition's own row of the Conditions sheet"
});

/** What RESOLVE names on an Item's row, for the end of a refusal there. */
function namesOn(family) {
  return (family === MANEUVER_FAMILY) ? `On a Maneuver's row RESOLVE names: ${listed(MANEUVER_FAMILY)}`
    : `On a Talent's row RESOLVE names a Reaction: ${listed(REACTION_FAMILY)}`;
}

/**
 * The block on a CONDITION'S ROW (0.49.0): the word must be the row's own Condition. Every
 * refusal ends with `here`, the one thing that reads on this row: its own block, or, for a
 * Condition the system's code runs nothing for, that the row takes none. With no row named (a
 * bare parse) any Condition's word reads, as either Item family reads with no carrier named.
 * @param {string} written  The block's word, as typed.
 * @param {object} context  The grammar's context: `itemName` is the row's name.
 */
function onConditionRow(written, context) {
  const row = String(context?.itemName ?? "").trim();
  const own = row ? conditionWordOf(row) : null;
  const here = !row ? `The Conditions that take the block: ${listed(CONDITION_FAMILY)}`
    : own ? `On this row the block is \`[RESOLVE ${writtenWord(own)}]\``
      : `The system's own code runs nothing for ${row} that its row does not say, so this row takes no RESOLVE block`;
  if (!written) {
    throw new RuleSyntaxError(`RESOLVE names the Condition the system's own code runs. ${here}`);
  }
  if (written.includes(",") || /(^|\s)(or|and)(\s|$)/i.test(written)) {
    throw new RuleSyntaxError(`RESOLVE takes one word: a row is run by one thing. ${here}`);
  }
  const found = readNativeWord(written);
  if (!found) {
    throw new RuleSyntaxError(`"${written}" is not something the system runs by a word. ${here}`);
  }
  if (found.family !== CONDITION_FAMILY) {
    throw new RuleSyntaxError(`"${writtenWord(found)}" is ${WORD_IS[found.family]}, so \`[RESOLVE ${writtenWord(found)}]\` is written ${WRITTEN_ON[found.family]}. ${here}`);
  }
  if (row && (found.word !== own?.word)) {
    throw new RuleSyntaxError(`\`[RESOLVE ${writtenWord(found)}]\` is written on the ${found.name} row: on a Condition's row the block names that row's own Condition and nothing else. ${here}`);
  }
  return { what: found.word, name: found.name, family: found.family };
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
    const family = (type === "action") ? MANEUVER_FAMILY : (type === "talent") ? REACTION_FAMILY : (type === CONDITION_ROW) ? CONDITION_FAMILY : null;
    if (type && !family) {
      throw new RuleSyntaxError("RESOLVE is written on a Maneuver's own row, on the row of the Talent that gives a Reaction, or on the row of a Condition the system runs: it says the system's own code runs that row");
    }

    const written = String(args ?? "").trim();
    // A Condition's row (0.49.0): the word is the row's own Condition, a marker and nothing more.
    if (family === CONDITION_FAMILY) return onConditionRow(written, context);
    // The example is a block that reads on THIS row (the review of 0.49.0: a Talent's row was
    // shown `[RESOLVE strike]`, a Maneuver's word).
    const example = (family === REACTION_FAMILY) ? "[RESOLVE parry]" : EXAMPLE;
    if (!written) {
      throw new RuleSyntaxError(`RESOLVE names what the system's own code runs, as in \`${example}\`${family ? `: ${listed(family)}` : ""}`);
    }
    if (written.includes(",") || /(^|\s)(or|and)(\s|$)/i.test(written)) {
      throw new RuleSyntaxError(`RESOLVE takes one word: a row is run by one thing, as in \`${example}\``);
    }

    const found = readNativeWord(written);
    if (!found) {
      // The nearest word of ANY family, with a word on where it is written when that is not this
      // row (`pary` on a Maneuver's row is Parry, which a Talent's row carries; `dyin` is Dying,
      // which the Conditions sheet carries).
      const near = nearestNativeWord(written, family ?? undefined);
      const where = !(near && family && (near.family !== family)) ? ""
        : ` That is ${WORD_IS[near.family]}, written ${WRITTEN_ON[near.family]}.`;
      const hint = near ? `; did you mean \`[RESOLVE ${writtenWord(near)}]\`?${where}` : ".";
      const words = family
        ? `The words on ${(family === MANEUVER_FAMILY) ? "a Maneuver's" : "a Talent's"} row: ${listed(family)}`
        : `The words: ${listed(MANEUVER_FAMILY)} (on a Maneuver's row); ${listed(REACTION_FAMILY)} (on a Talent's row); ${listed(CONDITION_FAMILY)} (on a Condition's row)`;
      throw new RuleSyntaxError(`"${written}" is not something the system runs by a word${hint} ${words}`);
    }

    if (family && (found.family !== family)) {
      const own = writtenWord(found);
      // A Condition's word on an Item's row (0.49.0) is most often a slip for a word of that row's
      // own (`hidden` on Hide's row), which is offered only when it is one of them.
      const meant = (found.family === CONDITION_FAMILY) ? nearestNativeWord(written, family, { only: family }) : null;
      throw new RuleSyntaxError(`"${own}" is ${WORD_IS[found.family]}, so \`[RESOLVE ${own}]\` is written ${WRITTEN_ON[found.family]}`
        + `${meant ? `; did you mean \`[RESOLVE ${writtenWord(meant)}]\`?` : "."} ${namesOn(family)}`);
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
    // A Condition (0.49.0): what the code does for it, and whether the row's lines stand beside it.
    if (found.family === CONDITION_FAMILY) {
      return found.alone ? `${name} is the system's own: ${found.does}` : `beside the row's lines, the system's own code: ${found.does}`;
    }
    return `run by the system's own code: ${name}`;
  },

  hooks: {}
};
