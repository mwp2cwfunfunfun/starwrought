/**
 * The `must` rule kind (0.45.0; rulings 488 to 502): a creature that has a Condition may use only
 * the Maneuvers its row names. Mike's Conditions sheet, December 2026, on Restrained ("As Grabbed
 * but can't take any action other than Escape"):
 *
 *   [EFFECT MUST: escape]                                                        Restrained
 *
 *   MUST: <Maneuver>[, <Maneuver> ...]
 *
 * The word is his. It is read as "may use only": nothing compels the creature to use the
 * Maneuver, and PASS IS ALWAYS ALLOWED (ruling 493), since a creature that could not Pass could
 * not end its Opportunity.
 *
 * `<Maneuver>` is a Maneuver by the name its row prints, glyphs left out. More than one is a
 * comma list, since a name may have spaces (`MUST: escape, stand`). No component follows.
 * A Constellation, a Defense and a Reaction Talent are refused: `MUST` names Maneuvers, the rows
 * of a sheet of actions, and the Reactions and Postures a creature answers an attack with are
 * always taken away under it (ruling 500). PASS IS NOT WRITTEN: it is always allowed, and a
 * line that names it is told so (the review of 0.45.0).
 *
 * READ ON A CONDITION'S ROW ALONE, as `CANNOT` and `COST` are: the line acts for whoever HAS the
 * Condition, a character or an adversary.
 *
 * WHAT IT DOES (Mike, 2026-12-03: "Refuse moves, say the rest"; ../cannot.mjs has the readers):
 *  - every kind of movement the line does not name is forbidden, so a drag is refused (ruling 494);
 *  - every other row leaves the Maneuvers tab, and a use made anyway goes ahead with a notice and
 *    one card (documents/actor/limits.mjs, `sayOutside`);
 *  - the creature's Reactions and Postures are taken away: it answers an attack with a basic
 *    Defense alone ("No, a basic Defense only").
 *
 * The stored rule: `{ kind: "must", line, text, only: [{ slug, name }] }`.
 *
 * NO HOOK POINT. THIS FILE IMPORTS NO MODULE THAT REACHES THE REGISTRY: the syntax and the
 * operators alone.
 *
 * KEEP THIS MODULE FREE OF FOUNDRY GLOBALS AT MODULE SCOPE (the build imports it from Node).
 */

import { RuleSyntaxError, CONDITION_ROW } from "../syntax.mjs";
import { refuseComponents, readTargetName } from "../operators.mjs";

const EXAMPLE = "[EFFECT MUST: escape]";
const SHAPE = "MUST: <Maneuver>[, <Maneuver> ...]";
const TWO_EXAMPLE = "[EFFECT MUST: escape, stand]";

/**
 * Two Maneuvers that were joined by something other than a comma (`escape or stand`,
 * `escape/stand`, `escape stand`): their names, when each part names a Maneuver; else null.
 * Asked only with a resolver, since without one any words read as a name.
 */
function partsOf(written, resolve) {
  const named = text => {
    const read = readTargetName(text, resolve);
    return (read && read.slug && (read.type !== "constellation")) ? read.name : null;
  };
  const joined = String(written ?? "").split(/\s+(?:or|and)\s+|\s*[/&+]\s*/i).map(part => part.trim()).filter(Boolean);
  if (joined.length > 1) {
    const names = joined.map(named);
    return names.every(Boolean) ? names : null;
  }
  const words = String(written ?? "").trim().split(/\s+/);
  for (let i = 1; i < words.length; i += 1) {
    const pair = [named(words.slice(0, i).join(" ")), named(words.slice(i).join(" "))];
    if (pair.every(Boolean)) return pair;
  }
  return null;
}

/** "Escape", "Escape or Stand", "Escape, Stand or Release". */
export function onlyNames(only) {
  const names = (Array.isArray(only) ? only : []).map(entry => String(entry?.name ?? entry?.slug ?? "")).filter(Boolean);
  if (names.length <= 1) return names.join("");
  return `${names.slice(0, -1).join(", ")} or ${names.at(-1)}`;
}

