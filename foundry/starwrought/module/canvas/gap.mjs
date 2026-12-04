/**
 * The gap between two bodies, in three dimensions: the arithmetic and nothing else.
 *
 * PURE: this file imports nothing and touches no Foundry global, so the self-test
 * (assets/test_rules.mjs) drives it from plain Node. `geometry.mjs` cannot be imported there (it
 * reaches the data models through auras.mjs), which is why the arithmetic lives apart from the
 * functions that read a token. A caller in the system goes through `geometry.mjs` (`gapBetween`,
 * `bodyOf`, `minGapAlongPath`, `endsNearer`) and never comes here for a flat answer.
 *
 * THE MEASURE (PHB v4.25, Measure: "the shortest gap between the edges of your spaces ...
 * adjacent is 0"; "Diagonals are measured exactly. The true distance between two points is what
 * counts."; and since 0.42.0 Mike's two answers of 2026-12-03, rulings 441 and 442):
 *
 *  - ON THE FLAT the gap is between the two footprints, in whole grid cells, the diagonal exact.
 *    Touching, a corner included, is 0.
 *  - UP AND DOWN the gap is BETWEEN THE BODIES: from the top of the lower one to the feet of the
 *    higher one. Bodies whose heights touch or overlap have no vertical gap, so a foe standing on
 *    a 3 ft crate is as near as one on the ground.
 *  - The two join as ONE STRAIGHT LINE (`Math.hypot`), as a flat diagonal already does.
 *
 * A BODY is a plain object: `x`, `y` (the top-left corner, in pixels), `width`, `height` (grid
 * cells: a token's X and Y size), `elevation` (feet, where its feet are) and `tall` (feet, how
 * high it stands; `bodyHeight` in config/sizes.mjs says where that comes from). A GRID is
 * `{ size, distance }`: pixels to a cell, and feet to a cell.
 */

/** A number, or a fallback when it is not one. */
function num(value, fallback = 0) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

/** Pixels to a cell and feet to a cell, each at least something, so nothing divides by zero. */
function gridOf(grid) {
  const size = num(grid?.size, 0);
  const distance = num(grid?.distance, 0);
  return { size: (size > 0) ? size : 1, distance: (distance > 0) ? distance : 1 };
}

/**
 * A body's footprint in whole grid cells.
 * @param {{x: number, y: number, width: number, height: number}} body
 * @param {number} size  Pixels to a cell.
 * @returns {{c0: number, r0: number, c1: number, r1: number}}
 */
export function footprintOf(body, size) {
  const px = (num(size, 0) > 0) ? Number(size) : 1;
  const c0 = Math.round(num(body?.x) / px);
  const r0 = Math.round(num(body?.y) / px);
  const w = Math.max(1, Math.round(num(body?.width, 1)));
  const h = Math.max(1, Math.round(num(body?.height, 1)));
  return { c0, r0, c1: c0 + w - 1, r1: r0 + h - 1 };
}

/** Squares between two spans on one axis: zero when they touch or overlap. */
function axisGap(a0, a1, b0, b1) {
  return Math.max(0, b0 - a1 - 1, a0 - b1 - 1);
}

/**
 * The gap between two footprints ON THE FLAT, in cells, measured exactly across the diagonal.
 * A cell two across and one up from the edge of a space sits at the square root of five.
 */
export function cellGap(a, b) {
  return Math.hypot(axisGap(a.c0, a.c1, b.c0, b.c1), axisGap(a.r0, a.r1, b.r0, b.r1));
}

/**
 * Where a body stands in the air: its feet and its head, in feet. A height that is missing or
 * negative is a body with no height, so a caller that knows no elevation reads as the flat did.
 * @param {{elevation?: number, tall?: number}} body
 * @returns {{z0: number, z1: number}}
 */
export function spanOf(body) {
  const z0 = num(body?.elevation);
  return { z0, z1: z0 + Math.max(0, num(body?.tall)) };
}

