# The automation framework (system 0.9.0; the first kind, `bonus`, 0.10.0; Fantasy Grounds' shape, 0.16.0; every line in brackets, 0.17.0; the `substitute` kind, 0.21.0; the `give` and `alter` kinds, 0.22.0; the `permit` kind, 0.24.0; the `subordinate` kind, 0.25.0; the `visible` kind, 0.28.0; Effects read by name, 0.31.0; the `apply` kind, 0.32.0; the Conditions workbook, 0.33.0; the `check` kind, 0.34.0; immunity to a trait, 0.35.0; a bare CHECK is every roll, 0.36.0; the `cost` kind, 0.37.0; the `cannot` kind, 0.38.0; the `resolve` kind, and `VISIBLE` as the keyword of the kind of 0.28.0, 0.40.0; the Activity words, the `travel` and `initiative` kinds, 0.41.0; the `limit` kind, 0.44.0; what a Condition forbids, `CANNOT` for movement and the `must` kind, 0.45.0; `APPLY` sets the Bind, and Gain Control from its cell, 0.46.0; cover: a window that ends at an event, and the `cover` kind, 0.47.0; awareness: the pair read at the roll, `IFT: X`, and four `RESOLVE` words that are plain rows, 0.48.0; `RESOLVE` on a Condition's row, and `SPEED` there as the Speed itself, 0.49.0)

**0.53.0 (2026-12-06).** ONE PRICE FOR ANYTHING THAT COSTS ACTIONS, AND `Interact` AS A PART
(rulings 608 to 617; no kind, tag, component or hook point is new). Mike, asked why Heedless
missed Mark Prey: "Heedless' extra action should always apply to all maneuvers with the
Concentrate trait"; of a row and what it performs, "either one, once"; of the things that are no
rows, "build them all now".

- **ONE FUNCTION PRICES EVERY PAYMENT: `priced(actor, listed, traits)` in `cost.mjs`** (pure over
  `costRaise`): `{ n, listed, extra, raise, words, reason }`. `raisesCosts(actor)` is asked first
  by a place that must look a row up before it knows its traits. **A new place that pays actions
  asks `priced`, keeps `listed` beside `n`, and never hands a raised number to a row's `IF:
  COST(<n>)` lines** (ruling 380 stands: the version does not change).
- **THE TRAITS OF A USE are one function, `useTraits(actor, item, performs)` in
  `helpers/content.mjs`**: the row's own, then those of everything it performs (a Maneuver by
  its row; a Strike, a Move or a Step by the row the system runs for it; an Interact by the row
  of that name). The charge (`SwItem##useWithRules`) and the Maneuvers tab
  (`helpers/situation.mjs`, `resolveUseTraits`) both ask it, so "either one, once" is the same
  answer in both. `nativeTraits(actor, word, row)` (async) and `nativeTraitsNow(actor, word)`
  (sync, for a drag's hook, the ruler and the coordinator) answer a system-run row's traits: the
  actor's own row, the Basic one, else the traits `RESOLVERS` keeps for the word, which the
  self-test holds level with the shipped rows. `nativePrice` and `rowPrice` price one.
- **`costRoad` SAYS WHAT IS REACHED**: every road but `passive`, and but a word whose resolver
  is `unraised` (Pass, which costs nothing; Close, priced as the Step it is). In the 0.37.0
  paragraph below read "`rowRaise` raises only on `row` and `recenter`" and "`##useWithRules`,
  the Reaction branch and `partOf` are NOT raised" as true through 0.52.1.
- **WHERE EACH THING IS PRICED.** A row: `##chargePlan` (as before), and `#useWithRules` for a row
  whose line acts when it is used or that performs something (only when it is no part and no
  Finish; the raised total goes to `#performSubordinate` with the parent's listed cost as
  `partOf.listed`, and to `#performParts`, whose `prepare` keeps `listed`). A Reaction row: the
  Reaction branch of `##useManeuver`. A Strike and a Cast: `documents/actor/attack.mjs` and
  `cast.mjs` price to decide "Prepare or declare" (`preparesAt`: the kind is Prepared, or its
  price reaches three), **and the attack's record keeps what was paid** (`maneuver.cost`,
  `maneuver.raised`; `resolveSource` and `maneuverFrom` in `combat/attack-source.mjs`, read on
  the coordinator's client off the attacker's own Items and Conditions), which the declarer pays
  and `costOf` returns for a cancelled Blow. Raise a Shield and the visor: `SwItem#raise`,
  `#toggleVisor`. Reload, a draw or a stow: `documents/actor/carrying.mjs`. The system's own Gain
  Control: `documents/actor/bind.mjs`. A card's button: `documents/cards/reroll.mjs` and
  `position.mjs`, at the click. A drag: `withRaise(move, extra)` in `move-kinds.mjs` (pure; only
  `charge` grows), applied in `documents/movement.mjs` and `canvas/ruler.mjs` through the one
  `dragRaise(actor, kind)`. An answer: `answerPrice` and `answerItem` in `helpers/answers.mjs`,
  charged by the one `SwCheck.chargeReaction(actor, key, { posture })`.
- **THREE OR MORE**: Prepared where the thing is chosen before it happens (a row, a Strike, a
  Cast, a Reload, a selected movement: `PREPARED_MOVEMENTS` in `move-kinds.mjs`, with the version
  kept as `listed` on the preparation, which `selectionFrom` reads); paid in full where it
  answers something already happening or its Finish would run the use again (a Reaction, a
  Posture, a card's button, an unselected drag, a row whose line acts when it is used).
- **`Interact` IS A FIFTH ACT** (`parts.mjs`: `ACTS.interact`, `PART_ACTS`, `interactPart`): the
  next draw or stow on the Equipment tab is the part, marked in `setCarryState`
  (`documents/actor/carrying.mjs`) through the one writer, free and ungated.
- **The build**: `costCensus` warns only of a trait nothing that costs actions carries, and
  NOTES a thing that carries it and costs none (a Talent with no cost of its own).
- **WHAT THE LIVE DRIVE AND THE REVIEW ADDED, and a later change must keep.** (1) **THE ACTS A
  PART MAY BE ARE ONE LIST, `PART_ACTS` in `parts.mjs`**, which `ruleUses` (`engine.mjs`) reads:
  the engine had a list of its own that lacked "interact", so Quick Draw's two parts were
  performed as the Interact Maneuver and its draws were charged (found by the drive; the
  self-test now sends every act of `ACTS` through the engine). (2) **A PRICE IS ASKED IN AN
  ENCOUNTER ALONE, BY THE SAME WORD THE PAYMENT IS COUNTED BY**: `resolveSource` prices for a
  fighter in a running Combat (`fighting`, the word the shot uses), so an attack outside one
  keeps no raise and says none. (3) **`costRoad` ANSWERS `tracked`**: the payment is counted
  only while "Track the six-action round" is on (a row, a row whose line acts when it is used,
  and the words `RESOLVERS` marks `tracked`: the drags, a selected Rush, Leap or Squeeze,
  Reload, Gain Control), and `shownRaise` shows no mark for one of those with the setting off;
  a new word that pays under `counted` gets the mark. (4) **A reroll neither invents a
  Posture's charge nor forgets one**: the card keeps `answerDue`, and `rerollCard` hands it on
  as `postureOwed`. (5) **The Basic Maneuvers are held from ready on** (`holdBasicActions` in
  `starwrought.mjs`, again whenever the list is forgotten), so `nativeTraitsNow` reads the rows
  the declarer reads. (6) `#interactAsPart` finds its part INSIDE the writer's callback, so two
  draws made together take two parts. (7) `answerItem` falls back to `ownedReactions` when the
  prepared record lacks the key (Reactions blocked by a Head Wound after the reveal). (8) A
  Reaction half's own cost is raised for the tab's "cannot pay" test. **Stated and not
  changed**: the declarer decides "Prepare or declare" by the Combat its client VIEWS, the
  coordinator by membership, so a player looking at another Combat pays a raised Focused Strike
  in full; a selection is priced by the row clicked and its drag by the row found, which differ
  only where a creature has two rows for one word; the attack card's answer row prints a
  Reaction's own glyph, and the spend and the Defense card say the price.

**0.49.0 (2026-12-04).** `RESOLVE` ON A CONDITION'S ROW, AND SLOWED AS ITS ROW SAYS (rulings 561
to 570; no kind and no hook point is new; thirty-three kinds). Mike, deleting the Conditions
sheet's System column: "since we have [RESOLVE] grammar for this now", then by question "Also
the partly coded" and "No, a marker only", and of Slowed: "Slowed should do what is in the
spreadsheet: Your Speed has a -N condition penalty, reducing it by N feet. Reduce the penalty
by 1 each round."

