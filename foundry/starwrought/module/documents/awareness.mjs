/**
 * Awareness, written (0.48.0; rulings 533 to 560): the one writer of what each creature knows of
 * each other.
 *
 * WHAT IS STORED is knowledge alone, on the SUBJECT's token, one record for each observer:
 *
 *   flags.starwrought.awareness.to.<observer token id> = { state, at }
 *
 * (helpers/awareness.mjs reads it; combat/awareness-rules.mjs is the arithmetic). The light, the
 * fog and a Blinded observer are worked out when they are asked and never stored, so nothing here
 * goes stale when the GM looks at another scene.
 *
 * ONE WRITER: THE ACTIVE GM'S CLIENT (ruling 552). A token belongs to its scene, which only a GM
 * may write, and a record is about two creatures that seldom share an owner. So every change is
 * an OPERATION ("step toward Observed", "at least Hidden", "reveal"), worked out against the
 * record as it stands when its turn comes, in ONE SERIAL QUEUE FOR EACH SCENE, and written with
 * dotted keys so two requests about one token never overwrite each other. A request may carry a
 * KEY (a roll's card id and the like): a key already settled on this client is not applied twice.
 * With no GM connected nothing is written, and the Maneuvers say so.
 *
 * WHO MAY ASK FOR A RAW OPERATION: a GM, from the Awareness window, on any GM's client (a second
 * GM's is relayed here as `awareness:apply`). A player's client never sends one: what a player's
 * roll or move changes is worked out on this client from the roll's own card and the move's own
 * path (./awareness-settle.mjs), so no player can write what a creature knows.
 *
 * A GM's change by hand is not said in chat, as a Condition toggled by hand is not (the hand
 * toggles are their own release, by Mike's choice); what a Maneuver, an attack or a move changes
 * is said by the card that settles it.
 */

import * as SW from "../config.mjs";
import { AWARENESS_OPS, isState, nextRecord, placeOf, readWrongFooted, stateOf } from "../combat/awareness-rules.mjs";
import {
  AWARENESS_FLAG, AWARENESS_PATH, awarenessOf, baselineFor, docOf, isCreatureToken, recordsOn
} from "../helpers/awareness.mjs";

const SOCKET = `system.${SW.SYSTEM_ID}`;
const L = key => game.i18n.localize(key);

/** The operations that give a Hidden record the subject's own place when none is handed in. */
const PLACED_OPS = Object.freeze(["set", "atLeast", "hide"]);

/** How many settled keys this client remembers. */
const SETTLED_MAX = 400;

/* -------------------------------------------- */
/*  Who writes                                   */
/* -------------------------------------------- */

/** Is this client the one writer (the active GM's)? */
export function isAwarenessWriter() {
  return game.user?.isActiveGM === true;
}

/** Is a writer connected at all? With none, awareness does not change (ruling 552). */
export function hasAwarenessWriter() {
  return !!game.users?.activeGM;
}

/** The notice a Maneuver gives when no GM is connected. */
export function sayNoWriter() {
  ui.notifications.warn(L("STARWROUGHT.Awareness.noGm"));
}

/* -------------------------------------------- */
/*  The queue                                    */
/* -------------------------------------------- */

/** One chain of writes for each scene, so every request sees the one before it. */
const chains = new Map();

function queued(sceneId, task) {
  const last = chains.get(sceneId) ?? Promise.resolve();
  const run = last.catch(() => null).then(task);
  chains.set(sceneId, run);
  return run.finally(() => { if (chains.get(sceneId) === run) chains.delete(sceneId); });
}

/** The keys settled on this client, oldest first. */
const settled = new Map();

function remember(key) {
  settled.set(key, true);
  while (settled.size > SETTLED_MAX) settled.delete(settled.keys().next().value);
}

/** Has a request with this key been settled on this client? */
export function awarenessSettled(key) {
  return !!key && settled.has(String(key));
}

/* -------------------------------------------- */
/*  Operations                                   */
/* -------------------------------------------- */

/**
 * One operation, tidy, or null: `{ subject, observer, op, state?, steps?, at? }`, the two tokens
 * by id. Nothing in a request is trusted to be well formed.
 */
