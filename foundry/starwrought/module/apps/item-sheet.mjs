/**
 * One sheet for every kind of Item. The Details part branches on the Item type rather than
 * registering eight nearly identical Applications.
 *
 * Since 0.17.0 the Effects tab is left off a Talent, a Constellation and an action: their
 * behaviour is the Automation cell's (the rules framework), and an Active Effect on one of them
 * was a second, unread path. The physical Items and the chassis keep it. The Automation panel
 * carries a Grammar button that opens the shipped Automation Grammar journal (`rulesJournal`).
 */

import * as SW from "../config.mjs";
import { enabledConstellations } from "../helpers/content.mjs";
import { openRulesPage } from "../documents/chat.mjs";
import { promptForChoice } from "./chargen.mjs";
import { checkWords, planOf } from "../rules/check.mjs";
// 0.40.0: what the system's own code runs for a row, and whether the row says so itself.
import { nativeOf, paidElsewhere } from "../rules/cost.mjs";
import { reactionRunBy, postureDefenseOf } from "../helpers/answers.mjs";
import { POSTURE_WORD, MANEUVER_FAMILY, nativeEntry, writtenWord, cellRunWordOf } from "../rules/native.mjs";
// 0.46.0: a row that sets the Bind, and a row named for a word that is run by its own cell.
import { isBindLine, bindLineProblems } from "../rules/applied.mjs";
import { isInitLine, giftProblem } from "../rules/activity.mjs";
// 0.44.0: what a row's `[LIMIT ...]` block says that nothing then does, for the notes under As read.
import { limitsWritten, COUNTED_NATIVES } from "../rules/limit.mjs";

const { HandlebarsApplicationMixin } = foundry.applications.api;
const { ItemSheetV2 } = foundry.applications.sheets;

export class SwItemSheet extends HandlebarsApplicationMixin(ItemSheetV2) {
  /** @inheritdoc */
  static DEFAULT_OPTIONS = {
    classes: ["starwrought", "sheet", "item"],
    position: { width: 560, height: 620 },
    window: { resizable: true },
    form: { submitOnChange: true, closeOnSubmit: false },
    actions: {
      editImage: SwItemSheet.#onEditImage,
      addTrait: SwItemSheet.#onAddTrait,
      removeTrait: SwItemSheet.#onRemoveTrait,
      addRequirement: SwItemSheet.#onAddRequirement,
      removeRequirement: SwItemSheet.#onRemoveRequirement,
      effectCreate: SwItemSheet.#onEffectCreate,
      effectEdit: SwItemSheet.#onEffectEdit,
      effectDelete: SwItemSheet.#onEffectDelete,
      chooseValue: SwItemSheet.#onChooseValue,
      castSpell: SwItemSheet.#onCastSpell,
      rulesJournal: SwItemSheet.#onRulesJournal
    }
  };

  /** @inheritdoc */
  static PARTS = {
    header: { template: "systems/starwrought/templates/item/header.hbs" },
    tabs: { template: "templates/generic/tab-navigation.hbs" },
    description: { template: "systems/starwrought/templates/item/description.hbs", scrollable: [""] },
    details: { template: "systems/starwrought/templates/item/details.hbs", scrollable: [""] },
    effects: { template: "systems/starwrought/templates/item/effects.hbs", scrollable: [""] }
  };

  /** @inheritdoc */
  static TABS = {
    primary: {
      initial: "description",
      labelPrefix: "STARWROUGHT.Tab",
      tabs: [
        { id: "description", icon: "fa-solid fa-align-left" },
        { id: "details", icon: "fa-solid fa-sliders" },
        { id: "effects", icon: "fa-solid fa-wand-sparkles" }
      ]
    }
  };

  /* -------------------------------------------- */
  /*  Parts and tabs                              */
  /* -------------------------------------------- */

  /**
   * Item types whose window has no Effects tab (0.17.0): what a Talent, a Constellation or a
   * Maneuver does is its Automation cell's, read by the rules framework, so an Active Effect on one
   * of them would be a second path nothing in the system reads. Weapons, armor, shields, gear and
   * the chassis keep the tab.
   */
  static NO_EFFECTS_TAB = Object.freeze(["talent", "constellation", "action"]);