- **A THIRD FAMILY OF WORDS** (`native.mjs`): `CONDITION_FAMILY`, sixteen entries, each with
  `does` (one plain line of what the code does, with no full stop: it is printed inside a
  sentence), `alone` (the ten Conditions only the system puts on and takes off; the self-test
  holds them level with the registry's `system: true`) and `zones` (Exposed and Critically Hit,
  one row for four statuses). `ITEM_FAMILIES` is the two families an Item may declare, and
  `itemWords()` their words. **EVERYTHING THAT WALKS THE WORD LIST FOR AN ITEM IS HELD TO THOSE
  TWO**: `nativeWordOf` (a stored block and the name fallback), `nearestNativeWord(written,
  prefer, { only })`, and the build's census (`assets/lib/native_census.mjs`), or a Maneuver
  named "Hidden" would be run as a Condition and all sixteen would be called unused on every
  build. `conditionWordOf(name)` is the one reading of "which word is this Condition's": a
  row's name with its table suffix, an alias, any casing, or a status's own id (a Zone's as its
  family's), matched WHOLE, so "Hidden Blade" is no word.
- **THE KIND** (`kinds/resolve.mjs`): on `itemType: "condition"` the word must be the row's own
  (`conditionWordOf(context.itemName)`), and every refusal there ends with the one thing that
  reads on that row: its block, or that the row takes none. A message never says "write" of a
  block that does not read where it stands: `offerBlock(lead, cell, verb)` in `grammar.mjs`
  parses the mended block on this carrier first, for `[EFFECT RESOLVE: x]`, `[RESOLVE: x]` (a
  slip of its own in `features.mjs`, handed on as `error.block`) and a bare `resolve: x`.
- **THE BLOCK IS LIFTED OUT WHERE THE ROW IS REGISTERED** (`registerConditions` in
  `config/conditions.mjs`): a rule of kind `resolve` that read sets `declared` on the record
  (on all four statuses of a family's row) and is taken out of `rules`, so NOTHING THAT READS A
  CONDITION'S LINES EVER MEETS IT (`conditionHasRules`, the carriers, the Effects tab's list).
  An unread block stays among the lines as the error entry it is, and declares nothing.
  `conditionDeclared(id)` and `conditionIsSystems(id)` are in the barrel. A built record
  carries no new key: the block rides in its `rules`, and `system` on it is the registry's word
  (true for a family's row), never a column. The System column is retired: the converter warns
  once of a leftover one and stages nothing from it.
- **`SPEED` ON A CONDITION'S ROW IS A SCOPE OF ITS OWN** (`kinds/bonus.mjs`): `SCOPES["speed-
  itself"] = { name: "Speed", kinds: ["speed"] }`, `SPEED_ITSELF`. The tag's branch picks it
  when `context.itemType` is a Condition's row, and the scope `speed` (kind `move`, feet on a
  Move) everywhere else, so a Talent's line keeps the meaning it was read with and the two
  never answer for each other. `speed` is in `CONDITION_ROW_TAGS` (`syntax.mjs`) and
  `CONDITION_DROP_TAGS` (`effects.mjs`), so `-N` and `UNTIL: each round -1` read there; any
  `IF`, `IFT`, `FOR` or `LIMIT` is refused in one sentence, since a Speed is worked out with no
  roll in hand. The scope's slug joins `SCOPE_WORDS` of `give` and `substitute`. **ONE READER**:
  `_conditionSpeed()` on the shared actor model asks `conditionModifiers(actor, { kind:
  "speed", slug: "", item: null })` inside `_prepareMovement`, before the Legs' Wounds, never
  below 0, and never throws; it keeps `speedBase`, `speedShift` and `speedModifiers` for the
  sheets. An adversary's stored `speed` is never assigned. **A new reader of "what moves this
  creature's Speed" asks that context, and a new kind of roll must not use the kind `speed`.**
- **NO FALLBACK** (ruling 570): `resetActions` no longer reads Slowed. A Condition's row that
  carries no line that reads does nothing.

**0.48.0 (2026-12-04).** AWARENESS: THE PAIR IS READ AT THE ROLL (rulings 533 to 560; no kind
and no hook point is new; thirty-three kinds). Mike: "even allies should not automatically be
able to see hidden allies". Every pair of creatures has a state, Observed, Concealed, Hidden or
Undetected, and the grammar reads it in five places.

- **ONE CREATURE'S STATE TO ANOTHER IS NEVER PART OF A PREPARED SET.** It is the worse of what
  the observer knows (a record on the subject's token) and what the light and the fog allow at
  that moment, which is never stored. So the engine works it out when a roll or a Threshold
  read names its OTHER PARTY: `setPairReader`, `pairAwareness(actor, context)` and
  `pairCarriers` in `engine.mjs`, fed by `awarenessPairFor` in `scene.mjs` (`{ self, other,
  wrongFooted }`; `self` is how the other party perceives the roller). The engine stays pure:
  with no reader handed in (the self-test, the build) no pair is ever known. The context a
  kind's `modifiers` hook is handed carries it as `context.awareness`.
- **WHAT THE PAIR ADDS, AND ONLY TO THE `modifiers` HOOK POINT**: carriers built by
  `conditionCarrier`, each held against the other party's uuid: the roller's own state to it
  (the row's lines that wait on `IFT: X`), what the row of the OTHER party's state says under
  `X counts as` (closed over Includes by `closeConditions({ against })`), and Wrong-Footed
  while a critical failure's entry stands. A Condition the roller already holds keeps its own
  carrier and the pair adds only its `x` lines, so one Condition is still one circumstance.
  **WHAT A PAIR GIVES IS MODIFIERS, AND NOTHING ELSE**: a state held to one creature is no
  status and is on no Effects list, and neither is the Wrong-Footed it makes X, so a Talent's
  `IFT: EFFECT(off-guard)` does not see it, and a `CANNOT`, `COST`, `IMMUNE`, `MUST` or
  `COVER` line on one of the three rows acts only while the Condition is a status on the
  token (the Conditions build warns of such a line). The other party's actor is found by
  `otherActorUuid(other)` (its own uuid, its actor's, else its token's actor), which the
  engine also hands a hook as `context.otherUuid`: a roll may know its other party by a
  token alone (a Maneuver's check with a token targeted and no Defense read, a reroll).
- **`IFT: X`** (`effects.mjs`, `kinds/bonus.mjs`): `ops.x`, stored `x: true` (the kind's
  `parse` returns a fixed list of fields, so a new ops key must be copied there). Read on a
  Condition's row whose Takes is X, by `CHECK`, `SKILL`, `ATK` and `DEF`; refused with
  parentheses, after `IF:`, twice, on a Talent, a Maneuver or a custom effect, on `INIT` and
  `SPEED`, and on a row that is about nobody. In the hook the other party must be one of the
  creatures the carrier is held against, else one of those who applied the Condition; for
  Concealed, Hidden and Undetected held as a status ("to everyone") nobody is, and only the
  pair's carrier answers. A pairing asks for it (`pairingOnly` lets `x` through).
- **`EFFECT(hidden)`, `EFFECT(concealed)`, `EFFECT(undetected)`** are asked of the pair where
  one is known (`effectHolds(rule, lists, pair)` in `operators.mjs`): `IF:` is `pair.self`,
  `IFT:` is `pair.other`, the state named exactly. With no pair the status answers. `mine` is
  refused beside one, and what the message offers reads. `needsMoment` is true for an `x` rule
  and for a rule that asks an awareness state, so neither is in a sheet's number.
  **AN ATTACK LINE THAT ASKS AN AWARENESS STATE IS READ AT THE PAIRING** (the review of
  0.48.0): `asksAwareness(rule)` (`operators.mjs`) lets it through `pairingOnly` beside
  `MARKED`, `x` and an other-party Effect, and the `bonus` hook passes it over on the flow's
  blind die (`context.flowDie`, set by `dice/check/modifiers.mjs` from `cfg.flowDie`, which a
  Strike and a Cast set for the die rolled before the defenders are known). A Strike at
  nobody is no flow die and still reads the status. **A new roll that is made before its
  other party is known sets `flowDie`, or such a line reads the roller's own status there.**
  Refused at parse, off a Condition's row: two of the three states for one side of a line
  ("could never hold together"), an awareness state of the roller's beside `IF: CLAIM(...)`
  on an `ATK` line (a claim is asked at the die), and `EFFECT(observed)`.
- **`SEEN`** asks the pair through `canSeeToken` (`scene.mjs`): a wall, a hidden token, and
  then Observed or Concealed TO THAT CREATURE.
- **`VISIBLE`** (`visible.mjs`) reads `concealment` and `cover` off the situation, and the
  words `hidden`, `undetected` and `concealed`, bare or after `with`, always answer "cannot
  tell": what a Hide did is the GM's to know, so the tab never says it worked. The kind warns
  at parse (`context.warn`) that such a block never takes its row off the tab. The situation
  asks `hidingFacts(own, { sheet: true })`: by the creatures the character KNOWS of, never by
  who can locate it, which is what a Hide changes.
- **FOUR `RESOLVE` WORDS THAT ARE PLAIN ROWS** (`native.mjs`; `RESOLVERS` in
  `documents/maneuvers.mjs`): `seek`, `hide`, `sneak`, `point-out` carry `awareness` and
  neither `run` nor `elsewhere`, so `nativeOf` (`cost.mjs`) answers `runs: false` with
  `awareness: <word>`, and the row is paid, raised, counted and rolled on the ordinary road.
  `manyPlan` (`check.mjs`) is the check of a row whose one roll is read against many
  creatures: never a Defense of one target. **A new reader of "does the system run this row"
  must not take these four for rows paid another way.** A Point Out row that also declares a
  check is settled after its roll, unless the roll is known to have failed.
- **THE CONDITIONS SHEET'S `X counts as`** is `xCountsAs` (ids) on the registry record
  (`config/conditions.mjs`), read once every row is known, as Includes are.
- **Sneak is no row "used by moving"**: `MOVEMENT_ROWS` (`move-kinds.mjs`) stays six, and the
  drag of a Sneak never applies the row's lines a second time. A paid selection goes before a
  Maneuver's Move on the same drag (`maneuverMoveOf` answers null while `paidChoice(token)`).
- **A MESSAGE OFFERS A LINE ONLY WHERE THAT LINE READS** (the review): the `IFT: X` refusals
  test `INIT` and `SPEED` first, offer `IFT: EFFECT(<name>)` only with no `FOR` that reaches
  others and no claim, and say of `-N` beside `IFT: X` which of the two this row takes; the
  `mine` refusal says to take `, mine` off and offers no line.

**0.47.0 (2026-12-04).** COVER: A WINDOW THAT ENDS AT AN EVENT, AND THE `cover` KIND (rulings
516 to 532; one kind is new, the thirty-third, with no hook, and no hook point is). Mike drafted
Take Cover's cell: `[EFFECT APPLY: Taking Cover; UNTIL: movement or attack]` and `[EFFECT COVER:
+1 grade]`. Both read now, the second on the Condition's row, and cover itself is built into
the attack flow.

- **AN EVENT WINDOW.** `UNTIL: movement`, `attack` or `movement or attack`, after `APPLY` alone
  (`readUntil(text, { edges, drops, events })`, `UNTIL_EVENTS`, `eventsOf` in `operators.mjs`;
  `GIVE` and an `ALTER` duration refuse it by name). Stored `until: { who: "event", n: 0, events:
  [...] }`; the applied window is `{ who: "event", edge: null, combatant: null, n: 0, begun: 0,
  events }`. **Five places branch on a window's `who`** and each needed the new one: the list
  of shapes a slip is told, `untilWords`, `appliedWindow`, `sameApplication` (`applied.mjs`)
  and the words a timed line says (`effects-state.mjs`). A new kind of window needs all five,
  or it silently becomes "until the encounter ends". A near miss (`move`, `step`, `crawl`,
  `strike`, `and`, a comma) is told the event's own word, and what it is told reads.
- **NO CLOCK COUNTS IT; IT IS ENDED AT THE DOORS.** `settle` keeps an event window until the
  encounter ends. `endEventWindows(actor, event, { sink, quiet })` (`effects-state.mjs`) ends
  it, called where the event is known: `chargeMovement` (`documents/movement.mjs`, beside the
  Bind's own rule, with its exemptions), the attack coordinator once a declared attack's dice
  are in (`#endAttackWindows`, on the attacker and on its body in the fight), a Strike's and a
  Cast's `beforeRoll` at no target (never the blind dice), `#count` in
  `documents/actor/limits.mjs` for a row with the Attack trait, and the system's own Gain
  Control. With no such window on the creature it does nothing and says nothing, so a door may
  call it twice. **A new door through which a creature moves by its own will or attacks needs
  its call**, where the act is final: never at a blind die, a closed dialog, a Prepare or a
  cancelled attack.
- **THE `cover` KIND** (`kinds/cover.mjs`): `[EFFECT COVER: +1]` on a Condition's row alone, a
  whole number 1 to 3 (`COVER_STEP_MAX`), no component; stored `{ kind: "cover", step }`. Its
  file imports nothing that reaches the registry; the reader is `coverStepOf(actor)` in
  `cover.mjs`, in the pattern of `costRaise` (a Condition's largest line, Conditions added to
  the ceiling, one held only "against X" passed over). **Off a Condition's row the line's
  components are not judged** (`readComponent` returns early for `cover`), so the kind's own
  refusal speaks and tells a Maneuver's row the line that reads there.
- **TWO RULES FOR EVERY TAG, from the review.** A tag a Condition's row alone reads, typed
  with nothing after it on another row, has a line of it that reads on that row asked first
  (`ROW_ONLY_SAMPLES`, `sampleOf` in `grammar.mjs`), so "write `[EFFECT COVER: ...]`" is never
  said where no such line reads. A tag that takes no component says so before a lost colon is
  offered (`noComponentWords` in `effects.mjs`: `COVER`, `CANNOT`, `MUST`).
- **THE ARITHMETIC IS `combat/cover-rules.mjs`**, pure, as `bind-rules.mjs` is. The covered
  ZONES are the truth and the grade is their count. A pairing's record keeps the BASE (what
  the system found or the GM set) apart from the STEP a Condition adds: `{ base, auto, set,
  sources, step, by }`. **`coverFor(cover, { threat, defense })` is the one reading of what
  stands against an attack** (`AttackWorkflow.coverOf` for a pairing); `coverOnCard` is what a
  result card keeps as `flags.cover`. A Blow counts it for Evade and Guard, a Blast for Evade
  alone, nothing else at all.
- **WHERE THE BONUS IS ADDED.** The Threshold stored on the attack record is free of cover.
  Where the attacker rolls, `#resolvePairing` adds the bonus to the Threshold, and
  `thresholdForCard` adds `flags.cover.bonus` again when a withheld Threshold is read for a
  reroll. Where the defender rolls, it is one pairing modifier with `source: "cover"`. **A new
  reader of a pairing's Threshold adds cover in the same way, once.** Total Cover is
  `flags.cover.total`, a field of its own: it is never carried as an immunity, which a reroll
  asks afresh. The damage card keeps the covered Zones as `flags.covered`, and `applyCard`
  (`documents/cards/damage.mjs`), where both apply paths end, holds a Hit to them.
- **THE LINE BETWEEN TWO BODIES** is `bodiesBetween` in `canvas/gap.mjs` (pure) and
  `tokensBetween` in `canvas/geometry.mjs`: a real length of the line inside a third body's
  box, heights counted, with whoever shares a space with either end passed over.
- **A name on its way into a tooltip is escaped** (`tipName` in `helpers/cover.mjs`): Foundry
  sets a tooltip's text as HTML.

**0.46.0 (2026-12-04).** `APPLY` SETS THE BIND, AND THE NAME GIVES WAY TO THE CELL (rulings
503 to 515; no kind, tag or hook point is new; thirty-two kinds). Mike drafted Gain Control's
cell in the grammar; it did not read because `APPLY` refused Bound, Controlling and Controlled.

- **A BIND LINE** is an `apply` rule with `op: "apply"` whose `effect.condition` is one of
  `BIND_CONDITIONS` (`bound`, `controlling`, `controlled`). The stored rule keeps its shape.
  The grammar (`kinds/apply.mjs`) wants it about `self`, with an `IF: RESULT(...)`, with no
  `UNTIL`; `REMOVE` of the three is refused in words of its own; the word `bind` first after
  either tag, however it is written (`bind, neutral`, `bind neutral`, `bind`), is an error
  that names the Condition, and a lost comma on a Bind line (`controlling target`) is told
  what reads; a name that only looks like one (`neutral`, `control`, `Bound Hands`) is a
  named Effect and a WARNING (`context.warn`). The pure half is `applied.mjs`: `BIND_CONDITIONS`,
  `BIND_STATE` (the user's side of the Bind each Condition mirrors; `bound` is `neutral`),
  `BIND_MEANS`, `isBindLine`, `hasBindLine(rules)`, `bindTable(lines, { cost })` (result to
  the user's state afterwards), `bindLineProblems(rules)` (two lines for one result and one
  version that wait on the same thing beside it; two that wait on different ranks are
  alternatives), `bindCardRecord(use, { userUuid, lines, cost, live })`.
- **A Bind line is never put on as a status alone.** The ONE filter is `standing()` in
  `documents/cards/apply.mjs`, which every general write of APPLY lines goes through. The
  Bind is written by the Bind's own code alone (`applyGainControl`, through `takeControl`,
  `releaseControl`).
- **THE NAME GIVES WAY TO THE CELL** (ruling 508): `cellRunWordOf(item, family)` in
  `native.mjs` answers the word for a row that is named for an entry carrying `cell: "bind"`
  (Gain Control alone; a key of `CELL_TESTS`), whose rules that READ hold a `check` rule AND
  at least one Bind line, and which carries no `resolve` rule and no unread line that begins
  `[RESOLVE`. **A CHECK ALONE DOES NOT GIVE WAY** (the review): the row as Mike's last
  content run built it carried his draft, a `[CHECK ...]` block and lines that did not read
  yet, and would have rolled and changed no Bind. `native.mjs` keeps its own list of the
  three Conditions (`BIND_LINE_CONDITIONS`, so the module still imports the name rules
  alone), which the self-test holds level with `BIND_CONDITIONS`.
  `nativeOf` (`cost.mjs`) answers null for such a row, so every reader of "does the system
  run this row" follows; `findNative` and `nativeWordOf` still find it by its name, for the
  doors that look for "the Gain Control row". **A new reader of the word asks `nativeOf`, or
  asks `cellRunWordOf` first**, as `assets/lib/limit_build.mjs` and `native_census.mjs` do.
- **The card.** A row's check card carries `flags.starwrought.applies.bind = { bindId,
  userUuid, partnerUuid, state, table, from }`; the built-in keeps `flags.gainControl`. ONE
  reader, `recordOf(flags)` in `documents/cards/gain-control.mjs`, answers either in one
  shape (`table: null` for the built-in), and `readCard` asks `bindLineOutcome` (pure, in
  `combat/bind-rules.mjs`) for a table card and `gainControlOutcome` for the built-in's. The
  widget, the writer rule, the written-once record, the stale-card guard, the redraw and
  `answerTo` are the built-in's, shared.
- **Who writes** (ruling 511): `applyGainControl(message, { quiet, ownSideOnly })`. The
  roll's own client calls it after the card is posted, NEVER AWAITED (the Zone picker may
  stand open, and the use is over), with `ownSideOnly: !actor.hasPlayerOwner`; the GM's
  client posting an adversary's result card passes `ownSideOnly: true`. With it, a GM's
  client writes nothing for a Control that a player-owned creature gains (the button waits
  for that player, who picks the Zone).
- **What the review of 0.46.0 added to the card, and a later change must keep**: a card's
  partner is HELD TO THE BIND'S OWN PARTNER (`readCard`'s `standing`, and
  `postManeuverResult`, which builds the Bind record only for the creature that rolled
  against it); `takeControl({ id })` takes Control of the Bind a card names and no other,
  and asks the Bind again once the Zone is picked (`Bind.goneMeanwhile`); the card of a
  free attempt keeps the offer it answered as `flags.starwrought.offeredBy`, with or
  without a Bind record, which `answerTo` reads; `resumeCheck` asks `bindStands(request)`
  before anything is paid or counted; and a replaced result card is marked superseded
  BEFORE the new one's Bind is written.
- **The use.** `SwItem##bindUse(actor)` answers the Bind, the partner and the partner's token
  (null with none on the scene) for a row with a Bind line and a check, or a refusal with
  no Bind. The partner is what the check reads and what `target` lines are about, WHATEVER
  IS TARGETED (ruling 509): `#startCheck`, `#startAdversaryCheck`, `#askTarget`,
  `#rollPlanned`, `#applyTarget`, `postCheckRequest({ target, attack })` and `resumeCheck`
  work from the partner's Actor, with its token only where it has one. **A new step on that
  road must not assume a targeted token.**
- **An adversary's number** (ruling 504): `bindCheckNumber(typed, { melee, attack })`, pure,
  in `check-request.mjs`; `bindCheckBase(user, slug, attack)` and `checkRequestThreshold` in
  `documents/cards/check-request.mjs` (the player's roll), and `#rollPlanned`'s flat base
  (the GM's own roll). The request keeps the bound attack as `checkRequest.attack`.
- **The other doors** (`SwActor#gainControl`): a row run by its cell is used through
  `item.use`, with `partOf { cost: 0, gated: false, from }` for Parry's free attempt; a row
  the system runs goes to the built-in body, never back through `use`.

**0.45.0 (2026-12-03).** `CANNOT` READS KINDS OF MOVEMENT, AND ONE NEW KIND, `must`, WITH NO
HOOK AND NO HOOK POINT (rulings 488 to 502; thirty-two kinds). Mike asked how Escape should be
automated; the Conditions it ends did not bite. His decisions by question: a forbidden drag is
refused and a forbidden use is said and goes on; Grabbed stops all movement; a Restrained
creature answers with a basic Defense only; the Conditions build skips a line it cannot read
and lists it.

- **The words**, on a CONDITION'S ROW alone. `[EFFECT CANNOT: move, step, rush]` and `[EFFECT
  CANNOT: movement]` (`kinds/cannot.mjs`: `MOVE_WORDS`, `ALL_MOVEMENT`, `moveNames`) are stored
  `{ kind: "cannot", moves: [...], name }` with NO `defense`, so every reader of a Defense line
  passes them over; a Defense line is stored as it always was; a Defense and a kind of movement
  are separate lines. `[EFFECT MUST: escape]` (`kinds/must.mjs`; tag `MUST` in `EFFECT_TAGS`,
  `CONDITION_ROW_TAGS` and `EFFECT_KINDS`) names Maneuvers by the comma list, since a name may
  have spaces, and is stored `{ kind: "must", only: [{ slug, name }] }`. Neither kind's file
  imports anything that reaches the registry.
- **The readers are `cannot.mjs`'s**, beside `unusableDefenses` and in its pattern (Condition
  carriers alone, an "against X" carrier passed over, an unread line's error entry passed over,
  never throwing): `forbiddenMoves(actor)` (for each of the six kinds the Condition that forbids
  it), `onlyManeuvers(actor)` (`{ only, by, bys }` or null; two Conditions with a `MUST` allow
  only what both allow), `mustAllows(must, { word, slug })` (Pass always), `rowForbidden(row, {
  cannot, must })` (the Maneuvers tab's question, a `MUST` asked first), `blockedByMust(actor,
  head)` (the two Reactions passes), `cannotWalk(cannot)`, `MOVES_BY_HAND`, `MUST_BLOCKS`.
- **THE GUARD LIVES IN `forbiddenMoves` AND NOWHERE ELSE** (ruling 495). `registerConditions`
  (`config/conditions.mjs`) notes whether any registered row carries a movement `CANNOT` or a
  `MUST` (`conditionsSayMovement()`). While none does, `forbiddenMoves` answers by NAME as the
  code did through 0.44.0 (Supine every kind, Prone every kind but a Crawl), through `lyingOf`
  (`move-kinds.mjs`), which also knows the old named Effect Supine. Once any row says one, the
  rows alone decide, for every Condition. A new reader of "may this creature move" asks
  `forbiddenMoves`, or `lyingFor` for a token (`documents/movement.mjs`), never a Condition by
  name.
- **Movement.** `classifyMove(feet, numbers, { terrain, cannot, legless })` (`move-kinds.mjs`,
  pure) answers `{ kind: "none", refused, wanted }` for a drag the mover cannot make; a mover
  that can neither Move nor Step Crawls if it may (ruling 496). `asManeuverMove(move, held, {
  cannot })` (`maneuver-move.mjs`) never forces a short drag into a Move the mover cannot make.
  The drag hook classifies BEFORE the off-turn request, so a forbidden drag is refused before a
  card goes to the GM.
- **Speed 0 means no movement at all** (0.49.1; rulings 572 and 574). `forbiddenMoves` also
  forbids all six kinds for a mover with no Speed and no Crawl (`standsStill(sys)`,
  `move-kinds.mjs`), naming `NO_SPEED` ("speed:0", no Condition's id) for each kind no Condition
  already forbids, so every reader above follows with no rule of its own. A creature the final
  Legs Wound has put down is not one: it has a Crawl (`SW.crawlFeet`, `config/movement.mjs`:
  half the Speed a Crawl is measured from, at least a foot while there is one, nothing when
  there is none), and `lyingFor` still answers `legless` for it. `lyingFor` answers `still`
  for the words. A reader that prints the reason tests for `NO_SPEED` before it asks
  `SW.conditionLabel` (`forbiddenWords`, the ruler's label, the tab's `reasonText`, Move
  Together's `cannotOf`). No reader forces a Crawl of a foot out of no Speed any more;
  `classifyMove` keeps its `per` at 1 or more as a guard on its arithmetic alone, and no reader
  of a mover that stands still reaches it (the ruler returns null for such a mover's trail).
- **The tab's sixth reason** is `forbidden`, said first (`visible.mjs`, `STATUS_REASONS`,
  `maneuverStatus`), handed in as `row.forbidden` by `helpers/situation.mjs`.
- **A forbidden use is SAID, never refused, and said ONCE, where the act is committed** (ruling
  497): `SwActor#sayForbidden` in `documents/actor/limits.mjs`, from inside `countUse`, from
  `prepare()`, and at the doors that are never counted. `countUse` takes `quiet` for a
  subordinate's parent and a Finish. A new door through which a creature acts needs its
  `sayForbidden`, beside its payment and not inside it.
- **A `MUST` blocks Reactions and Postures** (ruling 491): `reactions.blocked` with
  `reactions.blockedBy`, set by the two Reactions passes.
- **The lenient Conditions build** (`assets/lib/conditions_build.mjs`, `buildConditions({
  staged, resolve, lenient })`): a line that does not read becomes an ERROR ENTRY on its row, `{
  error, line, text }`, and is listed under `unread`; a fault in the sheet's structure still
  stops it; a release still stops on the first unread line. **Every reader of a Condition's
  `rules` must pass over an entry with `error`** (`collectRules` always did; `conditionHasRules`
  counts lines that read; `helpers/effects.mjs` lists them apart, in red).
- **What the review of 0.45.0 added, and a later change must keep.**
  - **A MESSAGE SAYS "WRITE" ONLY OF A LINE THAT READS ON THE CARRIER IT WAS TYPED ON, for
    every tag.** `grammar.mjs` reads a mended line before it offers it: `offer(lead, cell,
    effectText, tail)` answers "`<lead>`: write `<cell>`" when the line reads there, and
    "`<lead>`: that is `<cell>`, which still does not read: `<why>`" when it does not;
    `asBlock(keyword, args)` is the same for a keyword wrapped in EFFECT. A slip found in
    `features.mjs` throws through `effectSlip(lead, effectText, tail)`, which puts `offer` on
    the error for the grammar to finish. A new "write ..." message goes through one of them.
  - `kinds/cannot.mjs`: an excepting word (`EXCEPTING`: but, except, only, not ...) is refused
    by name and NEVER dropped (the line without it forbade the opposite); a near word for
    movement (`NEAR_MOVEMENT`) is told `movement`; "one Defense to a line" is said only
    where a Defense or the word `defenses` is written.
  - `kinds/must.mjs`: `pass` is refused by name (always allowed, never written) with the line
    without it; two names the resolver knows, joined by anything but a comma, are told the
    comma (`partsOf`); a name is a row of a sheet of actions, so a Reaction TALENT or a Posture
    cannot be named and a row with the Reaction trait can.
  - `features.mjs`: square brackets inside a block are refused (`nestedBracket`); `SPEED`
    followed by a bonus is the tag with its colon lost, never the keyword.
  - `effects.mjs`: a semicolon after `CANNOT` or `MUST` is told the comma.
  - A stored rule that names nothing is summarised ("cannot (no kind of movement is named)",
    "may use only Pass") and `onlyManeuvers` passes a `must` rule with no named Maneuver over.
  - `mustCensus({ asked, actions })` (`assets/lib/conditions_build.mjs`), called by
    `assets/build_foundry.mjs`: each `MUST` name held to the sheets of actions as they are
    NOW (no row, an Activity or an Endeavor, a row not enabled: a warning each). The
    Conditions build alone still reads a name against the actions of the last build.
  - `documents/item.mjs`: the roll a request resumes is quiet for a Prepared Maneuver
    (`quiet: request.prepared === true`), which was said where it was Prepared; a `use` hook
    is handed `cannot` on the context and on the target as PLAIN DATA (`cannotOf`), because a
    kind's file cannot import `cannot.mjs` (the reader imports the registry, which imports
    the kind), and `kinds/permit.mjs` warns of an ally or a user who cannot Move.
  - `helpers/situation.mjs` answers `forbidden` out of `statusOf`, and a selected row that
    is forbidden carries `forbiddenNote` (a selected row is always listed).

**0.41.0 (2026-12-03).** TWO NEW KINDS, `travel` AND `initiative`, EACH WITH NO HOOK AND NO HOOK
POINT (rulings 429 to 440; thirty kinds). Mike wrote `[EFFECT INIT: OPTION endure]` on Hustle ("I
want make sure when someone is using that exploration activity, it gives them an option to roll
initiative with Endure") and chose by question: ask at the roll, and Scout's +1 as his own line,
mended.

- **`activity.mjs`** (pure; it imports `syntax.mjs`, `check.mjs` and the config, none of which
  reaches the registry, so a kind's file may import it) is THE ONE READING of an Exploration
  Activity. `readTravel` reads `[TRAVEL SPEED full|double|half]` (stored `{ kind: "travel", speed
  }`); `readInitOption` reads `[INIT OPTION <Constellation>|relevant]` (stored `{ kind:
  "initiative", relevant, constellation, name }`; a Maneuver, a Lore, the Origin and a group
  refused); `activityPlanOf(rules, stored, storedCheck)` answers `{ travel, check, initiative,
  gives, effect, declared }`: the row's blocks first, else the stored fields
  (`system.exploration`), so the Activities built before the words existed keep working.
  `relevant` is the stored word `SW.ACTIVITY_CHOICE`. The action model derives
  `system.activityPlan`, `explorationOf` in `helpers/party.mjs` returns it, and the build asks the
  same function (`assets/lib/activity_build.mjs`). **A new reader of "what is this Activity" asks
  the plan, never `system.exploration`.**
- **`INIT` IS A KEYWORD AND A TAG, AS `CHECK` IS** (`KEYWORD_AND_TAG` in `features.mjs`):
  `[INIT OPTION Endure]` is the block and `[EFFECT INIT: 1 situation]` the bonus. Each written the
  other way is told what to write (`[EFFECT INIT: OPTION endure]`, `[INIT: OPTION Endure]`, `[INIT
  1 situation]`, `[EFFECT INIT 1 situation]`), and the self-test reads every offer back. A third
  word that is both goes in that list, and is then handled wherever `CHECK` is (`readBlock`
  twice, `grammar.mjs` three times, `effects.mjs` once).
- **AN OFFER, NOT AN ORDER (ruling 434).** `bestOption(options)` (the higher total, the
  Activity's on a tie) and `orderedOptions` are the one answer for the window
  (`apps/initiative-picker.mjs`), the tracker's die (`SwCombat.rollInitiative`) and the
  Combatant's own getter.
- **THE GIFT.** An Activity's `[EFFECT INIT: <value> <type>; FOR: allies]` is an ordinary `bonus`
  rule; what is new is who reads it. `isInitLine`, `giftProblem(rule)` (a target, a distance,
  `FOR: enemies`, a LIMIT, an IF: the build stops, the Item window warns) and `giftOf(rule)` ->
  `{ value, type, who }` are asked by `activityGifts` in `helpers/party.mjs` for Begin the
  encounter, never by a roll. `declared.init` on the plan says the row WRITES an INIT line,
  readable or not (the review): a Scout whose line has a problem gives nothing, and only a row
  with no line at all gives the +1 by its name. **`collectRules` (`engine.mjs`, `isExplorationActivity`) does not
  file an INIT line carried by an Exploration Activity on the character who owns a copy**, or the
  line would reach every ally on every Initiative on top of the gift.
- **NO PARSE CONTEXT CAN TELL AN ACTIVITY'S ROW FROM A MANEUVER'S** (both are `itemType:
  "action"`), so the two blocks read on any action's row and THE BUILD refuses them off an
  Activity's (`readActionRow` in `assets/lib/activity_build.mjs`); the Item window says so for a
  world Item (`STARWROUGHT.Rules.activityOnly`).
- **`CHECK` on an Activity's row** is the `check` kind unchanged; the build holds it to one
  Constellation or `relevant` with nothing after it (ruling 436).
- **`effects.mjs`**: `readEffectLine(text, { context, written, stillWrong, mended })`. A component
  after a comma is told the semicolon, with the whole block mended as it was typed
  (`mendCommas`: the commas outside parentheses and quotes alone). **"write ..." is said only of
  a line that READS** (the review of 0.41.0): the grammar hands `stillWrong`, which reads the
  mended line through its kind and an AURA block's ring, and a line with a second slip is told
  "With semicolons the line is ..., which still does not read: ...". **A new message that offers
  a mended line must check that the line reads, or not say "write".**
- **What the review of the grammar added, and a later change must keep**: a slip written where no
  block is read (the custom effects field, a Condition's row: `NO_BLOCK_CARRIERS` in
  `effects.mjs`) is never told to write a block; a feature kind's own name typed as a line is
  told its KEYWORD (`initiative:` is `INIT`, `sense:` is `SENSES`; `grammar.mjs`); `features.mjs`
  imports `travelSpeedWords` from `activity.mjs`, which imports nothing of the grammar's; an
  AURA block's line on an Activity's row is told about the block (`giftProblem` reads the rule's
  own text); **in `RULES` (`assets/build_report.py`) and in the red-cell tool's hints a row is
  keyed on a message's OPENING words, never on a sentence another message carries too**, and the
  carrier refusal's row sits above the INIT row.

**0.40.1 (2026-12-02).** NO NEW KIND, TAG OR HOOK POINT: two words after `VISIBLE` (rulings 420
to 428). Mike wrote `[VISIBLE bind or exposed]` on Recenter and was refused ("Exposed *is* a
condition"), then named the second word and made its Condition ("change 'critical hit' to
'critically hit'; I have just made a condition called "critically hit"", Takes Zone).

- **`visible.mjs`**: `readZoneState(words, written)` reads `exposed` and `critically hit`, each
  with a Zone after it or none, as `{ test: "exposed" | "criticallyHit", zone? }`; `readWith`
  reads them after `with` as `{ mirror, zone? }` and tells a `not` there where it goes;
  `refuseZoneAsEffect` answers `effect exposed`; `termWords` has the English; `bare` answers
  from `s.exposed` and `s.critical`, the lists of Zones the caller hands over (`zonesHave`: null
  with no list, so "cannot tell" stays listed). `VISIBLE_WORDS` has the four forms, which the
  grammar document's gate holds to its table.
- **THE ZONE IS THE TRUTH.** The words read `system.zones.<zone>.exposed` and `.critical`
  (`helpers/situation.mjs`: `zonesMarked`, `situationOf`'s `exposed` and `critical`, and the same
  two on each `near` entry), never the eight statuses that mirror them. `effectList` still
  carries those ids among a creature's Conditions, as it always did for Exposed; nothing can name
  them.
- **ONE READING OF THE WORDS AS WRITTEN: `zoneStateOf(written)`** in `config/conditions.mjs`
  (`{ family, zone, extra }`, or null), by the WORDS typed and never by letters squeezed together
  (the review: squeezed, `ex posed` read as the word). `extra` is what follows the word that is
  no Zone. The `VISIBLE` reader refuses an `extra` ("name a Zone"); the name reader
  (`readEffectName`, `effect-list.mjs`) and `refuseZoneAsEffect` refuse only the exact shape, so
  a name that merely begins with one (`Exposed Nerve`) is a named Effect; `kinds/prevent.mjs`
  asks it to say what `IMMUNE` can name (`exposed` alone is still its older word for Expose).
  `mirrorFamilyOf(name)` is a different question, the registry's: a NEW Condition may not be
  named, or begin with, either family.
- **ONLY `VISIBLE` READS THEM (ruling 428).** A kind that reads a name through `readEffectName`
  refuses both with what does read them. A new kind that should read a Zone's state reads the
  Zone (the `near` entry or the actor's `system.zones`), never a status.
- **The registry and the mirror** are the config's and the documents' (`config/conditions.mjs`:
  `criticalZone`, `mirror`, `CRITICAL_CONDITIONS`; `documents/actor/position.mjs`:
  `setCriticalEffect`; `starwrought.mjs`: `registerExposedStatuses`). `prevent.mjs`,
  `condition-set.mjs` and `applied.mjs` ask `mirror` where they mean "a status that mirrors a
  Zone", and `zone` still means Exposed alone.

**0.40.0 (2026-12-02).** ONE NEW KIND, `resolve`, WITH NO HOOK POINT, AND ONE KIND RENAMED, to
`visible` (rulings 403 to 419). Mike: "for native functions like Strike and Cast, I think I should
have a RESOLVE grammar ... That way it is explicit when an action uses a built-in/native
automation", and of the block of 0.28.0, which says when the Maneuvers tab lists a row: "since
that is what it really is doing, anyway".

- **The words are `native.mjs`** (this folder; pure, it imports `config/names.mjs` alone):
  `NATIVE_WORDS` (sixteen Maneuver words and eleven Reaction words, each `{ word, name, family,
  aliases, byName }`), `nativeEntry(slug)`, `readNativeWord(written)`, `nativeWords(family)`,
  `writtenWord`, `nearestNativeWord`, and **`nativeWordOf(item, family)`, the ONE answer to "which
  word runs this row"**: the Item's own `resolve` rule, else its name, with `declared` saying
  which. The code says "native" because every kind is already handed a `context.resolve` that
  means something else.
- **The kind** (`kinds/resolve.mjs`): a feature block, `RESOLVE` before `EFFECT` in
  `FEATURE_KEYWORD_LIST`, never in `EFFECT_TAGS` or `EFFECT_KINDS`. Maneuver words are read on
  `itemType: "action"`, Reaction words on `itemType: "talent"`, each refused on the other. Stored
  `{ kind: "resolve", what, name, family }`. It imports `syntax.mjs` and `native.mjs` alone.
- **THE BLOCK WINS OVER THE NAME, AND A ROW WITH NO BLOCK IS STILL RUN BY ITS NAME** (ruling 416),
  until the blocks have shipped and Mike says to end it. `posture` is the one word that is never
  read from a name (`byName: false`).
- **One table for what a word runs: `RESOLVERS` in `module/documents/maneuvers.mjs`**, keyed by
  the word: `run` (the system runs the row), `elsewhere` (the i18n key of what pays for it),
  `visible` (the conditions the tab reads while the row has no `VISIBLE` block of its own),
  `characterOnly`, `raised` and `traits`. It replaced six tables keyed by a name.
  `resolverOf(word)` reads an own key only.
- **`nativeOf(item, { actorType })` in `cost.mjs`** joins the two: `{ word, name, declared,
  resolver, runs, elsewhere }`. `SwItem##useManeuver` and `##performSubordinate`, `paidElsewhere`,
  `costRoad`, the two censuses and `maneuverRow` (`helpers/situation.mjs`) ask it. **A new reader
  of "does the system run this row" asks `nativeOf`, never a name.**
- **`findNative(actor, word, { anywhere })` in `helpers/content.mjs`** finds a word's row for an
  actor (its own rows, the Basic Maneuvers, then the world and the pack), in each place a row that
  declares the word before one that is named for it: Recenter's cost, Gain Control's row, Reload's
  row, and the Recenter Macro through `game.starwrought.findNative`.
- **Reactions** (`helpers/answers.mjs`): `reactionKeyOf(item)` reads the Talent's block, else its
  name (a row of `SW.REACTIONS`); `isGenericPostureFor` reads `[RESOLVE posture]`, else the rule
  it always had; `postureDefenseOf(item)` is the Defense such a Posture stands on (ruling 419),
  null for a Talent of any other Constellation; `reactionRunBy(item)` says how the system knows
  (`declared`, `name`, `root`, `rule`). **ONE REACTION TO A TALENT** (the review): a Root that
  declares a word is that word alone, so `ownedReactions` and `postureRule` no longer read its
  Training's grant for it. The Item window prints how the system knows under the As read list
  where the row has no block (`runNotes`; for a Maneuver's row through `nativeOf`, asked for
  whoever holds the Item), and warns of a second block and of `posture` on a Talent of no Defense.
- **`nearestNativeWord(written, prefer)`** looks at EVERY word of both families (`pary` on a
  Maneuver's row is Parry, and the kind's message says which row that is written on); a word of
  five letters or fewer must be one letter off to be a slip.
- **The build's census** is `assets/lib/native_census.mjs` (`nativeCensus`), which imports
  `nativeOf` and `reactionRunBy`, so the build and the table cannot disagree. Two blocks on a row
  and a block on an Activity's or an Endeavor's row are its two errors.
- **`visible`** is the kind of 0.28.0 under its new name: `kinds/visible.mjs`, `visible.mjs`
  (`readVisible`, `visibleWords`, `visibleFor`, `VISIBLE_WORDS`), the tab's reason code
  `"visible"`, the As read words `listed while: ...`. The keyword it had is no word of the
  grammar: nothing reads it, and a cell that writes it is told what any unknown keyword is told.
  The aura's `VISIBLE` operator left `OPERATORS`, so the word means one thing.
- **A new word** is a row of `NATIVE_WORDS`, a row of `RESOLVERS` (a Maneuver) or of
  `SW.REACTIONS` (a Reaction), its row in a table of the grammar document's `resolve` section
  (the build's document check holds every word to one), and its checks in the self-test.

**0.38.0 (2026-11-19).** ONE NEW KIND, `cannot`, WITH NO HOOK POINT (rulings 385 to 392). Mike:
"Grabbed currently is hard-coded to 'cannot Evade' ... I would like to make that an automation
grammar to prevent the use of a Defense." `[EFFECT CANNOT: evade]` on a CONDITION'S ROW (and
nowhere else this release, as `IMMUNE: TRAIT(...)` and `COST` began): whoever has the Condition
cannot answer an attack, or a Maneuver's check, with that Defense.

- **The kind** (`kinds/cannot.mjs`): tag `CANNOT` in `EFFECT_TAGS`, `CONDITION_ROW_TAGS` and
  `EFFECT_KINDS`; one Defense by name (`defenseKeyOf` in `check.mjs`), no component; stored
  FLAT, `{ kind: "cannot", defense, name }`. WHAT WAS WRITTEN DECIDES THE MESSAGE, never the
  number of commas: the words after the tag are read one by one (`wordsOf`), so `move, step`
  is "not read yet" and `evade guard` is "one Defense to a line". The file imports nothing
  that reaches the registry.
- **The reader is `cannot.mjs`** (this folder): `unusableDefenses(actor)` answers, for each of
  the four Defenses, the id of the Condition that takes it away, or null. Condition carriers
  alone through `rulesOfKind`; an "against X" carrier passed over; `reasonOf(item, held)`
  walks the creature's own set up to the Condition it has itself. IT RUNS INSIDE BOTH DEFENSE
  PASSES, SO IT NEVER THROWS: an entry of a shape it does not know is passed over. **The old
  rule is a guard here** (`EVADE_BY_HAND`): Evade while Grabbed or Restrained, for each only
  while that Condition has no row. THE ROW IS THE WORD: with a row and no line, nothing.
- **The two Defense passes** (`data/character/defenses.mjs`, the npc model in `data/actor.mjs`)
  write the answer onto `system.defenses[key].unavailable` for all four Defenses, where every
  reader of an unusable Defense already looked; each of those is generic over the key.
  `unavailableEvade` and `heldConditions` left `data/character/shared.mjs`.
- **IT IS ABOUT ANSWERING** (ruling 389): nothing outside an answer reads `unavailable`. The
  Wind check, the default Initiative, a Search and a Defense rolled from the sheet never ask.
- **One rule for "may this Defense answer"**, in `helpers/answers.mjs`: `unusableReason`,
  `usableAnswers` (with none usable every one permitted stands, ruling 390) and
  `refusedDefense`. `legalAnswers` offers no Reaction and no Posture on an unusable Defense;
  `isLegalAnswer` refuses a refused one. The Combat window draws from them and the
  coordinator's `#commitDefense` refuses by them (`unusableDefense`), so the two cannot
  disagree, though each reads its own copy of the actor.
- **AN ANSWER IS JUDGED ONCE, AT THE REVEAL** (ruling 391). `defenseThresholdFor({ ..., frozen
  })`: frozen, the Defense, the Reaction and the Posture stand as given (no "cannot be used"
  move, no Head Wound drop, no "Talent since removed" drop) and only the numbers are read as
  they are now. `#reveal` reads UNFROZEN and stores what the read kept; `#resolvePairing` and
  `thresholdForCard` (a reroll) read FROZEN, with the one Defense permitted. **A new caller
  that reads a Threshold for an answer already revealed passes `frozen: true`.**
- **The Combat window reads the draft BEFORE it renders** (`#onCommit`): a render prepares its
  context at once, and that clears a draft whose Defense has become refused. It redraws on
  the three ActiveEffect hooks, by a timer.
- **The build** (`assets/lib/conditions_build.mjs`) warns when no `CANNOT: evade` line reaches
  Grabbed or Restrained (the rule the code used to hold), and when a `CANNOT` line sits on a
  Condition that takes X (it reaches everyone).

**0.37.0 (2026-11-19).** ONE NEW KIND, `cost`, WITH NO HOOK POINT (rulings 375 to 384). Mike, of
the Heedless row ("Maneuvers with Concentrate take 1 extra action"): "how should we automate
Heedless?" `[EFFECT COST: 1; IF: TRAIT(Concentrate)]` on a CONDITION'S ROW (and nowhere else this
release, his choice, as `IMMUNE: TRAIT(...)` began): while a creature has the Condition, a thing
that carries the trait outright costs that many more actions.

- **The kind** (`kinds/cost.mjs`): tag `COST` in `EFFECT_TAGS`, `CONDITION_ROW_TAGS` and
  `EFFECT_KINDS`; one descriptor (a whole number, 1 to 6) and exactly one `TRAIT(...)` condition,
  one word; stored FLAT, `{ kind: "cost", value, trait, name }`. On a COST line `TRAIT(...)` is
  the thing being USED (the effect reader stores a trait the same after `IF:` and `IFT:`; the
  kind decides what it is about). **No hook, as `ignore` has none**: `costRaise(actor, traits)`
  (in `cost.mjs`, below) reads `rulesOfKind(actor, "cost")`, Condition carriers alone, one
  carrier once (its largest matching line), carriers added, an "against X" carrier passed over,
  a stored value above the ceiling read as the ceiling; `carriesTrait` wants the trait written
  alone (`traitGroups`: "A or B" is neither). **THE KIND'S FILE IMPORTS NOTHING THAT REACHES THE
  REGISTRY** (`syntax.mjs` and `operators.mjs` alone): the reader needs the engine, the engine
  imports the registry and the registry imports the kind, so with the reader in the kind's file
  an import of it before the registry threw "Cannot access 'cost' before initialization" (the
  review of 0.37.0). `cost.mjs` imports the registry first and may be imported first; the
  self-test imports each of the two first, in a process of its own. (`kinds/ignore.mjs` has had
  the shape the kind's file had since 0.15.0 and loads only because the engine is reached before
  it: stated, not changed.)
- **What a raise reaches is `cost.mjs`** (this folder), ONE ANSWER FOR THE CHARGE, THE SHEETS
  AND THE BUILD: `costRoad(item, { actorType, owned })` names the road a Maneuver's cost takes,
  in the order `SwItem##useManeuver` takes them (`builtin`, `recenter`, `use`, `elsewhere`,
  `reaction`, `passive`, `row`), and `rowRaise` raises only on `row` and `recenter`.
  `paidElsewhere` lives there too (it moved from `documents/item.mjs`), with `raiseWords` and
  `raiseReason`. **A new road through `##useManeuver` needs its line in `costRoad`**, or the tab
  and the charge disagree. What a SHEET shows is `shownRaise` (`helpers/situation.mjs`):
  `rowRaise`, and nothing for a row while the `trackActions` setting is off, since the charge
  then never asks (Recenter's stands: it pays whatever the setting says).
- **The raise is added in `##chargePlan` alone**, at its two `picked: true` answers. The plan
  carries `n` (what is paid), `listed` (the row's own cost for this use, the VERSION) and
  `raise`. `##applyCost` answers `listed`: **`IF: COST(<n>)` is the version used, never a raised
  price** (ruling 380). A Prepared Maneuver stores `listed` beside `cost` in
  `system.actions.preparing` (free-form), and `finishPrepared` hands `listed` back as `paid`
  and `cost` as `charged`, which only the Finish card's glyph reads.
  `##useWithRules`, the Reaction branch and `partOf` are NOT raised. **The reason is said where
  the spend is not**: an adversary's spend card is never posted, so its Maneuver's own card
  carries the reason line and its check card's subtitle carries "(Heedless +1)".
- **Recenter** pays in its own code: `SwActor#recenterCost({ item })` reads the row's traits (the
  row handed in by the built-in, else `findNative` in `helpers/content.mjs`, 0.40.0), and only when
  no row can be read do the traits kept in code stand in (`RESOLVERS.recenter.traits` in
  `documents/maneuvers.mjs`); the build holds that list to the shipped row (`builtInTraitNotes`).
  The `raised` flag of a `RESOLVERS` entry names the rows that ask.
- **The build** (`costCensus`): a `COST` line's trait that no shipping Maneuver carries outright
  (or that only rows costing no actions carry), and one carried by something the raise does not
  reach (a road above, a Talent, a weapon). A basic row is read as used from the compendium
  (`owned: false`), a granted one as owned.

**0.36.0 (2026-11-19).** No new kind and no new hook point: ONE NEW TAG, `SKILL`, AND TWO RULES
OF THE `bonus` KIND CHANGED (rulings 366 to 371). Mike: "Can't CHECK include ALL rolls/thresholds,
but ATK and DEF just mean attack checks and defense checks respectively?"

- **Two scopes** (`SCOPES` in `kinds/bonus.mjs`; `scopeReaches(slug, kind)` is the one test). The
  new scope `rolls` reaches `check`, `initiative`, `attack` and `defense`, and is what a bare
  `CHECK:` is read as. The scope `checks` is UNCHANGED (`check`, `initiative`) and is what the
  new bare tag `SKILL:` is read as. So **a stored rule keeps the meaning it was read with**: a
  rule stored before 0.36.0 with `to.slug: "checks"` behaves as it did, and becomes `rolls` only
  when its cell is parsed again: by the build, by `SwItem#_preUpdate` when a world Item's
  `system.automation` TEXT is in the change, or by `prepareEffectsUpdate` (`rules/effects-state.mjs`) when a custom effect row's
  text or label changed. **Sync content does not parse**: it passes `swBuilt: true` with the
  source's whole `system`, and `_preUpdate` then leaves the build's `system.rules` as they are
  (through 0.35.1 it parsed the text again for every Item the sync wrote, so a client newer than
  the pack sources changed the meaning of whichever copies it happened to write). `summary()`
  names a scope as it is known now, so such a rule reads "to Skill checks".
- **One carrier is one circumstance.** The hook's `source` is `rule:<carrierKey>` (it was
  `rule:<carrierKey>:<target slug>`), so `resolveModifiers` keeps the strongest bonus and the
  strongest penalty of ALL of one carrier's lines that reach a roll. Every consumer resolves the
  union of what the Defense pass stored and what the moment adds, so this holds on every path:
  the second reader of the design ran ten kinds of roll and seven adversary numbers. A kept road
  roll keeps `source` on its record AND hands it back (`roadRoll` in `helpers/party.mjs`), and an
  attack's pairing card lists what counted (`listed` on the result of `SwCheck.resolveAgainst`;
  `modifiers` stays the die's lines and then the pairing's, which a reroll splits by position).
  A line that is set aside still files its `LIMIT` mark, and a ticked claim weaker than a
  standing line of the same carrier is spent for nothing: both stated, neither built.
- **An every-roll line is counted once because the Defense pass folds it in.** `prepareDefenses`
  asks `kind: "defense"`, which `rolls` reaches, so the line is in each Defense's stored
  modifiers; a roll that rolls those modifiers (a Defense roll, a Defense rolled as a check, an
  Initiative with Awareness) asks `momentOnly`, which drops a static line. A NEW SCOPE THAT
  REACHES `defense` IS COUNTED THIS WAY AND NEEDS NO EXCEPTION; one that does not reach
  `defense` is not in the stored modifiers and stays out of those rolls (the `SKILL` quirk).
- **`callHook`'s second look asks what the Defense pass asked** (`kind: "defense"`, no Item, NO
  RANK, `staticOnly`): a one-roll custom effect, or a Skip, is spent only by a roll whose Defense
  number really held the line. Through 0.35.1 a static line to Skill checks was spent by a Wind
  roll that never applied it.
- **A kind's own name for a tag list is derived**: `SKILL` is in `EFFECT_TAGS` (after `check`,
  which stays the `bonus` kind's first tag), `MODIFIER_TAGS` and `CONDITION_ROW_TAGS`; the
  scope words `rolls` and `checks` are refused as targets by `bonus`, `give` and `substitute`.
- **Not built:** `prepareDefenses` passes no `rank`, so a static line with `IF: RANK(roll ...)`
  never holds on a Defense, an every-roll one included: such a line reaches checks, attacks and
  an Initiative rolled with a Skill, and no Defense roll, Defense rolled as a check or default
  Initiative. The kind WARNS at parse (`context.warn`) for a bare `CHECK` and for `DEF`.
- **Three slips are told what to write** (the review): a tag in a block of its own (`[SKILL 1
  situation]`, `readBlock` in `features.mjs`), a tag inside EFFECT with its colon lost (any tag
  now, `grammar.mjs`), and a comma with nothing after it (`effects.mjs`: refused, since the line
  would otherwise read as every roll). A message that says what to write prints the value AS
  WRITTEN (`-N`, never the sign it is stored as).

**0.35.0 (2026-11-19).** No new kind and no new hook point: THE `prevent` KIND READS A THIRD
FORM, AND ITS HOOK POINT IS ASKED A SECOND QUESTION (rulings 350 to 360). Mike: "I want to add
an automation to make the person immune to attacks/spells/effects/etc. with the Visual trait.
We already have [IMMUNE] in automation grammar, so should we extend it to allow for adding of
Traits in there?" `[EFFECT IMMUNE: TRAIT(Visual)]` on a CONDITION'S ROW (and nowhere else this
release; nothing after it) is stored as the kind's own rule with two more fields, `{ kind:
"prevent", effect: "trait", trait: "visual", name: "Visual" }`, so every rule stored before is
unchanged. `IMMUNE` joined `CONDITION_ROW_TAGS` (`syntax.mjs`) in that form alone: a Condition
or `expose` after it is refused on a Condition's row.

- **The question.** `ruleTraitImmunity(actor, traits, { other })` in `engine.mjs` asks
  `rulePreventers` with `effect: "trait"` and the thing's trait keys in `threat.traits`, where
  the hook already looks for `IFT: TRAIT(...)`. It passes NO scene and NO encounter, so every
  client answers the same and the answer spends nothing: a triggered point asked as a
  calculation. `immunity.mjs` is the pure half (`traitGroups`: a thing's traits as groups of
  alternatives, "Auditory or Visual" one group of two; `coveredGroup`: immune when any ONE
  group is wholly covered; `immunityWords`). `prevent.mjs` has the Foundry side
  (`traitImmunity`, `immunityNote`, `immunityRecord(target, name, traits, { other, key })`).
- **Against one creature.** The hook passes over a carrier that is a Condition held only
  "against X" (`carrier.condition.against`) unless `context.other` is one of those creatures.
  A caller that knows who is acting passes `other`.
- **Where it is asked.** Wherever a thing would land, and each place asks for itself: the roll
  window (`#rollPlanned` in `documents/item.mjs`, `defendFromCard`), the card as it is posted
  (`immunityOf` in `dice/check/card.mjs`, which keeps `flags.immune`, and the traits as
  `flags.itemTraits` for the write to ask with), a request card as it is drawn (and it is drawn
  again when a Condition comes to its target or goes), the write (`applyOnce` hands `applySide`
  no lines and one note; `giveOnce` refuses), and the attack (`AttackCoordinator.#resolvePairing`
  hands `SwCheck.resolveAgainst` the record: the note, no damage buttons, no Expose of the
  defender). A reroll asks again, of either kind of card: `rerollCheck` through the card it
  posts, `rerollCard` with the attack's traits as the first card kept them (`flags.threat.traits`).
  Nothing is refused: the system says it and goes on (ruling 354).
- **A caller that lands something new on a creature asks `immunityRecord` first.** A Maneuver
  whose whole use is a `MARK`, a `PERMIT` or a `SUBORDINATE` line does not ask yet.

Beside it, A CONDITION HAS TWO TEXTS: a registry record holds `effect` (the rules text) and
`flavor`, read through `conditionEffect(id)` and `conditionFlavor(id)`. `conditionDescription`
is gone, so a reader that was missed fails at import.

**0.34.0 (2026-11-19).** The twenty-fifth kind, `check` (rulings 337 to 349), and no new hook
point. Mike: "when I add new talents I don't want to hard-code what the check is. So wouldn't it
make sense if the check was also using automation grammar, as well as the success/failure
effects?" Through 0.33.0 the check a Maneuver rolls was GUESSED by the build from the row's
Constellation column and the Effect's prose ("vs. Evade or Guard" read as Evade alone). It is now
DECLARED on the Maneuver's own row as a feature block, `[CHECK Athletics or Acrobatics vs Evade
or Guard]`:

- **The pure half is `check.mjs`**: `readCheck(data, context)` (left of the word `vs`: `relevant`
  or Constellations joined by `or`; right: Defenses joined by `or`, or one number), the words,
  and **`planOf(rules, stored)`**, the one reading of what a Maneuver rolls: the row's `check`
  rule when it has one, else the three stored fields (`system.check`), which stay for a row with
  no block. The action model derives it as `system.checkPlan`, and every reader of a
  Maneuver's check asks the plan (`SwItem#useManeuver`, `maneuverAttributeOf`, the Item
  window, the build's `checkOf`). The road's `explorationOf` in `helpers/party.mjs` still reads
  `system.check`: an Activity cannot carry a block.