export default {
  id: "must",
  aliases: [],

  parse(args, context = {}) {
    if (context?.form !== "effect") throw new RuleSyntaxError(`the only Maneuvers a creature may use is an effect: \`${EXAMPLE}\``);
    const e = context.effect;
    if (context?.itemType !== CONDITION_ROW) {
      throw new RuleSyntaxError(`\`MUST:\` names the only Maneuvers a creature may use and is read on a Condition's row for now (the Conditions sheet, as Restrained's \`${EXAMPLE}\`); a Talent's or a Maneuver's own is not read yet`);
    }
    if (!e.descriptors.length) {
      throw new RuleSyntaxError(`MUST is written \`${SHAPE}\`, as in \`${EXAMPLE}\`: name the Maneuver the creature may still use`);
    }
    // A comma with nothing beside it, as `CANNOT`'s and `COST`'s (./cannot.mjs).
    const head = String(e.components?.[0] ?? "").replace(/^[A-Za-z]+\s*:/, "").trim();
    if (/(?:^|,)\s*(?:,|$)/.test(head)) {
      throw new RuleSyntaxError(`MUST: a comma with nothing beside it; take the comma out, as in \`${EXAMPLE}\``);
    }
    // No component at all: the line acts for whoever has the Condition.
    refuseComponents(e.ops, "MUST", []);
    const only = [];
    const seen = new Set();
    let pass = false;
    for (const descriptor of e.descriptors) {
      const written = String(descriptor ?? "").trim();
      // "Nothing at all" is not a Maneuver, and has no word: Pass is always allowed.
      if (/^(?:nothing|none|no\s+actions?|pass\s+only)$/i.test(written)) {
        throw new RuleSyntaxError(`MUST names the Maneuvers a creature may still use, as in \`${EXAMPLE}\`: "${written}" is not one. A creature that may do nothing at all has no word yet (Pass is always allowed)`);
      }
      // A value or a type first: the shape of a bonus line.
      if (/^[+-]?(?:\d+|N)(?:\s|$)/i.test(written)) {
        throw new RuleSyntaxError(`MUST takes no value and no type, only the Maneuvers: write \`${EXAMPLE}\``);
      }
      // PASS IS ALWAYS ALLOWED AND IS NOT WRITTEN (ruling 493; the review of 0.45.0: `MUST:
      // pass` read, and said "may use only Pass (and Pass)"). Told once the rest is read, so
      // the line offered is the line without it.
      if (/^pass\b[^A-Za-z]*$/i.test(written)) {
        pass = true;
        continue;
      }
      const read = readTargetName(written, context.resolve);
      if (!read || !read.slug) {
        // Two Maneuvers with no comma between them (the review of 0.45.0).
        const parts = (typeof context.resolve === "function") ? partsOf(written, context.resolve) : null;
        if (parts) {
          throw new RuleSyntaxError(`MUST takes a comma between Maneuvers: "${written}" is written \`${parts.join(", ")}\`, as in \`${TWO_EXAMPLE}\``);
        }
        throw new RuleSyntaxError(`"${written}" names no Maneuver: MUST names the only Maneuvers the creature may use, by the name each row prints, as in \`${EXAMPLE}\` (a Reaction Talent or a Posture is no row of a sheet of actions and cannot be named: a creature under a MUST has none)`);
      }
      if (read.type === "constellation") {
        throw new RuleSyntaxError(`"${read.name}" is a Constellation: MUST names the only Maneuvers the creature may use, as in \`${EXAMPLE}\``);
      }
      if (seen.has(read.slug)) continue;
      seen.add(read.slug);
      only.push({ slug: read.slug, name: read.name });
    }
    if (pass) {
      throw new RuleSyntaxError(only.length
        ? `Pass is always allowed under a MUST and is not written: write \`[EFFECT MUST: ${only.map(entry => entry.name).join(", ")}]\``
        : `Pass is always allowed under a MUST and is not written: name the other Maneuvers the creature may use, as in \`${EXAMPLE}\`. A creature that may do nothing but Pass has no word yet`);
    }
    return { only };
  },

  /** `may use only Escape`. */
  summary(rule) {
    const names = onlyNames(rule?.only);
    return names ? `may use only ${names} (and Pass)` : "may use only Pass";
  },

  hooks: {}
};
