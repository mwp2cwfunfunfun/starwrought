/**
 * The parts of a Maneuver (0.52.0; rulings 596 to 607): what a `SUBORDINATE` line may name beside
 * another Maneuver, the record a row with such parts leaves when it is used, and the pure reading
 * of that record which the Strike (module/documents/actor/attack.mjs), the charge
 * (module/documents/movement.mjs) and the ruler (module/canvas/ruler.mjs) share.
 *
 * Mike, 2026-12-03: "other maneuvers in the future will have subordinate maneuvers.. for example,
 * maybe a future maneuver says "step, then strike, then step again". I don't want to hard-code all
 * of those". And 2026-12-06, when the Callings needed it (Sudden Charge: "Move twice, then Quick
 * Strike"): "Build the word first."
 *
 *   [EFFECT SUBORDINATE: Move]
 *   [EFFECT SUBORDINATE: Move]
 *   [EFFECT SUBORDINATE: Quick Strike]            Sudden Charge ❷
 *
 * FIVE ACTS a line may name, read before any Maneuver's name (`ACTS`, `readAct`): `Quick Strike`,
 * `Focused Strike`, `Move`, `Step`, and since 0.53.0 `Interact`. They are the system's own acts,
 * each made by its usual door (the weapon's Strike, a drag of the token, a draw or a stow on the
 * Equipment tab), and as a part each costs nothing: the row's printed cost is the only one paid
 * (the Subordinate Maneuver rule, ruling 245). SEVERAL LINES ON ONE ROW ARE ITS PARTS, IN THE
 * ORDER WRITTEN (ruling 597).
 *
 * `Interact` (0.53.0; Quick Draw: "draw or stow an item ... in each hand" as a free Reaction):
 * while a row's pending part is an Interact, the creature's next draw or stow is that part, free
 * and with no request to the GM (documents/actor/carrying.mjs, `setCarryState`). Through 0.52.1 a
 * draw always cost an action and, outside the Opportunity, waited for the GM, so a row that said
 * "draw as a free Reaction" could only post its card.
 *
 * ONE RECORD, ON THE USER'S OWN ACTOR, `flags.starwrought.parts` (an unlinked token is its own
 * actor, as for a selected movement):
 *
 *   { nonce,                 // names this use
 *     name, itemUuid,        // the row, for the cards and for "click it again to go on"
 *     tokenId,               // the user's token, whose drags the Move and Step parts are
 *     combat, round, during, // the encounter, the round and the combatant whose Opportunity was
 *                            // running when the row was used (a Reaction row's is somebody else's)
 *     parts: [{ act, strike, slug, name, state }] }
 *
 * `act` is "strike", "move", "step", "interact" or "maneuver"; `strike` the kind of a Strike part ("quick",
 * or "deliberate", which a reader sees as Focused); `state` is "pending", "done" or "skipped".
 *
 * It is LIVE only while that Combat, that round and that Opportunity are current, the same test a
 * Move made as part of a Maneuver uses (./maneuver-move.mjs, `recordLive`), so what is left of a
 * row's parts is lost when the Opportunity it was used in ends (ruling 601). The record is taken
 * off its holder by the same sweep (./effects-state.mjs, `endManeuverMoves`).
 *
 * FORWARD ONLY (ruling 598): an act is the FIRST pending part of its kind, and every pending part
 * before it is skipped. So a part may be passed over by doing a later one, and never gone back to:
 * "step, then strike, then step again" cannot be made as two Steps and a Strike.
 *
 * A PART IS USED UP WHEN IT IS MADE (ruling 600), with one way back: a Strike part whose Blow is
 * cancelled before any die is thrown is pending again (`withPartBack`), as an ordinary Strike gets
 * its actions back. ONE WRITER AT A TIME on a client (documents/parts.mjs, `writeParts`): every
 * mark is read-then-write of the whole list, so two in flight would lose one.
 *
 * KEEP THIS MODULE FREE OF FOUNDRY GLOBALS: assets/test_rules.mjs drives it from Node, and the
 * `subordinate` kind (which the build imports) reads `readAct` from it. It imports nothing.
 */

