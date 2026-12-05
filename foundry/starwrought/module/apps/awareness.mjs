/**
 * The Awareness window (0.48.0): the GM's view of who perceives whom, opened from the Token HUD.
 *
 * For one token, a row for every other creature on its scene, in one of two directions:
 *
 *   WHO PERCEIVES IT   what each other creature knows of this one (the default), and
 *   WHAT IT PERCEIVES  what this one knows of each other creature.
 *
 * Each row says what is KNOWN (the record, or the token's own Hidden, Undetected or Concealed
 * status, which means "to everyone"), what the light and the fog ALLOW, and the state that
 * RESULTS, the worse of the two. The four buttons set what is known by hand; the eraser takes the
 * record away, so the token's own status stands again. Every change is a request to the one
 * writer (documents/awareness.mjs), so it works from a second GM's client too.
 *
 * GM only. Non-modal, beside the HUD, like the aura palette; it follows the scene's tokens and
 * their Conditions while it is open and closes when the canvas changes under it.
 */

import { AWARENESS_STATES, OBSERVED } from "../combat/awareness-rules.mjs";
import { baselineFor, docOf, othersOf, pairFacts, recordsOn } from "../helpers/awareness.mjs";
import { clearSceneAwareness, requestAwareness } from "../documents/awareness.mjs";

const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;

const TEMPLATE = "systems/starwrought/templates/apps/awareness.hbs";

/** The icon of each state, here and on the HUD. */
export const STATE_ICONS = Object.freeze({
  observed: "fa-solid fa-eye",
  concealed: "fa-solid fa-cloud",
  hidden: "fa-solid fa-eye-slash",
  undetected: "fa-solid fa-ghost"
});

/** The label key of each state. */
export const STATE_LABELS = Object.freeze({
  observed: "STARWROUGHT.Awareness.observed",
  concealed: "STARWROUGHT.Condition.concealed",
  hidden: "STARWROUGHT.Condition.hidden",
  undetected: "STARWROUGHT.Condition.undetected"
});

const L = key => game.i18n.localize(key);
const F = (key, data) => game.i18n.format(key, data);

export class SwAwarenessWindow extends HandlebarsApplicationMixin(ApplicationV2) {
  /** @inheritdoc */
  static DEFAULT_OPTIONS = {
    id: "sw-awareness",
    classes: ["starwrought", "sw-awareness"],
    position: { width: 480, height: "auto" },
    window: {
      title: "STARWROUGHT.Awareness.windowTitle",
      icon: "fa-solid fa-eye-low-vision",
      resizable: true,
      minimizable: true
    },
    actions: {
      setState: SwAwarenessWindow.#onSetState,
      clearOne: SwAwarenessWindow.#onClearOne,
      setAll: SwAwarenessWindow.#onSetAll,
      clearAll: SwAwarenessWindow.#onClearAll,
      flip: SwAwarenessWindow.#onFlip,
      clearScene: SwAwarenessWindow.#onClearScene
    }
  };

  /** @inheritdoc */
  static PARTS = {
    body: { template: TEMPLATE }
  };

  /**
   * @param {Token|TokenDocument} token
   * @param {object} [options]
   */
  constructor(token, options = {}) {
    super(options);
    this.#doc = docOf(token);
  }

  /** The token this window is about. */
  #doc = null;

  /** `seenBy`: who perceives the token. `sees`: what the token perceives. */
  #mode = "seenBy";

  /** The hooks registered while rendered, as [name, id] pairs, taken off on close. */
  #hooks = [];

  /** The pending redraw. */
  #timer = null;

  /** The wait for the tokens still on their way (`#whenArrived`), or null. */
  #arrival = null;

  get document() {
    return this.#doc;
  }

  /** @inheritdoc */
  get title() {
    return `${L("STARWROUGHT.Awareness.windowTitle")}: ${this.#doc?.name ?? ""}`.trim();
  }

  /* -------------------------------------------- */
  /*  Opening                                     */
  /* -------------------------------------------- */

  /** The one window of this client. */
  static #instance = null;

  /**
   * Open the window for a token, or close it if it is already open for that token: the HUD's
   * button is a toggle. GM only.
   * @param {Token|TokenDocument} token
   * @param {{anchor?: HTMLElement|null}} [options]
   * @returns {Promise<SwAwarenessWindow|null>}
   */
  static async open(token, { anchor = null } = {}) {
    if (!game.user.isGM) return null;
    const doc = docOf(token);
    if (!doc) return null;
    const existing = SwAwarenessWindow.#instance;
    if (existing?.rendered) {
      const same = existing.document === doc;
      await existing.close();
      if (same) return null;
    }
    const app = new SwAwarenessWindow(doc);
    SwAwarenessWindow.#instance = app;
    const position = anchor ? SwAwarenessWindow.#beside(anchor) : {};
    return app.render({ force: true, position });
  }

