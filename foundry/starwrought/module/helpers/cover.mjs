/**
 * STARWROUGHT: cover in words (0.47.0), for the attack card, the Combat window and a result card.
 *
 * The arithmetic is combat/cover-rules.mjs's, pure. This is the Foundry side of saying it: the
 * grade and the Zones by their names, why the defender has that cover (a creature in the line, a
 * raised shield, a wall since 0.48.0, the GM's hand, a Condition that makes it better), and what a result card says
 * of it. Everything here reads `game.i18n` and so is called only from a client.
 */

import * as SW from "../config.mjs";
import { coverFor, coverMayApply, coverZones, landingZone, gradeOf, defaultZones, COVER_GRADES, COVER_ORDER } from "../combat/cover-rules.mjs";

const L = key => game.i18n.localize(key);
const F = (key, data) => game.i18n.format(key, data);
/**
 * A name on its way into a TOOLTIP (the review of 0.47.0). Foundry sets a tooltip's text as HTML
 * (cleaned, so nothing runs), which made a token called `<h1>Bandit</h1>` a heading in every
 * viewer's tooltip and mangled a name with `<` or `&` in it. Escaped here, the name is shown
 * as it is written.
 */
const tipName = value => foundry.utils.escapeHTML(String(value ?? ""));

/** Zones by name, in cover's own order: "Legs, Torso". */
export function zoneNames(zones) {
  return coverZones(zones).map(zone => L(SW.ZONES[zone].label)).join(", ");
}

/** A grade by its name: "Lesser Cover", "Cover", "Greater Cover", "Total Cover", "No Cover". */
export function gradeName(grade) {
  return L(SW.COVER[grade]?.label ?? SW.COVER.none.label);
}

/**
 * Why a defender has the cover it has, one plain sentence each: the GM's hand, or what the system
 * found; then the Conditions that make it better.
 * @param {object} read  `coverFor`'s answer.
 * @returns {string[]}
 */
function reasons(read) {
  const out = [];
  if (read.set) {
    out.push(L("STARWROUGHT.Cover.bySet"));
  } else {
    for (const source of read.sources ?? []) {
      // A wall (0.48.0; ruling 540) has no name: the sentence says what it is.
      if (source.kind === "wall") {
        out.push(L("STARWROUGHT.Cover.byWall"));
        continue;
      }
      out.push(F((source.kind === "shield") ? "STARWROUGHT.Cover.byShield" : "STARWROUGHT.Cover.byCreature", { name: tipName(source.name) || L("STARWROUGHT.Cover.something") }));
    }
  }
  if (read.step > 0) {
    out.push(F((read.step === 1) ? "STARWROUGHT.Cover.byStep" : "STARWROUGHT.Cover.bySteps", { n: read.step, names: (read.by ?? []).map(tipName).join(", ") || L("STARWROUGHT.Cover.something") }));
  }
  return out;
}

/**
 * What a pairing's cover says where the attack is shown (the attack card's row, the defender's
 * task, the GM's row). Null when there is nothing to say: no cover, or a Threat cover never
 * counts against.
 * @param {object|null} cover  The pairing's cover record.
 * @param {{threat?: string|null, defense?: string|null}} [attack]  The Defense once it is revealed.
 * @returns {{label: string, tip: string, grade: string, zones: string[], bonus: number, applies: boolean, total: boolean}|null}
 */
