/**
 * Legal answers to a Blow: the rules layer the Combat Prompt renders from and the attack
 * coordinator revalidates against (0.5.0 attack-flow brief, "Legal answers").
 *
 * A defender meets a Blow with one of the two basic Defenses that answer it, Evade or Guard
 * (PHB v4.21, The Four Threats), and builds an answer on it:
 *  - nothing: the basic Defense alone, always legal;
 *  - a Reaction ❶↺ the defender owns as a Talent (PHB v4.21: Sidestep and Slip the Line on Evade,
 *    Parry and Deflecting Palms on Guard; SW.REACTIONS, kind "reaction");
 *  - a Posture ⓿↺ (PHB v4.21, the Posture trait): Give Ground with Evade Training, Set Your Feet
 *    with Guard Training, Drop Flat, Kneel Behind the Shield (kind "posture"), each Exposing a Zone
 *    of the defender's choice, a named Zone, or carrying its own drawback instead; and, by the
 *    general rule, any other owned ⓿↺ Reaction Talent in the Defense's own Constellation.
 * A Head Wound blocks every Reaction and Posture; the basic Defense still rolls (PHB v4.10,
 * Wounds). The data model records that as `system.reactions.blocked`.
 *
 * One answer per attack (PHB v4.21, Reactions and Postures; ruling 133): a commitment is a
 * Reaction or a Posture, never both.
 *
 * WHICH REACTION A TALENT IS (0.40.0; rulings 407, 408, 416): the word its own row declares,
 * `[RESOLVE parry]`, and for the general Posture rule `[RESOLVE posture]`; a Talent with no block
 * is still known by its name, as every Talent was through 0.39.0 (rules/native.mjs,
 * `nativeWordOf`). `reactionKeyOf` and `isGenericPostureFor` are the two readings, and nothing
 * else in the system knows a Reaction by a name.
 *
 * Nothing here touches `game` at module scope or in `legalAnswers`, so the function runs under
 * Node for its tests; only `describeAnswer` localizes.
 */

import * as SW from "../config.mjs";
import { REACTION_FAMILY, POSTURE_WORD, nativeWordOf, nativeEntry } from "../rules/native.mjs";
// What an answer is paid at (0.53.0): its listed cost and what a Condition adds for its Talent's traits.
import { priced } from "../rules/cost.mjs";

/**
 * The two Defenses that answer a Blow, in display order: the default `permitted` list. A spell's
 * Threat names another pair (SW.THREATS; `AttackWorkflow.profileFor`), which the callers pass.
 */
export const BLOW_DEFENSES = Object.freeze([...SW.THREATS.blow.defenses]);

/* -------------------------------------------- */
/*  A Defense the defender cannot use (0.38.0)  */
/* -------------------------------------------- */

/**
 * Why this actor cannot use a Defense now: the id of the Condition that takes it away
 * (`system.defenses[key].unavailable`, written by the Defense passes from the rows of the
 * Conditions it has; module/rules/cannot.mjs), or null.
 * @param {Actor} actor
 * @param {string} defense  A key of SW.DEFENSES.
 * @returns {string|null}
 */
export function unusableReason(actor, defense) {
  return actor?.system?.defenses?.[defense]?.unavailable || null;
}

/**
 * The Defenses of those an attack permits that this actor can use now. WITH NONE USABLE EVERY ONE
 * PERMITTED STANDS (ruling 390): something must answer, so each may be picked, basic and alone,
 * and the card says it could not be used (`usableDefenses` in rules/check-request.mjs is the
 * same rule for a Maneuver's check).
 * @param {Actor} actor
 * @param {string[]} [permitted]
 * @returns {string[]}
 */
export function usableAnswers(actor, permitted = BLOW_DEFENSES) {
  const allowed = (Array.isArray(permitted) && permitted.length ? permitted : BLOW_DEFENSES).filter(d => SW.DEFENSES[d]);
  const usable = allowed.filter(d => !unusableReason(actor, d));
  return usable.length ? usable : allowed;
}