function readOperation(raw) {
  if (!raw || (typeof raw !== "object")) return null;
  const subject = String(raw.subject ?? "");
  const observer = String(raw.observer ?? "");
  const op = String(raw.op ?? "");
  if (!subject || !observer || (subject === observer) || !AWARENESS_OPS.includes(op)) return null;
  const out = { subject, observer, op };
  if ((op === "set") || (op === "atLeast")) {
    if (!isState(raw.state)) return null;
    out.state = stateOf(raw.state);
  }
  if (op === "step") out.steps = Math.max(0, Math.floor(Number(raw.steps) || 0));
  if (op === "restore") {
    // A die thrown again (documents/awareness-settle.mjs): the record as it was, put back only
    // while the state is still the one named. `record` is read by the rules, null for none.
    if (!isState(raw.expect)) return null;
    out.expect = stateOf(raw.expect);
    out.record = (raw.record && (typeof raw.record === "object")) ? { state: raw.record.state, at: raw.record.at ?? null } : null;
  }
  const at = placeOf(raw.at);
  if (at) out.at = at;
  return out;
}

/** The Scene behind a scene, a scene's id, or a token. */
function sceneOf(thing) {
  if (!thing) return null;
  if (thing.documentName === "Scene") return thing;
  if (typeof thing === "string") return game.scenes?.get(thing) ?? null;
  return docOf(thing)?.parent ?? null;
}

/**
 * Apply operations to a scene's tokens, ON THE WRITER'S CLIENT. Each is worked out against the
 * record as it stands when this request's turn comes; a subject's records are written in one
 * update for the token, the whole request in one call for the scene.
 * @param {Scene|string|TokenDocument} sceneThing
 * @param {object[]} operations   `{ subject, observer, op, state?, steps?, at? }`, tokens by id.
 * @param {{key?: string|null}} [options]  A key that is not applied twice on this client.
 * @returns {Promise<{changes: object[], repeated: boolean, refused?: string}>}
 *          `changes`: `{ subject, observer, from, to, at, was }` for every record that changed
 *          (`was`: the record as it was stored before, or null).
 */
export async function applyAwareness(sceneThing, operations, { key = null } = {}) {
  const scene = sceneOf(sceneThing);
  if (!scene) return { changes: [], repeated: false, refused: "noScene" };
  if (!isAwarenessWriter()) return { changes: [], repeated: false, refused: "notWriter" };
  return queued(scene.id, () => write(scene, operations, key ? String(key) : null));
}

async function write(scene, operations, key) {
  if (key && settled.has(key)) return { changes: [], repeated: true };
  const work = new Map();
  const changes = [];
  for (const raw of (Array.isArray(operations) ? operations : [])) {
    const op = readOperation(raw);
    if (!op) continue;
    const subject = scene.tokens.get(op.subject);
    const observer = scene.tokens.get(op.observer);
    if (!subject || !observer || !isCreatureToken(subject) || !isCreatureToken(observer)) continue;
    let entry = work.get(subject.id);
    if (!entry) {
      entry = { doc: subject, records: { ...recordsOn(subject) }, touched: new Set(), baseline: baselineFor(subject) };
      work.set(subject.id, entry);
    }
    const operation = { ...op };
    // A record that becomes Hidden keeps where the subject was: here, unless the asker knew better.
    if (!operation.at && PLACED_OPS.includes(op.op)) {
      operation.at = { x: subject.x, y: subject.y, elevation: subject.elevation ?? 0 };
    }
    const was = entry.records[observer.id] ?? null;
    const result = nextRecord(was, entry.baseline, operation);
    if (!result.changed) continue;
    if (result.record) entry.records[observer.id] = result.record;
    else delete entry.records[observer.id];
    entry.touched.add(observer.id);
    // `was`: the record as stored before this change (null for none), for a die thrown again.
    changes.push({
      subject: subject.id, observer: observer.id, from: result.from, to: result.to, at: result.record?.at ?? null,
      was: was ? { state: was.state, at: was.at ?? null } : null
    });
  }

  const updates = [];
  for (const entry of work.values()) {
    if (!entry.touched.size) continue;
    const update = { _id: entry.doc.id };
    for (const id of entry.touched) {
      if (entry.records[id]) update[`${AWARENESS_PATH}.to.${id}`] = entry.records[id];
      else update[`${AWARENESS_PATH}.to.-=${id}`] = null;
    }
    updates.push(update);
  }
  if (updates.length) await scene.updateEmbeddedDocuments("Token", updates, { swAwareness: true });
  if (key) remember(key);
  return { changes, repeated: false };
}

/**
 * "Wrong-Footed to that creature until your next Opportunity" (a Hide or a Sneak that failed
 * critically; ruling 557), put on and taken off ON THE WRITER'S CLIENT, in the scene's own queue:
 *
 *   flags.starwrought.awareness.wf.<observer token id> = { combat, opened, from }
 *
 * on the SUBJECT's token, beside its records (combat/awareness-rules.mjs, `readWrongFooted`).
 * documents/awareness-settle.mjs is its one caller: it puts an entry on as a roll is settled and
 * takes it off as the subject's next Opportunity begins.
 * @param {Scene|string|TokenDocument} sceneThing
 * @param {object} [what]
 * @param {Array<{subject: string, observer: string, combat: string, opened?: number|null, from?: string|null}>} [what.on]
 * @param {Array<{subject: string, observer: string}>} [what.off]
 * @returns {Promise<number>}  How many tokens were written.
 */
