/**
 * The character's situation, read in one place (0.28.0; rulings 281 to 289): what the Maneuvers tab
 * needs to know to say which Maneuvers apply now. The words a `[VISIBLE ...]` block may use, the
 * three answers and the four reasons a row is left out are plain data in module/rules/visible.mjs;
 * this is the Foundry side, the one reader of the Actor, the Combat and the map for them.
 *
 * What it reads, and what it says when it cannot tell:
 *  - the Conditions (the Actor's statuses), the Bind's state, the spells owned;
 *  - what is in hand: a held shield and whether it is Raised, the held weapons with their reach and
 *    traits, a rigid implement, and the hand count (`freeHands`, an estimate that says null when
 *    gear marked In hand leaves it unsure);
 *  - who is near: every other token on the viewed scene the CHARACTER can see (`canSeeToken`: the
 *    walls, and the Hidden and Undetected statuses), with its relation, the gap in feet and whether
 *    that is within the character's reach. A token the players are not shown (hidden on the scene),
 *    a party token and a dead body are not counted. Null, "cannot tell", when the character has no
 *    token on the viewed scene or is Blinded;
 *  - what it has to hide behind (0.48.0; `concealment`, `cover`): whether the light or a
 *    Concealment Region conceals it from some creature the character knows of, and whether a wall
 *    or a creature in the line gives it cover from one (canvas/perception.mjs, `hidingFacts` with
 *    `sheet`). Never by who can locate the character, which a Hide's result changes and the GM
 *    alone is told (ruling 538). Null, "cannot tell", when the character has no token on the
 *    viewed scene;
 *  - the encounter: whether the character is a fighter in a running one, the actions left, whether
 *    it is the character's Opportunity, whether the GM's approval of one off-turn Maneuver stands,
 *    and the `trackActions` setting.
 *
 * THE GM SEES WHAT THE PLAYER SEES. Nothing here asks who is looking: the sight is the character's
 * token's and the Opportunity is the character's, so the GM's copy of a sheet lists what the
 * player's does (`actor.canActNow()` is true for any GM and is never asked here).
 */

import * as SW from "../config.mjs";
import { relation, canSeeToken } from "../rules/scene.mjs";
import { gapBetween } from "../canvas/geometry.mjs";
import { reachesOf } from "../canvas/reach.mjs";
import { hasPermit } from "../documents/cards/opportunity.mjs";
import { freeHands, visibleFor, maneuverStatus, costsFor } from "../rules/visible.mjs";
import { ammunitionCarried } from "../data/items/weapon-traits.mjs";
import { effectsOn, conditionIdsFor } from "../rules/effect-list.mjs";
// 0.37.0: what a Condition adds to a row's cost (Heedless), the one function the charge asks too.
// 0.40.0: what the system's own code runs for a row (`nativeOf`), by the word the row declares.
import { rowRaise, raisedCosts, raiseReason, nativeOf, raisesCosts, priced } from "../rules/cost.mjs";
// The traits of a use (0.53.0): a row's own and those of what it performs, as the charge reads them.
import { useTraits, performsOf, nativeTraitsNow } from "./content.mjs";
import { setting } from "./settings.mjs";
// 0.44.0: a row that is used up says how often it may be used ("Used: once a round").
import { limitWords } from "../rules/limit.mjs";
// What the character's Conditions forbid (0.45.0): kinds of movement, and every row a MUST does not name.
import { forbiddenMoves, onlyManeuvers, rowForbidden, NO_SPEED } from "../rules/cannot.mjs";
// What the character has to hide behind (0.48.0): concealment and cover, creature by creature.
import { hidingFacts } from "../canvas/perception.mjs";

/** The Bind states a character may be in; anything else is no Bind. */
const BIND_STATES = Object.freeze(["neutral", "controlling", "controlled"]);

