/**
 * The drag ruler, coloured by Moves.
 *
 * PHB v4.21: Speed is how far a single Move ❶ carries you, in feet; a Step ❶ is half your Speed and
 * never provokes; a Rush ❷ is three times your Speed in a straight line, less your Load Strain. Six
 * actions a round, one Maneuver per Opportunity. So a drag across the map is not one decision but
 * up to six, and Foundry already measures the path and highlights the squares it crosses; this
 * colours those squares by which Move pays for them, so a player can see where an action runs out
 * and stop there rather than discover it after the token has landed.
 *
 * Pale mint is a Step. Then one colour per Move, gold first, six in all. Orange is a Rush, teal a
 * Leap, mint a Squeeze: the whole line for the Maneuver that was selected (0.43.0; through 0.42.0
 * a long straight drag was read as a Rush by itself, and the label still printed the three actions
 * a Rush cost before v4.21). Red is past what you have left to spend, or a drop that would be
 * refused: more than one Move, a selected Maneuver past its own limits, a kind of movement the
 * mover's Condition forbids (0.45.0; a Supine mover's since 0.43.0).
 *
 * The count is taken **from where the drag began**, against the actions you have **remaining** at
 * your own Opportunity, not from the start of the round against a full six. Movement already made
 * has already been charged (see `documents/movement.mjs`), so counting it twice would be wrong.
 * Outside an encounter, or at someone else's Opportunity, the full six is assumed.
 *
 * WHAT THE DRAG WILL BE is asked of the same functions the charge uses (documents/movement.mjs:
 * `selectionOf`, `lyingFor`, `maneuverMoveOf`; rules/move-kinds.mjs: `classifyMove`, `chosenMove`),
 * in the hook's own order, so the label and the charge cannot disagree.
 */

import * as SW from "../config.mjs";
import {
  movementNumbers, classifyMove, moveCapped, moveCapApplies, maneuverMoveOf,
  selectionOf, lyingFor, dragIsRead, refusalBinds, movementReadAs, chosenName, brokeLabel, kindTitle, isStepPart, dragRaise
} from "../documents/movement.mjs";
// 0.52.0: a Step that is a part of the mover's Maneuver gives way to a drag that is no Step.
import { stepYields } from "../rules/parts.mjs";
import { chosenMove, movesAs, NO_SPEED, withRaise } from "../rules/move-kinds.mjs";
import { setting } from "../helpers/settings.mjs";
// A Move made as part of a Maneuver (0.24.0): the ruler prices the drag as the charge will.
import { asManeuverMove } from "../rules/maneuver-move.mjs";
// AWARENESS (0.48.0): no ruler for a creature this user cannot see.
import { drawnForClient } from "../helpers/awareness.mjs";

/**
 * One colour per Move, first to twelfth (the system's ceiling, SW.ACTIONS_MAX). Gold first; the
 * seventh onward are for a combatant with more than six actions (0.10.1) and repeat no earlier hue.
 */
const MOVE_COLORS = [
  0xE3B23C, 0x4FA45C, 0x5B9BD5, 0x9B6BD6, 0x2FA39A, 0xC94C8A,
  0xD8734A, 0x8FB339, 0x4A7FD6, 0xB55CB0, 0x3D9E8C, 0xD06A4F
];

/** Within a Step, and a Squeeze, which carries as far. */
const STEP_COLOR = 0xBFE3DA;

/** A straight line paid for as one Rush. */
const RUSH_COLOR = 0xE0662F;

/** A straight line jumped as one Leap (0.43.0). */
const LEAP_COLOR = 0x2FA39A;

/** Past what you have left to spend, or a drop that would be refused. */
const OVER_BUDGET = 0xB4453F;

/**
 * Install the system's ruler.
 *
 * It extends whatever is configured rather than a fixed class, so it composes with a module that
 * has already replaced the ruler instead of quietly discarding that module's work.
 */
