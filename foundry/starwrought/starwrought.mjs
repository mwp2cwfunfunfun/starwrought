/**
 * STARWROUGHT for Foundry Virtual Tabletop.
 *
 * "You are what you do." The system's job is to hold the arithmetic so the table can spend its
 * attention on decisions: per-Zone Protection, the material step, the damage order of operations,
 * Exposed, Wounds per Zone, Spent, Dying, the Bind, six actions a round, Load Strain, Attribute
 * derivation and rank thresholds are all things software should do for free.
 */

import * as SW from "./module/config.mjs";
// The `prevent` rules on the token palette's path (0.13.0): asked in preCreateActiveEffect below.
import { preventersFor, sayPrevented, spendSkips } from "./module/rules/prevent.mjs";
// 0.39.0: the clock a Condition takes as it goes on, for one toggled from the token.
import { conditionClockFor } from "./module/documents/actor/conditions.mjs";
import { CLOCK_FLAG } from "./module/rules/clock.mjs";
import { SwCharacterData, SwNpcData } from "./module/data/actor.mjs";
// THE PARTY (0.7.0): a third Actor type, GM-owned with Observer players, extending TypeDataModel
// directly so the combat machinery never sees one (party-sheet-plan.md, phase 1).
import { SwPartyData } from "./module/data/party.mjs";
// The Item models, one file per type under module/data/items/ since 0.10.1; item.mjs is the barrel.
import {
  SwActionData, SwArmorData, SwChassisData, SwConstellationData,
  SwGearData, SwShieldData, SwTalentData, SwWeaponData
} from "./module/data/item.mjs";
// The one-time world migration's conversions (the v3.x Speed), used by the migration block below.
import { LEGACY_SPEED_FLOOR, migrateSpeed } from "./module/data/legacy.mjs";
import { SwActor } from "./module/documents/actor.mjs";
import { SwItem } from "./module/documents/item.mjs";
import { SwCombat, SwCombatant } from "./module/documents/combat.mjs";
import { onRenderChatMessage, onChatSocket, registerRuleOfferCards } from "./module/documents/chat.mjs";
// THE PARTY'S LOOT (0.7.1): a player's Take from the loot and Give to the party, served on the
// active GM's client over the same socket (party-sheet-plan.md, part 6; ruling 97).
import { onPartySocket } from "./module/documents/party-socket.mjs";
import { onRulesSocket, awarenessPairFor } from "./module/rules/scene.mjs";
import { setPairReader } from "./module/rules/engine.mjs";
// AWARENESS (0.48.0): who perceives whom. The one writer and its half of the socket, the reads a
// macro may want, and the GM's window.
import {
  onAwarenessSocket, registerAwarenessRecords, requestAwareness, clearSceneAwareness
} from "./module/documents/awareness.mjs";
import { knownBetween, pairFacts, stateBetween, viewOfToken, viewersFor } from "./module/helpers/awareness.mjs";
import { SwAwarenessWindow } from "./module/apps/awareness.mjs";
import { registerAwarenessDisplay } from "./module/canvas/awareness.mjs";
// THE ENVIRONMENT (0.48.0): the light, the senses, the Concealment Regions and the walls' cover,
// read on the map; and the Region behavior that conceals.
import { registerPerception, perceptionChanged } from "./module/canvas/perception.mjs";
import { registerConcealment } from "./module/data/region-behaviors/concealment.mjs";
// THE ROAD (0.7.2 and 0.7.3): the Activities cache, and the one hook that remembers a member's
// Activity roll on their character (ruling 108).
import { invalidateExplorationActivities, registerRoadHooks } from "./module/helpers/party.mjs";
import { registerEffectsHooks } from "./module/rules/effects-state.mjs";
import { registerGiveCards } from "./module/documents/cards/give.mjs";
import { registerApplyCards } from "./module/documents/cards/apply.mjs";
// Gain Control (0.27.0): its card's button follows the Bind it speaks of.
import { registerGainControlCards } from "./module/documents/cards/gain-control.mjs";
import { registerCheckRequestCards } from "./module/documents/cards/check-request.mjs";
// AWARENESS (0.48.0): one roll read against many creatures, settled on the active GM's client.
import { registerAwarenessSettling } from "./module/documents/awareness-settle.mjs";
import { registerAwarenessRequestCards } from "./module/documents/cards/awareness-request.mjs";
import { registerEncounterEndCards } from "./module/documents/cards/awareness-end.mjs";
import { registerMovementTracking } from "./module/documents/movement.mjs";
import { registerTrackerReadout } from "./module/apps/combat-tracker.mjs";
import { registerAudit } from "./module/documents/audit.mjs";
import { registerReachRings, refresh as refreshReach } from "./module/canvas/reach.mjs";
// AURAS (0.5.1): the pinned rings, the client setting that mutes them, and the GM's two controls.
import {
  registerAuras, refresh as refreshAuras, aurasSuppressed, setAurasSuppressed, clearAuraMarks
} from "./module/canvas/auras.mjs";
import { registerStrideRuler } from "./module/canvas/ruler.mjs";
// TERRAIN ON THE MAP (0.15.0, ruling 178): the Difficult terrain region behavior, the terrain data
// that keeps its kinds, and the player's overlay with its toggle.
import { registerDifficultTerrain } from "./module/data/region-behaviors/difficult-terrain.mjs";
import { SwTerrainData } from "./module/data/terrain-data.mjs";
import { registerTerrain, refresh as refreshTerrain, terrainShown, setTerrainShown } from "./module/canvas/terrain.mjs";
import { registerTargeting, refresh as refreshTargets } from "./module/canvas/targeting.mjs";
import { registerBind } from "./module/canvas/bind.mjs";
// THE BIND'S PAIR (0.10.1): the two-sided record kept whole, a document concern, beside its drawing.
import { registerBindSync } from "./module/documents/bind.mjs";
import { registerTokenHud } from "./module/apps/token-hud.mjs";
// THE GLANCE (0.19.0): the hover card beside a token, what anyone standing near could see.
import { registerGlance, hideGlance } from "./module/canvas/glance.mjs";
// TARGET WHAT IS INSIDE A TEMPLATE (0.26.0)
import { registerAreaTargets, targetInside } from "./module/canvas/area-targets.mjs";
import { SwCharacterSheet } from "./module/apps/actor-sheet.mjs";
import { SwNpcSheet } from "./module/apps/npc-sheet.mjs";
import { SwPartySheet } from "./module/apps/party-sheet.mjs";
import { SwItemSheet } from "./module/apps/item-sheet.mjs";
import { SwChargen, promptForChoice } from "./module/apps/chargen.mjs";
// NAMING A LORE (0.18.0): the field asked when a Lore lands on a sheet unnamed.
import { askToNameLore } from "./module/apps/lore-name.mjs";
import { loadChargenContent } from "./module/helpers/chargen-data.mjs";
import { SwCheck } from "./module/dice/check.mjs";
import { SwDamage } from "./module/dice/damage.mjs";
import { AttackCoordinator, HOOK as ATTACK_HOOK } from "./module/combat/attack-coordinator.mjs";
// 0.52.0: a row's parts go on when a part's Strike has resolved.
import { registerPartsChain } from "./module/documents/parts.mjs";
import { SwCombatPrompt } from "./module/apps/combat-prompt.mjs";
// THE CONTENT LOOP (0.8.0): the open world's compendia synced from the pack sources on disk, no
// restart (content-loop brief; rulings 115 to 117). The window, and the two reads the load offer makes.
import { ContentSync } from "./module/apps/content-sync.mjs";
import { fetchContentIndex, planContentSync, formatWhen, announceConditions } from "./module/helpers/content-sync.mjs";
import { registerHandlebarsHelpers, preloadTemplates } from "./module/helpers/handlebars.mjs";
import {
  loadConstellationIndex, refreshConstellationRegistry, checkContent, checkSceneGrid, rulesVersion,
  loadChassisIndex, invalidateChassisIndex, chassisByName,
  invalidateBasicActions, loadBasicActions, loadTerrainKinds, unarmedStrikeData, findNative,
  // THE CONDITIONS (0.33.0): the workbook's rows, the palette's list, and putting them to work.
  loadConditions, conditionsReady, applyConditions, statusEffectList
} from "./module/helpers/content.mjs";
// THE UNARMED STRIKE (0.29.0): who already has a natural weapon, for the one-time gift, and the
// one client that gives it.
import { hasNaturalWeapon } from "./module/data/items/weapon-traits.mjs";
import { isElected } from "./module/helpers/authority.mjs";

/* -------------------------------------------- */
/*  Init                                        */
/* -------------------------------------------- */

