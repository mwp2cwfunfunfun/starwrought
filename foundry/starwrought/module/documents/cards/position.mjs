/**
 * The Position buttons (PHB v4.10, The Exchange, step 5): a Stopped blow carried through to a Zone
 * Exposed, a Bind formed or Control taken, ground given, a Step, the defender's Counter or riposte,
 * a Reaction charged after the fact, and Recenter. The choice is often one side's and the body the
 * other's, so an Expose the clicker cannot write goes to the GM's client over the system socket
 * (0.5.3; Mike: "it gave an error saying he could not expose my zone because my character is not
 * owned by him"). Through 0.10.0 this lived in documents/chat.mjs.
 */

import * as SW from "../../config.mjs";
import { SwCheck } from "../../dice/check.mjs";
import { resolveActor, resolveTokenDoc, ownedActor, zoneFrom, resolveTargets, SOCKET, replyTo } from "./shared.mjs";
import { promptForZone } from "../../apps/zone-picker.mjs";
// Parry's free Gain Control (0.27.0): whether this card's attempt has been made already.
import { answerTo } from "./gain-control.mjs";
// What a Reaction paid from a card's button is paid at (0.53.0; ruling 608).
import { priced, raisesCosts } from "../../rules/cost.mjs";

/**
 * Expose a Zone on an actor from a card: the attacker after a Miss or a Weighted Graze (the
 * defender's choice of Zone), or the defender after a Committed Hit or a Focused Critical Hit
 * (the attacker's choice of a plausible Zone). The Zone comes from the widget's own select.
 *
 * The choice is one side's and the body is the other's, so the clicker usually cannot write the
 * actor the Zone opens on (a player's Committed Hit on another player, or on an adversary). The
 * GM's client does it then, asked over the system socket as Apply is (0.5.3; Mike: "it gave an
 * error saying he could not expose my zone because my character is not owned by him"). The widget's
 * `data-owner-uuid` names the side the choice belongs to; the GM's client checks the asker owns it.
 */
export async function exposeFromCard(message, flags, button) {
  const zone = zoneFrom(button);
  const named = resolveActor(button.dataset.actorUuid ?? button.dataset.targetUuid);
  const targets = named ? [named] : resolveTargets("");
  if (!targets.length) return ui.notifications.warn(game.i18n.localize("STARWROUGHT.Notify.noTarget"));
  const chooser = resolveActor(button.closest("[data-owner-uuid]")?.dataset.ownerUuid);
  for (const actor of targets) {
    if (actor.isOwner) await exposeAndSay(actor, zone, message);
    else await relayExpose(message, { actor, chooser, zone });
  }
}

/**
 * Open a Zone and say so: the Exposed card, whose title opens the rules page (0.5.1, T6). With the
 * card the choice was made from, the Zone is recorded on it (0.14.0), so a `prevent` Reaction
 * pressed afterwards can close exactly that Zone (ruling 172).
 */
async function exposeAndSay(actor, zone, message = null) {
  // The card is the actor's own since 0.19.0 (SwActor#sayExposed), so the Bind's writes say it too.
  await actor.setExposed(zone, true, { announced: true, say: true });
  await recordExposed(message, actor, zone);
}

/**
 * Remember on the card which Zone it Exposed on whom: `flags.starwrought.exposed`, a list of
 * `{ uuid, zone }`, one entry per body. Written by the card's author or the GM (the GM's client on
 * the relay path, which is the usual one); another client writes nothing, and the Reaction pressed
 * afterwards then has nothing to undo, which the grammar document says.
 */
async function recordExposed(message, actor, zone) {
  if (!message || !(message.isAuthor || game.user.isGM)) return;
  const current = (message.flags?.[SW.SYSTEM_ID]?.exposed ?? []).filter(e => e?.uuid && (e.uuid !== actor.uuid));
  await message.update({ [`flags.${SW.SYSTEM_ID}.exposed`]: [...current, { uuid: actor.uuid, zone }] });
}

/** The Zone this card Exposed on a body, if it recorded one and the Zone is still open. */
function recordedOpenZone(message, body) {
  const entry = (message?.flags?.[SW.SYSTEM_ID]?.exposed ?? []).find(e => e?.uuid === body?.uuid) ?? null;
  if (!entry || !(entry.zone in SW.ZONES)) return null;
  return body.system?.zones?.[entry.zone]?.exposed ? entry.zone : null;
}

/**
 * Close the Zone a card Exposed, because a `prevent` Reaction was answered after the pick (0.14.0;
 * ruling 172), and mark the card `prevented` with the Zone closed. Run by a client that may write
 * the body: its owner, or the GM's client over the relay.
 */
