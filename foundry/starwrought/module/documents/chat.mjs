/**
 * Chat card behaviour: the render pass, the button dispatch and the socket router. The buttons
 * carry an attack through to damage, damage through to a body, and a Stopped blow through to
 * Position (PHB v4.10, The Exchange, step 5). Everything reads its state from the message's own
 * flags and the button's own data, so a card still works after a reload.
 *
 * Buttons are offers, never automatic writes: "a plausible Zone", "if they Guarded with a rigid
 * weapon" and "the defender's choice" are the table's to confirm. Each button is shown only to
 * a user who owns the actor it acts for (`data-owner-uuid`), so the attacker sees the damage
 * buttons and the defender sees the Position buttons; the GM sees everything.
 *
 * The attack card (0.5.0, templates/chat/attack-workflow-card.hbs) follows the same rule and adds
 * two markers of its own: `data-gm-only` on the GM's recovery controls, and `data-sw-threshold-for`
 * on a character's Threshold, which the brief's visibility policy decides per viewer. Its buttons
 * never decide anything here: they open the Combat Prompt, hand the roll to the coordinator's
 * `rollFor`, or send a GM control through `AttackCoordinator.request`.
 *
 * Since 0.10.1 the handlers live by card family in documents/cards/ (`damage`, `reroll`, `flare`,
 * `position`, `attack`, with `shared` for the resolvers and the socket), and this file is the three
 * entry points only: `onRenderChatMessage` wires a card, `onCardButton` names the family's handler
 * for each `data-sw-action`, and `onChatSocket` routes `damage:*`, `reroll:*` and `expose:*` to the
 * family that answers it. The round's cards and the Intercept use `data-sw-combat` and
 * `cardActions` (helpers/cards.mjs) instead.
 */

import * as SW from "../config.mjs";
import { CARD_KIND as ATTACK_CARD_KIND, mayControl } from "../combat/attack-card.mjs";
// THE PARTY (0.7.1, part 7): the Ask everyone card's Roll buttons, one per member.
import { rollAskedCheck } from "../helpers/party.mjs";
import { resolveActor, ownedActor } from "./cards/shared.mjs";
import { rollDamageFromCard, applyDamageFromCard, onDamageSocket } from "./cards/damage.mjs";
import { rerollFromCard, rerollByRule, onRerollSocket } from "./cards/reroll.mjs";
// The kinds' offers on a check card (0.15.0, the `card` hook point): a `reroll` rule's button.
import { ruleCardOffers } from "../rules/engine.mjs";
import { encounterContext } from "../rules/scene.mjs";
import { flareFromCard } from "./cards/flare.mjs";
import {
  exposeFromCard, formBindFromCard, gainControlFromCard, giveGroundFromCard, stepFromCard, reactionStrikeFromCard,
  chargeReactionFromCard, recenterFromCard, onExposeSocket, preventExposeFromCard
} from "./cards/position.mjs";
import { pruneAttackThresholds, openAttackPrompt, rollFromAttackCard, gmAttackRequest } from "./cards/attack.mjs";
// What a Maneuver's check gives another character (0.22.0): the widget, the press, the relay.
import { drawGiveWidget, giveFromCard, onGiveSocket } from "./cards/give.mjs";
// What a Maneuver's check puts on a creature (0.32.0): the widget, the press, the relay.
import { drawApplyWidget, applyFromCard, onApplySocket } from "./cards/apply.mjs";
// Gain Control (0.27.0): the result under its check card, its button, and an adversary's request.
import { drawGainControlWidget, drawGainControlRequest, applyGainControlFromCard, rollGuardFromCard, answerTo } from "./cards/gain-control.mjs";
// 0.34.0: a Maneuver's check that waits on another player (the target's pick of a Defense, and
// a player's roll for an adversary's Maneuver).
import { drawCheckRequest, answerFromCard, withdrawFromCard, rollFromCard, defendFromCard, postResultFromCard } from "./cards/check-request.mjs";
// 0.48.0: a creature this viewer does not know of is not named on the attack flow's cards.
import { maskUnseenNames } from "./cards/unseen.mjs";
// 0.48.0: an adversary's Seek or Hide, which the players roll for.
import { drawAwarenessRequest, rollAwarenessFromCard } from "./cards/awareness-request.mjs";
import { drawEncounterEnd, revealAllFromCard } from "./cards/awareness-end.mjs";

