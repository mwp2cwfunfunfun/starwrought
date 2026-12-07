/**
 * The Reroll button on an Attack or Defense card (0.5.3; Mike, 2026-10-01: "Players (and the GM)
 * should have a 'reroll' option on the Attack, for special cases", "and for Defense rolls, too").
 * The roller's owner or the GM clicks; a small dialog takes the reason and offers a Hero Point; the
 * new d20 is thrown on the clicking client with the first die's formula, and read where the
 * Threshold can be known and the old card marked: here when the card showed its Threshold and this
 * client may update it, else on the active GM's client over the system socket. A reroll is one
 * pairing's (0.26.0): every die fills its own pairing, the attacker's too, so there are no sibling
 * cards to throw again with it (through 0.25.0 a player attacker's one die filled every pairing,
 * and they were rerolled as a set; ruling 155). Through 0.10.0 this lived in documents/chat.mjs.
 */

import * as SW from "../../config.mjs";
import { SwCheck } from "../../dice/check.mjs";
import { AttackCoordinator } from "../../combat/attack-coordinator.mjs";
import { resolveActor, SOCKET, replyTo } from "./shared.mjs";
// An adversary's Gain Control, rolled as its partner's Guard (0.27.0): the Threshold to read again.
import { gainControlThreshold, gainControlForReroll, appliesForReroll } from "./gain-control.mjs";
// 0.34.0: an adversary's number for a check, which a player's roll for its Maneuver was read against.
import { checkRequestThreshold } from "./check-request.mjs";
// What a row paid from this button is paid at (0.53.0; ruling 608).
import { priced, raisesCosts } from "../../rules/cost.mjs";

const REROLL_REFUSALS = {
  noCard: "STARWROUGHT.Reroll.refusedNoCard",
  already: "STARWROUGHT.Reroll.already",
  notYours: "STARWROUGHT.Reroll.refusedNotYours",
  noThreshold: "STARWROUGHT.Reroll.noThreshold"
};

/**
 * Throw an Attack or Defense card's die again (Mike, 2026-10-01: "Players (and the GM) should have
 * a 'reroll' option on the Attack, for special cases", "and for Defense rolls, too"). The roller's
 * owner or the GM clicks; a small dialog takes the reason, for the record, and offers to spend a
 * Hero Point when the roller is a character holding one. The new d20 is thrown here, with the
 * first die's formula, so a player throws the die they own. The reading happens where the
 * Threshold can be known and the old card can be marked: on this client when the card showed its
 * Threshold (or this is the GM, who may read a hidden one again) and this client may update the
 * old card; otherwise on the active GM's client, over the socket, which answers with the outcome.
 */
export async function rerollFromCard(message, flags) {
  if (flags.superseded) return ui.notifications.warn(game.i18n.localize("STARWROUGHT.Reroll.already"));
  const roller = resolveActor(flags.actorUuid);
  if (!roller) return ui.notifications.warn(game.i18n.localize("STARWROUGHT.Notify.noActor"));
  if (!roller.isOwner) return ui.notifications.warn(game.i18n.localize("STARWROUGHT.Notify.notOwner"));
  const original = message.rolls?.[0];
  if (!original?.formula) return ui.notifications.warn(game.i18n.localize("STARWROUGHT.Reroll.noRoll"));

  const answer = await rerollDialog(roller);
  if (!answer) return;
  let reason = answer.reason;
  // The Hero Point is spent once the reroll has gone through (below, or on the GM's reply), so a
  // refused or stale request costs nothing.
  if (answer.heroPoint && !reason) reason = game.i18n.localize("STARWROUGHT.Reroll.heroPointReason");

  const roll = await new Roll(original.formula).evaluate();
  // Dice So Nice, when present, shows the die as it shows any roll's.
  try { await game.dice3d?.showForRoll?.(roll, game.user, true); } catch { /* the dice module's business */ }
  const rollData = {
    roll: roll.toJSON(),
    total: roll.total,
    natural: roll.dice[0]?.results?.[0]?.result ?? null,
    formula: roll.formula,
    modifiers: flags.modifiers ?? []
  };

  // One die, one pairing (0.26.0): this card alone is thrown again. The coordinator authored the
  // attack flow's cards, so the reading goes to the GM's client unless this is the GM, or the
  // card showed its Threshold and this client may mark it.
  const gm = game.users.activeGM;
  if (game.user.isGM) {
    const result = await rerollSet([message.id], { rollData, reason, clicked: message.id });
    if (!result) return ui.notifications.warn(game.i18n.localize("STARWROUGHT.Reroll.noThreshold"));
    if (answer.heroPoint) await spendHeroPointFor(roller);
    return notifyReroll(outcomeLabel(result));
  }
  const shown = Number.isNumeric(flags.threshold) ? Number(flags.threshold) : null;
  if ((shown !== null) && (message.isAuthor || !gm)) {
    const result = await SwCheck.rerollCard(message, { rollData, reason, threshold: shown });
    if (result && !message.isAuthor) ui.notifications.warn(game.i18n.localize("STARWROUGHT.Reroll.notMarked"));
    if (result && answer.heroPoint) await spendHeroPointFor(roller);
    return notifyReroll(outcomeLabel(result));
  }
  if (!gm) return ui.notifications.warn(game.i18n.localize("STARWROUGHT.Reroll.noGm"));
  game.socket.emit(SOCKET, {
    type: "reroll:apply", to: gm.id, messageId: message.id, rollData, reason, heroPoint: !!answer.heroPoint
  }, { recipients: [gm.id] });
  return ui.notifications.info(game.i18n.localize("STARWROUGHT.Reroll.sent"));
}

