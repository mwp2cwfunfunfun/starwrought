/**
 * The action data model (a Maneuver, an Activity, or an adversary's attack). Shared pieces:
 * cost.mjs, aura.mjs, rules.mjs. The layout is item.mjs's: one file per type, and no type file
 * imports another.
 */

import * as SW from "../../config.mjs";
import { SwItemData, describedFields } from "./base.mjs";
import { costFields, migrateCost, prepareCost } from "./cost.mjs";
// `migrateAuraVisible` was called below and never imported from 0.17.0 to 0.22.0, so this model's
// `migrateData` threw a ReferenceError on every document, which Foundry logs and swallows: the
// base model's migration never ran for a Maneuver.
import { auraFields, prepareAura, applyAuraRule, migrateAuraVisible } from "./aura.mjs";
import { rulesFields, prepareRules } from "./rules.mjs";
import { planOf } from "../../rules/check.mjs";
import { activityPlanOf } from "../../rules/activity.mjs";

const fields = foundry.data.fields;

/* -------------------------------------------- */
/*  Action                                      */
/* -------------------------------------------- */

/**
 * A Maneuver or Activity: Move, Recenter, Seek, or an adversary's claw. When `attack.enabled`
 * is set this is something a creature does to a player character, so it carries an Attack
 * Threshold rather than an attack bonus, and the player rolls a Defense against it.
 */
export class SwActionData extends SwItemData {
  static defineSchema() {
    return Object.assign(describedFields(), costFields("1"), {
      category: new fields.StringField({ initial: "" }),
      /** On every character's Maneuvers tab, whether or not the character owns a copy. */
      basic: new fields.BooleanField({ initial: false }),
      prerequisites: new fields.StringField({ initial: "" }),
      requirements: new fields.StringField({ initial: "" }),
      trigger: new fields.StringField({ initial: "" }),
      /**
       * The four columns Mike added to the action sheets on 2026-11-08 (0.20.0; PHB v4.24's
       * Chapter 8 and Skill action tables): Frequency ("Once per round"), Range ("15 feet"),
       * Target, and an Endeavor's Duration ("7 days"; the Downtime panel's clock, which read
       * `requirements` through 0.19.0). Strings the sheet and the card print when set.
       */
      frequency: new fields.StringField({ initial: "" }),
      range: new fields.StringField({ initial: "" }),
      target: new fields.StringField({ initial: "" }),
      duration: new fields.StringField({ initial: "" }),
      /** The rules text. `description` is the flavour line above it. */
      effect: new fields.HTMLField({ initial: "" }),
      /**
       * The Automation column of the actions workbooks, and the rules read from it (0.9.0). The
       * field has carried the cell since 0.5.x, as prose nothing acted on; it is the framework's
       * column now, the same column as a Talent's, parsed with the same grammar. See rulesFields.
       */
      ...rulesFields(),
      /** The "within N feet" of the Effect, drawn on the map (0.5.1). */
      ...auraFields(),
      /** Rolled as a check: which Constellation, and which Defense it is measured against. */
      check: new fields.SchemaField({
        enabled: new fields.BooleanField({ initial: false }),
        constellation: new fields.StringField({ initial: "" }),
        defense: new fields.StringField({ initial: "" })
      }),
      /**
       * An Exploration Mode Activity's part in the road (0.7.2; party-sheet-plan.md, part 8;
       * ruling 104), written by assets/build_foundry.mjs from the row's Movement Speed, Check and
       * Initiative columns in data/activities.xlsx (0.20.0; the roster's `explorationActions` rows
       * through 0.19.0) and blank on every other action. `travel` is the row's
       * Speed word, lowercased, a key of SW.ACTIVITY_SPEEDS; `check` is the slug of the
       * Constellation the Activity rolls now (Search's Awareness, Look Harmless's Guile), "" when it
       * rolls nothing, or SW.ACTIVITY_CHOICE for the member's own pick (Investigate); `initiative`
       * is the same for the Constellation it rolls for Initiative, "" meaning Awareness, the
       * default; `effect` is what Begin the encounter does for it beyond the Initiative
       * Constellation, a key of SW.EXPLORATION_EFFECTS set by the row's name (scout, defend) or "".
       * The Party Sheet reads all of it from the Item and never from a table of its own, so a row
       * Mike adds to the workbook ships here with no code (the plan's risk 9). `blank: true` is said
       * outright on the two choice fields: a StringField with choices refuses "" by default, and ""
       * is the value every Maneuver carries.
       */
      exploration: new fields.SchemaField({
        travel: new fields.StringField({
          required: true, blank: true, choices: ["", ...Object.keys(SW.ACTIVITY_SPEEDS)], initial: ""
        }),
        check: new fields.StringField({ initial: "" }),
        initiative: new fields.StringField({ initial: "" }),
        effect: new fields.StringField({
          required: true, blank: true, choices: ["", ...Object.keys(SW.EXPLORATION_EFFECTS)], initial: ""
        })
      }),
      /** An adversary's attack, expressed the way the players meet it. */
      attack: new fields.SchemaField({
        enabled: new fields.BooleanField({ initial: false }),
        threshold: new fields.NumberField({ required: true, integer: true, initial: 10 }),
        damage: new fields.StringField({ initial: "1d6" }),
        damageType: new fields.StringField({
          required: true, choices: Object.keys(SW.DAMAGE_TYPES), initial: "bludgeoning"
        }),
        reach: new fields.NumberField({ required: true, integer: true, min: 0, initial: 2 }),
        armorPiercing: new fields.NumberField({ required: true, integer: true, min: 0, initial: 0 })
      }),
      /** Degrees of success text, printed on the card. */
      outcomes: new fields.SchemaField({
        critSuccess: new fields.StringField({ initial: "" }),
        success: new fields.StringField({ initial: "" }),
        fail: new fields.StringField({ initial: "" }),
        critFail: new fields.StringField({ initial: "" })
      })
    });
  }

