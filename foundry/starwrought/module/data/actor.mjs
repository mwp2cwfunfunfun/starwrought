/**
 * Actor data models.
 *
 * The character model stores only what a player chooses. Everything a machine can work out is
 * derived: Attribute Points from the Talents you own, Proficiency Rank from your spend and your
 * level, Vigor from Ancestry and Calling, Protection from the armor on each Zone, and the effect
 * of every Wound from the count each Zone carries.
 *
 * PHB v4.10 in one paragraph, as this file knows it: a check is d20 + Attribute Bonus +
 * Proficiency Bonus + bonuses and penalties, and level never touches the die. Six actions a round,
 * paid for Maneuvers and Reactions alike, with a Prepared Maneuver holding a reserve. Vigor is
 * wind and luck; Wounds are the meat, per Zone, with a capacity set by Size. Melee and Ranged are
 * parents, and a Combat Style's Talents count toward its parent's rank.
 */

import * as SW from "../config.mjs";
import { rangesOf } from "../helpers/ranges.mjs";
import { collectRules, conditionModifiers } from "../rules/engine.mjs";
// 0.34.0: an adversary's number for a check, typed and in effect.
import { adversaryCheck } from "../rules/check-request.mjs";
// The character's derived-data passes, one module each (0.10.1), called in order by
// SwCharacterData#prepareDerivedData below. The Defenses a creature cannot use are asked of
// ../rules/cannot.mjs by the character's Defense pass and by the adversary's model alike (0.38.0).
import { prepareConstellations } from "./character/constellations.mjs";
import { prepareAttributes } from "./character/attributes.mjs";
import { prepareArmor } from "./character/armor.mjs";
import { prepareDefenses } from "./character/defenses.mjs";
import { prepareWind } from "./character/wind.mjs";
import { prepareVigor } from "./character/vigor.mjs";
import { prepareActions } from "./character/actions.mjs";
import { prepareOffense } from "./character/offense.mjs";
import { unusableDefenses, blockedByMust } from "../rules/cannot.mjs";
import { ownedReactions } from "../helpers/answers.mjs";

/** Re-exported so the canvas can import the ranges list from the model that derives it (0.5.1). */
export { rangesOf } from "../helpers/ranges.mjs";

const fields = foundry.data.fields;

/* -------------------------------------------- */
/*  Local rules constants                       */
/* -------------------------------------------- */

/* -------------------------------------------- */
/*  Field helpers                               */
/* -------------------------------------------- */

/** A damage-modifier row: `resistance 5 (fire)`. */
function damageModifierField(label) {
  return new fields.ArrayField(
    new fields.SchemaField({
      type: new fields.StringField({ required: true, blank: false, initial: "untyped" }),
      value: new fields.NumberField({ required: true, integer: true, initial: 0 })
    }),
    { label }
  );
}

/** The fields every Zone carries. Extra fields are merged in for adversaries. */
function zoneFields(extra = {}) {
  return new fields.SchemaField(Object.assign({
    exposed: new fields.BooleanField({ initial: false }),
    /** Exposed by a Posture: it lasts to the end of the round, and Recenter does not clear it. */
    postureExposed: new fields.BooleanField({ initial: false }),
    /**
     * The Zone's Critical Hit effect is running (0.26.0; PHB v4.25, the Critical Hit Effect
     * table: Arms −2 Situation to Attack rolls, Legs Speed halved, Torso Off-Guard, Head no
     * Reactions, each "until it Recenters"). Set by the damage pipeline when a Critical Hit lands
     * on the Zone, cleared by Recenter, switched by hand on the sheet. Through 0.25.0 only the
     * Torso's Off-Guard was set, and nothing ended it.
     */
    critical: new fields.BooleanField({ initial: false }),
    /** The Wounds this Zone carries. Its capacity is derived from Size (PHB v4.10, Wounds). */
    wounds: new fields.NumberField({ required: true, integer: true, min: 0, initial: 0 }),
    bonus: new fields.NumberField({ required: true, integer: true, initial: 0 })
  }, extra));
}

/**
 * Six actions a round (PHB v4.10). `value` is what is left to spend this round; `reserved` is
 * held back by a Prepared Maneuver (two spent now since PHB v4.24, the rest waiting for the next
 * Opportunity); `preparing` describes that Maneuver, or is null: {kind: "strike"|"cast"|"maneuver",
 * label, cost, ready, and what Finish needs to do it: weaponId, strike, targetTokenId, targetUuid
 * for a Strike; talentId, cast, targetUuids for a Cast; itemUuid for a Maneuver used from the
 * sheet (0.23.0)}. A free object, so a new key needs no schema. There is no reaction slot: a
 * Reaction is paid from the same six.
 */
function actionFields() {
  return new fields.SchemaField({
    value: new fields.NumberField({
      required: true, integer: true, min: 0, max: SW.ACTIONS_MAX, initial: SW.ACTIONS_PER_ROUND
    }),
    reserved: new fields.NumberField({ required: true, integer: true, min: 0, max: SW.ACTIONS_MAX, initial: 0 }),
    preparing: new fields.ObjectField({ required: true, nullable: true, initial: null })
  });
}

/**
 * The Bind (PHB v4.10, Position): one relationship per implement, neutral or Controlled. The
 * implement names are free text ("longsword", "shield", "bite"), since the partner's weapon may
 * not be an Item at all.
 */
function bindFields() {
  return new fields.SchemaField({
    state: new fields.StringField({
      required: true, blank: true, choices: ["", "neutral", "controlling", "controlled"], initial: ""
    }),
    partnerUuid: new fields.StringField({ initial: "" }),
    mine: new fields.StringField({ initial: "" }),
    theirs: new fields.StringField({ initial: "" }),
    /**
     * The Bind's identity, the same on both sides, kept in the emptied record after the Bind
     * ends: the tombstone the pair-keeper reads to tell "my partner ended this very Bind" from
     * "my partner's side was never written" (review, 2026-10-01).
     */
    id: new fields.StringField({ initial: "" }),
    /**
     * The Zone the Control Exposes on the Controlled fighter (0.19.0; PHB v4.24, The Bind: "its
     * wielder has an Exposed Zone chosen by the controller for as long as the Bind lasts"), the
     * same on both sides, blank for a neutral Bind. The Controlled side's write opens it and
     * closes it when the Control ends ("Exposure caused specifically by Control ends when that
     * Control ends"); through 0.18.1 the Zone was opened once from the card and never tied to it.
     */
    zone: new fields.StringField({ initial: "" }),
    /**
     * A one-shot token for a Control gained by a Critical Success on Gain Control (0.27.0; the
     * row: "the target is Off-Guard until its next Opportunity"), the same on both sides, blank
     * otherwise. The CONTROLLED side's own write puts a flagged Off-Guard on itself when it sees a
     * token it has not seen, so the pair-keeper carries the condition to a body the roller does
     * not own, as it carries the Zone. The condition's own flag is what ends it; this is only the
     * courier.
     */
    pressed: new fields.StringField({ initial: "" })
  });
}

