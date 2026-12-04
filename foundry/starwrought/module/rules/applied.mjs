/**
 * What a Maneuver puts on a creature, and takes off (0.32.0; rulings 311 to 321): the pure half
 * of the `apply` kind (./kinds/apply.mjs). Named Effects, step two, the writing half; 0.31.0 was
 * the reading half (./effect-list.mjs).
 *
 * Mike, 2026-11-15, after Fantasy Grounds: "using a Maneuver can grant a custom Effect on a
 * target (with a specific duration), and other modifiers/effects can be applied IF that custom
 * Effect field is on the target." And 2026-11-17, by question: the tags are APPLY and REMOVE; an
 * Effect on yourself lands at once, one on another creature by a button on the card.
 *
 *   [EFFECT APPLY: prone, target; IF: RESULT(success)]                              Trip
 *   [EFFECT APPLY: off-guard; UNTIL: giver opportunity; IF: RESULT(critical failure)]
 *   [EFFECT APPLY: frightened 2, target; IF: RESULT(critical success); IF: COST(1)]  Demoralize
 *   [EFFECT APPLY: Taking Cover]                                                    Take Cover
 *   [EFFECT REMOVE: prone]                                                          Stand
 *
 * A LINE is one such rule as the roll carries it: `{ op, effect: { name, slug, condition, value },
 * who, until, degree, cost }`. `degree` null is a line with no `IF: RESULT`: it stands whenever
 * the Maneuver is used. `cost` null is a line with no `IF: COST`.
 *
 * AN APPLIED EFFECT is an ActiveEffect that carries a RECORD, `flags.starwrought.applied`: who put
 * it there, with which Maneuver, in which Combat, from which card, and its window. A Condition's
 * own effect carries it when an APPLY line put the Condition on; a named Effect is created with
 * it. The record is how the system knows what is ITS to refresh and to end: a Condition anything
 * else put on (the GM's hand, a Critical Hit, a Bind) has none, and is left alone (ruling 313).
 * Every key is always written, so a refresh never leaves a stale one behind.
 *
 * THE WINDOW is the pending result's (./given.mjs, `settle`), with an edge: counted on the record
 * from the turn changes of the encounter it was applied in. No `UNTIL` is no window: the Effect
 * lasts until something takes it off. A window needs an encounter to count in, so a line with one
 * is not applied outside an encounter (ruling 316).
 *
 * A BIND LINE (0.46.0; rulings 503 and 508 to 512) is an APPLY of one of the Bind's three
 * Conditions, Bound, Controlling or Controlled, on a Maneuver's own row. It puts no status on by
 * itself: each of the three mirrors one side of a Bind record (the partner, both implements, the
 * Zone), so the line SETS THE BIND its user is in, both sides, through the Bind's own verbs
 * (documents/actor/bind.mjs; the card is documents/cards/gain-control.mjs). Written from the
 * user's side, one for each result, and never through the general write below, which would
 * make half a Bind. Mike, 2026-12-03, of Gain Control's cell: "take that out of RESOLVE".
 *
 * KEEP THIS MODULE FREE OF FOUNDRY GLOBALS AT MODULE SCOPE (the build and the self-test import it
 * from Node). It imports ./operators.mjs and ./given.mjs.
 */

import { untilWords, untilEdge, eventsOf, DEGREE_NAMES } from "./operators.mjs";
import { settle } from "./given.mjs";
// 0.39.0: the stamp a window counted in rounds is counted from (./clock.mjs, pure).
import { stampOf } from "./clock.mjs";

/** The two things a line does, by its tag. */
export const APPLY_OPS = Object.freeze(["apply", "remove"]);

/** Whom a line is about: the creature using the Maneuver, or the one creature it targets. */
export const APPLY_WHO = Object.freeze(["self", "target"]);

/**
 * The Conditions the system itself runs: the Bind's three mirror `system.bind`, Wounded and
 * Dying mirror the Zones and `system.dying`, Dead and Spent follow Vigor, Preparing follows a
 * Prepared Maneuver. No line may take one off, and no line may put one on as a status; since
 * 0.46.0 an APPLY of one of the Bind's three is read, as a line that sets the Bind itself
 * (`BIND_CONDITIONS`, below). (An Exposed Zone is refused where a name is read,
 * ./effect-list.mjs.)
 */