/**
 * The gap between two bodies UP AND DOWN, in feet: the lower one's head to the higher one's feet,
 * and 0 when their heights touch or overlap.
 */
export function verticalGap(a, b) {
  const A = spanOf(a);
  const B = spanOf(b);
  return Math.max(0, B.z0 - A.z1, A.z0 - B.z1);
}

/**
 * The gap between two bodies, in feet: the flat gap and the vertical gap as one straight line.
 * @param {object} a     A body.
 * @param {object} b     A body.
 * @param {{size: number, distance: number}} grid
 * @returns {number}
 */
export function gapOf(a, b, grid) {
  const g = gridOf(grid);
  const flat = cellGap(footprintOf(a, g.size), footprintOf(b, g.size)) * g.distance;
  return Math.hypot(flat, verticalGap(a, b));
}

/**
 * The smallest gap, in feet, between a moving body and another anywhere along a path.
 *
 * The Intercept trigger is "a foe Moves from outside your Total Reach to inside it", and the
 * strike lands "at the moment they enter", so a Move that crosses a reach and leaves it again
 * still entered it. Each leg is sampled a grid cell at a time along its run, where footprints are
 * whole cells, and A FOOT at a time along its climb, whichever asks for more samples, so a
 * creature that drops straight down past a reach is seen on the way. A foot, and not a cell's
 * worth of feet: heights are feet on any grid, the shortest body stands 2 ft, and on a 5 ft grid
 * a 5 ft step could carry a Tiny creature clean past another (the review).
 *
 * A point of the path may carry its own `width`, `height` and `tall`, for a move that also
 * changes the mover's size; what it leaves out is the mover's. A leg is measured with the size
 * of the point it ends at.
 *
 * @param {{width: number, height: number, tall: number}} mover  The moving body's size.
 * @param {Array<{x: number, y: number, elevation?: number, width?: number, height?: number, tall?: number}>} path
 *        Top-left pixel positions and elevations, the start first.
 * @param {object} other   The body whose reach is in question.
 * @param {{size: number, distance: number}} grid
 * @returns {number}  Feet. Infinity for an empty path.
 */
export function minGapOnPath(mover, path, other, grid) {
  const g = gridOf(grid);
  const at = (point, x, y, elevation) => gapOf({
    x, y, elevation,
    width: point?.width ?? mover?.width, height: point?.height ?? mover?.height, tall: point?.tall ?? mover?.tall
  }, other, g);
  const points = Array.isArray(path) ? path : [];

  let min = Infinity;
  for (let i = 0; i < points.length; i++) {
    const to = points[i];
    const tz = num(to?.elevation);
    if (i === 0) {
      min = Math.min(min, at(to, num(to?.x), num(to?.y), tz));
      continue;
    }
    const from = points[i - 1];
    const fz = num(from?.elevation);
    const dx = num(to?.x) - num(from?.x);
    const dy = num(to?.y) - num(from?.y);
    const dz = tz - fz;
    const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / g.size), Math.ceil(Math.abs(dz)));
    for (let s = 1; s <= steps; s++) {
      const t = s / steps;
      min = Math.min(min, at(to, num(from?.x) + (dx * t), num(from?.y) + (dy * t), fz + (dz * t)));
    }
  }
  return min;
}

/**
 * The middle of a body, in feet from the scene's corner and from the ground.
 * @returns {{x: number, y: number, z: number}}
 */
export function centreOf(body, grid) {
  const g = gridOf(grid);
  const span = spanOf(body);
  const feet = pixels => (pixels / g.size) * g.distance;
  const cells = value => ((num(value, 1) > 0) ? num(value, 1) : 1);
  return {
    x: feet(num(body?.x)) + (cells(body?.width) * g.distance / 2),
    y: feet(num(body?.y)) + (cells(body?.height) * g.distance / 2),
    z: (span.z0 + span.z1) / 2
  };
}

/**
 * Feet between the middles of two bodies. Not the gap: two fighters whose spaces touch cannot get
 * nearer by the gap, and a Close in a Bind is the Step that ends NEARER, so that one question is
 * asked centre to centre (documents/movement.mjs, `settleBindOnMove`).
 */
