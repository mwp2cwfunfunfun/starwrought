/**
 * The feature line (0.16.0; AUTOMATION_GRAMMAR.md section 2): what owning a Talent does to the
 * character, in the shape of Fantasy Grounds' PC feature automation, blocks in square brackets:
 *
 *   [TRAIT Human][SIZE Medium][SPEED 6][VIGOR 8]
 *   [REACH 2]  [REACH +1]                         (0.30.0: Natural Reach, set or adjusted)
 *   [LANGUAGE Common, Serrovine]
 *   [Acrobatics trained][Athletics trained][Lore trained]
 *   [POINT Calling]  [POINT 2 Skill different]  [POINT Opening]
 *   [MANEUVER Steady the Line]  [TALENT Weapon Familiarity]  [CHOICE Weapon Group]
 *   [AURA 15 allies]  [VIGOR opening 12]  [SENSES Low-light vision]
 *   [VISIBLE prone or supine]                    (on a Maneuver's row: when the tab lists it)
 *   [EFFECT IMMUNE: prone; LIMIT: encounter]      (0.17.0: an effect line, in FG's own block)
 *
 * A line that begins with `[` is a feature line; it may hold any number of blocks. Each block is
 * `[KEYWORD data]`, the keyword naming the kind that reads the data (FEATURE_KEYWORDS), with two
 * exceptions in FG's own forms: `[<Constellation> trained]` is a Trained Root, read by the `grant`
 * kind, and `[EFFECT ...]` (0.17.0; Mike: "shouldn't ALL of those be enclosed in Brackets?") wraps
 * an effect line (../effects.mjs), which the grammar hands to the tag's kind; the block comes back
 * with `effect: true` and no kind of its own. Case never matters. The reader splits the blocks and
 * names the kind; each kind reads its own data (its `parse` with `context.form === "feature"` and
 * `context.block`). A block ends at the first `]` outside parentheses (0.18.1): a `CLAIM(...)`
 * text may say "[per the GM's table]" without ending the block early, since a condition's
 * parentheses are the one place prose lives inside a block.
 *
 * KEEP THIS MODULE FREE OF FOUNDRY GLOBALS AT MODULE SCOPE (the build imports it from Node).
 */

import { RuleSyntaxError } from "./syntax.mjs";
import { EFFECT_TAGS, COMPONENTS, componentAsBlock } from "./effects.mjs";
import { isBonusShape } from "./check.mjs";
import { travelSpeedWords } from "./activity.mjs";
import { noColon } from "./limit.mjs";

/** The keywords a block may begin with, each to the kind that reads it. */
export const FEATURE_KEYWORDS = Object.freeze({
  trait: "trait",
  size: "size",
  speed: "speed",
  // 0.30.0: Natural Reach in feet, an Ancestry's own (Mike: "a [REACH N] Automation Grammar, where
  // N is the natural reach for the ancestry"), or an adjustment to it.
  reach: "reach",
  vigor: "vigor",
  senses: "sense", sense: "sense",
  language: "language", languages: "language",
  point: "grant", points: "grant",
  maneuver: "maneuver",
  talent: "talent",
  choice: "choice",
  // 0.44.0: how often a Maneuver may be used, on the Maneuver's own row (`[LIMIT 1 round]`).
  // `LIMIT:` with a colon stays the component it was, after an effect tag and a semicolon.
  limit: "limit",
  aura: "aura",
  // 0.41.0: an Exploration Activity's own words, on the Activity's row: its Travel Speed
  // (`[TRAVEL SPEED half]`) and the Constellation it offers for Initiative (`[INIT OPTION
  // Endure]`). `INIT:` with a colon stays the tag of a bonus to Initiative, inside an EFFECT block.
  travel: "travel",
  init: "initiative",
  // 0.28.0, under its present word since 0.40.0: when the Maneuvers tab lists a Maneuver, on
  // the Maneuver's own row.
  visible: "visible",
  // 0.34.0: the check a Maneuver rolls, on the Maneuver's own row. `CHECK:` with a colon stays the
  // tag of a bonus to checks, inside an EFFECT block.
  check: "check",
  // 0.40.0: the row is run by the system's own code, by the word named: on a Maneuver's own row
  // (`[RESOLVE strike]`) or on the row of the Talent that gives a Reaction (`[RESOLVE parry]`).
  resolve: "resolve"
});