/** The resolvers, under the names other modules imported from here through 0.10.0. */
export { resolveActor, resolveTokenDoc, ownedActor } from "./cards/shared.mjs";

/**
 * The cards a rule kind may offer a button on (the `card` hook point): the card of a check since
 * 0.15.0, and since 0.25.0 the card of a Strike or a Cast and of a Defense roll too.
 */
const RULE_OFFER_CARDS = Object.freeze(["check", "attack", "defense"]);

/**
 * A kind's `ruleUse` button (0.25.0; rules/kinds/subordinate.mjs: Pay It Forward on the card of
 * the roll that used an Aid up): use the offering Item as its row on the sheet does. Nothing is
 * decided here. The Item's use asks the kinds again, so a button that has gone stale (the
 * Opportunity over, the limit spent, the Item gone) is refused or does nothing, exactly as the
 * row would be.
 * @param {HTMLElement} button  Carries `data-actor-uuid` (the roller) and `data-item-id`.
 */
async function useByRule(button) {
  const roller = ownedActor(button);
  if (!roller) return;
  const item = roller.items.get(button.dataset.itemId);
  if (!item) return void ui.notifications.warn(game.i18n.localize("STARWROUGHT.Subordinate.itemGone"));
  return item.use({ actor: roller });
}

/** How far back in the chat log a card's rule buttons are kept in step with the roller's state. */
const OFFER_REDRAW_DEPTH = 40;

let offersRegistered = false;

/**
 * Keep a card's rule buttons in step with the roller (0.25.0). The kinds' offers are computed
 * when a card is drawn, from the roller's state at that moment, and a card is not drawn again by
 * itself: Pay It Forward's button would stay on the card after the Maneuver was used, or after
 * the Opportunity ended, until something else redrew the log. A stale button can do nothing (the
 * press asks the kinds again and is refused), but it reads as an offer that is not one. So when a
 * roller's used Effects change (`flags.starwrought.rules.used`: one left by a roll, spent by the
 * Maneuver it triggered, or swept as its Opportunity ended; a limit is filed in the same update
 * as the spend), the roller's recent roll cards that carry a result a Maneuver gave are drawn
 * again, on every client. Only on that change and only those cards: a redraw resets what a card
 * holds unsaved (a Zone picked and not yet Exposed), and no other offer depends on this state.
 * Idempotent; called once at ready.
 */
export function registerRuleOfferCards() {
  if (offersRegistered) return;
  offersRegistered = true;
  Hooks.on("updateActor", (actor, changes) => {
    if (!foundry.utils.hasProperty(changes ?? {}, `flags.${SW.SYSTEM_ID}.rules.used`)) return;
    try {
      for (const message of game.messages.contents.slice(-OFFER_REDRAW_DEPTH)) {
        const flags = message.flags?.[SW.SYSTEM_ID];
        if (!flags || flags.superseded || !RULE_OFFER_CARDS.includes(flags.kind)) continue;
        if (!Array.isArray(flags.modifiers) || !flags.modifiers.some(m => m?.given)) continue;
        if (resolveActor(flags.actorUuid)?.uuid !== actor.uuid) continue;
        Promise.resolve(ui.chat?.updateMessage?.(message)).catch(() => {});
      }
    } catch { /* the chat log is not there to redraw */ }
  });
}

