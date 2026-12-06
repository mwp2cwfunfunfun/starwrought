/**
 * STARWROUGHT: perception on the map (0.48.0; rulings 540 and 544 to 549).
 *
 * What only a client showing the scene can tell of two creatures:
 *
 *  - THE LIGHT where one of them stands (ruling 546): bright, dim, dark, or magical darkness, read
 *    from Foundry's own light and darkness sources. Only on a scene with Token Vision, and only
 *    while the world setting `awarenessLight` is on; otherwise every place reads as bright.
 *  - THE SENSES of the other (`[SENSES low-light vision]`, `[SENSES darkvision]` on the Talents it
 *    owns, the Ancestry's Senses text, an adversary's Senses field), as the keys the pure rules
 *    read (combat/awareness-rules.mjs, `senseKeysOf`).
 *  - A CONCEALMENT REGION on the straight line between the two (ruling 547): fog, smoke, brush.
 *    A Region with the Concealment behavior (data/region-behaviors/concealment.mjs).
 *  - COVER between them (ruling 540; Mike: "Graded by how much is blocked"): a creature standing
 *    in the line, a raised tower shield, and since 0.48.0 A WALL, by how many of nine points of
 *    the body the other's eye does not reach (`wallGrade`, by exact thirds). ONE FINDER,
 *    `coverSourcesBetween`, for an attack (combat/attack-coordinator.mjs; 0.47.0's finder moved
 *    here) and for hiding (`hidingFacts`), which leaves the creature's own shield out (ruling 549).
 *
 * ON A CLIENT THAT IS NOT SHOWING THE SCENE none of this can be read: the light and the Regions
 * answer "cannot tell" (helpers/awareness.mjs then counts what is known, and Blinded, alone), and
 * no wall is found. The creatures in a line and the shield are read off the documents, so they
 * are found anywhere.
 *
 * WHAT IS A WALL HERE: one that blocks SIGHT, asked of Foundry's sight polygon backend as
 * `canSeeToken` asks it (rules/scene.mjs). A window (it stops a body and not the eye) gives no
 * cover the system finds; the GM sets that by hand in the Combat window.
 *
 * Nothing here is stored. `registerPerception()` hands the reader to helpers/awareness.mjs and
 * calls the hook `starwrought.perceptionChanged` whenever the light, a Region or a wall moved, so
 * a screen that drew from it draws again (canvas/awareness.mjs, the Maneuvers tab).
 */

import * as SW from "../config.mjs";
import { setting } from "../helpers/settings.mjs";
import { OBSERVED, senseKeysOf, wallGrade, canLocate, knowsOf, isUnseen, staysUnseen, lightLevel, linePoints } from "../combat/awareness-rules.mjs";
import { strongestSource } from "../combat/cover-rules.mjs";
import {
  CONCEALMENT_TYPE, docOf, knownBetween, stateBetween, capBetween, setEnvironmentReader, othersOf
} from "../helpers/awareness.mjs";
import { bodyOf, tokensBetween, gapBetween } from "./geometry.mjs";

/** The hook called when what the map says of perception may have moved. */
export const PERCEPTION_HOOK = "starwrought.perceptionChanged";

/** How many points of a line a Concealment Region is asked about, at most. */
const LINE_SAMPLES = 24;

/** Where along a footprint the nine points of a body stand: a sixth in from each edge, and the middle. */
const BODY_FRACTIONS = Object.freeze([1 / 6, 1 / 2, 5 / 6]);

/** Is this client showing the scene? Only then can the light, the Regions and the walls be read. */
export function viewing(scene) {
  return !!globalThis.canvas?.ready && !!scene && (canvas.scene === scene);
}

/** Is the light read on this scene (ruling 546)? Token Vision on, the setting on, the scene shown. */
export function lightRead(scene) {
  return viewing(scene) && (scene.tokenVision !== false) && !!setting("awarenessLight", true);
}

/** A token's footprint in scene pixels. */
function footprint(doc) {
  const grid = doc.parent?.grid ?? canvas.grid;
  const sx = Number(grid.sizeX ?? grid.size) || 1;
  const sy = Number(grid.sizeY ?? grid.size) || 1;
  return { x: Number(doc.x) || 0, y: Number(doc.y) || 0, w: (Number(doc.width) || 1) * sx, h: (Number(doc.height) || 1) * sy };
}

