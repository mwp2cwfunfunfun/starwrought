/**
 * STARWROUGHT: cover, the arithmetic and nothing else (0.47.0; rulings 516 to 532).
 *
 * PURE: this file imports the cover table (config/sizes.mjs, itself pure) and touches no Foundry
 * global, so the self-test (assets/test_rules.mjs) drives it from plain Node, as it drives
 * ./bind-rules.mjs. The callers only read tokens and write: the attack coordinator finds and
 * stores a pairing's cover, the Combat window and the cards show it, the damage card holds a Hit
 * to it.
 *
 * THE RULES (PHB v4.25, Cover). Cover is something solid between you and your foe, judged for
 * each attacker on the line from the middle of its space to the middle of yours. Count the Zones
 * the obstacle stands in front of: one is Lesser Cover (+1 Situation to Evade and Guard), two is
 * Cover (+2), three is Greater Cover (+4), four is Total Cover (you cannot be targeted). "An
 * attacker cannot place a blow on a covered Zone. If a Hit would land on one, it lands on your
 * Arms instead, or on your Head if the Arms are covered too. A Critical Hit ignores this and
 * chooses freely." "A creature never gives more than Lesser Cover."
 *
 * MIKE'S DECISIONS (2026-12-04; rulings 517 to 522):
 *  - The GM sets cover, "except in cases where it can be automated": a creature standing in the
 *    line gives Lesser Cover by itself, heights counted.
 *  - The Zones by default: Lesser covers the Legs; Cover the Legs and Torso; Greater the Legs,
 *    Torso and Arms. The GM may change which.
 *  - Taking Cover raises the cover you HAVE by a grade, and Greater becomes Total. With no cover
 *    against an attacker it gives nothing.
 *  - Cover applies to a Blow, and to a Blast answered with Evade. A Blast answered with Endure, a
 *    Blight and a Beguilement get nothing.
 *
 * THE COVERED ZONES ARE THE TRUTH, and the grade is their count. A pairing's RECORD keeps the
 * BASE, the Zones the system found or the GM set, apart from the STEP a Condition adds (Taking
 * Cover), so a GM who sets Greater for a defender who is Taking Cover gets Total (the second
 * reader of the design: a control that set the final Zones could never reach it):
 *
 *   { base: [zones], auto: [zones], set: boolean, sources: [{ kind, name, grade }], step, by: [names] }
 *
 * `auto` is what the system found, kept so the GM's Auto button can go back to it; `set` says the
 * GM's hand is on `base`; `sources` say where `auto` came from; `step` and `by` are the grades a
 * Condition adds and the Conditions that add them (rules/cover.mjs, `coverStepOf`).
 */

import { COVER } from "../config/sizes.mjs";

/** The Zones in the order cover takes them, from the ground up (rulings 521 and 528). */
export const COVER_ORDER = Object.freeze(["legs", "torso", "arms", "head"]);

/**
 * Where a Hit lands when its Zone is covered: the Arms, or the Head if the Arms are covered too
 * (the book). Below Total a GM may have covered both; then the Torso, else the Legs (ruling 530).
 */
export const LANDING_ORDER = Object.freeze(["arms", "head", "torso", "legs"]);

/** The grades by how many Zones are covered: the keys of `SW.COVER`. */
export const COVER_GRADES = Object.freeze(["none", "lesser", "standard", "greater", "total"]);

/** What a source the system finds gives: a creature in the line Lesser, a raised tower shield Cover. */
export const SOURCE_GRADES = Object.freeze({ creature: "lesser", shield: "standard" });

/** The Threats cover is read against at all (ruling 522). */
export const COVER_THREATS = Object.freeze(["blow", "blast"]);

/** Covered Zones, tidy: each a Zone, each once, in cover's own order. */
export function coverZones(zones) {
  const given = Array.isArray(zones) ? zones.map(z => String(z ?? "").toLowerCase()) : [];
  return COVER_ORDER.filter(zone => given.includes(zone));
}

/** The grade of a set of covered Zones: `none`, `lesser`, `standard`, `greater` or `total`. */
export function gradeOf(zones) {
  return COVER_GRADES[Math.min(COVER_GRADES.length - 1, coverZones(zones).length)];
}

/** The Zones a grade covers when nobody has said which (ruling 521). */
export function defaultZones(grade) {
  const count = Object.hasOwn(COVER, String(grade)) ? Number(COVER[grade].zones) || 0 : 0;
  return COVER_ORDER.slice(0, Math.max(0, Math.min(COVER_ORDER.length, count)));
}

/**
 * Cover made better by some grades (Taking Cover; rulings 517, 519 and 528). Each step covers the
 * next uncovered Zone in cover's order. WITH NO COVER IT GIVES NOTHING: a step raises cover the
 * creature has, and makes none.
 * @param {string[]} base  The covered Zones before the step.
 * @param {number} step    Grades to add.
 * @returns {string[]}
 */
