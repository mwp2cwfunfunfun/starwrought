/**
 * The action counter, the aura ring and the movement buttons on the Token HUD.
 *
 * SELECTED MOVEMENT (0.43.0; ruling 455; Mike, by question: "Row and Token HUD"): Rush, Leap and
 * Squeeze, on a fighter's token while a drag of it would be read (its own Opportunity, or a
 * player's leave for one Maneuver outside it). A click selects the Maneuver for the token's next
 * drag, a second click cancels, and the lit one is what stands selected. This is how a GM selects
 * for an adversary, which has no Maneuvers tab. The method is the actor's
 * (`SwActor#chooseMovement`); the HUD names the token, since unlinked tokens share an actor.
 *
 * In an encounter, the action counter (0.10.1; Mike: "show a small action counter in the Token
 * HUD, such as 4/6, rather than a full token bar"): the actions free to spend now over the
 * round's count, with the sheet's three-state pips beneath (`actionPips`, the one computation the
 * sheet and the tracker share), a readout and not a button, re-rendered while the HUD is open as
 * the actor spends.
 *
 * Below it, the ring (0.5.1): badged with how many of the actor's ranges are Visible, which is
 * what an encounter pins for everyone. Click opens the palette to choose; right-click switches
 * every ring on this actor off. Owners and the GM see it, on characters and adversaries alike.
 *
 * For the GM, the Awareness button (0.48.0): lit, with a count, while some creature on the scene
 * does not have this token Observed; a click opens the Awareness window (apps/awareness.mjs).
 *
 * The stance button of 0.4.2 to 0.11.0 is gone (0.12.0, ruling 159): "The defender chooses one
 * of the two Defenses that answer it" is a choice made per attack in the Combat Prompt, and
 * nothing stands ready to be read as a default.
 */

import * as SW from "../config.mjs";
import { actionPips } from "../helpers/actor-context.mjs";
import { rangesFor } from "../canvas/auras.mjs";
import { SwAuraPalette } from "./aura-palette.mjs";
import { combatantOf, dragIsRead, movementNumbers } from "../documents/movement.mjs";
// AWARENESS (0.48.0): the GM's button, and what it counts.
import { isCreatureToken, unobservedBy } from "../helpers/awareness.mjs";
import { SwAwarenessWindow } from "./awareness.mjs";

/** Register the HUD injection, the re-render that keeps its counter live, and the zoom counter-scale. */
export function registerTokenHud() {
  Hooks.on("renderTokenHUD", onRenderTokenHud);
  Hooks.on("updateActor", onActorChanged);
  Hooks.on("canvasPan", onCanvasPan);
  // The movement buttons are there while a drag would be read, which changes with the turn (the
  // review of 0.43.0): an open HUD follows it, and a lone fighter's step to itself.
  Hooks.on("combatTurnChange", onTurnMoved);
  Hooks.on("starwrought.loneStep", onTurnMoved);
  // AWARENESS (0.48.0): the GM's badge follows the records on the open HUD's own token.
  Hooks.on("updateToken", onTokenAwareness);
}

/** The open HUD's token had what others know of it changed: the GM's Awareness badge follows. */
function onTokenAwareness(doc, changes) {
  const hud = canvas.tokens?.hud;
  if (!game.user.isGM || !hud?.rendered || (hud.object?.document !== doc)) return;
  if (!foundry.utils.hasProperty(changes, `flags.${SW.SYSTEM_ID}`)) return;
  hud.render();
}

/** The turn moved while the HUD is open: draw it again, on the next tick, when the turn has settled. */
function onTurnMoved() {
  const hud = canvas.tokens?.hud;
  if (!hud?.rendered) return;
  setTimeout(() => { if (hud.rendered) hud.render(); }, 0);
}

/**
 * The counter-scale (0.19.0; Mike, playtest: "When zoomed out on the battle map, when Right
 * clicking on token, the options surrounding the token are VERY small"). Core lays the whole HUD
 * layer over the canvas and scales it with the zoom, so every control shrinks as the map zooms
 * out. The HUD's columns are scaled back by the inverse, outward from the token (hud.css reads
 * `--sw-hud-scale`), so they never read smaller than at 100% zoom; the factor is capped at 4 so a
 * far zoom-out does not fill the screen with buttons. At 100% and above nothing changes.
 * @returns {string}
 */
