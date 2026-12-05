/**
 * STARWROUGHT: an adversary's Seek, Hide or Sneak, rolled by the players (0.48.0; ruling 541, Mike: "The
 * players roll"; and ruling 340 before it: "players ALWAYS roll vs. NPCs").
 *
 * An adversary throws no die. When it Seeks or Hides, ONE CARD names each creature a player runs
 * that is concerned (documents/awareness-settle.mjs, `concernedBy`), with a Roll button for that
 * creature's own player: Stealth against a Seek, Awareness against a Hide. The roll is an ordinary
 * check card with no Threshold on it, so the player learns the total and nothing else; the one
 * writer of awareness reads it against the adversary's own number as it arrives, turns the degree
 * round, writes what changed and tells the GM (`settleRequestedRoll`). What the player learns is
 * what their screen then shows: a token gone, or one that stays.
 *
 * The card goes to the players concerned and the GMs, never the table: who is concerned says who
 * is hiding from whom. It is one of the cards whose names are masked for a viewer that does not
 * know the creature is there (./unseen.mjs), since a Seek may come from one.
 *
 * NOTHING IS WRITTEN TO THE CARD AFTER IT IS POSTED: a creature has rolled when a check card names
 * the request and that creature (`requestRolls`), and the card is drawn again when one arrives.
 *
 * Creatures no player runs are not rolled against (an adversary seeking an adversary): the GM's
 * card names them, to be set by hand in the Awareness window.
 */

import * as SW from "../../config.mjs";
import { SwCheck } from "../../dice/check.mjs";
import { AWARENESS_MANEUVERS } from "../../combat/awareness-rules.mjs";
import { AWARENESS_REQUEST, requestRecordOf, requestRolls } from "../awareness-settle.mjs";
import { hasAwarenessWriter, sayNoWriter } from "../awareness.mjs";
import { postAwarenessCard } from "./awareness.mjs";
import { resolveTokenDoc } from "./shared.mjs";

const SYS = SW.SYSTEM_ID;
const L = key => game.i18n.localize(key);
const F = (key, data) => game.i18n.format(key, data);
const esc = value => foundry.utils.escapeHTML(String(value ?? ""));

/** The name of a Constellation, by its slug. */
function checkName(slug) {
  return SW.getConstellation(slug)?.name ?? String(slug ?? "");
}

const TITLES = Object.freeze({ seek: "STARWROUGHT.Awareness.seekTitle", hide: "STARWROUGHT.Awareness.hideTitle", sneak: "STARWROUGHT.Awareness.sneakTitle" });
const ASKS = Object.freeze({ seek: "STARWROUGHT.Awareness.requestSeek", hide: "STARWROUGHT.Awareness.requestHide", sneak: "STARWROUGHT.Awareness.requestSneak" });

/**
 * Post the request for an adversary's Seek or Hide, on the client that used the row; or for its
 * Sneak, on the writer's client once it has moved (documents/awareness-settle.mjs, `settleMove`).
 * @param {object} spec
 * @param {"seek"|"hide"|"sneak"} spec.word
 * @param {Actor} spec.user               The adversary.
 * @param {TokenDocument} spec.token      Its token.
 * @param {Item} spec.item                The row used.
 * @param {TokenDocument[]} spec.concerned  Every creature concerned (`concernedBy`).
 * @param {boolean} [spec.creep]          A Sneak that was a Creep: its Critical Failure leaves nobody Wrong-Footed.
 * @returns {Promise<ChatMessage|null>}   The request, or the GM's note when no player rolls.
 */