/** The block that wraps an effect line (0.17.0). */
export const EFFECT_KEYWORD = "effect";

/** The keywords as the document lists them, one per kind, for messages. */
export const FEATURE_KEYWORD_LIST = Object.freeze(["TRAIT", "SIZE", "SPEED", "REACH", "VIGOR", "SENSES", "LANGUAGE", "POINT", "MANEUVER", "TALENT", "CHOICE", "LIMIT", "AURA", "TRAVEL", "INIT", "VISIBLE", "CHECK", "RESOLVE", "EFFECT"]);

/** The keywords that are effect tags too (0.34.0 `check`, 0.41.0 `init`): a block, and a bonus's tag. */
export const KEYWORD_AND_TAG = Object.freeze(["check", "init"]);

/** Is this trimmed line a feature line? */
export function isFeatureLine(line) {
  return String(line ?? "").trim().startsWith("[");
}

/**
 * Split a feature line into its blocks.
 * @param {string} text  The trimmed line.
 * @returns {Array<{keyword: string, kind: string, data: string, text: string, trained?: string}>}
 */
export function readFeatureLine(text) {
  const line = String(text ?? "").trim();
  const blocks = [];
  let i = 0;
  while (i < line.length) {
    const ch = line[i];
    if (/\s/.test(ch)) { i += 1; continue; }
    if (ch !== "[") throw new RuleSyntaxError(`"${line.slice(i, i + 20)}": a feature line is blocks in square brackets, as in \`[TRAIT Human][SPEED 6]\``);
    const close = closingBracket(line, i);
    if (close < 0) throw new RuleSyntaxError("a [ has no closing ]");
    const inner = line.slice(i + 1, close).trim();
    if (!inner) throw new RuleSyntaxError("an empty [] names nothing");
    // A block inside a block (`[EFFECT APPLY: wrong-footed [actor]]`; the review of 0.45.0): the
    // first `]` closed the outer one, and all that was said was that the stray `]` is no block.
    const nested = nestedBracket(inner);
    if (nested >= 0) {
      throw new RuleSyntaxError(`square brackets do not nest: "${inner.slice(nested)}]" stands inside another block. A block is \`[KEYWORD data]\` or \`[EFFECT <tag>: ...]\`, with no brackets inside it`);
    }
    blocks.push(readBlock(inner));
    i = close + 1;
  }
  if (!blocks.length) throw new RuleSyntaxError("a feature line is blocks in square brackets, as in `[TRAIT Human][SPEED 6]`");
  return blocks;
}

/**
 * The index of the `]` that closes the block opened at `open`, skipping any `]` inside
 * parentheses (a `CLAIM(...)` text, a `RANK(...)`); -1 when none closes it.
 * @param {string} line
 * @param {number} open  The index of the `[`.
 * @returns {number}
 */
function closingBracket(line, open) {
  let depth = 0;
  for (let i = open + 1; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === "(") depth += 1;
    else if ((ch === ")") && (depth > 0)) depth -= 1;
    else if ((ch === "]") && (depth === 0)) return i;
  }
  return -1;
}

/** The index of a `[` inside a block's inside and outside parentheses; -1 when there is none. */
function nestedBracket(inner) {
  let depth = 0;
  for (let i = 0; i < inner.length; i += 1) {
    const ch = inner[i];
    if (ch === "(") depth += 1;
    else if ((ch === ")") && (depth > 0)) depth -= 1;
    else if ((ch === "[") && (depth === 0)) return i;
  }
  return -1;
}

/**
 * AN EFFECT WRITTEN AS A BLOCK OF ITS OWN (`[MUST: escape]`, `[SKILL 1 situation]`): the error
 * carries the line it would be with its EFFECT and its colon, so the grammar can read that
 * line on this carrier before the author is told to write it (./grammar.mjs, `offer`; the
 * reviews of 0.41.0 and 0.45.0: a message says "write ..." only of a line that reads). Read
 * alone, the error says what it always said.
 * @param {string} lead        What is wrong, with no colon after it.
 * @param {string} effectText  The effect line, as it would stand inside `[EFFECT ...]`.
 * @param {string} [tail]      More to say after the line, when it reads.
 * @returns {RuleSyntaxError}
 */
function effectSlip(lead, effectText, tail = "") {
  const cell = `\`[EFFECT ${effectText}]\``;
  const error = new RuleSyntaxError(`${lead}: write ${cell}${tail}`);
  error.offer = { lead, cell, effect: effectText, tail };
  return error;
}