/**
 * A `reroll` rule's button on a check card (0.15.0; ruling 177; module/rules/kinds/reroll.mjs).
 * The roller's owner or the GM presses it; the Talent's cost is paid through the roller's actions
 * when a Combat runs and charges nothing outside one; the same die is thrown again with the first
 * card's formula; the Threshold is the card's where it showed one, else read again from the target
 * it was withheld for (an adversary's Guard under a Demoralize) when this client may read it; the
 * old card is marked superseded and the new one names the Talent. A plain `check` card only: an
 * Attack or Defense card keeps the 0.5.3 Reroll button, and an Initiative touches the tracker.
 */
export async function rerollByRule(message, flags, button) {
  if (flags.superseded) return ui.notifications.warn(game.i18n.localize("STARWROUGHT.Reroll.already"));
  if (flags.kind !== "check") return ui.notifications.warn(game.i18n.localize("STARWROUGHT.Reroll.ruleCheckOnly"));
  const roller = resolveActor(flags.actorUuid);
  if (!roller) return ui.notifications.warn(game.i18n.localize("STARWROUGHT.Notify.noActor"));
  if (!(roller.isOwner || game.user.isGM)) return ui.notifications.warn(game.i18n.localize("STARWROUGHT.Notify.notOwner"));
  const item = roller.items.get(button.dataset.itemId ?? "");
  if (!item) return ui.notifications.warn(game.i18n.localize("STARWROUGHT.Reroll.ruleNoTalent"));
  const original = message.rolls?.[0];
  if (!original?.formula) return ui.notifications.warn(game.i18n.localize("STARWROUGHT.Reroll.noRoll"));

  // The cost in the Talent's name (the Reaction half's own when it has one), paid in an encounter.
  const own = item.system.reactionCost;
  const key = (item.system.reaction && own !== undefined && own !== null && own !== "") ? own : item.system.cost;
  // PRICED AT THE CLICK (0.53.0; ruling 608): its cost, and what a Condition of the roller's adds
  // for the traits the Talent or the row carries. Paid in full, never Prepared.
  const price = priced(roller, SW.actionCostValue(key), (roller.inEncounter && raisesCosts(roller)) ? (item.system.traits ?? []) : []);
  if (price.n && roller.inEncounter && (typeof roller.spendActions === "function")) {
    await roller.spendActions(price.n, {
      label: price.extra
        ? `${SW.plainName(item.name)} ${SW.ACTION_GLYPHS[price.n] ?? price.n}${item.system.reaction ? SW.REACTION_GLYPH : ""} (${price.words})`
        : `${SW.plainName(item.name)} ${item.system.glyph ?? ""}`.trim()
    });
  }
  // A Maneuver's row paid from this button (Quick Tongue) is used here, so this is where it is
  // counted against its `[LIMIT ...]` (0.44.0). A Talent carries no such block: nothing is counted.
  await roller.countUse?.(item);

  const roll = await new Roll(original.formula).evaluate();
  try { await game.dice3d?.showForRoll?.(roll, game.user, true); } catch { /* the dice module's business */ }
  const reason = game.i18n.format("STARWROUGHT.Reroll.ruleReason", { talent: `${SW.plainName(item.name)} ${item.system.glyph ?? ""}`.trim() });
  const result = await rerollCheck(message, flags, { roll, reason, rule: { itemId: item.id, name: SW.plainName(item.name) } });
  if (!result) return ui.notifications.warn(game.i18n.localize("STARWROUGHT.Reroll.noRoll"));
  if (!message.isAuthor && !game.user.isGM) ui.notifications.warn(game.i18n.localize("STARWROUGHT.Reroll.notMarked"));
  return notifyReroll(outcomeLabel(result));
}