/** Wire up a rendered chat card. */
export function onRenderChatMessage(message, html) {
  // A card title that opens a Rules Reference page (0.5.1, T6: the Bind and Exposed cards). Those
  // cards carry no flags, so this is wired before the flags gate and skipped by the loop below.
  // Since 0.17.0 a link may name another journal of the pack with `data-journal` (the Automation
  // Grammar); without it the Reference is meant, as every card through 0.16.0 wrote.
  for (const link of html.querySelectorAll("[data-sw-action='rulesPage']")) {
    link.addEventListener("click", event => {
      event.preventDefault();
      openRulesPage(link.dataset.page, { journal: link.dataset.journal });
    });
  }

  // A card with buttons of ours is wired whether or not it carries flags (0.7.1: the party's Ask
  // everyone card has a Roll button per member and may carry none a player can read).
  const flags = message.flags?.[SW.SYSTEM_ID] ?? (html.querySelector("[data-sw-action]") ? {} : null);
  if (!flags) return;

  // Offers meant for one side of the exchange vanish for everyone who cannot act on them. The
  // Ask everyone card's per-member Roll buttons (0.7.1) ride on this: each names its member.
  for (const el of html.querySelectorAll("[data-owner-uuid]")) {
    const actor = resolveActor(el.dataset.ownerUuid);
    if (actor && !actor.isOwner) el.remove();
  }

  // A rerolled card (0.5.3) keeps its place in the record and loses its controls: the new throw
  // below it is the one that acts. Done before the buttons are wired, so none of them is.
  if (flags.superseded) {
    const card = html.querySelector(".starwrought") ?? html;
    card.classList.add("sw-superseded");
    for (const el of card.querySelectorAll("button, select")) el.disabled = true;
    for (const el of card.querySelectorAll("[data-sw-action]")) {
      if (el.dataset.swAction !== "rulesPage") el.removeAttribute("data-sw-action");
    }
    const reason = flags.superseded.reason;
    const note = document.createElement("p");
    note.className = "sw-card-note sw-warn sw-superseded-note";
    note.textContent = reason
      ? game.i18n.format("STARWROUGHT.Reroll.supersededReason", { reason })
      : game.i18n.localize("STARWROUGHT.Reroll.superseded");
    const anchor = card.querySelector(".sw-card-roll");
    if (anchor) anchor.after(note);
    else card.prepend(note);
  }

  // A Reaction already charged offers no button.
  if (flags.reactionCharged) {
    for (const el of html.querySelectorAll("[data-sw-action='chargeReaction']")) el.remove();
  }

  // An Expose a `prevent` Reaction stopped (0.13.0): the widget goes and the card says so; since
  // 0.14.0 also which Zone was closed again when the Reaction came after the pick (ruling 172).
  if (flags.prevented) {
    let anchor = null;
    for (const el of html.querySelectorAll("[data-sw-widget='expose']")) {
      anchor ??= el.parentElement;
      el.remove();
    }
    const note = document.createElement("p");
    note.className = "sw-card-note sw-prevented-note";
    const data = { owner: flags.prevented.owner ?? "", talent: flags.prevented.talent ?? "", zone: flags.prevented.closed ?? "" };
    note.textContent = game.i18n.format(flags.prevented.closed ? "STARWROUGHT.Position.preventedClosed" : "STARWROUGHT.Position.prevented", data);
    const position = html.querySelector(".sw-card-position");
    if (position) position.querySelector(".sw-card-note")?.after(note);
    else (anchor ?? html).prepend(note);
  } else if (Array.isArray(flags.exposed) && flags.exposed.length) {
    // A Zone already picked from this card (0.14.0): the select and the Expose button give way to
    // the record, and the `prevent` Reaction buttons stay, since pressed now they close it again.
    for (const widget of html.querySelectorAll("[data-sw-widget='expose']")) {
      const expose = widget.querySelector("[data-sw-action='exposeZone']");
      const entry = flags.exposed.find(e => e?.uuid && (e.uuid === expose?.dataset.actorUuid));
      if (!entry) continue;
      const body = fromUuidSync(entry.uuid);
      const label = SW.ZONES[entry.zone]?.label ? game.i18n.localize(SW.ZONES[entry.zone].label) : String(entry.zone ?? "");
      const note = document.createElement("span");
      note.className = "sw-card-note sw-exposed-note";
      note.textContent = game.i18n.format("STARWROUGHT.Position.exposedNote", { name: body?.name ?? "", zone: label });
      widget.querySelector(".sw-zone-select")?.replaceWith(note);
      expose?.remove();
      if (!widget.querySelector("[data-sw-action]")) widget.remove();
    }
  }

  // The kinds' offers on a check card (0.15.0, the `card` hook point; ruling 177): a `reroll`
  // rule's button, drawn from the card's flags for the roller's owner and the GM, never on a
  // superseded card. Built here rather than by the card's template so a reload draws the same
  // buttons from the same record.
  // Not on a card this viewer may not read (0.22.0: a blind roll, to its own roller): an offer
  // that names the degree it answers would say what the card is hiding.
  // Since 0.25.0 an Attack card and a Defense card are asked too (the cards of a Strike, a Cast and
  // a Defense roll, never the attack flow's own workflow card): a roll of any of the three may use
  // up a result another creature's Aid gave, which is what Pay It Forward's button answers
  // (rules/kinds/subordinate.mjs). The `reroll` kind still answers a check card alone.
  // Nor on an adversary's result card (0.34.0): it is another creature's roll read from the other
  // side, with no die and no Threshold of its own to throw again; the roll to reroll is the player's.
  if (RULE_OFFER_CARDS.includes(flags.kind) && !flags.superseded && !flags.check?.resultOf && flags.actorUuid && (message.isContentVisible !== false)) {
    const roller = resolveActor(flags.actorUuid);
    if (roller && (roller.isOwner || game.user.isGM)) {
      const offers = ruleCardOffers(roller, flags, { encounter: encounterContext() });
      if (offers.length) {
        const row = document.createElement("div");
        row.className = "sw-card-reroll sw-card-rule-offers";
        for (const o of offers) {
          const button = document.createElement("button");
          button.type = "button";
          button.dataset.swAction = o.action;
          button.dataset.itemId = o.item.id;
          button.dataset.actorUuid = roller.uuid;
          button.innerHTML = `<i class="${o.icon ?? "fa-solid fa-rotate-right"}"></i> ${foundry.utils.escapeHTML(o.label)}`;
          row.append(button);
        }
        const card = html.querySelector(".starwrought") ?? html;
        const anchor = card.querySelector(".sw-card-outcome") ?? card.querySelector(".sw-card-modifiers");
        if (anchor) anchor.after(row);
        else card.append(row);
      }
    }
  }

  // What this check gives another character (0.22.0; Aid's bonus for the ally): the give button,
  // or the record that the result was given, for the roller's owner and the GM, drawn from the
  // card's flags and the chat log after the kinds' offers so it sits under them.
  drawGiveWidget(message, html, flags);

  // What this check puts on a creature, and takes off (0.32.0; Trip's Prone, an overcommit's
  // Off-Guard): the record of what was applied, else the button for a target's lines, for the
  // roller's owner and the GM, drawn from the card's flags and the chat log.
  drawApplyWidget(message, html, flags);

  // Gain Control (0.27.0): what the check's degree means for the Bind, with the one button for
  // the side it favours, drawn from the card's flags and the Bind as it stands; and an adversary's
  // request for its partner's Guard roll, which loses its button once answered.
  drawGainControlWidget(message, html, flags);
  drawGainControlRequest(message, html, flags);
  // A Maneuver's check that waits on another player (0.34.0): the request, its answer and a
  // player's roll for an adversary's Maneuver, each drawn from the cards that name it.
  drawCheckRequest(message, html, flags);
  // An adversary's Seek or Hide (0.48.0): the creatures that have rolled for it lose their button.
  drawAwarenessRequest(message, html, flags);
  // Who is still hidden as an encounter ends (0.48.0; ruling 559): the GM's "Reveal all".
  drawEncounterEnd(message, html, flags);
  // Parry's free Gain Control is one attempt for a card: the button goes once a roll names it.
  if (html.querySelector("[data-sw-action='gainControlFree']") && answerTo(message.id)) {
    for (const el of html.querySelectorAll("[data-sw-action='gainControlFree']")) el.remove();
  }

  // The GM controls (the attack card's Cancel, Reset defenses and Resend prompts) are the GM's,
  // or the coordinator's at a table with no GM connected. The content is the same on every
  // client; the row is not.
  if (!mayControl(game.user, flags.attackWorkflow)) {
    for (const el of html.querySelectorAll("[data-gm-only]")) el.remove();
  }

  // The attack card prints "vs {threshold}" for a character defender; whether this viewer may see
  // it is the brief's visibility policy, read from the setting and actor ownership, never from a
  // flag (an adversary's Threshold is never in the flags at all).
  if (flags.kind === ATTACK_CARD_KIND) pruneAttackThresholds(html, flags.attackWorkflow);

  // AWARENESS (0.48.0; ruling 553): a creature this viewer does not know of (Undetected to every
  // creature they see through) is "an unseen creature" on the attack flow's cards. Last, so what
  // the widgets above wrote is covered too. Never for the GM.
  maskUnseenNames(message, html, flags);

  for (const button of html.querySelectorAll("[data-sw-action]")) {
    if (button.dataset.swAction === "rulesPage") continue;
    button.addEventListener("click", event => onCardButton(event, message, flags));
  }
}

