/**
 * Movement on the grid, charged against the six actions, and the Intercept it invites.
 *
 * PHB v4.10: every combatant receives six actions at the start of each round and they expire at its
 * end. The system spends actions where it can see them being spent (`SwActor#spendActions`: a
 * Strike, a Cast, Raise a Shield, Recenter, drawing or stowing a weapon, and since 0.23.0 a
 * Maneuver used from the sheet, documents/item.mjs) and anything else the table pays by hand, with
 * the pips on the sheet and the readout in the tracker. This module is the one spend the system
 * sees on the map: a token drag, which is what pays for the Move, Step and Crawl rows (`RESOLVERS`
 * in documents/maneuvers.mjs, each entry's `elsewhere`) and, once one of them has been selected,
 * for a Rush, a Leap or a Squeeze. (Recenter and Raise a Shield are also Maneuver Items; which
 * ones run the system's behaviour when used is the same table.)
 *
 * The grid is one foot and Speed is feet per Move ❶, so dragging a token is not "one square" but up
 * to your Speed per action. WHAT A DRAG IS (0.43.0; rulings 453 to 469; ../rules/move-kinds.mjs,
 * pure, where the two tables are): with nothing selected, a Crawl ❶ for a Prone mover (or one at
 * Speed 0, the final Legs Wound), a Step ❶ within half Speed and across no difficult terrain,
 * else one Move ❶ per Speed's worth of feet; a drag the mover's Condition forbids is refused. Rush ❷, Leap ❶ to ❸
 * and Squeeze ❶ happen only when they were SELECTED first (the Maneuvers tab or the Token HUD;
 * `selectionOf` below): the next drag in that Opportunity is that Maneuver, held to its own
 * limits. Through 0.42.0 a long straight drag became a Rush by itself, and a Leap and a Squeeze
 * were never read. Since you cannot chain two Maneuvers in one Opportunity, two Moves is two
 * Opportunities: the drop is refused while "Cap moves" is on, and the card says so with it off.
 * Every charge is announced rather than silent, because terrain and forced movement are the GM's
 * to adjust.
 *
 * A DRAG IS THE USE OF THE ROW IT IS READ AS (ruling 456): that row's own `APPLY` and `REMOVE`
 * lines about the mover land with it (Rush's Off-Guard is the Rush row's own line), before the
 * card is posted and before the Intercept is offered.
 *
 * Entering Measure is dangerous: a Move, a Rush, a Leap or a Squeeze (never a Step or a Crawl) from
 * outside a foe's Total Reach to inside it lets that foe Intercept ❶↺ with a Quick Strike. The system offers
 * the card; it never blocks or delays the move. Taken, the Intercept declares into the attack flow
 * like any Blow (0.12.0, ruling 161): the mover commits a basic Defense in the Combat Prompt (a
 * Reaction never triggers a Reaction), and nothing is read for them.
 *
 * WHO PERCEIVES THE MOVER (0.48.0; rulings 537, 548, 550 and 551). A Sneak is the fourth selected
 * movement: its row is paid and rolled as it is used (documents/item.mjs), which selects it, and
 * its drag is free, within half Speed, and a Move to whatever forbids movement and to an
 * Intercept. Once any drag has been charged, the GM's client is told the move was made, with the
 * Sneak's roll when it was one, and settles what every other creature now knows of the mover
 * (documents/awareness-settle.mjs, `settleMove`): moving without Sneak while Hidden is detected,
 * and so is ending a move with no cover and no concealment. An Intercept is not offered to a foe
 * that cannot see the mover.
 *
 * Named documents/actions.mjs through 0.10.0, which read as the actions workbook or the Actions
 * pack; canvas/ruler.mjs reads the numbers and the classifier from here to colour a drag.
 */

import * as SW from "../config.mjs";
import { registerCombatTracking } from "./combat.mjs";
import { cardActions, cardHtml, postCard, ownersOf, tableFor, requireOwner } from "../helpers/cards.mjs";
// What an Intercept is paid at (0.53.0): its ❶↺ and what a Condition adds for its Talent's traits.
import { answerPrice } from "../helpers/answers.mjs";
import { setting } from "../helpers/settings.mjs";
// Distance, in three dimensions since 0.42.0. A place the token is not at yet (a movement's origin,
// its end) is `bodyOf(token, waypoint)`; nothing here builds a flat answer of its own.
import { gapBetween, bodyOf, minGapAlongPath, endsNearer } from "../canvas/geometry.mjs";
import { reachesOf } from "../canvas/reach.mjs";
import { AttackCoordinator } from "../combat/attack-coordinator.mjs";
// A bonus to Speed (0.15.0, ruling 181): the Automation rules' `Speed` target, feet on a Move.
import { ruleModifiers } from "../rules/engine.mjs";
import { sceneContextFor, encounterContext, writeRuleMarks } from "../rules/scene.mjs";
// A Move made as part of a Maneuver (0.24.0): the record a `PERMIT` leaves, read here and by the ruler.
import { MOVE_RECORD_FLAG, MOVE_USED_FLAG, moveRoleFor, asManeuverMove, withUsed } from "../rules/maneuver-move.mjs";
// THE PARTS OF A MANEUVER (0.52.0), pure: a Move or a Step a row's SUBORDINATE line names is the next drag.
import { PARTS_FLAG, movementPart, withPartMade, withPartsMade, stepYields } from "../rules/parts.mjs";
// One writer of that record at a time on this client (the review of 0.52.0).
import { writeParts } from "./parts.mjs";
// The Bind (0.27.0, ruling 269): a fighter's own movement ends it, but for a Close and the larger of two far apart.
import { movementBindPlan, sizeGap, isLarger } from "../combat/bind-rules.mjs";
import { resolveActor as resolveBindPartner } from "./bind.mjs";
// 0.29.0: a real weapon before the bare fist, wherever "the melee weapon in hand" is asked.
import { longestMelee } from "../data/items/weapon-traits.mjs";
// What a drag is (0.43.0): the two tables and the selection, pure, shared with the ruler.
import {
  CHOICE_FLAG, PROVOKING_KINDS, CREEP, NO_SPEED, classifyMove, chosenMove, moveCapped, movesAs, selectionFrom, selectionKey,
  standsStill, withRaise, chosenCost
} from "../rules/move-kinds.mjs";
// WHAT A DRAG IS PAID AT (0.53.0; ruling 608): what the mover's Conditions add for the traits of
// the row the drag is the use of, as that row is held now (no drag waits on a compendium).
import { priced, raisesCosts } from "../rules/cost.mjs";
import { nativeTraitsNow } from "../helpers/content.mjs";
// 0.48.0: who perceives the mover. A foe that cannot see it is offered no Intercept.
import { isUnseen } from "../combat/awareness-rules.mjs";
import { awarenessOf, baselineFor, stateBetween } from "../helpers/awareness.mjs";
import { placedAt } from "../canvas/perception.mjs";
// What the mover cannot do (0.45.0): the kinds of movement its Conditions forbid, by their rows.
import { forbiddenMoves, cannotWalk } from "../rules/cannot.mjs";
// 0.47.0: an Effect that lasts `UNTIL: movement` ends with the creature's own drag.
import { endEventWindows } from "../rules/effects-state.mjs";

// The ruler reads the classifier and the cap from here, as it always has.
export { classifyMove, moveCapped };

const { escapeHTML } = foundry.utils;
const localize = key => game.i18n.localize(key);
const format = (key, data) => game.i18n.format(key, data);

/** Movement ids already charged, so a path split by a region checkpoint is paid for once. */
const charged = new Set();

/**
 * The Maneuver's Moves this client has already begun, as "<nonce>:<token id>" (0.24.0): the flag
 * that says so is written after the drag is let go, so a second quick drag would otherwise read
 * the record as unused and be free as well.
 */
const begun = new Set();

/**
 * The selections this client has used, by `selectionKey` (0.43.0): the flag is deleted, and a
 * Prepared Leap settled, after the drag is let go, so a second quick drag would otherwise read
 * the selection again and be a second Rush.
 */
const consumed = new Set();

/**
 * What each movement this client charged was read as, by the movement's id (0.43.0, the review).
 * The ruler stays up while the token glides and draws the trail afterwards, and by then the
 * selection is used: read afresh, a Rush's own line was three Moves, red, "past one Move". The
 * ruler paints a path already dropped as what it was charged as (`movementReadAs`).
 */
const madeAs = new Map();

/** Remember what a movement was read as; the oldest is forgotten past 200. */
function rememberMove(id, move) {
  if (!id || !move) return;
  madeAs.delete(id);
  madeAs.set(id, { kind: move.kind, version: move.version ?? null, chosen: move.chosen === true });
  while (madeAs.size > 200) madeAs.delete(madeAs.keys().next().value);
}

/**
 * What a movement this client charged was read as, or null for one it did not charge (another
 * client's, a free one, one from before a reload).
 * @param {string|null} id  The movement's id (a ruler waypoint's `movementId`).
 * @returns {{kind: string, version: number|null, chosen: boolean}|null}
 */
export function movementReadAs(id) {
  return id ? (madeAs.get(id) ?? null) : null;
}

/**
 * WHAT THIS MOVER'S CONDITIONS ADD TO ONE USE OF THE ROW A DRAG IS THE USE OF (0.53.0; ruling 608):
 * by the traits of the Move, Step, Crawl, Rush, Leap or Squeeze row, the mover's own before the
 * Basic one as it is held now, else the traits the system keeps for the word. The one answer the
 * charge and the ruler share, so the squares, the label and the pips agree. Nothing while no
 * Condition raises a cost; never throws.
 * @param {Actor|null} actor
 * @param {string} kind  What the drag is read as.
 * @returns {{extra: number, words: string, reason: string}}
 */
export function dragRaise(actor, kind) {
  const none = { extra: 0, words: "", reason: "" };
  if (!actor || !kind || (kind === "none") || (kind === "sneak")) return none;
  try {
    if (!raisesCosts(actor)) return none;
    const price = priced(actor, 0, nativeTraitsNow(actor, kind));
    return price.extra ? { extra: price.extra, words: price.words, reason: price.reason } : none;
  } catch {
    return none;
  }
}

/** Register the hooks that charge a drag and offer the Intercept; the round's own hooks first. */
export function registerMovementTracking() {
  registerCombatTracking();
  Hooks.on("preMoveToken", onTokenMoves);
  Hooks.on("deleteCombat", () => { charged.clear(); begun.clear(); consumed.clear(); });
  cardActions.set("intercept", onIntercept);
}