Hooks.once("init", async () => {
  console.log("STARWROUGHT | Lighting the sky.");

  globalThis.starwrought = game.starwrought = {
    config: SW,
    SwActor,
    SwItem,
    SwCheck,
    SwDamage,
    documents: { SwActor, SwItem, SwCombat, SwCombatant },
    applications: { SwCharacterSheet, SwNpcSheet, SwPartySheet, SwItemSheet, SwChargen },
    /** Open the creation wizard on an Actor: `game.starwrought.chargen(actor)`. */
    chargen: actor => new SwChargen(actor).render({ force: true }),
    /**
     * The attack flow (0.5.0): declare, commit, reveal, roll, resolve. `game.starwrought.attacks.live()`
     * lists the Blows in play; `.declare(...)`, `.request(...)` and `.rollFor(...)` are the verbs the
     * sheets, the prompt and the cards use; `.Workflow` is the state model.
     */
    attacks: AttackCoordinator,
    combatPrompt: SwCombatPrompt,
    /**
     * Sync content (0.8.0): open the window that brings this world's compendia level with the
     * pack sources `node assets/build_all.mjs --content` wrote, for a macro or the console. GM only.
     */
    syncContent: () => ContentSync.open(),
    /**
     * Target what is inside a template (0.26.0): the tokens inside the Region given (else the
     * selected Regions, else your newest template) become your targets, for the next Strike or
     * Cast to declare at. `game.starwrought.targetInside(region)`.
     */
    targetInside,
    /**
     * The row the system runs for a `[RESOLVE <word>]` word (0.40.0), for a macro:
     * `await game.starwrought.findNative(actor, "recenter")` is the Recenter row for that actor
     * (its own copy, else the Basic Maneuver), whatever the row is named. The Recenter Macro uses it.
     */
    findNative,
    /**
     * Awareness (0.48.0): who perceives whom, for a macro or the console. `state(subject, observer)`
     * is the state of the pair now (what is known, and what the light and fog allow), `known` what
     * is known alone, `facts` both with their sources; `viewers()` and `view(token, viewers)` are
     * what this client's screen is drawn from. `set(scene, operations)` and `clearScene(scene)`
     * are the GM's hand, and `open(token)` the GM's window.
     */
    awareness: {
      state: stateBetween,
      known: knownBetween,
      facts: pairFacts,
      viewers: viewersFor,
      view: viewOfToken,
      set: requestAwareness,
      clearScene: clearSceneAwareness,
      open: token => SwAwarenessWindow.open(token)
    },
    /** Which Player's Handbook the shipped content was built from. */
    rules: rulesVersion
  };
  CONFIG.STARWROUGHT = SW;

  /* Documents */
  CONFIG.Actor.documentClass = SwActor;
  CONFIG.Item.documentClass = SwItem;
  CONFIG.Combat.documentClass = SwCombat;
  CONFIG.Combatant.documentClass = SwCombatant;

  /* Data models */
  CONFIG.Actor.dataModels = {
    character: SwCharacterData,
    npc: SwNpcData,
    // The party (0.7.0): members, the session, the last Milestone award and the GM's notes; every
    // number about a member is read live from the member, never stored here.
    [SW.PARTY_TYPE]: SwPartyData
  };
  CONFIG.Item.dataModels = {
    constellation: SwConstellationData,
    talent: SwTalentData,
    chassis: SwChassisData,
    weapon: SwWeaponData,
    armor: SwArmorData,
    shield: SwShieldData,
    gear: SwGearData,
    action: SwActionData
  };

  /* Labels and icons */
  CONFIG.Actor.typeLabels = {
    character: "STARWROUGHT.Type.character",
    npc: "STARWROUGHT.Type.npc",
    [SW.PARTY_TYPE]: "STARWROUGHT.Type.party"
  };
  CONFIG.Item.typeLabels = {
    constellation: "STARWROUGHT.Type.constellation",
    talent: "STARWROUGHT.Type.talent",
    chassis: "STARWROUGHT.Type.chassis",
    weapon: "STARWROUGHT.Type.weapon",
    armor: "STARWROUGHT.Type.armor",
    shield: "STARWROUGHT.Type.shield",
    gear: "STARWROUGHT.Type.gear",
    action: "STARWROUGHT.Type.action"
  };
  /* Token resource bars. Vigor replaced Hit Points in PHB v4.10; Wounds are per Zone now, so the
     old numeric `wounded` is gone from the list. */
  CONFIG.Actor.trackableAttributes = {
    character: { bar: ["vigor"], value: ["level", "dying", "heroPoints.value", "loadStrain", "actions.value"] },
    npc: { bar: ["vigor"], value: ["level", "dying", "actionsPerRound", "thresholds.evade", "thresholds.guard"] },
    // A party has no bar and no value to track: nothing draws or counts its token (0.7.0).
    [SW.PARTY_TYPE]: { bar: [], value: [] }
  };

  /* Conditions, as toggleable token statuses. The static id is the one SwActor#setCondition creates
     under too, so a status set by the rules and one toggled from the palette are one effect (0.5.1).
     Built here from the Conditions the system ships with, since this hook cannot wait for a file;
     built again once the Conditions workbook's rows are registered (0.33.0; `loadConditions`
     below and `applyConditions` at ready), when a Condition a row made joins the palette. */
  CONFIG.statusEffects = statusEffectList();
  CONFIG.specialStatusEffects.DEFEATED = "dead";
  CONFIG.specialStatusEffects.BLIND = "blinded";

  /* Sheets */
  const { Actors, Items } = foundry.documents.collections;
  Actors.registerSheet(SW.SYSTEM_ID, SwCharacterSheet, {
    types: ["character"], makeDefault: true, label: "STARWROUGHT.Sheet.character"
  });
  Actors.registerSheet(SW.SYSTEM_ID, SwNpcSheet, {
    types: ["npc"], makeDefault: true, label: "STARWROUGHT.Sheet.npc"
  });
  Actors.registerSheet(SW.SYSTEM_ID, SwPartySheet, {
    types: [SW.PARTY_TYPE], makeDefault: true, label: "STARWROUGHT.Sheet.party"
  });
  Items.registerSheet(SW.SYSTEM_ID, SwItemSheet, {
    makeDefault: true, label: "STARWROUGHT.Sheet.item"
  });

  /* Dice */
  CONFIG.Dice.rolls = [Roll];

  registerSettings();
  registerMovementTracking(); // the round's hooks and cards first, then the drag and the Intercept
  registerTrackerReadout();
  registerAudit();
  registerReachRings();
  registerAuras(); // AURAS (0.5.1)
  // TERRAIN ON THE MAP (0.15.0): before the Token schema is built, since core embeds the terrain
  // data in a token's movement history.
  CONFIG.Token.movement.TerrainData = SwTerrainData;
  registerDifficultTerrain();
  registerConcealment(); // 0.48.0: fog, smoke and brush, as a Region behavior
  registerTerrain();
  registerStrideRuler();
  registerTargeting();
  registerBind();
  registerBindSync();
  // AWARENESS (0.48.0): the rule engine asks this reader how a roll's two parties perceive each
  // other (rules/engine.mjs is pure and knows no token; rules/scene.mjs is its Foundry side).
  setPairReader(awarenessPairFor);
  registerAwarenessRecords(); // the records' housekeeping
  registerAwarenessDisplay(); // and each client's own screen: the Token class, the badge, the markers
  registerPerception(); // what the map tells of a pair: the light, a Concealment Region, the walls
  registerExposedStatuses();
  registerTokenHud();
  registerGlance(); // THE GLANCE (0.19.0)
  registerAreaTargets(); // TARGET WHAT IS INSIDE A TEMPLATE (0.26.0)
  registerHandlebarsHelpers();
  // THE TERRAIN KINDS (0.18.0): the roster's terrainKinds block, from content/terrain.json, into
  // the registry before the world's regions are built, so a Kind select, the overlay and the ruler
  // read the roster's names (helpers/content.mjs; re-read after a content sync). Fetched beside
  // the Constellation index, since neither waits on the other (0.18.1).
  // THE CONDITIONS (0.33.0): content/conditions.json, the Conditions workbook's rows, read beside
  // them and always past the cache. Foundry does not wait for this hook, so `ready` waits for the
  // read itself (`conditionsReady`) before anything is done with the world.
  await Promise.all([loadTerrainKinds(), loadConstellationIndex(), loadConditions()]);
  await preloadTemplates();
});

/* -------------------------------------------- */
/*  Ready                                       */
/* -------------------------------------------- */

