/**
 * SwActor: the Cast Maneuver (PHB v4.21, Spellwork; 0.11.0, in the attack flow since 0.12.0). A
 * spell Talent (`system.isSpell`) is cast Quick ❷, Focused ❸ or Committed ❹ (SW.CAST_KINDS): the
 * roll is the discipline's Proficiency (the Talent's Constellation, or its parent when the Talent
 * is a specialty's) with the discipline's Key Attribute, against one of the two Defenses the
 * spell's Threat permits on the target, and the card offers the spell's damage
 * (SwDamage.rollSpell: the discipline's rank in dice, one for a Quick Cast, no Might, delivered as
 * the spell says).
 *
 * No Defense is ever chosen by the system (0.12.0, rulings 159 and 163). A Cast with a target
 * DECLARES through the AttackCoordinator like any Blow: every defender commits one of the Threat's
 * two Defenses and an answer in the Combat Prompt, all reveal, and the caster's one die is read
 * against every target's Threshold (ruling 155). A Focused or Committed Cast in an encounter is
 * Prepared under the three-action rule first and declares when it is Finished, as a Committed
 * Strike does; a Quick Cast declares at once. With no target there is no defender, and the Cast
 * rolls against the Threshold typed in the dialog. Areas, pushes, conditions on a Hit, summons,
 * Temporary Vigor pools and healing are the Talent's text on the card, the table's to apply.
 */

import * as SW from "../../config.mjs";
import { SwCheck } from "../../dice/check.mjs";
import { AttackCoordinator } from "../../combat/attack-coordinator.mjs";
import { castOutcomes } from "../../combat/attack-source.mjs";
// 0.47.0: an Effect that lasts `UNTIL: attack` ends with a Cast at no target.
import { endEventWindows } from "../../rules/effects-state.mjs";
// WHAT A CAST IS PAID AT (0.53.0; ruling 608): the kind's cost and what a Condition adds for the
// traits of the Cast row and of the spell.
import { priced, raisesCosts } from "../../rules/cost.mjs";
import { nativeTraits } from "../../helpers/content.mjs";

