/**
 * The Concealment region behavior (0.48.0; ruling 547; Awareness).
 *
 * The GM draws a Region with Foundry's own tools over fog, smoke or thick brush and adds this
 * behavior to it. From then on a creature is Concealed to another whenever the straight line
 * between the middles of the two passes through the Region: standing in it, standing behind it, or
 * looking out of it (canvas/perception.mjs, `concealedByRegion`). That is concealment in the
 * handbook's sense, so it is also something to Hide in.
 *
 * It carries no fields: a Region either conceals or does not. The Region's own elevation range is
 * honoured, so a bank of fog ten feet deep conceals nothing above it. A disabled behavior
 * conceals nothing. Unlike Difficult terrain, a Region the players are not shown still conceals:
 * what is drawn on their screens is the GM's choice, and the fog is there either way.
 *
 * Nothing is stored when a creature walks in or out: the state of a pair is worked out when it is
 * asked for (helpers/awareness.mjs). The events below only say that the answer may have moved, so
 * every screen that drew from it draws again.
 */

import { CONCEALMENT_TYPE } from "../../helpers/awareness.mjs";

const { RegionBehaviorType } = foundry.data.regionBehaviors;

export class ConcealmentBehaviorType extends RegionBehaviorType {
  /** The system's type word, in `system.json` and `CONFIG.RegionBehavior`. */
  static TYPE = CONCEALMENT_TYPE;

  /** @inheritdoc */
  static LOCALIZATION_PREFIXES = ["STARWROUGHT.Concealment.behaviorFields"];

  /** @inheritdoc */
  static defineSchema() {
    return {};
  }

  /** @inheritdoc */
  static events = {
    [CONST.REGION_EVENTS.BEHAVIOR_VIEWED]: ConcealmentBehaviorType.#moved,
    [CONST.REGION_EVENTS.BEHAVIOR_UNVIEWED]: ConcealmentBehaviorType.#moved,
    [CONST.REGION_EVENTS.REGION_BOUNDARY]: ConcealmentBehaviorType.#moved
  };

  /** The Region or the behavior changed: what it conceals may have moved. */
  static async #moved() {
    Hooks.callAll("starwrought.perceptionChanged");
  }
}

/** Install the behavior type (at init, with the Item and Actor models). */
export function registerConcealment() {
  CONFIG.RegionBehavior.dataModels[ConcealmentBehaviorType.TYPE] = ConcealmentBehaviorType;
  CONFIG.RegionBehavior.typeLabels ??= {};
  CONFIG.RegionBehavior.typeLabels[ConcealmentBehaviorType.TYPE] = "STARWROUGHT.Concealment.behavior";
  CONFIG.RegionBehavior.typeHints ??= {};
  CONFIG.RegionBehavior.typeHints[ConcealmentBehaviorType.TYPE] = "STARWROUGHT.Concealment.behaviorHint";
  CONFIG.RegionBehavior.typeIcons ??= {};
  CONFIG.RegionBehavior.typeIcons[ConcealmentBehaviorType.TYPE] = "fa-solid fa-smog";
}
