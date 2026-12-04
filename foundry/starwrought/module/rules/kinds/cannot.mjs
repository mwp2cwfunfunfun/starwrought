/**
 * The `cannot` rule kind (0.38.0; rulings 385 to 392, and since 0.45.0 rulings 488 to 490): a
 * creature that has a Condition cannot use a Defense, or cannot make a kind of movement. Mike,
 * 2026-11-19: "Grabbed currently is hard-coded to 'cannot Evade' ... I would like to make that an
 * automation grammar to prevent the use of a Defense." The word is his choice. And in his
 * Conditions sheet of December: `[EFFECT CANNOT: move]` on Grabbed, `[EFFECT CANNOT: move, step,
 * rush]` on Prone.
 *
 *   [EFFECT CANNOT: evade]                                                       Grabbed
 *   [EFFECT CANNOT: movement]                                                    Grabbed
 *   [EFFECT CANNOT: move, step, rush, leap, squeeze]                             Prone
 *
 *   CANNOT: <Defense>
 *   CANNOT: <kind of movement>[, <kind> ...]
 *
 * `<Defense>` is one of the four, by name: Evade, Guard, Endure, Awareness. One Defense to a
 * line; a second Defense is a second line. No component follows it.
 *
 * `<kind of movement>` (0.45.0) is one of the six a drag is read as, by its word: move, step,
 * crawl, rush, leap, squeeze (../move-kinds.mjs). Any number on one line, with commas. `movement`
 * is all six (Mike, 2026-12-03, of Grabbed: "No movement at all"). A Defense and a kind of
 * movement are separate lines. No component follows it.
 *
 * READ ON A CONDITION'S ROW ALONE in this version (ruling 388, as `IMMUNE: TRAIT(...)` and `COST`
 * began): the line acts for whoever HAS the Condition, a character or an adversary. Not read yet,
 * each refused by name: Reactions, acting at all, and the line on a Talent, a Maneuver or a custom
 * effect. "May use only Escape" is another word, `MUST` (./must.mjs).
 *
 * WHAT A DEFENSE LINE IS ABOUT (ruling 389): ANSWERING. The Defense cannot be the answer to an
 * attack, or to a Maneuver's check read against it. A Defense rolled for its own sake (the Wind
 * check's Endure, Initiative with Awareness, a Search) is untouched.
 *
 * WHAT A MOVEMENT LINE IS ABOUT (ruling 489): the creature's OWN movement in an encounter, a drag
 * of its token, which is refused. Forced movement is not asked.
 *
 * The stored rule, one of two shapes, told apart by the key it carries:
 *   `{ kind: "cannot", line, text, defense, name }`           a Defense (as since 0.38.0)
 *   `{ kind: "cannot", line, text, moves: [...], name }`      kinds of movement, in `MOVE_WORDS` order
 * A movement line carries no `defense`, so every reader of a Defense line passes it over.
 *
 * NO HOOK POINT, as `cost` and `ignore` have none. The readers are ../cannot.mjs's:
 * `unusableDefenses(actor)`, asked by the two Defense passes, and `forbiddenMoves(actor)`, asked by
 * the drag, the ruler, the selection and the Maneuvers tab.
 *
 * THIS FILE IMPORTS NO MODULE THAT REACHES THE REGISTRY (the lesson of 0.37.0's review): the
 * syntax, the operators, ../check.mjs, which names the four Defenses and imports the config
 * alone, and ../move-kinds.mjs, which imports one constant of the config. The self-test imports
 * this file first, in a process of its own.
 *
 * KEEP THIS MODULE FREE OF FOUNDRY GLOBALS AT MODULE SCOPE (the build imports it from Node).
 */

import { RuleSyntaxError, CONDITION_ROW } from "../syntax.mjs";
import { refuseComponents } from "../operators.mjs";
import { defenseKeyOf, defenseNames } from "../check.mjs";
import { MOVEMENT_ROWS } from "../move-kinds.mjs";

const EXAMPLE = "[EFFECT CANNOT: evade]";
const MOVE_EXAMPLE = "[EFFECT CANNOT: move, step]";
const SHAPE = "CANNOT: <Defense>";
const ONE_DEFENSE = `CANNOT names one Defense to a line: write \`${EXAMPLE}\` and a second line for a second Defense`;
/** Every kind but a Crawl, which is Prone: the example for "all but", which has no word. */
const BUT_CRAWL = "[EFFECT CANNOT: move, step, rush, leap, squeeze]";
/** A word that takes a kind back out (`all but crawl`, `movement except crawl`, `only crawl`). */
const EXCEPTING = /^(?:but|except|excepting|excluding|not|no|only|without|save|other|than)$/;
/** A near word for movement that is no kind (`all moves`, `moving`). */
const NEAR_MOVEMENT = /^(?:moves|moving|movements|motion|movment|movemnt|moveing)$/;