Hooks.once("ready", async () => {
  // THE CONDITIONS (0.33.0), first: the read that init began is finished, the palette's list is
  // rebuilt, and every creature that has a Condition is prepared again, since the world's Actors
  // may have been prepared before the workbook's rows were known. A file that could not be read is
  // said here, to the GM, where a notification can be seen.
  await conditionsReady();
  applyConditions();
  await refreshConstellationRegistry();
  // The chassis by name, for the sheet's locked fields to explain themselves.
  await loadChassisIndex();
  try {
    await migrateWorld();
  } catch (err) {
    // Not stamped, so it runs again next load; the rest of ready still happens.
    console.error("STARWROUGHT | world migration failed", err);
  }
  // TALENT MANEUVERS (0.16.0): a Talent whose rules name a Maneuver the character does not own yet
  // (a Sync content refresh fires no createItem; a world built before 0.16.0) is granted now.
  if (game.user.isGM) {
    SwItem.grantMissingManeuvers().catch(err => console.error("STARWROUGHT | Talent Maneuvers could not be granted", err));
  }
  await checkContent();
  Hooks.on('canvasReady', checkSceneGrid);
  checkSceneGrid();
  checkForStaleAssets();
  Hooks.on("createItem", onCreateItem);
  Hooks.on("deleteItem", onDeleteItem);

  // The attack flow's channel (system.json declares `"socket": true`). Every mutation of a
  // declared Blow is a request to its coordinator (the active GM, else the attacker's user) and
  // every change comes back as a state broadcast; the handler sorts the three message types.
  // Then the live Blows are rebuilt from the chat log: every card whose
  // `flags.starwrought.attackWorkflow.phase` is neither complete nor cancelled and whose attack is
  // not expired (0.23.0: declared in a Combat that still exists, or held by another connected
  // user), with this client's private commitments restored from its own `attackPrivate` setting.
  // One system socket, three listeners: `damage:*` (a player's Apply on a creature they cannot
  // write), `reroll:*` (a die read again on the GM's client) and `expose:*` (a Zone one side
  // chooses on the other side's body), all 0.5.3, go to chat.mjs; `party:*` (a player's Take from
  // the party's loot or Give to the party, 0.7.1) goes to party-socket.mjs; everything else to
  // the attack coordinator.
  // `rules:*` (0.18.1: a rule's mark the resolving client may not write, handed to one that may)
  // goes to module/rules/scene.mjs.
  game.socket.on(`system.${SW.SYSTEM_ID}`, (message, senderId) => {
    const type = String(message?.type ?? "");
    // `give:*` (0.22.0): a Maneuver's result given to another player's character, on a client that may write it.
    // `effect:*` (0.32.0): what a Maneuver puts on another creature, written on the client that may write it.
    // `content:conditions` (0.33.0): the GM's Sync content has read the Conditions again; so does
    // this client, from the file itself (the message carries nothing to trust).
    if (type === "content:conditions") {
      return loadConditions({ fresh: true }).catch(err => console.error("STARWROUGHT | the Conditions could not be reloaded", err));
    }
    if (/^(damage|reroll|expose|give|effect):/.test(type)) return onChatSocket(message, senderId);
    if (/^party:/.test(type)) return onPartySocket(message, senderId);
    if (/^rules:/.test(type)) return onRulesSocket(message, senderId);
    // `awareness:*` (0.48.0): what one creature knows of another, written on the active GM's client.
    if (/^awareness:/.test(type)) return onAwarenessSocket(message, senderId);
    return AttackCoordinator.onSocket(message, senderId);
  });
  // A rerolled resolution card (0.5.3): the attack card that carried its outcome follows it.
  Hooks.on("starwrought.reroll", data => AttackCoordinator.noteReroll(data));
  AttackCoordinator.register();
  // The Combat Prompt listens for the attack flow's state events and opens for whoever must act.
  SwCombatPrompt.register();
  try {
    await AttackCoordinator.rebuild();
  } catch (err) {
    console.error("STARWROUGHT | the live attacks could not be rebuilt", err);
  }

  // The Basic Actions list and the Exploration Mode Activities list (0.7.2) are memoised. Forget
  // both whenever an unowned action changes, so a GM's new, edited, re-flagged or deleted Basic
  // Action or Activity reaches the sheets without a reload, whether or not a sheet is open. Owned
  // copies are a character's own and never in either list, so they do not count.
  // HELD FROM READY ON, AND READ AGAIN AS SOON AS IT IS FORGOTTEN (0.53.0; the review): the attack
  // coordinator, the ruler and the drag's hook price a Strike, a Cast and a drag with no read
  // (`nativeTraitsNow`), from the Basic Maneuvers as they are held. Through the first cut nothing
  // loaded the list until a character sheet was opened, so on a client that had opened none the
  // coordinator fell back to the traits the system keeps for the word while the declarer read the
  // row, and the two could disagree about a world Strike or Cast row that carries other traits.
  const holdBasicActions = () => loadBasicActions().catch(err => console.error("STARWROUGHT | the Basic Maneuvers could not be read", err));
  holdBasicActions();
  for (const hook of ["createItem", "updateItem", "deleteItem"]) {
    Hooks.on(hook, item => {
      if (item.parent) return;
      if (item.type === "action") { invalidateBasicActions(); invalidateExplorationActivities(); holdBasicActions(); }
      // A GM's new or edited world chassis is read on the next sheet render.
      if (item.type === "chassis") { invalidateChassisIndex(); loadChassisIndex(); }
    });
  }

  // The road roll remembered (0.7.3, ruling 108): every check this client posts a card for is
  // offered to the party helpers, which keep the one that is the roller's Activity's roll on the
  // roller's own character. Registered here, once, beside the cache it reads.
  registerRoadHooks();
  registerEffectsHooks();   // CHARACTER EFFECTS (0.16.0): an encounter-long custom effect ends with its Combat.
  registerGiveCards();      // 0.22.0: a check card's Give button follows the give card that answers it.
  registerApplyCards();     // 0.32.0: a check card's Apply button follows the record card that answers it.
  registerRuleOfferCards(); // 0.25.0: a card's rule buttons follow the roller's used Effects and limits.
  registerPartsChain(ATTACK_HOOK, actor => SwItem.continueParts(actor)); // 0.52.0: the next part, once a part's Strike has resolved.
  registerGainControlCards(); // 0.27.0: a Gain Control card's button follows the Bind, and a request its answer.
  registerCheckRequestCards(); // 0.34.0: a check's request follows the cards that answer it; the GM's client posts an adversary's result.
  registerAwarenessSettling(); // 0.48.0: the GM's client settles a Seek, a Hide and a Point Out against every creature concerned.
  registerAwarenessRequestCards(); // 0.48.0: an adversary's Seek or Hide follows the rolls the players make for it.
  registerEncounterEndCards(); // 0.48.0: the end-of-encounter card follows its "Reveal all".

  // THE CONTENT LOOP (0.8.0): with the migration done and everything above in place, offer the GM
  // a Sync when the sources on disk are newer than what this world last synced. Not awaited: the
  // dialog waits on the GM, and nothing in ready depends on the answer.
  offerContentSync();
});

/* -------------------------------------------- */
/*  The content loop (0.8.0)                    */
/* -------------------------------------------- */

/**
 * The offer at load (content-loop brief, Agent B item 6; ruling 115). The GM's client reads
 * `packs/_source/index.json`; when its `build` is not the one the world last synced
 * (`contentBuild`), the plan is computed. An empty plan (a fresh world whose compiled packs
 * already match the sources, or a build that changed nothing) is recorded silently, so nobody is
 * nagged over a rerun; otherwise one confirm names the counts and opens Sync content on Yes. No
 * does nothing, and the question comes again at the next load, since nothing was recorded. Every
 * failure is logged and the world loads: no index is the common case on a checkout that has never
 * run the content build.
 */
async function offerContentSync() {
  if (!game.user.isGM) return;
  try {
    const index = await fetchContentIndex({ notify: false });
    if (!index?.build) return;
    const synced = game.settings.get(SW.SYSTEM_ID, "contentBuild");
    if (index.build === synced) return;
    const plan = await planContentSync(index);
    // No pack has work: recorded silently. When the CONDITIONS are what moved (0.33.0; the
    // review), there is still something to do and it needs no question: this client read the new
    // file as it loaded, and every connected player is told to read it too. Without this a GM
    // who reloaded after `sync_conditions.cmd` left the players on the old lines, with nothing
    // on screen to say so.
    //
    // BUT NOT WHEN CHARACTERS HOLD OLDER COPIES (0.50.0; found by the live drive of the content
    // release). A release installs the packs already compiled, so no pack ever has work on a
    // server, and through 0.49.2 the build was recorded here in silence while every character's
    // owned Talents and Maneuvers stayed as they were: the GM was never asked, and only a visit to
    // Settings > STARWROUGHT > Sync content refreshed them. Copies that differ from the index are
    // work, and they are offered below in words of their own.
    const packWork = plan.packs.some(p => p.work > 0);
    const staleCopies = plan.copies?.count ?? 0;
    if (!packWork && !staleCopies) {
      await game.settings.set(SW.SYSTEM_ID, "contentBuild", plan.build);
      await game.settings.set(SW.SYSTEM_ID, "contentStamp", plan.stamp);
      if (plan.conditions?.changed) {
        await announceConditions(plan.conditions.build);
        console.log(`STARWROUGHT | the Conditions moved (build ${plan.conditions.build.slice(0, 8)}); every connected client was told to read them again.`);
      } else {
        console.log(`STARWROUGHT | the compendia already match the content build ${plan.build.slice(0, 8)}; recorded.`);
      }
      return;
    }
    const yes = await foundry.applications.api.DialogV2.confirm({
      window: { title: game.i18n.localize("STARWROUGHT.Content.offerTitle"), icon: "fa-solid fa-rotate" },
      content: packWork
        ? `<p>${game.i18n.format("STARWROUGHT.Content.offerBody", {
          when: foundry.utils.escapeHTML(formatWhen(plan.stamp)),
          create: plan.counts.create, update: plan.counts.update, delete: plan.counts.delete
        })}</p>`
        : `<p>${game.i18n.format("STARWROUGHT.Content.offerCopies", {
          when: foundry.utils.escapeHTML(formatWhen(plan.stamp)),
          count: staleCopies, actors: plan.copies.actorCount,
          names: foundry.utils.escapeHTML(plan.copies.names.join(", "))
        })}</p>`,
      rejectClose: false
    });
    if (yes) await ContentSync.open({ plan });
  } catch (err) {
    // Sources built for a newer release than this client is running: say so, where a GM sees it.
    if (err?.swVersionMismatch) ui.notifications.warn(err.message, { permanent: true });
    console.error("STARWROUGHT | the content sync offer failed", err);
  }
}

/* -------------------------------------------- */
/*  World migration                             */
/* -------------------------------------------- */

/**
 * The Callings table before and after PHB v4.11, by lowercased name: `perLevel` is the v4.10
 * "Vigor/lvl" column a character stored, `opening` the v4.11 "Opening Vigor" that replaces it.
 * Only the 0.6.0 migration reads this; the live numbers are the chassis compendium's.
 */
const LEGACY_CALLING_VIGOR = Object.freeze({
  berserker: { perLevel: 4, opening: 12 },
  ambusher: { perLevel: 2, opening: 8 },
  hunter: { perLevel: 3, opening: 10 },
  bravo: { perLevel: 3, opening: 10 },
  weaponmaster: { perLevel: 3, opening: 10 }
});

/**
 * One-time changes to stored data, run by the first GM to open the world on a newer release and
 * recorded in the `systemVersion` world setting so they never run twice. The setting is stamped
 * every time the check runs, a brand-new world included, so the next load compares two versions
 * and touches nothing.
 *
 * 0.4.0 (PHB v4.10, sync report ruling 41): Speed moved from the five-foot scale to feet per Move
 * on the one-foot grid, so a stored Speed of 15 or more is a v3.x value and becomes a quarter of
 * itself (a Human's 25 is 6). Done once, here, rather than in `migrateData`, which ran on every
 * load and every write and so made 15 a ceiling no Speed could be typed past. The stored value is
 * read from `_source`, which `migrateData` no longer touches.
 *
 * 0.6.0 (PHB v4.11, ruling R6): a Calling's Vigor became Opening Vigor, added once at 1st level,
 * where it had been a per-level number. See LEGACY_CALLING_VIGOR.
 *
 * 0.10.1: token bars left on `hp` by the 0.6.0 rename point at `vigor`.
 *
 * 0.11.0 (PHB v4.21): what `migrateData` reads across on every load is written down once, so the
 * stored documents say what the models say: a `deferred` count becomes `comets`; a Scale armor
 * piece becomes Lamellar and a weapon's Combat Style field goes; an adversary Zone's material
 * goes. Counted and said once.
 *
 * 0.12.0 (ruling 159): the standing stance is gone. The `stance` field every actor carried from
 * 0.4.2 is deleted from the stored documents (the model already drops it on read), since no
 * Defense is ever chosen by the system: every one is committed in the Combat Prompt. (The 0.4.1
 * step that moved a Reaction stance to its Defense, and the 0.11.0 step's stance line, went with
 * the field.)
 *
 * 0.29.0 (ruling 294; Mike, by question: "Give every character one now"): every character that
 * has no natural weapon is given the Equipment compendium's Unarmed Strike, so an empty-handed
 * character has something to Strike with. The world's characters first, then the unlinked tokens
 * that still lack one (a token drawn from a character that has just been given one already has
 * it). New characters get theirs at creation (documents/actor.mjs). When the compendium cannot be
 * read the step says so and the stamp stops at 0.28.0, so the next load tries that step again.
 */