/* -------------------------------------------- */

async function onCardButton(event, message, flags) {
  event.preventDefault();
  const button = event.currentTarget;
  const action = button.dataset.swAction;
  button.disabled = true;

  try {
    switch (action) {
      case "damage": return await rollDamageFromCard(message, flags, button.dataset.outcome);
      case "applyDamage": return await applyDamageFromCard(message, flags, button, event);
      case "flare": return await flareFromCard(message, flags, button);
      case "reroll": return await rerollFromCard(message, flags);
      case "ruleReroll": return await rerollByRule(message, flags, button);
      case "ruleUse": return await useByRule(button);
      case "giveResult": return await giveFromCard(message, flags, button);
      case "applyEffects": return await applyFromCard(message, flags, button);
      case "gainControlApply": return await applyGainControlFromCard(message);
      case "gainControlGuard": return await rollGuardFromCard(message, flags);
      case "gainControlFree": return await gainControlFromCard(message, flags, button);
      // A check that waits on another player (0.34.0; documents/cards/check-request.mjs).
      case "checkAnswer": return await answerFromCard(message, flags, button);
      case "checkWithdraw": return await withdrawFromCard(message);
      case "checkRoll": return await rollFromCard(message, flags);
      case "checkDefend": return await defendFromCard(message, flags, button);
      case "checkResult": return await postResultFromCard(message);
      // A player's roll for an adversary's Seek or Hide (0.48.0; documents/cards/awareness-request.mjs).
      case "awarenessRoll": return await rollAwarenessFromCard(message, flags, button);
      case "awarenessRevealAll": return await revealAllFromCard(message, flags);
      case "expose":
      case "exposeZone": return await exposeFromCard(message, flags, button);
      case "preventExpose": return await preventExposeFromCard(message, flags, button);
      case "formBind": return await formBindFromCard(message, flags, button);
      case "giveGround": return await giveGroundFromCard(button);
      case "step": return await stepFromCard(button);
      case "riposte": return await reactionStrikeFromCard(button, "riposte");
      case "chargeReaction": return await chargeReactionFromCard(message, button);
      case "finishPrepared": return await ownedActor(button)?.finishPrepared();
      case "abandonPrepared": return await ownedActor(button)?.abandonPrepared();
      case "recovery": return await ownedActor(button)?.rollRecovery();
      case "recenter": return await recenterFromCard(button);
      // The attack card (0.5.0): recovery, never decision.
      case "attackOpenPrompt": return await openAttackPrompt(button);
      case "attackRoll": return await rollFromAttackCard(button, event);
      case "attackCancel": return await gmAttackRequest(flags, button, "cancel");
      case "attackReset": return await gmAttackRequest(flags, button, "resetDefenses");
      case "attackResend": return await gmAttackRequest(flags, button, "resendPrompts");
      // The party's Ask everyone card (0.7.1): the member's owner, or the GM, rolls as the member.
      case "partyAsk": return await rollAskedCheck(message, flags, button);
      default: return;
    }
  } finally {
    button.disabled = false;
  }
}