export const SYSTEM_CONDITIONS = Object.freeze(["bound", "controlling", "controlled", "wounded", "dying", "dead", "spent", "preparing"]);

/**
 * The Bind's three Conditions (0.46.0): refused after REMOVE as every system-run Condition is, and
 * read after APPLY on a Maneuver's own row as a BIND LINE (the header).
 */
export const BIND_CONDITIONS = Object.freeze(["bound", "controlling", "controlled"]);

/** The state of the USER's side of the Bind that each Condition is the mirror of. */
export const BIND_STATE = Object.freeze({ bound: "neutral", controlling: "controlling", controlled: "controlled" });

/** What each of the three means, from the user's side, for a message and for As read. */
export const BIND_MEANS = Object.freeze({
  bound: "the Bind is neutral",
  controlling: "you Control the other fighter's weapon",
  controlled: "the other fighter Controls your weapon"
});

/** A Bind line as the sheet's As read list says it. */
const BIND_AS_READ = Object.freeze({
  bound: "makes the Bind you are in neutral",
  controlling: "takes Control of the other fighter's weapon in the Bind you are in",
  controlled: "gives the other fighter Control of your weapon in the Bind you are in"
});

/**
 * Is this a Bind line: a line as the roll carries it, or a stored rule, that APPLIES one of the
 * Bind's three Conditions?
 * @param {object|null} line
 * @returns {boolean}
 */
export function isBindLine(line) {
  return !!line && (typeof line === "object") && !line.error && (line.op === "apply")
    && BIND_CONDITIONS.includes(String(line.effect?.condition ?? ""));
}

/** Does a row's cell carry a Bind line? Asked of the stored rules. */
export function hasBindLine(rules) {
  return (Array.isArray(rules) ? rules : []).some(rule => (rule?.kind === "apply") && isBindLine(rule));
}

/**
 * A row's Bind lines as a table, result by result, for the version of the Maneuver that was
 * used: `{ critSuccess: "controlling", success: "controlling", fail: "neutral", critFail:
 * "controlled" }` is Gain Control's. Each value is the state of the USER's side afterwards. The
 * first line for a result is its result (the build refuses a second, `bindLineProblems`); a
 * result with no line changes nothing.
 * @param {object[]} lines  The lines as the roll carries them (`ruleApplies`).
 * @param {{cost?: number|null}} [use]  The version used, for a line that waits on one.
 * @returns {Record<string, "neutral"|"controlling"|"controlled">}
 */
export function bindTable(lines, { cost = null } = {}) {
  const table = {};
  for (const line of lines ?? []) {
    if (!isBindLine(line) || !line.degree) continue;
    if (!linesFor([line], { degree: line.degree, cost }).length) continue;
    if (!(line.degree in table)) table[line.degree] = BIND_STATE[line.effect.condition];
  }
  return table;
}

/**
 * The Bind a check card carries for a row that sets it (0.46.0), kept under `flags.applies.bind`:
 * the Bind's identity, the two fighters, the side the row's USER holds as the card is made, the
 * row's Bind lines as a table, and the card that offered the attempt (a Parry's result card).
 * Null when the use handed over no Bind, or the row's lines set none for the version used.
 *
 * `live` is the user's Bind as it stands when the card is made. The roll window may have stood
 * open since the click, and a reroll's card or an adversary's result card is made later still,
 * so the side the result is offered against is read then, while the Bind is the same one. A
 * Bind that has gone, or another formed since, leaves the side as the use found it: the card
 * then says the Bind is gone and offers nothing (documents/cards/gain-control.mjs).
 * @param {{id?: string, bindId?: string, state?: string, partnerUuid?: string, from?: string}|null} use
 *        What the use handed over (`cfg.applies.bind`), or a card's own record.
 * @param {{userUuid?: string, lines?: object[], cost?: number|null, live?: {id?: string, state?: string}|null}} [facts]
 * @returns {{bindId: string, userUuid: string, partnerUuid: string, state: string, table: object, from: string}|null}
 */
export function bindCardRecord(use, { userUuid = "", lines = [], cost = null, live = null } = {}) {
  if (!use || (typeof use !== "object") || Array.isArray(use)) return null;
  const table = bindTable(lines, { cost });
  if (!Object.keys(table).length) return null;
  const bindId = String(use.id ?? use.bindId ?? "");
  const same = !!live?.state && (String(live.id ?? "") === bindId);
  return {
    bindId,
    userUuid: String(userUuid ?? ""),
    partnerUuid: String(use.partnerUuid ?? ""),
    state: same ? String(live.state) : String(use.state ?? "neutral"),
    table,
    from: String(use.from ?? "")
  };
}