/** A weapon's traits as the words a block names: the first word of each, lower-cased. */
function traitWords(item) {
  const words = new Set();
  for (const trait of item.system.traits ?? []) {
    // "Thrown 10 ft" is `thrown`; "Grapple, Trip" (one cell, two Maneuver traits) is both.
    for (const part of String(trait).split(",")) {
      const word = part.trim().toLowerCase().split(/\s+/)[0];
      if (word) words.add(word);
    }
  }
  for (const word of item.system.flags?.maneuvers ?? []) words.add(String(word).toLowerCase());
  return [...words];
}

/**
 * The keys of a creature's Zones that carry a mark (0.40.1): `exposed` for the Exposed Zones,
 * `critical` for the ones under a Critical Hit effect. Read off the Zones themselves, which are
 * the record; the statuses on the token only mirror them, and one switched off on a sheet's
 * Effects tab leaves the Zone as it is. Null (cannot tell) for a body that keeps no Zones.
 * @param {Actor} actor
 * @param {"exposed"|"critical"} mark
 * @returns {string[]|null}
 */
function zonesMarked(actor, mark) {
  const zones = actor?.system?.zones;
  if (!zones || (typeof zones !== "object")) return null;
  return Object.keys(SW.ZONES).filter(zone => !!zones[zone]?.[mark]);
}

/**
 * Who is near the character, as it can see them; null when that cannot be told.
 * @param {Actor} actor
 * @returns {Array<{relation: string, gap: number, inReach: boolean}>|null}
 */
function nearOf(actor) {
  if (!globalThis.canvas?.ready || !canvas.scene) return null;
  const own = actor.tokenOnScene?.() ?? null;
  if (!own || (own.parent !== canvas.scene)) return null;
  // A Blinded fighter sees nobody, and may still reach for somebody: not known either way.
  if (actor.statuses?.has("blinded")) return null;
  // "In reach" is the longer of the body's own reach and the reach of what is in hand. Through
  // 0.28.0 the sheet's Total Reach alone would not do: it read 0 for a character whose only weapon
  // in hand was a ranged one. Since 0.29.0 every character has an Unarmed Strike in hand, so Total
  // Reach is never below the body's own; the longer of the two is kept for a character with no
  // natural weapon (the fist deleted, an adversary read the same way).
  const reaches = reachesOf(actor);
  const reach = Math.max(Number(reaches.total) || 0, Number(reaches.natural) || 0);
  const near = [];
  for (const placeable of canvas.tokens?.placeables ?? []) {
    const doc = placeable.document;
    if (!doc || (doc.id === own.id)) continue;
    const other = placeable.actor;
    if (!other || (other.type === SW.PARTY_TYPE)) continue;
    if (doc.hidden || other.statuses?.has("dead")) continue;
    if (!canSeeToken(own, doc)) continue;
    let gap;
    try { gap = gapBetween(own, doc); } catch { continue; }
    // What that creature has (0.31.0), for `creature adjacent with dying`: its Conditions and its
    // named Effects, which are as public as its Conditions (ruling 309).
    // Since 0.33.0 the Conditions are what that creature HAS as this character sees it: closed
    // over what each includes, with the ones it holds against this character alone (a creature
    // Wrong-Footed to you is Off-Guard to you).
    const list = effectsOn(other);
    near.push({
      relation: relation(own, doc), gap, inReach: gap <= reach,
      conditions: conditionIdsFor(list, actor.uuid),
      effects: [...(list?.names.keys() ?? [])],
      // Its Zones' own states (0.40.1), for `foe in reach with exposed`: as public as the
      // statuses that mirror them on its token. Left out when the body keeps no Zones.
      ...(zonesMarked(other, "exposed") ? { exposed: zonesMarked(other, "exposed"), critical: zonesMarked(other, "critical") } : {})
    });
  }
  return near;
}

/**
 * The character's situation, for `maneuverStatus` and `checkCondition` (module/rules/visible.mjs,
 * the `Situation` typedef there).
 * @param {Actor} actor
 * @returns {object}
 */
