/**
 * Settle Position (PHB v4.10, The Exchange, step 5): what the card offers once the Result is read.
 *
 * Part of the check engine (module/dice/check.mjs, SwCheck, which stays the one entry point:
 * roll, resolveAgainst and the public statics). Through 0.10.1 these were the class's private
 * methods; they share no state and pass the roll's `cfg`, `parts` and `result` as arguments, so
 * they are plain functions here. Every entry is an offer the card's buttons carry out, never an automatic write.
 */

import * as SW from "../../config.mjs";
import { exposePreventers } from "../../rules/prevent.mjs";
// What a Stopped Blow offers the defender (0.27.0), pure.
import { bindOffer } from "../../combat/bind-rules.mjs";

/**
 * Settle Position (PHB v4.10, The Exchange, step 5): what the card offers once the Result is
 * read. Everything here is an offer to the side the rule favours, never an automatic write,
 * because "a plausible Zone" and "if they Guarded with a rigid weapon" are the table's to confirm.
 *
 *  - Miss: a Deliberate or Committed Strike Exposes the attacker in a Zone of the defender's
 *    choice (PHB v4.21: a Quick Strike's Miss costs nothing). A Guard with a rigid implement
 *    takes Control (a Quick Strike can only be bound). An Evade may Step.
 *  - Graze: Weighted (Committed) Exposes the attacker. A Guard with a rigid implement forms a
 *    neutral Bind; after a Parry the defender may also attempt Gain Control at no further cost
 *    (0.27.0, ruling 271; through 0.26.1 a Parry's Graze took Control outright). An
 *    Evade gives 3 feet directly away, or what its Reaction offers on a Stop (SW.REACTIONS
 *    `onStop`): a Step of its own choosing after a Sidestep, a Move to any space adjacent to the
 *    attacker after a Slip the Line.
 *  - The Bind is offered only when the attack can be bound: a melee weapon or natural attack
 *    that is neither Flexible nor Unparryable. Otherwise the card says why not.
 *  - Hit or Critical Hit: a Committed Strike may Expose a plausible Zone on any Hit; a Deliberate
 *    Strike may on a Critical Hit.
 *  - Parry that Stops a Strike: the riposte Quick Strike beside the Bind's buttons when the
 *    defender owns Riposte (PHB v4.21: a Talent of its own; "instead of Controlling").
 */
/** The Expose preventers of a body, or none when the rules cannot be read (a card never dies over a rule). */
function safePreventers(actor, tokenDoc) {
  try {
    return exposePreventers(actor, tokenDoc);
  } catch (error) {
    console.error("STARWROUGHT | the prevent rules could not be read for the Expose offer:", error);
    return [];
  }
}