/**
 * What is wrong with a row's Bind lines taken together (ruling 510): two of them for one result
 * and one version. A Bind has one state at a time, so one result takes one line. Sentences for
 * the build (which stops) and the Item window (a note); empty when the row is sound.
 *
 * Two lines for one result that wait on DIFFERENT things beside it (`IF: RANK(Melee >= expert)`
 * on one, `IF: RANK(Melee <= trained)` on the other) are alternatives, not a clash: the lines
 * are asked for the rank in hand and the first that holds is the one read (`bindTable`). Only
 * two that wait on the same thing are said (the review of 0.46.0, where such a cell read and
 * worked and stopped the build). One sentence for a pair of states, however many lines repeat it.
 * @param {object[]} rules  The stored rules of one row.
 * @returns {string[]}
 */
export function bindLineProblems(rules) {
  const seen = [];
  const problems = [];
  for (const rule of Array.isArray(rules) ? rules : []) {
    if ((rule?.kind !== "apply") || !isBindLine(rule)) continue;
    const whens = Array.isArray(rule.when) ? rule.when : (rule.when ? [rule.when] : []);
    const outcome = whens.find(w => w?.outcome);
    if (!outcome) continue;
    const cost = ((rule.cost === null) || (rule.cost === undefined)) ? null : Number(rule.cost);
    const others = JSON.stringify(whens.filter(w => !w?.outcome));
    const clash = seen.find(s => (s.degree === outcome.outcome) && (s.others === others) && ((s.cost === null) || (cost === null) || (s.cost === cost)));
    if (clash) {
      const result = outcome.name ?? DEGREE_NAMES[outcome.outcome] ?? outcome.outcome;
      const sentence = `two lines set the Bind on a ${result} (${clash.name} and ${String(rule.effect?.name ?? "")}): a Bind has one state at a time, so one result takes one line`;
      if (!problems.includes(sentence)) problems.push(sentence);
      continue;
    }
    seen.push({ degree: outcome.outcome, cost, others, name: String(rule.effect?.name ?? "") });
  }
  return problems;
}

/** The icon a named Effect is created with. */
export const APPLIED_ICON = "icons/svg/aura.svg";

/**
 * The lines that stand for one use: every line of no degree, and the lines of the degree rolled;
 * each only when the cost it names, if it names one, is the VERSION of the Maneuver that was used
 * (its listed cost; never a price a Condition raised, 0.37.0, ruling 380). With no degree
 * (a check against no Threshold, a Maneuver with no check) only the lines of no degree stand.
 * @param {object[]} lines
 * @param {{degree?: string|null, cost?: number|null}} [use]
 * @returns {object[]}
 */
export function linesFor(lines, { degree = null, cost = null } = {}) {
  return (lines ?? []).filter(line => {
    if (!line || (typeof line !== "object") || !line.effect) return false;
    if (line.degree && (line.degree !== degree)) return false;
    if ((line.cost !== null) && (line.cost !== undefined)) {
      if ((cost === null) || (cost === undefined) || (Number(line.cost) !== Number(cost))) return false;
    }
    return true;
  });
}

/** Does any line wait on the version used (`IF: COST(<n>)`)? Then a use with a range of costs must know which. */
export function needsCost(lines) {
  return (lines ?? []).some(line => (line?.cost !== null) && (line?.cost !== undefined));
}

