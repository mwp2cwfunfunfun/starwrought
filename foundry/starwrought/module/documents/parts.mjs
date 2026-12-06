/**
 * The one writer of a Maneuver's parts on this client (0.52.0, the review; rules/parts.mjs).
 *
 * The record of a row's parts is `flags.starwrought.parts` on the user's own actor, and its list
 * of parts is an array, which a flag update replaces whole. Every mark is therefore a read of the
 * record, a change and a write of the whole list, and three doors make one: a Strike that is a
 * part (documents/actor/attack.mjs), a drag that is one (documents/movement.mjs), a Maneuver that
 * is one (documents/item.mjs). Two in flight at once read the same list, and the later write
 * forgot the earlier mark.
 *
 * So every write goes through `writeParts`: ONE AT A TIME for an actor on this client, each
 * reading the record when its turn comes. The change is a function of the record as it stands and
 * answers the record to write, or null to write nothing.
 *
 * Two clients can still write one record at one moment (the coordinator's client gives a Strike
 * part back while the attacker's client marks another): stated, and rare, since a row's parts are
 * made one after another by one player.
 *
 * ALSO HERE, for the same doors: the Blow a part's Strike declared (`noteBlow`, `liveBlowOf`),
 * which the next part waits for, and the hook that takes the chain of parts up again when that
 * attack is complete (`registerPartsChain`). This module imports no document class, so the Strike,
 * the drag, the row and the attack coordinator may all import it.
 */

import * as SW from "../config.mjs";
import { PARTS_FLAG } from "../rules/parts.mjs";

/** The write in flight for each actor, by uuid: the next one waits for it. */
const WRITES = new Map();

/**
 * Change the record of a Maneuver's parts on this actor, after any change already in flight.
 * Nothing is written by a client that may not write the actor, when the change answers null, or
 * when it answers the record it was given.
 * @param {Actor} actor  The holder of the record.
 * @param {(now: object|null) => object|null} change  From the record as it stands to the record to write.
 * @returns {Promise<object|null>}  The record written, or null when nothing was.
 */
export function writeParts(actor, change) {
  const key = actor?.uuid ?? "";
  if (!key || (typeof change !== "function")) return Promise.resolve(null);
  const run = async () => {
    if (!(actor.isOwner || game.user.isGM)) return null;
    const now = actor.getFlag?.(SW.SYSTEM_ID, PARTS_FLAG) ?? null;
    const next = change(now);
    if (!next || (next === now)) return null;
    await actor.setFlag(SW.SYSTEM_ID, PARTS_FLAG, next);
    return next;
  };
  const turn = (WRITES.get(key) ?? Promise.resolve()).catch(() => null).then(run);
  WRITES.set(key, turn);
  // The last write for an actor leaves nothing behind; a failed one is its caller's to hear of.
  turn.catch(() => null).finally(() => { if (WRITES.get(key) === turn) WRITES.delete(key); });
  return turn;
}

/**
 * The Blows a part's Strike has just declared from this client, by the attacker's uuid: `{ id,
 * at }`. The declaration's answer reaches the declaring client before the attack's own state does
 * (the answer is the request's reply; the state is a broadcast), so for a moment this client
 * knows of a Blow its registry of attacks has not heard of. Kept for that moment only.
 */
const DECLARED = new Map();

/** How long a noted Blow stands in for the registry, in milliseconds. */
const NOTED_FOR = 5000;

/**
 * Note that a part's Strike has declared this Blow (documents/actor/attack.mjs), before the part
 * is marked: the mark starts the next part, which must find the Blow in play.
 * @param {Actor} actor  The attacker.
 * @param {{id?: string}} pub  The declaration's answer, the attack's public state.
 */
export function noteBlow(actor, pub) {
  if (actor?.uuid && pub?.id) DECLARED.set(actor.uuid, { id: String(pub.id), at: Date.now() });
}

/** Forget a noted Blow: its attack is over. */
function forgetBlow(id) {
  for (const [uuid, noted] of DECLARED) if (noted.id === id) DECLARED.delete(uuid);
}

/**
 * This attacker's Blow that is still in play and is no Reaction's, as this client knows it: the
 * attack a part's Strike declared, which the next part waits for (the review of 0.52.0). The
 * coordinator holds one such Blow for an attacker at a time: a second declaration replaces one
 * that nobody has answered and is refused once somebody has. `pending: true` for a Blow this
 * client declared a moment ago and its registry has not heard of yet.
 * @param {Actor} actor
 * @returns {object|null}  The attack's public state, or `{ id, pending: true }`.
 */
export function liveBlowOf(actor) {
  const uuid = actor?.uuid ?? "";
  if (!uuid) return null;
  try {
    const attacks = game.starwrought?.attacks;
    const live = attacks?.live?.() ?? [];
    const found = live.find(w => (w?.attacker?.actorUuid === uuid) && !w?.maneuver?.reaction) ?? null;
    if (found) return found;
    const noted = DECLARED.get(uuid);
    if (!noted) return null;
    if ((Date.now() - noted.at) > NOTED_FOR) {
      DECLARED.delete(uuid);
      return null;
    }
    return { id: noted.id, pending: true };
  } catch (err) {
    console.error("STARWROUGHT | the attacks in play could not be read", err);
    return null;
  }
}

/**
 * GO ON WITH A ROW'S PARTS WHEN A PART'S STRIKE HAS RESOLVED (the review of 0.52.0). A Strike
 * that was declared holds the chain of parts until its attack is complete (`SwItem#advanceParts`
 * asks `liveBlowOf`); the attack's own hook says when, on every client, and the client of the
 * user who declared it takes the chain up: the next Strike's chooser, a Maneuver's own use, or
 * the word that the next part is a drag. For any Blow of the creature's that is no Reaction's,
 * since any such Blow holds the chain. Never for an attack that was cancelled: a part's Blow
 * cancelled before any die gives its part back (combat/attack-coordinator.mjs), and the row's own
 * click goes on with it when the player chooses.
 * @param {string} hook  The attack's hook (combat/attack-coordinator.mjs, `HOOK`).
 * @param {(actor: Actor) => any} proceed  `SwItem.continueParts`, handed in: this module imports no document class.
 */
export function registerPartsChain(hook, proceed) {
  Hooks.on(hook, ({ workflow } = {}) => {
    try {
      if (!workflow?.id || !["complete", "cancelled"].includes(workflow.phase)) return;
      forgetBlow(String(workflow.id));
      // Any Blow of this creature's holds the chain (`liveBlowOf`), a part's or an ordinary
      // Strike made before the row was used, so any one that completes takes it up again; with
      // no live record there is nothing to take up. Never a Reaction's Strike, which holds nothing.
      if ((workflow.phase !== "complete") || workflow.maneuver?.reaction) return;
      if (workflow.initiatingUserId !== game.user.id) return;
      const doc = fromUuidSync(workflow.attacker?.actorUuid ?? "");
      const attacker = (doc?.documentName === "Actor") ? doc : (doc?.actor ?? null);
      if (!attacker || (typeof proceed !== "function")) return;
      Promise.resolve(proceed(attacker)).catch(err => console.error("STARWROUGHT | the next part of a Maneuver could not be started", err));
    } catch (err) {
      console.error("STARWROUGHT | a finished attack could not hand on to its Maneuver's next part", err);
    }
  });
}
