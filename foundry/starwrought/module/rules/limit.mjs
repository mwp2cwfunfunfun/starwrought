/**
 * STARWROUGHT: how often a Maneuver may be used (0.44.0; rulings 470 to 487).
 *
 * Mike, 2026-12-03, of a Pass cell that read `[LIMIT: round]`: "What automation grammar should we
 * use to specify how often maneuvers can be used? Or, keeping in line with our "don't refuse...
 * just notify" philosophy, maybe we should have it under visible". And by question: Opportunity is
 * "the next opportunity of the actor"; round is "Not again until that fighter's Opportunity comes
 * round in the next round, counted from the use, the way durations are counted"; encounter is "Not
 * for the rest of this combat"; per target and day are read too; Move Together and Pay It Forward
 * "Say it and go on".
 *
 *   [LIMIT 1 round]                  once, and free again a round after the use
 *   [LIMIT 2 encounter]              twice in a Combat
 *   [LIMIT 1 opportunity]            once, and free again at the actor's next Opportunity
 *   [LIMIT 1 day]                    once until a night's rest, in an encounter or out of one
 *   [LIMIT 1 encounter per target]   once for each creature targeted
 *
 * A block of its own on a Maneuver's own row (./kinds/limit.mjs wraps this file). `LIMIT:` after an
 * effect tag is still the COMPONENT it always was: how often that one LINE counts.
 *
 * NOTHING IS EVER REFUSED (ruling 471). A row that is used up leaves the Maneuvers tab (./visible.mjs,
 * `maneuverStatus`); used anyway, the use goes ahead and the table is told
 * (documents/actor/limits.mjs, `countUse`).
 *
 * THE RECORD. A use is one record on the actor, `flags.starwrought.uses.<slug>.<id>`:
 *
 *   { per, combat, anchor, init, since, target, opened }
 *
 * `per` is the window that stood when the use was made (ruling 482), so the sweep needs no Item.
 * `combat`, `anchor`, `init` and `since` are the clock's stamp (./clock.mjs), so a round is counted
 * from the use and never to the round's start or end. `target` is the creature targeted, for a
 * limit counted for each target. `opened` is the Combat's server stamp as the writer saw it, so
 * the late sweep of the Opportunity a use was made in passes it over (./given.mjs, `openedSince`).
 * The records are an OBJECT keyed by an id: one client adds a key while another deletes one, and
 * neither overwrites the other.
 *
 * Pure: no Foundry global. The self-test drives it from Node.
 */

import { RuleSyntaxError, CONDITION_ROW } from "./syntax.mjs";
import { roundsPassed, stampOf } from "./clock.mjs";
import { LIMIT_PROPERTY, LIMIT_VALUES, propertyKey, openedSince } from "./given.mjs";
import { flagKey, slugify, plainName } from "../config/names.mjs";

/** The windows a row's limit is counted in. */
export const LIMIT_WINDOWS = Object.freeze(["opportunity", "round", "encounter", "day"]);

/** The windows that are counted only in an encounter (ruling 479). */
export const FIGHT_WINDOWS = Object.freeze(["opportunity", "round", "encounter"]);

/** The flag the use records are kept under, on the actor. */
export const USES_FLAG = "uses";

/** The highest number a limit reads. */
export const LIMIT_MAX = 99;

/**
 * The Maneuvers the system runs itself whose uses are counted (ruling 477): Pass, from every door
 * of it. A limit on any other row the system runs is not counted yet, and the build says so.
 */
export const COUNTED_NATIVES = Object.freeze(["pass"]);

const EXAMPLE = "[LIMIT 1 round]";
const SHAPE = "a number, then opportunity, round, encounter or day, then `per target` when each creature is counted apart";