async function closeExposed(body, zone, message, { talent, owner }) {
  await body.setExposed(zone, false, { announced: true });
  if (message && (message.isAuthor || game.user.isGM)) {
    await message.update({ [`flags.${SW.SYSTEM_ID}.prevented`]: {
      bodyUuid: body.uuid, talent, owner, closed: game.i18n.localize(SW.ZONES[zone].label)
    } });
  }
}

/**
 * Ask the GM's client to open a Zone on a body this client cannot write, on a card that gives
 * this client's side the choice. Without a GM, or without owning the choosing side, the old
 * notice stands: the body's owner marks it.
 */
async function relayExpose(message, { actor, chooser, zone }) {
  if (!chooser?.isOwner || !message) {
    return ui.notifications.warn(game.i18n.format("STARWROUGHT.Position.notOwnedExpose", { name: actor.name }));
  }
  const gm = game.users.activeGM;
  if (!gm) return ui.notifications.warn(game.i18n.format("STARWROUGHT.Position.noGmToExpose", { name: actor.name }));
  game.socket.emit(SOCKET, {
    type: "expose:apply", to: gm.id, messageId: message.id, actorUuid: actor.uuid, chooserUuid: chooser.uuid, zone
  }, { recipients: [gm.id] });
  return ui.notifications.info(game.i18n.format("STARWROUGHT.Position.exposeSent", {
    name: actor.name, zone: game.i18n.localize(SW.ZONES[zone].label)
  }));
}

/**
 * Form a Bind, or take Control of the attacking weapon. The defender is the one who Guarded, so
 * the defender's owner clicks; the attacker's side is mirrored when this client owns it too.
 * Taking Control also opens a Zone of the Controller's choice on the partner, while it lasts.
 * Since 0.19.0 the Zone is asked first and recorded on the Bind (`system.bind.zone`), and the
 * Controlled side's own write opens it, on this client when it owns the partner and else on the
 * partner's owner's or the GM's client as the mirror reaches it (module/documents/bind.mjs), so
 * the Zone closes with the Control and no relay is needed; the card still records the Zone, so a
 * `prevent` Reaction pressed afterwards can close exactly that one (ruling 172). Through 0.18.1
 * the Zone was opened once, over the Expose relay, and left open when the Bind ended.
 */
export async function formBindFromCard(message, flags, button) {
  const defender = ownedActor(button, "controllerUuid");
  if (!defender) return;
  const partner = resolveActor(button.dataset.partnerUuid);
  if (!partner) return ui.notifications.warn(game.i18n.localize("STARWROUGHT.Notify.noTarget"));
  // A card can name the same creature twice (a linked actor's token striking another of its
  // tokens); a Bind is between two fighters, so there is nothing to form.
  if (partner === defender) return ui.notifications.warn(game.i18n.localize("STARWROUGHT.Bind.samePartner"));
  const control = button.dataset.mode === "control";

  // "Your partner has an Exposed Zone of your choice, and it stays Exposed while the Bind lasts."
  let zone = "";
  if (control) {
    zone = await promptForZone({
      title: game.i18n.localize("STARWROUGHT.Bind.takeControl"),
      text: game.i18n.format("STARWROUGHT.Bind.exposePrompt", { partner: partner.name })
    });
    if (!zone) return;
  }
  const bind = await defender.formBind(partner, {
    state: control ? "controlling" : "neutral",
    mine: button.dataset.mine ?? "",
    theirs: button.dataset.theirs ?? "",
    zone
  });
  // formBind returns the recorded side, or null when it could not form one; say so rather than
  // leaving the player to find out from the sheet (0.5.1, T4).
  if (!bind?.state) return ui.notifications.warn(game.i18n.localize("STARWROUGHT.Bind.notFormed"));
  if (control) await recordExposed(message, partner, zone);
}

/**
 * Parry's free Gain Control (0.27.0, ruling 271; the Talent: "If the Strike is a Graze or a Miss,
 * you may immediately attempt to Gain Control of the attacking weapon"). The card offers it where
 * the Bind a Parry leaves is neutral (`bindOffer`, combat/bind-rules.mjs). Pressed by the defender:
 * the neutral Bind is formed if the button beside this one has not formed it, then the defender's
 * own Gain Control runs with the cost and the Opportunity gate waived, since the Parry was both
 * (Mike's Subordinate Maneuver rule: a Maneuver performed as part of another costs nothing more).
 * Once for a card: the roll it makes names this card, and the button goes when one does.
 */
