/**
 * Distance on the grid, the way the handbook measures it, and since 0.42.0 in three dimensions.
 *
 * Everything in STARWROUGHT is measured from the edge of one creature's space to the edge of the
 * other's, in whole squares, with diagonals exact (PHB v4.25, Measure: "the shortest gap between
 * the edges of your spaces, rounding up to the next foot; adjacent is 0"). "Adjacent" is a gap of
 * zero: the two spaces are touching, a corner included. One square between them is one foot. That
 * is a question about footprints, not about token centres, and this module answers it once so the
 * Unwieldy penalty, the Intercept trigger and anything else that needs a distance all agree.
 *
 * SINCE 0.42.0 A SPACE HAS A HEIGHT (Mike, 2026-12-03; rulings 441 to 447). Through 0.41.0 the gap
 * was flat: elevation was read nowhere, so a foe 30 ft overhead was adjacent when its token sat
 * beside yours. Now the vertical gap runs between the bodies (the lower one's head to the higher
 * one's feet) and joins the flat gap as one straight line. The arithmetic is `gap.mjs`'s, pure,
 * for the self-test; this module is the Foundry side: it reads a token into a BODY (`bodyOf`) and
 * hands it over.
 *
 * ONE PLACE A TOKEN BECOMES A BODY: `bodyOf`. Its height is `SW.bodyHeight` (config/sizes.mjs):
 * the creature's Size, read now, unless the token's Z-Size has been changed from Foundry's default.
 * Nothing is written to a token. A new reader of distance hands `gapBetween` two tokens, or a
 * token and `bodyOf(token, waypoint)` for a place the token is not at yet, and NEVER builds a flat
 * answer of its own from `x`, `y`, `width` and `height`.
 *
 * WHAT STAYS FLAT, on purpose (ruling 446): the rings this folder draws (`ringRuns`, reach.mjs,
 * auras.mjs, rings.mjs) lie on the ground, so a creature above a ring can be inside the drawing and
 * outside the reach; the sight line (rules/scene.mjs: Foundry's walls have no height); Give
 * Ground's push; and the Bind's chain as it is drawn.
 */

// auras.mjs imports this module for the ring runs, and `aurasOver` below needs its range list. The
// cycle is safe: every export on both sides is a function declaration, used only inside functions.
import { visibleRanges } from "./auras.mjs";
import { bodyHeight } from "../config/sizes.mjs";
import { gapOf, minGapOnPath, centreGap, bodiesBetween } from "./gap.mjs";

/** The grid a token stands on: pixels to a cell and feet to a cell. The viewed scene's by default. */
function gridFor(doc) {
  const grid = doc?.parent?.grid ?? canvas.scene.grid;
  return { size: grid.size, distance: grid.distance };
}

/**
 * A token as a BODY (gap.mjs): its footprint, where its feet are and how tall it stands.
 *
 * `at` is a place the token is not at yet, or is no longer at: a movement's origin, a waypoint,
 * its destination. While `preMoveToken` runs the document still holds the origin, so a reader that
 * means "where the drag ends" passes the end. Foundry's waypoints carry `x`, `y`, `elevation`,
 * `width`, `height` and `depth`; whatever `at` leaves out is the token's own.
 *
 * Something that is already a body (it has `tall`) is handed back as it is.
 *
 * WHILE A TOKEN'S MOVE ANIMATES its document reports where the token IS, on its way: `x`, `y`,
 * `elevation` and its sizes are in-between values, and `_source` holds where it was sent (found
 * live, 0.42.0). Its PLACE is read as the document gives it, as it always was, so a distance to a
 * token still gliding is to where it is on screen. Its Z-SIZE is read from `_source`: a Z-Size is
 * a setting and no place, and one typed into the token window is animated from 1 through every
 * value on the way, each of which `bodyHeight` would have taken for a height somebody set (the
 * review: a Medium token set to Z 4 stood 1.2 ft tall for a quarter of a second).
 *
 * @param {TokenDocument|object} doc
 * @param {object|null} [at]
 * @returns {{x: number, y: number, width: number, height: number, elevation: number, tall: number}}
 */