/** The middle of a token's body: its footprint's centre, half its height up (an ElevatedPoint). */
export function middleOf(doc) {
  const box = footprint(doc);
  const body = bodyOf(doc);
  return { x: box.x + box.w / 2, y: box.y + box.h / 2, elevation: (Number(body.elevation) || 0) + (Number(body.tall) || 0) / 2 };
}

/** Nine points of a token's body, on the flat, for a wall's cover. */
function bodyPoints(doc) {
  const box = footprint(doc);
  const points = [];
  for (const fy of BODY_FRACTIONS) for (const fx of BODY_FRACTIONS) points.push({ x: box.x + box.w * fx, y: box.y + box.h * fy });
  return points;
}

/* -------------------------------------------- */
/*  What one synchronous pass may reuse         */
/* -------------------------------------------- */

/**
 * The light where a token stands and the scene's Concealment Regions are asked for every pair of
 * a pass (a screen's redraw asks every token against every other). They are kept for the pass,
 * and forgotten before anything else can run: a timer of no length, and every hook that says the
 * map moved.
 */
const memo = { light: new Map(), regions: null, timer: null };

function remember() {
  if (memo.timer !== null) return;
  memo.timer = setTimeout(forgetPerception, 0);
}

/** Forget what the pass kept. */
export function forgetPerception() {
  if (memo.timer !== null) clearTimeout(memo.timer);
  memo.timer = null;
  memo.light.clear();
  memo.regions = null;
}

/* -------------------------------------------- */
/*  The light                                   */
/* -------------------------------------------- */

/**
 * The light at a point of the scene shown (ruling 546): `magical` inside a darkness source;
 * `bright` under the scene's global light, or within a light's bright radius; `dim` inside a
 * light and beyond its bright radius; `dark` inside no light at all. Foundry's own tests decide
 * what "inside" is (a light's walls, its priority against a darkness source).
 * @param {{x: number, y: number, elevation?: number}} point
 * @returns {"bright"|"dim"|"dark"|"magical"}
 */
export function lightAt(point) {
  const effects = canvas.effects;
  const at = { x: Number(point.x) || 0, y: Number(point.y) || 0, elevation: Number(point.elevation) || 0 };
  if (effects.testInsideDarkness(at)) return lightLevel({ darkness: true });
  const global = canvas.environment?.globalLightSource ?? null;
  if (global?.active) {
    const { min, max } = global.data?.darkness ?? { min: 0, max: 1 };
    const level = effects.getDarknessLevel(at);
    if ((level >= min) && (level <= max)) return lightLevel({ global: true });
  }
  const lights = [];
  for (const source of effects.lightSources) {
    if (!source?.active || (source === global) || source.isPreview) continue;
    if (!source.testPoint(at)) continue;
    lights.push({
      bright: Number(source.data?.bright) || 0,
      distance: Math.hypot(at.x - (Number(source.x) || 0), at.y - (Number(source.y) || 0))
    });
  }
  return lightLevel({ lights });
}

/** The light where a token stands (its body's middle), or `bright` where the light is not read. */
export function lightOn(thing) {
  const doc = docOf(thing);
  if (!doc || !lightRead(doc.parent)) return "bright";
  const key = `${doc.id}:${doc.x}:${doc.y}:${doc.elevation}`;
  if (memo.light.has(key)) return memo.light.get(key);
  let level = "bright";
  try {
    level = lightAt(middleOf(doc));
  } catch (err) {
    console.error("STARWROUGHT | the light where a token stands could not be read; taken as bright", err);
  }
  memo.light.set(key, level);
  remember();
  return level;
}

/* -------------------------------------------- */
/*  The senses                                  */
/* -------------------------------------------- */

/**
 * The sense keys of a creature (`low-light`, `darkvision`): what its Talents' `[SENSES ...]` blocks
 * say, its Ancestry's Senses text, and an adversary's Senses field. A sense the rules do not read
 * is not a key, and is not reported.
 * @param {Actor|null} actor
 * @returns {string[]}
 */
export function sensesOf(actor) {
  const sys = actor?.system ?? {};
  return senseKeysOf([
    ...(Array.isArray(sys.features?.senses) ? sys.features.senses : []),
    sys.details?.ancestry?.senses ?? "",
    (typeof sys.details?.senses === "string") ? sys.details.senses : ""
  ]);
}

/* -------------------------------------------- */
/*  Concealment Regions                         */
/* -------------------------------------------- */