export function registerMoveRuler() {
  const Base = CONFIG.Token.rulerClass;

  class SwTokenRuler extends Base {

    /**
     * AWARENESS (0.48.0): the ruler of a creature this user cannot see is not shown either. Core
     * shows a friendly token's ruler to everyone while it is dragged or the highlight key is held,
     * whether or not the token itself is drawn, which would trace a Hidden ally's path.
     * @override
     */
    get isVisible() {
      return super.isVisible && drawnForClient(this.token);
    }

    /** Colour each highlighted square by the Move that pays for it. */
    _getGridHighlightStyle(waypoint, offset) {
      const base = super._getGridHighlightStyle(waypoint, offset);
      const color = this.#colorAt(waypoint);
      // An alpha of zero is core's way of saying "do not draw this square at all".
      if ((color === null) || !base || (base.alpha === 0)) return base;
      return { ...base, color };
    }

    /** And the ruler line along with them, so the two never disagree. */
    _getSegmentStyle(waypoint) {
      const base = super._getSegmentStyle(waypoint);
      const color = this.#colorAt(waypoint);
      if ((color === null) || !base || !base.width) return base;
      return { ...base, color };
    }

    /** Say what the move costs in actions, next to what it costs in feet, and what terrain it crossed. */
    _getWaypointLabelContext(waypoint, state) {
      const context = super._getWaypointLabelContext(waypoint, state);
      if (!context?.cost) return context;
      const move = this.#moveAt(waypoint);
      if (!move) return context;
      // Core prints "{total} {units}"; the units go before our glyphs, so the label reads
      // "12 ft ❶×2" and not "12 ❶×2 ft" (0.5.3).
      const units = context.cost.units ?? "";
      // The kinds of difficult terrain this drag crossed (0.15.0, SwTerrainData), named on the label.
      const kinds = terrainKinds(waypoint);
      const terrain = kinds.length
        ? ` · ${game.i18n.format("STARWROUGHT.Terrain.rulerLabel", { kinds: kinds.map(k => SW.terrainKindName(k)).join(", ") })}`
        : "";
      // A Leap is measured in plain feet (0.43.0, ruling 459): its label prints the distance, where
      // every other kind prints the cost, terrain counted.
      const total = ((move.kind === "leap") && (context.distance?.total !== undefined)) ? context.distance.total : context.cost.total;
      context.cost.total = `${total}${units ? ` ${units}` : ""} ${labelFor(move, this.#refusal(move))}${terrain}`;
      context.cost.units = "";
      return context;
    }

    /**
     * Would the drop be refused (documents/movement.mjs), and why? "forbidden": the mover's
     * Condition forbids this kind of movement; a selected Maneuver past its own limits ("bent", "long", "short"), while the
     * cap is on; "cap": more than the one Maneuver an Opportunity holds (0.5.3), where the cap
     * binds. The squares read red and the label says why before the player lets go.
     * @returns {string|null}
     */
    #refusal(move) {
      // A path already dropped was not refused: it is where the token went.
      if (move.done) return null;
      if (move.kind === "none") return "forbidden";
      if (move.broke) return setting("capMoves", true) ? move.broke : null;
      const doc = this.token?.document ?? this.token;
      return (moveCapped(move) && moveCapApplies(doc)) ? "cap" : null;
    }

    /* -------------------------------------------- */

    /**
     * How this drag pays for reaching a waypoint: a Step, the nth Move, the nth Crawl of a Prone
     * mover, the Rush, Leap or Squeeze that was selected, or nothing for one whose Condition
     * forbids the movement. Null when
     * the bands are switched off, nothing has been travelled yet, or the token has nothing to
     * measure against.
     */
    #moveAt(waypoint) {
      if (!setting("showMoveBands", true)) return null;
      const actor = this.token?.actor;
      if (!actor?.system) return null;
      const measurement = waypoint.measurement;
      if (!measurement) return null;

      const cost = Number.isFinite(measurement.cost) ? measurement.cost : measurement.distance;
      if (!Number.isFinite(cost)) return null;

      // Foundry builds one path per movement, history first, and the waypoints carry their
      // cumulative cost from the very start. Count from where this drag began instead.
      const start = dragStart(waypoint);
      const startCost = Number.isFinite(start.measurement?.cost) ? start.measurement.cost : (start.measurement?.distance ?? 0);
      const travelled = cost - startCost;
      const distance = measurement.distance - (start.measurement?.distance ?? 0);
      if ((travelled <= 0) && !(distance > 0)) return null;

      // Difficult terrain costs more than its length, and a Step cannot enter it.
      const terrain = travelled > distance + 0.01;
      const straight = isStraight(start, waypoint, distance);
      const doc = this.token?.document ?? this.token;
      const numbers = movementNumbers(actor);
      // A PATH ALREADY DROPPED (the glide, and the trail behind it) is what it was charged as.
      if (waypoint.stage !== "planned") return this.#madeAt(waypoint, { travelled, terrain, numbers, doc, actor });
      // In the hook's own order (0.43.0, and 0.45.0): a selection of a kind the mover cannot make
      // is set aside; then the selection; then the plain drag, read by what the mover cannot do,
      // which is a Crawl for a Prone mover and a refusal for a Supine or a Grabbed one.
      const facts = this.#factsFor(doc, actor);
      const lying = facts.lying;
      // A Move made as part of a Maneuver (0.24.0) is read as the charge will read it: a Move
      // however short, and the user's first Move already paid. It wins over a selection, but for
      // a Step that is a part of the mover's own Maneuver (0.52.0, ruling 603), which gives way
      // to a selection and to a drag that is no Step, as the hook reads it (`stepYields`).
      const offered = facts.held;
      const stepPart = isStepPart(offered);
      // By the kind a Condition's row knows the selection as, as the hook asks it (the review of
      // 0.49.1: a Sneak is a Move to whatever forbids movement, and the ruler asked for "sneak").
      const barred = !!facts.selection && (lying.legless || !!lying.cannot[movesAs(facts.selection.kind)]);
      const selection = ((offered && !stepPart) || barred) ? null : facts.selection;
      // WHAT A CONDITION ADDS (0.53.0; ruling 608), as the charge will add it: `raised` rides to the
      // label and the budget test below, and nothing else of the move changes.
      const priced = move => {
        const raise = facts.raise(move.kind);
        return raise.extra ? withRaise(move, raise.extra, raise) : move;
      };
      if (selection) {
        return { ...priced(chosenMove(travelled, selection, numbers, { straight, distance })), feet: travelled, held: false };
      }
      if (travelled <= 0) return null;
      const classified = classifyMove(travelled, numbers, { terrain, cannot: lying.cannot, legless: lying.legless });
      // The Step stays to be made, and this drag is read as if the row had not been used.
      const stands = stepYields(offered, { selected: !!facts.selection, kind: classified.kind });
      const held = stands ? null : offered;
      const read = held ? asManeuverMove(classified, held, { cannot: lying.cannot })
        : stands ? { ...classified, passed: "step" } : classified;
      // REFUSED ONLY WHERE THE HOOK WOULD REFUSE IT (`refusalBinds`). Anywhere else (a GM's free
      // drag, Unconstrained Movement, outside an encounter) the drop stands, so the path is read
      // by its length alone, as a round's worth of movement would look.
      if ((read.kind === "none") && !facts.binds) {
        // A mover with no Speed and no Crawl (0.49.1) has nothing to measure a drag against:
        // the ruler is core's own, where through 0.49.0 it counted Crawls of a foot.
        if (lying.still) return null;
        return { ...classifyMove(travelled, numbers, { terrain, legless: lying.legless }), feet: travelled, held: false };
      }
      return { ...priced(read), feet: travelled, held: !!held };
    }

    /**
     * What a drag of this token would be read with, read ONCE for every square of a refresh (the
     * review of 0.43.0: `#moveAt` runs for each highlighted square of a one-foot grid, and each
     * call walked the mover's Effects and every fighter's flags three or four times). Kept for the
     * rest of this tick only, so nothing is ever read stale.
     */
    #facts = null;

    #factsFor(doc, actor) {
      if (this.#facts) return this.#facts;
      const lying = lyingFor(actor);
      const held = maneuverMoveOf(doc);
      // Whether a refusal would bind is asked only of a mover that something forbids.
      const forbids = lying.legless || Object.values(lying.cannot).some(Boolean);
      // A Step part does not set a selection aside (0.52.0): `selectionOf` reads through it.
      const selection = (held && !isStepPart(held)) ? null : selectionOf(doc);
      // What the mover's Conditions add to a drag of each kind (0.53.0), asked once a tick for
      // each kind, and only where the drag would be charged: a free drag is raised by nothing.
      const raises = new Map();
      const none = { extra: 0, words: "", reason: "" };
      const charged = setting("trackActions", true) && (!!held || !!selection || dragIsRead(doc));
      const raise = kind => {
        if (!charged) return none;
        if (!raises.has(kind)) raises.set(kind, dragRaise(actor, kind));
        return raises.get(kind);
      };
      this.#facts = { lying, held, selection, binds: forbids && refusalBinds(doc), raise };
      queueMicrotask(() => { this.#facts = null; });
      return this.#facts;
    }

    /**
     * A path that has been dropped: the part of a movement still gliding, and the trail of the
     * Opportunity's movement behind it (the review of 0.43.0). By then the selection is used, so
     * read afresh a Rush's own line was three Moves, red, "past one Move". It is painted as what
     * the charge read it as (documents/movement.mjs, `movementReadAs`), and never as a refusal:
     * it is where the token went. A movement this client did not charge (another client's, a free
     * one, one from before a reload) is read by its length alone, as a trail always was.
     */
    #madeAt(waypoint, { travelled, terrain, numbers, doc, actor }) {
      const made = movementReadAs(waypoint.movementId ?? ((waypoint.stage === "pending") ? doc?.movement?.id : null));
      if (made?.chosen) {
        const actions = ((made.kind === "leap") || (made.kind === "sneak")) ? (made.version ?? 1) : (made.kind === "rush") ? SW.RUSH_COST : 1;
        return { kind: made.kind, version: made.version, actions, moves: 1, chosen: true, broke: null, prepaid: 0, charge: 0, feet: travelled, held: false, done: true };
      }
      if (travelled <= 0) return null;
      // A move already made is no refusal: it is read as a Crawl when it was charged as one, or,
      // with no charge remembered, when a Crawl is all the mover could make now (a Grabbed
      // creature's old trail is not painted as Crawls it could never have made).
      // A TRAIL IS READ BY THE NUMBERS THE MOVER HAS NOW, and they may be gone (0.49.1, the
      // review): a Move made before the Speed fell to nothing was painted as Crawls of a foot.
      // With no Speed left, a trail that was no Crawl, and any trail of a mover with no Crawl
      // either, is read by nothing: the ruler there is core's own.
      if (made && !(numbers.speed > 0) && ((made.kind !== "crawl") || !(numbers.crawl > 0))) return null;
      const lying = made ? null : lyingFor(actor);
      // With no charge remembered and no Speed and no Crawl now (0.49.1), there is nothing to
      // read the trail by.
      if (lying?.still) return null;
      const read = classifyMove(travelled, numbers, { terrain, legless: made ? (made.kind === "crawl") : (lying.down && !lying.cannot.crawl) });
      // A piece of a Move is a Move, however short the piece.
      const move = ((made?.kind === "move") && (read.kind === "step")) ? { kind: "move", actions: 1, moves: 1 } : read;
      return { ...move, feet: travelled, held: false, done: true };
    }

    /** The colour a waypoint's squares should take, or null to leave core's alone. */
    #colorAt(waypoint) {
      const move = this.#moveAt(waypoint);
      if (!move) return null;
      if (this.#refusal(move)) return OVER_BUDGET;
      // What the drag will really spend: a Maneuver's Move already paid costs the user nothing
      // more, and neither does a Prepared Leap. A path already dropped has been paid for.
      if (!move.done && ((move.charge ?? move.actions) > actionsLeft(this.token, move.held || (move.chosen === true)))) return OVER_BUDGET;
      if (move.kind === "step") return STEP_COLOR;
      if (move.kind === "squeeze") return STEP_COLOR;
      // A Sneak goes no further than a Step does (0.48.0).
      if (move.kind === "sneak") return STEP_COLOR;
      if (move.kind === "rush") return RUSH_COLOR;
      if (move.kind === "leap") return LEAP_COLOR;
      return MOVE_COLORS[Math.min(Math.max(1, move.moves), MOVE_COLORS.length) - 1];
    }
  }

  CONFIG.Token.rulerClass = SwTokenRuler;
}