/** Fields shared by both Actor types, as a plain object so subclasses can compose freely. */
function commonActorFields() {
  return {
    level: new fields.NumberField({ required: true, integer: true, min: 0, max: 30, initial: 1 }),
    dying: new fields.NumberField({ required: true, integer: true, min: 0, max: SW.DYING_MAX, initial: 0 }),
    size: new fields.StringField({ required: true, choices: Object.keys(SW.SIZES), initial: "medium" }),
    // No `stance` since 0.12.0 (ruling 159): "The defender chooses one of the two Defenses that
    // answer it" is a choice made per attack in the Combat Prompt, never stored and never read
    // as a default. `migrateActorSource` drops the old field.
    actions: actionFields(),
    bind: bindFields(),
    /**
     * Auras (0.5.1). `visible` holds the Visible marks, key to boolean: the Item id of a Talent or
     * Maneuver that carries an aura, `reach`, `totalReach` or `unwieldy` for the reach bands, or
     * a custom ring's key. A key absent from the map means preview only (0.17.0: every ring, an
     * ability's, a band's and a custom one's alike; the Item's `aura.visible` field is gone, and
     * the stored mark is the one way a ring is shown). Stored on the actor rather than
     * the token so a new token inherits it (Mike). `custom` is the rings drawn by hand on the token
     * HUD; `gmOnly` keeps one from the players for good. The derived list that reads all of this
     * is `system.ranges`; see helpers/ranges.mjs.
     */
    auras: new fields.SchemaField({
      visible: new fields.ObjectField({ initial: {} }),
      custom: new fields.ArrayField(new fields.SchemaField({
        key: new fields.StringField({ required: true, blank: false, initial: () => foundry.utils.randomID() }),
        label: new fields.StringField({ initial: "" }),
        feet: new fields.NumberField({ required: true, integer: true, min: 0, initial: 5 }),
        audience: new fields.StringField({
          required: true, choices: Object.keys(SW.AURA_AUDIENCES), initial: "all"
        }),
        /** "#rrggbb"; blank takes the audience's colour. */
        color: new fields.StringField({
          required: true, blank: true, initial: "",
          validate: value => (value === "") || /^#[0-9a-f]{6}$/i.test(value),
          validationError: "must be a #rrggbb colour, or blank for the audience's colour"
        }),
        gmOnly: new fields.BooleanField({ initial: false })
      }), { initial: () => [] })
    }),
    traits: new fields.SchemaField({
      resistances: damageModifierField("STARWROUGHT.Field.resistances"),
      weaknesses: damageModifierField("STARWROUGHT.Field.weaknesses"),
      immunities: new fields.SetField(new fields.StringField({ blank: false }))
    })
  };
}

/* -------------------------------------------- */
/*  Migration                                   */
/* -------------------------------------------- */

/**
 * v3.4 to v4.10, for both Actor types. The `hp` block became `vigor`; the numeric `wounded` value
 * is retired (Wounds are per Zone now, and an old count has no Zone to go to); the reaction slot
 * dissolved into the six actions; the Ancestry's and Calling's per-level `hp` became `vigor`.
 * Anything already present under the new name wins, so a half-migrated document is not undone.
 */
function migrateActorSource(source) {
  if (source.hp !== undefined) {
    source.vigor ??= {};
    for (const key of ["value", "max", "temp"]) {
      if ((source.hp?.[key] !== undefined) && (source.vigor[key] === undefined)) source.vigor[key] = source.hp[key];
    }
    delete source.hp;
  }
  delete source.wounded;
  // A v3.x actor carried a reaction slot and three actions a turn. The slot goes, and the count
  // starts the new economy full: six a round, the way every round begins.
  if (source.actions?.reaction !== undefined) {
    delete source.actions.reaction;
    source.actions.value = SW.ACTIONS_PER_ROUND;
    source.actions.reserved ??= 0;
    source.actions.preparing ??= null;
  }
  for (const part of ["ancestry", "calling"]) {
    const block = source.details?.[part];
    if (block?.hp !== undefined) {
      block.vigor ??= block.hp;
      delete block.hp;
    }
  }
  if (source.bonuses?.hp !== undefined) {
    source.bonuses.vigor ??= source.bonuses.hp;
    delete source.bonuses.hp;
  }
  // 0.12.0: the standing stance is gone (ruling 159: every Defense is chosen in the Combat Prompt,
  // never stored). The field a document from 0.4.2 to 0.11.0 carries is dropped on read, so a
  // compendium or an import loads clean; the 0.12.0 world migration deletes it from the database.
  if (source.stance !== undefined) delete source.stance;
  // PHB v4.21: the Deferred Talent Point (v4.15, Table 4) became the Comet, a Talent Point with no
  // strings attached (ruling 145). The count carries over under the new name.
  if (source.deferred !== undefined) {
    source.comets ??= source.deferred;
    delete source.deferred;
  }
  // PHB v4.21 dropped the material-weakness step (ruling 149), and with it the adversary Zone's
  // material; a stored one is not a field any more.
  if (source.zones) {
    for (const zone of Object.values(source.zones)) {
      if (zone && (typeof zone === "object")) delete zone.material;
    }
  }
  // Speed is not converted here. migrateData runs on every construction and every update, so a
  // "15 or more is five-foot scale" rule would quarter a v4.10 Speed of 15 for ever; the one-time
  // conversion of a v3.x Speed is the world migration in starwrought.mjs.
  return source;
}

/* -------------------------------------------- */
/*  Base                                        */
/* -------------------------------------------- */

/** Behaviour shared by every kind of Actor: Zones, Protection, Wounds, movement, damage modifiers. */
export class SwActorData extends foundry.abstract.TypeDataModel {
  /** @inheritdoc */
  static migrateData(source) {
    return super.migrateData(migrateActorSource(source));
  }

  /** Are we in the ground yet. */
  get isDying() {
    return this.dying > 0;
  }

  /** The Zones currently Exposed. */
  get exposedZones() {
    return Object.entries(this.zones).filter(([, z]) => z.exposed).map(([k]) => k);
  }

  /* -------------------------------------------- */