const NUMBER_WORDS = Object.freeze({ once: 1, one: 1, twice: 2, two: 2, thrice: 3, three: 3 });
const WINDOW_WORDS = Object.freeze({
  opportunity: "opportunity", opportunities: "opportunity",
  round: "round", rounds: "round",
  encounter: "encounter", encounters: "encounter",
  day: "day", days: "day"
});
/** Words a cell is likely to try, each told what reads. */
const NEAR_WINDOWS = Object.freeze({
  turn: "opportunity", turns: "opportunity",
  combat: "encounter", combats: "encounter", fight: "encounter", battle: "encounter",
  rest: "day", night: "day"
});
const FILLER = Object.freeze(["per", "a", "an", "each", "every", "in", "time", "times"]);
const TARGET_TAIL = /(?:^|\s)\(?\s*(?:per|for each|each|for every|every)\s+(?:target|creature)s?\s*\)?$/i;
const COMMA_BEFORE_TARGET = /\s*,\s*(?=\(?\s*(?:per|for each|each|for every|every)\s+(?:target|creature)s?\s*\)?$)/i;

/** A limit as a cell writes it: `[LIMIT 1 encounter per target]`. */
export function limitCell(limit) {
  return `[LIMIT ${limit?.n ?? 1} ${limit?.per ?? "round"}${limit?.target ? " per target" : ""}]`;
}

/**
 * Read a LIMIT block's data: `1 round`, `2 encounter`, `1 encounter per target`, and the looser
 * forms a sheet's Frequency cell suggests (`round`, `once per round`, `twice a day`).
 * @param {string} args  The block's data, after the keyword.
 * @returns {{n: number, per: string, target: boolean}}
 */
export function readLimit(args) {
  // One trailing period is tolerated, as in every block of a Maneuver's row (the review of 0.44.0).
  let text = String(args ?? "").trim().replace(/\.$/, "").trim();
  if (!text) throw new RuleSyntaxError(`LIMIT says how often the row may be used, as in \`${EXAMPLE}\`: ${SHAPE}`);
  if (text.startsWith(":")) throw new RuleSyntaxError(noColon(text.slice(1)));
  // The block is the limit and nothing else: no component follows it (the review of 0.44.0, which
  // found `[LIMIT 1 round; IF: ...]` told "one limit").
  if (text.includes(";")) {
    throw new RuleSyntaxError(`a LIMIT block is the limit alone, and nothing follows it after a semicolon, as in \`${EXAMPLE}\`: a condition on a row's limit is not read yet`);
  }
  // A comma before `per target` is a slip of the pen and no second limit.
  text = text.replace(COMMA_BEFORE_TARGET, " ");
  if (text.includes(",") || /(^|\s)(or|and)(\s|$)/i.test(text)) {
    throw new RuleSyntaxError(`LIMIT takes one limit, since a row has one: \`${EXAMPLE}\` or \`[LIMIT 1 encounter per target]\``);
  }
  let target = false;
  const tail = text.match(TARGET_TAIL);
  if (tail) {
    target = true;
    text = text.slice(0, tail.index).trim();
  }
  const words = text.toLowerCase().split(/\s+/).filter(Boolean);
  let n = null;
  let per = null;
  // `every 2 rounds`, `per 2 rounds`: a window of more than one round, which is not a number of uses.
  let led = false;
  // The window the words name, for a message that is said before the loop reaches it.
  const ahead = words.map(word => WINDOW_WORDS[word]).find(Boolean) ?? null;
  for (const word of words) {
    if (/^\d+$/.test(word) || Object.hasOwn(NUMBER_WORDS, word)) {
      const value = Object.hasOwn(NUMBER_WORDS, word) ? NUMBER_WORDS[word] : Number(word);
      // `every 1 round`, `per 1 round`: once a round, said the long way.
      if (led && (n === null) && (value === 1)) { led = false; continue; }
      if ((n !== null) || led) {
        const window = per ?? ahead;
        throw new RuleSyntaxError(`LIMIT reads one number, the uses in one window: a limit over more than one ${window ?? "window"} is not read yet. The nearest that reads is \`${limitCell({ n: 1, per: window ?? "round", target })}\``);
      }
      if (per !== null) throw new RuleSyntaxError(`in LIMIT the number comes first: \`${EXAMPLE}\``);
      n = value;
      continue;
    }
    if (Object.hasOwn(WINDOW_WORDS, word)) {
      if (per !== null) throw new RuleSyntaxError(`LIMIT names one window: opportunity, round, encounter or day, as in \`${EXAMPLE}\``);
      per = WINDOW_WORDS[word];
      continue;
    }
    if (FILLER.includes(word)) {
      if ((n === null) && ["per", "each", "every", "in"].includes(word)) led = true;
      continue;
    }
    if (Object.hasOwn(NEAR_WINDOWS, word)) {
      throw new RuleSyntaxError(`"${word}" is not a window LIMIT reads: write \`${NEAR_WINDOWS[word]}\`, as in \`${limitCell({ n: n ?? 1, per: NEAR_WINDOWS[word], target })}\``);
    }
    if (["target", "targets", "creature", "creatures"].includes(word)) {
      throw new RuleSyntaxError("a limit counted for each creature ends `per target`, as in `[LIMIT 1 encounter per target]`");
    }
    throw new RuleSyntaxError(`"${word}" is not read after LIMIT yet: a limit is ${SHAPE}, as in \`${EXAMPLE}\``);
  }
  if (per === null) throw new RuleSyntaxError(`LIMIT names its window: opportunity, round, encounter or day, as in \`${EXAMPLE}\``);
  if (n === null) n = 1;
  // A word left hanging at the end (`1 encounter each`) is `each target` cut short, and is not
  // swallowed: the limit would read as one for everybody (the review of 0.44.0).
  if (["per", "each", "every"].includes(words.at(-1))) {
    throw new RuleSyntaxError(`a limit counted for each creature ends \`per target\`, as in \`${limitCell({ n: Math.min(LIMIT_MAX, Math.max(1, n)), per, target: true })}\``);
  }
  if (!Number.isInteger(n) || (n < 1) || (n > LIMIT_MAX)) {
    throw new RuleSyntaxError(`LIMIT's number is 1 to ${LIMIT_MAX}: the uses in one ${per}, as in \`${limitCell({ n: 1, per, target })}\``);
  }
  return { n, per, target };
}

