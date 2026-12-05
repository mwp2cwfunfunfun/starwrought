/**
 * Awareness, read (0.48.0; rulings 533 to 560): what one token knows of another, and the state
 * that stands for the pair now.
 *
 * Everything here READS. The arithmetic is combat/awareness-rules.mjs (pure); the one writer is
 * documents/awareness.mjs (the active GM's client); each client draws from what is read here
 * (canvas/awareness.mjs); the rules ask the pair at the moment of a roll (rules/scene.mjs,
 * rules/engine.mjs).
 *
 * TWO THINGS MAKE A STATE (ruling 544), and only the first is stored:
 *
 *   KNOWLEDGE    one record for each observer, on the SUBJECT's token:
 *                  flags.starwrought.awareness.to.<observer token id> = { state, at }
 *                With no record the BASELINE stands: the worst of the Hidden, Undetected and
 *                Concealed statuses on the subject's own actor, which mean "to everyone" (ruling
 *                543), else Observed.
 *   ENVIRONMENT  what the light, the fog and the observer's own eyes allow. A Blinded observer is
 *                read here, since a status is on the actor wherever the scene is shown. Light and
 *                concealment Regions need the canvas: canvas/perception.mjs hands its reader in
 *                through `setEnvironmentReader`, and answers null on a client that is not showing
 *                the scene, where only what is known and Blinded count.
 *
 * A PAIR IS TWO TOKENS OF ONE SCENE. A token is always Observed by itself, and nothing is known
 * across scenes.
 *
 * This module imports the pure rules and the config barrel alone, so anything may import it.
 */

import * as SW from "../config.mjs";
import {
  OBSERVED, baselineOf, readRecord, recordsOf, knownState, effectiveState, environmentCap, viewOf, stateOf,
  readWrongFooted
} from "../combat/awareness-rules.mjs";

/** The flag on a token that holds what every observer knows of it. */
export const AWARENESS_FLAG = "awareness";

/** The path of the records, for a dotted update key. */
export const AWARENESS_PATH = `flags.${SW.SYSTEM_ID}.${AWARENESS_FLAG}`;

/**
 * The Region behavior that conceals (fog, smoke, brush; ruling 547): the system's type word, in
 * `system.json` and `CONFIG.RegionBehavior`. Kept here, where nothing of Foundry is needed, so the
 * data model (data/region-behaviors/concealment.mjs) and the map's reader (canvas/perception.mjs)
 * name one word.
 */
export const CONCEALMENT_TYPE = "concealment";

/** The TokenDocument behind a Token, a TokenDocument, or anything else (null). */
export function docOf(thing) {
  if (!thing) return null;
  if (thing.documentName === "Token") return thing;
  if (thing.document?.documentName === "Token") return thing.document;
  return null;
}

/** Is this token a creature that can know of others and be known (never a party's token)? */
export function isCreatureToken(doc) {
  const actor = doc?.actor ?? null;
  return !!actor?.system && (actor.type !== SW.PARTY_TYPE);
}

/** The awareness flag as stored on a token, or null. */
export function awarenessOf(thing) {
  return docOf(thing)?.flags?.[SW.SYSTEM_ID]?.[AWARENESS_FLAG] ?? null;
}

/** Every record on a subject's token, tidy, by observer token id. */
export function recordsOn(thing) {
  return recordsOf(awarenessOf(thing));
}

/** What the subject's own statuses give, "to everyone" (ruling 543). */
export function baselineFor(thing) {
  return baselineOf(docOf(thing)?.actor?.statuses ?? null);
}

/** Are these two tokens one pair: two different tokens of one scene? */
function isPair(subject, observer) {
  return !!subject && !!observer && (subject !== observer) && (subject.id !== observer.id)
    && (subject.parent === observer.parent);
}