  /**
   * Protection on one Zone, worked down the handbook's list (PHB v4.21, Protection: the piece worn
   * there, any bonus to the Zone, less what the attacker ignores; an Exposed Zone's counts as 0
   * against any damage, 0.50.0). The material step of v4.10 to v4.15 (a piece's
   * material turning one damage type poorly) went with its table (ruling 149), so the damage type
   * is accepted and not read.
   * @param {string} zone                 A key of SW.ZONES.
   * @param {object} [options]
   * @param {string|null} [options.type]    The incoming damage type. Not read since 0.11.0.
   * @param {number} [options.ignore]       Protection the attacker ignores (Armor-Piercing).
   * @param {string|null} [options.strike]  The kind of Strike (a key of SW.STRIKE_KINDS), or null
   *   for damage that is not a Strike at all (a Blast, a fall). NOT READ SINCE 0.50.0: an Exposed
   *   Zone's Protection counts as 0 against ANY damage (the book as edited: "Any damage ignores its
   *   Protection"). Through 0.49.2 only a Deliberate or Committed Strike ignored it, and a Quick
   *   Strike and damage that was no Strike met it in full. Accepted so no caller has to change.
   * @param {boolean} [options.exposed]     Read the Zone as Exposed whatever it shows (0.27.0): the
   *   Zone a Control held open for the Strike that ended the Bind ("A Strike against the other Bind
   *   participant resolves before the Bind ends"), which the damage card remembers.
   * @returns {{value: number, steps: Array<{label: string, value: number}>}}
   */
  zoneProtection(zone, { type = null, ignore = 0, strike = SW.DEFAULT_STRIKE, exposed = false } = {}) {
    void type;
    const steps = [];
    const z = this.zones?.[zone];
    void strike;

    // 1. If the Zone is Exposed, its Protection counts as 0, whatever the damage (0.50.0).
    if (z?.exposed || exposed) {
      steps.push({ label: game.i18n.localize("STARWROUGHT.Protection.exposed"), value: 0 });
      return { value: 0, steps };
    }

    // 2. Start with the Protection of the piece worn there (a raised visor already off it). No
    //    piece worn means 0. `armor` is the raw number either way (a character's `protection`
    //    already carries the Zone bonus for the sheet), so step 3 adds that bonus exactly once.
    const piece = this.armorOnZone(zone);
    let total = piece ? (piece.system.effectiveProtection ?? piece.system.protection ?? 0) : (z?.armor ?? 0);
    steps.push({
      label: piece?.name ?? game.i18n.localize("STARWROUGHT.Protection.armor"),
      value: total
    });

    // 3. Add any bonus that applies to that Zone.
    const bonus = (z?.bonus ?? 0) + (this.bonuses?.protection ?? 0);
    if (bonus) {
      steps.push({ label: game.i18n.localize("STARWROUGHT.Protection.bonus"), value: bonus });
      total += bonus;
    }

    // 4. Subtract any Protection the attacker ignores.
    if (ignore) {
      steps.push({ label: game.i18n.localize("STARWROUGHT.Protection.ignored"), value: -ignore });
      total -= ignore;
    }

    return { value: Math.max(0, total), steps };
  }

  /** Which armor Item covers a Zone. Adversaries wear none; the Zone's number is the story. */
  armorOnZone(_zone) {
    return null;
  }

  /* -------------------------------------------- */
  /*  Wounds                                      */
  /* -------------------------------------------- */

  /**
   * How many Wounds a Zone carries before its final effect: Medium or smaller 2, Large 3, Huge 4,
   * Gargantuan 5, plus anything a creature template adds (PHB v4.10, Wound capacity). Every Zone
   * of a body has the same capacity, so the argument is there for the day a rule says otherwise.
   * @param {string} [_zone]
   * @returns {number}
   */
  woundCapacity(_zone) {
    return (SW.WOUND_CAPACITY[this.size] ?? SW.WOUND_CAPACITY.medium) + (this.woundBonus ?? 0);
  }

  /**
   * Per-Zone Wound state. A Zone with Wounds is Wounded; the Wound that fills its capacity is the
   * final one and carries the final effect; every Wound before it repeats the first effect. The
   * Torso's and Head's final Wound is Dying; a useless Arm or Leg takes no further Wounds (they go
   * to the Torso). Sets `woundCount`, the total the Recovery and Treat Wound Thresholds add.
   */
  _prepareWounds() {
    let count = 0;
    for (const zone of Object.keys(SW.ZONES)) {
      const z = this.zones[zone];
      const rules = SW.ZONE_CRITICALS[zone];
      z.capacity = this.woundCapacity(zone);
      z.wounded = z.wounds > 0;
      z.final = z.wounds >= z.capacity;
      z.woundEffect = !z.wounded ? null : (z.final ? rules.final : rules.first);
      z.useless = z.final && !rules.finalDying;
      z.dyingWound = z.final && rules.finalDying;
      count += z.wounds;
    }
    this.woundCount = count;
  }

  /* -------------------------------------------- */
  /*  Automation rules                            */
  /* -------------------------------------------- */

  /**
   * The rule index (0.9.0; rulings 118 to 120): every rule on every owned Talent, action and
   * Constellation Item, collected once per prepare into `{ all, byKind, unknown }` (each entry
   * `{ rule, item }`), so a kind's engine hook can ask `actor.rulesOfKind("bonus")` without
   * walking the Items. It runs FIRST in the derived pass of a character and an adversary alike,
   * before the Constellations roll up, because the hooks read the index from inside the passes
   * that follow. Since 0.10.0 one does: the `modifiers` hook point (ruleModifiers in
   * ../rules/engine.mjs; ruling 124), asked by the check engine for every roll and by
   * prepareDefenses (character/defenses.mjs) for every Defense, so a `bonus ... to Guard if Human is Expert` moves
   * the Guard Threshold on the sheet and the Guard roll alike. The first kind, `bonus`, is the
   * only speaker; the rest come one at a time with Mike (ruling 119). Pure over the embedded
   * documents, which Foundry prepares before the parent's derived data, so each Item's
   * `system.rules` is final here. A party is not an SwActorData and gets no index;
   * SwActor#rulesOfKind answers it an empty list.
   */
  _prepareRules() {
    this.rules = collectRules(this.parent);
    // The feature lines any owned Talent carries (0.16.0): a Speed adjustment, traits, languages
    // and senses added to the chassis's. The chassis's own facts travel through the chassis Item
    // and the wizard's writes as before; these are the Talents' additions, read live.
    const byKind = this.rules?.byKind ?? {};
    const texts = kind => (byKind[kind] ?? []).map(e => e.rule).filter(Boolean);
    const uniq = list => [...new Set(list.map(s => String(s ?? "").trim()).filter(Boolean))];
    // Natural Reach (0.30.0, ruling 301): a `[REACH N]` sets it (the Ancestry's Root; the highest
    // when two Talents set one) and every `[REACH +N]` adjusts it. Read live off the Talents owned,
    // so a character follows its Root's block as soon as its copy carries it.
    const reaches = texts("reach");
    const reachSets = reaches.filter(r => r.mode === "set").map(r => Number(r.feet)).filter(Number.isFinite);
    this.features = {
      reach: {
        set: reachSets.length ? Math.max(...reachSets) : null,
        add: reaches.filter(r => r.mode === "add").reduce((n, r) => n + (Number(r.feet) || 0), 0)
      },
      speed: texts("speed").filter(r => r.mode === "add").reduce((n, r) => n + (Number(r.feet) || 0), 0),
      traits: uniq(texts("trait").map(r => r.name)),
      languages: uniq(texts("language").flatMap(r => r.languages ?? [])),
      senses: uniq(texts("sense").map(r => r.name))
    };
  }

