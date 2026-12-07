/**
 * The check engine.
 *
 * One formula for everything (PHB v4.10): d20 + Attribute Bonus + Proficiency Bonus + bonuses and
 * penalties, measured against a Threshold of 10 + the same modifier. Level never touches the die;
 * it opens ranks and pays out Talent Points. Attacks and Defenses are the same roll read from
 * opposite sides, which is why they share this code and differ only in which way the degrees run.
 *
 * The bonuses and penalties come from three places: what the sheet can see for itself (Frightened,
 * Load Strain on Stealth, the adjustment fields), what the caller worked out (Support, Unwieldy, a
 * Talent's bonus passed in `modifiers`), and, since 0.10.0, what the Automation rules on the
 * character's Items grant (the `modifiers` hook point in ../rules/engine.mjs, asked once per roll
 * in check/modifiers.mjs; ruling 124). A rule the engine can name but not decide (a bonus to a Maneuver
 * on a check made without that Maneuver's Item) is offered unticked in the dialog, as Load Strain
 * on a Climb or a Swim is (ruling 122).
 */

import * as SW from "../config.mjs";
import { gapBetween } from "../canvas/geometry.mjs";
import { postureName as postureNameOf, answerPrice } from "../helpers/answers.mjs";
// The engine's parts, one module each (0.10.1): the modifiers a roll starts from, the dialog, the
// card and Settle Position. This file is the entry point and the order of a roll; it keeps
// roll, resolveAgainst and the public statics so every caller still says `SwCheck.x`.
import { assemble } from "./check/modifiers.mjs";
import { mergeMarks } from "./check/substitute.mjs";
import { prompt } from "./check/dialog.mjs";
import { toMessage } from "./check/card.mjs";
import { strikeCanCrit } from "./check/strike.mjs";
// A rerolled spell card rebuilds its outcome rows from the Talent (0.12.0); the module imports
// this one only dynamically, so there is no cycle.
import { castOutcomes } from "../combat/attack-source.mjs";
// 0.22.0: what a Maneuver's check gives another character (the `gives` hook point), asked once
// the die has landed and written into the card's flags.
import { ruleGives, ruleApplies } from "../rules/engine.mjs";
// 0.32.0: which of a Maneuver's APPLY and REMOVE lines stand for a degree and a cost (pure).
import { linesFor, bindCardRecord } from "../rules/applied.mjs";
import { encounterContext, encounterMoment } from "../rules/scene.mjs";
// Immunity to a trait (0.35.0): a rerolled attack card asks again, as every card does when posted.
import { immunityRecord } from "../rules/prevent.mjs";



/**
 * @typedef {object} SwCheckConfig
 * @property {Actor} actor                    Who is rolling.
 * @property {Item} [item]                    The Talent, weapon, or action behind the roll.
 * @property {string} kind                    "check", "attack", "defense", "initiative".
 * @property {string} [slug]                  Constellation slug supplying the Proficiency Bonus.
 * @property {string} [attribute]             Override the Constellation's Key Attribute.
 * @property {string} label                   What the card is called.
 * @property {number|null} [threshold]        The number to beat, if it is known.
 * @property {string} [thresholdLabel]        Where the Threshold came from.
 * @property {Array} [modifiers]              Extra typed modifiers.
 * @property {Array} [ruleOffers]             Written by the engine, not the caller (0.10.0): the
 *                                            Automation rules' modifiers offered unticked in the
 *                                            dialog, `{ key, label, value, type, hint }` each.
 * @property {string} [strike]                quick | deliberate | committed. An attack's commitment,
 *                                            or the commitment behind the blow a Defense answers.
 * @property {string|null} [reaction]         A key of SW.REACTIONS of kind "reaction", or null. On
 *                                            a Defense roll, the roller's Reaction; on a resolved
 *                                            attack, the defender's committed one.
 * @property {boolean} [lockStrike]           The dialog shows the Strike kind but cannot change it.
 * @property {Function} [beforeRoll]          async (cfg) => boolean|void. Runs once the dialog has
 *                                            settled and before the die is thrown; `false` aborts.
 * @property {Function} [afterRoll]           async (result) => void. Runs before the card posts.
 * @property {boolean} [dialog]               Show the roll dialog first.
 * @property {string} [rollMode]
 * @property {boolean} [postCard]             Post the card (default true). False evaluates the die
 *                                            and returns the result without a message: the attack
 *                                            flow's roller rolls once, blind, and the coordinator
 *                                            resolves it against each defender with
 *                                            {@link SwCheck.resolveAgainst} (0.5.0 brief).
 * @property {Actor} [speakerActor]           Whose name the card speaks under, when not the roller's.
 * @property {{talentId: string, name?: string, zone?: string}|null} [posture]  A Posture ⓿↺ behind
 *                                            the Defense (brief): +2 Situation folded into the
 *                                            Threshold or the roll, and a Zone Exposed. Shown on
 *                                            the card where a Reaction would be.
 */

/**
 * v3.4 counted attacks per turn for the Multiple Attack Penalty. PHB v4.10 has no MAP: tempo is
 * paid in actions, six a round. The export stays so `starwrought.mjs` keeps importing something;
 * it does nothing and can be dropped with its call sites.
 */
export function resetAttackCount() {}

