/**
 * What the system's own code runs for a Maneuver, by the word its row declares (0.40.0; by the
 * row's name from 0.10.1 through 0.39.0).
 *
 * A Maneuver is an action Item, authored on a sheet of the actions workbooks and used from the
 * character's Maneuvers tab (a Basic Maneuver straight from the compendium, never copied). Most
 * of them the table resolves by hand: using one posts its card or rolls its check, and since
 * 0.23.0 pays its printed cost in an encounter (documents/item.mjs). A few the system does itself
 * (Recenter clears the Exposed Zones and ends the Bind; Pass declines the Opportunity; Raise a
 * Shield flips the shield; Strike opens the chooser; Rush, Leap and Squeeze are selected for the
 * next drag), and a few it pays for somewhere else (a Move is the drag on the map; a Cast is the
 * spell's own buttons).
 *
 * THE ROW SAYS SO (Mike, 2026-12-02: "so it is explicit when an action uses a built-in/native
 * automation"): `[RESOLVE strike]` in the row's Automation cell names the entry below that runs
 * it. The words are ../rules/native.mjs's; `nativeOf` in ../rules/cost.mjs reads a row's word (its
 * block, else its name while shipped content has no blocks; ruling 416) and hands back the entry.
 *
 * ONE TABLE, where through 0.39.0 there were six keyed by the slug of the row's name (what a row
 * ran, who else paid for it, when the tab listed it, which were a character's alone, which asked
 * about a raised cost, and the traits kept for those). Each entry says, for its word:
 *
 *   run            what the system does when the row is used: the actor using the Maneuver, the
 *                  Item, and the use options; the behaviour itself stays where it was (the actor's
 *                  and the shield's methods), since the sheet and chat buttons call it directly.
 *                  It pays its own action and posts its own card.
 *   elsewhere      for a row the system pays for another way: the i18n key of the line its card
 *                  says in an encounter. Such a row only shows its card; the drag, the weapon or
 *                  the spell does the work and pays. An entry has `run` or `elsewhere`, never both.
 *   visible        the row's own `[VISIBLE ...]` blocks when its cell carries none: the data of
 *                  one or more blocks in the grammar's words (../rules/visible.mjs), every one of
 *                  which must hold for the Maneuvers tab to list the row. A block in the cell
 *                  replaces these: the sheet is the author.
 *   characterOnly  the behaviour is a CHARACTER'S alone: for any other actor the row is used as a
 *                  plain Maneuver (Reload loads a weapon Item, and an adversary has none).
 *   raised         Recenter's mark (0.37.0, ruling 378): the one entry whose code asked whether a
 *                  Condition raises its cost, through 0.52.1. Since 0.53.0 (ruling 608) EVERY
 *                  entry's payment asks, wherever it is made (../rules/cost.mjs, `priced`), and
 *                  this mark only names the road Recenter's cost takes (`costRoad`).
 *   unraised       the two words a raise never reaches (0.53.0): Pass, which is no Maneuver and
 *                  costs nothing, and Close, which is the Step the drag is read as, so the Step
 *                  row's traits are the ones read.
 *   tracked        its payment is counted only while "Track the six-action round" is on (the
 *                  drags, a selected Rush, Leap or Squeeze, Reload, Gain Control), so with the
 *                  setting off a sheet shows no raise for it (0.53.0, the review;
 *                  ../rules/cost.mjs, `costRoad`). The other entries pay whatever the setting says.
 *   weaponCost     it pays THE WEAPON'S cost and not the row's own (0.42.0, ruling 449: Reload,
 *                  whose row prints only the range the book's weapons span), so the Maneuvers
 *                  tab judges "can it be paid" by the weapon in hand (`costsFor` in
 *                  ../rules/visible.mjs).
 *   traits         the traits the book gives it, standing in when its row cannot be read; the
 *                  build holds them to the shipped row. Kept for every word whose payment is
 *                  made in the system's own code (0.53.0): a Strike, a Cast, a drag, a Reload, a
 *                  raised shield (../helpers/content.mjs, `nativeTraits`).
 *   awareness      (0.48.0) the row is used as a PLAIN row (it has neither `run` nor `elsewhere`),
 *                  and its roll, or its use, is then settled against every creature concerned by
 *                  the one writer of awareness: `seek`, `hide`, `point-out` or `sneak`.
 *   check          with `awareness`: the Constellation the row rolls when its own cell declares no
 *                  `[CHECK ...]` block. Never read against one target's Defense.
 *
 * This module imports nothing of the system's, so it closes no circle with documents/item.mjs.
 */