/**
 * Is a drag of this token a Move made as part of a Maneuver (0.24.0; rulings 240 to 242)? The
 * records are on the users of such Maneuvers (`flags.starwrought.maneuverMove`, written when a
 * `PERMIT` line's Maneuver is used); every fighter of the encounter is asked, since the ally's
 * client reads the user's record and holds none of its own. Null outside a started encounter on
 * the token's scene, for a token that is not a fighter in it (its drags are never charged, so the
 * ruler must not price one as the Maneuver's Move either), when no record is live in the running
 * Opportunity, or when this token has already made its Move for it. One reading, for the charge
 * below and for the ruler.
 *
 * A SELECTION PAID FOR AS IT WAS MADE GOES FIRST (the review of 0.48.0; a Sneak, ruling 551):
 * while one stands for this token the answer is null, so the next drag is that selection and the
 * Maneuver's Move is the drag after. Through the first cut the Maneuver's Move won (ruling 465,
 * written for a selection that costs nothing until it is dragged), so a mover that had paid for
 * and rolled a Sneak was read as moving openly, detected, and left with the Sneak still selected.
 * @param {TokenDocument} token
 * @returns {{role: "user"|"ally", record: object, holder: Actor}|null}
 */
export function maneuverMoveOf(token) {
  const actor = token?.actor;
  const combat = game.combat;
  if (!actor || !combat?.started) return null;
  if (combat.scene && (combat.scene.id !== token.parent?.id)) return null;
  if (!combatantOf(token)) return null;
  if (paidChoice(token)) return null;
  // A MOVE OR A STEP THAT IS A PART OF THE MOVER'S OWN MANEUVER (0.52.0; ../rules/parts.mjs): a row
  // whose `SUBORDINATE` line names a Move or a Step was used in the Opportunity now running, and
  // paid for it. The record is on the mover's own actor; its first pending movement part is this
  // drag. Asked before another fighter's Move Together, since it is the mover's own Maneuver.
  const part = partMoveOf(token, actor);
  if (part) return part;
  const records = [];
  const holders = [];
  for (const combatant of combat.combatants) {
    const record = combatant.actor?.getFlag?.(SW.SYSTEM_ID, MOVE_RECORD_FLAG);
    if (!record || records.includes(record)) continue;
    records.push(record);
    holders.push(combatant.actor);
  }
  if (!records.length) return null;
  const used = actor.getFlag?.(SW.SYSTEM_ID, MOVE_USED_FLAG) ?? null;
  const held = moveRoleFor(token.id, { records, used, encounter: encounterContext() });
  if (!held || begun.has(`${held.record.nonce}:${token.id}`)) return null;
  return { ...held, holder: holders[records.indexOf(held.record)] };
}

/**
 * The drag as a part of the mover's own Maneuver (0.52.0; ../rules/parts.mjs, `movementPart`), in
 * the shape `maneuverMoveOf` answers: `role: "part"`, the record and its holder, the part and its
 * place in the record. Null with no live record, with no Move or Step still to make, and for a
 * part this client has already seen dragged (`begun`, by the part's own place: a row may name two
 * Moves, and the second is another drag).
 * @param {TokenDocument} token
 * @param {Actor} actor  The token's own actor, which holds the record.
 * @returns {{role: "part", record: object, holder: Actor, index: number, part: object}|null}
 */
function partMoveOf(token, actor) {
  const record = actor.getFlag?.(SW.SYSTEM_ID, PARTS_FLAG) ?? null;
  if (!record) return null;
  const encounter = encounterContext();
  // A PART THIS CLIENT HAS SEEN DRAGGED IS READ AS MADE (the review of 0.52.0): its mark is
  // written after the drop, so until it lands the record still calls the part pending. Through
  // the first cut the drag after it was then nobody's part: under "Move twice" a quick second
  // drag paid for itself. Read on as the record will stand, to the next part not yet dragged.
  let standing = record;
  for (let guard = 0; guard < 32; guard++) {
    const at = movementPart(standing, { tokenId: token.id, encounter });
    if (!at) return null;
    if (!begun.has(`${record.nonce}:${token.id}:${at.index}`)) {
      // `run`: the Move parts that follow one another from here, which one drag may make together.
      return { role: "part", record, holder: actor, index: at.index, part: at.part, run: at.run };
    }
    standing = withPartMade(standing, at.index);
  }
  return null;
}

/** Is this held Move a Step that is a part of the mover's own Maneuver (0.52.0)? The ruler asks too. */
export function isStepPart(held) {
  return (held?.role === "part") && (held.part?.act === "step");
}

/** The key a held Move is remembered under once its drag has begun on this client. */
function heldKey(held, tokenId) {
  return (held.role === "part") ? `${held.record.nonce}:${tokenId}:${held.index}` : `${held.record.nonce}:${tokenId}`;
}

/**
 * The token's combatant in the started encounter on its scene, whoever's Opportunity it is. Asked
 * BY TOKEN wherever a selection is made or read (0.43.0): an actor's own `inEncounter` and `isTurn`
 * match the base actor, so they are true for every sibling of an unlinked token.
 */
export function combatantOf(token) {
  const actor = token?.actor;
  const combat = game.combat;
  if (!actor || !combat?.started) return null;
  if (combat.scene && (combat.scene.id !== token.parent?.id)) return null;
  return combat.getCombatantsByToken(token.id)[0] ?? combat.getCombatantsByActor(actor)[0] ?? null;
}

/**
 * Would a drag of this token be read and charged right now (0.43.0)? At its own Opportunity; as a
 * Move made as part of a Maneuver; or a player's drag outside its Opportunity that the GM has
 * given leave for. A GM's own drag outside the Opportunity is free and reads nothing, and a
 * player's with no leave is refused and asks. The one answer for the cap, the selection and the
 * ruler (through 0.42.0 the ruler did not show the cap on a drag the GM had allowed, though the
 * drop was capped).
 * @param {TokenDocument} token
 * @returns {boolean}
 */
export function dragIsRead(token) {
  if (opportunityOf(token) || maneuverMoveOf(token) || paidChoice(token)) return true;
  return !!combatantOutOfTurn(token) && (token?.actor?.canActNow?.() === true);
}

/**
 * A SELECTION THAT WAS PAID FOR WHEN IT WAS MADE (0.48.0: a Sneak, ruling 551), live for this
 * token and not yet used on this client; else null. Its Maneuver passed the gate and was paid as
 * it was selected, so its drag asks nobody and is read wherever it is made in the Opportunity now
 * running: outside the mover's own with the GM's leave already spent on the roll, and for a GM's
 * drag of an adversary, where any other drag of the GM's is free (as a Move made as part of a
 * Maneuver is).
 * @param {TokenDocument} token
 * @returns {object|null}  `selectionFrom`'s answer.
 */
function paidChoice(token) {
  const actor = token?.actor;
  if (!actor || !combatantOf(token)) return null;
  const record = actor.getFlag?.(SW.SYSTEM_ID, CHOICE_FLAG) ?? null;
  if (record?.paid !== true) return null;
  const selection = selectionFrom({ tokenId: token.id, record, preparing: null, encounter: encounterContext(), used: consumed });
  return (selection?.prepaid === true) ? selection : null;
}

/**
 * WHAT THE MOVER CANNOT DO (0.45.0; rulings 488 to 496): the one place a token's forbidden kinds
 * of movement are read, for the charge, the ruler and the selection. `cannot` names, for each of
 * the six kinds, the Condition that forbids it (../rules/cannot.mjs, `forbiddenMoves`): its
 * rows' `CANNOT` and `MUST` lines, or, until a built sheet says any, the code's own Prone and
 * Supine rules. Through 0.44.0 this asked for Prone and Supine by name (0.43.0; ruling 454), and
 * it keeps its name.
 *
 * A MOVER WITH NO SPEED CRAWLS TOO (the review of 0.43.0). The final Legs Wound leaves no Speed,
 * and `classifyMove` has always read that as a Crawl whether or not the creature carries Prone
 * (Stand's own line takes the Condition off; a prevented Prone never went on; a Wound set by hand
 * puts none on). Answered here, so the three readers agree: nothing can be selected, a selection
 * made before is dropped, and the ruler shows the Crawl. `legless` says it was the Speed and not
 * a Condition, for the words. `down`: it can neither Move nor Step, whichever the reason.
 *
 * A MOVER WITH NO SPEED AND NO CRAWL CANNOT MOVE AT ALL (0.49.1; ruling 572: "Speed 0 means no
 * movement at all"). `forbiddenMoves` answers it, naming `NO_SPEED` for every kind a Condition
 * does not already forbid, so `cannot` carries it to all three readers; `still` says so for the
 * words. Such a mover is `legless` too, and `still` is asked first wherever both are read. A
 * creature the final Legs Wound has put down keeps its Crawl (ruling 574) and is `legless` alone.
 * @param {Actor} actor
 * @returns {{cannot: Record<string, string|null>, legless: boolean, still: boolean, down: boolean}}
 */
export function lyingFor(actor) {
  let cannot = forbiddenMoves(null);
  try {
    cannot = forbiddenMoves(actor);
  } catch (err) {
    console.error("STARWROUGHT | what the mover's Conditions forbid could not be read", err);
  }
  const speed = Number(actor?.system?.moveSpeed ?? actor?.system?.speed ?? NaN);
  const legless = Number.isFinite(speed) && !(speed > 0);
  const still = standsStill(actor?.system);
  return { cannot, legless, still, down: legless || cannotWalk(cannot) };
}

/** A kind of movement by the name its row prints: "Move", "Running Long Jump" is `chosenName`'s. */
export function kindTitle(kind) {
  return localize(`STARWROUGHT.Actions.${["move", "step", "crawl", "rush", "leap", "squeeze", "sneak"].includes(kind) ? kind : "move"}Title`);
}

/**
 * "Tess is Grabbed and cannot Move.": why a drag, or a selection, is refused (0.45.0). For a mover
 * with no Speed and no Crawl (0.49.1) it is "Tess has no Speed and cannot move.", whatever the kind.
 * @param {string} name   The mover.
 * @param {string} by     The Condition that forbids it (an id), or `NO_SPEED`.
 * @param {string} kind   The kind of movement.
 * @returns {string}
 */
export function forbiddenWords(name, by, kind) {
  if (by === NO_SPEED) return format("STARWROUGHT.Movement.still", { name });
  return format("STARWROUGHT.Movement.forbidden", { name, condition: SW.conditionLabel(by), kind: kindTitle(kind) });
}

