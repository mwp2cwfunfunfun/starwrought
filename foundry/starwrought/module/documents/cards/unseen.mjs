/**
 * STARWROUGHT: names a viewer does not know, masked on the attack flow's cards (0.48.0; rulings
 * 535 and 553).
 *
 * A creature that is UNDETECTED to every creature a player sees through does not exist for that
 * player: no token, no tracker row. The attack flow still has to say that something attacked, so
 * its cards are the same stored HTML for everyone and this module rewrites them AS EACH CLIENT
 * DRAWS THEM: the creature's name becomes "an unseen creature" wherever the card prints it (its
 * text, its tooltips, the speaker in the message's header) and its portrait becomes Foundry's
 * mystery figure. A creature that is only Hidden is known to be there (its tracker row says its
 * name), so its name is left alone.
 *
 * Which cards: the attack card, the result cards of a Strike, a Cast and a Defense roll, and the
 * damage cards (`MASKED_KINDS`). Other cards are not rewritten (ruling 553), and an adversary's
 * own cards already go to the GM alone.
 *
 * IT IS DRAWN, NOT SECURED: the message's data still reaches the client, as a hidden token's does.
 * The GM is never shown a mask, and nobody's own creature is ever masked.
 *
 * When what a client knows changes (a Seek found the creature, an attack revealed it), the cards
 * still on screen are drawn again (`redrawMaskedCards`, called by canvas/awareness.mjs).
 */

import * as SW from "../../config.mjs";
import { isCreatureToken, knownToClient } from "../../helpers/awareness.mjs";

/**
 * The attack flow's cards (ruling 553), and the request the players roll for an adversary's Seek
 * or Hide (documents/cards/awareness-request.mjs): a Seek may come from a creature a player does
 * not know is there.
 */
export const MASKED_KINDS = Object.freeze(["attackWorkflow", "attack", "defense", "damage", "awarenessRequest"]);

/** The portrait that stands in for one that would tell. */
const MYSTERY = "icons/svg/mystery-man.svg";

/** How many of the newest messages are drawn again when what this client knows moved. */
const REDRAW_LAST = 40;

const escapeRegExp = text => String(text).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * The creatures of the scene shown that this client does not know of: each `{ name, images,
 * uuids }`, `uuids` the token's and its actor's, by which a card's flags name the creature.
 * Empty for the GM, off the canvas, and whenever everything is known.
 * @returns {Array<{name: string, images: string[], uuids: string[]}>}
 */
export function unseenCreatures() {
  if (!globalThis.game?.user || game.user.isGM) return [];
  const scene = globalThis.canvas?.scene ?? null;
  if (!globalThis.canvas?.ready || !scene) return [];
  const out = [];
  for (const doc of scene.tokens) {
    if (!isCreatureToken(doc) || knownToClient(doc)) continue;
    const name = String(doc.name ?? "").trim();
    const images = [doc.texture?.src, doc.actor?.img].filter(src => (typeof src === "string") && src);
    // The token, its own actor, and the actor it is drawn from (a card rolled from that actor's
    // sheet names it and not the token's own).
    const uuids = [...new Set([doc.uuid, doc.actor?.uuid, doc.actorId ? `Actor.${doc.actorId}` : null])]
      .filter(id => (typeof id === "string") && id);
    if (name || images.length) out.push({ name, images, uuids });
    // The actor's own name too, where the token goes by another (a card may print either).
    const actorName = String(doc.actor?.name ?? "").trim();
    if (actorName && (actorName !== name)) out.push({ name: actorName, images: [], uuids });
  }
  return out;
}

/**
 * Of the creatures this client does not know of, the ones a card IS ABOUT: those whose token or
 * actor the card's own flags name (the review of 0.48.0). Through the first cut a name was masked
 * on every card of the flow, so with two creatures called Bandit, one of them unseen, the cards
 * of the Bandit in plain view were masked too, and "Bandit King" read "an unseen creature King".
 * A card of the flow carries both parties in its flags (the attacker's and each defender's token
 * and actor), so a creature that took part is always found.
 */