/* -------------------------------------------- */

/** The two journals the build writes into the rules pack: the Reference (0.5.1) and the Grammar (0.17.0). */
export const REFERENCE_JOURNAL = "STARWROUGHT Reference";
export const GRAMMAR_JOURNAL = "STARWROUGHT Automation Grammar";

/**
 * Open a page of a shipped rules journal by its title (0.5.1, T6). The journal and the page are
 * found by name in the `rules` compendium, never by id: the ids are deterministic in the build,
 * but the client has no business knowing them. Used by the Bind and Exposed card titles, the
 * sheet's bind line, the Zones panel's EXPOSED badge and the Effects tab, and since 0.17.0 by the
 * Grammar buttons on the Item sheet and the Effects panel, which name the Automation Grammar.
 * @param {string} title             The page's name, as build_foundry.mjs spells it.
 * @param {object} [options]
 * @param {string} [options.journal]  The journal's name; the Reference when none is given. A pack
 *                                    with no journal of that name is searched whole, as it was
 *                                    through 0.16.0. When the journal is found and the page is
 *                                    not, the journal opens at its first page.
 * @returns {Promise<Application|null>}
 */
export async function openRulesPage(title, { journal = REFERENCE_JOURNAL } = {}) {
  if (!title) return null;
  const pack = game.packs.get(`${SW.SYSTEM_ID}.rules`);
  if (!pack) {
    ui.notifications.warn(game.i18n.format("STARWROUGHT.Rules.missing", { page: title }));
    return null;
  }
  // The journal by name from the pack's index, then that one document (0.18.1): through 0.18.0
  // every click loaded both journals whole with every page to find one by name.
  const index = await pack.getIndex();
  const wantedJournal = String(journal ?? "").trim().toLowerCase();
  const namedEntries = index.filter(e => String(e.name ?? "").trim().toLowerCase() === wantedJournal);
  const searchedEntries = namedEntries.length ? namedEntries : [...index];
  const wanted = String(title).trim().toLowerCase();
  let named = null;
  for (const entry of searchedEntries) {
    const doc = await pack.getDocument(entry._id);
    if (!doc) continue;
    if (namedEntries.length && !named) named = doc;
    const page = doc.pages.find(p => p.name.trim().toLowerCase() === wanted);
    if (page) return doc.sheet.render({ force: true, pageId: page.id });
  }
  const first = named?.pages.contents.sort((a, b) => a.sort - b.sort)[0];
  if (first) return named.sheet.render({ force: true, pageId: first.id });
  ui.notifications.warn(game.i18n.format("STARWROUGHT.Rules.missing", { page: title }));
  return null;
}