export async function gainControlFromCard(message, flags, button) {
  const defender = ownedActor(button, "controllerUuid");
  if (!defender) return;
  const partner = resolveActor(button.dataset.partnerUuid);
  if (!partner) return ui.notifications.warn(game.i18n.localize("STARWROUGHT.Notify.noTarget"));
  if (partner === defender) return ui.notifications.warn(game.i18n.localize("STARWROUGHT.Bind.samePartner"));
  if (answerTo(message.id)) return ui.notifications.info(game.i18n.localize("STARWROUGHT.GainControl.answered"));

  const current = defender.system.bind;
  if (!(current?.state && (current.partnerUuid === partner.uuid))) {
    const formed = await defender.formBind(partner, {
      state: "neutral", mine: button.dataset.mine ?? "", theirs: button.dataset.theirs ?? ""
    });
    if (!formed?.state) return ui.notifications.warn(game.i18n.localize("STARWROUGHT.Bind.notFormed"));
  }
  return defender.gainControl({
    free: true,
    from: message.id,
    note: game.i18n.localize("STARWROUGHT.GainControl.partOfParry")
  });
}

/** An Evade that Grazed gives 3 feet of ground, directly away from the attacker. */
export async function giveGroundFromCard(button) {
  const defender = ownedActor(button);
  if (!defender) return;
  const attackerToken = resolveTokenDoc(button.dataset.attackerTokenUuid || button.dataset.attackerUuid);
  if (!attackerToken) return ui.notifications.warn(game.i18n.localize("STARWROUGHT.Notify.noToken"));
  const feet = Number(button.dataset.feet) || SW.GIVE_GROUND_FEET;
  return defender.giveGround(attackerToken, feet);
}

/**
 * A Step granted by the exchange, or a Slip the Line's Move to any space adjacent to the attacker
 * (PHB v4.21; `data-mode="adjacent"`): announced, and the player moves the token.
 */
export async function stepFromCard(button) {
  const actor = ownedActor(button);
  if (!actor) return;
  return actor.announceStep({ adjacent: button.dataset.mode === "adjacent" });
}

/**
 * The defender's Quick Strike back: the Riposte after a Parry Stopped the Strike (⓿; PHB v4.21, a
 * Guard Talent). It declares into the attack flow like any Blow (0.12.0, ruling 161), answered by
 * the original attacker's basic Defense alone. The weapon is the melee weapon in hand that sets
 * the defender's Total Reach; with none in hand there is nothing to strike with.
 */
export async function reactionStrikeFromCard(button, reaction) {
  const actor = ownedActor(button);
  if (!actor) return;
  // A real weapon before the bare fist (0.29.0, ruling 294): `reachWeapon` already orders them so,
  // and the fallbacks, for an actor whose data has not been prepared, ask the same. With nothing
  // else in melee the Riposte is an unarmed Quick Strike, where through 0.28.0 it was refused.
  const inHand = actor.items.filter(i => (i.type === "weapon") && i.system.held);
  const weapon = actor.system.reachWeapon
    ?? inHand.find(i => !i.system.isRanged && !i.system.natural)
    ?? inHand.find(i => !i.system.isRanged)
    ?? inHand.find(i => !i.system.natural)
    ?? inHand[0];
  if (!weapon) return ui.notifications.warn(game.i18n.format("STARWROUGHT.Reaction.noWeapon", { name: actor.name }));
  return actor.rollAttack(weapon.id, {
    reaction,
    targetUuid: button.dataset.targetUuid || ""
  });
}

/**
 * Charge the defender's Reaction from the card, when the attacker's client could not: the ❶↺
 * comes off the defender's six.
 */
export async function chargeReactionFromCard(message, button) {
  const actor = ownedActor(button);
  if (!actor) return;
  const key = button.dataset.reaction;
  // A Posture a Condition raised owes its price too (0.53.0): the card's flags name it.
  const posture = SW.REACTIONS[key] ? null : (message.flags?.[SW.SYSTEM_ID]?.posture ?? null);
  if (!SW.REACTIONS[key] && !posture?.talentId) return;
  const charged = await SwCheck.chargeReaction(actor, SW.REACTIONS[key] ? key : null, { posture });
  if (!charged) return;
  button.closest("[data-sw-widget='reaction']")?.remove();
  if (message.isAuthor || game.user.isGM) {
    await message.update({ [`flags.${SW.SYSTEM_ID}.reactionCharged`]: true });
  }
}

