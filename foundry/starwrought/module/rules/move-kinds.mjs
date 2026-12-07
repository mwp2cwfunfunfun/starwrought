/**
 * What a drag is (0.43.0; rulings 453 to 469): the one pure reading that the charge
 * (module/documents/movement.mjs) and the ruler (module/canvas/ruler.mjs) share.
 *
 * Mike, 2026-12-03: "If a movement-changing maneuver hasn't been selected (currently Rush, Squeeze,
 * and Leap?), then dragging will assume crawl if (prone or supine); step if (not prone) AND (not
 * supine) AND <=50% speed; or else move". Then, by question: a Supine drag is refused (the Supine
 * row: "You may not take Move actions"); Rush, Leap and Squeeze are selected from the Maneuvers tab
 * or the Token HUD, for the next drag in that Opportunity; the Running Long Jump is one straight
 * drag of a run-up and the Leap, and it is Prepared; a Leap is measured in plain feet.
 *
 * Through 0.42.0 `classifyMove` read a drag by its length and shape alone: a long straight line
 * became a Rush by itself, a Leap and a Squeeze were never read, and Prone and Supine were not
 * asked. It lived in documents/movement.mjs, which Node cannot import, and had no test.
 *
 * TWO TABLES.
 *
 *  A drag with nothing selected (`classifyMove`), since 0.45.0 by what the mover CANNOT do
 *  (a Condition's `CANNOT` and `MUST` lines: ./cannot.mjs, `forbiddenMoves`) where through
 *  0.44.0 it asked for Prone and Supine by name:
 *    can neither Move nor Step, or Speed 0    a Crawl, one action for each half Speed;
 *                                             refused when it cannot Crawl either, which
 *                                             since 0.49.1 is every mover with no Speed
 *                                             and no Crawl (`standsStill`, `NO_SPEED`)
 *    within half Speed, no Difficult terrain  a Step, one action, unless it cannot Step
 *    anything else                            a Move, one action for each Speed;
 *                                             refused when it cannot Move
 *  So a Prone mover Crawls and a Supine or a Grabbed one is refused, each by its own row.
 *
 *  A drag with a Maneuver selected (`chosenMove`):
 *    Rush                 one straight line, up to three times Speed less Load Strain     2
 *    Leap, version 1      straight, up to half Speed less Load Strain                    1
 *    Leap, version 2      straight, up to Speed less Load Strain                         2
 *    Leap, version 3      straight, longer than half Speed (the run-up), up to Speed
 *                         plus one and a half times Speed less Load Strain               3, Prepared
 *    Squeeze              up to half Speed                                                1
 *    Sneak, version 1     up to half Speed (Quick Sneak)                                  1, paid when selected
 *    Sneak, version 2     up to half Speed (Creep)                                        2, paid when selected
 *
 * A selected drag is ALWAYS answered as the selected Maneuver (a short Rush is still a Rush: the
 * player chose it), with `broke` saying which limit it broke, if any: the caller refuses the drop
 * while the "Cap moves" setting is on, and with it off charges it and says so on the card.
 *
 * A LEAP IS MEASURED IN PLAIN FEET (ruling 459): `distance`, the path's length, where every other
 * kind reads `feet`, its cost with Difficult terrain counted.
 *
 * THE SELECTION is one record on the mover's own actor, `flags.starwrought.movementChoice`:
 *
 *   { nonce,                 // names this selection, so the client that used it can say so at once
 *     kind,                  // "rush" | "leap" | "squeeze" | "sneak"
 *     version,               // a Leap's version, 1 to 3, or a Sneak's, 1 or 2 (also its cost); null for the others
 *     cost,                  // what the drag will be charged
 *     itemUuid, name,        // the row it was selected from, whose own lines land with the drag
 *     tokenId,               // the token it is for: unlinked tokens share a base actor
 *     combat, round, during, // the Opportunity it was made in
 *     paid,                  // the cost was paid when the selection was made (a Sneak): the drag is free
 *     card }                 // the chat card of the roll made as it was selected (a Sneak's Stealth), or ""
 *
 * A SNEAK (0.48.0; ruling 551) is selected by USING ITS ROW: the row is paid and rolled as any
 * Maneuver (documents/item.mjs), and the roll writes the selection, already paid, with the roll's
 * card. Its drag is free, is held to half Speed, is no second use of the row, and is a Move to
 * whatever forbids movement and to an Intercept (`movesAs`, `PROVOKING_KINDS`). What the roll and the move change of who perceives
 * the mover is settled on the GM's client (documents/awareness-settle.mjs).
 *
 * LIVE only while that Combat, that round and that Opportunity are current, and only for that
 * token. It is taken off its holder when the Opportunity ends (./effects-state.mjs,
 * `endManeuverMoves`), for the reason the Move Together record is: the same combatant comes round
 * again within a round. A PREPARED LEAP is the other selection: a preparation that carries
 * `movement` and is `ready` (the mover's next Opportunity has begun) is read as the Leap, already
 * paid, and the drag finishes it.
 *
 * KEEP THIS MODULE FREE OF FOUNDRY GLOBALS: assets/test_rules.mjs drives it from Node.
 */