function hudScale() {
  const zoom = Number(canvas?.stage?.scale?.x) || 1;
  return String(Math.min(4, Math.max(1, 1 / zoom)));
}

function applyHudScale(element) {
  if (element?.style) element.style.setProperty("--sw-hud-scale", hudScale());
}

/** The zoom changed while the HUD is open: the counter-scale follows. */
function onCanvasPan() {
  const hud = canvas.tokens?.hud;
  if (!hud?.rendered) return;
  applyHudScale(hud.element);
}

function onRenderTokenHud(hud, element) {
  applyHudScale(element);
  const actor = hud.object?.actor;
  if (!actor?.system || !actor.isOwner) return;
  const column = element.querySelector(".col.right");
  if (!column) return;

  const counter = actionsCounter(actor);
  const ring = auraButton(hud, actor);
  const aware = awarenessButton(hud);
  // All above core's own controls: the counter first, the ring beneath it, then the GM's Awareness.
  column.prepend(...[counter, ring, aware].filter(Boolean));
  // The movement buttons go under core's controls on the other side, where there is room.
  const moves = movementButtons(hud, actor);
  if (moves.length) (element.querySelector(".col.left") ?? column).append(...moves);
}

/**
 * The counter is live: the open HUD's actor spending re-renders it, as the tracker row does. So
 * are the movement buttons (0.43.0): a selection is a flag on the actor.
 */
function onActorChanged(actor, changes) {
  const hud = canvas.tokens?.hud;
  if (!hud?.rendered || (hud.object?.actor !== actor)) return;
  if (!foundry.utils.hasProperty(changes, "system.actions") && !foundry.utils.hasProperty(changes, `flags.${SW.SYSTEM_ID}`)) return;
  hud.render();
}

/* -------------------------------------------- */

/**
 * Rush, Leap and Squeeze (0.43.0), and Sneak (0.48.0): one button each, for a token that fights in the running
 * encounter, while a drag of it would be read or something already stands selected (so it can be
 * seen and cancelled). The tooltips say how far each carries this creature.
 * @returns {HTMLButtonElement[]}
 */
function movementButtons(hud, actor) {
  const doc = hud.object?.document;
  if (!doc || !combatantOf(doc) || (typeof actor.chooseMovement !== "function")) return [];
  const selection = actor.movementSelection?.(doc.id) ?? null;
  if (!dragIsRead(doc) && !selection) return [];
  const numbers = movementNumbers(actor);
  const F = (key, data) => game.i18n.format(key, data);
  const leap = n => Number(numbers.leap?.[n]) || 0;
  const specs = [
    { kind: "rush", icon: "fa-solid fa-person-running", tip: F("STARWROUGHT.Movement.hudRush", { feet: numbers.rush }) },
    { kind: "leap", icon: "fa-solid fa-frog", tip: F("STARWROUGHT.Movement.hudLeap", { quick: leap(1), standing: leap(2), running: numbers.speed + leap(3) }) },
    { kind: "squeeze", icon: "fa-solid fa-compress", tip: F("STARWROUGHT.Movement.hudSqueeze", { feet: numbers.step }) },
    // Sneak (0.48.0): the button uses the Sneak row, which pays, rolls and selects (ruling 551).
    { kind: "sneak", icon: "fa-solid fa-user-ninja", tip: F("STARWROUGHT.Movement.hudSneak", { feet: numbers.step }) }
  ];
  return specs.map(spec => {
    const lit = selection?.kind === spec.kind;
    const button = document.createElement("button");
    button.type = "button";
    button.className = `control-icon sw-hud-move sw-hud-move-${spec.kind}`;
    if (lit) button.classList.add("sw-lit");
    button.dataset.tooltip = lit
      // A selection paid for as it was made (0.48.0: a Sneak) is abandoned, not cancelled.
      ? `${spec.tip} ${game.i18n.localize(selection.prepared ? "STARWROUGHT.Movement.hudPrepared" : selection.paid ? "STARWROUGHT.Movement.hudPaid" : "STARWROUGHT.Movement.hudSelected")}`
      : spec.tip;
    button.setAttribute("aria-label", button.dataset.tooltip);
    const icon = document.createElement("i");
    icon.className = spec.icon;
    icon.inert = true;
    button.append(icon);
    button.addEventListener("click", async event => {
      event.preventDefault();
      await actor.chooseMovement({ kind: spec.kind, token: doc });
      if (hud.rendered) hud.render();
    });
    return button;
  });
}