export function coverWords(cover, { threat = null, defense = null } = {}) {
  if (!coverMayApply(threat)) return null;
  const read = coverFor(cover, { threat, defense });
  if (!read.zones.length) return null;
  const grade = gradeName(read.grade);
  // "Cannot be targeted" only where the cover COUNTS (the review of 0.47.0): against a Blast
  // not yet answered, or answered with Endure, Total Cover gives nothing, and the line said
  // otherwise while the numbers beside it were right.
  const label = read.total
    ? F("STARWROUGHT.Cover.lineTotal", { grade })
    : F(read.applies ? "STARWROUGHT.Cover.lineBonus" : "STARWROUGHT.Cover.line", { grade, zones: zoneNames(read.zones), bonus: read.bonus });
  const tip = reasons(read);
  // Against a Blast cover counts only for Evade; before the Defense is revealed nobody knows.
  if ((threat === "blast") && !read.applies) tip.push(L(defense ? "STARWROUGHT.Cover.notThisDefense" : "STARWROUGHT.Cover.whenEvade"));
  return { label, tip: tip.join(" "), grade: read.grade, zones: read.zones, bonus: read.bonus, applies: read.applies, total: read.total };
}

/**
 * The bonus cover would give a Defense, for a number shown before the Defense is committed (the
 * Combat window's preview and its per-Defense numbers). 0 where cover would not count.
 * @param {object|null} cover
 * @param {string|null} threat
 * @param {string} defense
 * @returns {number}
 */
export function coverBonusFor(cover, threat, defense) {
  return coverFor(cover, { threat, defense }).bonus;
}

/**
 * The note a RESULT card prints from the cover its flags keep (cover-rules.mjs, `coverOnCard`).
 * @param {{grade: string, zones: string[], bonus: number, total: boolean}|null} cardCover
 * @param {{name?: string, damage?: boolean}} [options]  The defender's name; whether the outcome deals damage.
 * @returns {string}
 */
export function coverCardNote(cardCover, { name = "", damage = false } = {}) {
  if (!cardCover || (typeof cardCover !== "object")) return "";
  if (cardCover.total) return F("STARWROUGHT.Cover.noteTotal", { name });
  const zones = coverZones(cardCover.zones);
  if (!zones.length) return "";
  const head = F("STARWROUGHT.Cover.note", { name, grade: gradeName(cardCover.grade ?? gradeOf(zones)), bonus: Number(cardCover.bonus) || 0, zones: zoneNames(zones) });
  const landing = landingZone(zones);
  return (damage && landing) ? `${head} ${F("STARWROUGHT.Cover.noteLanding", { landing: L(SW.ZONES[landing].label) })}` : head;
}

/**
 * The GM's control for one defender, as data for the Combat window: a button for each grade, the
 * one that stands marked, an Auto button, and a toggle for each Zone. The grade buttons set the
 * BASE (what the system found or the GM set), on which a Condition's step rides.
 * @param {object|null} cover  The pairing's cover record.
 * @returns {{grades: object[], zones: object[], auto: {label: string, active: boolean, tip: string}}}
 */
export function coverControls(cover) {
  const base = coverZones(cover?.base);
  const now = gradeOf(base);
  const short = { none: "STARWROUGHT.Cover.shortNone", lesser: "STARWROUGHT.Cover.shortLesser", standard: "STARWROUGHT.Cover.shortCover", greater: "STARWROUGHT.Cover.shortGreater", total: "STARWROUGHT.Cover.shortTotal" };
  return {
    grades: COVER_GRADES.map(grade => ({
      grade,
      label: L(short[grade]),
      zones: defaultZones(grade).join(","),
      active: grade === now,
      tip: gradeName(grade)
    })),
    zones: COVER_ORDER.map(zone => ({
      zone,
      label: L(SW.ZONES[zone].label),
      active: base.includes(zone),
      // What the base becomes when this Zone is toggled, as the absolute set the control sends.
      zones: (base.includes(zone) ? base.filter(z => z !== zone) : coverZones([...base, zone])).join(","),
      tip: F(base.includes(zone) ? "STARWROUGHT.Cover.zoneOff" : "STARWROUGHT.Cover.zoneOn", { zone: L(SW.ZONES[zone].label) })
    })),
    auto: { label: L("STARWROUGHT.Cover.auto"), active: !cover?.set, tip: L("STARWROUGHT.Cover.autoHint") }
  };
}