export function situationOf(actor) {
  const items = actor.items ?? [];
  const weapons = items.filter(i => (i.type === "weapon") && i.system.held);
  const shields = items.filter(i => (i.type === "shield") && i.system.held);
  const gear = items.filter(i => (i.type === "gear") && i.system.held);
  // Every piece of gear, wherever it is carried (0.42.0): ammunition is taken from the pack as
  // well as the hand, so that is where it is counted.
  const carried = items.filter(i => i.type === "gear").map(i => ({
    id: i.id, name: i.name, ammunition: i.system.ammunition, quantity: i.system.quantity, held: !!i.system.held
  }));
  const state = actor.system?.bind?.state;
  const encounter = !!actor.inEncounter;
  // WHO IS NEAR is worked out only when a row asks (a `foe adjacent`, a `creature in reach`), and
  // then once: it is a sight test against the walls for every token on the scene, and most rows
  // name no one. A character none of whose Maneuvers carries such a block never pays for it.
  let near;
  let looked = false;
  let forbids = null;
  // The traits of each row's USE (0.53.0), for the rows that perform other Maneuvers: filled by
  // `resolveUseTraits` before the rows are judged, since reading another row may read the pack.
  const performed = new Map();
  // WHAT IT HAS TO HIDE BEHIND (0.48.0) is worked out only when a row asks (`[VISIBLE concealment
  // or cover]`, Hide's), and then once: it is a wall test for every creature that can locate it.
  let hiding;
  let hidingRead = false;
  const hidingOf = () => {
    if (!hidingRead) {
      hidingRead = true;
      hiding = null;
      try {
        const own = actor.tokenOnScene?.() ?? null;
        // By what the character KNOWS, never by who can locate it: a Hide's result is the GM's
        // alone (ruling 538), so the tab must not follow it (canvas/perception.mjs).
        hiding = own ? hidingFacts(own, { sheet: true }) : null;
      } catch (error) {
        console.error(`STARWROUGHT | ${actor.name}: what it has to hide behind could not be read`, error);
      }
    }
    return hiding;
  };
  // What the character has (0.33.0): its statuses closed over what each includes, so `[VISIBLE
  // off-guard]` holds for a Prone character and `not grabbed` fails for a Restrained one.
  const list = effectsOn(actor);
  return {
    get near() {
      if (!looked) {
        looked = true;
        near = nearOf(actor);
      }
      return near;
    },
    // Null, which the block reads as "cannot tell", with no token on the scene shown.
    get concealment() {
      return hidingOf()?.concealment ?? null;
    },
    get cover() {
      return hidingOf()?.cover ?? null;
    },
    conditions: list ? [...list.conditions.keys()] : [...(actor.statuses ?? [])],
    // The character's named Effects (0.31.0): what is on it that is no Condition, by slug.
    effects: [...(list?.names.keys() ?? [])],
    // Its Zones' own states (0.40.1): which are Exposed, and which carry a Critical Hit effect,
    // for `[VISIBLE exposed]` and `[VISIBLE critically hit]` (Recenter's). Undefined, which the
    // block reads as "cannot tell", for a body that keeps no Zones.
    exposed: zonesMarked(actor, "exposed") ?? undefined,
    critical: zonesMarked(actor, "critical") ?? undefined,
    bind: BIND_STATES.includes(state) ? state : null,
    spells: items.filter(i => (i.type === "talent") && i.system.isSpell).length,
    shield: { held: shields.length > 0, raised: shields.some(s => !!s.system.raised) },
    rigid: weapons.some(w => !!w.system.rigid) || shields.length > 0,
    hands: freeHands([
      ...weapons.map(w => ({ type: "weapon", natural: !!w.system.natural, twoHands: !!w.system.twoHands || !!w.system.flags?.twoHanded })),
      ...shields.map(() => ({ type: "shield" })),
      ...gear.map(() => ({ type: "gear" }))
    ]),
    // Each weapon in hand, with what the weapon words ask of it (0.29.0): `natural` for the bare
    // fist every character has, which is no "weapon in hand"; whether it takes ammunition, is
    // ready to shoot (`loaded`: a shot in it, or it needs none) and is full. Since 0.42.0 also
    // whether ammunition for it is carried (`ammunition`: null where nothing is counted, a
    // weapon with no Weapon Group or one that takes none) and what its own Reload costs, for
    // `weapon unloaded` and the Reload row's cost (rulings 448 and 449). The weapon model always
    // derives `reloadCost`; one that cannot be read is 0 here, as the Reload itself charges it
    // (documents/actor/carrying.mjs), so the tab and the charge agree.
    weapons: weapons.map(w => {
      const pieces = w.system.takesAmmunition ? ammunitionCarried(w.system.group, carried) : null;
      return {
        reach: w.system.isRanged ? "ranged" : "melee",
        traits: traitWords(w),
        natural: !!w.system.natural,
        takesAmmunition: !!w.system.takesAmmunition,
        loaded: w.system.isLoaded !== false,
        full: w.system.isFull !== false,
        ammunition: (pieces === null) ? null : (pieces > 0),
        reloadCost: Math.max(0, Number(w.system.reloadCost) || 0)
      };
    }),
    encounter,
    // What a Condition adds to a row's cost (0.37.0), asked for each row as it is judged.
    raiseOf: (item, owned) => shownRaise(actor, item, { owned, traits: performed.get(item) ?? null }),
    performed,
    // What the character's Conditions forbid (0.45.0; rules/cannot.mjs): a kind of movement a
    // `CANNOT` names, or every row a `MUST` does not. Read once for the tab, and only when a
    // row is judged.
    forbiddenOf: row => {
      forbids ??= { cannot: forbiddenMoves(actor), must: onlyManeuvers(actor) };
      return rowForbidden(row, forbids);
    },
    // How often a row may be used, and how many uses stand (0.44.0; documents/actor/limits.mjs):
    // asked for each row as it is judged, and null for a row with no limit, which is nearly all.
    limitOf: item => actor.limitStanding?.(item) ?? null,
    tracking: !!setting("trackActions", true),
    actionsLeft: Math.max(0, Number(actor.system?.actions?.value) || 0),
    isTurn: !!actor.isTurn,
    permit: encounter && hasPermit(actor)
  };
}