/** @param {typeof Actor} Base */
export const CastMixin = Base => class extends Base {
  /**
   * The discipline a spell Talent rolls: its Constellation, or the parent when that Constellation
   * is a group (a specialty within a discipline).
   * @param {Item} talent
   * @returns {{slug: string, name: string, rank: string, proficiency: number, attribute: string}}
   */
  spellDisciplineFor(talent) {
    const own = talent?.system?.constellation ?? "";
    const entry = this.system.constellations?.[own];
    const slug = entry?.parent || SW.getConstellation(own)?.parent || own;
    const prof = this.system.proficiency?.(slug) ?? { rank: "untrained", proficiency: 0, attribute: "wits", name: slug };
    const attribute = (prof.attribute in SW.ATTRIBUTES) ? prof.attribute : (SW.getConstellation(slug)?.attribute ?? "wits");
    return { slug, name: prof.name ?? SW.getConstellation(slug)?.name ?? slug, rank: prof.rank, proficiency: prof.proficiency, attribute };
  }

  /**
   * Cast a spell Talent.
   * @param {string} talentId
   * @param {object} [options]
   * @param {"quick"|"focused"|"committed"} [options.cast]  The commitment; Focused by default.
   * @param {string} [options.targetUuid]     A Token or Actor uuid, instead of the user's targets.
   * @param {string[]} [options.targetUuids]  Several, from a finished preparation.
   * @param {boolean} [options.prepared]      A finished preparation: the actions were paid when it began.
   * @param {boolean} [options.blind]         The attack flow's roll (0.5.0 brief): the die for the
   *                                          coordinator to read against every target, nothing of
   *                                          the defender read, nothing posted, nothing paid.
   * @returns {Promise<object|null>}
   */
  async castSpell(talentId, options = {}) {
    const talent = this.items.get(talentId);
    if (!talent || (talent.type !== "talent") || !talent.system.isSpell) {
      ui.notifications.warn(game.i18n.format("STARWROUGHT.Cast.notASpell", { name: talent?.name ?? talentId }));
      return null;
    }
    if (this.type === "npc") {
      ui.notifications.warn(game.i18n.localize("STARWROUGHT.Cast.npc"));
      return null;
    }
    const {
      cast: askedCast, targetUuid: askedTarget = "", targetUuids: askedTargets = [],
      prepared = false, blind = false, ...rest
    } = options;
    const cast = SW.CAST_KINDS[askedCast] ? askedCast : SW.DEFAULT_CAST;
    const kind = SW.CAST_KINDS[cast];
    const spell = talent.system.spell;
    const discipline = this.spellDisciplineFor(talent);
    const castLabel = `${game.i18n.localize(kind.label)} ${SW.ACTION_GLYPHS[kind.cost]}`;
    const name = SW.plainName(talent.name);

    // WHAT THIS CAST IS PAID AT (0.53.0; ruling 608; Mike: "Heedless' extra action should always
    // apply to all maneuvers with the Concentrate trait", and "build them all now"): the kind's
    // own cost, and whatever a Condition of the caster's adds for the traits of the Cast row and
    // of the spell. Asked only of a Cast that pays here, in an encounter: a finished preparation
    // and the flow's blind dice were priced where they were paid. This client prices to decide
    // "Prepare or declare" and to pay a Cast with no defender; a declared Cast pays the number the
    // attack's record keeps (attack-source.mjs, `maneuverFrom`), which a cancelled Cast gives back.
    const pays = !blind && !prepared;
    const price = (pays && this.inEncounter && raisesCosts(this))
      ? priced(this, kind.cost, [...(await nativeTraits(this, "cast")), ...(talent.system.traits ?? [])])
      : { n: kind.cost, listed: kind.cost, extra: 0, words: "", reason: "" };
    // What a spend says: the kind, what is paid, and why when that is more than the kind's own cost.
    const paidLabel = (p = price) => `${game.i18n.localize(kind.label)} ${SW.ACTION_GLYPHS[p.n] ?? p.n}${(p.extra && p.words) ? ` (${p.words})` : ""}: ${name}`;
    // PREPARED WHEN THE KIND IS, OR WHEN ITS PRICE REACHES THREE (ruling 376, by the book): a Quick
    // Cast of a spell that carries Concentrate costs three while Heedless.
    const prepares = pays && !!this.inEncounter && (!!kind.prepared || (price.n >= SW.PREPARED_THRESHOLD));

    // The targets: the ones a finished preparation remembered, else the one named, else the user's
    // targets, else the one this token is remembered as having (SwActor#declaredTargets).
    const remembered = (askedTargets ?? []).map(uuid => this.#tokenForUuid(uuid)).filter(t => t?.actor);
    // AWARENESS (0.48.0; rulings 535 and 554): a target the caster cannot see is dropped for a
    // player, as for a Strike (`seenTargets`, documents/actor/attack.mjs), and a Cast that named
    // only such targets is not made: nothing is spent, not even the GM's leave. A Cast has no
    // "at a square": an area the caster cannot see into is the GM's to add targets to. Never for
    // the flow's blind dice, or the targets a finished preparation remembered.
    const named = remembered.length ? remembered : this.declaredTargets({ targetUuid: askedTarget });
    const targets = (blind || remembered.length) ? named : this.seenTargets(named);
    // A finished preparation is never dropped here (the review of 0.48.0): it is settled before
    // this is called, so a Finish that names only what cannot be seen is cast at nobody, where
    // through the first cut the Cast was gone with nothing rolled.
    if (named.length && !targets.length && !prepared) return null;
    const targetToken = targets[0] ?? null;
    const targetActor = targetToken?.actor ?? null;

    // A Cast outside this actor's Opportunity waits for the GM (0.19.0); a finished preparation
    // and the flow's blind roll were gated when they began.
    if (pays && !(await this.mayActNow({ label: paidLabel() }))) return null;

    // Prepare first (PHB v4.21: a Focused or Committed Cast is Prepared under the three-action
    // rule in an encounter) and resolve at the next Opportunity; a finished preparation paid already.
    if (prepares) {
      return this.prepare({
        kind: "cast",
        label: `${name}: ${castLabel}`,
        cost: price.n,
        // The kind's own cost, and why this costs more (0.53.0): only when a Condition raised it,
        // so every other Prepared Cast is stored exactly as before.
        ...(price.extra ? {
          listed: price.listed,
          note: game.i18n.format("STARWROUGHT.Cost.raisedTo", { reason: price.reason, pays: SW.ACTION_GLYPHS[price.n] ?? price.n })
        } : {}),
        talentId: talent.id,
        cast,
        targetUuid: targetToken?.document?.uuid ?? "",
        targetUuids: targets.map(t => t.document?.uuid ?? "").filter(Boolean)
      });
    }

    // DECLARE rather than roll (0.12.0): a Cast at a target enters the attack flow, and pays its
    // actions as the declaration stands, as a Strike does. The coordinator reads the Threat and
    // its two Defenses off the Talent; the defenders choose.
    if (!blind && targets.length) {
      const pub = await AttackCoordinator.declare({ attacker: this, talentId: talent.id, cast, targets, prepared });
      if (pub && !prepared) {
        // The number the record keeps (0.53.0), so the spend and a cancelled Cast's return agree.
        const kept = pub.maneuver?.cost;
        const due = ((kept !== null) && (kept !== undefined) && Number.isFinite(Number(kept)))
          ? { ...price, n: Math.max(0, Number(kept)), extra: Math.max(0, Number(kept) - price.listed), words: String(pub.maneuver.raised ?? "") }
          : price;
        await this.spendActions(due.n, { label: paidLabel(due) });
        // A Cast the caster's Condition forbids is said, and goes on (0.45.0; a finished
        // preparation was said where it was Prepared).
        await this.sayForbidden?.({ word: "cast", name: game.i18n.format("STARWROUGHT.Forbidden.cast", { spell: name }) });
      }
      return pub;
    }

    // The flow's blind roll, or a Cast with no defender against a typed Threshold.
    const threatLabel = game.i18n.localize(SW.THREATS[spell.threat]?.label ?? "STARWROUGHT.Threat.label");
    const deliveryLabel = talent.system.spellDelivery ? game.i18n.localize(SW.DELIVERIES[talent.system.spellDelivery].label) : "";
    const subtitle = [castLabel, threatLabel, deliveryLabel, discipline.name].filter(Boolean).join(" · ");
    const config = foundry.utils.mergeObject({
      actor: this,
      item: talent,
      kind: "attack",
      source: "spell",
      spellId: talent.id,
      cast,
      slug: discipline.slug,
      attribute: discipline.attribute,
      label: name,
      subtitle,
      strike: null,
      lockStrike: true,
      // No Defense is read here (ruling 159): the coordinator holds the committed one, or there is
      // no defender at all.
      defense: null,
      defenseForced: true,
      threshold: null,
      thresholdLabel: "",
      targetUuid: blind ? "" : (targetToken?.document?.uuid ?? ""),
      targetName: targetToken?.name ?? "",
      targetDefense: (blind && targetActor) ? { key: null, label: "", threshold: null, unavailable: null, hidden: true } : null,
      defender: blind ? null : targetActor,
      // The flow's blind die (0.48.0; the review): a rule about who is Hidden to whom is the
      // pairing's (rules/kinds/bonus.mjs, `flowDie`).
      flowDie: blind === true,
      attackerTokenUuid: this.tokenOnScene()?.uuid ?? "",
      outcomes: castOutcomes(talent, cast),
      // A Cast with no defender pays here; the flow's blind roll paid at the declaration, and a
      // finished preparation when it began.
      beforeRoll: async () => {
        if (!(prepared || blind)) {
          await this.spendActions(price.n, { label: paidLabel() });
          await this.sayForbidden?.({ word: "cast", name: game.i18n.format("STARWROUGHT.Forbidden.cast", { spell: name }) });
        }
        // A Cast is an attack (0.27.0, ruling 273): a bound caster's Bind ends before the roll. A
        // declared Cast's Binds are the coordinator's, decided once for the whole attack; this is
        // the Cast with no defender behind it.
        if (!blind && this.system.bind?.state) await this.endBind({ id: this.system.bind.id ?? "", reason: "cast" });
        // And what lasts "UNTIL: attack" ends with it (0.47.0, ruling 526).
        if (!blind) await endEventWindows(this, "attack").catch(err => console.error("STARWROUGHT | what a Cast ends could not be ended", err));
        return true;
      }
    }, rest, { inplace: false });
    // The blind roll never posts, whatever a caller's passthrough says: the coordinator's
    // resolution cards are the record.
    if (blind) config.postCard = false;
    return SwCheck.roll(config);
  }

  /** A Token placeable for a Token or Actor uuid, on the viewed scene. */
  #tokenForUuid(uuid) {
    try {
      const doc = fromUuidSync(uuid);
      if (!doc) return null;
      if (doc.documentName === "Token") return doc.object ?? null;
      if (doc.documentName === "Actor") return doc.getActiveTokens?.(true, false)?.[0] ?? null;
    } catch {
      return null;
    }
    return null;
  }
};