  /** Does this Item's window carry the Effects tab? */
  get hasEffectsTab() {
    return !SwItemSheet.NO_EFFECTS_TAB.includes(this.document.type);
  }

  /** @inheritdoc. The Effects part is not rendered for the three automated types. */
  _configureRenderParts(options) {
    const parts = super._configureRenderParts(options);
    if (!this.hasEffectsTab) delete parts.effects;
    return parts;
  }

  /** @inheritdoc. And its tab is not offered; "description" stays the initial tab. */
  _getTabsConfig(group) {
    const config = super._getTabsConfig(group);
    if (!config || this.hasEffectsTab) return config;
    return { ...config, tabs: config.tabs.filter(t => t.id !== "effects") };
  }

  /* -------------------------------------------- */

  /**
   * Item types that are the book's rather than the player's: a non-GM user opens their sheet to
   * read, never to edit (0.5.1, T15). A Talent's build-time choice is still the owner's to answer,
   * through the dialog that asks when the Talent arrives, or the Choose control this sheet keeps
   * for the owner when that dialog was declined. Gear and Maneuvers stay the owner's to edit: a
   * player renames their own sword.
   */
  static READ_ONLY_FOR_PLAYERS = Object.freeze(["talent", "constellation", "chassis"]);

  /** Is this sheet read-only for this user only because of what the Item is, not who owns it? */
  get lockedForPlayer() {
    return !game.user.isGM && SwItemSheet.READ_ONLY_FOR_PLAYERS.includes(this.document.type);
  }

  /**
   * @inheritdoc
   * False for a player on a Talent, Constellation or Chassis: DocumentSheetV2 then disables every
   * form element on render and refuses the form's submission, and the templates hide the add and
   * delete controls behind `editable`.
   */
  get isEditable() {
    if (!super.isEditable) return false;
    return !this.lockedForPlayer;
  }