export async function setWrongFooted(sceneThing, { on = [], off = [] } = {}) {
  const scene = sceneOf(sceneThing);
  if (!scene || !isAwarenessWriter()) return 0;
  return queued(scene.id, async () => {
    const updates = new Map();
    const updateFor = id => {
      if (!updates.has(id)) updates.set(id, { _id: id });
      return updates.get(id);
    };
    for (const raw of (Array.isArray(off) ? off : [])) {
      const subject = scene.tokens.get(String(raw?.subject ?? ""));
      const observer = String(raw?.observer ?? "");
      const held = awarenessOf(subject)?.wf;
      if (!subject || !observer || !held || !Object.hasOwn(held, observer)) continue;
      updateFor(subject.id)[`${AWARENESS_PATH}.wf.-=${observer}`] = null;
    }
    for (const raw of (Array.isArray(on) ? on : [])) {
      const subject = scene.tokens.get(String(raw?.subject ?? ""));
      const observer = scene.tokens.get(String(raw?.observer ?? ""));
      const entry = readWrongFooted(raw);
      if (!subject || !observer || (subject === observer) || !entry || !isCreatureToken(subject) || !isCreatureToken(observer)) continue;
      const update = updateFor(subject.id);
      delete update[`${AWARENESS_PATH}.wf.-=${observer.id}`];
      update[`${AWARENESS_PATH}.wf.${observer.id}`] = entry;
    }
    const list = [...updates.values()].filter(update => Object.keys(update).length > 1);
    if (list.length) await scene.updateEmbeddedDocuments("Token", list, { swAwareness: true });
    return list.length;
  });
}

/**
 * A GM's own change, from any GM's client: applied here when this client is the writer, else
 * handed to the writer. A player's client is refused (see the header).
 *
 * `say` (the review of 0.48.0): what the GM's card of this change says, `{ title, notes,
 * actorUuid, from }`. Where this client is the writer the caller has the changes and posts the
 * card itself; where it is not, it gets none back (`{ sent: true }`), so the WRITER posts the
 * card, from what it changed. Through the first cut an attack resolved on a second GM's client
 * changed the records and told nobody.
 * @returns {Promise<{changes?: object[], sent?: boolean}|null>}  Null when nothing could be asked.
 */
export async function requestAwareness(sceneThing, operations, { key = null, say = null } = {}) {
  const scene = sceneOf(sceneThing);
  if (!scene || !game.user.isGM) return null;
  if (isAwarenessWriter()) return applyAwareness(scene, operations, { key });
  const gm = game.users.activeGM;
  if (!gm) {
    sayNoWriter();
    return null;
  }
  game.socket.emit(SOCKET, {
    type: "awareness:apply", to: gm.id, sceneId: scene.id, operations, key,
    ...((say && (typeof say === "object")) ? { say } : {})
  }, { recipients: [gm.id] });
  return { sent: true };
}

/** Post the GM's card of a change another GM's client asked for (`requestAwareness`, `say`). */
async function sayApplied(sceneId, say, result) {
  if (!say || (typeof say !== "object") || result?.repeated) return;
  const scene = sceneOf(sceneId);
  if (!scene) return;
  const notes = (Array.isArray(say.notes) ? say.notes : []).map(note => String(note ?? "")).filter(Boolean);
  let actor = null;
  try { actor = say.actorUuid ? fromUuidSync(String(say.actorUuid)) : null; } catch { actor = null; }
  // Loaded when needed: the card's module is no part of what this one must import to write.
  const { postAwarenessCard } = await import("./cards/awareness.mjs");
  await postAwarenessCard({
    scene, title: String(say.title ?? ""), changes: result?.changes ?? [], notes,
    actor: (actor?.documentName === "Actor") ? actor : null,
    flags: { from: say.from ? String(say.from) : null }
  });
}

/**
 * Every record on a scene goes, so every creature is back to what its own statuses say (a GM's
 * tool: "Everyone Observed"). The statuses themselves are not touched.
 * @returns {Promise<number|null>}  How many tokens were cleared, or null when it was only asked.
 */