/** The name `starwrought.mjs` imports this under; the ruler colours Moves now, not Strides. */
export { registerMoveRuler as registerStrideRuler };

/* -------------------------------------------- */

/**
 * Where this drag began: the last waypoint of the movement already made, or the first waypoint of
 * the path when there is no history. Its measurement is what to count from.
 */
function dragStart(waypoint) {
  let w = waypoint;
  while (w.previous) {
    if (w.previous.stage === "passed") return w.previous;
    w = w.previous;
  }
  return w;
}

/**
 * The kinds of difficult terrain crossed since the drag began (0.15.0): every waypoint back to the
 * start carries the terrain data of the segment that reached it (SwTerrainData, with `kinds`).
 */
function terrainKinds(waypoint) {
  const kinds = [];
  const start = dragStart(waypoint);
  let w = waypoint;
  while (w) {
    for (const k of w.terrain?.kinds ?? []) if (!kinds.includes(k)) kinds.push(k);
    if (w === start) break;
    w = w.previous;
  }
  return kinds.sort();
}

/** Is the path from the drag's start to this waypoint one straight line? Exact diagonals are straight. */
function isStraight(start, waypoint, distance) {
  if (!start?.center || !waypoint?.center) return false;
  try {
    const direct = canvas.grid.measurePath([start.center, waypoint.center]).distance;
    return distance <= direct + 0.05;
  } catch {
    return false;
  }
}