  /* -------------------------------------------- */
  /*  Movement                                    */
  /* -------------------------------------------- */

  /**
   * Speed in feet per Move, and what it buys (PHB v4.21, Motion; Load and Load Strain). The Legs'
   * Critical Hit effect halves it until a Recenter and the first Legs Wound halves it: where both
   * stand they meet as the book's Multipliers and Divisors do, at a third (0.26.0; PHB v4.25;
   * `SW.speedAfterLegs`). Each further Legs
   * Wound short of the last halves what Speed is left ("a second Legs Wound halves what Speed it
   * had left"); the final Legs Wound is Prone and cannot Stand, so 0. A Step is half Speed; a Rush
   * ❷ three times Speed less Load Strain; Leap ❶ half Speed, ❷ Speed, ❸ one and a half times it,
   * each less Load Strain; Crawl ❶ half Speed, the Speed being the one the final Legs Wound took
   * away (ruling 138), since a fighter who cannot Stand still crawls on the legs they had.
   *
   * WHAT THE CONDITIONS PUT ON THE SPEED ITSELF (0.49.0; rulings 563 and 566). Mike, of Slowed:
   * "Slowed should do what is in the spreadsheet: Your Speed has a -N condition penalty, reducing
   * it by N feet." A Condition's row may carry `[EFFECT SPEED: -N condition]`, and its lines are
   * added HERE, to the Speed before the Legs' Wounds divide it and never below 0, so everything
   * worked out from the Speed follows: the Step, the Rush, the Leaps, the Crawl, the Travel
   * Speed, the ruler. One place for a character and an adversary. Kept beside the result:
   * `speedBase` (the Speed before the Conditions), `speedShift` (what they took or gave, after
   * the floor) and `speedModifiers` (the lines that counted, one Condition counting once).
   * NOTHING IS WRITTEN BACK: an adversary's stored `speed` stays the number typed.
   * @param {number} base        Speed before the Conditions and the Wounds.
   * @param {number} loadStrain  The wearer's Load Strain.
   */
  _prepareMovement(base, loadStrain = 0) {
    const legs = this.zones.legs;
    const typed = Math.max(0, Number(base) || 0);
    const lines = this._conditionSpeed();
    const own = Math.max(0, typed + lines.total);
    this.speedBase = typed;
    this.speedShift = own - typed;
    this.speedModifiers = lines.applied;
    // What the Legs allow, and what they allowed before the last Wound (config/movement.mjs).
    const { speed, beforeFinal } = SW.speedAfterLegs(own, {
      critical: !!legs.critical, wounds: legs.wounds, final: !!legs.final
    });
    this.cannotStand = !!legs.final;
    this.moveSpeed = speed;
    this.step = Math.floor(speed / SW.STEP_DIVISOR);
    this.rush = Math.max(0, (speed * SW.RUSH_MULTIPLIER) - loadStrain);
    this.leap = Object.fromEntries(Object.entries(SW.LEAP_STEPS)
      .map(([cost, factor]) => [cost, Math.max(0, Math.floor(speed * factor) - loadStrain)]));
    // Half the Speed the Legs had, at least a foot while there is one, and nothing when there
    // is none (0.49.1, ruling 572: "Speed 0 means no movement at all").
    this.crawl = SW.crawlFeet(beforeFinal);
    // Speed ÷ 2 for the hour, rounded down (PHB v4.10, Math Conventions): an odd Speed never
    // prints a half mile.
    this.travel = {
      feetPerMinute: speed * SW.TRAVEL.feetPerMinute,
      milesPerHour: Math.floor(speed * SW.TRAVEL.milesPerHour),
      milesPerDay: speed * SW.TRAVEL.milesPerDay
    };
  }

  /**
   * What the creature's Conditions put on its Speed itself (0.49.0): the `SPEED` lines of the
   * rows of the Conditions it has, through the one reading every Condition's line has
   * (`conditionModifiers`, asked with `kind: "speed"`, which a Talent's `SPEED` line never
   * answers: that one is feet on a Move). One Condition counts once, the stronger of its lines.
   * Never throws: it runs while the sheet is prepared, and a Speed must come out either way.
   * @returns {{total: number, applied: object[]}}
   */
  _conditionSpeed() {
    try {
      if (!this.parent) return { total: 0, applied: [] };
      const { total, applied } = SW.resolveModifiers(conditionModifiers(this.parent, { kind: "speed", slug: "", item: null }));
      return { total: Number(total) || 0, applied: Array.isArray(applied) ? applied : [] };
    } catch (error) {
      console.error("STARWROUGHT | what the creature's Conditions put on its Speed could not be read", error);
      return { total: 0, applied: [] };
    }
  }

  /* -------------------------------------------- */

  /**
   * Total Weakness against one damage type: the sum of every Weakness to it (PHB v4.21, Damage
   * Resolution: "add all applicable Weakness"; through v4.15 the highest alone counted).
   */
  weaknessTo(type) {
    return (this.traits.weaknesses ?? []).filter(w => w.type === type)
      .reduce((n, w) => n + (Number(w.value) || 0), 0);
  }

  /** Total Resistance against one damage type: the sum of every Resistance to it (PHB v4.21). */
  resistanceTo(type) {
    return (this.traits.resistances ?? []).filter(r => r.type === type)
      .reduce((n, r) => n + (Number(r.value) || 0), 0);
  }

  /** Is this creature Immune to the named damage type or effect. */
  isImmuneTo(type) {
    return this.traits.immunities?.has(type) ?? false;
  }
}

/* -------------------------------------------- */
/*  Character                                   */
/* -------------------------------------------- */