export function bodyOf(doc, at = null) {
  if (!at && doc && (typeof doc.tall === "number")) return doc;
  const grid = gridFor(doc);
  return {
    x: at?.x ?? doc.x,
    y: at?.y ?? doc.y,
    width: at?.width ?? doc.width,
    height: at?.height ?? doc.height,
    elevation: Number(at?.elevation ?? doc.elevation) || 0,
    tall: bodyHeight(doc.actor?.system?.size, { depth: at?.depth ?? doc._source?.depth ?? doc.depth, distance: grid.distance })
  };
}

/**
 * The gap between two tokens in feet: edge to edge on the flat, body to body up and down, the two
 * as one straight line (gap.mjs). Two tokens at one elevation measure as they always did.
 * @param {TokenDocument|object} docA  A token, or a body from `bodyOf`.
 * @param {TokenDocument|object} docB
 * @returns {number}  Feet.
 */
export function gapBetween(docA, docB) {
  return gapOf(bodyOf(docA), bodyOf(docB), gridFor(docA?.parent ? docA : docB));
}

/**
 * The tokens that stand BETWEEN two others (0.47.0; cover, ruling 518): those of `others` whose
 * bodies the straight line between the middles of the two passes through, heights counted
 * (gap.mjs, `bodiesBetween`). Which tokens are asked about is the caller's to say: the attack
 * coordinator leaves out the hidden and the fallen.
 * @param {TokenDocument} docA
 * @param {TokenDocument} docB
 * @param {TokenDocument[]} others
 * @returns {TokenDocument[]}
 */
export function tokensBetween(docA, docB, others) {
  const pairs = (others ?? []).filter(Boolean).map(doc => ({ doc, body: bodyOf(doc) }));
  const hit = new Set(bodiesBetween(bodyOf(docA), bodyOf(docB), pairs.map(p => p.body), gridFor(docA?.parent ? docA : docB)));
  return pairs.filter(p => hit.has(p.body)).map(p => p.doc);
}

/**
 * Does a move end nearer another token than it began, middle to middle? Asked of a Close in a
 * Bind (documents/movement.mjs): two fighters whose spaces touch cannot get nearer by the gap, and
 * a Step that walks round the foe at the same distance is no Close. In three dimensions since
 * 0.42.0, so a Step up toward a partner overhead is one. "Nearer" is by more than half a pixel, as
 * it was on the flat.
 * @param {TokenDocument} doc     The mover.
 * @param {object} from           Where the move began (a waypoint).
 * @param {object} to             Where it ends.
 * @param {TokenDocument} other   The token it may be closing on.
 * @returns {boolean}
 */
export function endsNearer(doc, from, to, other) {
  const grid = gridFor(doc);
  const there = bodyOf(other);
  const hair = 0.5 * (grid.distance / (grid.size || 1));
  return centreGap(bodyOf(doc, to), there, grid) < (centreGap(bodyOf(doc, from), there, grid) - hair);
}

/**
 * The cells within a range of a footprint, one run per row.
 *
 * A 60 ft ring on a one-foot grid is thousands of cells, and nobody needs them one at a time: the
 * ring is a stepped octagon, so each row of it is one contiguous run, and the run's width follows
 * from the row's gap alone. For a row `g` squares beyond the footprint, a cell `c` squares beyond it
 * is inside when hypot(c, g) is within the range, so the widest cell is floor(sqrt(F² - g²)) where
 * F is the range in cells. One square root per row; the footprint's own rows have a gap of zero.
 * Rows carry the footprint's columns too (the renderer leaves the footprint itself unfilled).
 *
 * Cell coordinates are the token's own: column 0 and row 0 are its top-left square, so the result
 * does not depend on where the token stands and can be cached by `feet|w|h|grid`.
 *
 * @param {number} w         The footprint's width in cells.
 * @param {number} h         The footprint's height in cells.
 * @param {number} feet      The range: a gap of this much or less is inside, as reach is read.
 * @param {number} [distance]  Feet per cell; the scene's grid distance by default.
 * @returns {Array<{r: number, c0: number, c1: number}>}  Rows top to bottom; c0 and c1 inclusive.
 */