export function position(cfg, result) {
  if (!result.outcome) return null;
  // A spell's Cast (PHB v4.21) is no Strike: nothing to Bind, no Zone to Expose by the Strike
  // rules; what a Hit does is the Talent's text on the card.
  if (cfg.source === "spell") return null;
  const isAttack = cfg.kind === "attack";
  const attacker = isAttack ? cfg.actor : (cfg.attacker ?? null);
  const defender = isAttack ? (cfg.defender ?? null) : cfg.actor;
  const kind = SW.STRIKE_KINDS[cfg.strike] ?? SW.STRIKE_KINDS[SW.DEFAULT_STRIKE];
  const outcome = result.outcome.key;
  const defense = cfg.defense ?? null;
  const reaction = cfg.reaction ?? null;
  const rule = reaction ? (SW.REACTIONS[reaction] ?? null) : null;
  const rigid = isAttack ? (cfg.defenderRigid ?? null) : (cfg.actor.rigidImplement ?? null);
  // Riposte is a character's: an adversary owns every Reaction by rule but has no weapon Item to
  // strike back with, so the button would only warn (0.12.0).
  const ownsRiposte = (defender?.type === "character")
    && !!(defender?.system?.reactions?.owned && ("riposte" in defender.system.reactions.owned));

  const pos = {
    zones: Object.entries(SW.ZONES).map(([key, z]) => ({ key, label: z.label })),
    attackerUuid: attacker?.uuid ?? "",
    defenderUuid: defender?.uuid ?? "",
    attackerName: (isAttack ? (cfg.actor.name) : (attacker?.name ?? "")),
    defenderName: (isAttack ? (cfg.targetName || defender?.name || "") : cfg.actor.name),
    attackerTokenUuid: isAttack ? (cfg.attackerTokenUuid ?? "") : (cfg.targetUuid ?? ""),
    defenderTokenUuid: isAttack ? (cfg.targetUuid ?? "") : (cfg.defenderTokenUuid ?? ""),
    exposeAttacker: false,
    exposeDefender: false,
    bind: null,
    bindNote: null,
    ground: null,
    riposte: false,
    stopped: ["miss", "graze"].includes(outcome)
  };

  if (pos.stopped) {
    // A Miss Exposes the attacker for every Strike the kinds table says it does (a Deliberate or
    // Committed one in PHB v4.21, Table 9; a Quick Strike's Miss costs nothing); a Weighted Strike
    // is Exposed by any Stop. The table is the one place to say otherwise.
    pos.exposeAttacker = ((outcome === "miss") && kind.exposeOnMiss) || kind.weighted;
    // Only a melee weapon or natural attack can be bound (PHB v4.10, The Bind, "What cannot
    // Bind"): nothing Flexible or Unparryable, and nothing that left the hand. A Defense roll
    // does not know the attack, so its offer stands and the table decides.
    const attackFlags = cfg.item?.system?.flags ?? {};
    const bindable = !isAttack
      || !(attackFlags.flexible || attackFlags.unparryable || (cfg.slug === SW.RANGED_SLUG));
    // What the Stop offers is decided in one place, pure and tested (combat/bind-rules.mjs,
    // `bindOffer`; 0.27.0, rulings 271 and 272): a Graze forms a neutral Bind and a Miss hands
    // over Control, for any Guard with a rigid implement; a Quick Strike that is Stopped forms at
    // most a neutral Bind; and a Parry follows its Talent, so where the Bind it leaves is neutral
    // the card adds Gain Control at no further cost, with Riposte beside it when owned. Through
    // 0.26.1 a Parry that Stopped a Deliberate or Committed Strike took Control outright (ruling
    // 131) and Riposte was offered only beside that Control.
    const offer = bindOffer({
      outcome, defense, rigid: !!rigid, bindable,
      controllable: !!kind.controllable,
      parried: rule?.onStop === "control",
      ownsRiposte
    });
    if (offer) {
      const control = offer.mode === "control";
      pos.bind = {
        mode: offer.mode,
        implement: rigid.name ?? "",
        // The weapon that was Stopped, so the Bind records what is held and not whatever the
        // attacker happens to hold first: the Controlled −2 and the "uncontrolled weapon ends
        // the Bind" rule both key on it. A Defense roll has no attacking Item; blank there.
        // A Defense card inside the attack flow names the attack it resolved (`attackName`,
        // 0.5.1), so the Bind records "Bite" rather than "weapon".
        theirs: isAttack ? (cfg.item?.name ?? "") : (cfg.attackName ?? ""),
        label: control ? "STARWROUGHT.Bind.takeControl" : "STARWROUGHT.Bind.form",
        // Parry's free Gain Control (ruling 271): the defender's own button beside Form a Bind.
        gainControl: offer.gainControl
      };
      // Riposte (PHB v4.21, a Guard Talent): after a successful Parry, a Quick Strike back instead
      // of Controlling the weapon. Offered beside the Bind's buttons; the defender picks one.
      pos.riposte = offer.riposte;
    } else if (isAttack && !bindable && (defense === "guard") && rigid) {
      // The Guard would have offered a Bind; say why it does not.
      pos.bindNote = game.i18n.format("STARWROUGHT.Bind.cannotBind", { weapon: cfg.item?.name ?? "" });
    }
    if (defense === "evade") {
      if (rule?.onStop === "adjacent") {
        pos.ground = { mode: "adjacent", label: "STARWROUGHT.Position.adjacent" };
      } else {
        pos.ground = ((outcome === "miss") || (rule?.onStop === "step"))
          ? { mode: "step", label: "STARWROUGHT.Position.step" }
          : { mode: "give", feet: SW.GIVE_GROUND_FEET, label: "STARWROUGHT.Position.giveGround" };
      }
    }
  } else {
    // A defender immune to a trait the attack carries (0.35.0; rulings 353 and 355) takes no
    // damage and NOTHING LANDS ON IT, so a Hit Exposes no Zone of its. This is the one offer here
    // that lands on the defender by the attacker's doing; everything else stands as rolled, the
    // attacker's own Expose on a Miss and the Bind a Guard forms among it.
    // Nor behind Total Cover (0.47.0, ruling 529): the defender cannot be targeted.
    pos.exposeDefender = !cfg.immune && !cfg.cover?.total && kind.full && ((cfg.strike === "committed") || (outcome === "critical"));
  }

  // The `prevent` rules (0.13.0): the Reaction Talents on the scene that could stop the Expose on
  // the body it would land on (Steady the Line ❶↺, an adjacent ally's "It Exposes nothing"), each a
  // button in the widget beside the Expose, pressed by the Talent's owner. Read here, on the
  // card-posting client with the canvas; nothing is written until the button is pressed.
  const attackerDoc = pos.attackerTokenUuid ? (fromUuidSync(pos.attackerTokenUuid) ?? null) : null;
  const defenderDoc = pos.defenderTokenUuid ? (fromUuidSync(pos.defenderTokenUuid) ?? null) : null;
  pos.preventAttacker = pos.exposeAttacker ? safePreventers(attacker, attackerDoc) : [];
  pos.preventDefender = pos.exposeDefender ? safePreventers(defender, defenderDoc) : [];

  pos.any = pos.exposeAttacker || pos.exposeDefender || !!pos.bind || !!pos.bindNote || !!pos.ground
    || pos.riposte;
  return pos;
}