async function migrateWorld() {
  if (!game.user.isGM) return;
  const done = game.settings.get(SW.SYSTEM_ID, "systemVersion") || "0.0.0";
  // Each step runs once, for a world last opened under a version older than the one it names.
  const needs = version => foundry.utils.isNewerVersion(version, done);
  if (!needs("0.4.0") && !needs("0.5.1") && !needs("0.6.0") && !needs("0.10.1") && !needs("0.11.0") && !needs("0.12.0") && !needs("0.18.1") && !needs("0.29.0") && !needs("0.33.0") && !needs("0.40.1")) {
    // Nothing to change, but the stamp still names the release the world last ran under.
    if (done !== game.system.version) await game.settings.set(SW.SYSTEM_ID, "systemVersion", game.system.version);
    return;
  }

  let count = 0;
  if (needs("0.4.0")) {
    const quarter = value => {
      if ((typeof value !== "number") || (value < LEGACY_SPEED_FLOOR)) return null;
      return migrateSpeed(value);
    };

    // An adversary stores its own Speed at the top; a character's is its Ancestry's.
    for (const actor of game.actors) {
      const path = actor.type === "npc" ? "system.speed" : "system.details.ancestry.speed";
      const next = quarter(foundry.utils.getProperty(actor._source, path));
      if (next === null) continue;
      await actor.update({ [path]: next });
      count++;
    }

    // Chassis Items in the world, and in any Item pack a GM has unlocked (the shipped packs are
    // locked and built on the one-foot grid already).
    const chassis = game.items.filter(i => i.type === "chassis");
    for (const pack of game.packs.filter(p => (p.metadata.type === "Item") && !p.locked)) {
      chassis.push(...(await pack.getDocuments({ type: "chassis" })));
    }
    for (const item of chassis) {
      const next = quarter(item._source.system?.speed);
      if (next === null) continue;
      await item.update({ "system.speed": next });
      count++;
    }
  }

  // 0.5.1: Exposed became four token statuses (Exposed: Head, Torso, Arms, Legs), mirrors of the
  // Zones, so a Zone already open when the world last closed gets its status now. The same pass
  // brings every condition effect under the static id the token palette looks for: before 0.5.1
  // the rules created them under random ids, so the palette showed a Spent or Bound creature as
  // having neither and a click there laid a twin beside the first. Twins go; the survivor is
  // recreated under the static id with its data intact. Unlinked tokens carry their own actors,
  // so every scene is walked.
  let exposed = 0;
  let normalised = 0;
  let auras = 0;
  if (needs("0.5.1")) {
    const actors = [...game.actors];
    for (const scene of game.scenes) {
      for (const token of scene.tokens) if (!token.actorLink && token.actor) actors.push(token.actor);
    }
    for (const actor of actors) {
      if (!actor.system?.zones) continue;
      for (const [zone, conditionId] of Object.entries(SW.ZONE_CONDITIONS)) {
        const on = !!actor.system.zones[zone]?.exposed;
        if (on === !!actor.statuses?.has(conditionId)) continue;
        await actor.setCondition(conditionId, on);
        exposed++;
      }
      normalised += await normaliseConditionEffects(actor);
    }

    // A Talent or Maneuver owned before the Aura field existed carries no range, while its
    // compendium copy now may (the Aura column, 0.5.1). The compendium's aura is copied onto every
    // owned copy that has none of its own, matched by plain name within the pack of its type, so
    // a Torchbearer's 15 feet reach the sheet without the Talent being dragged on again.
    const auraByName = new Map();
    for (const packId of [`${SW.SYSTEM_ID}.talents`, `${SW.SYSTEM_ID}.actions`]) {
      const pack = game.packs.get(packId);
      if (!pack) continue;
      for (const doc of await pack.getDocuments()) {
        const range = doc.system?.aura?.range;
        if (!Number.isFinite(range) || (range <= 0)) continue;
        auraByName.set(`${doc.type}|${SW.plainName(doc.name)}`, foundry.utils.deepClone(doc.system.aura));
      }
    }
    for (const actor of actors) {
      const updates = [];
      for (const item of actor.items) {
        if (!["talent", "action"].includes(item.type)) continue;
        if (Number.isFinite(item._source.system?.aura?.range)) continue;
        const aura = auraByName.get(`${item.type}|${SW.plainName(item.name)}`);
        if (aura) updates.push({ _id: item.id, "system.aura": aura });
      }
      if (!updates.length) continue;
      await actor.updateEmbeddedDocuments("Item", updates);
      auras += updates.length;
    }
  }

  // 0.6.0 (PHB v4.11): a Calling's Vigor is Opening Vigor, added once at 1st level, where it was
  // a per-level number. A character whose stored value is the old table's for the Calling it
  // names takes that Calling's Opening Vigor: the shipped chassis index's number when the index
  // has moved with the book, else the table's. A value the GM typed by hand is left alone
  // (ruling R6). Vigor itself needs no write: prepareDerivedData clamps it to the new maximum on
  // the next render. Unlinked tokens carry their own actors, so every scene is walked.
  let openings = 0;
  if (needs("0.6.0")) {
    const actors = [...game.actors];
    for (const scene of game.scenes) {
      for (const token of scene.tokens) if (!token.actorLink && token.actor) actors.push(token.actor);
    }
    for (const actor of actors) {
      if (actor.type !== "character") continue;
      const calling = foundry.utils.getProperty(actor._source, "system.details.calling") ?? {};
      const legacy = LEGACY_CALLING_VIGOR[String(calling.name ?? "").trim().toLowerCase()];
      if (!legacy || (Number(calling.vigor) !== legacy.perLevel)) continue;
      const shipped = chassisByName(calling.name);
      const indexed = Number(shipped?.system?.vigor ?? shipped?.system?.hp);
      // An index still printing the per-level number has not moved with the book; the table has.
      const opening = (Number.isFinite(indexed) && (indexed > 0) && (indexed !== legacy.perLevel))
        ? indexed : legacy.opening;
      await actor.update({ "system.details.calling.vigor": opening });
      openings++;
    }
  }

  // 0.10.1: a token bar left on `hp` drew nothing since 0.6.0 renamed Hit Points to Vigor; the
  // actor data moved then and the token bars did not. Prototype tokens and every scene's tokens
  // with a bar on `hp` point it at `vigor`. (Found on Hrolda's token while building the HUD's
  // action counter, 2026-11-04.)
  let bars = 0;
  if (needs("0.10.1")) {
    const retarget = doc => {
      const changes = {};
      for (const bar of ["bar1", "bar2"]) if (doc?.[bar]?.attribute === "hp") changes[`${bar}.attribute`] = "vigor";
      return changes;
    };
    for (const actor of game.actors) {
      const changes = retarget(actor.prototypeToken);
      if (foundry.utils.isEmpty(changes)) continue;
      await actor.update(Object.fromEntries(Object.entries(changes).map(([k, v]) => [`prototypeToken.${k}`, v])));
      bars++;
    }
    for (const scene of game.scenes) {
      const updates = [];
      for (const token of scene.tokens) {
        const changes = retarget(token);
        if (!foundry.utils.isEmpty(changes)) updates.push({ _id: token.id, ...changes });
      }
      if (!updates.length) continue;
      await scene.updateEmbeddedDocuments("Token", updates);
      bars += updates.length;
    }
  }

  // 0.11.0 (PHB v4.21): the stored shapes the models now read across, written down. The models'
  // migrateData has already turned each of these on the way in, so the write is what the document
  // already says, from `_source` so a value the model cleaned is still seen.
  let v421 = 0;
  if (needs("0.11.0")) {
    for (const actor of game.actors) {
      if (actor.type === SW.PARTY_TYPE) continue;
      const src = actor._source.system ?? {};
      const changes = {};
      if (src.deferred !== undefined) {
        changes["system.comets"] = Number(src.comets ?? src.deferred) || 0;
        changes["system.-=deferred"] = null;
      }
      if (actor.type === "npc") {
        for (const [zone, z] of Object.entries(src.zones ?? {})) {
          if (z && (typeof z === "object") && ("material" in z)) changes[`system.zones.${zone}.-=material`] = null;
        }
      }
      if (!foundry.utils.isEmpty(changes)) {
        await actor.update(changes);
        v421++;
      }
      const items = [];
      for (const item of actor.items) {
        const s = item._source.system ?? {};
        if ((item.type === "armor") && (s.material in SW.LEGACY_ARMOR_TYPES)) items.push({ _id: item.id, "system.material": SW.LEGACY_ARMOR_TYPES[s.material] });
        else if ((item.type === "weapon") && (s.style !== undefined)) items.push({ _id: item.id, "system.-=style": null });
      }
      if (items.length) {
        await actor.updateEmbeddedDocuments("Item", items);
        v421 += items.length;
      }
    }
    for (const item of game.items) {
      const s = item._source.system ?? {};
      if ((item.type === "armor") && (s.material in SW.LEGACY_ARMOR_TYPES)) {
        await item.update({ "system.material": SW.LEGACY_ARMOR_TYPES[s.material] });
        v421++;
      } else if ((item.type === "weapon") && (s.style !== undefined)) {
        await item.update({ "system.-=style": null });
        v421++;
      }
    }
  }

  // 0.12.0 (ruling 159): the `stance` field goes from every stored actor. The model drops it on
  // read, so `_source` never shows it; the deletion is sent for every non-party actor and is a
  // no-op where the database already lacks it.
  let stanceless = 0;
  if (needs("0.12.0")) {
    for (const actor of game.actors) {
      if (actor.type === SW.PARTY_TYPE) continue;
      await actor.update({ "system.-=stance": null });
      stanceless++;
    }
  }

  // 0.18.1: a Lore template Constellation left on a character from before 0.18.0 (the 0.17.0
  // wizard's auto-spend) is named "Lore (unnamed)" on the Item, once, so every list of a
  // character's Constellations (the sheet, the party's Skills grid, whatever comes next) prints
  // the Item's name as it prints any other's; its slug stays the template's, which is what the
  // Constellations row's "Name this Lore" control keys on. Nothing is named for the player.
  let unnamedLores = 0;
  if (needs("0.18.1")) {
    const label = game.i18n.localize("STARWROUGHT.Sheet.loreUnnamed");
    const actors = [...game.actors];
    for (const scene of game.scenes) {
      for (const token of scene.tokens) if (!token.actorLink && token.actor) actors.push(token.actor);
    }
    for (const actor of actors) {
      if (actor.type !== "character") continue;
      const updates = actor.items
        .filter(i => (i.type === "constellation") && (SW.constellationSlugOf(i) === SW.LORE_TEMPLATE_SLUG) && (i.name !== label))
        .map(i => ({ _id: i.id, name: label }));
      if (!updates.length) continue;
      await actor.updateEmbeddedDocuments("Item", updates, { swAnnounced: true });
      unnamedLores += updates.length;
    }
  }

  // 0.29.0 (ruling 294): the Unarmed Strike for every character that has no natural weapon.
  let fists = 0;
  let fistMissing = false;
  // This is the first step that CREATES documents, and every GM client that loads the world runs
  // `migrateWorld`: two GMs opening it together would each see no fist and each give one. So the
  // elected client alone gives (helpers/authority.mjs: the active GM), and any other GM leaves the
  // stamp short, as when the pack cannot be read, so that a later load of its own tries the step
  // again and finds the fists already there.
  let fistDeferred = false;
  if (needs("0.29.0") && !isElected()) {
    fistDeferred = true;
  } else if (needs("0.29.0")) {
    let fist = null;
    try {
      fist = await unarmedStrikeData();
    } catch (error) {
      console.warn("STARWROUGHT | the Unarmed Strike could not be read from the Equipment compendium:", error);
    }
    if (!fist) {
      fistMissing = true;
    } else {
      // `swAuto`: the system's own gift, so nothing the creation hooks ask of a player is asked.
      const give = async actor => {
        if ((actor?.type !== "character") || hasNaturalWeapon(actor.items)) return;
        await actor.createEmbeddedDocuments("Item", [foundry.utils.deepClone(fist)], { swAnnounced: true, swAuto: true });
        fists++;
      };
      for (const actor of game.actors) await give(actor);
      for (const scene of game.scenes) {
        for (const token of scene.tokens) if (!token.actorLink && token.actor) await give(token.actor);
      }
    }
  }

  // 0.33.0 (ruling 333): an effect that is merely CALLED by the name of a Condition a row of the
  // Conditions workbook made becomes that Condition's own. Through 0.32.1 Supine was a named
  // Effect, an ActiveEffect called "Supine" with no status, which a Maneuver's `[EFFECT APPLY:
  // Supine]` put on; now that Supine is a Condition its name is reserved, and such an effect would
  // be read by nothing. The record of who applied it rides across. Only the elected GM client
  // writes, and only once the workbook's rows are registered: with no such Condition known (the
  // Conditions file could not be read) the step is left for the next load.
  let renamed = 0;
  let conditionsDeferred = false;
  if (needs("0.33.0")) {
    const made = Object.values(SW.CONDITIONS).filter(c => !c.builtIn);
    if (!isElected() || !SW.conditionsRegistered()) {
      conditionsDeferred = true;
    } else if (made.length) {
      const adopt = async actor => {
        if (!actor || (actor.type === SW.PARTY_TYPE)) return;
        for (const effect of [...actor.effects]) {
          if (effect.statuses?.size) continue;
          // Only what an `APPLY` line or a hand left as a bare label: an effect that is switched
          // off, or one a GM authored with changes of its own, is theirs and is left as it is
          // (the review of 0.33.0: adopted, a disabled one came back on, and an authored one
          // lost its changes).
          if (effect.disabled || effect.changes?.length) continue;
          const id = SW.conditionIdOf(SW.plainName(String(effect.name ?? "")));
          if (!id || SW.CONDITIONS[id]?.builtIn !== false) continue;
          const record = effect.flags?.[SW.SYSTEM_ID]?.applied ?? null;
          try {
            await actor.setCondition(id, true, record ? { flags: { [SW.SYSTEM_ID]: { applied: record } } } : {}, { force: true });
            await effect.delete({ swAnnounced: true });
            renamed++;
          } catch (error) {
            console.error(`STARWROUGHT | ${actor.name}: the effect "${effect.name}" could not be made the Condition's own`, error);
          }
        }
      };
      for (const actor of game.actors) await adopt(actor);
      for (const scene of game.scenes) {
        for (const token of scene.tokens) if (!token.actorLink && token.actor) await adopt(token.actor);
      }
    }
  }

  // 0.40.1 (rulings 421 and 423): Critically Hit became four token statuses (Critically Hit: Head,
  // Torso, Arms, Legs), mirrors of the Zones' Critical Hit effects, so a Zone whose effect was
  // running when the world last closed gets its status now, as the Exposed Zones got theirs in
  // 0.5.1. A write that puts on what is already on is a no-op, so two GM clients loading together
  // settle on one effect (a status is created under its static id). Unlinked tokens carry their
  // own actors, so every scene is walked.
  let criticals = 0;
  if (needs("0.40.1")) {
    const actors = [...game.actors];
    for (const scene of game.scenes) {
      for (const token of scene.tokens) if (!token.actorLink && token.actor) actors.push(token.actor);
    }
    for (const actor of actors) {
      if (!actor.system?.zones) continue;
      for (const [zone, conditionId] of Object.entries(SW.CRITICAL_CONDITIONS)) {
        const on = !!actor.system.zones[zone]?.critical;
        if (on === !!actor.statuses?.has(conditionId)) continue;
        try {
          await actor.setCondition(conditionId, on);
          criticals++;
        } catch (error) {
          console.error(`STARWROUGHT | ${actor.name}: the Critically Hit status could not be set from the Zone`, error);
        }
      }
    }
  }

  // The stamp names the release the world last ran under. When the Unarmed Strike could not be
  // given (no compendium to read) the stamp stops at the release before it, so the next load runs
  // that one step again and none of the older ones; and so for the Conditions (0.33.0), whose
  // step waits for the workbook's rows.
  if (fistMissing || fistDeferred) {
    const before = "0.28.0";
    await game.settings.set(SW.SYSTEM_ID, "systemVersion", foundry.utils.isNewerVersion(done, before) ? done : before);
    if (fistMissing) {
      const message = game.i18n.format("STARWROUGHT.Migration.unarmedMissing", { version: game.system.version });
      console.warn(`STARWROUGHT | ${message}`);
      ui.notifications.warn(message, { permanent: true });
    }
  } else if (conditionsDeferred) {
    const before = "0.32.1";
    await game.settings.set(SW.SYSTEM_ID, "systemVersion", foundry.utils.isNewerVersion(done, before) ? done : before);
  } else {
    await game.settings.set(SW.SYSTEM_ID, "systemVersion", game.system.version);
  }
  if (criticals > 0) {
    const message = game.i18n.format("STARWROUGHT.Migration.criticallyHit", { version: game.system.version, count: criticals });
    console.log(`STARWROUGHT | ${message}`);
    ui.notifications.info(message);
  }
  if (renamed > 0) {
    const message = game.i18n.format("STARWROUGHT.Migration.conditionsAdopted", { version: game.system.version, count: renamed });
    console.log(`STARWROUGHT | ${message}`);
    ui.notifications.info(message);
  }
  if (fists > 0) {
    const message = game.i18n.format("STARWROUGHT.Migration.unarmed", { version: game.system.version, count: fists });
    console.log(`STARWROUGHT | ${message}`);
    ui.notifications.info(message);
  }
  if (unnamedLores > 0) {
    const message = game.i18n.format("STARWROUGHT.Migration.unnamedLores", { version: game.system.version, count: unnamedLores });
    console.log(`STARWROUGHT | ${message}`);
    ui.notifications.info(message);
  }
  if (stanceless > 0) {
    const message = game.i18n.format("STARWROUGHT.Migration.stanceRemoved", { version: game.system.version, count: stanceless });
    console.log(`STARWROUGHT | ${message}`);
    ui.notifications.info(message);
  }
  if (v421 > 0) {
    const message = game.i18n.format("STARWROUGHT.Migration.v421", { version: game.system.version, count: v421 });
    console.log(`STARWROUGHT | ${message}`);
    ui.notifications.info(message);
  }
  if (bars > 0) {
    const message = game.i18n.format("STARWROUGHT.Migration.tokenBars", { version: game.system.version, count: bars });
    console.log(`STARWROUGHT | ${message}`);
    ui.notifications.info(message);
  }
  if (openings > 0) {
    const message = game.i18n.format("STARWROUGHT.Migration.openingVigor", { version: game.system.version, count: openings });
    console.log(`STARWROUGHT | ${message}`);
    ui.notifications.info(message);
  }
  if (auras > 0) {
    const message = game.i18n.format("STARWROUGHT.Migration.auras", { version: game.system.version, count: auras });
    console.log(`STARWROUGHT | ${message}`);
    ui.notifications.info(message);
  }
  if ((exposed > 0) || (normalised > 0)) {
    const message = game.i18n.format("STARWROUGHT.Migration.exposed", { version: game.system.version, exposed, normalised });
    console.log(`STARWROUGHT | ${message}`);
    ui.notifications.info(message);
  }
  if (count > 0) {
    const message = game.i18n.format("STARWROUGHT.Migration.speed", { version: game.system.version, count });
    console.log(`STARWROUGHT | ${message}`);
    ui.notifications.info(message);
  }
}

