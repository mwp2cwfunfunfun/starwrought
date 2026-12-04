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
 *
 * AND SINCE 0.45.0 (rulings 489, 493, 497 to 502) THE ONE PLACE A USE A CONDITION FORBIDS IS SAID.
 * A Condition's `[EFFECT MUST: escape]` holds its creature to the Maneuvers it names, and Pass
 * (rules/cannot.mjs, `onlyManeuvers`). Mike, 2026-12-03: "Refuse moves, say the rest": a
 * forbidden drag is refused where it is dragged, and anything else GOES ON and is said, with a
 * notice to whoever did it and one "Not while Restrained" card for the table (the GM alone for
 * an adversary). Said ONCE, when the act is committed (ruling 497): inside `countUse` for every
 * row that is counted here, Talents and card buttons included; in `prepare()` (./actions.mjs) for
 * anything Prepared, and then not again at its Finish; and by `sayForbidden` at the doors that
 * are never counted (a Strike, a Cast, Recenter, Gain Control, Reload, Raise a Shield, the visor,
 * drawing and stowing). In an encounter and out of one. A closed dialog says nothing.
 */

import * as SW from "../../config.mjs";
import { fightOf } from "./conditions.mjs";
import { momentIn, writeRuleMarks } from "../../rules/scene.mjs";
import { alterationsOf } from "../../rules/engine.mjs";
import { USES_FLAG, rowLimitOf, recordsOf, usesKey, useRecord, limitStatus, limitCounts, limitWords } from "../../rules/limit.mjs";
import { cardHtml, postCard, tableFor } from "../../helpers/cards.mjs";
// 0.45.0: the only Maneuvers a Condition allows (a `MUST`), and the word a row is run by.
import { onlyManeuvers, mustAllows } from "../../rules/cannot.mjs";
import { onlyNames } from "../../rules/kinds/must.mjs";
import { nativeOf, carriesTrait } from "../../rules/cost.mjs";
// 0.47.0: an Effect that lasts `UNTIL: attack` ends with a Maneuver that carries the Attack trait.
import { endEventWindows } from "../../rules/effects-state.mjs";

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
   * @param {boolean} [options.quiet]  Do not say that the creature's Condition forbids this use
   *        (0.45.0): it was said already where the use was Prepared, or the row is the parent
   *        of a subordinate, whose own use is the one said.
   * @returns {Promise<{limit: object, used: number, over: boolean}|null>}  Null when nothing was counted.
   */
  async countUse(item, { target = undefined, moment = null, quiet = false } = {}) {
    try {
      return await this.#count(item, { target, moment, quiet });
    } catch (error) {
      console.error(`STARWROUGHT | ${this.name}: a use of ${item?.name ?? "a Maneuver"} could not be counted`, error);
      return null;
    }
  }

  async #count(item, { target, moment, quiet }) {
    if (!item) return null;
    // A MANEUVER WITH THE ATTACK TRAIT IS AN ATTACK (0.47.0; rulings 520 and 526), and this is
    // where its use becomes final: what lasts "UNTIL: attack" on this creature ends (Taking
    // Cover). First thing, whatever is counted and whoever is told: on the actor that was
    // used, and again on the body in the fight when the count is handed on to it below. With
    // no such window on the creature it does nothing, so a parent and its subordinate that
    // both carry the trait are one ending. A Strike and a Cast have doors of their own.
    if (carriesTrait(item.system?.traits, "attack")) {
      await endEventWindows(this, "attack").catch(error => console.error(`STARWROUGHT | ${this.name}: what ${item.name} ends could not be ended`, error));
    }
    const fight = fightOf(this);
    const body = this.#countedOn(fight);
    if (!body) return null;
    if (body !== this) return body.countUse(body.items.get(item.id) ?? item, { target, moment, quiet });
    // A USE THE CREATURE'S CONDITION FORBIDS IS SAID HERE (0.45.0), before anything is asked of
    // a limit: of every row that reaches this method, a Talent's and a card button's included,
    // on the body that is in the fight. The use has already gone on.
    if (!quiet) {
      try {
        await this.#sayOutside({ item });
      } catch (error) {
        console.error(`STARWROUGHT | ${this.name}: whether ${item?.name ?? "a Maneuver"} is forbidden could not be said`, error);
      }
    }
    if (item.type !== "action") return null;
    const rules = item.system?.rules ?? [];
    // A row with no limit is every row but a few: nothing is read further for it.
    if (!rowLimitOf(rules)) return null;
    const key = usesKey(item.name);
    if (!key) return null;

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

  /**
   * Say that this creature's Condition forbids what it has just done, if it does (0.45.0): the
   * door for an act that is never counted through `countUse` (a Strike, a Cast, Recenter, Gain
   * Control, Reload, Raise a Shield, the visor, drawing and stowing, anything Prepared). Never
   * throws into the act that called it, and never refuses it.
   * @param {object} [act]
   * @param {Item|null} [act.item]  The row used, when there is one.
   * @param {string} [act.word]     The word the system runs the act by ("strike", "cast", "recenter").
   * @param {string} [act.slug]     The slug of the act's plain name, when no row is in hand.
   * @param {string} [act.name]     What to call it on the card.
   * @returns {Promise<boolean>}  Was it said?
   */
  async sayForbidden({ item = null, word = "", slug = "", name = "" } = {}) {
    try {
      const body = this.#countedOn(fightOf(this));
      if (!body) return false;
      if (body !== this) return body.sayForbidden({ item: item ? (body.items.get(item.id) ?? item) : null, word, slug, name });
      return await this.#sayOutside({ item, word, slug, name });
    } catch (error) {
      console.error(`STARWROUGHT | ${this.name}: whether ${name || item?.name || word || "an act"} is forbidden could not be said`, error);
      return false;
    }
  }

  /**
   * The saying itself: nothing while no `MUST` holds the creature, or while the `MUST` allows
   * the act (its word or its name is one the line names; Pass always, ruling 493). Else a notice
   * to whoever did it and one card, as a use past its limit is said. The act has gone on.
   */
  async #sayOutside({ item = null, word = "", slug = "", name = "" } = {}) {
    const must = onlyManeuvers(this);
    if (!must) return false;
    const native = (item && (item.type === "action")) ? nativeOf(item, { actorType: this.type }) : null;
    const run = String(word || native?.word || "");
    const named = String(slug || (item ? SW.slugify(SW.plainName(item.name)) : ""));
    if (mustAllows(must, { word: run, slug: named })) return false;
    // Whoever does a creature's act may write that creature; anyone else is not the one to say it.
    if (!this.isOwner && !game.user.isGM) return false;
    const esc = foundry.utils.escapeHTML;
    const thing = String(name || (item ? SW.plainName(item.name) : "") || run);
    const condition = SW.conditionLabel(must.by);
    const only = onlyNames(must.only) || game.i18n.localize("STARWROUGHT.Forbidden.pass");
    const data = { name: this.name, condition, only, thing };
    ui.notifications.warn(game.i18n.format("STARWROUGHT.Forbidden.notice", data));
    await postCard(this, cardHtml({
      root: "sw-overspend sw-forbidden-use",
      title: `<i class="fa-solid fa-triangle-exclamation"></i> ${esc(game.i18n.format("STARWROUGHT.Forbidden.title", { condition }))}`,
      lines: [esc(game.i18n.format("STARWROUGHT.Forbidden.said", data))]
    }), { whisper: tableFor(this), flags: { kind: "forbiddenUse" } });
    return true;
  }

  /** A night's rest ends every count (rules/limit.mjs: `day`, and whatever a fight left behind). */
  async clearUses() {
    if (this.flags?.[SW.SYSTEM_ID]?.[USES_FLAG] === undefined) return;
    await this.update({ [`flags.${SW.SYSTEM_ID}.-=${USES_FLAG}`]: null }, { swAnnounced: true });
  }
};