import { RUSH_COST, crawlFeet } from "../config/movement.mjs";

/** The flag on the mover that holds the selection. */
export const CHOICE_FLAG = "movementChoice";

/** The Maneuvers that change what a drag is, and are selected before it. */
export const CHOSEN_KINDS = Object.freeze(["rush", "leap", "squeeze", "sneak"]);

/** A Sneak's versions, which are also their costs: Quick Sneak, Creep. */
export const SNEAK_VERSIONS = Object.freeze([1, 2]);

/** The Sneak that may be abandoned once its roll is seen, and whose Critical Failure leaves nobody Wrong-Footed. */
export const CREEP = 2;

/** A Leap's versions, which are also their costs: Quick Jump, Standing Long Jump, Running Long Jump. */
export const LEAP_VERSIONS = Object.freeze([1, 2, 3]);

/** The Leap that takes a run-up, and is Prepared. */
export const RUNNING_LEAP = 3;

/**
 * The kinds of movement that may be Intercepted (ruling 464): a Move, a Rush, and the two the
 * selection adds, which follow the Move. Never a Step, and never a Crawl.
 */
export const PROVOKING_KINDS = Object.freeze(["move", "rush", "leap", "squeeze", "sneak"]);

/**
 * A selected Maneuver that is another kind of movement to whatever FORBIDS movement (0.48.0): a
 * Sneak is a Move ("The only Move action you may take is Crawl"), so a Condition that forbids a
 * Move forbids a Sneak. The six kinds a Condition's row names (`MOVEMENT_ROWS`) are themselves.
 */
export const MOVES_AS = Object.freeze({ sneak: "move" });

/** The kind of movement a Condition's row knows a kind by. */
export function movesAs(kind) {
  return Object.hasOwn(MOVES_AS, String(kind ?? "")) ? MOVES_AS[kind] : kind;
}

/**
 * The rows a drag is read as, by their `[RESOLVE ...]` word (ruling 456): the drag is the USE of
 * the row, so that row's own APPLY and REMOVE lines about the mover land with it. The build's
 * census asks this list which rows those are (./applied.mjs, `effectCensus`). SNEAK IS NOT ONE
 * (0.48.0): its row is used when it is paid and rolled, so its lines land with its roll, as any
 * rolled Maneuver's do, and its drag is no second use.
 */
export const MOVEMENT_ROWS = Object.freeze(["crawl", "step", "move", "rush", "leap", "squeeze"]);

const EPS = 1e-6;

/* -------------------------------------------- */
/*  No Speed, and no Crawl                      */
/* -------------------------------------------- */

/**
 * What stands in a Condition's place as the reason a kind of movement is forbidden, for a mover
 * that has no Speed and no Crawl (0.49.1). No Condition's id: an id is letters and digits alone
 * (../config/conditions.mjs), so no row of the Conditions sheet can ever make this one.
 */
export const NO_SPEED = "speed:0";