/** One observer's record of a subject, tidy, or null. */
export function recordBetween(subjectThing, observerThing) {
  const subject = docOf(subjectThing);
  const observer = docOf(observerThing);
  if (!isPair(subject, observer)) return null;
  return readRecord(awarenessOf(subject)?.to?.[observer.id]);
}

/** What the observer KNOWS of the subject: its record, else the subject's baseline. */
export function knownBetween(subjectThing, observerThing) {
  const subject = docOf(subjectThing);
  const observer = docOf(observerThing);
  if (!isPair(subject, observer)) return OBSERVED;
  return knownState(awarenessOf(subject)?.to?.[observer.id], baselineFor(subject));
}

/**
 * Is the subject Wrong-Footed TO the observer, by a Hide or a Sneak that failed critically
 * (ruling 557)? Held beside the pair's record, on the subject's token, for as long as the
 * encounter it was put on in still runs; the writer ends it as the subject's next Opportunity
 * begins (documents/awareness-settle.mjs).
 */
export function wrongFootedBetween(subjectThing, observerThing) {
  const subject = docOf(subjectThing);
  const observer = docOf(observerThing);
  if (!isPair(subject, observer)) return false;
  const entry = readWrongFooted(awarenessOf(subject)?.wf?.[observer.id]);
  if (!entry) return false;
  return globalThis.game?.combats?.get(entry.combat)?.started === true;
}

/**
 * WHAT STANDS IN A SQUARE (ruling 554; a Strike at a square, a Point Out): the creature whose
 * space holds the point, the nearest by its middle when two do. Never the one asking, a token the
 * players are not shown, or a party's marker; and never a creature the asker has no idea is there
 * (the Undetected row: it "cannot target you at all"), so a guess finds what is Hidden to the
 * asker, and anything it can see.
 * @param {TokenDocument|null} askerToken   Whose guess it is.
 * @param {{x: number, y: number}} square   A point of the asker's scene, in pixels.
 * @returns {TokenDocument|null}
 */
export function creatureInSquare(askerToken, square) {
  const asker = docOf(askerToken);
  const scene = asker?.parent ?? null;
  const x = Number(square?.x);
  const y = Number(square?.y);
  if (!scene || !Number.isFinite(x) || !Number.isFinite(y)) return null;
  const sx = Number(scene.grid?.sizeX ?? scene.grid?.size) || 1;
  const sy = Number(scene.grid?.sizeY ?? scene.grid?.size) || 1;
  let best = null;
  let nearest = Infinity;
  for (const doc of scene.tokens) {
    if ((doc.id === asker.id) || doc.hidden || !isCreatureToken(doc)) continue;
    const w = (Number(doc.width) || 1) * sx;
    const h = (Number(doc.height) || 1) * sy;
    if ((x < doc.x) || (x > doc.x + w) || (y < doc.y) || (y > doc.y + h)) continue;
    let state = OBSERVED;
    try { state = stateBetween(doc, asker); } catch { state = OBSERVED; }
    if (state === "undetected") continue;
    const gap = Math.hypot(x - (doc.x + w / 2), y - (doc.y + h / 2));
    if (gap < nearest) {
      best = doc;
      nearest = gap;
    }
  }
  return best;
}

/** Is the observer Blinded (ruling 545)? */
export function isBlinded(observerThing) {
  return docOf(observerThing)?.actor?.statuses?.has?.("blinded") === true;
}

/** The canvas's reader of light and concealment, handed in by canvas/perception.mjs. */
let environmentReader = null;

/**
 * Hand in the reader of the environment: `(subject, observer) -> { light, senses, concealment }`,
 * or null on a client that cannot tell (it is not showing the scene, or the scene's light is not
 * read). One reader; the last one handed in stands.
 * @param {((subject: TokenDocument, observer: TokenDocument) => object|null)|null} reader
 */
export function setEnvironmentReader(reader) {
  environmentReader = (typeof reader === "function") ? reader : null;
}