- **`kinds/check.mjs` is a wrapper with NO HOOK, on purpose**, as `visible` is: a `use` hook
  would send the row down `#useWithRules`, which never rolls. Nothing asks the kind at a roll;
  `SwItem` reads the plan. So `check` is in `FEATURE_KEYWORDS` (before `EFFECT`) and never in
  `EFFECT_TAGS` or `EFFECT_KINDS`, and it has no On / Skip / Off.
- **`or` is whoever it affects** (Mike): left of `vs` the one using the Maneuver picks
  (`pickConstellation({ only })` in `documents/actor/checks.mjs`); right of `vs` the target
  picks, by buttons on a chat card. The request's rules are pure, `check-request.mjs`
  (`validRequest`, `usableDefenses`, `validAnswer`, `standingAnswer`, `requestState`,
  `userDegree`, `adversaryCheck`); the cards are `documents/cards/check-request.mjs`, modelled
  on the Gain Control request. This is a triggered moment with no hook point of its own: the
  event is the request card's id, an answer is a card (the first valid one in log order stands,
  and its author must own the target or be the GM), and one request gives one roll (`resultOf`,
  `countsForRequest`, `requestStillWaits`). **A REQUEST'S OWN AUTHOR IS CHECKED TOO**
  (`validRequest`, read by `recordOf`: the GM, or an owner of the creature using the Maneuver),
  because this is the first card chain that acts unasked on the GM's client: a player's roll
  card makes it post the adversary's result. The review of 0.34.0 found the hole; a card with a
  request's flags from anybody else is no request.
