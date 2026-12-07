/**
 * SwActor: the attack. A Strike at a target declared into the attack flow (0.5.0; the flow is
 * not optional since 0.12.0, ruling 160), a Strike with no target rolled against a typed
 * Threshold, a Maneuver's attack, the declared targets, Support (an ally in reach), the Grab
 * announcement, the rank a weapon is wielded at, and damage for a Result.
 */

import * as SW from "../../config.mjs";
import { SwCheck } from "../../dice/check.mjs";
import { SwDamage } from "../../dice/damage.mjs";
import { gapBetween } from "../../canvas/geometry.mjs";
import { AttackCoordinator } from "../../combat/attack-coordinator.mjs";
// The Bind's rules (0.27.0), pure: which implement is the bound one, and what an attack ends.
import { usesBoundImplement, attackBindPlan } from "../../combat/bind-rules.mjs";
// AMMUNITION (0.29.0), pure: what a Strike does to the shots in a ranged weapon.
import { shotPlan } from "../../data/items/weapon-traits.mjs";
// 0.47.0: an Effect that lasts `UNTIL: attack` ends with a Strike at no target.
import { endEventWindows } from "../../rules/effects-state.mjs";
// AWARENESS (0.48.0): what this creature cannot see cannot be aimed at, and may be guessed at.
import { isUnseen } from "../../combat/awareness-rules.mjs";
import { stateBetween, othersOf } from "../../helpers/awareness.mjs";
import { shownName } from "../cards/unseen.mjs";
// THE PARTS OF A MANEUVER (0.52.0), pure: a Strike of the kind the next pending part names IS that part.
import { PARTS_FLAG, strikePart, withPartMade } from "../../rules/parts.mjs";
// One writer of that record at a time, and the Blow a part's Strike declared (the review of 0.52.0).
import { writeParts, noteBlow, liveBlowOf } from "../parts.mjs";
import { encounterContext } from "../../rules/scene.mjs";
// WHAT A STRIKE IS PAID AT (0.53.0; ruling 608): the kind's cost and what a Condition adds for the
// traits of the Strike row and of the weapon; an Intercept as the Reaction it is.
import { priced, raisesCosts } from "../../rules/cost.mjs";
import { nativeTraits } from "../../helpers/content.mjs";
import { answerPrice } from "../../helpers/answers.mjs";

/**
 * The Strikes in the middle of being declared or rolled, as "<actor uuid>|<weapon id>" (0.29.0; the
 * review's finding): a weapon row's Strike button had no one-at-a-time hold, so a double-click was
 * two declarations, the second replacing the first, and since 0.29.0 that is two shots in flight.
 * The Maneuvers tab's Strike row is held by `SwItem#use`; this holds every other door. The flow's
 * blind dice and a Reaction's Strike are never held: they answer something already in play.
 * @type {Set<string>}
 */
const STRIKING = new Set();