/**
 * What to write for an offer whose colon strayed (`[INIT: OPTION Endure]`): the words typed, or the
 * shape when OPTION stands alone, so the block offered is never one that does not read.
 */
const offerWrite = after => (/^option\s+\S/i.test(after)
  ? `write \`[INIT ${after}]\``
  : "write `[INIT OPTION <Constellation>]`, as in `[INIT OPTION Endure]`");

/** One block's inside: `KEYWORD data`, `<Constellation> trained`, or `EFFECT <effect line>`. */
function readBlock(inner) {
  const text = `[${inner}]`;
  const words = inner.split(/\s+/);
  const keyword = words[0].toLowerCase();
  if (keyword === EFFECT_KEYWORD) {
    const data = inner.slice(words[0].length).trim();
    if (!data) throw new RuleSyntaxError("EFFECT is written `[EFFECT <tag>: ...]`, as in `[EFFECT IMMUNE: prone; LIMIT: encounter]`");
    return { keyword, kind: null, effect: true, data, text };
  }
  // INIT is a block (`[INIT OPTION Endure]`, 0.41.0) and the tag of a bonus to Initiative. A bonus
  // that lost its EFFECT and its colon (`[INIT 1 situation]`) is told the EFFECT block here, before
  // the keyword is looked up, so it is told the same thing on every row, a Condition's among them.
  if (keyword === "init") {
    const rest = inner.slice(words[0].length).trim();
    // `[INIT :OPTION Endure]` (the review of 0.41.0): the offer with a stray colon, which the bonus
    // test below would send to the EFFECT form and back.
    const offer = rest.match(/^:\s*(option(?:\s[\s\S]*)?)$/i);
    if (offer) throw new RuleSyntaxError(`what an Activity offers for Initiative has no colon: ${offerWrite(offer[1].trim())}`);
    if (isBonusShape(rest)) {
      throw effectSlip(`"${words[0]}" is an effect tag, and an effect goes in an EFFECT block with a colon after the tag`, `INIT: ${rest.replace(/^:\s*/, "")}`);
    }
  }
  if (Object.hasOwn(FEATURE_KEYWORDS, keyword)) {
    return { keyword, kind: FEATURE_KEYWORDS[keyword], data: inner.slice(words[0].length).trim(), text };
  }
  // FG's own form for a proficiency: `[Athletics trained]`. The rank word is last; the name is
  // the rest. Only `trained` reads: the book's Roots are Trained, and nothing grants a higher rank.
  const last = words.at(-1).toLowerCase();
  if ((words.length >= 2) && ["trained", "expert", "master", "legendary"].includes(last)) {
    if (last !== "trained") throw new RuleSyntaxError(`[${inner}]: a Root is Trained; nothing grants ${titled(last)} at creation`);
    return { keyword: "trained", kind: "grant", data: inner.slice(0, inner.length - words.at(-1).length).trim(), text, trained: true };
  }
  // An effect TAG with its colon (`[CHECK: 1 condition, aid]`, `[IMMUNE: prone]`) is an effect line
  // that lost its EFFECT (0.34.0). `CHECK` is told both forms, since the word alone is now a block.
  // Only a word that IS a tag is told so: `[EFFECT: ...]`, `[TRAIT: Human]` and `[NOTE: ...]` are
  // not effect lines, and a word that is also a feature keyword (`[SPEED: 6]`) is as likely the
  // feature with a stray colon, so those keep the message below (the review of 0.34.0).
  const tag = keyword.endsWith(":") ? keyword.slice(0, -1) : "";
  // A keyword that is a tag too with a BONUS after its colon (`[SPEED: -N condition]`; the review
  // of 0.49.0) is the effect line, not the feature: `[SPEED: 6]` is still told the keyword's own.
  if (tag && Object.hasOwn(EFFECT_TAGS, tag) && (KEYWORD_AND_TAG.includes(tag) || !Object.hasOwn(FEATURE_KEYWORDS, tag) || isBonusShape(inner.slice(words[0].length)))) {
    // `[INIT: OPTION Endure]` (0.41.0): the offer with a stray colon. Told its own block at once,
    // where the EFFECT form would only have been sent back here.
    const after = inner.slice(words[0].length).trim();
    if ((tag === "init") && /^option(\s|$)/i.test(after)) {
      throw new RuleSyntaxError(`what an Activity offers for Initiative has no colon: ${offerWrite(after)}`);
    }
    const also = (tag === "check") ? "; the check a Maneuver rolls has no colon, as in `[CHECK Athletics vs Guard]`"
      : (tag === "init") ? "; what an Activity offers for Initiative has no colon, as in `[INIT OPTION Endure]`" : "";
    throw effectSlip(`"${words[0]}" begins an effect line, and an effect goes in an EFFECT block`, inner, also);
  }
  // `[TRAVEL: SPEED half]` (the review of 0.41.0): the keyword with a stray colon. Told the block
  // in the words typed when they are a Travel Speed's, else in the words the block reads.
  if (tag === "travel") {
    const after = inner.slice(words[0].length).trim();
    const word = after.match(/^speed\s+(\S+)$/i)?.[1]?.toLowerCase();
    const speeds = travelSpeedWords();
    throw new RuleSyntaxError(speeds.includes(word)
      ? `TRAVEL has no colon: write \`[TRAVEL SPEED ${word}]\``
      : `TRAVEL has no colon: write ${speeds.map(s => `\`[TRAVEL SPEED ${s}]\``).join(", ").replace(/, ([^,]*)$/, " or $1")}`);
  }
  // `[LIMIT: round]` (0.44.0; Mike's own Pass cell): LIMIT is a block AND a component, and the
  // colon is the component's. A line that is nothing but the limit means the row's own, so it is
  // told the block, in the words typed when they read.
  if (tag === "limit") throw new RuleSyntaxError(noColon(inner.slice(words[0].length).trim()));
  // `[LIMIT:round]`, the colon with no space after it (the review of 0.44.0): the same slip.
  if (/^limit:./i.test(words[0])) throw new RuleSyntaxError(noColon(inner.slice(inner.indexOf(":") + 1).trim()));
  // `[RESOLVE: dying]`, `[RESOLVE:dying]` (0.49.0): the keyword with a stray colon. The block it
  // would be rides on the error (`block`), and the grammar reads it on this carrier before the
  // author is told to write it, so a word that is not this row's is never offered.
  if ((tag === "resolve") || /^resolve:./i.test(words[0])) {
    const after = inner.slice(inner.indexOf(":") + 1).trim();
    const lead = "RESOLVE has no colon";
    const error = new RuleSyntaxError(after ? `${lead}: write \`[RESOLVE ${after}]\`` : `${lead}: it names what the system's own code runs, as in \`[RESOLVE strike]\``);
    // With nothing after the colon the EMPTY block rides (the review of 0.49.0): the grammar asks
    // it of this carrier, whose refusal says which words read here.
    error.block = { lead, cell: after ? `[RESOLVE ${after}]` : "[RESOLVE]" };
    throw error;
  }
  // The same word with no colon (`[SKILL 1 situation]`, `[IMMUNE prone]`; the review of 0.36.0):
  // an effect tag that is no feature keyword is told the EFFECT block and its colon, where the
  // keywords message below sent the red-cell tool looking for a kind that does not exist.
  if (!tag && Object.hasOwn(EFFECT_TAGS, keyword) && !Object.hasOwn(FEATURE_KEYWORDS, keyword)) {
    const rest = inner.slice(words[0].length).trim();
    const lead = `"${words[0]}" is an effect tag, and an effect goes in an EFFECT block with a colon after the tag`;
    // The tag alone (`[MUST]`; the review of 0.45.0) is shown the shape, never `[EFFECT MUST: ]`.
    if (!rest) throw new RuleSyntaxError(`${lead}, as in \`[EFFECT ${words[0].toUpperCase()}: ...]\``);
    throw effectSlip(lead, `${words[0].toUpperCase()}: ${rest}`);
  }
  // A COMPONENT written as a block of its own (`[UNTIL each round -1]`, the review of 0.39.0).
  const component = (tag || keyword).toUpperCase();
  if (COMPONENTS.includes(component) && !Object.hasOwn(FEATURE_KEYWORDS, component.toLowerCase())) throw new RuleSyntaxError(componentAsBlock(component));
  throw new RuleSyntaxError(`"${words[0]}" is not a feature keyword: write ${FEATURE_KEYWORD_LIST.join(", ")}, or \`[<Constellation> trained]\`; an effect goes in \`[EFFECT <tag>: ...]\``);
}

function titled(word) {
  return word ? word[0].toUpperCase() + word.slice(1) : word;
}