/**
 * SPEED 0 MEANS NO MOVEMENT AT ALL (0.49.1; ruling 572, Mike, 2026-12-05). Has this mover no
 * movement left: no Speed, and no Crawl to fall back on?
 *
 *   Slowed to Speed 0, or typed at 0                        yes
 *   Legs Wounds short of the last that leave Speed 0        yes
 *   the final Legs Wound, on a creature that had a Speed    NO: it Crawls on the Speed it had
 *                                                           (ruling 574: "Yes, still Crawls")
 *   any Speed of 1 or more                                  no
 *
 * Read off the numbers the data model derives (data/actor.mjs, `_prepareMovement`): `moveSpeed`,
 * what the Legs leave, and `crawl`, which is `crawlFeet` of the Speed a Crawl is measured from. A
 * Speed that is not a number at all is a missing one, never a 0, so it answers no; a build with no
 * derived Crawl halves the stored Speed, as the charge does (documents/movement.mjs,
 * `movementNumbers`).
 *
 * Asked by `forbiddenMoves` (./cannot.mjs), which then forbids all six kinds with `NO_SPEED`, so
 * every reader of what a mover cannot do follows.
 * @param {{moveSpeed?: number, speed?: number, crawl?: number}|null} sys  The actor's system data.
 * @returns {boolean}
 */
export function standsStill(sys) {
  if (!sys || (typeof sys !== "object")) return false;
  const speed = Number(sys.moveSpeed ?? sys.speed ?? NaN);
  if (!Number.isFinite(speed) || (speed > 0)) return false;
  const crawl = Number(sys.crawl ?? NaN);
  const feet = Number.isFinite(crawl) ? crawl : crawlFeet(Math.max(speed, Number(sys.speed) || 0));
  return !(feet > 0);
}

/* -------------------------------------------- */
/*  Lying down                                  */
/* -------------------------------------------- */

/**
 * Is the mover Prone, or Supine? Asked of its Effects list (./effect-list.mjs, `effectsOn`), which
 * is closed over what a Condition counts as, so an Unconscious creature is Prone here. Supine is
 * the Condition, or the named Effect of that name a world may still carry from before the
 * Conditions sheet made it one (./visible.mjs reads it the same way).
 * @param {{conditions?: {has: Function}, names?: {has: Function}}|null} list
 * @returns {{prone: boolean, supine: boolean}}
 */
export function lyingOf(list) {
  const has = (set, id) => !!set && (typeof set.has === "function") && (set.has(id) === true);
  return {
    prone: has(list?.conditions, "prone"),
    supine: has(list?.conditions, "supine") || has(list?.names, "supine")
  };
}

/* -------------------------------------------- */
/*  A drag with nothing selected                */
/* -------------------------------------------- */

/**
 * What a distance costs with nothing selected (the first table above).
 *
 * WHAT THE MOVER CANNOT DO DECIDES IT (0.45.0; rulings 488 to 496): `cannot` names, for each
 * kind of movement, the Condition that forbids it (./cannot.mjs, `forbiddenMoves`). Through
 * 0.44.0 the options were `prone` and `supine`, by name.
 *  - A mover that can NEITHER MOVE NOR STEP, or that has no Speed left (`legless`: the final
 *    Legs Wound), Crawls if it may (ruling 496): "while prone, Move up to half your Speed", one
 *    action for that many feet of the path's cost. Asked before the Step, so a short drag is
 *    still a Crawl. A mover that cannot Crawl either is refused. A MOVER WITH NO SPEED AND NO
 *    CRAWL CANNOT CRAWL (0.49.1; ruling 572): `cannot` then names `NO_SPEED` for every kind,
 *    put there by the reader, so it is refused here like any other. The foot a Crawl never
 *    goes below is only a guard on the arithmetic now.
 *  - A mover that cannot Step makes a Move of a short drag; one that cannot Move may still
 *    Step, and its longer drag is refused.
 * A refused drag is `kind: "none"`, with `refused` the Condition and `wanted` the kind it would
 * have been, for the words: nothing is read, and nothing would be charged.
 * @param {number} feet      The path's cost in feet, Difficult terrain counted.
 * @param {{speed: number, move?: number|null, step: number, crawl?: number}} numbers
 * @param {object} [options]
 * @param {boolean} [options.terrain=false]  Did the path cross Difficult terrain (cost above distance)?
 * @param {Record<string, string|null>|null} [options.cannot]  The kinds the mover cannot make, each with the Condition that forbids it.
 * @param {boolean} [options.legless=false]  The mover has no Speed left.
 * @returns {{kind: "none"|"crawl"|"step"|"move", actions: number, moves: number, refused?: string, wanted?: string}}
 */