/**
 * The window a line's `UNTIL` becomes on the Effect, as it is applied in an encounter. Null for a
 * line with none (the Effect lasts until removed). A window whose Opportunities cannot be counted
 * (its owner is no fighter in this Combat) lasts the encounter instead, as a pending result's does.
 *
 * A window in ROUNDS (0.39.0; ./clock.mjs) is counted from `moment`, where in the fight the
 * Maneuver was used: whose Opportunity was running, that fighter's Initiative and the round. It
 * stores that stamp and `n` under keys of its own and is never written while it runs.
 *
 * A window of OPPORTUNITIES notes when it was opened (0.43.0; ./given.mjs, `settle`): `opened`,
 * the Combat's server stamp as its writer saw it, so the Opportunity that was already running is
 * not counted by a sweep that runs a beat late. Stored only when it is known, so a window made
 * with none is stored as it always was.
 *
 * A window that ends on an EVENT (0.47.0; `UNTIL: movement or attack`) stores its events and
 * every other key, always: a refresh merges onto the record that was there, so `who` alone says
 * which window it is, and what counts a window never reads a key left over from another kind
 * (`sameApplication` compares every key, and each of its callers compares a stored record
 * with itself).
 * @param {{who: string, n: number, edge?: string}|null} until
 * @param {{giverCombatant?: string|null, recipientCombatant?: string|null, moment?: {anchor?: string|null, init?: number|null, round?: number}|null, opened?: number|null}} [who]
 * @returns {{who: string, edge: string|null, combatant: string|null, n: number, begun: number, opened?: number}|null}
 */
export function appliedWindow(until, { giverCombatant = null, recipientCombatant = null, moment = null, opened = null } = {}) {
  if (!until) return null;
  const whole = { who: "encounter", edge: null, combatant: null, n: 0, begun: 0 };
  if (until.who === "round") {
    if (!moment) return whole;
    const rounds = Number(until.n);
    const stamp = stampOf({ combat: "-", anchor: moment.anchor, init: moment.init, round: moment.round });
    return {
      who: "round", edge: null, combatant: null, n: (Number.isInteger(rounds) && (rounds >= 1)) ? rounds : 1, begun: 0,
      anchor: stamp.anchor, init: stamp.init, since: stamp.since
    };
  }
  if (until.who === "event") {
    const events = eventsOf(until);
    return events.length ? { who: "event", edge: null, combatant: null, n: 0, begun: 0, events } : whole;
  }
  if ((until.who !== "giver") && (until.who !== "recipient")) return whole;
  const combatant = (until.who === "giver") ? giverCombatant : recipientCombatant;
  if (!combatant) return whole;
  const n = Number(until.n);
  const window = { who: until.who, edge: untilEdge(until), combatant: String(combatant), n: (Number.isInteger(n) && (n >= 1)) ? n : 1, begun: 0 };
  const stamp = Number(opened);
  if (Number.isFinite(stamp) && (stamp > 0)) window.opened = stamp;
  return window;
}

/**
 * The record an applied Effect carries. Every key, always.
 * @param {object} options
 * @param {{name: string, slug: string, condition?: string|null, value?: number|null}} options.effect
 * @param {{slug: string, name: string}} options.maneuver
 * @param {{uuid: string, name: string}} options.giver   Who used the Maneuver.
 * @param {string|null} [options.combat]   The Combat's id, or null outside an encounter.
 * @param {object|null} [options.until]    `appliedWindow`'s answer.
 * @param {string|null} [options.from]     The card the Effect came from.
 * @returns {object}
 */
export function appliedRecord({ effect, maneuver, giver, combat = null, until = null, from = null }) {
  return {
    slug: String(effect?.slug ?? ""),
    name: String(effect?.name ?? ""),
    condition: effect?.condition ? String(effect.condition) : null,
    by: String(giver?.uuid ?? ""),
    byName: String(giver?.name ?? ""),
    maneuver: String(maneuver?.slug ?? ""),
    maneuverName: String(maneuver?.name ?? ""),
    combat: combat ? String(combat) : null,
    until: until ?? null,
    from: from ? String(from) : null
  };
}

/** Is this value an applied record? */
export function isAppliedRecord(record) {
  return !!record && (typeof record === "object") && (typeof record.slug === "string") && !!record.slug;
}

/**
 * Are these two the same application: the same card, the same giver, the same window? What a
 * window's end asks before it takes an Effect off, since a later APPLY may have given the Effect
 * a new record a moment ago (ruling 314: the later window stands). The count (`begun`) is left out:
 * it moves while the window is the same one.
 * @param {object|null} a
 * @param {object|null} b
 * @returns {boolean}
 */