export async function clearSceneAwareness(sceneThing) {
  const scene = sceneOf(sceneThing);
  if (!scene || !game.user.isGM) return null;
  if (!isAwarenessWriter()) {
    const gm = game.users.activeGM;
    if (!gm) {
      sayNoWriter();
      return null;
    }
    game.socket.emit(SOCKET, { type: "awareness:clear", to: gm.id, sceneId: scene.id }, { recipients: [gm.id] });
    return null;
  }
  return queued(scene.id, async () => {
    const updates = scene.tokens
      .filter(t => awarenessOf(t))
      .map(t => ({ _id: t.id, [`flags.${SW.SYSTEM_ID}.-=${AWARENESS_FLAG}`]: null }));
    if (updates.length) await scene.updateEmbeddedDocuments("Token", updates, { swAwareness: true });
    return updates.length;
  });
}

/* -------------------------------------------- */
/*  The socket                                   */
/* -------------------------------------------- */

/** What else the writer serves, by message type (`addAwarenessHandler`). */
const handlers = new Map();

/**
 * Add a request the writer serves: `(message, sender) -> Promise`, `sender` the User the server
 * says sent it. For a module that settles what a Maneuver changes (./awareness-settle.mjs), which
 * imports this one; so this one imports none of them.
 * @param {string} type  An `awareness:*` message type.
 * @param {Function} handler
 */
export function addAwarenessHandler(type, handler) {
  if ((typeof type === "string") && type.startsWith("awareness:") && (typeof handler === "function")) handlers.set(type, handler);
}

/**
 * The awareness half of the system socket: starwrought.mjs routes every `awareness:*` message
 * here. Served on the writer's client alone, the asker read from the server's stamp.
 * @param {object} message
 * @param {string} [senderId]  The emitting user's id, supplied by the server.
 */
export async function onAwarenessSocket(message, senderId) {
  if (!message || (typeof message !== "object") || (message.to !== game.user.id)) return;
  const sender = ((typeof senderId === "string") && game.users.get(senderId)) || null;
  if (!sender || !isAwarenessWriter()) return;
  try {
    switch (message.type) {
      // A GM's hand, from a GM's client that is not the writer.
      case "awareness:apply": {
        if (!sender.isGM) return;
        const result = await applyAwareness(String(message.sceneId ?? ""), message.operations, { key: message.key ?? null });
        await sayApplied(String(message.sceneId ?? ""), message.say, result);
        return;
      }
      case "awareness:clear":
        if (!sender.isGM) return;
        await clearSceneAwareness(String(message.sceneId ?? ""));
        return;
      default: {
        // What a player's Maneuver asks to have SETTLED (a Point Out; ./awareness-settle.mjs):
        // never a raw operation. The handler checks for itself who may ask.
        const handler = handlers.get(String(message.type ?? ""));
        if (handler) await handler(message, sender);
        return;
      }
    }
  } catch (err) {
    console.error(`STARWROUGHT | ${message.type} could not be served`, err);
  }
}

/* -------------------------------------------- */
/*  Housekeeping                                 */
/* -------------------------------------------- */

/**
 * A token that leaves its scene takes with it what it knew: the records that name it as their
 * observer, on every other token there, go. On the writer's client.
 */
async function onDeleteToken(doc) {
  if (!isAwarenessWriter()) return;
  const scene = doc?.parent ?? null;
  if (!scene?.tokens) return;
  const id = doc.id;
  await queued(scene.id, async () => {
    const updates = [];
    for (const token of scene.tokens) {
      const flag = awarenessOf(token);
      if (!flag) continue;
      const update = { _id: token.id };
      let any = false;
      for (const part of ["to", "wf"]) {
        if (flag[part] && Object.hasOwn(flag[part], id)) {
          update[`${AWARENESS_PATH}.${part}.-=${id}`] = null;
          any = true;
        }
      }
      if (any) updates.push(update);
    }
    if (updates.length) await scene.updateEmbeddedDocuments("Token", updates, { swAwareness: true });
  }).catch(err => console.error("STARWROUGHT | a deleted token's awareness records could not be cleared", err));
}

/** A token made from another (a paste, a prototype saved from a placed token) starts with no records. */
function onPreCreateToken(doc) {
  if (!doc?.flags?.[SW.SYSTEM_ID]?.[AWARENESS_FLAG]) return;
  doc.updateSource({ [`flags.${SW.SYSTEM_ID}.-=${AWARENESS_FLAG}`]: null });
}

/** Register the writer's housekeeping. Called once, at init. */
export function registerAwarenessRecords() {
  Hooks.on("deleteToken", onDeleteToken);
  Hooks.on("preCreateToken", onPreCreateToken);
}