export function ringRuns(w, h, feet, distance = canvas.scene.grid.distance) {
  w = Math.max(1, Math.round(w));
  h = Math.max(1, Math.round(h));
  const F = Math.max(0, Number(feet) || 0) / (Number(distance) || 1);
  const F2 = F * F;
  const n = Math.floor(F);
  const rows = [];
  for (let r = -(n + 1); r <= (h + n); r++) {
    const g = (r < 0) ? (-r - 1) : ((r >= h) ? (r - h) : 0);
    const rest = F2 - (g * g);
    if (rest < 0) continue;
    const m = Math.floor(Math.sqrt(rest));
    rows.push({ r, c0: -(m + 1), c1: w + m });
  }
  return rows;
}

/**
 * Is one token within a range of another? "Within N feet" is a gap of N or less, the way reach is
 * read: a target at exactly your reach is in reach.
 * @param {TokenDocument|{x: number, y: number, width: number, height: number}} docA  The carrier.
 * @param {number} feet
 * @param {TokenDocument|{x: number, y: number, width: number, height: number}} docB  The other.
 * @returns {boolean}
 */
export function withinRange(docA, feet, docB) {
  if (!docA || !docB || !Number.isFinite(Number(feet))) return false;
  return gapBetween(docA, docB) <= Number(feet);
}

/**
 * Every pinned or Visible range standing over a token: the ranges of other tokens on the scene
 * whose carrier is within range of this one, with the carrier named. On one elevation this is the
 * geometry the rings are drawn from; since 0.42.0 the answer is three-dimensional and the rings
 * are still drawn on the ground, so a token above a ring can be inside the drawing and not under
 * the range. Nothing acts on it yet beyond tests; it is here for the automation that will.
 * @param {TokenDocument} tokenDoc
 * @returns {Array<{token: TokenDocument, range: object}>}
 */
export function aurasOver(tokenDoc) {
  if (!tokenDoc || !canvas?.ready) return [];
  const over = [];
  for (const other of tokenDoc.parent?.tokens ?? canvas.scene.tokens) {
    if ((other === tokenDoc) || !other.actor) continue;
    for (const range of visibleRanges(other.actor)) {
      if (withinRange(other, range.feet, tokenDoc)) over.push({ token: other, range });
    }
  }
  return over;
}

/**
 * The smallest gap, in feet, between a moving token and another anywhere along a path.
 *
 * The Intercept trigger (PHB v4.10) is "a foe Moves from outside your Total Reach to inside it",
 * and the strike lands "at the moment they enter", so a Move that crosses a reach and leaves it
 * again still entered it. The path is sampled a grid cell at a time, along its climb as well as
 * its run since 0.42.0 (gap.mjs, `minGapOnPath`), so a descent into a reach is an entry.
 *
 * Each waypoint is read as a body of its own (`bodyOf(doc, waypoint)`), as the caller reads the
 * origin, so a move that also changes the token's size is measured at each point with the size
 * it has there (the review); whatever a waypoint leaves out is the token's own.
 *
 * @param {TokenDocument} doc     The mover.
 * @param {Array<{x: number, y: number, elevation?: number}>} path  The movement's waypoints, the
 *        origin first.
 * @param {TokenDocument} other   The token whose reach is in question.
 * @returns {number}  Feet. Infinity for an empty path.
 */
export function minGapAlongPath(doc, path, other) {
  const points = (path ?? []).map(waypoint => bodyOf(doc, waypoint));
  return minGapOnPath(bodyOf(doc), points, bodyOf(other), gridFor(doc));
}
