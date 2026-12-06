/**
 * Encounter Mode, as the Combat document runs it: the two documents (`SwCombatant`, `SwCombat`)
 * and the hooks that move the round.
 *
 * PHB v4.10 rewrote the turn. Every combatant receives six actions at the start of each round, and
 * unspent actions expire at its end. Initiative order is fixed and play cycles through it; each
 * time the order reaches you is an Opportunity: one Maneuver you can afford, or Pass. When a full
 * circuit goes by in which everyone Passes, the round ends. Reactions are paid from the same six,
 * at anyone's Opportunity, so there is no reaction slot to hand out.
 *
 * In Foundry a "turn" is an Opportunity. So the turn order wraps within the round instead of ending
 * it (see `nextTurn`), and the round ends when the pass streak, a flag on the Combat, reaches the
 * number of combatants who get an Opportunity. Only a GM may write a Combat flag, so each Pass is
 * stamped on the passing Combatant, whose owner may write that, and one elected client (the active
 * GM whenever there is one) does the counting as the turn moves on. Nothing here prevents anything:
 * the count is announced, the drop still lands, and a GM can always click Next Round.
 *
 * Initiative is unchanged in spirit: "whatever you were already doing", Awareness by default, and
 * adversaries carry a Threshold instead of rolling. There is no level term in v4.10.
 *
 * What left this file in 0.10.1, and where it went:
 *  - the cards the round posts (Recovery, Wind, Persistent Damage, a Prepared Maneuver) and their
 *    buttons: `documents/cards/round.mjs`;
 *  - the card builder, the whisper lists and the `data-sw-combat` button binding every system card
 *    shares: `helpers/cards.mjs`;
 *  - the election (`isElected`, `responsibleFor`): `helpers/authority.mjs`; the safe settings read
 *    (`setting`): `helpers/settings.mjs`;
 *  - the tracker's readout and Pass button: `apps/combat-tracker.mjs`.
 * This file reads the first three and is read by the fourth.
 */

import * as SW from "../config.mjs";
import { SwCheck } from "../dice/check.mjs";
import { isElected, responsibleFor } from "../helpers/authority.mjs";
import { settleGivenResults, settleLoneStep, endManeuverMoves, timedLines, postTimedLines, sayLine } from "../rules/effects-state.mjs";
// What an adversary's Conditions put on its Initiative (0.33.0).
import { conditionModifiers } from "../rules/engine.mjs";
import { setting } from "../helpers/settings.mjs";
// AWARENESS (0.48.0): a creature this user does not know to be there has no tracker row.
import { knownToClient } from "../helpers/awareness.mjs";
import { registerCardButtons } from "../helpers/cards.mjs";
import {
  registerRoundCards, postRecoveryReminder, postWindReminder, postPersistentReminder, postPreparedCard,
  announcePassWhilePreparing, persistentDamageOf, endureThresholdOf
} from "./cards/round.mjs";
import { registerOpportunityCards } from "./cards/opportunity.mjs";
// 0.41.0: the Constellation an Exploration Activity offers for Initiative, chosen at the roll.
import { bestOption } from "../rules/activity.mjs";
import { pickInitiative } from "../apps/initiative-picker.mjs";

/** The Combat flag holding how many Passes in a row the table has made this round. */
const FLAG_STREAK = "passStreak";
/** Combatant flags: the Opportunity ({round, turn}) at which this combatant Passed, or spent actions. */
const MARK_PASSED = "passed";
const MARK_ACTED = "acted";

/**
 * Pass streaks kept in memory, by combat id, for a table with no GM connected. A player cannot
 * write a Combat flag, so the elected player client counts here instead and the count is its own.
 */
const localStreaks = new Map();

/* -------------------------------------------- */
/*  Combatant: initiative                       */
/* -------------------------------------------- */

/**
 * An adversary's Initiative (0.33.0; rulings 324 and 335): the number the GM typed, with what the
 * Conditions the creature has put on an Awareness Initiative (Frightened's and Fatigued's -N). Its
 * own Talents stay unread; `conditionModifiers` answers for the Conditions alone.
 * @param {Actor} actor  An adversary.
 * @returns {number}
 */
function npcInitiative(actor) {
  const typed = Number(actor.system.thresholds?.initiative ?? 10) || 0;
  // Read as a character's default Initiative is (the review of 0.33.0): an Awareness roll, so the
  // lines that reach Awareness (Frightened's and Fatigued's -N to all four Defenses) and the lines
  // written for Initiative itself. A character's Awareness Initiative takes no CHECK line either.
  const slug = SW.DEFENSES.awareness.slug;
  const lines = [
    ...conditionModifiers(actor, { kind: "defense", slug, item: null, staticOnly: true }),
    ...conditionModifiers(actor, { kind: "initiative", slug, item: null, momentOnly: true })
  ];
  return typed + (lines.length ? SW.resolveModifiers(lines).total : 0);
}

export class SwCombatant extends Combatant {
  /**
   * @inheritdoc
   * AWARENESS (0.48.0; ruling 535; Mike: "undetected (PC doesn't see token and also doesn't see
   * actor on combat tracker)"): a creature that is Undetected to every creature this user sees
   * through is not listed. A Hidden one is: its player knows it is there. The GM and the
   * creature's own owner always see the row (`knownToClient` answers for both).
   */
  get visible() {
    if (!super.visible) return false;
    if (this.isOwner) return true;
    const token = this.token;
    return token ? knownToClient(token) : true;
  }