  /** @inheritdoc */
  static migrateData(source) {
    return super.migrateData(migrateAuraVisible(migrateCost(source, "action")));
  }

  prepareDerivedData() {
    prepareCost(this);
    /** A Maneuver of three or more actions is Prepared: two now (PHB v4.24), the rest at your next Opportunity. */
    this.prepared = this.costValue >= SW.PREPARED_THRESHOLD;
    applyAuraRule(this);
    prepareAura(this);
    // The road (0.7.2, ruling 104): the Activity's Travel Speed multiplier, 1 for anything that is
    // not an Activity (a Maneuver's `travel` is ""), and whether this is an Exploration Mode
    // Activity at all, which is its folder in the pack and its `category` here. The Party Sheet
    // reads both from the Item.
    this.exploration.multiplier = SW.ACTIVITY_SPEEDS[this.exploration.travel]?.multiplier ?? 1;
    this.isExploration = this.category === "Exploration Mode";
    // An Endeavor (PHB v4.24, Chapter 8; a Downtime Mode Item, 0.20.0) the same way, for the
    // Downtime panel's list.
    this.isDowntime = this.category === "Downtime Mode";
    prepareRules(this);
    // THE CHECK THIS MANEUVER ROLLS (0.34.0; rules/check.mjs): the row's `[CHECK ...]` block when
    // it has one, else the three stored fields above, as the build has always written them. Every
    // reader asks this plan, so a world Item whose Automation box gains or loses a block follows
    // at once, with no build: `{ enabled, declared, relevant, rolls, defenses, threshold, extra }`.
    this.checkPlan = planOf(this.rules, this.check);
    // AN ACTIVITY'S PART IN THE ROAD (0.41.0; rules/activity.mjs; rulings 429 to 440): its Travel
    // Speed, the check it rolls, the Constellation it OFFERS for Initiative and what it gives the
    // other members when the encounter begins. The row's blocks win (`[TRAVEL SPEED half]`,
    // `[CHECK Endure]`, `[INIT OPTION Endure]`, `[EFFECT INIT: 1 situation; FOR: allies]`); a row
    // with none is read from the `exploration` fields above, as the build stored them from the
    // columns. helpers/party.mjs `explorationOf` returns it, so a world Activity whose Automation
    // box carries the blocks works with no build. Null on anything that is no Activity.
    this.activityPlan = this.isExploration ? activityPlanOf(this.rules, this.exploration, this.check) : null;
    if (this.activityPlan) {
      this.exploration.multiplier = SW.ACTIVITY_SPEEDS[this.activityPlan.travel]?.multiplier ?? 1;
    }
  }

  /** The rules, when the action has them written separately from its flavour. */
  get chatDescription() {
    return this.effect || this.description;
  }
}