/**
 * Open the Automation Grammar journal (0.17.0), at its first page unless another is named: the
 * same document as AUTOMATION_GRAMMAR.md in the project root, which the build ships into the rules
 * pack one page per section.
 * @param {string} [page]  A page's name, as the document's `## ` headings read without their number.
 * @returns {Promise<Application|null>}
 */
export async function openGrammar(page = "At a glance") {
  return openRulesPage(page, { journal: GRAMMAR_JOURNAL });
}

/* -------------------------------------------- */
/*  The system socket                           */
/* -------------------------------------------- */

/**
 * The chat cards' half of the system socket: starwrought.mjs routes `damage:*`, `reroll:*`,
 * `expose:*`, (0.22.0) `give:*` and (0.32.0) `effect:*` here, `party:*` to party-socket.mjs (0.7.1)
 * and everything else to the attack coordinator. A message is for this client only when it is
 * addressed to it; the asker is the server's stamp, never a field of the payload; and each family
 * answers its own prefix (`onDamageSocket`, `onRerollSocket`, `onExposeSocket`, `onGiveSocket`,
 * `onApplySocket`), the GM's client
 * (for a give or an applied Effect, the recipient's owner's when no GM is connected) replying to a `*:apply` with
 * `*:applied`/`*:done` or `*:refused`, addressed to the asker alone.
 * @param {object} message
 * @param {string} [senderId]  The emitting user's id, supplied by the server.
 */
export async function onChatSocket(message, senderId) {
  if (!message || (typeof message !== "object") || (message.to !== game.user.id)) return;
  const sender = ((typeof senderId === "string") && game.users.has(senderId)) ? senderId : null;
  const type = String(message.type ?? "");
  if (type.startsWith("damage:")) return onDamageSocket(message, sender);
  if (type.startsWith("reroll:")) return onRerollSocket(message, sender);
  if (type.startsWith("expose:")) return onExposeSocket(message, sender);
  if (type.startsWith("give:")) return onGiveSocket(message, sender);
  if (type.startsWith("effect:")) return onApplySocket(message, sender);
}