export class SwCharacterData extends SwActorData {
  static defineSchema() {
    return Object.assign(commonActorFields(), {
      /**
       * Vigor: wind, focus and luck (PHB v4.10). Damage comes out of it first and it returns with
       * rest. At 0 you are Spent, not down: every Hit then Wounds the Zone it strikes. Temporary
       * Vigor is one pool laid over it, spent first, never healing.
       */
      vigor: new fields.SchemaField({
        value: new fields.NumberField({ required: true, integer: true, min: 0, initial: 10 }),
        temp: new fields.NumberField({ required: true, integer: true, min: 0, initial: 0 })
      }),

      heroPoints: new fields.SchemaField({
        value: new fields.NumberField({
          required: true, integer: true, min: 0, max: SW.HERO_POINTS_MAX, initial: 1
        })
      }),

      milestone: new fields.NumberField({
        required: true, integer: true, min: 0, max: SW.MILESTONES_PER_LEVEL, initial: 0
      }),

      /**
       * Comets (PHB v4.21, Chapter 7: "A Comet is a Talent Point that can be spent in any
       * Constellation, whether or not it is Flared or already open"; one from the fourth Milestone,
       * and a Milestone Talent Point becomes one when no Talent is eligible through any Flare). A
       * count, not a budget (ruling 94, 2026-10-02: counted on the character, nothing enforced;
       * ruling 145: the Deferred Talent Point of v4.15 renamed, what it buys the book's). The Party
       * Sheet's Milestone award adds 1 at the fourth Milestone and 1 for a member with no Flared
       * Constellation to receive the point; the header's Spent control, or the party's, takes 1 off
       * when the player spends it, which is a Talent bought or dragged as today and policed by
       * nothing; the Flare card carries a reminder line while this is above 0. Stored as `deferred`
       * through 0.10.1; migrateActorSource carries the count across.
       */
      comets: new fields.NumberField({ required: true, integer: true, min: 0, initial: 0 }),

      /**
       * On the road (0.7.2; party-sheet-plan.md, part 8; ruling 106): the Exploration Mode Activity
       * this character is doing, as the compendium `_id` of the Activity Item in the Actions pack's
       * "Exploration Mode" folder ("" is Travel, the default), and for Investigate the slug of the
       * Lore or Skill being rolled ("" otherwise). The pick is the character's: written by its owner
       * or the GM directly (an owner may write their own Actor, so no relay), announced as one line
       * spoken by the member, and read live by the Party Sheet's "On the road" tab, which computes
       * the party's Travel Speed from it at render (ruling 102) and writes the Initiative
       * Constellation it implies onto the Combatant when the encounter begins (ruling 105). A
       * Fatigued character Travels and does nothing else (ruling 101): the sheet locks the select
       * and leaves the stored pick alone, so it comes back when the Fatigue ends. Nothing here is
       * derived from it: the character's own numbers do not change with what they are doing on the
       * road. New with defaults, so no world migration.
       */
      exploration: new fields.SchemaField({
        activity: new fields.StringField({ initial: "" }),
        constellation: new fields.StringField({ initial: "" }),
        /**
         * The Activity's roll, remembered (0.7.3; rulings 108 to 110): the character's most recent
         * check in the Constellation their Activity rolls now (Avoid Notice's Stealth, Search's
         * Awareness, Investigate's pick), wherever it was rolled, as the slug, the total, the die
         * and when. Written on the roller's own client from the `starwrought.check` hook
         * (`rememberActivityRoll` in helpers/party.mjs), by the owner or the GM, so it is the
         * character's and public as the pick is (ruling 110); the card the roll posted is the record
         * of the die and this is a pointer to it. Cleared by `setActivity` when the Activity or the
         * pick changes, because a Search is not an Avoid Notice (ruling 108). Nothing computes with
         * it except Begin the encounter, which may keep it as the Initiative roll (ruling 109). New
         * with defaults, so no world migration.
         */
        roll: new fields.SchemaField({
          slug: new fields.StringField({ initial: "" }),
          total: new fields.NumberField({ required: true, nullable: true, integer: true, initial: null }),
          natural: new fields.NumberField({ required: true, nullable: true, integer: true, initial: null }),
          time: new fields.NumberField({ required: true, nullable: true, integer: true, initial: null }),
          /**
           * The typed modifiers the check carried beyond its base terms (the dialog's situational
           * entry, a caller's typed bonus), as `{ label, value, type }`, so a kept roll is
           * re-assembled as an Initiative in one typed-stacking pass with the Scouts' bonus rather
           * than added to it (ruling 109; the review of 0.7.3).
           */
          modifiers: new fields.ArrayField(new fields.ObjectField(), { initial: () => [] })
        })
      }),

      zones: new fields.SchemaField(
        Object.keys(SW.ZONES).reduce((obj, z) => {
          obj[z] = zoneFields();
          return obj;
        }, {})
      ),

      details: new fields.SchemaField({
        ancestry: new fields.SchemaField({
          name: new fields.StringField({ initial: "" }),
          /** Vigor per level from your Ancestry. */
          vigor: new fields.NumberField({ required: true, integer: true, min: 0, initial: 0 }),
          /**
           * Feet per Move. A Human's is 6. NEVER NULL (0.49.1, the review): a cleared box was
           * stored as null and read as a Speed of 0, which since this release means the creature
           * cannot move at all. A Speed of 0 is typed as 0.
           */
          speed: new fields.NumberField({ required: true, nullable: false, integer: true, min: 0, initial: SW.DEFAULT_SPEED }),
          senses: new fields.StringField({ initial: "" })
        }),
        bloodline: new fields.SchemaField({
          name: new fields.StringField({ initial: "" })
        }),
        culture: new fields.SchemaField({
          name: new fields.StringField({ initial: "" })
        }),
        background: new fields.SchemaField({
          name: new fields.StringField({ initial: "" })
        }),
        calling: new fields.SchemaField({
          name: new fields.StringField({ initial: "" }),
          /**
           * Opening Vigor from your first Calling (PHB v4.11): added once, at 1st level. Only the
           * first counts, however many you open. Until v4.11 this was a per-level number; the
           * 0.6.0 world migration brings a stored table value across.
           */
          vigor: new fields.NumberField({ required: true, integer: true, min: 0, initial: 0 })
        }),
        languages: new fields.StringField({ initial: "" }),
        biography: new fields.HTMLField({ initial: "" }),
        /** Edicts and Anathema (0.17.0): two more prose panels on the Biography tab. */
        edicts: new fields.HTMLField({ initial: "" }),
        anathema: new fields.HTMLField({ initial: "" }),
        /** The Notes, on their own tab since 0.17.0. */
        notes: new fields.HTMLField({ initial: "" })
      }),

      /** Weapon Groups and Technical weapons this character is Familiar with. */
      familiarity: new fields.SetField(new fields.StringField({ blank: false })),

      /** Which Constellations are currently Flared, keyed by slug. A flag, not a counter. */
      flares: new fields.ObjectField({ initial: {} }),

      /**
       * CHARACTER EFFECTS (0.16.0): the custom effects a player or the GM types in the grammar,
       * in the spirit of Fantasy Grounds' Character Effects field (Mike's ask). Each row is a
       * label, the effect line or lines (`text`, one rule per line, as an Automation cell), how
       * long it lasts (`always` until removed, `roll` spent by the next roll it touches, `encounter`
       * gone with the Combat) and `rules`, the parse of `text`, rewritten on every write by
       * `prepareEffectsUpdate` (module/rules/effects-state.mjs, from SwActor#_preUpdate) as a
       * Talent's `system.rules` is by SwItem#_preUpdate, with a line that does not parse stored as
       * an error entry and shown in red, never refused (ruling 118). `collectRules` indexes each row
       * as a pseudo-Item (`effectCarrier` in module/rules/engine.mjs), so every kind and hook point
       * reads it as a Talent's line. `initial` as a function on both ArrayFields, never a literal
       * array (the identity trap noted in data/items/rules.mjs). New with defaults, so no migration.
       */
      effects: new fields.ArrayField(new fields.SchemaField({
        id: new fields.StringField({ required: true, blank: false, initial: () => foundry.utils.randomID() }),
        label: new fields.StringField({ initial: "" }),
        text: new fields.StringField({ initial: "" }),
        duration: new fields.StringField({ required: true, choices: ["always", "roll", "encounter"], initial: "always" }),
        rules: new fields.ArrayField(new fields.ObjectField(), { initial: () => [] })
      }), { initial: () => [] }),

      /** Manual adjustments, for anything the system cannot see for itself. All untyped. */
      bonuses: new fields.SchemaField({
        attack: new fields.NumberField({ required: true, integer: true, initial: 0 }),
        damage: new fields.NumberField({ required: true, integer: true, initial: 0 }),
        checks: new fields.NumberField({ required: true, integer: true, initial: 0 }),
        initiative: new fields.NumberField({ required: true, integer: true, initial: 0 }),
        speed: new fields.NumberField({ required: true, integer: true, initial: 0 }),
        vigor: new fields.NumberField({ required: true, integer: true, initial: 0 }),
        protection: new fields.NumberField({ required: true, integer: true, initial: 0 }),
        /** Actions a round beyond six (0.10.1): what a haste-like effect targets; may be negative. */
        actions: new fields.NumberField({ required: true, integer: true, initial: 0 }),
        defenses: new fields.SchemaField(
          Object.keys(SW.DEFENSES).reduce((obj, d) => {
            obj[d] = new fields.NumberField({ required: true, integer: true, initial: 0 });
            return obj;
          }, {})
        )
      }),

      currency: new fields.SchemaField({
        gp: new fields.NumberField({ required: true, integer: true, min: 0, initial: 0 }),
        sp: new fields.NumberField({ required: true, integer: true, min: 0, initial: 0 }),
        cp: new fields.NumberField({ required: true, integer: true, min: 0, initial: 0 })
      })
    });
  }