/* -------------------------------------------- */

/**
 * The action counter: "4/6" and a pip per action in the sheet's three states (free, reserved for
 * a Prepared Maneuver, spent), the legend as its tooltip. Only in an encounter, since nothing is
 * counted outside one; null otherwise. The number is the free count, what the player can act on.
 */
function actionsCounter(actor) {
  if (!actor.inEncounter || !actor.system.actions) return null;
  const { perRound, free, states, legend } = actionPips(actor);
  const box = document.createElement("div");
  box.className = "control-icon sw-hud-actions";
  if (!free) box.classList.add("sw-none");
  box.dataset.tooltip = `${game.i18n.format("STARWROUGHT.Tracker.actionsLeft", { value: free, per: perRound })} ${legend}`;
  box.setAttribute("aria-label", box.dataset.tooltip);

  const count = document.createElement("span");
  count.className = "sw-hud-actions-count";
  count.textContent = `${free}/${perRound}`;
  const pips = document.createElement("span");
  pips.className = "sw-hud-pips";
  for (const state of states.slice(0, SW.ACTIONS_MAX)) {
    const pip = document.createElement("i");
    pip.className = `sw-hud-pip sw-${state}`;
    pips.append(pip);
  }
  box.append(count, pips);
  return box;
}

/* -------------------------------------------- */

/**
 * The GM's Awareness button (0.48.0): lit while some creature on the scene does not have this
 * token Observed, with how many as its badge. A click opens the Awareness window beside it (a
 * second click closes it). GM only: what one creature knows of another is the GM's to see whole.
 * @returns {HTMLButtonElement|null}
 */
function awarenessButton(hud) {
  const doc = hud.object?.document;
  if (!game.user.isGM || !isCreatureToken(doc)) return null;
  const count = unobservedBy(doc).length;

  const button = document.createElement("button");
  button.type = "button";
  button.className = "control-icon sw-hud-awareness";
  if (count) button.classList.add("sw-lit");
  button.dataset.tooltip = count
    ? game.i18n.format("STARWROUGHT.Awareness.hudTooltip", { count })
    : game.i18n.localize("STARWROUGHT.Awareness.hudTooltipNone");
  button.setAttribute("aria-label", button.dataset.tooltip);

  const icon = document.createElement("i");
  icon.className = "fa-solid fa-eye-low-vision";
  icon.inert = true;
  button.append(icon);
  if (count) {
    const badge = document.createElement("span");
    badge.className = "sw-hud-badge";
    badge.textContent = String(count);
    badge.inert = true;
    button.append(badge);
  }
  button.addEventListener("click", async event => {
    event.preventDefault();
    await SwAwarenessWindow.open(doc, { anchor: button });
  });
  return button;
}

/* -------------------------------------------- */

/**
 * The ring button: how many ranges are Visible, as a badge. Click opens the palette beside it (a
 * second click closes it); right-click puts every mark on this actor off. Never disabled, since
 * the palette is also where a custom ring is added to an actor that has no ranges yet.
 */
function auraButton(hud, actor) {
  const ranges = rangesFor(actor);
  const visible = ranges.filter(r => r.visible);

  const button = document.createElement("button");
  button.type = "button";
  button.className = "control-icon sw-hud-auras";
  if (visible.length) button.classList.add("sw-lit");
  button.dataset.tooltip = visible.length
    ? game.i18n.format("STARWROUGHT.Aura.hudTooltip", { count: visible.length })
    : game.i18n.localize("STARWROUGHT.Aura.hudTooltipNone");
  button.setAttribute("aria-label", button.dataset.tooltip);

  const icon = document.createElement("i");
  icon.className = "fa-solid fa-circle-dot";
  icon.inert = true;
  button.append(icon);
  if (visible.length) {
    const badge = document.createElement("span");
    badge.className = "sw-hud-badge";
    badge.textContent = String(visible.length);
    badge.inert = true;
    button.append(badge);
  }

  button.addEventListener("click", async event => {
    event.preventDefault();
    await SwAuraPalette.open(hud.object, { anchor: button });
  });
  button.addEventListener("contextmenu", async event => {
    event.preventDefault();
    event.stopPropagation();
    const keys = rangesFor(actor).filter(r => r.visible).map(r => r.key);
    if (keys.length) await actor.setAuraVisible(keys, false);
    hud.render();
  });

  return button;
}
