/**
 * STARWROUGHT: who is still hidden when an encounter ends (0.48.0; ruling 559).
 *
 * Nothing is revealed by itself when an encounter ends: a creature that hid in the fight is still
 * hidden after it, on the map and on every player's screen. So that it is not forgotten there, the
 * GM is told once, as the Combat goes: one card for each scene the fight was on, whispered to the
 * GMs, with a line for each creature that is Hidden or Undetected to somebody (by what each
 * creature KNOWS: its record, else the status on the token; never the light), and a "Reveal all"
 * button.
 *
 * REVEAL ALL sets what every creature of that scene KNOWS of every other to Observed, as it
 * stands when the button is pressed: the Hidden and Undetected statuses come off the creatures
 * that carry them, and every record that says Hidden, Undetected or Concealed becomes Observed.
 * A Concealed status, the light and the fog are not touched. Pressed once: the card that says so
 * names the card it answers, and the button goes.
 *
 * NOTHING IS WRITTEN TO THE CARD AFTER IT IS POSTED: what it shows is the chat log and the map as
 * they are when it is drawn.
 */

import * as SW from "../../config.mjs";
import { OBSERVED, isUnseen, stillUnseen } from "../../combat/awareness-rules.mjs";
import { baselineFor, isCreatureToken, knownBetween, recordBetween } from "../../helpers/awareness.mjs";
import { isAwarenessWriter, requestAwareness } from "../awareness.mjs";
import { postAwarenessCard, stateName } from "./awareness.mjs";

const SYS = SW.SYSTEM_ID;
const L = key => game.i18n.localize(key);
const F = (key, data) => game.i18n.format(key, data);
const esc = value => foundry.utils.escapeHTML(String(value ?? ""));

/** The word the end-of-encounter card carries, and the one its answer carries. */
export const ENCOUNTER_END = "encounter-end";
export const REVEAL_ALL = "reveal-all";

/** The statuses "Reveal all" takes off: the two that make a creature unseen by everyone. */
const UNSEEN_STATUSES = Object.freeze(["hidden", "undetected"]);

/**
 * Every pair of a scene's creatures in which the observer cannot see the subject, by what it
 * KNOWS of it.
 * @param {Scene} scene
 * @returns {Array<{subject: string, observer: string, state: string}>}
 */
export function unseenOn(scene) {
  const pairs = [];
  const tokens = (scene?.tokens?.contents ?? []).filter(isCreatureToken);
  for (const subject of tokens) {
    for (const observer of tokens) {
      if (subject === observer) continue;
      const state = knownBetween(subject, observer);
      if (isUnseen(state)) pairs.push({ subject: subject.id, observer: observer.id, state });
    }
  }
  return pairs;
}

/**
 * Every pair in which a RECORD says the observer has the subject Concealed: what "Reveal all"
 * clears beside the unseen. A Concealed status on the subject is not a record, and stays.
 * @param {Scene} scene
 * @returns {Array<{subject: string, observer: string, state: string}>}
 */
function recordedConcealedOn(scene) {
  const pairs = [];
  const tokens = (scene?.tokens?.contents ?? []).filter(isCreatureToken);
  for (const subject of tokens) {
    for (const observer of tokens) {
      if (subject === observer) continue;
      const record = recordBetween(subject, observer);
      if (record && (record.state !== OBSERVED) && !isUnseen(record.state) && (baselineFor(subject) === OBSERVED)) {
        pairs.push({ subject: subject.id, observer: observer.id, state: record.state });
      }
    }
  }
  return pairs;
}

/** "Tess is still Hidden to Bandit; Undetected to Wren." for each creature somebody cannot see. */
function stillLines(scene, pairs) {
  const others = (scene.tokens.contents ?? []).filter(isCreatureToken).length - 1;
  const name = id => scene.tokens.get(id)?.name ?? "?";
  const lines = [];
  for (const group of stillUnseen(pairs)) {
    const parts = [];
    for (const state of ["hidden", "undetected"]) {
      const list = group[state];
      if (!list.length) continue;
      // Everybody else at once (a status on the token) is said so, not listed.
      const creatures = ((list.length === others) && (others > 1)) ? L("STARWROUGHT.Awareness.everyoneElse") : list.map(name).join(", ");
      parts.push(F("STARWROUGHT.Awareness.stillPart", { state: stateName(state), creatures }));
    }
    lines.push(esc(F("STARWROUGHT.Awareness.stillLine", { name: name(group.subject), states: parts.join("; ") })));
  }
  return lines;
}

/** The scenes a Combat was fought on: its own, and those its fighters' tokens stand on. */
function scenesOf(combat) {
  const scenes = new Map();
  if (combat?.scene) scenes.set(combat.scene.id, combat.scene);
  for (const combatant of combat?.combatants ?? []) {
    const scene = combatant.token?.parent ?? game.scenes?.get(combatant.sceneId ?? "") ?? null;
    if (scene) scenes.set(scene.id, scene);
  }
  return [...scenes.values()];
}

/**
 * Tell the GM who is still hidden, as an encounter ends. On the writer's client, once for a
 * Combat; nothing where nobody is.
 * @param {Combat} combat
 * @returns {Promise<ChatMessage[]>}
 */