export function sameApplication(a, b) {
  if (!isAppliedRecord(a) || !isAppliedRecord(b)) return false;
  if ((a.slug !== b.slug) || ((a.from ?? null) !== (b.from ?? null)) || ((a.by ?? "") !== (b.by ?? ""))) return false;
  // The stamp of a window in rounds is part of what it is (0.39.0): two uses of one Maneuver in
  // different rounds are two applications, though every other key is the same. So is when a
  // window of Opportunities was opened (0.43.0): two Rushes in two Opportunities put on two
  // Off-Guards that every other key calls the same, and the end of the first must not take the
  // second off.
  // An event window (0.47.0) is told from another by the events it ends on.
  const shape = u => (u ? [u.who ?? null, u.edge ?? null, u.combatant ?? null, Number(u.n) || 0, u.anchor ?? null, u.since ?? null, u.opened ?? null, eventsOf(u).join("+")] : null);
  return JSON.stringify(shape(a.until)) === JSON.stringify(shape(b.until));
}

/**
 * What one turn change does to an applied Effect's window: `"keep"`, `"expire"` or `{ begun }`,
 * as `settle` answers for a pending result (./given.mjs).
 * @param {object} record
 * @param {{combat?: string|null, ended?: string|null, began?: string|null, round?: number|null, roundEnded?: number|null, order?: object[], at?: number|null}} change
 */
export function settleApplied(record, change = {}) {
  if (!isAppliedRecord(record)) return "keep";
  return settle({ combat: record.combat, until: record.until }, change);
}

/**
 * Was this Effect put on by that creature? The `mine` word (`IFT: EFFECT(Wrong-Footed, mine)`):
 * "Wrong-Footed to you" is a Condition you put there.
 * @param {object|null} record  The Effect's applied record, or null for one put on by other means.
 * @param {string} uuid         The creature asking.
 * @returns {boolean}
 */
export function appliedBy(record, uuid) {
  return isAppliedRecord(record) && !!uuid && (record.by === uuid);
}

/* -------------------------------------------- */
/*  The build's census                          */
/* -------------------------------------------- */

/**
 * What the build says after reading every cell (0.32.0): two things an author would otherwise
 * find out at the table.
 *
 *  - A NAMED EFFECT THAT IS READ AND NEVER APPLIED: a line asks `EFFECT(Taking Cover)`, or a
 *    Maneuver `[VISIBLE effect Taking Cover]`, and no row's APPLY puts that Effect on. It may be a
 *    typo of the name, or an Effect the GM is meant to add by hand; the line reads, and holds for
 *    nobody until something puts the Effect on.
 *  - AN APPLY OR REMOVE ON A ROW THE SYSTEM RUNS ANOTHER WAY (ruling 321): a built-in (Strike,
 *    Recenter, Reload) or a row whose cost another act pays (Cast is the spell). Using such a row
 *    never reaches its lines, so they apply nothing.
 *  - A MOVEMENT ROW IS THE EXCEPTION SINCE 0.43.0 (ruling 456): a drag is the use of the row it
 *    is read as (Crawl, Step, Move, Rush, Leap, Squeeze), so that row's lines about the mover that
 *    wait on no result land with the drag, and are not warned about (Rush's Off-Guard is the Rush
 *    row's own line). A line there that waits on a result, or names a target, still applies
 *    nothing: a drag rolls no check and has no card to press. Said once for the row.
 *
 *  - A LINE THAT WAITS ON A RESULT, ON A MANEUVER THAT ROLLS NO CHECK (the review of 0.32.0): with
 *    no check there is no degree and no card, so an `IF: RESULT(...)` line never stands. Said only
 *    when the build knows whether the Maneuver rolls (`rolls` on the carrier).
 *
 * A Condition is never counted: the system and the token palette put those on.
 *
 * @param {Array<{source: string, name: string, type: string, rules: object[], rolls?: boolean}>} carriers
 *        Every Item the build read, with the rules its cell parsed to; `rolls` on a Maneuver says
 *        whether it rolls a check of its own, when the build knows.
 * @param {{runsElsewhere?: (slug: string, carrier: object) => boolean, runsItself?: (slug: string, carrier: object) => boolean, byMoving?: (slug: string, carrier: object) => boolean, takesUse?: (kind: string) => boolean, slugOf?: (name: string) => string}} [options]
 *        `runsElsewhere` answers for a Maneuver (a row the system runs, or a row another act pays
 *        for); `runsItself` for a row the system runs alone; `byMoving` for a row a token drag is
 *        the use of (0.43.0; asked first); `takesUse` for a kind whose line takes the whole use;
 *        `slugOf` makes the slug from the name. Each of the first three is handed the slug AND the
 *        carrier (0.40.0): a row is run by the word its own `[RESOLVE ...]` block declares before
 *        its name, so the caller reads the carrier's rules.
 * @returns {string[]}  The warnings, in the order found.
 */