/**
 * What the canvas can tell of the pair, or null: the light where the subject stands, the
 * observer's senses, a concealment Region on the line. Never throws: a reader that fails is
 * logged once in a while and read as "cannot tell".
 */
export function environmentBetween(subjectThing, observerThing) {
  const subject = docOf(subjectThing);
  const observer = docOf(observerThing);
  if (!environmentReader || !isPair(subject, observer)) return null;
  try {
    return environmentReader(subject, observer) ?? null;
  } catch (err) {
    console.error("STARWROUGHT | the light and concealment between two tokens could not be read", err);
    return null;
  }
}

/** The best state the environment allows for the pair (rulings 544 to 547). */
export function capBetween(subjectThing, observerThing) {
  const subject = docOf(subjectThing);
  const observer = docOf(observerThing);
  if (!isPair(subject, observer)) return OBSERVED;
  const facts = environmentBetween(subject, observer);
  return environmentCap({
    light: facts?.light ?? "bright",
    senses: facts?.senses ?? [],
    concealment: facts?.concealment === true,
    blinded: isBlinded(observer)
  });
}

/**
 * THE STATE OF THE PAIR: the worse of what the observer knows and what the environment allows.
 * @param {Token|TokenDocument} subjectThing   The creature perceived.
 * @param {Token|TokenDocument} observerThing  The creature perceiving.
 * @param {{environment?: boolean}} [options]  `environment: false` asks for what is known alone.
 * @returns {string} One of the four states.
 */
export function stateBetween(subjectThing, observerThing, { environment = true } = {}) {
  const known = knownBetween(subjectThing, observerThing);
  return environment ? effectiveState(known, capBetween(subjectThing, observerThing)) : known;
}

/**
 * Everything about one pair, for a screen that explains it (the GM's Awareness window).
 * @returns {{known: string, source: "record"|"status"|"none", cap: string, state: string, at: object|null, told: boolean}}
 *          `told` is whether the canvas could read the light and the fog for the pair.
 */
export function pairFacts(subjectThing, observerThing) {
  const subject = docOf(subjectThing);
  const observer = docOf(observerThing);
  const record = recordBetween(subject, observer);
  const baseline = baselineFor(subject);
  const known = knownBetween(subject, observer);
  const cap = capBetween(subject, observer);
  return {
    known,
    source: record ? "record" : (baseline !== OBSERVED) ? "status" : "none",
    cap,
    state: effectiveState(known, cap),
    at: record?.at ?? null,
    told: environmentBetween(subject, observer) !== null
  };
}

/** The other creature tokens of a token's scene: everyone who could perceive it, or be perceived by it. */
export function othersOf(thing) {
  const doc = docOf(thing);
  const scene = doc?.parent ?? null;
  if (!scene?.tokens) return [];
  return scene.tokens.filter(t => (t !== doc) && isCreatureToken(t));
}

/** The observers a subject is not Observed by, with the state to each. */
export function unobservedBy(subjectThing) {
  const subject = docOf(subjectThing);
  const out = [];
  for (const observer of othersOf(subject)) {
    const state = stateBetween(subject, observer);
    if (state !== OBSERVED) out.push({ observer, state });
  }
  return out;
}

/**
 * The tokens a user sees through on a scene (ruling 560): the creature tokens the user owns
 * there; with none, every player-owned character's token there (a spectator sees what the party
 * sees). Null for a GM, who sees everything.
 * @param {User} [user]
 * @param {Scene} [scene]
 * @returns {TokenDocument[]|null}
 */
export function viewersFor(user = game.user, scene = canvas?.scene) {
  if (!user || user.isGM) return null;
  const tokens = (scene?.tokens ?? []).filter(isCreatureToken);
  const mine = tokens.filter(t => t.actor.testUserPermission(user, "OWNER"));
  if (mine.length) return mine;
  return tokens.filter(t => (t.actor.type === "character") && t.actor.hasPlayerOwner);
}