/**
 * MAY THIS DEFENSE NOT BE PICKED (0.38.0; ruling 387, Mike: "Disable it")? The Condition's id when
 * the actor cannot use it AND another Defense the attack permits can be used; null otherwise.
 * The one rule the Combat window draws from and the coordinator refuses by, so the two cannot
 * disagree (they may still read different copies of the actor, which is why the coordinator
 * asks again).
 * @param {Actor} actor
 * @param {string} defense
 * @param {string[]} [permitted]
 * @returns {string|null}
 */
export function refusedDefense(actor, defense, permitted = BLOW_DEFENSES) {
  const reason = unusableReason(actor, defense);
  if (!reason) return null;
  return usableAnswers(actor, permitted).includes(defense) ? null : reason;
}

/**
 * The Reaction a Talent is, as a key of SW.REACTIONS, or null when it is none of the table's.
 *
 * THE BLOCK WINS (0.40.0, ruling 416): a Talent whose row declares `[RESOLVE parry]` is Parry
 * whatever it is named, and one that declares `[RESOLVE posture]` is no row of the table (the
 * general rule answers for it, `isGenericPostureFor`). With no block the Talent's name stands, as
 * it did through 0.39.0; that reading also covers a row of the table that has no word yet (Cover
 * the Angle, which no code offers; ruling 418). An own key only: a Talent named "Constructor" is
 * no Reaction.
 * @param {Item|object|null} item
 * @returns {string|null}
 */
export function reactionKeyOf(item) {
  if (item?.type !== "talent") return null;
  const found = nativeWordOf(item, REACTION_FAMILY);
  if (found?.declared) return ((found.word !== POSTURE_WORD) && Object.hasOwn(SW.REACTIONS, found.word)) ? found.word : null;
  const key = SW.slugify(SW.plainName(item.name ?? ""));
  return Object.hasOwn(SW.REACTIONS, key) ? key : null;
}

/**
 * The Reactions this actor owns (PHB v4.21: as Talents, or granted by a Training root), as a map
 * of Reaction key to the Item id that carries it: the Talent's, or the root Talent's for a
 * root-granted one, so a Posture answer can name the Item it rides on. An adversary owns every
 * answer: its Reactions are the GM's to declare, as its stance is (the key maps to null).
 *
 * ONE REACTION TO A TALENT (0.40.0; the review). A Root whose row declares a word is the Reaction
 * it declares and no longer the one its Constellation's Training grants: the block wins over
 * being the Root as it wins over the name (ruling 416). Without that, Evade Training with
 * `[RESOLVE drop flat]` carried Give Ground and Drop Flat on one Item id, and a pick of the first
 * was read as the second.
 * @param {Actor} actor
 * @returns {Record<string, string|null>}
 */
export function ownedReactions(actor) {
  const owned = {};
  if (!actor) return owned;
  if (actor.type === "npc") {
    for (const [key, rule] of Object.entries(SW.REACTIONS)) {
      if (["reaction", "posture", "movement", "modifier"].includes(rule.kind)) owned[key] = null;
    }
    return owned;
  }
  const items = [...(actor.items ?? [])];
  for (const item of items) {
    const key = reactionKeyOf(item);
    if (key) owned[key] ??= item.id;
  }
  const constellations = actor.system?.constellations ?? {};
  for (const [slug, key] of Object.entries(SW.ROOT_REACTIONS)) {
    if (owned[key] || !constellations[slug]?.rootOwned) continue;
    const root = items.find(i => (i?.type === "talent") && i.system?.root && !i.system?.bloodlineRoot && (i.system?.constellation === slug));
    if (root && nativeWordOf(root, REACTION_FAMILY)?.declared) continue;
    owned[key] = root?.id ?? null;
  }
  return owned;
}

/**
 * Is this Item a Posture by the general rule, on this Defense (ruling 419: the Defense whose
 * Constellation the Talent is filed under)?
 *
 * A Talent whose row declares `[RESOLVE posture]` is one (0.40.0, ruling 408), and a Talent that
 * declares any other word is not, whatever it costs. With no block, today's reading stands: an
 * owned ⓿↺ Reaction that is not a row of the table (which has its own say).
 * @param {Item} item
 * @param {string} slug  The Defense's Constellation slug (evade or guard).
 * @returns {boolean}
 */
