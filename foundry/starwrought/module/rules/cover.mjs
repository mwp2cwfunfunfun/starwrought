/**
 * STARWROUGHT: by how many grades is a creature's cover better (0.47.0; rulings 516 and 524)?
 *
 * The reader of the `cover` kind (./kinds/cover.mjs): a Condition's row may say `[EFFECT COVER:
 * +1]` (Taking Cover), and whoever has that Condition has its cover raised by that many grades
 * against every attacker it has cover from. The attack coordinator asks here for each defender
 * and hands the answer to the pure cover rules (../combat/cover-rules.mjs), which do the
 * arithmetic: a step raises cover that is there, and makes none (ruling 519).
 *
 * THE READER LIVES HERE, not in the kind's file: it reads the actor's rule index, which is the
 * engine's, and the engine imports the registry, which imports the kind. This module imports the
 * registry FIRST, so it may be the first module of the rules that anything imports (the lesson of
 * 0.37.0; `./cost.mjs` and `./cannot.mjs` are the pattern).
 *
 * KEEP THIS MODULE FREE OF FOUNDRY GLOBALS AT MODULE SCOPE: the self-test imports it from Node and
 * hands it plain objects.
 */

import "./kinds/index.mjs";
import { rulesOfKind, isConditionCarrier } from "./engine.mjs";
import { COVER_STEP_MAX } from "./kinds/cover.mjs";

/**
 * How many grades better is this creature's cover now, and by which Conditions?
 *
 * ONE CONDITION COUNTS ONCE, its largest line; TWO CONDITIONS ADD, to the kind's ceiling (as a
 * cost's raise is counted, ruling 381). Only a Condition's lines are read (ruling 524). A
 * Condition held only against one creature (an "against X" inclusion; ./engine.mjs,
 * `conditionCarriers`) is passed over. A stored step above the ceiling (a hand-edited file; the
 * parse refuses one) counts as the ceiling.
 *
 * A calculation: nothing is spent, nothing is written, every client answers the same, and it
 * never throws into the attack that asked.
 * @param {object|null} actor
 * @returns {{step: number, by: Array<{id: string, name: string, step: number}>}}
 */
export function coverStepOf(actor) {
  const none = { step: 0, by: [] };
  if (!actor) return none;
  let entries;
  try {
    entries = rulesOfKind(actor, "cover");
  } catch {
    return none;
  }
  const byCarrier = new Map();
  for (const { rule, item } of entries ?? []) {
    if (!rule || !isConditionCarrier(item)) continue;
    const stored = Math.floor(Number(rule.step));
    if (!Number.isFinite(stored) || (stored <= 0)) continue;
    if (Array.isArray(item.condition?.against)) continue;
    const step = Math.min(stored, COVER_STEP_MAX);
    const key = String(item.condition?.id ?? item.id ?? item.name ?? "");
    const held = byCarrier.get(key);
    if (held && (held.step >= step)) continue;
    byCarrier.set(key, { id: key, name: String(item.name ?? key), step });
  }
  const by = [...byCarrier.values()];
  return { step: Math.min(COVER_STEP_MAX, by.reduce((n, b) => n + b.step, 0)), by };
}