export function stepZones(base, step) {
  const zones = coverZones(base);
  const steps = Math.max(0, Math.floor(Number(step) || 0));
  if (!zones.length || !steps) return zones;
  const out = [...zones];
  for (const zone of COVER_ORDER) {
    if (out.length >= zones.length + steps) break;
    if (!out.includes(zone)) out.push(zone);
  }
  return coverZones(out);
}

/**
 * The grade a found source gives: its own when it names one, else its kind's, else `none`. Asked
 * of own keys alone, so a kind that happens to be a word of every object (`constructor`) is no
 * source (the review of 0.47.0).
 */
function sourceGrade(source) {
  const named = String(source?.grade ?? "");
  if (Object.hasOwn(COVER, named)) return named;
  const kind = String(source?.kind ?? "");
  return Object.hasOwn(SOURCE_GRADES, kind) ? SOURCE_GRADES[kind] : "none";
}

/**
 * The strongest of the sources the system found (ruling 527): they do not add, since "a creature
 * never gives more than Lesser Cover" however many stand in the line. The first of equals stands.
 * @param {Array<{kind: string, name?: string, grade?: string}>} sources
 * @returns {{kind: string, name: string, grade: string}|null}
 */
export function strongestSource(sources) {
  let best = null;
  for (const source of (Array.isArray(sources) ? sources : [])) {
    const grade = sourceGrade(source);
    if (!COVER[grade].zones) continue;
    const entry = { kind: String(source?.kind ?? ""), name: String(source?.name ?? ""), grade };
    if (!best || (COVER[grade].zones > COVER[best.grade].zones)) best = entry;
  }
  return best;
}

/**
 * A pairing's cover record (the header). `set` is the GM's Zones, or null for what the system
 * found; an empty list is the GM saying "none".
 * @param {object} [options]
 * @param {Array<{kind: string, name?: string, grade?: string}>} [options.sources]  What the system found.
 * @param {string[]|null} [options.set]   The Zones the GM set.
 * @param {number} [options.step]         The grades a Condition adds.
 * @param {string[]} [options.by]         The Conditions that add them, by name.
 * @returns {{base: string[], auto: string[], set: boolean, sources: object[], step: number, by: string[]}}
 */
export function coverRecord(options) {
  const { sources = [], set = null, step = 0, by = [] } = options ?? {};
  const found = (Array.isArray(sources) ? sources : [])
    .map(source => ({ kind: String(source?.kind ?? ""), name: String(source?.name ?? ""), grade: sourceGrade(source) }))
    .filter(source => COVER[source.grade].zones > 0);
  const strongest = strongestSource(found);
  const auto = strongest ? defaultZones(strongest.grade) : [];
  const hand = Array.isArray(set);
  return {
    base: hand ? coverZones(set) : auto,
    auto,
    set: hand,
    sources: found,
    step: Math.max(0, Math.floor(Number(step) || 0)),
    by: (Array.isArray(by) ? by : []).map(name => String(name ?? "")).filter(Boolean)
  };
}

/** Is this value a cover record? Anything else reads as no cover. */
export function isCoverRecord(cover) {
  return !!cover && (typeof cover === "object") && Array.isArray(cover.base);
}

/**
 * Does cover count against this attack (ruling 522)? Against a Blow, for Evade and Guard (the
 * book's two, and a Blow's own; a Blow some sheet lets another Defense answer gets nothing
 * there), and before the Defense is revealed; against a Blast only when it is answered with
 * Evade; never against a Blight or a Beguilement, whatever answers them (a Beguilement may be
 * answered with Guard, which is why the Threat is asked and not the Defense alone). With no
 * Defense revealed yet, a Blast's answer is not known and cover does not apply.
 * @param {{threat?: string|null, defense?: string|null}} attack
 * @returns {boolean}
 */
export function coverApplies(attack) {
  const threat = String(attack?.threat ?? "").toLowerCase();
  const defense = String(attack?.defense ?? "").toLowerCase();
  if (threat === "blow") return !defense || (defense === "evade") || (defense === "guard");
  return (threat === "blast") && (defense === "evade");
}

/** Could cover count against this Threat at all, whatever answers it? What a card asks before it shows cover. */
export function coverMayApply(threat) {
  return COVER_THREATS.includes(String(threat ?? ""));
}

/**
 * The bonus a grade gives to Evade and Guard: +1, +2, +4. Under Total Cover the die is still
 * rolled, and is read with Greater's +4 (ruling 529): the attacker's own side stands as rolled.
 */
export function gradeBonus(grade) {
  if (!Object.hasOwn(COVER, String(grade))) return 0;
  const bonus = COVER[grade].bonus;
  return (bonus === null) ? (Number(COVER.greater.bonus) || 0) : (Number(bonus) || 0);
}

