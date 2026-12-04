/**
 * SwActor: how often a Maneuver has been used (0.44.0; rulings 470 to 487).
 *
 * A Maneuver's row may say how often it can be used (`[LIMIT 1 round]`; rules/limit.mjs). This is
 * the one place a use is COUNTED and the one place a use past its limit is SAID. Nothing here
 * refuses anything (Mike, 2026-12-03: "don't refuse... just notify"): the use that calls this has
 * already happened.
 *
 * A USE IS COUNTED WHERE IT BECOMES FINAL (ruling 476): where its cost is paid, or, for a Prepared
 * Maneuver, where it is finished. The callers are the roads of `SwItem##useManeuver`
 * (documents/item.mjs), `pass()` (./actions.mjs) and the two card buttons that pay for a row
 * (documents/cards/reroll.mjs, documents/cards/position.mjs). A closed dialog, an abandoned
 * preparation and a card that is only shown count nothing.
 *
 * WHERE THE COUNT IS KEPT: on the actor that is in the fight, as a movement selection is
 * (./moving.mjs): an unlinked token is its own actor, and a record written on its base would show
 * on every sibling and could not be taken off through a token's delta.
 *
 * THE FIGHT is found by membership (`fightOf`, ./conditions.mjs), never by the Combat this client
 * views.
 */

import * as SW from "../../config.mjs";
import { fightOf } from "./conditions.mjs";
import { momentIn, writeRuleMarks } from "../../rules/scene.mjs";
import { alterationsOf } from "../../rules/engine.mjs";
import { USES_FLAG, rowLimitOf, recordsOf, usesKey, useRecord, limitStatus, limitCounts, limitWords } from "../../rules/limit.mjs";
import { cardHtml, postCard, tableFor } from "../../helpers/cards.mjs";

/** The one creature this user has targeted, as a limit counted for each target names it. */
function targetedNow() {
  const targets = [...(globalThis.game?.user?.targets ?? [])];
  return (targets.length === 1) ? (targets[0]?.document?.uuid ?? null) : null;
}

