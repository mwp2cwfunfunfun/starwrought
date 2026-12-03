/**
 * Creature sizes, cover and detection: the body in space and in sight.
 * COVER and DETECTION are the book's tables and nothing acts on them yet; they wait here for
 * the feature, as rules constants do.
 *
 * Pure at module scope, as every file in module/config/ is: no `game`, `CONFIG`, `foundry` or `ui`
 * outside a function body, because assets/build_foundry.mjs and the self-test import these from
 * plain Node (config.mjs says why).
 */

/**
 * Creature sizes. The grid is 1 foot, so `space` is the token footprint in feet and `reach`
 * is Natural Reach, to which a weapon's own Reach is added. Since PHB v4.21 (Size and Defenses)
 * size only penalises: the small are harder to brace (-1 Guard, Tiny -2) and the large harder to
 * slip (-1 Evade, Huge -2; Gargantuan keeps Huge's, ruling 139); Medium is 0 both ways, and nobody
 * gains anything. Through v4.15 Tiny had +2 Evade and Huge +2 Guard.
 *
 * `tall` (0.42.0; Mike, 2026-12-03, ruling 442: "Twice its width") is how high the space stands, in
 * feet: twice `space`. It is named `tall` because a token's `height` is already its Y size on the
 * grid. Read through `bodyHeight`, below, and never straight off the row.
 */
export const SIZES = Object.freeze({
  tiny: { label: "STARWROUGHT.Size.tiny", space: 1, tall: 2, reach: 0, evade: 0, guard: -2 },
  small: { label: "STARWROUGHT.Size.small", space: 2, tall: 4, reach: 1, evade: 0, guard: -1 },
  medium: { label: "STARWROUGHT.Size.medium", space: 3, tall: 6, reach: 2, evade: 0, guard: 0 },
  large: { label: "STARWROUGHT.Size.large", space: 5, tall: 10, reach: 4, evade: -1, guard: 0 },
  huge: { label: "STARWROUGHT.Size.huge", space: 10, tall: 20, reach: 8, evade: -2, guard: 0 },
  gargantuan: { label: "STARWROUGHT.Size.gargantuan", space: 15, tall: 30, reach: 12, evade: -2, guard: 0 }
});

/** The Sizes from smallest to largest, for counting the Sizes between two creatures. */
export const SIZE_ORDER = Object.freeze(Object.keys(SIZES));

/**
 * Size and Binds (PHB v4.25): two or more Sizes apart, the smaller creature's Control is momentary
 * and the larger creature can Move without breaking the Bind (ruling 278).
 */
export const MOMENTARY_SIZE_GAP = 2;

/**
 * Gain Control's Requirement: the target is "no more than one Size larger than you". A warning on
 * the card, never a refusal (Requirements warn everywhere in the system).
 */
export const GAIN_CONTROL_SIZE_GAP = 1;

/** Cover grades, by the number of Zones the obstacle stands in front of. */
export const COVER = Object.freeze({
  none: { label: "STARWROUGHT.Cover.none", zones: 0, bonus: 0 },
  lesser: { label: "STARWROUGHT.Cover.lesser", zones: 1, bonus: 1 },
  standard: { label: "STARWROUGHT.Cover.standard", zones: 2, bonus: 2 },
  greater: { label: "STARWROUGHT.Cover.greater", zones: 3, bonus: 4 },
  total: { label: "STARWROUGHT.Cover.total", zones: 4, bonus: null }
});

/** Detection states, worst-known to best-known from the observer's point of view. */
export const DETECTION = Object.freeze({
  observed: { label: "STARWROUGHT.Detection.observed", bonus: 0, order: 3 },
  concealed: { label: "STARWROUGHT.Detection.concealed", bonus: 2, order: 2 },
  hidden: { label: "STARWROUGHT.Detection.hidden", bonus: 4, order: 1 },
  undetected: { label: "STARWROUGHT.Detection.undetected", bonus: 4, order: 0 }
});

/**
 * Natural Reach in feet (0.30.0, ruling 301). The Size's own (`SIZES[size].reach`; 2 for anything
 * unknown), unless a `[REACH N]` block on a Talent the character owns sets it (the Ancestry's
 * Root), plus every `[REACH +N]` adjustment; never below 0. The one computation, for the
 * character's data model and the self-test.
 * @param {string} size  A key of SIZES.
 * @param {{set?: number|null, add?: number}} [reach]  From the owned Talents' `reach` rules.
 * @returns {number}
 */
export function naturalReach(size, { set = null, add = 0 } = {}) {
  const own = ((set === null) || (set === undefined) || !Number.isFinite(Number(set))) ? (SIZES[size]?.reach ?? 2) : Number(set);
  return Math.max(0, own + (Number(add) || 0));
}

/** The Z-Size Foundry gives every token that nobody has set: one grid space. */
const UNSET_DEPTH = 1;

/**
 * How tall a creature's space stands, in feet (0.42.0; rulings 442 and 443). The one computation,
 * for the distance measure (canvas/geometry.mjs, `bodyOf`), the data models' `tall` and the
 * self-test.
 *
 * The Size decides: `SIZES[size].tall`, twice the space's width. It is READ, each time a gap is
 * measured, and never written to a token: a Z-Size is a movement field to Foundry, so a write to
 * every token would be a movement of every token (it can be refused by a wall, it leaves an undo
 * step on a fighter in a running Combat, and it fires a region's "token moved" behaviors), and a
 * token made some other way would read as one foot tall with nothing to say so.
 *
 * A token's own Z-Size (`depth`, in grid spaces) stands in the Size's place once somebody has
 * changed it from Foundry's default of 1: a long, low serpent. No Size is one foot tall, so a
 * Z-Size of exactly 1 is always "never set". With no Size known (a token with no creature behind
 * it) the Z-Size is all there is, the default included.
 *
 * @param {string} [size]  A key of SIZES.
 * @param {object} [token]
 * @param {number|null} [token.depth]     The token's Z-Size, in grid spaces.
 * @param {number} [token.distance]       Feet to a grid space; 1 on the system's grid.
 * @returns {number}  Feet, never negative.
 */
export function bodyHeight(size, { depth = null, distance = 1 } = {}) {
  const feet = (Number(distance) > 0) ? Number(distance) : 1;
  const z = ((depth === null) || (depth === undefined) || (depth === "")) ? NaN : Number(depth);
  const own = Number.isFinite(z) && (z >= 0);
  if (own && (z !== UNSET_DEPTH)) return z * feet;
  const tall = SIZES[size]?.tall;
  if (Number.isFinite(tall)) return tall;
  return own ? z * feet : 0;
}