export function isGenericPostureFor(item, slug) {
  if (item?.type !== "talent") return false;
  const sys = item.system ?? {};
  const found = nativeWordOf(item, REACTION_FAMILY);
  if (found?.declared) return (found.word === POSTURE_WORD) && (sys.constellation === slug);
  if (reactionKeyOf(item)) return false;
  return (String(sys.cost) === "0") && (sys.reaction === true) && (sys.constellation === slug);
}

/**
 * The Defense a Posture by the general rule stands on (ruling 419): the one whose Constellation
 * the Talent is filed under. Null for a Talent filed anywhere else, which the rule then offers
 * nowhere; the Item window and the build both say so.
 * @param {Item|object|null} item
 * @returns {string|null}  A key of SW.DEFENSES.
 */
export function postureDefenseOf(item) {
  const slug = item?.system?.constellation ?? null;
  if (!slug) return null;
  for (const [key, def] of Object.entries(SW.DEFENSES)) {
    if ((def?.slug ?? key) === slug) return key;
  }
  return null;
}

/**
 * Which Reaction the system's own code runs for this Talent, and HOW THE SYSTEM KNOWS (0.40.0):
 * the Item window says so where a `[RESOLVE ...]` block would be, and the build lists every
 * Talent that is still known some other way than by its own block.
 *
 *   declared   the Talent's row carries `[RESOLVE <word>]`;
 *   name       the Talent is named for a row of the table (Parry, Sidestep);
 *   root       it is the Root of a Constellation whose Training grants a Reaction (Evade Training
 *              grants Give Ground; SW.ROOT_REACTIONS);
 *   rule       it is a free Reaction of a Defense's own Constellation, which the general Posture
 *              rule picks up (Catch the Blade).
 *
 * Null for a Talent the system runs nothing for, and for a row of the table that has no word
 * (Cover the Angle, which no code offers).
 * @param {Item|object|null} item
 * @returns {{word: string, how: "declared"|"name"|"root"|"rule"}|null}
 */
export function reactionRunBy(item) {
  if (item?.type !== "talent") return null;
  const found = nativeWordOf(item, REACTION_FAMILY);
  if (found?.declared) return { word: found.word, how: "declared" };
  const key = reactionKeyOf(item);
  if (key) return nativeEntry(key) ? { word: key, how: "name" } : null;
  const sys = item.system ?? {};
  if (sys.root && !sys.bloodlineRoot && Object.hasOwn(SW.ROOT_REACTIONS, sys.constellation ?? "")) {
    const granted = SW.ROOT_REACTIONS[sys.constellation];
    if (nativeEntry(granted)) return { word: granted, how: "root" };
  }
  for (const [defense, def] of Object.entries(SW.DEFENSES)) {
    if (isGenericPostureFor(item, def?.slug ?? defense)) return { word: POSTURE_WORD, how: "rule" };
  }
  return null;
}

/**
 * The answers this actor may commit on a Defense right now.
 *
 * The options (0.12.0) describe the Maneuver being answered: `permitted`, the Defenses its Threat
 * allows (a Blow's Evade and Guard by default; a spell's two); `basicOnly`, a Reaction Strike,
 * which only a basic Defense answers (a Reaction never triggers a Reaction); `melee`, whether the
 * melee-only Reactions (Slip the Line, Parry, Deflecting Palms; SW.REACTIONS `melee`) apply, false
 * against an arrow or a spell. A Reaction answers any Threat met with its Defense (ruling 132).
 * @param {Actor} actor
 * @param {string} defense  A key of SW.DEFENSES.
 * @param {{permitted?: string[], basicOnly?: boolean, melee?: boolean}} [options]
 * @returns {{none: boolean, reactions: string[], postures: {talentId: string, key: string|null, name: string, hint?: string, exposes: boolean|string, granted?: boolean}[]}}
 */