/**
 * What a drag of this token has selected (0.43.0; ruling 455): the live record made for this
 * token (`flags.starwrought.movementChoice` on its actor, written by `SwActor#chooseMovement`),
 * else a Prepared Leap whose next Opportunity has begun (ruling 458). Null where the drag would
 * not be read at all, for a Move made as part of a Maneuver (which wins, ruling 465), and once
 * this client has used the selection. One reading, for the charge below and for the ruler.
 * @param {TokenDocument} token
 * @returns {{source: "choice"|"prepared", kind: string, version: number|null, cost: number, itemUuid: string, name: string, nonce: string, prepaid: boolean}|null}
 */
export function selectionOf(token) {
  const actor = token?.actor;
  if (!actor || !combatantOf(token)) return null;
  // A Maneuver's Move wins over a selection (ruling 465), but for a STEP that is a part of the
  // mover's own Maneuver (0.52.0, the review; ruling 603): that gives way to a movement the mover
  // selected, since nothing else says "this drag is something else".
  const held = maneuverMoveOf(token);
  if ((held && !isStepPart(held)) || !dragIsRead(token)) return null;
  return selectionFrom({
    tokenId: token.id,
    record: actor.getFlag?.(SW.SYSTEM_ID, CHOICE_FLAG) ?? null,
    preparing: actor.system?.actions?.preparing ?? null,
    encounter: encounterContext(),
    used: consumed
  });
}

/** A Leap's three versions, by their cost. */
const LEAP_NAMES = Object.freeze({
  1: "STARWROUGHT.Actions.leapQuick", 2: "STARWROUGHT.Actions.leapStanding", 3: "STARWROUGHT.Actions.leapRunning"
});

/**
 * A selected Maneuver by name, for a card, a notice and the ruler: "Rush", "Squeeze", and a Leap
 * by its version ("Running Long Jump").
 * @param {{kind: string, version?: number|null}} selection
 * @returns {string}
 */
export function chosenName(selection) {
  if (selection?.kind === "leap") return localize(LEAP_NAMES[selection.version] ?? LEAP_NAMES[1]);
  // A Sneak by its version (0.48.0): the Quick Sneak at one action, the Creep at two.
  if (selection?.kind === "sneak") return localize((selection.version === CREEP) ? "STARWROUGHT.Actions.sneakCreep" : "STARWROUGHT.Actions.sneakQuick");
  return localize((selection?.kind === "squeeze") ? "STARWROUGHT.Actions.squeezeTitle" : "STARWROUGHT.Actions.rushTitle");
}

/** The row a selection is made from, and cancelled from: "Rush", "Leap" (whatever its version), "Squeeze", "Sneak". */
function chosenRow(selection) {
  if (selection?.kind === "leap") return localize("STARWROUGHT.Actions.leapTitle");
  if (selection?.kind === "sneak") return localize("STARWROUGHT.Actions.sneakTitle");
  return chosenName(selection);
}

/** Which limit a selected drag broke, as a sentence for the notice and the card. */
function brokeWords(move) {
  const what = chosenName(move);
  const feet = Math.round(move.measured);
  if (move.broke === "bent") return format("STARWROUGHT.Actions.brokeBent", { what });
  if (move.broke === "short") return format("STARWROUGHT.Actions.brokeShort", { what, least: Math.floor(move.least), feet });
  // A diagonal of 18.4 ft against a limit of 18 is said to the tenth, not as "18 ft" twice.
  const limit = Math.floor(move.limit);
  return format("STARWROUGHT.Actions.brokeLong", { what, limit, feet: (feet > limit) ? feet : Math.ceil(move.measured * 10) / 10 });
}

/** The same in a few words, for the ruler's label before the drop. */
export function brokeLabel(move) {
  if (move?.broke === "bent") return localize("STARWROUGHT.Actions.brokeBentLabel");
  if (move?.broke === "short") return format("STARWROUGHT.Actions.brokeShortLabel", { least: Math.floor(move.least) });
  if (move?.broke === "long") return format("STARWROUGHT.Actions.brokeLongLabel", { limit: Math.floor(move.limit) });
  return "";
}

/* -------------------------------------------- */
/*  The numbers                                 */
/* -------------------------------------------- */

/**
 * The actor's movement numbers in feet (PHB v4.21, Motion): Speed per Move, Step = half Speed,
 * Rush = three times Speed less Load Strain, Crawl = half the Speed the legs had. The data model
 * derives `step`, `rush` and `crawl`; if a build lacks them the constants say the same thing.
 * Since 0.15.0 (ruling 181) `move` is the Move's own reach: the Speed plus whatever the Automation
 * rules' `Speed` target adds (Riverfoot's first Move a foot longer), read with `kind: "move"`; a
 * Step, a Rush and a Crawl stay on the Speed itself, since the book's words are "Move". The marks
 * a FIRST or ONCE rule asks for ride on `moveMarks`, and `chargeMovement` writes them when the
 * charged Maneuver is a Move.
 * `leap` (0.43.0) is a Leap's three distances by its cost, each less Load Strain.
 * @param {Actor} actor
 * @returns {{speed: number, move: number, step: number, rush: number, crawl: number, leap: Record<string, number>, loadStrain: number, moveMarks: Array}}
 */
export function movementNumbers(actor) {
  const sys = actor?.system ?? {};
  // What the Legs allow, not the stored Speed: an adversary keeps `speed` as its own value for
  // the sheet's input and derives `moveSpeed` after Wounds; a character sets both the same. A
  // Speed of 0 is the final Legs Wound (Prone, cannot Stand), a real number and not a missing one,
  // so only a value that is not a number at all falls back to the default.
  const raw = Number(sys.moveSpeed ?? sys.speed ?? NaN);
  const speed = Number.isFinite(raw) ? Math.max(0, raw) : SW.DEFAULT_SPEED;
  const loadStrain = Math.max(0, Number(sys.loadStrain) || 0);
  const step = Number.isFinite(sys.step) ? sys.step : Math.floor(speed / SW.STEP_DIVISOR);
  const rush = Number.isFinite(sys.rush) ? sys.rush : (speed * SW.RUSH_MULTIPLIER) - loadStrain;
  // A fighter the final Legs Wound has put down crawls on the Speed that Wound took (ruling 138);
  // a build without the derived number halves the stored Speed. NO FOOT IS FORCED (0.49.1; ruling
  // 572): with no Speed to halve the Crawl is 0, and the mover cannot move at all.
  const fallbackCrawl = SW.crawlFeet(Math.max(speed, Number(sys.speed) || 0));
  const crawl = Number.isFinite(sys.crawl) ? sys.crawl : fallbackCrawl;
  // Leap ❶ ❷ ❸: half Speed, Speed, one and a half times Speed, each less Load Strain.
  const leap = Object.fromEntries(Object.entries(SW.LEAP_STEPS).map(([cost, factor]) => {
    const own = Number(sys.leap?.[cost]);
    return [cost, Math.max(0, Number.isFinite(own) ? own : Math.floor(speed * factor) - loadStrain)];
  }));
  const { bonus, marks } = speedBonus(actor);
  return {
    speed, move: Math.max(0, speed + ((speed > 0) ? bonus : 0)),
    step: Math.max(0, step), rush: Math.max(0, rush), crawl: Math.max(0, crawl), leap, loadStrain, moveMarks: marks
  };
}

/** The `Speed` bonuses the rules put on a Move (0.15.0), as feet, with the marks they ask for. */
function speedBonus(actor) {
  if (!actor?.system?.rules || (actor.type === "npc")) return { bonus: 0, marks: [] };
  try {
    const { applied, marks } = ruleModifiers(actor, {
      kind: "move", slug: "", item: null, rank: "untrained", threat: null, other: null,
      scene: sceneContextFor(actor), encounter: encounterContext()
    });
    const total = applied.length ? SW.resolveModifiers(applied).total : 0;
    return { bonus: Number.isFinite(total) ? total : 0, marks: marks ?? [] };
  } catch (err) {
    console.error("STARWROUGHT | the Speed rules could not be read", err);
    return { bonus: 0, marks: [] };
  }
}

// WHAT A DISTANCE COSTS is ../rules/move-kinds.mjs since 0.43.0 (`classifyMove` for a drag with
// nothing selected, `chosenMove` for one with a Rush, a Leap or a Squeeze selected), where the
// self-test drives it. It was here through 0.42.0, read a long straight drag as a Rush by itself,
// and could not be tested.

/* -------------------------------------------- */
/*  Charging a move                             */
/* -------------------------------------------- */

/**
 * `preMoveToken` runs on the client that started the move, before it lands, so the pips are right
 * by the time the token stops. It may return false to block a move, and since 0.5.3 it does, in
 * one case: a drag at your own Opportunity that is more than one Maneuver's worth of movement
 * (PHB v4.10, one Maneuver per Opportunity; Mike, 2026-10-01: "we should not be able to Move more
 * than our Speed at one time, in combat"). Everything else here reports rather than rules.
 */