/**
 * Throw a check card's die again (0.15.0). The card's own modifiers (its flags carry them since
 * 0.15.0), label, Constellation and Item come back from the flags; the Threshold is the card's, or
 * read again from the target it was withheld for when the card names one and this client may read
 * the target. The new card is posted through the check card's own renderer and says what rerolled
 * it; the old one is marked superseded when this client may write it.
 */
export async function rerollCheck(message, flags, { roll, reason = "", rule = null } = {}) {
  const roller = resolveActor(flags.actorUuid);
  if (!roller || !roll) return null;
  // An adversary's result card (0.34.0) is a player's roll read from the other side: it has no
  // Threshold of its own, so thrown again it would come back with no degree and take the result
  // off the table. The roll to throw again is the player's, whose reroll posts a new result.
  if (flags.check?.resultOf) return null;
  // The Item behind the check, whole (0.22.0): a basic Maneuver is rolled straight from the
  // compendium, where `fromUuidSync` answers the pack's index entry, which has no `system` for the
  // new card to print its text from.
  let item = null;
  if (flags.itemUuid) {
    try {
      item = (await fromUuid(flags.itemUuid)) ?? null;
    } catch {
      item = null;
    }
  }
  const modifiers = Array.isArray(flags.modifiers) ? flags.modifiers : [];
  const natural = roll.dice[0]?.results?.[0]?.result ?? null;

  let threshold = Number.isNumeric(flags.threshold) ? Number(flags.threshold) : null;
  let thresholdLabel = "";
  let withhold = false;
  // The creature the first die was read against: its token, or (0.46.0) the Bind partner of a row
  // that sets the Bind, who may have no token on the scene.
  // (The review: a card whose Bind lines did not stand carries no Bind record; the creature
  // the Maneuver was used on is on every such card, `usedOn`.)
  const partnerUuid = flags.applies?.bind?.partnerUuid || flags.usedOn?.uuid || "";
  if ((threshold === null) && flags.withheldThreshold && flags.targetDefense && (flags.targetUuid || partnerUuid)) {
    const target = flags.targetUuid ? fromUuidSync(flags.targetUuid) : null;
    const actor = target?.actor ?? (partnerUuid ? resolveActor(partnerUuid) : null);
    if (actor && (typeof actor.defenseThresholdFor === "function")) {
      try {
        const read = actor.defenseThresholdFor({
          // The Defense the first die was read against, and no other (0.34.0): the read does not
          // move to one nobody named or chose (helpers/threshold-read.mjs).
          defense: flags.targetDefense, permitted: [flags.targetDefense],
          // The traits the first read had (0.35.0): the Maneuver's own with its parent's, as the
          // card kept them, else the Item's.
          threat: { threat: "check", melee: false, traits: Array.isArray(flags.itemTraits) ? flags.itemTraits : (item?.system?.traits ?? []), check: flags.slug ?? null },
          attacker: roller.tokenOnScene?.() ?? roller
        });
        if (Number.isFinite(Number(read?.threshold))) {
          threshold = Number(read.threshold);
          withhold = (actor.type !== "character") && !game.user.isGM;
          thresholdLabel = `${target?.name ?? actor.name} ${game.i18n.localize(SW.DEFENSES[read.key ?? flags.targetDefense].label)}`;
        }
      } catch (err) {
        console.warn("STARWROUGHT | the target's Threshold could not be read again", err);
      }
    }
  }

  // An adversary's Gain Control, rolled as the partner's Guard (0.27.0, ruling 275): the withheld
  // number is the adversary's Attack Threshold, which no Defense read gives back.
  if ((threshold === null) && flags.withheldThreshold && flags.gainControl?.inverted) {
    const again = gainControlThreshold(flags.gainControl);
    if (Number.isFinite(again)) {
      threshold = again;
      // Withheld whoever rerolls, as on the first card: it is public, and an adversary's Attack
      // Threshold is never printed on a card the table reads.
      withhold = true;
    }
  }

  // A player's Defense rolled for an adversary's Maneuver (0.34.0, ruling 340): the withheld
  // number is the adversary's number for the Constellation its Maneuver rolls, in effect now,
  // which no Defense read gives back either.
  if ((threshold === null) && flags.withheldThreshold && flags.check?.inverted) {
    const again = checkRequestThreshold(flags.check);
    if (Number.isFinite(again)) {
      threshold = again;
      withhold = true;
    }
  }

  let degree = null;
  let outcome = null;
  if (Number.isNumeric(threshold)) {
    degree = SW.degreeOf(roll.total, threshold, natural);
    outcome = SW.ATTACK_OUTCOMES[degree];
  }
  // What the Maneuver gives (0.22.0): the first card's table holds every degree at the rank
  // rolled, so the new card carries it as it stands and offers the result of its own degree. A
  // Skip line, or a one-roll custom effect, that the first die did not spend because it changes
  // another degree is spent now if this die landed there; the rest stays owed on the new card.
  const given = flags.given?.table ? foundry.utils.deepClone(flags.given) : null;
  const dueMarks = [];
  if (given && Array.isArray(given.unspent) && degree) {
    for (const trace of given.unspent) {
      if (Array.isArray(trace?.degrees) && trace.degrees.includes(degree)) dueMarks.push(...(trace.marks ?? []));
    }
    given.unspent = given.unspent.filter(trace => !(Array.isArray(trace?.degrees) && trace.degrees.includes(degree)));
  }
  const label = message.content?.match(/<h3>([^<]*)<\/h3>/)?.[1] ?? (item ? SW.plainName(item.name) : roller.name);
  const cfg = {
    actor: roller,
    item,
    kind: "check",
    slug: flags.slug ?? "",
    rank: flags.rank ?? null,
    // A check made with other terms (0.21.0) is rerolled as it was made: the same formula and
    // modifiers, and the record of the swap, so the new card says it again.
    attribute: flags.attribute ?? null,
    substituted: flags.substituted ?? null,
    // What the Maneuver gives (0.22.0), read above.
    given,
    // What the Maneuver puts on a creature (0.32.0): the first card's lines hold every degree, so
    // the new card carries them as they stand. `postResult` then takes back what the first die put
    // on the roller and lands the new degree's (cards/apply.mjs, `applyOwnFromCard`).
    // A row that sets the Bind (0.46.0): the Bind's `state` on the new card is the side its user
    // holds NOW, as for the system's own Gain Control below.
    applied: appliesForReroll(flags.applies ?? null),
    // A Gain Control's record (0.27.0): the new card's degree is read for the same Bind.
    // Its `state` is the side its user holds NOW: the first card's result may be written already,
    // and the new die's is offered against the Bind as it stands.
    gainControl: gainControlForReroll(flags.gainControl ?? null),
    // A check that answered a request (0.34.0): the new card names the same request, and a
    // player's roll for an adversary's Maneuver is still read from the other side, so the GM's
    // client posts a new result for it (documents/cards/check-request.mjs).
    checkRequest: (flags.check && !flags.check.resultOf) ? { ...flags.check } : null,
    // The Maneuver's traits as the first card kept them (0.35.0): the new card asks the target's
    // immunity again with them, as it is posted (dice/check/card.mjs).
    ...(Array.isArray(flags.itemTraits) ? { itemTraits: [...flags.itemTraits] } : {}),
    ...(flags.usedOn?.uuid ? { usedOn: { ...flags.usedOn } } : {}),
    // A roll read against many creatures (0.48.0: a Seek, a Hide, or a player's roll for an
    // adversary's): the new card carries the same word, and the one writer of awareness settles
    // it as a roll of its own (documents/awareness-settle.mjs). What the first die changed stands.
    ...(flags.awareness?.word ? { awareness: { ...flags.awareness } } : {}),
    label: foundry.utils.unescapeHTML?.(label) ?? label,
    subtitle: "",
    threshold: withhold ? null : threshold,
    thresholdLabel: withhold ? "" : thresholdLabel,
    withholdThreshold: withhold,
    targetDefenseKey: flags.targetDefense ?? null,
    targetUuid: flags.targetUuid ?? "",
    rollMode: message.whisper?.length ? "gmroll" : "publicroll",
    speakerActor: ChatMessage.getSpeakerActor(message.speaker) ?? roller,
    rerollOf: message.id,
    rerollReason: reason,
    rerollRule: rule
  };
  const result = {
    roll, natural, total: roll.total,
    threshold: cfg.threshold, thresholdLabel: cfg.thresholdLabel,
    degree, outcome, critDenied: false,
    modifiers, extras: [], modTotal: modifiers.reduce((n, m) => n + (Number(m.value) || 0), 0),
    config: cfg
  };
  await SwCheck.postResult(result);
  if (dueMarks.length) {
    const { writeRuleMarks } = await import("../../rules/scene.mjs");
    await writeRuleMarks(roller, dueMarks).catch(err => console.error("STARWROUGHT | the reroll's rule marks could not be written", err));
  }
  if (message.isAuthor || game.user.isGM) {
    await message.update({ [`flags.${SW.SYSTEM_ID}.superseded`]: { by: result?.message?.id ?? null, reason } });
  }
  Hooks.callAll("starwrought.reroll", { oldId: message.id, result, reason });
  return result;
}