  /* -------------------------------------------- */

  /** @override */
  prepareBaseData() {
    // Scaffolding the derived pass fills in, declared here so an Active Effect pointed at one of
    // these paths finds a number rather than undefined.
    this.attributes = {};
    for (const key of Object.keys(SW.ATTRIBUTES)) this.attributes[key] = { points: 0, mod: 0 };
    this.constellations = {};
    this.originPoints = 0;
    this.origin = null;
    this.defenses = {};
    this.worn = { head: null, torso: null, arms: null, legs: null };
    this.shield = null;
    this.visor = null;
    this.visorPenalty = 0;
    this.vigor.max = 0;
    this.spent = false;
    this.loadStrain = 0;
    this.wind = { threshold: 10, endureThreshold: 10, exempt: false, due: false };
    this.fittedHarness = false;
    this.fittedCount = 0;
    this.clatter = false;
    this.speed = this.details.ancestry.speed;
    this.moveSpeed = this.speed;
    this.step = 0;
    this.rush = 0;
    this.leap = { 1: 0, 2: 0, 3: 0 };
    this.crawl = 0;
    this.woundCount = 0;
    this.melee = { rank: "untrained", proficiency: 0, dice: 1 };
    this.ranged = { rank: "untrained", proficiency: 0, dice: 1 };
    this.reactions = { owned: {}, intercept: false, rigid: false, blocked: null };
    this.attackModifiers = [];
    this.ranges = [];
  }

  /* -------------------------------------------- */

  /** @override */
  prepareDerivedData() {
    // The rule index first (0.9.0), so every pass below can read it; prepareDefenses does (0.10.0),
    // and it needs the Constellations' ranks final too, hence the order.
    this._prepareRules();
    prepareConstellations(this);
    prepareAttributes(this);
    prepareArmor(this);
    this._prepareWounds();
    prepareDefenses(this);
    // Wind needs both Load Strain (prepareArmor) and the Endure Threshold (prepareDefenses) final.
    // Each pass is its own module under ./character/, headed with what it reads and writes; this
    // list is the one place the order lives.
    prepareWind(this);
    prepareVigor(this);
    prepareActions(this);
    prepareOffense(this);
    // Every ring the map can draw (0.5.1): the reach bands derived just above and the auras of
    // the Talents owned. Last, because Total Reach and Unwieldy are read from the offense pass.
    this.ranges = rangesOf(this.parent);
  }

  /* -------------------------------------------- */


  /** @override */
  armorOnZone(zone) {
    return this.worn?.[zone] ?? null;
  }

  /* -------------------------------------------- */

  /**
   * The Strike Attribute for a weapon (PHB v4.21, The Attack): Melee is Might, or Agility for a
   * Finesse weapon; Ranged is Agility, or Might for a thrown weapon (a Finesse dagger thrown is
   * Might, the book's words read literally; ruling 129). "A Strike made as part of another
   * Maneuver ... If that Maneuver's Key Attribute has a higher bonus than the Strike's normal
   * Attribute, you may use it instead": the roll dialog offers the owned Talents and Maneuvers
   * that have one (`maneuverChoicesFor`), and the one chosen is passed here. Through v4.15 the
   * substitute was a Combat Style's Key Attribute, written on the weapon; a Style is a group with
   * no Attribute of its own to lend since v4.21. Damage still adds Might where the Strike allows
   * it; this is the attack roll only.
   * @param {Item} weapon
   * @param {object} [options]
   * @param {boolean} [options.thrown=false]  The weapon leaves the hand this Strike.
   * @param {Item|null} [options.maneuver]    The Maneuver the Strike is part of, when the player chose one.
   * @returns {{attribute: string, mod: number, source: "weapon"|"maneuver", maneuver: string|null}}
   */
  strikeAttributeFor(weapon, { thrown = false, maneuver = null } = {}) {
    const natural = thrown ? "might" : (weapon?.system?.attackAttribute ?? "might");
    const result = { attribute: natural, mod: this.attributes[natural]?.mod ?? 0, source: "weapon", maneuver: null };
    const attribute = maneuver ? this.maneuverAttributeOf(maneuver) : null;
    if (!attribute) return result;
    const mod = this.attributes[attribute]?.mod ?? 0;
    if (mod > result.mod) return { attribute, mod, source: "maneuver", maneuver: maneuver.name };
    return result;
  }

  /**
   * A Maneuver's Key Attribute (PHB v4.21): for a Talent, the Attribute it feeds, else its
   * Constellation's; for an action Item, the Constellation its check names, else nothing. A
   * passive Talent is not a Maneuver and has none.
   * @param {Item} item
   * @returns {string|null}  An Attribute key, or null.
   */
  maneuverAttributeOf(item) {
    if (!item?.system) return null;
    if (item.type === "talent") {
      if ((item.system.cost ?? "passive") === "passive") return null;
      const own = item.system.attribute;
      if (own in SW.ATTRIBUTES) return own;
      const slug = item.system.constellation;
      const fromSky = this.constellations[slug]?.attribute ?? SW.getConstellation(slug)?.attribute;
      return (fromSky in SW.ATTRIBUTES) ? fromSky : null;
    }
    if (item.type === "action") {
      // The plan (0.34.0): the row's `[CHECK ...]` block, else the stored fields. A Maneuver
      // whose check is a choice of Constellations, or a Relevant Check, lends no one Attribute.
      const plan = item.system.checkPlan;
      const slug = plan
        ? ((plan.enabled && !plan.relevant && (plan.rolls.length === 1)) ? plan.rolls[0].slug : "")
        : (item.system.check?.enabled ? item.system.check.constellation : "");
      if (!slug) return null;
      const attribute = this.constellations[slug]?.attribute ?? SW.getConstellation(slug)?.attribute;
      return (attribute in SW.ATTRIBUTES) ? attribute : null;
    }
    return null;
  }