/** The flag on the user's own actor that holds the record. */
export const PARTS_FLAG = "parts";

/** The states of a part. */
export const PART_STATES = Object.freeze(["pending", "done", "skipped"]);

/**
 * The acts a `SUBORDINATE` line may name, by the slug of the words written. A Strike's kind is the
 * key of `SW.STRIKE_KINDS`: "deliberate" is the two-action Strike a reader sees as Focused (0.50.0).
 */
export const ACTS = Object.freeze({
  "quick-strike": Object.freeze({ slug: "quick-strike", name: "Quick Strike", act: "strike", strike: "quick" }),
  "focused-strike": Object.freeze({ slug: "focused-strike", name: "Focused Strike", act: "strike", strike: "deliberate" }),
  move: Object.freeze({ slug: "move", name: "Move", act: "move", strike: null }),
  step: Object.freeze({ slug: "step", name: "Step", act: "step", strike: null }),
  interact: Object.freeze({ slug: "interact", name: "Interact", act: "interact", strike: null })
});

/**
 * The acts a part may be, beside a Maneuver. THE ONE LIST (0.53.0): the engine keeps a `use`
 * hook's `act` only when it is one of these (rules/engine.mjs, `ruleUses`), and through the first
 * cut of 0.53.0 the engine had a list of its own that lacked "interact", so Quick Draw's two parts
 * were performed as the Interact Maneuver and its draws were charged. A new act joins here alone.
 */
export const PART_ACTS = Object.freeze(["strike", "move", "step", "interact"]);

/** The two lines a Strike part may be written as, for a refusal to show. */
const STRIKE_LINES = "`SUBORDINATE: Quick Strike` or `SUBORDINATE: Focused Strike`";

/** Lower case, cost glyphs out, one space between words. */
function words(written) {
  return String(written ?? "").replace(/[⓿❶-❻↺]/g, " ").trim().toLowerCase().replace(/[\s_-]+/g, " ").trim();
}

/**
 * What a `SUBORDINATE` line's descriptor is, when it is one of the system's own acts: the act, a
 * refusal that says what to write, or null for anything else (a Maneuver's name, which the kind
 * then reads with its resolver).
 * @param {string} written
 * @returns {{slug: string, name: string, act: string, strike: string|null}|{refuse: string}|null}
 */
export function readAct(written) {
  const text = words(written);
  if (!text) return null;
  const slug = text.replace(/ /g, "-");
  if (Object.hasOwn(ACTS, slug)) return ACTS[slug];
  // The two-action Strike is Focused to a reader; the code's own word is not a word of the cell.
  if (text === "deliberate strike") {
    return { refuse: "the two-action Strike is the Focused Strike: write `SUBORDINATE: Focused Strike`" };
  }
  if ((text === "strike") || (text === "a strike") || (text === "strikes")) {
    return { refuse: `"${String(written).trim()}" names no kind of Strike, and the row's one cost must not buy a Strike that costs more than the row does: write ${STRIKE_LINES}` };
  }
  if (text === "committed strike") {
    return { refuse: `a Committed Strike is Prepared, and is not performed as part of another Maneuver yet: write ${STRIKE_LINES}` };
  }
  // Drawing and stowing are the Interact (0.53.0): the act is named, never what it does.
  if (/^(?:a |an )?(?:draw|stow|draw or stow|stow or draw|draw and stow)(?: an? (?:item|weapon|shield))?$/.test(text)) {
    return { refuse: `"${String(written).trim()}" is an Interact: write \`SUBORDINATE: Interact\`, on a line of its own for each item drawn or stowed` };
  }
  // A count beside the act: one part to a line.
  const counted = text.match(/^(?:(\d+|two|three|four|twice|thrice)\s+)?(moves?|steps?|interacts?|quick strikes?|focused strikes?)(?:\s+(twice|thrice|(?:two|three|four|\d+) times|x\s*\d+|\d+))?$/);
  if (counted && (counted[1] || counted[3] || /s$/.test(counted[2]))) {
    const one = counted[2].replace(/s$/, "");
    const name = ACTS[one.replace(/ /g, "-")]?.name ?? one;
    // The count is not read back: "3 moves" is told one line for each, whatever the number.
    return { refuse: `one part to a line: a row that performs ${name} more than once writes \`SUBORDINATE: ${name}\` on a line of its own for each time` };
  }
  return null;
}

