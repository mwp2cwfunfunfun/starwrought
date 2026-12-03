/**
 * An Exploration Activity's own words (0.41.0; rulings 429 to 440). Mike, 2026-12-03, of
 * `[EFFECT INIT: OPTION endure]` on Hustle: "I want make sure when someone is using that
 * exploration activity, it gives them an option to roll initiative with Endure. is there a better
 * way to do this?"
 *
 * An Activity says three things in its Automation cell, where through 0.40.1 three columns of the
 * sheet said them (Movement Speed, Check, Initiative), and a fourth that was code:
 *
 *   [TRAVEL SPEED half]                         the Travel Speed while on the Activity (`travel`)
 *   [INIT OPTION Endure]                        a member may roll Endure for Initiative (`initiative`)
 *   [INIT OPTION relevant]                      ... or the Constellation they picked for the Activity
 *   [CHECK Endure]  [CHECK relevant]            the check it rolls on the road (`check`, ./check.mjs)
 *   [EFFECT INIT: 1 situation; FOR: allies]     a gift to the other members when the encounter
 *                                               begins (an ordinary `bonus` rule; what is new is
 *                                               who reads it: Begin the encounter, never a roll)
 *
 * THIS MODULE IS THE ONE READING. `activityPlanOf(rules, stored, storedCheck)` answers what an
 * Activity is on the road: the row's blocks first, else the fields the build stored
 * (`system.exploration`, written from the columns through 0.40.1), so the Activities built before
 * the words existed keep working. The action model derives it (data/items/action.mjs,
 * `system.activityPlan`), helpers/party.mjs returns it from `explorationOf`, and the build asks
 * the same function for what it stores (assets/lib/activity_build.mjs).
 *
 * AN OFFER, NOT AN ORDER (ruling 434). The Constellation an Activity names for Initiative is one
 * the member MAY roll; their usual one (Awareness, unless the character's default is another) is
 * always the other choice. `bestOption` says which is taken when nobody is asked (the tracker's
 * die): the higher total, and on a tie the Activity's (ruling 435).
 *
 * No kind can tell an Activity's row from a Maneuver's while it parses (both are `itemType:
 * "action"`), so the two blocks read on any action's row and the BUILD refuses them off an
 * Activity's (assets/lib/activity_build.mjs), as it does for a CHECK block on an Endeavor's.
 *
 * Pure: it imports ./syntax.mjs, ./check.mjs and the config, none of which reaches the registry
 * of kinds, so a kind's file may import it (the review of 0.37.0).
 *
 * KEEP THIS MODULE FREE OF FOUNDRY GLOBALS AT MODULE SCOPE (the build imports it from Node).
 */

import { RuleSyntaxError } from "./syntax.mjs";
import { ACTIVITY_SPEEDS, ACTIVITY_CHOICE, ORIGIN_SLUG, isLoreSlug, slugify, plainName } from "../config.mjs";
import { RELEVANT, defenseKeyOf, isBonusShape } from "./check.mjs";

const TRAVEL_EXAMPLE = "[TRAVEL SPEED half]";
const INIT_EXAMPLE = "[INIT OPTION Endure]";

/** What a bonus to Initiative is written as, said to an `[INIT ...]` that reads like one. */
export const INIT_BONUS_FORM = "a bonus to Initiative is an effect: write `[EFFECT INIT: 1 situation]`. What an Activity offers for Initiative is `[INIT OPTION Endure]`, with no colon and no number";

const titled = word => (word ? word[0].toUpperCase() + word.slice(1) : word);

/* -------------------------------------------- */
/*  TRAVEL SPEED                                */
/* -------------------------------------------- */

/** The Travel Speed words a cell may write, in the book's order: full, double, half. */
export function travelSpeedWords() {
  const known = Object.keys(ACTIVITY_SPEEDS);
  return ["full", "double", "half"].filter(word => known.includes(word)).concat(known.filter(word => !["full", "double", "half"].includes(word)));
}

const speedList = () => {
  const words = travelSpeedWords();
  return `${words.slice(0, -1).join(", ")} or ${words.at(-1)}`;
};

/**
 * A `[TRAVEL ...]` block's data, read.
 * @param {string} data  The text after the keyword.
 * @returns {{speed: string}}  A key of SW.ACTIVITY_SPEEDS.
 */