export async function postAwarenessRequest({ word, user, token, item, concerned = [], creep = false } = {}) {
  const scene = token?.parent ?? null;
  if (!scene || !user || !AWARENESS_MANEUVERS[word]?.against) return null;
  const players = concerned.filter(doc => doc?.actor?.hasPlayerOwner);
  const others = concerned.filter(doc => !doc?.actor?.hasPlayerOwner);
  const title = F(TITLES[word], { name: token.name });
  const plain = SW.plainName(item?.name ?? "");
  const notes = [];
  if (others.length) notes.push(esc(F("STARWROUGHT.Awareness.requestOthers", { names: others.map(doc => doc.name).join(", ") })));
  if (!players.length) {
    // Nobody rolls: the GM is told why, and who was left to them.
    notes.unshift(esc(F("STARWROUGHT.Awareness.requestNobody", { name: token.name })));
    return postAwarenessCard({ scene, title, notes, actor: user, flags: { word } });
  }
  if (notes.length) await postAwarenessCard({ scene, title, notes, actor: user, flags: { word } });

  const slug = AWARENESS_MANEUVERS[word].against;
  const rows = players.map(doc => ({ tokenId: doc.id, tokenUuid: doc.uuid, actorUuid: doc.actor.uuid, name: doc.name }));
  const body = rows.map(row => `<div class="sw-awareness-row" data-token-id="${esc(row.tokenId)}">
      <span class="sw-awareness-name">${esc(row.name)}</span>
      <button type="button" data-sw-action="awarenessRoll" data-token-id="${esc(row.tokenId)}" data-owner-uuid="${esc(row.actorUuid)}">
        <i class="fa-solid fa-dice-d20"></i> ${esc(F("STARWROUGHT.Awareness.requestRoll", { check: checkName(slug) }))}
      </button>
    </div>`).join("");
  const content = `<div class="starwrought action-card sw-awareness-request">
    <h3><i class="fa-solid fa-eye-low-vision"></i> ${esc(plain || title)}</h3>
    <p>${esc(F(ASKS[word], { name: token.name, check: checkName(slug) }))}</p>
    <div class="sw-awareness-rows">${body}</div></div>`;
  // The players concerned and the GMs. Never the table.
  const whisper = new Set(ChatMessage.getWhisperRecipients("GM").map(u => u.id));
  for (const doc of players) {
    for (const u of game.users) if (!u.isGM && doc.actor.testUserPermission(u, "OWNER")) whisper.add(u.id);
  }
  return ChatMessage.create({
    speaker: ChatMessage.getSpeaker({ actor: user }),
    content,
    whisper: [...whisper],
    flags: {
      [SYS]: {
        kind: AWARENESS_REQUEST,
        awarenessRequest: {
          word, slug,
          userUuid: user.uuid, userTokenUuid: token.uuid, userName: token.name,
          itemUuid: item?.uuid ?? null, itemName: plain,
          traits: [...(item?.system?.traits ?? [])],
          sceneId: scene.id, rows,
          ...((word === "sneak") ? { creep: creep === true } : {})
        }
      }
    }
  });
}

/**
 * The Roll button: the creature's own player rolls the other side's check. No Threshold is read
 * or shown: the adversary's number is the writer's to read, and the degree the GM's to know.
 */
export async function rollAwarenessFromCard(message, flags, button) {
  const request = requestRecordOf(message);
  if (!request) return void ui.notifications.warn(L("STARWROUGHT.Awareness.requestGone"));
  const tokenId = String(button?.dataset?.tokenId ?? "");
  const row = (request.rows ?? []).find(r => r.tokenId === tokenId);
  const token = row ? resolveTokenDoc(row.tokenUuid) : null;
  const actor = token?.actor ?? null;
  if (!actor) return void ui.notifications.warn(L("STARWROUGHT.Notify.noActor"));
  if (!actor.isOwner) return void ui.notifications.warn(L("STARWROUGHT.Notify.notOwner"));
  if (requestRolls(message.id, tokenId).length) return void ui.notifications.info(F("STARWROUGHT.Awareness.requestRolled", { name: row.name }));
  if (!hasAwarenessWriter()) return void sayNoWriter();
  const slug = request.slug ?? AWARENESS_MANEUVERS[request.word].against;
  return SwCheck.roll({
    actor,
    kind: "check",
    slug,
    label: checkName(slug),
    // The adversary is not named: the card is the table's to read, and a Seek may come from a
    // creature the roller does not know is there.
    subtitle: F("STARWROUGHT.Awareness.requestSubtitle", { maneuver: request.itemName || request.word }),
    awareness: { word: request.word, tokenUuid: row.tokenUuid, from: message.id, tokenId },
    // Once more as the die is thrown: another client of this player may have rolled meanwhile.
    beforeRoll: () => !requestRolls(message.id, tokenId).length
  });
}

/**
 * Draw a request as it stands: a creature that has rolled shows that it has, and its button goes.
 * The chat render pass calls this after the owner-gated buttons have been pruned.
 */
export function drawAwarenessRequest(message, html, flags) {
  if (flags?.kind !== AWARENESS_REQUEST) return;
  const card = html.querySelector(".starwrought") ?? html;
  for (const row of card.querySelectorAll(".sw-awareness-row")) {
    const tokenId = row.dataset.tokenId ?? "";
    if (!requestRolls(message.id, tokenId).length) continue;
    for (const button of row.querySelectorAll("button")) button.remove();
    const done = document.createElement("span");
    done.className = "sw-awareness-rolled";
    done.textContent = L("STARWROUGHT.Awareness.requestDone");
    row.append(done);
  }
}

let registered = false;

/** Draw a request again when a roll that names it arrives or goes. Idempotent; called once at ready. */
export function registerAwarenessRequestCards() {
  if (registered) return;
  registered = true;
  const redraw = message => {
    const from = message?.flags?.[SYS]?.awareness?.from ?? null;
    if (!from) return;
    const request = game.messages.get(from);
    if (!request) return;
    try {
      Promise.resolve(ui.chat?.updateMessage?.(request)).catch(() => {});
    } catch { /* the chat log is not there to redraw */ }
  };
  Hooks.on("createChatMessage", redraw);
  Hooks.on("deleteChatMessage", redraw);
}