  /**
   * @inheritdoc
   * PHB v4.10: Initiative is Attribute Bonus + Proficiency Bonus + bonuses, with the helm penalty
   * (Closed helm -2, Open helm -1). Level never touches the die. The data model folds every term of
   * the default Constellation into `system.initiative.mod`; rolling with what you were actually
   * doing rolls that Constellation's two terms instead. Since 0.7.2 the typed modifiers the Party
   * Sheet's Begin the encounter wrote onto this Combatant (a Scout's +1 Situation for every other
   * member present, ruling 105) go on top, collapsed per type as every check is: two Scouts leave
   * two entries of one type, of which one applies. This is the tracker's die, and it asks the check
   * engine for the very total the dialog of `rollInitiativeWithCheck` would show (`previewTotal`
   * with the same Constellation and the same modifiers), so the two can never disagree: through
   * 0.7.1 this swapped the two Constellation terms by hand on `system.initiative.mod` and carried
   * the sheet's Awareness adjustment along into a Stealth roll, which the dialog did not.
   */
  _getInitiativeFormula() {
    const actor = this.actor;
    if (!actor) return "1d20";
    // An adversary's Initiative is the number the GM typed, with what the Conditions it has put on
    // an Initiative (0.33.0, ruling 335: a Frightened 2 Bandit's is 2 lower).
    if (actor.type === "npc") return String(npcInitiative(actor));

    const mod = SwCheck.previewTotal(actor, {
      kind: "initiative",
      slug: this.initiativeConstellation,
      modifiers: this.initiativeModifiers.map(m => ({ ...m })),
      // This total IS the roll, and nothing is written after it: a result pending on the
      // character (0.22.0, an ally's Aid) is left where it is, since the tracker's die could
      // carry it and never use it up. Roll Initiative from the sheet to use one.
      leavePending: true
    });
    return `1d20 ${mod < 0 ? "-" : "+"} ${Math.abs(mod)}`;
  }

  /**
   * Which Constellation this combatant is rolling Initiative with: the `initiativeConstellation`
   * flag (the tracker's "roll with", or since 0.7.2 the Activity's Constellation that Begin the
   * encounter wrote, ruling 105), else the actor's default, else Awareness. The data's token for
   * "the member's own pick" (SW.ACTIVITY_CHOICE, Investigate's row) is resolved before the flag is
   * written; a flag that still carries it reads the character's pick here, Awareness when there is
   * none, so no reader ever asks the proficiency of a word.
   */
  get initiativeConstellation() {
    const flagged = this.getFlag(SW.SYSTEM_ID, "initiativeConstellation");
    const actor = this.actor;
    const known = slug => this.#knows(slug);
    if (flagged === SW.ACTIVITY_CHOICE) {
      const pick = actor?.system.exploration?.constellation;
      return known(pick) ? pick : SW.DEFENSES.awareness.slug;
    }
    if (flagged) return known(flagged) ? flagged : SW.DEFENSES.awareness.slug;
    // 0.41.0 (ruling 430): nothing is fixed. Where the member's Activity offers a Constellation
    // the answer is the higher total, the Activity's on a tie, until one is picked or rolled and
    // written above; so the tracker's own die, which asks nobody, rolls the better of the two.
    const choices = this.initiativeChoices();
    if (choices.length > 1) return bestOption(choices).slug;
    return actor?.system.initiative?.slug || SW.DEFENSES.awareness.slug;
  }