/**
 * Reroll a set of resolution cards with one die, on a client that may read every Threshold and
 * mark every card (the GM's). Each card's Threshold is its own where it showed one, else read
 * again from actor data. A card already superseded is left alone. Returns the clicked card's
 * result (else the first), or null when no card could be read.
 */
async function rerollSet(ids, { rollData, reason, clicked = null }) {
  let first = null;
  let chosen = null;
  for (const id of ids) {
    const msg = game.messages.get(id);
    const flags = msg?.flags?.[SW.SYSTEM_ID];
    if (!flags || flags.superseded || !["attack", "defense"].includes(flags.kind)) continue;
    const threshold = Number.isNumeric(flags.threshold) ? Number(flags.threshold) : AttackCoordinator.thresholdForCard(flags);
    if (threshold === null) continue;
    const result = await SwCheck.rerollCard(msg, { rollData, reason, threshold });
    if (!result) continue;
    first ??= result;
    if (id === clicked) chosen = result;
  }
  return chosen ?? first;
}

/** Spend one Hero Point for a reroll that went through, by the actor's own method, which posts its card. */
async function spendHeroPointFor(actor) {
  if (!actor?.isOwner || (typeof actor.spendHeroPoint !== "function")) return;
  if (!(Number(actor.system?.heroPoints?.value) > 0)) return;
  try {
    await actor.spendHeroPoint();
  } catch (err) {
    console.error("STARWROUGHT | the Hero Point for a reroll could not be spent", err);
  }
}