export class SwCheck {
  /**
   * Roll a check and post the card.
   * @param {SwCheckConfig} config
   * @returns {Promise<object|null>} The resolved check, or null if the dialog was dismissed.
   */
  static async roll(config) {
    const cfg = foundry.utils.mergeObject({
      kind: "check",
      modifiers: [],
      dialog: true,
      threshold: null,
      thresholdLabel: "",
      strike: null,
      reaction: null,
      lockStrike: false,
      postCard: true,
      rollMode: game.settings.get("core", "rollMode")
    }, config, { inplace: false });

    const actor = cfg.actor;
    if (!actor) throw new Error("STARWROUGHT | A check needs an Actor.");
    // A party is never a combatant and rolls nothing (0.7.0, party-sheet-plan.md risk 1): a check
    // from the Party Sheet is made as the member, through the member's own methods.
    if (actor.type === SW.PARTY_TYPE) throw new Error("STARWROUGHT | A party rolls nothing; roll as the member.");

    // An attack is one of the three Strikes; a Defense roll answers one. When nobody says which,
    // the blow is read as Focused: full damage, and the middle of the table. A spell's Cast
    // (PHB v4.21; `source: "spell"`) is no Strike and keeps `strike` null: the card prints its
    // Cast instead, and the Position and Bind offers stay away from it.
    if (["attack", "defense"].includes(cfg.kind) && (cfg.source !== "spell") && !SW.STRIKE_KINDS[cfg.strike]) cfg.strike = SW.DEFAULT_STRIKE;
    if (cfg.reaction && !SW.REACTIONS[cfg.reaction]) cfg.reaction = null;

    // Assemble the standard modifiers from the character sheet and the Automation rules on the
    // character's Items (0.10.0), then whatever the caller worked out that neither can see:
    // Unwieldy against a close target, Support, a Talent's bonus passed by hand.
    let parts = assemble(actor, cfg);

    // Ask the player what they want to add, and against what.
    let dialogExtra = [];
    if (cfg.dialog) {
      const answer = await prompt(cfg, parts);
      if (!answer) return null;
      Object.assign(cfg, answer.config);
      // A Reaction chosen in the dialog can change which Defense is rolled, so the base terms are
      // rebuilt around the new slug before the extras go on.
      // A swap ticked or unticked (0.21.0) rebuilds them too: `cfg.substitute` now says which.
      if (answer.rebuild) parts = assemble(actor, cfg);
      dialogExtra = Array.isArray(answer.extra) ? answer.extra : [];
      parts.push(...dialogExtra);
      // The marks of the boxes left ticked (an armed claim's spend, a one-roll custom effect's
      // removal) join the roll's own AFTER any rebuild, which set the roll's marks afresh
      // (0.21.0; through 0.20.1 a rebuild lost them).
      if (answer.marks?.length) cfg.ruleMarks = mergeMarks(cfg.ruleMarks, answer.marks);
    }
    // Everything the roll carried beyond the base terms the sheet assembles: the caller's typed
    // modifiers and the dialog's extras. The Party Sheet's remembered road roll keeps these (0.7.3,
    // ruling 109), so a kept roll can be re-assembled as an Initiative with one typed-stacking pass.
    const extras = [...(cfg.modifiers ?? []), ...dialogExtra]
      .filter(m => Number.isNumeric(m?.value))
      // `source` rides along (0.36.0): one Talent or Condition is one circumstance, and a kept
      // road roll re-counted as an Initiative must know which of its entries were one.
      .map(m => ({ label: String(m.label ?? ""), value: Number(m.value), type: m.type ?? null, ...(m.source ? { source: String(m.source) } : {}) }));

    // PHB v4.21, Answering an Attack: a Reaction is paid "before any roll from the same six you
    // attack with", and its Situation bonus goes onto the Defense it stands on (SW.REACTIONS).
    if ((cfg.kind === "defense") && cfg.reaction) {
      const reaction = SW.REACTIONS[cfg.reaction];
      if (reaction.bonus) {
        parts.push({ label: game.i18n.localize(reaction.label), value: reaction.bonus, type: "situation" });
      }
      // Parry needs a rigid implement. Said, not enforced: the table may know about a Talent.
      if (reaction.rigid && !actor.rigidImplement) {
        cfg.reactionNote = game.i18n.localize("STARWROUGHT.Reaction.needsRigid");
        ui.notifications.warn(cfg.reactionNote);
      }
      const price = answerPrice(actor, { reaction: cfg.reaction });
      cfg.answerCost = { n: price.n, extra: price.extra, words: price.words, due: true };
      await this.chargeReaction(actor, cfg.reaction);
      cfg.reactionCharged = true;
    } else if ((cfg.kind === "defense") && cfg.posture?.talentId) {
      // A POSTURE IS PAID FOR TOO when a Condition raised its price above nought (0.53.0; ruling
      // 608 with 377: a free Maneuver raised costs one), here, where its Defense is rolled.
      const price = answerPrice(actor, { posture: cfg.posture });
      if (price.n > 0) {
        cfg.answerCost = { n: price.n, extra: price.extra, words: price.words, due: true };
        await this.chargeReaction(actor, null, { posture: cfg.posture });
        cfg.reactionCharged = true;
      }
    }

    // The caller's last word once the dialog has settled: an attack spends its Strike here, or
    // turns into a Prepared Maneuver and never reaches the die.
    if (cfg.beforeRoll) {
      const go = await cfg.beforeRoll(cfg);
      if (go === false) return null;
    }

    // No Defense is read here (0.12.0, ruling 159): an attack at a defender goes through the
    // attack flow, where the defender commits the Defense and the coordinator resolves against
    // it; an attack with no defender rolls against the Threshold the dialog was given.

    const { total: modTotal, applied } = SW.resolveModifiers(parts);
    const formula = ["1d20", ...applied.map(m => (m.value < 0 ? `- ${Math.abs(m.value)}` : `+ ${m.value}`))].join(" ");

    const roll = await new Roll(formula).evaluate();
    const natural = roll.dice[0]?.results?.[0]?.result ?? null;

    let degree = null;
    let outcome = null;
    let critDenied = false;
    if (Number.isNumeric(cfg.threshold)) {
      degree = SW.degreeOf(roll.total, cfg.threshold, natural);
      // A Defense roll is the same comparison read from the other side.
      if (cfg.kind === "defense") degree = SW.invertDegree(degree);
      // PHB v4.10, Strikes: a Quick Strike cannot Critically Hit; a natural 20 is a Hit. Agile
      // weapons are light enough to bite on the way in, and may.
      if ((cfg.kind === "attack") && (degree === "critSuccess") && !strikeCanCrit(cfg.strike, cfg.item)) {
        degree = "success";
        critDenied = true;
      }
      outcome = SW.ATTACK_OUTCOMES[degree];
    }

    // What this Maneuver's check GIVES another character (0.22.0; rulings 223 to 230): Aid's +1 to
    // +4 for the ally and its -1 on a Critical Failure, read from the GIVE lines on the Maneuver's
    // own Item and the roller's ALTER lines (the `gives` hook point). The whole table goes on the
    // card, every degree at the rank rolled, so the card's button, a reroll to another degree and
    // a reload all read one record; nothing is given here. A character's check alone: an
    // adversary rolls flat and holds no such line.
    if ((cfg.kind === "check") && (cfg.item?.type === "action") && (actor.type === "character")) {
      const encounter = encounterContext();
      const gives = ruleGives(actor, { kind: "check", slug: cfg.slug ?? "", item: cfg.item, rank: cfg.rank ?? "untrained", degree, encounter });
      if (gives.table) {
        cfg.given = {
          table: gives.table,
          notes: gives.notes,
          maneuver: { slug: SW.slugify(SW.plainName(cfg.item.name)), name: SW.plainName(cfg.item.name) },
          ally: (cfg.ally?.uuid && (cfg.ally.uuid !== actor.uuid)) ? { uuid: String(cfg.ally.uuid), name: String(cfg.ally.name ?? "") } : null,
          combat: encounter.combat ?? null,
          // The moment the Maneuver was used (0.39.0): what a result that lasts some rounds is
          // counted from, however late its button is pressed (ruling 400). A roll made for a
          // request that waited on its target is handed the moment the request was made at.
          moment: cfg.moment ?? encounterMoment(),
          // What this die did not spend: a Skip line, or a one-roll custom effect, that changes a
          // degree other than the one rolled. A reroll that lands on one of those degrees reads
          // the same table, so it files these marks then (documents/cards/reroll.mjs).
          unspent: gives.traces.filter(t => !degree || !t.degrees.includes(degree)).map(t => ({ degrees: [...t.degrees], marks: t.marks.map(m => ({ ...m })) }))
        };
      }
      // A Skip spent, or a one-roll custom effect used, by the degree this die landed on.
      if (gives.marks.length) cfg.ruleMarks = mergeMarks(cfg.ruleMarks, gives.marks);
    }

    // What this Maneuver PUTS ON a creature, and takes off (0.32.0; rulings 311 to 321): Trip's
    // Prone on a Success, an overcommit's Off-Guard on a Critical Failure, read from the APPLY and
    // REMOVE lines on the Maneuver's own Item (the `applies` hook point). Asked only when the
    // Maneuver's own use handed over `applies` (the cost paid and the creature targeted;
    // documents/item.mjs), so a row the system runs another way applies nothing. Every line goes
    // on the card, whatever its degree, with the cost and the target, so the card's button, a
    // reroll to another degree and a reload all read one record. Nothing is written here: the
    // roller's own lines land once the card is posted, below; a target's wait for the button.
    // An adversary's own roll reads them too since 0.34.0 (its Maneuver against another
    // adversary, which the GM rolls): it has no rank, so only the lines that ask for none stand.
    if ((cfg.kind === "check") && (cfg.item?.type === "action") && ["character", "npc"].includes(actor.type) && cfg.applies) {
      const asked = ruleApplies(actor, { item: cfg.item, rank: cfg.rank ?? "untrained" });
      const cost = cfg.applies.cost ?? null;
      if (asked.lines.length) {
        cfg.applied = {
          lines: asked.lines,
          maneuver: { slug: SW.slugify(SW.plainName(cfg.item.name)), name: SW.plainName(cfg.item.name) },
          target: cfg.applies.target?.uuid ? { uuid: String(cfg.applies.target.uuid), name: String(cfg.applies.target.name ?? "") } : null,
          cost,
          combat: encounterContext().combat ?? null,
          // The moment the Maneuver was used (0.39.0; ruling 400), as for a result it gives.
          moment: cfg.moment ?? encounterMoment()
        };
        // A ROW THAT SETS THE BIND (0.46.0; rulings 503 and 510): its Bind lines as a table, result
        // by result, with the Bind the use was made in and the side its user holds as the die is
        // thrown. documents/cards/gain-control.mjs reads the card's degree against it and writes
        // the Bind; the lines themselves are never put on as Conditions (cards/apply.mjs).
        const bind = bindCardRecord(cfg.applies.bind ?? null, { userUuid: actor.uuid, lines: asked.lines, cost, live: actor.system?.bind ?? null });
        if (bind) cfg.applied.bind = bind;
      }
      // The card that OFFERED this use (a Parry's result card), kept on the roll's card whether
      // or not a Bind line stood for it (the review of 0.46.0): the offer is used by the roll,
      // and `answerTo` (documents/cards/gain-control.mjs) finds it by this.
      if (cfg.applies.bind?.from) cfg.offeredBy = String(cfg.applies.bind.from);
      // A line on Skip is passed over once, by the die it would have stood for.
      const spent = asked.skipped.filter(s => linesFor([s.line], { degree, cost }).length).flatMap(s => s.marks);
      if (spent.length) cfg.ruleMarks = mergeMarks(cfg.ruleMarks, spent);
    }

    // A check read against a target's Threshold the roller may not see (0.15.0, ruling 179: an
    // adversary's, as the attack flow withholds it): the degree is read above, the number is not
    // printed, and the marks the read asked for are written on the target when this client may.
    const withheld = cfg.withholdThreshold === true;
    if (cfg.targetMarks?.length && cfg.targetActor) {
      const { writeRuleMarks } = await import("../rules/scene.mjs");
      await writeRuleMarks(cfg.targetActor, cfg.targetMarks).catch(err => console.error("STARWROUGHT | the target's rule marks could not be written", err));
    }

    const result = {
      roll,
      natural,
      total: roll.total,
      threshold: withheld ? null : cfg.threshold,
      thresholdLabel: withheld ? "" : cfg.thresholdLabel,
      degree,
      outcome,
      critDenied,
      modifiers: applied,
      extras,
      modTotal,
      config: cfg
    };

    if (cfg.afterRoll) await cfg.afterRoll(result);

    // A FIRST(round) or ONCE(encounter) rule that applied is remembered on the roller now that the
    // die has landed (0.13.0; module/rules/scene.mjs): the roller's own client writes it, as it
    // owns the actor; the attack flow's Threshold reads write theirs on the coordinator.
    if (cfg.ruleMarks?.length) {
      const { writeRuleMarks } = await import("../rules/scene.mjs");
      await writeRuleMarks(actor, cfg.ruleMarks).catch(err => console.error("STARWROUGHT | the rule marks could not be written", err));
    }

    // A blind roll (the attack flow's roller) stops here: no card, and the `starwrought.check`
    // hook keeps its meaning of "a card was posted". The coordinator posts one card per defender
    // from this result through resolveAgainst.
    if (cfg.postCard === false) return result;

    await toMessage(result);
    await SwCheck.#applyOwnLines(result);
    Hooks.callAll("starwrought.check", result);
    return result;
  }