/**
 * @callback NativeManeuver
 * @param {Actor} actor      Who is using the Maneuver (the Item's owner, or the character a Basic
 *                           Maneuver was used from).
 * @param {Item} item        The Maneuver Item.
 * @param {object} options   The use options, minus `actor`.
 * @returns {Promise<unknown>}
 */

/**
 * @typedef {object} Resolver
 * @property {NativeManeuver} [run]
 * @property {string} [elsewhere]
 * @property {readonly string[]} [visible]
 * @property {boolean} [characterOnly]
 * @property {boolean} [raised]
 * @property {boolean} [unraised]
 * @property {boolean} [tracked]
 * @property {boolean} [weaponCost]
 * @property {readonly string[]} [traits]
 * @property {"seek"|"hide"|"point-out"|"sneak"} [awareness]
 * @property {string} [check]
 */

/** The line a row says when moving the token is what pays for it. */
const BY_MOVING = "STARWROUGHT.Cost.paidByMoving";

// THE FIVE WALKING ROWS CARRY NO `visible` LIST SINCE 0.45.0. Through 0.44.0 Move, Step, Rush,
// Leap and Squeeze asked `not prone` and `not supine` here, by name (0.43.0; rulings 454 and
// 461). What the mover's Conditions forbid is now read off their own rows (rules/cannot.mjs,
// `forbiddenMoves`, with the code's Prone and Supine rules as its guard), and the Maneuvers tab
// says it as its own reason, "Prone: cannot Move" (rules/visible.mjs, `forbidden`).

/** Select a Rush, a Leap or a Squeeze for the mover's next drag (documents/actor/moving.mjs). */
const selects = kind => (actor, item, options) => actor.chooseMovement({ kind, item, prepared: options?.prepared === true });