/** The small dialog: why, for the record, and a Hero Point to spend when the roller has one. */
async function rerollDialog(roller) {
  const L = key => game.i18n.localize(key);
  const hero = (roller.type === "character") ? (Number(roller.system.heroPoints?.value) || 0) : 0;
  const content = `
    <p>${game.i18n.format("STARWROUGHT.Reroll.prompt", { label: foundry.utils.escapeHTML(roller.name) })}</p>
    <div class="form-group">
      <label>${L("STARWROUGHT.Reroll.reasonLabel")}</label>
      <input type="text" name="reason" maxlength="80" placeholder="${foundry.utils.escapeHTML(L("STARWROUGHT.Reroll.reasonPlaceholder"))}">
    </div>
    ${hero > 0 ? `<div class="form-group"><label class="checkbox"><input type="checkbox" name="heroPoint"> ${
      game.i18n.format("STARWROUGHT.Reroll.heroPoint", { n: hero })}</label></div>` : ""}`;
  return foundry.applications.api.DialogV2.prompt({
    window: { title: L("STARWROUGHT.Reroll.title"), icon: "fa-solid fa-rotate-right" },
    classes: ["starwrought"],
    content,
    ok: {
      label: L("STARWROUGHT.Reroll.confirm"),
      icon: "fa-solid fa-rotate-right",
      callback: (event, button) => ({
        reason: String(button.form.elements.reason?.value ?? "").trim().slice(0, 80),
        heroPoint: !!button.form.elements.heroPoint?.checked
      })
    },
    rejectClose: false
  });
}