export function effectCensus(carriers, { runsElsewhere = () => false, runsItself = null, byMoving = () => false, takesUse = () => false, slugOf = name => String(name ?? "") } = {}) {
  // A row the system runs ITSELF (a built-in: Strike, Recenter, Gain Control, and since 0.43.0
  // Rush, Leap and Squeeze, whose rows select) never reaches its check. A row whose cost another
  // act pays (Move is the drag, Cast the spell) is still used from its row and does roll a
  // declared check, so only the first is told its CHECK block is unread (the review of 0.34.0). A
  // caller that knows only `runsElsewhere` gets the wider answer.
  const builtIn = (typeof runsItself === "function") ? runsItself : runsElsewhere;
  const applied = new Set();
  const read = new Map();
  const warnings = [];
  const ask = (slug, name, source) => {
    if (!slug) return;
    const entry = read.get(slug) ?? read.set(slug, { name: String(name ?? slug), askers: [] }).get(slug);
    if (!entry.askers.includes(source)) entry.askers.push(source);
  };
  for (const carrier of carriers ?? []) {
    const source = String(carrier?.source ?? carrier?.name ?? "");
    let said = false;
    let saidNoCheck = false;
    let saidMoving = false;
    // A CHECK BLOCK THAT IS NEVER ROLLED (0.34.0): on a row the system runs itself, or beside a
    // line whose kind takes the whole use (MARK, PERMIT, SUBORDINATE: `takesUse`).
    const rules = (carrier?.rules ?? []).filter(rule => rule && (typeof rule === "object") && !rule.error);
    const declares = (carrier?.type === "action") && rules.some(rule => rule.kind === "check");
    // A row that declares its check rolls one, whatever the build made of its prose.
    const rollsNone = (carrier?.rolls === false) && !declares;
    if (declares) {
      if (builtIn(slugOf(carrier.name), carrier)) {
        warnings.push(`${source}: the system runs this Maneuver itself (its own button or method), so its CHECK block is read by nothing`);
      } else {
        const taker = rules.find(rule => (rule.kind !== "check") && takesUse(rule.kind));
        if (taker) warnings.push(`${source}: a ${String(taker.kind).toUpperCase()} line takes the whole use of this Maneuver, so the check its CHECK block declares is never rolled`);
      }
    }
    for (const rule of carrier?.rules ?? []) {
      if (!rule || (typeof rule !== "object") || rule.error) continue;
      if (rule.kind === "apply") {
        if ((rule.op === "apply") && !rule.effect?.condition && rule.effect?.slug) applied.add(rule.effect.slug);
        const whens = Array.isArray(rule.when) ? rule.when : (rule.when ? [rule.when] : []);
        const waits = whens.some(w => w?.outcome);
        // A MOVEMENT ROW (0.43.0; ruling 456): the drag is its use, so a line about the mover that
        // waits on no result is read. Asked before `runsElsewhere`, which is true of these rows too.
        if ((carrier.type === "action") && byMoving(slugOf(carrier.name), carrier)) {
          if (!saidMoving && (waits || (rule.who === "target"))) {
            saidMoving = true;
            warnings.push(`${source}: this Maneuver is used by moving its token, so the drag applies only its APPLY and REMOVE lines about the mover that wait on no result; a line that waits on a result (IF: RESULT) or names a target applies nothing there`);
          }
          continue;
        }
        const elsewhere = (carrier.type === "action") && runsElsewhere(slugOf(carrier.name), carrier);
        if (!said && elsewhere) {
          said = true;
          warnings.push(`${source}: this Maneuver is run by the system another way (its own button or the spell), so its APPLY and REMOVE lines apply nothing`);
        }
        if (!saidNoCheck && !elsewhere && (carrier.type === "action") && rollsNone && waits) {
          saidNoCheck = true;
          warnings.push(`${source}: this Maneuver rolls no check, so its APPLY and REMOVE lines that wait on a result (IF: RESULT) never stand; declare the check with a [CHECK ...] block on the row, or drop the IF: RESULT`);
        }
        continue;
      }
      for (const h of Array.isArray(rule.has) ? rule.has : []) if (h && !h.condition) ask(h.slug, h.name, source);
      if (rule.kind === "visible") {
        for (const term of Array.isArray(rule.any) ? rule.any : []) {
          if (term?.test === "effect") ask(term.slug, term.name, source);
          // (A Zone's state after `with`, `mirror`, is neither a Condition nor a named Effect: 0.40.1.)
          if ((term?.test === "near") && term.with && !term.with.condition && !term.with.mirror) ask(term.with.slug, term.with.name, source);
        }
      }
    }
  }
  for (const [slug, entry] of read) {
    if (applied.has(slug)) continue;
    warnings.push(`EFFECT(${entry.name}): no Maneuver applies an Effect of that name (read by ${entry.askers.join(", ")}); the line holds once something puts it on, by a GM's hand until then`);
  }
  return warnings;
}