/** @param {typeof Actor} Base */
export const AttackMixin = Base => class extends Base {
  /**
   * Strike with a weapon (PHB v4.10, Strikes). The attack is Melee Proficiency for a weapon in
   * hand or Ranged for one that leaves it (a thrown dagger included), adjusted for Handling,
   * plus the Strike Attribute, against the Defense the defender answers with.
   *
   * The count of actions is the commitment: Quick ❶ (one die, cannot crit unless Agile, Torso),
   * Focused ❷ (full damage, may land on an Exposed Zone), Committed ❸ (Prepared: one action
   * now, two reserved, resolves at the next Opportunity). There is no Multiple Attack Penalty.
   * @param {string} weaponId
   * @param {object} [options]
   * @param {string} [options.strike]      quick | deliberate | committed. Default SW.DEFAULT_STRIKE.
   * @param {boolean} [options.prepared]   Finishing a Prepared Committed Strike: already paid.
   * @param {boolean} [options.free]       A Quick Strike granted by a Reaction (riposte, Counter,
   *                                       Intercept): the Reaction paid for it.
   * @param {boolean} [options.thrown]     Throw it (Ranged Proficiency). Inferred from distance
   *                                       for a Thrown weapon when not given.
   * @param {string} [options.targetUuid]  A Token or Actor uuid to strike, instead of the user's target.
   * @param {string} [options.targetTokenId]  A canvas Token id to strike (the Intercept card passes one).
   * @param {string} [options.reaction]    The Reaction this Strike is: "intercept" pays Intercept's
   *                                       ❶↺ instead of the Strike's cost; "riposte" was paid by
   *                                       the Parry that granted it. Both are Quick Strikes, and
   *                                       both declare like any Blow, answered by a basic Defense
   *                                       alone (0.12.0, ruling 161).
   * @param {boolean} [options.blind]      The attack flow's roll (0.5.0 brief): everything is
   *                                       assembled as usual (Handling, Support, Unwieldy, the
   *                                       range note, the spend) but the defender is not read at
   *                                       all, no Threshold is known, the Strike is locked, and
   *                                       nothing posts; the result comes back for the coordinator
   *                                       to resolve against each defender.
   *
   * With at least one target with an actor, a Strike that is not about to Prepare does not roll:
   * it is DECLARED through the AttackCoordinator, and the die is thrown at the roll step once
   * every defender has committed (brief, Entry points). No Defense is ever chosen by the system
   * (0.12.0, ruling 159), and the flow is not optional (ruling 160). With no target there is no
   * defender: the Strike rolls at once against the Threshold typed in the dialog.
   */
  async rollAttack(weaponId, options = {}) {
    // One Strike at a time with a weapon (0.29.0): a second click while the first is still
    // declaring, or its roll dialog is still open, is not a second Strike.
    if (options.blind || options.reaction) return this.#rollAttack(weaponId, options);
    const key = `${this.uuid}|${weaponId}`;
    if (STRIKING.has(key)) return null;
    STRIKING.add(key);
    try {
      return await this.#rollAttack(weaponId, options);
    } finally {
      STRIKING.delete(key);
    }
  }

  /** The body of `rollAttack`, which holds a weapon to one Strike at a time. */
  async #rollAttack(weaponId, options = {}) {
    const weapon = this.items.get(weaponId);
    if (!weapon || weapon.type !== "weapon") return null;
    const {
      strike: askedStrike, prepared = false, free: askedFree = false, thrown: askedThrown,
      targetUuid: askedTarget, targetTokenId, reaction: asReaction = null,
      // Every target a finished preparation remembered (0.26.0), as a Cast's always were.
      targetUuids: askedTargets = [],
      // Is this the attack's first die (0.26.0)? The flow throws one for each defender, and what
      // is said once for the attack is said with the first.
      firstDie = true,
      // STRIKE AT A SQUARE (0.48.0; ruling 554): `true` to pick one on the map, a point to use
      // it, nothing to be asked only when something is Hidden to this creature.
      square: askedSquare,
      modifiers: givenModifiers, blind = false, ...rest
    } = options;

    // Striking with something you are not holding is worth saying out loud, and nothing more.
    // Said where the Strike is declared; the flow's dice, one for each defender, do not repeat it.
    if (!weapon.system.held && !blind) {
      ui.notifications.warn(game.i18n.format("STARWROUGHT.Actions.notHeld", { name: weapon.name }));
    }

    // A Strike made as a Reaction (Intercept, the Riposte after a Parry) is always a Quick Strike
    // (PHB v4.21). Only Intercept pays; the Riposte's Parry was paid when the attack it answered
    // resolved, and the Riposte itself costs nothing more. (Counter, 0.4.2 to 0.10.1, is gone from
    // the book.)
    const reactionStrike = ["intercept", "riposte"].includes(asReaction) ? asReaction : null;
    const strike = reactionStrike ? "quick" : (SW.STRIKE_KINDS[askedStrike] ? askedStrike : SW.DEFAULT_STRIKE);
    // A PART OF A MANEUVER (0.52.0; rulings 596, 599 and 600; rules/parts.mjs). A row whose
    // `SUBORDINATE` line names this kind of Strike was used in this Opportunity and paid for it:
    // this Strike is that part, by whichever door it is made (the chooser the row opened, a weapon's
    // own pill, the Strike row). It costs nothing and asks the gate nothing, as a Riposte does,
    // and everything else about it is a Strike's: the flow, the shot, what it ends. The part is
    // marked made where the Strike would have been paid, so a chooser or a square question that
    // is closed has used nothing. Never for the flow's blind dice, a Reaction's Strike, a finished
    // preparation or a Strike a caller already made free.
    const part = (!blind && !reactionStrike && !prepared && !askedFree) ? this.#strikePartFor(strike) : null;
    // ONE PART'S BLOW AT A TIME (the review of 0.52.0): the coordinator holds one Blow for an
    // attacker and REPLACES one that nobody has answered, so a second part's Strike declared over
    // the first's would have made two parts and one Strike. Refused, and said: the first resolves
    // (or the GM cancels it, which gives its part back), and then the next is made.
    if (part) {
      const standing = liveBlowOf(this);
      if (standing && (standing.pending || standing.maneuver?.partOf)) {
        ui.notifications.warn(game.i18n.format("STARWROUGHT.Parts.strikeUnderWay", { name: this.name, parent: part.record?.name ?? "" }));
        return null;
      }
    }
    // Whether this Strike is the one that made the part: null until it has been asked. False when
    // another Strike made it first (two weapons' roll windows open at once), and this one then
    // pays for itself (`beforeRoll`, below). A write that fails is not charged for.
    let partMade = null;
    const markPart = async () => {
      if (!part) return false;
      if (partMade !== null) return partMade;
      partMade = await this.#partMade(part).catch(err => {
        console.error(`STARWROUGHT | ${this.name}'s Strike could not be marked as a part of ${part.record?.name ?? "its Maneuver"}`, err);
        return true;
      });
      return partMade;
    };
    const free = askedFree || (reactionStrike === "riposte") || !!part;
    // The flow's blind roll is the second step of a Strike that paid when it declared (0.5.3).
    const paid = !!(prepared || free || blind);

    // WHAT THIS STRIKE IS PAID AT (0.53.0; ruling 608; Mike: "Heedless' extra action should always
    // apply to all maneuvers with the Concentrate trait", and of the things that are no rows,
    // "build them all now"): the kind's own cost, and whatever a Condition of this creature's adds
    // for the traits of the Strike row and of the weapon. Asked only of a Strike that pays here,
    // in an encounter (outside one nothing is paid): a finished preparation, a part of a Maneuver,
    // a free Strike and the flow's blind dice were priced where they were paid. An Intercept is
    // priced once, as the Reaction it is, by the traits of the Talent that grants it. THIS CLIENT
    // PRICES ONLY TO DECIDE "PREPARE OR DECLARE" and to pay a Strike with no declaration behind
    // it: a declared Strike pays the number the attack's record keeps (attack-source.mjs,
    // `maneuverFrom`), which is also the number a Blow cancelled before any die gives back.
    const flat = n => ({ n, listed: n, extra: 0, raise: null, words: "", reason: "" });
    const raising = !paid && !!this.inEncounter && raisesCosts(this);
    const strikeTraits = (raising && !reactionStrike)
      ? [...(await nativeTraits(this, "strike")), ...(weapon.system.traits ?? [])] : null;
    const priceOf = key => {
      const cost = (SW.STRIKE_KINDS[key] ?? SW.STRIKE_KINDS[SW.DEFAULT_STRIKE]).cost;
      return strikeTraits ? priced(this, cost, strikeTraits) : flat(cost);
    };
    const interceptPrice = () => (raising ? answerPrice(this, { reaction: "intercept" }) : flat(SW.REACTIONS.intercept.cost));
    // PREPARED WHEN THE KIND IS, OR WHEN ITS PRICE REACHES THREE (ruling 376, by the book): a
    // Focused Strike with a weapon that carries Concentrate costs three while Heedless. Never a
    // Reaction's Strike, which answers something already happening and is paid in full.
    const preparesAt = key => !!this.inEncounter && !paid && !reactionStrike
      && (!!SW.STRIKE_KINDS[key]?.prepared || (priceOf(key).n >= SW.PREPARED_THRESHOLD));
    // What a spend says: the kind, what is paid, and why when that is more than the kind's own
    // cost ("Quick ❷ (Heedless +1): Shortsword"), as a raised row's spend reads.
    const paidLabel = (key, price = priceOf(key)) => {
      const kind = SW.STRIKE_KINDS[key] ?? SW.STRIKE_KINDS[SW.DEFAULT_STRIKE];
      return `${game.i18n.localize(kind.label)} ${SW.ACTION_GLYPHS[price.n] ?? price.n}${(price.extra && price.words) ? ` (${price.words})` : ""}: ${weapon.name}`;
    };
    const interceptLabel = (price = interceptPrice()) => {
      const r = SW.REACTIONS.intercept;
      return `${game.i18n.localize(r.label)} ${SW.ACTION_GLYPHS[price.n] ?? price.n}${SW.REACTION_GLYPH}${(price.extra && price.words) ? ` (${price.words})` : ""}: ${weapon.name}`;
    };
    // What a DECLARED Strike is paid at: the number the attack's record keeps, read by the
    // coordinator off this creature's own Items and Conditions, so the spend and a cancelled
    // Blow's return cannot differ. A record with no number is priced here, as before 0.53.0.
    const recorded = (pub, fallback) => {
      const kept = pub?.maneuver?.cost;
      if ((kept === null) || (kept === undefined) || !Number.isFinite(Number(kept))) return fallback;
      const n = Math.max(0, Number(kept));
      return { ...fallback, n, extra: Math.max(0, n - fallback.listed), words: String(pub.maneuver.raised ?? "") };
    };

    // WHAT THIS CREATURE CANNOT SEE CANNOT BE AIMED AT (0.48.0; rulings 535 and 554): a target
    // that is Hidden or Undetected to it is dropped for a player, who is told how to guess at a
    // square; the GM is told and the attack goes on, since an adversary's guess is the GM's. Asked
    // BEFORE the gate, so a Strike that names only what cannot be seen spends nothing, not even
    // the GM's leave. Never for the flow's blind dice, a Reaction's Strike (its card named the
    // target) or a finished preparation's remembered targets.
    // A FINISHED PREPARATION IS NEVER DROPPED HERE (the review of 0.48.0): its actions are spent
    // and its preparation is settled before this is called, so a Finish that names only what
    // cannot be seen goes on with no target (the square question, then the plain roll), where
    // through the first cut the Strike was gone with nothing rolled.
    let aimed = null;
    if (!blind && !reactionStrike && !(askedTargets ?? []).length) {
      const named = this.declaredTargets({ targetTokenId, targetUuid: askedTarget });
      aimed = this.seenTargets(named);
      if (named.length && !aimed.length && !prepared) return null;
    }

    // STRIKE AT A SQUARE is asked BEFORE the gate as well (the review of 0.48.0), wherever this
    // creature may act without asking: the gate spends the GM's leave for one off-turn Maneuver,
    // and through the first cut closing the question after it lost the leave with nothing done.
    // Where the creature may not act yet, the gate goes first and sends its request, and the
    // question is asked on the use the GM's leave allows. Null: the question was closed.
    let squarePick;
    let squareAsked = false;
    if (!blind && !reactionStrike && aimed && !aimed.length
        && !preparesAt(strike)
        && (paid || this.canActNow())) {
      squareAsked = true;
      squarePick = await this.#squareFor({ given: askedSquare, ask: rest.dialog !== false });
      if ((squarePick === null) && !prepared) return null;
      // A finished preparation whose question was closed is rolled at nobody, as a Finish with
      // no target always has been: the roll's own window is where it may still be thought over.
      if (squarePick === null) squarePick = undefined;
    }

    // A Strike that is not a Reaction's, made outside this actor's Opportunity, waits for the GM
    // (0.19.0); a Prepared Strike finishing, a free Strike and the flow's blind roll were gated
    // when they began.
    if (!paid && !(await this.mayActNow({
      label: paidLabel(strike),
      reaction: !!reactionStrike
    }))) return null;

    // Your named target first, then your Foundry target, then the one target this token is
    // remembered as having, so a reload does not cost you the Threshold along with the arrow.
    // The flow's blind roll is for the one defender it names (0.26.0: one die for each): a
    // defender whose token is not on the viewed scene is nobody here, never the user's target.
    let targetToken = targetTokenId ? (canvas.tokens?.get(targetTokenId) ?? null) : null;
    if (!targetToken && askedTarget) targetToken = this.#tokenFor(askedTarget);
    if (!targetToken && !blind) targetToken = SwCheck.currentTarget();
    if (!targetToken && !blind) {
      const remembered = this.tokenOnScene()?.getFlag(SW.SYSTEM_ID, "targets")?.ids ?? [];
      const only = (remembered.length === 1) ? canvas.tokens?.get(remembered[0]) : null;
      if (only?.actor) targetToken = only;
    }
    // A target dropped above (it cannot be seen) is no reference for reach either (0.48.0).
    if (aimed && targetToken && !aimed.includes(targetToken)) targetToken = aimed[0] ?? null;

    // Declaring (brief, Entry points): every Strike at a target declares, a Reaction Strike (an
    // Intercept, the Riposte) included since 0.12.0 (ruling 161: the defender names a basic
    // Defense in the prompt rather than having one read for them); only the flow's own blind roll
    // does not. The targets are snapshotted now: every token the user has targeted, or the one the
    // caller named. With several, the first stands in as the reference for reach and the thrown
    // inference below.
    const declaring = !blind;
    // A finished preparation's targets stand, every one still on the scene (0.26.0; through
    // 0.25.0 a Prepared Committed Strike remembered one and Finished against it alone).
    const kept = declaring ? (askedTargets ?? []).map(uuid => this.#tokenFor(uuid)).filter(t => t?.actor) : [];
    const targets = !declaring ? []
      : (kept.length ? kept : (aimed ?? this.declaredTargets({ targetTokenId, targetUuid: askedTarget })));
    if (declaring && targets.length && (!targetToken || kept.length)) targetToken = targets[0];

    const targetActor = targetToken?.actor ?? null;
    const attackerToken = this.tokenOnScene();
    const gap = (attackerToken && targetToken && canvas?.ready) ? gapBetween(attackerToken, targetToken.document) : null;

    // Melee for a weapon in hand, Ranged for one that leaves it. A Thrown weapon leaves the hand
    // when its target is beyond your Total Reach with it, unless the caller says otherwise.
    const reachWith = (this.system.reach ?? 0) + (weapon.system.reach ?? 0);
    const thrown = askedThrown ?? (!!weapon.system.flags?.thrown && !weapon.system.isRanged
      && (gap !== null) && (gap > reachWith));
    const ranged = !!weapon.system.isRanged || thrown;
    const slug = thrown ? SW.RANGED_SLUG : (weapon.system.strikeSlug ?? (ranged ? SW.RANGED_SLUG : SW.MELEE_SLUG));
    const rank = this.weaponRank(weapon, slug);

    // AMMUNITION (0.29.0; rulings 290 and 291; Mike: "For a ranged weapon, it must also be
    // loaded"). What this Strike does to the shots in the weapon is `shotPlan`'s to say, read
    // again at each moment since the count may have changed under an open dialog: a shot is used
    // in an encounter, an empty weapon is WARNED ABOUT AND NEVER REFUSED (Mike: "Warn and go on"),
    // a throw and a weapon that takes no ammunition use nothing. Said early as a notice, so a
    // player about to Prepare three actions behind an empty crossbow knows; said on a card and
    // counted when the Strike is certain, never on the flow's blind dice. WHO COUNTS: a declared
    // Strike's shot is the coordinator's to take and to give back, on the client that holds the
    // attack's record (attack-coordinator.mjs, `#queueShot`), and this client only says "not
    // loaded" when the record does; a Strike with no target has no record, so its shot is taken
    // here (`settleShot`, below). "In an encounter" is membership of a running Combat, the rule
    // the declaration reads, and not the Combat this client happens to view.
    const shotNow = () => shotPlan(
      { takes: !!weapon.system.takesAmmunition, shots: Number(weapon.system.shots) || 0 },
      { inEncounter: !!AttackCoordinator.encounterOf(this), thrown }
    );
    if (!blind && !prepared && shotNow().warn) {
      ui.notifications.warn(game.i18n.format("STARWROUGHT.Loaded.emptyNotice", { name: this.name, weapon: weapon.name }));
    }
    /**
     * A Strike with NO DECLARATION behind it is certain: the shot leaves the weapon, or the table
     * is told there was none. Nothing else writes this Strike's shot.
     */
    const settleShot = async () => {
      const plan = shotNow();
      if (plan.warn) await this.#announceUnloaded(weapon);
      if (plan.uses && weapon.isOwner) {
        // swAnnounced: the Strike's own card is the record; the audit speaks only of a count
        // corrected by hand.
        await weapon.update({ "system.loaded": plan.left }, { swAnnounced: true });
      }
    };

    // DECLARE rather than roll. A Committed Strike ❸ in an encounter still Prepares as today
    // (PHB v4.10: one action now, the rest reserved) and declares when finishPrepared re-enters
    // here with `prepared: true`; the dialog it opens may still change the Strike, and beforeRoll
    // below declares the changed one. Everything else declares now, with no dialog: the Strike
    // kind is the button pressed, and the dialog opens at the roll step with it locked.
    // Since 0.53.0 so does a Strike whose price a Condition raised to three (ruling 376).
    const preparesNow = preparesAt(strike);
    // The declaration is the Maneuver (0.5.3; Mike: "I used a deliberate strike, but I don't think
    // it reduced my actions by 2"): a character's Strike pays when it declares, as an adversary's
    // does, and the flow's roll step pays nothing (`blind` counts as paid below). A Prepared
    // Strike paid when it was Prepared, a Reaction's Strike was paid by the Reaction, and a Blow
    // the GM cancels before any die returns the cost (AttackCoordinator).
    // A STRIKE THE ATTACKER'S CONDITION FORBIDS IS SAID, AND GOES ON (0.45.0, ruling 489; a
    // `MUST` on a Condition it has: documents/actor/limits.mjs). Once, where the Strike is
    // committed: as it declares, or as a Strike with no target pays. Never for the flow's blind
    // dice, which belong to a Strike already declared, and never for a finished preparation,
    // which was said where it was Prepared.
    const sayStrike = async () => {
      if (blind || prepared) return;
      await this.sayForbidden?.({ word: "strike", name: game.i18n.format("STARWROUGHT.Forbidden.strike", { weapon: weapon.name }) });
    };
    const declareStrike = async (kindKey, square = null) => {
      const pub = await AttackCoordinator.declare({
        attacker: this, weaponId, strike: kindKey, targets, prepared, free, thrown, reaction: reactionStrike, square,
        // The Maneuver this Strike is a part of (0.52.0), for the attack's own card to name, and
        // which part of which use, so a Blow cancelled before any die can give the part back.
        partOf: part?.record?.name ?? "",
        part: part ? { nonce: String(part.record?.nonce ?? ""), index: part.index } : null
      });
      if (!pub) return pub;
      // A part's Blow is in play from here (the review of 0.52.0): noted BEFORE the part is
      // marked, since the mark is what starts the next part, and that must find the Blow.
      if (part && !pub.missed) noteBlow(this, pub);
      await sayStrike();
      // The part is made as the Strike is declared (0.52.0), at something or at an empty square.
      await markPart();
      // A SQUARE WITH NOTHING IN IT (0.48.0; ruling 554): the Strike is spent on nothing. There
      // is no record behind it, so this client pays, takes the shot and ends what an attack
      // ends, as for a Strike at no target, and says what happened.
      if (pub.missed) {
        if (!paid) {
          const price = priceOf(kindKey);
          await this.spendActions(price.n, { label: paidLabel(kindKey, price) });
        }
        await settleShot();
        await endEventWindows(this, "attack").catch(err => console.error(`STARWROUGHT | what ${this.name}'s attack ends could not be ended`, err));
        await this.#announceEmptySquare(weapon, kindKey);
        return pub;
      }
      // The declaration stands, and the coordinator took the shot as it recorded the Blow, for a
      // Strike that pays here and for one already paid (a finished preparation, a Reaction's)
      // alike. The record says when the weapon was empty: the Strike goes on, and the table is told.
      if (pub.maneuver?.unloaded) await this.#announceUnloaded(weapon);
      if (paid) return pub;
      if (reactionStrike === "intercept") {
        // Intercept ❶↺: the Reaction's own cost, in place of the Strike's, paid as the Blow is
        // declared and returned by the coordinator if the Blow is cancelled before the die.
        // Raised once, as the Reaction it is (0.53.0): the number the record keeps.
        const price = recorded(pub, interceptPrice());
        await this.spendActions(price.n, { label: interceptLabel(price) });
      } else {
        const price = recorded(pub, priceOf(kindKey));
        await this.spendActions(price.n, { label: paidLabel(kindKey, price) });
      }
      return pub;
    };
    if (declaring && targets.length && !preparesNow) return declareStrike(strike);

    // STRIKE AT A SQUARE (0.48.0; ruling 554): nothing is targeted. A creature that is Hidden to
    // this one is known to be somewhere, and is attacked by guessing where: a click on the map,
    // which the coordinator reads. Offered only where it could matter (something is Hidden to
    // this creature), or when the caller asks for it; never for a Strike about to Prepare (it
    // asks when it Finishes) or a Reaction's.
    if (declaring && !targets.length && !preparesNow && !reactionStrike) {
      // Asked above, before the gate, wherever it could be; here for what is left (a finished
      // preparation whose remembered targets have all left the scene).
      let square = squareAsked ? squarePick : await this.#squareFor({ given: askedSquare, ask: rest.dialog !== false });
      if ((square === null) && !prepared) return null;
      if (square === null) square = undefined;
      if (square) return declareStrike(strike, square);
    }

    // A Strike at a target the weapon cannot reach is said on the card, never refused, so the GM
    // can adjudicate (Mike, 2026-10-01). Melee: the gap is more than Natural Reach plus the
    // weapon's. Ranged or thrown: the gap is more than the weapon's range. No target, no note.
    let rangeNote = null;
    if (gap !== null) {
      const feet = Math.round(gap);
      if (!ranged && (gap > reachWith)) {
        rangeNote = game.i18n.format("STARWROUGHT.Strike.outOfReach", { gap: feet, reach: reachWith });
      } else if (ranged) {
        const range = thrown ? weapon.system.flags?.thrown : weapon.system.flags?.ranged;
        if (Number.isFinite(range) && (range > 0) && (gap > range)) {
          rangeNote = game.i18n.format("STARWROUGHT.Strike.outOfRange", { gap: feet, range });
        }
      }
    }

    // The Strike Attribute (PHB v4.21, The Attack): the weapon's own, Might for a throw (ruling
    // 129); a Maneuver's Key Attribute may stand in when higher, which the dialog offers from the
    // owned Talents and Maneuvers that have one and the roll applies when the player picks one.
    const strikeAttribute = this.system.strikeAttributeFor?.(weapon, { thrown })
      ?? { attribute: thrown ? "might" : weapon.system.attackAttribute, source: "weapon" };
    const maneuverChoices = blind ? [] : (this.system.maneuverChoicesFor?.(weapon, { thrown }) ?? []);

    // No Defense is read here (0.12.0, ruling 159). The defender's answer is theirs: committed in
    // the Combat Prompt, revealed by the coordinator and read there against this die on the flow's
    // blind roll, which the dialog says in so many words. With no target there is no defender, and
    // the dialog's typed Threshold stands.
    const targetDefense = (targetActor || blind)
      ? { key: null, label: "", threshold: null, unavailable: null, hidden: true }
      : null;

    const modifiers = [...(givenModifiers ?? [])];

    // Unwieldy N: a −2 Situation penalty against a target within N feet, measured edge to edge
    // like everything else on the grid, and no attack at all while Grabbed. The penalty is applied;
    // the Grabbed clause is announced, since nothing in this system prevents a roll.
    const unwieldy = weapon.system.flags?.unwieldy ?? 0;
    if (unwieldy) {
      if ((gap !== null) && (gap <= unwieldy)) {
        modifiers.push({
          label: game.i18n.format("STARWROUGHT.Roll.unwieldy", { n: unwieldy }),
          value: SW.UNWIELDY_PENALTY,
          type: "situation"
        });
      }
      // Once for the attack: with the first of the flow's dice, not with each.
      if (this.statuses?.has("grabbed") && (!blind || firstDie)) await this.#announceGrabbed(weapon);
    }

    // Support (PHB v4.10, Allies in the Exchange): +1 Situation to a melee attack per other
    // conscious ally whose Total Reach includes the target, to a maximum of +2. Same type as
    // Control's penalty, so the two are resolved against each other rather than added.
    if (!ranged && targetToken && attackerToken) {
      const support = this.supportFor(targetToken, attackerToken);
      if (support.count) {
        modifiers.push({
          label: game.i18n.format("STARWROUGHT.Roll.support", { n: support.count, names: support.names.join(", ") }),
          value: support.count,
          type: "situation"
        });
      }
    }

    // Your partner's attacks with the Controlled weapon take a −2 Situation penalty (The Bind).
    // "The Controlled weapon" is the bound implement, read by the one rule the attack's Bind plan
    // reads (combat/bind-rules.mjs, 0.27.0). In the attack flow this die is thrown before the
    // attack ends the Bind, so the Bind is read as it stands.
    const bind = this.system.bind;
    const controlledWeapon = (bind?.state === "controlled") && usesBoundImplement(bind, { source: "weapon", name: weapon.name });
    // The Binds a Strike with no declaration behind it ends (0.27.0): decided in `beforeRoll`, once
    // the Strike is certain, and written in two halves, as the book words them. A declared Strike's
    // are the coordinator's, decided once for the whole attack (attack-coordinator.mjs).
    let bindPlan = null;
    const endBinds = async when => {
      for (const end of bindPlan?.ends ?? []) {
        const mine = end.uuid === this.uuid;
        // "If a participant attacks with an unbound weapon or limb, the Bind ends before the attack
        // roll"; with the bound implement the Strike resolves first, and a Controller struck by a
        // third party loses the line as the blow resolves.
        const before = mine && (end.reason === "unbound");
        if (before !== (when === "before")) continue;
        const actor = mine ? this : targetActor;
        if (actor?.isOwner) await actor.endBind({ id: end.bindId, reason: end.reason });
      }
    };
    if (controlledWeapon) {
      modifiers.push({
        label: game.i18n.format("STARWROUGHT.Roll.controlledWeapon", { weapon: weapon.name }),
        value: SW.CONTROLLED_PENALTY,
        type: "situation"
      });
    }

    const kindLabel = key => `${game.i18n.localize(SW.STRIKE_KINDS[key].label)} ${SW.ACTION_GLYPHS[SW.STRIKE_KINDS[key].cost]}`;
    const reactionLabel = reactionStrike
      ? ` · ${game.i18n.localize(SW.REACTIONS[reactionStrike]?.label ?? "STARWROUGHT.Reaction.label")}`
      : "";
    // A part of a Maneuver says whose (0.52.0): "Quick Strike ❶ · As part of Finisher · Melee Strike".
    const partLabel = part
      ? ` · ${game.i18n.format("STARWROUGHT.Subordinate.partOf", { parent: part.record?.name ?? "" })}`
      : "";
    const subtitleFor = key => `${kindLabel(key)}${reactionLabel}${partLabel} · ${
      game.i18n.localize(ranged ? "STARWROUGHT.Roll.rangedStrike" : "STARWROUGHT.Roll.meleeStrike")}`;

    const config = foundry.utils.mergeObject({
      actor: this,
      item: weapon,
      weaponId,
      kind: "attack",
      slug,
      rankOverride: rank,
      attribute: strikeAttribute.attribute,
      attributeSource: strikeAttribute.source,
      maneuverChoices,
      label: weapon.name,
      subtitle: subtitleFor(strike),
      strike,
      // The declared Strike is locked at the roll step, as a paid one always was.
      lockStrike: paid || !!reactionStrike || blind,
      // What each kind is paid at and whether it is Prepared (0.53.0), for the window's buttons:
      // only while a Condition of this creature's raises a cost. Null reads as it always did.
      strikePrices: (raising && !reactionStrike)
        ? Object.fromEntries(Object.keys(SW.STRIKE_KINDS).map(key => {
          const price = priceOf(key);
          return [key, { n: price.n, extra: price.extra, words: price.words, reason: price.reason, prepared: preparesAt(key) }];
        }))
        : null,
      prepared,
      asReaction: reactionStrike,
      modifiers,
      // No Threshold is known here: the coordinator reads the committed Defense's (ruling 159),
      // or the dialog takes one typed for a Strike with no defender.
      threshold: null,
      thresholdLabel: "",
      targetUuid: blind ? "" : (targetToken?.document?.uuid ?? ""),
      targetDefense,
      defenseForced: true,
      defenseNote: null,
      rangeNote,
      reaction: null,
      reactionNote: null,
      defender: blind ? null : targetActor,
      defenderRigid: blind ? null : (targetActor?.rigidImplement ?? null),
      // The flow's blind die (0.48.0; the review): a rule about who is Hidden to whom is left to
      // the pairing, which knows the defender (rules/kinds/bonus.mjs, `flowDie`).
      flowDie: blind === true,
      attackerTokenUuid: attackerToken?.uuid ?? "",
      // The token's name, not the actor's: the token name is the one the GM chose to show.
      targetName: targetToken?.name ?? "",

      // Once the dialog has settled which Strike this is: pay for it, or turn a Committed Strike
      // into a Prepared Maneuver that resolves at the next Opportunity and never reaches the die
      // now. A Strike already paid for (a finished preparation, a riposte) spends nothing.
      beforeRoll: async cfg => {
        const kind = SW.STRIKE_KINDS[cfg.strike];
        cfg.subtitle = subtitleFor(cfg.strike);
        // The dialog opened for a Committed Strike, which Prepares, and the player chose a Quick
        // or Focused one instead: with the flow on and a target, that Strike declares.
        if (declaring && targets.length && !paid && !preparesAt(cfg.strike)) {
          await declareStrike(cfg.strike);
          return false;
        }
        if ((reactionStrike === "intercept") && !blind) {
          // Intercept ❶↺ with no target to declare at: the Reaction's own cost, in place of the
          // Strike's. (The flow's blind roll paid at the declaration.)
          const price = interceptPrice();
          await this.spendActions(price.n, { label: interceptLabel(price) });
          await sayStrike();
        } else if (!paid) {
          const price = priceOf(cfg.strike);
          if (preparesAt(cfg.strike)) {
            await this.prepare({
              kind: "strike",
              label: `${weapon.name}: ${kindLabel(cfg.strike)}`,
              cost: price.n,
              // The kind's own cost, and why this costs more (0.53.0): only when a Condition
              // raised it, so every other Prepared Strike is stored exactly as before.
              ...(price.extra ? {
                listed: price.listed,
                note: game.i18n.format("STARWROUGHT.Cost.raisedTo", { reason: price.reason, pays: SW.ACTION_GLYPHS[price.n] ?? price.n })
              } : {}),
              weaponId,
              targetTokenId: targetToken?.id ?? "",
              targetUuid: targetToken?.document?.uuid ?? "",
              // Every target it was aimed at (0.26.0), for Finish to declare against.
              targetUuids: targets.map(t => t.document?.uuid ?? "").filter(Boolean),
              strike: cfg.strike
            });
            return false;
          }
          await this.spendActions(price.n, { label: paidLabel(cfg.strike, price) });
          await sayStrike();
        }
        // A part of a Maneuver made at no target (0.52.0) is made here, where a Strike with no
        // declaration behind it is certain; said as any Strike is, since its row's use paid for it.
        if (part && !blind) {
          await sayStrike();
          // MADE BY ANOTHER STRIKE WHILE THIS WINDOW STOOD OPEN (the review of 0.52.0: two
          // weapons' roll windows, each read as the part when it opened): this one is no part
          // after all, and pays for itself, where through the first cut both were free.
          if (!(await markPart())) {
            // At its own price (0.53.0; the review): it is an ordinary Strike now, so a Condition
            // raises it as it would any other. Priced here, since a part's Strike was not priced.
            const late = (this.inEncounter && raisesCosts(this))
              ? priced(this, kind.cost, [...(await nativeTraits(this, "strike")), ...(weapon.system.traits ?? [])])
              : flat(kind.cost);
            await this.spendActions(late.n, { label: paidLabel(cfg.strike, late) });
          }
        }
        // A Strike with no declaration behind it is certain here (0.29.0): its shot leaves the
        // weapon. The flow's blind dice belong to a declared attack, whose shot left as it declared.
        if (!blind) await settleShot();
        // The Bind rules (PHB v4.25, Ending a Bind), for a Strike the attack flow does not carry: a
        // blind die is one pairing of a declared attack, whose Binds the coordinator ends once,
        // for every source and every defender, before the first result card (0.27.0; through
        // 0.26.1 they were ended here, at each die, for a character's weapon alone).
        // So is what lasts "UNTIL: attack" (0.47.0, ruling 526): Taking Cover ends with a Strike
        // that is certain, here for one at no target, on the coordinator for a declared one.
        if (!blind) {
          await endEventWindows(this, "attack").catch(err => console.error("STARWROUGHT | what a Strike ends could not be ended", err));
        }
        if (!blind) {
          bindPlan = attackBindPlan({
            attacker: {
              uuid: this.uuid,
              bind: this.system.bind,
              shields: this.items.filter(i => (i.type === "shield") && i.system.held).map(i => i.name)
            },
            defenders: targetActor ? [{ id: "t1", uuid: targetActor.uuid, bind: targetActor.system.bind }] : [],
            maneuver: { source: "weapon", name: weapon.name }
          });
          await endBinds("before");
        }
        return true;
      },

      // The blow has resolved: the Bind its bound implement was in ends, and a Controller struck by
      // a third party loses the line. (A committed Reaction's ❶ is charged by the coordinator's
      // resolution, never here.) Writes land only where this client owns the actor.
      afterRoll: async () => {
        await endBinds("after");
      }
    }, rest, { inplace: false });
    // The blind roll never posts, whatever a caller's passthrough says: the coordinator's
    // resolution cards are the record.
    if (blind) config.postCard = false;
    return SwCheck.roll(config);
  }

  /**
   * The Strike part of a Maneuver this creature is in the middle of (0.52.0; rules/parts.mjs): the
   * first pending part that is a Strike of this kind, of a record made in the Opportunity now
   * running. Null with none. The record is on this actor: a row with parts writes it on the actor
   * that used it.
   * @param {string} strike  quick | deliberate
   * @returns {{index: number, part: object, record: object}|null}
   */
  #strikePartFor(strike) {
    const record = this.getFlag?.(SW.SYSTEM_ID, PARTS_FLAG) ?? null;
    const at = strikePart(record, { strike, encounter: encounterContext() });
    return at ? { ...at, record } : null;
  }

  /**
   * The part has been made: marked on the record, with every part before it that was passed over.
   * Read again as it is written, since a drag or another Strike may have moved it meanwhile; a
   * record that is no longer this one, or a part no longer pending, is left alone.
   * @param {{index: number, record: object}} part
   * @returns {Promise<boolean>}  Whether THIS call marked the part: false when it was no longer
   *   pending (another Strike made it meanwhile), or this client may not write the actor.
   */
  async #partMade(part) {
    // Through the one writer (documents/parts.mjs): on the record as it stands when its turn comes.
    const written = await writeParts(this, now => ((now && (now.nonce === part.record?.nonce) && (now.parts?.[part.index]?.state === "pending"))
      ? withPartMade(now, part.index) : null));
    if (!written) return false;
    // What the row names next is started (a Maneuver's own use; a second Strike's chooser), as it
    // is after a part's drag. Never awaited, and a chain already running does nothing more: the
    // row's own chain made this Strike and goes on by itself (`SwItem#advanceParts`). A Strike
    // that was declared holds the chain until its attack is complete (`liveBlowOf`).
    import("../item.mjs")
      .then(({ SwItem }) => SwItem.continueParts(this))
      .catch(err => console.error("STARWROUGHT | the next part of a Maneuver could not be started", err));
    return true;
  }

  /**
   * STRIKE, FROM THE MANEUVER (0.29.0, ruling 295; Mike: "There should be 1/2/3 action buttons on
   * the Strike row on the Maneuvers tab... when you click on it, you can choose what you want to
   * Strike with (eg unarmed, the weapon in your left hand, the weapon in your right hand, etc.)").
   * The Strike Maneuver's own behaviour (documents/maneuvers.mjs, `RESOLVERS.strike`), so
   * the row's name, its three buttons and a macro are doors to one thing: choose what to Strike
   * with (apps/strike-picker.mjs: the weapons in hand, the Unarmed Strike last; one choice asks
   * nothing), then the weapon row's own Strike, `rollAttack`, which gates, declares and pays.
   * A row whose part is a Strike opens this too (0.52.0): the Strike it leads to finds the part.
   * @param {object} [options]
   * @param {string} [options.strike]    quick | deliberate | committed. Default SW.DEFAULT_STRIKE.
   * @param {string} [options.weaponId]  The weapon, when the caller already knows.
   * @param {boolean} [options.dialog]   Passed to the roll (a Shift-click skips its dialog).
   * @returns {Promise<object|null>}
   */
  async strikeWith({ strike, weaponId = "", dialog } = {}) {
    const kind = SW.STRIKE_KINDS[strike] ? strike : SW.DEFAULT_STRIKE;
    let id = weaponId;
    if (!id) {
      const { pickStrikeWeapon } = await import("../../apps/strike-picker.mjs");
      id = await pickStrikeWeapon(this, { strike: kind });
    }
    if (!id) return null;
    return this.rollAttack(id, { strike: kind, ...((dialog === undefined) ? {} : { dialog }) });
  }

  /**
   * An adversary's Maneuver (0.5.0 brief, Entry points): declare one of its attack rows, Quick ❶,
   * Focused ❷ or Committed ❸, against the GM's current targets. Adversaries do not roll in
   * STARWROUGHT, so there is no roll-at-once form of this and the `attackFlow` setting does not
   * apply: player-controlled targets get the defend prompt and then roll Defense against the
   * attack's Threshold; an adversary target falls to the adversary-against-adversary rule. The
   * Strike's actions are paid once the declaration stands, since the declaration is the Maneuver.
   * @param {string} itemId   An action Item on this actor with `system.attack.enabled`.
   * @param {object} [options]
   * @param {string} [options.strike]  quick | deliberate | committed. Default SW.DEFAULT_STRIKE.
   * @returns {Promise<object|null>} the workflow, or null when nothing was declared
   */
  async attackWith(itemId, { strike = SW.DEFAULT_STRIKE } = {}) {
    const item = this.items.get(itemId);
    if (!item || (item.type !== "action") || !item.system.attack?.enabled) return null;
    if (!SW.STRIKE_KINDS[strike]) strike = SW.DEFAULT_STRIKE;
    // Every target must be an actor: a bare token has no Defense to answer with.
    const named = Array.from(game.user?.targets ?? []).filter(t => t?.actor);
    if (!named.length) {
      ui.notifications.warn(game.i18n.localize("STARWROUGHT.Notify.noTarget"));
      return null;
    }
    // AWARENESS (0.48.0; ruling 554): a target this adversary cannot see. The GM is told and the
    // attack goes on (an adversary's guess is the GM's to allow); a player who runs an adversary
    // of their own has it dropped, as for a character's Strike (`seenTargets`).
    const targets = this.seenTargets(named);
    if (!targets.length) return null;
    const workflow = await AttackCoordinator.declare({ attacker: this, attackId: itemId, strike, targets });
    if (!workflow) return null;
    // A Committed ❸ by an adversary is paid in full here: the Prepared machinery is a weapon's
    // (finishPrepared re-enters rollAttack), and nothing of an adversary's reaches a die.
    const kind = SW.STRIKE_KINDS[strike];
    // WHAT THE RECORD SAYS IT IS PAID AT (0.53.0; ruling 608): the kind's cost, and what a Condition
    // of the adversary's adds for the traits of its attack row and of its Strike row. Paid in
    // full, never Prepared, as an adversary's Committed Strike is.
    const kept = workflow.maneuver?.cost;
    const due = ((kept !== null) && (kept !== undefined) && Number.isFinite(Number(kept))) ? Math.max(0, Number(kept)) : kind.cost;
    const why = ((due > kind.cost) && workflow.maneuver?.raised) ? ` (${workflow.maneuver.raised})` : "";
    await this.spendActions(due, {
      label: `${game.i18n.localize(kind.label)} ${SW.ACTION_GLYPHS[due] ?? due}${why}: ${item.name}`
    });
    // An attack the adversary's Condition forbids is said to the GM, and goes on (0.45.0).
    await this.sayForbidden?.({ word: "strike", name: game.i18n.format("STARWROUGHT.Forbidden.strike", { weapon: item.name }) });
    return workflow;
  }

  /**
   * The targets a declaration snapshots (brief): the token the caller named, else every token this
   * user has targeted that has an actor behind it, else the one target this actor's token is
   * remembered as having. Changing Foundry targets afterwards changes nothing. A Strike's and a
   * Cast's alike (0.12.0; `castSpell` reads it too).
   * @param {object} [options]
   * @param {string} [options.targetTokenId]
   * @param {string} [options.targetUuid]
   * @returns {Token[]}
   */
  declaredTargets({ targetTokenId = "", targetUuid = "" } = {}) {
    const named = targetTokenId ? (canvas.tokens?.get(targetTokenId) ?? null) : null;
    if (named?.actor) return [named];
    const asked = targetUuid ? this.#tokenFor(targetUuid) : null;
    if (asked?.actor) return [asked];
    const targeted = Array.from(game.user?.targets ?? []).filter(t => t?.actor);
    if (targeted.length) return targeted;
    const remembered = this.tokenOnScene()?.getFlag(SW.SYSTEM_ID, "targets")?.ids ?? [];
    const only = (remembered.length === 1) ? canvas.tokens?.get(remembered[0]) : null;
    return only?.actor ? [only] : [];
  }

  /**
   * The targets this creature can aim at (0.48.0; rulings 535 and 554): a target that is Hidden
   * or Undetected to it is dropped for a player, with a notice that says how to guess at a
   * square; for the GM it is kept, with a notice (an adversary's guess is the GM's). A creature
   * with no token on the scene sees whatever it is handed.
   * @param {Token[]} targets
   * @returns {Token[]}
   */
  seenTargets(targets) {
    const list = Array.isArray(targets) ? targets : [];
    const own = this.tokenOnScene?.() ?? null;
    if (!own || !list.length) return list;
    const unseen = list.filter(t => {
      const doc = t?.document ?? t;
      try { return !!doc && (doc.parent === own.parent) && (doc.id !== own.id) && isUnseen(stateBetween(doc, own)); }
      catch { return false; }
    });
    if (!unseen.length) return list;
    const names = unseen.map(t => { const doc = t.document ?? t; return shownName(doc.uuid, doc.name); }).join(", ");
    if (game.user.isGM) {
      ui.notifications.info(game.i18n.format("STARWROUGHT.Awareness.gmGuess", { name: this.name, targets: names }));
      return list;
    }
    ui.notifications.warn(game.i18n.format("STARWROUGHT.Awareness.cannotSee", { name: this.name, targets: names }));
    return list.filter(t => !unseen.includes(t));
  }

  /**
   * The square a Strike with no target is aimed at (0.48.0; ruling 554): the point the caller
   * gave; else, when the caller asked for one or something is Hidden to this creature and the
   * player says so, one click on the map.
   * @returns {Promise<{x: number, y: number}|null|undefined>}  A point; `undefined` for "no
   *          square, the Strike is at nobody"; null when the question or the pick was closed.
   */
  async #squareFor({ given = undefined, ask = true } = {}) {
    if (given && (typeof given === "object") && Number.isFinite(Number(given.x)) && Number.isFinite(Number(given.y))) {
      return { x: Number(given.x), y: Number(given.y) };
    }
    const own = this.tokenOnScene?.() ?? null;
    if (!own || !canvas?.ready || (own.parent !== canvas.scene)) return undefined;
    if (given !== true) {
      // The GM aims an adversary's guess by targeting; a Shift-click asks nothing.
      if (!ask || game.user.isGM) return undefined;
      let hidden = false;
      try { hidden = othersOf(own).some(t => !t.hidden && (stateBetween(t, own) === "hidden")); } catch { hidden = false; }
      if (!hidden) return undefined;
      const choice = await foundry.applications.api.DialogV2.wait({
        window: { title: game.i18n.localize("STARWROUGHT.Awareness.squareTitle"), icon: "fa-solid fa-crosshairs" },
        content: `<p>${foundry.utils.escapeHTML(game.i18n.format("STARWROUGHT.Awareness.squareAsk", { name: this.name }))}</p>`,
        buttons: [
          { action: "square", label: game.i18n.localize("STARWROUGHT.Awareness.squareYes"), icon: "fa-solid fa-crosshairs", default: true },
          { action: "none", label: game.i18n.localize("STARWROUGHT.Awareness.squareNo"), icon: "fa-solid fa-dice-d20" }
        ],
        rejectClose: false
      }).catch(() => null);
      if (!choice) return null;
      if (choice !== "square") return undefined;
    }
    const { pickPoint } = await import("../../canvas/pick.mjs");
    const point = await pickPoint({ hint: game.i18n.format("STARWROUGHT.Awareness.pickSquare", { name: this.name }) });
    return point ?? null;
  }

  /** "It struck at a square, and nothing was there" (0.48.0; ruling 554): the Strike is spent. */
  async #announceEmptySquare(weapon, kindKey) {
    const kind = SW.STRIKE_KINDS[kindKey] ?? SW.STRIKE_KINDS[SW.DEFAULT_STRIKE];
    const title = `${SW.ACTION_GLYPHS[kind.cost] ?? ""} ${game.i18n.localize(kind.label)}: ${weapon.name}`;
    const body = game.i18n.format("STARWROUGHT.Awareness.emptySquare", { name: this.name });
    await ChatMessage.create({
      speaker: ChatMessage.getSpeaker({ actor: this }),
      content: `<div class="starwrought action-card sw-empty-square">
        <h3>${foundry.utils.escapeHTML(title)}</h3>
        <p><i class="fa-solid fa-crosshairs"></i> ${foundry.utils.escapeHTML(body)}</p></div>`,
      whisper: this.hasPlayerOwner ? [] : ChatMessage.getWhisperRecipients("GM").map(u => u.id),
      flags: { [SW.SYSTEM_ID]: { kind: "emptySquare" } }
    });
  }

  /**
   * A Token on the canvas for a uuid that names a Token or an Actor.
   * @param {string} uuid
   * @returns {Token|null}
   */
  #tokenFor(uuid) {
    const doc = fromUuidSync(uuid);
    if (!doc) return null;
    if (doc.documentName === "Token") return doc.object ?? null;
    if (doc.documentName === "Actor") return doc.getActiveTokens(false, false)[0] ?? null;
    return null;
  }

  /**
   * Support for a melee attack on a target: the other conscious allies whose Total Reach includes
   * it, capped at SW.SUPPORT_MAX. Allies are tokens of the same disposition; an unconscious or
   * dead body grants nothing (a Dying ally that is conscious still threatens, 0.50.0), and neither
   * does anyone who could not actually reach.
   * @param {Token} targetToken
   * @param {TokenDocument} [attackerToken]
   * @returns {{count: number, names: string[]}}
   */
  supportFor(targetToken, attackerToken = this.tokenOnScene()) {
    const names = [];
    if (!canvas?.ready || !targetToken || !attackerToken) return { count: 0, names };
    for (const token of canvas.tokens.placeables) {
      const actor = token.actor;
      if (!actor || (token.document.id === attackerToken.id) || (token.document.id === targetToken.document.id)) continue;
      // A party is never a combatant (0.7.0, party-sheet-plan.md risk 1): a friendly party token
      // standing in reach is nobody's ally and hands out no Support.
      if (actor.type === SW.PARTY_TYPE) continue;
      if (token.document.disposition !== attackerToken.disposition) continue;
      if (token.document.hidden) continue;
      const statuses = actor.statuses ?? new Set();
      if (actor.system.conscious === false) continue;
      if (["unconscious", "dead"].some(s => statuses.has(s))) continue;
      const reach = actor.system.totalReach ?? actor.system.reach ?? 0;
      if (gapBetween(token.document, targetToken.document) > reach) continue;
      names.push(token.name);
      if (names.length >= SW.SUPPORT_MAX) break;
    }
    return { count: names.length, names };
  }

  /**
   * "You cannot attack with it at all while you are Grabbed." Said to the table the way an
   * overspent action is, and never enforced: the roll posts, and the table decides.
   */
  async #announceGrabbed(weapon) {
    const body = game.i18n.format("STARWROUGHT.Roll.unwieldyGrabbed", { name: this.name, weapon: weapon.name });
    ui.notifications.warn(body);
    await ChatMessage.create({
      speaker: ChatMessage.getSpeaker({ actor: this }),
      content: `<div class="starwrought action-card sw-overspend">
        <h3><i class="fa-solid fa-triangle-exclamation"></i> ${
          game.i18n.localize("STARWROUGHT.Roll.unwieldyGrabbedTitle")}</h3>
        <p>${body}</p></div>`,
      whisper: this.hasPlayerOwner ? [] : ChatMessage.getWhisperRecipients("GM").map(u => u.id)
    });
  }

  /**
   * "It was not loaded" (0.29.0, ruling 291). A Strike with an empty ranged weapon is said to the
   * table the way an overspent action is, and never refused: the roll goes on, and the table
   * decides whether the shot was there after all (the Equipment row's chip corrects the count).
   */
  async #announceUnloaded(weapon) {
    const body = game.i18n.format("STARWROUGHT.Loaded.emptyStrike", { name: this.name, weapon: weapon.name });
    await ChatMessage.create({
      speaker: ChatMessage.getSpeaker({ actor: this }),
      content: `<div class="starwrought action-card sw-overspend">
        <h3><i class="fa-solid fa-triangle-exclamation"></i> ${
          game.i18n.localize("STARWROUGHT.Loaded.emptyTitle")}</h3>
        <p>${foundry.utils.escapeHTML(body)}</p></div>`,
      whisper: this.hasPlayerOwner ? [] : ChatMessage.getWhisperRecipients("GM").map(u => u.id)
    });
  }

  /**
   * The Proficiency Rank that actually applies to a weapon, after Handling and Familiarity, in
   * Melee or Ranged. Intuitive costs nothing; Practiced drops a rank; Technical drops you to
   * Untrained.
   * @param {Item} weapon
   * @param {string} [slug]  SW.MELEE_SLUG or SW.RANGED_SLUG; read off the weapon when omitted.
   * @returns {string}
   */
  weaponRank(weapon, slug = null) {
    slug ??= weapon.system.isRanged ? SW.RANGED_SLUG : SW.MELEE_SLUG;
    const base = this.system.proficiency?.(slug)?.rank ?? "untrained";
    const handling = weapon.system.handling ?? "intuitive";
    // `familiar` is the derived set: what your Talents recorded, plus the sheet's own list.
    const familiar = this.system.familiar?.has(weapon.system.group)
      || this.system.familiar?.has(weapon.name);
    if (familiar || handling === "intuitive") return base;
    if (handling === "practiced") return SW.stepRank(base, -1);
    return "untrained";
  }

  /**
   * Roll damage for a Result of a Strike.
   * @param {string} weaponId
   * @param {"hit"|"graze"|"critical"} outcome
   * @param {object} [options]  `strike`, `targetUuid`, `bonus`, `precision`.
   */
  async rollDamage(weaponId, outcome, options = {}) {
    const weapon = this.items.get(weaponId);
    if (!weapon) return null;
    return SwDamage.roll({ actor: this, weapon, outcome, ...options });
  }
};
