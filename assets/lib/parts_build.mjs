/**
 * The build's census of what a Maneuver's row performs as part of itself (0.52.0; rulings 596 to
 * 606; module/rules/parts.mjs, module/rules/kinds/subordinate.mjs).
 *
 * A `SUBORDINATE` line names a Maneuver, or one of the system's own acts (a Quick Strike, a
 * Focused Strike, a Move, a Step). The line reads when it is typed, but whether the Maneuver it
 * names can be PERFORMED as a part is a fact about another row, which only the build sees whole.
 * This says so before the table finds out: used in play, such a row is refused with a notice and
 * spends nothing (documents/item.mjs, `#performSubordinate` and `#performParts`).
 *
 * WHAT IT SAYS, each a warning that never stops the build, and each about something WRITTEN (the
 * standing rule: the build says what is wrong with what is written, never what could be written):
 *
 *   - the Maneuver named is on no shipping row: its row is not enabled, so nothing is performed;
 *   - the Maneuver named is one the system runs itself (Recenter, Raise a Shield, Reload, Gain
 *     Control, Pass, a selected movement), which pays and posts for itself and is not performed as
 *     a part yet;
 *   - the Maneuver named is paid for another way (the Cast row, a row a card's button pays);
 *   - the Maneuver named performs a part of its own: a part within a part is not read yet.
 *
 * Pure: it imports the system's own readers (`nativeOf`, `paidElsewhere`), the functions the
 * running system asks, so the build and the table cannot disagree. It writes nothing and reads no
 * file; `build_foundry.mjs` prints what it returns and the self-test drives it.
 */

import { slugify, plainName } from "../../foundry/starwrought/module/config.mjs";
import { nativeOf, paidElsewhere } from "../../foundry/starwrought/module/rules/cost.mjs";

/** The rules of a row that read: no error entry, no stray value. */
function rulesOf(row) {
  const rules = Array.isArray(row?.system?.rules) ? row.system.rules : [];
  return rules.filter(rule => rule && (typeof rule === "object") && !rule.error);
}

/**
 * @param {object} spec
 * @param {Array<{source?: string, name: string, type?: string, system: object}>} spec.rows
 *        The shipping action documents: every row the build is about to write.
 * @param {Array<{name: string, enabled?: boolean}>} [spec.all]
 *        Every row of the sheets of actions, shipping or not, to tell "not enabled" from "no such row".
 * @returns {string[]}  The warnings, in the order found.
 */
export function partsCensus({ rows = [], all = [] } = {}) {
  const warnings = [];
  const keyOf = name => slugify(plainName(String(name ?? "")));
  const shipping = new Map();
  for (const row of rows ?? []) {
    const key = keyOf(row?.name);
    if (key && !shipping.has(key)) shipping.set(key, row);
  }
  const written = new Map();
  for (const row of all ?? []) {
    const key = keyOf(row?.name);
    if (key && !written.has(key)) written.set(key, row);
  }
  for (const row of rows ?? []) {
    const source = String(row?.source ?? row?.name ?? "");
    const said = new Set();
    for (const rule of rulesOf(row)) {
      if ((rule.kind !== "subordinate") || !rule.to?.slug || (rule.to.type === "act")) continue;
      // One warning for a Maneuver named on two lines of one row.
      if (said.has(rule.to.slug)) continue;
      said.add(rule.to.slug);
      const name = String(rule.to.name ?? rule.to.slug);
      const target = shipping.get(rule.to.slug) ?? null;
      if (!target) {
        const off = written.get(rule.to.slug);
        warnings.push(off
          ? `${source}: SUBORDINATE names ${name}, whose row is not enabled, so using this row performs nothing and says so; set that row's Enabled? cell to Yes`
          : `${source}: SUBORDINATE names ${name}, and no sheet of actions has a row of that name now, so using this row performs nothing and says so`);
        continue;
      }
      const item = { name: target.name, type: "action", system: target.system ?? {} };
      const native = nativeOf(item);
      if (typeof native?.resolver?.run === "function") {
        warnings.push(`${source}: SUBORDINATE names ${name}, which the system runs itself (${native.name}), and such a row is not performed as part of another Maneuver yet; using this row spends nothing and says so`);
        continue;
      }
      if (paidElsewhere(item)) {
        warnings.push(`${source}: SUBORDINATE names ${name}, which is paid for another way (its own button or the spell), and such a row is not performed as part of another Maneuver yet; using this row spends nothing and says so`);
        continue;
      }
      if (rulesOf(target).some(r => r.kind === "subordinate")) {
        warnings.push(`${source}: SUBORDINATE names ${name}, which performs a part of its own; a part within a part is not read yet, so ${name} is refused when this row is used`);
      }
    }
  }
  return warnings;
}
