/**
 * The Combat Prompt: where a defender's decisions are made (0.5.0 attack-flow brief, "The three
 * surfaces"). One small, non-modal window per client, bottom-right by default, never blocking
 * Foundry. It lists every outstanding action the current user has across every live attack
 * workflow, re-renders in place as the state moves, and closes itself a few seconds after the
 * user has nothing left to do. The attack card in chat reopens it.
 *
 * Modes, one section per task:
 *  - defend: the Defense (the two the Threat permits: Evade or Guard for a Blow, a spell's pair;
 *    PHB v4.21, The Four Threats), the answers legal on it once one is chosen (nothing, a Reaction,
 *    a Posture ⓿↺; PHB v4.21, Answering an Attack; a basic Defense alone against a Reaction
 *    Strike), a Zone when a Posture is picked, a Threshold preview for a player-controlled
 *    defender, and Commit. NOTHING IS PRE-SELECTED (0.12.0, ruling 159): no Defense is ever chosen
 *    by the system, so Commit waits until the defender picks one.
 *  - gm: the same for an adversary target, which is the GM's to declare.
 *  - absent (0.12.0): the same for a player's character whose player has not answered, listed for
 *    the GM last, under its own heading, so an absent player is answered for explicitly.
 *  - locked: this defender has committed; "{n} of {total} defenders ready" and who is awaited.
 *  - rollAttack / rollDefense: one button, AttackCoordinator.rollFor.
 *  - choose: a generic option list for later follow-ups (built, not yet wired).
 *  - stale: a submit the coordinator rejected as stale shows "That attack has moved on" and the
 *    task refreshes from the live state.
 *
 * Under the tasks, for whoever may control an attack (the GM; the coordinator with no GM
 * connected), **Attacks in progress** (0.23.0, ruling 237): every unfinished attack in one line
 * each, who at whom and where it stands, with Cancel. It is the GM's way out of an attack that is
 * stuck where the GM has no task of their own (a player who never rolled, a defender whose token
 * is gone). The list never opens the window; it keeps an open one open while an attack is
 * unfinished, so a stuck attack stays in sight with its Cancel beside it.
 *
 * Every choice travels as semantics only (defense, reaction, posture) and the coordinator computes
 * the Thresholds and revalidates against legalAnswers; nothing here is trusted by anyone else.
 * No requestAnimationFrame anywhere: a background tab gets no frames, so rendering happens on
 * state events and the only timer is the auto-close.
 */

import * as SW from "../config.mjs";
import { AttackCoordinator } from "../combat/attack-coordinator.mjs";
import { AttackWorkflow } from "../combat/attack-workflow.mjs";
import { mayControl, statusLine } from "../combat/attack-card.mjs";
import { legalAnswers, describeAnswer, postureNeedsZone, refusedDefense, unusableReason, answerPrice } from "../helpers/answers.mjs";
import { describe, meleeAnswers } from "../combat/attack-source.mjs";
import { threatContext } from "../rules/scene.mjs";
// 0.47.0: a pairing's cover, in words, as a bonus on the numbers shown, and as the GM's control.
import { coverWords, coverBonusFor, coverControls, gradeName } from "../helpers/cover.mjs";
import { coverMayApply } from "../combat/cover-rules.mjs";
// 0.48.0: a creature this viewer does not know of is not named (documents/cards/unseen.mjs).
import { shownName } from "../documents/cards/unseen.mjs";
import { VIEW_HOOK } from "../helpers/awareness.mjs";

const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;

/** The window closes this long after the user has nothing outstanding (brief: "a few seconds"). */
const AUTO_CLOSE_MS = 4000;
/** A stale notice stays on its task this long; the task itself refreshes from the live state at once. */
const STALE_NOTICE_MS = 8000;
const TEMPLATE = "systems/starwrought/templates/apps/combat-prompt.hbs";
const ENDED = new Set(["complete", "cancelled"]);
/** outstandingFor kinds, mapped onto the prompt's modes. */
const MODES = Object.freeze({
  defend: "defend", gmDefend: "gm", gm: "gm", gmDefendAbsent: "absent", absent: "absent",
  rollAttack: "rollAttack", rollDefense: "rollDefense", choose: "choose"
});

/* -------------------------------------------- */

/** The Actor behind a uuid, whether the uuid names an Actor or a Token (as chat.mjs reads them). */
function actorFrom(uuid) {
  if (!uuid) return null;
  let doc = null;
  try { doc = fromUuidSync(uuid); } catch { doc = null; }
  if (!doc) return null;
  return (doc.documentName === "Actor") ? doc : (doc.actor ?? null);
}

/** Escape text for HTML, then set the action glyphs in the spend-glyph class the cards use. */
function glyphed(text) {
  const safe = foundry.utils.escapeHTML(String(text ?? ""));
  return safe.replace(/[⓿❶❷❸❹❺❻↺]+/g, m => `<span class="sw-spend-glyph">${m}</span>`);
}