/**
 * A Reaction Talent stops the Expose a Stop would land (0.13.0, the `prevent` kind: Steady the
 * Line ❶↺, "It Exposes nothing"). The Talent's owner, or the GM, presses it: the owner pays the
 * Talent's cost from their six, the FIRST or ONCE mark (if any) is written on the body by whoever
 * may write it, the card is flagged `prevented` (so its Expose widgets draw no Expose button on
 * the next render; the message's author or the GM writes the flag) and the card says so.
 *
 * Pressed AFTER the Zone was picked (0.14.0; ruling 172; Mike: at the table the GM says "you are
 * Exposed" and then the ally answers), it closes the Zone this card recorded Exposing on the body
 * (`recordExposed`) and nothing else: the body's owner closes it here, another player's client
 * asks the GM's over the `expose:*` socket (`expose:apply` with `close`), and with no GM connected
 * the Exposed stands, said in a notice.
 */
export async function preventExposeFromCard(message, flags, button) {
  const preventer = resolveActor(button.dataset.preventerUuid);
  if (!preventer) return ui.notifications.warn(game.i18n.localize("STARWROUGHT.Notify.noActor"));
  if (!(preventer.isOwner || game.user.isGM)) return ui.notifications.warn(game.i18n.localize("STARWROUGHT.Position.preventNotYours"));
  const body = resolveActor(button.dataset.bodyUuid);
  const item = preventer.items.get(button.dataset.itemId ?? "");
  if (!body || !item) return ui.notifications.warn(game.i18n.localize("STARWROUGHT.Notify.noTarget"));
  const { preventersFor, sayPrevented } = await import("../../rules/prevent.mjs");
  const { writeRuleMarks } = await import("../../rules/scene.mjs");
  // Read again now, as the tokens stand: the owner may have moved since the card was posted.
  const live = preventersFor(body, "expose", { token: body.tokenOnScene?.() ?? null }).reactions
    .find(p => (p.item?.id === item.id) && (p.owner === preventer)) ?? null;
  if (!live) return ui.notifications.warn(game.i18n.format("STARWROUGHT.Position.preventOutOfReach", { talent: SW.plainName(item.name), name: body.name }));
  // PRICED AT THE CLICK (0.53.0; ruling 608), not when the card was posted: the cost the card
  // kept, and what a Condition of the preventer's adds NOW for the traits its Talent or row carries.
  const price = priced(preventer, Number(button.dataset.cost) || 0, (preventer.inEncounter && raisesCosts(preventer)) ? (item.system.traits ?? []) : []);
  const cost = price.n;
  const talent = SW.plainName(item.name);
  if (cost) {
    await preventer.spendActions(cost, {
      label: `${talent} ${SW.ACTION_GLYPHS[cost] ?? ""}${SW.REACTION_GLYPH}${price.extra ? ` (${price.words})` : ""}`
    });
  }
  // A Maneuver's row paid from this button is used here: counted against its `[LIMIT ...]`
  // (0.44.0). A Talent carries no such block: nothing is counted.
  await preventer.countUse?.(item);
  await sayPrevented(body, live, game.i18n.localize("STARWROUGHT.Condition.exposed"));
  if (live.mark) await writeRuleMarks(body, [live.mark]);

  // The Zone already picked from this card, if any, is closed again (0.14.0; ruling 172).
  const open = recordedOpenZone(message, body);
  if (open) {
    if (body.isOwner) {
      await closeExposed(body, open, message, { talent, owner: preventer.name });
      if (!(message.isAuthor || game.user.isGM)) button.closest("[data-sw-widget='expose']")?.remove();
      return;
    }
    const gm = game.users.activeGM;
    if (!gm) {
      ui.notifications.warn(game.i18n.format("STARWROUGHT.Position.preventNoGmToClose", { name: body.name, zone: game.i18n.localize(SW.ZONES[open].label) }));
    } else {
      // The GM's client closes the Zone and marks the card; this client's part is done.
      game.socket.emit(SOCKET, {
        type: "expose:apply", to: gm.id, messageId: message.id, close: true,
        actorUuid: body.uuid, preventerUuid: preventer.uuid, itemId: item.id, zone: open
      }, { recipients: [gm.id] });
      button.closest("[data-sw-widget='expose']")?.remove();
      return;
    }
  }
  if (message.isAuthor || game.user.isGM) {
    await message.update({ [`flags.${SW.SYSTEM_ID}.prevented`]: { bodyUuid: body.uuid, talent, owner: preventer.name } });
  } else {
    button.closest("[data-sw-widget='expose']")?.remove();
  }
}

/** Recenter from a card. */
export async function recenterFromCard(button) {
  const named = resolveActor(button.dataset.actorUuid);
  const targets = named?.isOwner ? [named] : resolveTargets(button.dataset.targetUuid);
  for (const actor of targets) await actor.recenter();
}

/* -------------------------------------------- */
/*  Over the socket (0.5.3)                     */
/* -------------------------------------------- */