/**
 * What to say of `LIMIT` written with a colon where a block is read (`[LIMIT: round]`): the block
 * in the words typed when they read, else its shape; and where the colon form belongs.
 * @param {string} after  What followed the colon.
 * @returns {string}
 */
export function noColon(after) {
  return `${LIMIT_SLIP_OPENS} with no colon${blockAdvice(after)}. With a colon LIMIT is a component, after an effect and a semicolon, as in \`[EFFECT PERMIT: move; FOR: allies 0; LIMIT: round]\``;
}

/** `[EFFECT LIMIT 1 round]`: the block wrapped in EFFECT, with no colon typed. */
export function notAnEffect(after) {
  return `${LIMIT_SLIP_OPENS} of its own, not an effect${blockAdvice(after)}`;
}

/** `limit: round`, `LIMIT 1 round`: the limit with no brackets. */
export function inBrackets(after) {
  return `${LIMIT_SLIP_OPENS} in brackets${blockAdvice(after)}`;
}

/**
 * What a slip that meant the row's own limit is told, after the opening words: `: write` and the
 * block in the words typed, when they read; else the block's example and the reader's own word on
 * what was typed. It says "write" only of the limit that WAS typed (the review of 0.44.0:
 * `[LIMIT: 1 combat]` was told to write `[LIMIT 1 round]`, which reads and is another limit).
 * @param {string} after  What followed the keyword.
 * @returns {string}
 */
function blockAdvice(after) {
  const typed = String(after ?? "").trim().replace(/^:\s*/, "");
  if (!typed) return `, as in \`${EXAMPLE}\``;
  try {
    return `: write \`${limitCell(readLimit(typed))}\``;
  } catch (error) {
    return `, as in \`${EXAMPLE}\`. Of what was typed: ${error?.message ?? "it does not read"}`;
  }
}