function onTokenMoves(token, movement, options) {
  if (options?.swNoCost) return;
  if (["undo", "paste"].includes(movement.method)) return;

  const actor = token.actor;
  if (!actor?.system) return;

  // A path a region or a waypoint splits into pieces arrives as several updates under one movement
  // id or chain; the first carries the pending remainder, so it paid for the whole and passed
  // the gate for the whole. Asked BEFORE the gate since 0.24.0: through 0.23.1 the later piece of
  // an off-turn drag the GM had approved found the permit spent, asked the GM again and was
  // refused, leaving the token at its first waypoint, already charged for the whole path.
  if (charged.has(movement.id) || movement.chain?.some(id => charged.has(id))) {
    // The later piece is the same movement to the ruler too.
    const first = [movement.id, ...(movement.chain ?? [])].find(id => madeAs.has(id));
    if (first && !madeAs.has(movement.id)) rememberMove(movement.id, { ...madeAs.get(first) });
    return;
  }

  // A Move made as part of a Maneuver (0.24.0; ../rules/maneuver-move.mjs): the user's own, paid
  // for when Move Together was used, or the ally's, permitted by it.
  const offered = maneuverMoveOf(token);
  // What the path is, read once, and only when something asks.
  let pathFacts = null;
  const pathRead = () => {
    if (!pathFacts) {
      const measuredFeet = pathFeet(movement);
      pathFacts = {
        feet: measuredFeet, lying: lyingFor(actor), numbers: movementNumbers(actor),
        terrain: measuredFeet.cost > measuredFeet.distance + 0.01
      };
    }
    return pathFacts;
  };
  // A STEP THAT IS A PART OF A MANEUVER GIVES WAY (0.52.0, the review; ruling 603;
  // ../rules/parts.mjs, `stepYields`): to a movement the mover selected, and to a drag that is no
  // Step. Such a drag is read from here on exactly as if the row had not been used (it asks the
  // GM outside the Opportunity, it pays for itself, the cap binds it), and the Step stays to be
  // made, which the move's card says. Through the first cut it was refused, and since nothing
  // gives a row's parts up, a mover with a Step still to make could make no other movement.
  let stepStands = null;
  if (isStepPart(offered)) {
    const p = pathRead();
    const plain = (p.feet.cost >= 0.5)
      ? classifyMove(p.feet.cost, p.numbers, { terrain: p.terrain, cannot: p.lying.cannot, legless: p.lying.legless }) : null;
    if (stepYields(offered, { selected: !!selectionOf(token), kind: plain?.kind ?? "" })) stepStands = offered;
  }
  const held = stepStands ? null : offered;

  // Only a Move at your own Opportunity is a Maneuver. Anything else (the GM repositioning a
  // token, a Step handed out by a Defense result, forced movement) costs nothing here. Since
  // 0.19.0 a player's drag of their combatant outside its Opportunity is refused and asks the GM
  // (the gate in documents/actor/actions.mjs; Mike, playtest); a drag the GM approved goes
  // through once, charged as a Move at the Opportunity would be.
  let combatant = opportunityOf(token);
  let permit = false;
  // A player's drag outside the Opportunity with no leave yet: refused below, and it asks the GM.
  let asking = false;
  if (!combatant && held) {
    // The Maneuver's Move asks nobody: its Maneuver was the asking. The gate is not touched, so
    // an approval the GM gave this fighter for something else is not spent on it; and the GM's own
    // drag of the token counts as the Move too, where any other drag of the GM's is free.
    combatant = combatantOf(token);
    if (!combatant) return;
  } else if (!combatant && paidChoice(token)) {
    // A selection paid for as it was made (0.48.0: a Sneak) asks nobody either: its row passed
    // the gate and paid when it was rolled.
    combatant = combatantOf(token);
    if (!combatant) return;
  } else if (!combatant) {
    const waiting = combatantOutOfTurn(token);
    if (!waiting) return;
    // The GM's approval is spent below, once the drag is known to stand (0.24.0): through 0.23.1
    // it was spent here, so a drop the cap then refused, or a twitch under half a foot, used it up.
    if (actor.canActNow()) {
      combatant = waiting;
      permit = true;
    } else asking = true;
  }

  // WHAT WAS SELECTED FOR THIS DRAG (0.43.0; ruling 455): a Rush, a Leap or a Squeeze, or a
  // Prepared Leap whose time has come. Nothing for a Move made as part of a Maneuver, which wins
  // (ruling 465), and nothing for a drag that is about to ask the GM.
  const selection = (held || asking) ? null : selectionOf(token);
  const { feet, lying, numbers, terrain } = pathRead();
  // WHAT THE MOVER CANNOT DO BEATS A SELECTION (ruling 461, the Prone row: "The only Move action
  // you may take is Crawl"; since 0.45.0 any Condition's `CANNOT` or `MUST`): a selection of a
  // kind the mover cannot make is set aside and the drag is read with nothing selected, a Crawl
  // for a Prone mover. A selection made before the Condition went on is dropped; a Prepared Leap
  // stands, since its actions are paid, until the mover may Leap again, abandons it, or the
  // round ends. A mover with no Speed left is answered the same (`lyingFor`).
  // A Sneak is a Move to whatever forbids movement (0.48.0; ../rules/move-kinds.mjs, `movesAs`).
  const barred = !selection ? null : lying.legless ? { legless: true, by: null }
    : lying.cannot[movesAs(selection.kind)] ? { legless: false, by: lying.cannot[movesAs(selection.kind)] } : null;
  const dropped = barred ? { ...selection, ...barred } : null;
  const chosen = dropped ? null : selection;
  // A Leap is measured in plain feet (ruling 459); everything else by its cost, terrain counted,
  // and so is the Crawl a Leap was set aside for.
  const length = (chosen?.kind === "leap") ? feet.distance : feet.cost;
  // Under half a foot nothing moved that the system counts: a twitch, or a displacement, which
  // costs nothing and is Foundry's own forced movement.
  const moved = length >= 0.5;

  // WHAT THE DRAG IS, read BEFORE the GM is asked for leave (0.45.0): the selected Maneuver,
  // however short the drag (ruling 463), or with nothing selected a Crawl, a Step or a Move by
  // what the mover cannot do (../rules/move-kinds.mjs). As the Maneuver's Move it is a Move
  // however short (a Step only with the alteration; a Crawl stays a Crawl), and the user's is
  // one Move's worth cheaper.
  const straight = isStraight(token, movement, feet.distance);
  const capOn = setting("capMoves", true);
  let move = null;
  if (moved && chosen) {
    move = chosenMove(feet.cost, chosen, numbers, { straight, distance: feet.distance });
  } else if (moved) {
    const classified = classifyMove(feet.cost, numbers, { terrain, cannot: lying.cannot, legless: lying.legless });
    move = held ? asManeuverMove(classified, held, { cannot: lying.cannot }) : classified;
  }
  // WHAT A CONDITION ADDS (0.53.0; ruling 608): a drag whose row carries a trait the mover's
  // Condition names costs that much more for each use it is charged for, in `charge` alone, so
  // the cap and the count of Moves are the row's own (../rules/move-kinds.mjs, `withRaise`). Paid
  // in full, never Prepared: an unselected drag has already happened, and a selected one whose
  // price reached three was Prepared when it was selected (documents/actor/moving.mjs). Only
  // while actions are counted: with the setting off a drag spends nothing.
  if (move && (move.kind !== "none") && setting("trackActions", true)) {
    const raise = dragRaise(actor, move.kind);
    if (raise.extra) move = withRaise(move, raise.extra, raise);
  }

  // A DRAG THE MOVER'S CONDITION FORBIDS IS REFUSED (0.45.0, rulings 488 to 490; through 0.44.0
  // a Supine mover's, by name: ruling 454, the Supine row's "You may not take Move actions").
  // Whatever "Cap moves" says, and BEFORE the GM is asked for leave the mover could not use.
  // FORCED MOVEMENT STAYS POSSIBLE (ruling 467): a displacement is passed above, a GM's drag
  // outside the creature's Opportunity never gets here, and at its own Opportunity a GM with
  // Foundry's Unconstrained Movement on (`constrainOptions.ignoreCost`, a GM's alone) drags it
  // free and unread.
  if (move?.kind === "none") {
    if (movement.constrainOptions?.ignoreCost === true) return;
    ui.notifications.warn(forbiddenWords(actor.name, move.refused, move.wanted));
    // A selection made before the Condition went on is dropped with the refusal: it is of a kind
    // the mover cannot make. A Prepared Leap stays Prepared, its actions being paid.
    if (dropped?.source === "choice") {
      consumed.add(selectionKey(token.id, dropped));
      if (consumed.size > 500) consumed.clear();
      clearChoice(actor, dropped.nonce).catch(err => console.error("STARWROUGHT | a selection the mover cannot make could not be dropped", err));
    }
    return false;
  }
  if (asking) {
    actor.mayActNow({ label: localize("STARWROUGHT.Opportunity.aMove") })
      .catch(err => console.error("STARWROUGHT | the move's request could not be posted", err));
    return false;
  }
  if (!moved) return;

  if (chosen) {
    // A limit the selected Maneuver breaks refuses the drop while the cap is on, and the
    // selection stays for another try (ruling 462); with the cap off it is charged as selected
    // and its card says what it broke.
    if (move.broke && capOn) {
      // A Prepared Leap is not cancelled by selecting it again: it is abandoned, from its card.
      // Nor is a selection that was paid for as it was made (0.48.0: a Sneak): using its row
      // again abandons it, and the actions stay spent.
      const key = (chosen.source === "prepared") ? "STARWROUGHT.Actions.preparedRefused"
        : chosen.prepaid ? "STARWROUGHT.Actions.paidRefused" : "STARWROUGHT.Actions.chosenRefused";
      ui.notifications.warn(format(key, { name: actor.name, why: brokeWords(move), what: chosenRow(move) }));
      return false;
    }
  } else {
    // (A STEP THAT IS A PART OF A MANEUVER IS A STEP, 0.52.0, ruling 603: a drag that is anything
    // more was refused here through the first cut. It gives way above instead, `stepStands`.)
    // One Maneuver per Opportunity: a drag is one Step, one Move or one Crawl. A second Move's
    // worth is refused before the token lands (the ruler painted those squares red on the way),
    // and the mover is told how far one Move carries them, and that a longer straight line is a
    // Rush to select first. The world setting `capMoves` switches the refusal off and restores
    // the 0.5.2 card that counted the Moves for the table.
    if (moveCapped(move) && capOn) {
      // The Move parts of a Maneuver that follow one another are one drag's worth together
      // (0.52.0): the refusal names how far they carry, where it said one Move's Speed.
      const run = ((held?.role === "part") && (move.kind === "move")) ? Math.max(1, Math.floor(Number(move.parts) || 1)) : 1;
      if (run > 1) {
        ui.notifications.warn(format("STARWROUGHT.Parts.movesCapped", {
          name: actor.name, from: held.record.name, n: run, reach: numbers.speed * run, feet: Math.round(feet.cost)
        }));
        return false;
      }
      const key = (move.kind === "crawl") ? "STARWROUGHT.Actions.crawlCapped" : "STARWROUGHT.Actions.moveCapped";
      ui.notifications.warn(format(key, {
        name: actor.name, feet: Math.round(feet.cost), speed: numbers.speed, crawl: numbers.crawl, rush: numbers.rush
      }));
      return false;
    }
  }

  charged.add(movement.id);
  if (charged.size > 500) charged.clear();
  rememberMove(movement.id, move);
  if (permit) {
    actor.mayActNow({ label: localize("STARWROUGHT.Opportunity.aMove") })
      .catch(err => console.error("STARWROUGHT | the move's permit could not be spent", err));
  }
  // Every part this drag makes is begun on this client now (0.52.0: "Move twice" in one drag is
  // two), so the next drag reads on past them before their mark has landed (`partMoveOf`).
  const beganKeys = [];
  if (held?.role === "part") {
    for (let i = 0; i < Math.max(0, Math.floor(Number(move.parts) || 0)); i++) {
      beganKeys.push(`${held.record.nonce}:${token.id}:${held.index + i}`);
    }
  } else if (held) {
    beganKeys.push(heldKey(held, token.id));
  }
  for (const key of beganKeys) begun.add(key);
  if (begun.size > 500) begun.clear();
  // The selection is used by this drag, and this client says so at once: the flag comes off, and
  // a Prepared Leap is settled, only after the drop. A Prepared Leap the mover could not make is
  // not used.
  const used = chosen ?? ((dropped?.source === "choice") ? dropped : null);
  if (used) {
    consumed.add(selectionKey(token.id, used));
    if (consumed.size > 500) consumed.clear();
  }
  chargeMovement({ token, movement, actor, combatant, move, feet, length, numbers, held, selection: chosen, dropped, stepStands }).catch(err => {
    console.error("STARWROUGHT | could not charge a move", err);
    // A part whose charge failed is read from its record again (the review of 0.52.0): the key
    // said "made" on this client alone, and would have kept the part from every later drag.
    if (held?.role === "part") for (const key of beganKeys) begun.delete(key);
  }).finally(() => {
    // A Prepared Leap's key names no one use of it (a preparation carries no nonce), so it never
    // outlives the charge, however that ended (the review of 0.43.0): left behind by a throw, it
    // would have kept every later Running Long Jump of this token unread on this client.
    if (chosen?.source === "prepared") consumed.delete(selectionKey(token.id, chosen));
  });
}