export function centreGap(a, b, grid) {
  const A = centreOf(a, grid);
  const B = centreOf(b, grid);
  return Math.hypot(A.x - B.x, A.y - B.y, A.z - B.z);
}

/** The box a body fills, in feet: its footprint from the scene's corner, its feet to its head. */
function boxOf(body, grid) {
  const g = gridOf(grid);
  const feet = pixels => (pixels / g.size) * g.distance;
  const cells = value => ((num(value, 1) > 0) ? num(value, 1) : 1);
  const span = spanOf(body);
  const x0 = feet(num(body?.x));
  const y0 = feet(num(body?.y));
  return { x0, x1: x0 + (cells(body?.width) * g.distance), y0, y1: y0 + (cells(body?.height) * g.distance), z0: span.z0, z1: span.z1 };
}

/**
 * How much of the straight line between two points lies INSIDE a box, in feet (the slab test).
 * A line that runs along a face, or meets the box at an edge or a corner, has no length inside.
 */
function lengthInside(from, to, box) {
  let t0 = 0;
  let t1 = 1;
  for (const [axis, lo, hi] of [["x", box.x0, box.x1], ["y", box.y0, box.y1], ["z", box.z0, box.z1]]) {
    const d = to[axis] - from[axis];
    if (Math.abs(d) < 1e-9) {
      if ((from[axis] <= lo) || (from[axis] >= hi)) return 0;
      continue;
    }
    let a = (lo - from[axis]) / d;
    let b = (hi - from[axis]) / d;
    if (a > b) [a, b] = [b, a];
    t0 = Math.max(t0, a);
    t1 = Math.min(t1, b);
    if (t1 <= t0) return 0;
  }
  return (t1 - t0) * Math.hypot(to.x - from.x, to.y - from.y, to.z - from.z);
}

/**
 * THE BODIES BETWEEN TWO OTHERS (0.47.0; cover, rulings 518 and 527; PHB v4.25, Cover: "draw a
 * line from the center of your space to the center of your foe's"). Which of `others` does the
 * straight line from the middle of `a` to the middle of `b` pass THROUGH?
 *
 *  - "Through" is a real length of the line inside the body's box, more than `clip` feet (half
 *    a foot, the least a drag must be to count as a move): a line that touches a corner, runs
 *    along a face or shaves an edge is not blocked, so diagonal neighbours do not cover each
 *    other.
 *  - HEIGHTS COUNT (Mike: "taking height into account"): the line runs between the middles of
 *    the two BODIES, so a creature that stands below it or flies above it is not on it.
 *  - A body that SHARES A SPACE with one of the two is passed over: it is no obstacle between
 *    them. Asked of the footprints alone, whatever the heights, so a creature above or below
 *    one of the two, or a small one inside its space, covers nobody (the review of 0.47.0).
 *
 * @param {object} a  A body.
 * @param {object} b  A body.
 * @param {object[]} others  The bodies that may stand between.
 * @param {{size: number, distance: number}} grid
 * @param {{clip?: number}} [options]
 * @returns {object[]}  The members of `others` on the line, in the order given.
 */
export function bodiesBetween(a, b, others, grid, { clip = 0.5 } = {}) {
  const from = centreOf(a, grid);
  const to = centreOf(b, grid);
  const ends = [boxOf(a, grid), boxOf(b, grid)];
  const shares = box => ends.some(end => (box.x0 < end.x1) && (box.x1 > end.x0) && (box.y0 < end.y1) && (box.y1 > end.y0));
  const list = Array.isArray(others) ? others : ((others && (typeof others[Symbol.iterator] === "function")) ? [...others] : []);
  const out = [];
  for (const other of list) {
    if (!other) continue;
    const box = boxOf(other, grid);
    if (shares(box)) continue;
    if (lengthInside(from, to, box) > clip) out.push(other);
  }
  return out;
}