  /**
   * A player's Talent sheet is read-only, but its build-time choice is still the owner's to
   * answer: ask the arrival question again and write that one field through the document, not
   * the form. The control is an anchor, not a form element, so DocumentSheetV2's disabling pass
   * leaves it clickable (review, 2026-10-01).
   */
  static async #onChooseValue() {
    const item = this.document;
    if (!item.isOwner || (item.type !== "talent") || !item.system.choice?.prompt) return;
    const { loadChargenContent } = await import("../helpers/chargen-data.mjs");
    await loadChargenContent();
    const value = await promptForChoice(item.system.choice.prompt, item.name);
    if (value) await item.update({ "system.choice.value": value });
  }

  /** @inheritdoc */
  async _prepareContext(options) {
    const context = await super._prepareContext(options);
    const item = this.document;

    Object.assign(context, {
      item,
      system: item.system,
      fields: item.system.schema.fields,
      editable: this.isEditable,
      lockedForPlayer: this.lockedForPlayer,
      canAnswerChoice: this.lockedForPlayer && item.isOwner && !!item.system.choice?.prompt,
      config: SW,
      SW,
      type: item.type,
      typeLabel: game.i18n.localize(CONFIG.Item.typeLabels[item.type] ?? item.type),
      isTalent: item.type === "talent",
      isConstellation: item.type === "constellation",
      isChassis: item.type === "chassis",
      isWeapon: item.type === "weapon",
      isArmor: item.type === "armor",
      isShield: item.type === "shield",
      isGear: item.type === "gear",
      isAction: item.type === "action",
      isPhysical: SW.PHYSICAL_TYPES.includes(item.type),
      // The Automation panel (0.9.0; ruling 118): the data model's view of the stored rules for its
      // "As read" list (prepareRules in module/data/items/rules.mjs), passed by name so the template
      // does not reach through `system` for a derived value. Which types show the panel is decided
      // by which details/<type>.hbs includes details/automation.hbs (0.10.1): the three whose models
      // carry `automation` and `rules`, and the engine collects from the same three.
      ruleLines: item.system.ruleLines ?? []
    });

    // The check a Maneuver rolls, when its Automation box declares it (0.34.0): shown in the
    // check panel, whose three fields are then the fallback and are not edited.
    const plan = (item.type === "action") ? item.system.checkPlan : null;
    context.declaredCheck = plan?.declared
      ? {
        words: checkWords(plan, slug => SW.getConstellation(slug)?.name ?? ""),
        twice: plan.extra > 0
      }
      : null;

    // RUN BY THE SYSTEM (0.40.0; ruling 416). A row the system's own code runs says so with a
    // `[RESOLVE <word>]` block; one that carries none is still known by its name (a Maneuver, a
    // Reaction Talent), by being its Constellation's Root, or by the general Posture rule. The
    // Automation panel says which, and what to write, so the fallback is never invisible. It is
    // asked for whoever holds the Item: an adversary's own Reload row is a plain Maneuver, so it
    // gets no note. Two things a block can say that nothing then does are said here too (the
    // review): a second RESOLVE block on the row, and `posture` on a Talent of no Defense.
    const runNotes = [];
    const resolves = (item.system.rules ?? []).filter(rule => rule && !rule.error && (rule.kind === "resolve"));
    const native = (item.type === "action") ? nativeOf(item, { actorType: item.actor?.type ?? "character" }) : null;
    // (0.48.0: a row the system SETTLES after its roll, Seek, Hide and Point Out, is run by its
    // word as much as any, and says so the same way.)
    const runBy = (native && (native.runs || native.elsewhere || native.awareness)) ? { word: native.word, how: native.declared ? "declared" : "name" }
      : (item.type === "talent") ? reactionRunBy(item) : null;
    // A ROW THAT SETS THE BIND, AND A CELL THAT HAS NOT TAKEN OVER YET (0.46.0; the review). A
    // row named for a word that gives way to its cell (Gain Control), which has begun to say
    // for itself what it does (a CHECK block, or a line that sets the Bind) and does not yet
    // say both: the system's own code still runs it, by its name, and reads none of that. Said
    // in place of the plain "run by its name" note, which would tell the author to write the
    // RESOLVE block they are on the way to replacing.
    const readRules = (item.system.rules ?? []).filter(rule => rule && !rule.error);
    const bindLines = (item.type === "action") ? readRules.filter(rule => (rule.kind === "apply") && isBindLine(rule)) : [];
    const cellPending = (item.type === "action") && !!native && !native.declared && !!nativeEntry(native.word)?.cell
      && (readRules.some(rule => rule.kind === "check") || (bindLines.length > 0));
    if (runBy && (runBy.how !== "declared") && !cellPending) {
      runNotes.push({
        key: { name: "STARWROUGHT.Rules.runByName", root: "STARWROUGHT.Rules.runByRoot", rule: "STARWROUGHT.Rules.runByRule" }[runBy.how],
        name: nativeEntry(runBy.word)?.name ?? runBy.word,
        block: `[RESOLVE ${writtenWord(runBy.word)}]`,
        warn: false
      });
    }
    if (resolves.length > 1) {
      const first = resolves[0];
      runNotes.push({
        key: "STARWROUGHT.Rules.resolveTwice",
        name: nativeEntry(first.what)?.name ?? String(first.what ?? ""),
        block: `[RESOLVE ${writtenWord(first.what)}]`,
        warn: true
      });
    }
    if ((item.type === "talent") && (runBy?.how === "declared") && (runBy.word === POSTURE_WORD) && !postureDefenseOf(item)) {
      runNotes.push({ key: "STARWROUGHT.Rules.postureNowhere", name: "", block: `[RESOLVE ${POSTURE_WORD}]`, warn: true });
    }
    // RUN BY ITS OWN CELL (0.46.0; ruling 508). A row named for a word the system runs, whose
    // cell declares its own check and sets the Bind, with no RESOLVE block, is run by what its
    // cell says (Gain Control). Said here, with the block that hands it back to the system's
    // own code; and a cell that has only begun says what it still lacks, in amber.
    if (item.type === "action") {
      const byCell = cellRunWordOf(item, MANEUVER_FAMILY);
      if (byCell) {
        runNotes.push({ key: "STARWROUGHT.Rules.runByCell", name: byCell.name, block: `[RESOLVE ${writtenWord(byCell.word)}]`, warn: false });
      }
      if (cellPending) {
        runNotes.push({ key: "STARWROUGHT.Rules.cellNotYet", name: nativeEntry(native.word)?.name ?? native.word, block: `[RESOLVE ${writtenWord(native.word)}]`, warn: true });
      }
      // A ROW THAT SETS THE BIND (0.46.0; rulings 503 and 510). Its Bind lines are read from the
      // card of its own check, so each of these leaves them unread and is said: the system's own
      // code runs the row, another act pays for it, the row rolls no check, or two lines set
      // the Bind on one result.
      if (bindLines.length) {
        const block = String(bindLines[0].text ?? "");
        if (cellPending) {
          // Said above, with what the cell still lacks.
        } else if (native?.runs) {
          runNotes.push({ key: "STARWROUGHT.Rules.bindLineUnread", name: native.name ?? nativeEntry(native.word)?.name ?? native.word, block, warn: true });
        } else if (paidElsewhere(item)) {
          runNotes.push({ key: "STARWROUGHT.Rules.bindLineElsewhere", name: "", block, warn: true });
        } else if (!(item.system.checkPlan ?? planOf(item.system.rules, item.system.check)).enabled) {
          runNotes.push({ key: "STARWROUGHT.Rules.bindNeedsCheck", name: "", block, warn: true });
        }
        for (const problem of bindLineProblems(item.system.rules)) {
          runNotes.push({ key: "STARWROUGHT.Rules.bindLineProblem", name: problem, block, warn: true });
        }
      }
    }
    // THE ACTIVITY WORDS (0.41.0; rulings 429 to 440). `[TRAVEL SPEED ...]` and `[INIT OPTION ...]`
    // are read off an Exploration Activity and nothing else, and no kind can tell one from a
    // Maneuver while it parses, so a block on any other action says here that nothing reads it
    // (the build refuses such a row; a world Item is never built). On an Activity an INIT line is
    // its gift to the party when the encounter begins, never a bonus on its owner's rolls: said
    // too, with why when the line carries a part an Activity cannot read.
    if (item.type === "action") {
      const own = (item.system.rules ?? []).filter(rule => rule && !rule.error);
      if (!item.system.isExploration) {
        for (const rule of own.filter(r => (r.kind === "travel") || (r.kind === "initiative"))) {
          runNotes.push({ key: "STARWROUGHT.Rules.activityOnly", name: "", block: String(rule.text ?? ""), warn: true });
        }
      } else {
        for (const rule of own.filter(isInitLine)) {
          const problem = giftProblem(rule);
          runNotes.push(problem
            ? { key: "STARWROUGHT.Rules.activityGiftProblem", name: problem, block: String(rule.text ?? ""), warn: true }
            : { key: "STARWROUGHT.Rules.activityGift", name: "", block: String(rule.text ?? ""), warn: false });
        }
      }
      // HOW OFTEN (0.44.0; rulings 470 to 487; rules/limit.mjs). A `[LIMIT ...]` block counts a
      // Maneuver's uses and nothing else's; a row has one; it stands over the older `LIMIT:` on
      // the row's PERMIT or SUBORDINATE line; a `LIMIT:` after any other effect on the row is that
      // line's own count, whose round is the tracker's; and a row the system runs itself is not
      // counted yet, Pass alone excepted. Each is said here, since a world Item is never built.
      const written = limitsWritten(item.system.rules);
      if (written.blocks.length) {
        const block = String(written.blocks[0].text ?? "");
        const note = (key, warn, name = "") => runNotes.push({ key: `STARWROUGHT.Rules.${key}`, name, block, warn });
        if (item.system.isExploration || item.system.isDowntime) note("limitNotManeuver", true);
        if (written.blocks.length > 1) note("limitTwice", true);
        if (written.lines.length) note("limitOverLine", false);
        // Only where two ROUNDS are counted: the block's, from the use, and a line's, the tracker's.
        if ((written.blocks[0].per === "round") && written.others.some(rule => rule.limit?.per === "round")) note("limitTwoRounds", false);
        if (native && (native.runs || native.elsewhere) && !COUNTED_NATIVES.includes(native.word)) {
          note("limitNotCounted", true, nativeEntry(native.word)?.name ?? native.word);
        } else if (item.system.attack?.enabled) {
          note("limitNotCountedAttack", true);
        }
      }
    }
    context.runNotes = runNotes;

    // Choice lists, localized once here so the templates stay declarative.
    const costs = Object.fromEntries(Object.keys(SW.ACTION_COSTS).map(k => [k, costLabel(k)]));
    const ownSlug = item.type === "constellation" ? SW.constellationSlugOf(item) : null;
    // The selects offer what the spreadsheets enable (ruling 61), plus whatever this Item already
    // says: an owned Talent of a Constellation that has since been switched off still shows its
    // own Constellation rather than a blank, and saving the sheet does not silently move it.
    const enabled = enabledConstellations();
    const current = [item.system.constellation, item.system.check?.constellation];
    context.choices = {
      attributes: this.#choices(SW.ATTRIBUTES),
      categories: this.#choices(SW.CATEGORIES),
      tiers: Object.fromEntries(Object.entries(SW.TIERS).map(([k, v]) => [k, game.i18n.localize(v.label)])),
      zones: this.#choices(SW.ZONES),
      // The armor types (PHB v4.21's Type column; the select still writes `system.material`).
      materials: this.#choices(SW.ARMOR_TYPES),
      damageTypes: this.#choices(SW.DAMAGE_TYPES),
      handling: this.#choices(SW.HANDLING),
      // Where a thing you can carry is (held, worn, carried): the physical panel's select (0.10.1).
      states: this.#choices(SW.CARRY_STATES),
      // passive, then ⓿ through ❻, each labelled with its glyph (PHB v4.10, Symbols).
      costs,
      // A Reaction's own cost: the same keys, minus passive, since a Reaction is something you do.
      reactionCosts: Object.fromEntries(Object.entries(costs).filter(([k]) => k !== "passive")),
      costModes: {
        to: game.i18n.localize("STARWROUGHT.Field.costModeTo"),
        or: game.i18n.localize("STARWROUGHT.Field.costModeOr")
      },
      sizes: this.#choices(SW.SIZES),
      // The Weapon Groups the book names, offered (never imposed) on a gear Item's Ammunition
      // field (0.30.0): a typo there feeds nothing, and a homebrew group is still typed freely.
      weaponGroups: [...SW.WEAPON_GROUPS],
      defenses: this.#choices(SW.DEFENSES),
      // A spell's Threat and Delivery (PHB v4.21), for the Talent sheet's spell panel.
      threats: this.#choices(SW.THREATS),
      deliveries: this.#choices(SW.DELIVERIES),
      groups: Object.fromEntries(SW.WEAPON_GROUPS.map(g => [g, g])),
      constellations: Object.fromEntries(
        withCurrent(enabled, current)
          .sort((a, b) => a.name.localeCompare(b.name))
          .map(c => [c.slug, c.name])
      ),
      // A parent Constellation: Melee or Ranged today, listed first; anything but itself is allowed
      // so a third parent (the book promises Magic) needs no code change.
      parents: Object.fromEntries(
        withCurrent(enabled, [item.system.parentSlug])
          .filter(c => c.slug !== ownSlug)
          .sort((a, b) => (isParentSlug(b.slug) - isParentSlug(a.slug)) || a.name.localeCompare(b.name))
          .map(c => [c.slug, c.name])
      ),
      kinds: {
        ancestry: game.i18n.localize("STARWROUGHT.Chassis.ancestry"),
        bloodline: game.i18n.localize("STARWROUGHT.Chassis.bloodline"),
        culture: game.i18n.localize("STARWROUGHT.Chassis.culture"),
        background: game.i18n.localize("STARWROUGHT.Chassis.background"),
        calling: game.i18n.localize("STARWROUGHT.Chassis.calling")
      }
    };

    // A Talent's build-time question gets a real list where the system knows one.
    if (item.type === "talent" && item.system.choice?.prompt) {
      const { loadChargenContent, choiceOptions } = await import("../helpers/chargen-data.mjs");
      await loadChargenContent();
      const options = choiceOptions(item.system.choice.prompt);
      // Keep the Item's own answer even when the list no longer offers it (a Skill switched off
      // after it was chosen), as withCurrent does for the Constellation selects: the sheet submits
      // the whole form on every change, so a select showing blank would write "" and reopen the
      // question.
      const value = item.system.choice.value;
      if (options && value && !options.includes(value)) options.push(value);
      context.choiceOptions = options ? Object.fromEntries(options.map(o => [o, o])) : null;
    }

    const TextEditor = foundry.applications.ux.TextEditor.implementation;
    context.enrichedDescription = await TextEditor.enrichHTML(item.system.description ?? "", {
      relativeTo: item, rollData: item.getRollData()
    });
    context.enrichedEffect = await TextEditor.enrichHTML(item.system.effect ?? "", {
      relativeTo: item, rollData: item.getRollData()
    });
    context.enrichedSpecial = await TextEditor.enrichHTML(item.system.specialAbility ?? "", {
      relativeTo: item, rollData: item.getRollData()
    });
    // The Lore sheet's sections on a chassis (0.13.0), enriched like the description so a link in
    // the author's text works; an empty list leaves the panel off.
    context.loreSections = item.type === "chassis"
      ? await Promise.all((item.system.lore ?? []).filter(s => s.label || s.text).map(async s => ({
        label: s.label,
        text: await TextEditor.enrichHTML(s.text ?? "", { relativeTo: item, rollData: item.getRollData() })
      })))
      : [];

    // The parent's name, for the Constellation subline and the "counts toward" note. The field is
    // `parentSlug` (`parent` on a data model is the owning Item); the model derives `parentName`.
    if (item.type === "constellation" && item.system.parentSlug) {
      context.parentName = item.system.parentName || SW.getConstellation(item.system.parentSlug).name;
    }
    // The spell panel (PHB v4.21): the Cast buttons on an owned spell Talent, and the Defenses the
    // Threat permits when the sheet names none.
    if (item.type === "talent") {
      const threat = SW.THREATS[item.system.spell?.threat];
      context.spell = {
        castable: !!item.system.isSpell && !!item.actor && (item.actor.type === "character"),
        casts: Object.entries(SW.CAST_KINDS).map(([key, kind]) => ({
          key, glyph: SW.ACTION_GLYPHS[kind.cost], label: game.i18n.localize(kind.label), hint: game.i18n.localize(`${kind.label}Hint`)
        })),
        defensesDefault: threat ? threat.defenses.map(d => game.i18n.localize(SW.DEFENSES[d].label)).join(", ") : ""
      };
    }
    // Weapon trait flags the sheet calls out, since three of them decide what the weapon can do in
    // a Bind: a Flexible weapon cannot Parry or Bind, Massive Wounds on any crit, Unparryable
    // cannot be Parried. The data model parses the Traits string into `system.flags`.
    if (item.type === "weapon") {
      context.bindTraits = ["flexible", "massive", "unparryable", "parry"]
        .filter(flag => item.system.flags?.[flag])
        .map(flag => game.i18n.localize(`STARWROUGHT.Trait.${flag}`));
    }

    context.effects = item.effects.map(e => ({ id: e.id, name: e.name, img: e.img, disabled: e.disabled }));
    return context;
  }

  /** @inheritdoc */
  async _preparePartContext(partId, context) {
    context.partId = partId;
    if (context.tabs?.[partId]) context.tab = context.tabs[partId];
    return context;
  }

  /**
   * @inheritdoc
   * The spell panel's two list fields (PHB v4.21: the damage types and the Defenses) are typed as
   * comma-separated text and stored as arrays, lower-cased as the build writes them.
   */
  _prepareSubmitData(event, form, formData, updateData) {
    const data = super._prepareSubmitData(event, form, formData, updateData);
    const spell = data?.system?.spell;
    if (spell) {
      for (const key of ["types", "defenses"]) {
        if (typeof spell[key] === "string") {
          spell[key] = spell[key].split(",").map(s => s.trim().toLowerCase()).filter(Boolean);
        }
      }
    }
    return data;
  }

  /** Turn a config map into a {key: localizedLabel} object for a select. */
  #choices(map) {
    return Object.fromEntries(Object.entries(map).map(([k, v]) => [k, game.i18n.localize(v.label)]));
  }

  /* -------------------------------------------- */

  /** Cast the spell this Talent is (PHB v4.21), Quick, Focused or Committed, from its own sheet. */
  static async #onCastSpell(event, target) {
    const item = this.document;
    const actor = item.actor;
    if (!actor || (typeof actor.castSpell !== "function")) return null;
    return actor.castSpell(item.id, { cast: target.dataset.cast });
  }

  /**
   * Open a page of a shipped rules journal (0.17.0): the Automation panel's Grammar button names
   * the Automation Grammar and its first page in `data-journal` and `data-page`. An anchor, not a
   * form element, so the read-only pass on a player's Talent sheet leaves it clickable.
   */
  static async #onRulesJournal(event, target) {
    return openRulesPage(target.dataset.page, { journal: target.dataset.journal });
  }

  static async #onEditImage() {
    if (!this.isEditable) return;
    const fp = new foundry.applications.apps.FilePicker.implementation({
      type: "image",
      current: this.document.img,
      callback: path => this.document.update({ img: path })
    });
    return fp.browse();
  }

  static async #onAddTrait(event, target) {
    const input = target.closest(".trait-editor")?.querySelector("input[name='newTrait']");
    const value = input?.value?.trim();
    if (!value) return;
    const traits = [...this.document.system.traits, value];
    input.value = "";
    return this.document.update({ "system.traits": traits });
  }

  static async #onRemoveTrait(event, target) {
    const index = Number(target.dataset.index);
    const traits = this.document.system.traits.filter((_, i) => i !== index);
    return this.document.update({ "system.traits": traits });
  }

  static async #onAddRequirement(event, target) {
    const input = target.closest(".requirement-editor")?.querySelector("input[name='newRequirement']");
    const value = input?.value?.trim();
    if (!value) return;
    const requires = [...this.document.system.requires, value];
    input.value = "";
    return this.document.update({ "system.requires": requires });
  }

  static async #onRemoveRequirement(event, target) {
    const index = Number(target.dataset.index);
    const requires = this.document.system.requires.filter((_, i) => i !== index);
    return this.document.update({ "system.requires": requires });
  }

  static async #onEffectCreate() {
    return this.document.createEmbeddedDocuments("ActiveEffect", [{
      name: game.i18n.localize("STARWROUGHT.Effect.new"), img: "icons/svg/aura.svg"
    }]);
  }

  static async #onEffectEdit(event, target) {
    const id = target.closest("[data-effect-id]")?.dataset.effectId;
    return this.document.effects.get(id)?.sheet.render({ force: true });
  }

  static async #onEffectDelete(event, target) {
    const id = target.closest("[data-effect-id]")?.dataset.effectId;
    return this.document.effects.get(id)?.delete();
  }
}