/**
 * The opening words of the two messages that tell a slip to write the block (`noColon`, and the
 * grammar's own for `limit: round` with no brackets). The grammar knows them by these words, so
 * that a row which is no Maneuver's is told `offRow` in their place: a message says "write ..."
 * only of a line that reads (the review of 0.41.0), and `[LIMIT 1 round]` reads on a Maneuver's
 * own row alone.
 */
export const LIMIT_SLIP_OPENS = "how often a Maneuver's own row may be used is a block";

/**
 * What a LIMIT slip is told on a row that is no Maneuver's: where the colon form goes there, and
 * where the block is read. It offers nothing to write, since no block reads on such a row.
 * @param {string} [itemType]  The carrier, as the parse context names it.
 * @returns {string}
 */
export function offRow(itemType) {
  const block = "How often a row may be used is the block `[LIMIT 1 round]`, read on a Maneuver's own row alone";
  if (itemType === CONDITION_ROW) return `a Condition's row has no limit to count. ${block}`;
  const example = (itemType === "effect") ? "`IMMUNE: prone; LIMIT: encounter`" : "`[EFFECT IMMUNE: prone; LIMIT: encounter]`";
  return `with a colon LIMIT is a component: it follows an effect and a semicolon and limits that one line, as in ${example}. ${block}`;
}

/**
 * The block for words that were meant as a row's limit, a stray colon in front left out, or null
 * when they do not read as one (the review of 0.44.0: the example used to stand in, and a slip
 * was then told to write a limit it had not typed).
 * @param {string} after
 * @returns {string|null}
 */
export function cellFor(after) {
  try {
    return limitCell(readLimit(String(after ?? "").trim().replace(/^:\s*/, "")));
  } catch {
    return null;
  }
}

const A_WINDOW = Object.freeze({ opportunity: "an Opportunity", round: "a round", encounter: "an encounter", day: "a day" });

/** "once a round", "twice an encounter", "3 times a day", "once an encounter for each target". */
export function limitWords(limit) {
  const n = Math.max(1, Math.trunc(Number(limit?.n) || 1));
  const times = (n === 1) ? "once" : (n === 2) ? "twice" : `${n} times`;
  return `${times} ${A_WINDOW[limit?.per] ?? "a round"}${limit?.target ? " for each target" : ""}`;
}

/** Are two limits the same limit? For the build, of a Frequency cell beside a block. */
export function sameLimit(a, b) {
  return !!a && !!b && (Number(a.n) === Number(b.n)) && (a.per === b.per) && (!!a.target === !!b.target);
}

/**
 * A Frequency cell read as a limit, or null when it says nothing a limit says. The build compares
 * this with the row's block and warns when the two differ; it never reads the cell for a row with
 * no block (Mike, 2026-12-02: the build says what is wrong with what is written).
 * @param {string} text  "Once per round", "Once per encounter (per target)".
 * @returns {{n: number, per: string, target: boolean}|null}
 */
export function frequencyAsLimit(text) {
  const written = String(text ?? "").trim().replace(/\.$/, "");
  if (!written || !/\b(per|a|an|each|every)\b/i.test(written)) return null;
  try {
    return readLimit(written);
  } catch {
    return null;
  }
}

/**
 * THE ROW'S LIMIT, the one reading of it (ruling 481): the row's own LIMIT block; else the
 * `LIMIT:` on its PERMIT or SUBORDINATE line, which was the Maneuver's Frequency before the block
 * existed and keeps working; then the owner's `ALTER: <Maneuver>.limit`, which changes the window
 * and never the number, and never adds a limit to a row that has none (ruling 250: "This replaces
 * the original frequency; it does not provide a separate extra use"). Of two alterations the later
 * stands; a line on Skip is left out this once; and its marks, and a one-roll custom effect's,
 * are handed back for the use that counted to file.
 * @param {object[]} rules  The row's parsed rules.
 * @param {Array<{property: string, per?: string|null, skipped?: boolean, marks?: object[]}>} [alterations]
 * @returns {{n: number, per: string, target: boolean, from: "block"|"line", marks: object[]}|null}
 */