export function legalAnswers(actor, defense, { permitted = BLOW_DEFENSES, basicOnly = false, melee = true } = {}) {
  const none = { none: true, reactions: [], postures: [] };
  const allowed = Array.isArray(permitted) && permitted.length ? permitted : BLOW_DEFENSES;
  if (!actor || !allowed.includes(defense) || !SW.DEFENSES[defense]) return none;
  if (basicOnly) return none;
  // A Defense the actor cannot use (0.38.0; ruling 390): a Reaction and a Posture are Talents of
  // their Defense, so neither stands on one that cannot be used. It may still be the answer when
  // nothing else the attack permits can be used, and then it answers basic and alone. (Through
  // 0.37.0 they were offered and accepted, and the Threshold read then threw them away while the
  // Reaction was still paid for and the Posture's Zone still Exposed.)
  if (unusableReason(actor, defense)) return none;

  const reactions = actor.system?.reactions ?? {};
  // A Head Wound: no Reactions and no Postures at all; only the basic Defense answers.
  if (reactions.blocked) return none;

  const owned = reactions.owned ?? ownedReactions(actor);
  const legalReactions = [];
  const postures = [];
  for (const [key, rule] of Object.entries(SW.REACTIONS)) {
    if (!(key in owned) || (rule.defense !== defense)) continue;
    if (rule.melee && !melee) continue;
    if (rule.kind === "reaction") legalReactions.push(key);
    else if (rule.kind === "posture") {
      postures.push({
        talentId: owned[key] ?? key,
        key,
        name: `${plainLabel(rule.label)} ${SW.ACTION_GLYPHS[0]}${SW.REACTION_GLYPH}`,
        exposes: rule.exposes,
        drawback: rule.drawback ?? null,
        granted: !!rule.grantedBy
      });
    }
  }

  const slug = SW.DEFENSES[defense]?.slug ?? defense;
  for (const item of actor.items ?? []) {
    if (isGenericPostureFor(item, slug)) postures.push({ talentId: item.id, key: null, name: item.name, exposes: true, drawback: null });
  }

  return { none: true, reactions: legalReactions, postures };
}

/** A Reaction's label as plain text: the i18n key's last word titled when `game` is not there. */
function plainLabel(key) {
  try {
    return globalThis.game?.i18n?.localize?.(key) ?? key;
  } catch {
    return key;
  }
}

/**
 * The table's row behind a committed Posture: the Talent's own row by its name, the root-granted
 * row when the Talent is a Training root, or null for a Posture by the general rule.
 * @param {Actor|null} actor
 * @param {{talentId?: string, key?: string}|null} posture
 * @returns {{key: string, rule: object}|null}
 */
export function postureRule(actor, posture) {
  if (!posture) return null;
  if (posture.key && SW.REACTIONS[posture.key]?.kind === "posture") return { key: posture.key, rule: SW.REACTIONS[posture.key] };
  const id = posture.talentId;
  if (id && (SW.REACTIONS[id]?.kind === "posture")) return { key: id, rule: SW.REACTIONS[id] };
  const item = id ? actor?.items?.get?.(id) : null;
  if (!item) return null;
  const own = reactionKeyOf(item);
  if (own && (SW.REACTIONS[own].kind === "posture")) return { key: own, rule: SW.REACTIONS[own] };
  const sys = item.system ?? {};
  // A Root that declares a word is that word alone (`ownedReactions`), so its Training's grant
  // is not read for it.
  if (sys.root && !sys.bloodlineRoot && !nativeWordOf(item, REACTION_FAMILY)?.declared && Object.hasOwn(SW.ROOT_REACTIONS, sys.constellation ?? "")) {
    const granted = SW.ROOT_REACTIONS[sys.constellation];
    if (granted && (SW.REACTIONS[granted]?.kind === "posture")) return { key: granted, rule: SW.REACTIONS[granted] };
  }
  return null;
}

/** A committed Posture's Situation bonus: the table's, or the general rule's +2. */
export function postureBonus(actor, posture) {
  return postureRule(actor, posture)?.rule.bonus ?? SW.POSTURE_DEFAULT_BONUS;
}

/**
 * Does a committed Posture need a Zone of the defender's choice: the general rule and the two
 * root Postures do; Drop Flat Exposes nothing and Kneel names its Zone.
 * @param {Actor|null} actor
 * @param {object|null} posture
 * @returns {boolean}
 */