/**
 * THE ONE READING OF A PAIRING'S COVER: what stands against this attack.
 *
 *   zones     the Zones covered, the step included, whether or not cover applies
 *   grade     their grade
 *   baseGrade the grade before the step
 *   step      the grades the step really added (a GM's Greater with a step of 3 gains one)
 *   applies   cover counts against this attack (`coverApplies`) and there is some
 *   bonus     the Situation bonus to the Defense that answers; 0 where cover does not apply
 *   covered   the Zones a Hit may not be placed on; none where cover does not apply
 *   total     Total Cover applies: no damage, and the defender is not Exposed
 *
 * @param {object|null} cover  A cover record.
 * @param {{threat?: string|null, defense?: string|null}} [attack]
 */
export function coverFor(cover, attack) {
  const record = isCoverRecord(cover) ? cover : null;
  const base = coverZones(record?.base);
  const zones = stepZones(base, Math.max(0, Math.floor(Number(record?.step) || 0)));
  const grade = gradeOf(zones);
  const applies = (zones.length > 0) && coverApplies(attack);
  // The grades the step ADDED, which is fewer than it asked for where the Zones ran out.
  const step = zones.length - base.length;
  return {
    zones,
    grade,
    baseGrade: gradeOf(base),
    step,
    by: step ? [...(record?.by ?? [])] : [],
    set: !!record?.set,
    sources: [...(record?.sources ?? [])],
    applies,
    bonus: applies ? gradeBonus(grade) : 0,
    covered: applies ? zones : [],
    total: applies && (grade === "total")
  };
}

/**
 * What a result card keeps of a pairing's cover, so its damage card, its note and a reroll all
 * read the same thing: the grade, the Zones a Hit may not land on, the bonus that was really
 * added (0 where cover did not apply) and whether it was Total. Null when cover did not count.
 * @param {object|null} cover
 * @param {{threat?: string|null, defense?: string|null}} [attack]
 * @returns {{grade: string, zones: string[], bonus: number, total: boolean, step: number, by: string[]}|null}
 */
export function coverOnCard(cover, attack) {
  const read = coverFor(cover, attack);
  if (!read.applies) return null;
  return { grade: read.grade, zones: [...read.covered], bonus: read.bonus, total: read.total, step: read.step, by: [...read.by] };
}

/** The Zones a card's stored cover keeps a Hit off: none for no record, and for a card with none. */
export function coveredOn(cardCover) {
  return coverZones(cardCover?.zones);
}

/**
 * Where a Hit lands when the Zone it would land on is covered: the first Zone of `LANDING_ORDER`
 * that is not covered. Null when every Zone is (Total Cover: there is no Hit to place).
 * @param {string[]} covered
 * @returns {string|null}
 */
export function landingZone(covered) {
  const zones = coverZones(covered);
  return LANDING_ORDER.find(zone => !zones.includes(zone)) ?? null;
}

/**
 * One Zone, held to the rule: itself when it is not covered, else where the Hit lands.
 * @param {string} zone
 * @param {string[]} covered
 * @returns {string|null}
 */
export function landsOn(zone, covered) {
  const zones = coverZones(covered);
  return zones.includes(String(zone ?? "").toLowerCase()) ? landingZone(zones) : (zone ?? null);
}

/**
 * The Zones a damage card may offer for a HIT (never asked for a Critical Hit, which chooses
 * freely, nor for a Graze, which the defender places; ruling 530): the covered ones leave the
 * list, and if any did, the Zone a Hit lands on instead joins it, once. With nothing covered the
 * list is handed back as it was.
 * @param {string[]} offered  The Zones the card would offer with no cover.
 * @param {string[]} covered
 * @returns {string[]}
 */
export function offeredZones(offered, covered) {
  const list = Array.isArray(offered) ? [...offered] : [];
  const zones = coverZones(covered);
  if (!zones.length) return list;
  const open = list.filter(zone => !zones.includes(String(zone ?? "").toLowerCase()));
  if (open.length === list.length) return list;
  const landing = landingZone(zones);
  if (landing && !open.includes(landing)) open.push(landing);
  return open;
}

/**
 * What the GM's control sends, read: the Zones to set, or null for "what the system found".
 * Anything that is no list of Zones is refused (null and `ok: false`).
 * @param {{auto?: boolean, zones?: string[]}} payload
 * @returns {{ok: boolean, set: string[]|null}}
 */
export function readCoverPayload(payload) {
  if (payload?.auto === true) return { ok: true, set: null };
  if (!Array.isArray(payload?.zones)) return { ok: false, set: null };
  const given = payload.zones.map(z => String(z ?? "").toLowerCase());
  if (given.some(zone => !COVER_ORDER.includes(zone))) return { ok: false, set: null };
  return { ok: true, set: coverZones(given) };
}