/**
 * The six kinds of movement a line may name, in the order they are stored and said. The same six
 * a drag is read as (`MOVEMENT_ROWS`), which the self-test holds this list to.
 */
export const MOVE_WORDS = Object.freeze(["move", "step", "crawl", "rush", "leap", "squeeze"].filter(word => MOVEMENT_ROWS.includes(word)));

/** The one word for all six. */
export const ALL_MOVEMENT = "movement";

/** The four in the order the book speaks of them, whatever order the config lists them in. */
const BOOK_ORDER = Object.freeze(["Evade", "Guard", "Endure", "Awareness"]);

/** "Evade, Guard, Endure or Awareness". */
function theFour() {
  const known = defenseNames();
  const names = [...BOOK_ORDER.filter(name => known.includes(name)), ...known.filter(name => !BOOK_ORDER.includes(name))];
  return `${names.slice(0, -1).join(", ")} or ${names.at(-1)}`;
}

/** "move, step, crawl, rush, leap, squeeze, or `movement` for all six". */
function theKinds() {
  return `${MOVE_WORDS.join(", ")}, or \`${ALL_MOVEMENT}\` for all six`;
}

const titled = word => word[0].toUpperCase() + word.slice(1);

/** "Move", "Move or Step", "Move, Step or Rush". */
export function moveNames(moves) {
  // Words only: a stored rule of a shape nobody wrote must not throw on a sheet (the review of 0.45.0).
  const names = (Array.isArray(moves) ? moves : []).filter(word => (typeof word === "string") && word).map(titled);
  if (names.length <= 1) return names.join("");
  return `${names.slice(0, -1).join(", ")} or ${names.at(-1)}`;
}

/** The words of what was written after the tag: split on commas, slashes, `&`, `+` and spaces, the joiners `or` and `and` left out. */
function wordsOf(head) {
  return String(head ?? "").split(/[\s,/&+]+/).map(word => word.trim()).filter(word => word && !/^(?:or|and)$/i.test(word));
}

