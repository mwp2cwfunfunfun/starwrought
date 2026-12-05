/**
 * STARWROUGHT: the GM's record of who perceives whom (0.48.0; ruling 538, Mike: "The GM only").
 *
 * What a Hide, a Sneak, a Seek, an attack from hiding or a move in the open did to what one
 * creature knows of another is the GM's to know: a player who hid is not told whether it worked.
 * The players' screens say it in their own way (a token appears, a marker goes), and this card
 * says it in words, whispered to the GMs alone. A change the GM made by hand in the Awareness
 * window posts nothing: the GM was there.
 *
 * One card for one event, with a line for each record that changed. The lines are plain text,
 * escaped here, and the card carries `flags.starwrought.kind: "awareness"`.
 */

import * as SW from "../../config.mjs";
import { cardHtml } from "../../helpers/cards.mjs";

/** The label key of each state (the app's own table, apps/awareness.mjs, reads the same keys). */
const STATE_LABELS = Object.freeze({
  observed: "STARWROUGHT.Awareness.observed",
  concealed: "STARWROUGHT.Condition.concealed",
  hidden: "STARWROUGHT.Condition.hidden",
  undetected: "STARWROUGHT.Condition.undetected"
});

const escape = value => foundry.utils.escapeHTML(String(value ?? ""));

/** A state by its name. */
export function stateName(state) {
  return game.i18n.localize(STATE_LABELS[state] ?? STATE_LABELS.observed);
}

/**
 * The lines of a set of changes, one for each record that moved: "Tess was Hidden to Bandit, and
 * is now Observed." Changes that share a subject and the two states are said together.
 * @param {Scene} scene
 * @param {Array<{subject: string, observer: string, from: string, to: string}>} changes
 * @returns {string[]}  Escaped.
 */
export function changeLines(scene, changes) {
  const groups = new Map();
  for (const change of (Array.isArray(changes) ? changes : [])) {
    if (!change || (change.from === change.to)) continue;
    const key = `${change.subject}|${change.from}|${change.to}`;
    if (!groups.has(key)) groups.set(key, { ...change, observers: [] });
    groups.get(key).observers.push(change.observer);
  }
  const name = id => scene?.tokens?.get(id)?.name ?? "?";
  const lines = [];
  for (const group of groups.values()) {
    lines.push(escape(game.i18n.format("STARWROUGHT.Awareness.changeLine", {
      subject: name(group.subject),
      observers: group.observers.map(name).join(", "),
      from: stateName(group.from),
      to: stateName(group.to)
    })));
  }
  return lines;
}

/**
 * Post the GM's card. Nothing is posted when there is nothing to say.
 * @param {object} spec
 * @param {Scene} spec.scene
 * @param {string} spec.title                 Already localized; escaped here.
 * @param {object[]} [spec.changes]           What `applyAwareness` answered.
 * @param {string[]} [spec.lines]             More lines, already escaped, said before the changes.
 * @param {string[]} [spec.notes]             Small print, already escaped.
 * @param {Actor|null} [spec.actor]           Who the card is spoken by.
 * @param {object} [spec.flags]               More flags for the card.
 * @param {string[]|null} [spec.to]           The users whispered to, where the card is not the
 *                                            GMs' alone: a Seek's result goes to the seeker's
 *                                            players as well (ruling 555). Never the table.
 * @returns {Promise<ChatMessage|null>}
 */
export async function postAwarenessCard({ scene, title, changes = [], lines = [], notes = [], actor = null, flags = {}, to = null } = {}) {
  const said = [...lines, ...changeLines(scene, changes)];
  if (!said.length && !notes.filter(Boolean).length) return null;
  const content = cardHtml({ root: "sw-awareness-card", title: `<i class="fa-solid fa-eye-low-vision"></i> ${escape(title)}`, lines: said, notes });
  const gms = ChatMessage.getWhisperRecipients("GM").map(u => u.id);
  // Never an empty list, which would be the whole table.
  const whisper = (Array.isArray(to) && to.length) ? [...new Set(to)] : gms;
  return ChatMessage.create({
    speaker: actor ? ChatMessage.getSpeaker({ actor }) : ChatMessage.getSpeaker({ alias: game.i18n.localize("STARWROUGHT.Awareness.cardSpeaker") }),
    content,
    whisper,
    flags: { [SW.SYSTEM_ID]: { kind: "awareness", ...flags } }
  });
}