const EXPOSE_REFUSALS = {
  noCard: "STARWROUGHT.Position.exposeRefusedNoCard",
  notYours: "STARWROUGHT.Position.exposeRefusedNotYours"
};

/**
 * The `expose:*` half of the system socket (0.5.3), routed here by `onChatSocket`: an
 * `expose:apply` is answered by the GM's client with `expose:done` or `expose:refused`, addressed
 * to the asker alone.
 * @param {object} message
 * @param {string|null} sender  The emitting user's id, from the server's stamp; null when unknown.
 */
export async function onExposeSocket(message, sender) {
  switch (message.type) {
    case "expose:apply": {
      if (!sender || !game.user.isGM) return;
      return replyTo(sender, message.messageId, await exposeForUser(message, sender));
    }
    case "expose:done":
      ui.notifications.info(game.i18n.format("STARWROUGHT.Position.exposeDone", { name: message.name ?? "", zone: message.zone ?? "" }));
      return;
    case "expose:closed":
      ui.notifications.info(game.i18n.format("STARWROUGHT.Position.closeDone", { name: message.name ?? "", zone: message.zone ?? "" }));
      return;
    case "expose:refused":
      ui.notifications.warn(game.i18n.localize(EXPOSE_REFUSALS[message.reason] ?? "STARWROUGHT.Position.exposeRefused"));
      return;
    default:
      return;
  }
}

/**
 * Open a Zone for another user, on the GM's client. The card names its two sides (the attacker
 * and the defender, as Actor uuids in its flags); the body must be one of them, the chooser the
 * other, and the asker must own the chooser. Nothing else in the request is trusted.
 */
async function exposeForUser(request, userId) {
  const chat = game.messages.get(request.messageId);
  const flags = chat?.flags?.[SW.SYSTEM_ID];
  if (!chat || !flags) return { type: "expose:refused", reason: "noCard" };
  if (request.close) return closeForUser(request, userId, chat);
  const user = game.users.get(userId);
  const body = resolveActor(request.actorUuid);
  const chooser = resolveActor(request.chooserUuid);
  if (!user || !body || !chooser || (body.uuid === chooser.uuid)) return { type: "expose:refused", reason: "notYours" };
  const sides = [flags.attackerUuid, flags.defenderUuid, flags.actorUuid].map(u => resolveActor(u)?.uuid).filter(Boolean);
  if (!sides.includes(body.uuid) || !sides.includes(chooser.uuid)) return { type: "expose:refused", reason: "notYours" };
  if (!chooser.testUserPermission(user, "OWNER")) return { type: "expose:refused", reason: "notYours" };
  if (!body.isOwner) return { type: "expose:refused", reason: "noCard" };
  const asked = String(request.zone ?? "");
  const zone = (asked in SW.ZONES) ? asked : SW.DEFAULT_ZONE;
  await exposeAndSay(body, zone, chat);
  return { type: "expose:done", name: body.name, zone: game.i18n.localize(SW.ZONES[zone].label) };
}

/**
 * Close, for another user, the Zone a card Exposed (0.14.0; ruling 172), on the GM's client. The
 * card must have recorded Exposing that Zone on the body and the Zone must still be open; the
 * asker must own the preventer, whose Talent must still reach the body as the tokens stand (the
 * same live reading `preventExposeFromCard` made). Nothing else in the request is trusted.
 */
async function closeForUser(request, userId, chat) {
  const user = game.users.get(userId);
  const body = resolveActor(request.actorUuid);
  const preventer = resolveActor(request.preventerUuid);
  const item = preventer?.items.get(String(request.itemId ?? ""));
  if (!user || !body || !preventer || !item) return { type: "expose:refused", reason: "notYours" };
  if (!preventer.testUserPermission(user, "OWNER")) return { type: "expose:refused", reason: "notYours" };
  const { preventersFor } = await import("../../rules/prevent.mjs");
  const live = preventersFor(body, "expose", { token: body.tokenOnScene?.() ?? null }).reactions
    .find(p => (p.item?.id === item.id) && (p.owner === preventer)) ?? null;
  if (!live) return { type: "expose:refused", reason: "notYours" };
  const open = recordedOpenZone(chat, body);
  if (!open || (open !== String(request.zone ?? ""))) return { type: "expose:refused", reason: "noCard" };
  if (!body.isOwner) return { type: "expose:refused", reason: "noCard" };
  await closeExposed(body, open, chat, { talent: SW.plainName(item.name), owner: preventer.name });
  return { type: "expose:closed", name: body.name, zone: game.i18n.localize(SW.ZONES[open].label) };
}