/**
 * A part, from what a `SUBORDINATE` rule performs (`rule.to`, or a `use` hook's `perform`).
 * @param {{slug: string, name?: string, act?: string, strike?: string|null}} perform
 * @returns {{act: string, strike: string|null, slug: string, name: string, state: string}}
 */
export function partFrom(perform) {
  const act = PART_ACTS.includes(perform?.act) ? perform.act : "maneuver";
  return {
    act,
    strike: (act === "strike") ? String(perform?.strike ?? "quick") : null,
    slug: String(perform?.slug ?? ""),
    name: String(perform?.name ?? perform?.slug ?? ""),
    state: "pending"
  };
}

/** Is this list of parts one today's single road performs: exactly one part, and it a Maneuver? */
export function isLoneManeuver(parts) {
  return Array.isArray(parts) && (parts.length === 1) && (parts[0]?.act === "maneuver");
}

/**
 * The record a use writes. Every key is written every time: a flag update merges, so a key left
 * out would keep the last use's value. (The list of parts is replaced whole, as any array is.)
 * @param {object} spec
 * @returns {object}
 */
export function partsRecord({ nonce = "", name = "", itemUuid = "", tokenId = null, combat = null, round = 0, during = null, parts = [] } = {}) {
  return {
    nonce: String(nonce ?? ""),
    name: String(name ?? ""),
    itemUuid: String(itemUuid ?? ""),
    tokenId: tokenId ?? null,
    combat: combat ?? null,
    round: Number(round) || 0,
    during: during ?? null,
    parts: (Array.isArray(parts) ? parts : []).map(p => ({ ...partFrom(p), state: PART_STATES.includes(p?.state) ? p.state : "pending" }))
  };
}

/** The parts of a record, as a list whatever was stored. */
function partsOf(record) {
  return Array.isArray(record?.parts) ? record.parts : [];
}

/** The index of the first pending part, or -1. */
export function pendingIndex(record) {
  return partsOf(record).findIndex(p => p?.state === "pending");
}

/**
 * Is the record live: made in this Combat, this round, during the Opportunity now running, with a
 * part still to make? The first three are `recordLive`'s test (./maneuver-move.mjs), written out
 * here so this module imports nothing.
 * @param {object|null} record
 * @param {{combat: string|null, round: number, combatant: string|null}|null} encounter
 * @returns {boolean}
 */
export function partsLive(record, encounter) {
  if (!record || !record.nonce || !record.combat || !record.during) return false;
  if (!encounter?.combat || !encounter.combatant) return false;
  if ((record.combat !== encounter.combat) || (record.round !== (encounter.round ?? 0)) || (record.during !== encounter.combatant)) return false;
  return pendingIndex(record) >= 0;
}

/** The first pending part that passes the test, at or after the first pending one. Forward only. */
function findPart(record, test) {
  const parts = partsOf(record);
  for (let index = 0; index < parts.length; index++) {
    const part = parts[index];
    if ((part?.state === "pending") && test(part)) return { index, part };
  }
  return null;
}

/**
 * The part a drag of this token would be: the first pending Move or Step part of a live record
 * made for this token. Null with none.
 *
 * `run` is how many parts ONE drag may make: the Move parts that follow one another from there
 * ("Move twice" is one drag of two Moves' length, or two drags), and always 1 for a Step, which is
 * a Step and no longer (ruling 603: a longer drag is an ordinary one, `stepYields`).
 * @param {object|null} record
 * @param {{tokenId: string, encounter: object|null}} facts
 * @returns {{index: number, part: object, run: number}|null}
 */
export function movementPart(record, { tokenId = null, encounter = null } = {}) {
  if (!tokenId || !partsLive(record, encounter)) return null;
  if (record.tokenId && (record.tokenId !== tokenId)) return null;
  const at = findPart(record, p => (p.act === "move") || (p.act === "step"));
  if (!at) return null;
  let run = 1;
  if (at.part.act === "move") {
    const parts = partsOf(record);
    while ((parts[at.index + run]?.state === "pending") && (parts[at.index + run].act === "move")) run++;
  }
  return { ...at, run };
}