export function rowLimitOf(rules, alterations = []) {
  const own = (rules ?? []).filter(rule => rule && !rule.error);
  const block = own.find(rule => (rule.kind === "limit") && LIMIT_WINDOWS.includes(rule.per));
  const line = block ? null : own.find(rule => ((rule.kind === "permit") || (rule.kind === "subordinate")) && LIMIT_VALUES.includes(rule.limit?.per));
  if (!block && !line) return null;
  let per = block ? block.per : line.limit.per;
  const marks = [];
  for (const change of alterations ?? []) {
    if (!change || (propertyKey(change.property) !== LIMIT_PROPERTY) || !LIMIT_VALUES.includes(change.per)) continue;
    if (Array.isArray(change.marks)) marks.push(...change.marks);
    if (change.skipped === true) continue;
    per = change.per;
  }
  const n = block ? Math.min(LIMIT_MAX, Math.max(1, Math.trunc(Number(block.n) || 1))) : 1;
  return { n, per, target: block ? (block.target === true) : false, from: block ? "block" : "line", marks };
}

/** How many LIMIT blocks a row carries, and whether a line of its own carries a `LIMIT:` too. */
export function limitsWritten(rules) {
  const own = (rules ?? []).filter(rule => rule && !rule.error);
  return {
    blocks: own.filter(rule => rule.kind === "limit"),
    lines: own.filter(rule => ((rule.kind === "permit") || (rule.kind === "subordinate")) && !!rule.limit?.per),
    // A line whose LIMIT is its own count (a bonus, an immunity, a swap): the tracker's round.
    others: own.filter(rule => !["limit", "permit", "subordinate"].includes(rule.kind) && !!rule.limit?.per)
  };
}

/* -------------------------------------------- */
/*  The records                                 */
/* -------------------------------------------- */

/**
 * The key a Maneuver's uses are kept under: its name, so a Basic row and a character's own copy
 * share one count. Null for a name that makes no key.
 * @param {string} name
 * @returns {string|null}
 */
export function usesKey(name) {
  const slug = slugify(plainName(String(name ?? "")));
  return slug ? flagKey(slug) : null;
}

/**
 * One use, every key always.
 * @param {object} use
 * @param {string} use.per      The window that stands for this use.
 * @param {{combat?: string|null, anchor?: string|null, init?: number|null, round?: number}|null} [use.moment]
 *        Where in the fight the use was made (./clock.mjs, `momentIn`); null outside one.
 * @param {string|null} [use.target]  The creature targeted (an actor uuid), for a per-target limit.
 * @param {number|null} [use.opened]  The Combat's server stamp as the writer saw it.
 */
export function useRecord({ per, moment = null, target = null, opened = null } = {}) {
  const stamp = stampOf(moment ?? {});
  const seen = Number(opened);
  return {
    per: LIMIT_WINDOWS.includes(per) ? per : "round",
    combat: moment?.combat ? stamp.combat : null,
    anchor: stamp.anchor,
    init: stamp.init,
    since: stamp.since,
    target: target ? String(target) : null,
    opened: (Number.isFinite(seen) && (seen > 0)) ? seen : null
  };
}

/**
 * A row's records off an actor's flags, each with its `id`.
 * @param {object|null} flags  `actor.flags.starwrought`.
 * @param {string|null} key    `usesKey(name)`.
 * @returns {object[]}
 */
export function recordsOf(flags, key) {
  const held = key ? flags?.[USES_FLAG]?.[key] : null;
  if (!held || (typeof held !== "object")) return [];
  return Object.entries(held).filter(([, record]) => record && (typeof record === "object")).map(([id, record]) => ({ ...record, id }));
}

/** Every row's records off an actor's flags, as `[key, records]` pairs. */
export function allRecords(flags) {
  const held = flags?.[USES_FLAG];
  if (!held || (typeof held !== "object")) return [];
  return Object.keys(held).map(key => [key, recordsOf(flags, key)]).filter(([, records]) => records.length);
}