export default {
  id: "cannot",
  aliases: [],

  parse(args, context = {}) {
    if (context?.form !== "effect") throw new RuleSyntaxError(`what a creature cannot use is an effect: \`${EXAMPLE}\``);
    const e = context.effect;
    if (context?.itemType !== CONDITION_ROW) {
      throw new RuleSyntaxError(`\`CANNOT:\` says what a creature cannot use and is read on a Condition's row for now (the Conditions sheet, as Grabbed's \`${EXAMPLE}\`); a Talent's or a Maneuver's own is not read yet`);
    }
    if (!e.descriptors.length) {
      throw new RuleSyntaxError(`CANNOT is written \`${SHAPE}\`, as in \`${EXAMPLE}\`, or with kinds of movement, as in \`${MOVE_EXAMPLE}\`: name the Defense (${theFour()}) or the movement (${theKinds()})`);
    }
    // WHAT WAS WRITTEN DECIDES THE MESSAGE, never the number of commas (the review of 0.38.0:
    // `move, step` was told to write a second line for a second Defense, and `evade guard` that
    // it was not read yet). The whole of what follows the tag is read word by word.
    const head = String(e.components?.[0] ?? "").replace(/^[A-Za-z]+\s*:/, "").trim();
    // A comma with nothing beside it (`CANNOT: evade, `, `CANNOT: , evade`): the effect reader
    // drops an empty descriptor for a tag that takes descriptors alone, so it is caught here, as
    // `COST`'s is (./cost.mjs). An EMPTY operand, not any comma: one inside quotes or parentheses
    // is somebody's words.
    if (/(?:^|,)\s*(?:,|$)/.test(head)) {
      throw new RuleSyntaxError(`CANNOT: a comma with nothing beside it; take the comma out, as in \`${EXAMPLE}\` or \`${MOVE_EXAMPLE}\``);
    }
    const words = wordsOf(head);
    const defenses = [...new Set(words.map(defenseKeyOf).filter(Boolean))];
    const lower = words.map(word => word.toLowerCase());
    const moves = MOVE_WORDS.filter(kind => lower.includes(kind));
    const all = lower.includes(ALL_MOVEMENT);
    // A value or a type first: the shape of a bonus line (`CANNOT: -2 situation, evade`).
    if (/^[+-]?(?:\d+|N)$/i.test(words[0] ?? "")) {
      throw new RuleSyntaxError(`CANNOT takes no value and no type, only the Defense or the movement: write \`${defenses.length === 1 ? `[EFFECT CANNOT: ${defenses[0]}]` : (moves.length || all) ? `[EFFECT CANNOT: ${all ? ALL_MOVEMENT : moves.join(", ")}]` : EXAMPLE}\``);
    }

    // KINDS OF MOVEMENT (0.45.0).
    if (moves.length || all) {
      const cell = `[EFFECT CANNOT: ${all ? ALL_MOVEMENT : moves.join(", ")}]`;
      if (defenses.length) {
        throw new RuleSyntaxError(`a Defense and a kind of movement are separate lines: write \`[EFFECT CANNOT: ${defenses[0]}]\` and \`${cell}\``);
      }
      // "all movement" is the word with a word in front of it; any other word is not a kind.
      const spare = lower.filter(word => !MOVE_WORDS.includes(word) && (word !== ALL_MOVEMENT) && !(all && /^(?:all|any|every)$/.test(word)));
      if (spare.length) {
        // "ALL BUT A CRAWL" HAS NO WORD (the review of 0.45.0). With `but`, `except`, `not` or
        // `only` among the words, "the line without it" forbade the very kind the author meant
        // to keep: `all but crawl` was offered `[EFFECT CANNOT: crawl]`. The kinds are listed
        // one by one, and the example is Prone's, said to be what it is.
        const excepting = spare.find(word => EXCEPTING.test(word));
        if (excepting) {
          throw new RuleSyntaxError(`"${excepting}" is not read: CANNOT has no word for "all but". List each kind the creature cannot make (${theKinds()}), as in \`${BUT_CRAWL}\`, which is every kind but a Crawl`);
        }
        throw new RuleSyntaxError(`"${spare[0]}" is not a kind of movement CANNOT reads: the kinds are ${theKinds()}. The line without it is \`${cell}\``);
      }
      if (all && moves.length) {
        throw new RuleSyntaxError(`\`${ALL_MOVEMENT}\` is every kind already: write \`[EFFECT CANNOT: ${ALL_MOVEMENT}]\``);
      }
      // No component at all: the line acts for whoever has the Condition, wherever it is.
      refuseComponents(e.ops, "CANNOT", []);
      const kinds = all ? [...MOVE_WORDS] : moves;
      return { moves: kinds, name: (kinds.length === MOVE_WORDS.length) ? ALL_MOVEMENT : moveNames(kinds) };
    }

    // A near word for movement and no Defense (`all moves`, `moving`, `movements`; the review of
    // 0.45.0): told the two forms, where the test below sent it to a second Defense's line.
    const near = defenses.length ? null : lower.find(word => NEAR_MOVEMENT.test(word));
    if (near) {
      throw new RuleSyntaxError(`"${near}" is not a kind of movement CANNOT reads: every kind at once is \`[EFFECT CANNOT: ${ALL_MOVEMENT}]\`, and single kinds are listed (${MOVE_WORDS.join(", ")}), as in \`${MOVE_EXAMPLE}\``);
    }

    // A DEFENSE (0.38.0).
    // Two Defenses however they are joined, or all of them at once: only where a Defense, or the
    // word itself, was written (the review of 0.45.0: `all actions` and `any` are no Defense's slip).
    if ((defenses.length > 1) || words.some(word => /^defen[cs]es?$/i.test(word))
      || (defenses.length && words.some(word => /^(?:all|any|every|both)$/i.test(word)))) throw new RuleSyntaxError(ONE_DEFENSE);
    // No component at all: the line acts for whoever has the Condition, against everything.
    refuseComponents(e.ops, "CANNOT", []);
    if (!defenses.length) {
      throw new RuleSyntaxError(`CANNOT names a Defense (${theFour()}), as in \`${EXAMPLE}\`, or kinds of movement (${theKinds()}), as in \`${MOVE_EXAMPLE}\`: "${head}" is not read yet. What else a creature cannot do (use Reactions, act at all) has no word yet; "may use only Escape" is \`[EFFECT MUST: escape]\``);
    }
    const defense = defenses[0];
    // One Defense, and words beside it (`evade 2`, `use, evade`, `evade while held`).
    if (words.length > 1) {
      throw new RuleSyntaxError(`CANNOT takes one Defense and nothing beside it: write \`[EFFECT CANNOT: ${defense}]\``);
    }
    return { defense, name: defense[0].toUpperCase() + defense.slice(1) };
  },

  /** `cannot use Evade`; `cannot Move, Step or Rush`; `cannot move at all`. */
  summary(rule) {
    if (Array.isArray(rule?.moves)) {
      const kinds = MOVE_WORDS.filter(kind => rule.moves.includes(kind));
      if (!kinds.length) return "cannot (no kind of movement is named)";
      return (kinds.length >= MOVE_WORDS.length) ? "cannot move at all (Move, Step, Crawl, Rush, Leap or Squeeze)" : `cannot ${moveNames(kinds)}`;
    }
    const named = String(rule?.name ?? rule?.defense ?? "").trim();
    return named ? `cannot use ${named}` : "cannot (nothing is named)";
  },

  hooks: {}
};
