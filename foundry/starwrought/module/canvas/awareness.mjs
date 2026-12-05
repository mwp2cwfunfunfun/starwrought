/**
 * Awareness on each player's screen (0.48.0; rulings 533, 535, 560).
 *
 * Mike, 2026-12-04: "undetected (PC doesn't see token and also doesn't see actor on combat
 * tracker), hidden (PC doesn't see token but does see on combat tracker), concealed (PC sees token
 * w/ concealed indicator and does see on combat tracker), visible/detected ... Ideally it would be
 * on an Actor by Actor basis --- that is, even allies should not automatically be able to see
 * hidden allies".
 *
 * EVERY CLIENT DRAWS ITS OWN SCREEN from what its user's own creatures know
 * (helpers/awareness.mjs, `clientView`): the best view among them (ruling 560). The GM sees every
 * token, with a badge on one that some creature does not have Observed.
 *
 *   OBSERVED     the token, as ever.
 *   CONCEALED    the token, with a badge among its status icons.
 *   HIDDEN       no token; a marker where the user's creature last knew it to be; its tracker row.
 *   UNDETECTED   no token, no marker, no tracker row.
 *
 * WHAT THIS FILE DOES: it installs the Token class whose `isVisible` is core's answer with a veto
 * for Hidden and Undetected (so everything that already asks `token.visible` follows: the reach
 * bands, the aura rings, the Bind's chain, the targeting arrows, a template's targets), and whose
 * status icons carry the badge; it draws the last-seen markers; it cancels a chat bubble over a
 * creature this user cannot see and releases a target that leaves view; and it forgets the
 * remembered views and redraws whenever a record, a place, a status or the light changes. The
 * tracker's rows are `SwCombatant#visible` (documents/combat.mjs), and the drag ruler's are
 * canvas/ruler.mjs; both ask the same view.
 *
 * IT IS DRAWN, NOT SECURED. A token this user cannot see is still in the scene's data on this
 * client, as a token the GM has hidden is.
 */

import * as SW from "../config.mjs";
import { OBSERVED, worse } from "../combat/awareness-rules.mjs";
import {
  baselineFor, clientView, drawnForClient, forgetViews, isCreatureToken, lastSeenByClient, unobservedBy, VIEW_HOOK
} from "../helpers/awareness.mjs";
// The attack flow's cards name nobody this client does not know of (documents/cards/unseen.mjs).
import { redrawMaskedCards } from "../documents/cards/unseen.mjs";

const LAYER_NAME = "starwrought.awareness";

/** The badge's tint, so it is told from a status icon the token carries itself. */
const BADGE_TINT = 0x7fb6d8;

/** The marker's colour. */
const MARKER_COLOR = 0xc07ad8;

let layer = null;
let timer = null;

/** What this client last drew (`pictureOf`), so a look that finds nothing changed draws nothing. */
let drawn = null;

/** The wait for the tokens still on their way (`lookWhenArrived`), or null. */
let arrival = null;

/* -------------------------------------------- */
/*  Registration                                 */
/* -------------------------------------------- */

/**
 * Install the Token class and the hooks. Called once, at init, AFTER anything else that replaces
 * `CONFIG.Token.objectClass`: the class extends whatever is configured, as the ruler does.
 */
export function registerAwarenessDisplay() {
  installTokenClass();
  // A canvas drawn afresh has new tokens and no marker layer: everything is drawn, whatever was.
  Hooks.on("canvasReady", () => { layer = null; arrival = null; changed({ force: true }); });
  Hooks.on("updateToken", (doc, changes) => {
    if (doc.parent !== canvas?.scene) return;
    const moved = ["x", "y", "elevation", "width", "height", "hidden", "displayName"].some(k => k in changes);
    if (moved || foundry.utils.hasProperty(changes, `flags.${SW.SYSTEM_ID}`)) changedSoon();
  });
  for (const hook of ["createToken", "deleteToken"]) {
    Hooks.on(hook, doc => { if (doc.parent === canvas?.scene) changedSoon(); });
  }
  // A status is a baseline (Hidden, Undetected, Concealed, "to everyone") or the observer's own
  // eyes (Blinded); who owns a creature decides whose eyes a player sees through.
  for (const hook of ["createActiveEffect", "updateActiveEffect", "deleteActiveEffect"]) Hooks.on(hook, () => changedSoon());
  Hooks.on("updateActor", (actor, changes) => { if ("ownership" in changes) changedSoon(); });
  Hooks.on("chatBubbleHTML", token => (drawnForClient(token) ? undefined : false));
  // The light, a Concealment Region or a wall moved (canvas/perception.mjs): what the map allows
  // for a pair may have moved with it, and nothing is stored to say so.
  Hooks.on("starwrought.perceptionChanged", () => changedSoon());
  // The attack flow's cards name nobody this client does not know of: drawn once the canvas is up.
  Hooks.on("canvasReady", () => redrawMaskedCards());
}