/**
 * Is a limit counted at all here (ruling 479)? `day` anywhere; the others only in the fight the
 * creature is in.
 * @param {{per: string}|null} limit
 * @param {{combat?: string|null}|null} now
 */
export function limitCounts(limit, now) {
  if (!limit) return false;
  return (limit.per === "day") || !!now?.combat;
}

/** The records that still stand: a day's anywhere, the others only in this fight. */
export function standingUses(records, now) {
  const combat = now?.combat ?? null;
  return (records ?? []).filter(record => record && ((record.per === "day") || (!!combat && (record.combat === combat))));
}

/**
 * WHERE A ROW STANDS AGAINST ITS LIMIT. `known` is false when a per-target limit is asked with
 * nobody named: the answer cannot be told, and nothing is said (ruling 480).
 * @param {{n: number, per: string, target: boolean}|null} limit
 * @param {object[]} records  `recordsOf(...)`.
 * @param {{combat?: string|null}|null} now  The fight the creature is in.
 * @param {{target?: string|null}} [options]
 * @returns {{n: number, used: number, spent: boolean, known: boolean, counted: boolean}|null}
 */
export function limitStatus(limit, records, now, { target = null } = {}) {
  if (!limit) return null;
  const n = Math.max(1, Math.trunc(Number(limit.n) || 1));
  if (!limitCounts(limit, now)) return { n, used: 0, spent: false, known: true, counted: false };
  const standing = standingUses(records, now);
  if (limit.target) {
    if (!target) return { n, used: 0, spent: false, known: false, counted: true };
    const used = standing.filter(record => record.target === String(target)).length;
    return { n, used, spent: used >= n, known: true, counted: true };
  }
  return { n, used: standing.length, spent: standing.length >= n, known: true, counted: true };
}

/**
 * WHICH RECORDS GO at a change of the clock: their ids.
 *
 *   { rested: true }                          a night's rest: every record
 *   { over: true, combat }                    the encounter ends: that Combat's, a day's kept
 *   { combat, began, round, mine }            an Opportunity begins; `mine`: it is this actor's
 *   { combat, roundEnded }                    a round ends (the clock's last resort)
 *
 * An `opportunity` record goes as the actor's next Opportunity begins, unless it was written at
 * or after the turn change that began it (`at`; the 0.43.0 stamp). A `round` record goes when a
 * round has passed since the use (./clock.mjs, `roundsPassed`). An `encounter` record stays until
 * the Combat ends. A record of another Combat goes only once that Combat is gone (`gone`).
 * @param {object[]} records  With their ids.
 * @param {object} change
 * @param {{order?: object[], at?: number|null, gone?: (combat: string) => boolean}} [options]
 * @returns {string[]}
 */
export function sweepUses(records, change = {}, { order = [], at = null, gone = () => false } = {}) {
  const out = [];
  const ended = (change?.roundEnded !== null) && (change?.roundEnded !== undefined);
  for (const record of records ?? []) {
    if (!record?.id) continue;
    if (change?.rested === true) { out.push(record.id); continue; }
    if (record.per === "day") continue;
    // A fight's record with no Combat was never one (a hand-made flag): it counts for nothing.
    if (!record.combat) { out.push(record.id); continue; }
    if (change?.over === true) {
      if (record.combat === change.combat) out.push(record.id);
      continue;
    }
    if (record.combat !== String(change?.combat ?? "")) {
      if (gone(record.combat) === true) out.push(record.id);
      continue;
    }
    if (record.per === "opportunity") {
      if (!ended && change?.began && (change.mine === true) && !openedSince(record, at)) out.push(record.id);
      continue;
    }
    if (record.per === "round") {
      const stamp = stampOf({ combat: record.combat, anchor: record.anchor, init: record.init, round: record.since });
      const event = ended ? { combat: change.combat, roundEnded: change.roundEnded } : { combat: change.combat, began: change.began, round: change.round };
      if (roundsPassed(stamp, event, order) >= 1) out.push(record.id);
    }
  }
  return out;
}