function aboutCard(unseen, flags) {
  let named = "";
  try {
    named = JSON.stringify(flags ?? {});
  } catch {
    // Flags that cannot be read as text: every unseen name is masked, the safe side.
    return unseen;
  }
  // A WORLD ACTOR'S uuid ("Actor.<id>") is matched as a whole value, never as a part of one:
  // an unlinked token's own actor is "Scene.<s>.Token.<t>.Actor.<id>", which ends in the uuid of
  // the actor it is drawn from, so two unlinked Bandits would each be found on the other's card
  // (the second live pass of 0.48.0 found exactly that). A token's uuid is matched anywhere, so
  // its own actor's is found by it too.
  const names = id => (id.startsWith("Actor.") ? named.includes(`"${id}"`) : named.includes(id));
  return unseen.filter(u => u.uuids.some(names));
}

/**
 * A name as this client may read it: the mask for a creature it does not know of, else the name.
 * For a window that prints a name off the attack's record (the Combat window).
 * @param {string} tokenUuid  The creature's token.
 * @param {string} name       The name the record carries.
 * @param {object} [options]
 * @param {boolean} [options.capital]  The name begins a sentence: the mask takes a capital.
 * @returns {string}
 */
export function shownName(tokenUuid, name, { capital = false } = {}) {
  if (!globalThis.game?.user || game.user.isGM || !tokenUuid) return name;
  let doc = null;
  try { doc = fromUuidSync(tokenUuid); } catch { doc = null; }
  if (!doc || (doc.documentName !== "Token") || !isCreatureToken(doc)) return name;
  if (knownToClient(doc)) return name;
  const mask = game.i18n.localize("STARWROUGHT.Awareness.unseenName");
  return capital ? (mask.charAt(0).toUpperCase() + mask.slice(1)) : mask;
}

/** A name matched whole: "Wren" is not masked inside "Wrench". */
const wholeName = name => new RegExp(`(?<![\\p{L}\\p{N}])${escapeRegExp(name)}(?![\\p{L}\\p{N}])`, "gu");

/**
 * The attributes of a card a name may stand in, and how each is read (0.49.2). A tooltip may be
 * under any of Foundry's three attributes: `data-tooltip` and `data-tooltip-html` are drawn as
 * HTML (`markup`), `data-tooltip-text` and the rest as plain text (`text`).
 */
export const MASKED_ATTRIBUTES = Object.freeze({
  "data-tooltip": "markup",
  "data-tooltip-html": "markup",
  "data-tooltip-text": "text",
  title: "text",
  alt: "text",
  "aria-label": "text"
});

/**
 * The patterns that find the unseen names, the longest first: `text` for what a card prints and
 * for a plain attribute; `markup` for a tooltip that is drawn as HTML, where a name is written
 * ESCAPED on its way in ("Tom &amp; Jerry", "Bob&#x27;s Dog": `tipName` in helpers/cover.mjs).
 * Through 0.49.1 only the name as typed was looked for, so a name with an apostrophe, an `&` or a
 * `<` in it would not have been found in such a tooltip (no card printed an unseen creature's
 * name in one, so nothing leaked). `markup` holds the escaped forms, then `text`'s.
 * Pure: the escape is handed in (Foundry's `escapeHTML` on a client).
 * @param {string[]} names
 * @param {(text: string) => string} [escape]
 * @returns {{text: RegExp[], markup: RegExp[]}}
 */
export function maskPatterns(names, escape = text => text) {
  const longestFirst = (a, b) => b.length - a.length;
  const typed = [...new Set((names ?? []).map(name => String(name ?? "")).filter(Boolean))].sort(longestFirst);
  const escaped = [...new Set(typed.map(name => String(escape(name))))].filter(name => !typed.includes(name)).sort(longestFirst);
  const text = typed.map(wholeName);
  return { text, markup: [...escaped.map(wholeName), ...text] };
}