/**
 * One effect per condition, under the id the token palette uses (the 0.5.1 migration's second
 * half). For each condition an actor carries: effects that duplicate it are deleted, and the one
 * kept is recreated under `SW.statusEffectId` when it sits under another id, data and all. An
 * effect carrying several statuses is left alone; it is not one of ours.
 * @param {Actor} actor
 * @returns {Promise<number>}  Effects deleted or recreated.
 */
async function normaliseConditionEffects(actor) {
  let changed = 0;
  for (const id of Object.keys(SW.CONDITIONS)) {
    const staticId = SW.statusEffectId(id);
    // The same ownership rule setCondition applies: an authored multi-status effect is not ours.
    const carrying = actor.effects.filter(e => e.statuses?.has(id) && ((e.id === staticId) || (e.statuses.size === 1)));
    if (!carrying.length) continue;
    const keep = carrying.find(e => e.id === staticId) ?? carrying[0];
    const twins = carrying.filter(e => e !== keep);
    if (twins.length) {
      await actor.deleteEmbeddedDocuments("ActiveEffect", twins.map(e => e.id));
      changed += twins.length;
    }
    if ((keep.id === staticId) || (keep.statuses.size !== 1)) continue;
    const data = keep.toObject();
    data._id = staticId;
    await keep.delete();
    await actor.createEmbeddedDocuments("ActiveEffect", [data], { keepId: true });
    changed++;
  }
  return changed;
}

