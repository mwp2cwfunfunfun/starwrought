/**
 * SwActor: selecting a Rush, a Leap or a Squeeze (0.43.0; rulings 455, 458, 460, 461, 466, 468).
 *
 * Mike, 2026-12-03: a drag is a Crawl, a Step or a Move "if a movement-changing maneuver hasn't
 * been selected (currently Rush, Squeeze, and Leap?)", and, by question, such a Maneuver is
 * selected from its row on the Maneuvers tab or from the Token HUD, for the next drag in that
 * Opportunity; a second click cancels.
 *
 * SELECTING COSTS NOTHING AND SAYS NOTHING IN CHAT (ruling 460): the drag pays, and its card names
 * the Maneuver (documents/movement.mjs). What a selection is, and when it is live, is
 * rules/move-kinds.mjs. The one exception is the Running Long Jump, which costs three actions and
 * so is PREPARED, by the book (ruling 458): selecting it pays two and reserves one, as a
 * three-action Reload does, and the mover's drag at its next Opportunity is the jump, already
 * paid, and finishes the preparation (ruling 468).
 *
 * documents/movement.mjs is imported when a selection is made, never at the top: that module
 * reaches the attack flow, which reaches the Actor.
 */

import * as SW from "../../config.mjs";
import { setting } from "../../helpers/settings.mjs";
import { CHOICE_FLAG, CHOSEN_KINDS, LEAP_VERSIONS, RUNNING_LEAP, NO_SPEED, PREPARED_MOVEMENTS, choiceRecord, choiceLive, leapVersion, chosenCost } from "../../rules/move-kinds.mjs";
import { encounterContext } from "../../rules/scene.mjs";
// WHAT A SELECTED MOVEMENT WILL BE PAID AT (0.53.0; ruling 608): its row's cost, and what a
// Condition of the mover's adds for the row's traits.
import { priced, raisesCosts } from "../../rules/cost.mjs";

const L = key => game.i18n.localize(key);
const F = (key, data) => game.i18n.format(key, data);

/** @param {typeof Actor} Base */
/** The movers a selection is being made for right now, by uuid (`chooseMovement` is one at a time). */
const CHOOSING = new Set();