/**
 * A Maneuver as `maneuverStatus` reads it: its slug, the word the system's own code runs it by
 * (`native`: "strike" for the Strike row, whatever it is named, once it declares
 * `[RESOLVE strike]`; null for a row the table resolves by hand), the conditions that stand for
 * it (its own `[VISIBLE ...]` blocks, else the system's for the word it is run by), its mode,
 * whether it is performed outside the Opportunity, and what it may cost.
 *
 * A REACTION, for the tab: the Item's Reaction flag, the Reaction trait, or a Trigger. Some rows
 * carry a Trigger with no ↺ in their Cost cell (Battle Cry, Sure Seat, Steady the Line); the engine
 * still charges and gates those as plain Maneuvers (the open point of 0.23.0), but a row with a
 * Trigger is by its own text something done when the Trigger comes, so the tab does not hide it for
 * want of the Opportunity.
 * @param {Item} item  An action Item, owned or straight from the compendium.
 * @param {object} [options]
 * @param {number} [options.extra]  What a Condition adds to each cost the row may be paid at
 *        (0.37.0; `rowRaise`): the "cannot pay" test compares the raised costs, and since 0.53.0
 *        a Reaction half's own cost too, since a Reaction row is raised where it pays.
 * @returns {{slug: string, native: string|null, visible: object[], mode: string, reaction: boolean, costs: number[], reactionCost: number|null, weaponCost: boolean}}
 *   `weaponCost` (0.42.0): the row pays THE WEAPON'S cost and not its own (Reload), so the tab
 *   judges it by the weapon in hand (`costsFor` in rules/visible.mjs). Read off the word the row
 *   is run by, whoever the actor is: THE TAB IS A CHARACTER'S. An adversary's sheet does not ask
 *   (its Reload is a plain row with its printed cost, `characterOnly`), and one that ever does
 *   must pass its actor type to `nativeOf` here.
 */