export function classifyMove(feet, { speed, move = null, step, crawl = 3 } = {}, { terrain = false, cannot = null, legless = false } = {}) {
  const no = kind => ((cannot && (typeof cannot === "object") && cannot[kind]) ? String(cannot[kind]) : null);
  const refuse = (by, wanted) => ({ kind: "none", actions: 0, moves: 0, refused: by, wanted });
  const noSpeed = (legless === true) || !(speed > 0);
  if (noSpeed || (no("move") && no("step"))) {
    if (no("crawl")) return refuse(no("crawl"), noSpeed ? "crawl" : "move");
    const per = Math.max(1, Number(crawl) || 1);
    const crawls = Math.max(1, Math.ceil((feet / per) - EPS));
    return { kind: "crawl", actions: crawls, moves: crawls };
  }
  if ((feet <= step + EPS) && !terrain && !no("step")) return { kind: "step", actions: 1, moves: 1 };
  if (no("move")) return refuse(no("move"), "move");
  // A Move reaches `move` feet (the Speed plus a rule's bonus, 0.15.0).
  const perMove = (Number.isFinite(move) && (move > 0)) ? move : speed;
  const moves = Math.max(1, Math.ceil((feet / perMove) - EPS));
  return { kind: "move", actions: moves, moves };
}

/**
 * More than one Maneuver carries: a second Move, or a second Crawl. A selected Maneuver is one.
 * A drag that makes the Move parts of a Maneuver (0.52.0; ./parts.mjs, `asPartMove`, which sets
 * `parts`) carries as many Moves as it makes parts: "Move twice" is one drag of two Moves' length.
 */
export function moveCapped(move) {
  const carried = Math.max(1, Math.floor(Number(move?.parts) || 0));
  return ((move?.kind === "move") || (move?.kind === "crawl")) && (move.moves > carried);
}

/* -------------------------------------------- */
/*  A drag with a Maneuver selected             */
/* -------------------------------------------- */

/**
 * How far a selected Maneuver carries, in feet: what its drag is measured against.
 * @param {{kind: string, version?: number|null}} selection
 * @param {{speed: number, step: number, rush: number, leap?: Record<string, number>}} numbers
 * @returns {{limit: number, least: number}}  `least`: a Running Long Jump is longer than its run-up's
 *          least, half Speed; nought for the others.
 */
export function chosenLimits(selection, numbers = {}) {
  const speed = Math.max(0, Number(numbers.speed) || 0);
  const step = Math.max(0, Number(numbers.step) || 0);
  switch (selection?.kind) {
    case "rush": return { limit: Math.max(0, Number(numbers.rush) || 0), least: 0 };
    case "squeeze": return { limit: step, least: 0 };
    // "Choose a route and destination within half your Speed."
    case "sneak": return { limit: step, least: 0 };
    case "leap": {
      const version = leapVersion(selection.version);
      const jump = Math.max(0, Number(numbers.leap?.[version]) || 0);
      // The run-up is a Move of half Speed to Speed, in the Leap's own line (ruling 457).
      return (version === RUNNING_LEAP) ? { limit: speed + jump, least: step } : { limit: jump, least: 0 };
    }
    default: return { limit: 0, least: 0 };
  }
}

/**
 * The kinds of movement a preparation may carry (0.53.0). Through 0.52.1 the one movement that was
 * ever Prepared was the Running Long Jump (ruling 458); since 0.53.0 any selected movement whose
 * price a Condition raised to three is (ruling 608: a Rush while Heedless, when the Rush row
 * carries Concentrate). Never a Sneak, which is paid as it is rolled.
 */
export const PREPARED_MOVEMENTS = Object.freeze(["rush", "leap", "squeeze"]);

/**
 * What a selected movement costs before any raise: a Leap's version, a Rush's two, a Squeeze's one.
 * @param {string} kind
 * @param {number|null} [version]
 * @returns {number}
 */
export function chosenCost(kind, version = null) {
  if (kind === "leap") return leapVersion(version);
  if (kind === "sneak") return sneakVersion(version);
  return (kind === "rush") ? RUSH_COST : 1;
}