/** Something changed that could alter what this client sees: redraw, once, shortly. */
export function changedSoon() {
  // What is remembered is forgotten AT ONCE, so nothing asked before the redraw (a window drawn
  // by another event, a card) reads a view that no longer stands; only the drawing waits.
  forgetViews();
  if (timer) return;
  timer = setTimeout(() => {
    timer = null;
    changed();
  }, 40);
}

/**
 * WHAT THIS CLIENT WOULD DRAW, as one string: for each creature its view, its badge, and for a
 * Hidden one the marker's place, size and words. Everything `changed` draws is read from these,
 * so two equal pictures draw the same screen.
 */
function pictureOf() {
  const gm = game.user.isGM;
  const parts = [];
  for (const doc of canvas.scene.tokens) {
    if (!isCreatureToken(doc)) continue;
    const view = gm ? "" : clientView(doc);
    const badge = badgeFor(doc)?.state ?? "";
    let marker = "";
    if (!gm && !doc.hidden && (view === "hidden")) {
      const at = lastSeenByClient(doc);
      if (at) marker = [at.x, at.y, doc.width, doc.height, nameShown(doc) ? 1 : 0].join(",");
    }
    parts.push([doc.id, doc.name, view, badge, marker, doc.hidden ? 1 : 0].join("/"));
  }
  return `${canvas.scene.id}#${parts.join("|")}`;
}

/** The movement animations running on the viewed scene's tokens right now: one promise each. */
function movingTokens() {
  return (canvas?.tokens?.placeables ?? []).map(token => token.movementAnimationPromise).filter(Boolean);
}

/**
 * LOOK AGAIN WHEN THE TOKENS HAVE ARRIVED (the review of 0.48.0). While a token glides its
 * document reports a place on the way, and `updateToken` is heard once, as the move begins: so a
 * look made then reads the fog and the light of a place the mover is only passing. A look that
 * finds a token moving waits for the last of them and looks once more, as the Maneuvers tab does
 * (apps/actor-sheet.mjs). One wait at a time.
 */
function lookWhenArrived() {
  if (arrival) return;
  const moving = movingTokens();
  if (!moving.length) return;
  const wait = Promise.allSettled(moving).then(() => {
    if (arrival !== wait) return;
    arrival = null;
    changedSoon();
  });
  arrival = wait;
}

/**
 * Forget the remembered views and bring the screen level with what stands now. NOTHING IS DRAWN
 * WHEN NOTHING CHANGED (the review of 0.48.0): the look is asked for by many things that seldom
 * alter what this client sees (a status on any creature, the light settling after a glide), and
 * through the first cut each one redrew every token's icons, the markers, a player's tracker and
 * the attack flow's cards. `force` draws whatever was drawn before.
 * @param {object} [options]
 * @param {boolean} [options.force]
 */
export function changed({ force = false } = {}) {
  forgetViews();
  if (!canvas?.ready || !canvas.scene) return;
  lookWhenArrived();
  let picture = null;
  try {
    picture = pictureOf();
  } catch (err) {
    console.error("STARWROUGHT | what this screen shows of who perceives whom could not be read", err);
  }
  if (!force && (picture !== null) && (picture === drawn)) return;
  drawn = picture;
  for (const token of canvas.tokens?.placeables ?? []) {
    token.renderFlags.set({ refreshVisibility: true, refreshState: true, redrawEffects: true });
  }
  drawMarkers();
  if (game.user.isGM) return;
  releaseUnseenTargets();
  // The tracker lists a creature only while this user knows it is there (SwCombatant#visible).
  if (game.combats?.size && ui.combat?.rendered) ui.combat.render();
  // And the attack flow's cards name it only then: drawn again when who is known has moved.
  redrawMaskedCards();
  // The Combat window prints names off the attack's record too (apps/combat-prompt.mjs).
  Hooks.callAll(VIEW_HOOK);
}

/* -------------------------------------------- */
/*  The Token                                    */
/* -------------------------------------------- */