export async function postEncounterEnd(combat) {
  if (!isAwarenessWriter() || !combat?.started) return [];
  const cards = [];
  for (const scene of scenesOf(combat)) {
    const pairs = unseenOn(scene);
    if (!pairs.length) continue;
    const already = game.messages.contents.some(m => (m.flags?.[SYS]?.kind === "awareness") && (m.flags[SYS].word === ENCOUNTER_END)
      && (m.flags[SYS].combat === combat.id) && (m.flags[SYS].sceneId === scene.id));
    if (already) continue;
    const card = await postAwarenessCard({
      scene,
      title: L("STARWROUGHT.Awareness.endTitle"),
      lines: stillLines(scene, pairs),
      notes: [esc(L("STARWROUGHT.Awareness.endNote"))],
      flags: { word: ENCOUNTER_END, sceneId: scene.id, combat: combat.id }
    });
    if (card) cards.push(card);
  }
  return cards;
}

/** The card that says an end-of-encounter card's "Reveal all" was pressed, or null. */
function revealedCard(messageId) {
  return game.messages.contents.find(m => (m.flags?.[SYS]?.kind === "awareness") && (m.flags[SYS].word === REVEAL_ALL) && (m.flags[SYS].revealOf === messageId)) ?? null;
}

/**
 * Draw the end-of-encounter card as it stands, for a GM: the button while somebody is still
 * hidden on that scene and it has not been pressed; else what became of it. The chat render pass
 * calls this before it wires the buttons.
 */
export function drawEncounterEnd(message, html, flags) {
  if ((flags?.kind !== "awareness") || (flags.word !== ENCOUNTER_END) || !game.user.isGM) return;
  const card = html.querySelector(".starwrought") ?? html;
  const scene = game.scenes?.get(String(flags.sceneId ?? "")) ?? null;
  const row = document.createElement("div");
  row.className = "sw-awareness-end";
  const say = text => {
    const done = document.createElement("span");
    done.className = "sw-awareness-rolled";
    done.textContent = text;
    row.append(done);
  };
  if (revealedCard(message.id)) say(L("STARWROUGHT.Awareness.endRevealed"));
  else if (!scene || !unseenOn(scene).length) say(L("STARWROUGHT.Awareness.endNobody"));
  else {
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.swAction = "awarenessRevealAll";
    button.innerHTML = `<i class="fa-solid fa-eye"></i> ${esc(L("STARWROUGHT.Awareness.revealAll"))}`;
    row.append(button);
  }
  card.append(row);
}

/** One press at a time for a card, on this client. */
const revealing = new Set();

/**
 * "Reveal all", from the end-of-encounter card: a GM's alone.
 * @param {ChatMessage} message
 * @param {object} flags
 * @returns {Promise<ChatMessage|null>}  The card that says so.
 */
export async function revealAllFromCard(message, flags) {
  if (!game.user.isGM) return void ui.notifications.warn(L("STARWROUGHT.Attack.gmOnly"));
  const scene = game.scenes?.get(String(flags?.sceneId ?? "")) ?? null;
  if (!scene || revealedCard(message.id) || revealing.has(message.id)) return null;
  revealing.add(message.id);
  try {
    const before = unseenOn(scene);
    if (!before.length) return null;
    // The statuses first, so the records that only stood against them go with them.
    const carried = [];
    for (const token of scene.tokens) {
      if (!isCreatureToken(token) || !isUnseen(baselineFor(token))) continue;
      for (const id of UNSEEN_STATUSES) {
        if (!token.actor?.statuses?.has(id)) continue;
        await token.actor.setCondition(id, false);
        carried.push(token.name);
      }
    }
    // And the records that say Concealed, so that what each creature knows is Observed throughout.
    const operations = [...before, ...recordedConcealedOn(scene)].map(pair => ({ subject: pair.subject, observer: pair.observer, op: "reveal" }));
    const result = await requestAwareness(scene, operations, { key: `reveal:${message.id}` });
    const notes = [...new Set(carried)].length ? [esc(F("STARWROUGHT.Awareness.revealStatuses", { creatures: [...new Set(carried)].join(", ") }))] : [];
    return postAwarenessCard({
      scene,
      title: L("STARWROUGHT.Awareness.revealTitle"),
      lines: [esc(F("STARWROUGHT.Awareness.revealedAll", { scene: scene.name }))],
      changes: result?.changes ?? [],
      notes,
      flags: { word: REVEAL_ALL, revealOf: message.id, sceneId: scene.id }
    });
  } finally {
    revealing.delete(message.id);
  }
}

let registered = false;

/**
 * Draw an end-of-encounter card again when the card that answers it arrives or goes. Idempotent;
 * called once at ready.
 */
export function registerEncounterEndCards() {
  if (registered) return;
  registered = true;
  const redraw = message => {
    const from = message?.flags?.[SYS]?.revealOf ?? null;
    if (!from) return;
    const card = game.messages.get(from);
    if (!card) return;
    try {
      Promise.resolve(ui.chat?.updateMessage?.(card)).catch(() => {});
    } catch { /* the chat log is not there to redraw */ }
  };
  Hooks.on("createChatMessage", redraw);
  Hooks.on("deleteChatMessage", redraw);
}
