/**
 * The `cover` rule kind (0.47.0; rulings 516 and 524): the cover a creature has is better by some
 * grades while it has a Condition. From Mike's draft of Take Cover's cell (2026-12-04): "can we
 * automate through automation grammar walking through the cover levels? something like:
 * `[EFFECT APPLY: Taking Cover; UNTIL: movement or attack]` `[EFFECT COVER: +1 grade]`".
 *
 *   [EFFECT COVER: +1]                                                      Taking Cover
 *
 *   COVER: +<n> [grade | grades]
 *
 * `<n>` is a whole number of GRADES, 1 to 3: Lesser to Cover, Cover to Greater, Greater to Total.
 * It raises cover the creature HAS against an attacker; against one it has none from, it gives
 * nothing (ruling 519, Mike's: "Nothing"). What cover a creature has is found or set on each
 * attack (../../combat/cover-rules.mjs; the attack coordinator), never written in a cell.
 *
 * READ ON A CONDITION'S ROW ALONE (ruling 524), as `COST` and `CANNOT` are: the line acts for
 * whoever HAS the Condition, for as long as it has it, which is what a Maneuver's own row cannot
 * say. So the Maneuver puts the Condition on (`[EFFECT APPLY: taking cover; UNTIL: movement or
 * attack]`) and the Condition's row carries this line. A Condition's line has no On / Skip / Off,
 * so its reader is a plain calculation with nothing to spend and nothing to write. It takes no
 * component. Not read yet, each refused by name: cover made worse, a grade given outright
 * (`COVER: greater`), and the line on a Talent, a Maneuver or a custom effect.
 *
 * The stored rule: `{ kind: "cover", line, text, step }`.
 *
 * NO HOOK POINT, as `cost` and `cannot` have none: one kind speaks at this moment. The reader,
 * `coverStepOf(actor)`, is ../cover.mjs's, asked by the attack coordinator for a defender.
 *
 * THIS FILE IMPORTS NO MODULE THAT REACHES THE REGISTRY (./index.mjs imports it): what reads the
 * actor is ../cover.mjs's, which imports the registry first (the lesson of 0.37.0).
 *
 * KEEP THIS MODULE FREE OF FOUNDRY GLOBALS AT MODULE SCOPE (the build imports it from Node).
 */

import { RuleSyntaxError, CONDITION_ROW } from "../syntax.mjs";
import { refuseComponents } from "../operators.mjs";

const EXAMPLE = "[EFFECT COVER: +1]";
const SHAPE = "COVER: +<n>";

/** The most grades a line may add: from Lesser, three reach Total. */
export const COVER_STEP_MAX = 3;

/** The names of the grades, which an author may reach for where a number goes. */
const GRADE_WORDS = Object.freeze(["none", "no", "lesser", "cover", "standard", "greater", "total", "full", "half"]);

export default {
  id: "cover",
  aliases: [],

  parse(args, context = {}) {
    if (context?.form !== "effect") throw new RuleSyntaxError(`cover is an effect: \`${EXAMPLE}\``);
    const e = context.effect;
    if (context?.itemType !== CONDITION_ROW) {
      // On a Maneuver's row the natural next step is told, in a line that reads there.
      const onManeuver = !context?.itemType || (context.itemType === "action");
      throw new RuleSyntaxError(`\`COVER:\` makes the cover a creature has better and is read on a Condition's row for now (the Conditions sheet, as Taking Cover's \`${EXAMPLE}\`): it lasts as long as the Condition does`
        + (onManeuver
          ? ". A Maneuver puts that Condition on, as in `[EFFECT APPLY: taking cover; UNTIL: movement or attack]`"
          : ((context.itemType === "effect") ? "; a custom effect's own cover is not read yet" : "; a Talent's own cover is not read yet")));
    }
    if (!e.descriptors.length) {
      throw new RuleSyntaxError(`COVER is written \`${SHAPE}\`, as in \`${EXAMPLE}\`: the number of grades the creature's cover is better by`);
    }
    if (e.descriptors.length > 1) {
      throw new RuleSyntaxError(`COVER takes one number and nothing after a comma, as in \`${EXAMPLE}\``);
    }
    const head = String(e.components?.[0] ?? "").replace(/^[A-Za-z]+\s*:/, "");
    if (head.includes(",")) {
      throw new RuleSyntaxError(`COVER: a comma with nothing beside it; COVER takes one number, as in \`${EXAMPLE}\`, so take the comma out`);
    }
    const written = String(e.descriptors[0]).trim();
    const first = written.toLowerCase().split(/\s+/)[0] ?? "";
    if (GRADE_WORDS.includes(first)) {
      throw new RuleSyntaxError(`"${written}": COVER takes a number of grades, as in \`${EXAMPLE}\`. A grade given outright is not read yet: what cover a creature has against an attacker is found or set on the attack`);
    }
    const match = written.match(/^([+-]?\d+)(?:\s+grades?)?$/i);
    if (!match) {
      throw new RuleSyntaxError(`COVER is written \`${SHAPE}\`, as in \`${EXAMPLE}\`: a whole number of grades, not "${written}"`);
    }
    const step = Number(match[1]);
    if (step === 0) throw new RuleSyntaxError("cover made better by 0 grades does nothing");
    if (step < 0) throw new RuleSyntaxError("cover made worse is not read yet: COVER takes a whole number above 0, the grades the cover is better by");
    if (step > COVER_STEP_MAX) throw new RuleSyntaxError(`COVER makes cover better by 1 to ${COVER_STEP_MAX} grades: from Lesser, three reach Total`);
    // COVER takes no component: it acts for as long as the Condition is on the creature.
    refuseComponents(e.ops, "COVER", []);
    return { step };
  },

  /** `the cover the creature has is 1 grade better`. */
  summary(rule) {
    const n = Number(rule?.step) || 0;
    return `the cover the creature has is ${n} grade${n === 1 ? "" : "s"} better`;
  },

  hooks: {}
};