function installTokenClass() {
  const Base = CONFIG.Token.objectClass;

  class SwToken extends Base {
    /** The run of `_drawEffects` in flight, so a slower one never adds its badge to a newer draw. */
    #badgeRun = 0;

    /**
     * Core's answer, with a veto: a creature that is Hidden or Undetected to every creature this
     * user sees through is not drawn. Never for a preview or a token the user controls, and never
     * for the GM or the token's own owner (`clientView` answers Observed for both).
     * @override
     */
    get isVisible() {
      const seen = super.isVisible;
      if (!seen || this.isPreview || this.controlled) return seen;
      if (drawnForClient(this.document)) return true;
      this.detectionFilter = null;
      return false;
    }

    /**
     * The status icons, and one more: for a player, the Concealed badge on a creature that is
     * Concealed to them and carries no Concealed status of its own; for the GM, the worst state
     * any creature has this one in, when that is more than its own statuses already show.
     * @override
     */
    async _drawEffects() {
      const run = ++this.#badgeRun;
      await super._drawEffects();
      if (run !== this.#badgeRun) return;
      const badge = badgeFor(this.document);
      if (!badge) return;
      const icon = await this._drawEffect(badge.src, BADGE_TINT);
      if (!icon) return;
      if ((run !== this.#badgeRun) || this.destroyed) {
        icon.destroy();
        return;
      }
      icon.name = LAYER_NAME;
      icon.zIndex = 10000;
      this.effects.sortChildren();
      this.renderFlags.set({ refreshEffects: true });
    }
  }

  CONFIG.Token.objectClass = SwToken;
}

/** The icon of a state: its Condition's own (the Conditions sheet may have given it another). */
function iconOf(state) {
  return SW.CONDITIONS?.[state]?.img ?? "icons/svg/mystery-man.svg";
}

/**
 * The badge a token carries on this client, or null.
 * @returns {{src: string, state: string}|null}
 */
function badgeFor(doc) {
  if (!isCreatureToken(doc)) return null;
  const baseline = baselineFor(doc);
  if (game.user.isGM) {
    let state = OBSERVED;
    for (const entry of unobservedBy(doc)) state = worse(state, entry.state);
    // Its own status icon already says as much.
    if ((state === OBSERVED) || (state === baseline)) return null;
    return { src: iconOf(state), state };
  }
  const view = clientView(doc);
  if ((view !== "concealed") || (baseline === "concealed")) return null;
  return { src: iconOf("concealed"), state: view };
}

/* -------------------------------------------- */
/*  The markers                                  */
/* -------------------------------------------- */

/** Where the markers are drawn: with the other system layers, on the interface group. */
function ensureLayer() {
  if (layer && !layer.destroyed) return layer;
  const parent = canvas.interface ?? canvas.tokens;
  const existing = parent.children.find(c => (c.name === LAYER_NAME) && !c.destroyed);
  if (existing) {
    layer = existing;
    return layer;
  }
  layer = new PIXI.Container();
  layer.name = LAYER_NAME;
  layer.eventMode = "none";
  parent.addChild(layer);
  return layer;
}

/** May this user be shown the creature's name (its nameplate is one everybody may read)? */
function nameShown(doc) {
  const modes = CONST.TOKEN_DISPLAY_MODES;
  return [modes.HOVER, modes.ALWAYS].includes(doc.displayName);
}

/**
 * Redraw the last-seen markers: one for each creature that is Hidden to this user and that one
 * of the user's creatures saw somewhere. Never for the GM, who sees the token itself, and never
 * for a token the GM has hidden.
 */
export function drawMarkers() {
  if (!canvas?.ready || !canvas.scene) return;
  const target = ensureLayer();
  for (const child of target.removeChildren()) child.destroy({ children: true });
  if (game.user.isGM) return;
  for (const doc of canvas.scene.tokens) {
    if (doc.hidden || !isCreatureToken(doc) || (clientView(doc) !== "hidden")) continue;
    const at = lastSeenByClient(doc);
    if (!at) continue;
    const size = doc.getSize?.() ?? { width: (doc.width ?? 1) * canvas.grid.sizeX, height: (doc.height ?? 1) * canvas.grid.sizeY };
    const cx = at.x + (size.width / 2);
    const cy = at.y + (size.height / 2);
    const g = new PIXI.Graphics();
    g.lineStyle({ width: 2, color: MARKER_COLOR, alpha: 0.9 });
    g.beginFill(MARKER_COLOR, 0.16);
    g.drawEllipse(cx, cy, size.width / 2, size.height / 2);
    g.endFill();
    target.addChild(g);

    const family = CONFIG.canvasTextStyle?.fontFamily ?? "Signika";
    const mark = new PIXI.Text("?", new PIXI.TextStyle({
      fontFamily: family, fontSize: Math.max(16, Math.round(Math.min(size.width, size.height) * 0.6)), fontWeight: "bold",
      fill: 0xffffff, stroke: 0x000000, strokeThickness: 4, align: "center"
    }));
    mark.anchor.set(0.5);
    mark.position.set(cx, cy);
    mark.alpha = 0.9;
    target.addChild(mark);

    const text = nameShown(doc)
      ? game.i18n.format("STARWROUGHT.Awareness.lastSeen", { name: doc.name })
      : game.i18n.localize("STARWROUGHT.Awareness.lastSeenUnknown");
    const label = new PIXI.Text(text, new PIXI.TextStyle({
      fontFamily: family, fontSize: 16, fill: 0xffffff, stroke: 0x000000, strokeThickness: 4, align: "center"
    }));
    label.anchor.set(0.5, 0);
    label.position.set(cx, at.y + size.height + 2);
    label.alpha = 0.9;
    target.addChild(label);
  }
}

/* -------------------------------------------- */
/*  Targets                                      */
/* -------------------------------------------- */

/** A creature that has left this user's view is no longer this user's target. */
function releaseUnseenTargets() {
  for (const token of [...(game.user.targets ?? [])]) {
    if (drawnForClient(token)) continue;
    try {
      token.setTarget(false, { releaseOthers: false });
    } catch (err) {
      console.warn("STARWROUGHT | a target that left view could not be released", err);
    }
  }
}