/** HTML prose to a one-line tooltip. */
function plainText(html, max = 240) {
  const text = String(html ?? "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

/** One key per task: workflow, kind and target. Workflow ids are random ids, so "|" is safe. */
function taskKey(workflowId, kind, targetId) {
  return `${workflowId}|${kind}|${targetId ?? ""}`;
}

/* -------------------------------------------- */

export class SwCombatPrompt extends HandlebarsApplicationMixin(ApplicationV2) {
  /** @inheritdoc */
  static DEFAULT_OPTIONS = {
    id: "sw-combat-prompt",
    classes: ["starwrought", "sw-combat-prompt"],
    position: { width: 360, height: "auto" },
    window: {
      title: "STARWROUGHT.Prompt.title",
      icon: "fa-solid fa-shield-halved",
      resizable: false,
      minimizable: true
    },
    actions: {
      commit: SwCombatPrompt.#onCommit,
      roll: SwCombatPrompt.#onRoll,
      choose: SwCombatPrompt.#onChoose,
      cancelAttack: SwCombatPrompt.#onCancelAttack,
      setCover: SwCombatPrompt.#onSetCover
    }
  };

  /** @inheritdoc */
  static PARTS = {
    body: { template: TEMPLATE, scrollable: [""] }
  };

  /* -------------------------------------------- */
  /*  Singleton and registration                  */
  /* -------------------------------------------- */

  static #instance = null;

  /** The one prompt window of this client, created on first use. */
  static get instance() {
    SwCombatPrompt.#instance ??= new SwCombatPrompt();
    return SwCombatPrompt.#instance;
  }

  static #registered = false;

  /**
   * Listen for the attack events the coordinator broadcasts, once. Importing this module registers
   * the listener; calling this again from init is harmless.
   */
  static register() {
    if (SwCombatPrompt.#registered) return;
    SwCombatPrompt.#registered = true;
    Hooks.on("starwrought.attack", event => SwCombatPrompt.#onAttackEvent(event));
    // A Defense may become unusable, or usable again, while the window is open (0.38.0; a
    // Condition's `CANNOT` line): redraw when a Condition comes to an Actor or goes, so a
    // disabled option never outlives its Condition (Escape frees the defender and Evade is
    // back). Through 0.37.0 the window was drawn on attack events alone.
    for (const hook of ["createActiveEffect", "updateActiveEffect", "deleteActiveEffect"]) {
      Hooks.on(hook, effect => SwCombatPrompt.#onConditionMoved(effect));
    }
    // AWARENESS (0.48.0; ruling 553): the window names an attacker only while this user knows it
    // is there, so it is drawn again when what the user's creatures know has moved.
    Hooks.on(VIEW_HOOK, () => {
      const prompt = SwCombatPrompt.#instance;
      if (!prompt?.rendered) return;
      clearTimeout(SwCombatPrompt.#conditionTimer);
      SwCombatPrompt.#conditionTimer = setTimeout(() => { if (prompt.rendered) prompt.render(); }, 150);
    });
  }

  static #conditionTimer = null;

  /** A Condition moved on some Actor: redraw an open window, once for a burst. A timer, never a frame (the header). */
  static #onConditionMoved(effect) {
    const prompt = SwCombatPrompt.#instance;
    if (!prompt?.rendered || (effect?.parent?.documentName !== "Actor")) return;
    clearTimeout(SwCombatPrompt.#conditionTimer);
    SwCombatPrompt.#conditionTimer = setTimeout(() => { if (prompt.rendered) prompt.render(); }, 150);
  }

  /**
   * Focus the prompt on a workflow, opening it if it is closed (the attack card's "Open prompt").
   * @param {{workflowId?: string}} [options]
   * @returns {Promise<SwCombatPrompt>}
   */
  static async open({ workflowId = null } = {}) {
    return SwCombatPrompt.instance.show({ workflowId });
  }

  /**
   * Hand the prompt a task of its own, for the generic `choose` mode (follow-ups the coordinator
   * does not yet carry) and for driving the window without a live attack. The task needs `kind:
   * "choose"`, a `title`, `options: [{value, label, hint?}]`, and either an `onChoose(value)`
   * callback or an `action` for AttackCoordinator.request with `workflowId`, `targetId` and
   * `revision`. Returns the task key, which `removeTask` takes.
   * @param {object} task
   * @returns {string}
   */
  static pushTask(task) {
    const prompt = SwCombatPrompt.instance;
    const key = task.key ?? taskKey(task.workflowId ?? "local", task.kind ?? "choose", task.targetId ?? foundry.utils.randomID());
    prompt.#local.set(key, { ...task, key, kind: task.kind ?? "choose" });
    prompt.show({ workflowId: task.workflowId ?? null });
    return key;
  }

  /** Withdraw a task given to pushTask. */
  static removeTask(key) {
    const prompt = SwCombatPrompt.instance;
    if (prompt.#local.delete(key) && prompt.rendered) prompt.render();
  }

  /** The task key the prompt uses, so other code can name a task when it must. */
  static taskKey(workflowId, kind, targetId) {
    return taskKey(workflowId, kind, targetId);
  }

  /**
   * Every attack event: a `prompt` is an explicit call to act, so it reopens a window the user
   * closed; a `state`, `complete` or `cancelled` re-renders an open window and opens a closed one
   * only for tasks the user has not dismissed.
   */
  static #onAttackEvent(event = {}) {
    const prompt = SwCombatPrompt.instance;
    const id = event.workflow?.id ?? event.workflowId ?? null;
    if (event.type === "prompt") prompt.#undismiss(id);
    prompt.refresh({ open: event.type === "prompt" });
  }

  /* -------------------------------------------- */
  /*  State                                       */
  /* -------------------------------------------- */

  /** Per-task drafts before Commit: key -> {defense, answer, zone}; answer is "none", "reaction:<key>" or "posture:<talentId>". */
  #drafts = new Map();
  /** What this client committed, so the locked row can say so: "<workflowId>|<targetId>" -> {defense, reaction, posture, revision}. */
  #mine = new Map();
  /** Tasks whose last submit came back stale: key -> the time the notice expires. */
  #stale = new Map();
  /** Tasks with a request in flight. */
  #busy = new Set();
  /** Tasks the user closed the window on; a `prompt` event for the workflow clears them. */
  #dismissed = new Set();
  /** Tasks handed in by pushTask. */
  #local = new Map();
  /** The tasks of the last render, by key, for the button handlers. */
  #tasks = new Map();
  #closeTimer = null;
  #focusWorkflowId = null;
  #refocus = null;
  #placed = false;

  /* -------------------------------------------- */
  /*  Public surface                              */
  /* -------------------------------------------- */

  /**
   * Re-render in place. Closed, the window opens when the user has something to do that they did
   * not dismiss, or anything at all when `open` is set.
   * @param {{open?: boolean}} [options]
   */
  async refresh({ open = false } = {}) {
    if (this.rendered) return this.render();
    const tasks = this.#collectTasks();
    const pending = open ? tasks : tasks.filter(t => !this.#dismissed.has(t.key));
    if (pending.length) return this.render({ force: true });
    return this;
  }

  /**
   * Open or focus the window, scrolling to a workflow's tasks.
   * @param {{workflowId?: string|null}} [options]
   */
  async show({ workflowId = null } = {}) {
    this.#focusWorkflowId = workflowId;
    this.#undismiss(workflowId);
    await this.render({ force: true });
    this.bringToFront?.();
    return this;
  }

  /** Does the user have anything outstanding (a locked wait counts: the reveal is still to come). */
  hasTasks() {
    return this.#collectTasks().length > 0;
  }

  /** @inheritdoc */
  async close(options = {}) {
    this.#clearCloseTimer();
    // Closed by hand with work outstanding: remember, so a mere state change does not reopen it.
    if (!options.swAuto) for (const key of this.#tasks.keys()) this.#dismissed.add(key);
    return super.close(options);
  }

  /* -------------------------------------------- */
  /*  Tasks                                       */
  /* -------------------------------------------- */

  /** The live, unfinished workflows the coordinator knows about. */
  #workflows() {
    let live;
    try { live = AttackCoordinator.live?.() ?? []; }
    catch (err) { console.error("STARWROUGHT | live attack workflows could not be read", err); live = []; }
    if (live instanceof Map) live = [...live.values()];
    else if (!Array.isArray(live)) live = Array.from(live ?? []);
    return live.filter(wf => wf?.id && !ENDED.has(wf.phase));
  }

  /** The outstanding actions of this user on a workflow, as the workflow core lists them. */
  #outstanding(wf) {
    try { return AttackWorkflow.outstandingFor?.(wf, game.user) ?? []; }
    catch (err) { console.error("STARWROUGHT | outstanding actions could not be read", err); return []; }
  }

  /**
   * Did this client commit for the target against the workflow's current revision? True between
   * the coordinator's reply and its state broadcast; once the state moves the committed flag
   * takes over, and a later revision that asks again means the commitment was reset.
   */
  #committedHere(wf, targetId) {
    const mine = this.#mine.get(`${wf.id}|${targetId}`);
    return !!mine && (mine.revision === wf.revision);
  }

  /** Does this target's commitment belong to this user: committed here, or controlled by them. */
  #controls(wf, target) {
    if (this.#mine.has(`${wf.id}|${target.id}`)) return true;
    if (Array.isArray(target.controllerUserIds) && target.controllerUserIds.includes(game.user.id)) return true;
    // Adversaries are the GM's; a GM is also an owner of every character, which is not the same thing.
    return game.user.isGM && (target.isPlayer === false);
  }

  /** Every task to show, in workflow order, and the housekeeping that goes with a fresh look. */
  #collectTasks() {
    const workflows = this.#workflows();
    const liveIds = new Set(workflows.map(wf => wf.id));
    this.#prune(liveIds);

    const tasks = [];
    for (const wf of workflows) {
      this.#dropSpentDrafts(wf);
      const outstanding = this.#outstanding(wf);
      const locked = new Set();
      for (const o of outstanding) {
        const mode = MODES[o.kind] ?? o.kind;
        // Committed here at this very revision: the reply is back but the state broadcast is not.
        // Show the lock at once rather than the form again (and never void that commitment).
        if (((mode === "defend") || (mode === "gm") || (mode === "absent")) && this.#committedHere(wf, o.targetId)) {
          const target = (wf.targets ?? []).find(t => t.id === o.targetId);
          if (target) {
            tasks.push(this.#lockedTask(wf, target));
            locked.add(target.id);
            continue;
          }
        }
        const task = this.#taskFor(wf, o);
        if (task) tasks.push(task);
      }
      if (wf.phase !== "defending") continue;
      // A defender who has committed waits on the others (brief: "locked").
      for (const target of wf.targets ?? []) {
        if (locked.has(target.id)) continue;
        if (!target.committed || !this.#controls(wf, target)) continue;
        if (outstanding.some(o => o.targetId === target.id)) continue;
        tasks.push(this.#lockedTask(wf, target));
      }
    }
    for (const task of this.#local.values()) tasks.push(this.#chooseTask(task));
    // The GM's rows for absent players' characters come last, under one heading (0.12.0).
    const absent = tasks.filter(t => t.absent);
    if (absent.length) {
      tasks.splice(0, tasks.length, ...tasks.filter(t => !t.absent), ...absent);
      absent[0].absentFirst = true;
    }
    tasks.forEach((task, index) => {
      task.index = index;
      task.focus = !!this.#focusWorkflowId && (task.workflowId === this.#focusWorkflowId);
      task.disabled = task.disabled || this.#busy.has(task.key);
      const staleUntil = this.#stale.get(task.key);
      task.stale = (staleUntil && (staleUntil > Date.now())) ? game.i18n.localize("STARWROUGHT.Attack.stale") : null;
    });
    return tasks;
  }

  /**
   * A draft is the choice being made, and it is done with once the choice is: the drafts of a
   * target that shows committed, and every defend draft of an attack past its defense phase, are
   * forgotten (0.23.0). Through 0.22.0 they were kept until the attack ended, so after the GM's
   * Reset defenses the prompt came back with the old Defense already picked, against the rule that
   * nothing is ever chosen for a defender (0.12.0, ruling 159); and that held for an answer the
   * GM had committed for an absent player too, since no commitment of this client marked it.
   */
  #dropSpentDrafts(wf) {
    const past = wf.phase !== "defending";
    for (const target of wf.targets ?? []) {
      if (!past && !target.committed) continue;
      for (const mode of ["defend", "gm", "absent"]) this.#drafts.delete(taskKey(wf.id, mode, target.id));
    }
  }

  /**
   * The attacks this user may cancel (attack-card.mjs `mayControl`: the GM, or the coordinator with
   * no GM connected), one line each for the list under the tasks: who, at whom, and where it stands.
   */
  #watchList() {
    const rows = [];
    for (const wf of this.#workflows()) {
      if (!mayControl(game.user, wf)) continue;
      const names = (wf.targets ?? []).map(t => t.name).filter(Boolean).join(", ");
      let status = "";
      try { status = statusLine(wf) ?? ""; } catch { status = ""; }
      rows.push({
        workflowId: wf.id,
        text: this.#defendText(wf, names),
        status,
        disabled: this.#busy.has(taskKey(wf.id, "cancel", "")),
        covers: this.#coverRows(wf)
      });
    }
    return rows;
  }

  /**
   * THE GM'S COVER CONTROL (0.47.0; rulings 518 and 531): one row for each defender of an attack
   * cover can count against, while that defender's die is not yet rolled. BUTTONS ALONE, on
   * purpose (the second reader of the design): this window is rebuilt on every attack event,
   * which would close an open select, and Enter outside a button presses the first task's
   * Commit. A grade button sets the Zones that grade covers by default; a Zone button covers
   * or uncovers one; Auto goes back to what the system finds. Each sends the whole set.
   */
  #coverRows(wf) {
    if (!game.user.isGM || !coverMayApply(wf.maneuver?.threat)) return [];
    if (!["defending", "revealed", "rolling"].includes(wf.phase)) return [];
    const threat = wf.maneuver?.threat ?? "blow";
    const rows = [];
    for (const target of wf.targets ?? []) {
      if (target.roll || target.outcome) continue;
      const words = coverWords(target.cover ?? null, { threat, defense: target.revealed?.defense ?? null });
      rows.push({
        targetId: target.id,
        name: target.name ?? "",
        line: words?.label ?? gradeName("none"),
        tip: words?.tip ?? "",
        // A tooltip is set as HTML, so the name is escaped on its way in (the review of 0.47.0).
        hint: game.i18n.format("STARWROUGHT.Cover.setHint", { name: foundry.utils.escapeHTML(String(target.name ?? "")) }),
        controls: coverControls(target.cover ?? null),
        disabled: this.#busy.has(taskKey(wf.id, "cover", target.id))
      });
    }
    return rows;
  }

  /** Forget drafts, commitments and dismissals of workflows that have ended. */
  #prune(liveIds) {
    const gone = key => !liveIds.has(key.split("|")[0]) && !key.startsWith("local|");
    for (const key of [...this.#drafts.keys()]) if (gone(key)) this.#drafts.delete(key);
    for (const key of [...this.#mine.keys()]) if (gone(key)) this.#mine.delete(key);
    for (const key of [...this.#dismissed]) if (gone(key)) this.#dismissed.delete(key);
    for (const [key, until] of [...this.#stale]) if (gone(key) || (until <= Date.now())) this.#stale.delete(key);
    if (this.#focusWorkflowId && !liveIds.has(this.#focusWorkflowId)) this.#focusWorkflowId = null;
  }

  #undismiss(workflowId) {
    for (const key of [...this.#dismissed]) {
      if (!workflowId || key.startsWith(`${workflowId}|`)) this.#dismissed.delete(key);
    }
  }

  /** One outstanding action into a task context. */
  #taskFor(wf, o) {
    const mode = MODES[o.kind] ?? o.kind;
    const target = (wf.targets ?? []).find(t => t.id === o.targetId) ?? null;
    switch (mode) {
      case "defend": return this.#defendTask(wf, o, target, false);
      case "gm": return this.#defendTask(wf, o, target, true);
      case "absent": return this.#defendTask(wf, o, target, true, { absent: true });
      case "rollAttack":
      case "rollDefense": return this.#rollTask(wf, o, target, mode);
      case "choose": return this.#chooseTask({ ...o, key: taskKey(wf.id, "choose", o.targetId), revision: wf.revision });
      default: return null;
    }
  }

  /** "{attacker} uses {maneuver} against {defender}." with the Maneuver named by what it is (attack-source.mjs). */
  #maneuverText(wf) {
    return describe(wf.maneuver ?? {}).text;
  }

  #defendText(wf, defenderName) {
    return glyphed(game.i18n.format("STARWROUGHT.Prompt.defendText", {
      // AWARENESS (0.48.0; ruling 553): an attacker this viewer does not know of is not named.
      // The sentence opens with the name ("{attacker} uses ..."), so the mask takes a capital.
      attacker: shownName(wf.attacker?.tokenUuid ?? "", wf.attacker?.name ?? "", { capital: true }), maneuver: this.#maneuverText(wf), defender: defenderName ?? ""
    }));
  }

  /**
   * The draft for a defend task: nothing chosen (0.12.0, ruling 159). No Defense is ever chosen by
   * the system, so the Defense starts empty and Commit waits for the defender's pick; the answer
   * starts at "none" and the Zone at none.
   */
  #draft(key) {
    let draft = this.#drafts.get(key);
    if (draft) return draft;
    draft = { defense: null, answer: "none", zone: "" };
    this.#drafts.set(key, draft);
    return draft;
  }

  /**
   * What this Maneuver may be answered with BY THIS DEFENDER: the permitted Defenses, basic-only,
   * melee (attack-workflow.mjs, attack-source.mjs). Since 0.48.0 a defender the attacker is unseen
   * by (`target.unaware`; ruling 536) answers with a basic Defense alone, and `unaware` says why.
   */
  static #answerOptions(wf, target = null) {
    const profile = AttackWorkflow.profileFor(wf?.maneuver ?? {}, target);
    return { permitted: profile.defenses, basicOnly: profile.basicOnly, unaware: profile.unaware, melee: meleeAnswers(wf?.maneuver ?? {}) };
  }

  /** Split a draft's answer into the commit payload's reaction and posture. */
  static #answerParts(draft) {
    const reaction = draft.answer.startsWith("reaction:") ? draft.answer.slice("reaction:".length) : null;
    const talentId = draft.answer.startsWith("posture:") ? draft.answer.slice("posture:".length) : null;
    const posture = talentId ? { talentId, zone: draft.zone || null } : null;
    return { reaction, posture };
  }

  /** The Threshold preview through the one helper that folds an answer in (actor.defenseThresholdFor). */
  #preview(actor, defense, reaction, posture, permitted, threat = null, attacker = null, cover = 0) {
    if (typeof actor.defenseThresholdFor !== "function") return null;
    try {
      const read = actor.defenseThresholdFor({ defense, reaction, posture, permitted, threat, attacker });
      if (!read || !Number.isFinite(read.threshold)) return null;
      // The defender's cover against this attack is no part of the Defense's own number: the
      // coordinator adds it for the pairing, and the preview adds it the same way (0.47.0).
      return {
        threshold: read.threshold + cover,
        text: game.i18n.format("STARWROUGHT.Prompt.preview", { threshold: read.threshold + cover }),
        notes: [read.unavailable, read.note].filter(Boolean)
      };
    } catch (err) {
      console.warn("STARWROUGHT | the Threshold preview failed", err);
      return null;
    }
  }

  /** The basic Threshold of a Defense, for the radio: the same helper, no answer folded in. */
  #basicThreshold(actor, defense, permitted, threat = null, attacker = null, cover = 0) {
    if (typeof actor.defenseThresholdFor === "function") {
      try {
        const read = actor.defenseThresholdFor({ defense, permitted, threat, attacker });
        if (Number.isFinite(read?.threshold)) return read.threshold + cover;
      } catch { /* fall through to the data model */ }
    }
    const threshold = actor.system?.defenses?.[defense]?.threshold;
    return Number.isFinite(threshold) ? (threshold + cover) : null;
  }

  /** The defend, gm and absent modes. */
  #defendTask(wf, o, target, gm, { absent = false } = {}) {
    const mode = gm ? (absent ? "absent" : "gm") : "defend";
    const key = taskKey(wf.id, mode, o.targetId);
    const name = target?.name ?? "";
    const base = {
      key, kind: mode, isDefend: true, absent,
      workflowId: wf.id, targetId: o.targetId, revision: wf.revision,
      title: absent ? game.i18n.format("STARWROUGHT.Prompt.absentTitle", { name })
        : gm ? game.i18n.format("STARWROUGHT.Prompt.gmDefend", { name })
        : game.i18n.localize("STARWROUGHT.Prompt.defendTitle"),
      text: this.#defendText(wf, name),
      absentHint: absent ? game.i18n.localize("STARWROUGHT.Prompt.absentHint") : null
    };
    const actor = actorFrom(target?.actorUuid) ?? actorFrom(target?.tokenUuid);
    if (!actor) return { ...base, error: game.i18n.localize("STARWROUGHT.Notify.noActor"), disabled: true };

    // Asked to choose again after the state moved past our commitment (a GM reset, or the
    // coordinator was lost): the old commitment is void. At the same revision it is simply not
    // broadcast yet, and #collectTasks shows the lock instead of reaching here.
    const mine = this.#mine.get(`${wf.id}|${o.targetId}`);
    if (mine && (wf.revision > mine.revision)) this.#mine.delete(`${wf.id}|${o.targetId}`);

    const draft = this.#draft(key);
    const options = SwCombatPrompt.#answerOptions(wf, target);
    const permitted = options.permitted;
    // A Defense no longer permitted (the record changed under a draft) is no choice, and neither
    // is one the defender can no longer use while another can be (0.38.0; ruling 387: a
    // Condition came on under the draft). The answer and the Zone picked on it go with it.
    if (draft.defense && (!permitted.includes(draft.defense) || refusedDefense(actor, draft.defense, permitted))) {
      draft.defense = null;
      draft.answer = "none";
      draft.zone = "";
    }
    const chosen = !!draft.defense;
    const legal = chosen ? legalAnswers(actor, draft.defense, options) : { none: true, reactions: [], postures: [] };
    // The Zone and the preview are shown to a player for their own character, and to the GM
    // answering for an absent player (brief: "a Threshold preview for a player-controlled
    // defender, none for an adversary").
    const showThresholds = (!gm || absent) && (target?.isPlayer !== false) && (actor.type === "character");
    // The Threat answered (0.13.0): the Automation rules' AGAINST reads it in the preview, and the
    // rules that need the map (Close Ranks' adjacent ally) are folded in by defenseThresholdFor.
    const answered = threatContext(wf?.maneuver ?? null);
    // The attacker (0.15.0): the other party, for a rule about who is attacking (`MARKED`).
    const attackerRef = (wf?.attacker?.tokenUuid ? fromUuidSync(wf.attacker.tokenUuid) : null) ?? actorFrom(wf?.attacker?.actorUuid) ?? null;

    const defenses = permitted.map(d => {
      const def = SW.DEFENSES[d];
      // A DEFENSE THE DEFENDER CANNOT USE (0.38.0; rulings 387 and 390; a Condition's `CANNOT`
      // line, as Grabbed's). DISABLED while another Defense the attack permits can be used
      // (Mike: "Disable it"), so the defender always chooses for themself; with none usable
      // every one stays pickable, marked, and answers basic and alone. Through 0.37.0 the option
      // was only marked, and picking it had the system answer with the other Defense.
      const reason = unusableReason(actor, d);
      const blocked = reason ? game.i18n.localize(SW.conditionNameKey(reason)) : null;
      const disabled = !!refusedDefense(actor, d, permitted);
      const label = game.i18n.localize(def.label);
      return {
        key: d,
        label,
        hint: blocked
          ? game.i18n.format(disabled ? "STARWROUGHT.Defense.unusable" : "STARWROUGHT.Defense.unusableAll", { defense: label, reason: blocked })
          : game.i18n.localize(def.hint),
        // Its OWN number: with the whole pair permitted the read moved off an unusable Defense
        // and the option printed the other one's Threshold.
        // With the cover this Defense would get against this attack (0.47.0).
        threshold: showThresholds ? this.#basicThreshold(actor, d, [d], answered, attackerRef, coverBonusFor(target?.cover ?? null, wf.maneuver?.threat ?? "blow", d)) : null,
        active: d === draft.defense,
        unavailable: blocked,
        disabled
      };
    });
    // A spell's Threat names a pair other than Evade and Guard: say which, and why.
    const threat = wf.maneuver?.threat && (wf.maneuver.threat !== "blow") ? SW.THREATS[wf.maneuver.threat] : null;
    const threatLine = threat ? game.i18n.format("STARWROUGHT.Prompt.threatLine", {
      threat: game.i18n.localize(threat.label),
      defenses: permitted.map(d => game.i18n.localize(SW.DEFENSES[d].label)).join(" / ")
    }) : null;

    const answers = [{
      value: "none",
      label: glyphed(game.i18n.localize("STARWROUGHT.Attack.answerNone")),
      hint: game.i18n.localize("STARWROUGHT.Roll.noReaction"),
      active: draft.answer === "none"
    }];
    for (const r of legal.reactions) {
      answers.push({
        value: `reaction:${r}`,
        // With the defender, so a Reaction a Condition raised says what it costs now (0.53.0).
        label: glyphed(describeAnswer({ reaction: r }, actor)),
        hint: game.i18n.localize(`${SW.REACTIONS[r].label}Hint`),
        active: draft.answer === `reaction:${r}`,
        reaction: true
      });
    }
    for (const p of legal.postures) {
      const talent = actor.items?.get?.(p.talentId);
      // A Posture the table knows (PHB v4.21: Give Ground, Set Your Feet, Drop Flat, Kneel) carries
      // its own hint; one by the general rule, the Talent's text.
      const hint = (p.key ? game.i18n.localize(`${SW.REACTIONS[p.key].label}Hint`) : "")
        || p.hint || plainText(talent?.system?.effect) || game.i18n.localize("STARWROUGHT.Reaction.postureHint");
      answers.push({
        value: `posture:${p.talentId}`,
        label: glyphed(describeAnswer({ posture: { ...p, zone: null } }, actor)),
        hint,
        active: draft.answer === `posture:${p.talentId}`,
        posture: true
      });
    }
    if (!answers.some(a => a.active)) {
      draft.answer = "none";
      answers[0].active = true;
    }

    const { reaction, posture } = SwCombatPrompt.#answerParts(draft);
    // A Zone is asked only of a Posture that Exposes one of the defender's choice (PHB v4.21):
    // Drop Flat Exposes nothing and Kneel names its own.
    const needsZone = !!posture && postureNeedsZone(actor, posture);
    const zones = needsZone
      ? Object.entries(SW.ZONES).sort((a, b) => a[1].order - b[1].order).map(([z, def]) => {
        const label = game.i18n.localize(def.label);
        return {
          key: z,
          label: actor.system?.zones?.[z]?.exposed ? game.i18n.format("STARWROUGHT.Prompt.zoneExposed", { zone: label }) : label,
          selected: z === draft.zone
        };
      })
      : null;

    return {
      ...base,
      defenses,
      defenseChosen: chosen,
      chooseFirst: chosen ? null : game.i18n.localize("STARWROUGHT.Prompt.chooseDefenseFirst"),
      threatLine,
      // A Reaction Strike (Intercept, the Riposte): the basic Defense alone answers (PHB v4.21).
      basicOnlyNote: (chosen && options.basicOnly && !options.unaware) ? game.i18n.localize("STARWROUGHT.Reaction.basicOnly") : null,
      // AWARENESS (0.48.0; ruling 536): the defender cannot see the attacker, so a basic Defense
      // alone answers. Said before a Defense is picked: it is why nothing else will be asked.
      unawareNote: options.unaware ? game.i18n.format("STARWROUGHT.Attack.unaware", { name }) : null,
      answers: chosen ? answers : [],
      zones,
      zone: draft.zone,
      // What the Zone picker says of a Posture (0.53.0; ruling 615): "costs nothing", unless a
      // Condition of the defender's raises it for a trait its Talent carries, and then what it
      // costs and why, so the note under the picker never contradicts the option above it.
      postureHint: SwCombatPrompt.#postureHint(actor, posture),
      // Why no Reaction is offered: a Head Wound, or the Head's Critical Hit effect until a
      // Recenter (0.26.0), which blocks them the same way and is not a Wound.
      // Since 0.45.0 also a Condition whose `MUST` holds the creature to a basic Defense
      // (Restrained), named in its place.
      headWound: !(chosen && actor.system?.reactions?.blocked) ? null
        : actor.system.reactions.blockedBy
          ? game.i18n.format("STARWROUGHT.Prompt.onlyBasic", { condition: SW.conditionLabel(actor.system.reactions.blockedBy) })
          : game.i18n.localize(actor.system.zones?.head?.wounded ? "STARWROUGHT.Prompt.headWound" : "STARWROUGHT.Prompt.headCritical"),
      meleeHint: legal.reactions.some(r => SW.REACTIONS[r]?.melee)
        ? game.i18n.format("STARWROUGHT.Prompt.meleeOnlyNote", {
          names: legal.reactions.filter(r => SW.REACTIONS[r]?.melee).map(r => game.i18n.localize(SW.REACTIONS[r].label)).join(", ")
        })
        : null,
      preview: (showThresholds && chosen)
        ? this.#preview(actor, draft.defense, reaction, posture, permitted, answered, attackerRef, coverBonusFor(target?.cover ?? null, wf.maneuver?.threat ?? "blow", draft.defense))
        : null,
      // What cover the defender has against this attack, and why (0.47.0): by the Defense picked
      // once one is, since against a Blast it counts for Evade alone.
      cover: coverWords(target?.cover ?? null, { threat: wf.maneuver?.threat ?? "blow", defense: draft.defense ?? null }),
      // Nothing is pre-selected (0.12.0): Commit waits for a Defense. A Posture Exposes "a Zone of
      // the defender's choice" (PHB v4.21): the choice is theirs to make, so nothing is pre-picked
      // and Commit waits for it too; a Posture that names its Zone or none waits for nothing.
      disabled: !chosen || (needsZone && !draft.zone)
    };
  }

  /**
   * The note under the Zone picker (0.53.0): a Posture costs nothing, unless a Condition raises it.
   * @param {Actor} actor         The defender.
   * @param {object|null} posture The Posture picked, or null.
   * @returns {string}
   */
  static #postureHint(actor, posture) {
    const price = posture ? answerPrice(actor, { posture }) : null;
    if (!(price?.n > 0)) return game.i18n.localize("STARWROUGHT.Prompt.postureHint");
    return game.i18n.format("STARWROUGHT.Prompt.postureHintRaised", {
      pays: SW.ACTION_GLYPHS[price.n] ?? String(price.n),
      why: price.words || price.reason || ""
    });
  }

  /** The locked mode: committed, waiting on the rest. */
  #lockedTask(wf, target) {
    const key = taskKey(wf.id, "locked", target.id);
    const mine = this.#mine.get(`${wf.id}|${target.id}`);
    const actor = actorFrom(target.actorUuid) ?? actorFrom(target.tokenUuid);
    const targets = wf.targets ?? [];
    // A commitment made here and not yet broadcast counts as ready; the coordinator's flag follows.
    const ready = t => t.committed || this.#committedHere(wf, t.id);
    const awaited = targets.filter(t => !ready(t)).map(t => shownName(t.tokenUuid ?? "", t.name)).filter(Boolean);
    return {
      key, kind: "locked", isLocked: true,
      workflowId: wf.id, targetId: target.id, revision: wf.revision,
      title: game.i18n.localize("STARWROUGHT.Prompt.locked"),
      text: this.#defendText(wf, target.name),
      yourChoice: mine
        ? glyphed(game.i18n.format("STARWROUGHT.Prompt.yourChoice", {
          defense: game.i18n.localize(SW.DEFENSES[mine.defense]?.label ?? mine.defense),
          answer: describeAnswer(mine, actor)
        }))
        : null,
      ready: game.i18n.format("STARWROUGHT.Attack.readyCount", {
        n: targets.filter(ready).length, total: targets.length
      }),
      waitingFor: awaited.length ? game.i18n.format("STARWROUGHT.Prompt.waitingFor", { names: awaited.join(", ") }) : null
    };
  }

  /**
   * The rollAttack and rollDefense modes: the pairing's revealed answer, then one button. One
   * task for each die (0.26.0): the attacker throws one for each defender, so a rollAttack task
   * is for the one defender it names, as a rollDefense task always was.
   */
  #rollTask(wf, o, target, mode) {
    const isAttack = mode === "rollAttack";
    const key = taskKey(wf.id, mode, o.targetId);
    const lines = [];
    const describe = t => {
      const revealed = t.revealed ?? {};
      const actor = actorFrom(t.actorUuid) ?? actorFrom(t.tokenUuid);
      const defense = revealed.defense ? game.i18n.localize(SW.DEFENSES[revealed.defense]?.label ?? revealed.defense) : "";
      const answer = describeAnswer(revealed, actor);
      return defense ? game.i18n.format("STARWROUGHT.Prompt.defenseAndAnswer", { defense, answer }) : answer;
    };
    if (isAttack) {
      lines.push(this.#defendText(wf, target?.name));
      if (target?.revealed) {
        lines.push(glyphed(game.i18n.format("STARWROUGHT.Prompt.revealedLine", { name: target.name, answer: describe(target) })));
      }
    } else {
      lines.push(this.#defendText(wf, target?.name));
      if (target?.revealed) {
        lines.push(glyphed(game.i18n.format("STARWROUGHT.Prompt.yourChoice", {
          defense: game.i18n.localize(SW.DEFENSES[target.revealed.defense]?.label ?? target.revealed.defense ?? ""),
          answer: describeAnswer(target.revealed, actorFrom(target.actorUuid) ?? actorFrom(target.tokenUuid))
        })));
      }
    }
    const roller = isAttack ? wf.attacker : target;
    return {
      key, kind: mode, isRoll: true,
      workflowId: wf.id, targetId: o.targetId, revision: wf.revision,
      title: isAttack
        ? game.i18n.format("STARWROUGHT.Attack.attackerRollsAt", { name: roller?.name ?? "", target: target?.name ?? "" })
        : game.i18n.format("STARWROUGHT.Attack.defenderRolls", { name: roller?.name ?? "" }),
      hint: game.i18n.localize(isAttack ? "STARWROUGHT.Attack.rollShiftHint" : "STARWROUGHT.Attack.rollShiftHintDefense"),
      text: null,
      lines,
      button: game.i18n.localize(isAttack ? "STARWROUGHT.Attack.rollAttack" : "STARWROUGHT.Attack.rollDefense")
    };
  }

  /** The generic choose mode. */
  #chooseTask(task) {
    const draft = this.#drafts.get(task.key) ?? { choice: task.selected ?? null };
    this.#drafts.set(task.key, draft);
    const options = (task.options ?? []).map(opt => ({
      value: opt.value,
      label: glyphed(opt.label ?? opt.value),
      hint: opt.hint ?? "",
      active: opt.value === draft.choice
    }));
    return {
      key: task.key, kind: "choose", isChoose: true,
      workflowId: task.workflowId ?? null, targetId: task.targetId ?? null, revision: task.revision ?? null,
      title: task.title ?? game.i18n.localize("STARWROUGHT.Prompt.choose"),
      text: task.text ? glyphed(task.text) : null,
      options,
      button: task.button ?? game.i18n.localize("STARWROUGHT.Prompt.choose"),
      disabled: !options.some(o => o.active)
    };
  }

  /* -------------------------------------------- */
  /*  Rendering                                   */
  /* -------------------------------------------- */

  /** @inheritdoc */
  async _prepareContext(options) {
    const tasks = this.#collectTasks();
    this.#tasks = new Map(tasks.map(t => [t.key, t]));
    const watch = this.#watchList();
    return {
      tasks,
      watch,
      // Nothing to answer, though attacks are still open: said above the list, in place of a task.
      idle: (tasks.length === 0) && (watch.length > 0),
      empty: (tasks.length === 0) && (watch.length === 0),
      keysHint: game.i18n.localize("STARWROUGHT.Prompt.keysHint")
    };
  }

  /** @inheritdoc */
  _onFirstRender(context, options) {
    super._onFirstRender?.(context, options);
    if (!this.#placed) {
      this.#placed = true;
      this.#placeBottomRight();
    }
    // Keys on the frame itself, so Escape works wherever the focus landed.
    const frame = this.element;
    if (frame && !frame.dataset.swKeys) {
      frame.dataset.swKeys = "1";
      frame.addEventListener("keydown", event => this.#onKeydown(event));
    }
  }

  /** @inheritdoc */
  _onRender(context, options) {
    super._onRender?.(context, options);
    const body = this.element?.querySelector(".sw-combat-prompt-body");
    if (!body) return;
    // The part is rebuilt on every render, so its listeners are too.
    body.addEventListener("change", event => this.#onChange(event));

    if (this.#refocus) {
      const { field, task, value } = this.#refocus;
      this.#refocus = null;
      const section = body.querySelector(`[data-task="${CSS.escape(task)}"]`);
      const control = (field === "zone")
        ? section?.querySelector("select[data-field='zone']")
        : section?.querySelector(`input[data-field="${CSS.escape(field)}"][value="${CSS.escape(value)}"]`);
      control?.focus();
    } else if (this.#focusWorkflowId) {
      const section = body.querySelector(`[data-workflow-id="${CSS.escape(this.#focusWorkflowId)}"]`);
      section?.scrollIntoView?.({ block: "nearest" });
      (section ?? body).querySelector("input:checked, button[data-action]")?.focus();
      this.#focusWorkflowId = null;
    }

    this.#scheduleClose(context.empty);
  }

  /** Bottom-right of the game area, clear of the sidebar, the first time the window opens. */
  #placeBottomRight() {
    const width = Number(this.position?.width) || 360;
    const height = this.element?.offsetHeight || 320;
    const sidebar = ui.sidebar?.element?.offsetWidth ?? document.getElementById("sidebar")?.offsetWidth ?? 0;
    const margin = 24;
    const left = Math.max(0, window.innerWidth - sidebar - width - margin);
    const top = Math.max(0, window.innerHeight - height - margin);
    this.setPosition({ left, top });
  }

  /** Nothing outstanding: close a few seconds from now unless something arrives. */
  #scheduleClose(empty) {
    if (!empty) return this.#clearCloseTimer();
    if (this.#closeTimer) return;
    this.#closeTimer = setTimeout(() => {
      this.#closeTimer = null;
      // An attack still in the GM's list keeps the window open (0.23.0): its Cancel is there.
      if (this.rendered && !this.hasTasks() && !this.#watchList().length) this.close({ swAuto: true });
    }, AUTO_CLOSE_MS);
  }

  #clearCloseTimer() {
    if (this.#closeTimer) clearTimeout(this.#closeTimer);
    this.#closeTimer = null;
  }

  /* -------------------------------------------- */
  /*  Interaction                                 */
  /* -------------------------------------------- */

  /** A radio or the Zone select changed: update the draft and redraw that task. */
  #onChange(event) {
    const control = event.target;
    const field = control?.dataset?.field;
    const section = control?.closest?.("[data-task]");
    if (!field || !section) return;
    const key = section.dataset.task;
    const draft = this.#drafts.get(key);
    if (!draft) return;
    const value = control.value;

    if (field === "defense") {
      draft.defense = value;
      // An answer that is not legal on the new Defense (a Parry under Evade) falls back to nothing.
      const task = this.#tasks.get(key);
      const actor = task ? this.#actorForTask(task) : null;
      if (actor) {
        const wf = this.#workflows().find(w => w.id === task.workflowId);
        const legal = legalAnswers(actor, value, SwCombatPrompt.#answerOptions(wf, (wf?.targets ?? []).find(t => t.id === task.targetId) ?? null));
        const { reaction, posture } = SwCombatPrompt.#answerParts(draft);
        const stillLegal = reaction ? legal.reactions.includes(reaction)
          : posture ? legal.postures.some(p => p.talentId === posture.talentId)
          : true;
        if (!stillLegal) draft.answer = "none";
      }
    } else if (field === "answer") {
      draft.answer = value;
    } else if (field === "zone") {
      draft.zone = value;
    } else if (field === "choice") {
      draft.choice = value;
    } else return;

    this.#refocus = { field, task: key, value };
    this.render();
  }

  /** Enter commits the task under the cursor (or the first), Escape closes. */
  #onKeydown(event) {
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      this.close();
      return;
    }
    if (event.key !== "Enter") return;
    const target = event.target;
    if (target?.tagName === "BUTTON" || target?.tagName === "TEXTAREA") return;
    const body = this.element?.querySelector(".sw-combat-prompt-body");
    const section = target?.closest?.("[data-task]") ?? body?.querySelector("[data-task]");
    const button = section?.querySelector("button[data-action]");
    if (!button || button.disabled) return;
    event.preventDefault();
    button.click();
  }

  #actorForTask(task) {
    const wf = this.#workflows().find(w => w.id === task.workflowId);
    const target = (wf?.targets ?? []).find(t => t.id === task.targetId);
    return actorFrom(target?.actorUuid) ?? actorFrom(target?.tokenUuid);
  }

  /** The task a button belongs to. */
  #taskOf(button) {
    const key = button.closest("[data-task]")?.dataset.task;
    return key ? this.#tasks.get(key) ?? null : null;
  }

  /**
   * Commit a Defense and its answer. Semantics only: the coordinator computes the Threshold and
   * revalidates the choice (brief: "A client submits semantic choices only").
   */
  static async #onCommit(event, button) {
    const task = this.#taskOf(button);
    if (!task?.isDefend || this.#busy.has(task.key)) return;
    const draft = this.#drafts.get(task.key);
    if (!draft) return;
    // No Defense is ever chosen by the system (0.12.0): a Commit with none picked does nothing.
    if (!draft.defense) return;
    const { reaction, posture } = SwCombatPrompt.#answerParts(draft);
    // A Zone is awaited only of a Posture that Exposes one of the defender's choice: Drop Flat
    // Exposes nothing and Kneel names its own (0.23.0; through 0.22.0 this line waited for a Zone
    // from every Posture, so Commit was enabled for those two and did nothing).
    if (posture && !posture.zone && postureNeedsZone(this.#actorForTask(task), posture)) return;

    // THE CHOICE IS READ BEFORE THE WINDOW IS DRAWN AGAIN (the review of 0.38.0): a render
    // prepares its context at once, and that now clears a draft whose Defense can no longer be
    // used. Read after it, the request went out with no Defense (refused in words about a
    // Defense with no name) and an accepted one was remembered as "Your choice: null".
    const defense = draft.defense;
    this.#busy.add(task.key);
    this.render();
    try {
      const reply = await AttackCoordinator.request("commitDefense", {
        workflowId: task.workflowId,
        expectedRevision: task.revision,
        payload: { targetId: task.targetId, defense, reaction, posture }
      });
      if (reply?.ok) {
        this.#mine.set(`${task.workflowId}|${task.targetId}`, {
          defense, reaction, posture, revision: task.revision
        });
      } else if (reply?.reason === "stale") {
        // The attack moved on under us: say so on the task and let the next render read the live state.
        this.#stale.set(task.key, Date.now() + STALE_NOTICE_MS);
        // The coordinator already warned the requester once; the task carries the stale notice.
      }
      // Any other refusal was already warned to this user by the coordinator (brief: "Reject visibly").
    } catch (err) {
      console.error("STARWROUGHT | commitDefense failed", err);
      ui.notifications.error(err.message);
    } finally {
      this.#busy.delete(task.key);
      if (this.rendered) this.render();
    }
  }

  /** Roll Attack or Roll Defense: the roller's client rolls through the coordinator's own entry. */
  static async #onRoll(event, button) {
    const task = this.#taskOf(button);
    if (!task?.isRoll || this.#busy.has(task.key)) return;
    this.#busy.add(task.key);
    this.render();
    try {
      // A Shift-click rolls with no dialog, the sheets' convention (0.26.0).
      await AttackCoordinator.rollFor(task.workflowId, task.targetId, { dialog: !event?.shiftKey });
    } catch (err) {
      console.error("STARWROUGHT | the roll could not be made", err);
      ui.notifications.error(err.message);
    } finally {
      this.#busy.delete(task.key);
      if (this.rendered) this.render();
    }
  }

  /**
   * Cancel an attack from the list under the tasks (0.23.0): the chat card's GM control, sent
   * through the coordinator like every other mutation, so the Strike's actions are refunded when
   * no die was thrown and the card says who cancelled. Asked of the coordinator directly rather
   * than through documents/cards/attack.mjs, which imports this module.
   */
  static async #onCancelAttack(event, button) {
    const workflowId = button.dataset.workflowId;
    const wf = this.#workflows().find(w => w.id === workflowId);
    if (!wf) return;
    if (!mayControl(game.user, wf)) return void ui.notifications.warn(game.i18n.localize("STARWROUGHT.Attack.gmOnly"));
    const key = taskKey(workflowId, "cancel", "");
    if (this.#busy.has(key)) return;
    this.#busy.add(key);
    this.render();
    try {
      await AttackCoordinator.request("cancel", { workflowId, expectedRevision: wf.revision, payload: {} });
    } catch (err) {
      console.error("STARWROUGHT | the attack could not be cancelled", err);
      ui.notifications.error(err.message);
    } finally {
      this.#busy.delete(key);
      if (this.rendered) this.render();
    }
  }

  /**
   * The GM sets a defender's cover against an attack (0.47.0; ruling 531), from the row under
   * Attacks in progress: the Zones the button names, or what the system finds. Sent through the
   * coordinator like every other change, which refuses it for anyone but a GM and once that
   * defender's die is in, and says so.
   */
  static async #onSetCover(event, button) {
    const workflowId = button.dataset.workflowId;
    const targetId = button.dataset.targetId;
    const wf = this.#workflows().find(w => w.id === workflowId);
    if (!wf || !targetId) return;
    if (!game.user.isGM) return void ui.notifications.warn(game.i18n.localize("STARWROUGHT.Cover.gmOnly"));
    const key = taskKey(workflowId, "cover", targetId);
    if (this.#busy.has(key)) return;
    this.#busy.add(key);
    try {
      const payload = (button.dataset.auto === "1")
        ? { targetId, auto: true }
        : { targetId, zones: String(button.dataset.zones ?? "").split(",").filter(Boolean) };
      await AttackCoordinator.request("setCover", { workflowId, expectedRevision: wf.revision, payload });
    } catch (err) {
      console.error("STARWROUGHT | the cover could not be set", err);
      ui.notifications.error(err.message);
    } finally {
      this.#busy.delete(key);
      if (this.rendered) this.render();
    }
  }

  /** The generic choice: a callback when the task has one, else a coordinator request. */
  static async #onChoose(event, button) {
    const task = this.#taskOf(button);
    if (!task?.isChoose || this.#busy.has(task.key)) return;
    const draft = this.#drafts.get(task.key);
    const value = draft?.choice ?? null;
    if (value === null || value === undefined) return;
    const source = this.#local.get(task.key);
    this.#busy.add(task.key);
    this.render();
    try {
      if (typeof source?.onChoose === "function") await source.onChoose(value, task);
      else if (source?.action ?? task.action) {
        const reply = await AttackCoordinator.request(source?.action ?? task.action, {
          workflowId: task.workflowId,
          expectedRevision: task.revision,
          payload: { targetId: task.targetId, value }
        });
        if (reply && !reply.ok && (reply.reason === "stale")) {
          this.#stale.set(task.key, Date.now() + STALE_NOTICE_MS);
          // The coordinator already warned the requester once; the task carries the stale notice.
          return;
        }
      }
      this.#local.delete(task.key);
      this.#drafts.delete(task.key);
    } catch (err) {
      console.error("STARWROUGHT | the choice could not be made", err);
      ui.notifications.error(err.message);
    } finally {
      this.#busy.delete(task.key);
      if (this.rendered) this.render();
    }
  }
}

/** Register the attack-event listener; also exported for an explicit call at init. */
export function registerCombatPrompt() {
  SwCombatPrompt.register();
}

// Importing the module is enough to listen; Hooks exists before any system module is evaluated.
if (globalThis.Hooks?.on) SwCombatPrompt.register();