/**
 * The new card's outcome as a label, for the notification: the attack's result (Hit, Graze, Miss,
 * Critical Hit) on either side's card, since a Defense card's degree is written from the
 * attacker's side and "Critical success" would read backwards to the defender.
 */
function outcomeLabel(result) {
  const key = (typeof result?.outcome === "string") ? result.outcome : result?.outcome?.key;
  const entry = key ? Object.values(SW.ATTACK_OUTCOMES).find(o => o.key === key) : null;
  if (entry) return game.i18n.localize(entry.label);
  if (result?.degree && SW.DEGREES[result.degree]) return game.i18n.localize(SW.DEGREES[result.degree].label);
  return "";
}

function notifyReroll(outcome) {
  return ui.notifications.info(outcome
    ? game.i18n.format("STARWROUGHT.Reroll.done", { outcome })
    : game.i18n.localize("STARWROUGHT.Reroll.donePlain"));
}

/* -------------------------------------------- */
/*  Over the socket (0.5.3)                     */
/* -------------------------------------------- */

/**
 * The `reroll:*` half of the system socket (0.5.3), routed here by `onChatSocket`: a `reroll:apply`
 * is answered by the GM's client with `reroll:done` or `reroll:refused`, addressed to the asker
 * alone; on `reroll:done` the Hero Point the asker offered is spent now, by the asker's own client.
 * @param {object} message
 * @param {string|null} sender  The emitting user's id, from the server's stamp; null when unknown.
 */
export async function onRerollSocket(message, sender) {
  switch (message.type) {
    case "reroll:apply": {
      if (!sender || !game.user.isGM) return;
      return replyTo(sender, message.messageId, await rerollForUser(message, sender));
    }
    case "reroll:done": {
      // The die was read; the Hero Point the asker offered is spent now, by the asker's own client.
      if (message.heroPoint) {
        const flags = game.messages.get(message.messageId ?? "")?.flags?.[SW.SYSTEM_ID];
        await spendHeroPointFor(resolveActor(flags?.actorUuid));
      }
      notifyReroll(message.outcome ?? "");
      return;
    }
    case "reroll:refused":
      ui.notifications.warn(game.i18n.localize(REROLL_REFUSALS[message.reason] ?? "STARWROUGHT.Reroll.refused"));
      return;
    default:
      return;
  }
}

/**
 * Read a rerolled die for another user, on the GM's client. The asker must own the roller; the
 * die must be a Roll of the first card's own formula (the modifiers are not the asker's to
 * change); the Threshold is the card's where it showed one, else read again from actor data.
 */
async function rerollForUser(request, userId) {
  const chat = game.messages.get(request.messageId);
  const flags = chat?.flags?.[SW.SYSTEM_ID];
  if (!chat || !["attack", "defense"].includes(flags?.kind)) return { type: "reroll:refused", reason: "noCard" };
  if (flags.superseded) return { type: "reroll:refused", reason: "already" };
  const user = game.users.get(userId);
  const roller = resolveActor(flags.actorUuid);
  if (!roller || !user || !roller.testUserPermission(user, "OWNER")) return { type: "reroll:refused", reason: "notYours" };
  const rollData = rerollData(request.rollData, chat.rolls?.[0]?.formula ?? "");
  if (!rollData) return { type: "reroll:refused", reason: "noCard" };
  // The card's own pairing, and no other (0.26.0: every die fills one).
  const result = await rerollSet([chat.id], {
    rollData, reason: String(request.reason ?? "").slice(0, 80), clicked: chat.id
  });
  if (!result) return { type: "reroll:refused", reason: "noThreshold" };
  return { type: "reroll:done", outcome: outcomeLabel(result), heroPoint: !!request.heroPoint };
}

/** A submitted die, if it is a Roll of the expected formula; null for anything else. */
function rerollData(payload, formula) {
  try {
    const roll = Roll.fromData(payload?.roll);
    if (!roll?.total || (roll.formula !== formula)) return null;
    return {
      roll: roll.toJSON(),
      total: roll.total,
      natural: roll.dice[0]?.results?.[0]?.result ?? null,
      formula: roll.formula,
      modifiers: null
    };
  } catch {
    return null;
  }
}