export function readTravel(data) {
  const text = String(data ?? "").trim().replace(/\.$/, "").trim();
  const shape = `TRAVEL is written \`[TRAVEL SPEED <${travelSpeedWords().join(" | ")}>]\`, as in \`${TRAVEL_EXAMPLE}\``;
  if (!text) throw new RuleSyntaxError(shape);
  const words = text.toLowerCase().split(/\s+/);
  const known = travelSpeedWords();
  if (words[0] !== "speed") {
    // `[TRAVEL half]`: the word is right and SPEED was left out.
    if ((words.length === 1) && known.includes(words[0])) {
      throw new RuleSyntaxError(`TRAVEL has SPEED after it: write \`[TRAVEL SPEED ${words[0]}]\``);
    }
    throw new RuleSyntaxError(shape);
  }
  const rest = words.slice(1);
  if (!rest.length) throw new RuleSyntaxError(shape);
  if (rest.length > 1) throw new RuleSyntaxError(`TRAVEL SPEED takes one word, ${speedList()}, as in \`${TRAVEL_EXAMPLE}\`, not "${rest.join(" ")}"`);
  const word = rest[0];
  if (!known.includes(word)) {
    const number = /^[x*]?\d|\//.test(word) ? ". A Travel Speed is a word, not a number" : "";
    throw new RuleSyntaxError(`"${word}" is not a Travel Speed: write ${speedList()}, as in \`${TRAVEL_EXAMPLE}\`${number}`);
  }
  return { speed: word };
}

/** As read: "travels at half Speed". */
export function travelSummary(rule) {
  const speed = String(rule?.speed ?? "");
  return speed ? `travels at ${speed} Speed on this Activity` : "travels at full Speed on this Activity";
}

/* -------------------------------------------- */
/*  INIT OPTION                                 */
/* -------------------------------------------- */

const INIT_SHAPE = `INIT is written \`[INIT OPTION <Constellation>]\`, as in \`${INIT_EXAMPLE}\`: the Constellation a member on this Activity may roll for Initiative, in place of their usual one; \`[INIT OPTION relevant]\` offers the one they picked for the Activity. A bonus to Initiative is an effect, \`[EFFECT INIT: 1 situation]\``;
const IS_RELEVANT = /^relevant(\s+(check|skill|constellation))?$/i;
const JOINED = /,|;|(^|\s)or(\s|$)/i;

/**
 * An `[INIT ...]` block's data, read.
 * @param {string} data       The text after the keyword.
 * @param {object} [context]  The grammar's context; `resolve` is read from it.
 * @returns {{relevant: boolean, constellation: string|null, name: string}}
 */
export function readInitOption(data, context = {}) {
  const text = String(data ?? "").trim().replace(/\.$/, "").trim();
  if (!text) throw new RuleSyntaxError(INIT_SHAPE);
  if (isBonusShape(text)) throw new RuleSyntaxError(INIT_BONUS_FORM);
  const words = text.split(/\s+/);
  if (words[0].toLowerCase() !== "option") {
    // `[INIT Endure]`: the Constellation is right and OPTION was left out. Said only when the
    // words do name one (or `relevant`), so any other slip is told the whole shape.
    if (IS_RELEVANT.test(text) || namesConstellation(text, context)) {
      throw new RuleSyntaxError(`INIT has OPTION after it: write \`[INIT OPTION ${text}]\`. The member may roll it for Initiative or keep their usual Constellation; an Activity never fixes one`);
    }
    throw new RuleSyntaxError(INIT_SHAPE);
  }
  const written = words.slice(1).join(" ");
  if (!written) throw new RuleSyntaxError(INIT_SHAPE);
  if (IS_RELEVANT.test(written)) return { relevant: true, constellation: null, name: "" };
  // One Constellation to a block. A name may hold a joining word of its own, so with a resolver
  // the names decide first; only what names nothing is told it reads as a list.
  if (JOINED.test(written) && !namesConstellation(written, context)) {
    throw new RuleSyntaxError(`INIT OPTION names one Constellation, as in \`${INIT_EXAMPLE}\`: the member's usual Constellation is always the other choice`);
  }
  const found = optionConstellation(written, context);
  return { relevant: false, constellation: found.slug, name: found.name };
}

/** Do these words name a Constellation a row could offer? Never throws. */
function namesConstellation(written, context) {
  try {
    optionConstellation(written, context);
    return true;
  } catch {
    return false;
  }
}