/**
 * A DRAG AS A CONDITION PRICES IT (0.53.0; ruling 608; Mike: "Heedless' extra action should always
 * apply to all maneuvers with the Concentrate trait"). `extra` is what the mover's Conditions add
 * to ONE use of the row the drag is the use of. A selected Rush, Leap or Squeeze is one use; a
 * drag with nothing selected is one use for each Move, Step or Crawl it is charged for.
 *
 * ONLY `charge` GROWS. `actions`, `moves` and `prepaid` stay the row's own, so the cap, the count
 * of Moves and the version a row's `IF: COST(<n>)` lines read are what they were (ruling 380). A
 * drag that is charged nothing (a Move its Maneuver paid for, a Prepared movement, a Sneak) is
 * not raised: what paid for it was priced where it paid.
 * @param {object|null} move                 `classifyMove`'s, `chosenMove`'s, `asManeuverMove`'s or `asPartMove`'s answer.
 * @param {number} extra                     What one use costs more.
 * @param {{words?: string, reason?: string}} [why]  "Heedless +1", and the reason as a sentence.
 * @returns {object|null}  The move, with `charge`, `raised` (how much was added) and the words.
 */
export function withRaise(move, extra, { words = "", reason = "" } = {}) {
  const add = Math.max(0, Math.floor(Number(extra) || 0));
  if (!move || (move.kind === "none") || !add) return move;
  const due = Math.max(0, Math.floor(Number(move.charge ?? move.actions) || 0));
  if (!due) return move;
  const raised = add * ((move.chosen === true) ? 1 : due);
  return { ...move, charge: due + raised, raised, raisedWords: String(words ?? ""), raisedWhy: String(reason ?? "") };
}

/** A Leap's version as one of the three; anything else is the Quick Jump. */
export function leapVersion(version) {
  const n = Math.floor(Number(version));
  return LEAP_VERSIONS.includes(n) ? n : LEAP_VERSIONS[0];
}

/** A Sneak's version as one of the two: two actions or more is the Creep, anything else the Quick Sneak. */
export function sneakVersion(version) {
  const n = Math.floor(Number(version));
  return (Number.isFinite(n) && (n >= CREEP)) ? CREEP : SNEAK_VERSIONS[0];
}

/**
 * The drag as the selected Maneuver (the second table above).
 * @param {number} feet       The path's cost in feet, Difficult terrain counted.
 * @param {{kind: string, version?: number|null, prepaid?: boolean}} selection  `selectionFrom`'s answer.
 * @param {{speed: number, step: number, rush: number, leap?: Record<string, number>}} numbers
 * @param {object} [facts]
 * @param {boolean} [facts.straight=true]  Is the path one straight line?
 * @param {number} [facts.distance]        The path's plain length, which a Leap is measured in.
 * @returns {{kind: string, version: number|null, actions: number, moves: number, chosen: true, measured: number, limit: number, least: number, broke: "bent"|"long"|"short"|null, prepaid: number, charge: number}}
 */
export function chosenMove(feet, selection, numbers = {}, { straight = true, distance = null } = {}) {
  const kind = CHOSEN_KINDS.includes(selection?.kind) ? selection.kind : "rush";
  const leap = kind === "leap";
  const sneak = kind === "sneak";
  const version = leap ? leapVersion(selection.version) : sneak ? sneakVersion(selection.version) : null;
  const actions = chosenCost(kind, version);
  const { limit, least } = chosenLimits({ kind, version }, numbers);
  const plain = Number.isFinite(distance) ? Number(distance) : Number(feet) || 0;
  const measured = leap ? plain : (Number(feet) || 0);
  let broke = null;
  // A Rush and a Leap are one straight line; a Squeeze goes where the gap goes, and a Sneak
  // takes the route its mover chose.
  if ((kind !== "squeeze") && !sneak && !straight) broke = "bent";
  else if (measured > limit + EPS) broke = "long";
  else if ((least > 0) && (measured <= least + EPS)) broke = "short";
  // A Prepared Leap was paid for when it was selected, and so was a Sneak: the drag costs
  // nothing more.
  const prepaid = (selection?.prepaid === true) ? actions : 0;
  return { kind, version, actions, moves: 1, chosen: true, measured, limit, least, broke, prepaid, charge: actions - prepaid };
}

/* -------------------------------------------- */
/*  The selection                               */
/* -------------------------------------------- */

/**
 * The record a selection writes. Every key is written every time: a flag update merges, so a key
 * left out would keep the last selection's value.
 * @param {object} spec
 * @returns {object}
 */