  /**
   * The Maneuvers a Strike with this weapon could be part of to better effect (PHB v4.21): every
   * owned Talent and action Item whose Key Attribute's bonus beats the weapon's own Strike
   * Attribute. Offered in the roll dialog; the Maneuver's Requirements are the table's to hold
   * ("provided you meet all of the Maneuver's Requirements"), as the dialog says.
   * @param {Item} weapon
   * @param {{thrown?: boolean}} [options]
   * @returns {Array<{id: string, name: string, attribute: string, mod: number}>}
   */
  maneuverChoicesFor(weapon, { thrown = false } = {}) {
    const natural = this.strikeAttributeFor(weapon, { thrown });
    const out = [];
    for (const item of this.parent.items) {
      if (!["talent", "action"].includes(item.type)) continue;
      const attribute = this.maneuverAttributeOf(item);
      if (!attribute) continue;
      const mod = this.attributes[attribute]?.mod ?? 0;
      if (mod <= natural.mod) continue;
      out.push({ id: item.id, name: item.name, attribute, mod });
    }
    return out.sort((a, b) => (b.mod - a.mod) || a.name.localeCompare(b.name));
  }

  /* -------------------------------------------- */

  /**
   * The Proficiency that applies to a named Constellation, and the Attribute it keys off.
   * Untrained is a real answer, not an error: it is simply +0 Proficiency. A group answers with
   * its parent's rank (PHB v4.21), since that is the rank its entry wears; the Origin
   * (SW.ORIGIN_SLUG) answers from the virtual Constellation the pass derived, so a rule's "if
   * Origin is Expert" reads the shared rank.
   * @param {string} slug
   * @returns {{rank: string, proficiency: number, attribute: string, points: number, name: string}}
   */
  proficiency(slug) {
    if ((slug === SW.ORIGIN_SLUG) && this.origin) {
      return { rank: this.origin.rank, proficiency: this.origin.bonus, attribute: "", points: this.origin.points, name: this.origin.name };
    }
    const entry = this.constellations[slug];
    if (entry) {
      return {
        rank: entry.rank,
        proficiency: entry.bonus,
        attribute: entry.attribute,
        points: entry.points,
        name: entry.name
      };
    }
    const meta = SW.getConstellation(slug);
    return { rank: "untrained", proficiency: 0, attribute: meta.attribute, points: 0, name: meta.name };
  }
}

/* -------------------------------------------- */
/*  NPC                                         */
/* -------------------------------------------- */

/**
 * Adversaries are written Threshold-first, because the players roll everything. An NPC's Attack
 * Thresholds are what a player's Defense roll is measured against, and its Defense Thresholds are
 * what a player's attack roll is measured against.
 */
export class SwNpcData extends SwActorData {
  static defineSchema() {
    return Object.assign(commonActorFields(), {
      /** Vigor, entered directly. `max` is stored: there is no Ancestry and Calling to derive it from. */
      vigor: new fields.SchemaField({
        value: new fields.NumberField({ required: true, integer: true, min: 0, initial: 10 }),
        max: new fields.NumberField({ required: true, integer: true, min: 0, initial: 10 }),
        temp: new fields.NumberField({ required: true, integer: true, min: 0, initial: 0 })
      }),

      thresholds: new fields.SchemaField(
        Object.keys(SW.DEFENSES).reduce((obj, d) => {
          obj[d] = new fields.NumberField({ required: true, integer: true, initial: 10 });
          return obj;
        }, {
          initiative: new fields.NumberField({ required: true, integer: true, initial: 10 })
        })
      ),

      /**
       * THE NUMBERS IT CHECKS WITH (0.34.0; ruling 341; Mike, by question: "A number for each
       * Skill"). An adversary rolls nothing against a player's character: when it uses a Maneuver
       * on one, the player rolls a Defense against the adversary's number for the Constellation
       * the Maneuver rolls (`[CHECK Athletics vs Evade or Guard]`: its Athletics). Typed as a
       * Threshold, like its Defenses, by Constellation slug; a Constellation with nothing typed
       * reads as 10. An object written by dotted keys (`system.checks.athletics`), as the auras'
       * switches are, so a Skill added to the sheets later needs no schema change.
       */
      checks: new fields.ObjectField({ initial: {} }),

      /** Feet per Move. Never null (0.49.1, the review): a cleared box is no Speed of 0, which is typed. */
      speed: new fields.NumberField({ required: true, nullable: false, integer: true, min: 0, initial: SW.DEFAULT_SPEED }),

      /** Some creatures have more or fewer than six actions a round (PHB v4.10). */
      actionsPerRound: new fields.NumberField({
        required: true, integer: true, min: 0, max: SW.ACTIONS_MAX, initial: SW.ACTIONS_PER_ROUND
      }),

      /** Extra Wound capacity from a creature template such as Elite or Boss. */
      woundBonus: new fields.NumberField({ required: true, integer: true, min: 0, initial: 0 }),

      // Protection is entered directly on an adversary; there is no armor paperwork. The Zone's
      // material went with the material-weakness step in PHB v4.21 (ruling 149).
      zones: new fields.SchemaField(
        Object.keys(SW.ZONES).reduce((obj, z) => {
          obj[z] = zoneFields({
            protection: new fields.NumberField({ required: true, integer: true, min: 0, initial: 0 })
          });
          return obj;
        }, {})
      ),

      details: new fields.SchemaField({
        creatureType: new fields.StringField({ initial: "" }),
        senses: new fields.StringField({ initial: "" }),
        languages: new fields.StringField({ initial: "" }),
        source: new fields.StringField({ initial: "" }),
        biography: new fields.HTMLField({ initial: "" }),
        notes: new fields.HTMLField({ initial: "" })
      })
    });
  }

  /* -------------------------------------------- */

  /** @override */
  prepareBaseData() {
    this.spent = false;
    this.woundCount = 0;
    this.moveSpeed = this.speed;
    this.reactions = { owned: {}, intercept: true, rigid: true, blocked: null };
    this.ranges = [];
  }

  /* -------------------------------------------- */