/**
 * The combatant whose Opportunity it is, when that is this token's: a started encounter on the
 * token's scene, with the token (or its actor) the current combatant. Null at any other time. The
 * ruler asks the same question, so it is asked here once.
 * @param {TokenDocument} token
 * @returns {Combatant|null}
 */
export function opportunityOf(token) {
  const actor = token?.actor;
  if (!actor) return null;
  const combat = game.combat;
  if (!combat?.started) return null;
  if (combat.scene && (combat.scene.id !== token.parent?.id)) return null;
  const combatant = combat.getCombatantsByToken(token.id)[0] ?? combat.getCombatantsByActor(actor)[0] ?? null;
  if (!combatant || (combat.combatant?.id !== combatant.id)) return null;
  return combatant;
}

/**
 * This token's combatant in the started encounter on its scene when it is NOT its Opportunity and
 * the mover is a player (0.19.0): the drag the Opportunity gate asks the GM about. Null for the
 * GM's own drags, a token outside the encounter, or the current combatant (`opportunityOf`).
 * @param {TokenDocument} token
 * @returns {Combatant|null}
 */
function combatantOutOfTurn(token) {
  if (game.user.isGM) return null;
  const actor = token?.actor;
  const combat = game.combat;
  if (!actor || !combat?.started) return null;
  if (combat.scene && (combat.scene.id !== token.parent?.id)) return null;
  const combatant = combat.getCombatantsByToken(token.id)[0] ?? combat.getCombatantsByActor(actor)[0] ?? null;
  if (!combatant || (combat.combatant?.id === combatant.id)) return null;
  return combatant;
}

/**
 * Would a drag of this token that its mover's Condition forbids be refused (0.45.0; a Supine
 * mover's since 0.43.0, ruling 454, when this was `supineBinds`; the review)? Wherever
 * the hook above gets as far as asking: at the token's own Opportunity, for a Move made as part of
 * a Maneuver, and for a player's drag outside the Opportunity, with the GM's leave or without it
 * (the refusal comes before the GM is asked). Never for a GM with Foundry's Unconstrained Movement
 * on, whose drag is free and unread (ruling 467). The ruler asks this, so its label and the drop
 * agree in those two corners as well.
 * @param {TokenDocument} token
 * @returns {boolean}
 */
export function refusalBinds(token) {
  let unconstrained = false;
  try {
    unconstrained = game.user.isGM && (game.settings.get("core", "unconstrainedMovement") === true);
  } catch {
    unconstrained = false;
  }
  if (unconstrained) return false;
  return !!(opportunityOf(token) || maneuverMoveOf(token) || combatantOutOfTurn(token));
}

/**
 * Does the one-Maneuver cap bind this token right now: the setting on, and a drag of it would be
 * read (`dragIsRead`: its own Opportunity, a Move it is making as part of a Maneuver, which is one
 * Move wherever it is made, or since 0.43.0 a drag outside its Opportunity that the GM allowed).
 */
export function moveCapApplies(token) {
  return setting("capMoves", true) && dragIsRead(token);
}

/**
 * Take the selection off the mover (0.43.0): the drag that used it, or a second click on the row.
 * By its nonce, so a selection made since is left alone.
 * @param {Actor} actor
 * @param {string} [nonce]  Empty to clear whatever is there.
 */
export async function clearChoice(actor, nonce = "") {
  const record = actor?.getFlag?.(SW.SYSTEM_ID, CHOICE_FLAG);
  if (!record || (nonce && (record.nonce !== nonce))) return;
  if (!(actor.isOwner || game.user.isGM)) return;
  await actor.update({ [`flags.${SW.SYSTEM_ID}.-=${CHOICE_FLAG}`]: null }, { swAnnounced: true });
}

/**
 * The row a drag is the use of, used (0.43.0; ruling 456): the row a Rush, a Leap or a Squeeze was
 * selected from, else the row the system runs for the kind the drag was read as (the mover's own
 * copy before the Basic Maneuver; helpers/content.mjs, `findNative`). Its `APPLY` and
 * `REMOVE` lines about the mover that wait on no result are applied (`SwItem#applyOnUse`), with
 * the version of the Maneuver for any `IF: COST(<n>)` line.
 * @returns {Promise<{carries: boolean, words: string[]}>}  `carries`: the row has such a line at all.
 */
async function useRow(actor, move, selection) {
  // A SNEAK'S ROW WAS USED AT ITS ROLL (0.48.0): paid, counted and rolled there, with its own
  // lines landing by the roll's road. The drag is the rest of that use, never a second one.
  if (move.kind === "sneak") return { carries: false, words: [] };
  let row = null;
  if (selection?.itemUuid) {
    try { row = await fromUuid(selection.itemUuid); } catch { row = null; }
  }
  if (!row) {
    const { findNative } = await import("../helpers/content.mjs");
    row = await findNative(actor, move.kind, { anywhere: false });
  }
  const lines = !row ? [] : (row.system?.rules ?? []).filter(rule => rule?.kind === "apply");
  if (!lines.length || (typeof row.applyOnUse !== "function")) return { carries: false, words: [] };
  // `carries` (ruling 469) is "the row puts something ON the mover with the drag": an APPLY about
  // the mover that waits on no result. A row with only a REMOVE, a line about a target or a line
  // that waits on a result does not silence the Rush card's reminder (the review of 0.43.0).
  const waits = rule => [].concat(rule.when ?? []).some(w => !!w?.outcome);
  const carries = lines.some(rule => (rule.op === "apply") && (rule.who !== "target") && !waits(rule));
  // The version of the Maneuver, never a raised price (ruling 380).
  const cost = chosenCost(move.kind, move.version);
  return { carries, words: await row.applyOnUse(actor, { cost }) };
}