export const MovingMixin = Base => class extends Base {
  /**
   * What stands selected for this actor's next drag, for the marks on the Maneuvers tab and the
   * Token HUD: the live selection (for this token, when one is named), else a Leap that is
   * Prepared. Null with neither. A reading for a screen: the drag itself asks `selectionOf`
   * (documents/movement.mjs), which also knows what this client has already used.
   * @param {string|null} [tokenId]
   * @returns {{kind: string, version: number|null, prepared: boolean, ready: boolean}|null}
   */
  movementSelection(tokenId = null) {
    const record = this.getFlag(SW.SYSTEM_ID, CHOICE_FLAG);
    if (choiceLive(record, encounterContext()) && (!tokenId || (record.tokenId === tokenId))) {
      // `paid` (0.48.0): a Sneak, paid for and rolled as it was selected.
      return { kind: record.kind, version: record.version ?? null, prepared: false, ready: true, paid: record.paid === true };
    }
    const prep = this.system?.actions?.preparing;
    if (prep && PREPARED_MOVEMENTS.includes(prep.movement)) {
      return {
        // The version the preparation kept (0.53.0), never the raised price it was paid at; one
        // with none is the Running Long Jump, the only Prepared movement through 0.52.1.
        kind: prep.movement, version: (prep.movement === "leap") ? (Number.isInteger(prep.listed) ? leapVersion(prep.listed) : RUNNING_LEAP) : null,
        prepared: true, ready: prep.ready === true
      };
    }
    return null;
  }

  /**
   * Select a Rush, a Leap or a Squeeze for this actor's next drag, or cancel the one selected
   * (0.43.0). What `RESOLVERS.rush`, `.leap` and `.squeeze` run (documents/maneuvers.mjs), so the
   * row's name on the Maneuvers tab, an adversary's own row and the Token HUD's buttons are doors
   * to this one method.
   *
   *  - Outside an encounter nothing is selected: drags are free there, and the row shows its card.
   *  - A second click on the selected Maneuver cancels it.
   *  - A kind of movement the mover's Condition forbids cannot be selected (ruling 461; since
   *    0.45.0 by the Condition's own row: Prone, Supine, Grabbed, a `MUST`), and neither can
   *    anything by a mover with no Speed left.
   *  - A selection is made only where its drag would be read (ruling 466): at the token's own
   *    Opportunity, or with the GM's leave for one Maneuver outside it, which a player asks for
   *    with the usual request card. A GM's drag outside a creature's Opportunity is free and reads
   *    nothing, so the GM is told so.
   *  - Leap asks which of its three versions. The Running Long Jump is Prepared (above) while
   *    actions are counted; with "Track the six-action round" off it is selected like the others.
   *
   * @param {object} options
   * @param {"rush"|"leap"|"squeeze"} options.kind
   * @param {Item|null} [options.item]      The row it was selected from; found when not given.
   * @param {TokenDocument|Token|null} [options.token]  The token to move, from the Token HUD.
   * @param {boolean} [options.prepared]    Finish coming back for a Prepared Leap.
   * @returns {Promise<object|null>}  The selection's record, the preparation, the row's card, or null.
   */
  async chooseMovement({ kind, item = null, token = null, prepared = false } = {}) {
    if (!CHOSEN_KINDS.includes(kind)) return null;
    // ONE SELECTION AT A TIME for a mover (the review of 0.43.0). The Leap's window is awaited, and
    // the Token HUD's button has no guard of its own: a second click while the window stood open
    // opened a second one, and "Running Long Jump" answered in both Prepared it, abandoned that
    // for the second, and lost two actions.
    if (CHOOSING.has(this.uuid)) return null;
    CHOOSING.add(this.uuid);
    try {
      return await this.#choose({ kind, item, token, prepared });
    } finally {
      CHOOSING.delete(this.uuid);
    }
  }

  async #choose({ kind, item, token, prepared }) {
    const { combatantOf, opportunityOf, lyingFor, forbiddenWords, chosenName, clearChoice, movementNumbers } = await import("../movement.mjs");
    if (!item) {
      try {
        const { findNative } = await import("../../helpers/content.mjs");
        item = await findNative(this, kind);
      } catch {
        item = null;
      }
    }
    const plain = item ? SW.plainName(item.name) : chosenName({ kind });

    // FINISH, coming back for a Prepared Leap (ruling 468): the drag is the Finish, so nothing is
    // settled here and nothing is asked again (asked the version again, a second "3" would abandon
    // the preparation and pay twice). A Finish the GM forced before its time marks it ready; the
    // whole object is written back, which is right whether the field merges or replaces.
    if (prepared) {
      const prep = this.system.actions?.preparing;
      if (!prep?.movement) return null;
      if (!prep.ready) await this.update({ "system.actions.preparing": { ...prep, ready: true } }, { swAnnounced: true });
      ui.notifications.info(F("STARWROUGHT.Movement.dragToLeap", { what: prep.label || plain, name: this.name }));
      return null;
    }

    // WHICH TOKEN: the one the HUD named, the token this actor is (an unlinked one), else the
    // actor's token that fights in the running encounter, the current combatant's first.
    const doc = token?.document ?? token ?? this.#movingToken(combatantOf);
    // AN UNLINKED TOKEN IS ITS OWN ACTOR (found by the live drive): a click on the base actor's
    // sheet in the sidebar selects for the token that fights, on that token's own actor. Written
    // on the base, the selection was read by the drag and never cleared by it, since a token's
    // delta cannot take off what its base carries; and the actions a Prepared Leap pays are the
    // token's.
    if (doc?.actor && (doc.actor !== this) && (doc.actorLink === false) && (typeof doc.actor.chooseMovement === "function")) {
      // With the token actor's own copy of a row this actor owns (the review of 0.43.0): the
      // record names the row, and a row of the base's would later be used as the base.
      const own = (item && (item.parent === this)) ? (doc.actor.items.get(item.id) ?? item) : item;
      return doc.actor.chooseMovement({ kind, item: own, token: doc });
    }
    // A SNEAK IS SELECTED BY USING ITS ROW (0.48.0; ruling 551): it is paid and rolled as it is
    // selected, on the road every Maneuver is used on (documents/item.mjs), which abandons a
    // Sneak already selected, refuses one a Condition forbids, and outside an encounter rolls the
    // plain row. The Token HUD's button is a door to that use.
    if (kind === "sneak") return item ? item.use({ actor: this }) : null;
    // OUTSIDE AN ENCOUNTER nothing is selected: the row shows its card, as it always has.
    if (!doc || !combatantOf(doc)) return item ? item.toMessage({ actor: this }) : null;

    // A SECOND CLICK CANCELS, whatever else is true of the mover now.
    const encounter = encounterContext();
    const standing = this.getFlag(SW.SYSTEM_ID, CHOICE_FLAG);
    if (choiceLive(standing, encounter) && (standing.tokenId === doc.id) && (standing.kind === kind)) {
      await clearChoice(this, standing.nonce);
      ui.notifications.info(F("STARWROUGHT.Movement.cancelled", { what: plain }));
      return null;
    }
    // A Leap that is already Prepared is not selected again: its drag is what is left to do.
    const prep = this.system.actions?.preparing;
    if (prep?.movement === kind) {
      ui.notifications.info(F(prep.ready ? "STARWROUGHT.Movement.dragToLeap" : "STARWROUGHT.Movement.preparedWaits", { what: prep.label || plain, name: this.name }));
      return null;
    }

    // With no Speed left the only movement is a Crawl; and a Condition may forbid this kind
    // (`lyingFor`: "Tess is Prone and cannot Rush.").
    const lying = lyingFor(this);
    // With no Speed and no Crawl nothing is selected, since nothing could be dragged (0.49.1;
    // ruling 572): "Tess has no Speed and cannot move.", or the Condition that forbids this kind.
    if (lying.still) return void ui.notifications.warn(forbiddenWords(this.name, lying.cannot[kind] || NO_SPEED, kind));
    if (lying.legless) return void ui.notifications.warn(F("STARWROUGHT.Movement.noSpeed", { name: this.name }));
    if (lying.cannot[kind]) return void ui.notifications.warn(forbiddenWords(this.name, lying.cannot[kind], kind));

    // ONLY WHERE ITS DRAG WOULD BE READ (ruling 466).
    const label = `${plain} ${item?.system?.glyph ?? ""}`.trim();
    if (!opportunityOf(doc)) {
      if (game.user.isGM) return void ui.notifications.warn(F("STARWROUGHT.Movement.notItsOpportunity", { name: doc.name }));
      if (!this.canActNow()) {
        // The usual request card; once the GM allows it, a second click selects and the drag
        // spends the leave.
        await this.mayActNow({ label });
        return null;
      }
    }

    // WHAT IT WILL BE PAID AT (0.53.0; ruling 608): the row's cost for the version selected, and
    // what a Condition of the mover's adds for the row's traits (Heedless: one more for a row that
    // carries Concentrate). A PRICE OF THREE OR MORE IS PREPARED (ruling 376, by the book), as the
    // Running Long Jump always was: a Rush while Heedless, when the Rush row carries the trait.
    // Only while actions are counted; and the raise of a selection that is NOT Prepared is read
    // again when the drag is made, since the drag is the use (documents/movement.mjs).
    const counted = !!this.system.actions && !!setting("trackActions", true);
    const rowTraits = (counted && raisesCosts(this))
      ? [...(item?.system?.traits ?? (await (await import("../../helpers/content.mjs")).nativeTraits(this, kind)))] : null;
    const priceOf = n => (rowTraits ? priced(this, n, rowTraits) : priced(null, n, []));
    let version = null;
    if (kind === "leap") {
      const numbers = movementNumbers(this);
      const reach = n => ((n === RUNNING_LEAP) ? numbers.speed : 0) + (Number(numbers.leap?.[n]) || 0);
      const { pickCost } = await import("../../apps/cost-picker.mjs");
      version = await pickCost({
        name: plain, options: [...LEAP_VERSIONS], prepare: counted, prepareHint: "STARWROUGHT.Movement.prepareHint",
        // Each version with what it will cost, and why (0.53.0).
        extra: priceOf(0).extra, why: priceOf(0).reason,
        names: Object.fromEntries(LEAP_VERSIONS.map(n => [n, F("STARWROUGHT.Movement.leapOption", { version: chosenName({ kind, version: n }), feet: reach(n) })]))
      });
      if (version === null) return null;
      // The window stood open for a while: the Opportunity it was opened in is asked again (the
      // review of 0.43.0), or the record would be written dead and still be called selected.
      const now = encounterContext();
      if ((now.combat !== encounter.combat) || (now.round !== encounter.round) || (now.combatant !== encounter.combatant)) {
        return void ui.notifications.warn(F("STARWROUGHT.Movement.turnMoved", { what: plain }));
      }
    }

    const cost = chosenCost(kind, version);
    // PREPARED, BY THE BOOK (ruling 458; since 0.53.0 for any selected movement whose price reaches
    // three): the gate is passed and two actions are paid now, as for every Maneuver of three, and
    // the mover's drag at its next Opportunity is the movement, already paid. It needs the row,
    // which is what Finish uses again; with no such row in the world or the pack (they ship) the
    // movement is selected like the others. The preparation keeps the VERSION (`listed`) beside
    // what it was paid at, only when a Condition raised it: a Running Long Jump is stored as before.
    const due = priceOf(cost);
    if ((due.n >= SW.PREPARED_THRESHOLD) && counted && item) {
      const paying = `${plain} ${SW.ACTION_GLYPHS[due.n] ?? ""}${due.extra ? ` (${due.words})` : ""}`.trim();
      if (!(await this.mayActNow({ label: paying }))) return null;
      await clearChoice(this);
      const said = (kind === "leap") ? `${plain}: ${chosenName({ kind, version })}` : plain;
      return this.prepare({
        kind: "maneuver", label: said, cost: due.n, itemUuid: item.uuid, movement: kind,
        ...(due.extra ? { listed: cost } : {}),
        note: due.extra
          ? `${L("STARWROUGHT.Movement.preparedNote")} ${F("STARWROUGHT.Cost.raisedTo", { reason: due.reason, pays: SW.ACTION_GLYPHS[due.n] ?? due.n })}`
          : L("STARWROUGHT.Movement.preparedNote")
      });
    }
    const record = choiceRecord({
      nonce: foundry.utils.randomID(), kind, version, cost, itemUuid: item?.uuid ?? "", name: plain,
      tokenId: doc.id, combat: encounter.combat, round: encounter.round, during: encounter.combatant
    });
    // Every key is written (a flag update merges). `swAnnounced`: a selection is no hand change.
    await this.update({ [`flags.${SW.SYSTEM_ID}.${CHOICE_FLAG}`]: record }, { swAnnounced: true });
    ui.notifications.info(F("STARWROUGHT.Movement.selected", {
      what: (kind === "leap") ? `${plain}: ${chosenName({ kind, version })}` : plain, name: doc.name
    }));
    return record;
  }

  /** The token this actor moves as in the running encounter: itself, the current combatant's, else its first there. */
  #movingToken(combatantOf) {
    if (this.isToken && this.token) return this.token;
    const tokens = (this.getActiveTokens?.(false, true) ?? []).filter(t => !!combatantOf(t));
    return tokens.find(t => game.combat?.combatant?.tokenId === t.id) ?? tokens[0] ?? null;
  }
};