/** The Regions of the scene shown that carry an enabled Concealment behavior. */
function concealmentRegions(scene) {
  if (memo.regions) return memo.regions;
  const out = [];
  for (const region of scene?.regions ?? []) {
    if ([...(region.behaviors ?? [])].some(b => !b.disabled && (b.type === CONCEALMENT_TYPE))) out.push(region);
  }
  memo.regions = out;
  remember();
  return out;
}

/**
 * Does a Concealment Region stand on the straight line between the middles of two bodies (ruling
 * 547)? The ends count, so a creature standing in fog is Concealed to one outside it, and one
 * outside it to a creature in it. The line is asked at up to twenty-four points, never further
 * apart than half a grid space; a patch thinner than that between two distant creatures can be
 * missed.
 * @param {TokenDocument} subject
 * @param {TokenDocument} observer
 * @returns {boolean}
 */
export function concealedByRegion(subject, observer) {
  const scene = subject?.parent ?? null;
  if (!viewing(scene) || (observer?.parent !== scene)) return false;
  const regions = concealmentRegions(scene);
  if (!regions.length) return false;
  const size = Number(scene.grid?.size) || 1;
  for (const point of linePoints(middleOf(observer), middleOf(subject), size / 2, LINE_SAMPLES)) {
    for (const region of regions) {
      try {
        if (region.testPoint(point)) return true;
      } catch (err) {
        console.error("STARWROUGHT | a Concealment Region could not be asked about a point", err);
      }
    }
  }
  return false;
}

/* -------------------------------------------- */
/*  The reader helpers/awareness.mjs asks       */
/* -------------------------------------------- */

/**
 * What the map tells of one pair: the light where the subject stands, the observer's senses, and
 * a Concealment Region on the line. Null on a client that is not showing their scene.
 */
function readEnvironment(subject, observer) {
  const scene = subject?.parent ?? null;
  if (!viewing(scene) || (observer?.parent !== scene)) return null;
  return {
    light: lightOn(subject),
    senses: sensesOf(observer.actor),
    concealment: concealedByRegion(subject, observer)
  };
}

/* -------------------------------------------- */
/*  Cover                                       */
/* -------------------------------------------- */

/**
 * How much of a body a sight-blocking wall keeps from another's eye: nine points of the subject's
 * footprint, each asked from the middle of the observer's (ruling 540). `read` is false where no
 * wall could be asked about (the scene is not shown, the two stand on different scenes).
 * @param {Token|TokenDocument} observerThing  Whose eye.
 * @param {Token|TokenDocument} subjectThing   Whose body.
 * @returns {{blocked: number, total: number, grade: string, sight: boolean, read: boolean}}
 *   `sight`: the eye reaches some part of the body.
 */
export function wallCoverBetween(observerThing, subjectThing) {
  const none = { blocked: 0, total: 0, grade: "none", sight: true, read: false };
  const observer = docOf(observerThing);
  const subject = docOf(subjectThing);
  if (!observer || !subject || (observer.id === subject.id)) return none;
  if (!viewing(subject.parent) || (observer.parent !== subject.parent)) return none;
  const backend = globalThis.CONFIG?.Canvas?.polygonBackends?.sight;
  if (typeof backend?.testCollision !== "function") return none;
  const eye = middleOf(observer);
  const origin = { x: eye.x, y: eye.y };
  const points = bodyPoints(subject);
  let blocked = 0;
  try {
    for (const point of points) {
      if (backend.testCollision(origin, point, { type: "sight", mode: "any" })) blocked++;
    }
  } catch (err) {
    console.warn("STARWROUGHT | the walls between two tokens could not be read; no wall is counted:", err);
    return none;
  }
  return { blocked, total: points.length, grade: wallGrade(blocked, points.length), sight: blocked < points.length, read: true };
}

/**
 * WHAT ACTING AGAINST A CREATURE REVEALS (ruling 535, Mike: "Revealed unless covered"). One
 * reading for an attack (0.48.0; combat/attack-coordinator.mjs, `#settleAwareness`) and for a
 * Maneuver whose check is read against a creature's Defense (0.51.0; ruling 590, Mike: "it
 * should reveal the user"; documents/awareness-settle.mjs, `settleManeuverReveal`).
 *
 * For an observer that did not know where the acting creature was (Hidden or Undetected to it,
 * by what it KNOWS: a record, or the status on the acting creature's token):
 *  - it now knows something is there, and where it came from (at least Hidden, with the place);
 *  - and "Staying hidden" decides the rest: with no concealment and no cover from that observer
 *    the acting creature is Observed by it. Its own shield is nothing to hide behind (ruling 549).
 * A creature the observer could not see only because of the dark has nothing stored to change.
 *
 * The map is read on this client: `read` false (this screen is not showing the scene) leaves the
 * creature Hidden and says so with `unjudged`.
 * @param {TokenDocument} acting
 * @param {TokenDocument} observer
 * @param {{read?: boolean}} [options]
 * @returns {{operations: object[], unjudged: boolean}|null}  Null when nothing is to be written.
 */