export function maneuverRow(item, { extra = 0 } = {}) {
  const sys = item.system ?? {};
  const slug = SW.slugify(SW.plainName(item.name));
  const traits = (sys.traits ?? []).map(t => String(t).trim().toLowerCase());
  const mode = (sys.isDowntime || traits.includes("downtime")) ? "downtime"
    : (sys.isExploration || traits.includes("exploration")) ? "exploration" : "encounter";
  const own = sys.reactionCost;
  // The word the row is run by (0.40.0): its `[RESOLVE <word>]` block, else its name. Through
  // 0.39.0 the system's own conditions were looked up by the slug of the name, with no test that
  // the key was the table's own.
  const native = nativeOf(item);
  let visible = [];
  try {
    visible = visibleFor(sys.rules, native?.resolver.visible);
  } catch (error) {
    // The system's own words are checked by the self-test; a failure here must not take the tab down.
    console.error(`STARWROUGHT | ${item.name}: its conditions could not be read`, error);
  }
  return {
    slug,
    native: native?.word ?? null,
    visible,
    mode,
    reaction: !!sys.reaction || traits.includes("reaction") || !!String(sys.trigger ?? "").trim(),
    costs: raisedCosts(SW.actionCostOptions(sys), extra),
    reactionCost: (sys.reaction && (own !== undefined) && (own !== null) && (own !== ""))
      ? SW.actionCostValue(own) + Math.max(0, Math.floor(Number(extra) || 0)) : null,
    weaponCost: !!native?.resolver?.weaponCost
  };
}

/**
 * What a Condition adds to a row's cost AS A SHEET SHOWS IT (0.37.0): `rowRaise`, the charge's own
 * answer, less the one case where the charge will never ask. With "Track the six-action round"
 * off a Maneuver's row pays nothing, so it is not raised and wears no mark (the review of 0.37.0:
 * the mark promised a cost the table had switched off). Recenter pays whatever the setting says,
 * so its raise stands (ruling 382). The one function the Maneuvers tab and the adversary sheet ask.
 * Since 0.53.0 (the review) the road says which payments the setting gates (`tracked`: a row, a row
 * whose line acts when it is used, the drags, a selected Rush, Leap or Squeeze, Reload, Gain
 * Control); a Strike, a Cast, a Reaction row, a raised shield and the visor keep their mark.
 * @param {object|null} actor
 * @param {object} item
 * @param {object} [options]
 * @param {boolean} [options.owned]
 * @param {boolean} [options.tracking]  The `trackActions` setting; read here when not given.
 * @returns {{extra: number, by: object[], road: string}}
 */
export function shownRaise(actor, item, { owned = !!item?.actor, tracking = !!setting("trackActions", true), traits = null } = {}) {
  const raise = rowRaise(actor, item, { owned, traits });
  if (!tracking && raise.tracked) return { extra: 0, by: [], road: raise.road, tracked: true };
  return raise;
}

/**
 * THE TRAITS OF EACH ROW'S USE, read before the rows are judged (0.53.0; Mike: a row that performs
 * other Maneuvers costs more "if either one" carries the trait, "once"). `statusOf` is not async
 * and a performed row may have to be read from the pack, so the sheet's own row builder asks this
 * first and the answers ride on the situation (`performed`), where `raiseOf` finds them. Only for
 * an OWNED row that performs something, and only while a Condition raises a cost at all: every
 * other row is priced by its own traits, as the charge prices it (rules/cost.mjs, `rowRaise`).
 * @param {object|null} actor
 * @param {object} situation  `situationOf(actor)`.
 * @param {Iterable<object>} items  The character's own action Items.
 * @returns {Promise<void>}
 */
export async function resolveUseTraits(actor, situation, items) {
  if (!actor || !(situation?.performed instanceof Map) || !raisesCosts(actor)) return;
  for (const item of items ?? []) {
    if (!performsOf(item).length) continue;
    try {
      situation.performed.set(item, await useTraits(actor, item));
    } catch (error) {
      console.error(`STARWROUGHT | ${item?.name}: what it performs could not be read for its cost`, error);
    }
  }
}