/* -------------------------------------------- */
/*  This client's view                           */
/* -------------------------------------------- */

/**
 * What THIS client's user sees of each token, remembered between the changes that could alter it
 * (canvas/awareness.mjs forgets it on every one): a token's visibility is asked on every refresh
 * of the canvas, and the answer for a pair may read the light.
 * @type {Map<string, string>}  "<scene id>.<token id>" to a state.
 */
const views = new Map();

/**
 * Called on a player's client once its screen has been brought level with what its creatures now
 * know (canvas/awareness.mjs, `changed`): a window that prints a creature's name off a record
 * draws itself again (the Combat window).
 */
export const VIEW_HOOK = "starwrought.awarenessViewChanged";

/** The tokens this client's user sees through, by scene id; null for a GM. */
const eyes = new Map();

/** Forget what this client's user sees: a record, a place, a status or the light has changed. */
export function forgetViews() {
  views.clear();
  eyes.clear();
}

/**
 * What this client's user sees of a token (ruling 560): Observed for a GM and for the token's own
 * owner, else the best view among the user's own creatures on the token's scene.
 * @param {Token|TokenDocument} thing
 * @returns {string} One of the four states.
 */
export function clientView(thing) {
  const doc = docOf(thing);
  const scene = doc?.parent ?? null;
  if (!doc || !scene || (typeof game === "undefined") || !game.user || game.user.isGM) return OBSERVED;
  const key = `${scene.id}.${doc.id}`;
  const have = views.get(key);
  if (have) return have;
  if (!eyes.has(scene.id)) eyes.set(scene.id, viewersFor(game.user, scene));
  const view = viewOfToken(doc, eyes.get(scene.id), game.user);
  views.set(key, view);
  return view;
}

/** Is the token drawn on this client's screen, as far as awareness goes (Observed or Concealed)? */
export function drawnForClient(thing) {
  return rankOfView(clientView(thing)) <= 1;
}

/** Does this client's user know the creature is there at all (anything but Undetected)? */
export function knownToClient(thing) {
  return clientView(thing) !== "undetected";
}

function rankOfView(view) {
  return (view === "undetected") ? 3 : (view === "hidden") ? 2 : (view === "concealed") ? 1 : 0;
}

/**
 * Where this client's user last knew a Hidden token to be: the place on the record of the first
 * of the user's creatures that has it Hidden and remembers one. Null for none (a record set by
 * hand to Hidden from Undetected, a status "to everyone"). A Seek that finds a creature gives
 * its place.
 * @returns {{x: number, y: number, elevation: number}|null}
 */
export function lastSeenByClient(thing) {
  const doc = docOf(thing);
  const scene = doc?.parent ?? null;
  if (!doc || !scene || game.user.isGM) return null;
  if (!eyes.has(scene.id)) eyes.set(scene.id, viewersFor(game.user, scene));
  for (const viewer of eyes.get(scene.id) ?? []) {
    const record = recordBetween(doc, viewer);
    if ((record?.state === "hidden") && record.at) return record.at;
  }
  return null;
}

/**
 * What a viewer sees of one token: the best view among the tokens the viewer sees through. A GM,
 * and anyone who owns the token itself, sees it Observed.
 * @param {Token|TokenDocument} subjectThing
 * @param {TokenDocument[]|null} viewers   From `viewersFor`.
 * @param {User} [user]
 * @returns {string}
 */
export function viewOfToken(subjectThing, viewers, user = game.user) {
  const subject = docOf(subjectThing);
  if (!subject || (viewers === null)) return OBSERVED;
  if (!isCreatureToken(subject)) return OBSERVED;
  if (subject.actor?.testUserPermission?.(user, "OWNER")) return OBSERVED;
  const eyes = viewers.filter(v => (v !== subject) && (v.parent === subject.parent));
  if (!eyes.length) return stateOf(baselineFor(subject));
  return viewOf(eyes.map(v => stateBetween(subject, v)));
}