/* -------------------------------------------- */
/*  Words                                       */
/* -------------------------------------------- */

/** An Effect as a card names it: "Prone", "Frightened 2", "Taking Cover". */
export function effectWords(effect) {
  const name = String(effect?.name ?? effect?.slug ?? "");
  const value = Number(effect?.value);
  return (Number.isFinite(value) && (value > 0)) ? `${name} ${value}` : name;
}

/**
 * A line in a few words, for a card: "Prone", "Off-Guard until your next Opportunity", "no longer
 * Grabbed". `giver` and `recipient` are the names the window is said with ("you" reads "your").
 * @param {object} line
 * @param {{giver?: string, recipient?: string}} [names]
 * @returns {string}
 */
export function lineWords(line, names = {}) {
  const what = effectWords(line?.effect);
  if (line?.op === "remove") return `no longer ${what}`;
  return line?.until ? `${what} ${untilWords(line.until, names)}` : what;
}

/**
 * What a card says of the lines it applied (0.32.1): every line's sentence, less a REMOVE that
 * found nothing to take off when another line of the same card did or said something. Stand's row
 * carries `REMOVE: prone` and `REMOVE: Supine`, and Escape's one for Grabbed and one for
 * Restrained: the creature has one of the two, and "had no Supine to take off" beside "is no
 * longer Prone" is noise on every use (Mike, 2026-11-18, of Stand's cell). When NOTHING was taken
 * off the sentences stay, so a use or a press is never silent.
 * @param {Array<{line: object, result: object, words: string}>} done  `applyLinesTo`'s answer.
 * @returns {string[]}
 */
export function wordsToSay(done) {
  const entries = (done ?? []).filter(d => d && d.words);
  const idle = d => (d.line?.op === "remove") && (d.result?.skipped === "absent");
  const said = entries.some(d => !idle(d)) ? entries.filter(d => !idle(d)) : entries;
  return said.map(d => d.words);
}

/**
 * A rule in a sentence, for the sheet's As read list: "puts Prone on the target, on a Success",
 * "puts Off-Guard on you until your next Opportunity, on a Critical Failure, when the 2-action
 * version is used", "takes Prone off you". The cost is the VERSION of the Maneuver, its listed
 * cost: through 0.36.0 the words were "when 2 actions are paid", which a Condition that raises
 * the price (0.37.0) would have made untrue.
 * @param {object} rule  The stored rule.
 * @returns {string}
 */
export function ruleWords(rule) {
  const what = effectWords(rule?.effect);
  const whom = (rule?.who === "target") ? "the target" : "you";
  // A Bind line (0.46.0) puts no status on by itself: it sets the Bind, and says so.
  const bind = isBindLine(rule) ? BIND_AS_READ[rule.effect.condition] : null;
  const bits = [bind ?? ((rule?.op === "remove") ? `takes ${what} off ${whom}` : `puts ${what} on ${whom}`)];
  if (!bind && (rule?.op !== "remove") && rule?.until) {
    bits[0] += ` ${untilWords(rule.until, { giver: "you", recipient: (rule.who === "target") ? "the target" : "you" })}`;
  }
  const whens = Array.isArray(rule?.when) ? rule.when : (rule?.when ? [rule.when] : []);
  const outcome = whens.find(w => w?.outcome);
  if (outcome) bits.push(`on a ${outcome.name ?? DEGREE_NAMES[outcome.outcome] ?? outcome.outcome}`);
  if ((rule?.cost !== null) && (rule?.cost !== undefined)) {
    bits.push(Number(rule.cost) === 0 ? "when the free version is used" : `when the ${rule.cost}-action version is used`);
  }
  return bits.join(", ");
}