export function actingReveals(acting, observer, { read = true } = {}) {
  if (!acting || !observer || (acting.id === observer.id) || !acting.parent || (acting.parent !== observer.parent)) return null;
  if (!isUnseen(knownBetween(acting, observer))) return null;
  const operations = [{ subject: acting.id, observer: observer.id, op: "atLeast", state: "hidden" }];
  if (!read) return { operations, unjudged: true };
  const cover = coverGradeBetween(observer, acting, { shield: false });
  const stays = staysUnseen({ cap: capBetween(acting, observer), cover, sight: cover !== "total" });
  if (!stays) operations.push({ subject: acting.id, observer: observer.id, op: "reveal" });
  return { operations, unjudged: false };
}

/**
 * Does this token give cover by standing in a line between two others (rulings 527 and 553)?
 * Never one hidden from the players, a party's marker or the fallen (Unconscious, Dead).
 * And never a creature that either of the two cannot locate: cover from a creature nobody has
 * found would tell on it, where the attack card says why the defender has cover. What each of the
 * two KNOWS is asked (a record, or the status on the token), never the light: a creature standing
 * in the dark is in the way all the same.
 */
export function givesCover(doc, observer = null, subject = null) {
  const actor = doc?.actor;
  if (!actor || doc.hidden || (actor.type === SW.PARTY_TYPE)) return false;
  // The unconscious and the dead give no cover; a Dying creature on its feet does (0.50.0).
  if (actor.system?.conscious === false) return false;
  const statuses = actor.statuses ?? new Set();
  if (["unconscious", "dead"].some(s => statuses.has(s))) return false;
  for (const party of [observer, subject]) {
    if (party && isUnseen(knownBetween(doc, party))) return false;
  }
  return true;
}

/**
 * WHAT THE SYSTEM FINDS BETWEEN TWO CREATURES (0.47.0, rulings 518 and 527; walls since 0.48.0,
 * ruling 540), as the sources a cover record is made from (combat/cover-rules.mjs):
 *  - a raised shield that gives cover (the tower shield: `system.cover`), against every observer
 *    whichever way it faces; left out with `shield: false` (hiding, ruling 549);
 *  - a creature standing in the straight line between the two, middle to middle with heights
 *    counted: Lesser Cover, however many stand there;
 *  - a wall, by how much of the body it keeps from the eye: Lesser, Cover, Greater or Total.
 * The strongest stands; they do not add. With no token for either there is no line to draw, and
 * only the shield is found. Never throws.
 * @param {Token|TokenDocument|null} observerThing  Whose attack, or whose eye.
 * @param {Token|TokenDocument|null} subjectThing   Who has the cover.
 * @param {object} [options]
 * @param {Actor|null} [options.subject]  The creature that has the cover, when it has no token.
 * @param {boolean} [options.shield]      Count its own raised shield. Default true.
 * @returns {Array<{kind: string, name: string, grade?: string}>}
 */
export function coverSourcesBetween(observerThing, subjectThing, { subject = undefined, shield = true } = {}) {
  const sources = [];
  const observer = docOf(observerThing);
  const target = docOf(subjectThing);
  const actor = (subject === undefined) ? (target?.actor ?? null) : subject;
  if (shield) {
    try {
      for (const item of actor?.items ?? []) {
        if ((item.type === "shield") && item.system?.cover && item.system?.raised && item.system?.held) sources.push({ kind: "shield", name: item.name });
      }
    } catch (err) {
      console.error("STARWROUGHT | a creature's shield could not be read for cover", err);
    }
  }
  const scene = target?.parent ?? null;
  if (!observer || !target || !scene || (observer.parent !== scene) || (observer.id === target.id)) return sources;
  try {
    const others = [...scene.tokens].filter(doc => (doc.id !== observer.id) && (doc.id !== target.id) && givesCover(doc, observer, target));
    for (const doc of tokensBetween(observer, target, others)) sources.push({ kind: "creature", name: doc.name });
  } catch (err) {
    console.error("STARWROUGHT | the line between two creatures could not be read for cover", err);
  }
  const wall = wallCoverBetween(observer, target);
  if (wall.grade !== "none") sources.push({ kind: "wall", name: "", grade: wall.grade });
  return sources;
}