/** Spend the actions a move costs, use its row, say so, and offer the Intercepts it provokes. */
async function chargeMovement({ token, movement, actor, combatant, move, feet, length = null, numbers, held = null, selection = null, dropped = null, stepStands = null }) {
  const tracking = setting("trackActions", true);
  const measured = Number.isFinite(length) ? length : feet.cost;

  // THE SELECTION IS USED UP FIRST (0.43.0): its flag comes off before anything that can fail, so
  // a spend that throws cannot leave a Rush selected for the next drag.
  const spentChoice = [selection, dropped].find(s => s?.source === "choice");
  if (spentChoice) {
    await clearChoice(actor, spentChoice.nonce).catch(err => console.error("STARWROUGHT | the selection could not be cleared", err));
  }

  // The Bind (0.27.0; PHB v4.25, Ending a Bind: "Either participant Moves or Steps, unless an
  // ability expressly preserves the Bind"; ruling 269). This is a fighter's own movement, the one
  // kind that ends its Bind, and it does so whatever the tracking setting says: with no move card
  // to carry the line, the Bind's own card says it.
  // The Bind's own card says the ending when the move's card cannot: with tracking off there is
  // none, and an adversary's is whispered to the GM (`tableFor`), where a player whose Bind just
  // ended would read nothing (the review of 2026-11-15).
  const bound = await settleBindOnMove({ token, movement, actor, move, announce: !tracking || !actor.announcesSpends })
    .catch(err => { console.error("STARWROUGHT | the Bind could not be settled for a move", err); return null; });

  // WHAT LASTS "UNTIL: movement" ENDS HERE (0.47.0; rulings 520 and 526): Taking Cover, by the
  // Bind's own rule for what a creature's own movement is, since both are reached only for a
  // drag the system counts as that (never a push, an undo, a GM's off-turn repositioning). It
  // runs BEFORE the row's own lines land below, so a movement row that puts such an Effect on
  // does not end it with the same drag. Said on the move's card where that card is the table's,
  // as the Bind's ending is; on a card of its own otherwise.
  const onMoveCard = tracking && !!actor.announcesSpends;
  const ended = await endEventWindows(actor, "movement", { quiet: onMoveCard })
    .catch(err => { console.error("STARWROUGHT | what a move ends could not be ended", err); return []; });

  // The move has been allowed to happen. spendActions announces an overspend in chat rather than
  // refusing: the token is where the player put it, and the arithmetic reports rather than rules.
  // The `trackActions` world setting switches off the spending and its card, nothing else.
  if (tracking) {
    // The move's own card carries the actions-left line, so the spend posts no card of its own;
    // it is awaited so the card reads the count after the spend. The user's Move as part of a
    // Maneuver was paid for at the click (0.24.0), and a Prepared Leap when it was selected
    // (0.43.0), so only what lies beyond that is spent here.
    const cost = move.charge ?? move.actions;
    if (cost > 0) await actor.spendActions?.(cost, { label: moveLabel(move, measured), announce: false });
  }

  // A PREPARED LEAP IS FINISHED BY ITS DRAG (0.43.0, ruling 468): the reserve is spent and
  // Preparing ends, whatever the tracking setting says now.
  if (selection?.source === "prepared") {
    try {
      await actor.settlePreparation?.();
    } catch (err) {
      console.error("STARWROUGHT | the Prepared Leap could not be settled", err);
    }
    consumed.delete(selectionKey(token.id, selection));
  }

  // THE ROW'S OWN LINES (ruling 456), once the drag has stood and its cost is paid: before the
  // card, which says them, and before the Intercept is offered, whose card says a Rusher is
  // Off-Guard against it.
  const applied = await useRow(actor, move, selection).catch(err => {
    console.error("STARWROUGHT | the row a move is the use of could not be used", err);
    return { carries: false, words: [] };
  });

  if (tracking) {
    game.combat?.registerAction?.(combatant);
    // A Step its Maneuver still names, which this drag was not (0.52.0, ruling 603): said, so
    // the table knows the Step is still to make and that this movement paid for itself.
    const said = maneuverNotes(token, movement, held, move) ?? (stepStands ? {
      notes: [format("STARWROUGHT.Parts.stepStands", { from: escapeHTML(stepStands.record?.name ?? "") })], paid: false
    } : null);
    // What the move ended (the Bind, 0.27.0; what lasted until movement, 0.47.0).
    const more = [...(bound?.note ? [bound.note] : []), ...(onMoveCard ? ended.map(text => escapeHTML(text)) : [])];
    const notes = more.length ? { notes: [...(said?.notes ?? []), ...more], paid: said?.paid === true } : said;
    await announceMove(actor, move, measured, numbers, notes, { close: bound?.close === true, applied, dropped });
  } else if (applied.words.length) {
    // With no move card to carry them, what the row put on is said on a small card of its own.
    await postCard(actor, cardHtml({
      root: "sw-move-card", actorUuid: actor.uuid, glyph: "", title: moveTitle(move),
      lines: applied.words.map(text => escapeHTML(text))
    }), { whisper: tableFor(actor) });
  }

  // The Maneuver's Move has been made (0.24.0): said on the record, whatever the tracking setting,
  // or a table that counts by hand would be given the same Move again.
  if (held) {
    await markManeuverMove(actor, held, move).catch(err => console.error("STARWROUGHT | the Maneuver's Move could not be marked as made", err));
  }

  // A FIRST or ONCE `Speed` rule that lengthened this Move is remembered now (0.15.0, ruling 181):
  // a Step or a Rush first leaves the foot unspent, since the book's word is "Move".
  if ((move.kind === "move") && numbers.moveMarks?.length) {
    await writeRuleMarks(actor, numbers.moveMarks).catch(err => console.error("STARWROUGHT | the Speed rule marks could not be written", err));
  }

  // A Step never provokes an Intercept, and neither does a Crawl. A Move may, and so may a Rush,
  // a Leap and a Squeeze (ruling 464). The offer is a rules prompt, not a spend, so it does not
  // depend on the tracking setting.
  if (PROVOKING_KINDS.includes(move.kind)) offerIntercepts(token, movement, actor, move);

  // WHO PERCEIVES THE MOVER NOW (0.48.0; rulings 537, 548, 550 and 551): the one writer of
  // awareness, the GM's client, is told the move was made, with the Sneak's roll when it was one,
  // and settles it once for the whole move. After the Intercepts are offered, which go by what
  // each foe knew as the move began. Never awaited, and whatever the tracking setting says.
  tellOfMove({ token, movement, selection });

  // THE NEXT PART OF THE MANEUVER (0.52.0; rulings 597 and 599): this drag was a Move or a Step
  // its row named, and what the row names next is started on this client, the one that dragged:
  // a Strike's chooser, or a Maneuver's own use. Last, and never awaited: a chooser left open
  // must hold up neither the Intercept above nor the next drag.
  if ((held?.role === "part") && (move.parts > 0)) {
    import("./item.mjs")
      .then(({ SwItem }) => SwItem.continueParts(held.holder ?? actor))
      .catch(err => console.error("STARWROUGHT | the next part of a Maneuver could not be started", err));
  }
}

/**
 * Tell the one writer of awareness that a fighter has made a move of its own (0.48.0). Only when
 * there is something the move could change: the mover is not Observed by everybody (a record on
 * its token, or one of the three statuses), or the move was a Sneak. With no GM connected nothing
 * is settled (ruling 552), and a plain move says nothing of it.
 * @param {object} spec
 * @param {TokenDocument} spec.token
 * @param {object} spec.movement             The movement `preMoveToken` was handed.
 * @param {object|null} [spec.selection]     The selection the drag used, when it was one.
 */
function tellOfMove({ token, movement, selection = null }) {
  try {
    const sneak = (selection?.kind === "sneak")
      ? { card: String(selection.card ?? ""), creep: selection.version === CREEP, itemUuid: String(selection.itemUuid ?? "") }
      : null;
    const known = awarenessOf(token);
    const tracked = !!sneak || (baselineFor(token) !== "observed")
      || Object.keys(known?.to ?? {}).length > 0 || Object.keys(known?.wf ?? {}).length > 0;
    if (!tracked) return;
    const end = movement.pending?.waypoints?.at(-1) ?? movement.destination ?? null;
    const destination = end ? { x: Number(end.x) || 0, y: Number(end.y) || 0, elevation: Number(end.elevation) || 0 } : null;
    import("./awareness-settle.mjs")
      .then(({ requestMoveSettle }) => requestMoveSettle({ token, movementId: movement.id ?? null, destination, sneak }))
      .catch(err => console.error("STARWROUGHT | who perceives the mover could not be settled", err));
  } catch (err) {
    console.error("STARWROUGHT | the GM's client could not be told of a move", err);
  }
}

/**
 * What a fighter's own movement does to the Bind it is in (0.27.0; rulings 269, 277, 278), on the
 * mover's client, which may write the mover (its owner dragged it, or the GM did):
 *  - a CLOSE: the Controller's Step that ends nearer the foe keeps the Bind (the row: "Step toward
 *    that foe. The Bind does not end due to this movement"). No click names it; the Step is the
 *    Close, at the Step's own cost, which is why the Close row pays nothing by itself
 *    (`RESOLVERS.close`, documents/maneuvers.mjs);
 *  - the larger of two fighters two or more Sizes apart keeps the Bind ("The larger creature can
 *    Move without first breaking the Bind");
 *  - any other Move, Step, Rush or Crawl ends it, by the Bind's identity, so a drag that lands late
 *    cannot clear a Bind formed since.
 * Reached only for a drag the system counts as the fighter's own movement (`onTokenMoves`): giving
 * ground, an undo, a GM's off-turn repositioning and a token outside the encounter never get here,
 * and those are the table's, with End Bind.
 *
 * "Nearer" is centre to centre: adjacent fighters' footprints cannot get nearer on the grid, and a
 * Step that walks round the foe at the same distance is no Close. Between the middles of the two
 * BODIES since 0.42.0 (canvas/geometry.mjs, `endsNearer`; ruling 445), so a Step up toward a
 * partner overhead is a Close and a Step that only climbs away from one is not.
 * @returns {Promise<{note: string, close: boolean}|null>}  The line for the move's card.
 */
async function settleBindOnMove({ token, movement, actor, move, announce = false }) {
  const bind = actor.system?.bind;
  if (!bind?.state || !actor.isOwner) return null;
  const partner = resolveBindPartner(bind.partnerUuid);
  const other = partner?.getActiveTokens?.(false, true).find(t => t.parent === token.parent) ?? null;
  let towardPartner = false;
  if (other) {
    try {
      const end = movement.pending?.waypoints?.at(-1) ?? movement.destination;
      towardPartner = endsNearer(token, movement.origin, end, other);
    } catch (err) {
      console.warn("STARWROUGHT | whether the move closes on the Bind's partner could not be measured", err);
    }
  }
  const plan = movementBindPlan({
    bind,
    kind: move.kind,
    towardPartner,
    sizeGap: sizeGap(actor.system.size, partner?.system?.size),
    moverIsLarger: isLarger(actor.system.size, partner?.system?.size)
  });
  const names = { name: escapeHTML(actor.name), partner: escapeHTML(partner?.name ?? localize("STARWROUGHT.Bind.unknownPartner")) };
  if (plan.close) return { note: format("STARWROUGHT.Bind.closeKept", names), close: true };
  if (plan.larger) return { note: format("STARWROUGHT.Bind.largerMoves", names), close: false };
  if (!plan.ends) return null;
  const ended = await actor.endBind({ id: bind.id ?? "", reason: "moved", announce });
  return ended ? { note: format("STARWROUGHT.Bind.endedByMove", names), close: false } : null;
}

/**
 * Say that the Maneuver's Move has been made (0.24.0, ruling 244): the user's on the record itself
 * (`moved`, with every other key written again, since a flag update merges), the ally's on the
 * ally's own actor (`maneuverMoved: { nonces }`, the uses it has moved for: two fighters may permit
 * the same ally in one Opportunity, and a mark of one nonce would forget the first on the second),
 * which is the one thing the ally's client may write. The mover's client writes when it may: the
 * mover's owner, or the GM who dragged the token.
 */
async function markManeuverMove(actor, held, move = null) {
  // A PART OF THE MOVER'S OWN MANEUVER (0.52.0; ../rules/parts.mjs): made on the record, with
  // every part before it that was passed over. Read again as it is written, since a Strike may
  // have moved the record meanwhile; a drag that was not the part after all marks nothing.
  if (held.role === "part") {
    if (!(move?.parts > 0)) return;
    const holder = held.holder ?? actor;
    // As many parts as the drag was Moves long: "Move twice" in one drag makes both. Through the
    // one writer (./parts.mjs), on the record as it stands when its turn comes.
    await writeParts(holder, now => ((now && (now.nonce === held.record.nonce) && (now.parts?.[held.index]?.state === "pending"))
      ? withPartsMade(now, held.index, move.parts) : null));
    return;
  }
  if (held.role === "user") {
    const holder = held.holder ?? actor;
    if (!(holder.isOwner || game.user.isGM)) return;
    await holder.setFlag(SW.SYSTEM_ID, MOVE_RECORD_FLAG, { ...held.record, moved: true });
    return;
  }
  if (!(actor.isOwner || game.user.isGM)) return;
  await actor.setFlag(SW.SYSTEM_ID, MOVE_USED_FLAG, withUsed(actor.getFlag(SW.SYSTEM_ID, MOVE_USED_FLAG), held.record.nonce));
}