export function choiceRecord({ nonce = "", kind = "", version = null, cost = 0, itemUuid = "", name = "", tokenId = null, combat = null, round = 0, during = null, paid = false, card = "" } = {}) {
  const leap = kind === "leap";
  return {
    nonce: String(nonce ?? ""),
    kind: CHOSEN_KINDS.includes(kind) ? kind : "",
    version: leap ? leapVersion(version) : (kind === "sneak") ? sneakVersion(version) : null,
    cost: Math.max(0, Math.floor(Number(cost) || 0)),
    itemUuid: String(itemUuid ?? ""),
    name: String(name ?? ""),
    tokenId: tokenId ?? null,
    combat: combat ?? null,
    round: Number(round) || 0,
    during: during ?? null,
    paid: paid === true,
    card: String(card ?? "")
  };
}

/**
 * Is the record live: made in this Combat, this round, and during the Opportunity now running?
 * @param {object|null} record
 * @param {{combat: string|null, round: number, combatant: string|null}|null} encounter
 * @returns {boolean}
 */
export function choiceLive(record, encounter) {
  if (!record || !record.nonce || !CHOSEN_KINDS.includes(record.kind) || !record.combat || !record.during) return false;
  if (!encounter?.combat || !encounter.combatant) return false;
  return (record.combat === encounter.combat) && (record.round === (encounter.round ?? 0)) && (record.during === encounter.combatant);
}

/** What the client-side guard calls a selection it has used: its nonce, or the preparation it finished. */
export function selectionKey(tokenId, selection) {
  return (selection?.source === "prepared") ? `prepared:${tokenId ?? ""}:${selection.itemUuid ?? ""}` : `choice:${selection?.nonce ?? ""}`;
}

/**
 * What a drag of this token has selected, if anything: the live record made for this token, else
 * a Prepared Leap that is ready. Null with neither, or when this client has already used it (the
 * flag and the preparation are cleared after the drag is let go, so a second quick drag would
 * otherwise read them again).
 * @param {object} facts
 * @param {string} facts.tokenId
 * @param {object|null} [facts.record]      The mover's `movementChoice` flag.
 * @param {object|null} [facts.preparing]   The mover's `system.actions.preparing`.
 * @param {object|null} [facts.encounter]
 * @param {{has: Function}|null} [facts.used]  The keys this client has used (`selectionKey`).
 * @returns {{source: "choice"|"prepared", kind: string, version: number|null, cost: number, itemUuid: string, name: string, nonce: string, prepaid: boolean, card: string}|null}
 *          `prepaid`: the drag costs nothing more (a Prepared Leap; a Sneak, paid as it was selected).
 *          `card`: the chat card of a Sneak's roll, or "".
 */
export function selectionFrom({ tokenId, record = null, preparing = null, encounter = null, used = null } = {}) {
  if (!tokenId) return null;
  const spent = key => !!used && (typeof used.has === "function") && used.has(key);
  if (choiceLive(record, encounter) && (record.tokenId === tokenId)) {
    const selection = {
      source: "choice", kind: record.kind, version: record.version ?? null, cost: Number(record.cost) || 0,
      itemUuid: String(record.itemUuid ?? ""), name: String(record.name ?? ""), nonce: record.nonce,
      prepaid: record.paid === true, card: String(record.card ?? "")
    };
    if (!spent(selectionKey(tokenId, selection))) return selection;
  }
  // A MOVEMENT THAT WAS PREPARED: the Running Long Jump (ruling 458), and since 0.53.0 a Rush, a
  // Leap or a Squeeze whose price a Condition raised to three. Any other word on a preparation is
  // nothing the system wrote, and is read as nothing. THE VERSION IS THE ONE THE PREPARATION KEPT
  // (`listed`, the Maneuver's own cost), never the raised price it was paid at; a preparation with
  // none is the Running Long Jump, as every Prepared Leap was through 0.52.1.
  if (preparing && PREPARED_MOVEMENTS.includes(preparing.movement) && (preparing.ready === true)) {
    const kind = preparing.movement;
    const version = (kind === "leap") ? (Number.isInteger(preparing.listed) ? leapVersion(preparing.listed) : RUNNING_LEAP) : null;
    const selection = {
      source: "prepared", kind, version, cost: chosenCost(kind, version),
      itemUuid: String(preparing.itemUuid ?? ""), name: String(preparing.label ?? ""), nonce: "", prepaid: true, card: ""
    };
    if (!spent(selectionKey(tokenId, selection))) return selection;
  }
  return null;
}