/**
 * `shownRaise` for one row with what it performs read first (0.53.0): for a sheet that has no
 * situation to carry the answers (the adversary's).
 * @param {object|null} actor
 * @param {object} item
 * @param {object} [options]
 * @returns {Promise<{extra: number, by: object[], road: string}>}
 */
export async function shownRaiseOf(actor, item, options = {}) {
  let traits = null;
  if (actor && raisesCosts(actor) && performsOf(item).length) {
    try { traits = await useTraits(actor, item); } catch { traits = null; }
  }
  return shownRaise(actor, item, { ...options, traits });
}

/**
 * The mark a row wears while a Condition raises its cost (0.37.0): "+1", and on hover why and what
 * it will cost. Shown WHENEVER THE CONDITION IS HELD AND THE COST WOULD BE CHARGED (`shownRaise`),
 * in an encounter or out of one, so the mark does not depend on the Combat and never goes stale;
 * the tooltip says the cost is an encounter's.
 * @param {{extra: number, by: object[]}} raise  `rowRaise`'s answer.
 * @param {number[]} options  The costs the row prints (`actionCostOptions`).
 * @returns {{n: number, tip: string}|null}
 */
export function raiseMark(raise, options) {
  const extra = Number(raise?.extra) || 0;
  if (extra <= 0) return null;
  const glyph = n => SW.ACTION_GLYPHS[n] ?? String(n);
  const raised = raisedCosts(options, extra);
  const pays = !raised.length ? ""
    : (raised.length <= 2) ? raised.map(glyph).join(` ${game.i18n.localize("STARWROUGHT.Cost.or")} `)
      : `${glyph(raised[0])} ${game.i18n.localize("STARWROUGHT.Cost.to")} ${glyph(raised.at(-1))}`;
  return { n: extra, tip: game.i18n.format("STARWROUGHT.Cost.raisedTip", { reason: raiseReason(raise), pays }) };
}

/**
 * The "+1" beside a weapon's Strike pills, a spell's Cast buttons and an adversary's attack row
 * (0.53.0; ruling 608): what this creature's Conditions add to a Strike with THIS weapon or a
 * Cast of THIS spell, by the traits of the Strike or the Cast row (as it is held now) and the
 * thing's own. In an encounter alone, since outside one nothing is paid; whatever the tracking
 * setting says, since a Strike and a Cast are paid whatever it says. Null when nothing is raised.
 * @param {object|null} actor
 * @param {"strike"|"cast"} word   The row the act is priced as.
 * @param {string[]} traits       The weapon's, the attack row's or the spell Talent's traits.
 * @param {number[]} costs        The costs its buttons print (the three Strikes, the three Casts).
 * @returns {{n: number, tip: string}|null}
 */
export function actRaiseMark(actor, word, traits, costs) {
  if (!actor?.inEncounter || !raisesCosts(actor)) return null;
  const price = priced(actor, 0, [...nativeTraitsNow(actor, word), ...(Array.isArray(traits) ? traits : [])]);
  return raiseMark(price.raise, costs);
}

/**
 * Does this Maneuver apply now for this character, and if not, why not, in the viewer's language?
 * @param {Item} item
 * @param {object} situation  `situationOf(actor)`, read once for the whole tab.
 * @param {object} [options]
 * @param {boolean} [options.owned]  Is the row an Item on the character (0.37.0)? A Basic row is
 *        charged as a row even when it carries a use rule (rules/cost.mjs, `costRoad`).
 * @returns {{slug: string, native: string|null, applicable: boolean, forbidden: boolean, reasons: string[], raise: {n: number, tip: string}|null}}
 *          `forbidden` (0.45.0): a Condition of the character's forbids the row, and that reason is the first.
 */