/** @type {Readonly<Record<string, Readonly<Resolver>>>} */
export const RESOLVERS = Object.freeze({
  /**
   * Strike ❶ to ❸ (0.29.0, ruling 295): a character chooses what to Strike with (the weapons in
   * hand, the Unarmed Strike last) and the weapon row's own Strike runs, which gates, declares and
   * pays for its kind (documents/actor/attack.mjs, `strikeWith`). `strike` is the button pressed
   * on the row (Quick, Focused or Committed); the row's name is a Focused Strike. An
   * adversary has attack rows and no weapons, so for one the row is still its card (and not a
   * plain Maneuver: the plain path would charge for a Strike the attack row then charges for).
   */
  strike: Object.freeze({
    run: (actor, item, options) => ((actor.type === "character") && (typeof actor.strikeWith === "function")
      ? actor.strikeWith({ strike: options?.strike, ...((options?.dialog === undefined) ? {} : { dialog: options.dialog }) })
      : item.toMessage({ actor })),
    traits: Object.freeze(["Attack"])
  }),

  /**
   * Cast: the spell's own Cast pays (documents/actor/cast.mjs), so the row shows its card. Listed
   * while the character has a spell to cast, which is what the Cast asks of the Talent.
   */
  cast: Object.freeze({ elsewhere: "STARWROUGHT.Cost.paidBySpell", visible: Object.freeze(["spell"]), traits: Object.freeze(["Attack"]) }),

  /**
   * Move, Step, Crawl: moving the token pays, as the Move, Step or Crawl the drag is read as
   * (documents/movement.mjs; rules/move-kinds.mjs). The drag is the use of the row: the row's own
   * `APPLY` and `REMOVE` lines about the mover land with it (0.43.0, ruling 456). Move and Step
   * are listed unless a Condition of the mover's forbids them (0.45.0); Crawl while it is Prone,
   * which is when a drag is a Crawl.
   */
  move: Object.freeze({ elsewhere: BY_MOVING, tracked: true, traits: Object.freeze(["Motion"]) }),
  step: Object.freeze({ elsewhere: BY_MOVING, tracked: true, traits: Object.freeze([]) }),
  crawl: Object.freeze({ elsewhere: BY_MOVING, tracked: true, visible: Object.freeze(["prone"]), traits: Object.freeze(["Motion"]) }),

  /**
   * Rush ❷, Leap ❶ to ❸, Squeeze ❶ (0.43.0; rulings 453, 455 and 458; Mike: a drag is a Crawl, a
   * Step or a Move "if a movement-changing maneuver hasn't been selected"). Using the row SELECTS
   * it for the mover's next drag in that Opportunity, and a second use cancels
   * (`SwActor#chooseMovement`, documents/actor/moving.mjs); the drag pays, is held to the
   * Maneuver's own limits, and lands the row's own lines (documents/movement.mjs). A Leap asks
   * which of its three versions, and the Running Long Jump, at three actions, is Prepared: two
   * actions as it is selected, and the mover's drag at its next Opportunity is the jump.
   * `prepared` is Finish coming back for that one, which is told to drag. Through 0.42.0 a long
   * straight drag was a Rush by itself and these three rows only showed their cards.
   */
  rush: Object.freeze({ run: selects("rush"), tracked: true, traits: Object.freeze(["Motion"]) }),
  leap: Object.freeze({ run: selects("leap"), tracked: true, traits: Object.freeze(["Motion"]) }),
  squeeze: Object.freeze({ run: selects("squeeze"), tracked: true, traits: Object.freeze(["Motion"]) }),

  /**
   * Close ❶ (0.27.0, ruling 277): the Controller's Step toward the foe whose weapon it Controls
   * IS the Close, so the drag pays and keeps the Bind (documents/movement.mjs,
   * `settleBindOnMove`). Listed while you Control a foe's weapon. Never raised by its own
   * traits (0.53.0): the drag is priced as the Step it is.
   */
  close: Object.freeze({ elsewhere: "STARWROUGHT.Cost.paidByClosing", visible: Object.freeze(["controlling"]), unraised: true }),

  /**
   * Recenter ❶ (PHB v4.10): the actor's own method, which spends the action and posts the card.
   * The row is handed on (0.37.0): its traits say whether a Condition raises the cost (Heedless:
   * Recenter carries Concentrate). The first entry whose own code asked about a raise; since
   * 0.53.0 every entry's payment does.
   * THE ROW IS THE AUTHORITY for the traits: the actor's own copy, else the Basic Maneuver, is
   * read first (`SwActor#recenterCost`), and `traits` stands in only when no row can be read.
   */
  recenter: Object.freeze({
    run: (actor, item) => actor.recenter({ item }),
    raised: true,
    traits: Object.freeze(["Concentrate"])
  }),

  /**
   * Pass ⓿ (0.23.1; Mike, 2026-11-14, of the row that only showed its card: "plan it"): the
   * actor's own Pass, the one the sheet's Pass button and the combat tracker's call. At the
   * actor's Opportunity it posts the Pass card, registers the Pass with the Combat and moves the
   * turn on, or ends the round on a full circuit of Passes. When a Pass is not possible (it is not
   * the actor's Opportunity, there is no encounter, the actor is Preparing) the method says why
   * and does nothing, and so does the row, by Mike's choice: the speech bubble beside the name is
   * the door that only shows the card. Pass is not a Maneuver: no gate, no cost. Listed for a
   * fighter in a running encounter.
   */
  pass: Object.freeze({ run: (actor, item) => actor.pass({ item }), visible: Object.freeze(["encounter"]), unraised: true }),

  /**
   * Gain Control ❶ (0.27.0; rulings 274, 275, 280): the actor's own method, which finds the Bind
   * partner, passes the gate and pays when the roll is made, rolls Melee against the partner's
   * Guard and writes the result from the card (documents/actor/bind.mjs, `gainControl`). Listed
   * while you are in a Bind you do not already Control (`gainControl` refuses otherwise).
   */
  "gain-control": Object.freeze({
    run: (actor, item, options) => actor.gainControl({ item, ...((options?.dialog === undefined) ? {} : { dialog: options.dialog }) }),
    visible: Object.freeze(["bind", "not controlling"]),
    tracked: true,
    traits: Object.freeze(["Attack"])
  }),

  /**
   * Reload ⓿ to ❻ (0.29.0; rulings 292 and 293): the actor's own method, which finds the weapon in
   * hand that needs loading (asking which, when two do), passes the gate, pays THAT WEAPON'S
   * Reload cost (Prepared at three), loads it and posts the Reload card
   * (documents/actor/carrying.mjs, `reloadWeapon`). `prepared` is Finish coming back for a Reload
   * of three or more. A CHARACTER'S alone: an adversary has attack rows and no weapons, so its
   * Reload row asks the cost, pays and shows its text. Listed while a weapon in hand takes
   * ammunition, is not full and (0.42.0, ruling 448) has ammunition carried for it.
   * `weaponCost` (0.42.0, ruling 449): the row pays the weapon's cost and not its own, so the
   * Maneuvers tab judges "can it be paid" by the weapon in hand (`costsFor` in rules/visible.mjs).
   */
  reload: Object.freeze({
    run: (actor, item, options) => actor.reloadWeapon({ item, prepared: options?.prepared === true }),
    characterOnly: true,
    weaponCost: true,
    tracked: true,
    visible: Object.freeze(["weapon unloaded"]),
    traits: Object.freeze(["Manipulate"])
  }),

  /**
   * Raise a Shield ❶ (PHB v4.10): the shield in hand is raised through its own method, which
   * spends the action and posts the card. With two shields in hand the first is raised, as the
   * equipment tab's row would raise that one; with none the player is told, since the Maneuver
   * says "you must be wielding it". Listed while a shield is in hand.
   */
  "raise-a-shield": Object.freeze({
    // The row is handed on (0.53.0): its traits say whether a Condition raises the cost.
    run: async (actor, item) => {
      const shield = actor.items.find(i => (i.type === "shield") && i.system.held);
      if (!shield) {
        ui.notifications.warn(game.i18n.format("STARWROUGHT.Actions.noShieldHeld", { name: actor.name }));
        return null;
      }
      return shield.raise({ row: item });
    },
    visible: Object.freeze(["shield"]),
    traits: Object.freeze([])
  }),

  /**
   * Lower the Visor ❶ and Raise the Visor ❶ (PHB v4.21, the Visored armor trait: "Can Raise or
   * Lower the visor as a single action"): the worn Visored Head piece's own method, which spends
   * the action and posts the card. With no such piece worn the player is told. No sheet has the
   * rows yet; these entries are what they will run, and the Equipment tab's control runs the same
   * method today.
   */
  "lower-the-visor": Object.freeze({ run: async (actor, item) => visorOf(actor)?.toggleVisor(true, { row: item }) ?? null, traits: Object.freeze([]) }),
  "raise-the-visor": Object.freeze({ run: async (actor, item) => visorOf(actor)?.toggleVisor(false, { row: item }) ?? null, traits: Object.freeze([]) }),

  /**
   * Seek ❶, Hide ❶ and Point Out ❶ (0.48.0; rulings 533 to 560; Mike: "Ideally it would be on an
   * Actor by Actor basis"). NOT `run` entries: the row is used as any plain row is, so it is
   * paid, raised (Heedless raises Seek, which carries Concentrate), counted against its limit and
   * performed as part of another Maneuver (Lost in the Dark performs Hide) on the ordinary road
   * (documents/item.mjs). The entry says what the row rolls when its cell declares no check, and
   * `awareness` names what the one writer does with the roll afterwards
   * (documents/awareness-settle.mjs): one roll, read against each creature concerned.
   *
   *   seek       an Awareness check, read against the Stealth of each creature within 30 feet
   *              that is not Observed by the seeker; each success moves it one state, a critical
   *              success two. A Threshold may still be typed, for a hidden object.
   *   hide       a Stealth check, read against the Awareness of each creature that can locate the
   *              hider and that it has Concealment or at least Lesser Cover from. Listed while
   *              the map says it has some.
   *   point-out  no check: the creature targeted, or the one in a square clicked, becomes Hidden
   *              rather than Undetected, or Concealed rather than Hidden, to each ally that can
   *              hear or see the one pointing.
   *   sneak      a Stealth check, made as the row is used IN AN ENCOUNTER, which SELECTS the Sneak
   *              for the mover's next drag (ruling 551): the row is paid and rolled, Quick Sneak
   *              at one action or Creep at two, and the drag, free and within half Speed, is the
   *              Sneak. The roll is read against the Awareness of each creature the mover was
   *              Hidden or Undetected to once the move is made (rules/move-kinds.mjs;
   *              documents/movement.mjs). A second use before the drag abandons it, the actions
   *              spent. Outside an encounter the row is the plain row it always was.
   *
   * An adversary's Seek, Hide and Sneak are rolled by the players, each for their own creature
   * (ruling 541; documents/cards/awareness-request.mjs).
   */
  seek: Object.freeze({ awareness: "seek", check: "awareness" }),
  hide: Object.freeze({ awareness: "hide", check: "stealth", visible: Object.freeze(["concealment or cover"]) }),
  "point-out": Object.freeze({ awareness: "point-out" }),
  sneak: Object.freeze({ awareness: "sneak", check: "stealth" })
});

/**
 * The entry a word names; null for anything that is not a key of the table's own (a row named
 * "Constructor" is run by nothing).
 * @param {string} word  A Maneuver word of ../rules/native.mjs, as a slug.
 * @returns {Readonly<Resolver>|null}
 */
export function resolverOf(word) {
  return ((typeof word === "string") && Object.hasOwn(RESOLVERS, word)) ? RESOLVERS[word] : null;
}

/** The worn Visored piece, or null with a notice. */
function visorOf(actor) {
  const piece = actor.items.find(i => (i.type === "armor") && i.system.worn && i.system.visored);
  if (!piece) ui.notifications.warn(game.i18n.format("STARWROUGHT.Actions.noVisorWorn", { name: actor.name }));
  return piece ?? null;
}