/**
 * The label's action glyphs and words: "❶ Step", "❶", "❶×2", "❶×2 Crawl", "❷ Rush", "❸ Leap:
 * Running Long Jump · paid", and why the drop would be refused: "past one Move" (0.5.3), a
 * selected Maneuver's broken limit, "Grabbed: cannot Move" (0.45.0; "Supine: cannot Move" since
 * 0.43.0).
 * @param {object} move        `#moveAt`'s answer.
 * @param {string|null} [refusal]  `#refusal`'s answer.
 */
function labelFor(move, refusal = null) {
  const g = SW.ACTION_GLYPHS;
  const L = key => game.i18n.localize(key);
  if (move.kind === "none") {
    // 0.49.1: "Speed 0: cannot move", whatever the kind the drag would have been.
    if (move.refused === NO_SPEED) return L("STARWROUGHT.Movement.stillLabel");
    return game.i18n.format("STARWROUGHT.Movement.forbiddenLabel", { condition: SW.conditionLabel(move.refused ?? ""), kind: kindTitle(move.wanted) });
  }
  // The Move a Maneuver's click paid for (0.24.0), or the Leap that was paid for when it was
  // Prepared (0.43.0): said, so the glyph is not read as a second charge.
  const paid = (move.prepaid > 0) ? ` · ${L("STARWROUGHT.Actions.movePaidLabel")}` : "";
  // What a Condition adds (0.53.0): "❶ Step +1", "❷ Rush +1", "❶×2 +2".
  const more = move.raised ? ` +${move.raised}` : "";
  if (move.chosen) {
    const name = (move.kind === "leap") ? `${L("STARWROUGHT.Actions.leapTitle")}: ${chosenName(move)}`
      : (move.kind === "sneak") ? `${L("STARWROUGHT.Actions.sneakTitle")}: ${chosenName(move)}` : chosenName(move);
    // A broken limit is said whether or not the drop is refused: with the cap off it still lands.
    const why = move.broke ? ` · ${brokeLabel(move)}` : "";
    return `${g[move.actions] ?? move.actions} ${name}${more}${paid}${why}`;
  }
  if (move.kind === "step") return `${g[1]} ${L("STARWROUGHT.Actions.stepTitle")}${more}${paid}`;
  const glyph = move.moves > 1 ? `${g[1]}×${move.moves}` : g[1];
  const name = `${(move.kind === "crawl") ? ` ${L("STARWROUGHT.Actions.crawlTitle")}` : ""}${more}`;
  if (refusal === "cap") return `${glyph}${name} · ${L("STARWROUGHT.Actions.moveCapLabel")}`;
  // A drag that is not the Step its Maneuver still names (0.52.0, ruling 603; rules/parts.mjs):
  // it pays for itself and the Step stays to be made, said before the player lets go.
  if (move.passed === "step") return `${glyph}${name} · ${L("STARWROUGHT.Parts.stepLabel")}`;
  return `${glyph}${name}${paid}`;
}

/**
 * How many actions the mover still has to spend on this.
 * The full six (or the creature's own count) whenever the question does not apply: no encounter,
 * a drag that would not be read, or tracking switched off. The ruler is then showing what a
 * round's worth of movement would look like. A Move made as part of a Maneuver (0.24.0) and a
 * selected Maneuver (0.43.0) are charged wherever they are read, so they are measured against what
 * the mover really has.
 * @param {Token} token
 * @param {boolean} [held=false]  The drag is a Maneuver's Move, or a selected Maneuver.
 */
function actionsLeft(token, held = false) {
  const actor = token?.actor;
  const full = Number.isFinite(actor?.actionsPerRound) ? actor.actionsPerRound : SW.ACTIONS_PER_ROUND;
  if (!actor?.system?.actions) return full;
  if (!setting("trackActions", true)) return full;
  if (!held && !dragIsRead(token?.document ?? token)) return full;
  return Math.max(0, Number(actor.system.actions.value) || 0);
}