/** @param {typeof Actor} Base */
export const LimitsMixin = Base => class extends Base {
  /**
   * The actor a use is counted on: this one, unless it is the base of an unlinked token, in which
   * case the token of it that is fighting (the one whose Opportunity is running when there are
   * several). Null when that cannot be told (ruling 486): nothing is counted.
   * @param {Combat|null} fight
   * @returns {Actor|null}
   */
  #countedOn(fight) {
    if (this.isToken || (this.prototypeToken?.actorLink !== false)) return this;
    const mine = fight?.getCombatantsByActor?.(this) ?? [];
    if (!mine.length) return this;
    const now = fight.combatant?.id ?? null;
    const one = (mine.length === 1) ? mine[0] : (mine.find(c => c.id === now) ?? null);
    return one?.actor ?? null;
  }

  /**
   * The limit that stands for a row and where this actor stands against it, for a screen: the
   * Maneuvers tab (helpers/situation.mjs) and an offer that is withheld once a row is used up
   * (rules/kinds/subordinate.mjs). Null for a row with no limit.
   * @param {Item} item  An action Item.
   * @param {{target?: string|null}} [options]  The creature named, for a per-target limit.
   * @returns {{limit: object, n: number, used: number, spent: boolean, known: boolean, counted: boolean}|null}
   */
  limitStanding(item, { target = null } = {}) {
    try {
      if (!item || (item.type !== "action")) return null;
      const rules = item.system?.rules ?? [];
      if (!rowLimitOf(rules)) return null;
      const limit = rowLimitOf(rules, alterationsOf(this, item));
      const key = usesKey(item.name);
      if (!limit || !key) return null;
      const idle = { limit, n: limit.n, used: 0, spent: false, known: true, counted: false };
      // An adversary has no night's rest, so nothing ends a day for it (ruling 485).
      if ((limit.per === "day") && (this.type !== "character")) return idle;
      const fight = fightOf(this);
      const body = this.#countedOn(fight);
      if (!body) return idle;
      const status = limitStatus(limit, recordsOf(body.flags?.[SW.SYSTEM_ID], key), { combat: fight?.id ?? null }, { target });
      return { limit, ...status };
    } catch (error) {
      console.error(`STARWROUGHT | ${this.name}: the limit on ${item?.name ?? "a Maneuver"} could not be read`, error);
      return null;
    }
  }

  /**
   * Count one use of a Maneuver's row, and say so when the row was already used up. Never throws
   * into the use that called it, and never refuses it.
   * @param {Item} item  The action Item used.
   * @param {object} [options]
   * @param {string|null} [options.target]  The creature targeted (a token's uuid); read off this
   *        user's one target when not handed in.
   * @param {object|null} [options.moment]  The moment the Maneuver was USED, as a check request
   *        kept it, so a use that waited on its target is stamped from the use (ruling 400).
   * @returns {Promise<{limit: object, used: number, over: boolean}|null>}  Null when nothing was counted.
   */
  async countUse(item, { target = undefined, moment = null } = {}) {
    try {
      return await this.#count(item, { target, moment });
    } catch (error) {
      console.error(`STARWROUGHT | ${this.name}: a use of ${item?.name ?? "a Maneuver"} could not be counted`, error);
      return null;
    }
  }

  async #count(item, { target, moment }) {
    if (!item || (item.type !== "action")) return null;
    const rules = item.system?.rules ?? [];
    // A row with no limit is every row but a few: nothing is read further for it.
    if (!rowLimitOf(rules)) return null;
    const key = usesKey(item.name);
    if (!key) return null;
    const fight = fightOf(this);
    const body = this.#countedOn(fight);
    if (!body) return null;
    if (body !== this) return body.countUse(body.items.get(item.id) ?? item, { target, moment });

    const limit = rowLimitOf(rules, alterationsOf(this, item));
    if (!limit) return null;
    if ((limit.per === "day") && (this.type !== "character")) return null;
    const now = { combat: fight?.id ?? null };
    if (!limitCounts(limit, now)) return null;
    // Whoever uses a creature's Maneuver may write that creature; a card button pressed by
    // anyone else is refused before it gets here.
    if (!this.isOwner && !game.user.isGM) return null;

    const named = limit.target ? ((target === undefined) ? targetedNow() : (target || null)) : null;
    const before = limitStatus(limit, recordsOf(this.flags?.[SW.SYSTEM_ID], key), now, { target: named });
    const record = useRecord({
      per: limit.per, moment: momentIn(fight, moment), target: named,
      opened: fight?._stats?.modifiedTime ?? null
    });
    await this.update({ [`flags.${SW.SYSTEM_ID}.${USES_FLAG}.${key}.${foundry.utils.randomID()}`]: record }, { swAnnounced: true });
    // An ALTER of the limit that was on Skip, or came from a one-roll custom effect, is used up by
    // the use that counted (rules/limit.mjs, `rowLimitOf`).
    if (limit.marks?.length) await writeRuleMarks(this, limit.marks);

    const over = !!before?.known && before.spent;
    if (over) await this.#sayPastLimit(item, limit, before.used + 1, named);
    return { limit, used: (before?.used ?? 0) + 1, over };
  }

  /**
   * Count a use of a Maneuver the system runs itself, whose own method was reached by a door that
   * carries no row (the sheet's Pass button, the tracker's): the row is found by its word.
   * @param {string} word  A RESOLVE word.
   * @param {{item?: Item|null, target?: string|null, moment?: object|null}} [options]
   */
  async countNative(word, { item = null, target = undefined, moment = null } = {}) {
    try {
      if (!item) {
        const { findNative } = await import("../../helpers/content.mjs");
        item = await findNative(this, word, { anywhere: false });
      }
    } catch {
      item = null;
    }
    return item ? this.countUse(item, { target, moment }) : null;
  }

  /**
   * A use past its limit: a notice to whoever made it, and one small card for the table (the GM
   * alone for an adversary), as an unloaded weapon's Strike is said (./attack.mjs). The use has
   * already gone on.
   */
  async #sayPastLimit(item, limit, uses, named) {
    const esc = foundry.utils.escapeHTML;
    const maneuver = SW.plainName(item.name);
    const words = limitWords(limit);
    ui.notifications.warn(game.i18n.format("STARWROUGHT.Limit.pastNotice", { name: this.name, maneuver, limit: words }));
    let on = "";
    if (named) {
      try {
        on = fromUuidSync(named)?.name ?? "";
      } catch {
        on = "";
      }
    }
    const body = game.i18n.format(on ? "STARWROUGHT.Limit.pastTarget" : "STARWROUGHT.Limit.past", { name: this.name, maneuver, limit: words, uses, target: on });
    await postCard(this, cardHtml({
      root: "sw-overspend sw-past-limit",
      title: `<i class="fa-solid fa-triangle-exclamation"></i> ${esc(game.i18n.localize("STARWROUGHT.Limit.pastTitle"))}`,
      lines: [esc(body)]
    }), { whisper: tableFor(this), flags: { kind: "pastLimit" } });
  }

  /** A night's rest ends every count (rules/limit.mjs: `day`, and whatever a fight left behind). */
  async clearUses() {
    if (this.flags?.[SW.SYSTEM_ID]?.[USES_FLAG] === undefined) return;
    await this.update({ [`flags.${SW.SYSTEM_ID}.-=${USES_FLAG}`]: null }, { swAnnounced: true });
  }
};