  /** @override */
  prepareDerivedData() {
    // The rule index first (0.9.0), as on a character: an adversary's Talents and attacks may carry rules too.
    this._prepareRules();
    this.vigor.value = Math.clamp(this.vigor.value, 0, this.vigor.max);
    this.vigor.pct = this.vigor.max ? Math.round((this.vigor.value / this.vigor.max) * 100) : 0;
    this.spent = this.vigor.value === 0;
    this.reach = SW.SIZES[this.size]?.reach ?? 2;
    this.space = SW.SIZES[this.size]?.space ?? 3;
    // How tall the space stands (0.42.0, ruling 442), for the sheet; the measure asks again with the token.
    this.tall = SW.bodyHeight(this.size);

    // There is no Multiple Attack Penalty in v4.10: an adversary's second swing costs it actions,
    // not accuracy, so each attack carries one Threshold.
    this.attacks = this.parent.items
      .filter(i => (i.type === "action") && i.system.attack?.enabled)
      .map(i => ({
        id: i.id,
        name: i.name,
        img: i.img,
        threshold: i.system.attack.threshold,
        damage: i.system.attack.damage,
        damageType: i.system.attack.damageType,
        reach: i.system.attack.reach,
        traits: i.system.traits
      }));

    for (const zone of Object.keys(SW.ZONES)) {
      const z = this.zones[zone];
      z.key = zone;
      // An adversary's stored Protection is the raw armor number; its Zone bonus is applied only
      // in zoneProtection, so the two are the same here.
      z.armor = z.protection;
      z.label = SW.ZONES[zone].label;
      // What any damage meets (0.50.0): 0 on an Exposed Zone.
      z.effective = z.exposed ? 0 : z.protection;
    }
    this._prepareWounds();

    // Adversaries answer with Thresholds, but the sheet still speaks the same language.
    // THE CONDITIONS AN ADVERSARY HAS MOVE ITS NUMBERS (0.33.0; rulings 324 and 335; Mike, by
    // question: "Yes, adversaries too"). `base` is the Threshold the GM typed, which is what the
    // sheet's field edits and saves; `threshold` is the one IN EFFECT, the typed number with the
    // standing lines of the Conditions the creature has (an Off-Guard Bandit's Evade and Guard at
    // -2, a Frightened 2 one's four at -2), which is what every reader of an adversary's Defense
    // meets. Its own Talents stay unread, as they always were: `conditionModifiers` answers for
    // the Conditions alone. The lines that need the attack (Prone's +2 Evade against a ranged
    // Attack) are folded in where the attack is known (SwActor#defenseThresholdFor).
    this.defenses = {};
    for (const [key, def] of Object.entries(SW.DEFENSES)) {
      const base = this.thresholds[key];
      // The lines that COUNTED (0.36.0): one Condition counts once, so of its lines that reach
      // this number the stronger stands, and the sheet's hint lists that one alone.
      const { total: shift, applied: conditions } = SW.resolveModifiers(conditionModifiers(this.parent, { kind: "defense", slug: def.slug, item: null, staticOnly: true }));
      this.defenses[key] = {
        key,
        slug: def.slug,
        label: def.label,
        hint: def.hint,
        attribute: def.attribute,
        base,
        threshold: base + shift,
        mod: base + shift - 10,
        shift,
        conditions,
        unavailable: null
      };
    }
    // What the Conditions put on its attacks, standing (Frightened's and Fatigued's -N, Prone's
    // -2): read by `attackThreshold` and by its own die, and shown on the sheet's attack rows.
    const attackLines = SW.resolveModifiers(conditionModifiers(this.parent, { kind: "attack", slug: "", item: null, staticOnly: true }));
    this.attackModifiers = attackLines.applied;
    this.attackShift = attackLines.total;
    for (const attack of this.attacks) attack.inEffect = (Number(attack.threshold) || 0) + this.attackShift;
    const statuses = this.parent.statuses ?? new Set();
    // The Defenses the Conditions it has take away (0.38.0; module/rules/cannot.mjs), as a
    // character's are: a row's `[EFFECT CANNOT: evade]`, any of the four.
    const unusable = unusableDefenses(this.parent);
    for (const key of Object.keys(this.defenses)) this.defenses[key].unavailable = unusable[key] ?? null;

    // An adversary's Reactions are the GM's to declare, so every answer stands available unless
    // a Head Wound, or the Head's Critical Hit effect until a Recenter (0.26.0), forbids them. No
    // stance since 0.12.0: the GM chooses its Defense per attack.
    const head = this.zones.head.wounded ? SW.ZONE_CRITICALS.head.first
      : (this.zones.head.critical ? SW.ZONE_CRITICALS.head.effect : null);
    // A Condition whose row carries a `MUST` blocks them too (0.45.0, ruling 491).
    const held = blockedByMust(this.parent, head);
    const blocked = head ?? held.blocked;
    const owned = blocked ? {} : ownedReactions(this.parent);
    this.reactions = { owned, rigid: true, blocked, blockedBy: held.by };
    for (const key of Object.keys(SW.REACTIONS)) this.reactions[key] = key in owned;

    // Movement. The stored `speed` is the creature's own, as typed; `moveSpeed` is what its
    // Conditions (0.49.0: Slowed) and its Legs allow, and the stored number is never written.
    this._prepareMovement(this.speed, 0);
    // Conscious is "not Unconscious and not Dead" (0.50.0): Dying no longer knocks a creature out
    // (the book as edited; only the Head's final Wound does). Through 0.49.2 it also asked Dying.
    this.conscious = !statuses.has("unconscious") && !statuses.has("dead");
    // Every ring the map can draw (0.5.1): reach from the attacks above, and the auras of any
    // Talent or Maneuver the adversary owns.
    this.ranges = rangesOf(this.parent);
  }

  /* -------------------------------------------- */
  /*  The numbers it checks with (0.34.0)         */
  /* -------------------------------------------- */

  /**
   * The number TYPED for a Constellation (ruling 341): `system.checks.<slug>`, 10 when nothing is
   * typed; a Defense's own typed Threshold when the Constellation is a Defense. The GM's own die
   * for the adversary takes its bonus from this (the number less 10), and never from the number
   * in effect, since the die adds the Conditions' lines itself (dice/check/modifiers.mjs).
   * @param {string} slug
   * @returns {number}
   */
  checkBase(slug) {
    if (SW.DEFENSES[slug]) return Number(this.thresholds?.[slug]) || 10;
    return adversaryCheck(this.checks?.[slug]).base;
  }

  /**
   * The number IN EFFECT for a Constellation: the typed one with what the creature's Conditions
   * put on a check (Frightened's -N), which is what a player's Defense roll is read against when
   * this adversary uses a Maneuver on their character (documents/cards/check-request.mjs).
   * @param {string} slug
   * @returns {{base: number, threshold: number, shift: number, conditions: object[]}}
   */
  checkNumber(slug) {
    const { total: shift, applied: conditions } = SW.resolveModifiers(conditionModifiers(this.parent, { kind: "check", slug: String(slug ?? ""), item: null }));
    return { ...adversaryCheck(this.checkBase(slug), shift), conditions };
  }
}