export function statusOf(item, situation, { owned = !!item?.actor } = {}) {
  // What a Condition adds to this row's cost (0.37.0): the same answer the charge will get.
  const raise = (typeof situation?.raiseOf === "function") ? situation.raiseOf(item, owned) : { extra: 0, by: [] };
  const row = maneuverRow(item, { extra: raise.extra });
  // Reload costs what the weapon's Reload costs (0.42.0, ruling 449): the row's printed cost is
  // the range the book's weapons span, so the "cannot pay" test reads the weapons in hand.
  // A row that pays the weapon's cost is raised on that cost (0.53.0): `costsFor` hands back the
  // weapons' own Reload costs, which carry no raise.
  const judged = costsFor(row, situation);
  row.costs = (row.weaponCost && (judged !== row.costs)) ? raisedCosts(judged, raise.extra) : judged;
  // The row's `[LIMIT ...]` and where the character stands against it (0.44.0), as plain data:
  // `maneuverStatus` stays pure. A limit counted for each target is `known: false` here, since
  // the tab cannot tell whom the player will name (ruling 480).
  const standing = (typeof situation?.limitOf === "function") ? situation.limitOf(item) : null;
  row.limit = standing?.limit ? {
    n: standing.n, per: standing.limit.per, target: standing.limit.target === true,
    used: standing.used ?? 0, spent: standing.spent === true, known: standing.known !== false
  } : null;
  // What a Condition of the character's forbids (0.45.0): this row, by its word or its name.
  row.forbidden = (typeof situation?.forbiddenOf === "function") ? situation.forbiddenOf(row) : null;
  const status = maneuverStatus(row, situation);
  return {
    slug: row.slug, native: row.native, applicable: status.applicable, reasons: status.reasons.map(reasonText),
    forbidden: status.reasons.some(reason => reason?.code === "forbidden"),
    raise: raiseMark(raise, SW.actionCostOptions(item.system ?? {}))
  };
}

/** One reason as a line of the row's tooltip. */
function reasonText(reason) {
  const format = (key, data) => game.i18n.format(key, data);
  switch (reason.code) {
    case "visible": return format("STARWROUGHT.Maneuvers.reasonNeeds", { needs: reason.needs });
    case "mode": return game.i18n.localize(reason.mode === "downtime" ? "STARWROUGHT.Maneuvers.reasonDowntime" : "STARWROUGHT.Maneuvers.reasonExploration");
    case "opportunity": return game.i18n.localize("STARWROUGHT.Maneuvers.reasonOpportunity");
    case "cost": return format(reason.left === 1 ? "STARWROUGHT.Maneuvers.reasonCostOne" : "STARWROUGHT.Maneuvers.reasonCost", {
      cost: SW.ACTION_GLYPHS[reason.cost] ?? String(reason.cost), left: reason.left
    });
    // 0.44.0: "Used: once a round".
    case "limit": return format("STARWROUGHT.Maneuvers.reasonLimit", { limit: limitWords(reason) });
    // 0.45.0: "Grabbed: cannot Move", "Restrained: only Escape".
    case "forbidden": {
      // 0.49.1: "Speed 0: cannot move", for every movement row of a character with no Speed and no Crawl.
      if (reason.by === NO_SPEED) return game.i18n.localize("STARWROUGHT.Movement.stillLabel");
      const condition = SW.conditionLabel(reason.by);
      if (reason.kind) return format("STARWROUGHT.Maneuvers.reasonForbidden", { condition, kind: game.i18n.localize(`STARWROUGHT.Actions.${reason.kind}Title`) });
      const only = (reason.only ?? []).filter(Boolean);
      if (!only.length) return format("STARWROUGHT.Maneuvers.reasonOnlyPass", { condition });
      return format("STARWROUGHT.Maneuvers.reasonOnly", { condition, only: (only.length > 1) ? `${only.slice(0, -1).join(", ")} ${game.i18n.localize("STARWROUGHT.Cost.or")} ${only.at(-1)}` : only[0] });
    }
    default: return "";
  }
}