/* -------------------------------------------- */

/**
 * The label a cost key gets in a select: the localized text with its glyph shown exactly once.
 * The Action.* strings are written with the glyph on the end ("One action ❶"); if a lang file
 * leaves it off, it is appended here rather than doubled. A key with no text at all falls back to
 * the glyph, so nothing renders blank.
 */
function costLabel(key) {
  const entry = SW.ACTION_COSTS[key];
  if (!entry) return key;
  const text = game.i18n.localize(entry.label);
  if (!text || text === entry.label) return entry.glyph || key;
  if (!entry.glyph || text.includes(entry.glyph)) return text;
  return `${text} ${entry.glyph}`;
}

/** 1 for Melee or Ranged, 0 for anything else: the sort key that puts the real parents first. */
function isParentSlug(slug) {
  return [SW.MELEE_SLUG, SW.RANGED_SLUG].includes(slug) ? 1 : 0;
}

/**
 * The enabled Constellations, plus any slug the Item currently holds that the list leaves out.
 * A disabled slug resolves through `getConstellation`, which keeps answering for it (ruling 61);
 * a slug nobody knows gets the synthetic entry, so the select never shows a bare blank for a
 * value that is actually set.
 * @param {object[]} enabled  Registry entries from `enabledConstellations()`.
 * @param {string[]} slugs    The Item's current values; blanks are skipped.
 * @returns {object[]}
 */
function withCurrent(enabled, slugs) {
  const list = [...enabled];
  for (const slug of slugs) {
    if (!slug || list.some(c => c.slug === slug)) continue;
    list.push(SW.getConstellation(slug));
  }
  return list;
}