/**
 * The part a Strike of this kind would be: the first pending Strike part of that kind of a live
 * record. Null with none, and for a Strike of another kind (a Focused Strike is never a Quick
 * Strike's part).
 * @param {object|null} record
 * @param {{strike: string, encounter: object|null}} facts
 * @returns {{index: number, part: object}|null}
 */
export function strikePart(record, { strike = "", encounter = null } = {}) {
  if (!strike || !partsLive(record, encounter)) return null;
  return findPart(record, p => (p.act === "strike") && (p.strike === strike));
}

/**
 * The part a draw or a stow would be (0.53.0): the first pending Interact part of a live record.
 * Null with none. Forward only, as every part: an Interact made first passes over the parts
 * before it.
 * @param {object|null} record
 * @param {{encounter: object|null}} facts
 * @returns {{index: number, part: object}|null}
 */
export function interactPart(record, { encounter = null } = {}) {
  if (!partsLive(record, encounter)) return null;
  return findPart(record, p => p.act === "interact");
}

/**
 * What the system starts next by itself: the first pending part when it is a Strike or a Maneuver
 * (the chooser opens; the Maneuver is used). A Move or a Step waits for its drag and an Interact
 * for its draw or stow, so the answer is null while one is first.
 * @param {object|null} record
 * @returns {{index: number, part: object}|null}
 */
export function startablePart(record) {
  const index = pendingIndex(record);
  if (index < 0) return null;
  const part = partsOf(record)[index];
  return ((part.act === "strike") || (part.act === "maneuver")) ? { index, part } : null;
}

/**
 * The record with one part made: that part is done, and every pending part before it is skipped
 * (FORWARD ONLY, the header). An index that names no pending part changes nothing.
 * @param {object} record
 * @param {number} index
 * @returns {object}  A new record; the one given is not changed.
 */
export function withPartMade(record, index) {
  const parts = partsOf(record);
  if (!Number.isInteger(index) || (parts[index]?.state !== "pending")) return { ...record, parts: parts.map(p => ({ ...p })) };
  return {
    ...record,
    parts: parts.map((p, i) => ({ ...p, state: (i === index) ? "done" : ((i < index) && (p.state === "pending")) ? "skipped" : p.state }))
  };
}

/**
 * The record with `count` parts made, one after another from `index`: a drag of two Moves' length
 * under "Move twice". Each is made as `withPartMade` makes one.
 * @param {object} record
 * @param {number} index
 * @param {number} [count=1]
 * @returns {object}
 */
export function withPartsMade(record, index, count = 1) {
  let out = withPartMade(record, index);
  for (let i = 1; i < Math.max(1, Math.floor(Number(count) || 1)); i++) out = withPartMade(out, index + i);
  return out;
}

/**
 * The record with one part GIVEN BACK (the review of 0.52.0; ruling 600): a part that was made
 * and is pending again. One case: a Strike part whose Blow was cancelled before any die was thrown
 * (the GM's Cancel, or a second declaration that replaced it), where an ordinary Strike gets its
 * actions back (combat/attack-coordinator.mjs, `#refundStrike`). Only a part that is done comes
 * back; a part that was passed over stays passed over, and any other index changes nothing.
 * @param {object} record
 * @param {number} index
 * @returns {object}  A new record; the one given is not changed.
 */
export function withPartBack(record, index) {
  const parts = partsOf(record);
  const back = Number.isInteger(index) && (parts[index]?.state === "done");
  return { ...record, parts: parts.map((p, i) => ({ ...p, state: (back && (i === index)) ? "pending" : p.state })) };
}