/**
 * What the move's card says of the Maneuver it is part of (0.24.0): whose Maneuver, that the
 * user's Move was paid for when it was used, and, for the one permitted, how far from the user it
 * ends when that is farther than the Maneuver's `FOR` range (Move Together: "It must finish
 * adjacent to you"). Said, not enforced. The end is measured from the drag's destination, since
 * the document still holds the origin while this hook runs.
 * @returns {{notes: string[], paid: boolean}|null}
 */
function maneuverNotes(token, movement, held, move = null) {
  if (!held) return null;
  // A part of the mover's own Maneuver (0.52.0): whose part it is, and that the row's use paid.
  if (held.role === "part") {
    if (!(move?.parts > 0)) return null;
    return {
      notes: [format("STARWROUGHT.Parts.moveNote", {
        from: escapeHTML(held.record.name ?? ""),
        part: `${escapeHTML(held.part?.name ?? "")}${(move.parts > 1) ? ` ×${move.parts}` : ""}`
      })],
      paid: true
    };
  }
  const from = escapeHTML(held.record.from || localize("STARWROUGHT.Opportunity.aManeuver"));
  const user = escapeHTML(held.holder?.name ?? "");
  const notes = [];
  if (held.role === "user") {
    notes.push(format("STARWROUGHT.Actions.maneuverMoveUser", { from }));
  } else {
    notes.push(format("STARWROUGHT.Actions.maneuverMoveAlly", { from, user }));
    const range = held.record.range;
    const other = token.parent?.tokens?.get(held.record.userTokenId) ?? null;
    if (Number.isFinite(range) && other) {
      try {
        const end = movement.pending?.waypoints?.at(-1) ?? movement.destination;
        const gap = gapBetween(bodyOf(token, end), other);
        if (gap > range + 1e-6) {
          notes.push(format("STARWROUGHT.Actions.maneuverMoveApart", { feet: Math.round(gap), user, from }));
        }
      } catch (err) {
        console.warn("STARWROUGHT | the end of the Maneuver's Move could not be measured", err);
      }
    }
  }
  return { notes, paid: held.role === "user" };
}

/** Feet, as cost (terrain counted) and as plain distance, for the whole path this move begins. */
function pathFeet(movement) {
  const part = segment => {
    if (!segment) return { cost: 0, distance: 0 };
    const distance = Number(segment.distance) || 0;
    const cost = Number.isFinite(segment.cost) ? segment.cost : distance;
    return { cost, distance };
  };
  const passed = part(movement.passed);
  const pending = part(movement.pending);
  return { cost: passed.cost + pending.cost, distance: passed.distance + pending.distance };
}

/** Is the path one straight line? Measured the grid's way, so exact diagonals count as straight. */
function isStraight(token, movement, distance) {
  try {
    const end = movement.pending?.waypoints?.at(-1) ?? movement.destination;
    const from = token.getCenterPoint(movement.origin);
    const to = token.getCenterPoint(end);
    const direct = canvas.grid.measurePath([from, to]).distance;
    return distance <= direct + 0.05;
  } catch {
    return false;
  }
}

/** What the spend is called on an overspend card. */
function moveLabel(move, feet) {
  const key = {
    crawl: "STARWROUGHT.Actions.crawlSpend",
    step: "STARWROUGHT.Actions.stepSpend",
    rush: "STARWROUGHT.Actions.rushSpend",
    leap: "STARWROUGHT.Actions.leapSpend",
    squeeze: "STARWROUGHT.Actions.squeezeSpend",
    sneak: "STARWROUGHT.Actions.sneakSpend",
    move: "STARWROUGHT.Actions.moveSpend"
  }[move.kind] ?? "STARWROUGHT.Actions.moveSpend";
  // A raised drag says why (0.53.0): "... (Heedless +1)".
  return `${format(key, { feet: Math.round(feet), moves: move.moves })}${(move.raised && move.raisedWords) ? ` (${move.raisedWords})` : ""}`;
}

/** A move by name, for a card with nothing else to say: "Step", "Rush", "Leap: Quick Jump". */
function moveTitle(move) {
  switch (move.kind) {
    case "crawl": return localize("STARWROUGHT.Actions.crawlTitle");
    case "step": return localize("STARWROUGHT.Actions.stepTitle");
    case "rush": return localize("STARWROUGHT.Actions.rushTitle");
    case "leap": return `${localize("STARWROUGHT.Actions.leapTitle")}: ${chosenName(move)}`;
    case "squeeze": return localize("STARWROUGHT.Actions.squeezeTitle");
    case "sneak": return `${localize("STARWROUGHT.Actions.sneakTitle")}: ${chosenName(move)}`;
    default: return localize("STARWROUGHT.Actions.moveTitle");
  }
}

/**
 * The card that says what the move cost, and why. Public for a player's character, the GM's for an adversary.
 * @param {{notes: string[], paid: boolean}|null} [maneuver]  What `maneuverNotes` says when the move
 *        is part of a Maneuver (0.24.0): its lines, and whether the first Move was paid at the click.
 *        Since 0.27.0 the line saying what the move did to the mover's Bind rides in the same list.
 * @param {object} [options]
 * @param {boolean} [options.close]  The Step is a Close (0.27.0): the card is titled for it.
 * @param {{carries: boolean, words: string[]}} [options.applied]  What the row the drag is the use
 *        of put on the mover and took off (0.43.0, `useRow`), and whether it carries such a line.
 * @param {object|null} [options.dropped]  The selection set aside for a mover that could not make it (0.43.0; any Condition's since 0.45.0).
 */
function announceMove(actor, move, feet, numbers, maneuver = null, { close = false, applied = null, dropped = null } = {}) {
  const name = escapeHTML(actor.name);
  const rounded = Math.round(feet);
  const g = SW.ACTION_GLYPHS;
  let glyph;
  let title;
  let text;
  const notes = [];
  // What the mover pays here: everything, or what lies beyond the Move the Maneuver's click paid.
  const paid = maneuver?.paid === true;
  // A raised drag (0.53.0) prints what was spent, and a note below says why.
  const cost = (paid || move.raised) ? (move.charge ?? move.actions) : move.actions;
  switch (move.kind) {
    case "crawl":
      // The final Legs Wound: Prone, cannot Stand, half the Speed the legs had an action (PHB
      // v4.21, Crawl ❶; ruling 138).
      glyph = g[1];
      title = move.moves > 1
        ? format("STARWROUGHT.Actions.crawlTitleMany", { n: move.moves })
        : localize("STARWROUGHT.Actions.crawlTitle");
      text = format("STARWROUGHT.Actions.crawlText", { name, feet: rounded, crawl: numbers.crawl, cost });
      notes.push(localize("STARWROUGHT.Actions.crawlNote"));
      // Said of a drag that is more than one Maneuver; one that makes two Move parts of a Maneuver is not (0.52.0).
      if (moveCapped(move)) notes.push(localize("STARWROUGHT.Actions.moveChainNote"));
      break;
    case "step":
      glyph = g[1];
      // A Close ❶ is the Controller's Step toward the foe (0.27.0, ruling 277).
      title = localize(close ? "STARWROUGHT.Bind.close" : "STARWROUGHT.Actions.stepTitle");
      text = format(paid ? "STARWROUGHT.Actions.stepTextPaid" : "STARWROUGHT.Actions.stepText", { name, feet: rounded, step: numbers.step });
      notes.push(localize("STARWROUGHT.Actions.stepNote"));
      break;
    case "rush":
      glyph = g[SW.RUSH_COST];
      title = localize("STARWROUGHT.Actions.rushTitle");
      text = format("STARWROUGHT.Actions.rushText", { name, feet: rounded, rush: numbers.rush, speed: numbers.speed });
      // THE ROW IS THE WORD (0.43.0, ruling 469): the Rush row's own line puts the Off-Guard on and
      // says so above. Only a row that carries no line keeps the reminder the card always had,
      // which puts nothing on.
      if (!applied?.carries) notes.push(format("STARWROUGHT.Actions.rushOffGuardByHand", { name }));
      notes.push(localize("STARWROUGHT.Actions.rushNote"));
      break;
    case "leap": {
      // A Leap, by its version (0.43.0): one straight line in plain feet. The Running Long Jump
      // was paid for when it was Prepared.
      const version = chosenName(move);
      glyph = g[move.actions] ?? g[1];
      title = `${localize("STARWROUGHT.Actions.leapTitle")}: ${escapeHTML(version)}`;
      text = format((move.prepaid > 0) ? "STARWROUGHT.Actions.leapTextPaid" : "STARWROUGHT.Actions.leapText", {
        name, feet: rounded, version: escapeHTML(version), cost: move.raised ? cost : move.actions
      });
      notes.push(localize("STARWROUGHT.Actions.leapNote"));
      break;
    }
    case "squeeze":
      glyph = g[1];
      title = localize("STARWROUGHT.Actions.squeezeTitle");
      text = format("STARWROUGHT.Actions.squeezeText", { name, feet: rounded });
      notes.push(localize("STARWROUGHT.Actions.squeezeNote"));
      break;
    case "sneak": {
      // A Sneak, by its version (0.48.0): paid for and rolled when it was selected. Who has
      // detected the mover is the GM's to know (ruling 538), so the card says none of it.
      const version = chosenName(move);
      glyph = g[move.actions] ?? g[1];
      title = `${localize("STARWROUGHT.Actions.sneakTitle")}: ${escapeHTML(version)}`;
      text = format("STARWROUGHT.Actions.sneakText", { name, feet: rounded, version: escapeHTML(version), cost: move.actions });
      // An adversary throws no die for its Sneak (ruling 541): the players roll once it has moved.
      notes.push(localize((actor.type === "npc") ? "STARWROUGHT.Actions.sneakNoteAsked" : "STARWROUGHT.Actions.sneakNote"));
      break;
    }
    default:
      glyph = g[1];
      title = move.moves > 1
        ? format("STARWROUGHT.Actions.moveTitleMany", { n: move.moves })
        : localize("STARWROUGHT.Actions.moveTitle");
      text = format("STARWROUGHT.Actions.moveText", { name, feet: rounded, speed: numbers.speed, moves: move.moves, cost });
      // A Move longer than the Speed (0.15.0, a `Speed` rule such as Riverfoot's): say where the feet came from.
      if (Number.isFinite(numbers.move) && (numbers.move !== numbers.speed)) {
        notes.push(format("STARWROUGHT.Actions.moveReachNote", { move: numbers.move, speed: numbers.speed, bonus: numbers.move - numbers.speed > 0 ? `+${numbers.move - numbers.speed}` : String(numbers.move - numbers.speed) }));
      }
      // Said of a drag that is more than one Maneuver; one that makes two Move parts of a Maneuver is not (0.52.0).
      if (moveCapped(move)) notes.push(localize("STARWROUGHT.Actions.moveChainNote"));
      break;
  }
  // A Condition raised what the drag cost (0.53.0; ruling 608): why, and what it came to.
  if (move.raised) {
    notes.unshift(format("STARWROUGHT.Cost.raisedTo", { reason: escapeHTML(move.raisedWhy || move.raisedWords || ""), pays: g[move.charge] ?? String(move.charge) }));
  }
  // A selected drag that broke its limits, charged all the same with "Cap moves" off (ruling 462).
  if (move.broke) notes.push(escapeHTML(brokeWords(move)));
  // A selection set aside: the mover's Condition forbids its kind (ruling 461: a Prone mover's
  // Crawl; any Condition's word since 0.45.0), or the mover has no Speed left.
  if (dropped) {
    const why = dropped.legless ? "noSpeed" : "forbidden";
    notes.unshift(format(`STARWROUGHT.Actions.${why}${(dropped.source === "prepared") ? "KeepsPrepared" : "DropsChoice"}`, {
      name, what: escapeHTML(chosenName(dropped)), condition: escapeHTML(SW.conditionLabel(dropped.by ?? ""))
    }));
  }
  // The Maneuver this move is part of comes first among the notes (0.24.0).
  if (maneuver?.notes?.length) notes.unshift(...maneuver.notes);
  // What the row put on the mover and took off (0.43.0), then what the move cost and what is left
  // this round, on the same card (Mike, 2026-10-01).
  const lines = [text, ...(applied?.words ?? []).map(words => escapeHTML(words))];
  const left = actor.actionsLeftLine?.() ?? "";
  if (left) lines.push(`<strong class="sw-actions-left">${left}</strong>`);
  return postCard(actor, cardHtml({
    root: "sw-move-card",
    actorUuid: actor.uuid,
    glyph,
    title,
    lines,
    notes
  }), { whisper: tableFor(actor) });
}