export function postureNeedsZone(actor, posture) {
  const exposes = postureRule(actor, posture)?.rule.exposes;
  return (exposes === undefined) || (exposes === true);
}

/** The Zone a committed Posture Exposes: the one chosen, the one the rule names, or null. */
export function postureZone(actor, posture) {
  const rule = postureRule(actor, posture)?.rule;
  if (rule && (typeof rule.exposes === "string")) return rule.exposes;
  if (rule && (rule.exposes === false)) return null;
  return (posture?.zone in SW.ZONES) ? posture.zone : null;
}

/**
 * A Posture's name as the table reads it: the record's own when it carries one, else the table's
 * for a row it knows (a root-granted one is named by the table, never by the root: "Give Ground
 * ⓿↺", not "Evade Training"), else the Talent's. Null when nothing names it.
 * @param {Actor|null} actor
 * @param {{talentId?: string, name?: string, key?: string}|null} posture
 * @returns {string|null}
 */
export function postureName(actor, posture) {
  if (posture?.name) return posture.name;
  const found = postureRule(actor, posture);
  if (found) return `${plainLabel(found.rule.label)} ${SW.ACTION_GLYPHS[0]}${SW.REACTION_GLYPH}`;
  const item = posture?.talentId ? actor?.items?.get?.(posture.talentId) : null;
  return item?.name ?? null;
}

/**
 * Is a committed choice legal for this actor: the Defense answers a Blow, the Reaction or the
 * Posture is among the legal answers, and it is one or the other, never both. A Posture that
 * Exposes a Zone of the defender's choice must name one in SW.ZONES; one that names its own Zone,
 * or none, needs nothing.
 * @param {Actor} actor
 * @param {string} defense
 * @param {{reaction?: string|null, posture?: {talentId: string, zone?: string}|null}} [choice]
 * @param {{permitted?: string[], basicOnly?: boolean, melee?: boolean}} [options]  As `legalAnswers`.
 * @returns {boolean}
 */
export function isLegalAnswer(actor, defense, { reaction = null, posture = null } = {}, options = {}) {
  const allowed = Array.isArray(options.permitted) && options.permitted.length ? options.permitted : BLOW_DEFENSES;
  if (!allowed.includes(defense) || !SW.DEFENSES[defense]) return false;
  // A Defense the actor cannot use, while another the attack permits can be used (0.38.0).
  if (refusedDefense(actor, defense, allowed)) return false;
  if (reaction && posture) return false;
  const legal = legalAnswers(actor, defense, options);
  if (reaction) return legal.reactions.includes(reaction);
  if (posture) {
    if (!posture.talentId) return false;
    if (!legal.postures.some(p => p.talentId === posture.talentId)) return false;
    if (postureNeedsZone(actor, posture)) return posture.zone in SW.ZONES;
    return !posture.zone || (posture.zone in SW.ZONES);
  }
  return legal.none;
}

/**
 * The Talent an answer rides on (0.53.0): the Posture's own Item, else the Item that carries the
 * Reaction (`ownedReactions`: the Talent, or the Training root for a Reaction a root grants). Null
 * for an adversary, which owns every answer with no Talent behind it.
 * @param {Actor|null} actor
 * @param {{reaction?: string|null, posture?: {talentId?: string, key?: string|null}|null}} [answer]
 * @returns {Item|null}
 */
export function answerItem(actor, { reaction = null, posture = null } = {}) {
  if (typeof actor?.items?.get !== "function") return null;
  const named = posture?.talentId ? actor.items.get(posture.talentId) : null;
  if (named) return named;
  const key = reaction ?? posture?.key ?? null;
  if (!key) return null;
  // The prepared record, else the Talents themselves (the review of 0.53.0): while Reactions are
  // blocked (a Head Wound) the prepared record is empty, and an answer revealed before the Wound
  // came is still charged, so it is still priced by the Talent that grants it.
  const id = actor.system?.reactions?.owned?.[key] ?? ownedReactions(actor)[key];
  return id ? (actor.items.get(id) ?? null) : null;
}