/**
 * The grade of the cover one creature has from another, as the system finds it: `none`, `lesser`,
 * `standard`, `greater` or `total`.
 */
export function coverGradeBetween(observerThing, subjectThing, options = {}) {
  return strongestSource(coverSourcesBetween(observerThing, subjectThing, options))?.grade ?? "none";
}

/* -------------------------------------------- */
/*  Hiding                                      */
/* -------------------------------------------- */

/** Can this token's creature perceive anything at all? Not the fallen, and not a party's marker. */
function perceives(doc) {
  const actor = doc?.actor;
  if (!actor?.system || (actor.type === SW.PARTY_TYPE)) return false;
  if (actor.system.conscious === false) return false;
  const statuses = actor.statuses ?? new Set();
  return !["unconscious", "dead"].some(s => statuses.has(s));
}

/**
 * WHAT A CREATURE HAS TO HIDE BEHIND, creature by creature (Hide's Requirements: "you have cover
 * or concealment from the creature"): for every other creature that can locate it now, whether
 * the light or a Region conceals it from that one, and the cover it has from that one, its own
 * shield left out (ruling 549). A token hidden from the players is not asked about, so the
 * Maneuvers tab never tells on it. Null on a client that is not showing the scene.
 *
 * TWO ASKERS, TWO QUESTIONS (the review of 0.48.0). The GM's settling of a Hide asks about the
 * creatures that CAN LOCATE the hider, which is what the Maneuver reads. THE SHEET (`sheet: true`;
 * helpers/situation.mjs, for `[VISIBLE concealment or cover]`) may not ask that: who can locate
 * the character is what a Hide's result changes, so a tab that followed it would tell the player
 * whether the Hide worked (the row left the tab after a Success and stayed after a Failure),
 * against ruling 538, "The GM only", and it would tell of a creature the character does not know
 * is there. The sheet asks about every creature THE CHARACTER KNOWS OF, whatever that creature
 * makes of the character: the map and the character's own knowledge, and nothing a roll decided.
 * @param {Token|TokenDocument} subjectThing
 * @param {object} [options]
 * @param {boolean} [options.sheet]  The Maneuvers tab's ask: by what the character knows, never by who can locate it.
 * @returns {{concealment: boolean, cover: boolean, from: Array<{observer: TokenDocument, state: string, cap: string, cover: string, sight: boolean}>}|null}
 */
export function hidingFacts(subjectThing, { sheet = false } = {}) {
  const subject = docOf(subjectThing);
  if (!subject || !viewing(subject.parent)) return null;
  const from = [];
  let concealment = false;
  let cover = false;
  for (const observer of othersOf(subject)) {
    if (observer.hidden || !perceives(observer)) continue;
    const state = stateBetween(subject, observer);
    if (sheet ? !knowsOf(stateBetween(observer, subject)) : !canLocate(state)) continue;
    const cap = capBetween(subject, observer);
    const grade = coverGradeBetween(observer, subject, { shield: false });
    if (cap !== OBSERVED) concealment = true;
    if (grade !== "none") cover = true;
    from.push({ observer, state, cap, cover: grade, sight: grade !== "total" });
  }
  return { concealment, cover, from };
}

/**
 * A token as it would stand at another place (0.48.0): the same document, read through, with its
 * place replaced. For asking the map about where a move ENDS: while a token glides, its document
 * reports the place it has reached so far (Foundry animates a move through the document), and the
 * one writer of awareness may settle a move before the glide is over, or in a tab that draws no
 * frames at all. Never written to, and never handed to anything that keeps it.
 * @param {TokenDocument} doc
 * @param {{x: number, y: number, elevation?: number}} at
 * @returns {TokenDocument}
 */
export function placedAt(doc, at) {
  const fixed = value => ({ value, enumerable: true, configurable: true });
  return Object.create(doc, {
    x: fixed(Number(at?.x) || 0),
    y: fixed(Number(at?.y) || 0),
    elevation: fixed(Number(at?.elevation) || 0)
  });
}