/* -------------------------------------------- */
/*  Intercept                                   */
/* -------------------------------------------- */

/** FRIENDLY and HOSTILE are foes to each other; NEUTRAL and SECRET tokens are nobody's business here. */
function hostileTo(a, b) {
  const D = CONST.TOKEN_DISPOSITIONS;
  return ((a === D.FRIENDLY) && (b === D.HOSTILE)) || ((a === D.HOSTILE) && (b === D.FRIENDLY));
}

/**
 * Offer an Intercept to every hostile token whose Total Reach this move enters from outside
 * (PHB v4.10, Intercept ❶↺: "When a foe Moves from outside your Total Reach to inside it ... make a
 * Quick Strike at the moment they enter. Once per foe per Move."). Only a foe whose Talents grant
 * the Reaction is asked, and only once per foe per move. Withdrawing provokes nothing.
 *
 * The reach is entered in three dimensions since 0.42.0 (ruling 445): the origin and every
 * waypoint carry their elevation (Foundry's do), so a creature that drops into a reach from
 * overhead has entered it, and one that passes 20 ft above a foe has not.
 */
function offerIntercepts(token, movement, actor, move) {
  const scene = token.parent;
  if (!scene || !canvas?.ready || (canvas.scene?.id !== scene.id)) return;
  const origin = bodyOf(token, movement.origin);
  const path = [movement.origin, ...(movement.passed?.waypoints ?? []), ...(movement.pending?.waypoints ?? [])];
  // Where the move ends, which is where it is inside the reach it entered: the token's document
  // reports the place it has glided to so far, so the mover is asked about as it will stand.
  const end = movement.pending?.waypoints?.at(-1) ?? movement.destination ?? null;
  const there = end ? placedAt(token, end) : token;

  for (const foe of scene.tokens) {
    if ((foe.id === token.id) || !foe.actor?.system) continue;
    if (!hostileTo(token.disposition, foe.disposition)) continue;
    if (foe.actor.system.reactions?.intercept !== true) continue;
    const statuses = foe.actor.statuses ?? new Set();
    if (statuses.has("unconscious") || statuses.has("dead")) continue;
    // A foe that cannot see the mover is offered nothing (0.48.0): the mover is Hidden or
    // Undetected to it, by what it knew as the move began (the move is settled after this) and
    // what the light and the fog allow where the move ends. An offer would also tell its player
    // that something is there.
    let unseen = false;
    try { unseen = isUnseen(stateBetween(there, foe)); } catch { unseen = false; }
    if (unseen) continue;

    const reach = Number(foe.actor.system.totalReach ?? reachesOf(foe.actor).total) || 0;
    const before = gapBetween(origin, foe);
    if (before <= reach) continue;
    if (minGapAlongPath(token, path, foe) > reach) continue;

    postInterceptCard({ foe, mover: token, actor, move, reach });
  }
}

/** The foe's longest melee weapon in hand, which is what sets its Total Reach. */
function interceptWeapon(actor) {
  const derived = actor.system.reachWeapon;
  if (derived?.id && actor.items.has(derived.id)) return derived;
  // The same order the data model uses (0.29.0): the longest, a real weapon before the fist on a tie.
  return longestMelee(actor.items
    .filter(i => (i.type === "weapon") && i.system.held && !i.system.isRanged)
    .map(i => ({ item: i, natural: !!i.system.natural, reach: i.system.reach ?? 0 })))?.item ?? null;
}

/** An adversary's longest-reaching attack, with the Threshold the mover's Defense roll meets. */
function interceptAttack(actor) {
  const attack = [...(actor.system.attacks ?? [])]
    .sort((a, b) => (b.reach ?? 0) - (a.reach ?? 0))[0] ?? null;
  if (!attack) return null;
  // The number in effect (0.33.0): the typed Threshold with what the adversary's Conditions put on
  // its attacks, which is what the attack flow resolves against (the model's `inEffect`).
  const threshold = Number(attack.inEffect ?? attack.threshold ?? attack.thresholds?.[0]);
  return { id: attack.id, name: attack.name, threshold: Number.isFinite(threshold) ? threshold : null };
}

function postInterceptCard({ foe, mover, actor, move, reach }) {
  const foeActor = foe.actor;
  const names = { foe: escapeHTML(foe.name), mover: escapeHTML(mover.name) };
  const g = SW.ACTION_GLYPHS;
  // WHAT THE INTERCEPT IS PAID AT (0.53.0; ruling 608): its ❶↺, and what a Condition of the foe's
  // adds for the traits of the Talent that grants it. An adversary's is never raised.
  const price = answerPrice(foeActor, { reaction: "intercept" });
  const cost = `${g[price.n] ?? price.n}${SW.REACTION_GLYPH}`;
  // A Rush and a Leap are named; a Squeeze is a Move through a narrow place.
  const textKey = { rush: "STARWROUGHT.Intercept.rushText", leap: "STARWROUGHT.Intercept.leapText" }[move.kind] ?? "STARWROUGHT.Intercept.moveText";
  const lines = [format(textKey, { ...names, reach })];
  const notes = [localize("STARWROUGHT.Intercept.note")];
  if (price.extra) notes.push(format("STARWROUGHT.Cost.raisedTo", { reason: escapeHTML(price.reason), pays: cost }));
  if (move.kind === "rush") notes.push(format("STARWROUGHT.Intercept.rushNote", names));
  const buttons = [];

  if (foeActor.type === "npc") {
    const attack = interceptAttack(foeActor);
    if (attack && (attack.threshold !== null)) {
      buttons.push({
        action: "intercept", icon: "fa-solid fa-bolt",
        label: format("STARWROUGHT.Intercept.buttonAttack", { cost, attack: escapeHTML(attack.name), threshold: attack.threshold }),
        data: { "attack-id": attack.id, target: mover.id, threshold: attack.threshold }
      });
    } else notes.push(localize("STARWROUGHT.Intercept.noAttack"));
  } else {
    const weapon = interceptWeapon(foeActor);
    if (weapon) {
      buttons.push({
        action: "intercept", icon: "fa-solid fa-bolt",
        label: format("STARWROUGHT.Intercept.buttonStrike", { cost, weapon: escapeHTML(weapon.name) }),
        data: { "weapon-id": weapon.id, target: mover.id }
      });
    } else notes.push(localize("STARWROUGHT.Intercept.noWeapon"));
  }

  return postCard(foeActor, cardHtml({
    root: "sw-intercept-card",
    actorUuid: foe.uuid,
    glyph: cost,
    title: localize("STARWROUGHT.Reaction.intercept"),
    lines,
    notes,
    buttons,
    data: { "mover-token": mover.id, kind: move.kind }
  }), { whisper: ownersOf(foeActor) });
}

/**
 * The foe takes the Intercept: a Quick Strike declared into the attack flow (0.12.0, ruling 161),
 * answered by the mover's basic Defense alone, committed in the Combat Prompt. A character
 * declares with the weapon that reached (rollAttack pays Intercept's ❶↺ as the Blow is declared);
 * an adversary declares its longest attack row and pays its action, and the mover, if a player's,
 * rolls Defense against the row's Threshold once the answer is revealed, as for every adversary
 * attack in STARWROUGHT. Nothing is read for the mover, and no card asks them for a roll outside
 * the flow.
 */
async function onIntercept({ actor: foe, button }) {
  if (!requireOwner(foe)) return;
  const targetTokenId = button.dataset.target;
  const moverToken = canvas.tokens?.get(targetTokenId) ?? null;

  if (button.dataset.weaponId) {
    if (typeof foe.rollAttack !== "function") return;
    return foe.rollAttack(button.dataset.weaponId, { strike: "quick", targetTokenId, reaction: "intercept" });
  }

  if (button.dataset.attackId) {
    if (!moverToken?.actor) return ui.notifications.warn(localize("STARWROUGHT.Notify.noTarget"));
    const pub = await AttackCoordinator.declare({
      attacker: foe, attackId: button.dataset.attackId, strike: "quick", targets: [moverToken], reaction: "intercept"
    });
    if (!pub) return null;
    await foe.spendActions?.(SW.REACTIONS.intercept.cost, { label: localize("STARWROUGHT.Reaction.intercept") });
    return pub;
  }
}