/** One Constellation an Activity may offer for Initiative, by the name the trees print. */
function optionConstellation(written, context) {
  const resolve = (typeof context?.resolve === "function") ? context.resolve : null;
  let slug;
  let name;
  if (resolve) {
    const found = resolve(written);
    if (found?.type === "action") {
      throw new RuleSyntaxError(`"${found.name ?? written}" is a Maneuver: INIT OPTION names the Constellation a member may roll for Initiative, as in \`${INIT_EXAMPLE}\``);
    }
    if (found?.type === "constellation") {
      if (found.group) {
        throw new RuleSyntaxError(`"${found.name ?? written}" is a group and has no rank of its own;${found.parent ? ` offer ${found.parent} instead` : " offer its parent instead"}`);
      }
      slug = String(found.slug);
      name = String(found.name ?? written);
    } else if (defenseKeyOf(written)) {
      // A resolver that knows no Defenses (a caller with the trees alone): the four are still names.
      slug = defenseKeyOf(written);
      name = titled(slug);
    } else {
      // Any Constellation with a rank of its own reads (the review of 0.41.0: the message named
      // four sorts and so read as a closed list).
      throw new RuleSyntaxError(`"${written}" names no Constellation: INIT OPTION names one Constellation by the name the trees print, most often a Skill or a Defense, or \`relevant\` for the one the member picked for the Activity`);
    }
  } else {
    slug = slugify(plainName(written));
    name = written;
    if (!slug) throw new RuleSyntaxError(`"${written}" names no Constellation`);
  }
  if (isLoreSlug(slug)) {
    throw new RuleSyntaxError("a Lore is each character's own, so no row can name one: write `[INIT OPTION relevant]`, and the member's own pick is the one offered");
  }
  if (slug === ORIGIN_SLUG) throw new RuleSyntaxError("Origin is a rank a rule may ask about, not a Constellation that is rolled: name the one the member may roll for Initiative");
  return { slug, name };
}

/** As read: "offers Endure for Initiative". */
export function initSummary(rule) {
  if (rule?.relevant) return "offers the Constellation the member picked for this Activity for Initiative (their usual one is the other choice)";
  const name = String(rule?.name || rule?.constellation || "");
  return `offers ${name} for Initiative (the member's usual Constellation is the other choice)`;
}

/* -------------------------------------------- */
/*  The gift: an INIT line on an Activity's row */
/* -------------------------------------------- */

/** Who an Activity's INIT line may name: the member, the other members, or all of them. */
export const GIFT_WHO = Object.freeze(["self", "allies", "self+allies"]);

/** Is this stored rule a bonus to Initiative (`[EFFECT INIT: ...]`)? */
export function isInitLine(rule) {
  return !!rule && !rule.error && (rule.kind === "bonus") && (rule.to?.type === "scope") && (rule.to?.slug === "initiative");
}

/**
 * Why an Activity cannot carry this INIT line as written, or null when it can. An Activity's line
 * is read once, by Begin the encounter, for the party members present: it has no roll of its own,
 * no map and no round to ask a condition of, so only the value, the type and `FOR` are read.
 * @param {object} rule  A stored `bonus` rule for which `isInitLine` holds.
 * @returns {string|null}
 */