/**
 * WHAT EVERY OTHER CREATURE COULD MAKE OF A CREATURE STANDING AT A PLACE (0.48.0; a move's end):
 * for each creature that perceives, what the light and the fog allow it there (`cap`), the cover
 * the subject has from it, its own shield left out (ruling 549), whether its eye reaches any part
 * of the subject (`sight`), and the gap between them in feet. Every observer is asked, whatever it
 * knows of the subject now: the caller reads that. A token hidden from the players is not asked,
 * unless `hidden` says so: for what the GM alone is told (Avoid Notice as an encounter begins,
 * when the enemies are often still hidden from the players).
 * Null on a client that is not showing the scene.
 * @param {Token|TokenDocument} subjectThing
 * @param {{x: number, y: number, elevation?: number}|null} [at]  Where it stands; its own place when null.
 * @param {object} [options]
 * @param {boolean} [options.hidden]  Ask the tokens hidden from the players too.
 * @returns {Array<{observer: TokenDocument, cap: string, cover: string, sight: boolean, gap: number}>|null}
 */
export function perceivedAt(subjectThing, at = null, { hidden = false } = {}) {
  const subject = docOf(subjectThing);
  if (!subject || !viewing(subject.parent)) return null;
  const there = at ? placedAt(subject, at) : subject;
  const out = [];
  for (const observer of othersOf(subject)) {
    if ((observer.hidden && !hidden) || !perceives(observer)) continue;
    const cap = capBetween(there, observer);
    const cover = coverGradeBetween(observer, there, { shield: false });
    let gap = Infinity;
    try {
      gap = gapBetween(observer, there);
    } catch {
      gap = Infinity;
    }
    out.push({ observer, cap, cover, sight: cover !== "total", gap });
  }
  return out;
}

/* -------------------------------------------- */
/*  Wiring                                      */
/* -------------------------------------------- */

/** The hooks that say a wall, a Region or one of its behaviors moved. */
const MAP_HOOKS = Object.freeze([
  "createWall", "updateWall", "deleteWall",
  "createRegion", "updateRegion", "deleteRegion",
  "createRegionBehavior", "updateRegionBehavior", "deleteRegionBehavior"
]);

/** Say that what the map tells of perception may have moved. */
export function perceptionChanged() {
  forgetPerception();
  Hooks.callAll(PERCEPTION_HOOK);
}

/** How long the light must have been still before the screens are told, in milliseconds. */
const LIGHT_SETTLE = 120;

/** The longest the screens wait while the light keeps moving. */
const LIGHT_LONGEST = 500;

const lightWait = { timer: null, since: 0 };

/**
 * THE LIGHT MOVED (the review of 0.48.0). Foundry calls `lightingRefresh` on every frame of the
 * glide of anything that sees or shines, so through the first cut every token's icons, the
 * markers, a player's tracker and the GM's Awareness window were drawn again some twenty-five
 * times a second for as long as a token moved. What this file remembers is still forgotten AT
 * ONCE, so a rule that asks reads the light as it is; the SCREENS are told once the light has
 * been still for a moment, and never later than half a second after it began to move.
 */
function lightMoved() {
  forgetPerception();
  const now = Date.now();
  if (lightWait.timer !== null) clearTimeout(lightWait.timer);
  else lightWait.since = now;
  const wait = Math.max(0, Math.min(LIGHT_SETTLE, (lightWait.since + LIGHT_LONGEST) - now));
  lightWait.timer = setTimeout(() => {
    lightWait.timer = null;
    Hooks.callAll(PERCEPTION_HOOK);
  }, wait);
}

/**
 * Hand the reader to helpers/awareness.mjs and listen for what moves the answers: the lighting
 * (Foundry's own `lightingRefresh`, called once the sources are in place again; settled, see
 * `lightMoved`), the walls, the Regions, the scene's Token Vision, and the setting.
 */
export function registerPerception() {
  setEnvironmentReader(readEnvironment);
  Hooks.on("lightingRefresh", lightMoved);
  Hooks.on("canvasReady", forgetPerception);
  for (const hook of MAP_HOOKS) Hooks.on(hook, perceptionChanged);
  Hooks.on("updateScene", (scene, changes) => {
    if ((scene === globalThis.canvas?.scene) && (("tokenVision" in (changes ?? {})) || ("environment" in (changes ?? {})))) perceptionChanged();
  });
}