/** A text with every unseen name replaced; the mask takes a capital where it begins a sentence. */
export function maskText(text, patterns, mask) {
  let out = String(text ?? "");
  for (const pattern of patterns) {
    out = out.replace(pattern, (match, offset, whole) => {
      const before = whole.slice(0, offset).trimEnd();
      const starts = !before || /[.!?:]$/.test(before);
      return starts ? (mask.charAt(0).toUpperCase() + mask.slice(1)) : mask;
    });
  }
  return out;
}

/**
 * Rewrite one rendered card for this viewer. Nothing is done for the GM, for a card that is not
 * the attack flow's, or when this client knows of every creature on its scene.
 * @param {ChatMessage} message
 * @param {HTMLElement} html   The rendered message.
 * @param {object} flags       `message.flags.starwrought`.
 */
export function maskUnseenNames(message, html, flags) {
  if (!html || !MASKED_KINDS.includes(flags?.kind)) return;
  const unseen = aboutCard(unseenCreatures(), flags);
  if (!unseen.length) return;
  const mask = game.i18n.localize("STARWROUGHT.Awareness.unseenName");
  // A name is matched whole, and in a tooltip drawn as HTML in its escaped form too (0.49.2).
  const found = maskPatterns(unseen.map(u => u.name), foundry.utils.escapeHTML);
  const patterns = found.text;
  const images = new Set(unseen.flatMap(u => u.images));

  if (patterns.length) {
    const walker = document.createTreeWalker(html, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    for (const node of nodes) {
      const next = maskText(node.nodeValue, patterns, mask);
      if (next !== node.nodeValue) node.nodeValue = next;
    }
    const attributes = Object.entries(MASKED_ATTRIBUTES);
    for (const el of html.querySelectorAll(attributes.map(([attr]) => `[${attr}]`).join(", "))) {
      for (const [attr, read] of attributes) {
        if (!el.hasAttribute(attr)) continue;
        const value = el.getAttribute(attr);
        const next = maskText(value, found[read], mask);
        if (next !== value) el.setAttribute(attr, next);
      }
    }
  }
  if (images.size) {
    for (const img of html.querySelectorAll("img")) {
      const src = img.getAttribute("src") ?? "";
      if (images.has(src)) img.setAttribute("src", MYSTERY);
    }
  }
  html.dataset.swMasked = "1";
}

/** What this client did not know of when the cards were last drawn, as one string. */
let drawnFor = "";

/** The messages the chat log has drawn, by id; null when the log cannot be asked. */
function drawnMessages() {
  try {
    const root = ui.chat?.element;
    const el = (root instanceof HTMLElement) ? root : (root?.[0] ?? null);
    if (!el?.querySelectorAll) return null;
    const ids = new Set([...el.querySelectorAll("[data-message-id]")].map(node => node.dataset.messageId));
    return ids.size ? ids : null;
  } catch {
    return null;
  }
}

/**
 * Draw the attack flow's cards again when the creatures this client does not know of have
 * changed (one came into view, one went out of it). Cheap when nothing moved: one comparison.
 * EVERY CARD THE LOG HAS DRAWN is drawn again, not the newest few (the review of 0.48.0): the
 * chat log is drawn before the canvas, when nobody is known to be unseen, so after a reload an
 * older card kept the name until something else redrew it. The newest forty stand in where the
 * log cannot be asked.
 */
export function redrawMaskedCards() {
  if (!globalThis.game?.user || game.user.isGM || !globalThis.ui?.chat) return;
  const now = unseenCreatures().map(u => `${u.name}\u0002${u.uuids.join(",")}`).sort().join("\u0001");
  if (now === drawnFor) return;
  drawnFor = now;
  const shown = drawnMessages();
  const which = shown ? game.messages.contents.filter(m => shown.has(m.id)) : game.messages.contents.slice(-REDRAW_LAST);
  for (const message of which) {
    if (!MASKED_KINDS.includes(message.flags?.[SW.SYSTEM_ID]?.kind)) continue;
    Promise.resolve(ui.chat.updateMessage?.(message)).catch(() => {});
  }
}