export function giftProblem(rule) {
  // An AURA block's effect (the review of 0.41.0): its FOR is the ring, which nobody wrote, so it
  // is told about the block and not about a `FOR` or a distance it never typed.
  if (/^\s*\[\s*AURA\b/i.test(String(rule?.text ?? ""))) {
    return "an AURA block is not read on an Activity's row: an Activity has no ring, and its line goes to the party members who are there when the encounter begins, wherever they stand. Write the line by itself, as in `[EFFECT INIT: 1 situation; FOR: allies]`";
  }
  const who = rule?.for?.who ?? "self";
  if (!GIFT_WHO.includes(who)) {
    return `\`FOR: ${who}\` is not read on an Activity's row: the line goes to party members, \`FOR: allies\` (the others), \`FOR: self+allies\` (everyone) or no FOR (the member alone)`;
  }
  if ((rule?.for?.range !== null) && (rule?.for?.range !== undefined)) {
    return "a distance after FOR is not read on an Activity's row: the line goes to the party members who are there when the encounter begins, wherever they stand";
  }
  if (rule?.scale) return "`N` is a Condition's own value, and an Activity has none";
  // `when` holds a rank asked of the owner and a trait asked of the attack: each by its own name.
  const part = (Array.isArray(rule?.when) && rule.when.length) ? (rule.when.some(w => !w?.trait) ? "IF: RANK(...)" : "IFT: TRAIT(...)")
    : rule?.while ? "a count of who is near (IF: ALLIES(...))"
      : rule?.against ? "IFT:"
        : rule?.limit ? "LIMIT:"
          : rule?.claim ? "IF: CLAIM(...)"
            : rule?.marked ? "IFT: MARKED"
              : rule?.seen ? "IF: SEEN"
                : (Array.isArray(rule?.has) && rule.has.length) ? "EFFECT(...)"
                  : rule?.until ? "UNTIL:"
                    : null;
  if (part) return `${part} is not read on an Activity's row: an Activity's INIT line says its value, its type and its FOR, as in \`[EFFECT INIT: 1 situation; FOR: allies]\``;
  if (!Number.isFinite(Number(rule?.value)) || !Number(rule.value)) return "the line has no value";
  return null;
}

/**
 * What an Activity's INIT line gives, or null when the line cannot be read on an Activity.
 * @returns {{value: number, type: string, who: string}|null}
 */
export function giftOf(rule) {
  if (!isInitLine(rule) || giftProblem(rule)) return null;
  return { value: Number(rule.value), type: String(rule.type ?? "situation"), who: rule.for?.who ?? "self" };
}

/* -------------------------------------------- */
/*  The plan                                    */
/* -------------------------------------------- */

const live = rules => (Array.isArray(rules) ? rules.filter(rule => rule && (typeof rule === "object") && !rule.error) : []);

/**
 * What an Exploration Activity is on the road. The row's blocks win; where a row has none, the
 * fields the build stored are read, so an Activity built before 0.41.0 answers as it did.
 *
 * `check` and `initiative` keep the stored words: a Constellation's slug, "" for none, or
 * SW.ACTIVITY_CHOICE ("choice") for the member's own pick, which a cell writes `relevant`.
 *
 * @param {object[]} rules          The Item's `system.rules`.
 * @param {object} [stored]         `system.exploration`: `{ travel, check, initiative, effect }`.
 * @param {object} [storedCheck]    `system.check`: `{ enabled, constellation }`, the older fallback
 *                                  for the check an Activity rolls.
 * `declared.init` says the row WRITES an INIT line, whether or not it can be read as a gift (the
 * review of 0.41.0): a Scout whose line has a problem gives nothing, as its Item window says, and
 * never falls back to the +1 that a row with no line gives by its name.
 *
 * @returns {{travel: string, check: string, initiative: string,
 *   gives: Array<{value: number, type: string, who: string}>, effect: string,
 *   declared: {travel: boolean, check: boolean, initiative: boolean, gives: boolean, init: boolean}}}
 */
export function activityPlanOf(rules, stored = {}, storedCheck = {}) {
  const own = live(rules);
  const travelRule = own.find(rule => rule.kind === "travel");
  const checkRule = own.find(rule => rule.kind === "check");
  const initRule = own.find(rule => rule.kind === "initiative");
  const gives = own.map(giftOf).filter(Boolean);

  const speed = travelRule ? String(travelRule.speed ?? "") : "";
  const travel = (travelRule && Object.hasOwn(ACTIVITY_SPEEDS, speed)) ? speed : String(stored?.travel ?? "");

  let check;
  if (checkRule) {
    check = (checkRule.rolls === RELEVANT) ? ACTIVITY_CHOICE
      : (Array.isArray(checkRule.rolls) && checkRule.rolls.length) ? String(checkRule.rolls[0].slug ?? "") : "";
  } else {
    check = String(stored?.check ?? "") || ((storedCheck?.enabled && storedCheck?.constellation) ? String(storedCheck.constellation) : "");
  }

  let initiative;
  if (initRule) initiative = initRule.relevant ? ACTIVITY_CHOICE : String(initRule.constellation ?? "");
  else initiative = String(stored?.initiative ?? "");

  return {
    travel,
    check,
    initiative,
    gives,
    effect: String(stored?.effect ?? ""),
    declared: { travel: !!travelRule, check: !!checkRule, initiative: !!initRule, gives: gives.length > 0, init: own.some(isInitLine) }
  };
}

/* -------------------------------------------- */
/*  The choice                                  */
/* -------------------------------------------- */

/**
 * The option taken when nobody is asked (the tracker's die, a Shift-click): the highest total; on
 * a tie the one the Activity offered, then the earlier in the list.
 * @param {Array<{slug: string, total: number, offered?: boolean}>} options
 * @returns {object|null}  The entry, or null for an empty list.
 */
export function bestOption(options) {
  let best = null;
  for (const option of Array.isArray(options) ? options : []) {
    if (!option) continue;
    const total = Number(option.total) || 0;
    const top = best ? (Number(best.total) || 0) : -Infinity;
    if (!best || (total > top) || ((total === top) && option.offered && !best.offered)) best = option;
  }
  return best;
}

/** The options as a window lists them: the higher total first, a tie as `bestOption` breaks it. */
export function orderedOptions(options) {
  const list = (Array.isArray(options) ? options : []).filter(Boolean);
  return list
    .map((option, index) => ({ option, index }))
    .sort((a, b) => ((Number(b.option.total) || 0) - (Number(a.option.total) || 0))
      || ((b.option.offered ? 1 : 0) - (a.option.offered ? 1 : 0))
      || (a.index - b.index))
    .map(entry => entry.option);
}