  /** A position just right of an element, kept on screen. */
  static #beside(element) {
    const rect = element.getBoundingClientRect();
    const width = SwAwarenessWindow.DEFAULT_OPTIONS.position.width;
    return {
      left: Math.max(0, Math.min(window.innerWidth - width - 16, rect.right + 12)),
      top: Math.max(0, Math.min(window.innerHeight - 320, rect.top - 8))
    };
  }

  /* -------------------------------------------- */
  /*  Rendering                                   */
  /* -------------------------------------------- */

  /** @inheritdoc */
  async _prepareContext(options) {
    const context = await super._prepareContext(options);
    const doc = this.#doc;
    const seenBy = this.#mode === "seenBy";
    const others = doc ? othersOf(doc) : [];
    const rows = others.map(other => {
      const subject = seenBy ? doc : other;
      const observer = seenBy ? other : doc;
      const facts = pairFacts(subject, observer);
      return {
        id: other.id,
        name: other.name,
        img: other.texture?.src ?? other.actor?.img ?? "",
        player: other.actor?.hasPlayerOwner === true,
        known: facts.known,
        knownLabel: L(STATE_LABELS[facts.known]),
        source: facts.source,
        sourceTip: (facts.source === "record") ? L("STARWROUGHT.Awareness.sourceRecord")
          : (facts.source === "status") ? L("STARWROUGHT.Awareness.sourceStatus") : "",
        capped: facts.cap !== OBSERVED,
        capLabel: L(STATE_LABELS[facts.cap]),
        state: facts.state,
        stateLabel: L(STATE_LABELS[facts.state]),
        stateIcon: STATE_ICONS[facts.state],
        hasRecord: facts.source === "record",
        buttons: AWARENESS_STATES.map(state => ({
          state,
          icon: STATE_ICONS[state],
          label: L(STATE_LABELS[state]),
          active: facts.known === state
        }))
      };
    }).sort((a, b) => (Number(b.player) - Number(a.player)) || a.name.localeCompare(b.name));

    const baseline = doc ? baselineFor(doc) : OBSERVED;
    return Object.assign(context, {
      name: doc?.name ?? "",
      seenBy,
      modeLabel: L(seenBy ? "STARWROUGHT.Awareness.modeSeenBy" : "STARWROUGHT.Awareness.modeSees"),
      flipLabel: L(seenBy ? "STARWROUGHT.Awareness.flipToSees" : "STARWROUGHT.Awareness.flipToSeenBy"),
      hint: F(seenBy ? "STARWROUGHT.Awareness.hintSeenBy" : "STARWROUGHT.Awareness.hintSees", { name: foundry.utils.escapeHTML(doc?.name ?? "") }),
      rows,
      any: rows.length > 0,
      anyRecord: rows.some(r => r.hasRecord),
      // The token's own status is the same for every observer, so it is said once, above the rows.
      baseline: (seenBy && (baseline !== OBSERVED))
        ? F("STARWROUGHT.Awareness.baseline", { state: L(STATE_LABELS[baseline]) })
        : "",
      all: AWARENESS_STATES.map(state => ({ state, icon: STATE_ICONS[state], label: L(STATE_LABELS[state]) })),
      sceneRecords: (doc?.parent?.tokens ?? []).filter(t => Object.keys(recordsOn(t)).length > 0).length,
      noWriter: !game.users.activeGM
    });
  }

  /** @inheritdoc */
  _onRender(context, options) {
    super._onRender(context, options);
    this.#listen();
  }

  /** @inheritdoc */
  _onClose(options) {
    super._onClose(options);
    for (const [name, id] of this.#hooks) Hooks.off(name, id);
    this.#hooks = [];
    if (this.#timer) clearTimeout(this.#timer);
    this.#timer = null;
    this.#arrival = null;
    if (SwAwarenessWindow.#instance === this) SwAwarenessWindow.#instance = null;
  }

  /** Draw again, soon: many hooks fire together when a record or a Condition changes. */
  #redraw() {
    if (this.#timer) return;
    this.#timer = setTimeout(() => {
      this.#timer = null;
      if (!this.rendered) return;
      this.render();
      this.#whenArrived();
    }, 60);
  }

  /**
   * A token still on its way reports a place on the way (Foundry animates a move through the
   * document), and `updateToken` is heard once, as the move begins: so a draw that finds a token
   * moving draws once more when the last of them has arrived (the review of 0.48.0). One wait at
   * a time, as the Maneuvers tab's (apps/actor-sheet.mjs).
   */
  #whenArrived() {
    if (this.#arrival) return;
    const moving = (globalThis.canvas?.tokens?.placeables ?? []).map(token => token.movementAnimationPromise).filter(Boolean);
    if (!moving.length) return;
    const arrival = Promise.allSettled(moving).then(() => {
      if (this.#arrival !== arrival) return;
      this.#arrival = null;
      if (this.rendered) this.#redraw();
    });
    this.#arrival = arrival;
  }

  /**
   * Follow the scene: a record, a token that came, went or moved (the light it stands in), and a
   * Condition on any creature (a status is a baseline, and Blinded is the observer's own).
   */
  #listen() {
    if (this.#hooks.length) return;
    const scene = () => this.#doc?.parent ?? null;
    const onToken = doc => { if (doc?.parent === scene()) this.#redraw(); };
    for (const name of ["createToken", "updateToken"]) this.#hooks.push([name, Hooks.on(name, onToken)]);
    this.#hooks.push(["deleteToken", Hooks.on("deleteToken", doc => {
      if (doc === this.#doc) this.close();
      else onToken(doc);
    })]);
    for (const name of ["createActiveEffect", "updateActiveEffect", "deleteActiveEffect"]) {
      this.#hooks.push([name, Hooks.on(name, () => this.#redraw())]);
    }
    // The light, a Concealment Region or a wall moved: canvas/perception.mjs says so, the light
    // once it has settled. Never Foundry's own `lightingRefresh`, which is called on every frame
    // of a glide and drew this window again each time (the review of 0.48.0).
    for (const name of ["starwrought.perceptionChanged", "userConnected"]) this.#hooks.push([name, Hooks.on(name, () => this.#redraw())]);
    this.#hooks.push(["canvasReady", Hooks.on("canvasReady", () => this.close())]);
  }

  /* -------------------------------------------- */
  /*  Actions                                     */
  /* -------------------------------------------- */

  /** The pair a row is about, as an operation's two ids. */
  #pair(otherId) {
    const doc = this.#doc;
    if (!doc || !otherId) return null;
    return (this.#mode === "seenBy") ? { subject: doc.id, observer: otherId } : { subject: otherId, observer: doc.id };
  }

  /** The ids of the rows' tokens, as they stand now. */
  #others() {
    return this.#doc ? othersOf(this.#doc).map(t => t.id) : [];
  }

  /** Set what one creature knows. */
  static async #onSetState(event, target) {
    const pair = this.#pair(target.closest("[data-token]")?.dataset.token);
    const state = target.dataset.state;
    if (!pair || !state) return;
    await requestAwareness(this.#doc.parent, [{ ...pair, op: "set", state }]);
  }

  /** Take one record away: the token's own status stands again. */
  static async #onClearOne(event, target) {
    const pair = this.#pair(target.closest("[data-token]")?.dataset.token);
    if (!pair) return;
    await requestAwareness(this.#doc.parent, [{ ...pair, op: "clear" }]);
  }

  /** Set every row at once. */
  static async #onSetAll(event, target) {
    const state = target.dataset.state;
    if (!this.#doc || !state) return;
    const operations = this.#others().map(id => ({ ...this.#pair(id), op: "set", state }));
    if (operations.length) await requestAwareness(this.#doc.parent, operations);
  }

  /** Take every row's record away. */
  static async #onClearAll() {
    if (!this.#doc) return;
    const operations = this.#others().map(id => ({ ...this.#pair(id), op: "clear" }));
    if (operations.length) await requestAwareness(this.#doc.parent, operations);
  }

  /** The other direction. */
  static #onFlip() {
    this.#mode = (this.#mode === "seenBy") ? "sees" : "seenBy";
    this.render();
  }

  /** Every record on the scene goes, after a question. */
  static async #onClearScene() {
    const scene = this.#doc?.parent ?? null;
    if (!scene) return;
    const yes = await foundry.applications.api.DialogV2.confirm({
      window: { title: L("STARWROUGHT.Awareness.clearSceneTitle"), icon: "fa-solid fa-eye" },
      content: `<p>${F("STARWROUGHT.Awareness.clearSceneBody", { scene: foundry.utils.escapeHTML(scene.name ?? "") })}</p>`,
      rejectClose: false
    });
    if (yes) await clearSceneAwareness(scene);
  }
}