/**
 * Is this browser running the release the server has?
 *
 * A server behind a caching proxy can hand a browser this week's templates with last week's
 * stylesheet or script: Cloudflare, for one, rewrites Foundry's `no-cache` into a four-hour browser
 * cache. The result looks exactly like a bug in the new release. Foundry reads system.json on the
 * server, so `game.system.version` is always current; the code and every stylesheet each carry
 * their own stamp, and a mismatch means a stale copy, which a hard reload cures.
 *
 * The stylesheets are the `styles` array of system.json (0.10.1: one file per window; see
 * styles/README.md), and each sets `--sw-css-version-<file name>` on :root, so a proxy holding one
 * old file among eleven fresh ones is still caught, and the warning names the file.
 */
function checkForStaleAssets() {
  const server = game.system.version;
  const stale = [];
  if (SW.SYSTEM_VERSION !== server) stale.push(`${game.i18n.localize("STARWROUGHT.Notify.staleCode")} ${SW.SYSTEM_VERSION}`);
  const root = getComputedStyle(document.documentElement);
  for (const entry of game.system.styles ?? []) {
    const src = typeof entry === "string" ? entry : entry.src;
    const stem = src.split("/").pop().replace(/\.css$/, "");
    const css = root.getPropertyValue(`--sw-css-version-${stem}`).trim().replace(/^["']|["']$/g, "");
    if (css !== server) stale.push(`${src.split("/").slice(-2).join("/")} ${css || "?"}`);
  }
  if (!stale.length) return;
  const message = game.i18n.format("STARWROUGHT.Notify.staleAssets", { server, stale: stale.join(", ") });
  console.warn(`STARWROUGHT | ${message}`);
  ui.notifications.warn(message, { permanent: true });
}

/* -------------------------------------------- */
/*  Hooks                                       */
/* -------------------------------------------- */

Hooks.on("renderChatMessageHTML", onRenderChatMessage);

/**
 * The core User Configuration window (Player Name, Avatar, Color, Pronouns, Player Character) is
 * Foundry's, not ours, but it is an ApplicationV2 and fires this hook with its rendered element.
 * The table does not use the Pronouns field (Mike, 2026-10-01), so the row is taken out before
 * anyone sees it. The stored value is untouched, and the row returns the moment this hook goes.
 */
Hooks.on("renderUserConfig", (app, element) => {
  element.querySelector('[name="pronouns"]')?.closest(".form-group")?.remove();
});

/* -------------------------------------------- */
/*  Exposed on the token (0.5.1, T7)             */
/* -------------------------------------------- */

/**
 * The four Exposed statuses are mirrors of `system.zones.<zone>.exposed`, and the mirror runs both
 * ways. `SwActor#setExposed` writes the Zone and then the status; these hooks cover the other
 * paths: a status toggled on the token palette (or deleted from the Effects tab) writes the Zone,
 * and a Zone written directly (Recenter clears them in one update) writes the status. Only the
 * client that made the change acts, so one toggle is one write, and each side checks the other
 * before writing, so the two never chase each other.
 *
 * CRITICALLY HIT (0.40.1; rulings 421, 423 and 425) is the second family that mirrors a Zone, of
 * `system.zones.<zone>.critical`, and runs through the same hooks: `SwActor#setCriticalEffect`
 * writes the Zone and then the status, a status toggled on the token writes the Zone through that
 * method (so the Torso's Off-Guard goes on and off with it, as from the sheet's burst), and a
 * Zone written directly writes the status. A Torso toggle whose Off-Guard is prevented is settled
 * by the method itself: the Zone stays unmarked and the status comes off again.
 *
 * THE EFFECTS TAB'S SWITCH MOVES THE ZONE TOO (0.40.1; the review of the release). A mirror status
 * switched off there used to stay on the sheet as a switched-off row while its Zone stayed open
 * (for Exposed since 0.5.1): no icon on the token, and the Zone's effect still running. Now the
 * switch is one more door to the same Zone: off closes the Zone, which takes the status away, and
 * on opens it. A write of the system's own that switches a row back on finds the Zone already
 * agreeing and does nothing more.
 */
function registerExposedStatuses() {
  // The Zone a mirror status stands for, and which of its two marks: `exposed` or `critical`.
  const mirrorOf = effect => {
    for (const status of effect.statuses ?? []) {
      const record = SW.CONDITIONS[status];
      if (record?.zone) return { zone: record.zone, mark: "exposed" };
      if (record?.criticalZone) return { zone: record.criticalZone, mark: "critical" };
    }
    return null;
  };
  const carryToZone = (effect, on, userId) => {
    if (userId !== game.user.id) return;
    const actor = effect.parent;
    if (!(actor instanceof Actor)) return;
    const mirror = mirrorOf(effect);
    if (!mirror || (!!actor.system?.zones?.[mirror.zone]?.[mirror.mark] === on)) return;
    if (mirror.mark === "exposed") {
      actor.setExposed(mirror.zone, on)
        .catch(err => console.error(`STARWROUGHT | ${actor.name}: the Exposed status could not be carried to the Zone`, err));
      return;
    }
    actor.setCriticalEffect(mirror.zone, on)
      .catch(err => console.error(`STARWROUGHT | ${actor.name}: the Critically Hit status could not be carried to the Zone`, err));
  };
  Hooks.on("createActiveEffect", (effect, options, userId) => carryToZone(effect, true, userId));
  Hooks.on("deleteActiveEffect", (effect, options, userId) => carryToZone(effect, false, userId));
  Hooks.on("updateActiveEffect", (effect, changes, options, userId) => {
    if (!Object.hasOwn(changes ?? {}, "disabled")) return;
    carryToZone(effect, !changes.disabled, userId);
  });

  // The `prevent` rules on the token palette's path (0.13.0): a status toggled from the token or
  // the Effects tab is an ActiveEffect created without SwActor#setCondition, so the same question
  // is asked here, on the creating client, before the document exists. A create that setCondition
  // already checked carries `swChecked`; a create that is not a single Condition is not asked.
  // The hook cannot wait, so the answer is read synchronously from the rules and the card and the
  // mark follow; `preventersFor` reads the index and the scene and writes nothing, and the Skips it
  // read are spent here, at the write, as `conditionPrevented` spends them (0.18.1).
  Hooks.on("preCreateActiveEffect", (effect, data, options, userId) => {
    if (options?.swChecked || (userId !== game.user.id)) return;
    const actor = effect.parent;
    if (!(actor instanceof Actor) || (actor.type === SW.PARTY_TYPE)) return;
    const statuses = [...(effect.statuses ?? [])];
    if (statuses.length !== 1) return;
    const id = statuses[0];
    const config = SW.CONDITIONS[id];
    // (A status that mirrors a Zone, Exposed or Critically Hit, is never prevented here: what
    // may be prevented is asked where the Zone is written, 0.40.1.)
    if (!config || config.mirror || actor.statuses?.has(id)) return;
    const { automatic, marks } = preventersFor(actor, id);
    const preventer = automatic[0];
    if (!preventer) {
      spendSkips(actor, marks);
      // 0.39.0: a Condition whose value drops as rounds pass takes its clock as it goes on, here
      // for one toggled from the token (SwActor#setCondition stamps its own creates).
      const clock = conditionClockFor(actor, id);
      if (clock && !effect.flags?.[SW.SYSTEM_ID]?.[CLOCK_FLAG]) effect.updateSource({ [`flags.${SW.SYSTEM_ID}.${CLOCK_FLAG}`]: clock });
      return;
    }
    sayPrevented(actor, preventer, game.i18n.localize(SW.conditionNameKey(id)))
      .then(() => spendSkips(actor, [...marks, ...(preventer.mark ? [preventer.mark] : [])]))
      .catch(err => console.error(`STARWROUGHT | ${actor.name}: the prevented ${id} could not be said`, err));
    return false;
  });

  // 0.39.0 (ruling 398; the review): a Condition SWITCHED BACK ON from a sheet's Effects tab is
  // an update of `disabled`, which never reaches SwActor#setCondition. Its clock starts again
  // here, on the client making the change: counted from now for a fighter, and cleared for a
  // creature in no fight, so a count from before the switch never catches up in one drop.
  Hooks.on("preUpdateActiveEffect", (effect, changes, options, userId) => {
    if ((userId !== game.user.id) || (changes?.disabled !== false) || !effect.disabled) return;
    const actor = effect.parent;
    if (!(actor instanceof Actor)) return;
    const statuses = [...(effect.statuses ?? [])];
    if ((statuses.length !== 1) || !SW.CONDITIONS[statuses[0]]?.numeric) return;
    const path = `flags.${SW.SYSTEM_ID}.${CLOCK_FLAG}`;
    if (foundry.utils.hasProperty(changes, path)) return;
    const clock = conditionClockFor(actor, statuses[0]);
    if (clock || effect.flags?.[SW.SYSTEM_ID]?.[CLOCK_FLAG]) foundry.utils.setProperty(changes, path, clock);
  });

  Hooks.on("updateActor", (actor, changes, options, userId) => {
    if (userId !== game.user.id) return;
    const zones = changes.system?.zones;
    if (!zones) return;
    for (const [zone, conditionId] of Object.entries(SW.ZONE_CONDITIONS)) {
      if (!("exposed" in (zones[zone] ?? {}))) continue;
      const on = !!actor.system.zones?.[zone]?.exposed;
      if (!!actor.statuses?.has(conditionId) === on) continue;
      actor.setCondition(conditionId, on)
        .catch(err => console.error(`STARWROUGHT | ${actor.name}: the Exposed status could not follow the Zone`, err));
    }
    // And the Critically Hit statuses, off the Zones' `critical` marks (0.40.1).
    for (const [zone, conditionId] of Object.entries(SW.CRITICAL_CONDITIONS)) {
      if (!("critical" in (zones[zone] ?? {}))) continue;
      const on = !!actor.system.zones?.[zone]?.critical;
      if (!!actor.statuses?.has(conditionId) === on) continue;
      actor.setCondition(conditionId, on)
        .catch(err => console.error(`STARWROUGHT | ${actor.name}: the Critically Hit status could not follow the Zone`, err));
    }
  });
}

/**
 * AURAS (0.5.1): the GM's two Token-layer controls. Suppress auras is a toggle on the scene flag
 * `flags.starwrought.aurasSuppressed`: players see no pinned ring until it is released, and the
 * marks themselves are untouched. Clear aura marks is a button: every combatant's Visible marks
 * back to their data defaults, after a confirm. Foundry builds the controls once per canvas, so
 * the toggle reads its state from the flag then; auras.mjs rebuilds them when the flag changes.
 */
Hooks.on("getSceneControlButtons", controls => {
  // TARGET WHAT IS INSIDE A TEMPLATE (0.26.0): a button in the Regions controls, every user's
  // (a player's controls open in template mode), for the selected Region or their newest template.
  const regionTools = controls.regions?.tools;
  if (regionTools) {
    regionTools.swTargetInside = {
      name: "swTargetInside",
      title: "STARWROUGHT.Template.target",
      icon: "fa-solid fa-bullseye",
      order: Object.keys(regionTools).length,
      button: true,
      onChange: () => targetInside()
    };
  }
  const tools = controls.tokens?.tools;
  if (!tools) return;
  // TERRAIN ON THE MAP (0.15.0): every player's own switch for the Difficult terrain overlay
  // (Mike: "players can toggle layers to see what is difficult"); the client setting behind it.
  tools.swShowTerrain = {
    name: "swShowTerrain",
    title: "STARWROUGHT.Terrain.toggle",
    icon: "fa-solid fa-water",
    order: Object.keys(tools).length,
    toggle: true,
    active: terrainShown(),
    onChange: (event, active) => setTerrainShown(active)
  };
  if (!game.user?.isGM) return;
  const order = Object.keys(tools).length;
  tools.swSuppressAuras = {
    name: "swSuppressAuras",
    title: "STARWROUGHT.Aura.suppress",
    icon: "fa-solid fa-circle-xmark",
    order,
    toggle: true,
    active: aurasSuppressed(),
    onChange: (event, active) => setAurasSuppressed(active)
  };
  tools.swClearAuras = {
    name: "swClearAuras",
    title: "STARWROUGHT.Aura.clear",
    icon: "fa-solid fa-eraser",
    order: order + 1,
    button: true,
    onChange: () => clearAuraMarks()
  };
});

/**
 * NAMING A LORE (0.18.0): one prompt per character while a Lore question is open, by Actor id. A
 * drop may land the Lore template Constellation and a Deep Knowledge in two creates; the second
 * hook waits on the first's answer and files its own Item under it, or takes it back on Cancel.
 * @type {Map<string, Promise<{slug: string, name: string}|null>>}
 */
const pendingLoreNames = new Map();

/**
 * Is this a Lore arriving unnamed on a character: a Talent filed under the template (slug `lore`),
 * or the template Constellation Item itself?
 * @param {Item} item
 * @returns {boolean}
 */
function isUnnamedLore(item) {
  if (item.parent?.type !== "character") return false;
  if (item.type === "talent") return item.system.constellation === SW.LORE_TEMPLATE_SLUG;
  if (item.type === "constellation") return SW.constellationSlugOf(item) === SW.LORE_TEMPLATE_SLUG;
  return false;
}

/**
 * A Lore is named when it is taken (0.18.0; Mike: "Immediately when getting Trained in Lore... I
 * should be forced to create the Lore"). The field is asked on the creating user's own client, as
 * the hook's other questions are; answered, `SwActor#nameLore` renames a template Constellation
 * just landed or opens the named one, and files the Talent under it; cancelled, the Item just
 * created is deleted and `STARWROUGHT.Notify.loreUnnamed` says to drop it again with its field.
 * A second unnamed Lore Item arriving while the question is open shares the answer.
 * @param {Item} item
 * @returns {Promise<boolean>}  Whether the Item stays.
 */
async function nameLoreOnCreate(item) {
  const actor = item.parent;
  const pending = pendingLoreNames.get(actor.id);
  if (pending) {
    const shared = await pending;
    if (!actor.items.has(item.id)) return false;
    if (!shared) {
      await item.delete();
      return false;
    }
    if ((item.type === "talent") && (item.system.constellation === SW.LORE_TEMPLATE_SLUG)) {
      await item.update({ "system.constellation": shared.slug, "system.constellationName": shared.name });
    } else if ((item.type === "constellation") && (SW.constellationSlugOf(item) === SW.LORE_TEMPLATE_SLUG)) {
      // The first answer renamed the template in place, so a second template is the duplicate.
      await item.delete();
      return false;
    }
    return true;
  }

  const question = askToNameLore(actor, { talentIds: (item.type === "talent") ? [item.id] : null });
  pendingLoreNames.set(actor.id, question);
  let named = null;
  try {
    named = await question;
  } finally {
    pendingLoreNames.delete(actor.id);
  }
  if (named) return true;
  if (actor.items.has(item.id)) await item.delete();
  ui.notifications.warn(game.i18n.localize("STARWROUGHT.Notify.loreUnnamed"));
  return false;
}

/**
 * Buying a Talent in a Constellation you have not opened is buying its Root, so draw the sky
 * whenever a Talent lands on a character without one.
 */
async function onCreateItem(item, options, userId) {
  if (game.user.id !== userId) return;
  if (options.swAuto) return;
  if (!item.parent) return;
  // NAMING A LORE (0.18.0): a Lore arriving unnamed is named first, or taken back. The named
  // Constellation is `nameLore`'s to open, so the auto-open below is skipped for it.
  const unnamedLore = isUnnamedLore(item);
  if (unnamedLore && !(await nameLoreOnCreate(item))) return;
  if (item.type !== "talent") return;
  if (!unnamedLore && game.settings.get(SW.SYSTEM_ID, "autoOpenConstellations")) {
    await SwItem.ensureConstellation(item.parent, item.system.constellation);
  }

  // A Talent that demands a build-time pick does nothing until it has an answer. The wizard asks
  // as it goes; a Talent dragged straight onto a sheet has to be asked here.
  if (item.system.needsChoice) {
    await loadChargenContent();
    const value = await promptForChoice(item.system.choice.prompt, item.name);
    if (value) await item.update({ "system.choice.value": value });
  }

  // Some Talents hand over another Talent outright, with no point spent. The answer above carries
  // across, so Drilled and the Weapon Familiarity it grants are one question, not two.
  if (item.system.freeTalent) {
    await SwItem.grantFreeTalent(item.parent, item.system.freeTalent, {
      inherit: item.system.choice?.value
    });
  }

  // TALENT MANEUVERS (0.16.0): a Talent whose rules say `[MANEUVER X]` puts that Maneuver on the
  // character, from the Actions pack, flagged with the Talent that granted it.
  await SwItem.grantManeuvers(item.parent, item);
}

/** A deleted Talent takes the Maneuvers it granted with it (0.16.0). */
async function onDeleteItem(item, options, userId) {
  if (game.user.id !== userId) return;
  if ((item.type !== "talent") || !item.parent) return;
  await SwItem.removeGrantedManeuvers(item.parent, item.id);
}

/* -------------------------------------------- */
/*  Settings                                    */
/* -------------------------------------------- */

function registerSettings() {
  game.settings.register(SW.SYSTEM_ID, "autoOpenConstellations", {
    name: "STARWROUGHT.Settings.autoOpen",
    hint: "STARWROUGHT.Settings.autoOpenHint",
    scope: "world",
    config: true,
    type: Boolean,
    default: true
  });

  game.settings.register(SW.SYSTEM_ID, "offerFlares", {
    name: "STARWROUGHT.Settings.offerFlares",
    hint: "STARWROUGHT.Settings.offerFlaresHint",
    scope: "world",
    config: true,
    type: Boolean,
    default: true
  });

  // One Maneuver per Opportunity on the map (0.5.3; Mike, 2026-10-01): a drag at your own
  // Opportunity may be one Step, one Move, one Crawl or one straight Rush, and a second Move's
  // worth is refused before the token lands. Off, the move lands and its card counts the Moves.
  game.settings.register(SW.SYSTEM_ID, "capMoves", {
    name: "STARWROUGHT.Settings.capMoves",
    hint: "STARWROUGHT.Settings.capMovesHint",
    scope: "world",
    config: true,
    type: Boolean,
    default: true
  });

  game.settings.register(SW.SYSTEM_ID, "trackActions", {
    name: "STARWROUGHT.Settings.trackActions",
    hint: "STARWROUGHT.Settings.trackActionsHint",
    scope: "world",
    config: true,
    type: Boolean,
    default: true
  });

  game.settings.register(SW.SYSTEM_ID, "showReach", {
    name: "STARWROUGHT.Settings.showReach",
    hint: "STARWROUGHT.Settings.showReachHint",
    scope: "client",
    config: true,
    type: Boolean,
    default: true,
    // The pinned layer steps aside for a previewed token, so it is redrawn with the preview.
    onChange: () => { refreshReach(); refreshAuras(); }
  });

  // AURAS (0.5.1): the pinned drawing, muted on this client. The preview stays under showReach.
  game.settings.register(SW.SYSTEM_ID, "showAuras", {
    name: "STARWROUGHT.Settings.showAuras",
    hint: "STARWROUGHT.Settings.showAurasHint",
    scope: "client",
    config: true,
    type: Boolean,
    default: true,
    onChange: () => { refreshAuras(); refreshReach(); }
  });

  // AWARENESS (0.48.0; ruling 546): whether the light of a scene decides who is Concealed (dim
  // light) or Hidden (darkness) to whom. The world's: every client must read the same light. Off,
  // every place reads as bright, and only what is known, the Concealment Regions and Blinded count.
  game.settings.register(SW.SYSTEM_ID, "awarenessLight", {
    name: "STARWROUGHT.Settings.awarenessLight",
    hint: "STARWROUGHT.Settings.awarenessLightHint",
    scope: "world",
    config: true,
    type: Boolean,
    default: true,
    onChange: () => perceptionChanged()
  });

  // TERRAIN ON THE MAP (0.15.0): the player's overlay of the Difficult terrain regions, this client's.
  game.settings.register(SW.SYSTEM_ID, "showTerrain", {
    name: "STARWROUGHT.Settings.showTerrain.name",
    hint: "STARWROUGHT.Settings.showTerrain.hint",
    scope: "client",
    config: true,
    type: Boolean,
    default: true,
    onChange: () => { refreshTerrain(); ui.controls?.render({ reset: true }); }
  });

  // How boldly the rings are drawn (0.5.3; Mike: "sometimes the Ranges are hard to see, depending
  // on the colour of the battlemap tiles"). Every ring has a dark halo under its outline at either
  // level; Strong thickens the lines and deepens the fills. The level is part of the ring
  // signature, so the refresh redraws.
  game.settings.register(SW.SYSTEM_ID, "ringContrast", {
    name: "STARWROUGHT.Settings.ringContrast",
    hint: "STARWROUGHT.Settings.ringContrastHint",
    scope: "client",
    config: true,
    type: String,
    choices: {
      normal: "STARWROUGHT.Settings.ringContrastNormal",
      strong: "STARWROUGHT.Settings.ringContrastStrong"
    },
    default: "normal",
    onChange: () => { refreshReach(); refreshAuras(); }
  });

  // The Constellations tab's toggle (0.6.3, ruling 85): list the Constellations the character has
  // not opened, dimmed, so one can be Flared from the sheet. No config entry: the tab's own button
  // reads and writes it, and it holds across sheets and sessions for this user. A change redraws
  // the Constellations part of every character sheet this client has open, so two sheets never
  // disagree about what the toggle shows.
  game.settings.register(SW.SYSTEM_ID, "showUnopenedConstellations", {
    name: "STARWROUGHT.Settings.showUnopenedConstellations",
    hint: "STARWROUGHT.Settings.showUnopenedConstellationsHint",
    scope: "client",
    config: false,
    type: Boolean,
    default: false,
    onChange: () => {
      for (const app of foundry.applications.instances.values()) {
        // Never a LIMITED user's sheet (0.28.0, found beside the Maneuvers toggle below): it is
        // the glance alone since 0.19.0, and asking it for this part was a warning on the screen.
        if (app.document?.limited && !game.user.isGM) continue;
        if (app.rendered && app.constructor?.PARTS?.constellations) app.render({ parts: ["constellations"] });
      }
    }
  });

  // The Maneuvers tab's toggle (0.28.0, ruling 281; Mike: "only show Maneuvers that the system
  // detects are applicable, but still allow the player to click a button to see all Maneuvers").
  // Off, the default, lists what applies now and the Favorites; on, every Maneuver with the rest
  // dimmed. No config entry, as the Constellations toggle above: the tab's own button reads and
  // writes it, for this user on this device. A change redraws the Maneuvers part of every
  // character sheet this client has open.
  game.settings.register(SW.SYSTEM_ID, "showAllManeuvers", {
    name: "STARWROUGHT.Settings.showAllManeuvers",
    hint: "STARWROUGHT.Settings.showAllManeuversHint",
    scope: "client",
    config: false,
    type: Boolean,
    default: false,
    onChange: () => {
      for (const app of foundry.applications.instances.values()) {
        // Never a LIMITED user's sheet, which is the glance alone and has no such part.
        if (app.document?.limited && !game.user.isGM) continue;
        if (app.rendered && (typeof app.constructor?.showAllManeuvers === "function")) app.render({ parts: ["actions"] });
      }
    }
  });

  game.settings.register(SW.SYSTEM_ID, "showTargetArrows", {
    name: "STARWROUGHT.Settings.showTargetArrows",
    hint: "STARWROUGHT.Settings.showTargetArrowsHint",
    scope: "client",
    config: true,
    type: Boolean,
    default: true,
    onChange: () => refreshTargets()
  });

  // THE GLANCE (0.19.0; Mike, playtest): the hover card beside a token, for every user who can
  // see it. Off, the LIMITED sheet still shows the same panel.
  // TARGET WHAT IS INSIDE A TEMPLATE (0.26.0): each user's own switch for the automatic step.
  game.settings.register(SW.SYSTEM_ID, "templateTargets", {
    name: "STARWROUGHT.Settings.templateTargets",
    hint: "STARWROUGHT.Settings.templateTargetsHint",
    scope: "client",
    config: true,
    type: Boolean,
    default: true
  });

  game.settings.register(SW.SYSTEM_ID, "showGlance", {
    name: "STARWROUGHT.Settings.showGlance",
    hint: "STARWROUGHT.Settings.showGlanceHint",
    scope: "client",
    config: true,
    type: Boolean,
    default: true,
    onChange: () => hideGlance()
  });

  // A Stride is a Move in PHB v4.10. The 0.3.x client choice lived under `showStrideBands`, which
  // is no longer registered and so can never be read through game.settings.get; read it once from
  // the client store here to seed the default, so a player who switched the bands off keeps them
  // off. Client values are stored in localStorage as JSON under `<namespace>.<key>`.
  let legacyBands = true;
  try {
    const stored = game.settings.storage.get("client")?.getItem(`${SW.SYSTEM_ID}.showStrideBands`);
    if (stored != null) legacyBands = JSON.parse(stored) !== false;
  } catch {
    // No legacy value, or one that will not parse: keep the default.
  }
  game.settings.register(SW.SYSTEM_ID, "showMoveBands", {
    name: "STARWROUGHT.Settings.showMoveBands",
    hint: "STARWROUGHT.Settings.showMoveBandsHint",
    scope: "client",
    config: true,
    type: Boolean,
    default: legacyBands
  });

  // There is no Multiple Attack Penalty in PHB v4.10, so the `trackMap` world setting that
  // remembered attacks made this turn is gone with it. A world that still carries a stored value
  // for it is harmless: Foundry ignores settings nobody registers.

  // Recovery checks are made at the start of each ROUND while Dying (PHB v4.10, Recovery
  // Checks), and SwCombat's round-start handling (module/documents/combat.mjs) is what prompts
  // for them; this setting is the switch it reads.
  game.settings.register(SW.SYSTEM_ID, "autoRecovery", {
    name: "STARWROUGHT.Settings.autoRecovery",
    hint: "STARWROUGHT.Settings.autoRecoveryHint",
    scope: "world",
    config: true,
    type: Boolean,
    default: true
  });

  // COMBAT SETTINGS (0.4.0): any world or client setting the six-action round needs (Wind
  // reminders, the end-of-round Persistent Damage card, Intercept offers) is registered here, so
  // that every setting the system owns is in this one function. Add them below this line.

  // THE ATTACK FLOW (0.5.0; PHB v4.10, The Exchange) is not a setting since 0.12.0 (Mike: "The
  // Attack Flow should not be an option to turn off... it is critical to the functioning of the
  // system"; ruling 160). A Strike or a Cast at a target declares; every defender commits a Defense
  // and an answer in private; all reveal at once; the players roll; each pairing resolves. The
  // `attackFlow` world setting of 0.5.0 to 0.11.0 is no longer registered; a stored value is ignored.

  // A presentation policy, not a rule (brief, "Visibility"): a character's Defense Threshold is
  // the defender's and the GM's to see always; this lets the attacking player see it on the card
  // after the defenses reveal. An adversary's Thresholds are never shown to players.
  game.settings.register(SW.SYSTEM_ID, "attackShowPcThresholds", {
    name: "STARWROUGHT.Settings.attackShowPcThresholds",
    hint: "STARWROUGHT.Settings.attackShowPcThresholdsHint",
    scope: "world",
    config: true,
    type: Boolean,
    default: false
  });

  // The coordinator's private half of the defense phase: each defender's commitment before the
  // reveal, keyed by workflow then target, mirrored to the coordinating client's own browser so a
  // reload restores it. Client scope on purpose: it must never reach a world setting, a flag or
  // a message, which every client receives. Nothing but the coordinator reads or writes it.
  game.settings.register(SW.SYSTEM_ID, "attackPrivate", {
    scope: "client",
    config: false,
    type: Object,
    default: {}
  });

  game.settings.register(SW.SYSTEM_ID, "systemVersion", {
    scope: "world",
    config: false,
    type: String,
    default: ""
  });

  // THE CONTENT LOOP (0.8.0; ruling 115): the `build` hash and the `stamp` of the pack sources this
  // world last synced its compendia to, written by applyContentSync when a sync completes without an
  // error and compared against `packs/_source/index.json` at every GM load (offerContentSync). Hidden:
  // the menu below is the switch, and the values are the record, not a choice.
  game.settings.register(SW.SYSTEM_ID, "contentBuild", {
    scope: "world",
    config: false,
    type: String,
    default: ""
  });
  game.settings.register(SW.SYSTEM_ID, "contentStamp", {
    scope: "world",
    config: false,
    type: String,
    default: ""
  });
  // The Conditions build the world last told its clients to read (0.33.0; helpers/content-sync.mjs).
  game.settings.register(SW.SYSTEM_ID, "conditionsBuild", {
    scope: "world",
    config: false,
    type: String,
    default: ""
  });

  // Settings > STARWROUGHT > Sync content: the window over the plan and the writes, for the GM alone
  // (restricted). The menu constructs the class itself, so ContentSync keeps to one window by
  // closing the one before it on first render rather than through its constructor.
  game.settings.registerMenu(SW.SYSTEM_ID, "contentSync", {
    name: "STARWROUGHT.Settings.contentSync",
    label: "STARWROUGHT.Settings.contentSyncLabel",
    hint: "STARWROUGHT.Settings.contentSyncHint",
    icon: "fa-solid fa-rotate",
    type: ContentSync,
    restricted: true
  });
}

/* -------------------------------------------- */
/*  Combat                                       */
/* -------------------------------------------- */

// Everything that happens at the turn of a round or an Opportunity (six fresh actions, Recovery
// checks for the Dying, the Wind check from round three, a Prepared Maneuver coming due) lives on
// SwCombat in module/documents/combat.mjs, which owns the Combat document. Nothing is hooked here.