  /**
   * The roller's own APPLY and REMOVE lines land once the card is posted (0.32.0, ruling 312;
   * Mike: "Auto on self, button for others"): the card's id is what the Effect's record names, so
   * a reroll can take back what this die put on. The work is the card family's
   * (documents/cards/apply.mjs); a failure there is logged and never costs the roll.
   * @param {object} result  A posted result (`result.message` is the card).
   */
  static async #applyOwnLines(result) {
    if (!result?.config?.applied?.lines?.length || !result.message) return;
    try {
      const { applyOwnFromCard } = await import("../documents/cards/apply.mjs");
      await applyOwnFromCard(result.message);
    } catch (error) {
      console.error("STARWROUGHT | what the Maneuver applies to its user could not be written:", error);
    }
  }

  /* -------------------------------------------- */

  /**
   * Resolve a roll already made against one defender and post the Exchange card for the pairing
   * (0.5.0 brief, "The roll and the resolution"). The attack flow rolls once, blind, and the
   * coordinator calls this once per defender when the commitments have revealed, so a player
   * attacker with three targets gets three of today's cards from one die.
   *
   * The comparison is `roll()`'s exactly: degree from SW.degreeOf, inverted for a Defense roll,
   * a Quick Strike's critical demoted to a Hit unless the weapon is Agile (PHB v4.10, Strikes).
   * Position is built with the committed Defense and Reaction and the defender's rigid implement.
   * The Reaction's ❶ is charged here on an attack when this client owns the defender (a Defense
   * roll charged before the die, as `roll()` does); otherwise the card offers the Charge button.
   * The Threshold is printed and written to the flags only when `showThreshold` is true: the
   * number of an adversary's Defense is the GM's, and the policy that hides it is applied by the
   * caller, never guessed here.
   *
   * @param {object} opts
   * @param {Actor} [opts.attacker]            Who struck. The roller when `kind` is "attack".
   * @param {Actor} [opts.defender]            Who answered. The roller when `kind` is "defense".
   * @param {Token|TokenDocument} [opts.attackerToken]
   * @param {Token|TokenDocument} [opts.defenderToken]
   * @param {Item} [opts.weapon]               The attacker's weapon Item (a character's Strike).
   * @param {string} [opts.attackId]           An adversary's attack row (an action Item id on the attacker).
   * @param {string} [opts.strike]             quick | deliberate | committed.
   * @param {object} opts.rollData             `roll.toJSON()` of the blind roll, or the whole
   *                                           `{ roll, total, natural, modifiers }` the roller sent.
   * @param {Array} [opts.modifiers]           The blind roll's applied modifiers, for the card's list.
   * @param {"attack"|"defense"} [opts.kind]   Which side rolled.
   * @param {string} [opts.defense]            evade | guard: the Defense that met the Blow.
   * @param {string|null} [opts.reaction]      parry | void | counter | null.
   * @param {object|null} [opts.posture]       { talentId, name?, zone } or null. Never beside a Reaction.
   * @param {number|null} [opts.threshold]     The authoritative Threshold (the coordinator's number).
   * @param {boolean} [opts.showThreshold]     Print it and write it to the flags.
   * @param {Actor} [opts.speakerActor]        Whose name the card speaks under (default the roller).
   * @param {string} [opts.slug]               melee | ranged for an attack (the Proficiency rolled).
   * @param {boolean} [opts.thrown]
   * @param {string} [opts.rollMode]           Default public: the resolution is the table's record.
   * @returns {Promise<{message: ChatMessage, outcome: string|null, degree: string|null, critDenied: boolean, threshold: number|null}>}
   */
  static async resolveAgainst({
    attacker = null, defender = null, attackerToken = null, defenderToken = null,
    weapon = null, attackId = null, strike = SW.DEFAULT_STRIKE, rollData, modifiers = null,
    kind = "attack", defense = null, reaction = null, posture = null,
    threshold = null, showThreshold = true, speakerActor = null, slug = null, thrown = false,
    // A spell's Cast (0.12.0, ruling 163): the Talent, the commitment and the three Cast texts as
    // the card's outcome rows; `strike` is null, since a Cast is no Strike.
    source = null, talent = null, cast = null, outcomes = null,
    // The legacy key, which the card's toMessage maps to the configured mode: CONST.DICE_ROLL_MODES is a
    // deprecation shim in v14 and gone in v16 (review, 2026-10-01).
    rollMode = "publicroll",
    // A reroll (0.5.3) resolves a Blow whose Reaction was paid when the first die landed: true
    // here skips the charge and prints the Reaction as already paid. Null means "charge as usual".
    reactionCharged: alreadyCharged = null,
    // A reroll of a card whose Posture cost something when the first die landed (0.53.0; the
    // review): the first card's own word, so a charge its button never made is still owed.
    postureOwed = null,
    // A reroll names the card it replaces and why (0.5.3); both ride into the flags and the card.
    rerollOf = null, rerollReason = "",
    // The attacker's rules about this defender (0.15.0, ruling 175; `MARKED`), read per pairing
    // by the coordinator and added to the die's total here; listed on the card and kept in the
    // flags so a reroll adds them again.
    pairingModifiers = null,
    // What outlives a Bind for this attack (0.27.0, ruling 276; combat/bind-rules.mjs). The
    // attack ended its attacker's Bind before this card, so the two things the Bind was still owed
    // ride here and into the flags: the Zone the attacker's Control held open on this defender
    // ("A Strike against the other Bind participant resolves before the Bind ends": the card's
    // damage may be placed there), and whether the attack was made with a Controlled implement (an
    // adversary's Attack Threshold, read again by a reroll).
    controlZone = null, controlledAttack = false,
    // WHAT A REROLL MUST MEET AGAIN (0.33.0, ruling 335): the Threat this pairing answered (for a
    // Condition's line that asks about the attack: Prone's +2 Evade against a ranged Attack), and
    // the total the Conditions of the adversary on the other side put on the hidden Threshold.
    // A reroll reads that Threshold again from actor data, and the creature's Conditions may have
    // moved since (a Hit that left a Torso Wound made it Off-Guard): the card keeps the first
    // reading's total, a small number that gives the Threshold itself away to nobody.
    threat = null, conditionShift = null,
    // THE DEFENDER IS IMMUNE TO A TRAIT THE ATTACK CARRIES (0.35.0; rulings 353 and 355). The
    // coordinator asked as it resolved this pairing (`immunityRecord`, rules/prevent.mjs) and
    // hands the answer in; a reroll hands back the one its card kept. The card says so and offers
    // no damage to roll. NOTHING ELSE CHANGES: the outcome, the Reaction's cost and everything the
    // roll does on the attacker's side (a Zone Exposed on a Miss, a Bind) stand as rolled (Mike:
    // "It stands as rolled").
    immune = null,
    // THE DEFENDER'S COVER AGAINST THIS ATTACK (0.47.0; combat/cover-rules.mjs, `coverOnCard`):
    // the grade, the Zones a Hit may not land on, the bonus that was added and whether it is
    // Total Cover. The coordinator worked it out as it resolved the pairing and already put
    // the bonus where it belongs (on the Threshold the attacker's die meets, or among the
    // pairing's modifiers of a Defense roll); here it rides to the card, which says it, holds
    // the damage to it and, under Total Cover, offers no damage and no Expose of the defender.
    // A FIELD OF ITS OWN, never an immunity: a reroll asks immunity afresh and would lose it.
    cover = null
  } = {}) {
    if (!rollData) throw new Error("STARWROUGHT | resolveAgainst needs the roll's data.");
    // The roller may have sent its whole submission rather than the bare Roll data.
    if (rollData.roll && !rollData.terms) {
      modifiers ??= rollData.modifiers ?? null;
      rollData = rollData.roll;
    }
    const isAttack = kind !== "defense";
    kind = isAttack ? "attack" : "defense";
    const roller = isAttack ? attacker : defender;
    if (!roller) throw new Error("STARWROUGHT | resolveAgainst needs the roller: the attacker on an Attack roll, the defender on a Defense roll.");
    const isSpell = isAttack && (source === "spell") && !!talent;
    if (isSpell) strike = null;
    else if (!SW.STRIKE_KINDS[strike]) strike = SW.DEFAULT_STRIKE;
    reaction = (SW.REACTIONS[reaction]?.kind === "reaction") ? reaction : null;
    posture = posture?.talentId ? posture : null;
    // A commitment is a Reaction or a Posture, never both (brief; one answer per attack, PHB v4.21).
    if (reaction && posture) throw new Error("STARWROUGHT | A Blow is answered with a Reaction or a Posture, never both.");
    // A Reaction stands on its own Defense (Sidestep on Evade, Parry on Guard), whatever was named.
    if (SW.REACTIONS[reaction]?.defense) defense = SW.REACTIONS[reaction].defense;
    if (!SW.DEFENSES[defense]) defense = "evade";

    const roll = Roll.fromData(rollData);
    const natural = roll.dice[0]?.results?.[0]?.result ?? null;
    const pairing = (Array.isArray(pairingModifiers) ? pairingModifiers : [])
      .filter(m => Number.isNumeric(m?.value) && (Number(m.value) !== 0))
      .map(m => ({ label: String(m.label ?? ""), value: Number(m.value), type: m.type ?? null, ...(m.source ? { source: m.source } : {}) }));
    // What the pairing is worth is what it ADDS to the die's own modifiers, the two resolved as
    // the one roll they are (0.31.0, the review; PHB v4.21: one circumstance is counted once,
    // ruling 125). A Talent with `ATK: 1` and `ATK: 2; IFT: EFFECT(prone)` is +2 against a Prone
    // defender, as it is on a roll that knows its target from the start, and never +3: resolved
    // alone, the pairing's line and the die's shared a source and both counted.
    const submitted = (Array.isArray(modifiers) ? modifiers : []).filter(m => Number.isNumeric(m?.value));
    const pairingTotal = !pairing.length ? 0
      : submitted.length ? (SW.resolveModifiers([...submitted, ...pairing]).total - SW.resolveModifiers(submitted).total)
        : SW.resolveModifiers(pairing).total;
    const total = roll.total + pairingTotal;

    let degree = null;
    let outcome = null;
    let critDenied = false;
    if (Number.isNumeric(threshold)) {
      degree = SW.degreeOf(total, threshold, natural);
      // A Defense roll is the same comparison read from the other side.
      if (!isAttack) degree = SW.invertDegree(degree);
      // PHB v4.10, Strikes: a Quick Strike cannot Critically Hit unless the weapon is Agile.
      if (isAttack && (degree === "critSuccess") && !strikeCanCrit(strike, weapon)) {
        degree = "success";
        critDenied = true;
      }
      outcome = SW.ATTACK_OUTCOMES[degree];
    }

    const attackerDoc = attackerToken?.document ?? attackerToken ?? null;
    const defenderDoc = defenderToken?.document ?? defenderToken ?? null;
    const attackerName = attackerDoc?.name ?? attacker?.name ?? "";
    const defenderName = defenderDoc?.name ?? defender?.name ?? "";

    const strikeKind = isSpell ? null : SW.STRIKE_KINDS[strike];
    const castKind = isSpell ? (SW.CAST_KINDS[cast] ?? SW.CAST_KINDS[SW.DEFAULT_CAST]) : null;
    const strikeText = isSpell
      ? `${game.i18n.localize(castKind.label)} ${SW.ACTION_GLYPHS[castKind.cost]}`
      : `${game.i18n.localize(strikeKind.label)} ${SW.ACTION_GLYPHS[strikeKind.cost]}`;
    const attackItem = attackId ? (attacker?.items?.get(attackId) ?? null) : null;
    const attackName = isSpell ? SW.plainName(talent.name) : (weapon?.name ?? attackItem?.name ?? "");
    // A spell rolls its discipline (the Talent's Constellation, or the parent of a specialty's).
    const discipline = isSpell && (typeof attacker?.spellDisciplineFor === "function") ? attacker.spellDisciplineFor(talent) : null;
    slug ??= isSpell ? (discipline?.slug ?? null)
      : isAttack ? (thrown ? SW.RANGED_SLUG : (weapon?.system?.strikeSlug ?? SW.MELEE_SLUG))
      : SW.DEFENSES[defense].slug;
    const ranged = slug === SW.RANGED_SLUG;

    // A Strike at a target the weapon cannot reach is said on the card, never refused, so the GM
    // can adjudicate (Mike, 2026-10-01). The immediate card (rollAttack) worked this out before
    // the die; a card resolved here (the attack flow, a reroll) had `rangeNote: null` written
    // into it and so never said so (Mike, 2026-10-01: "he was within my range, but I wasn't
    // within his range. It should have put the warning into chat"). The same reading as
    // rollAttack's, per pairing, from the two tokens as they stand when the Blow resolves. A
    // spell's range is the Talent's text on the card; the table reads it.
    const rangeNote = (!isSpell && attackerDoc && defenderDoc && canvas?.ready)
      ? this.rangeNoteFor({ attacker, weapon, attackItem, attackerDoc, defenderDoc, thrown, ranged })
      : null;
    const spellSubtitle = isSpell ? [
      strikeText,
      game.i18n.localize(SW.THREATS[talent.system.spellThreat]?.label ?? "STARWROUGHT.Threat.label"),
      talent.system.spellDelivery ? game.i18n.localize(SW.DELIVERIES[talent.system.spellDelivery]?.label ?? "") : "",
      discipline?.name ?? ""
    ].filter(Boolean).join(" · ") : "";

    // The answer behind the Defense, named as defenseThresholdFor names it: "Guard (Parry)", or
    // the Posture's own name.
    // Plain (0.5.1, T16): the card appends the ⓿↺ itself, so the data's glyph would print twice.
    const postureName = posture
      ? SW.plainName(postureNameOf(defender, posture) ?? game.i18n.localize("STARWROUGHT.Reaction.posture"))
      : "";
    const answerText = reaction ? game.i18n.localize(SW.REACTIONS[reaction].label) : postureName;
    const defenseLabel = game.i18n.localize(SW.DEFENSES[defense].label);
    const answeredLabel = answerText ? `${defenseLabel} (${answerText})` : defenseLabel;

    // PHB v4.10, Answering an Attack: the Reaction is paid when the Blow resolves. On an attack
    // this client charges the defender when it owns them; a Defense roll charged before the die.
    // WHAT THE ANSWER IS PAID AT (0.53.0; ruling 608): a Reaction's ❶ and what a Condition of the
    // defender's adds for the traits of the Talent that grants it; and a Posture, which is free,
    // costs its raise (ruling 377). A Posture is charged only where that price is above nought.
    // A REROLL NEVER MAKES A POSTURE COST SOMETHING IT DID NOT COST WHEN THE FIRST DIE LANDED, and
    // never forgets one that did (the review of 0.53.0): the first card says whether it was owed
    // (`postureOwed`, its flag `answerDue`), and one whose Charge button was never pressed is still
    // owed on the new card, as a Reaction's is.
    const answerDue = (reaction || posture) ? answerPrice(defender, { reaction, posture }) : null;
    const postureDue = !reaction && !!posture && (rerollOf ? (postureOwed === true) : ((answerDue?.n ?? 0) > 0));
    let reactionCharged = false;
    if (reaction || postureDue) {
      if (alreadyCharged === true) reactionCharged = true;
      else reactionCharged = isAttack ? await this.chargeReaction(defender, reaction, { posture }) : true;
    } else if (posture && (alreadyCharged === true)) reactionCharged = true;

    const cfg = {
      actor: roller,
      item: isAttack ? (isSpell ? talent : weapon) : null,
      weaponId: (isAttack && !isSpell) ? (weapon?.id ?? "") : "",
      // A spell's card (0.12.0): the source, the Talent and the Cast ride into the flags, so the
      // damage buttons roll the spell's dice and a reroll keeps a spell card a spell card.
      source: isSpell ? "spell" : null,
      spellId: isSpell ? talent.id : null,
      cast: isSpell ? cast : null,
      attribute: isSpell ? (discipline?.attribute ?? null) : undefined,
      // The attack by name on either card, so a Defense card's Bind records what was Stopped (0.5.1).
      attackName,
      kind,
      slug,
      label: isAttack ? (attackName || roller.name) : defenseLabel,
      subtitle: isSpell ? spellSubtitle
        : isAttack
          ? `${strikeText} · ${game.i18n.localize(ranged ? "STARWROUGHT.Roll.rangedStrike" : "STARWROUGHT.Roll.meleeStrike")}`
          : (attackName ? `${strikeText} · ${attackName}` : game.i18n.localize(SW.DEFENSES[defense].hint)),
      strike,
      reaction,
      posture: posture ? { talentId: posture.talentId, name: postureName, zone: posture.zone ?? null } : null,
      defense,
      threshold: showThreshold ? threshold : null,
      thresholdLabel: !showThreshold ? ""
        : isAttack ? `${defenderName} ${answeredLabel}`.trim()
        : game.i18n.localize("STARWROUGHT.Roll.attackThreshold"),
      // Token uuids where the card's handlers expect them: the target of an attack is the
      // defender's token; the "target" of a Defense roll is the attacker's.
      targetUuid: isAttack ? (defenderDoc?.uuid ?? "") : (attackerDoc?.uuid ?? ""),
      targetName: isAttack ? defenderName : attackerName,
      attackerTokenUuid: isAttack ? (attackerDoc?.uuid ?? "") : "",
      defenderTokenUuid: isAttack ? "" : (defenderDoc?.uuid ?? ""),
      defender: isAttack ? defender : null,
      attacker: isAttack ? null : attacker,
      defenderRigid: defender?.rigidImplement ?? null,
      reactionCharged,
      // What the card prints beside the answer, and whether a Posture owes anything (0.53.0).
      answerCost: answerDue ? { n: answerDue.n, extra: answerDue.extra, words: answerDue.words, due: !!reaction || postureDue } : null,
      reactionNote: (reaction && SW.REACTIONS[reaction].rigid && !defender?.rigidImplement)
        ? game.i18n.localize("STARWROUGHT.Reaction.needsRigid") : null,
      defenseNote: null,
      rangeNote,
      thrown: !!thrown,
      rollMode,
      speakerActor,
      // A spell's three Cast texts as the outcome rows (attack-source.mjs `castOutcomes`).
      outcomes: isSpell ? (outcomes ?? null) : null,
      // An adversary's attack row, so a reroll of a Defense card can read the Attack Threshold again.
      attackId: attackId ?? null,
      rerollOf: rerollOf ?? null,
      rerollReason: rerollReason ?? "",
      pairingModifiers: pairing,
      // 0.27.0: what the attack kept of a Bind it ended (above). A spell places no damage on a
      // Zone by the Strike rules, so it keeps none.
      controlZone: (!isSpell && (controlZone in SW.ZONES)) ? controlZone : null,
      controlZoneName: defenderName,
      controlledAttack: !!controlledAttack,
      // 0.33.0: kept on the card for a reroll (above).
      threat: (threat && (typeof threat === "object")) ? threat : null,
      conditionShift: Number.isFinite(conditionShift) ? conditionShift : null,
      // 0.35.0: the defender's immunity to the attack's trait, for the card's note and its flag.
      immune: (immune && (typeof immune === "object")) ? immune : null,
      // 0.47.0: the defender's cover against this attack, for the card's note and its flags.
      cover: (cover && (typeof cover === "object")) ? cover : null,
      coverName: defenderName
    };

    const applied = [...(Array.isArray(modifiers) ? modifiers : []), ...pairing];
    // WHAT THE CARD LISTS IS WHAT COUNTED (0.36.0, the review). The die's lines and the pairing's
    // are one roll, so a line the other's shared source set aside (one Talent's `CHECK: 1` on the
    // die beside its `ATK: 2; IFT: MARKED` at the pairing) is left off the list, as the total left
    // it out. `modifiers` stays whole, the die's and then the pairing's: the flags keep it for a
    // reroll, which hands the two back apart by position.
    const aside = new Set(pairing.length ? SW.resolveModifiers([...submitted, ...pairing]).suppressed : []);
    const listed = applied.filter(m => !aside.has(m));
    const result = {
      roll,
      natural,
      total,
      threshold: cfg.threshold,
      thresholdLabel: cfg.thresholdLabel,
      degree,
      outcome,
      critDenied,
      modifiers: applied,
      listed,
      modTotal: listed.length ? listed.reduce((n, m) => n + (Number(m.value) || 0), 0) : (total - (natural ?? 0)),
      config: cfg
    };

    await toMessage(result);
    Hooks.callAll("starwrought.check", result);
    // `total` is the pairing's own (the die and its pairing modifiers), which the attack card's
    // row prints once the pairing has resolved (0.26.0).
    return { message: result.message, outcome: outcome?.key ?? null, degree, critDenied, threshold, total, natural };
  }

  /* -------------------------------------------- */

  /**
   * Post a result already made as a check card (0.15.0): the `reroll` rule's second throw of a
   * check's die (documents/cards/reroll.mjs, `rerollCheck`) builds the result from the first
   * card's flags and posts it through the one renderer every card goes through. The
   * `starwrought.check` hook fires as it does for a fresh roll.
   * @param {object} result  The shape `roll()` builds: roll, natural, total, threshold, degree, outcome, modifiers, config.
   */
  static async postResult(result) {
    await toMessage(result);
    // A reroll's card carries the first card's APPLY lines (0.32.0): the roller's own land for
    // the new degree, after what the first die put on is taken back (cards/apply.mjs).
    await SwCheck.#applyOwnLines(result);
    Hooks.callAll("starwrought.check", result);
    return result;
  }

  /**
   * The modifier a check would open its dialog with, before the player adds anything: the base
   * terms, whatever the sheet can see for itself (Frightened, Load Strain on Stealth, the
   * adjustment fields), the Automation rules that apply to the roll as configured (0.10.0: a
   * `bonus` to the Constellation named, or to the Maneuver in `config.item`), and whatever the
   * caller passes in `config.modifiers`. The Relevant Check picker prints this beside each
   * Constellation so that a strained Stealth ranks where the roll will land. The dialog's own
   * offers (Load Strain on a Climb or a Swim; a rule's bonus to a Maneuver this roll may or may not
   * be) are not in it. A swap of the base terms that would stand by the default rule IS in it
   * (0.21.0, ruling 218), since the dialog opens with its box ticked; `preview` says so.
   * @param {Actor} actor
   * @param {object} [config]  The same shape `roll()` takes; `kind` defaults to "check".
   * @returns {number}
   */
  static previewTotal(actor, config = {}) {
    return this.preview(actor, config).total;
  }

  /**
   * `previewTotal`, with what it rests on (0.21.0): the number, and the swap of the base terms the
   * number includes when one would stand (`[EFFECT USE: Presence, Origin, aid]` on an Aid made from
   * its Item), so the Relevant Check picker can mark the rows whose number is not the
   * Constellation's own pair.
   * @param {Actor} actor
   * @param {object} [config]  The same shape `roll()` takes; `kind` defaults to "check".
   * @returns {{total: number, substituted: object|null}}  `substituted` is the card's record of the swap, or null.
   */
  static preview(actor, config = {}) {
    const cfg = foundry.utils.mergeObject({ kind: "check" }, config, { inplace: false });
    const total = SW.resolveModifiers(assemble(actor, cfg)).total;
    return { total, substituted: cfg.substituted ?? null };
  }

  /**
   * Can this Strike Critically Hit? Quick cannot, unless the weapon is Agile (PHB v4.10). The rule
   * lives in check/strike.mjs; this is the public name the damage roll calls.
   * @param {string} strike
   * @param {Item|null} weapon
   * @returns {boolean}
   */
  static strikeCanCrit(strike, weapon) {
    return strikeCanCrit(strike, weapon);
  }

  /**
   * Pay for a Reaction: its cost from the same six actions (PHB v4.21: a Reaction Talent's ❶↺ is
   * spent the moment the attack it answers lands). Owned actors only; a card offers the button to
   * whoever owns the defender otherwise. A ⓿↺ answer costs nothing and spends nothing.
   *
   * AT ITS PRICE SINCE 0.53.0 (ruling 608; helpers/answers.mjs, `answerPrice`): the Reaction's cost
   * and what a Condition of the actor's adds for the traits of the Talent that grants it. A
   * POSTURE is paid for here too, when a Condition raised its price above nought (ruling 377: a
   * free Maneuver raised costs one). The one place an answer is charged: the Defense roll, the
   * attack's resolution and the card's button all come here. Paid in full, never Prepared.
   * @param {Actor} actor
   * @param {string|null} key  A key of SW.REACTIONS, or null for a Posture.
   * @param {object} [options]
   * @param {{talentId?: string, name?: string}|null} [options.posture]  The Posture, when `key` is null.
   * @returns {Promise<boolean>} whether the charge was made
   */
  static async chargeReaction(actor, key, { posture = null } = {}) {
    const reaction = key ? SW.REACTIONS[key] : null;
    const stance = (!reaction && posture?.talentId) ? posture : null;
    if (!actor?.isOwner || (!reaction && !stance)) return false;
    const price = answerPrice(actor, reaction ? { reaction: key } : { posture: stance });
    if (!price.n) return true;
    const name = reaction ? game.i18n.localize(reaction.label)
      : SW.plainName(stance.name || postureNameOf(actor, stance) || game.i18n.localize("STARWROUGHT.Reaction.posture"));
    await actor.spendActions(price.n, {
      label: `${name} ${SW.ACTION_GLYPHS[price.n] ?? price.n}${SW.REACTION_GLYPH}${price.extra ? ` (${price.words})` : ""}`
    });
    return true;
  }

  /* -------------------------------------------- */

  /**
   * The out-of-reach or out-of-range note for a Strike, or null when the target is within what
   * the attack can reach (PHB v4.10; Mike, 2026-10-01: said on the card, never refused). Melee: the
   * whole-square gap between the two spaces is more than the attacker's Natural Reach plus the
   * weapon's (or an adversary's attack row's reach). Ranged or thrown: more than the weapon's
   * range. One reading for the immediate card and the resolved one.
   * @param {object} opts
   * @param {Actor} opts.attacker
   * @param {Item|null} [opts.weapon]       A character's weapon.
   * @param {Item|null} [opts.attackItem]   An adversary's attack row (an action Item).
   * @param {TokenDocument} opts.attackerDoc
   * @param {TokenDocument} opts.defenderDoc
   * @param {boolean} [opts.thrown]
   * @param {boolean} [opts.ranged]
   * @returns {string|null}
   */
  static rangeNoteFor({ attacker, weapon = null, attackItem = null, attackerDoc, defenderDoc, thrown = false, ranged = false } = {}) {
    if (!attackerDoc || !defenderDoc) return null;
    let gap;
    try {
      gap = gapBetween(attackerDoc, defenderDoc);
    } catch {
      return null;
    }
    if (!Number.isFinite(gap)) return null;
    const feet = Math.round(gap);
    if (!ranged) {
      const row = attackItem?.system?.attack ?? attackItem?.system ?? null;
      const rowReach = Number(row?.reach);
      const reachWith = weapon
        ? (Number(attacker?.system?.reach) || 0) + (Number(weapon.system?.reach) || 0)
        : (Number.isFinite(rowReach) ? rowReach : (Number(attacker?.system?.totalReach ?? attacker?.system?.reach) || 0));
      return (gap > reachWith) ? game.i18n.format("STARWROUGHT.Strike.outOfReach", { gap: feet, reach: reachWith }) : null;
    }
    const range = thrown ? weapon?.system?.flags?.thrown : weapon?.system?.flags?.ranged;
    if (Number.isFinite(range) && (range > 0) && (gap > range)) {
      return game.i18n.format("STARWROUGHT.Strike.outOfRange", { gap: feet, range });
    }
    return null;
  }

  /**
   * Throw an Attack or Defense card's die again (0.5.3; Mike: "Players (and the GM) should have a
   * 'reroll' option on the Attack, for special cases", "and for Defense rolls, too"). Everything
   * but the d20 stays as it was: the card's own flags carry the roller, the weapon or attack row,
   * the Strike, the defender's Defense, Reaction and Posture, the Proficiency rolled, the applied
   * modifiers and the Threshold where it was shown. Nothing is paid again: the Reaction was
   * charged when the first die landed and the Strike's actions were spent before it. The new card
   * names the one it replaces and the reason given; the old card is marked superseded here when
   * this client may write it (its author or a GM), so its buttons stop acting.
   *
   * The Threshold is the caller's to supply when the card hid it: an adversary's number inside the
   * attack flow is read again on the GM's client (chat.mjs relays the reroll there), from
   * `AttackCoordinator.thresholdForCard`. A card that showed its Threshold shows it again.
   *
   * @param {ChatMessage} message       The card being rerolled.
   * @param {object} options
   * @param {object} options.rollData   `{ roll, total, natural, formula, modifiers }` of the new die.
   * @param {string} [options.reason]   What the table said: "Hero Point", "GM ruling".
   * @param {number|null} [options.threshold]  The Threshold to read the die against.
   * @returns {Promise<object|null>}  resolveAgainst's result, or null for a card that cannot be rerolled.
   */
  static async rerollCard(message, { rollData, reason = "", threshold = null } = {}) {
    const flags = message?.flags?.[SW.SYSTEM_ID];
    if (!flags || !["attack", "defense"].includes(flags.kind) || !rollData) return null;
    const actorOf = uuid => {
      const doc = uuid ? fromUuidSync(uuid) : null;
      if (!doc) return null;
      return (doc.documentName === "Actor") ? doc : (doc.actor ?? null);
    };
    const tokenOf = uuid => {
      const doc = uuid ? fromUuidSync(uuid) : null;
      if (!doc) return null;
      if (doc.documentName === "Token") return doc;
      if (doc.documentName === "Actor") return doc.getActiveTokens(false, true)[0] ?? null;
      return null;
    };
    const isAttack = flags.kind === "attack";
    const roller = actorOf(flags.actorUuid);
    if (!roller) return null;
    const attacker = isAttack ? roller : actorOf(flags.attackerUuid);
    const defender = isAttack ? actorOf(flags.defenderUuid) : roller;
    // The card's "target" token is the defender's on an attack card and the attacker's on a Defense card.
    const targetDoc = tokenOf(flags.targetUuid);
    const own = actor => actor?.tokenOnScene?.() ?? (actor ? tokenOf(actor.uuid) : null);

    // A spell's card stays a spell card (0.12.0): its Talent, Cast and outcome rows come back from
    // the flags, and no Strike kind is read into it.
    const isSpell = (flags.source === "spell") && !!flags.spellId;
    const talent = (isSpell && attacker) ? (attacker.items.get(flags.spellId) ?? null) : null;
    const result = await this.resolveAgainst({
      attacker, defender,
      attackerToken: isAttack ? own(attacker) : targetDoc,
      defenderToken: isAttack ? targetDoc : own(defender),
      weapon: (flags.weaponId && attacker) ? (attacker.items.get(flags.weaponId) ?? null) : null,
      attackId: flags.attackId ?? null,
      strike: isSpell ? null : (flags.strike ?? SW.DEFAULT_STRIKE),
      source: isSpell ? "spell" : null,
      talent,
      cast: isSpell ? (flags.cast ?? SW.DEFAULT_CAST) : null,
      outcomes: talent ? castOutcomes(talent, flags.cast ?? SW.DEFAULT_CAST) : null,
      rollData,
      // The card lists the die's own modifiers and then the pairing's (`resolveAgainst`: `applied`).
      // A reroll hands the two back APART (0.33.0; found by the live drive, a defect since 0.31.0):
      // handed back whole, the pairing's lines were taken for the die's own, so the new card listed
      // them twice and, sharing a source, they added nothing to the total: a rerolled Strike lost
      // its `IFT: EFFECT(...)` or `MARKED` bonus.
      modifiers: Array.isArray(flags.modifiers)
        ? flags.modifiers.slice(0, Math.max(0, flags.modifiers.length - (Array.isArray(flags.pairingModifiers) ? flags.pairingModifiers.length : 0)))
        : null,
      pairingModifiers: Array.isArray(flags.pairingModifiers) ? flags.pairingModifiers : null,
      kind: flags.kind,
      defense: flags.defense ?? null,
      reaction: flags.reaction ?? null,
      posture: flags.posture ?? null,
      threshold: Number.isNumeric(threshold) ? Number(threshold) : null,
      showThreshold: Number.isNumeric(flags.threshold),
      speakerActor: ChatMessage.getSpeakerActor(message.speaker) ?? roller,
      slug: flags.slug ?? null,
      thrown: !!flags.thrown,
      rollMode: message.whisper?.length ? "gmroll" : "publicroll",
      // Paid when the first die landed: never again. A first card whose Charge button was never
      // pressed still owes the ❶, so that card's state carries over and the charge runs as usual.
      reactionCharged: flags.reactionCharged ? true : null,
      // A Posture that cost something when the first die landed (0.53.0): still owed if unpaid.
      postureOwed: (flags.answerDue === true) && !!flags.posture?.talentId && !flags.reaction,
      rerollOf: message.id,
      rerollReason: reason,
      // 0.27.0: copied, never worked out again: the Bind they came from is gone.
      controlZone: flags.controlZone ?? null,
      controlledAttack: !!flags.controlledAttack,
      // 0.33.0: copied too, so a second reroll meets what the first die met.
      threat: flags.threat ?? null,
      conditionShift: Number.isFinite(flags.conditionShift) ? flags.conditionShift : null,
      // 0.35.0: ASKED AGAIN, never copied (ruling 358: immunity is judged when a thing would land,
      // and each card asks as it is posted, as a Maneuver's reroll does). The attack's traits are
      // the ones the first card kept with its Threat. Copied through the review, which found the
      // dead end: a defender made Blinded by mistake stayed "immune" on every reroll, with no way
      // back to the damage buttons. A card with no Threat kept (from before 0.33.0) says what its
      // first card said.
      immune: (defender && Array.isArray(flags.threat?.traits))
        ? (flags.threat.traits.length
          ? immunityRecord(defender, (isAttack ? targetDoc?.name : own(defender)?.name) ?? flags.immune?.target ?? defender.name, flags.threat.traits, { other: attacker, key: "attack" })
          : null)
        : ((flags.immune && (typeof flags.immune === "object")) ? { ...flags.immune } : null),
      // 0.47.0: COPIED, never worked out again: the cover the first die met stands for a reroll
      // (the bonus is already in a printed Threshold, in `thresholdForCard`'s answer for a
      // hidden one, and among a Defense card's pairing modifiers).
      cover: (flags.cover && (typeof flags.cover === "object")) ? { ...flags.cover } : null
    });

    if (message.isAuthor || game.user.isGM) {
      await message.update({ [`flags.${SW.SYSTEM_ID}.superseded`]: { by: result?.message?.id ?? null, reason } });
    }
    // The attack flow's card shows this pairing's outcome; the coordinator module moves it on.
    Hooks.callAll("starwrought.reroll", { oldId: message.id, result, reason });
    return result;
  }

  /**
   * The user's current target, if there is exactly one with an Actor behind it.
   * @returns {Token|null}
   */
  static currentTarget() {
    const targets = Array.from(game.user.targets);
    if (targets.length !== 1) return null;
    return targets[0].actor ? targets[0] : null;
  }

  /**
   * One of a token's Defense Thresholds, labelled for the card.
   * @param {Token} token
   * @param {string} defense  A key of SW.DEFENSES.
   * @returns {{threshold: number, label: string, uuid: string}|null}
   */
  static thresholdOf(token, defense) {
    const value = token.actor?.system.defenses?.[defense]?.threshold;
    if (!Number.isNumeric(value)) return null;
    return {
      threshold: value,
      label: `${token.name} ${game.i18n.localize(SW.DEFENSES[defense].label)}`,
      uuid: token.document.uuid
    };
  }

  /**
   * Read a Threshold off the user's current target, if there is exactly one.
   * @param {string} defense  A key of SW.DEFENSES.
   * @returns {{threshold: number, label: string, uuid: string}|null}
   */
  static targetThreshold(defense) {
    const token = this.currentTarget();
    return token ? this.thresholdOf(token, defense) : null;
  }
}