- **`splitAlternatives` in `syntax.mjs`** is the one reading of `a or b or c`, shared with
  `visible.mjs`, which used to keep it.
- **An adversary rolls nothing against a player's character** (Mike: "players ALWAYS roll vs.
  NPCs"): the player rolls the Defense against the adversary's typed number
  (`system.checks.<slug>`, `checkNumber(slug)` on the npc model, blank 10, moved by its
  Conditions through `conditionModifiers`), and the GM's client posts the Maneuver's own result
  card with the degree read from the other side (`userDegree`). `ruleApplies` is asked for the
  adversary there, so the APPLY buttons need no change.
- **The forms written the other way are each told the right one.** `[EFFECT CHECK Athletics vs
  Guard]` is told the block (`grammar.mjs`'s keyword lookup; with a colon, `effects.mjs`'s
  modifier-tag message), `[CHECK: ...]` the effect block (`features.mjs`: only a word that IS an
  effect tag and no feature keyword is told to wrap itself, so `[TRAIT: Human]` and `[SPEED: 6]`
  keep the keywords message the red-cell tool reads). A bonus to checks stays `[EFFECT CHECK: 1
  condition, aid]`, and **`isBonusShape` (`check.mjs`) is asked FIRST wherever a `CHECK` is
  read** (the kind before its carrier refusal, and both of `grammar.mjs`'s branches), so a bonus
  with its colon lost is told the effect form on a Talent as on a Maneuver.
- **The census** (`effectCensus` in `applied.mjs`) reads the rule, so a declared row is never
  told it "rolls no check" whatever `rolls` the caller handed over, and warns on a CHECK block
  beside a line that takes the whole use (`takesUse`: MARK, PERMIT, SUBORDINATE) or on a
  built-in (`runsItself`). A row another act pays for (`runsElsewhere` and not `runsItself`:
  Leap, Cast) is still used from its row and rolls its declared check, so it is not warned.

**0.33.0 (2026-11-18).** No new kind and no new hook point: THE CONDITIONS ARE DATA (rulings 322
to 336). `data/conditions.xlsx` is the only source for what a Condition says and does, and its
rows fill a live registry (`../config/conditions.mjs`: `registerConditions(rows)` rebuilds from the
built-ins plus the rows; a row that names none makes a Condition, Supine the first). Four things
in this folder carry it:

- **A Condition's row is an item type** (`CONDITION_ROW` in `syntax.mjs`, `itemType: "condition"`).
  It reads the `bonus` tags alone (`CONDITION_ROW_TAGS`: CHECK, ATK, DEF, INIT; `grammar.mjs`
  refuses the rest and every feature block), and `kinds/bonus.mjs` refuses on it every component
  that asks about an owner (RANK, FOR, ALLIES, SEEN, LIMIT, CLAIM, MARKED, EFFECT).
- **`N` is a value** (`effects.mjs`), read on such a row alone: stored `value: -1, scale: "N"`,
  copied by `bonus`'s `parse` (which returns a fixed list of fields) and multiplied in its hook by
  the carrier's value. `summarize` says `-N`.
- **What a creature HAS** is `condition-set.mjs` (pure): `closeConditions({ direct, torso })`
  closes its statuses over each Condition's `includes`, adds Off-Guard for a Wounded or struck
  Torso (the STORED `zones.torso.wounds` and `.critical`, since the rules are collected before the
  Wounds are derived), and keeps an inclusion written "against X" apart, keyed by the uuid of the
  creature that applied the including Condition (`flags.starwrought.applied.by`). `effectList`
  reads the same closure, so `EFFECT(...)`, `[VISIBLE ...]` and the numbers agree; `listHas`
  takes a `viewer` for "against X". `APPLY` and `REMOVE` stay on the raw statuses.
- **The carrier.** `collectRules` adds one for each Condition in that set that carries lines
  (`conditionCarriers` in `engine.mjs`: `{ id: "condition:<id>", type: "condition", condition:
  { id, value, against, via, direct } }`), so the `modifiers` hook point reads a Condition's
  lines as it reads a Talent's. One Condition is one `source`. The `bonus` hook treats an
  "against X" carrier as a rule read only where the roll's other party is known, and lets it
  through `pairingOnly`. A Condition's line has no state: `rulesOfKind` never reads one for it
  and `helpers/effects.mjs` lists the lines read-only (`conditionInfo`). **Do not add
  "condition" to `RULE_ITEM_TYPES`**: it is no Item.

`conditionModifiers(actor, context)` is `ruleModifiers` held to the Condition carriers, with no
scene: what an adversary's numbers read (its own Talents stay unread) and what a character's
weapon rows add. **The old hard-coded numbers are guards now, not gone**: the Off-Guard,
Frightened and Fatigued blocks in `data/character/defenses.mjs`, `dice/check/modifiers.mjs` and
`data/character/offense.mjs` stand only while `conditionHasRow(id)` is false (no row of the
workbook describes the Condition; a row whose cell is `N/A` IS the word), so a world whose
Conditions file could not be read keeps the numbers it had and nothing counts twice. **A stored
reference parsed before a row made a Condition of its name means the Condition** (`conditionOfRef`
in `effect-list.mjs`: `listHas`, `applyEffectTo`, `removeEffectFrom`, the `apply` kind's lines,
`bare()` in `visible.mjs`). The build's half is `assets/lib/conditions_build.mjs`.

**0.32.0 (2026-11-17).** The twenty-fourth kind, `apply` (rulings 311 to 321), and the seventh
hook point, `applies`: named Effects, step two, the writing half. Two tags name the one kind,
`APPLY` and `REMOVE` (`effects.mjs`, `EFFECT_TAGS`), on a Maneuver's own row. The pure half is
`applied.mjs` (a LINE as a roll carries it, `{ op, effect, who, until, degree, cost }`; the RECORD
an applied Effect carries, `flags.starwrought.applied`; `linesFor`, `appliedWindow`,
`settleApplied`, `effectCensus`). **`applies` is calculated**: `ruleApplies(actor, { item, rank })`
in `engine.mjs` hands each kind its rules ON THE ITEM behind the use (as `ruleGives` does: a
Basic Maneuver is in nobody's index), honours Off and Skip on an owned copy (a Skip comes back
under `skipped` with its mark, for the caller to file when the line would have stood), and
answers every line whatever its degree and cost, so the caller chooses with `linesFor` and a
reroll reads the card with no Item to ask. **The kind has no `use` hook and no `card` hook, on
purpose**: `usableByRule` would send the row down `#useWithRules`, which never rolls its check,
and `paidElsewhere` would call the row paid from its card. The callers: `SwItem#applyOnUse` (a
row with no check; `force`, ruling 315), `SwCheck.roll` (the card's `flags.starwrought.applies`)
and `documents/cards/apply.mjs`, which is the TRIGGERED half: the roller's own lines land on the
roller's client as the card is posted, a target's by the card's button on the creature's one
writer (`writerFor`, as a give), over `effect:apply` / `effect:done` / `effect:refused`; the event
is the check card's id and the side, and a record card (`kind: "applied"`, `from`, `who`) is what
makes it once. The writes are `applyEffectTo` and `removeEffectFrom` in `effects-state.mjs`;
`setCondition` took an `applied` option, decided inside its write queue, so a Condition put on
by other means is returned untouched. **Expiry was built before anything could apply**:
`settleAppliedEffects` runs where `settleBindWindows` does and at the encounter's end, and
`settle` in `given.mjs` reads a window's edge through `untilEdge`, with the old meanings as the
defaults, so a pending result's window settles as it did. Two words beside the kind: the
condition `COST(<n>)` (`ops.cost`, read by `apply` alone, refused by name elsewhere; `bonus`
refuses it in a line of its own, since its parse reads its ops with no refusal list) and `mine`
on `EFFECT(<name>, mine)` (a flag on the `has` entry; `listHas(list, ref, { by })`). **"In an
encounter" for a window is a started Combat the user or the recipient is a fighter in**, found
by membership among `game.combats` and never by what a client views (found live: Mike's own
Combat was on screen; and by the review: the writing client is the GM's, which may be viewing
another). **The roller's own side has one writer, the roller's client**: the card offers a
button for it on a blind roll alone, and a relayed request for it is served for a blind roll
alone; a card that names its target is held to it.

**0.31.0 (2026-11-17).** No new kind and no new hook point: the Effects list, and three readers
of it (rulings 305 to 310). Mike: "assuming each Actor has an Effects list of whatever effects
they have, conditions, etc.", a line "should just look for a string in that Effects list." Most of
the list existed: a Condition is an ActiveEffect with a status id, and the Bind, Preparing, Spent,
Wounded and Dying are Conditions. `effect-list.mjs` (pure) adds the other half, a NAMED EFFECT:
any other active effect on the creature, by the slug of its name, and a character's custom effect
rows by their label. Nothing new is stored, and a named Effect carries no status id. The readers:
`visible.mjs` (`effect <Name>`, `bind, <state>`, and `with` after a nearness word, which
`helpers/situation.mjs` feeds with each nearby creature's Conditions and names); and the condition
`EFFECT(<name>)` in `effects.mjs`, stored under its own ops key, `has = [{ name, slug, condition,
on }]`, where **the prefix decides whose** (`IF:` the roller, `on: "self"`; `IFT:` the roll's other
party, `on: "other"`), the first condition of which that is true. `operators.mjs` has
`effectConditions`, `readsOtherEffects` and `effectHolds`; `needsMoment` is true for an
other-party rule, so the sheet's Defense pass leaves it out and folds a self rule in. Only `bonus`
reads it: its `parse` returns a FIXED LIST of fields, so a new ops key must be copied there or it
is dropped in silence and the bonus applies always (every other kind refuses an unknown key
through `refuseComponents`). `otherOf` in `module/dice/check/modifiers.mjs` falls back to
`cfg.targetActor`, so a check read against one creature's Threshold has that creature as its other
party. **A name for an option of a pure function is never `valueOf`**: destructuring finds
`Object.prototype`'s and the default is never used (found by the self-test).

**0.28.0 (2026-11-15).** The twenty-second kind, `visible` since 0.40.0 (rulings 281 to 289), and
the first
whose reader is a sheet and not a roll. Mike showed the Maneuvers tab listing Stand to a standing
character and Cast to one with no spell. A Maneuver's Requirements are prose, so the part a machine
can check is written on the Maneuver's own row as a feature block, `[VISIBLE prone or supine]`
(`kinds/visible.mjs`, a wrapper; the words, the three answers and the row's status are plain data
in `visible.mjs`). **No hook point and no hook**: nothing asks the kind at a roll and nothing is
refused. The character sheet reads the rule off each row (`maneuverStatus`) with the character's
situation (`module/helpers/situation.mjs`, the one Foundry-aware reader) and lists the row only
while it applies. The Maneuvers the system itself runs carry their conditions as the same words in
code (the `visible` field of `RESOLVERS` in `module/documents/maneuvers.mjs`, 0.40.0). A feature
kind is named in
`FEATURE_KEYWORDS` and `FEATURE_KEYWORD_LIST` in `features.mjs` (before `EFFECT`, which the
self-test holds last), never in `EFFECT_TAGS` or `EFFECT_KINDS`.

**0.25.0 (2026-11-15).** The twenty-first kind, `subordinate`, the condition `EFFECT(<name>, used)`
and `alter`'s eighth property, `limit` (rulings 245 to 251). No new hook point: `subordinate` is
the third kind to answer `use` and the second to answer `card`, and each grew a little (the
sections under "Hook points" below). Mike asked what to type in Reciprocal Effort's cell; nothing
could be typed until Pay It Forward itself was automated. So a Maneuver's row may now say that
using it performs another Maneuver as part of it, at the row's own cost (`[EFFECT SUBORDINATE: Aid;
IF: EFFECT(Aid, used); LIMIT: encounter]`, `kinds/subordinate.mjs`; Mike's Subordinate Maneuver
rule), and a Talent may replace the row's limit (`[EFFECT ALTER: Pay It Forward.limit; VALUE:
round]`). The trigger is the first NAMED EFFECT, in two steps by Mike's choice: step one is an
Effect the system leaves when a roll uses up a bonus another creature gave (`given.mjs`, the used
Effect; written by `markUpdates` in `effects-state.mjs` with the moment `scene.mjs` hands it), and
step two (a Maneuver granting one to a target, bonus lines reading it) is not built. Performing
the subordinate is `SwItem`'s (`documents/item.mjs`, `#performSubordinate`): the parent posts no
card, and its cost and marks ride on the subordinate's use as `partOf`.

**0.24.0 (2026-11-14).** The twentieth kind, `permit`, and `alter`'s seventh property, `movement`
(rulings 239 to 244). No new hook point: `permit` is the second kind to answer `use`, whose
context and answer grew (the section under "Hook points" below). Mike asked whether Coordinated
Footwork wanted a new Effect or new grammar; neither, until Move Together itself was automated. So
a Maneuver's row may now say that using it lets the creature targeted make one Move outside its
Opportunity (`[EFFECT PERMIT: move; FOR: allies 0; LIMIT: round]`, `kinds/permit.mjs`), and a
Talent may change how that Move is read (`[EFFECT ALTER: Move Together.movement; VALUE: step]`).
The use leaves one record on the owner; what a live record does to a drag is plain data in
`maneuver-move.mjs`, read by `module/documents/movement.mjs` (the charge) and
`module/canvas/ruler.mjs` (the label) through one helper, so the two cannot disagree.

**0.22.0 (2026-11-14).** The eighteenth and nineteenth kinds, `give` and `alter`, and the sixth
hook point, `gives` (rulings 223 to 230). Mike asked whether the grammar could say two Human
Talents that change Aid (Patient Assistance, Sure Assistance); it could not, because Aid's own
result was prose on the card. So a Maneuver's row now says what each degree of its check GIVES
another character (`[EFFECT GIVE: 1 situation, chosen; IF: RESULT(success)]`, `kinds/give.mjs`), a
Talent changes one property of that (`[EFFECT ALTER: Aid.critical-failure; VALUE: nothing]`,
`kinds/alter.mjs`), and `ruleGives` in `engine.mjs` turns both into the results by degree, which
the check writes into its card's flags. The table, the pending result and its window are plain
data in `given.mjs`. Giving is a triggered moment with its three answers
(`module/documents/cards/give.mjs`); the pending result is a one-roll carrier the `give` kind
answers `modifiers` for; its window is settled on the turn change
(`effects-state.mjs`, `settleGivenResults`). The hook point's section is under "Hook points" below.

**0.21.0 (2026-11-10).** The seventeenth kind, `substitute`, and the fifth hook point,
`substitutions` (rulings 215 to 222). `[EFFECT USE: Presence, Origin, aid]`, the line of Cooperative
Instinct on the Human sheet Mike is still writing, offers to make a check with another Attribute and
another Constellation's Proficiency Bonus when the roll is made from the named Maneuver's own Item.
The kind is `kinds/substitute.mjs` and the dispatcher `ruleSubstitutions` in `engine.mjs`; the check
engine prices the swaps and chooses (`assemble` in `module/dice/check/modifiers.mjs`, its pure half
in `module/dice/check/substitute.mjs`). The hook point's section is under "Hook points" below.

**0.16.0 and 0.17.0 (2026-11-05).** The grammar has two layers in the shape of Fantasy Grounds' PF2
automation, at Mike's direction, and since 0.17.0 every line of a cell is blocks in square brackets
(Mike: "shouldn't ALL of those be enclosed in Brackets?"): feature blocks (what owning the Talent
does to the character: `[TRAIT Human][SPEED 6]`, `[Acrobatics trained]`, `[MANEUVER Steady the
Line]`) and effect blocks, FG's own wrapper, `[EFFECT CHECK: 1 condition, aid; IF: RANK(Origin >=
trained)]`. `grammar.mjs` splits the blocks (`features.mjs`) and hands an `EFFECT` block's inside
to the effect reader (`effects.mjs`), whose tag names the kind; an `AURA` block may carry its
effect after a semicolon (0.18.0), the ring parsed first and the rest read as an effect whose FOR
is the ring; a bare effect line in a cell is refused since 0.18.0 (it is the custom effects field's
own form, `itemType: "effect"`), and the 0.13.0 operator form is refused with `LEGACY_REFUSAL`. The kinds keep
their ids and stored shapes, so every hook reads what it always read. `parseAutomation` returns
`{ rules, errors, warnings }`; a kind warns through `context.warn(message)`. `AUTOMATION_GRAMMAR.md`
is the reference, and the build turns it into the Automation Grammar journal of the Rules pack.

Mike, 2026-10-03: "I'd like an Automation field in the data .xlsx files. And based on what is in
there, when I run sync_content.cmd (or when you run it as part of a build), it will create the
Foundry VTT automation code. However, I want to make sure the Foundry VTT automation code is
well-built. For example, if I create an automation syntax for the Torchbearer 15' aura, we should
create the syntax that will work for OTHER auras, too, without additional coding." And then:
"Important - do NOT survey the talents yet or build ANY of the automation hooks. just build the
framework. we will build automation syntax hooks one at a time."

This folder is that framework and its kinds. 0.9.0 shipped it with **no rule kinds and no engine
hooks**, by that instruction (rulings 118 to 120). 0.10.0 adds the first kind, **`bonus`**, from
Mike's own next sentence ("first automation kind we will create is the Human Ancestry one"), and
with it the first and only hook point, **`modifiers`**, which the check engine and the Defense pass
call (rulings 121 to 124). Every other Automation cell in the book is still empty; the kinds come
one at a time, with Mike, and the aura for Torchbearer is next. `automation-plan.md` in the project
root is the design record; the rulings are in the 0.9.0 and 0.10.0 changelog entries.

## The files

| File | What it is |
|---|---|
| `grammar.mjs` | The line structure of a cell and nothing else: `parseAutomation`, `summarize`, `ruleEntries`, and the plain-data check on what a kind returns. Re-exports the registry's words and `syntax.mjs`. |
| `syntax.mjs` | What a kind file imports: `RuleSyntaxError`, `splitArgs`, `keyValues`, and since 0.34.0 `splitAlternatives` (the one reading of `a or b`, for `visible` and `check`). Imports nothing, so a kind never imports the grammar and no circle exists (0.10.1; the class alone as `errors.mjs` in 0.10.0). |
| `features.mjs` | The bracketed line (0.16.0; AUTOMATION_GRAMMAR.md section 2): `isFeatureLine`, `readFeatureLine(text)` splitting `[KEYWORD data]` blocks and naming each block's kind (`FEATURE_KEYWORDS`; `[<Constellation> trained]` to `grant`; `[EFFECT ...]` (0.17.0) back with `effect: true` for the grammar to hand to the effect reader). Pure. |
| `effects.mjs` | The effect line (0.16.0; section 3): `effectTagOf`, `readEffectLine(text, { context })` reading `TAG: value type, descriptors` and the components `IF:`, `IFT:`, `FOR:`, `LIMIT:` with their conditions (`RANK`, `SEEN`, `ALLIES`, `CLAIM`, `RESULT`, `TRAIT`, `MARKED`, the Threat words, `CHECK`) into the same `ops` record the 0.13.0 reader filled (`EFFECT_TAGS`, `MODIFIER_TAGS`, `COMPONENTS`, `CONDITIONS`). `EFFECT_TAGS` ends with `use: "substitute"` since 0.21.0: a tag that is not a modifier tag hands its kind descriptors alone. Pure. |
| `operators.mjs` | The shared vocabularies and readings (the 0.13.0 reader `readLine` is gone with the form, 0.17.0): `emptyOps`, `splitOperands`, `readRank`, `readRange`, `readWho`, `readDegree`, `readIf`, `readFor`, `readWhile`, `readAgainst`, `splitComparison`; `readTargetName(written, resolve)` (0.21.0), the one reading of a target's name that `bonus`, `reroll` and `substitute` share (through 0.20.1 `bonus` and `reroll` each kept a copy): with the caller's resolver the canonical name, the slug and the type, the resolver's own record under `found` (its `group` and `parent` a kind's to read, never to store), or null when the resolver knows nothing by the name; without one the name as written, the slug made here (a Maneuver's glyphs never reach it) and a null type; the refusals stay each kind's own; `refuseComponents` and `refuseOutcome` for a kind's refusals; and for the hooks `rankMeets`, `whoMatches`, `compare`, `hasTrait`, `traitKey`, `againstHolds`, `markedHolds`, `needsMoment`, `summarizeOperators`. `OPERATORS` stays for the document gate on section 9. Pure. |
| `scene.mjs` | The one Foundry-aware file here (0.13.0): `sceneContextFor(actor, token?)` (the tokens on the scene with `relation`, `gap` and, since 0.14.0, `sees`, line of sight by `canSeeToken`), `encounterContext()`, `threatContext(maneuver)` (the Threat, its reach and the attack's `traits`), `writeRuleMarks(actor, marks)` (written here when this client may, else relayed as `rules:marks` over the system socket to the GM's client or an active owner's; `onRulesSocket` serves it, 0.18.1). The callers put what it builds on the roll context; the engine and the kinds read it and never import this file. |
| `kinds/index.mjs` | The registry: `KINDS`, `registerKind`, `kindOf`, `knownKinds`, `KIND_WORD`. Registers the thirty-three kinds. |
| `kinds/bonus.mjs` | The `bonus` kind: a typed bonus or penalty to a Constellation's or a Maneuver's roll, or to a scope of rolls (Defenses, Checks, Attacks, Initiative, Speed), made by the tags `CHECK`, `ATK`, `DEF`, `INIT`, `SPEED` in an `[EFFECT ...]` block. |
| `kinds/grant.mjs` | The `grant` kind (0.13.0): Talent Points at creation, `[POINT ...]` and `[<Constellation> trained]` (0.16.0, a directed point carrying `constellation`); `toGrantField` is the wizard's field. No hook. |
| `kinds/aura.mjs` | The `aura` kind (0.13.0): the ring on the map, `[AURA ...]`; `toAuraField` is `system.aura`. No hook. |
| `kinds/features.mjs` | The feature kinds (0.16.0): `trait`, `size`, `speed`, `reach` (0.30.0), `vigor`, `sense`, `language`, `maneuver`, `talent`, `choice`, each read from its block; no hooks. The build and the pipeline step carry the chassis facts, the wizard the choice and the free Talent, `SwItem.grantManeuvers` the Maneuver, and the character's `_prepareRules` the Talents' additions (`system.features`). |
| `kinds/prevent.mjs` | The `prevent` kind (0.13.0): a Condition or an Expose does not land; since 0.35.0 also `IMMUNE: TRAIT(<Trait>)` on a Condition's row (`effect: "trait"`, with `trait` and `name`): whoever has the Condition is immune to anything with the trait. The `prevent` hook. |
| `kinds/mark.mjs` | The `mark` kind (0.15.0): using the Talent names one creature; the `use` hook. Read back by `MARKED` (`markedHolds` in operators.mjs). |
| `kinds/reroll.mjs` | The `reroll` kind (0.15.0): a button on the matching check card throws the die again; the `card` hook. |
| `kinds/ignore.mjs` | The `ignore` kind (0.15.0): difficult terrain of named kinds costs nothing; no hook point. `ignoresTerrain(actor, kind)` is asked by the Difficult terrain region behavior (data/region-behaviors/difficult-terrain.mjs). |
| `kinds/substitute.mjs` | The `substitute` kind (0.21.0): a check made with another Attribute and another Constellation's Proficiency Bonus, by the tag `USE` (`[EFFECT USE: <Attribute>, <Constellation>, <Maneuver>]`, exactly three descriptors, `same` keeping a term); the `substitutions` hook. |
| `kinds/give.mjs` | The `give` kind (0.22.0): what a degree of a Maneuver's check gives another character, by the tag `GIVE` on the Maneuver's own row (`[EFFECT GIVE: <value> <type>, chosen \| <Constellation>; IF: RESULT(<degree>); UNTIL: <window>]`). Two hooks: `gives` (the Maneuver's lines, as `{ line }`) and `modifiers` (a result pending on its recipient, on the next roll with its Constellation). |
| `kinds/alter.mjs` | The `alter` kind (0.22.0): a Talent's change to one property of what a Maneuver gives, by the tag `ALTER` (`[EFFECT ALTER: <Maneuver>.<property>; VALUE: <value>]`; eight properties read, any other refused as not read yet). The `gives` hook, answering `{ alteration }`; its `movement` (0.24.0) and `limit` (0.25.0, stored flat as `per`) properties are passed over by that hook and read at use, through `ruleUses` and `ruleCardOffers`. |
| `kinds/permit.mjs` | The `permit` kind (0.24.0): using a Maneuver lets the creature targeted make one Move outside its Opportunity, by the tag `PERMIT` on the Maneuver's own row (`[EFFECT PERMIT: move; FOR: <who> [<N>]; LIMIT: round]`). The `use` hook: refusals, warnings, the record on the owner, the LIMIT's mark. |
| `kinds/subordinate.mjs` | The `subordinate` kind (0.25.0): using a Maneuver performs another as part of it, at the row's own cost, by the tag `SUBORDINATE` on the Maneuver's own row (`[EFFECT SUBORDINATE: <Maneuver>; IF: EFFECT(<name>, used); LIMIT: encounter]`). Two hooks: `use` (a refusal, or `perform` with the marks to file) and `card` (a `ruleUse` button on the card of the roll that used the Effect up). |
| `kinds/visible.mjs` | The `visible` kind (0.28.0; the name since 0.40.0): when the Maneuvers tab lists a Maneuver, by the block `[VISIBLE <condition> or <condition>]` on the Maneuver's own row. No hook: the Maneuvers tab reads the rule, and nothing is refused by it. |
| `kinds/resolve.mjs` | The `resolve` kind (0.40.0): the system's own code runs this row, by the block `[RESOLVE <word>]` on a Maneuver's own row or on the row of the Talent that gives a Reaction. No hook, and no import but `syntax.mjs` and `native.mjs`: its parse and its summary. |
| `native.mjs` | The words of it (0.40.0), pure: `NATIVE_WORDS`, `nativeEntry`, `readNativeWord`, `nativeWords(family)`, `writtenWord`, `nearestNativeWord`, and `nativeWordOf(item, family)` (the Item's own block, else its name, and which). Imports `config/names.mjs` alone. What a word RUNS is `RESOLVERS` in `module/documents/maneuvers.mjs` and `SW.REACTIONS`; `nativeOf` in `cost.mjs` joins a row to its resolver. |
| `visible.mjs` | The pure half of it (0.28.0), and of the tab: `readVisible` (the words), `visibleWords` and `termWords` (the same in English), `checkCondition` (true, false, or null for "cannot tell"), `availability` (a block fails only when every alternative is known false), `visibleFor(rules, engine)` (the row's own blocks, else the system's for the word the row is run by), `maneuverStatus(row, situation)` (the four reasons a row is left out), `freeHands` and `arrangeManeuvers` (Favorites first, no row twice). Imports `syntax.mjs` and the config. |
| `kinds/travel.mjs` | The `travel` kind (0.41.0): an Exploration Activity's Travel Speed, by the block `[TRAVEL SPEED full\|double\|half]` on the Activity's own row. No hook, and no import but `syntax.mjs` and `activity.mjs`: its parse and its summary. |
| `kinds/initiative.mjs` | The `initiative` kind (0.41.0): the Constellation an Activity OFFERS for Initiative, by the block `[INIT OPTION <Constellation>\|relevant]` on the Activity's own row. No hook; it imports `syntax.mjs`, `activity.mjs` and `check.mjs`. `[EFFECT INIT: ...]` is still the `bonus` kind's. |
| `activity.mjs` | The one reading of an Exploration Activity (0.41.0), pure: `readTravel`, `readInitOption`, `travelSummary`, `initSummary`, `activityPlanOf(rules, stored, storedCheck)` (the blocks first, else the stored fields), `isInitLine`, `giftProblem` and `giftOf` (an Activity's INIT line as what it gives the party), `bestOption` and `orderedOptions` (the higher total, the Activity's on a tie). Imports `syntax.mjs`, `check.mjs` and the config; the action model, `helpers/party.mjs`, `documents/combat.mjs`, the Item window and `assets/lib/activity_build.mjs` import it. |
| `kinds/cost.mjs` | The `cost` kind (0.37.0): what a creature uses costs more actions while it has a Condition, by the tag `COST` on a Condition's row (`[EFFECT COST: 1; IF: TRAIT(Concentrate)]`). No hook, and no import that reaches the registry: its parse, its summary and `COST_RAISE_MAX`. |
| `kinds/cannot.mjs` | The `cannot` kind (0.38.0): a creature that has a Condition cannot answer with a Defense, by the tag `CANNOT` on a Condition's row (`[EFFECT CANNOT: evade]`), and since 0.45.0 cannot make kinds of movement (`[EFFECT CANNOT: move, step]`, `[EFFECT CANNOT: movement]`; stored with `moves` and no `defense`; `MOVE_WORDS`, `ALL_MOVEMENT`, `moveNames`). No hook, and no import that reaches the registry: its parse and its summary. |
| `kinds/cover.mjs` | The `cover` kind (0.47.0): the cover a creature has is better by some grades while it has a Condition, by the tag `COVER` on a Condition's row (`[EFFECT COVER: +1]`; stored `{ kind: "cover", step }`; `COVER_STEP_MAX`). No hook, and no import that reaches the registry. |
| `cover.mjs` | The reader of it (0.47.0): `coverStepOf(actor)`, the grades a creature's Conditions add and which Conditions. Imports the registry first. The arithmetic of cover itself is `../combat/cover-rules.mjs`, pure. |
| `kinds/must.mjs` | The `must` kind (0.45.0): the only Maneuvers a creature that has a Condition may use, by the tag `MUST` on a Condition's row (`[EFFECT MUST: escape]`; stored `{ kind: "must", only: [{ slug, name }] }`; `onlyNames`). No hook, and no import that reaches the registry. |
| `clock.mjs` | Rounds counted from a moment (0.39.0), pure and importing nothing: `stampOf` and `momentIn` (the Combat, the fighter whose Opportunity is running, that fighter's Initiative, the round), `standIn(stamp, order)` (who counts for an anchor that is out of the fight: the next after its place, ties by id, the unrolled last), `roundsPassed(stamp, change, order)`, and for a window `isRoundWindow`, `roundWindowOver`, `endsInRound`; for a Condition's own value `fadeOf`, `fadesOf`, `fadesDisagree` (what its row says: `UNTIL: each round -1`), `clockOf(moment, holder)`, `clockRuns(clock, combat, holders)`, `sameClock`, `tickFade`. `given.mjs`, `applied.mjs`, `effects-state.mjs`, `scene.mjs`, `documents/actor/conditions.mjs` and the Conditions build import it. |
| `cannot.mjs` | The reader of it (0.38.0): `unusableDefenses(actor)` (each Defense's Condition, or null), `reasonOf(item, held)`, and `EVADE_BY_HAND`, the old rule as a guard for a Condition with no row. Since 0.45.0 also what a creature cannot DO: `forbiddenMoves(actor)` (with the guard: the code's Prone and Supine rules until a registered sheet says a movement word), `onlyManeuvers(actor)`, `mustAllows`, `rowForbidden`, `blockedByMust`, `cannotWalk`, `MOVES_BY_HAND`, `MUST_BLOCKS`. Imports the registry first, then the engine, `condition-set.mjs`, `effect-list.mjs`, `move-kinds.mjs` and the config. The two Defense passes, the two Reactions passes, the movement hook, the Maneuvers tab and the Conditions build import it. |
| `cost.mjs` | The reader and the reach of it (0.37.0): `costRaise(actor, traits)` with `carriesTrait`, `raiseWords` and `raiseReason`; since 0.53.0 `priced(actor, listed, traits)`, the one price every payment asks, and `raisesCosts`; `costRoad(item, { actorType, owned })` (the road a Maneuver's cost takes) and `rowRaise` (the one answer the charge and the sheets share); `raisedCosts`; the build's `costCensus` and `builtInTraitNotes`; `paidElsewhere`. Imports the registry first, then the engine, `immunity.mjs`, the config and `documents/maneuvers.mjs` (which imports nothing). |
| `kinds/check.mjs` | The `check` kind (0.34.0): the check a Maneuver rolls, by the block `[CHECK <Constellation> or <Constellation> vs <Defense> or <Defense>]` on the Maneuver's own row (`relevant` on the left for any Constellation, a number on the right for a fixed Threshold). No hook: `SwItem` reads the plan. |
| `check.mjs` | The pure half of it (0.34.0): `readCheck`, `checkWords` and `checkSummary`, `defenseKeyOf`, `planOf(rules, stored)` (the row's rule, else the three stored fields), `storedCheck(plan)` (what the build writes back into those fields), `userPicks(plan)` and `targetPicks(plan)` (who is asked). Imports `syntax.mjs` and the config. |
| `check-request.mjs` | The pure half of the two card flows (0.34.0): `usableDefenses(named, unavailable)`, `validAnswer(request, answer, { ownsTarget, ownsUser, isGM })`, `standingAnswer(request, answers)` (the first valid one), `requestState` (open, answered, rolled, withdrawn, lapsed), `userDegree(degree)` (a player's roll read from the adversary's side) and `adversaryCheck(typed, shift)` (an adversary's number: blank 10, plus what its Conditions move). Imports the config alone; `documents/cards/check-request.mjs` and the npc model import it. |
| `effect-list.mjs` | The Effects list (0.31.0), pure: `effectList({ statuses, conditionValue, effects, rows })` (a creature's Conditions with their values, and its named Effects by slug), `effectsOn(actor)` (the same, gathered from an Actor: `statuses`, `appliedEffects` else `effects`, the custom effect rows), `readEffectName(written)` (a Condition first, else a named Effect; the name's shape, the reserved words, an Exposed Zone refused), `listHas(list, ref)` (true, false, or null with no list), `namedEffects(list)`, `effectSlug`, `conditionTitle`. Imports `syntax.mjs` and the config; `visible.mjs`, `effects.mjs`, `operators.mjs` and `kinds/bonus.mjs` import it. |
| `condition-set.mjs` | What a creature HAS (0.33.0), pure: `closeConditions({ direct, torso }, registry)` (its Conditions closed over what each includes; `held`, `against` by uuid, `unknown`), `conditionSetOf(actor)`, `holdsCondition(set, id, viewer)`, `heldIds`, `heldIdsFor`. Imports the config alone; `effect-list.mjs`, `engine.mjs`, `cannot.mjs` and `helpers/effects.mjs` import it. |
| `maneuver-move.mjs` | The pure half of it (0.24.0): `moveRecord`, `recordLive(record, encounter)`, `moveRoleFor(tokenId, { records, used, encounter })` (the user's own Move, the permitted one, or neither) and `asManeuverMove(move, held, { cannot })` (a Move however short, never a Rush, a Step only with the alteration, the user's prepaid; since 0.45.0 never a Move the mover's Condition forbids), `usedNonces` and `withUsed` (the ally's mark, a short list of the uses it has moved for). Imports nothing. The record is taken off its holder when its Opportunity ends by `endManeuverMoves` in `effects-state.mjs` (every turn change, a lone fighter's step, the Combat's end). |
| `given.mjs` | The pure half of both (0.22.0): `buildTable(lines, alterations)` (the results by degree), `alterationTouches`, `pendingEntry` (what the recipient holds), `pendingRule` and `givenCarrier` (the one-roll carrier the engine indexes it through), `settle(entry, { combat, ended, began })` (what a turn change does to its window), `appliesNow`, and the words (`resultWords`, `windowWords`, `pendingWindowWords`). Since 0.25.0 also the used Effect (`usedEntry(entry, moment, holder)`, what a roll leaves when it uses a result up, or null; `usedLive(record, encounter)`; `usedOf`, `usedEffects`, `isUsedKey`, `usedFlagKey`). `limitOf`, which lived here from 0.25.0 to 0.43.0, is gone: a row's limit is `rowLimitOf` in `limit.mjs`. Imports `operators.mjs` alone. |
| `limit.mjs` | How often a Maneuver may be used (0.44.0), pure: `readLimit(args)` (the `[LIMIT <n> <window> [per target]]` block), `limitWords`, `limitCell`, `noColon` and `offRow` (what a slip is told, by carrier), `frequencyAsLimit` (for the build), `rowLimitOf(rules, alterations)` (THE ROW'S LIMIT: its block, else the `LIMIT:` on its PERMIT or SUBORDINATE line, then the owner's `ALTER: <Maneuver>.limit`, with the marks a Skip owes), `limitsWritten`, the use records (`usesKey`, `useRecord`, `recordsOf`, `allRecords`), `limitStatus(limit, records, now, { target })` and `sweepUses(records, change, { order, at, gone })` (which records go as the clock moves; rounds through `clock.mjs`). Counted by `SwActor#countUse` (`documents/actor/limits.mjs`), swept by `settleUses` and `endUses` in `effects-state.mjs`, read by the Maneuvers tab through `situationOf(...).limitOf`. Nothing is ever refused: `permit` and `subordinate` no longer test or mark a limit. |
| `claims.mjs` | The arm pin for `CLAIM` (0.15.0): `claimsOf`, `isArmed`, `armClaim`. The sheet's; the roll reads the flag through the `bonus` hook. |
| `effects-state.mjs` | The writes behind the Effects tab (0.16.0): a line's state, the custom effect rows, the marks `writeRuleMarks` hands it. Since 0.22.0 also the pending results: `writeGiven`, `removeGiven` (the GM's), `settleGivenResults(combat, { ended, began })` on the turn change, the clearing of a deleted Combat's results, and the `per: "effect"` mark that removes a result a roll used. Since 0.25.0 `markUpdates(actor, marks, moment)` also WRITES the used Effect that roll leaves (`flags.starwrought.rules.used.<maneuver>`), removes one the Maneuver it triggered spent (`used:<maneuver>`), `removeUsed` is the GM's bin, and `endManeuverMoves` sweeps a used Effect with the Move records, since both end with an Opportunity. Foundry globals only inside functions. |
| `prevent.mjs` | The Foundry side of the `prevent` hook point: `preventersFor` (a read, writing nothing; its `marks` are the Skips the reading would spend), `spendSkips`, `conditionPrevented`, `exposePreventers`, `sayPrevented`. Since 0.35.0 also `traitImmunity(actor, traits, { other })`, `immunityNote` and `immunityRecord(target, name, traits, { other, key })`, the record a card keeps (`{ targetUuid, target, traits, by, note }`, or null). |
| `immunity.mjs` | Immunity to a trait (0.35.0), pure: `traitGroups(traits)` (a thing's traits as groups of alternatives), `traitKeysOf(traits)`, `coveredGroup(traits, immune)` (the first group wholly covered, or null), `joinNames`, `immunityWords(covered)`. Imports `operators.mjs` alone (`traitKey`); `engine.mjs` and the build's trait census import it. |
| `kinds/<kind>.mjs` | One file per kind, each exporting the definition below. |
| `engine.mjs` | `collectRules(actor)` and `rulesOfKind(actor, kind)`: the index the Actor keeps so a hook never walks the Items. `ruleModifiers(actor, context)`: the `modifiers` hook point's dispatcher, which since 0.13.0 also hands a kind the other tokens' rules whose `FOR` reaches the actor and lifts the `FIRST`/`ONCE` marks for the caller to write. `ruleSubstitutions(actor, context)` (0.21.0): the `substitutions` hook point's dispatcher, over the roller's own rules alone, answering `{ candidates, marks }`. `ruleGives(actor, context)` (0.22.0): the `gives` hook point's dispatcher, over the rules on the Item behind the roll and the roller's own, answering `{ table, notes, marks }`. `givenResults(actor)`: the results pending on an actor, which `collectRules` indexes as carriers. |
| `../dice/check/substitute.mjs` | Outside this folder (`module/dice/check/`): the pure half of the `substitutions` hook point's caller (0.21.0). `swapTerms` (the two terms a swap rolls), `substitutionRecord` (what the card's flags keep of it), `chooseVariant` (which variant of the roll stands) and `mergeMarks` (the roll's marks, each once). It imports nothing, so the self-test checks it from Node; `modifiers.mjs` beside it, which reads the actor and localizes labels, cannot be imported there. |

Every one of them stays free of Foundry globals at module scope, because `assets/build_foundry.mjs`
and `assets/test_rules.mjs` import them from plain Node. The build and the client parse a cell with
the same function (ruling 120); the converter, `assets/xlsx_to_trees.py`, copies the cell's text
through as `automation` and knows no grammar, so Python and JavaScript never hold two parsers.

## The grammar

**The reference for the person typing in the cell is `AUTOMATION_GRAMMAR.md` in the project
root** (0.13.0), kept current with every change to a kind, an operator or a vocabulary in the
same commit; `build_all.mjs` fails when a registered kind has no section there or an operator in
`operators.mjs` is not in its table. This file is the engineering side: how the modules fit.

A line is blocks in square brackets (0.17.0). A feature block is `[KEYWORD data]`, its keyword
naming the kind that reads the data; an effect block is `[EFFECT <tag>: <value> <type>,
<descriptor>; <component>; ...]`, its tag naming the kind.

```
# a line beginning with # is a comment; a blank line is nothing
# a line that says only N/A (or None, or a dash) is the author's "no automation": skipped (0.26.1)
[TRAIT Human][SIZE Medium][SPEED 6][VIGOR 8]
[EFFECT CHECK: 1 condition, aid; IF: RANK(Origin >= trained)]
[EFFECT DEF: 1 situation, guard; IFT: BLOW; FOR: self+allies 0; IF: ALLIES(>=1, 0)]
```

**"No automation" is not a kind** (0.26.1; `isNotApplicable` and `isNotApplicableCell` in
`syntax.mjs`). Mike marks a row that needs none with `N/A` in its cell; the grammar skips such a
line before anything reads it as a kind word, a tag or a block, so it can never be "unknown rule
kind", and the build tools treat a cell that says nothing else as an empty one. A new kind must not
take `na`, `none` or a dash as its word, tag or keyword. `N/A` beside rules is a warning
(`NOT_APPLICABLE_WITH_RULES`) and the rules stand.

A keyword or tag nobody answers to is an error naming the tags and the keywords. A kind's `parse`
receives `context.form` (`"feature"` with `context.block`, or `"effect"` with `context.effect`, the
reader's `{ tag, value, type, descriptors, ops }`) and refuses the other form by name. A bare effect
line in a cell (no `[EFFECT ...]`) reads one more release flagged `bare: true` with a warning in the
parse's `warnings`; with `itemType: "effect"` (a custom effect row) the bare line is the form. The
0.13.0 operator form and the 0.10.0 prose form are refused. At build time any error **fails
the build**, naming the Constellation, the Talent and the line, as a bad Aura cell stops the
converter's write; at runtime, when a GM edits a world Item's textarea, the same error is saved as
an entry the Item sheet shows in red and the engine skips. Nothing is ever thrown for a cell's sake
(ruling 118).

## The data

On a Talent, an action and a Constellation Item:

- `system.automation`: the cell's text, as written.
- `system.rules`: one entry per line that is a rule. A parsed rule is `{ ...data, kind, line, text }`
  (the kind's data, then the reserved words, which win); a line that did not parse is
  `{ error, line, text }`. The build writes only parsed rules; the client (`SwItem#_preUpdate`)
  writes both, through `ruleEntries(parseAutomation(text))`. The line number counts every line of the
  cell from 1, blanks and comments included, so it is the line the designer sees.

On a character and an npc, prepared first thing in `prepareDerivedData` by `collectRules`:

```js
actor.system.rules = {
  all:     [{ rule, item }],                 // every usable rule
  byKind:  { "<kind id>": [{ rule, item }] }, // the same, filed; a kind not in use has no key
  unknown: [{ rule, item, reason }]          // error entries and rules of an unregistered kind
};
actor.rulesOfKind("bonus");                  // always an array; an alias resolves to its id
```

The content loop carries a cell's rules to an open world as it carries any field: `system` is in
the content hash, so a changed cell changes the hash and Sync content updates the compendium Item;
the copies refresh overwrites an owned copy's `automation` and `rules` from the source, since the
cell is the author (ruling 120).

**A rule is plain data.** What a kind's `parse` returns is stored on the Item, hashed, written to
the pack sources, carried by Sync content and saved by the database, all as JSON, so the grammar
checks it before storing it (0.10.1): null, booleans, finite numbers, strings, arrays and plain
objects of the same, and nothing else. NaN, Infinity, a function, a symbol, a Date, a Map, a class
instance or a cycle is reported as the kind's bug with the path to it (`the "aura" kind returned
data that cannot be stored (range is NaN)`), and the stored copy drops undefined properties as JSON
would, so a stored rule always equals its own JSON image.

**When a kind changes what it stores.** There is no version number on a rule; the cell's text is
the version, and a parse is re-derived from it wherever it is stale: the build rewrites every
compendium rule on every run, Sync content's copies refresh rewrites an owned copy's `rules` from
the source (ticked by default), and a world Item re-parses on its next edit of the textarea. The
one residue is an owned copy whose GM unticked the refresh, or a world Item nobody edits again. So
a kind that changes the shape of its data does one of two things in the release that changes it:
its hooks read the old shape as well as the new for that release, or the release's world
migration re-parses `system.automation` on every Item of `RULE_ITEM_TYPES` that carries a rule of
that kind (the migration block in `starwrought.mjs`, which already walks the world's documents
once per version). Which, is decided with the change; neither has been needed.

## The `bonus` kind (0.10.0; rulings 121 to 124; the operator grammar since 0.13.0, ruling 164)

Mike's ask, for Humanity, the Root of the Human Ancestry: "You gain a +1 Condition bonus on checks
to Aid. If you are Expert in Human, this becomes a +2 Condition bonus. If you are Master, +3. If you
are Legendary, +4." His sketch, "IF (Constellation Proficiency = VALUE) ... Grant [X Value]; [Y
type]; [Z Check (Constellation or Maneuver Roll)]", first made concrete as prose (0.10.0), then,
on his second-draft direction ("logical operands like IF(Origin=Trained) and grammatical shortcuts
like Bonus: +1, Condition, Aid"), as the operator grammar:

```
bonus: <±N>, <Type>, <Target> [, operators]

bonus: +1, Condition, Aid, IF(Origin=Trained)                                              Humanity
bonus: +1, Situation, Checks, IF(Rank=Untrained)                                           Jack of Trades
bonus: +1, Situation, Guard, AGAINST(Blow), FOR(self+allies, 0ft), WHILE(allies>=1, 0ft)   Close Ranks
bonus: +1, Situation, Defenses, FOR(allies, 15ft), FIRST(round)                            Torchbearer Human
bonus: -2, Situation, Stealth
```

The arguments and the operators are AUTOMATION_GRAMMAR.md's; the stored rule:

```js
{ kind: "bonus", line, text,
  value: 1, type: "condition",
  to:   { name: "Aid", slug: "aid", type: "action" },    // "constellation" | "action" | "scope" | null
  when: [{ constellation: "origin", name: "Origin", op: "=", rank: "trained" }] | null,   // or { roll: true, op, rank }
  for: { who, range } | null, while: { who, op, count, range } | null,
  against: { threat, reach } | null, limit: { per: "round" | "encounter" } | null }
```

A scope target (`Defenses`, `Attacks`, `Initiative`, and since 0.36.0 `rolls` for a bare `CHECK`
and `checks` for `SKILL`) is `type: "scope"` with the word's
slug; a Constellation's or a Maneuver's `type` comes from `context.resolve` as before, null with no
resolver. A 0.10.0 rule stored on an owned copy (`when` as one object, no `op`) still reads as
equality, so a copy a GM did not refresh keeps working.

The summary: `+1 Condition bonus to Aid, while Origin is Trained`; `penalty` when negative; the
operators after a comma in words (`for allies within 15 ft, the first time each round`).

**The hook** (`hooks.modifiers`), for each rule that reaches the recipient: every `IF` holds for
the OWNER of the Talent (`rankMeets` over SW.RANKS' order; `Rank` reads `context.rank`, the roll's
own rank Handling included, and never fires when the caller gave none; `Trait` reads
`context.threat.traits` through `hasTrait`, the attack's traits by first word, and never fires
when no attack is known); `FOR` reaches the
recipient (no FOR or `self`: the owner's own roll only; `allies`, `enemies`, `all`: another token's
roll, by `scene.relation(ownerToken, recipientToken)` and `scene.gap` against the range;
`self+allies`: either), and `SEEN` then asks `scene.sees(recipientToken, ownerToken)` (0.14.0; a
scene without `sees` reads as unseen, so the operator is never assumed); `WHILE` counts the
scene's tokens around the owner's token within the
range; `AGAINST` needs `context.threat` and matches its Threat word or its reach; `FIRST`/`ONCE`
reads the recipient's `flags.starwrought.rules.<per>[<item>:<line>]` against `context.encounter`
and, when it applies in an encounter, puts `mark: { key, per }` on the modifier for the engine to
lift. `needsMoment(rule)` sorts the rules into the two halves the callers ask for: the sheet's
Defense pass (`staticOnly`) takes the rules that need none of the scene, the Threat or the round,
and a Defense roll or a Threshold read in the attack flow (`momentOnly`) takes the rest, so no
rule is counted twice. One static rule is answered under `momentOnly` as well (0.21.0, ruling
222): a bonus to a MANEUVER, on a check rolled with a Defense Constellation from that Maneuver's
Item, which the Defense pass could never have folded in (Humanity's +1 on an Aid made with
Awareness, lost through 0.20.1). It is matched by the Item alone: the roll's kind is `check`, the
roll carries an Item of type `action`, the rule's `to.type` is `"action"` (or null, a rule parsed
without a resolver) and its `to.slug` is the slug of that Item's plain name; an untyped target
whose slug is also the roll's own Constellation was the pass's and is left out. Nothing is offered
on that branch, and a bonus to Skill checks (`SKILL`) and a bonus to the Defense itself stay out of
it as before; since 0.36.0 a bonus to every roll (a bare `CHECK`) reaches a Defense rolled as a
check through the Defense's own stored modifiers, once. Then the target: a scope applies
by the roll's kind; a Constellation on its slug; a Maneuver when the roll carries its Item, and is
**offered** unticked on a check made without one (ruling 122), never on an attack, a Defense or an
Initiative. The label is the carrier's plain name, with the owner's name in parentheses when it is
another token's Talent
("Torchbearer Human (Tess)"); ALL of one Talent's or one Condition's lines share `source: rule:<carrier>`
(0.36.0; the carrier and its target through 0.35.1).

## The contract of a kind

```js
import { RuleSyntaxError, splitArgs, keyValues } from "../syntax.mjs";   // never from the grammar

export default {
  id: "bonus",                      // lower-case letters and hyphens; the word before the colon
  aliases: [],                      // other words accepted before the colon
  parse(args, context) { ... },     // the text after the colon, trimmed; returns the rule's data
                                    // (a plain object) or throws RuleSyntaxError(message) with a
                                    // message a game designer can act on; context = { itemName,
                                    // constellation, itemType, source, resolve?, line, text, kind }
  summary(rule) { ... },            // one short string for the sheet, from the parsed data
  hooks: {                          // the engine hook points this kind speaks at, by name; the
    modifiers(entries, context, actor) { ... }   // engine calls each where that moment comes
  }
};
```

`registerKind` enforces it: a definition missing `id`, `parse` or `summary`, an id or alias that
is not a kind word or is already taken (as an id or an alias), or a hook that is not a function, is
refused with a plain Error at load. A broken kind should stop the system, not parse every cell that
names it into silence.

What a kind may rely on:

- `parse` gets the arguments trimmed, never the kind word or the colon. It may return nothing for
  a kind with no arguments; the grammar stores `{}`. It may not use the reserved words `kind`,
  `line`, `text` or `error` in its data: the grammar drops them from what `parse` returned and
  writes its own, so a kind cannot have a parsed rule filed as one that did not parse.
- `context.resolve`, when the caller gives one: `resolve(name) -> { type: "constellation" |
  "action", slug, name } | null`, the names a cell may point at. The build builds one over every
  Constellation in `trees.json` and every Maneuver on the action sheets and in the roster's
  `actions` block, enabled or not (a disabled Maneuver still resolves: the cell is right, the row
  is simply off); the client's is `resolveRuleTarget` in `module/helpers/content.mjs`, over the
  Constellation registry, the Actions pack's index and the world's Maneuvers. A Constellation wins
  over a Maneuver of the same name. The grammar passes the caller's context through to `parse` as
  `{ ...context, line, text, kind }`, so `resolve` rides in it with no grammar change. A kind must
  work without one (the self-test gives none) and should then store what it can make itself.
- `throw new RuleSyntaxError("...")` is the designer's error and is printed as written. Any other
  throw is reported as the kind's failure ("a bug in the kind, not in the cell") so the build log
  points at the file. Either way the grammar never crashes.
- An effect kind reads `context.effect` (the effect reader's `{ tag, value, type, descriptors,
  ops }`, every component already read and refused where malformed) and calls
  `refuseComponents(ops, TAG, allowed)` for the components it has no use for; a feature kind reads
  `context.block.data` as it likes. `splitArgs(text)` and `keyValues(parts)` in `syntax.mjs`
  remain for a kind with a different shape; `splitOperands` is the parenthesis-aware split.
- `summary(rule)` gets the stored entry. A summary that throws falls back to the rule's text.
- **A kind file imports from `../syntax.mjs` and `../../config/*` and never from `../grammar.mjs`
  or `./index.mjs`.** The grammar imports the registry and the registry imports every kind, so a
  kind that imported either would close a circle, and a circle breaks whenever the kind file
  happens to be the first module evaluated (0.10.0 met this: `registerKind(bonus)` ran before
  `bonus` existed). `syntax.mjs` imports nothing, so there is no circle and nothing to be careful
  about at module scope. A kind file is still never an entry point: the system, the build and the
  self-test enter through the grammar, the registry or the engine.
- What `parse` returns must be plain data (the "A rule is plain data" paragraph above); the
  grammar refuses anything else as the kind's bug and names the path.
- `slugify`, `plainName`, `RANKS`, `LEGACY_BONUS_TYPES`, `isLoreSlug` and the rest of
  `module/config.mjs` are pure and may be imported from a kind; the build imports that module from
  Node already.

## Hook points

A hook point is a moment in the engine where every registered kind is asked one question about
its own rules on an Actor. The engine's call sites exist once per hook point; a kind takes part by
naming the point in its `hooks`, and a new kind that wants an existing moment adds no engine code
(ruling 124). A new moment is still defined with the first kind that needs it (ruling 119). There
are seven: `modifiers` (0.10.0, calculated), `prevent` (0.13.0, triggered), `use` and `card` (0.15.0,
both triggered), `substitutions` (0.21.0, calculated), `gives` (0.22.0, calculated; the give it
feeds is a triggered moment of its own, with its three answers in that section) and `applies`
(0.32.0, calculated; the application it feeds is triggered too, in its section).

### Calculated and triggered

Two categories of hook point, told apart by whether a hook may change anything (the
automation-framework review, 2026-11-04). Every hook point declares which it is in its section
below, and a kind's hook keeps to it.

- **Calculated.** The engine asks a question and the hook answers with data: modifiers, an
  adjustment, a list of what applies. The hook writes no document, posts no card, and may be
  called on any client and any number of times with the same answer. `modifiers` is one,
  `substitutions` (0.21.0) another, `gives` (0.22.0) the third and `applies` (0.32.0) the fourth. A failure is isolated to the kind that failed: the
  dispatcher reports it once and takes nothing from that kind, and the roll or the sheet goes on
  with the rest. Stacking and ordering are the caller's, through the rule the caller already has
  (`SW.resolveModifiers` for a roll: since PHB v4.21 every bonus adds and a circumstance is counted
  once, by the modifier's `source`), never the dispatcher's.
- **Triggered.** Something happened (a Critical Hit landed, a Wound was taken, a round ended) and
  a rule asks for an operation in answer: a condition set, Vigor restored, a card posted. Every
  client sees the event, so a triggered hook point must say, when it is defined, **which one
  client executes** (the pattern the system already has: the attack coordinator and the loot
  relay run on the active GM's client, the asker read from the server's stamp), **what names the
  event** so an operation already done is recognised and not done twice (the Combat round and
  turn, the message id, the attack id), and **what a failure does** to the operation it was part
  of (abort it whole, or record the rule and go on), since a half-applied state change is worse
  than none. `prevent`, `use` and `card` are triggered, and so is the give that the `gives` point
  feeds (0.22.0), which states the three answers in its section; a kind that needs a new triggered
  moment defines it with these three answers in its section here, and not before.

A kind may speak at both: an aura is calculated while it adjusts a Defense and triggered if it
ever restores Vigor. The two are two hook points, not one with a flag.

### `prevent` (0.13.0)

Triggered. `hooks.prevent(entries, context, actor) -> Preventer[]`, dispatched by
`rulePreventers(actor, context)` in `engine.mjs`, `context` `{ effect, threat?, scene?, encounter? }`
(`effect` a condition id or `"expose"`), each answer `{ item, owner, ownerToken, reaction, mark }`.
The hook answers with data and writes nothing; the three answers a triggered point owes:

- **Which client executes.** The client that would have written the effect. For a Condition that
  is `SwActor#setCondition` on whichever client called it (the owner's for a Drop Flat's Prone at
  the reveal, the GM's for a final Legs Wound applied from a damage card) and, for a status toggled
  from the token palette or the Effects tab, the `preCreateActiveEffect` hook on the creating
  client (`starwrought.mjs`), which answers synchronously from the index and returns `false`.
  For an Expose it is the owner of the Reaction Talent, pressing the widget's button
  (`preventExposeFromCard`), or the GM for them.
- **What names the event.** The write itself: a Condition is prevented once because the write that
  would have made it happens once (a create that `setCondition` already checked carries
  `swChecked`, so the hook does not ask twice); an Expose is the card's, flagged `prevented` on the
  message so the widget draws no second button.
- **What a failure does.** `conditionPrevented` is inside a try/catch in `setCondition`: a rule that
  cannot be read lets the Condition land (the system prevents nothing it cannot read); a card or a
  mark that fails to write is logged and the prevention stands.

`module/rules/prevent.mjs` is the Foundry side: `preventersFor(actor, effect)` (automatic ones and
Reactions apart), `conditionPrevented(actor, id)` (the card and the mark), `exposePreventers(actor,
token)` for the Expose widget, `sayPrevented`. Only an automatic preventer (a Talent without ↺)
acts on a Condition write; a ↺ one would be a Reaction the owner chooses, which no Condition write
offers yet because no Talent asks for it.

**Since 0.35.0 the point is also asked about a trait** (`context.effect === "trait"`, the trait
keys of the thing in `context.threat.traits`, the acting creature in `context.other`), through
`ruleTraitImmunity`. That question is a calculation: no scene, no encounter, no marks, nothing
written, and the same answer on every client. The answer carries `trait` and `name` beside the
usual fields. What executes is each caller's own: a card keeps the answer in its flags, and the
write that would land something (`applyOnce`, `giveOnce`) asks again on the one client that
writes.

### `use` (0.15.0)

Triggered. `hooks.use(entries, context, actor) -> RuleUse[]`, dispatched by `ruleUses(actor, item,
context)` in `engine.mjs` with the rules ON THE USED ITEM alone, `context` `{ item, target: {
actor, uuid, tokenUuid, tokenId, token, name, relation, inEncounter } | null, encounter: { combat,
round, combatant }, scene, alterations, nonce }`, each answer `{ item, write?, say?, refuse?,
warn?, marks?, perform? }`. Defined with the `mark` kind (ruling 176); the second kind to answer
it is `permit` (0.24.0), for which the context and the answer grew, and the third is `subordinate`
(0.25.0), which added `perform`:

- `perform` is `{ slug, name }`, the Maneuver this use performs as part of itself (Mike's
  Subordinate Maneuver rule). An answer that carries it changes what the executing client does:
  the used Item posts no card and pays nothing; `#performSubordinate` finds the Maneuver and uses
  it with `partOf: { label, cost, marks, gated, note }`, so the subordinate's own roll is paid at
  the parent's listed cost, named for the parent, and files the marks of EVERY answer of the use
  where it stands (its roll's `beforeRoll`, or at once with no roll). A `write` on another answer
  of the same use is still applied at once. One `perform` to a use; a built-in, a row paid
  elsewhere, a Prepared parent and a nested `perform` are refused with a notice and nothing spent.

The earlier growth, for `permit`:

- `scene` is `sceneContextFor(actor)` (the owner's token and `gap`), and the target carries its
  TokenDocument, so a kind measures a distance without touching the canvas and stays pure.
- `encounter.combatant` is the combatant whose Opportunity is running, and `nonce` names this use.
- `alterations` is the owner's `alter` rules that name the used Maneuver (`alterationsOf`: Off
  dropped, a rank condition checked against the owner), so a kind reads an `ALTER` of its Maneuver
  without reading another kind's rules or importing the engine. A line on Skip comes `skipped`,
  for the kind to leave out this once, and a one-roll custom effect comes to be used up; each
  carries the `marks` that say so, which the kind hands back with a use that counted. (The used
  Item's OWN lines still read a Skip as On: a use is deliberate.)
- `warn` is lines the Item's card prints as warnings (the use still happens); `marks` is what to
  file, `[{ key, per }]`, written with `writeRuleMarks`: a LIMIT as FIRST and ONCE are, a Skip
  spent (`per: "state"`), a one-roll effect removed (`per: "effect"`).

All of an answer's writes still land on the OWNER. `permit` needs another fighter to be able to
act, and does it by a record on the owner that the other client reads (`maneuver-move.mjs`): no
write to another actor, so no relay and no second executing client.

The three answers a triggered point owes:

- **Which client executes.** The owner's, in `SwItem#use` (documents/item.mjs, `#useWithRules`): it
  asks the kinds first, stops on a refusal with a notice and pays nothing, passes the Opportunity
  gate (after the refusals since 0.24.0, so a refused use spends no permit; and since 0.25.0 the
  request card for an off-turn use goes out from there too, never before the refusals), else pays the cost in
  the Item's name in an encounter (honouring `trackActions` since 0.24.0), applies the writes and
  the marks to the owner and posts the Item's card with the spend, the kinds' lines and their
  warnings under it. A Talent is used from its row's Use control, which the sheet shows for a
  Talent with a cost or with a rule of a use-kind (`usableByRule`).
- **What names the event.** The use itself: one press, one card, one write; a second press is a
  second use (a mark remade is the same creature named again).
- **What a failure does.** A refusal stops the whole use before anything is paid; a hook that
  throws is logged by the dispatcher and contributes nothing, so the Talent is still paid and
  posted; a write that fails is logged and the card still goes out.

### `card` (0.15.0)

Triggered. `hooks.card(entries, context, actor) -> RuleCardOffer[]`, dispatched by
`ruleCardOffers(actor, flags, extra)` in `engine.mjs`, `context` the posted card's
`flags.starwrought` (`kind`, `slug`, `degree`, `itemUuid`, `threshold`, `modifiers`, ...) plus
`encounter`, each answer `{ item, label, action, icon? }`. Defined with the `reroll` kind (ruling
177); the second kind to answer it is `subordinate` (0.25.0), for which it grew: the render pass
asks for Attack and Defense cards as well as check cards (`reroll` still answers a check alone);
an entry on a Maneuver carries the owner's `alterations` of it, as a `use` hook is handed them; an
offer may name its `icon`; and the action `ruleUse` uses the offering Item (`useByRule` in
documents/chat.mjs), which is the row's own path through the `use` hook, so the button decides
nothing and a stale one can do nothing the row would refuse. A card knows its roll used a result
up by a modifier's `given: <maneuver>` and which result by `givenFrom: <the give's card id>`,
which the `give` kind sets and the card's flags keep; the used Effect remembers the same id as
`from`, and the offer is drawn only where the two agree. Because offers are computed at render,
`registerRuleOfferCards` (documents/chat.mjs) draws a roller's recent cards that carry a given
result again whenever its used Effects change.

- **Which client executes.** The hook only names buttons; the chat render pass
  (documents/chat.mjs) draws them on every client for the roller's owner and the GM, from the flags,
  so a reload draws the same. The presser's client acts (`rerollByRule` in
  documents/cards/reroll.mjs): it pays the cost in an encounter, throws the die, posts the new card
  and marks the first superseded when it may.
- **What names the event.** The message id: a superseded card draws no button, and the new card
  names the one it replaced.
- **What a failure does.** A hook that throws is logged and offers nothing; a press that cannot
  reroll (the Talent gone, no die on the card) is a notice and the first card stands; a press by a
  client that cannot mark the first card superseded still posts the new one and says so.

### `modifiers` (0.10.0)

Calculated. `hooks.modifiers(entries, context, actor) -> Modifier[]`, dispatched by
`ruleModifiers(actor, context)` in `engine.mjs`, which returns `{ applied, offered, marks }`. Since
0.15.0 the context also carries `other` (the roll's other party: the attacker a Defense answers or
a Threshold is read against, the defender a Strike's pairing resolves against, the roller whose
check reads a Threshold; `MARKED`), `pairingOnly` (a Strike's pairing: only the rules about the
other party) and `read` (a Threshold read with no dialog: a claim applies only when armed), and an
offer may come back `ticked` with a `mark` the dialog files when the box stays ticked. Since
0.21.0 the `rank` it carries is the rank ROLLED: the borrowed Constellation's when a substitution
stands (ruling 217; the `substitutions` point below), so a `RANK(roll ...)` on any other kind's
line reads the swap.

- **When the engine calls it.** Twice in the system, once per roll each: in `baseModifiers`
  (`module/dice/check/modifiers.mjs`, the check engine's)
  (`module/dice/check.mjs`), the non-Defense branch, after the sheet's own terms and before the
  caller's; and in `prepareDefenses` (`module/data/character/defenses.mjs`, the character's
  Defense pass, called from `SwCharacterData#prepareDerivedData`), per Defense,
  before `SW.resolveModifiers`, so a bonus to Guard moves the Threshold on the sheet, the Skills
  grid and the Guard roll alike. The Defense branch of `baseModifiers` rolls the Defense's own
  folded modifiers and does not ask again, so a Defense roll, an Initiative rolled with Awareness
  and a Defense rolled as a check all carry a bonus once and never twice. The npc early return
  stands: adversaries roll flat, and rules do not reach them in 0.10.0.
- **What it is handed.** `entries`: this kind's rules on this actor, `[{ rule, item, owner,
  ownerToken }]`, from `rulesOfKind` (never the whole index), and since 0.13.0, when the caller
  gave a `scene`, the rules of every other eligible token on it whose `rule.for.who` is not `self`
  (the operator's shape is the engine's to know; the relation and the range are the kind's to
  check), each with its `owner` and `ownerToken`. `context`: `{ kind: "check" | "attack" |
  "defense" | "initiative", slug, item, rank, threat, scene, encounter, staticOnly, momentOnly }`
  (the typedef in engine.mjs): the roll's kind, the Constellation slug supplying the Proficiency
  Bonus (`""` when none), the Item behind the roll or null, the rank the roll is made at (the
  borrowed Constellation's when a swap stands, 0.21.0, ruling 217), the Threat it
  answers or null (`{ threat, melee, traits }`, the traits the attack's for `IF(Trait=...)`), the
  scene (`{ token, tokens: [{ actor, token }], relation(a, b), gap(a, b), sees(a, b) }`
  from `scene.mjs`, a fake in a test, null when unknown), the Combat and round, and which half of
  the rules is wanted. `actor`: the recipient, whose `system.proficiency(slug).rank` and
  `flags.starwrought.rules` a kind may read.
- **What it may return.** An array of `{ label, value, type?, source?, offer?, key?, hint?,
  mark? }`. A modifier without `offer` is **applied** to the roll as the sheet's own terms are.
  One with `offer: true` is **offered** unticked in the roll dialog (the Load Strain Climb-or-Swim
  precedent, PHB v4.11, ruling R2), `key` the checkbox's name, unique per offer, `hint` its
  tooltip; `previewTotal` ignores offers, and the Defense pass does too. `mark: { key, per }` on
  an applied modifier is a FIRST or ONCE the recipient should remember: the dispatcher lifts it
  into the third list it returns, `marks`, and the caller writes them once the roll resolves
  (`writeRuleMarks` in scene.mjs: `SwCheck.roll` for the roller's own, the attack coordinator for
  a Threshold read), never from a preview. An offer carries its marks as `marks` (and the first as
  `mark`), since a ticked claim on a one-roll custom effect spends the claim and the row alike
  (0.18.1); the dialog files them with the roll. Since 0.21.0 `prompt` returns the marks of the
  boxes left ticked and `SwCheck.roll` adds them to the roll's own after any rebuild; through
  0.20.1 they were written onto the config, and a rebuild, which assembles the roll again and sets
  its marks afresh, dropped them (an armed claim was not spent, a one-roll custom effect not
  removed).
- **Who calls it with what** (0.13.0). `baseModifiers`' non-Defense branch asks for everything
  with the scene, the Threat (`cfg.threat`, set by `rollDefense` from the attack flow's Maneuver)
  and the encounter; its Defense branch and `SwActor#defenseThresholdFor` (the Combat Prompt's
  preview, the coordinator's reveal and resolution) ask `momentOnly`, since `prepareDefenses`
  folded the static rules into the Defense's own modifiers with `staticOnly`. The sheet's
  Threshold is therefore the position-blind number, and its tooltip says so. One static rule is
  still answered under `momentOnly` (0.21.0, ruling 222; the `bonus` section above): a bonus to a
  Maneuver, on a check rolled with a Defense Constellation from that Maneuver's Item.
- **What the dispatcher does.** Walks `KINDS`; skips a kind without the hook and a kind with no
  entries on this actor; calls the hook inside try/catch, a throw reported once as
  `STARWROUGHT | the "<id>" kind's modifiers hook failed:` and contributing nothing, so a roll never
  dies over a rule; drops a modifier whose `value` is not a non-zero number (a numeric string is
  read as a number); gives a keyless offer a key of its own (`<kind>-<n>`) and suffixes a key two
  offers share. Stacking is not its job: the caller's `SW.resolveModifiers` treats what comes back
  as it treats every other term (PHB v4.21: everything adds; entries sharing a `source` are one
  circumstance, counted once, which is how the `bonus` kind keeps one Talent's lines from adding:
  `source: "rule:<carrier>"` since 0.36.0, the carrier and its target through 0.35.1).

### `substitutions` (0.21.0)

Calculated. `hooks.substitutions(entries, context, actor) -> [{ key, item, label, attribute,
proficiency, certain, mark? }]`, dispatched by `ruleSubstitutions(actor, context)` in `engine.mjs`,
which returns `{ candidates, marks }`. Defined with the `substitute` kind (ruling 221), the fifth
hook point and the second calculated one: "this check is about to be assembled; which of the
owner's rules would swap its base terms?" A substitution replaces the roll's two base terms, the
Attribute Bonus and the Proficiency Bonus (one of them when the line says `same`), and nothing else
(ruling 216): the roll stays a check in its own Constellation, so the Flare preselection, Load
Strain on Stealth, Constellation-targeted bonuses, rerolls and the road-roll memory are untouched.

- **When the engine calls it.** Once per assembly of a character's check, before the base terms
  are built: `assemble` in `module/dice/check/modifiers.mjs`. Checks only, characters only (ruling
  220): never a Strike, a Cast, a Defense roll, a Threshold read or an Initiative, and an adversary
  rolls flat; a check rolled with a Defense Constellation (an Aid made with Awareness) is asked
  only when a Maneuver's Item is behind it. When a candidate comes back, `assemble` builds the roll
  once with no swap and once with each candidate, every one in full, because another rule may read
  the rank the roll is made at (Jack of All Trades' +1 on an Untrained roll is lost under a Trained
  Origin), leaves the variants on `cfg.substituteVariants` for the roll dialog, and chooses with
  `chooseVariant` (`module/dice/check/substitute.mjs`): `cfg.substitute` undefined is the default
  rule, the swap whose assembled total is strictly the highest, else none (ruling 218; a tie or a
  loss leaves the check as it was, and a roll with no dialog takes the default); `null` is no swap
  (the player unticked the box); a key is that swap. One swap stands on a roll. What stands is
  written back as the roll's own: `cfg.rank` the rank rolled, `cfg.substituted` the record the card
  keeps, `cfg.attribute` the check's own Attribute throughout. Each assembly asks `ruleModifiers`
  again at that variant's rank, which a calculated point allows. A roll no rule offers a swap on
  is assembled as it was before 0.21.0.
- **What it is handed.** `entries`: this kind's rules on the roller, `[{ rule, item, owner }]`,
  from `rulesOfKind` (an Off line never arrives). OWN RULES ONLY: no other token's rules are added,
  whatever the scene, since a swap is the owner's own roll and the kind refuses `FOR`. `context`:
  `{ kind, slug, item, rank, encounter }`: the roll's kind, the check's own Constellation slug, the
  Item behind the roll or null, the Combat and round for a `LIMIT`, and `rank`, the check's OWN
  rank, before any swap, which a `RANK(roll ...)` on a `USE` line reads. Every other rule's
  `RANK(roll ...)` reads the rank rolled, through `ruleModifiers`' context (ruling 217). `actor`:
  the roller.
- **What it may return.** An array of candidates that mirror the rule: `key`, stable per rule line
  (the dialog's checkbox and the card's record name it; `use-<carrier>-<line>` from `substitute`);
  `item`, the carrier; `label`, its plain name; `attribute`, a key of `SW.ATTRIBUTES`, or null when
  the check keeps its own; `proficiency`, `{ constellation, name }`, or null likewise; `certain`,
  true when the roll is known to be the check the rule names (always, in 0.21.0: a swap is offered
  only from the Maneuver's own Item, ruling 219; an uncertain candidate is never the default); and
  `mark: { key, per }`, the rule's `LIMIT`, when an encounter is running. The hook prices nothing,
  chooses nothing and writes nothing.
- **What the dispatcher does.** Answers empty for no actor; walks `KINDS`; skips a kind without
  the hook and a kind with no rules on this actor; calls the hook inside try/catch, a throw
  reported once as `STARWROUGHT | the "<id>" kind's substitutions hook failed:` and contributing
  nothing; drops a candidate that is not an object, names no `item`, names an Attribute the system
  does not have, or swaps nothing (no Attribute and no `proficiency.constellation`); reads
  `certain` as true unless it is `false`; gives a keyless candidate a key of its own
  (`<kind>-<n>`) and suffixes a key two candidates share, so the dialog's checkboxes never collide;
  drops a mark without both its `key` and its `per`.
- **Where the marks go.** They ride on the candidate, as an offered modifier's do: each candidate
  comes back with `marks`, its own `LIMIT` mark and, on a one-roll custom effect, the row's removal
  (`per: "effect"`), and the check engine files them only for the swap the die is thrown with
  (`mergeMarks` onto the standing variant's `cfg.ruleMarks`, written by `SwCheck.roll` through
  `writeRuleMarks`), never for a candidate left unticked and never from a preview. The top-level
  `marks` is what the roll owes whichever way it goes: a Skip line that would have offered a swap
  is dropped and its state cleared (`per: "state"`); a Skip line that would not have matched is
  not spent.
- **The name.** The hook must NOT be named `use`, though the tag is `USE`: `hooks.use` is the
  triggered point above, which draws a Use control on the Talent's row (`usableByRule`) and runs
  when the Talent is used, and a substitution is never used. The self-test asserts the kind's one
  hook is `substitutions`.

### `gives` (0.22.0)

Calculated. `hooks.gives(entries, context, actor) -> [{ line } | { alteration }]`, dispatched by
`ruleGives(actor, context)` in `engine.mjs`, which returns `{ table, notes, marks }`. Defined with
the `give` kind (ruling 229), the sixth hook point and the third calculated one: "this check was
made from a Maneuver's Item; what would each degree of it give another character?" Aid's +1 to +4
for the ally and its -1 on a Critical Failure are the first answer, and two Talents that change
them (Patient Assistance, Sure Assistance) the second.

- **When the engine calls it.** Once per check a character makes from an action Item, after the
  die and before the card: `SwCheck.roll` in `module/dice/check.mjs`. Checks only, characters only,
  action Items only. The answer goes into the card's flags as `flags.starwrought.given` (`{ table,
  notes, maneuver: { slug, name }, ally: { uuid, name } | null, combat }`) when the Maneuver gives
  anything on any degree, and the marks join the roll's own. A reroll copies the first card's
  `given` across, since the table holds every degree.
- **What it is handed.** `entries`: TWO sets of the kind's rules, each entry marked with where it
  came from. `from: "item"`: the rules on the Item behind the roll, owned or not (a basic Maneuver
  is used straight from the compendium, so the roller's index does not hold them); a state applies
  only when the roller owns the Item. `from: "own"`: the roller's own rules, from `rulesOfKind` (an
  Off line never arrives). The `give` kind reads the first and the `alter` kind the second, so an
  owned copy of a Maneuver is read once. `context`: `{ kind, slug, item, maneuver, rank, degree,
  encounter }`: `maneuver` the slug of the Item's plain name, `rank` the rank ROLLED (ruling 217),
  `degree` the degree rolled or null. `actor`: the roller. The hook is asked ONCE PER ENTRY, so the
  dispatcher knows which entry said what.
- **What it may return.** `{ line: { degree, value, type, to, until } }` for a result one degree
  gives, and `{ alteration: { property, nothing?, until?, label } }` for a change to the table
  (`given.mjs`, `GiveLine` and `GiveAlteration`). `buildTable` takes the first line for a degree
  and applies each alteration to its own property: the results set to nothing first, then
  `duration`, then `beneficial-duration`, so the more particular property stands whatever the
  order of the lines, and of two changes to one property the later stands. The hook gives nothing
  and writes nothing.
- **What the dispatcher does.** Answers a null table for no actor, no Item, an Item that is not an
  action or a Maneuver with no line; walks `KINDS`; calls each hook inside try/catch, a throw
  reported once as `STARWROUGHT | the "<id>" kind's gives hook failed:` and contributing nothing;
  drops an answer that is neither a line of a known degree nor an alteration.
- **Where the marks go.** A Skip line's answer is left out of the table and its state clears; a
  one-roll custom effect's row is removed. Each ONLY when the line CHANGES what the degree rolled
  gives, which the dispatcher learns by building the table with and without that one entry
  (`sameGiven`): Sure Assistance on Skip is not spent by a Success, a Skip on a line an earlier
  line shadows is not spent at all, an alteration of a result another Talent had already emptied
  is not spent, and nothing is spent by a check made against no Threshold. The table on the card
  is whole all the same, because a reroll reads it for its own degree; so what the die did not
  spend comes back as `traces` (`{ degrees, marks }` each), the card keeps them as
  `given.unspent`, and `rerollCheck` files the marks of the ones whose degree the new die lands on.

**The give itself is triggered** (`module/documents/cards/give.mjs`), and these are its three
answers. **Who writes:** ONE client for a recipient (`writerFor`): the active GM's when one is
connected, else the client of the recipient's first active owner. The presser's own client writes
only when it is that one; otherwise it asks over the system socket, `give:apply`, answered
`give:done` or `give:refused` to the asker alone (`onChatSocket` routes `give:*`). One writer, and
one give of a card at a time on it, because the check for a give card and the writes that follow
are not one step: two presses of one card are served in turn and the second is told "already". The
executing client trusts the request for two things, who and which Constellation, reads everything
else from the check card, and takes the asker from the server's stamp, who must own the card's
roller. **The event:** the check card's message id. The give card names it
(`flags.starwrought.from`, `kind: "given"`), and a give card naming a check card means that result
was given, so the button gives way to the record on every client and after a reload, with no write
to a card only its author could update; a card that was thrown again gives nothing, by its own
`superseded` flag or by a later card that names it (`wasRerolled`). **Failure:** a give that cannot
be written writes nothing, posts nothing, tells the presser why and leaves the button.

**The pending result** is `flags.starwrought.rules.given.<maneuver>` on the recipient (`given.mjs`,
`pendingEntry`), not a row of `system.effects`: the sheet's form rewrites those rows on every
change and would drop what a row does not declare. `collectRules` indexes each as a carrier with a
one-roll duration and one resolved `give` rule, and the `give` kind's `hooks.modifiers` answers for
it on a roll whose slug is the result's, and nothing under `staticOnly` (the sheet's Defense pass),
`read` (a Threshold read), `pairingOnly` (a Strike's pairing) or `leavePending` (a total that is
itself the roll and writes nothing after: the tracker's own Initiative die and a kept road roll,
which would carry the result and leave it to be used again). The dispatcher's existing trace
asks for the carrier's removal with the roll, and `markUpdates` deletes the flag. One result of a
Maneuver per recipient: the key is the Maneuver's slug, so a new one overwrites the old.

**The window is settled with no counter.** Nothing in the system counts Opportunities, so the
count rides on the entry (`until: { who, combatant, n, begun }`). `onTurnChange` in
`module/documents/combat.mjs` calls `settleGivenResults(combat, { ended })` as an Opportunity ends
and `{ began }` as one begins, on every client, each writing the Actors it is responsible for;
`given.mjs`'s `settle` says keep, expire, or the new count. The turn step a completed circuit of
Passes takes before `nextRound()` is nobody's Opportunity: the elected client remembers it
(`roundEndSteps`) and does not report it as one that ended. A lone fighter's step to itself
(`SwCombat#nextTurn` when nobody else can take an Opportunity, the common step late in a round)
writes no Combat update, so no other client hears it: `settleLoneStep` settles this client's own
Actors and tells every other client over the socket (`rules:step`, served by `onStepSocket` after
checking the asker, the Combat and that the step was a lone one). `deleteCombat` clears every
result of that Combat. `holdersOf` finds the holders among the Combat's fighters, the tokens on
its scene (an unlinked token's Actor) and the world's Actors.

### `applies` (0.32.0)

Calculated. `hooks.applies(entries, context, actor) -> [{ line }]`, dispatched by
`ruleApplies(actor, context)` in `engine.mjs`, which returns `{ lines, skipped }`. Defined with the
`apply` kind (rulings 311 to 321), the seventh hook point and the fourth calculated one: "this
Maneuver was used; what does each line of its row put on a creature, or take off?"

- **When the engine calls it.** Twice, by two callers, never both for one use. `SwItem#applyOnUse`
  (`module/documents/item.mjs`): a Maneuver with no check, once its cost is paid, and a Maneuver
  with a use rule, once the use has stood; `rank` is null. `SwCheck.roll`
  (`module/dice/check.mjs`): a check a character makes from an action Item whose use handed over
  `cfg.applies` (the cost paid and the creature targeted), after the die and before the card;
  `rank` is the rank ROLLED. A row the system runs another way (a built-in, `paidElsewhere`) hands
  nothing over and is never asked (ruling 321).
- **What it is handed.** `entries`: the kind's rules ON THE ITEM behind the use, owned or not, one
  entry a call, each `{ rule, item, owner, from: "item", skip? }`. A line switched Off on an owned
  copy never arrives. `context`: `{ item, maneuver, rank }`. `actor`: the creature using it.
- **What it may return.** `{ line: { op: "apply" | "remove", effect: { name, slug, condition,
  value? }, who: "self" | "target", until, degree, cost, line } }` for every line whose RANK
  conditions hold, WHATEVER its degree and cost: the answer is whole, as the `gives` table is,
  because the card keeps it and a reroll reads it with no Item to ask. The caller chooses with
  `linesFor(lines, { degree, cost })` (`applied.mjs`). The hook writes nothing.
- **What the dispatcher does.** Answers nothing for no actor, no Item or an Item that is not an
  action; walks `KINDS`; calls each hook inside try/catch (`STARWROUGHT | the "<id>" kind's
  applies hook failed:`); drops an answer that is no line, has no Effect, or names a degree that
  is none. A Skip entry's lines come back under `skipped`, each with the mark that clears the
  state (`traceMarks`), and the caller files it when that line would have stood for this use.

**The application itself is triggered** (`module/documents/cards/apply.mjs`), and these are its
three answers. **Who writes:** the roller's own client for the roller's own lines, at once, as
the card is posted (never from a blind roll); for a target, ONE client (`writerFor`, the give's),
asked over the system socket as `effect:apply` and answered `effect:done` or `effect:refused` to
the asker alone, with one application of a card's side at a time on it. The request is trusted for
which side and which creature; the lines, the degree, the cost and the Maneuver are read again
from the check card, and the asker, from the server's stamp, must own the card's roller. **The
event:** the check card's id and the side, `self` or `target`. A record card names both (`kind:
"applied"`, `from`, `who`), which is what makes a result applied once on every client and after a
reload; each applied Effect's own record names the card too (`from`), so a reroll takes back what
the first die put on the roller (`removeAppliedFrom`). **Failure:** a line that cannot be written
is said on the record card with why (prevented, already there by other means, a window with no
encounter to count in); a request that cannot be served writes nothing, posts nothing and tells
the presser.

**An applied Effect** is an ActiveEffect with `flags.starwrought.applied` (`appliedRecord`: `slug`,
`name`, `condition`, `by`, `byName`, `maneuver`, `maneuverName`, `combat`, `until`, `from`, every
key always). A Condition's own effect carries it when an APPLY put the Condition on; a named
Effect is created with it. The record is how the system knows what is ITS to refresh and to end:
`setCondition(..., { applied: true })` returns a Condition put on by other means untouched, so a
window never takes off the GM's own Off-Guard (ruling 313). Two more options are decided in the
same write queue: `raise` (a value is only ever raised, and a Condition already on keeps whose
it was) and `only` (a Condition goes off only while its effect still carries that application,
`sameApplication` in `applied.mjs`), so of two APPLYs in one moment the later window stands and
the earlier one's end takes nothing off. An effect that is switched off is not ON the creature:
any write that puts the Condition on switches it on again. **The window** is the pending result's
(`settle`), with an edge: `until: { who, edge, combatant, n, begun }`, counted by
`settleAppliedEffects` on each creature's responsible client at every turn change and closed for
all at the encounter's end.

## Time: rounds, and what the clock says (0.39.0; rulings 393 to 402)

No kind and no hook point: a window gained a unit, and a Condition's row a way to say its value
drops. Mike: "durations like opportunities and rounds are always counted when it was applied."

- **The stamp** (`clock.mjs`): `{ combat, anchor, init, since }`, where a thing went on. A round
  has passed when the anchor begins its FIRST Opportunity of a later round; an anchor out of
  the fight is stood in for by the next fighter in the order; with nobody, the round's end
  counts. There is no round's start or end to count to, and the reader refuses both by name.
- **A window in rounds** is `{ who: "round", n, anchor, init, since }` on a pending result or an
  applied Effect, under keys of its own. It is NEVER WRITTEN while it runs (`settle` answers
  "keep" or "expire" alone). The two older shapes are stored and settled as they were.
- **The moment** a Maneuver was used rides on its check card (`given.moment`,
  `applies.moment`) and on a check request (`moment`), so a button pressed late, or a roll made
  after the target answered, counts from the use (ruling 400). `momentIn(combat, stored)`.
- **A Condition's own clock** is `flags.starwrought.clock` on its effect: the stamp, a `count`
  and the `holder` (the Combatant the creature fights as). Stamped as the Condition goes on, is
  raised or is switched back on (`#writeCondition`, and two hooks for the paths that bypass
  it); counted by `settleConditionClocks`; lowered by `setCondition(id, null, data, { drop,
  from })`, which lands only on the clock the tick was worked out from. A clock whose holder is
  no longer one of the creature's Combatants is not running, and is stamped anew.
- **The one entry** is `settleGivenResults(combat, change, { sink })`: `{ ended, round }`,
  `{ began, round }` or `{ roundEnded }`. A new thing that counts time joins that sweep.
- **What it says** (ruling 396): a sweep puts a plain line in a sink (`timedLines`, `sayLine`)
  and the caller posts (`postTimedLines`, which loads `documents/cards/timed.mjs` only when
  there is something to say, so this folder still loads in Node). Who sees a line is
  `audienceFor`, pure. **A new timed change says its line; it is never silent.**

## Adding a rule kind

One at a time, with Mike (ruling 119). The first was `bonus`; the next is the aura, for
Torchbearer, and its syntax is his to settle. Each kind lands as one change with all of these in it:

1. **The file.** `kinds/<id>.mjs`, exporting the definition above. Its `parse` reads one syntax
   for every Talent that will ever use the word: the aura that serves Torchbearer must serve
   every aura in the book without a second kind, as `bonus` serves every typed bonus.
2. **The registration.** Two lines at the foot of `kinds/index.mjs`: the import and
   `registerKind(<id>)`. An effect kind is named in two lists besides (0.21.0; `substitute` showed
   both are needed and the second is easy to miss): its tag in `EFFECT_TAGS` in `effects.mjs`,
   which is what makes the tag read and names the kind that parses it, and its id in
   `EFFECT_KINDS` in `module/helpers/effects.mjs`, the kinds whose lines the Effects tab lists and
   switches On / Skip / Off and the tracker's badge counts. The self-test fails unless
   `EFFECT_KINDS` is exactly the kinds `EFFECT_TAGS` names.
3. **The test.** In `assets/test_rules.mjs`: add the id to `SHIPPED_KINDS` (the self-test asserts
   the registry holds exactly that list, so a kind cannot ship unannounced; the unknown-kind
   checks use the reserved word `not-a-real-kind`, so no real kind's name is assumed unknown
   anywhere in the file), then checks of its own: the forms its `parse` accepts, the data it returns, the message of each thing it refuses,
   its `summary`, and its hooks through the dispatcher with a fake actor (`rulesActor` in the
   `bonus` section is the model). A new effect tag also joins the two tag-list strings the
   self-test matches whole, since both messages print every tag of `EFFECT_TAGS` in order (`"FOO"
   is not an effect tag: write CHECK, ATK, ...` and `EFFECT wraps an effect line, ...`; 0.21.0 added
   `, USE` to each and 0.22.0 `, GIVE, ALTER`), and its lines join `EFFECT_LINES`, each read bare
   and in its block alike (a tag that reads on one carrier alone, as `GIVE` reads on a Maneuver's
   row, keeps its lines in its own section instead).
   `node assets/test_rules.mjs` must pass; `build_all.mjs` runs it in every mode as the step
   `test_rules`, right before `build_foundry`.
4. **The grammar document.** `AUTOMATION_GRAMMAR.md` in the project root: the kind's section under
   "4. The kinds, by their stored names" (the blocks that make it, the components it takes), its
   row in section 0's table, its block's row in section 2 or its tag's row in section 3 (its shape,
   its descriptors, its examples), any new component, condition or vocabulary in the tables of
   section 3, what it does in play in section 7, its messages in section 8, and a line in section
   10's history, in the same commit (Mike, 2026-11-05; the build fails without the section).
   `data/README.txt` points at the document and repeats no syntax.
5. **The hook.** A kind names the hook point(s) it speaks at in `hooks`, and the engine's call
   sites exist once per hook point, so a kind that wants a moment the engine already asks about
   (`modifiers`) adds no engine code: `bonus` is wired by its `hooks.modifiers` alone. A kind that
   needs a NEW moment (an aura's, in `canvas/auras.mjs` beside the Aura column's rings, say)
   defines the hook point with it and not before: its dispatcher in `engine.mjs` in the shape of
   `ruleModifiers` (walk `KINDS`, skip the silent, try/catch the hook, validate what comes back),
   its call site(s) where the effect lives, and its section under "Hook points" above (its name,
   when the engine calls it, what it is handed, what it may return), as `substitute` did with
   `substitutions` in 0.21.0. Every hook asks `rulesOfKind` for the rules in play and never walks
   `actor.items`.
6. **The docs.** A `CHANGELOG.md` entry under the system version it ships in, with the ruling that
   settled the syntax; a paragraph in `FEATURES.md`'s "Automation" section saying what the kind
   does on screen; `CLAUDE.md`'s standing paragraph on the framework names the kind.
7. **The content loop that carries it.** A kind's code ships with the system (a release, with the
   three version stamps bumped). A cell that uses the kind reaches an open world through the
   content loop: save the workbook, run `sync_content.cmd` (or `node assets/build_all.mjs
   --content`), take Sync content in Foundry. The cell's rules travel as any field does, and a
   cell the grammar refuses stops the loop before the sources are written, naming the cell.

## What is deliberately not here

No survey of the Talents' Effects for what they would need; no kind but `bonus`, and no hook point
but `modifiers`; no engine code in the attack flow's resolution, damage, conditions, movement or
the auras on the map. All of it by Mike's instruction, quoted at the top: the kinds come one at a
time, from the Talent that wants each. The framework's job is to make each of those a small, local
addition when its turn comes, and `bonus` was the first proof: one file, two lines in the
registry, one dispatcher and two call sites, and nothing else in the system learned what a bonus
is.

**Not built with `substitute`** (0.21.0). A Constellation as the check a `USE` names: the parse
refuses it and the hook passes over one stored by hand, since a Constellation's own checks bring
the Initiative question of ruling 111 with the first Talent that wants them. Offers on plain
checks: a check made without the Maneuver's Item is offered nothing (ruling 219), where a `bonus`
to a Maneuver is offered unticked. `IF: UNSUBSTITUTED` as a condition. A flat Proficiency Bonus
(Working Knowledge's "+3 instead of +0"), refused by name today; it would be a new member under
the stored rule's `proficiency`, with no migration of the rules stored now. `FOR` and auras, and
`CLAIM`, all three refused by name. Aid's own outcome is read since 0.22.0.

**Not built with `give` and `alter`** (0.22.0). Two uses of one pending result (Carry the Plan):
the entry is one result, used once, by its holder. (Pay It Forward, listed here through 0.24.0,
turned out to be a free Aid once a result is used up, and is the `subordinate` kind of 0.25.0.) A
Condition given by a result. A result given by a Maneuver that rolls no check: the `gives` point is
asked by a check. An adversary as the recipient: adversaries roll flat. The `ALTER` properties
beyond the eight (a Maneuver's range, uses, slots; `movement` is read since 0.24.0 and `limit`
since 0.25.0): each is refused as not read yet
and comes with the Talent that wants it, as a new member of `given.mjs`'s property tables and a
new clause of `buildTable`, or as another hook point's reading altogether. A Threshold a
Maneuver's check opens on (Aid's "typically 15"). Known limits: with no GM connected a player's
client cannot know a circuit of Passes completed and counts the step as an Opportunity, and two
presses of one card for recipients owned by different players are served by two clients; a GM
stepping the turn back and forward counts an Opportunity twice, so a window of two or more can
close one early; the tracker's own Initiative die does not read a pending result (it still
carries, and never removes, a one-roll custom effect, as before).