/**
 * Does a Step part give way to this drag (the review of 0.52.0; ruling 603)? To a movement that
 * was SELECTED (a Rush, a Leap, a Squeeze, a Sneak: the mover said what the drag is), and to a
 * drag that is no Step (longer than one, or across Difficult terrain, or a Prone mover's Crawl).
 * Such a drag is an ordinary one, read and paid as if the row had not been used, and the Step
 * stays to be made. Through the first cut it was refused, and since nothing gives a row's parts
 * up, a mover with a Step still to make could make no other movement until the Opportunity ended.
 * A Move part never gives way: it is a Move however short, and one drag may make several.
 * @param {{role?: string, part?: {act: string}}|null} held  `maneuverMoveOf`'s answer.
 * @param {object} [drag]
 * @param {boolean} [drag.selected]  A movement is selected for this drag.
 * @param {string} [drag.kind]       What the drag is with nothing selected (`classifyMove`).
 * @returns {boolean}
 */
export function stepYields(held, { selected = false, kind = "" } = {}) {
  if ((held?.role !== "part") || (held.part?.act !== "step")) return false;
  if (selected) return true;
  return !!kind && (kind !== "step") && (kind !== "none");
}

/** The parts still to make, in order. */
export function pendingParts(record) {
  return partsOf(record).filter(p => p?.state === "pending");
}

/** The names of a list of parts, joined: "Move, Move, Quick Strike". */
export function partNames(parts) {
  return (Array.isArray(parts) ? parts : []).map(p => String(p?.name ?? "")).filter(Boolean).join(", ");
}

/**
 * A drag read as a part of a Maneuver: `classifyMove`'s answer with the part's kind held and the
 * part's one Move or Step counted as paid. `charge` is what the mover still pays; `parts` how many
 * parts the drag makes (1, or 0 when the drag is not the part's after all).
 *
 * A MOVE PART is a Move however short (so it can provoke an Intercept), as a Move made as part of
 * Move Together is; a Prone mover's Crawl stays a Crawl. One drag makes as many Move parts as it
 * is Moves long, up to the Move parts that follow one another (`held.run`): "Move twice" is one
 * drag of two Moves' length, or two drags. A Move's worth beyond them is charged, and the
 * one-Maneuver cap refuses it as it does any drag (./move-kinds.mjs, `moveCapped`, reads `parts`).
 * A STEP PART IS A STEP (ruling 603): a drag that is anything else is not this part. It is an
 * ordinary drag, paid as what it is, and the part stays to be made (`passed: "step"`, for the
 * ruler and the move's card to say so; `stepYields`, which the callers ask first).
 * @param {{kind: string, actions: number, moves: number}} move
 * @param {{part: {act: string}, run?: number}} held
 * @param {object} [options]
 * @param {Record<string, string|null>|null} [options.cannot]  The kinds the mover cannot make.
 * @returns {{kind: string, actions: number, moves: number, forced: boolean, prepaid: number, charge: number, parts: number, passed?: string}}
 */
export function asPartMove(move, held, { cannot = null } = {}) {
  const base = { kind: move?.kind ?? "move", actions: Number(move?.actions) || 0, moves: Number(move?.moves) || 0 };
  // A drag that is refused (a Condition forbids it) is refused as the part too.
  if (base.kind === "none") return { ...move, forced: false, prepaid: 0, charge: 0, parts: 0 };
  if (held?.part?.act === "step") {
    if (base.kind !== "step") return { ...base, forced: false, prepaid: 0, charge: base.actions, parts: 0, passed: "step" };
    const paid = Math.min(1, base.actions);
    return { ...base, forced: false, prepaid: paid, charge: Math.max(0, base.actions - paid), parts: paid ? 1 : 0 };
  }
  // A short drag would be forced into a Move: one the mover's Condition forbids is refused.
  const noMove = (cannot && (typeof cannot === "object") && cannot.move) ? String(cannot.move) : null;
  if (noMove && (base.kind === "step")) {
    return { kind: "none", actions: 0, moves: 0, refused: noMove, wanted: "move", forced: false, prepaid: 0, charge: 0, parts: 0 };
  }
  let out = base;
  let forced = false;
  if ((base.kind !== "crawl") && (base.kind !== "move")) {
    const moves = Math.max(1, base.moves);
    out = { kind: "move", actions: moves, moves };
    forced = true;
  }
  const run = Math.max(1, Math.floor(Number(held?.run) || 1));
  const prepaid = Math.min(run, out.actions);
  return { ...out, forced, prepaid, charge: Math.max(0, out.actions - prepaid), parts: prepaid };
}
