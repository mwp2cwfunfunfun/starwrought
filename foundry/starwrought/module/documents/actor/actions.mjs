/**
 * SwActor: six actions a round (PHB v4.10). Whether this actor is in an encounter and at its own
 * Opportunity, spending and announcing, the reset at the start of a round, a Prepared Maneuver
 * (one action now, the rest reserved, finished or abandoned at the next Opportunity), Pass, and the
 * end of an Opportunity. The Combat's side of the same rules is documents/combat.mjs.
 */

import * as SW from "../../config.mjs";
import { requestOpportunity, hasPermit, spendPermit } from "../cards/opportunity.mjs";

/**
 * One Pass at a time for a fighter, and one Finish at a time for an actor (the review of 0.44.0).
 * A use is counted against its row's `[LIMIT ...]` since that release, so a second click that
 * lands while the first is still in flight would be a second use counted, and said as past its
 * limit, for a Pass the Combat then refuses or a Maneuver finished once. The row's own door has
 * had `USING` since 0.23.0 (documents/item.mjs); the sheet's and the tracker's Pass buttons and
 * the two Finish buttons had none. Each key is taken off in a `finally`.
 */
const PASSING = new Set();
const FINISHING = new Set();

/** @param {typeof Actor} Base */
export const ActionsMixin = Base => class extends Base {
  /** Is this Actor in a running encounter, where actions and rounds mean anything? */
  get inEncounter() {
    return !!game.combat?.started && game.combat.combatants.some(c => c.actor?.id === this.id);
  }

  /** Is it this Actor's Opportunity right now? (A Foundry turn is an Opportunity.) */
  get isTurn() {
    return this.inEncounter && (game.combat.combatant?.actor?.id === this.id);
  }

  /** This Actor's combatant in the running encounter, if any. */
  get combatant() {
    return game.combat?.combatants.find(c => c.actor?.id === this.id) ?? null;
  }

  /**
   * May this actor perform a Maneuver right now without asking? (0.19.0; Mike, playtest: "any
   * actions a player attempts to make when it is not their turn should not be able to be carried
   * out unless the GM approves it in the chat window".) Yes outside an encounter, on the GM's own
   * client, at this actor's own Opportunity, for a Reaction or a Posture (PHB v4.24: a Reaction
   * "may be performed outside your Opportunity"; "At 0 actions you still roll your basic Defense,
   * and you may still use ⓿ Reactions such as Postures"), and while a permit the GM wrote this round
   * stands (documents/cards/opportunity.mjs). Synchronous, so a `preMoveToken` handler can ask it.
   * @param {object} [options]
   * @param {boolean} [options.reaction=false]  The Maneuver is a Reaction or a Posture.
   * @returns {boolean}
   */
  canActNow({ reaction = false } = {}) {
    if (reaction || !this.inEncounter || game.user.isGM || this.isTurn) return true;
    return hasPermit(this);
  }

  /**
   * The gate every Maneuver passes before it does anything (0.19.0): true to go on, with a permit
   * spent when one let it through; false after the request card went to the GM, and the caller
   * does nothing. Reactions, Postures, Defense rolls, rerolls, Finish and Abandon never come here.
   * @param {object} [options]
   * @param {string} [options.label]       The Maneuver, as the spend labels it, for the card.
   * @param {boolean} [options.reaction=false]
   * @returns {Promise<boolean>}
   */
  async mayActNow({ label = "", reaction = false } = {}) {
    if (!this.canActNow({ reaction })) {
      await requestOpportunity(this, label);
      return false;
    }
    if (!reaction && this.inEncounter && !game.user.isGM && !this.isTurn) await spendPermit(this);
    return true;
  }

  /**
   * Spend actions from the six a round (PHB v4.10). There is no reaction slot: a Reaction is paid
   * from the same pool.
   *
   * This never stops anything happening. The table is in charge of the fiction, and a system that
   * refuses a Strike because its own arithmetic disagrees is worse than one that says so and gets
   * out of the way. So an overspend goes to chat, where both the player and the GM can see it, and
   * the action still resolves. Outside an encounter nothing is counted at all.
   * Every spend by a player-controlled actor is said in public chat (Mike, 2026-10-01): what it
   * was, how many actions it took, and how many are left this round. A caller whose own card
   * already carries that line (a Move, Raise a Shield, Recenter, a Maneuver with no roll used
   * from the sheet since 0.23.0) passes `announce: false` so the table reads it once. An adversary the GM runs stays quiet unless it overspends.
   * @param {number|string} cost   A number, or a key of SW.ACTION_COSTS (legacy "free"/"reaction" map).
   * @param {object} [options]
   * @param {string} [options.label]      What is being paid for.
   * @param {boolean} [options.announce]  Post the spend card (default true).
   * @returns {Promise<boolean>} always true; the return value is kept for callers that read it
   */
  async spendActions(cost, { label = "", announce = true } = {}) {
    if (!this.inEncounter) return true;
    if (!this.system.actions) return true;

    let n;
    if (typeof cost === "string") {
      const legacy = SW.LEGACY_ACTION_COSTS[cost];
      if (legacy) n = SW.actionCostValue(legacy.cost);
      else if (cost in SW.ACTION_COSTS) n = SW.actionCostValue(cost);
      else n = Number(cost) || 0;
    } else {
      n = Number(cost) || 0;
    }
    if (n <= 0) return true;

    const left = this.system.actions.value ?? 0;
    // swAnnounced: the spend card (or the overspend card) says it; the audit stays quiet.
    await this.update({ "system.actions.value": Math.max(0, left - n) }, { swAnnounced: true });
    if (n > left) await this.#announceOverspend({ label, need: n, left });
    else if (announce && this.announcesSpends) await this.#announceSpend({ label, spent: n });

    // A Maneuver paid for at your own Opportunity keeps the round going: the Combat's pass streak
    // starts over.
    if (this.isTurn) game.combat?.registerAction?.(this.combatant);
    return true;
  }

  /**
   * Does this actor's spending go to public chat? A player's character, or any actor a player
   * owns. The GM's adversaries keep their pips to themselves.
   * @type {boolean}
   */
  get announcesSpends() {
    return (this.type === "character") || this.hasPlayerOwner;
  }

  /**
   * The actions a round starts with: a character's six plus the sheet's Actions adjustment
   * (derived, data/character/actions.mjs), an adversary's own number (its field). The one reader
   * of `system.actionsPerRound` the rest of the system goes through (0.10.1; through 0.10.0 a
   * character was six here and again in resetActions, and no field could raise it). A party has
   * neither and reads six, which nothing counts.
   * @type {number}
   */
  get actionsPerRound() {
    const per = Number(this.system.actionsPerRound);
    return Number.isFinite(per) ? Math.clamp(per, 0, SW.ACTIONS_MAX) : SW.ACTIONS_PER_ROUND;
  }

  /**
   * "4 of 6 actions left this round" (and the reserved count while Preparing), for the cards that
   * announce a spend. Empty outside an encounter, where nothing is counted.
   * @returns {string}
   */
  actionsLeftLine() {
    if (!this.inEncounter || !this.system.actions) return "";
    const left = this.system.actions.value ?? 0;
    const reserved = this.system.actions.reserved ?? 0;
    const per = this.actionsPerRound;
    return reserved > 0
      ? game.i18n.format("STARWROUGHT.Actions.leftReserved", { left, per, reserved })
      : game.i18n.format("STARWROUGHT.Actions.leftLine", { left, per });
  }

  /**
   * The spend card: what was done, in the glyph the book prints, how many actions it took, and
   * how many are left. Always public, so the whole table keeps the same count.
   */
  async #announceSpend({ label, spent }) {
    const glyph = SW.ACTION_GLYPHS[spent] ?? `${spent}`;
    // Labels such as "Focused ❷: Battleaxe" or "Parry ❶↺" already carry their glyph.
    const title = label.includes(glyph)
      ? foundry.utils.escapeHTML(label)
      : `<span class="sw-spend-glyph">${glyph}</span> ${foundry.utils.escapeHTML(label)}`;
    await ChatMessage.create({
      speaker: ChatMessage.getSpeaker({ actor: this }),
      content: `<div class="starwrought action-card sw-spend-card" data-actor-uuid="${this.uuid}">
        <h3>${title}</h3>
        <p>${game.i18n.format("STARWROUGHT.Actions.spent", { name: foundry.utils.escapeHTML(this.name), spent })}
        <strong class="sw-actions-left">${this.actionsLeftLine()}</strong></p></div>`
    });
  }

  /**
   * Say plainly, in chat, that something happened without the actions to pay for it, and how many
   * are left (none). Whispered to the GM for an adversary, public for a player's actor, because
   * the table needs to see it.
   */
  async #announceOverspend({ label, need = 0, left = 0 }) {
    const body = game.i18n.format("STARWROUGHT.Actions.overActions", {
      name: this.name, what: label, need, left, over: need - left
    });
    ui.notifications.warn(body);
    await ChatMessage.create({
      speaker: ChatMessage.getSpeaker({ actor: this }),
      content: `<div class="starwrought action-card sw-overspend">
        <h3><i class="fa-solid fa-triangle-exclamation"></i> ${
          game.i18n.localize("STARWROUGHT.Actions.overTitle")}</h3>
        <p>${body} <strong class="sw-actions-left">${this.actionsLeftLine()}</strong></p>
        <p class="sw-card-note">${game.i18n.localize("STARWROUGHT.Actions.overNote")}</p></div>`,
      whisper: this.announcesSpends ? [] : ChatMessage.getWhisperRecipients("GM").map(u => u.id)
    });
  }

  /**
   * A fresh round: six actions (an adversary's own number), nothing reserved, nothing Preparing.
   * Unspent actions expired with the old round; a Prepared Maneuver that never reached its next
   * Opportunity expires with them. NO CONDITION TAKES ACTIONS HERE since 0.49.0 (ruling 563;
   * Mike: "Slowed should do what is in the spreadsheet"): through 0.48.0 Slowed N lost N actions
   * at this reset, in code, whatever its row said. Its row lowers the Speed now, and a Condition
   * that costs actions waits for a word of its own (Stunned).
   * @param {object} [options]
   * @param {boolean} [options.byHand=false]  The sheet's reset arrow rather than the round's turn:
   *                                           a player's hand adjustment, which the audit announces
   *                                           (0.5.1, T10); the round's own reset is marked silent.
   */
  async resetActions({ byHand = false } = {}) {
    const sys = this.system;
    if (!sys.actions) return;
    const per = this.actionsPerRound;
    const hadPreparation = sys.actions.preparing;
    await this.update({
      "system.actions.value": Math.max(0, per),
      "system.actions.reserved": 0,
      "system.actions.preparing": null
    }, { swAnnounced: !byHand });
    if (hadPreparation) {
      await this.setCondition("preparing", false);
      await ChatMessage.create({
        speaker: ChatMessage.getSpeaker({ actor: this }),
        content: `<div class="starwrought action-card"><h3>${game.i18n.localize("STARWROUGHT.Prepared.title")}</h3>
          <p>${game.i18n.format("STARWROUGHT.Prepared.expired", { name: this.name, what: hadPreparation.label ?? "" })}</p></div>`,
        whisper: this.hasPlayerOwner ? [] : ChatMessage.getWhisperRecipients("GM").map(u => u.id)
      });
    }
  }

  /**
   * Prepare a Maneuver of three or more actions (PHB v4.10): spend one now, set the rest aside as
   * reserved, mark yourself Preparing. Nothing happens yet. At your next Opportunity you finish
   * it or abandon it; you cannot Pass while Preparing. Taking a Wound abandons it.
   * @param {object} config
   * @param {"strike"|"maneuver"} [config.kind]
   * @param {string} config.label
   * @param {number} config.cost           The whole cost; one is spent now.
   * @param {string} [config.weaponId]     For a Committed Strike.
   * @param {string} [config.targetTokenId]
   * @param {string} [config.targetUuid]
   * @param {string} [config.strike]       "committed" for a Strike.
   * @param {string} [config.talentId]     The spell Talent, for a Cast.
   * @param {string} [config.cast]         "focused" or "committed" for a Cast.
   * @param {string[]} [config.targetUuids]  Every target a Cast was aimed at (0.12.0), so the
   *                                       finished preparation declares against them all.
   * @param {string} [config.itemUuid]     The Maneuver's Item (0.23.0), for a Maneuver of three or
   *                                       more actions used from the sheet: Finish uses it again,
   *                                       already paid, and that is when its check is rolled.
   * @param {number} [config.listed]       The row's own cost for this use, the version of the
   *                                       Maneuver (0.37.0), when a Condition raised `cost` above
   *                                       it: Finish hands it back for the row's `IF: COST(<n>)`
   *                                       lines. `cost` stays what is paid.
   * @param {string} [config.note]         A line for the Prepared card: why it costs more (0.37.0).
   * @param {string} [config.movement]     "leap" for a Running Long Jump (0.43.0, ruling 458): once
   *                                       this is ready, the mover's drag is the Leap, already paid,
   *                                       and finishes the preparation (documents/movement.mjs).
   * @returns {Promise<object|null>} what is being prepared
   */
  async prepare({
    kind = "maneuver", label = "", cost = SW.PREPARED_THRESHOLD, weaponId = "", targetTokenId = "", targetUuid = "",
    strike = "", talentId = "", cast = "", targetUuids = [], itemUuid = "", listed = null, note = "", movement = ""
  } = {}) {
    if (!this.inEncounter || !this.system.actions) {
      ui.notifications.warn(game.i18n.localize("STARWROUGHT.Prepared.outsideEncounter"));
      return null;
    }
    if (this.system.actions.preparing) {
      // One preparation at a time: the old one is abandoned, its action lost.
      await this.abandonPrepared({ reason: "replaced" });
    }
    cost = Math.max(1, Math.floor(Number(cost) || SW.PREPARED_THRESHOLD));
    // PHB v4.24: two actions now, the rest reserved (SW.PREPARE_SPEND; ruling 205). The whole cost
    // leaves the pool here; `reserved` is the part that returns on Abandon.
    const spend = Math.min(cost, SW.PREPARE_SPEND);
    const reserve = cost - spend;
    const left = this.system.actions.value ?? 0;
    // A Cast's preparation (PHB v4.21: a Focused or Committed Cast is Prepared under the
    // three-action rule) remembers the spell Talent and the commitment as a Strike's remembers
    // the weapon and the Strike.
    // `ready` (0.19.0): false until this actor's next Opportunity begins, when the Combat's
    // beginOpportunity sets it. Finish is refused before that (PHB v4.24: "At your next Opportunity
    // you must finish it"); Abandon is the book's "at any time" and never waits.
    const preparing = {
      kind, label, weaponId, targetTokenId, targetUuid, cost, strike, talentId, cast,
      targetUuids: Array.isArray(targetUuids) ? targetUuids.filter(Boolean) : [],
      itemUuid: (typeof itemUuid === "string") ? itemUuid : "",
      // `listed` (0.37.0) rides only when it was given: the field is free-form. A Maneuver the
      // sheet charges always gives it (equal to `cost` when nothing raised the price); a Prepared
      // Strike or Cast gives none and is stored exactly as before.
      ...((Number.isInteger(listed) && (listed >= 0)) ? { listed } : {}),
      // `movement` (0.43.0) rides only when it was given, as `listed` does: every other
      // preparation is stored exactly as before.
      ...(((typeof movement === "string") && movement) ? { movement } : {}),
      ready: false
    };
    await this.update({
      "system.actions.value": Math.max(0, left - cost),
      "system.actions.reserved": reserve,
      "system.actions.preparing": preparing
    }, { swAnnounced: true });
    // "You must have enough unspent actions." Announced, not enforced.
    if (cost > left) await this.#announceOverspend({ label: game.i18n.format("STARWROUGHT.Prepared.paying", { what: label }), need: cost, left });
    await this.setCondition("preparing", true);
    if (this.isTurn) game.combat?.registerAction?.(this.combatant);

    await ChatMessage.create({
      speaker: ChatMessage.getSpeaker({ actor: this }),
      content: `<div class="starwrought action-card sw-prepared-card" data-actor-uuid="${this.uuid}">
        <h3><i class="fa-solid fa-hourglass-half"></i> ${game.i18n.localize("STARWROUGHT.Prepared.title")}</h3>
        <p>${game.i18n.format("STARWROUGHT.Prepared.begun", { name: this.name, what: label, spent: spend, reserved: reserve })}
        <strong class="sw-actions-left">${this.actionsLeftLine()}</strong></p>${
          note ? `<p>${foundry.utils.escapeHTML(String(note))}</p>` : ""}
        <p class="sw-card-note">${game.i18n.localize(preparing.movement ? "STARWROUGHT.Movement.preparedLater" : "STARWROUGHT.Prepared.finishLater")}</p>
        <div class="sw-card-buttons">
          <button type="button" data-sw-action="abandonPrepared" data-actor-uuid="${this.uuid}" data-owner-uuid="${this.uuid}">
            <i class="fa-solid fa-xmark"></i> ${game.i18n.localize("STARWROUGHT.Prepared.abandon")}
          </button>
        </div></div>`,
      flags: { [SW.SYSTEM_ID]: { kind: "prepared", actorUuid: this.uuid } }
    });
    // WHAT THIS CREATURE'S CONDITION FORBIDS IS SAID WHERE IT IS PREPARED (0.45.0, ruling 497):
    // the two actions are spent here, so here the act is committed, and its Finish says nothing
    // more. A Committed Strike, a Focused or Committed Cast, a Maneuver of three or more, a
    // Reload of three. By the word the system runs it by, else by the name its label begins with.
    await this.sayForbidden?.({
      word: (kind === "strike") ? "strike" : (kind === "cast") ? "cast" : String(preparing.movement ?? ""),
      slug: (kind === "maneuver") ? SW.slugify(SW.plainName(String(label).split(":")[0])) : "",
      name: label
    });
    return preparing;
  }

  /**
   * A Prepared Maneuver is finished: the reserve is spent and the condition comes off. Called by
   * `finishPrepared`, and (0.34.0) by the roll that answers a check's request, which is the
   * finishing of a Prepared Maneuver whose check waited on its target.
   */
  async settlePreparation() {
    await this.update({ "system.actions.reserved": 0, "system.actions.preparing": null });
    await this.setCondition("preparing", false);
    if (this.isTurn) game.combat?.registerAction?.(this.combatant);
  }

  /**
   * Finish a Prepared Maneuver at your Opportunity: the reserved actions are spent (they left the
   * pool when the preparation began) and the Maneuver resolves. A Committed Strike rolls now,
   * already paid for. Range, line of effect and requirements are the table's to check again.
   * Since 0.19.0 it is refused until the next Opportunity has begun (`preparing.ready`, written by
   * the Combat when this actor's turn comes round; PHB v4.24: "At your next Opportunity you must
   * finish it"); the GM may force it from the sheet for a table that rules otherwise.
   * @param {object} [options]
   * @param {boolean} [options.force=false]  Finish before the next Opportunity (the GM's call).
   */
  async finishPrepared(options = {}) {
    // One at a time (the review of 0.44.0): a Maneuver with no roll is used, counted and carded
    // before the preparation is settled, so a second Finish in that gap was a second use.
    if (FINISHING.has(this.uuid)) return null;
    FINISHING.add(this.uuid);
    try {
      return await this.#finishOnce(options);
    } finally {
      FINISHING.delete(this.uuid);
    }
  }

  async #finishOnce({ force = false } = {}) {
    const prep = this.system.actions?.preparing;
    if (!prep) {
      ui.notifications.warn(game.i18n.localize("STARWROUGHT.Prepared.nothing"));
      return null;
    }
    if (!prep.ready && !force && this.inEncounter) {
      ui.notifications.warn(game.i18n.format("STARWROUGHT.Prepared.notYet", { name: this.name, what: prep.label ?? "" }));
      return null;
    }
    // A PREPARED LEAP IS FINISHED BY ITS DRAG, NEVER FROM HERE (0.43.0, ruling 468; the review).
    // Asked of this actor, which holds the preparation, and not through the row: a row that is
    // gone, renamed, or another actor's (the base of an unlinked token) would have fallen through
    // to the plain "finished" card below and spent the reserve with no jump made.
    if (prep.movement) {
      return (typeof this.chooseMovement === "function") ? this.chooseMovement({ kind: prep.movement, prepared: true }) : null;
    }
    // The preparation is over: the reserve is spent and the condition comes off.
    const settle = () => this.settlePreparation();

    // A Maneuver Prepared from its own Item (0.23.0, ruling 234): the Item is used again, already
    // paid, and that is the roll or the card. It is used BEFORE the preparation is settled, so a
    // roll dialog that is closed loses nothing: the Maneuver is still Prepared and Finish can be
    // pressed again. (A Committed Strike and a Cast settle first, as they always have.) An Item
    // that is gone falls through to the plain "finished" card.
    if ((prep.kind === "maneuver") && prep.itemUuid) {
      let item = null;
      try { item = await fromUuid(prep.itemUuid); } catch { item = null; }
      if (item && (typeof item.use === "function")) {
        // One preparation has one request at a time (0.34.0; the review): while the request it
        // posted still waits on its target or on the roll, Finish posts no second one. A request
        // that was withdrawn, rolled or lost with its card lets Finish ask again.
        if (prep.request) {
          const { requestWaiting } = await import("../cards/check-request.mjs");
          if (requestWaiting(prep.request)) {
            ui.notifications.info(game.i18n.format("STARWROUGHT.CheckRequest.alreadyAsked", { what: prep.label ?? "" }));
            return null;
          }
        }
        // The preparation must still be standing when the die is thrown: with the roll dialog
        // open, an Abandon (the player's, a Wound's, the round's end) returns the reserve, and a
        // roll made after that would be a Maneuver done for the two actions already lost. A
        // second Finish while the dialog is open is refused by `use` itself (one use at a time).
        const done = await item.use({
          actor: this, prepared: true,
          // The version it was Prepared at (0.32.0): the row's `IF: COST(<n>)` lines read it.
          // `listed` when a Condition raised the price (0.37.0, ruling 380), else the cost.
          paid: Number.isInteger(prep.listed) ? prep.listed : (Number.isInteger(Number(prep.cost)) ? Number(prep.cost) : null),
          // What it was paid at, for the card's glyph when that is more than the version.
          charged: Number.isInteger(Number(prep.cost)) ? Number(prep.cost) : null,
          beforeRoll: () => this.system.actions?.preparing?.itemUuid === prep.itemUuid
        });
        if ((done === null) || (done === undefined)) return null;
        // The check waits on its target's pick of a Defense (0.34.0; Disarm at three actions is
        // "vs Evade or Guard"): a request went out, nothing has rolled, and the Maneuver is still
        // Prepared. The roll that answers the request settles it (`SwItem#resumeCheck`), and an
        // Abandon before then returns the reserve as it always does.
        // The request is tied to THIS preparation by its card's id, which the roll asks for
        // (`resumeCheck`): a card left over from an earlier preparation of the same Maneuver
        // finishes nothing. (An adversary's request to a player has settled the preparation
        // already, so there is nothing left to mark.)
        if (done.pending === true) {
          const standing = this.system.actions?.preparing;
          if (done.message?.id && standing && (standing.itemUuid === prep.itemUuid)) {
            await this.update({ "system.actions.preparing": { ...foundry.utils.deepClone(standing), request: done.message.id } }, { swAnnounced: true });
          }
          return done;
        }
        await settle();
        return done;
      }
    }
    await settle();

    if (prep.kind === "strike" && prep.weaponId) {
      const targetUuid = prep.targetUuid
        || (prep.targetTokenId ? (canvas.tokens?.get(prep.targetTokenId)?.document.uuid ?? "") : "");
      // The Strike declares against every target it was aimed at (0.26.0), as a Cast does.
      return this.rollAttack(prep.weaponId, {
        strike: SW.STRIKE_KINDS[prep.strike] ? prep.strike : "committed",
        prepared: true,
        targetUuid,
        targetUuids: Array.isArray(prep.targetUuids) ? prep.targetUuids : []
      });
    }
    if (prep.kind === "cast" && prep.talentId && (typeof this.castSpell === "function")) {
      // The Cast declares against every target it was aimed at (0.12.0); a target gone from the
      // scene falls back to the user's targets, else the Cast rolls at once with no defender.
      return this.castSpell(prep.talentId, {
        cast: SW.CAST_KINDS[prep.cast] ? prep.cast : SW.DEFAULT_CAST,
        prepared: true,
        targetUuid: prep.targetUuid || "",
        targetUuids: Array.isArray(prep.targetUuids) ? prep.targetUuids : []
      });
    }
    await ChatMessage.create({
      speaker: ChatMessage.getSpeaker({ actor: this }),
      content: `<div class="starwrought action-card"><h3>${game.i18n.localize("STARWROUGHT.Prepared.title")}</h3>
        <p>${game.i18n.format("STARWROUGHT.Prepared.finished", { name: this.name, what: prep.label ?? "" })}</p></div>`
    });
    return prep;
  }

  /**
   * Abandon a Prepared Maneuver: the actions already spent are lost, the reserved actions return.
   * @param {object} [options]
   * @param {"choice"|"wound"|"replaced"|"down"} [options.reason]  `down` (0.50.0): the creature
   *        died or Refused Death while Preparing. A Dying creature may be conscious since 0.50.0,
   *        so it may be Preparing when either happens, and nobody would be left to finish it.
   */
  async abandonPrepared({ reason = "choice" } = {}) {
    const actions = this.system.actions;
    const prep = actions?.preparing;
    if (!prep) return null;
    await this.update({
      "system.actions.value": (actions.value ?? 0) + (actions.reserved ?? 0),
      "system.actions.reserved": 0,
      "system.actions.preparing": null
    }, { swAnnounced: true });
    await this.setCondition("preparing", false);
    const key = reason === "wound" ? "STARWROUGHT.Wound.abandonsPrepared"
      : reason === "replaced" ? "STARWROUGHT.Prepared.abandonedReplaced"
      : reason === "down" ? "STARWROUGHT.Prepared.abandonedDown"
      : "STARWROUGHT.Prepared.abandoned";
    await ChatMessage.create({
      speaker: ChatMessage.getSpeaker({ actor: this }),
      content: `<div class="starwrought action-card"><h3>${game.i18n.localize("STARWROUGHT.Prepared.title")}</h3>
        <p>${game.i18n.format(key, { name: this.name, what: prep.label ?? "", returned: actions.reserved ?? 0, spent: Math.max(0, (prep.cost ?? SW.PREPARED_THRESHOLD) - (actions.reserved ?? 0)) })}
        <strong class="sw-actions-left">${this.actionsLeftLine()}</strong></p></div>`,
      whisper: this.announcesSpends ? [] : ChatMessage.getWhisperRecipients("GM").map(u => u.id)
    });
    return prep;
  }

  /**
   * Pass ⓿: decline this Opportunity. You may still use Reactions. When a full circuit passes in
   * which everyone Passes, the round ends; the Combat keeps that count. You cannot Pass while
   * Preparing (finish or abandon first), so that one is refused rather than announced: it is a
   * tracker control, not a thing that happens in the fiction.
   * @returns {Promise<boolean>} whether the Opportunity was passed
   */
  async pass({ item = null } = {}) {
    if (!this.inEncounter) {
      ui.notifications.warn(game.i18n.localize("STARWROUGHT.Notify.noCombatant"));
      return false;
    }
    if (!this.isTurn) {
      ui.notifications.warn(game.i18n.localize("STARWROUGHT.Actions.notYourOpportunity"));
      return false;
    }
    if (this.system.actions?.preparing) {
      ui.notifications.warn(game.i18n.format("STARWROUGHT.Prepared.cannotPass", { name: this.name }));
      return false;
    }
    // The fighter whose Opportunity is running, which after `isTurn` is this actor's: of two
    // unlinked tokens of one adversary, `this.combatant` is the first by id and need not be the
    // one whose turn it is, and the Combat then refused the Pass (the review of 0.44.0; the card
    // and, since this release, the count had already gone out).
    const combat = game.combat;
    const combatant = combat.combatant;
    const key = `${combat.id}:${combatant?.id ?? this.uuid}`;
    if (PASSING.has(key)) return false;
    PASSING.add(key);
    try {
      await ChatMessage.create({
        speaker: ChatMessage.getSpeaker({ actor: this }),
        content: `<div class="starwrought action-card sw-pass-card"><h3>⓿ ${game.i18n.localize("STARWROUGHT.Actions.pass")}</h3>
        <p>${game.i18n.format("STARWROUGHT.Actions.passText", { name: this.name, left: this.system.actions?.value ?? 0 })}</p></div>`
      });
      // Counted against the Pass row's `[LIMIT ...]`, if it carries one (0.44.0; ./limits.mjs):
      // here, so the row, the sheet's button and the tracker's all count, and before the turn
      // moves on, so the use is stamped in the Opportunity it was made in. Nothing is refused.
      // The row that was clicked is the row counted; a door that carries no row finds it by its
      // word (the review: a character's own row declaring `[RESOLVE pass]` would have taken the
      // count of the Basic Pass that was clicked).
      await this.countNative?.("pass", { item });
      // The Combat registers the Pass, keeps the streak, and advances the turn only if the round
      // did not just end on a full circuit of Passes.
      if (combat.pass) return await combat.pass(combatant);
      await combat.registerPass?.(combatant);
      await combat.nextTurn();
      return true;
    } finally {
      PASSING.delete(key);
    }
  }

  /**
   * End this Opportunity after a Maneuver, without Passing: play moves to the next combatant and
   * the round keeps going.
   * @returns {Promise<boolean>}
   */
  async endOpportunity() {
    if (!this.isTurn) {
      ui.notifications.warn(game.i18n.localize("STARWROUGHT.Actions.notYourOpportunity"));
      return false;
    }
    await game.combat.nextTurn();
    return true;
  }
};