/**
 * WHAT AN ANSWER IS PAID AT (0.53.0; ruling 608; Mike: "build them all now"): the Reaction's listed
 * cost (a Posture's is nought) and whatever the defender's Conditions add for the traits of the
 * Talent that grants it. So a Posture whose Talent carries Concentrate costs ❶ while Heedless
 * (ruling 377: a free Maneuver raised costs one). AN ADVERSARY'S ANSWERS ARE NEVER RAISED: it owns
 * them with no Talent that could carry a trait. Asked where an answer is charged (dice/check.mjs),
 * where it is shown (the Combat window, the cards), and for an Intercept, which is a Reaction
 * (documents/actor/attack.mjs; combat/attack-coordinator.mjs).
 * @param {Actor|null} actor
 * @param {{reaction?: string|null, posture?: object|null}} [answer]
 * @returns {{n: number, listed: number, extra: number, raise: object, words: string, reason: string}}
 */
export function answerPrice(actor, { reaction = null, posture = null } = {}) {
  const listed = reaction ? (Number(SW.REACTIONS[reaction]?.cost) || 0) : 0;
  // Outside an encounter nothing is paid, so nothing is raised: the answer is shown at its own cost.
  if (actor?.inEncounter === false) return priced(null, listed, []);
  const item = answerItem(actor, { reaction, posture });
  return priced(actor, listed, item?.system?.traits ?? []);
}

/** A Talent's name without the glyphs it carries: "Slip the Line ❶↺" reads "Slip the Line". */
export function bareName(name) {
  return String(name ?? "").replace(/[⓿❶❷❸❹❺❻↺◆◇★]/g, "").replace(/\s{2,}/g, " ").trim();
}

/**
 * The answer as the table reads it: "No Reaction: the basic Defense", "Parry ❶↺", "Give Ground ⓿↺
 * (Expose Legs)" (just "Give Ground ⓿↺" until a Zone is named) or "Drop Flat ⓿↺". Localized, so
 * for the browser only.
 * @param {{reaction?: string|null, posture?: {talentId?: string, name?: string, zone?: string|null}|null}} [answer]
 * @param {Actor} [actor]  Resolves a Posture's name and Zone from its talentId when the record lacks them.
 * @returns {string}
 */
export function describeAnswer({ reaction = null, posture = null } = {}, actor = null) {
  // WHAT IT IS PAID AT (0.53.0; ruling 608), where the creature is known: a Reaction or a Posture
  // whose Talent carries a trait the creature's Condition names says what it costs now, and why
  // ("Parry ❷↺ (Heedless +1)"; "Give Ground ⓿↺ (Expose Legs) · costs ❶ (Heedless +1)").
  const price = (actor && (reaction || posture)) ? answerPrice(actor, { reaction, posture }) : null;
  const why = price?.extra ? ` (${price.words})` : "";
  if (reaction && SW.REACTIONS[reaction]) {
    const r = SW.REACTIONS[reaction];
    return game.i18n.format("STARWROUGHT.Attack.answerReaction", {
      name: game.i18n.localize(r.label),
      glyph: `${SW.ACTION_GLYPHS[price?.extra ? price.n : r.cost] ?? ""}${SW.REACTION_GLYPH}${why}`
    });
  }
  if (posture) {
    const name = bareName(postureName(actor, posture) ?? "");
    const glyph = `${SW.ACTION_GLYPHS[price?.extra ? price.n : 0] ?? ""}${SW.REACTION_GLYPH}${why}`;
    const zone = postureZone(actor, posture);
    if (!zone) return game.i18n.format("STARWROUGHT.Attack.answerReaction", { name, glyph });
    const said = game.i18n.format("STARWROUGHT.Attack.answerPosture", { name, zone: game.i18n.localize(SW.ZONES[zone]?.label ?? zone) });
    return price?.extra
      ? `${said} · ${game.i18n.format("STARWROUGHT.Cost.costs", { pays: SW.ACTION_GLYPHS[price.n] ?? price.n })}${why}`
      : said;
  }
  return game.i18n.localize("STARWROUGHT.Attack.answerNone");
}