  /**
   * A slug nobody can name (a Lore deleted since it was chosen, a Constellation renamed) is not
   * rolled under a made-up name at Might +0: it reads as Awareness, as a blank pick does.
   */
  #knows(slug) {
    const actor = this.actor;
    return !!slug && (!!actor?.system?.constellations?.[slug] || !!SW.constellations[slug]
      || Object.values(SW.DEFENSES).some(d => d.slug === slug));
  }

  /**
   * The Constellations this combatant may roll Initiative with (0.41.0; rulings 430, 434): the
   * usual one first (the actor's default, Awareness), then what the member's Exploration Activity
   * OFFERS, as the Party Sheet's Begin the encounter wrote it on the `initiativeOptions` flag
   * (`[INIT OPTION Endure]` on Hustle's row). One entry, the usual, when nothing is offered, and
   * always for an adversary, whose Initiative is a number the GM typed.
   * @type {Array<{slug: string, offered: boolean}>}
   */
  get initiativeOptions() {
    const actor = this.actor;
    const awareness = SW.DEFENSES.awareness.slug;
    const own = actor?.system.initiative?.slug;
    const options = [{ slug: this.#knows(own) ? own : awareness, offered: false }];
    if (!actor || (actor.type === "npc")) return options;
    const raw = this.getFlag(SW.SYSTEM_ID, "initiativeOptions");
    for (const entry of Array.isArray(raw) ? raw : []) {
      const slug = String(entry ?? "").trim();
      if (!this.#knows(slug) || options.some(o => o.slug === slug)) continue;
      options.push({ slug, offered: true });
    }
    return options;
  }

  /**
   * The options with what each would roll now: its name, and the total the check engine would
   * open the Initiative roll with (`previewTotal`, the Combatant's modifiers counted, a result
   * pending on the character left where it is). What the window of `rollInitiativeWithCheck`
   * lists, and what `initiativeConstellation` picks the higher of.
   * @param {Array|null} [modifiers]  The typed modifiers to count; null reads the flag.
   * @param {object} [options]
   * @param {boolean} [options.pending]  Count a result pending on the character (an ally's Aid),
   *   as the roll through the check engine will. The tracker's own die does not (it could carry
   *   one and never use it up), so the default leaves it, as `_getInitiativeFormula` does.
   * @returns {Array<{slug: string, name: string, offered: boolean, total: number}>}
   */
  initiativeChoices(modifiers = null, { pending = false } = {}) {
    const actor = this.actor;
    const options = this.initiativeOptions;
    if (!actor || (options.length < 2)) return options.map(o => ({ ...o, name: this.#nameOf(o.slug), total: 0 }));
    const counted = modifiers ?? this.initiativeModifiers;
    return options.map(o => ({
      ...o,
      name: this.#nameOf(o.slug),
      total: SwCheck.previewTotal(actor, {
        kind: "initiative", slug: o.slug, modifiers: counted.map(m => ({ ...m })), ...(pending ? {} : { leavePending: true })
      })
    }));
  }

  /** A Constellation's printed name: a Defense's own label, else the character's or the registry's. */
  #nameOf(slug) {
    const def = Object.values(SW.DEFENSES).find(d => d.slug === slug);
    if (def) return game.i18n.localize(def.label);
    return (this.actor?.system?.constellations?.[slug] ?? SW.getConstellation(slug))?.name ?? slug;
  }

  /**
   * The typed modifiers this combatant's Initiative carries beyond its Constellation, as the Party
   * Sheet's Begin the encounter wrote them (0.7.2, ruling 105): `[{ label, value, type }]`, one
   * entry per Scout among the OTHER members ("Scout (Hrolda)", +1 Situation), or [] when nothing
   * was written. An entry with no number is dropped rather than rolled. The entries are the flag's
   * own objects, so a caller that hands them to the check engine copies them first.
   * @type {Array<{label: string, value: number, type?: string}>}
   */
  get initiativeModifiers() {
    const raw = this.getFlag(SW.SYSTEM_ID, "initiativeModifiers");
    if (!Array.isArray(raw)) return [];
    return raw.filter(m => m && Number.isNumeric(m.value));
  }

  /**
   * A CLEARED INITIATIVE REOPENS THE CHOICE (the review of 0.41.0). The Constellation written on a
   * Combatant is what was last rolled. When the roll is cleared (the tracker's Clear Initiative,
   * `update({ initiative: null })`) and the member's Activity offers a Constellation, that record
   * goes with it in the same update: left behind, the tracker's die would roll the recorded one
   * and not the higher, and the road tab would say "rolls Endure" as a fact. A change that names
   * a Constellation of its own is left as written. `SwCombat#resetAll` does the same for Reset
   * Initiative, which replaces the Combatants whole and never comes through here.
   */
  async _preUpdate(changes, options, user) {
    const allowed = await super._preUpdate(changes, options, user);
    if (allowed === false) return false;
    const key = `flags.${SW.SYSTEM_ID}.initiativeConstellation`;
    if (Object.hasOwn(changes ?? {}, "initiative") && (changes.initiative === null)
      && !foundry.utils.hasProperty(changes, key)
      && this.getFlag(SW.SYSTEM_ID, "initiativeConstellation")
      && (this.initiativeOptions.length > 1)) {
      foundry.utils.setProperty(changes, key, "");
    }
    return allowed;
  }
}

/* -------------------------------------------- */
/*  Combat                                      */
/* -------------------------------------------- */

export class SwCombat extends Combat {
  /**
   * Reset Initiative clears every roll, and with it the Constellation each member last rolled
   * where their Activity offers one, so the choice is open again (the review of 0.41.0; see
   * `SwCombatant#_preUpdate`). Core's reset sends the Combatants whole, so the record is cleared
   * on the source first and travels with that one update.
   * @inheritdoc
   */
  async resetAll(options = {}) {
    for (const combatant of this.combatants) {
      if (combatant.getFlag(SW.SYSTEM_ID, "initiativeConstellation") && (combatant.initiativeOptions.length > 1)) {
        combatant.updateSource({ [`flags.${SW.SYSTEM_ID}.initiativeConstellation`]: "" });
      }
    }
    return super.resetAll(options);
  }

  /**
   * Roll initiative, letting a player nominate the Constellation that matches what they were
   * actually doing when the world sped up.
   * @param {string[]} ids
   * @param {object} [options]
   * @param {string} [options.constellation]  Force a Constellation for every combatant rolled.
   */
  async rollInitiative(ids, options = {}) {
    ids = (typeof ids === "string") ? [ids] : Array.from(ids ?? []);
    if (options.constellation) {
      const updates = ids.map(id => ({
        _id: id,
        [`flags.${SW.SYSTEM_ID}.initiativeConstellation`]: options.constellation
      }));
      await this.updateEmbeddedDocuments("Combatant", updates);
    } else {
      // 0.41.0 (ruling 430): the tracker's die, one row's or Roll All's, opens no window, so a
      // member whose Activity offers a Constellation rolls the higher total. That choice is
      // written before the die is thrown, so what was rolled is on record, and so two clients
      // that read the totals a moment apart cannot name different Constellations for one roll.
      const stamps = [];
      for (const id of ids) {
        const combatant = this.combatants.get(id);
        if (!combatant?.actor || (combatant.actor.type === "npc") || !combatant.isOwner) continue;
        if (combatant.getFlag(SW.SYSTEM_ID, "initiativeConstellation")) continue;
        if (combatant.initiativeOptions.length < 2) continue;
        stamps.push({ _id: id, [`flags.${SW.SYSTEM_ID}.initiativeConstellation`]: combatant.initiativeConstellation });
      }
      if (stamps.length) await this.updateEmbeddedDocuments("Combatant", stamps);
    }
    return super.rollInitiative(ids, options);
  }

  /**
   * Roll Initiative for one combatant through the normal check pipeline, so the card shows the
   * Constellation, the modifiers, and any situational bonus.
   *
   * Since 0.7.2 both arguments default to what the Combatant carries (ruling 105; party-sheet-plan.md,
   * risk 10): the Constellation its `initiativeConstellation` flag names (the Activity's, written by
   * the Party Sheet's Begin the encounter; else the actor's default, Awareness) and the typed
   * modifiers its `initiativeModifiers` flag holds (a Scout's +1 Situation). A caller that names a
   * Constellation overrides the flag, as the tracker's "roll with" always has; one that passes
   * `modifiers` replaces the flag's list rather than adding to it. The card's subtitle names the
   * Constellation rolled, and the die is the one `_getInitiativeFormula` would throw.
   * @param {string} combatantId
   * @param {string|null} [slug]              The Constellation to roll with; null reads the flag.
   * @param {object} [options]
   * @param {Array|null} [options.modifiers]  Typed modifiers for the die; null reads the flag.
   */
  async rollInitiativeWithCheck(combatantId, slug = null, { modifiers = null, dialog = true } = {}) {
    const combatant = this.combatants.get(combatantId);
    const actor = combatant?.actor;
    if (!actor) return null;

    if (actor.type === "npc") {
      const value = npcInitiative(actor);
      await this.setInitiative(combatantId, value);
      return value;
    }

    modifiers ??= combatant.initiativeModifiers;
    // THE CHOICE (0.41.0; ruling 430; Mike: "it gives them an option to roll initiative with
    // Endure"). A caller that names no Constellation is asked which, whenever the member's
    // Activity offers one beside their usual: a short window, each with its total, the higher
    // first; closing it rolls nothing. It is asked on every such roll, a reroll too, since the
    // flag below only records what was last rolled. With no window (Shift) the higher is taken.
    if (slug === null) {
      // The totals as this roll will open on, a result pending on the character counted.
      const choices = combatant.initiativeChoices(modifiers, { pending: true });
      if (choices.length > 1) {
        slug = dialog ? await pickInitiative(actor, choices) : bestOption(choices).slug;
        if (!slug) return null;
      } else {
        slug = combatant.initiativeConstellation;
      }
    }
    const meta = actor.system.constellations?.[slug] ?? SW.getConstellation(slug);
    const result = await SwCheck.roll({
      actor,
      kind: "initiative",
      slug,
      label: game.i18n.localize("STARWROUGHT.Roll.initiative"),
      subtitle: meta.name,
      dialog,
      // Copies: the flag's own objects are the Combatant's data, and the check engine's dialog
      // marks what it applies.
      modifiers: modifiers.map(m => ({ ...m }))
    });
    if (!result) return null;
    await combatant.setFlag(SW.SYSTEM_ID, "initiativeConstellation", slug);
    await this.setInitiative(combatantId, result.total);
    return result.total;
  }

  /* -------------------------------------------- */
  /*  Opportunities                               */
  /* -------------------------------------------- */

  /** How many Passes in a row the table has made this round. */
  get passStreak() {
    if (game.users.activeGM) return Number(this.getFlag(SW.SYSTEM_ID, FLAG_STREAK)) || 0;
    return localStreaks.get(this.id) ?? 0;
  }

  /**
   * The combatants who get an Opportunity this circuit: everyone in the order who can take one
   * (`canTakeOpportunity`). This is the count a full circuit of Passes has to reach, and it shrinks
   * as fighters spend their last action (0.19.0): the round ends when everyone who could still
   * act has Passed in a row, or when nobody can act at all.
   * @type {Combatant[]}
   */
  get opportunityHolders() {
    return this.turns.filter(c => this.canTakeOpportunity(c));
  }

  /**
   * Can this combatant take the Opportunity the order offers it? Not the defeated, when the tracker
   * is set to skip them; not a party, which cannot act at all (0.7.0, risk 1); and, since 0.19.0
   * (Mike, playtest: "an actor with 0 actions remaining should automatically be skipped"), not a
   * fighter with no free action and nothing reserved, who can afford no Maneuver: PHB v4.24,
   * "When nobody has any actions left ... the round ends." A Preparing fighter keeps its Opportunity
   * whatever its free count, because the book makes it Finish or Abandon there ("At your next
   * Opportunity you must finish it ... or abandon it"). The one cost, recorded in the changelog: a
   * fighter at 0 loses the chance to Drop Prone ⓿ or Release ⓿ on its own Opportunity; the GM's
   * Previous Turn gives it back.
   * @param {Combatant} combatant
   * @returns {boolean}
   */
  canTakeOpportunity(combatant) {
    if (!combatant) return false;
    if (this.settings.skipDefeated && combatant.isDefeated) return false;
    const actor = combatant.actor;
    if (!actor?.system) return true;
    if (actor.type === SW.PARTY_TYPE) return false;
    const actions = actor.system.actions;
    if (!actions || actions.preparing) return true;
    return ((Number(actions.value) || 0) > 0) || ((Number(actions.reserved) || 0) > 0);
  }

  /**
   * Why this combatant is passed over, for the tracker's tooltip: "defeated", "party", "spent"
   * (no action left and nothing reserved), or null when it takes its Opportunity.
   * @param {Combatant} combatant
   * @returns {"defeated"|"party"|"spent"|null}
   */
  skipReason(combatant) {
    if (!combatant || this.canTakeOpportunity(combatant)) return null;
    if (this.settings.skipDefeated && combatant.isDefeated) return "defeated";
    if (combatant.actor?.type === SW.PARTY_TYPE) return "party";
    return "spent";
  }

  /**
   * @inheritdoc
   * PHB v4.10: "Initiative order is fixed for the encounter, and play cycles through it repeatedly."
   * The order wraps to its first combatant within the same round; only a full circuit of Passes (or
   * the GM's own Next Round) begins a new one. Core's version starts a new round at the end of the
   * order, which would hand out six fresh actions every circuit.
   */
  async nextTurn() {
    if (this.round === 0) return this.nextRound();
    const n = this.turns.length;
    if (!n) return this.nextRound();

    const turn = this.turn ?? -1;
    let next = null;
    for (let i = 1; i <= n; i++) {
      const index = (turn + i) % n;
      // The defeated, a party, and since 0.19.0 a fighter with no action left and nothing reserved
      // are passed over (`canTakeOpportunity`); the tracker dims their rows and says why.
      if (!this.canTakeOpportunity(this.turns[index])) continue;
      next = index;
      break;
    }
    // Nobody left who can act: "When nobody has any actions left ... the round ends" (PHB v4.24).
    if (next === null) return this.nextRound();
    // One combatant alone cycles to itself. Its Pass already ended the round in registerPass; any
    // other Next Turn is simply its next Opportunity in the same round, so the round does not move
    // and no fresh six are handed out. No update is written, so the Opportunity's housekeeping (a
    // raised shield coming down, a Prepared card) runs here on this client; ending the round for a
    // lone holder is an explicit Pass or the GM's Next Round.
    if (next === turn) {
      if (this.combatant) {
        // No other client hears this step, so the windows of pending results are settled from
        // here (0.22.0): one Opportunity of the lone holder's ended and its next began, on this
        // client for the Actors it is responsible for and, told over the socket, on every other.
        await settleLoneStep(this, this.combatant.id);
        // On this client when it is the one responsible for the fighter; every other client was
        // told of the step just now, and the responsible one begins it there.
        await beginOpportunity(this, this.combatant);
        Hooks.callAll("starwrought.loneStep", this, this.combatant, { local: true });
      }
      return this;
    }

    const delta = Math.max(0, this.getTimeDelta(this.round, this.turn, this.round, next));
    const updateData = { round: this.round, turn: next };
    const updateOptions = { direction: 1, worldTime: { delta } };
    Hooks.callAll("combatTurn", this, updateData, updateOptions);
    await this.update(updateData, updateOptions);
    return this;
  }

  /* -------------------------------------------- */

  /**
   * Pass ⓿: decline the Opportunity (PHB v4.10). The Pass is stamped on the Combatant, the pass
   * streak grows by one, and when it reaches the number of combatants who get an Opportunity the
   * round ends: `nextRound()` is called here and the streak resets with the new round.
   *
   * The streak lives on the Combat and is written by the elected client as the turn moves on, so
   * the count read here may be a beat behind; whichever client finds the circuit complete first
   * ends the round, and the other sees the round change and does nothing more.
   *
   * "You cannot Pass while Preparing." Announced, never prevented, like everything else.
   * @param {Combatant|Actor|string} combatant
   * @returns {Promise<boolean>}  True when this Pass ended the round. A caller that advances the
   *   turn itself must skip that when this is true; `pass()` does both in the right order.
   */
  async registerPass(combatant) {
    combatant = this.resolveCombatant(combatant);
    if (!combatant) return false;
    if (!this.started || (this.combatant?.id !== combatant.id)) {
      ui.notifications.warn(game.i18n.format("STARWROUGHT.Combat.notOpportunity", { name: combatant.name }));
      return false;
    }
    const actor = combatant.actor;
    if (actor?.system?.actions?.preparing) await announcePassWhilePreparing(actor);

    await mark(combatant, MARK_PASSED, this);
    const needed = this.opportunityHolders.length;
    if (needed && ((this.passStreak + 1) >= needed)) {
      await this.nextRound();
      return true;
    }
    return false;
  }

  /**
   * A Maneuver that spends actions at the actor's own Opportunity breaks the circuit of Passes
   * (PHB v4.10: the round ends only when everyone Passes in a row). A Reaction between
   * Opportunities is not at the actor's own Opportunity, so it does not count, which is why the
   * combatant is checked against the current turn here rather than trusted.
   * @param {Combatant|Actor|string} combatant
   * @returns {Promise<boolean>}  True when the streak was reset.
   */
  async registerAction(combatant) {
    combatant = this.resolveCombatant(combatant);
    if (!combatant || !this.started || (this.combatant?.id !== combatant.id)) return false;
    await mark(combatant, MARK_ACTED, this);
    // The elected client settles the streak when the turn moves on; a GM can also drop it now so
    // the tracker reads right at once.
    if (game.user.isGM && this.passStreak) await this.setPassStreak(0);
    return true;
  }

  /**
   * The whole Pass Maneuver from the Combat's side: stamp it, end the round if the circuit is
   * complete, otherwise move to the next Opportunity. `SwActor#pass()` should call this.
   * @param {Combatant|Actor|string} combatant
   * @returns {Promise<boolean>}  True when the Pass ended the round.
   */
  async pass(combatant) {
    combatant = this.resolveCombatant(combatant);
    if (!combatant || !this.started || (this.combatant?.id !== combatant.id)) {
      ui.notifications.warn(game.i18n.format("STARWROUGHT.Combat.notOpportunity", { name: combatant?.name ?? "?" }));
      return false;
    }
    const ended = await this.registerPass(combatant);
    if (!ended) await this.nextTurn();
    return ended;
  }

  /**
   * Write the streak. A GM writes the Combat flag; a player-run table keeps it in memory.
   * @param {number} value
   */
  async setPassStreak(value) {
    value = Math.max(0, Number(value) || 0);
    if (game.user.isGM) {
      if ((Number(this.getFlag(SW.SYSTEM_ID, FLAG_STREAK)) || 0) !== value) {
        await this.setFlag(SW.SYSTEM_ID, FLAG_STREAK, value);
      }
      return;
    }
    localStreaks.set(this.id, value);
    if (this.isView) ui.combat?.render();
  }

  /**
   * A Combatant from whatever the caller has in hand: the Combatant, its Actor (a token's synthetic
   * Actor included), or an id.
   * @param {Combatant|Actor|string} ref
   * @returns {Combatant|null}
   */
  resolveCombatant(ref) {
    if (!ref) return null;
    if (ref instanceof Combatant) return ref.combat === this ? ref : (this.combatants.get(ref.id) ?? null);
    if (typeof ref === "string") return this.combatants.get(ref) ?? null;
    if (ref instanceof Actor) return this.getCombatantsByActor(ref)[0] ?? null;
    return null;
  }
}

/* -------------------------------------------- */
/*  Hooks                                       */
/* -------------------------------------------- */

let registered = false;

/**
 * Register the hooks that run the round: the pass streak, the six actions, Recovery at the start of
 * a round, Wind and Persistent Damage at its end, a Prepared Maneuver at its owner's Opportunity,
 * the tracker's Pass button and actions readout, and the buttons on the cards all of that posts.
 * The buttons on those cards are bound by `registerCardButtons` (helpers/cards.mjs) and handled by
 * `registerRoundCards` (documents/cards/round.mjs); the tracker's readout is registered by
 * `starwrought.mjs` itself (`registerTrackerReadout` in apps/combat-tracker.mjs), since that module
 * imports `SwCombat` from here and a registration from here would close a circle.
 * Idempotent: `movement.mjs` calls it from `registerMovementTracking`, and `starwrought.mjs` may too.
 */
export function registerCombatTracking() {
  if (registered) return;
  registered = true;

  // The turn change's own server stamp, noted the moment it lands (0.43.0): `combatTurnChange`
  // comes later on the active GM's client, which awaits core's turn events first. Every other
  // client hears `combatTurnChange` first and reads the Combat's own stamp (`turnStampOf`).
  Hooks.on("updateCombat", noteTurnStamp);
  Hooks.on("combatTurnChange", onTurnChange);
  // A lone fighter's step, heard from another client (rules/effects-state.mjs, `onStepSocket`):
  // the Opportunity begins HERE when this client is the one responsible for the fighter (the
  // review of 0.43.0). Through 0.42.0 it began only on the client that stepped, which with a GM
  // connected is not the one that may: a player's lone fighter kept its raised shield, and its
  // Prepared Maneuver was never made ready, so a Prepared Leap could not be jumped at all.
  Hooks.on("starwrought.loneStep", (combat, combatant, info) => {
    // The client that stepped has begun it already, where it may (`nextTurn`).
    if ((info?.local === true) || !(combat instanceof SwCombat) || !combat.started || !combatant) return;
    beginOpportunity(combat, combatant).catch(err => console.error("STARWROUGHT | a lone fighter's Opportunity could not be begun", err));
  });
  Hooks.on("deleteCombat", onCombatEnds);
  registerCardButtons();
  registerRoundCards();
  // The out-of-turn request's Approve and Refuse (0.19.0; documents/cards/opportunity.mjs).
  registerOpportunityCards();
}

/* -------------------------------------------- */

/**
 * The turn moved. Every client hears this; the elected client counts, and each actor's responsible
 * client (the GM, or its first active owner when no GM is connected) writes to that actor.
 *
 * Three shapes: a new round (end the old one, start the new, then the first Opportunity), a rewind
 * (forget the streak, touch nothing else), or a step forward within the round (settle the
 * Opportunity that ended, then begin the one that starts).
 */
async function onTurnChange(combat, previous, current) {
  if (!(combat instanceof SwCombat) || !combat.started) return;
  // Whose Opportunity ended and whose begins, read before the first await: core hands this hook
  // its own `previous` and `current` records and writes over them on the next turn change.
  const endedId = previous.combatantId ?? null;
  const beganId = current.combatantId ?? null;
  // When this change happened, by the server's stamp (0.43.0): a window opened since is not
  // counted by the Opportunity that was already running (rules/given.mjs, `settle`).
  const beganAt = turnStampOf(combat, current);
  const endedAt = { round: previous.round ?? 0, turn: previous.turn ?? null };
  const beganRound = current.round ?? 0;
  const roundDelta = beganRound - endedAt.round;
  const forward = (roundDelta === 0) ? movedForward(combat, previous, current) : (roundDelta > 0);
  // 0.39.0 (ruling 396): what the clock changes at this turn change is said in chat, one card for
  // each creature. Every sweep below puts its lines here, and they are posted on the way out,
  // whichever way that is.
  const sink = timedLines();
  try {
    // 0.24.0: a Move made as part of a Maneuver ends with the Opportunity its Maneuver was used in
    // (rules/effects-state.mjs). Whatever the change was (a step, a new round, a rewind), every
    // record that is not of the Opportunity now running is taken off its holder.
    await endManeuverMoves(combat, { current: beganId, round: beganRound });
    if (roundDelta < 0) {
      if (isElected()) await combat.setPassStreak(0);
      return;
    }
    if (roundDelta > 0) {
      // The step a circuit of Passes took on its way to this round was nobody's Opportunity
      // (below), so nothing ended with it.
      const stepped = roundEndSteps.get(combat.id);
      roundEndSteps.delete(combat.id);
      const real = !(stepped && (stepped.combatantId === endedId) && (stepped.round === endedAt.round) && (stepped.turn === endedAt.turn));
      if (endedId && real) await settleGivenResults(combat, { ended: endedId, round: endedAt.round }, { sink });
      if (endedAt.round > 0) await endRound(combat, endedAt.round, sink);
      await startRound(combat, endedAt.round + roundDelta);
    } else {
      if (!forward) return;
      // 0.22.0: a pending result's window may close as an Opportunity ends (rules/effects-state.mjs).
      if (endedId) await settleGivenResults(combat, { ended: endedId, round: endedAt.round }, { sink });
      if (endedId && (endedId !== beganId) && isElected()) {
        const ended = await settleOpportunity(combat, { ...endedAt, combatantId: endedId });
        // nextRound() is on its way; the turn change it causes does the rest. The combatant the
        // turn stepped to on the way never had this Opportunity: remember the step, so the round
        // change does not read it as one that ended.
        if (ended) {
          roundEndSteps.set(combat.id, { combatantId: beganId, round: current.round ?? 0, turn: current.turn ?? null });
          return;
        }
      }
    }
    const combatant = combat.combatants.get(beganId);
    if (combatant) {
      // ... and may count, or close, as one begins.
      // The round rides along (0.39.0): a duration in rounds is over when its anchor begins its
      // first Opportunity of a later round (rules/clock.mjs).
      await settleGivenResults(combat, { began: beganId, round: beganRound, at: beganAt }, { sink });
      await beginOpportunity(combat, combatant);
    }
  } catch (err) {
    console.error("STARWROUGHT | combat turn change failed", err);
  } finally {
    await postTimedLines(sink);
  }
}

/**
 * The server stamp of each turn change the active GM's client has heard, by Combat and by where
 * the turn went (0.43.0). Noted in `updateCombat`, which runs as the change lands, and read by
 * `onTurnChange`, which on the active GM's client runs after core's own turn events: by then a
 * later write may have moved the Combat's stamp on, and this hook's `current` is the one thing
 * that still says which change it is for.
 */
const turnStamps = new Map();
const turnKey = (round, turn, combatantId) => `${round ?? 0}:${turn ?? ""}:${combatantId ?? ""}`;

/** The stamp of the last update of each Combat this client has heard, whatever the update was. */
const lastUpdate = new Map();

function noteTurnStamp(combat, changes) {
  const stamp = Number(changes?._stats?.modifiedTime ?? combat?._stats?.modifiedTime);
  if (!Number.isFinite(stamp) || !(stamp > 0)) return;
  lastUpdate.set(combat.id, stamp);
  if (!changes || !(("turn" in changes) || ("round" in changes))) return;
  let stamps = turnStamps.get(combat.id);
  if (!stamps) turnStamps.set(combat.id, stamps = new Map());
  // The newest last and the oldest dropped, one at a time: a hook still waiting on core's turn
  // events finds its own change (the review of 0.43.0: the whole map was thrown away at 24).
  const key = turnKey(combat.round, combat.turn, combat.combatant?.id);
  stamps.delete(key);
  stamps.set(key, stamp);
  while (stamps.size > 24) stamps.delete(stamps.keys().next().value);
}

/**
 * The stamp of the turn change `onTurnChange` was called for. Asked in the hook's first breath,
 * before anything is awaited.
 *
 * WHICH COMES FIRST DEPENDS ON THE CLIENT (the review of 0.43.0, from core's own code:
 * `Combat#_onUpdate` calls `_manageTurnEvents`, which awaits its turn events only for the active
 * GM). On the active GM's client `updateCombat` is heard first and the map holds this change. On
 * every other client `combatTurnChange` is called inside `_onUpdate`, before `updateCombat`:
 * nothing is noted yet (what the map holds for this turn is an earlier visit's), and the Combat's
 * own stamp at that moment IS this change's. With no GM connected a player's client is the
 * sweeper, so it must read the right one.
 */
function turnStampOf(combat, current) {
  if (!game.user?.isActiveGM) {
    const live = Number(combat?._stats?.modifiedTime);
    // A turn change with no Combat update behind it (the current Combatant deleted, the order
    // changed) carries no stamp of its own: the Combat's is its last update's, which this client
    // has heard already. Read as this change's, every window opened since would be kept one
    // Opportunity too long. Such a change settles unstamped, as before 0.43.0.
    if (!Number.isFinite(live) || !(live > (lastUpdate.get(combat?.id) ?? 0))) return null;
    return live;
  }
  return turnStamps.get(combat?.id)?.get(turnKey(current?.round, current?.turn, current?.combatantId)) ?? null;
}

/**
 * The turn step a completed circuit of Passes took before the round ended, by Combat id, on the
 * elected client (0.22.0). `settleOpportunity` answers a full circuit with `nextRound()`, but the
 * turn has by then moved to the next combatant, who gets no Opportunity from it: the elected
 * client returns before beginning one. The round change that follows names that combatant as the
 * one whose Opportunity ended, and a pending result's window, which counts Opportunities, must not
 * read it so. With no GM connected the other clients cannot know the circuit completed and do
 * count the step, which is one of that table's limits; and on such a table core fires this hook
 * for the round change before the elected client has set the entry (a GM's client awaits its turn
 * events first), which costs nothing, since that client never counted the step as begun and an
 * end with nothing counted closes no window.
 */
const roundEndSteps = new Map();

/**
 * Did the turn go forward? Within a round, forward is a higher turn index, or the wrap from the
 * last Opportunity holder to the first. Anything else is a GM rewinding, which settles nothing.
 * The holders are read now, after the step (0.19.0): the combatant who just ended its Opportunity
 * may have spent its last action and left the list, so the wrap is "from at or past the last
 * holder", not "from the last holder exactly", or its Opportunity would never be settled and the
 * next one never begun.
 */
function movedForward(combat, previous, current) {
  if ((current.turn === null) || (previous.turn === null)) return true;
  if (current.turn > previous.turn) return true;
  const holders = combat.opportunityHolders;
  if (!holders.length) return false;
  const first = combat.turns.indexOf(holders[0]);
  const last = combat.turns.indexOf(holders[holders.length - 1]);
  return (current.turn === first) && (previous.turn >= last);
}

/* -------------------------------------------- */

/**
 * The Opportunity just ended: was it a Pass? Stamped Passes count; a stamped spend, or neither,
 * breaks the streak (a GM who clicks Next Turn for a monster that swung has not Passed for it: only
 * an explicit Pass counts, because a round ended early cannot be undone and one that runs long can
 * always be ended with Next Round). A combatant who cannot act at all (Defeated, Unconscious,
 * Dead) Passes by necessity. A Dying fighter that is conscious acts (0.50.0).
 * @returns {Promise<boolean>}  True when the circuit completed and the round was ended.
 */
async function settleOpportunity(combat, previous) {
  const combatant = combat.combatants.get(previous.combatantId);
  const passed = didPass(combatant, previous);
  const streak = passed ? combat.passStreak + 1 : 0;
  await combat.setPassStreak(streak);
  const needed = combat.opportunityHolders.length;
  if (passed && needed && (streak >= needed)) {
    await combat.nextRound();
    return true;
  }
  return false;
}

function didPass(combatant, at) {
  if (!combatant) return false;
  const stamped = key => {
    const m = combatant.getFlag(SW.SYSTEM_ID, key);
    return !!m && (m.round === at.round) && (m.turn === at.turn);
  };
  if (stamped(MARK_ACTED)) return false;
  if (stamped(MARK_PASSED)) return true;
  return !canAct(combatant);
}

/** Can this combatant do anything at its Opportunity? Not if it is out of the fight or out cold. */
function canAct(combatant) {
  if (combatant.isDefeated) return false;
  // A party cannot act at all (0.7.0, risk 1): its Opportunity Passes by necessity, so a party
  // token in the tracker never breaks the circuit of Passes.
  if (combatant.actor?.type === SW.PARTY_TYPE) return false;
  const statuses = combatant.actor?.statuses;
  return !(statuses?.has("unconscious") || statuses?.has("dead"));
}

/** Stamp an Opportunity on a Combatant. Its owner may write the flag; a GM may write anyone's. */
async function mark(combatant, key, combat) {
  const value = { round: combat.round, turn: combat.turn };
  try {
    await combatant.setFlag(SW.SYSTEM_ID, key, value);
  } catch (err) {
    console.warn(`STARWROUGHT | could not stamp ${key} on ${combatant.name}`, err);
  }
}

/**
 * Forget a Combatant's stamps as its Opportunity begins (0.19.0). The order wraps within the round,
 * so `{ round, turn }` comes back every circuit: through 0.18.1 a combatant who spent on circuit 1
 * and Passed on circuit 2 still read as having acted, and the streak reset. Written by the client
 * that begins the Opportunity, which owns the combatant or is the GM.
 */
async function unmark(combatant) {
  for (const key of [MARK_PASSED, MARK_ACTED]) {
    if (combatant.getFlag(SW.SYSTEM_ID, key) === undefined) continue;
    try {
      await combatant.unsetFlag(SW.SYSTEM_ID, key);
    } catch (err) {
      console.warn(`STARWROUGHT | could not clear ${key} on ${combatant.name}`, err);
    }
  }
}

/* -------------------------------------------- */

/**
 * The end of a round (PHB v4.10; Wind as PHB v4.13 has it):
 *  - Persistent Damage is taken at the end of each round, dice rolled fresh, Protection ignored.
 *  - Wind: at the end of every round, from the first (ruling 79; v4.11 and v4.12 waited for the
 *    third), a fighter carrying Load Strain 1 or more whose Endure Threshold is less than 10 +
 *    Load Strain rolls Endure against that number; on a failure their Fatigued rises by 1, on a
 *    critical failure by 2, to a maximum of 3 (PHB v4.21; no exemption since v4.21, ruling 150).
 * Both are cards with a roll button, whispered to the actor's owners and the GM.
 *
 * Since 0.39.0 the round's end is also the clock's LAST RESORT: a duration in rounds, or a
 * Condition's own drop, that nobody counted in this round (its anchor had no Opportunity in
 * it, and nobody stood in) is counted now (rules/clock.mjs; ruling 397). And a Zone a Posture
 * Exposed, which closes here, says so (ruling 396): `sink` takes the lines.
 */
async function endRound(combat, round, sink = null) {
  // Once for the Combat, never inside the loop below: the sweep walks every holder itself.
  await settleGivenResults(combat, { roundEnded: round }, { sink });
  for (const actor of actorsIn(combat)) {
    if (!responsibleFor(actor)) continue;
    const statuses = actor.statuses ?? new Set();
    if (statuses.has("dead")) continue;

    // A Zone Exposed by a Posture stays Exposed "until the end of the round" and Recenter does not
    // clear it; the round's end does.
    if (typeof actor.clearPostureExposed === "function") {
      for (const zone of (await actor.clearPostureExposed()) ?? []) {
        sayLine(sink, actor, game.i18n.format("STARWROUGHT.Timed.zoneClosed", { name: actor.name, zone: game.i18n.localize(SW.ZONES[zone]?.label ?? zone) }), { open: true });
      }
    }

    for (const source of persistentDamageOf(actor)) await postPersistentReminder(actor, source, round);

    if (round >= SW.WIND_ROUND) {
      const strain = Number(actor.system.loadStrain) || 0;
      const fatigued = Number(actor.conditionValue?.("fatigued")) || 0;
      // PHB v4.21, Wind: everyone carrying Load Strain 1 or more rolls at the end of every round.
      // The exemption of v4.12 to v4.15 (an Endure Threshold that met 10 + Load Strain, ruling 74)
      // is gone from the book (ruling 150). A fighter with no Load Strain has nothing to be winded
      // by (ruling 80). Fatigued 3 is as winded as the rule goes (ruling R3; until 0.6.0 one
      // failure ended the checks), and the unconscious and the dead are out of the fight: nothing
      // left to roll for. A Dying fighter that is conscious still rolls (0.50.0).
      if ((strain >= 1) && (fatigued < SW.FATIGUED_MAX) && !statuses.has("unconscious") && !statuses.has("dead")) {
        await postWindReminder(actor, strain, round, fatigued);
      }
    }
  }
}

/**
 * The encounter ends: the Combat document is deleted. The pass streak a GM-less table kept in
 * memory goes with it, and nothing else happens here. Through 0.6.1 Fatigued came off every
 * combatant at this point, the end of the fight standing in for the "ten minutes of rest" that
 * end it (ruling 70); Mike's word (2026-10-02) is that it "should only go away with a 10 minutes'
 * rest", so the condition now outlives the Combat and goes down only with rest: by 1 for each
 * press of the Fatigued card's own button (onWindRest; 0.36.0, ruling 372), and whole with a
 * night's rest (SwActor#restForTheNight), rulings 81 and 373.
 */
async function onCombatEnds(combat) {
  localStreaks.delete(combat.id);
  roundEndSteps.delete(combat.id);
  lastUpdate.delete(combat?.id);
  turnStamps.delete(combat.id);
}

/**
 * The start of a round (PHB v4.10): every combatant receives its actions (six, or the creature's
 * own count), the pass streak starts over, and each Dying character makes a Recovery check, which
 * "costs no action" and is made "at the start of each round while Dying".
 */
async function startRound(combat, round) {
  if (isElected()) await combat.setPassStreak(0);
  const remind = setting("autoRecovery", true);
  for (const actor of actorsIn(combat)) {
    if (!responsibleFor(actor)) continue;
    if (typeof actor.resetActions === "function") await actor.resetActions();
    if (remind && ((Number(actor.system.dying) || 0) > 0)) await postRecoveryReminder(actor, round);
  }
}

/**
 * An Opportunity begins (PHB v4.10):
 *  - Raise a Shield lasts "until your next Opportunity", so a raised shield comes down here.
 *  - A Prepared Maneuver must be finished or abandoned now; the card offers both and rolls nothing
 *    on its own, because finishing means checking range, line of effect and requirements again.
 *    Since 0.19.0 this is the moment Finish becomes possible at all: the preparation is marked
 *    `ready` here, and `finishPrepared` refuses before it (Mike, playtest: "it should not let you
 *    Finish/Abandon it right away in the chat window"; the book's "At your next Opportunity").
 *  - The Pass and spend stamps of the last circuit are forgotten (`unmark`).
 */
async function beginOpportunity(combat, combatant) {
  const actor = combatant.actor;
  if (!actor?.system || !responsibleFor(actor)) return;

  await unmark(combatant);

  // The trail of the last Opportunity's Moves goes when the next begins (Mike, 2026-10-01: "My past
  // Move trails should disappear when it is my opportunity to go again"). Core clears every
  // combatant's movement history when a turn starts, but only on the active GM's client and only
  // when the Combat document changed: a table with no GM connected, and a lone combatant whose
  // next Opportunity writes no update (nextTurn above), kept their trails. The responsible client
  // clears this combatant's own token here, which it may write; a second clear after core's is
  // free (0.5.3).
  const token = combatant.token;
  if (token?.isOwner && (token.movementHistory?.length > 0) && (typeof token.clearMovementHistory === "function")) {
    try {
      await token.clearMovementHistory();
    } catch (err) {
      console.warn("STARWROUGHT | the move trail could not be cleared", err);
    }
  }

  for (const shield of actor.items.filter(i => (i.type === "shield") && i.system.raised)) {
    await lowerShield(actor, shield);
  }

  const preparing = actor.system.actions?.preparing;
  if (preparing) {
    // "At your next Opportunity you must finish it": this is that Opportunity. The whole object is
    // written back, since an ObjectField is replaced, not merged.
    if (!preparing.ready) {
      await actor.update({ "system.actions.preparing": { ...preparing, ready: true } }, { swAnnounced: true });
    }
    await postPreparedCard(actor, actor.system.actions.preparing, combat);
  }
}

/**
 * Lower a raised shield: the flag off, quietly, since every Opportunity would otherwise print a
 * card. Its Gear bonus to Guard is derived by the data model from `system.raised`, so nothing on
 * the actor needs writing back.
 */
async function lowerShield(actor, shield) {
  if (typeof shield.lower === "function") return shield.lower();
  await shield.update({ "system.raised": false });
}

/* -------------------------------------------- */

/** The distinct Actors in a combat, defeated included (the caller decides about those). */
function actorsIn(combat) {
  const seen = new Set();
  const out = [];
  for (const combatant of combat.combatants) {
    const actor = combatant.actor;
    if (!actor?.system || seen.has(actor.uuid)) continue;
    // A party is never a combatant (0.7.0, party-sheet-plan.md risk 1): no Wind, Recovery or reset
    // card is ever addressed to one, whatever token the GM dragged into the tracker.
    if (actor.type === SW.PARTY_TYPE) continue;
    seen.add(actor.uuid);
    out.push(actor);
  }
  return out;
}
