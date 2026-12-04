# STARWROUGHT for Foundry VTT: changelog

Every entry names the Player's Handbook version its content was built from. A handbook change is
not finished until the spreadsheets, the web app, this system, its `FEATURES.md` and this file have
all caught up; `node assets/build_all.mjs` checks that mechanically and refuses to pass while the
handbook on the shelf is newer than `data/SYNC.json`.

---

## 0.45.0 (2026-12-03): what a Condition forbids: `CANNOT` for movement, and `MUST`

Built from **Player's Handbook v4.25**, which is not synced by this release: by Mike's word the
handbook sync waits until the module is finalized, so `build_all.mjs --check` reports handbook
drift and nothing else.

Mike asked **"how should Escape be automateD?"**. The answer was that Escape's own cell can be
written today, but the Conditions it ends do not bite: his Conditions sheet says `[EFFECT
CANNOT: move]` on Grabbed and `[EFFECT MUST: escape]` on Restrained, and neither read. Then
**"Yes, plan it"**.

Planned first (`dazzling-floating-simon.md`), his decisions by question: when a thing is
forbidden, **"Refuse moves, say the rest"**; Grabbed, **"No movement at all"**; a Restrained
creature under attack, **"No, a basic Defense only"**; and the Conditions build, **"Skip unread
lines, list them"**.

Through 0.44.0 `CANNOT` read a Defense and nothing else. Prone and Supine stopped movement only
because the code knew them by name, and Grabbed and Restrained stopped nothing. The Conditions
build stopped on the first line it could not read, so a sheet that used a word not built yet
could not be built at all, and nothing new in it went live.

**One kind is new, `must`, the thirty-second, with no hook, and no hook point is new.** `CANNOT`
now reads kinds of movement as well as a Defense. His workbooks in progress (the three actions
workbooks, the Ancestries, Callings and Skills workbooks, the Conditions sheet) were not
converted, built, staged or written. They were read, and built in scratch copies alone.

### What changes at the table

**The words**, on a Condition's row

| Row | Cell |
|---|---|
| Grabbed | `[EFFECT CANNOT: evade]` and `[EFFECT CANNOT: movement]` |
| Restrained | `[EFFECT MUST: escape]` |
| Prone | `[EFFECT CANNOT: move, step, rush, leap, squeeze]` |
| Supine | `[EFFECT CANNOT: movement]` |

- `CANNOT` takes a list of kinds of movement: `move`, `step`, `crawl`, `rush`, `leap`,
  `squeeze`. `movement` is all six. A Defense stays on a line of its own.
- `MUST` names one or more Maneuvers, with commas between them. The creature may use only
  those. Pass is always allowed and is not written.
- As read: "cannot Move, Step or Rush", "may use only Escape (and Pass)".

**A creature that cannot move**

- A forbidden drag is refused with a notice: "Tess is Grabbed and cannot Move."
- The ruler says it before the drop: "Grabbed: cannot Move".
- Rush, Leap or Squeeze cannot be selected while forbidden. One selected earlier is dropped,
  with a notice.
- The exceptions are Supine's of 0.43.0: forced movement, the GM's Unconstrained Movement, a
  drag outside an encounter, and the GM's own drag of a creature outside its Opportunity.
- A creature that can neither Move nor Step, but may Crawl, Crawls. That is Prone.
- A creature that cannot Move but may Step still Steps on a short drag.
- An ally who cannot Move is not moved by Move Together either.
- On the Maneuvers tab a forbidden movement row leaves. Under Show every Maneuver it is dimmed
  and says "Grabbed: cannot Move".

**A Restrained creature**

- Its Maneuvers tab lists Escape and Pass. Every other row is dimmed "Restrained: only Escape"
  under Show every Maneuver.
- Used anyway, the thing goes ahead. The user gets a notice and one small "Not while Restrained"
  card goes to the table (to the GM alone for an adversary): "Tess is Restrained and may only
  Escape. Seek goes on; whether it stands is the table's call."
- That covers a Maneuver's row, a Strike, a Cast, Recenter, Gain Control, Reload, Raise a
  Shield, the visor, and drawing or stowing.
- It is said once, when the act is committed: where it pays, or where it is Prepared (and then
  not again at its Finish). A closed dialog says nothing.
- Every drag is refused, since a `MUST` forbids every kind of movement it does not name.
- Attacked, it commits a Defense and nothing more. Its Reactions and Postures are not offered,
  and a line in the Combat window says why: "Restrained: a basic Defense only." It is offered no
  Intercept and no Riposte.
- Escape is untouched.

**The Conditions build** (`sync_conditions.cmd`, and the content loop)

- A line that cannot be read no longer stops it. That line does nothing in play, shows red under
  its Condition on the Effects tab ("Not read: ...", with the reason on hover), and is listed
  after the build under "CONDITION LINES NOT READ".
- The rest of that row's lines still read and still act.
- A fault in the sheet's structure still stops it (a row the system needs is missing, a name
  that cannot be written, "against X" on a row that takes no X).
- A release build still stops on the first unread line.

**Until his sheet is built, nothing changes.** The sheet that ships has no movement word, so
the code's own Prone and Supine rules stand. Once a built sheet says any movement word or a
`MUST`, the rows alone decide, for every Condition, and the build warns if Prone or Supine then
stops less than it used to.

### What to type

**Nothing new in the Conditions sheet.** At the plan his sheet said `CANNOT: move` on Grabbed,
`CANNOT: move, step, rush` on Prone and `CANNOT: move, step, crawl, rush` on Supine. He typed
the cells while the release was being built (his save of 20:05 on 2026-12-03), and as saved
the four rows read:

| Row | As saved | As read |
|---|---|---|
| Grabbed | `[EFFECT CANNOT: evade]` and `[EFFECT CANNOT: movement]` | cannot use Evade; cannot move at all |
| Restrained | `[EFFECT MUST: escape]` | may use only Escape (and Pass) |
| Prone | `[EFFECT CANNOT: move, step, rush, leap, squeeze]` | cannot Move, Step, Rush, Leap or Squeeze |
| Supine | `[EFFECT CANNOT: movement]` | cannot move at all |

- **Escape's cell is in his actions workbook as saved** (20:17), and reads line for line:

```
[VISIBLE grabbed]
[CHECK Athletics or Acrobatics vs Endure]
[EFFECT REMOVE: grabbed; IF: RESULT(critical success)]
[EFFECT REMOVE: restrained; IF: RESULT(critical success)]
[EFFECT REMOVE: grabbed; IF: RESULT(success)]
[EFFECT REMOVE: restrained; IF: RESULT(success)]
[EFFECT APPLY: restrained; UNTIL: 1 round; IF: RESULT(critical failure); IF: COST(1)]
```

- **To make them live**: `sync_conditions.cmd` builds the Conditions sheet as saved (it lists
  the lines below and goes on), `sync_content.cmd` carries Escape, then Sync content in
  Foundry. This release ran neither.
- **Move, Step, Rush and Leap** (his actions workbooks) still carry `[VISIBLE not grabbed]`,
  `[VISIBLE not prone]` and `[VISIBLE not supine]`. They can go: the Conditions say it now.
  Left in, they keep hiding those rows by name, whatever the Conditions sheet says.

**Still unread after this release**: 15 lines on 9 rows of his sheet as saved. Each is skipped
and listed.

| Rows | Lines | Told |
|---|---|---|
| Concealed, Hidden | `DEF: ...; IFT: X` | "X" is not a condition |
| Hidden, Undetected | `APPLY: wrong-footed [actor]` | square brackets do not nest |
| Dead, Unconscious | `ACTIONS: lose all`, `DROP: held` | no such tag |
| Stunned | `ACTIONS: lose N` | no such tag |
| Slowed | `SPEED -N situation; UNTIL: each round -1` | the colon, and that SPEED is not read on a Condition's row yet |
| Prone, Supine | `REMOVE: supine`, `REMOVE: prone` | REMOVE is not read on a Condition's row yet |
| Unconscious | `APPLY: supine; IF: not prone` | "not prone" is not a condition |

### Worth knowing

- **The Combat window does not grey the Reactions out.** For a Head Wound it has always left
  them out and said why, and it does the same for Restrained. Listing them greyed is a larger
  change, his to ask for.
- **Outside an encounter a drag is never refused**, for Grabbed as for Supine before. Movement
  is only read in an encounter. A forbidden use is said in and out of one.
- **The switch is for the whole sheet.** The first built sheet that says any movement word or a
  `MUST` takes over from the code for every Condition. Prone and Supine then stop only what
  their own rows say.
- **His Unconscious row now includes Supine** (it was Prone). An Unconscious creature then
  cannot Crawl.
- **Grabbed takes X**, so the build says that `CANNOT: evade` takes Evade away against everyone,
  not against X alone. That is how it has worked since 0.38.0, and the movement line is the
  same.
- **His sheet makes a new Condition, Grabbing.** The build prints `NEW CONDITION` for it.
- **The `Enabled?` column** of the Conditions sheet is still read by nothing. The build warns
  about the header once.
- **An adversary's sheet does not filter its Maneuvers.** For an adversary the card says it.
- **The Token HUD's Rush, Leap and Squeeze buttons are not greyed out.** The click says why.
- **The "Not while Restrained" card comes before the Maneuver's own card**, since it is said
  where the act is committed.
- **A selection dropped by a Condition**: the drag that follows is read with nothing selected,
  so its refusal names the Move it would have been, not the Rush that was dropped.
- **Move Together and the GM's drag.** The GM's drag of a creature outside its Opportunity is
  free and unread, as ever. But while a Move Together names that creature as the ally, the
  GM's drag of it is the Maneuver's Move, and it is refused if the ally cannot Move.
- **His sheet has no `Listed?` column now**, so every row is listed in the reference tables,
  Dead among them.
- **His actions sheets name Go Prone and Go Supine** where the last build had Drop Prone and
  Drop Supine. A `MUST` names a row by the name its sheet prints now.
- A second reader checked the design against the code before he saw it: thirteen corrections,
  all folded in. The ones that mattered: a forbidden drag made off-turn would have asked the GM
  for leave before it was refused; anything Prepared (a Committed Strike, a long Cast) would not
  have been said at all; a standing Grabbed creature would have been read as crawling; and Move
  Together would have moved a Grabbed ally.

### The rulings

Mike's:

- **488. `CANNOT` reads kinds of movement**, and `movement` is all six.
- **489. A forbidden drag is refused, and a forbidden use is said and goes on.**
- **490. Grabbed stops all movement.**
- **491. A Restrained creature answers with a basic Defense only.**
- **492. The Conditions build skips a line it cannot read and lists it.**

Claude's readings, his to overrule:

- **493. Pass is always allowed under a `MUST`.**
- **494. A `MUST` forbids every kind of movement it does not name.**
- **495. The code's Prone and Supine rules stand until a built sheet first says a movement word
  or a `MUST`.** From then on the rows alone decide.
- **496. A creature that can neither Move nor Step Crawls, if it may.**
- **497. A forbidden use is said when it is committed**: where it pays, or where it is Prepared.
  A closed dialog says nothing.
- **498. Two Conditions with a `MUST`: only what both allow.**
- **499. "Escape ❶" in his text is read as the Maneuver, both versions.**
- **500. `MUST` names Maneuvers.** Reactions and Postures are always taken away.
- **501. A fault in the sheet's structure still stops the lenient build.**
- **502. A Reaction offered by a card's button** (Steady the Line, Quick Tongue) is said and
  goes on, like any other use.

### How it is built

- **The grammar.**
  - `module/rules/kinds/cannot.mjs`: the words after the tag are read one by one. Kinds of
    movement are stored `{ kind: "cannot", moves: [...], name }`, with no `defense`, so every
    reader of a Defense line passes it over. A rule stored before is unchanged. `MOVE_WORDS`,
    `ALL_MOVEMENT` and `moveNames` are exported. A Defense and a kind of movement on one line,
    a word that is no kind, and `movement` beside a kind are each told what to write.
  - `module/rules/kinds/must.mjs` (new; the kind `must`, tag `MUST` in `EFFECT_TAGS`,
    `CONDITION_ROW_TAGS` and `EFFECT_KINDS`): read on a Condition's row alone. Names come from
    the comma list, since a Maneuver's name may have spaces. Stored `{ kind: "must", only:
    [{ slug, name }] }`. A Constellation, a name that is no Maneuver, a value, a component and
    an empty list are each refused in words of their own.
- **The readers**, in `module/rules/cannot.mjs` beside `unusableDefenses(actor)` and in its
  pattern (Condition carriers alone, an "against X" carrier passed over, an unread line's error
  entry passed over, never throwing):
  - `forbiddenMoves(actor)`: for each of the six kinds, the Condition that forbids it, or null.
  - `onlyManeuvers(actor)`: what a `MUST` allows, and the Condition that says so (`{ only, by,
    bys }`, or null).
  - `mustAllows(must, { word, slug })`, `rowForbidden(row, { cannot, must })`,
    `blockedByMust(actor, head)`, `cannotWalk(cannot)`, `MOVES_BY_HAND`, `MUST_BLOCKS`.
  - **The guard lives here and nowhere else.** `registerConditions`
    (`module/config/conditions.mjs`) notes whether any row carries a movement `CANNOT` or a
    `MUST` (`conditionsSayMovement()`, in the barrel). While none does, `forbiddenMoves` answers
    by name as the code did, through `lyingOf` (`module/rules/move-kinds.mjs`), which also
    knows the old named Effect Supine.
- **Movement.**
  - `classifyMove(feet, numbers, { terrain, cannot, legless })` (`module/rules/move-kinds.mjs`,
    still pure) takes the forbidden kinds in place of `{ prone, supine }`. A mover that cannot
    walk Crawls if it may; a drag it cannot make is `{ kind: "none", refused, wanted }`, the
    Condition and the kind it would have been.
  - `lyingFor(actor)` (`module/documents/movement.mjs`) answers `{ cannot, legless, down }` and
    is the one place a token's forbidden kinds are read, for the charge, the ruler and the
    selection. In the drag hook the classification now runs ABOVE the off-turn request, so a
    forbidden drag is refused before a card goes to the GM. A selection is set aside when its
    kind is forbidden or the mover has no Speed, and dropped with the refusal.
    `forbiddenWords`, `kindTitle`; `supineBinds` is `refusalBinds`.
  - `asManeuverMove(move, held, { cannot })` (`module/rules/maneuver-move.mjs`): a short drag
    is not forced into a Move the mover cannot make.
  - The ruler (`module/canvas/ruler.mjs`): its refusal and its label name the Condition, and a
    move already made is painted as what it was read as.
  - `#choose` (`module/documents/actor/moving.mjs`) refuses a forbidden selection.
  - `RESOLVERS` (`module/documents/maneuvers.mjs`): the five walking rows lose their by-name
    `visible` lists. The tab's new reason replaces them.
- **The Maneuvers tab.** `maneuverStatus` (`module/rules/visible.mjs`) has a sixth reason,
  `forbidden`, said first (`STATUS_REASONS`). Data reaches it as the limit's does:
  `situationOf(actor).forbiddenOf(row)` and `statusOf` in `module/helpers/situation.mjs`. A row
  is allowed by a `MUST` when its `RESOLVE` word or its name is listed, or it is Pass.
- **Saying a forbidden use.** `SwActor#sayForbidden({ item, word, slug, name })` in
  `module/documents/actor/limits.mjs`, so the say and the count share one place; the card is
  `flags.starwrought.kind: "forbiddenUse"`, whispered by `tableFor`. Said once:
  - inside `countUse`, for every row 0.44.0 counts (before the test that passes Talents over,
    on the fighting token's actor); `countUse` gained `quiet`, passed for a subordinate's
    parent and for a Finish;
  - in `prepare()` (`module/documents/actor/actions.mjs`), for anything Prepared;
  - at the doors that are never counted: the Strike (`declareStrike` and the no-target lines
    of `module/documents/actor/attack.mjs`, never the blind dice), an adversary's attack row,
    the Cast (`cast.mjs`), Recenter (`position.mjs`), Gain Control (`bind.mjs`), Reload and
    drawing or stowing (`carrying.mjs`), Raise a Shield and the visor (`documents/item.mjs`).
- **Reactions and Postures.** `reactions.blocked` already emptied a creature's Reactions for a
  Head Wound (`module/data/character/offense.mjs`, the adversary's model in
  `module/data/actor.mjs`). A standing `MUST` sets it too, with `reactions.blockedBy` naming the
  Condition. The readers that print the reason (`module/apps/combat-prompt.mjs`,
  `module/documents/actor/defense.mjs`) name the Condition then, and the roll window
  (`module/dice/check/dialog.mjs`) offers no Reaction while they are blocked.
- **The build.**
  - `buildConditions({ staged, resolve, lenient })` (`assets/lib/conditions_build.mjs`): an
    unread line becomes an error entry on its row (`{ error, line, text }`, the shape an Item's
    unread line has) and goes to `unread`, not to the errors. The row keeps the lines that
    read. The sheet-wide checks pass over error entries.
  - `assets/parse_rules.mjs` takes `--lenient` for the Conditions too and prints the list under
    its own banner. `build_all.mjs --conditions` and `--content` pass it. A release does not.
  - In play: `collectRules` (`module/rules/engine.mjs`) already skipped an error entry on any
    carrier. `conditionInfo` (`module/helpers/effects.mjs`) lists it as `unread`, and
    `templates/actor/effects.hbs` shows it red. `conditionHasRules` counts lines that read.
  - One new warning: the sheet uses a movement word, and Prone or Supine stops less than the
    code did, naming the kinds.
  - Each new message has its `RULES` row (`assets/build_report.py`) and its red-cell hint
    (`assets/highlight_automation.py`).
- **`AUTOMATION_GRAMMAR.md`**: the `cannot` section, a `must` section, the at-a-glance and tag
  tables, the messages, the cells, section 11's lenient build and whole-sheet switch.

### Found by the live drive, and mended

- **The ruler painted a Grabbed creature's old trail as Crawls.** A move already made, with no
  charge remembered, was read as a Crawl whenever the mover could not walk now. It is a Crawl
  only when a Crawl is all the mover could make now (`module/canvas/ruler.mjs`).

### What the review added

An independent review of the finished change, by two readers. Neither found a high-severity
fault: no drag wrongly allowed or refused, no cell read as something else, no build stopped or
let through wrongly.

**The runtime** (one medium, three low; all mended):

- Medium: a Prepared Maneuver whose check waits on its target's answer was said twice: where
  it was Prepared, and again at the roll the request resumed. That roll is quiet for a Prepared
  Maneuver (`resumeCheck` in `module/documents/item.mjs`; the request records `prepared`).
- Low: a Rush, Leap or Squeeze already selected when a Condition came to forbid it stayed
  listed, as a selected row always is, and said nothing. The row now says "Grabbed: cannot
  Rush" (`forbidden` out of `statusOf`, `forbiddenNote` on the row).
- Low: a stored `MUST` that names nothing (a hand edit, an older build) held a creature to
  nothing but Pass and took its Reactions away. `onlyManeuvers` passes such a rule over.
- Low: Move Together named a Grabbed ally with nothing said until the drag was refused. The
  Maneuver's card now warns, for the ally and for the user ("Wren is Grabbed and cannot
  Move."), and the Maneuver still happens. The use hook is handed the facts as plain data
  (`cannot` on the target and on the context), since a kind's file cannot import the reader.
- Noted, and not counted as defects: the base actor of an unlinked token with several fighting
  tokens, none of them holding the Opportunity, says nothing (the rule a limit uses); a free
  Strike that is no Reaction and has no target would not be said (only a macro reaches it).

**The grammar and the build** (six medium, seven low; all mended but what is stated):

- Medium: the new banner put two junk rows on the Issues sheet of the build report. Its four
  lines are filed with it now.
- Medium: `CANNOT: all but crawl` was offered "the line without it", `[EFFECT CANNOT: crawl]`,
  the opposite of what was meant. An excepting word (`but`, `except`, `only`, `not`) is
  refused by name, with the cell for every kind but a Crawl shown.
- Medium: `all moves`, `all movements`, `any`, `all actions` were told "one Defense to a
  line". A near word for movement is told `movement`; the rest are told they are not read yet.
- Medium: `MUST: pass` read, and was stored "may use only Pass (and Pass)", against the
  document. It is refused by name: Pass is always allowed and is not written, and the line
  without it is shown.
- Medium, older grammar: Slowed's `[EFFECT SPEED -N situation; ...]` was told to write a
  SPEED block, which is no block anywhere, and `[... [actor]]` was told to write a line with an
  unbalanced bracket. `SPEED` followed by a bonus is the tag with its colon lost, and square
  brackets inside a block are told they do not nest.
- Medium: "a Reaction cannot be named" was not what the code does, and an Activity, an
  Endeavor or a row that is switched off was accepted in silence, leaving the creature only
  Pass. The words are now "a Reaction Talent or a Posture", and **the build of the pack sources
  holds each `MUST` name to the sheets of actions as they are** (`mustCensus` in
  `assets/lib/conditions_build.mjs`, called by `assets/build_foundry.mjs`): a name with no row,
  an Activity or an Endeavor, and a row that is not enabled are each a warning.
- Low: on a Talent or a Maneuver, a `MUST` or a `CANNOT` in a slipped form (`[MUST escape]`,
  `MUST: escape`) was told to write `[EFFECT MUST: escape]`, which that row then refuses. **A
  message now says "write" only of a line that reads on the row it was typed on**, for every
  tag: the mended line is read first (`offer` and `asBlock` in `module/rules/grammar.mjs`,
  `effectSlip` in `module/rules/features.mjs`), and when it still does not read the message is
  "...: that is `[EFFECT MUST: escape]`, which still does not read: ...", with the reason. The
  red-cell tool files such a cell by that reason.
- Low: two Maneuvers joined by `or`, `and`, `/`, `&`, `+` or a space are told the comma; a
  semicolon where a comma belongs is told so, for both tags; the tag alone (`[MUST]`) is shown
  the shape; the document's example `MUST: escape, drop prone` named a row his sheets no
  longer have, and is `escape, stand`; a malformed stored rule is summarised, never thrown on
  and never blank; a content run with a fault in the sheet's structure lists the unread lines
  under the same banner; the red-cell hints offer "did you mean" for a misspelt Maneuver
  (`escap`) and a misspelt kind (`move, stp`; `mvoe, stpe`), and `movement` for `all moves`.
- Low: three checks of the self-test did not test what they said. They are rewritten, and the
  four the reviewer named are added: every cell a message shows is parsed again where it was
  typed; each new message meets its row of the build report and a hint of the red-cell tool;
  the release's cells are read against the sheets of actions as built; and three edges of the
  lenient build (a structure fault beside an unread line, Prone's line unread while Grabbed's
  reads, a sheet whose only movement lines are unread).
- **Stated and not changed**: a row of a sheet of actions that carries the Reaction trait
  (Quick Tongue, Battle Cry) can be named by a `MUST`, and is then allowed from its row or its
  card. In the Conditions build alone a `MUST` name is still read against the actions of the
  last build (the red-cell tool reads the workbooks as they are, so for a `MUST` the two can
  differ until the next content build); the census is what watches it afterwards.

### What it leaves to the table or to Mike

- **The four cells, the blocks that can go, and Escape's cell** (What to type).
- **Not built**: the other words in his sheet (the table above); `CANNOT` for Reactions alone,
  or for acting at all; Grabbing ending when the two move out of reach; the grabber found
  without targeting; Escape's free Step; a `MUST` that names a Reaction; Crawl listed for a
  creature that is down for another reason than Prone; Reactions and Postures listed greyed in
  the Combat window.
- **Rulings 493 to 502 are Claude's readings**, his to overrule (`assets/open_decisions.json`).
  The three to know: 494 (a `MUST` forbids every kind of movement it does not name), 495 (the
  first built sheet that says a movement word or a `MUST` takes over from the code for every
  Condition) and 500 (under a `MUST` Reactions and Postures are always taken away).
- **Not driven live**: a Cast and the visor rows (no spell ships enabled; the doors are held by
  the self-test's source pins), a table with no GM, a sheet built from his workbook itself (the
  rows were given to the registry in memory).
- **The test world** was driven twice with a GM tab and a player tab. He used it between the
  two passes (a Sync content of his own build and one Catch Breath, at 20:25) and closed
  Foundry, so Foundry was started again for the second pass. It is left as he left it: 452
  messages, his Combat with testpc8 active at round 4, the game paused, every token where it
  was, the Bandit Prone. One fixture stays on purpose: a WORLD Maneuver named Escape (flagged
  `testFixture: "0.45.0"`) with the cell above, which stands over the pack's Escape there until
  deleted. To try 0.45.0 there once his sheet is built and synced: start a Combat with Tess and
  the Bandit, toggle Grabbed on Tess's token and drag her; toggle Restrained and open her
  Maneuvers tab; Strike anyway; then use Escape.
- **No handbook sentence is proposed** (the sync is deferred).

### Checked

- `node assets/test_rules.mjs`: 343 checks pass. `node --check` on every module (214 files).
  `build_all.mjs --check`: handbook drift alone. The style check: one failure, the em-dash in
  Dwarf Lore B13 of his workbook in progress, with its copies in his own built files.
- **Scratch builds**, in a tree of the committed data with this code laid over it, nothing of
  his written:
  - the pack sources: 541 files the same, and the Grammar journal alone moves (its source is
    brought across; the gitignored index is his run's);
  - the committed Conditions sheet, strict and lenient: `conditions.json` and the roster byte
    for byte as they are;
  - his sheet as saved at 20:05, strict: 15 errors, nothing written; lenient: 28 Conditions,
    23 rules on 11 rows, 15 lines unread, with Grabbed, Restrained, Prone and Supine reading
    as the table above says.
- **A second reader on the design, before the plan was shown**: thirteen corrections (Worth
  knowing).
- **Live in the test world**, a GM tab and a player tab, Foundry restarted for the manifest,
  with Tess, Wren and the Bandit, the four rows given to the registry in memory:
  - the shipped sheet, with no movement word: a Prone Bandit Crawls and a Supine Wren is
    refused, as in 0.44.0;
  - Grabbed: a drag refused in and out of the mover's Opportunity, short and long, with no
    request card to the GM first; the ruler's label "Grabbed: cannot Move" before the drop;
    Rush and Leap not selectable; a Rush selected earlier dropped by the drag; the GM's
    Unconstrained Movement and a drag outside an encounter going through; the Maneuvers tab's
    dimmed rows and their reason; Escape listed;
  - Move Together with a Grabbed ally: the ally's drag refused, the user's own Move made;
  - Restrained: the tab lists Pass and Escape, 68 rows dimmed "Restrained: only Escape"; a
    drag refused; a Maneuver, Recenter and a Strike used anyway, one notice and one public card
    each; a Committed Strike said where it was Prepared and not again at its Finish; a
    Restrained Bandit's attack row, the card to the GM alone and nothing for the player; the
    Combat window with Evade disabled, no Reaction or Posture and its line; no Intercept
    offered to a Restrained Tess while Wren was offered hers;
  - Escape with the cell above: the cost picked, the Constellation picked, a Critical Success
    took Restrained off and the tab came back;
  - an unread line: red under its Condition on the Effects tab, with the reason on hover, and
    nothing in play.
- **An independent review of the finished change**, two readers (What the review added).
- **A second live pass for the mends**: Move Together with a Grabbed ally warns on its card and
  still happens; a Rush selected and then forbidden stays listed and says "Grabbed: cannot
  Rush", with Move, Step, Crawl and Leap gone; a Restrained Tess Prepares a three-action Disarm
  (one notice, one card), Finishes at her next Opportunity, the GM answers the request, she
  rolls, and nothing more is said; and the mended messages typed into a world Talent's and a
  world Maneuver's Automation box and into a row of the registry.

---

## 0.44.0 (2026-12-03): how often a Maneuver may be used: the `[LIMIT ...]` block

Built from **Player's Handbook v4.25**, which is not synced by this release: by Mike's word the
handbook sync waits until the module is finalized, so `build_all.mjs --check` reports handbook
drift and nothing else.

Mike, of his Pass cell `[LIMIT: round]`, which was refused:

- **"What automation grammar should we use to specify how often maneuvers can be used? Or,
  keeping in line with our "don't refuse... just notify" philosophy, maybe we should have it
  under visible.. like [VISIBLE limit: 1 round/encounter/opportunity]?"**, then **"Yes, plan
  it"**.

Planned first (`dazzling-floating-simon.md`), his decisions by question: when a round is over,
**"Round: Not again until that fighter's Opportunity comes round in the next round, counted from
the use, the way durations are counted"**, with **"Opportunity: the next opportunity of the
actor"** and **"Encounter: Not for the rest of this combat"**; Move Together and Pay It Forward,
**"Say it and go on"**; the scope, **"All of those and day"**; and 0.43.0, **"One commit for
both"**.

Through 0.43.0 a row's Frequency ("Once per round") was printed and counted by nothing. `LIMIT:`
was a component after an effect and nothing else, so a block of its own was refused. Two rows
refused a second use (Move Together, Pay It Forward); every other row had no limit at all.

**One kind is new, `limit`, the thirty-first, with no hook, and no hook point is new.** `LIMIT`
is now a keyword (a block on a Maneuver's own row) as well as a component (after an effect,
unchanged). His workbooks in progress (the three actions workbooks, the Ancestries, Callings and
Skills workbooks, the Conditions sheet) were not converted, built, staged or written.

### What changes at the table

**The cell**, on a Maneuver's own row

| The sheet says | The cell |
|---|---|
| Once per round | `[LIMIT 1 round]` |
| Twice per encounter | `[LIMIT 2 encounter]` |
| Once per Opportunity | `[LIMIT 1 opportunity]` |
| Once per day | `[LIMIT 1 day]` |
| Once per encounter (per target) | `[LIMIT 1 encounter per target]` |

- Also read: `[LIMIT round]` (one use), `once` and `twice` (or `one`, `two`) for the number, and
  `per` before the window (`[LIMIT once per round]`). `[LIMIT 2 rounds]` is twice a round, never
  "every two rounds". One trailing period and a comma before `per target` are tolerated.
- The component is unchanged: `; LIMIT: round` after an effect still limits that one line.
- `[LIMIT: round]`, `[EFFECT LIMIT: round]` and a bare `limit: round` are told to write
  `[LIMIT 1 round]`, on a Maneuver's row. On a Talent, a Condition's row or a custom effect the
  slip is told what that row can use, and never to write a block that row would refuse.
- A message says "write" only of the limit that was typed: `[LIMIT: twice per encounter]` is told
  `[LIMIT 2 encounter]`, and `[LIMIT: 1 combat]` is shown the block as an example and told that
  "combat" is written `encounter`.

**Nothing is refused**

- A row that is used up **leaves the Maneuvers tab**. Under Show every Maneuver it is dimmed and
  says "Used: once a round". A Favorite and a selected movement row stay listed, dimmed.
- Used anyway, **the use goes ahead**. The user gets a notice and one small "Past its limit" card
  goes to the table (to the GM alone for an adversary): "Tess uses Kip Up again, which may be
  used once a round: this is use 2. The use goes on; whether it stands is the table's call."
- The Item window's As read says "may be used once a round".

**When a use is counted**

- When it becomes final: when its cost is paid, or for a Prepared Maneuver when it is finished.
- A closed dialog counts nothing. An abandoned Prepared Maneuver counts nothing.
- A free Maneuver (⓿) counts. So does one used with "Track the six-action round" off.
- A Reaction is counted at the click, where it pays, and once.

**When it is free again**

| Window | Free again |
|---|---|
| `opportunity` | when the actor's next Opportunity begins |
| `round` | a round after the use: when the Opportunity it was used in comes round in a later round |
| `encounter` | when this Combat ends |
| `day` | after a night's rest |

- Outside an encounter only `day` is counted.
- `per target` counts each creature targeted at the use apart. Such a row never leaves the tab,
  since the tab cannot tell whom you will name; the card is said when the creature targeted has
  had its share. A use with nobody targeted is counted and not said.

**Move Together and Pay It Forward**

- Neither refuses a second use any more. Each is said and goes on, like every limit.
- Their cells keep working: `LIMIT:` on a `PERMIT` or `SUBORDINATE` line is read as the row's
  limit. The block replaces it when he wants.
- Their round is now counted from the use. Move Together's was the tracker's round.
- A second Move Together in a round does everything again: it pays, and a second ally may Move.
- **One Move Together stands at a time.** Used again in the SAME Opportunity while a Move of the
  first use is still to be made (the first ally's, or your own), the second takes the first's
  place and that Move is lost. The second use's card says so. Make the Moves of one use before
  using it again.
- Pay It Forward's card button still goes once the row is used up. Its other refusals stay (no
  used Aid, not your Opportunity).

**What is counted in this release**

- Every Maneuver used from its own row: plain, rolled, a Reaction, Prepared, one with a use rule,
  one performed as part of another (the parent is counted where its subordinate stands), an
  adversary's.
- Pass, from all three of its doors (the row, the sheet's button, the tracker's).
- A row paid from a card's button (Quick Tongue).
- Not yet: the other Maneuvers the system runs itself (Strike, Cast, Recenter, Gain Control,
  Reload, Raise a Shield, the visor, and the six made by dragging). None carries a Frequency in
  his sheets. The build warns if one of those rows carries a LIMIT block, and the Item window
  says so.

### What to type

Twelve rows carry a limit in their Frequency cell today:

| Rows | Cell |
|---|---|
| Pass, Tumbling Retreat, Kip Up, Command the Field, No Quarter | `[LIMIT 1 round]` |
| Move Together | already limited by its `PERMIT` line; nothing to change |
| Battle Cry, Well-Read | `[LIMIT 1 encounter]` |
| Talk Them Down, Captivate | `[LIMIT 1 encounter per target]` |
| Anticipate, Bolster | `[LIMIT 1 round per target]` |

Each reads today: the eleven cells were written into a scratch copy of a workbook and built.

### Worth knowing

- **Pass.** Holding your actions means Passing at every Opportunity until the round ends, so a
  second Pass in a round is ordinary play. With `[LIMIT 1 round]` on Pass, each of those posts a
  "Past its limit" card. The round still ends on a full circuit of Passes. Whether Pass should
  carry the cell is his to say.
- **An effect line's `LIMIT: round` is not changed.** "The first time each round" (the Rally
  Aura) still resets when the tracker's round turns. A row that carries both a block and such a
  line counts two different rounds.
- **A limit read from a `PERMIT` or `SUBORDINATE` line** stands even when that line is switched
  Off on the Effects tab or its rank condition does not hold.
- **The count goes by the fight the creature is in**, found by membership. Payment still goes by
  the Combat on screen, as it always has.
- **An unlinked token is its own actor.** Two tokens of one adversary are counted apart. Used
  from the adversary's sidebar sheet, a row is counted on the token whose Opportunity is
  running, and on none when no token of it has the Opportunity.
- A second reader checked the design against the code before he saw it: about twenty
  corrections, all folded in. Four were roads that would have counted nothing (a rolled Prepared
  Maneuver's Finish, a free row, a rolled Reaction, an adversary's Maneuver the player rolls
  against) and one would have counted twice (a Reaction that asks its target).

### The rulings

Mike's:

- **470. A row's limit is a block of its own, `[LIMIT n window]`**, not a word under `VISIBLE`.
- **471. A limit never refuses.** The row leaves the tab, and a use past it is said.
- **472. The windows**: the actor's next Opportunity; a round from the use, counted the way
  durations are; the rest of the Combat.
- **473. `per target` and `day` are in this release.**
- **474. Move Together and Pay It Forward say it and go on.**
- **475. 0.43.0 and 0.44.0 are one commit.**

Claude's readings, his to overrule:

- **476. A use is counted when it becomes final**: cost paid, or Prepared and finished.
- **477. Counted now**: rows used from their own row, Pass, and rows paid from a card.
- **478. A use made in someone else's Opportunity is free again when that Opportunity comes
  round**, as the clock counts every duration.
- **479. Outside an encounter only `day` is counted.**
- **480. A `per target` row is never left off the tab**, and a use with nobody targeted is not
  said.
- **481. The block stands over a `LIMIT:` on the row's own `PERMIT` or `SUBORDINATE` line.**
- **482. A use is counted under the limit that stood when it was made.**
- **483. A counted use is never given back.**
- **484. An offer (Pay It Forward's card button) is withheld once the row is used up.**
- **485. An adversary has no night's rest**, so a `day` limit on its row is not counted.
- **486. An unlinked adversary used from its sidebar sheet, with no token of it in the fight
  holding the Opportunity, is not counted.**
- **487. `ALTER ... limit` changes the window only**, to `round` or `encounter`, as before.

### How it is built

- **`module/rules/limit.mjs`** (new, pure, importing `syntax.mjs` alone, so the self-test drives
  it): the reader, `readLimit(args)`, with `cellFor`, `limitCell`, `limitWords`, `sameLimit`; the
  slips' words, `noColon`, `offRow`, `LIMIT_SLIP_OPENS`; `frequencyAsLimit(text)`, a Frequency
  cell read as a limit where it is a phrase the reader knows; **`rowLimitOf(rules,
  alterations)`, the one reading of a row's limit** (the row's `limit` rule, else the first
  `permit` or `subordinate` rule with a `LIMIT:`, then an owner's `ALTER: <Maneuver>.limit`
  changing the window, with the marks of an alteration on Skip or from a one-roll custom effect);
  `limitsWritten`; the record, `usesKey(name)`, `useRecord`, `recordsOf`, `allRecords`;
  `limitCounts(limit, now)` (a fight window counts only in a fight); `limitStatus(limit,
  records, now, { target })` (`used`, `spent`, `known`, `counted`; a record of another Combat
  counts for nothing; a per-target limit with no target named is not known); `standingUses`; and
  `sweepUses(records, change, order, { at })`, which answers the ids to take off. Rounds go
  through `roundsPassed` in `module/rules/clock.mjs`. No clock code is new. `limitOf` in
  `module/rules/given.mjs` is deleted for it.
- **The kind** (`module/rules/kinds/limit.mjs`; `limit` in `FEATURE_KEYWORDS`, `LIMIT` after
  `CHOICE` in `FEATURE_KEYWORD_LIST`): a feature block read on a Maneuver's own row and refused
  everywhere else; stored `{ kind: "limit", n, per, target }`. The slips have branches of their
  own in `module/rules/features.mjs` (`[LIMIT: round]`) and `module/rules/grammar.mjs` (`[EFFECT
  LIMIT: round]`, a bare `limit: round`), and `limitSlip` there answers `offRow(itemType)` for a
  row that is no Maneuver's.
- **The records are on the actor in the fight**: `flags.starwrought.uses.<name>.<id> = { per,
  combat, anchor, init, since, target, opened }`. An object keyed by an id, so one client's add
  and another's sweep never overwrite each other. Keyed by the Maneuver's name, so a Basic row
  and an owned copy share a count. Stamped as a Condition's clock is (`fightOf`, now exported
  from `module/documents/actor/conditions.mjs`, and `momentIn`), with `opened` the Combat's
  server stamp as the writer saw it (the 0.43.0 pattern).
- **`module/documents/actor/limits.mjs`** (new; `LimitsMixin`): `countUse(item, { target, moment
  })`, the one place a use is counted and the one place a use past its limit is said;
  `countNative(word)`, for a door that carries no row (`findNative`); `limitStanding(item, {
  target })`, for a screen; `clearUses()`. The base actor of an unlinked token hands the count
  to its fighting token's actor. It never throws into the use. `countNative(word, { item })`
  counts the row it is handed, and finds one by the word only for a door that carries no row.
- **Where a use is counted** (`module/documents/item.mjs` unless named):
  - the no-check road, outside the payment block, never for a row paid elsewhere;
  - the wrapped `beforeRoll`, now installed for every rolled use (a Finish and a rolled Reaction
    had none);
  - the Reaction branch, at the click, with a latch (`tallied`) so the roll or the card that
    follows does not count again; a check request carries it (`postCheckRequest({ tallied })`
    in `module/documents/cards/check-request.mjs`);
  - `resumeCheck`'s own `beforeRoll`, stamped from the use (`request.moment`) and for the
    creature the request named;
  - an adversary's Maneuver the player rolls against, where the adversary pays;
  - `#useWithRules`, after its refusals and its gate;
  - the parent of a subordinate, wherever `partOf` is used up; `partOf` gained `parent`;
  - `pass({ item })` in `module/documents/actor/actions.mjs`, by `countNative("pass", { item
    })`, before the turn moves on (the Pass row hands itself in: `run: (actor, item) =>
    actor.pass({ item })` in `module/documents/maneuvers.mjs`);
  - `rerollByRule` (`module/documents/cards/reroll.mjs`) and `preventExposeFromCard`
    (`module/documents/cards/position.mjs`).
- **`permit` and `subordinate`** (`module/rules/kinds/`) no longer refuse and no longer hand back
  a limit mark; the subordinate's card offer asks `limitStanding`. `limitKey` and `limitSpent`
  are gone from `module/rules/operators.mjs`.
- **The sweeps**, silent, in `module/rules/effects-state.mjs`, on each fighter's responsible
  client: `settleUses(combat, turn)` inside `sweepClock` (an Opportunity begins: that actor's
  `opportunity` records go, except one opened since the turn change; `round` records go when
  `roundsPassed` says so), `endUses(combat)` at the encounter's end, for fighters who had left
  the tracker too. A night's rest calls `clearUses()` (`module/documents/actor/rest.mjs`).
- **The tab**: `situationOf(actor).limitOf(item)` (`module/helpers/situation.mjs`), `statusOf`
  handing plain data to the pure `maneuverStatus` (`module/rules/visible.mjs`), which has a fifth
  reason, `limit`.
- **The Item window** (`runNotes` in `module/apps/item-sheet.mjs`): a block on a row the system
  runs that is not counted yet, a block beside a `LIMIT:` on the row's own line, two blocks.
- **The build** (`assets/lib/limit_build.mjs`, pure, `readRowLimit`; called by
  `assets/build_foundry.mjs`, where a row's mode and Frequency are both known). Errors: a LIMIT
  block on an Activity's or an Endeavor's row; two on one row. Warnings: a block on a system-run
  row that is not counted; a block beside a line's `LIMIT:`; a Frequency cell that reads as a
  known phrase and differs from the block. Never a note for a row with a Frequency and no
  block. Each message has its `RULES` row (`assets/build_report.py`) and its red-cell hint
  (`assets/highlight_automation.py`); the rows that called LIMIT only a component are reworded.
- **`AUTOMATION_GRAMMAR.md`**: the `limit` section, the `permit`, `subordinate` and `alter`
  sections reworded, the component row, the messages, the twelve cells.

### What the review added

An independent review of the finished change, by two readers. Neither found a high-severity
fault: no use counted twice, none lost, nothing refused.

**The grammar and the build** (two medium, ten low; all mended):

- Medium: `[LIMIT: 1 combat]` was told to write `[LIMIT 1 round]`, a limit nobody typed. A
  message now says "write" only of what was typed (`blockAdvice` in `module/rules/limit.mjs`;
  `cellFor` answers null for words that do not read), and otherwise shows the block as an
  example and says what is wrong with the words.
- Medium: after an effect, `; LIMIT 1 round` with its colon lost was told to write `LIMIT: 1
  round`, which does not read. The colon is offered only for `round` and `encounter`; anything
  else is told the two words the component reads and, on a Maneuver's row, that a number
  belongs in the block (`module/rules/effects.mjs`). A Condition's row is told it takes no
  LIMIT.
- Low: `[LIMIT:round]` with no space; `[EFFECT LIMIT 1 round]` told about a colon it never had
  (`notAnEffect`); a bare `LIMIT 1 round` (`inBrackets`); one trailing period; `every 1 round`;
  a comma before `per target` read as two limits; a word left hanging (`2 encounter each`)
  swallowed; `[LIMIT every 2 encounters]` told about rounds; a semicolon after the limit
  (`[LIMIT 1 round; IF: ...]`), now told the block is the limit alone; a number in an `ALTER`'s
  `VALUE` (`VALUE: 2 encounter`), now told an ALTER changes the window and never the number;
  the Item window's "two different rounds" note, now said only for a round block beside a round
  line; and the red-cell hints, which called a shape the reader does not know "not yet
  readable".

**The runtime** (one medium, five low; all mended):

- Medium: **a second Move Together in one Opportunity replaced the first use's record**, which
  this release made possible by no longer refusing it. The first ally's leave and the user's own
  unmade prepaid Move were lost in silence. It is said now, on the second use's card (`recordLive`
  in `module/rules/kinds/permit.mjs`). Keeping both uses alive would mean a record for each use,
  which is not built (`assets/open_decisions.json`).
- Low: a Prepared Maneuver with no roll, finished by two clicks at once, was used and counted
  twice: one Finish at a time for an actor now (`FINISHING` in
  `module/documents/actor/actions.mjs`; the body is `#finishOnce`).
- Low: a `per target` limit read the target when the use was counted, after the roll window: it
  is read at the click now (`aimed` in `module/documents/item.mjs`).
- Low: `pass()` registered the Pass for `this.combatant`, which for two unlinked tokens of one
  adversary used from the sidebar sheet need not be the fighter whose Opportunity is running; the
  Combat then refused the Pass after its card, and since this release its count, had gone out.
  It registers `game.combat.combatant` now.
- Low: two Passes at once (a double click on the sheet's button) each posted a card and, since
  this release, each counted: one Pass at a time for a fighter now (`PASSING`).
- Low: the Pass row clicked was not always the row counted (a character's own row declaring
  `[RESOLVE pass]` took the count of the Basic Pass): the row hands itself to the Pass.

**Stated by the review and not changed**:

- The count follows the payment's older order: Quick Tongue is counted before its reroll is
  thrown, and a row with a use rule before its spend; two owners rolling one answered request, or
  pressing Finish on two clients, can still count twice.
- The empty `uses.<name>` object stays on the actor after its last record is swept.
- After a rewind of rounds a `round` record's `since` is in the future, and it then stands until
  the encounter ends.
- A record made under one window counts against whatever limit stands later (an `ALTER`
  switched on in the middle of an encounter).
- A request answered a circuit later is stamped at its use, and may be swept the moment it is
  counted.
- An actor in two started Combats is counted in the first that is found.
- `limitStanding` reads the base actor's alterations for an unlinked token.
- `build_all.mjs`'s gate over the grammar document tests the keyword and the component `LIMIT`
  with one pattern (older).

### Found by the live drive, older than the release, and not changed

- **Foundry's own round, bumped in memory.** When the fighter whose Opportunity is running is
  removed from the tracker and was last in the order, Foundry v14 moves the round on in each
  client's memory (`this.round++` in its `setupTurns`) and the server keeps the old round. The
  system starts the new round as usual, and the next write to the Combat brings the server
  level. A round-ending write that comes first is swallowed: a lone fighter's Pass right after
  such a removal ended nothing, once. Seen twice in the drive, traced to that line, and left:
  the mend touches the turn events and wants its own plan (`assets/open_decisions.json`).

### What it leaves to the table or to Mike

- **The twelve cells** (What to type), and **whether Pass carries one** (Worth knowing).
- **Not built**: a limit on the Maneuvers the system runs itself other than Pass, and on an
  adversary's attack rows; a limit on a Talent's own row (a Reaction Talent such as Scar Ward, a
  Talent with a cost); a use given back (an abandoned Maneuver is never counted, but nothing
  un-counts a use); a window in minutes or sessions, "once every two rounds", a limit shared by
  several rows; `ALTER` changing the number, or the window to `opportunity` or `day`; a reset
  button (a wrong count only dims a row and posts a card).
- **One Move Together stands at a time** (What the review added). Whether two uses in one
  Opportunity should both stand is his to say; it needs a record for each use.
- **An effect line's `LIMIT: round` still follows the tracker's round.** Whether it should be
  counted from its use too is his to say; it would change every line that carries it.
- **A lone fighter's step carries no stamp** (stated with 0.43.0), so an Opportunity-limited use
  made in the very moment after one could be swept at once. In the drive a use made a second
  and a half after such a step stood.
- **Not driven live**: a table with no GM; a rewind of rounds; a subordinate's parent with a
  limit of its own other than Pay It Forward.
- **No handbook sentence is proposed** (the sync is deferred).

### Checked

- `node assets/test_rules.mjs`: 326 checks pass. `node --check` on every module.
  `build_all.mjs --check`: handbook drift alone. The style check: one failure, the em-dash in
  Dwarf Lore B13 of his workbook in progress, with its copies in his own built files. A scratch
  build of the committed data with this code: 537 pack documents compared, the Grammar journal
  alone moves. The cells of What to type, written into a scratch copy of a workbook and built:
  each reads.
- **A second reader on the design, before the plan was shown**, against the code: about twenty
  corrections (Worth knowing).
- **Live in the test world**, a GM tab and a player tab, Foundry restarted for the manifest,
  with Tess, Wren, the Bandit and a second unlinked token of the Bandit, on world fixture rows:
  - Pass from the row, the tracker's button and the sheet's button: one record each; a second
    and a third Pass in the round said ("this is use 3") and gone on with;
  - a free row counted, and its second use: the notice, the public card, the use going on; the
    same with "Track the six-action round" off;
  - a rolled row: the window closed, nothing paid or counted; rolled, paid and counted once;
  - a Reaction that asks a player's Defense: counted once, at the click, and still once after
    the answer and the roll;
  - a Prepared rolled Maneuver: Prepared, nothing; Finish and the window closed, nothing, the
    preparation standing; Finish and rolled, one;
  - an adversary's Maneuver against a character: the Bandit paid and was counted on its token's
    actor, the player rolled Guard, the GM's client posted the result; its second use said to
    the GM alone;
  - `per target`: the Bandit twice ("use 2 on that creature"), Wren free, nobody targeted not
    said, and the row never off the tab;
  - Move Together twice in a round: both paid, the second said; Pay It Forward with its Aid,
    its limit read from its `SUBORDINATE` line and altered by Reciprocal Effort: the card's
    button withheld once used, and a forced second use said;
  - each window ending: the actor's next Opportunity and nobody else's; a round from the use
    (Wren's records went as her round-2 Opportunity began, Tess's and the Bandit's as theirs
    did, never at the tracker's turn); a lone fighter (an Opportunity record swept at each lone
    step, a round record holding, a Pass ending the round); the encounter's end with a fighter
    removed (every record of that Combat gone, a `day` record staying); a night's rest;
  - `day` outside an encounter counted and said, and `round` and `opportunity` rows not counted
    there;
  - a player using a row while the GM's client swept, the sheet open: the old record swept, the
    new one kept, the row dimmed with "Used: once an Opportunity";
  - two unlinked tokens of one adversary: counted apart; from the sidebar sheet, counted on the
    token whose Opportunity was running and on none when neither had it;
  - the Item window's As read and its three notes.
  It found no fault in the release's own code, and one of Foundry's (below).
- **The review** (above), and then **a second live pass for its mends**: the slips typed into a
  world Item's Automation box, each told what the entry above says; a second Move Together in
  one Opportunity, its card carrying "One Move Together stands at a time ..." beside the "Past
  its limit" card; three Passes at once: one card, one Pass, the Opportunity moved on once; the
  Basic Pass clicked while the character owned a row declaring `[RESOLVE pass]` with a limit:
  that row not counted, and counted when it was the row clicked; a `per target` row used on
  the Bandit with the target changed to Wren while the roll window stood open: the record names
  the Bandit; a Prepared Maneuver with no roll finished twice at once: one card, one count.
- The test world was left as found: 450 messages, his Combat with testpc8 active at round 4
  and the game paused, every token where it was, the Bandit Prone; its pending "Sync content"
  offer of his 2 December build closed and not applied; and one fixture on purpose, a world
  basic Maneuver "Catch Breath (0.44.0 fixture)" (⓿, `[LIMIT 1 round]`).

---

## 0.43.0 (2026-12-03): selected movement: a drag is a Crawl, a Step or a Move unless Rush, Leap or Squeeze was selected

Built from **Player's Handbook v4.25**, which is not synced by this release: by Mike's word the
handbook sync waits until the module is finalized, so `build_all.mjs --check` reports handbook
drift and nothing else.

Mike, of how a token drag is read in an encounter:

- **"I think the way it should work is: If a movement-changing maneuver hasn't been selected
  (currently Rush, Squeeze, and Leap?), then dragging will assume crawl if (prone or supine);
  step if (not prone) AND (not supine) AND <=50% speed; or else move"**

Planned first (`dazzling-floating-simon.md`), his decisions by question: a Supine drag, **"Refuse
it"**; selecting, **"Row and Token HUD"**; Rush's Off-Guard, **"I will add that as an Automation
row"**; the Running Long Jump, **"Run-up plus the Leap"**; the three-action Leap, **"Prepared, by
the book"**; Difficult terrain under a Leap, **"No, plain feet"**.

Through 0.42.0 a drag was read by its length and shape alone. A long straight drag became a Rush
by itself. Leap and Squeeze were never read: their rows showed a card that said "paid by
moving", and the drag charged them as the Move it measured. Prone and Supine were not read for
movement at all. Rush's "Off-Guard until your next Opportunity" was a sentence on the card that
put nothing on.

**No kind, tag or hook point is new.** Three `RESOLVE` words change what they do: `rush`, `leap`
and `squeeze` now select. His workbooks in progress (the three actions workbooks, the Ancestries,
Callings and Skills workbooks, the Conditions sheet) were not converted, built, staged or
written.

### What changes at the table

**A drag with nothing selected**

| The mover | The drag is |
|---|---|
| Supine | refused, and says why |
| Prone (or counting as Prone), or Speed 0 | a Crawl, ❶ for each half Speed |
| within half Speed, no Difficult terrain | a Step ❶ |
| anything else | a Move, ❶ for each Speed |

- A long straight drag is no longer a Rush by itself. It is more than one Move, which is still
  refused while "One Maneuver per Opportunity on the map" is on. The notice now says to select
  Rush ❷ for a long straight line.
- A Supine drag is refused whatever that setting says. Forced movement still works: a GM's drag
  outside the creature's Opportunity was already free, and at its own Opportunity a GM with
  Foundry's Unconstrained Movement switched on may drag it, free and unread.
- An Unconscious creature counts as Prone, so its drag is a Crawl. So does a creature with no
  Speed left (the final Legs Wound), whether or not it carries Prone: its drag is a Crawl and it
  can select nothing.

**A drag with a Maneuver selected**

| Selected | The next drag must be | Costs |
|---|---|---|
| Rush | one straight line, up to 3 times Speed less Load Strain | ❷ |
| Leap, Quick Jump | straight, up to half Speed less Load Strain | ❶ |
| Leap, Standing Long Jump | straight, up to Speed less Load Strain | ❷ |
| Leap, Running Long Jump | straight, longer than half Speed, up to Speed plus 1.5 times Speed less Load Strain | ❸, Prepared |
| Squeeze | up to half Speed | ❶ |

- **Select** by clicking the Maneuver's name on the Maneuvers tab, or one of three buttons on the
  Token HUD of a fighter whose Opportunity is running. The HUD is how an adversary selects. A
  second click cancels. The selection ends with the drag, the second click, or the Opportunity it
  was made in.
- **Selecting costs nothing and says nothing in chat.** The drag pays, and its card names the
  Maneuver. A notice confirms the selection, the row is marked "Selected" with a tooltip that
  says to drag the token, and the HUD button is lit.
- **Leap asks which version**, in the window a row with a range of costs already uses.
- **The Running Long Jump is Prepared.** Selecting it pays two actions and reserves one, with a
  Prepared card that offers Abandon and no Finish. Once your next Opportunity has begun, your drag
  is the jump: one straight line, the run-up and then the jump, already paid, and it ends the
  preparation. Pressing Finish says to drag the token. Until then a drag is an ordinary one. With
  "Track the six-action round" off nothing is Prepared and the selection is live at once.
- A Prepared Leap follows every preparation's life: a Wound abandons it, and one not jumped by
  the round's end expires. If you are Prone when the time comes, the drag is a Crawl and the Leap
  stays Prepared until you stand, Abandon it, or the round ends.
- **A Leap's length is plain feet.** Difficult terrain under it is not counted. A Rush and a
  Squeeze count terrain, as a Move does.
- **A selected drag that breaks its limits** (bent, too long, or too short for the run-up) is
  refused with the reason while "One Maneuver per Opportunity on the map" is on, and the selection
  stays for another try. With it off the drag is charged as selected and the card says what it
  broke.
- A short drag with Rush selected is still a Rush ❷.
- Prone or Supine, nothing can be selected: a notice says why. If you become Prone after
  selecting, the drag is a Crawl and its card says the selection was dropped.
- A selection is made only where its drag would be read: at the creature's own Opportunity, or
  with the GM's leave for one Maneuver outside it. A player outside it gets the usual request
  card; once approved, the selection is made and the drag spends the leave.
- Outside an encounter nothing changes: drags are free, and the row shows its card.

**The row's own lines land with the drag**

- When a drag lands, the row it was read as is used: its `APPLY` and `REMOVE` lines about the
  mover that wait on no result are applied, and said on the move's card. That holds for Rush,
  Leap and Squeeze, and for Move, Step and Crawl too.
- They land once the cost is paid and before the Intercept is offered, since the Intercept card
  already says the Rusher is Off-Guard against it.
- Until the Rush row carries a line, a Rush's card keeps its reminder sentence and puts nothing
  on. Once the row carries a line, the row's own words replace the reminder.

**Screens**

- Maneuvers tab: the selected row is marked, and it is always listed while selected.
- Token HUD: three buttons (Rush, Leap, Squeeze), lit while selected.
- The ruler's label names what the drag will be and what it costs, with the selection read, and
  shows a refusal before the drop: "1 ft ❶ Step", "11 ft ❶×2 · past one Move", "9 ft ❷ Rush",
  "3 ft ❶ Leap: Quick Jump", "Supine: cannot Move". A selected Rush is orange, a Leap teal, a
  Squeeze the Step's mint; a drop that would be refused is red.
- Intercept is offered for a Move, a Rush, a Leap and a Squeeze into a reach. Never for a Step or
  a Crawl.

### What to type

On the **Rush** row of `data/actions_basic.xlsx`, beside `[RESOLVE rush]`:

```
[EFFECT APPLY: off-guard; UNTIL: giver opportunity]
```

It reads today. With it, a Rush puts Off-Guard on the Rusher as the drag lands and takes it off
as the Rusher's next Opportunity begins, with a line in chat each time.

### Worth knowing

- **Squeeze's cell** in his build reads `[VISIBLE prone or supine]`. That lists Squeeze exactly
  when it cannot be selected, so until it is turned round Squeeze is on the tab only under Show
  every Maneuver. The HUD button works either way.
- **The Crawl row carries Motion**, and a Crawl offers no Intercept. Left as it is.
- **Prone and Supine are read in code here**, at his word. When the Conditions sheet has words
  for what a Condition forbids of movement, the rows say it and this code becomes their guard.
  Grabbed's "can't Move" waits for those words too.

### The rulings

Mike's:

- **453. A drag is a Crawl, a Step or a Move unless Rush, Leap or Squeeze was selected.**
- **454. A Prone mover Crawls, and a Supine mover's drag is refused.**
- **455. Rush, Leap and Squeeze are selected from the row or the Token HUD**, for the next drag in
  that Opportunity.
- **456. The drag is the use of the row it is read as**, so that row's own lines land with it.
- **457. The Running Long Jump is a run-up plus the Leap**, in one straight drag.
- **458. The three-action Leap is Prepared.**
- **459. A Leap is measured in plain feet.**

Claude's readings, his to overrule:

- **460. Selecting is free and silent, and the drag pays.**
- **461. Prone or Supine cannot select.**
- **462. A selected drag that breaks its limits is refused** while the cap setting is on, and the
  selection stays.
- **463. A short selected drag is still the selected Maneuver.**
- **464. A Leap and a Squeeze offer the Intercept as a Move does.**
- **465. A Move made as part of a Maneuver (Move Together) wins over a selection.**
- **466. A selection is made only where its drag would be read.**
- **467. A GM with Unconstrained Movement on may drag a Supine creature**, free and unread.
- **468. The drag is the Finish of a Prepared Leap.**
- **469. The Rush reminder stands only while the row carries no line.**

### How it is built

- **`module/rules/move-kinds.mjs`** (new, pure, importing nothing of Foundry, so the self-test
  drives it; through 0.42.0 `classifyMove` sat in a file Node cannot import and had no test):
  `classifyMove(feet, numbers, { terrain, prone, supine })`, the first table, Supine asked first
  since a creature can be both; `chosenMove(feet, selection, numbers, { straight, distance })`,
  the second, which always answers the selected kind and its actions, with `broke` ("bent",
  "long", "short") when a limit is broken, so the caller refuses or notes; `chosenLimits`,
  `leapVersion`, `moveCapped`, `lyingOf`; the record, `CHOICE_FLAG = "movementChoice"`,
  `choiceRecord`, `choiceLive(record, encounter)`, `selectionKey`, `selectionFrom`; and the lists
  `CHOSEN_KINDS`, `LEAP_VERSIONS`, `RUNNING_LEAP`, `PROVOKING_KINDS`, `MOVEMENT_ROWS`.
  `rushInstead` is retired.
- **The record is on the mover's own actor**: `flags.starwrought.movementChoice = { nonce, kind,
  version, cost, itemUuid, name, tokenId, combat, round, during }`, written with `swAnnounced`.
  It names its token. It is live only in the Opportunity it was made in, and `endManeuverMoves`
  (`module/rules/effects-state.mjs`) sweeps it beside the Move Together record. The drag marks it
  used synchronously, and the flag is deleted first thing in the charge, so a failed spend cannot
  leave it live.
- **`module/documents/actor/moving.mjs`** (new; `MovingMixin`): `chooseMovement({ kind, item,
  token })` and `movementSelection`. Outside an encounter, the row's card; lying, the notice; a
  second click, the cancel; outside the Opportunity, `canActNow()` and then the usual request
  through `mayActNow`; else the record. Asked by token, since `inEncounter` and `isTurn` are true
  for every sibling of an unlinked token. **An unlinked token is its own actor**: a click on the
  base actor's sheet selects on the token's own actor (found live: a flag on the base cannot be
  taken off through the token's delta, so the drag read it and never cleared it).
- **`module/documents/maneuvers.mjs`**: `RESOLVERS.rush`, `.leap` and `.squeeze` change from
  "paid by moving" to `run`, which selects. Move, Step and Crawl stay "paid by moving". The
  system's own conditions for the tab: Move, Step, Rush, Leap and Squeeze `not prone`, `not
  supine`; Crawl `prone`.
- **The three-action Leap** goes the way a three-action Reload goes: `mayActNow`, then
  `actor.prepare({ kind: "maneuver", label, cost: 3, itemUuid, movement: "leap" })`, only while
  actions are counted. `prepare` gained the `movement` key. A preparation that is `ready` and
  carries `movement` is read by the drag as the selection, already paid; the charge calls
  `settlePreparation()` and spends nothing. Finish answers with the "drag the token" notice and
  leaves the preparation standing. The Prepared card, the ready card and the Leap's window have
  words of their own, since a Leap has no Finish to press.
- **`module/documents/movement.mjs`**: one exported reader, `selectionOf(token)` (the live record
  for this token, else a ready Prepared Leap, and null where the hook would not charge), asked by
  the hook and by the ruler; `lyingFor` (Prone and Supine from `effectsOn(actor)`, which is closed
  over what a Condition counts as); `dragIsRead`, `combatantOf`; the Supine refusal after a
  zero-cost displacement is passed and before the off-turn request is sent, skipped for
  `movement.constrainOptions.ignoreCost`; `movementNumbers` gains `leap`; a Leap reads the path's
  distance wherever the others read its cost; `useRow`, which calls the row's `applyOnUse` before
  the card and before `offerIntercepts`; `offerIntercepts` for the `PROVOKING_KINDS`.
- **`module/documents/item.mjs`**: `applyOnUse` is public (it was `#applyOnUse`).
- **`module/canvas/ruler.mjs`**: the label, the colour and the refusal read the same helpers, in
  the hook's own order; the hard-coded Rush glyph is gone. A path already dropped (the glide and
  the trail) is painted as what the charge read it as (`movementReadAs` in `movement.mjs`, by
  the movement's id) and never as a refusal. The Supine label is shown exactly where the drop
  is refused (`supineBinds`). What a drag is read with is read once for every square of a
  refresh.
- **One selection at a time for a mover** (`CHOOSING` in `moving.mjs`), and the Leap window's
  answer is refused when the Opportunity moved on while it stood open. `finishPrepared`
  (`module/documents/actor/actions.mjs`) never settles a Prepared Leap: it asks the actor that
  holds the preparation, not the row.
- **`module/apps/token-hud.mjs`**, **`module/apps/actor-sheet.mjs`**,
  `templates/actor/maneuver-row.hbs`, `templates/actor/overview.hbs`, two stylesheets: the three
  buttons, the tab's mark (a selected row is always listed), the Overview's Crawl line.
  **`module/apps/cost-picker.mjs`**: `names`, `prepare` and `prepareHint`, for the Leap's window.
- **The build** (`effectCensus` in `module/rules/applied.mjs`, `assets/build_foundry.mjs`,
  `assets/build_report.py`): a movement row is known (`byMoving`, the six words of
  `MOVEMENT_ROWS`). A line there about the mover that waits on no result is read and not warned
  about; a line that waits on a result or names a target warns once for the row, in words of its
  own with a `RULES` row. A `[CHECK ...]` block on Rush, Leap or Squeeze is reported as unread.
- **`assets/test_rules.mjs`**: six new checks (the two tables at their boundaries; the record's
  life and its token; the three words now run; the window's stamp; what Node cannot drive, held
  to its source, with every string) and the checks that pinned "paid by moving" and the warned
  Rush cell rewritten.

### Mended beside it

- **An Effect put on in the first moment of an Opportunity could be ended at once** by that same
  Opportunity's sweep, which runs a beat later on the GM's client (core awaits its own turn
  events first). Raised by the second reader of the plan from the code, and reproduced live
  before it was mended: an `APPLY` with `UNTIL: giver opportunity` made 26 ms after a turn
  change was taken off 24 ms later, with "As time passes: Tess is no longer Off-Guard". Now a
  window of Opportunities notes the Combat's own server stamp as its writer saw it (`opened`,
  `appliedWindow` in `module/rules/applied.mjs`, `applyLinesTo` in
  `module/documents/cards/apply.mjs`); the sweep for an Opportunity that began carries the turn
  change's own stamp (`at`, noted in an `updateCombat` hook in `module/documents/combat.mjs`);
  and `settle` (`module/rules/given.mjs`, pure; `openedSince`) passes over a window opened at or
  after that change. A window stored before has no stamp and settles as it did. It guards every
  `APPLY` with a window, not only a Rush's. Which hook comes first depends on the client: on
  every client but the active GM's, Foundry calls `combatTurnChange` before `updateCombat`, so
  there the Combat's own stamp is read (`turnStampOf`), and a turn change with no Combat update
  behind it has no stamp at all.
- **A lone fighter's next Opportunity never began when a player stepped it with a GM
  connected**, since the step was first handled apart (0.19.0 and 0.22.0). Late in a round the
  last fighter with actions cycles to itself with no Combat update, and the Opportunity was
  begun only on the client that pressed End Turn, which with a GM connected is not the client
  that may write the fighter. Its raised shield stayed up and its Prepared Maneuver was never
  made ready. Found by the review, because a Prepared Leap cannot be jumped without it. The
  step's own message (`rules:step`) now begins the Opportunity on the responsible client
  (`starwrought.loneStep`, heard in `module/documents/combat.mjs`).
- **The ruler's label, the cap notice, the Speed tooltip and the movement hint printed a Rush as
  ❸ and five times Speed.** A Rush is charged ❷ for three times Speed, since v4.21. The hint's
  "Leap ❶ is 10 feet" went too.
- **The ruler did not show the one-Move cap on an off-turn drag the GM had allowed**, though the
  drop was capped.

### What it leaves to the table or to Mike

- **Not built**: Squeeze's Off-Guard, "cannot Evade" and Close weapons only while in the space;
  where the run-up of a Running Long Jump ends and the jump begins (one line, one length); a
  check on a Leap (a `[CHECK ...]` block on its row is rolled by nothing); rows that move you as
  part of their own cost (Tumble Through, Sneak), where the row pays and the drag still pays; a
  selection kept across Opportunities, or made ahead of time.
- **Found live, and as built**: a Leap upward is measured with its climb (Foundry's distance for
  3 ft along and 4 ft up is 5 ft); waypoints placed by hand make one bent path, so a Rush or a
  Leap dragged through them is refused as bent.
- **Only an `APPLY` window carries the stamp.** A pending result a `GIVE` hands out, counted in
  Opportunities, is settled as it was.
- **No handbook sentence is proposed** (the sync is deferred).
- **Stated by the review and not changed**:
  - a lone fighter's step to itself writes no Combat update, so it carries no stamp: an Effect
    put on in the very moment after such a step is not guarded, and the sweep the GM's client
    runs for that step can take off a selection made in the same moment. Both windows are a few
    tens of milliseconds wide;
  - a mover with no Speed left cannot select and its drag is a Crawl, but the Maneuvers tab asks
    Prone and not Speed: it still lists Rush, Leap and Squeeze for such a creature, and the click
    says why nothing is selected;
  - Load Strain can take a jump's distance to nothing. The two standing jumps then carry
    nowhere, and the Running Long Jump is its run-up alone, for three actions;
  - the Token HUD's Leap tooltip says ❶ to ❸ and the window offers all three versions, whatever
    the row's own Cost cell prints (the shipped row prints ❶);
  - `STARWROUGHT.Hint.movement` and `STARWROUGHT.Actions.rushHint` were reworded and are read by
    nothing.
- **Not driven live**: a table with no GM (the order of the two hooks on a player's client was
  read live, which is what that path turns on); the ruler during the glide on screen (the pane
  the drive runs in gets no animation frames, so the trail was read through the ruler's own
  functions).

### Checked

- `node assets/test_rules.mjs`: 313 checks pass. `node --check` on every module.
  `build_all.mjs --check`: handbook drift alone. The style check: one failure, the em-dash in
  Dwarf Lore B13 of his workbook in progress, with its copies in his own built files. A scratch
  build of the committed data with this code: 537 pack documents compared, the Grammar journal
  alone moves, and the build prints no new warning.
- **A second reader on the design, before the plan was shown**, against the code: ten
  corrections to the design, five to the Prepared Leap and three to "plain feet". It raised the
  window race from the code, which was then reproduced live before it was mended.
- **Live in the test world**, a GM tab and a player tab, Foundry restarted for the manifest,
  with Tess, Wren, the Bandit and a second unlinked token of the Bandit:
  - nothing selected: a Step, a Move, the cap's notice (which now says to select Rush ❷), a long
    straight drag no longer a Rush; a Prone creature's Crawl at ❶ for each half Speed and its
    cap; an Unconscious creature Crawling; a Supine drag refused, and free and unread with
    Unconstrained Movement on;
  - selecting from the row as the GM and by clicking the row's name as the player; from the
    Token HUD as the GM for the Bandit and as the player for Wren; the notice, the tab's
    "Selected" mark, the lit button; a second click cancelling; a selection lapsing at the turn
    change;
  - Rush: too long and bent refused with the selection kept, a straight one charged ❷; the
    Leap's window with its three names and distances; a Quick Jump; a Standing Long Jump over
    the Difficult terrain region in plain feet, where a plain drag of the same line read 10 ft;
    a Leap upward measured with its climb; a Squeeze round a corner with terrain counted;
  - Prone after selecting: a Crawl, and "Rush is no longer selected" on its card; the cap
    setting off: a bent Rush charged, with what it broke on the card;
  - a world Rush row carrying `[EFFECT APPLY: off-guard; UNTIL: giver opportunity]`: the
    Off-Guard on with the drag and said on the Rush's card, Guard 16 to 14, off at Tess's next
    Opportunity with "As time passes: Tess is no longer Off-Guard"; the compendium's row, which
    carries no line: the reminder sentence and nothing put on;
  - the Running Long Jump: two spent and one reserved, the card with Abandon and no Finish, the
    tab's "Prepared" mark, a drag before its time an ordinary one, the card at its Opportunity,
    Finish pressed (the notice, nothing paid), a drag too short refused, the jump "paid for when
    it was Prepared" ending the preparation, the Intercept offered to the Bandit on that Leap,
    Abandon returning the reserve, met Prone (a Crawl, still Prepared), expiry at the round's
    end;
  - an adversary's unlinked token Preparing on its own actor; two unlinked tokens of one
    adversary: the selection on the fighting token only, the other's HUD empty, and the GM's
    drag of it outside its Opportunity free;
  - a player selecting outside the Opportunity: the request card, the GM's Approve, the
    selection, the drag spending the leave, and the next drag asking again;
  - "Track the six-action round" off: the ❸ Leap selected like the others, nothing spent, and a
    small card for the row's own words;
  - the ruler on real drags: "1 ft ❶ Step", "11 ft ❶×2 · past one Move", "9.07 ft ❷ Rush", a
    Quick Jump with and without "· past 3 ft", "Supine: cannot Move";
  - the window race, reproduced: an Off-Guard put on 26 ms into an Opportunity was taken off 24
    ms later. After the mend the same Off-Guard stays, and ends at her next Opportunity;
  - found on the way and mended: a selection made from the sidebar sheet of an unlinked token's
    base actor was read by the drag and never cleared; a refused Leap was told to "select Quick
    Jump again"; the Leap's window and its two cards spoke of a Finish button; a selected or
    Prepared row left the tab when its cost could no longer be paid.
- **An independent review of the finished change**, by two readers: no high finding, six
  medium and twenty-one low.
  - Medium, all mended:
    - the turn change's stamp was read before it was noted on every client that is not the
      active GM's (Foundry calls `combatTurnChange` there before `updateCombat`), so on a table
      with no GM the window mend was off on a turn's first visit and held a window one
      Opportunity too long on a repeat visit. Such a client now reads the Combat's own stamp,
      which at that moment is the change's;
    - **a lone fighter's next Opportunity never began when a player stepped it with a GM
      connected**, older than this release: the step writes no Combat update, and the
      Opportunity was begun only on the client that stepped, which is not the one that may. The
      raised shield stayed up and a Prepared Maneuver was never made ready, so a Prepared Leap
      could not be jumped at all. The step's own message now begins it on the client
      responsible for the fighter;
    - the ruler read a path already dropped afresh, with the selection used: a Rush's own line
      turned red and read "past one Move" for its glide and on its trail. A dropped path is now
      painted as what it was charged as, and never as a refusal;
    - a creature with no Speed left and no Prone Condition (the final Legs Wound set by hand, or
      Stand's line having taken Prone off) could select a Rush. It is answered as Prone
      everywhere now: nothing is selected, a selection made before is dropped, and the drag is
      a Crawl;
    - two gaps in the self-test: the build's own use of the new census answer was pinned by
      nothing, and one check compared a function with the list it reads.
  - Low, mended: a double click on the HUD's Leap opened two windows and could Prepare twice;
    the window's answer was written after the turn had moved on; an open Token HUD did not
    follow the turn; the ruler disagreed with the drop for a Supine mover in two corners (a
    GM's Unconstrained Movement, and a player's drag that would only have asked); a Prepared
    Leap selected from a base actor's sheet with its own Leap row answered Finish with nothing;
    a Prepared Leap whose row was gone could be settled from Finish with no jump made; a turn
    change with no Combat update behind it (the current Combatant deleted) read a stale stamp;
    the stamps were thrown away 24 at a time; a Prone mover's Crawl was measured in plain feet
    when a Leap was set aside for it; a drag that rounded to its limit was told "carries up to
    18 ft, and this drag is 18 ft"; a row with only a `REMOVE` line silenced the Rush reminder;
    a hand-made record of another kind was read as a Rush; a Prepared Leap's client-side key
    could outlive a failed charge; three setting hints still described the old rule; four
    comments still called Leap a row another act pays for; the ruler read the mover's Effects
    and every fighter's flags several times for each highlighted square.
  - Stated: the five under What it leaves.
- **Live again for the mends**, both tabs reloaded:
  - on the player's client `combatTurnChange` was heard before `updateCombat`, with the
    Combat's stamp already the change's own;
  - Tess the only fighter with actions, a Running Long Jump Prepared from the player's tab (a
    second click while its window stood open opened no second window), End Turn pressed on the
    player's tab: ready, one card, Finish only saying to drag, a drag of 2 ft refused with
    "Abandon the Leap from its card", a drag of 10 ft the jump, the reserve spent and three of
    six actions left;
  - a Rush's trail after the drop: orange, "❷ Rush", and the Leap's trail before it (made on
    the other client) an ordinary colour, never red;
  - a diagonal Rush of 18.4 ft refused as "this drag is 18.4 ft";
  - the Bandit's second token with both Legs Wounds set by hand and no Prone: "has no Speed
    left: the only movement is a Crawl", and a selection made before the Wounds dropped on the
    Crawl's card in the same words;
  - the Supine refusal asked of the ruler's helper: yes at the Opportunity, no with
    Unconstrained Movement on, no for a GM outside it, yes for a player outside it;
  - the Token HUD open on the Bandit's second token: three buttons, and none after the turn
    moved;
  - the Leap's window open on the player's tab while the GM moved the turn on: "The Opportunity
    moved on while you chose: Leap is not selected", and nothing written;
  - the window race reproduced once more, 18 ms after a turn change: the Off-Guard stays;
  - outside an encounter: the Rush row shows its card, nothing is selected, and a drag of 20 ft
    is free.
- **The world left as found**: 450 messages, his Combat with testpc8 active at round 4 and the
  game paused, every token where it was, the Bandit Prone as found, the drive's Combat, its
  second Bandit token and its cards deleted, the pending "Sync content" offer of his 2 December
  build closed and not applied. One fixture is left on purpose: a WORLD Maneuver named Rush
  (flagged `testFixture: "0.43.0"`) that carries the line above, so the Off-Guard can be tried
  there. It stands over the pack's Rush in that world until deleted.

---

## 0.42.0 (2026-12-03): elevation in the distance measure, and Reload on the Maneuvers tab

Built from **Player's Handbook v4.25**, which is not synced by this release: by Mike's word the
handbook sync waits until the module is finalized, so `build_all.mjs --check` reports handbook
drift and nothing else.

Mike asked what decides `foe in reach`, and then about one sentence of the answer. His words:

- **"what is in code for determining whether "foe in reach" is true?"**
- **""Elevation is not read. The gap is measured on the flat." why not?"** Nothing had decided
  it. The measure was built flat, and the handbook never says how tall a space is, so there was
  nothing to build from.
- **"Yes, plan it"**, and by question: the vertical gap runs **"Between the bodies"**, and a
  space is **"Twice its width"** tall.

Through 0.41.0 the gap between two creatures was flat: edge to edge of their spaces, the
diagonal exact, elevation read nowhere. A foe 30 feet overhead was adjacent when its token sat
beside yours. Now every "how far" in the system is three-dimensional. **No kind, tag, word or
hook point is new, and no cell changes.** Nothing is written to any token, so there is no
one-time step. His workbooks in progress (the three actions workbooks, the Ancestries, Callings
and Skills workbooks, the Conditions sheet) were not converted, built, staged or written.

**A second change rides in the same release**, by his choice ("One commit for both"): Reload
on the Maneuvers tab now asks whether ammunition is carried and what the weapon's own Reload
costs. It is the last section of this entry, with rulings 448 to 452. It adds no kind, tag,
word or hook point either: one word, `weapon unloaded`, asks for more than it did.

### What changes at the table

**A space is twice as tall as it is wide** (ruling 442):

| Size | Space | Height |
|---|---|---|
| Tiny | 1 ft | 2 ft |
| Small | 2 ft | 4 ft |
| Medium | 3 ft | 6 ft |
| Large | 5 ft | 10 ft |
| Huge | 10 ft | 20 ft |
| Gargantuan | 15 ft | 30 ft |

**The vertical gap runs between the bodies** (ruling 441): from the top of the lower one to the
feet of the higher one, joined to the flat gap as one straight line. Two Medium creatures:

| Where the foe is | Through 0.41.0 | Now |
|---|---|---|
| Beside you, on a 3 ft crate | 0 ft | 0 ft: the bodies overlap in height |
| Beside you, on a 10 ft wall | 0 ft | 4 ft: your head to its feet |
| Beside you, in a 10 ft pit | 0 ft | 4 ft: its head to your feet |
| 10 ft away, flying 20 ft up | 10 ft | 17 ft: 10 across and 14 up, as one diagonal |
| Flying directly over you, 8 ft up | 0 ft | 2 ft |

Two creatures on one elevation measure exactly as they did.

- **Everything that asks how far follows**:
  - whether a Strike is in reach, and its "out of reach" and "out of range" notes;
  - whether a weapon is read as thrown; the Unwieldy penalty;
  - Support (allies beside the foe);
  - the Intercept offer when a creature moves into a foe's reach. A descent into a reach is an
    entry; a pass 20 feet overhead is not;
  - the targeting arrow's number, and its gold for "in reach";
  - `[VISIBLE foe in reach]`, `adjacent` and `within <feet>` on the Maneuvers tab;
  - `FOR: allies 15`, an aura's effect, and the `ALLIES(...)` and `ENEMIES(...)` counts;
  - Move Together's range warning, and a Close in a Bind: a Step up toward a partner overhead
    ends nearer.
- **The height is the Size's, read each time a gap is measured** (ruling 443). A creature whose
  Size changes is measured at its new height at once.
- **A token's own Z size stands in its place.** Foundry's token window has a Z box beside the
  token's X and Y size. Left at Foundry's default of 1, the Size decides. Changed to anything
  else, that many grid spaces is the height (a long, low serpent: Z 2).
- **The Overview prints the height** beside the space ("3 × 3 ft, 6 ft tall"), and an
  adversary's Size says it on hover.
- **What stays flat** (ruling 446): the drawn reach bands and aura rings, so a creature above a
  band can be inside the drawing and outside the reach; the sight line (Foundry's walls have no
  height, so a flier above a wall is not seen over it); Give Ground's 3 ft push; the Bind's
  chain as it is drawn.

### The rulings

Mike's:

- **441. The gap between two creatures is measured in three dimensions**, the vertical part
  between the bodies.
- **442. A space is twice as tall as it is wide.**

Claude's readings, his to overrule:

- **443. The height is the Size's, read when the gap is measured.** A token's Z size that has
  been changed from 1 is used in its place. A token with no creature behind it is as tall as
  its Z size.
- **444. The two parts join as one straight line**, as a flat diagonal already does. Bodies
  that touch or overlap in height have no vertical gap.
- **445. Every reader of distance follows.** The Intercept reads the path's elevation, and a
  Close is "nearer" between the middles of the two bodies.
- **446. The drawn rings, the sight line and Give Ground's push stay flat.**
- **447. A Prone or Supine creature keeps its height.**

### Why the height is not written to the token

The first design wrote each creature's height into its token's Z size, as the space is kept in
the token's width and height, with a one-time step for the tokens already placed. The second
reader of the plan showed what that costs in Foundry 14:

- A Z size is a movement field. Changing it is a movement of the token: it can be refused by a
  wall, it leaves an undo step on a fighter in a running Combat, and it fires any region
  behavior that waits for a token to move. A silent one-time step should do none of that.
- A token made outside the usual path (imported with a scene, copied from before) would have
  read as one foot tall, with nothing to say so.
- A creature whose Size changed would have kept its old height on every placed token, as its
  placed tokens keep their old width today.

Reading the Size has none of that. One thing the reader raised did not turn out to matter, and
is recorded so it is not raised again: Foundry samples a token's whole volume at each step of a
move, so a taller token is more work. Measured in the test world, a 30 ft move costs 0.2 ms for
a Gargantuan token one space tall and 3.5 ms for one thirty spaces tall.

What reading the Size leaves: Foundry's own regions and templates still see a token as its Z
size, one foot unless it is set. That shows only for a region given an elevation range.

### How it is built

- **`module/config/sizes.mjs`**: `tall` on each row of `SIZES` (not `height`, which is a
  token's Y size), and `bodyHeight(size, { depth, distance })`, the one computation of a
  space's height, beside `naturalReach`. Re-exported from the barrel.
- **`module/canvas/gap.mjs`** (new, pure, importing nothing, so the self-test drives it):
  `footprintOf`, `cellGap` (both moved from `geometry.mjs`), `spanOf`, `verticalGap`, `gapOf`,
  `minGapOnPath`, `centreOf`, `centreGap`. `minGapOnPath` samples each leg of a path a grid
  cell at a time along its run and a foot at a time along its climb, and a point of the path
  may carry its own size, for a move that also resizes the mover.
- **`module/canvas/geometry.mjs`**: `bodyOf(doc, at)`, the one place a token becomes a body
  (its footprint, its elevation, its height); `at` is a movement's waypoint standing in for
  the token's own position, since the document still holds the origin while `preMoveToken`
  runs. A token's Z size is read from its source (`_source.depth`): Foundry animates a change
  of it through every value on the way, and none of those is a height somebody set.
  `gapBetween` and `minGapAlongPath` are wrappers over the pure file, and each waypoint of a
  path is read as a body of its own. `endsNearer` is new. `footprint` and `cellGap` are no longer handed out: **a new reader of distance hands
  `gapBetween` two tokens, or a token and `bodyOf(token, waypoint)`, and never builds a flat
  answer of its own.**
- **`module/documents/movement.mjs`**: the three readers that built their own positions.
  `offerIntercepts` (the origin and every waypoint carry their elevation, and the path is
  sampled along its climb as well as its run), `maneuverNotes` (Move Together's end gap) and
  `settleBindOnMove` (a Close).
- **Every other reader** already handed `gapBetween` two tokens and needed no change: the rule
  engine's `scene.gap`, `nearOf` in `module/helpers/situation.mjs`, the targeting arrow, the
  Strike's reach and range notes, Support, the thrown reading.
- **`module/data/`**: `system.tall` on a character and an adversary, for the sheet.
  `templates/actor/overview.hbs`, `npc-header.hbs`, three strings in `lang/en.json`.
- **`assets/test_rules.mjs`**: seven checks (the table above; every pair of Sizes on one
  elevation against the flat answer, written out again from the 0.41.0 arithmetic so the
  moved functions are not their own baseline; a Z size override, a Z size of 0 and a token
  with no Size; a negative elevation; a grid that is not one foot; a fall past a foe and a
  swoop over one; a path whose points carry their own size; a Tiny creature falling past
  another on a 5 ft grid; a Close; that the pure file imports nothing and that no module
  outside `module/canvas/` measures with the pieces; the review's mends, by their source).

### Mended beside it

- **The Maneuvers tab could be left a step behind by any animated move**, since 0.28.0. While
  Foundry animates a token's movement the token's document reports where the token is on its
  way, not where it was sent, and the tab looked once, 150 ms after the move began. So a row
  could stay listed for a foe that had just left reach until something else stirred the tab.
  Found when a Z size typed into the token window, which Foundry animates as a resize, left
  Strike listed. A look that finds a token still moving now waits for it and looks once more
  (`#lookWhenArrived` in `module/apps/actor-sheet.mjs`). Who is still moving is asked before
  the rows are read, so a token that arrives during the read is not missed, and a sheet
  opened while a token is on its way looks again when it has arrived. The tab also watches a
  token's Z size as well as its elevation, and another creature's Size, since a creature's
  height is its Size's (through 0.41.0 it watched only its own character).

### What it leaves to the table or to Mike

- **Not built**: falling and any damage from it; flying and climbing with their speeds and
  costs; a Prone or Supine creature lying lower than it stands; high ground as a bonus; sight
  over a wall or between scene levels; rings drawn for the elevation they are read at; cover
  by elevation; a spell's area in three dimensions.
- **A drag that changes elevation was already charged**, and still is: Foundry measures it in
  three dimensions and the system charges what Foundry measures.
- **Scene levels are not read.** Two creatures are measured by their elevations, whichever
  level each is on.
- **While a token is still gliding to where it was sent, a distance to it is to where it is on
  screen.** That is Foundry's, and it is not new. A browser tab left in the background gets
  no animation frames, so there a token stays on its way until the tab is looked at again.
- **A creature whose Size changes is measured at its new height at once**, while its placed
  tokens keep the footprint they had. The second half is older than this release.
- **The handbook has no sentence for any of this.** None is proposed now; it is on the list
  for the big sync (`assets/open_decisions.json`).
- **Stated by the review and not changed**:
  - "nearer" in a Close is between the middles of the two bodies, so between bodies of
    different heights on one elevation it is not literally the old flat test. No Close is
    gained or lost unless the middles are more than about 20 ft apart, which does not happen
    in a Bind;
  - nothing in Node can drive a canvas, so the Foundry side (`bodyOf`, `endsNearer`, the wait
    for a moving token) is held by checks of its source and by the live drive;
  - the check that no reader builds a flat gap of its own matches function names. A new
    `Math.hypot` over `x` and `y` written somewhere else would pass it.
- **Not driven live**: a move that also resizes the mover, a grid that is not one foot, scene
  levels, a table with no GM.

### Checked

- `node assets/test_rules.mjs`: 306 checks pass (307 with the Reload change below). `node --check`
  on every module.
  `build_all.mjs --check`: handbook drift alone. The style check: one failure, the em-dash in
  Dwarf Lore B13 of his workbook in progress, with its copies in his own built files.
- **A second reader on the design, before the plan was shown**, against the code and against
  Foundry's own: ten corrections, among them the one that moved the height off the token.
- **Live in the test world**, a GM tab and a player tab, Foundry restarted for the manifest:
  - nothing written at load: every token's and every prototype's Z size still 1, the Combat
    with testpc8 still active at round 4;
  - the Bandit beside Tess at 0, 3 and 6 ft: gap 0, Strike, Feint and Grapple listed on her
    Maneuvers tab. At 10 ft: gap 4, in reach (her Total Reach is 4), still listed. At 11 ft:
    gap 5, all three gone. At 20 ft: gap 14;
  - the targeting arrow: "0 ft" and "4 ft" in gold, "5 ft" and "14 ft" plain;
  - the Strike's note: none at 10 ft; at 11 ft "Out of reach: the target is 5 ft away and
    this weapon reaches 4 ft";
  - the Bandit in a 10 ft pit: gap 4. Its Z size set to 2 by hand: gap 8. To 0: gap 10. Back
    to 1: gap 4;
  - the Maneuvers tab following animated changes of Z size, of elevation and of place, each
    way, after the mend;
  - in an encounter, the Bandit's Move down from 20 ft to 15 ft beside Tess: a Move card and no
    Intercept. From 15 ft to 10 ft: "Bandit Moves from outside Tess's Total Reach (4 ft) to
    inside it";
  - Tess Controlling a Bind with the Bandit on a 4 ft ledge: a Step up 2 ft is "A Close: Tess
    Steps toward Bandit, and the Bind holds"; the Step back down ends the Bind;
  - Close Ranks (`FOR: self+allies 0`): Tess's Guard against a Blow 16 with Wren apart, 17
    with Wren adjacent, 16 with Wren 10 ft overhead, 17 with Wren on a 5 ft ledge;
  - the Overview: "3 × 3 ft, 6 ft tall" on one line; the Bandit's Size on hover; a Small
    creature's numbers 2 × 2 ft, 4 ft tall;
  - as the player: Tess's Maneuvers tab dropped Strike when the GM raised the Bandit to
    11 ft and listed it again when the GM lowered it, and the arrow read "5 ft";
  - the world left as found: 450 messages, the Combat with testpc8 active at round 4, every
    token where it was at elevation 0 and Z size 1, the drive's Combat and its cards deleted,
    the pending "Sync content" offer of his 2 December build closed and not applied.
- **An independent review of the finished change**: no high and no medium finding, nine low.
  - Mended: a sheet opened while a token is on its way; who is moving asked before the read;
    another creature's Size change not watched; a Z size misread while Foundry animates it (a
    Medium token set to Z 4 stood 1.2 ft tall for a quarter of a second); a move that also
    resizes the mover measured at the old size; the climb sampled a grid cell's worth of feet
    at a time, which on a 5 ft grid could step a Tiny creature past another; a flat baseline
    in the self-test that was the new code's own.
  - Looked at and closed: the longest line, "15 × 15 ft, 30 ft tall", takes 126 px of the
    field's 156 and stays on one line.
  - Stated: the three under What it leaves.
- **Live again for the mends**, as the GM:
  - the Bandit in the pit beside Tess, its Z size set to 4 with Foundry animating it: the
    gap read 6 from the first sample, never a value on the way, and Strike left the tab;
  - Tess's sheet opened 147 ms into the Bandit's glide in from 22 ft: drawn without Strike,
    and Strike listed once the token had arrived, 3.7 s later;
  - the Bandit's Size set to Small while in the pit: 4 ft tall, gap 6, Strike gone; back to
    Medium: gap 4, Strike listed;
  - the world left as found again.

### Also in this release: Reload on the Maneuvers tab (rulings 448 to 452)

Mike asked what `[VISIBLE weapon unloaded]` checks. The answer ended that the check ignores
whether you carry ammunition and whether you can pay for the Reload. His words: **"can we code
this in? I have Ammunition in the equipment spreadsheet."** Planned first
(`dazzling-floating-simon.md`), his decisions by question: with no ammunition, **"Leave the tab
only"**; the weapon's own cost, **"Yes"**; and **"One commit for both"**.

Through 0.41.0 Reload was listed whenever a weapon in hand took ammunition and was not full. So
it was listed with an empty quiver. And in an encounter it was never left out for cost, because
the tab read the row's printed cost, the range the book's weapons span, which starts at 0.

**What changes at the table**

- **`weapon unloaded` also asks for ammunition.** A weapon in hand counts when it is not the
  fist, takes ammunition, is not full, and at least one piece of ammunition for its Weapon Group
  is carried (Arrows for Bows, Bolts for Crossbows, Bullets for Slings).
- **Ammunition counts wherever it is carried**: in hand, worn or packed, which is where a
  Reload takes it from. An empty stack is none. A weapon with no Weapon Group is asked for none,
  since nothing is counted for it.
- **With none, Reload leaves the tab.** Under Show every Maneuver it is dimmed and says "Needs:
  a weapon in hand to reload, with ammunition for it".
- **Reload itself is as it was** (ruling 299 stands). Used from the dimmed row it loads the
  weapon and warns, and it still asks "which one?" among every unloaded weapon in hand.
- **In an encounter the tab reads the weapon's own Reload cost.** With a Light Crossbow to load
  and 1 action left, Reload leaves the tab, and the dimmed row says "Costs ❷, 1 action left".
  With two weapons to load, the cheaper one that is fed decides. Outside an encounter, or with
  "Track the six-action round" off, cost is not asked, as for every row.
- **No cell changes.** His Reload cell already reads `[VISIBLE weapon unloaded]`
  `[RESOLVE reload]`, and a row with no block is run by the same word.

**The rulings**

Mike's:

- **448. With no ammunition carried for the unloaded weapon in hand, Reload is left off the
  Maneuvers tab.** Used anyway it loads and warns.
- **449. On the tab, Reload costs what the weapon's Reload costs.** In an encounter it is left
  off when that is more than the actions left.

Claude's readings, his to overrule:

- **450. Ammunition counts wherever it is carried**, an empty stack is none, and a weapon with
  no Weapon Group is asked for none.
- **451. The word `weapon unloaded` carries the ammunition test.** No new word. Any one fed
  weapon makes it true, and the cheapest fed one decides the cost.
- **452. The cost test is the one every row gets**: the whole cost against the actions left.
  A Heavy Crossbow (Reload 3) with 2 actions left is left off, though a Reload of three is
  Prepared.

**How it is built**

- **`module/data/items/weapon-traits.mjs`**: `ammunitionCarried(group, stacks)`, the one count
  of what is carried for a Weapon Group, null for a weapon with none. The Loaded chip's tooltip
  (`#loadedChip` in `module/apps/actor-sheet.mjs`) counts with it too, so the chip and the tab
  cannot disagree.
- **`module/rules/visible.mjs`** (pure): `reloadable(weapon)`, the one test, asked by the word
  and by the cost; `reloadCosts(weapons)`; `costsFor(row, situation)`. Ammunition must not be
  KNOWN to be missing: `ammunition` is true, false, or null where nothing is counted, and a
  caller that hands no such fact reads as it did.
- **`module/helpers/situation.mjs`**: each weapon in hand gains `ammunition` and `reloadCost`;
  the gear read for ammunition is every piece on the character; `maneuverRow` reports
  `weaponCost`, and `statusOf` hands the row's costs through `costsFor` before `maneuverStatus`
  judges the row. `maneuverStatus` itself is unchanged.
- **`module/documents/maneuvers.mjs`**: `weaponCost: true` on the `reload` entry of
  `RESOLVERS`. **A row that pays a cost other than its own says so there, and the tab follows.**
- **`assets/test_rules.mjs`**: one new check and two edited ones.

**What it leaves to the table or to Mike**

- **The Reload row still prints its own cost.** Only the dimmed row's reason names the
  weapon's.
- **Not built**: Reload refusing, or loading only what ammunition there is; a word of its own
  for "ammunition carried"; ammunition for an adversary's attack rows.
- **Stated by the review and not changed**:
  - a weapon with no ammunition carried lends no cost. On the shipped row that never shows,
    since the word has already left the row out. A cell that lists Reload another way
    (`[VISIBLE ranged weapon]`) reads it as payable at the row's cheapest printed cost, where
    the Reload would charge the weapon's;
  - `not weapon unloaded` is now true for an empty weapon with nothing carried. No row writes
    it;
  - the tab is a character's. An adversary's sheet does not ask, and its Reload is a plain row
    with its printed cost;
  - nothing in Node can drive a sheet, so `situationOf` and `statusOf` are held by checks of
    their source and by the live drive.

**Checked**

- `node assets/test_rules.mjs`: 307 checks pass. `node --check` on every module.
  `build_all.mjs --check`: handbook drift alone. The style check: the one failure named above.
  A scratch build of the committed data: the Grammar journal alone moves.
- **Live in the test world as the GM**, with a Shortbow, a Light Crossbow, Arrows and Bolts lent
  to Tess from the Equipment compendium:
  - the bow in hand and empty, Arrows packed: Reload listed. Arrows in hand: listed;
  - Arrows at 0: Reload leaves the tab. Under Show every Maneuver it is dimmed with "Needs: a
    weapon in hand to reload, with ammunition for it". A click loads the bow, the card says "No
    Arrows left for Shortbow. Loaded anyway; whether it stands is the table's call.", and the
    notice comes up;
  - in an encounter, the Light Crossbow empty with Bolts carried: listed with 2 actions left;
    not listed with 1 and with 0, and the dimmed row says "Costs ❷, 1 action left";
  - no Bolts: the reason is the ammunition, and no cost is named;
  - the bow (Reload 1, Arrows carried) beside the crossbow, 1 action left: listed. The Arrows
    at 0: left out for the crossbow's cost;
  - the drive's Combat deleted: listed again;
  - the lent Items, the Combat and the one card removed, and the world left as found (450
    messages, his Combat with testpc8 active at round 4).
- **An independent review of the finished change**: no high and no medium finding, six low.
  - Mended: the header and the typedef of `RESOLVERS` did not name `weaponCost`; a test that
    could not fail (the "never for a cost" case had 6 actions left, and has 1 now); the link
    from a row to `weaponCost` was untested (now asked through `nativeOf`, for the Reload row
    and for a row of another name that declares `[RESOLVE reload]`); `not`, and a reach word in
    front of the word, were thinly tested.
  - Stated: the four under What it leaves.

---

## 0.41.0 (2026-12-03): the Activity words: `TRAVEL SPEED`, `INIT OPTION`, `CHECK` on an Activity, and Scout's line

Built from **Player's Handbook v4.25**, which is not synced by this release: by Mike's word the
handbook sync waits until the module is finalized, so `build_all.mjs --check` reports handbook
drift and nothing else.

Mike wrote `[EFFECT INIT: OPTION endure]` on Hustle and the build asked for a number. His words:

- **"I want make sure when someone is using that exploration activity, it gives them an option to
  roll initiative with Endure. is there a better way to do this?"** There was no way to say it:
  after `EFFECT`, `INIT` is a bonus to Initiative.
- **"Yes, plan it"**, and by question: **ask at the roll** (a short window, the higher total
  first; a roll with no window takes the higher), and **Scout's +1 is his own line, mended**.
- Of Investigate: **"I changed teh text to this: When an encounter begins, you can choose your
  Relevant skill for Initiative, subject to your GM's discretion."** So no Activity's text says
  any longer that a road roll is used again as Initiative.

The system already knew three things about an Activity: its Travel Speed, the check it rolls on
the road, and the Constellation its Initiative is rolled with. It read them from three columns
(Movement Speed, Check, Initiative). His new Exploration Activities tab has none of the three and
says them in the Automation cell. **Two kinds are new, `travel` and `initiative`, the
twenty-ninth and thirtieth, each with no hook.** `CHECK` is read on an Activity's row too, and an
Activity's `[EFFECT INIT: ...]` line is what it gives the party when the encounter begins. His
workbooks in progress (the three actions workbooks, the Ancestries, Callings and Skills
workbooks, the Conditions sheet) were not converted, built, staged or written.

### What to type

**The eight cells, in `data/actions_basic.xlsx`, the Exploration Activities tab:**

```
  Travel           [TRAVEL SPEED full]

  Hustle           [TRAVEL SPEED double]
                   [CHECK Endure]
                   [INIT OPTION Endure]

  Search           [TRAVEL SPEED half]
                   [CHECK Awareness]

  Avoid Notice     [TRAVEL SPEED half]
                   [CHECK Stealth]
                   [INIT OPTION Stealth]

  Scout            [TRAVEL SPEED half]
                   [EFFECT INIT: 1 situation; FOR: allies]

  Defend           [TRAVEL SPEED half]

  Look Harmless    [TRAVEL SPEED half]
                   [INIT OPTION Guile]

  Investigate      [TRAVEL SPEED half]
                   [CHECK relevant]
                   [INIT OPTION relevant]
```

What differs from the cells as you saved them:

- **`[EFFECT INIT: OPTION endure]` becomes `[INIT OPTION Endure]`**, on Hustle, Avoid Notice,
  Look Harmless and Investigate. The red cell says so, with the block to write.
- **The four `CHECK` blocks are new.** They keep the Roll button those rows have on the road
  today. Your Constellation cells are `N/A`, so without the block the row rolls nothing.
- **Avoid Notice has no `TRAVEL SPEED` block** in your cell. `half` is what the last build had.
- **Scout's line**: semicolons where you have commas, and `LIMIT: 1 check` goes. Initiative is
  rolled once, so there is nothing to limit.
- **Look Harmless loses its "Roll Guile" button on the road with the cell above.** The old sheet
  had Guile in its Check column as well as its Initiative column, which the plan missed. Your
  new Effect makes the Guile roll the Initiative roll, so the cell above follows it. To keep the
  button too, add `[CHECK Guile]`.
- **Your speed words sit under the Frequency header** (Full, Double, Half). With the blocks in
  place those cells can be emptied; left as they are, each Activity prints "Frequency: Double".
- **Your two Endeavor cells hold prose** ("Exchange one talent for another", "Flare a
  Constellation"), so they stay red. An Endeavor has no words yet; `N/A` is the mark for now.

### The words

| You write | It means |
|---|---|
| `[TRAVEL SPEED full]` (or `double`, `half`) | the Travel Speed while on this Activity |
| `[INIT OPTION Endure]` | the member may roll Endure for Initiative, in place of their usual Constellation |
| `[INIT OPTION relevant]` | the member may roll the Constellation they picked for this Activity |
| `[CHECK Endure]`, `[CHECK relevant]` | the check the Activity rolls on the road |
| `[EFFECT INIT: 1 situation; FOR: allies]` | when the encounter begins, every other party member there gets it on their Initiative |

- **`INIT OPTION` is a block of its own, not an `EFFECT` line.** `[EFFECT INIT: ...]` stays a
  bonus. It is the split you already have for checks: `[CHECK Athletics vs Evade]` says what is
  rolled, `[EFFECT CHECK: 1 condition]` is a bonus.
- **Each form written the other way is told what to write**: `[EFFECT INIT: OPTION endure]`,
  `[INIT: OPTION Endure]`, `[INIT 1 situation]`, `[EFFECT INIT 1 situation]` and
  `[TRAVEL: SPEED half]`. A component after a comma (`[EFFECT INIT: 1 situation, FOR: allies]`)
  is told the semicolon, with the whole block printed with its semicolons. It is told to write
  that block only when the block reads. Your first draft of Scout's line had a second slip, so
  it is told both: "With semicolons the line is `[EFFECT INIT: 1 situation; FOR: allies; LIMIT:
  1 check]`, which still does not read: LIMIT is written `LIMIT: round` or `LIMIT: encounter`".
- **After `OPTION`**: one Constellation by the name the trees print, most often a Skill or a
  Defense, or `relevant`. A Maneuver, a Lore, the Origin and a group are refused.
- **`CHECK` on an Activity's row** names one Constellation, or `relevant` for the member's own
  pick, with no `vs` and no `or`: the GM applies the roll.
- **On Scout's line**, `FOR: allies` is the other party members, `FOR: self+allies` is everyone
  including the Scout, and no `FOR` is the member alone.
- **All four are read on an Activity's row.** `TRAVEL SPEED` or `INIT OPTION` on a Maneuver's or
  an Endeavor's row stops the build and says so.

### At the table

- **The road tab** says "Initiative: Awareness or Endure" on a member who is Hustling. Say the
  plan prints the same.
- **Begin the encounter** says the same on its card ("Tess (Hustle) rolls Awareness or Endure for
  Initiative, +1 from Scout (Wren)."), and no longer fixes the Constellation.
- **Roll Initiative**, from the character sheet or the party's grid, opens a short window first:
  one button for each Constellation with the total its roll opens on, the higher first. Then the
  usual roll window, and the card names what was rolled. Closing the first window rolls nothing.
  Shift-click skips both and rolls the higher.
- **The tracker's die and Roll All** open no window. They take the higher total and record which
  it was. On a tie, the Activity's.
- **Scout** gives its +1 as before, labelled with the Activity's name. Two Scouts still add.
- **Look Harmless's line on the card** now begins "if Tess rolls Guile for Initiative, compare
  that roll by hand", since Guile is a choice.
- **Investigate's note on the card** reads "may roll the Constellation chosen for Investigate at
  the GM's discretion: the GM's call, before the die."
- **The Item window** says, under As read, that an Activity's `INIT` line is its gift when the
  encounter begins, warns of a line that would give nothing and why, and warns of a `TRAVEL
  SPEED` or `INIT OPTION` block on an action that is no Activity.

### The rules of the words

- **The cell wins.** A row that still has a Movement Speed, Check or Initiative column is read
  from the column where it has no block. Where both speak and differ, the build warns and the
  block is the one read.
- **One of each to a row.** Two `TRAVEL SPEED` blocks, two `INIT OPTION` blocks, two `CHECK`
  blocks, or a `CHECK` with `or` or `vs` on an Activity's row, stop the build.
- **An Activity's `INIT` line reads its value, its type and its `FOR`.** A distance, `FOR:
  enemies`, a `LIMIT`, an `IF`, or any other part on that line stops the build.
- **Any other effect line on an Activity nobody is granted is a warning**: nobody owns such an
  Activity, so nothing reads the line.
- **One Activity counts once on a roll.** Two lines on one Activity that reach the same member
  give the stronger, as a Talent's lines do. Two members' Activities add.
- **A copy of an Activity on a character's sheet adds nothing.** The line acts once, when the
  encounter begins.
- **Nothing here suggests a block you have not written.** A row with no `TRAVEL SPEED` block
  travels at Full Speed and is not reported.

### Rulings

Mike's:

- **429. An Activity says its Travel Speed, its check and its Initiative in the Automation
  cell.**
- **430. The Initiative Constellation is chosen at the roll**, the higher total first; a roll
  with no window takes the higher.
- **431. Scout's +1 is a line on the row**, `[EFFECT INIT: 1 situation; FOR: allies]`.
- **432. Investigate offers the member's Relevant Constellation for Initiative**, as the others
  offer theirs, at the GM's discretion.

Claude's readings, his to overrule:

- **433. The word is a block, `[INIT OPTION <Constellation>]`.** `EFFECT INIT:` stays a bonus.
- **434. Every Activity's Initiative Constellation is an offer**, the Activities already in the
  compendium included. Avoid Notice now offers Stealth where it always rolled it.
- **435. On a tie the Activity's Constellation is taken.**
- **436. An Activity's `CHECK` names one Constellation or `relevant`, with no `vs`.**
- **437. The block wins over the column, and a column is still read where there is no block.**
- **438. An Activity's `INIT` line goes to the party members present when the encounter
  begins**, and one Activity counts once on a roll.
- **439. A Scout row with no line still gives +1, by its name**, so worlds on today's
  compendium lose nothing.
- **440. The GM's "keep the road roll" box is left as it is**: offered when the road roll used
  a Constellation on offer, ticked by default. No Activity's text grants it any longer.

### Worth knowing

- **The keep box is the one thing here that no longer has a sentence behind it** (ruling 440).
  Say if you want it unticked by default, or gone.
- **"GM's discretion" is the table's.** The system offers Investigate's Constellation and refuses
  nothing.
- **The offer is made by Begin the encounter.** A Combat started by hand offers nothing, as
  before.
- **The member is asked on every roll from the sheet or the grid**, a second roll too. What is
  written on the Combatant is only what was last rolled.
- **A cleared Initiative reopens the choice.** Clear Initiative and Reset Initiative on the
  tracker take the recorded Constellation off with the roll.
- **A Combat begun before this release and not yet rolled** keeps the Constellation it was
  given. Press Begin the encounter again and the offer is made.
- **A change after Begin the encounter is not followed.** A member who changes Activity, or a
  fighter added to the tracker by hand, has the offer and the gifts of the last Begin, or none.
  Begin again writes them.
- **A lowered visor now counts on an Initiative rolled with Endure, Evade or Guard.** It never
  did (an older fault, found by the review). With the two totals compared, it had to.
- **The compendium's Activities do not change in this release.** Your workbooks were not built.
  They keep working from what is stored, and the choice at the roll reaches them at once: with
  no rebuild, Hustle offers Endure, Avoid Notice Stealth and Look Harmless Guile.
- **Search no longer names Awareness for Initiative** in the cell above. Nothing changes in
  play: Awareness is the usual Constellation.
- **Three things still run by the row's name**: Defend's raised shield, Look Harmless's
  warnings, and the line that announces the Scout's Step. `RESOLVE` words for Activities are not
  in this release.
- **Two slips in your Effect text**, yours to mend: "Intiative" on Hustle and Avoid Notice, and
  "when an encounter begins" twice on Defend.
- **The built files in the repository were not rebuilt.** They are from your own content run of
  2 December. The build was proven in scratch copies, and only the Grammar journal's source was
  brought across.
- **`build-report.xlsx` in the project root was written again** by the `--check` runs of this
  release, over the one your own build of 2 December left. Your dated copy,
  `build-report.20261202-2246.xlsx`, is untouched.

### How it is built

- **The words** (`module/rules/`): two kinds with no hook, `travel` and `initiative`
  (`kinds/travel.mjs`, `kinds/initiative.mjs`), read on an action's row as `check` and `resolve`
  are. `INIT` is a keyword as well as a tag, as `CHECK` is (`KEYWORD_AND_TAG` in
  `features.mjs`), and is handled at each place that handles `CHECK` as both.
- **One reading of an Activity** (`module/rules/activity.mjs`, pure): `activityPlanOf(rules,
  stored, storedCheck)` answers the Travel Speed, the check, the Constellation offered and the
  gifts to other members. The row's blocks win; a row with none is read from the stored fields,
  so the Activities already in the compendium keep working. The action model derives it
  (`system.activityPlan`); `explorationOf` in `module/helpers/party.mjs`, which every screen
  goes through, returns it in the shape it had (`relevant` stays the stored word `choice`).
- **The choice** (`module/documents/combat.mjs`, `module/helpers/party.mjs`): Begin the encounter
  writes, for every Combatant that has not rolled, what is offered (`initiativeOptions`) and
  clears the fixed Constellation, on every run. The Combatant answers with the higher total
  until one is picked or rolled (`initiativeChoices`, `bestOption`). `rollInitiativeWithCheck`
  asks first whenever more than one is on offer, through a small window
  (`module/apps/initiative-picker.mjs`, modelled on the cost picker), and forwards Shift. The
  character sheet and the party's grid pass no Constellation of their own. `SwCombat.rollInitiative`
  stamps the higher on a member's Combatant before the tracker's die is thrown.
- **Scout's line** (`beginEncounter`): each present member's Activity gifts (`activityGifts`,
  over `giftOf`) replace the test for the row's name, each entry carrying `source:
  "activity:<member uuid>"`. A Scout row with no line still gives its +1.
- **A sheet copy adds nothing** (`collectRules` in `module/rules/engine.mjs`): an `INIT` line
  carried by an Exploration Activity is not filed on the character who owns a copy.
- **The build** (`assets/lib/activity_build.mjs`, new and pure, driven by the self-test):
  `assets/build_foundry.mjs` reads an Activity from its blocks first, then its columns, and
  makes the refusals above. Its refusal of `CHECK` on an Activity's row is gone; the one for an
  Endeavor stays. `assets/parse_rules.mjs` writes the Speed word onto the action's record, so
  the web app and the compendium document keep printing the Speed column.
- **Messages**: each new one has its row in `RULES` in `assets/build_report.py` and a hint in
  `assets/highlight_automation.py`.
- **The grammar document** has the two kinds' sections, their keyword rows, the eight cells in
  section 5, and the message rows.

### Not built

- `RESOLVE` words for the Activities and Endeavors the system runs.
- Look Harmless's results against each enemy's Awareness (Wrong-Footed).
- Hustle's hours and its Fatigued.
- A Threshold on an Activity's check, or a choice of two Constellations for it.
- A choice made ahead of time on the road tab.
- An Activity's line that reaches enemies, reads a distance, or waits on a rank.
- A red cell in the workbook for `TRAVEL SPEED` on a Maneuver's row. The build says it; the
  red-cell tool cannot tell an Activity's row from a Maneuver's.
- The handbook sync.

### Checked

- `node assets/test_rules.mjs`: 299 checks pass. The Activity section covers the two
  kinds, every slip and what each is told to write (each offer is read back), the plan with
  blocks, with stored fields and with both, the gift and its refusals, the higher total and the
  tie, the sheet copy, and the build's reading with its refusals and warnings.
- `node --check` on every module, and `node assets/build_all.mjs --check`: handbook drift alone.
- The style check: one failure, the em-dash in Dwarf Lore B13 of `data/talents_ancestries.xlsx`,
  a workbook in progress (it is echoed in the built files his own content run left).
- **In scratch, never on his workbooks.**
  - The committed data through `build_foundry.mjs --no-compile`, 537 pack source files compared
    as JSON with the repository's: the Grammar journal alone moves.
  - The committed Activities workbook with its three columns taken out. With cells that say what
    the columns said, the eight Activity documents carry the same Travel Speed, check and
    Initiative as before. With the cells above, two things differ: Look Harmless's check and
    Search's Initiative, both noted above.
  - A copy of his Exploration Activities tab. As saved, five cells are red, each told what to
    write. With the cells above pasted in, all eight read, none is red, and the eight documents
    build.
- **Live in the test world, a GM tab and a player tab, Foundry restarted for the 0.41.0
  manifest.** With the compendium's own Activities, built before the words existed: the road tab
  said "Initiative: Awareness or Endure" for a member Hustling; Begin the encounter left the
  Constellation open and gave the others the Scout's +1 by its name. As the player: Roll
  Initiative on the sheet opened the window ("Endure +1", "Awareness +1"); closing it rolled
  nothing; the pick was rolled and named on the card; Shift-click rolled the Activity's on the
  tie with no window; the party grid's cell did the same; the tracker's die and Roll All took
  the higher for the player's own fighters and left the GM's alone. As the GM, with world
  Activities carrying the cells above: the tracker's die took Awareness where it was higher and
  Stealth where that was, and wrote each on the Combatant; Begin the encounter run twice on one
  unstarted Combat left the offer right and doubled nothing; a road roll of Endure was kept as
  Initiative and named; a `2 condition` line gave that; two Scouts added; `FOR: self+allies`
  reached the Scout; two lines on one Scout gave the stronger. A copy of Scout on a character's
  sheet added nothing, where the same line on a Talent gave its +1. The slips showed red in an
  Automation box, each with what to write.
- **An independent review by two readers, before it was called done.** No high-severity
  finding, and no cell that read before reads differently.
  - **The runtime reader**: one medium finding and seven low. Mended: a Scout row whose own line
    could not be read as a gift still gave the +1 by its name, where its Item window said the
    line gave nothing (a row that writes a line now gives what the line gives, or nothing); a
    lowered visor was missing from an Initiative rolled with Endure, Evade or Guard, an older
    fault that would have tipped the choice; clearing a Combatant's Initiative, or Reset
    Initiative, left the last pick fixed (the choice now reopens); the party grid's number,
    while the choice was open, was not the one the window counts; the Begin card printed
    "+0 from ...". Stated and not changed: a sheet copy of an Activity drops its `INIT` lines
    and no other line; a Combat begun before 0.41.0 and not yet rolled keeps its fixed
    Constellation until Begin is pressed again, and a change of Activity after Begin is not
    followed until then; a macro that calls the Combatant's own roll with a formula rolls the
    higher and records nothing.
  - **The grammar and build reader**: eleven low findings, all about what a slip is told.
    Mended: the comma message told his Scout draft to write a block that was refused next (it
    says "write" only of a line that reads now, and otherwise what is left); a comma inside
    parentheses was changed too; rows of the build report and hints of the red-cell tool were
    keyed on a sentence two messages share, and several messages had no row; `initiative: 1
    situation` was told to write a block that does not exist; a Condition's row was told to
    write a block it cannot hold; `[INIT :OPTION Endure]` was sent to the EFFECT form and back,
    and `OPTION` alone was offered a block that does not read; an aura on an Activity's row was
    told about a distance nobody typed, and a trait condition was called a rank; "a Skill, a
    Defense, Melee or Ranged" read as a closed list; `[TRAVEL: SPEED half]` was called a missing
    kind; the grammar document said four rows had a Roll button where five did. Stated and not
    changed: with no list of names to check against (a parse outside the build and the
    client), any word after `OPTION` reads.
  - The self-test, the gates and the live checks were run again after the mends.

## 0.40.1 (2026-12-02): `exposed` and `critically hit` after `VISIBLE`, and Critically Hit as a Condition

Built from **Player's Handbook v4.25**, which is not synced by this release: by Mike's word the
handbook sync waits until the module is finalized, so `build_all.mjs --check` reports handbook
drift and nothing else.

Mike wrote `[VISIBLE bind or exposed]` on Recenter and the build refused it. His words:

- **"Exposed *is* a condition."** It is: four statuses on the token, one for each Zone. The
  grammar had left them out of what a cell may name.
- **"yes to exposed, but change 'critical hit' to 'critically hit'; I have just made a condition
  called "critically hit"."** Recenter also ends Critical Hit effects, so the cell needs a second
  word, and he named it.
- **"I just set the "takes" to Zone in the conditions.xlsx file."** So Critically Hit works the
  way Exposed does: one status for each Zone.

**No kind, tag or hook point is new.** Two words are read after `VISIBLE`, and the system has four
new statuses. His workbooks in progress (the three actions workbooks, the Ancestries, Callings and
Skills workbooks, the Conditions sheet) were not converted, built, staged or written.

### What to type

**1. Recenter's cell, in `data/actions_basic.xlsx`:**

```
  Recenter         [VISIBLE bind or exposed or critically hit]
                   [RESOLVE recenter]
```

The first half is what you already wrote, with the second word added. This replaces the 0.40.0
entry's advice to take the block off Recenter.

**2. Nothing for your Critically Hit row.** It reads as you wrote it: `Critically Hit`, Takes
`Zone`, System `Yes`, Automation `N/A`. Through 0.40.0 that row would have stopped the Conditions
build ("marked System, and the system knows no Condition of that name").

### The two words

| You write | True when |
|---|---|
| `exposed` | any of your Zones is Exposed |
| `exposed legs` (head, torso, arms, legs) | that Zone is Exposed |
| `critically hit` | any of your Zones carries a Critical Hit effect |
| `critically hit arms` | that Zone does |
| `foe in reach with exposed` | a foe that near has an Exposed Zone (any nearness word; a Zone may follow) |

- Both read after `not`. `not exposed` is "no Zone is Exposed"; `not exposed legs` is "the Legs
  are not".
- `exposed-legs`, `exposedLegs` and `Exposed: Legs`, as the token's status prints it, read as
  `exposed legs`. The word is read by its words, so a slip is still an error: `ex posed` and
  `critic ally hit` are refused, and `exposed flank` is told to name a Zone.
- **They read the Zone itself, never the status.** The status follows the Zone from every door,
  so the two do not part; if one ever strays, the Zone is what counts.
- **Only `VISIBLE` reads them.** `EFFECT(exposed)`, `EFFECT(critically hit)`, `[EFFECT APPLY:
  critically hit]`, `REMOVE`, `[EFFECT IMMUNE: critically hit]` and `[VISIBLE effect exposed]` are
  refused, each told what to write. Through 0.40.0 `critically hit` after `APPLY` or inside
  `EFFECT(...)` quietly made a named Effect that nothing would ever put on. (`IMMUNE: exposed`
  alone still reads: it is the older word for an Expose that does not land.)
- A name that only begins with one of the words is still a named Effect: `effect Exposed Nerve`,
  `effect Critically Hit Hard`.
- The Item window says `listed while: in a Bind or an Exposed Zone or a Critically Hit Zone`, and
  the Maneuvers tab, with every Maneuver shown, dims the row with `Needs:` and the same words.

### Critically Hit, the Condition

- **Four statuses**: Critically Hit: Head, Torso, Arms, Legs. Each mirrors the mark the system has
  kept on that Zone since 0.26.0.
- **A Critical Hit that deals damage puts it on**, on the Zone struck. The applied card's line
  begins "Critically Hit:" and gives the Zone's effect. The effects are unchanged: Arms -2 to
  attack rolls, Legs half Speed, Head no Reactions, Torso Off-Guard.
- **Recenter takes it off**, and its card says "No longer Critically Hit:" and the Zones. So does
  the burst beside the Zone on either sheet.
- **By hand on the token it works like Exposed**: switching "Critically Hit: Arms" on sets the
  Arms' effect, and switching it off ends it. A player's change, by the token or by the burst, is
  an Adjusted line in chat.
- **The switch on a sheet's Effects tab is one more door, for both families.** Switching
  "Critically Hit: Arms" or "Exposed: Legs" off there ends the Zone's state and takes the status
  away. Through 0.40.0 that switch left a switched-off row on the sheet and the Zone open, for
  Exposed since 0.5.1: no icon on the token, and the Zone still Exposed.
- **It shows where a Condition shows**: on the token, in the token's status palette, on the
  Effects tab and on the hover card. Its tooltip is your row's text and then that Zone's own
  effect.
- **A world that already had a marked Zone** gets the status once, at its first load on 0.40.1.

### Your Conditions sheet

- **One row describes all four statuses**, as the one Exposed row does. It holds their text and
  their icon.
- **A sheet without the row still builds**, with one warning. The copy in the repository has no
  such row yet.
- **The row carries no automation lines.** Its Automation cell is not read at all: anything but
  `N/A` or a blank stops the build, since what a Critical Hit does to each Zone is the system's
  own. An Includes on it, or a Takes other than Zone (a blank among them), is a warning, and the
  tables print the row as taking a Zone whatever the cell says.
- **A new Condition may not be named** Exposed or Critically Hit, or begin with either.

### Rulings

Mike's:

- **420. `exposed` reads after `VISIBLE`.**
- **421. Critically Hit is a Condition, and it takes a Zone.**
- **422. Its word is `critically hit`.**

Claude's readings, his to overrule:

- **423. The four statuses mirror the Zone's mark, and the Zone is the truth.** The words read
  the Zone.
- **424. One row describes all four.** A sheet without it builds with a warning.
- **425. By hand, a status on the token sets or ends that Zone's effect**, as Exposed does. So
  does its switch on a sheet's Effects tab, for Exposed too (added by the review, below).
- **426. A Torso Critical Hit whose Off-Guard is prevented leaves no mark and no status.** Kept
  from 0.26.0; the applied card no longer prints the effect that was prevented.
- **427. `exposed` counts a Zone Exposed by a Posture.** A Recenter does not close that one, so
  Recenter can be listed with nothing to do for it. `VISIBLE` errs toward listing.
- **428. The two names are read after `VISIBLE` alone.**

### Worth knowing

- **Nothing new ends a Critical Hit effect.** As before, only a Recenter or the burst does. It
  outlasts the encounter and a night's rest. The status now shows that on the token.
- **Your row's text reaches Foundry when your whole Conditions sheet builds.** It does not build
  yet, for the other words in it. Until then the status has the system's own name, and the Zone's
  effect line as its tooltip.
- **All four statuses use one icon**, a lightning bolt. The four body icons are Exposed's.
- **A GM's toggle by hand is not said in chat**, as for any Condition the GM toggles. A player's
  is.
- **The built files in the repository were not rebuilt.** They are from your own content runs of
  that evening. The build was proven in a scratch copy of the committed data, and only the Grammar
  journal's source was brought across.
- **One older message is reworded.** `[MANEUVER ...]` naming no Maneuver said it "names a row of
  data/actions_maneuvers.xlsx", a workbook that no longer exists. It now says "a sheet of actions
  (a data/actions_*.xlsx workbook)".
- **A hand-made effect named exactly "Critically Hit", or that and a Zone, is no named Effect
  now.** It is the Zone's state, which only `VISIBLE` reads. Any other name is as it was.
- **A block of the grammar document was missing from the working copy and was put back.** Section
  5's "What each Maneuver needs, and which the system runs" (the fourteen Maneuver rows' cells)
  is in the 0.40.0 commit and was gone from the file on disk, removed by no tool of this session.
  It is restored from the commit, with Recenter's cell as above. If you took it out on purpose,
  say so and it goes again.
- **The test world keeps one fixture**, a world Maneuver named Recenter carrying the cell above
  (flagged `testFixture: "0.40.1"`). It stands over the pack's Recenter in that world until it is
  deleted, and should be deleted once the shipped row carries the cell.

### Also in this release: the build no longer suggests automation

Mike, the same day, of 17 rows of his build report ("Effect says 'within 10 feet' but no ring is
set: write '[AURA 10 all]' ..."): **"No need for you to look for places where an effect CAN be
automated... it just clutters up the build report."** It is a standing rule now: the build says
what is wrong with what is written, never what could be written.

- The converter no longer reads an Effect's prose for a distance and asks for a ring (`aura_for`
  in `assets/xlsx_to_trees.py`). A filled Aura cell that disagrees with the Effect still warns:
  those are two things he wrote that differ.
- The report's row for that message is gone from `RULES` in `assets/build_report.py`.
- No step may scan Effect, Description or Requirements prose for something a cell could automate
  and report it. An empty Automation cell is not a finding.

### How it is built

- **The registry** (`module/config/conditions.mjs`): four built-ins, `criticallyHitHead` to
  `criticallyHitLegs`, each with a new field `criticalZone`. `zone` keeps meaning Exposed alone,
  since `setExposed` and a dozen readers use it that way. A derived `mirror` flag means either
  family, for the places that mean that (the word index, the prevent rules, the Conditions set,
  the list of built-ins that need a row). `CRITICAL_CONDITIONS` (Zone to status id) sits beside
  `ZONE_CONDITIONS`, and `mirrorFamilyOf(name)` says which family a name begins with. One
  "Critically Hit" row fills the four, as the Exposed row does; with no row the answer of
  `registerConditions` lists the family under `optional`, apart from `missing`.
- **The words** (`module/rules/visible.mjs`): `readZoneState` reads `{ test: "exposed", zone? }`
  and `{ test: "criticallyHit", zone? }`; `readWith` reads them after `with` as `{ mirror, zone?
  }`; `refuseZoneAsEffect` tells `effect exposed` to drop the word; `termWords` has their English;
  `bare` answers from the Zones handed over, and null when none were.
- **The situation** (`module/helpers/situation.mjs`): `zonesMarked(actor, mark)` reads
  `system.zones`; `situationOf` hands the tab `exposed` and `critical` for the character and for
  each creature near it.
- **The names** (`module/rules/effect-list.mjs`): `readEffectName` refuses a Critically Hit Zone
  as it refuses an Exposed one, so `APPLY`, `REMOVE`, `IMMUNE` and `EFFECT(...)` all refuse both.
- **The mirror** (`module/documents/actor/position.mjs`, `starwrought.mjs`), copied from Exposed:
  `setCriticalEffect` writes the Zone and then the status; the hook that carried a token toggle
  of an Exposed status to its Zone now carries either family; the hook that carried a direct
  write of a Zone to its status does the same; `recenter()` takes the statuses off itself. Each
  side checks before it writes, so nothing loops.
- **The Torso**: when the Off-Guard is prevented the Zone is not marked, the status is put back
  to what the Zone says, and `SwDamage.apply` prints the effect only when the Zone took it. A
  Torso that is already marked asks for no second Off-Guard.
- **One reading of the words as written**: `zoneStateOf(written)` in
  `module/config/conditions.mjs` answers `{ family, zone, extra }` by the WORDS typed. The
  `VISIBLE` reader, the name reader and `IMMUNE` all ask it, so the three cannot disagree about
  what is a Zone's state and what is only a name that begins like one.
- **The one-time step** (`migrateWorld`): an actor or an unlinked token with a marked Zone gets
  the status. The step's gate names the new version.
- **Showing it** (`module/helpers/effects.mjs`, `module/canvas/glance.mjs`): `conditionZoneLine`
  is that Zone's own effect, added to the tooltip and the hover card.
- **The build** (`assets/lib/conditions_build.mjs`): `FAMILY_ROWS` and `familyRowOf` handle both
  rows that describe four statuses; the missing-row warning; lines on such a row an error. Each
  new message has its row in `RULES` in `assets/build_report.py`.
- **The grammar document** has the two words in the `visible` table, the refusals in the
  messages table, and section 11's account of the two rows.

### Not built

- `exposed` or `critically hit` after `EFFECT(...)`, so a bonus line cannot yet ask whether a foe
  has an Exposed Zone.
- A Maneuver that applies Critically Hit, or a "special effect ... depending on what hit you"
  beyond the four Zone effects.
- Anything else in the Conditions sheet as saved: the `Enabled?` column, the Grabbing row, and
  the words the grammar does not read yet.
- A word for a Zone's Wounds, or for which Zone a Posture or a Control opened.
- The handbook sync.

### Checked

- `node assets/test_rules.mjs`: 290 checks pass. The check for the two words covers each Zone,
  `not`, `with`, the three answers, the slips that are refused, the names that are still names,
  and `IMMUNE`; the Conditions checks cover the row with and without, its Takes, its cell, and
  the names a new Condition may not take.
- `node --check` on every module, and `node assets/build_all.mjs --check`: handbook drift alone.
- The style check: one failure, the em-dash in Dwarf Lore B13 of `data/talents_ancestries.xlsx`,
  a workbook in progress (it is echoed in the built files his own content runs left).
- **In scratch, never on his workbooks.** The committed data through `build_foundry.mjs
  --no-compile`, 538 pack source files compared with the repository's: the Grammar journal and
  the index alone differ. The committed Conditions sheet through the Conditions build: one
  warning, 26 records, `assets/conditions.json` and the roster unmoved. That sheet with his row
  added: no warning, 27 records, the row's text, "Critically Hit [Zone]" in the tables. A copy
  of his sheet as saved: it stops for its other words, and no line of the output names
  Critically Hit.
- **Live in the test world, a GM tab and a player tab, Foundry restarted for the 0.40.1
  manifest.** The one-time step gave a status to a linked actor and to an unlinked token whose
  Zones were already marked. A real Critical Hit's damage put "Critically Hit: Arms" on the
  token, and the applied card said "Critically Hit:" and the effect; the hover card and the
  Effects tab's tooltip gave the Zone's line; Recenter took the statuses off and its card said
  "No longer Critically Hit: Arms, Legs." The sheet's burst and the token's status each moved the
  other, for a character and an adversary, as the GM and as the player, with one Adjusted card
  for each change of the player's. The Torso: Off-Guard went on and off with it; with a Talent
  that prevents Off-Guard, a token toggle was put back off and a Critical Hit's damage left no
  mark, no status and no line on the card, with one "Prevented" card each. A world Recenter with
  the cell was listed with a Bind, with an Exposed Zone, with a Critical Hit effect, and not
  otherwise; with every Maneuver shown it was dimmed with "Needs: in a Bind or an Exposed Zone or
  a Critically Hit Zone". `foe in reach with exposed` and `with critically hit arms` listed a row
  only beside a foe in that state. `[EFFECT APPLY: critically hit]` in an Automation box showed
  red with its message, as did `REMOVE`, `EFFECT(critically hit)`, `effect critically hit` and
  `critically hit flank`.
- **An independent review by two readers**, one of the system's code and one of the grammar, the
  registry and the build. No high-severity finding; no wrong stored rule, no wrong answer of the
  three, no loop and no double write between a status and its Zone. What they found, and what was
  done:
  - `IMMUNE: exposed` reads, as Expose, where the document said it was refused; and `IMMUNE:
    critically hit` was told only "is not a Condition or Expose". The document is corrected and
    the message says what reads the word.
  - The error for a line on the Critically Hit row was filed where the report drops it, so in the
    Conditions build and the content loop the message that stopped the build was on no sheet.
    The same held for the Exposed row since 0.33.0. Both are filed as errors of the data now.
  - The grammar document's block of Maneuver cells was missing (Worth knowing, above). Restored.
  - The Effects tab's switch did not move the Zone. It does now, for both families.
  - A second Torso Critical Hit on a Torso already marked, its Off-Guard taken off by hand and a
    preventer present, spent the preventer and said "Prevented" while the Zone stayed marked. It
    asks for no Off-Guard now.
  - Recenter took off only the statuses of Zones that were marked. It takes off any that is on.
  - Letters squeezed together took `ex posed` and `critic ally hit` for the words. They are read
    by their words now.
  - `effect Exposed Nerve` was told to drop the word `effect`, and then to name a Zone. A name
    that only begins with one of the words is a name.
  - The row's Takes cell was printed in the tables though the warning said it changed nothing;
    a `-N` line on the row was told to put N in Takes; "Critically Hit Arms" marked System and a
    row named "Critical Hit" taking a Zone were told nothing useful; `with not exposed` was not
    told where `not` goes. All mended, and the two rows of the document's messages table that
    printed only the Exposed wording have both.
  - One assertion of the self-test could not fail, and nothing tested `IMMUNE` with either name
    or the row's printed name. Mended and added.
  The three system-side mends were then driven live (the switch as the player, for both
  families, one Adjusted card each; a strayed status taken off by Recenter; the second Torso
  Critical Hit with no "Prevented" card), and the gates and the scratch builds were run again.
- **Not driven live**: a table with no GM; a Critical Hit through the whole attack flow (the
  damage card's Apply was pressed on a card made for the purpose); the row's own text, which
  reaches Foundry only when the Conditions sheet builds.
- **The test world** was left as found: 450 messages, the one more being a "Content synced" card
  (the Grammar journal), his Combat with testpc8 the active one at round 4, the tokens where they
  were, the Bandit Prone as found, and the one fixture above.

### Stated by the review and not changed

- An actor imported from a compendium with a Zone already marked gets no status until its burst
  is pressed or it Recenters: the one-time step walks the world's actors and the scenes' tokens.
- An Off-Guard of the GM's own that is switched off is switched on and taken for the Critical
  Hit's by a Torso Critical Hit, so a Recenter then removes it. Older than this release.
- A row named "Critic Ally Hit" is taken for the Critically Hit row: the registry reads a
  Condition's name with its spaces out, as it reads every name.
- A token toggle of "Critically Hit: Torso" that is prevented still uses the preventer up and
  posts its "Prevented" card, as a prevented Off-Guard does.

## 0.40.0 (2026-12-02): no `_Tree Index`, the `RESOLVE` word, and `VISIBLE` in place of the old keyword

Built from **Player's Handbook v4.25**, which is not synced by this release (see Worth knowing).
Three things Mike asked for:

- **"for native functions like Strike and Cast, I think I should have a RESOLVE grammar ... That
  way it is explicit when an action uses a built-in/native automation."**
- **"remove the _Tree Index requirement ... Maintaining _Tree Index is an unnecessary
  recordkeeping task."**
- **"I also want to change teh REQUIRES automation grammar with VISIBLE... since that is what it
  really is doing, anyway."**

His decisions, by question:

- `RESOLVE` is for "anything that has complex code that will not otherwise be fully specified in
  the Automation column". Exploration Activities are left for now.
- The general Posture rule gets a word, `[RESOLVE posture]`.
- "REQUIRES is not only refused, but removed altogether from the code, so in the future it may be
  used for a different purpose. VISIBLE is required right away." The words after it are left
  alone.
- The four older talent workbooks: their index facts are moved into the sheets once, and the
  eleven Reaction cells are written in the same pass. The 21 one-line blurbs are dropped.
- Armored Fighting's Key Attribute is Might.
- The roster's old block of 40 Maneuver rows is deleted: the sheets are the only source.

**One kind is new, `resolve`, the twenty-eighth, with no hook. One kind is renamed, to
`visible`.** His workbooks in progress (the three actions workbooks, the Ancestries, Callings and
Skills workbooks, the Conditions sheet) were not converted, built, staged or written.

### What to type

**1. In each of your three actions workbooks, Find `[REQUIRES` and Replace with `[VISIBLE`.**
They hold 62 such blocks on 42 rows (34 in `actions_basic`, 3 in `actions_origin`, 25 in
`actions_skill`), and each shows red until it is replaced. Nothing else about the block changes.

**2. On the rows the system runs, add the `RESOLVE` block.** Four cells are also reworded into
words that read today (marked):

```
  Strike           your four blocks as VISIBLE, then
                   [RESOLVE strike]

  Cast             your three blocks as VISIBLE, then
                   [RESOLVE cast]

  Close            [VISIBLE bind, controlling]
                   [RESOLVE close]

  Gain Control     [VISIBLE bind]                      (reworded: "bind, not controlling" does not read)
                   [VISIBLE not controlling]
                   [RESOLVE gain control]

  Reload           [VISIBLE weapon unloaded]           (reworded: "ranged weapon not loaded" does not read)
                   [RESOLVE reload]

  Raise a Shield   [VISIBLE shield]                    (reworded: "shield not raised" does not read)
                   [VISIBLE not shield raised]
                   [RESOLVE raise a shield]

  Recenter         [RESOLVE recenter]                  (no VISIBLE block: no word reads an Exposed
                                                       Zone yet, so the row is always listed)

  Pass             [RESOLVE pass]                      (in place of N/A)

  Move, Step, Rush, Crawl, Squeeze
                   your blocks as VISIBLE, then [RESOLVE move], [RESOLVE step], and so on

  Leap             [RESOLVE leap]
```

**3. Nothing for the Reaction Talents.** These eleven cells were written for you, in
`data/talents_defenses.xlsx` (the Evade and Guard sheets) and `data/talents_martial.xlsx` (the
Melee sheet):

```
  Evade Training (Root)       [RESOLVE give ground]
  Sidestep                    [RESOLVE sidestep]
  Slip the Line               [RESOLVE slip the line]
  Drop Flat                   [RESOLVE drop flat]
  Guard Training (Root)       [RESOLVE set your feet]
  Parry                       [RESOLVE parry]
  Riposte                     [RESOLVE riposte]
  Kneel Behind the Shield     [RESOLVE kneel behind the shield]
  Deflecting Palms            [RESOLVE deflecting palms]
  Catch the Blade             [RESOLVE posture]
  Melee Training (Root)       [RESOLVE intercept]
```

Catch the Blade is the one Talent the general Posture rule picks up today, so it takes the word
you approved. **Cover the Angle gets no cell and no word**: the system has a table row for it and
no code that offers it, so a block there would claim automation that does not exist. (When you
were asked, it was counted among the eleven.)

**4. Delete the `_Tree Index` tab of a workbook whenever you like.** It is no longer read.

### Part 1: no `_Tree Index`

- **No workbook needs an index, and none is read.** A tab is what its header row says it is: a
  `Talent` column makes it a Constellation, an `Action Name` column makes it a sheet of actions,
  `<Name> Lore` is that Constellation's Lore, and `About` is ignored.
- **A Constellation's name is its tab's name, and the order is the order of the tabs.** The index's
  order decided before, so Cultures and Skills follow their tabs at the next content build.
- **Its Category comes from the workbook's name**: ancestries, cultures, callings, skills,
  defenses, combat_styles, magic, martial. Any other name stops the build and lists them.
- **Its Key Attribute is its Root row's Attribute.**
- **A group names its parent in a `Parent` column**, filled on its Root row: Melee for Dueling,
  Elementalism for Flamecraft.
- **An Ancestry's Root must carry `[VIGOR n]`.** With the index's Vigor column unread, a Root
  without it would ship Vigor 0 in silence, so the build stops.
- **Actions.** Each row's own `Action Type` types it. That column was never read, because
  `Action Name` and `Action Type` both begin with "Action"; that is mended. A row's group is its
  Category cell, else its tab.
- **The three new actions workbooks are read**, and the red-cell tool reads them too. It passed
  them by before, so a mistyped cell there was not being marked.
- **A Constellation never leaves the build in silence.** Its tab is now the only thing that says
  it exists. A row typed above the header row, or a `Talent` header renamed on a sheet that
  still has its `Tier` column, stops the build and names the tab. Every Constellation of the last
  build that no tab is read as now is named in a warning, as the actions are. A tab you delete or
  rename on purpose is named there once.
- **A Lore tab is known by its name before its first row**, since a Lore sheet has no header: a
  first label of "Talents" or "Activity" is still Lore.
- **A hidden tab is read like any other.** To park a Constellation, set `Enabled?` on its Root.
- **A workbook named `talents_...` or `actions_...` is never the equipment or the Conditions
  workbook**, whatever its tabs are called. A copy left in `data/` ("talents_skills - Copy.xlsx")
  stops the build, and the message says it reads like a copy.

**The one-time write.** `assets/migrate_tree_index.py` was run once on the four workbooks nobody
was editing (`talents_combat_styles`, `talents_defenses`, `talents_magic`, `talents_martial`),
with the originals copied to `backup/pre-0.40.0/` first. It wrote the Key Attribute onto each
Root row, left Armored Fighting's Root as Might and filled its three blank cells with Presence so
every Talent keeps the Attribute it had, added a `Parent` column on the group Roots, added an
`Automation` column to the Evade, Guard and Melee sheets with the eleven cells above, and removed
the `_Tree Index` tab.

**What went.**

- **The 21 blurbs and the Flare Trigger lines.** The trigger line was the same sentence on every
  row, and the app prints the universal rule itself. The web app's Magic table loses its "About"
  column with them.
- **"Murovian"**, an index row with no sheet.
- **`assets/index_sheets.py`**, the index findings in the build report, and
  `assets/make_maneuvers_xlsx.py`, whose only input was the roster block.
- **The roster's `actions` block**: 40 rows from PHB v4.10. A copy is in `backup/pre-0.40.0/`.
- **The carry-over rule** ("an action of a workbook missing from data/ is kept from the last
  build"). It was written for a workbook that was never committed, and today it would bring back
  rows you removed when you restructured. The converter now says which actions of the last build
  are on no sheet any more.

**What stays exactly as it was.** Three things the roster block was quietly doing are kept by
fixed lists: nine Maneuvers (Strike, Grapple, Shove, Trip, Reposition, Sneak, Demoralize, Recall
Knowledge, Disarm) keep the compendium id they took from the old roster row, so a copy already on
a character keeps working; Parry and Intercept stay out of the Maneuvers (they are Talents); and
the Rules Reference journal's Recenter, Gain Control and Close rows are read from the sheets.

### Part 2: `RESOLVE`

One block, on the row the system runs: `[RESOLVE <word>]`.

- **One block to a row, one word from a fixed list.** Sixteen words on a Maneuver's row (strike,
  cast, move, step, crawl, rush, leap, squeeze, close, recenter, pass, gain control, reload, raise
  a shield, lower the visor, raise the visor) and eleven on the row of a Talent that gives a
  Reaction (give ground, set your feet, sidestep, slip the line, drop flat, parry, riposte, kneel
  behind the shield, deflecting palms, intercept, posture). A word the system does not know is
  refused and names the nearest one. Two blocks on one row stop the build.
- **Maneuver words are read on a Maneuver's row, Reaction words on a Talent's row.** Each is
  refused on the other, on a Condition's row, and on an Activity or an Endeavor for now.
- **`posture` is the general rule**: a free answer worth +2 on the Defense whose Constellation the
  Talent is filed under (Evade or Guard), with a Zone of your choice Exposed.
- **The block wins over the name.** A row called "Attack" with `[RESOLVE strike]` Strikes.
- **A Talent keeps the Reaction's own name on screen.** A Talent you rename "Turn Aside" with
  `[RESOLVE parry]` is offered as "Parry" in the Combat window.
- **A row with no `VISIBLE` block of its own keeps the system's** (Pass: in an encounter).
- **A spell needs no `RESOLVE`.** Its spell columns declare it.

**What changes at the table: nothing on the day.** The shipped content was built from the older
sheets, which have no `RESOLVE` blocks, and it cannot be rebuilt while your workbooks are in
progress. So **a row with no block is still run by its name**, as before. The row's own window
says so under its As read list ("The system's own code runs this as Strike, because of its name.
Write [RESOLVE strike] in the box above ..."), and the build lists every such row. Ending that
fallback waits for your word, once your sheets carry the blocks and a content build has shipped
them.

### Part 3: `VISIBLE`

- **You write `[VISIBLE foe in reach]`.** Every word after the keyword is the same, and so is what
  it does: the row is listed on the Maneuvers tab only while the block holds, Show every Maneuver
  lists it dimmed with the reason, and nothing is ever refused.
- **`REQUIRES` left the code altogether.** The kind, its files, its messages and its tests are
  renamed, and nothing reads the old word, not even to say what replaced it: a cell that still
  says `[REQUIRES ...]` is told what any unknown keyword is told. One line of the self-test writes
  it, to prove that.
- **No shipped content is affected**: no built row carries such a block.
- **The `Requires` column on the talent sheets is something else** (which Talent a Talent needs)
  and stays.
- **The aura's old `visible` word**, refused since 0.18.0, left the grammar's list of old
  operators, so `VISIBLE` means one thing.
- **In the Item window** the As read line now says `listed while: Prone or Supine` where it said
  `needs:`. The tab's own reason, "Needs: Prone or Supine", is unchanged.

### Rulings

Mike's:

- **403. No workbook needs a `_Tree Index`, and none is read.**
- **404. The four older workbooks' facts move into their sheets once; their blurbs and Flare
  Trigger lines are dropped.**
- **405. Armored Fighting's Key Attribute is Might.**
- **406. The roster's old `actions` block is deleted; the sheets are the only source for a
  Maneuver.**
- **407. `[RESOLVE <word>]` says a row is run by the system's own code.** It is for anything with
  complex code that the Automation column does not otherwise fully say. Exploration Activities are
  left for now.
- **408. The general Posture rule has a word, `posture`.**
- **409. `REQUIRES` is `VISIBLE`, at once.** The old word is removed from the code altogether, so
  it can mean something else later. The words after it are unchanged.

Claude's readings, his to overrule:

- **410. A tab is what its header says.** A Constellation is named for its tab and listed in the
  order of the tabs.
- **411. A Constellation's Category comes from its workbook's name.** This reverses, for this one
  fact, ruling 303's "the names decide nothing".
- **412. A Constellation's Key Attribute is its Root row's.** On a sheet still headed `Feeds`, a
  blank cell takes the Root's.
- **413. A group names its parent in a `Parent` column on its Root row.**
- **414. The carry-over rule is retired.** An action ships only from a workbook now in data/.
- **415. Ids and retirements the roster block gave are kept by fixed lists.**
- **416. The block wins over the name, and a row with no block is still run by its name** until
  the blocks have shipped and Mike says to end it.
- **417. One Basic row to a word.** Two is a warning; the first stands.
- **418. Cover the Angle has no word until it has code. A spell needs none.**
- **419. A Posture by the general rule stands on the Defense its Talent is filed under.**

### Worth knowing

- **Your handbook has moved since it was last recorded, and this release does not sync it.** The
  saved v4.25 differs from the recorded one in about 97 lines outside the contents page:
  "Deliberate Strike" is "Focused Strike" throughout, the Recovery results no longer say "with 1
  Vigor" or that Dying means unconscious, an Exposed Zone's Protection counts as 0 "against all
  attacks", and the Conditions table is replaced by a placeholder. That is a sync of its own.
  Until it is done `build_all.mjs --check` reports handbook drift, and nothing else.
- **Your Conditions sheet is in progress, so it was left out.** It has a new `Enabled?` column, a
  new Grabbing row, and cells in words the grammar does not read yet (`CANNOT: move`, `ACTIONS:
  lose N`, `DROP: held`, `MUST: escape`, `SPEED -N`, `IFT: X`). The Conditions build writes
  nothing until the whole sheet reads, so **Frightened's new line is not live yet**.
- **Your Activities cells are in words of your own too** (`[TRAVEL SPEED half]`, `[INIT OPTION
  Stealth]`), and the Movement Speed, Check and Initiative columns are gone from that tab. Nothing
  changes at the table, since that workbook has not been built.
- **What moved in the built files.** Nothing was rebuilt from a workbook in progress. The web app
  and the compendium docx were rebuilt from the content of the last build: they lose the old
  roster's Maneuver tables (the sheets' tables stay) and the Magic table's "About" column, and
  their Reaction table now lists Parry and Intercept, which an old index row had been hiding. In
  the pack sources: six empty folders leave the Maneuvers compendium (Sync content takes them out
  of a world); the Rules Reference journal's Recenter, Gain Control and Close rows now quote your
  sheets (Recenter's loses "(except one Exposed by a Posture)", and Gain Control's says Failure
  and Critical Failure where it said Graze and Miss); the Recenter Macro finds its row by the
  word; and the Grammar journal is the new document. No Talent's or Maneuver's own document moved:
  the new tab order, the dropped blurbs and the Reaction cells reach Foundry at your next content
  build.
- **Four workbooks still have an index tab** (`talents_ancestries`, `talents_callings`,
  `talents_cultures`, `talents_skills`). It is ignored, in silence.
- **The constellation plates are drawn again once**, at your next content build: a plate is
  redrawn when its Constellation's record changes, and the records lost the Flare Trigger line
  they all carried. The plates look the same.
- **The handbook formatter takes a Maneuver's name from the sheets alone.** Void, Counter and
  Avert Gaze, which only the old roster rows named, are no longer set as Maneuvers when a new
  edition is formatted; Parry and Intercept are set as Talents.
- **Found beside this and left for the handbook sync**: the web app's two Encounter passages, the
  compendium's Appendix C and the Prepared trait's row still say a Prepared Maneuver spends "one
  action now". The system has spent two since 0.20.0, as the book says.
- **A Root that declares a word gives that Reaction and no other.** Evade Training with `[RESOLVE
  give ground]` is exactly what it was. A Root that declared a different Reaction would give that
  one, and no longer its Training's own as well (the review found one Talent carrying two).
- **A world Item that still carries the old keyword shows that line in red** until it is retyped,
  and the tab then always lists the row. The six in the test world were retyped.
- **Your sheets as saved, read by the red-cell tool on a copy**: 109 of 273 cells do not read. 62
  of the lines are the old keyword. The three new actions workbooks give 82 actions, each typed
  from its own cell (67 Maneuvers, 10 Activities, 4 Endeavors, 1 Talent Maneuver). Steady the
  Line, Quench the Ember and Glimmer were in the last build and are on no sheet now, so the next
  content build takes them out of the compendium and says so; 20 `@Maneuver[...]` markers name no
  row, which stops that build until the rows exist.
- **Ending the name fallback later is not free.** A world Item or a hand-made copy never gains a
  block by itself, so that step needs its own plan.

### How it is built

- **The words** are `module/rules/native.mjs`, pure: the list, `readNativeWord`,
  `nearestNativeWord` and `nativeWordOf(item, family)`, which answers the Item's own block, else
  its name, and says which. The code says "native" because every kind's parse context already
  carries a `resolve`, which is something else.
- **The kind** is `module/rules/kinds/resolve.mjs`, with no hook, as `check` has none.
- **One table for the six** that named what the system runs: `RESOLVERS` in
  `module/documents/maneuvers.mjs`, word by word (what it runs, or who pays for it, the system's
  own conditions for listing it, whether it is a character's alone, whether a Condition can raise
  its cost).
- **Every reader goes by the word**: `nativeOf(item)` in `module/rules/cost.mjs` is asked by the
  use, the subordinate rule, the cost, the Maneuvers tab, the Strike pills and the build;
  `findNative(actor, word)` in `module/helpers/content.mjs` finds the row for a door with no row
  in hand (Recenter's cost, Gain Control, Reload, the Recenter Macro), a declared row first.
- **Reactions**: `reactionKeyOf`, `isGenericPostureFor`, `postureDefenseOf` and `reactionRunBy`
  in `module/helpers/answers.mjs`. Nothing else reads a Reaction by a name.
- **`VISIBLE`**: `module/rules/kinds/visible.mjs` and the pure `module/rules/visible.mjs`.
- **The build's census** is `assets/lib/native_census.mjs`, which asks the same readers the
  running system asks. It runs before a source is written.
- **The pipeline**: one function in `assets/xlsx_to_trees.py` says what a tab is (`sheet_kind`),
  with `damaged_header` and `trees_gone` beside it for a Constellation that would otherwise be
  lost, and `named_for_content` keeping a talents or actions workbook from being read as the
  equipment or the Conditions workbook;
  `assets/parse_rules.mjs` builds the chassis from the Root's blocks alone;
  `assets/build_foundry.mjs` keeps the nine ids, Parry and Intercept, and the journal's rows by
  its own lists; the red-cell tool, the style check and the build report read a workbook by the
  same rule. `assets/migrate_tree_index.py` is the one-time write.
- **The grammar document's check** (`build_all.mjs`) holds every `RESOLVE` word to a row of its
  table in `AUTOMATION_GRAMMAR.md`.

### Checked

- **The self-test**: 289 checks pass. New ones cover the word (its spellings, the nearest word,
  each wrong row), the block over the name, a Root that declares, the general Posture, the
  build's census, and that the words are level with the code that runs them.
- **The gates**: `node --check` on every module; the style check (one failure, the em-dash in
  Dwarf Lore B13 of your workbook in progress); the smoke test on the rebuilt app (SMOKE CLEAN);
  `build_all.mjs --check` (handbook drift alone).
- **The converter, in a scratch folder, never in the repository.** On the committed data, the old
  scripts against the new ones with the four workbooks moved: every difference is one that was
  planned (the tab order, the blurbs and trigger lines, Armored Fighting's Key Attribute, the
  retired fields, Murovian). The Attribute each of the 306 Talents is rolled with is identical,
  and the 91 action documents are the same files under the same ids, byte for byte. Run again
  with the finished system code and the Reaction cells: beyond that, only the six enabled
  Reaction Talents (their cell and its rule), the Recenter Macro, the Grammar journal and three
  stored error messages differ.
- **The one-time write.** Its dry run first; then, in scratch and again on the real workbooks,
  every cell that was there before reads exactly as before (1,157 cells, 17 of them rich text
  with their formatting kept) and 92 were written: 33 Attribute cells, 20 Parent cells, 28
  headers, 11 Reaction cells. None of the four carried data validation or conditional formatting.
- **Two independent reviews.** Of the system code: no change for a row with no block; one medium
  finding (a Root that declared another Posture carried two on one Talent) and eight small ones
  (an adversary's Maneuver could perform Reload as part of itself; "did you mean" offered a word
  of the wrong row; a second block and a `posture` Talent of no Defense said nothing; stale
  comments). All mended, each with a check, but one stated: for a row that is not a Basic
  Maneuver, finding it by its word reads the whole Maneuvers compendium once. Of the pipeline:
  nothing severe, and the claims above held when the reviewer ran them again (the same action
  documents under the same ids, every Talent's Attribute unchanged, the write exact to the cell,
  the 82 actions typed right, the one-workbook builds opening only their workbook). One medium
  finding: a Constellation's tab with a damaged header row was dropped behind one warning, where
  the index used to stop the build; it stops the build again, and a Constellation that went is
  named. Eight small ones: a Lore tab whose first label read like a header stopped the converter;
  a Constellation's tab named Weapons or Conditions was read a second time as that table; the
  README promised a Tier column that the code did not ask for; a hidden tab is read (now said);
  a strict parse that stopped left the five Ancestries' display line without its Vigor, Size and
  Speed until the next parse (the converter keeps the last ones now); the one-time tool would
  have added a second `Parent` column to a sheet that had one; a copy in `data/` was refused
  without being called a copy; and stale file names in four comments and one message. All mended
  and driven in scratch copies (twelve cases, and both converter proofs run again: every output
  byte for byte the same, the Grammar journal aside). Stated and not changed: a tab with a
  `Talent` column, an action's name column and no `Tier` is a sheet of actions wherever it sits;
  and an Ancestry that is new to the roster holds no Vigor until its first parse succeeds.
- **Live in the test world**, a GM tab and a player tab, before the reviews and again for their
  mends:
  - every row still runs by its name: Strike's chooser and a Quick Strike, Recenter at ❶ and at
    ❷ while Heedless, Pass from the row by the player, Gain Control, Reload, Raise a Shield, a
    dragged Move, the Cast row's card, and an adversary's rows;
  - a world Maneuver named "Attack" with `[RESOLVE strike]` Strikes and has the three Strike
    buttons; one named "Strike" with `[RESOLVE recenter]` Recenters and has none;
  - a Talent renamed "Turn Aside" with `[RESOLVE parry]` is offered as Parry in the Combat
    window, costs ❶, gives +2 Guard, and its Stop offers the free Gain Control, which took
    Control; a Talent with `[RESOLVE posture]` is offered as a Posture, with its Zone Exposed;
  - Evade Training made to declare Drop Flat gives Drop Flat alone, and put back gives Give
    Ground;
  - the Maneuvers tab with `VISIBLE` blocks: Stand appears when Prone, Feint and Strike with a
    foe in reach, Show every Maneuver dims the rest with its reason; a line in the old keyword
    shows red;
  - the Item window's notes: run by its name, by its Root, none when declared, none on an
    adversary's Reload, and the two warnings;
  - the Recenter Macro, after Sync content: it finds the Basic row, and a character's own row
    that declares `[RESOLVE recenter]` before it;
  - an adversary's and a character's Maneuver that would perform Reload as part of itself is
    refused, with nothing spent.
  The world was left as found but for one "Content synced" card: your Combat with testpc8 active
  at round 4, the tokens where they were. Six world Maneuvers there now say `[VISIBLE ...]`, and
  the world Strike carries `[RESOLVE strike]`.
- **Not driven**: a table with no GM; a Cast (no spell ships enabled); the visor rows (no sheet
  has them).

### Not built

- `RESOLVE` on Exploration Activities and Endeavors (Travel, Search, Scout, Defend, Look Harmless,
  Investigate, Train), and your `TRAVEL SPEED` and `INIT OPTION` words.
- Words for an Exposed Zone or a Critical Hit effect after `VISIBLE`, so Recenter is always
  listed.
- Any new meaning for the old keyword.
- Cover the Angle.
- A Cast chooser on the Cast row. `[RESOLVE cast]` says only what happens today: the spell's own
  Cast buttons do the casting.
- The handbook sync, and the Conditions sheet's new words.
- The end of the name fallback.

## 0.39.0 (2026-11-19): durations in rounds, counted from when they are applied, and Frightened's drop

Built from **Player's Handbook v4.25**, which did not move. Mike, of Frightened's "It does not yet
drop by 1 at the end of each round: lower it by hand": "there are going to be many talents and
abilities with various durations... whats the best way to use an elegant system to accomodate them
all?" A survey of the sheets came first (553 rows, about 110 that say how long something lasts),
then a plan. His decisions, by question:

- **The duration is written on the line**, after `UNTIL:`. No column on the Conditions sheet, and
  no block of its own ("what if there are two effects but you just want one to reduce?").
- **Rounds are counted from when the effect goes on**: "I will change any referrals to 'end of the
  round' or 'beginning of the round' and change to 'for # round(s)'... durations like
  opportunities and rounds are always counted when it was applied. So if someone was 3rd in
  initiative, and the effect lasts for 1 round, it will last until their first turn in the next
  round."
- **A round has passed** when the fighter whose Opportunity it was, when the effect went on,
  begins their first Opportunity of the next round.
- **The drop is written `UNTIL: each round -1`**, and a plain duration `UNTIL: 2 rounds`.
- **Both now**: the drop on a Condition's row, and round counts after `APPLY` and `GIVE`.
- **"any time a condition or effect changes, it should show in chat, just like when other things
  change."** This release covers every change the clock makes; a Condition toggled by hand on a
  token is the next.

**No rule kind, tag or hook point is new.** His four workbooks in progress were not converted,
built, staged or written.

**One correction to what Mike was first told.** The survey counted 11 rows that end at a round's
end. Nine are Talents, which cannot apply an Effect yet, and two need Effects with lines of their
own. So on the day this ships, Frightened is the one row that uses it.

**The cell**, for Mike to paste on the Frightened row of `data/conditions.xlsx` in place of its
line:

```
  Frightened
      [EFFECT CHECK: -N condition; UNTIL: each round -1]
```

Its Effect text says "Reduce by 1 at the end of each round", which is no longer when it drops. A
sentence to put there: "You suffer a -N condition penalty to all checks. Reduce N by 1 for each
round that passes." Then double-click `sync_conditions.cmd`, and run Sync content in Foundry.
**Until the line is in the sheet nothing drops**, as through 0.38.0: the row is the word.

On a Maneuver's row, when a row needs it:

```
  [EFFECT APPLY: Taking Cover; UNTIL: 2 rounds]
  [EFFECT GIVE: 1 situation, chosen; IF: RESULT(success); UNTIL: 1 round]
```

**What a line may say.**

- **`UNTIL: <N> rounds`** (1 to 99) is read after `APPLY` and `GIVE`, and as the value of an
  `ALTER` that changes a duration (`VALUE: 2 rounds`). Not beside a Condition with a value after
  `APPLY`, which moves by its own row (ruling 317 stands). The book's own words read too: `for 2
  rounds`, `for the next 2 rounds`.
- **`UNTIL: each round -1`** is read on a Condition's own row, after `CHECK`, `SKILL`, `ATK`, `DEF`
  or `INIT`, and only where Takes is N. `each 2 rounds -1` and `each round -2` read too.
- **N is the Condition's one number.** When it drops, every line that reads `-N` follows, and a
  line with a fixed number does not change. One line of a row carries the `UNTIL`; two that
  disagree stop the Conditions build, naming the lines.
- **There is no round's end and no round's start.** `round end`, `end of the round`, `next round`
  are each told what to write.

**What changes at the table.**

- **Frightened drops by itself.** Wren Demoralizes the Bandit in round 2, at her Opportunity:
  Frightened 2. When Wren's first Opportunity of round 3 begins it becomes Frightened 1, and at
  her first Opportunity of round 4 it is gone.
- **If that fighter is out of the fight** (defeated and passed over, or removed from the
  tracker), the next fighter in the order stands in for them. With nobody left, the count falls
  when the round ends.
- **A raise starts the count again**: Frightened 1 raised to 2 counts from the raise. So does
  switching the Condition off and on, and leaving the tracker and coming back. Lowering it by
  hand does not.
- **Only in an encounter, and only for a fighter in it.** Outside one no rounds pass, and the
  Condition stays until something takes it off, as before.
- **An Effect or a result may last a count of rounds**, ending at the same kind of moment.
- **Chat says every timed change.**

**What chat says.** One short card, "As time passes", for each creature, each time something of
theirs changes on the clock. All of these were silent through 0.38.0:

- a Condition dropping: "Bandit is now Frightened 1, down from Frightened 2: it drops as rounds
  pass", and "Bandit is no longer Frightened: its value has dropped to nothing";
- an Effect or Condition a Maneuver put on, as its time runs out, whether counted in rounds or in
  Opportunities: "Tess is no longer Wrong-Footed: its time is up", "Tess loses Hunkered: its
  rounds are up";
- a result that was given and never used: "Aid from Wren (+1 Situation to Athletics) was not
  used: its rounds are up";
- a Gain Control's Off-Guard, as it ends;
- a Zone a Posture Exposed, as it closes with the round;
- everything that ends with the encounter, custom effects that last the encounter included, in
  one card, "The encounter ends".

Where a creature still counts as the Condition another way (Off-Guard through Prone), the card
says so and does not claim it is gone.

**Who sees a card: whoever saw the thing go on.** A Condition on a token everyone can see is said
to the table, an adversary's included. Something a card put on goes to the people who saw that
card: the GM alone for a blind roll, the whisper's recipients and the roller for a whispered one.
A hidden token's changes go to the GM alone. A result whose card has since been deleted goes to
the recipient's owners and the GM.

### Rulings

- **393. A duration in rounds is counted from when the effect goes on** (Mike).
- **394. A round has passed when the fighter whose Opportunity it was begins their first
  Opportunity of the next round** (Mike).
- **395. The duration is on the line: `UNTIL: 2 rounds`, and `UNTIL: each round -1` for a
  Condition's drop** (Mike).
- **396. Every change to a Condition or an Effect shows in chat** (Mike). Timed changes in this
  release, hand toggles in the next.

Claude's readings, his to overrule:

- **397. If that fighter is out of the fight, the next fighter in the order stands in**, the next
  one after its place, wrapping to the top. With nobody left, or when nobody's Opportunity was
  running as the effect went on, the count falls at the round's end.
- **398. One clock to a Condition.** A raise restarts it, and so do switching it off and on and
  leaving the tracker and coming back; lowering by hand does not.
- **399. Counted only for a fighter in a running encounter.** The dead are not counted.
- **400. Rounds are counted from the Maneuver's use.** Its card remembers the round and whose
  Opportunity it was, so a late press of Apply or Give does not move the count, for a window and
  for a Condition's own drop alike. (A count of Opportunities still starts at the press.)
- **401. A change is said to whoever saw the thing go on.**
- **402. `UNTIL: 2 rounds` on a Condition's own row is not read yet**, and `each round -1` is
  read nowhere else.

### Worth knowing

- **"1 round" is not a fixed amount of play.** A round holds several circuits of Opportunities. An
  effect put on late in a round by the first fighter in the order ends a few Opportunities later,
  as the next round opens. That follows from the rule.
- **A stand-in may count early.** When the anchor was last in the order and is gone, the first
  fighter stands in, so the count falls as the next round opens: up to a circuit before the place
  the anchor held. The other reading (wait for that round's end) errs later by more.
- **Slowed and Stunned are not in this release.** Neither has a line to carry an `UNTIL`:
  Slowed's lost actions are in the system's code. The natural next word gives Slowed one,
  something like `[EFFECT ACTIONS: -N; UNTIL: each round -1]`. An `UNTIL` written as a line of its
  own is told so.
- **More chat.** Every "Off-Guard until your next Opportunity" now says when it ends.
- **Two things stay quiet**, and Mike can say otherwise: a raised shield coming down as an
  Opportunity begins, which is neither a Condition nor an Effect; and the "Aid from Wren (used)"
  marker lapsing, which would print a card at every Opportunity an Aid was used in.

### How it is built

- **The reader.** `readUntil` in `module/rules/operators.mjs` reads `<N> round(s)` wherever a
  window is read, and, with `drops` (a Condition's row alone asks for it), `each [<N>] round(s)
  -<k>`. `untilWords` says both. A Condition's row is told its one shape for anything else, never
  the windows it refuses.
- **Where it is read.** The gate in `readComponent` (`module/rules/effects.mjs`) lets `UNTIL:`
  follow a modifier tag on a Condition's row; `module/rules/kinds/bonus.mjs` stores it on the rule
  as `until` (only when set, so a rule with none is stored as it was) and refuses it off a Takes-N
  row. A component written as a line of its own (`[EFFECT UNTIL: ...]`), or with its colon lost,
  has a message of its own (`componentAsBlock`).
- **The clock**, `module/rules/clock.mjs`, pure: `stampOf` (the Combat, the fighter whose
  Opportunity was running, that fighter's Initiative, the round), `momentIn`, `standIn` (ties by
  id and the unrolled last, as Foundry sorts), `roundsPassed`, `roundWindowOver`, and for a
  Condition `fadeOf`, `clockOf` (with the HOLDER, the Combatant the creature fights as),
  `clockRuns`, `sameClock`, `tickFade`.
- **A window in rounds** is `{ who: "round", n, anchor, init, since }` under keys of its own. It is
  never written while it runs: the stamp and the round now say how many have passed. `settle`,
  `normalUntil`, `pendingEntry` and `pendingWindowWords` (`module/rules/given.mjs`) and
  `appliedWindow`, `sameApplication` (`module/rules/applied.mjs`) each have a round branch. The
  older windows are stored and settled exactly as they were.
- **The moment.** The check card keeps it (`flags.starwrought.given.moment`, `.applies.moment`;
  `module/dice/check.mjs`), a check request keeps it for a roll that waits on its target, and the
  two writers (`documents/cards/apply.mjs`, `documents/cards/give.mjs`) count from it.
- **A Condition's own clock** is `flags.starwrought.clock` on the Condition's effect. It is
  stamped as the Condition goes on, is raised or is switched back on: in `#writeCondition`
  (`documents/actor/conditions.mjs`, `conditionClockFor`), and in two hooks for the paths that
  bypass it (`preCreateActiveEffect` for the token palette, `preUpdateActiveEffect` for the
  Effects tab's switch; `starwrought.mjs`). The sweep `settleConditionClocks`
  (`module/rules/effects-state.mjs`) stamps one it finds without a running clock, counts, and
  lowers the value through `setCondition`'s new `drop` option, decided inside the write queue on
  the clock the tick was worked out from.
- **The clock's one entry** is `settleGivenResults(combat, change, { sink })`: a change of
  Opportunity with its round, or a round's end. `onTurnChange` (`documents/combat.mjs`) hands it
  the rounds and `endRound` runs it once for the round's end.
- **Chat.** Each sweep puts a plain line in a sink; `documents/cards/timed.mjs` posts one card for
  each creature and audience. The rule for the audience is `audienceFor`, pure, in
  `effects-state.mjs`. `onTurnChange` makes one sink for the whole turn change and posts in a
  `finally`; a sweep called alone posts its own.
- **The build**: two disagreeing drops on one row stop the Conditions build; the same drop twice,
  and a drop on a Condition the system runs, are warnings. Each new message has its row in
  `RULES` (`assets/build_report.py`) and its hint (`assets/highlight_automation.py`).

### Checked

- `node assets/test_rules.mjs`: 282 checks.
- `node --check` on every module, `node assets/build_all.mjs --check`, the style check (one
  failure, the em-dash in Dwarf Lore B13 of Mike's uncommitted workbook), the smoke test.
- A second reader on the design before the plan was shown: the round counting held in every case
  it walked, and its corrections were folded in (who stands in, who sees a card, stamping the
  clock as a Condition goes on).
- An independent review of the finished change by two readers. No wrong count and no wrong
  stored rule. Both put clock stamping first: a Condition applied by a card's button was counted
  from the press and not from the use, and a Condition switched off and on, or a creature that
  left the tracker and came back, caught up every missed round in one drop. All mended, with: a
  drop that lands only on the clock it was worked out from; ties and unrolled fighters in the
  stand-in; a hidden token asked of the fight's own tokens; a line whose card is gone kept from
  the table; "still counts as" where a creature is Off-Guard another way; and a Condition's row
  told its own shape in every message.
- Live in the test world, a GM tab and a player tab, before the review and again for its mends:
  - Frightened 2 on the Bandit during Wren's Opportunity: no change through the rest of that
    round or the next round's first two Opportunities, then 1 at Wren's first Opportunity, then
    gone a round later; one card each, said once with both clients connected.
  - A raise restarting the count; a lowering by hand keeping it; a toggle from the token stamped
    as it goes on.
  - The anchor removed from the tracker: the next fighter stood in.
  - A creature that is no fighter: nothing counted, and a late stamp when it joined.
  - A fixture Maneuver's Effect "for 2 rounds" and a fixture Aid's result "for 1 round", each
    ending at the right Opportunity with its card.
  - The older windows speaking: an overcommit's Wrong-Footed, a Gain Control's Off-Guard (on a
    Prone creature: "still counts as"), a Posture's Zone, an unused result, the encounter's end.
  - A hidden token's drop reaching the GM alone, and not shown on the player's tab.
  - After the mends: a press two Opportunities late counted from the use; a Condition switched
    off for two rounds and on again dropping once, not three times; a creature out of the tracker
    for two rounds and back dropping once.
- Not driven live: a table with no GM, a lone fighter, a rewind or a jump of rounds, a defeated
  and skipped anchor, a reroll, an adversary's result card (each is covered by the self-test or
  by reading).

### Not built

- Hand toggles of a Condition in chat, and a death in chat, which is said only in a pop-up (the
  next release, by Mike's choice).
- A count of rounds on a Condition's own row, or on a custom effect row of the Effects tab.
- Slowed's and Stunned's drops.
- The other endings from the survey: events (Move, Step, Attack, Recenter), "used" on an Effect a
  Maneuver applies, clock time, a night's rest, Sustain.
- `APPLY` from a Talent's own row, which most of the surveyed rows need.

The test world was left as found: 441 messages, Mike's Combat with testpc8 active at round 4, the
Bandit Prone, the fixtures of earlier releases untouched, Foundry running on 0.39.0.

---

## 0.38.0 (2026-11-19): a Condition may take a Defense away: the `CANNOT` word, for Grabbed

Built from **Player's Handbook v4.25**, which did not move. Mike: "Grabbed currently is
hard-coded to 'cannot Evade' ... I would like to make that an automation grammar to prevent the
use of a Defense." Planned first; his decisions, by question: the word is `CANNOT`; Grabbed keeps
taking Evade away, by its row; and in the Combat window a Defense that cannot be used is
disabled, not just warned about. **One rule kind is new, `cannot`, the twenty-seventh, with the
tag `CANNOT`; no hook point is.** His four workbooks in progress were not converted, built,
staged or written.

**Grabbed's line is in the sheet.** Through 0.37.0 the system's own code made Evade unusable
while Grabbed or Restrained. The row says it now. Mike pasted the cell below on the day (saved
20:11), and it is built into this release, so Grabbed and Restrained take Evade away as they
did. A sheet in which no such line reaches Grabbed or Restrained has lost that rule, and the
Conditions build warns of it every time.

**The cell**, as it stands in `data/conditions.xlsx`:

```
  Grabbed
      [EFFECT CANNOT: evade]
```

Run Sync content in Foundry to bring an open world up to it.

- **One Defense to a line**: `evade`, `guard`, `endure` or `awareness`. A second Defense is a
  second line.
- **Nothing after it**, and on a Condition's row only, for now.
- **Restrained needs no line.** It counts as Grabbed through Includes, so it inherits this one.
- **Grabbed's Notes cell** still says "Evade is marked unavailable by the system". A sentence to put
  there instead: "Off-Guard comes through Includes. Evade is taken away by this row's CANNOT
  line; \"can't Move or Step\" is the table's."

**What changes at the table.**

- **The Combat window.** A Defense the defender cannot use is greyed out and cannot be picked,
  with the reason on hover ("Evade cannot be used while Grabbed."). This holds for a player, for
  the GM answering for an adversary, and for the GM answering for an absent player. Through
  0.37.0 the option was only marked, and picking it had the system answer with the other
  Defense.
- **If no Defense the attack allows can be used**, all stay pickable with the warning. The
  basic Defense answers alone: no Reaction and no Posture is offered on it.
- **Reactions and Postures go with their Defense.** Sidestep and Give Ground are not offered
  while Evade cannot be used.
- **The sheets say it.** On the character's Overview and the adversary's stat block the
  Defense's name is struck through, with the reason on its mark.
- **The window follows the Condition.** If Escape frees the defender while the window is open,
  Evade comes back at once; if Grabbed arrives, a draft on Evade is cleared with its answer and
  its Zone.
- **A Maneuver's check** already worked this way (0.34.0: the request card's button is
  disabled, and with one usable Defense nobody is asked). It now reads the row, not the code.

**The rulings** (385 to 387 are Mike's; the rest are Claude's readings and his to overrule).

- **385. `CANNOT` says a creature cannot use a Defense** (Mike): `[EFFECT CANNOT: evade]`.
- **386. Grabbed keeps taking Evade away, by its row** (Mike, by question).
- **387. In the Combat window an unusable Defense cannot be picked** while another Defense the
  attack allows can (Mike, by question: "Disable it").
- **388. On a Condition's row only, one Defense to a line, nothing after it**, as
  `IMMUNE: TRAIT` and `COST` began.
- **389. It is about answering.** `CANNOT` takes a Defense away as the answer to an attack, or
  to a Maneuver's check read against it. A Defense rolled for its own sake is untouched: the
  Wind check's Endure, Initiative with Awareness, a Search, a Recovery, a roll from the sheet.
- **390. With no usable Defense, the basic Defense answers alone**, and the card says so.
- **391. An answer is judged when the answers are revealed, and stands from then on.** At the
  reveal, a committed Defense that has since become unusable is answered with the other one,
  basic, and the card says so. After the reveal nothing takes the answer away: not a new
  Condition, and not a Head Wound from another attack. A reroll meets the Defense and the
  answer the first die met.
- **392. The reason shown is the Condition the creature has**: "Restrained" for a creature that
  is only Restrained, though the line is Grabbed's.

**Mended beside it, older than the release.** Four faults on the path the new word uses, found
by the second reader of the design before anything was built:

- **The attack card never said why a Defense was switched.** The note ("Evade is unavailable
  while Grabbed; answered with Guard") was stored at the reveal and printed nowhere. It is
  printed under the defender's answer.
- **A Reaction on the unusable Defense was kept.** A Grabbed defender who committed Evade with
  Sidestep was read against Guard, yet paid for Sidestep, and a Posture's Zone was still
  Exposed. The revealed answer now follows what the Threshold read kept.
- **A reroll could be read against Awareness.** When the defender had become unable to use the
  Defense since the first die, the reroll moved to the first other Defense of the four and
  lost its Reaction's bonus. A reroll now meets the Defense the first die met.
- **The warned option showed the other Defense's number** in the Combat window.

And two smaller, found by the review of the finished change:

- **A Head Wound that landed between the reveal and the die took the Reaction's +2 off the
  Threshold while the Reaction was still charged and printed**, and a reroll of a Hit that had
  itself Wounded the Head met a Threshold 2 lower than the first die did. A revealed answer is
  read as revealed.
- **A request card that names two Defenses** is drawn again when a Condition comes to its
  target or goes, so a disabled button no longer outlives the Condition.

**Worth knowing.**

- **Unconscious does not take Evade away**, before or after. A comment in the code said it did.
- **A Defense rolled from the sheet is not refused** (389).
- **The numbers still move after the reveal.** A Condition that arrives then may change the
  Threshold (Grabbed makes a creature Off-Guard); it no longer changes which Defense answers.
- **A card from before 0.38.0** of a defender who had committed a Defense it could not use is
  rerolled against the Defense the card names. The card did not record what its die met.

**Not built.**

- `CANNOT` for anything but a Defense: movement, a Maneuver, Reactions, "no action other than
  Escape". Each is refused as not read yet. The word was chosen so that they can follow.
- `CANNOT` on a Talent, a Maneuver or a custom effect, and any condition after it.
- A Condition held only against one creature (Wrong-Footed's kind of inclusion) taking a
  Defense away against that creature alone. Such a carrier is passed over, and a `CANNOT` line
  on a Condition that takes X reaches everyone: the build says so.

**The Conditions sheet as built** (`node assets/build_all.mjs --conditions`, on the file as
saved at 20:11 on 2026-11-19): 26 Conditions, 13 rules on 9 rows.

- **Heedless carries its line**, `[EFFECT COST: 1; IF: TRAIT(Concentrate)]`, as he pasted it,
  and its Effect is reworded. Heedless is live after a Sync content.
- **Controlled and Controlling write `[X]`**, so the build's two warnings about them are gone.
- **Grabbed carries its line**, `[EFFECT CANNOT: evade]`, as he pasted it, and Restrained
  inherits it. The build's warning is gone.

**In the code.** The kind is `module/rules/kinds/cannot.mjs`: its parse and its summary, with
no hook and no import that reaches the registry. What was written decides the message, never
the number of commas. `module/rules/cannot.mjs` is the reader, `unusableDefenses(actor)`: the
Condition carriers through `rulesOfKind`, `reasonOf` for the Condition named, and the old rule
as a guard (`EVADE_BY_HAND`), which stands for Grabbed and for Restrained only while that
Condition has no row. It runs inside both Defense passes and never throws. The two passes
(`data/character/defenses.mjs`, the adversary's model in `data/actor.mjs`) write its answer
onto `system.defenses[key].unavailable` for all four Defenses, where every reader already
looked; `unavailableEvade` and `heldConditions` left `data/character/shared.mjs`. The one rule
for "may this Defense answer" is in `helpers/answers.mjs` (`unusableReason`, `usableAnswers`,
`refusedDefense`), read by `legalAnswers` and `isLegalAnswer`, so the Combat window
(`apps/combat-prompt.mjs`) and the coordinator (`combat/attack-coordinator.mjs`,
`#commitDefense`, reason `unusableDefense`) cannot disagree. `defenseThresholdFor`
(`documents/actor/defense.mjs`) takes `frozen`: a revealed answer and a resolved card are read
with the Defense, the Reaction and the Posture as given. `#reveal` reads unfrozen and stores
what the read kept; `#thresholdFor` hands the answer back; `#resolvePairing` and
`thresholdForCard` read frozen, with the one Defense permitted. The attack card prints
`revealed.note` (`combat/attack-card.mjs`, `templates/chat/attack-workflow-card.hbs`). The
window reads its draft before it draws again, and redraws on the three ActiveEffect hooks, by
a timer. `assets/lib/conditions_build.mjs` carries the two warnings; `assets/build_report.py`
and `assets/highlight_automation.py` their rows and hints, a misspelt Defense among them.

**The review.** Two independent readers of the finished change, before it was called done. One
read the runtime and drove the real attack coordinator and the real Combat window in Node; the
other read the grammar, the build, the tests and the documents. Neither found a wrong stored
rule or a fault in how the flow refuses a Defense. Both put the same thing first: as first
built, with Grabbed's cell still `N/A`, Grabbed took no Defense away. The review added the
build's warning, and Mike pasted the line before the release was committed. Fifteen findings between them, two of them shared, the rest low; all
mended but four stated.

- **A revealed answer kept its Defense but not its Reaction** (the Head Wound case above).
- **The window read its draft after drawing again**, which now clears a refused draft. A
  Commit pressed in that moment went out with no Defense, and an accepted one was remembered as
  "Your choice: null". The draft is read first.
- **A reroll of a card with no Defense a reader knows threw.** It is read as the result card
  reads it: the Reaction's own Defense, else Evade.
- **The Condition named was the nearest includer**, not the one on the creature, across two
  inclusions. The chain is walked.
- **A misspelt Defense** (`evad`) was reported as a wish for a new word. It is told "did you
  mean Evade?".
- **Two messages were chosen by the number of commas.** `move, step` was told to write a second
  line for a second Defense, and `evade guard` that it was not read yet. Each is told what it
  is; a value first (`-2 situation, evade`) and a Defense with words beside it have messages of
  their own.
- **A comma inside quotes or parentheses** was called a comma with nothing beside it.
- **The reader could throw** on a carrier of a shape nobody builds, inside both Defense passes.
- **A `CANNOT` line on a Condition that takes X** reaches everyone: the build warns.
- Smaller: the note under an answer had no style; the order of the four Defenses in a message;
  six comments that still described the old rule; a test assertion that tested nothing.

**Stated, not changed.**

- A Defense's name is read loosely (`"evade"`, `Evade!`); the stored rule is the same.
- On a Talent's cell a slip in a component is told before the cell is told it belongs on a
  Condition's row, as with `COST`.
- As read stays "cannot use Evade", the words Mike was shown, though the Wind check still rolls
  an Endure a row takes away (389).
- With no workbook read, a creature both Grabbed and Restrained reads "Restrained"; with the
  rows it reads "Grabbed".

**Checked.**

- `node assets/test_rules.mjs`: 271 checks, six of them for the kind (the line and every slip;
  each new file imported first; the Defenses a creature cannot use and the Condition named; the
  guard; the answering rule), and the Conditions build's two warnings.
- `node --check` on every module; `node assets/build_all.mjs --check`; the style check (one
  failure, the em-dash in Dwarf Lore B13 of his uncommitted workbook); the smoke test on the
  rebuilt app; `node assets/build_all.mjs --conditions` on the sheet as saved.
- **Live in the test world, a GM tab and a player tab**, Foundry restarted first, the line
  given to the open world's registry in memory (no file was written), before the review and
  again for its mends:
  - No line: a Grabbed Tess can use Evade. With it: Evade is taken away; Restrained alone reads
    "Restrained"; both sheets strike the name through.
  - Tess Grabbed, the Bandit Strikes: Evade disabled on the absent player's row with its own
    number, a forced Evade refused by name ("Tess cannot use Evade while Grabbed. Choose
    another Defense."), Guard commits, she rolls Guard.
  - The Bandit Grabbed, on the GM's row: Evade disabled.
  - The window open: Grabbed taken off, Evade is back; Grabbed put on, the draft and Commit are
    cleared. A draft of Evade with Give Ground and a Zone: all three cleared.
  - Grabbed arrives after the reveal: the die and a reroll meet Evade, where the old read went
    to Awareness.
  - Two defenders: Tess commits Evade with Sidestep, then becomes Grabbed. The card reads
    "Guard, No Reaction" with the note, and nothing is paid.
  - A second line taking Guard too: both pickable with the warning, only the basic Defense
    offered, and the card says it stands.
  - As the player: Evade disabled in her own window, a forced Evade refused by name, Guard
    commits and she rolls it.
  - Trip, "vs Evade or Guard", against the Grabbed Bandit: nobody asked, Guard read.
  - Heedless from the built sheet: Seek pays ❷.
  - After the review: a revealed Evade with Sidestep keeps its +2 under a Head Critical Hit
    effect; a card with no Defense rerolls without error; a Commit shows "You chose Guard".
  - With the line from the built sheet, and nothing given in memory: a Grabbed Tess cannot use
    Evade, a Restrained one reads "Restrained", and her sheet strikes Evade through.
- **Not driven live**: a Blast's pair of Defenses and a Reaction Strike against a Grabbed
  defender (the self-test's, and the reviewer's run of the real coordinator); a table with no
  GM.
- The test world was left as found but for one "Content synced" card: its content is level
  with these sources, Grabbed's line live there, Mike's Combat with testpc8 active at
  round 4, the Bandit Prone as found.

---

## 0.37.0 (2026-11-19): a Condition may raise what a thing costs: the `COST` word, for Heedless

Built from **Player's Handbook v4.25**, which did not move. Mike, of the Heedless row
("Commitment so complete that you have stopped thinking. Maneuvers with Concentrate take 1
extra action."): "how should we automate Heedless?", then "Yes, plan it". Planned first; his
decisions, by question: a raised cost that reaches three makes the Maneuver Prepared, by the
book; a free Maneuver costs ❶; Recenter, which carries Concentrate, costs ❷; and the word is
read on a Condition's row only for now. **One rule kind is new, `cost`, the twenty-sixth, with
the tag `COST`; no hook point is.** One cell is printed below for him to paste. The Conditions
sheet was built as he saved it on the day (below); his four workbooks in progress were not
converted, built, staged or written.

**The cell.**

```
  Heedless   (data/conditions.xlsx, in place of the N/A)
      [EFFECT COST: 1; IF: TRAIT(Concentrate)]
```

Then double-click `sync_conditions.cmd`, and run Sync content in Foundry. Until the cell is in
the sheet, Heedless changes nothing.

- **`COST: 1`**: what you use costs 1 more action. A whole number from 1 to 6.
- **`IF: TRAIT(Concentrate)`**: the thing you are using carries that trait. One trait, one word,
  to a line.
- Not read yet, each refused by name: a cost made cheaper (`COST: -1`), a cost raised for
  everything (no trait), a Maneuver named after a comma, and the line anywhere but a Condition's
  row.

**What changes at the table**, while a creature is Heedless, in an encounter:

| The Maneuver | Costs | And so |
|---|---|---|
| Well-Read ⓿ | ❶ | |
| Seek, Balance, Climb, Swim and the other ❶ rows | ❷ | |
| Recenter ❶ | ❷ | From the sheet's button, its row and the Macro |
| Recall Knowledge ❶ to ❷ | ❷ or ❸ | The picker shows "❶ for ❷" and "❷ for ❸ Prepare" |
| Pick Lock, Stabilize and the other ❷ rows | ❸ | Prepared: two now, finished at the next Opportunity |
| Calm Animal ❷ to ❸ | ❸ or ❹ | Prepared either way |
| Brace an Object ❸, Field Patch ❹ | ❹, ❺ | Prepared, as they were |
| Search, Avoid Notice and the other Activities | No change | They cost no actions |

- **The card says why.** The spend reads "Seek ❷ (Heedless +1)". A Maneuver's own card, the
  Prepared card and Recenter's card carry "Heedless: Concentrate takes 1 extra action, so this
  costs more than its row prints."
- **The sheets show it.** A raised row wears "+1" beside its cost on the Maneuvers tab and on an
  adversary's sheet, with the reason and the price on hover. A row that can no longer be paid
  for is left out, or dimmed, as before. Both sheets' Recenter buttons show ❷.
- **Adversaries pay it too.** An adversary's spending is never announced in chat, so its reason
  is on its Maneuver's own card, or beside the cost on the card of its check ("❷ ... (Heedless
  +1)"), and the GM sees the pips.
- **The raise goes wherever the cost goes.** Outside an encounter nothing is paid. With "Track
  the six-action round" off, the tab's rows pay nothing and wear no "+1", and Recenter, which
  pays either way, still pays ❷.

**The rulings** (375 to 379 are Mike's; the rest are Claude's readings and his to overrule).

- **375. `COST` raises what a thing with a trait costs** (Mike): `[EFFECT COST: 1; IF:
  TRAIT(Concentrate)]`.
- **376. A raised cost of three or more is Prepared** (Mike, by question: "by the book").
- **377. ⓿ becomes ❶** (Mike, by question).
- **378. Recenter pays it** (Mike, by question).
- **379. Read on a Condition's row only, for now** (Mike, by question).
- **380. `IF: COST(n)` reads the version used, never the raised price.** A Maneuver with results
  by cost (Trip, Demoralize) gives the results of the version chosen, whatever was paid. A
  Prepared Maneuver remembers both numbers.
- **381. One Condition counts once, its largest line that matches; two Conditions add.**
- **382. The raise goes wherever the cost goes**: nothing where nothing is paid, and Recenter
  pays it with the tracking setting off, as it pays its ❶.
- **383. Adversaries pay it**, as every Condition's line acts for whoever has the Condition.
- **384. A trait written "Auditory or Visual" is neither trait for a cost.** A Maneuver is
  raised only by a trait it carries outright. No row needs this today.

**Worth knowing.**

- **Recenter at ❷ is a real cost.** A raging Berserker pays two actions to close Exposed Zones
  and end a Bind.
- **Seven ❷ rows become Prepared while Heedless**: Glimmer, Rescue Haul, Stabilize, Captivate,
  Disable Device, Pick Lock, and Calm Animal at ❷. A Wound abandons a Prepared Maneuver, as
  always.
- **The price is settled at the click.** A Maneuver already Prepared, or waiting on its
  target's answer, keeps the price it began at: it is not charged again if Heedless comes on
  before it is finished, and nothing is returned if Heedless ends.
- **Getting Heedless onto a creature is still by hand**, except where a Maneuver's row applies
  it. Demoralize's ❸ Critical Success can: `[EFFECT APPLY: Heedless, target; UNTIL: giver
  opportunity; IF: RESULT(critical success); IF: COST(3)]`. Rage is a Talent, and a Talent
  cannot apply an Effect yet.
- **`COST(<n>)` after `IF:` is described everywhere as the version of the Maneuver used.** It
  always read that; the words said "the number of actions paid", which a raise would have made
  untrue. A line's As read says "when the 1-action version is used".

**Not built.** The word reaches a Maneuver paid from its own row on the Maneuvers tab, and
Recenter. It does not reach these, which the system pays for in its own code. None carries
Concentrate today, and the build warns if a `COST` line ever names a trait one of them carries:

- Strikes and Casts, and a row with an attack of its own.
- Movement by dragging a token.
- A Reaction, on a row or among the Reaction Talents of the Combat window.
- Raise a Shield, the visor, a character's Reload, Gain Control and Pass. (An adversary's
  Reload is a plain row of its sheet, and is raised.)
- A row whose rule acts when it is used or from a card's button (`MARK`, `PERMIT`,
  `SUBORDINATE`, `REROLL`, a Reaction's `IMMUNE`), and a Maneuver performed as part of another.

Also not built: `COST` on a Talent, a Maneuver or a custom effect; a cost made cheaper; a
Maneuver named as the target.

**The Conditions sheet as built** (`node assets/build_all.mjs --conditions`, on the file as
saved at 16:58 on 2026-11-19): 26 Conditions, 11 rules on 7 rows.

- **Frightened is the one line** `[EFFECT CHECK: -N condition]`, as 0.36.0 allowed. The numbers
  are the same, and the build's warning about its three lines is gone.
- **Grabbed's Effect is reworded.**
- **Heedless's cell is still `N/A`**: paste the cell above.
- Controlled and Controlling still write a bare X, and the build warns on both.

**In the code.** The kind is `module/rules/kinds/cost.mjs`: its parse, its summary and its
ceiling, with no hook, as the `ignore` kind has none, and no import that reaches the registry.
`module/rules/cost.mjs` is everything else, and the one answer to "is this row raised" for the
charge, the sheets and the build: the reader `costRaise(actor, traits)` with `carriesTrait`,
`raiseWords` and `raiseReason`; `costRoad` (the road a Maneuver's cost takes), `rowRaise`,
`raisedCosts`; the build's `costCensus` and `builtInTraitNotes`; and `paidElsewhere`, which
moved there from `documents/item.mjs`. The raise is added in `SwItem##chargePlan`, at its two
answers that are a cost of the use, so a row that method never charges is never raised; the
plan carries `n` (what is paid), `listed` (the version) and `raise`. `##applyCost` answers
`listed`; `actor.prepare` stores `listed` beside `cost` and takes a `note` for its card;
`finishPrepared` hands `listed` back, and `cost` as `charged` for the Finish card's glyph. The
cost picker (`module/apps/cost-picker.mjs`) shows each version with its price and answers the
version. `SwActor#recenterCost` and `recenter` (`module/documents/actor/position.mjs`) read the
row's traits, the row handed in or found by `findManeuver` (`module/helpers/content.mjs`, moved
from `item.mjs`), with `BUILT_IN_TRAITS` (`module/documents/maneuvers.mjs`) standing in only
when no row can be read. On the sheets (`module/helpers/situation.mjs`): `shownRaise` (the
charge's answer, and nothing for a row while the tracking setting is off), `raiseOf` on the
situation, `raiseMark`, the raised costs handed to the pure `maneuverStatus`; `recenterButton`
(`module/helpers/actor-context.mjs`); the row signature carries the raise. In the build: the
COST census in `assets/build_foundry.mjs`, its rows in `assets/build_report.py`, and the
red-cell tool's hints, each told apart from immunity's and from the older `COST(<n>)`
condition's.

**The review.** Two independent readers of the finished change, before it was called done. One
read the engine and drove the real `SwItem#use` in Node down every road; the other read the
grammar, the build, the tests and the documents. Neither found a wrong payment, a double
payment, or a raised price reaching an `IF: COST(n)` line. Fourteen findings, all low, all
mended:

- **A fragile import order** (both readers). The kind's file imported the engine, the engine
  imports the registry, and the registry imports the kind, so importing the kind's file first
  threw. It loaded only because another module reached the engine first. The reader now lives
  in `module/rules/cost.mjs`, and the self-test imports each of the two files first, in a
  process of its own.
- **A GM's adversary never said why.** Its spend card is never posted, and that card carried
  the reason. Its Maneuver's own card now carries the line, and its check's card says
  "(Heedless +1)" beside the cost.
- **With "Track the six-action round" off, the "+1" promised a cost nothing charges.** A row
  wears no mark under that setting. Recenter's stays.
- **The Finish card of a Maneuver Prepared at a raised price printed the row's own cost.** It
  prints the price it was Prepared at.
- **`; COST: 2` was told to write `IF: COST(2)` after any tag.** Only `APPLY` and `REMOVE` read
  that condition, so only they are told so.
- **Slips that read**: `COST: 1,` and `COST: , 1` (a comma with nothing beside it), and
  `TRAIT(Concentrate-)`. And `TRAIT(Auditory or Visual)` and `TRAIT(Concentrate, Manipulate)`
  are told one trait to a line.
- **The build's census**: a basic row with a use rule was named as not reached when it is; a
  trait only Activities carry was called a misspelling; a weapon that does not ship was
  counted; Reload is said to be a character's.
- **The build report dropped the new misspelt-trait warning**, and three older warnings with it
  (below).
- **The red-cell tool's hint for `COST`** took the older `COST(<n>)` condition's messages for
  the tag's.
- Smaller: a stored value above six counts as six; a Maneuver named "Constructor" is no
  built-in and is not paid elsewhere; a style class nothing styled, on the Recenter button; a
  comment.

**Mended beside it, older than the release.**

- **The build report never showed a warning filed under "Automation cell"** from the two steps
  that parse cells. The report puts the red-cell analysis in their place, and that lists
  failures only. So "A Condition counts once on a roll" and "is not read on a Defense yet"
  (0.36.0) and "N/A and also carries rules" (0.26.1) were never on the Issues sheet. They are
  filed under "Automation" now. **A warning of those two steps must not be filed under
  "Automation cell".**

**Stated, not changed.**

- `module/rules/kinds/ignore.mjs` has had the import shape the `cost` kind's file had, since
  0.15.0, and loads only because the engine is reached before it.
- The first time an adversary's sheet is drawn in a session it reads the whole Actions pack, to
  find Recenter's row.
- A warning of the build's that names a Maneuver could be matched by an earlier row of the
  report's table, and take that row's advice.

**Checked.**

- `node assets/test_rules.mjs`: 265 checks, six of them for the kind (the line and every slip;
  each file imported first; one Condition once and two adding; the roads; the build's census
  and Recenter's kept traits against the shipped row).
- `node --check` on every module; `node assets/build_all.mjs --check`; the style check (one
  failure, the em-dash in Dwarf Lore B13 of his uncommitted workbook); the smoke test on the
  rebuilt app; `node assets/build_all.mjs --conditions` on the sheet as saved.
- **Live in the test world, a GM tab and a player tab**, Foundry restarted first, the Heedless
  line given to the open world's registry in memory (no file was written), before the review
  and again for its mends:
  - Tess Heedless in an encounter: Seek pays ❷ and its spend card reads "Seek ❷ (Heedless +1)";
    Well-Read pays ❶ with the reason on its card; Pick Lock is Prepared with two spent and one
    reserved, its card says why, and Finish rolls it on a card that reads ❸; Brace an Object
    reserves two.
  - Recall Knowledge: the picker offers "❶ for ❷" and "❷ for ❸ Prepare". Calm Animal: both are
    Prepared.
  - Recenter from the sheet's button, from its row and from the Macro: ❷ each time. With the
    tracking setting off it still pays ❷, Seek pays nothing and reads ❶, and Recenter's is the
    one row that keeps its "+1". Outside an encounter nothing is paid.
  - Seventeen rows wear "+1"; Seek leaves the list with one action left; Feint is unchanged;
    Search pays nothing; Heedless off, everything is as before.
  - A probe row with results by cost and Concentrate: the `COST(1)` lines applied at ❶ for ❷,
    and the `COST(2)` lines after a Finish at ❷ for ❸.
  - The Bandit Heedless: Seek takes two of its six and its check card reads "❷ ... (Heedless
    +1)"; Well-Read takes one and its card carries the reason; its sheet shows the marks and
    Recenter at ❷.
  - As the player: seventeen marks, Pick Lock Prepared at ❸ for the ❷ version, Finish on a card
    that reads ❸, and Recenter priced at ❷.
- **Not driven live**: a request card for a raised Maneuver answered by its target (the
  reviewer's harness read the stored cost); two Conditions raising one cost (the self-test's);
  a table with no GM.
- The test world was left as found but for one "Content synced" card (439 messages): its
  content is level with these sources, Heedless's row there still `N/A`, Mike's Combat with
  testpc8 active at round 4, the Bandit Prone as found.

---

## 0.36.0 (2026-11-19): a bare `CHECK` reaches every roll, `SKILL` is the narrow word, and ten minutes' rest lowers Fatigued by 1

Built from **Player's Handbook v4.25**, which did not move. Mike, of Frightened's three lines:
"is this redundance ... Since Defense rolls/thresholdes and Attack rolls/thresholds are checks
too?", then "Can't CHECK include ALL rolls/thresholds, but ATK and DEF just mean attack checks
and defense checks respectively?" Planned first; his decisions, by question: a bare `CHECK`
reaches every roll and Threshold; when one Condition or Talent has lines that both reach a roll
they count once, the stronger; and `SKILL` is the word for what a bare `CHECK` meant until now.
**One tag is new, `SKILL`, for the `bonus` kind; no rule kind and no hook point is.** Two cells
are printed below for him to change before the next content build. The Conditions sheet was
built as he saved it on the day (below); his four workbooks in progress were not converted,
built, staged or written. **Folded into the release on his word: ten minutes' rest lowers
Fatigued by 1**, as his reworded Fatigued row says (its own section, below).

| You write | It reaches |
|---|---|
| `[EFFECT CHECK: -N condition]` | Every roll and Threshold: Skill checks, Initiative, attacks, Defenses |
| `[EFFECT SKILL: 1 situation]` | Checks that are no attack and no Defense, and an Initiative rolled with a Skill |
| `[EFFECT ATK: -N condition]` | Attacks |
| `[EFFECT DEF: -N condition]` | Defenses |
| `[EFFECT INIT: 1 situation]` | Initiative |

`CHECK` with a target is unchanged: `[EFFECT CHECK: 1 condition, aid]` still names what is
rolled. `SKILL` takes no target.

| | 0.35.1 | 0.36.0 |
|---|---|---|
| A bare `CHECK` | Skill checks and Initiative | Every roll and Threshold |
| "Checks that are not attacks or Defenses" | A bare `CHECK` | `SKILL` |
| Frightened | Three lines: `DEF`, `CHECK`, `ATK` | Can be one line, `CHECK`. The three give the same numbers |
| Two lines of one Condition or Talent that reach one roll | Both counted, when their targets differed | Counted once: the strongest bonus and the strongest penalty |
| A bonus to every check, on a Defense rolled as a check (the Wind roll) | Not applied (an open decision) | Applied once, through the Defense's own number |
| The build, of a row whose lines meet on a roll | "takes both" | "only the stronger applies there" |
| A line already on a sheet that read "to Checks" | | Reads "to Skill checks", which is what it does |
| Sync content, of an Item it writes | Parsed the cell's text again on the client | Keeps the rules the build parsed |

**The cells.**

```
  Contract Literate   (data/talents_cultures.xlsx, Serrovane)
      [EFFECT SKILL: 2 condition; IF: CLAIM(noticing hidden clauses, traps or altered terms in an agreement)]

  Jack of All Trades  (data/talents_ancestries.xlsx, Human; when you write its cell)
      [EFFECT SKILL: 1 situation; IF: RANK(roll = untrained)]

  Frightened          (data/conditions.xlsx; optional)
      [EFFECT CHECK: -N condition]
```

**When each changes.** A line keeps the meaning it was read with until its cell is parsed
again, so nothing on the sheets changes the moment the code changes.

- **Contract Literate and Jack of All Trades** keep today's meaning until the next content
  build. If a cell still says `CHECK` then, it becomes an every-roll line. For Contract
  Literate that would offer its claim on attack and Defense rolls, and an armed pin could be
  spent by a foe's attack. Change the cell before that build. Sync content does not change
  them.
- **Frightened** was read again by the Conditions build of this release, its three lines
  unchanged. Its `CHECK` line is every roll now; each roll still takes -N once, so the numbers
  are the same. The build says the `DEF` and `ATK` lines can go. Writing the one line is
  optional.

**The Conditions sheet as built** (`node assets/build_all.mjs --conditions`, on the file as
saved at 14:44 on 2026-11-19): 26 Conditions, 13 rules on 7 rows.

- **Deafened** carries `[EFFECT IMMUNE: TRAIT(Auditory)]`, and counts as Off-Guard (its
  Includes cell). A Deafened creature is immune to Demoralize, Rally, Talk Them Down, Command
  the Field, Anticipate, Battle Cry, Bolster and Direct Animal, and takes Off-Guard's -2 to
  Evade and Guard.
- **Bound** writes `[X]`, so the sheet and the hover card name the Bind partner. **Controlled
  and Controlling** still write a bare X, and the build warns on both.
- **Reworded Effects**: Bound, Deafened, Dying, Fatigued, Frightened.
- **Fatigued's Effect now says "Reduce by 1 after every ten minutes of uninterrupted rest"**,
  where it said "Ends after ten minutes of rest". The system follows it from this release
  (the next section).

**Ten minutes' rest lowers Fatigued by 1.** Mike, asked whether the system should follow the
reworded row: "Yes, plan it". Planned first; his decisions, by question: a full night's rest
still ends Fatigued, and the change is folded into this release.

| | 0.35.1 | 0.36.0 |
|---|---|---|
| Ten minutes' rest, Fatigued 3 | Fatigued ends | Fatigued 2 |
| Ten minutes' rest, Fatigued 1 | Fatigued ends | Fatigued ends |
| A full night's rest | Fatigued ends | Fatigued ends |
| Vigor back from ten minutes' rest | level × Presence | The same |
| An adversary's Fatigued | Ends | Drops by 1 |
| The rest card | "Fatigued 3 ends with it." | "Fatigued drops from 3 to 2." or "Fatigued 1 ends." |
| An adversary's rest card | Public | The GM's alone, as its Wind and Fatigued cards are |

- **One press is one stretch of ten minutes.** Thirty minutes of rest is three presses, of the
  Overview's Ten minutes' rest or of the button on the Fatigued card, which can be pressed
  again. Each press gives the Vigor the book gives for ten minutes.
- **Wind checks start again sooner.** At Fatigued 3 nobody rolls Wind. One rest brings a
  fighter to Fatigued 2, so the next encounter's rounds ask for Wind checks again.
- **The Travel lock lasts longer.** A Fatigued member of the party can only Travel. At
  Fatigued 3 that now takes thirty minutes of rest to lift, where it took ten.
- **"Uninterrupted" is the table's word**, as "the ten minutes passed" already was. The system
  has no clock.
- **Found by the live drive and mended: an adversary's rest card was public.** Its Wind card
  and its Fatigued card go to the GM alone, but the card the button posted told the whole table
  that the adversary had rested and how winded it still was. It goes to the GM alone now. A
  player's character's card is public, as before.
- **The Fatigued row's Notes cell** still says "the rests that end it". If you want it to
  match: "The numbers are this row's lines. The maximum of 3, the Wind check, the rests that
  lower it (ten minutes, by 1) and end it (a night), and the lock to Travel are the system's."
- **Not built**: "unless otherwise specified" (Rage's "until you spend three actions to catch
  your breath", and waking Fatigued after sleeping in armor without Comfort, are the table's);
  Frightened and Slowed dropping by 1 at the end of each round, which their rows say and which
  is still done by hand; a button for a longer rest.

In the code: `FATIGUED_REST_STEP` and the pure `fatiguedAfterRest(value, stretches)` in
`module/config/load.mjs`; `restTenMinutes` in `module/documents/actor/rest.mjs`, which lowers
Fatigued through it and whispers its card by `tableFor`; `restForTheNight` unchanged but for
its card's words; `onWindRest` in `module/documents/cards/round.mjs`, its unreachable second
branch and the two language keys only it used taken out; twelve language strings reworded; two
Wind sentences in `assets/app_template.html` and one in `assets/build_phb.js` (the compendium
document is rebuilt by the next full build). The handbook says how Fatigued ends in its
Conditions table alone, which the sheet overrides, so no handbook change was made.

**The rulings** (366 to 368, 372 and 373 are Mike's; the rest are Claude's readings and his
to overrule).

- **366. A bare `CHECK` reaches every roll and Threshold** (Mike): Skill checks, Initiative,
  attack rolls, Defense rolls and Defense Thresholds, for a character and for an adversary.
  `ATK` and `DEF` are attack checks and Defense checks.
- **367. One Condition or Talent counts once on a roll** (Mike): of its lines that reach the
  roll, the strongest bonus and the strongest penalty. `CHECK: -1` beside `DEF: -2` gives
  Defenses -2 and everything else -1. Two Talents, or two Conditions, still add.
- **368. `SKILL` is the narrow word** (Mike): what a bare `CHECK` reached through 0.35.1.
- **369. A line keeps the meaning it was read with.** A rule stored before this release is the
  narrow scope still. It becomes every-roll when its cell is parsed again: a content build, the
  Conditions build, a change to the text in a world Item's Automation box, or a change to a
  custom effect row's text or label. Sync content never parses a cell.
- **370. An every-roll line reaches a Defense rolled as a check**, once, through the Defense's
  own number: the Wind roll's Endure, a Recovery, a Search with Awareness, the default
  Initiative. This settles the wide half of the question ruling 222 left open. A `SKILL` line
  and a bonus to a Maneuver made without its Item still stay out of those rolls.
- **371. A claim on a bare `CHECK` is offered on every roll**, attacks and Defense rolls
  included, and an armed one is applied to, and spent by, the next roll or Threshold read, a
  foe's attack among them. Write `SKILL`, or name a target, for a claim about one kind of
  check.
- **372. Ten minutes of uninterrupted rest lowers Fatigued by 1** (Mike, by the sheet's text).
- **373. A full night's rest ends Fatigued** (Mike, by question).
- **374. One press is one stretch of ten minutes**: each press restores level × Presence Vigor
  and lowers Fatigued by 1, for a character and for an adversary alike.

**Worth knowing.**

- **`SKILL` never reaches a roll made with a Defense's Constellation**: not a Search with
  Awareness, not the default Initiative, and so not an adversary's Initiative. A claimed
  `SKILL` line is still offered in such a roll's window. That is the behaviour of a bare
  `CHECK` until now, unchanged.
- **An every-roll line that asks about the roll's own rank** (`IF: RANK(roll = untrained)`)
  reaches checks, attacks and an Initiative rolled with a Skill, and no Defense: not a Defense
  roll, a Defense rolled as a check, or the default Initiative. The build warns. No cell is
  affected once Jack of All Trades is written with `SKILL`.
- **A line that is set aside still uses up what it carries.** Its `LIMIT` counts as used, and
  a ticked claim weaker than a standing line of the same Talent is spent for nothing. No cell
  on the sheets does either today.
- **One visible change from "once"**: ticking both offered boxes of one Talent on a single
  roll (Elven Poise, Bough Runner, Waterwise Balance) gives the stronger where it gave the sum.
  A roll is one Maneuver, so both should never have applied.
- **A GM's own world Items follow the same rules**: one with lines to two targets counts once
  on a roll from this release, and a bare `CHECK` on one becomes every-roll when the text in
  its Automation box is next changed.
- **The weapon row's number** now counts a Talent's standing line that reaches attacks, as the
  die always did. No Talent on the sheets has one today.
- **An adversary's "in effect" hints** list what counted: one line for a Condition, however
  many lines its row has. **An attack's card** lists the lines that counted too.
- **Three slips are told what to write**: a tag in a block of its own (`[SKILL 1 situation]`),
  a tag inside EFFECT with its colon lost (`[EFFECT SKILL 1 situation]`), and a comma with
  nothing after it (`[EFFECT CHECK: 1 situation, ]`), which is refused: with no target the
  line would have read as every roll.

**In the code.** `SCOPES` and `scopeReaches` in `module/rules/kinds/bonus.mjs`: the new scope
`rolls` for a bare `CHECK`, the unchanged scope `checks` for `SKILL`, and the hook's `source`
now the carrier alone (`rule:<carrierKey>`), so `resolveModifiers` keeps one carrier's strongest
bonus and strongest penalty. `skill` in `EFFECT_TAGS` and `MODIFIER_TAGS`
(`module/rules/effects.mjs`) and in `CONDITION_ROW_TAGS` (`module/rules/syntax.mjs`). An
every-roll line is counted once because the sheet's Defense pass folds it into each Defense's
stored modifiers, and a roll that rolls those asks only for what the moment adds. Mended with
it: `callHook` in `module/rules/engine.mjs` asks what the Defense pass asked, with no Item and
no roll's rank, so a one-roll effect is used up only by a roll that held its line; the
Threshold tooltip's list (`module/apps/actor-sheet.mjs`); `weaponNumbers`
(`module/helpers/actor-context.mjs`); an adversary's hint lists (`module/data/actor.mjs`);
`source` kept on a roll's extras and on a kept road roll, and handed back by `roadRoll`
(`module/dice/check.mjs`, `module/helpers/party.mjs`); `listed` on the result of
`SwCheck.resolveAgainst`, which the card prints; and **`swBuilt`**: Sync content passes it with
each source document it writes, and `SwItem#_preUpdate` then keeps the `system.rules` the build
parsed (`module/helpers/content-sync.mjs`, `module/documents/item.mjs`). In the build:
`overlappingLines` and its one warning in `assets/lib/conditions_build.mjs`, with its row and
the roll-rank warning's row in `assets/build_report.py`; the red-cell tool's hint for a tag with
its EFFECT or its colon lost (`assets/highlight_automation.py`). The smoke test no longer pins
the wording of a Condition's row (`assets/smoke_test.js`): it failed the day Fatigued was
reworded, and the sheet is the only authority for that text.

**Not built.** An every-roll line reading a Defense's rank for `IF: RANK(roll ...)`. `SKILL`
reaching checks rolled with a Defense's Constellation. The `REROLL` tag's own "any check", the
sheet's "Check bonus" field and the Initiative number shown outside an encounter, each as it
was. A warning for a Talent's cell whose lines meet on a roll (the build says so for a
Condition's row only). A `LIMIT` kept unused when its line is set aside.

**Reviewed.** Two independent readers, after the build passed its own checks. The reader of the
grammar, the build, the tests and the documents had twelve findings, none high; the reader of
the engine at run time had five, two of them medium. All are mended but the two stated above
(a set-aside line's `LIMIT` and claim; the roll-rank line on a Defense, which is now warned of).
The two medium ones:

- **Sync content parsed every cell again on the client** for each Item it wrote. Under this
  release's grammar that would have turned Contract Literate's stored narrow line into an
  every-roll line on whichever character's copy the sync happened to refresh, and not on the
  next. Sync content now keeps the build's rules.
- **A road roll kept as Initiative lost whose each bonus was** on the way back out of the
  record, so the recount could count two lines of one Talent that the check had counted once.

Also from the review: a message that says what to write printed `-1` where the author had
written `-N`; the build's warning missed a bare `CHECK` beside a line to one Constellation or
Maneuver, and every Defense beside `INIT`; its advice that "the other can go" was wrong for
`SKILL` beside `INIT` (a `SKILL` line does not reach the default Initiative), and is now said
only when one of the lines is a bare `CHECK`; an attack's card listed a line that the total
had set aside.

**Checked.** 259 self-test checks. `node --check` on every module. `node assets/build_all.mjs
--check`. The style check (one failure, the em-dash in Dwarf Lore B13 of
`data/talents_ancestries.xlsx`). The smoke test on the rebuilt app. The Conditions build on the
sheet as saved, compared row by row with the committed file. Live in the test world, Foundry
restarted first, a GM tab and a player tab:

- Frightened 2 on Tess: -2, once, on each Defense, a Skill check, the Wind roll, Initiative
  with Awareness and with Stealth, and the weapon row. On the Bandit: its Thresholds, its
  attack and its Athletics, with one hint line each. The same numbers for the row as shipped
  (three stored lines), as one line read now, and as three lines read again.
- A world Talent with `CHECK: 1` and `DEF: 2`: Defenses +2, Stealth +1, the weapon row +1, the
  Wind roll +2. One with `SKILL: 1`: Stealth +1 and nothing else. One with `CHECK: -1` and
  `DEF: 2, guard`: Guard +1, the rest -1.
- A claimed bare `CHECK` on a world Talent is offered in an attack's window; Contract
  Literate's shipped copy is not. Both are offered on a Skill check.
- After the review's mends, as the GM: a whole-document write with `swBuilt` keeps a stored
  narrow rule, the same write without it parses the text again (so the defect and the mend are
  both seen), and a save of another field parses nothing; `roadRoll` hands back each bonus's
  source; an attack's card with one Talent's +1 on the die and +2 at the pairing lists the +2
  alone and totals one more than the die; Frightened 2 again on Tess and the Bandit, the same
  numbers, and both left as found.

- The rest change, the tab reloaded first: Tess at Fatigued 3 and 2 Vigor, three presses of
  the Overview's button give Fatigued 2, 1 and none and 3, 3 and 2 Vigor, her Defenses and her
  weapon row following each step, and a fourth press says there is nothing to recover. A Wind
  card's Endure roll with the die pinned to a 1 made her Fatigued 2; the Fatigued card's button
  gave 1, then ended it, and was still there. A night's rest from Fatigued 2 ended it. At
  Fatigued 1 the party's Travel lock still holds (the function was asked; that world has no
  party). The Bandit, by the same Wind card and button: 2, then 1, then none; its rest card
  was public before the mend and is the GM's alone after it, and the player's client does not
  see it. As the player: the button on Tess's own sheet ended her Fatigued 1.

Not driven: a claim armed by its pin and spent by a foe's attack (covered by the self-test), a
kept road roll through the party sheet's own dialog (the function was called directly), the
party sheet itself for the Travel lock, and a table with no GM. The rest change had no second
reader: it is one line of arithmetic and its wording.

---

## 0.35.1 (2026-11-19): `[X]` in a Condition's text is the creature it is about

Built from **Player's Handbook v4.25**, which did not move. Mike, of Bound's Effect ("Your
implement is in a neutral Bind with X’s"): "Instead of "X" should we make it some sort of
variable? like $bind_partner?", then "There might be a day where I want to just have an "X"
somewhere though... I prefer some sort of character to proceed it, or since we use brackets for
automation, how about [X]". Planned first; his decisions, by question: the reference tables
print `[X]` as typed; when nobody is named it reads "that creature"; only `[X]` this release.
**This is text, not grammar**: no rule kind, tag, word or hook point is new, and the Automation
cell is untouched. The release carries the code alone: the four cells are printed below for him
to paste. None of his workbooks was written.

Through 0.35.0 the four rows that are about one other creature (their Takes is X) wrote that
creature as a bare letter, and nothing filled it in. Now a row writes `[X]` where the name
should appear.

| | 0.35.0 | 0.35.1 |
|---|---|---|
| The sheet's tooltip and the token's hover card | "X Controls your weapon." | "Tess Controls your weapon." |
| A Condition toggled from the token by hand | "X Controls your weapon." | "That creature Controls your weapon." |
| The journal, the web app, the compendium document | "X Controls your weapon." | "[X] Controls your weapon.", as typed |
| A bare X in a text | The creature, by convention | A letter, never filled in |

**The four cells to paste**, into the Effect column of `data/conditions.xlsx`:

```
  Bound          Your implement is in a neutral Bind with [X]’s. The Bind ends if either of you
                 Moves, Steps, or Recenters, or when either of you attacks.
  Controlled     [X] Controls your weapon. You have an Exposed Zone of [X]’s choice while the Bind
                 lasts, and your attacks with that weapon take a −2 Situation penalty.
                 Recenter ❶, Move, or Step to end it.
  Controlling    You Control [X]’s weapon: [X] has an Exposed Zone of your choice. You may Close ❶
                 on [X]. The Bind ends if a third party attacks you.
  Wrong-Footed   Off-Guard against [X] only.
```

Only the X’s change in the first three. Wrong-Footed’s "that creature" becomes `[X]`. Save,
double-click `sync_conditions.cmd`, then run Sync content in the open world.

**What you will see.**

- **Tess, in a neutral Bind with the Bandit**: "Your implement is in a neutral Bind with
  Bandit’s."
- **The Bandit, Controlled by Tess**: "Tess Controls your weapon. You have an Exposed Zone of
  Tess’s choice ..."
- **The Bandit, Wrong-Footed by Tess’s Feint**: "Off-Guard against Tess only."
- **A Wrong-Footed or a Bound toggled from the token by hand** names nobody: "Off-Guard against
  that creature only.", "That creature Controls your weapon."
- **The reference tables** print `[X]` as you typed it, under the row’s printed name:
  "Controlled [X]: [X] Controls your weapon."

**The rulings** (361 to 363 are Mike’s; 364 and 365 are Claude’s readings and his to
overrule).

- **361. `[X]` in a Condition’s text is the creature the Condition is about, and a bare X is a
  letter** (Mike). Only `[X]` this release: a Condition’s value and a Zone stay as prose.
- **362. The reference tables print `[X]` as typed** (Mike): the journal, the web app and the
  compendium document have no creature in mind.
- **363. When nobody is named it reads "that creature"** (Mike), with a capital where it begins
  a sentence.
- **364. Who X is.** For Bound, Controlled and Controlling it is the Bind partner, and only
  while the creature is in that Bind: one toggled from the token by hand names nobody. For any
  other row that takes X (Wrong-Footed today) it is whoever put the Condition on with a
  Maneuver. The name is the one the sheet already shows for that creature beside it (the Bind
  line, the "Applied" tag), printed as it stands.
- **365. Where it is read.** In the Effect and the Description of a row whose Takes is X, on the
  sheet’s Effects tab and the token’s hover card (which is also the limited sheet). On a row
  whose Takes is not X it prints as typed, and the build says so. A row that takes X and still
  writes a bare X with no `[X]` anywhere is told to write `[X]`; once it has one, a bare X beside
  it is taken as meant. Neither stops the build.

**Worth knowing.**

- **Nothing looks different until the four cells are changed.** Until then the build warns on
  Bound, Controlled and Controlling, and their tooltips read as before.
- **Players see the name on the hover card.** A Bind and a Condition a Maneuver applied are
  already public, so this shows nothing new.
- **A creature’s name is printed as it stands**, with no "the" in front: "a neutral Bind with
  Bandit’s". That is how the cards already name creatures.
- **Foundry’s own effect window is unchanged.** The description inside a Bind’s effect there
  keeps its built-in text.
- **The About sheet is yours.** One sentence to add under Effect: "Write [X] where the name of
  the creature the Condition is about should appear (a row whose Takes is X)."

**In the code.** `fillConditionText`, `hasConditionTextX`, `conditionTakesCreature` and
`CONDITION_TEXT_X` in `module/config/conditions.mjs` (pure, in the barrel); `conditionCreature`
and `conditionTexts` in `module/helpers/effects.mjs`, which `conditionInfo` (the tooltip) and
`glanceData` in `module/canvas/glance.mjs` (the hover card) both fill their text through before
they escape it; the two warnings in `buildConditions` (`assets/lib/conditions_build.mjs`), with
their rows in `assets/build_report.py`; one lang key, `STARWROUGHT.Conditions.unnamedCreature`.

**Not built.** `[N]` for a Condition’s value and `[Zone]` for a Zone. `[X]` naming anybody in
a reference table, or in a chat card (no card prints a Condition’s text). A second creature in
one Condition, or a choice of the token’s name over the sheet’s.

**Checked.** 249 self-test checks (one new, for the filling: every `[X]`, its possessive, a bare
X left alone, the fallback’s capital at a sentence start and nowhere else, a name never read
as a pattern; and four more assertions in the Conditions build’s check, for the two warnings
and a converted row); `node --check` on every module; `build_all.mjs --check`; the style check
(one failure, the em-dash in Dwarf Lore B13 of Mike’s uncommitted workbook); the smoke test;
and the Conditions build on the sheet as saved, which warns on the three rows still in the old
form and builds. **Live in the test world with a GM tab and a player tab**, Foundry restarted
for the 0.35.1 manifest, the four new texts given to the open world’s registry in memory with
no file written: a neutral Bind between Tess and the Bandit (both tooltips and both hover
cards), then Control (Controlling on Tess, Controlled on the Bandit); a Bound, a Controlled and
a Wrong-Footed toggled by hand on Wren ("that creature", with its capital); Tess’s Feint on
the Bandit through its card’s Apply button ("Off-Guard against Tess only."); and the same
hover cards read from a player’s seat. Found there and mended: the fallback read "the creature
that put it on", an older string of the sheet’s, where "that creature" was chosen. **Not
driven**: the journal page with `[X]` (it prints the sheet, which still writes the bare X); the
hover card on screen (its data was read; the hidden pane cannot hover). No independent review:
a small change, with two readers of one pure function.

---

## 0.35.0 (2026-11-19): immunity to a trait, and the Conditions sheet's two texts

Built from **Player's Handbook v4.25**, which did not move. Mike, revising
`data/conditions.xlsx`: "I am changing the name of the "Description" column to "Effect", and
added a "Description" column for flavor text, to bring it in line with other spreadsheets. I am
changing the name of Blind to Blinded. For automation, I want to add an automation to make the
person immune to attacks/spells/effects/etc. with the Visual trait. We already have [IMMUNE] in
automation grammar, so should we extend it to allow for adding of Traits in there?" Planned
first; his decisions, by question: the line is `[EFFECT IMMUNE: TRAIT(Visual)]` and a Condition
after `IMMUNE:` stays a bare word; immunity stops Maneuvers and attacks; the system says it and
goes on; on an attack the attacker's own side stands as rolled; the flavor shows in the journal
and on the sheet; and this release reads the line on a Condition's row only. **No rule kind and
no hook point is new**: the `prevent` kind reads one more form, and the `prevent` hook point is
asked one more question. The Conditions sheet was built as he last saved it. None of his four
workbooks in progress was converted, built, staged or written.

| You write, in a Condition's Automation cell | It means |
|---|---|
| `[EFFECT IMMUNE: TRAIT(Visual)]` | Whoever has this Condition is immune to anything with the Visual trait. |
| `[EFFECT IMMUNE: TRAIT(Auditory)]` | The same for Auditory. This is the line Deafened needs. |

| | 0.34.0 | 0.35.0 |
|---|---|---|
| The sheet's text columns | One, Description, the rules text | Two: Effect, the rules text, and Description, a line of flavor |
| A sheet with the new columns | Would have shipped the flavor line as every Condition's rules | Read as written; a sheet with no Effect column is an error that says what to rename |
| "You are immune to Visual effects" | Prose in the Blinded row | `[EFFECT IMMUNE: TRAIT(Visual)]`, read by the system |
| A Visual Maneuver used on a Blinded creature | Rolled and applied as on anyone | Rolled and paid for; the window and the card say the creature is immune; nothing lands on it |
| A Visual attack on a Blinded defender | Resolved as any attack | Resolved as rolled, with the note, no damage buttons, and no Zone of the defender's Exposed |
| A Condition's tooltip on a sheet | The one text | The flavor in italics, then the Effect |
| The journal's Conditions page | The one text | The flavor in italics above the Effect |
| The token's hover card, the web app, the compendium document | The one text | The Effect, as before |
| The row "Blind" | Named Blind | Named Blinded (the system's own name for it already) |

**What you will see at the table.**

- **A Maneuver with the trait, used on an immune creature.** The roll window says so before the
  roll: "Bandit is immune to Visual effects (Blinded). Nothing this does lands on Bandit." The
  check card carries the same line, and so does a request card that asks the target to pick a
  Defense or to roll. The roll is made and paid for as always, and what it puts on the roller
  still lands. Pressing "Apply to Bandit" applies nothing: a small card says the Bandit is
  immune and the button gives way. A result that would be given to an immune ally is refused,
  with the reason.
- **An attack with the trait, on an immune defender.** The defender still commits a Defense and
  the dice are still rolled. The result card says the defender is immune, shows no damage
  buttons and offers no Expose of the defender's Zone. Everything else stands as rolled: a Miss
  still Exposes the attacker, and a Guard still forms its Bind.
- **The sheets and the journal.** A Condition's tooltip on the Effects tab shows the flavor line
  in italics, then the Effect; under the row the line reads "immune to anything with the Visual
  trait". The Rules Reference journal's Conditions page shows the flavor in italics above the
  Effect.

**How a Maneuver's traits are read.**

- **Separate traits** (Calm Animal is Auditory and Visual): immune to either one is immune.
- **One trait written "Auditory or Visual"** (Captivate): immune only when immune to both. A
  Blinded creature that can hear is still Captivated.
- **A Maneuver performed as part of another** carries its parent's traits too (No Quarter is
  Visual, and performs Demoralize).

**What the build read from your sheet.** `data/conditions.xlsx` as saved on 2026-11-19, built
with `node assets/build_all.mjs --conditions`: 26 Conditions, every one with a Description and
an Effect; 12 rules on 6 rows (Blinded 1, Fatigued 2, Frightened 3, Off-Guard 2, Prone 2,
Supine 2); Supine still the one Condition the sheet makes; 22 rows listed in the reference
tables. Blinded's line reads. **Deafened's Automation cell is still `N/A`**, so a Deafened
creature is immune to nothing until its row carries `[EFFECT IMMUNE: TRAIT(Auditory)]`.

**The rulings** (350 to 355 are Mike's, by question; 356 is his choice with Claude's detail;
the rest are Claude's readings and his to overrule).

- **350. A Condition has two texts** (Mike). Effect is the rules text players read. Description
  is a line of flavor, as on the other sheets.
- **351. The flavor shows in the journal and on the sheet** (Mike): in italics above the Effect
  on the Rules Reference journal's Conditions page and in the tooltip on a sheet's Effects tab.
  The token's hover card, the web app and the compendium document keep the Effect alone.
- **352. The line is `[EFFECT IMMUNE: TRAIT(Visual)]`** (Mike). A Condition after `IMMUNE:`
  stays a bare word (`[EFFECT IMMUNE: prone]`), so no cell written before this release changes.
- **353. Immunity stops Maneuvers and attacks** (Mike).
- **354. The system says it and goes on** (Mike). Nothing is refused. The use is made and paid
  for, the window warns, the card says the creature is immune, and nothing lands on it.
- **355. On an attack the attacker's own side stands as rolled** (Mike): the Zone a Miss
  Exposes on the attacker, the Bind a Guard forms, the actions spent.
- **356. The line is read on a Condition's row only** (Mike's choice). Claude's detail: one
  trait to a line, and nothing after it (no `IF:`, `FOR:` or `LIMIT:`), as a Condition's other
  lines take nothing that asks about an owner. Written on a Talent, a Maneuver or a custom
  effect it is refused and told so. `IMMUNE: <Condition>` and `IMMUNE: expose` stay refused on a
  Condition's row: a Condition that another one counts as would still count, so it waits until
  that is settled.
- **357. Separate traits are alternatives for immunity; one trait written with "or" needs
  all of its parts.** Calm Animal (Auditory, Visual) does nothing to a creature that is only
  Blinded. Captivate ("Auditory or Visual") still works on it.
- **358. Immunity is judged when a thing would land.** The window and each card ask as they are
  made, a reroll's card among them, and the write asks again. A creature Blinded after the roll
  and before the button is immune; one cured in between is not. A request card that is still
  waiting is drawn again when a Condition comes to its target or goes. **There is no override**:
  while the creature has the Condition, Apply applies nothing however often it is pressed.
- **359. A Condition held only against one creature gives its immunity only against that
  creature.** A Condition a creature has through "Off-Guard against X" style inclusion is
  passed over when anybody else acts on it.
- **360. What "nothing lands" covers.** The lines of a Maneuver aimed at the target (`APPLY` and
  `REMOVE` with `target`), a result given to an ally (`GIVE`), an attack's damage buttons, and
  the Expose of the defender's Zone on a Hit. What the roll puts on the roller stands. An immune
  defender still commits a Defense and pays for the Reaction it answers with. A Maneuver
  performed as part of another carries its parent's traits. "Trait" and "Expose" are names a new
  Condition row may not take.

**Worth knowing.**

- **At the table today this is mostly the note.** No Visual or Auditory Maneuver on the sheets
  carries an `APPLY`, `REMOVE` or `GIVE` line yet, and no weapon, attack or spell carries either
  trait. The guards are built and tested for when they do.
- **Only Calm Animal triggers Blinded today.** Point Out and Glimmer target nobody, Captivate
  needs both senses gone, and No Quarter reaches its target through Demoralize.
- **Calm Animal cannot calm a Blinded animal**, though it is also Auditory. That follows from
  ruling 357.
- **There is no override, and the way round I described in the plan does not work.** The plan
  said that deleting the small "immune" card lets the table apply after all. The button does
  come back, but the press asks again and posts the same card. If the table rules that an
  immune creature is affected, take the Condition off, press Apply, and put it back. Deleting
  the small card helps only for a creature that was cured after the card was posted. Whether
  the GM should have an "Apply anyway" is an open decision.
- **Deafened needs its line**, and it will reach further than Blinded does: Demoralize, Rally,
  Talk Them Down, Command the Field, Anticipate, Battle Cry, Bolster and Direct Animal are all
  Auditory, so with `[EFFECT IMMUNE: TRAIT(Auditory)]` on the row none of them lands on a
  Deafened creature.
- **Tokens that already carry "Blind" keep that name** on the effect until it is toggled off
  and on. The rules read it as Blinded either way, and `blind` stays a word a cell can write.
- **The About sheet in the workbook is yours.** Three of its sentences describe the sheet as it
  was. Suggested wording:
  - "Description: one line of flavor. It shows in italics above the Effect in the Rules
    Reference journal and in the tooltip on a sheet's Effects tab. The system never reads it."
  - "Effect: the rules text players read: the tooltip on a Condition's row and on the token's
    hover card, and the reference tables."
  - In the Automation sentence, after "reads CHECK, ATK, DEF and INIT": "and IMMUNE for a trait
    ([EFFECT IMMUNE: TRAIT(Visual)]: whoever has the Condition is immune to anything with that
    trait)".
- **The Prone row still ends "or Roll Over to become Prone"**, which reads like a slip for
  Supine. It is now in the Effect cell.

**In the code.** `module/rules/kinds/prevent.mjs` (the `TRAIT(...)` form, stored as the kind's
own rule with `effect: "trait"`, `trait` and `name`; the hook's trait branch, and its passing
over a Condition held only against somebody else); `module/rules/immunity.mjs` (new and pure: a
thing's traits as groups of alternatives, which group is covered, the words);
`ruleTraitImmunity` in `module/rules/engine.mjs` and `traitImmunity`, `immunityNote` and
`immunityRecord` in `module/rules/prevent.mjs`, asking the existing `prevent` hook point with
the traits in `threat.traits`; the window (`#rollPlanned` in `module/documents/item.mjs`, `defendFromCard`), the card
(`immunityOf` in `module/dice/check/card.mjs`; `flags.immune`, `flags.itemTraits`,
`flags.usedOn`), the request card (`drawRequest`, drawn again by `conditionsMoved`), the write
(`applyOnce`, `giveOnce`), the attack (`AttackCoordinator.#resolvePairing`,
`SwCheck.resolveAgainst`, `position`) and the rerolls (`rerollCard` and `rerollCheck`, which
ask again); `conditionEffect` and `conditionFlavor` in `module/config/conditions.mjs` in place of
`conditionDescription`, so a reader that was missed fails loudly; `CONDITION_COLUMNS` and
`parse_conditions_workbook` in `assets/xlsx_to_trees.py`; `textsOf`, `listedRows`, `pageRows`
and `registryRows` in `assets/lib/conditions_build.mjs` (a file built before this release is
read as Effect with no flavor); the trait census in `assets/build_foundry.mjs`, which keeps one
list for immunities and one for `IFT: TRAIT(...)` lines, since the table compares them
differently.

**Not built.** `IMMUNE: TRAIT(...)` on a Talent, a Maneuver or a custom effect. `LIMIT`, `FOR`
and the other components after it. Several traits in one line. `IMMUNE: <Condition>` on a
Condition's row. A Maneuver whose whole use is a `MARK`, a `PERMIT` or a `SUBORDINATE` line
reaching an immune creature (Command the Field would still let a Deafened ally Move). Another
creature's aura or bonus whose carrier has the trait. Damage applied by hand from a damage
card. Marking a defender immune before it commits a Defense. What a Blinded or Deafened
creature itself cannot do, which is "what a Condition forbids" and still comes after Gain
Control's grammar.

**The review.** Two independent readers went through the finished change, one the runtime and
one the grammar, the build and the documents. Neither found a crash, a double application or
one client disagreeing with another. Fifteen findings, two of them medium; all are mended but
the three stated at the end.

- **The way round "no override" that I described does not exist** (medium). See Worth knowing.
  The documents now say what is true.
- **Two `TRAIT(...)` on one line were told to write what they had written** (medium), and on a
  Talent a wrong cell was told to write a second line that would then be refused. Any
  descriptor that begins the form is now told, in this order: where the form is read, one
  trait to a line, then the trait's name.
- **A rerolled attack card copied the first card's answer.** A defender made Blinded by mistake
  stayed "immune" on every reroll, with no way back to the damage buttons. A reroll asks again,
  as a Maneuver's reroll already did.
- **An adversary's Maneuver performed as part of another lost its parent's traits** on the way
  to the player's request, so nothing said the character was immune and the GM's Apply landed.
  The request carries one list of traits, which the window, the player's roll card and the
  adversary's result card all read.
- **A waiting request card's note was only as fresh as its last draw.** The card is drawn again
  when a Condition comes to its target or goes.
- **`TRAIT(visual effects)` was stored under a name that printed "immune to visual effects
  effects"**, and `TRAIT(Reach 5)` read as immunity to every Reach. A trait is named by one
  word, and the name prints with a capital however it was typed.
- **The build's census and the table disagreed about "Auditory or Visual".** The census counted
  it as carrying both traits for every line, while an `IFT: TRAIT(Visual)` bonus compares first
  words only. It keeps two lists now, each held to what the table compares.
- **The build report's rows for the new grammar messages could never be reached**: every
  automation line took one generic recommendation. A line now takes its own row's.
- **"Trait" and "Expose" were reserved by name but not by the id a name makes**, so a row
  named "Trai't" would have taken the word. Refused.
- Beside those: a reroll reads a withheld Threshold with the traits the first read had; the
  Control's Zone note no longer prints beside "no damage"; a creature rolled from its sidebar
  sheet with its own token targeted is no longer told it is immune to its own Maneuver; a check
  of the self-test that compared a value with itself now tests the journal page's rows; and two
  statements in the documents did not match the code.
- **Stated, not changed.** The note names the one token targeted when the Maneuver was used,
  whether or not the Maneuver is aimed at it: Rally, rolled with a Deafened foe still targeted,
  would say that foe is immune. The small "applied" card names the creature by its own name
  where the roll named no target. A second column of the sheet headed "Effect..." is ignored
  with no warning, as a second of any column is.

**Checked.** 248 self-test checks (the line on a Condition's row and every slip; a Blinded
creature immune to Visual and to nothing else; Captivate's "Auditory or Visual" needing both; a
Condition held against one creature; the Conditions build's two texts, the roster block left as
it was, the journal page's rows, and a file built before this release); `node --check` on every
module; `build_all.mjs --check`; the style check (one failure, the em-dash in Dwarf Lore B13 of
Mike's uncommitted workbook); the smoke test on the rebuilt app; and the Conditions build run
for real on the saved sheet, before the review and again after its mends. Row by row against
the committed text: 25 of 26 Effects are what the old Description was, and Blinded's is his
rewording; the roster block and the web app move in Blinded's row only; the journal's
Conditions page moves by the flavor lines and the new name, and its Exposed and Bind pages are
byte for byte what they were. **Live in the test world with a GM tab and a player tab, before
the review and again for its mends.** Before: Calm Animal on a Blinded Bandit (the window, the
card, a reroll); a world Maneuver with the Visual trait and an APPLY line (Apply applying
nothing and saying so, then applying once Blinded was taken off); the Bandit's Visual Maneuver
on a Blinded Tess, rolled by her player (the request card, her window, her roll card, the
Bandit's result card, the GM's Apply); a Visual weapon against a Blinded Bandit (the result
card with no damage buttons, a Miss still Exposing the attacker); the tooltip with the flavor
in italics; Captivate's trait giving a Blinded Bandit no immunity. After the mends: the new
messages on a Condition's row and on a Talent; a rerolled attack card still immune while the
Bandit was Blinded, and with its damage buttons and the Expose back once Blinded was taken off;
a waiting request card gaining and losing its note as Tess was Blinded and cured; the Bandit's
result card carrying the request's traits; Apply pressed twice on a still Blinded Tess posting
the same small card each time, and landing Frightened 2 once she was cured. **Not driven**: a
table with no GM connected; an adversary's Maneuver performed as part of another (no row has
one; mended by reading); a creature rolling with its own token targeted; a spell with the
trait (no spell ships enabled); the journal page on screen (read from the pack source).

---

## 0.34.0 (2026-11-19): a Maneuver's check is declared

Built from **Player's Handbook v4.25**, which did not move. Mike, of Gain Control and of new
Talents: "when I add new talents I don't want to hard-code what the check is. So wouldn't it make
sense if the check was also using automation grammar, as well as the success/failure effects?",
then "make sure there is room for the Checker to choose (eg Athletics or Acrobatics) or for the
Checked to choose". Planned first; his decisions, by question: the word is `CHECK` ("it might be
a roll performed by the actor if the actor is a PC, or it might be a roll performed by the target
if the actor is an NPC"); "'or' should always mean the actor being affected by the choice
chooses. So on the left side of the 'vs' the actor chooses. on the right side of the 'vs' the
target chooses."; the target chooses with buttons on a chat card; an adversary's Maneuver against
a player's character is rolled by the player "in this release because players ALWAYS roll vs.
NPCs"; and an adversary gets a typed number for each Skill. **One rule kind is new, `check`, the
twenty-fifth; no hook point is.** None of his four workbooks in progress was converted, built,
staged or written: the release carries the kind alone, and the cells are printed below for him
to paste. Of the pack content the Grammar journal moved.

Through 0.33.0 the check a Maneuver rolls was guessed by the build, from the row's Constellation
column and the words of its Effect. It is declared now, in one block on the Maneuver's own row,
beside its `REQUIRES` and `EFFECT` blocks:

| You write | It means |
|---|---|
| `[CHECK Athletics]` | Roll Athletics. The Threshold is typed when it is rolled. |
| `[CHECK Athletics vs Guard]` | Roll Athletics against the target's Guard. |
| `[CHECK Athletics or Acrobatics vs Guard]` | The one using the Maneuver picks Athletics or Acrobatics. |
| `[CHECK Athletics vs Evade or Guard]` | The target picks Evade or Guard. |
| `[CHECK relevant]` | Any Constellation, picked when it is rolled (Aid, Recall Knowledge). |
| `[CHECK relevant vs Guard]` | The same, against the target's Guard. |
| `[CHECK Crafting vs 15]` | Against a Threshold of 15, which the roll window can still change. |

| | 0.33.0 | 0.34.0 |
|---|---|---|
| What a Maneuver rolls | Guessed by the build from the Constellation column and the Effect's prose | The row's `[CHECK ...]` block; a row with none keeps the guess, and the build lists those rows |
| "vs. Evade or Guard" (Trip, Shove, Disarm, Grapple, Reposition) | Read as Evade alone | The target picks, by buttons on a card |
| A row naming two Constellations | Rolled nothing | The one using the Maneuver picks, in a short window with each total |
| A fixed Threshold ("typically 15") | Could not be said | `vs 15`: the roll window opens on it |
| A Relevant Check against a target | Never read a Defense | `[CHECK relevant vs Guard]` reads it |
| "vs Evade" against a target that cannot use Evade | Read against Awareness, with nothing said | Read against Evade, and the card and the roll window say it is unavailable |
| An adversary's Maneuver | Could only be shown from its sheet | A Use control; against a player's character the player rolls |
| An adversary's number for a check | None | A typed number for each Skill, and for Melee and Ranged; blank is 10; its Conditions move it |
| An adversary's row with APPLY lines | Applied nothing by degree | Applies from its result card, by the GM's button |
| The Maneuver's window | Three check fields | The declared check in words, the three fields locked while a block stands |

**What a player and a GM see.**

- **A character, one Constellation, one Defense**: as before.
- **`Athletics or Acrobatics`**: a short window lists only those, each with its total. Then the
  roll.
- **`vs Evade or Guard`, one token targeted**: a card, "Tess uses Trip (Athletics) on the
  Bandit", with an Evade button and a Guard button. Only the target's player may press one; the
  GM presses for an adversary or an absent player. An answer card follows ("The Bandit answers
  with Guard") with a Roll button for Tess's player. The roll and its result are the normal
  check card, with its APPLY buttons and rerolls.
- **An adversary on a player's character**: the adversary pays, and a card, "The Bandit uses
  Trip (Athletics) on Tess", has a Roll Evade and a Roll Guard button for Tess's player. She
  rolls that Defense against the Bandit's Athletics number, which stays the GM's to know. A
  second card follows, spoken by the Bandit: its Trip read from her roll (her Failure is its
  Success), the Maneuver's result row marked, and the APPLY buttons for the GM.
- **An adversary on an adversary, or with nobody targeted**: the GM rolls for it, in one window
  that also asks the target's Defense when the row names two. The die's bonus is the typed
  number less 10. The window answers only for a creature no player owns; a target a player
  owns that is no character, or an adversary used by a player who owns it, goes by the card.
- **The adversary sheet** has a Checks block (the typed number, and the one in effect beside it)
  and a Use control on each of its own Maneuvers.

**The rulings** (337 to 341 are Mike's, by question; the rest are Claude's readings and his to
overrule).

- **337. The word is `CHECK`** (Mike). It does not say who rolls, which is the point: a player
  rolls it for a character and against an adversary. `[CHECK ...]` is a block of its own, with
  no `EFFECT` and no colon; a bonus to checks stays `[EFFECT CHECK: 1 condition, aid]`. Each
  form written the other way is told the right one.
- **338. `or` means whoever is affected chooses** (Mike). Left of `vs` the one using the
  Maneuver picks what is rolled; right of `vs` the target picks the Defense it is read against.
- **339. The target chooses with buttons on a chat card** (Mike). No window opens on another
  player's screen, and the pick is public.
- **340. Players always roll against adversaries** (Mike). When an adversary uses a Maneuver
  with a check on a player's character and the row names a Defense, the player rolls that
  Defense as a check against the adversary's number, and the Maneuver's result is that roll
  read from the other side: a Critical Success is its Critical Failure, a Success its Failure,
  a Failure its Success, a Critical Failure its Critical Success.
- **341. An adversary has a typed number for each Skill** (Mike). Blank reads as 10. Claude's
  additions: Melee and Ranged have one too; a Defense on the left of `vs` reads the adversary's
  typed Defense Threshold; the number is moved by its Conditions as its Thresholds are (0.33.0),
  with the one in effect shown beside the typed one; and when the GM rolls for it, the die's
  bonus is the typed number less 10.
- **342. The block is the word.** A row with a block rolls what the block says, whatever its
  Constellation column and its Effect say (the build warns when they disagree). A row with none
  rolls what the build guessed, as before. One block a row: two is an error.
- **343. The user picks first, and the target answers knowing the pick.** That is the order of
  an attack: declare, then defend. The request card names the Constellation rolled.
- **344. Nobody is asked when the target can use exactly one of the Defenses named.** That one
  is read. (Only Evade can be unavailable today: Grabbed, Restrained.)
- **345. A row that names one Defense reads that Defense, even when the target cannot use it**,
  and the card and the roll window say so. Through 0.33.0 "vs Evade" against a Grabbed target
  was read against Awareness with nothing said, the one place left where the system chose a
  Defense by itself (ruling 159).
- **346. Nothing is paid until the roll.** A request nobody answers costs nothing. The user's
  side can Withdraw it before an answer stands. It lapses when the Combat it was made in ends.
  It gives one roll. It stands after the user's Opportunity has ended, and the roll then asks no
  second leave; one begun on the GM's leave outside the user's Opportunity spends that leave
  when the roll is made. A Maneuver Prepared at three actions stays Preparing until that roll,
  and its Finish posts one request at a time, tied to that preparation. An adversary pays when
  its request goes out, as its Gain Control does, and its Prepared Maneuver is finished then. A
  Reaction pays at the click, as it always has, so one whose check waits on its target has
  paid before the request.
- **347. An answer is a card, and the first valid one in the chat log stands.** Nothing is
  written to a request after it is posted, so a reload, a second client and a late press all
  read one record. A request counts only from the GM or an owner of the creature using the
  Maneuver; an answer only from someone who owns the target, or from the GM; a roll only from
  the side that should have rolled, and only the first (a second roll for one request counts
  for nothing, and its card says so). With no GM connected, a request to an
  adversary waits for one, and says so.
- **348. An adversary's result is its own card.** The GM's client posts it as the player's roll
  arrives (a button on the player's card posts it when no GM was connected). It is spoken by the
  adversary, carries the Maneuver's result rows, and its APPLY buttons are the GM's. A reroll of
  the player's roll posts a new result, which replaces the first and takes back what the first
  put on the adversary itself.
- **349. Where the block is read, and where it is not.** On a Maneuver's own row alone. Refused
  on an Activity and an Endeavor (an Activity's own columns stay the source), on a Talent, and
  for a Lore or the Origin on the left. Warned about on a row the system runs itself (Strike,
  Gain Control, Recenter, Reload, Pass, Raise a Shield) and beside a line that takes the whole
  use (`MARK`, `PERMIT`, `SUBORDINATE`), where nothing reads it. A row the system only pays
  for another way (Leap, whose cost is the drag's) is still used from its row and does roll a
  declared check. A Maneuver performed as part of
  another whose check needs the target to choose is refused at use, with the reason. A fixed
  Threshold is what the window opens on and can be changed there. An adversary's public card
  never prints another adversary's Threshold, though the GM is the one rolling.

**The cells to paste.** The rows of `data/actions_maneuvers.xlsx` whose check the build still
guesses, each with the block that says it (also in `AUTOMATION_GRAMMAR.md`, section 5). Paste
the block into the row's Automation cell, beside what is there.

```
  Aid                                         [CHECK relevant vs 15]
  Recall Knowledge                            [CHECK relevant]
  Seek                                        [CHECK Awareness]
  Balance                                     [CHECK Acrobatics]
  Tumble Through                              [CHECK Acrobatics vs Awareness]
  Calm Animal, Direct Animal                  [CHECK Animal Handling vs Guard]
  Climb, Swim                                 [CHECK Athletics]
  Disarm, Grapple, Reposition, Shove, Trip    [CHECK Athletics vs Evade or Guard]
  Reliable Anchor, Rescue Haul                [CHECK Athletics vs 15]
  Brace an Object, Field Patch                [CHECK Crafting]
  Rally, Command the Field                    [CHECK Diplomacy vs 15]
  Talk Them Down                              [CHECK Diplomacy vs Guard]
  Feint                                       [CHECK Guile vs Awareness]
  Anticipate                                  [CHECK Insight]
  Demoralize                                  [CHECK Intimidation vs Guard]
  Stabilize                                   [CHECK Medicine]
  Bolster                                     [CHECK Performance vs 15]
  Captivate                                   [CHECK Performance vs Awareness]
  Hide, Sneak                                 [CHECK Stealth]
  Find Footing                                [CHECK Survival]
  Disable Device, Pick Lock                   [CHECK Thievery]
```

Ten of these change what the build reads today. Trip, Shove, Disarm, Grapple and Reposition say
"Evade or Guard" and are guessed as Evade alone; with the block the target picks. Calm Animal and
Direct Animal say "against the animal's Guard", which the guess does not catch, so today no
Defense is read; with the block a targeted animal's Guard is. Rescue Haul says "an Athletics
check" and its Constellation column says Cairnward, so it is guessed as a Cairnward check; the
block says Athletics. Hide and Sneak are guessed as against one target's Awareness; `[CHECK
Stealth]` stops that. Aid, Rally, Command the Field, Bolster and Reliable Anchor name a
Threshold ("typically 15"), which the roll window then opens on. Seek (against Stealth),
Anticipate (against Guile), Stabilize (10 + Dying + Wounds) and Hide and Sneak (each watcher's
Awareness) are read against something the block cannot say yet, so their blocks name what is
rolled and the Threshold is typed. Gain Control's cell stays `N/A` this release: the
system runs it.

**Worth knowing.**

- **An adversary uses only Maneuvers it owns.** To let the Bandit Trip, drag Trip from the
  compendium onto it. Its sheet does not list every Basic Maneuver as a character's does.
- **Nothing fills an adversary's numbers.** They are typed on each adversary; blank is 10.
- **Two cards when a player rolls for an adversary's Maneuver**: the player's roll, then the
  adversary's result.
- **With no token targeted** the Threshold is typed, as before. One target at a time.
- **The three check fields on a Maneuver stay**, for a row with no block and for a world Item
  made by hand; they are locked while a block declares the check.

**In the code.** `module/rules/check.mjs` (pure: `readCheck`, the words, `planOf(rules,
stored)`, the one reading of what a Maneuver rolls) and `module/rules/kinds/check.mjs` (a
wrapper with no hook, as `requires` is: a `use` hook would send the row down the path that never
rolls); `splitAlternatives` in `module/rules/syntax.mjs`, shared with `requires`; `system.checkPlan`
derived on the action model; `SwItem#startCheck`, `#rollPlanned`, `resumeCheck` and
`#startAdversaryCheck` in `module/documents/item.mjs`; `pickConstellation({ only })` split out of
`rollRelevantCheck`; `module/rules/check-request.mjs` (pure: which answer is valid, which stands,
the request's state, the reading from the other side, an adversary's number) and
`module/documents/cards/check-request.mjs` (the request, answer and result cards, modelled on the
Gain Control request); `module/apps/check-picker.mjs` (the GM's one window for an adversary);
`system.checks`, `checkBase` and `checkNumber` on the adversary's model; `readTargetThreshold`
told which Defenses the row names; `settlePreparation` on the Actor; `checkOf` in
`assets/build_foundry.mjs` reading the block first, with the build's new messages in
`assets/build_report.py`.

**Not built.** An `ALTER` of a Maneuver's check. Several targets from one use. A Constellation
that is no Defense on the right of `vs` (Seek against Stealth, Anticipate against Guile). A pick
kept secret from the other side. A Maneuver performed as part of another whose check needs the
target to choose. A Talent carrying `CHECK` itself (a Talent that needs a roll still grants a
Maneuver row). An adversary's own Talents and bonuses on its number. Gain Control in the grammar,
which is the next step and needs one new word for Bind results; after it, the words for what a
Condition forbids and how it fades.

**The review.** Two independent readers went through the finished change, one the runtime and
one the grammar, the build and the documents. Nineteen findings, one of them high; all are
mended but the three stated at the end.

- **A request card's author was never checked** (high). A player could post a request in an
  adversary's name against their own character, then a roll for it, and the GM's client would
  post the adversary's result and land its own lines with nobody pressing anything. A request
  now counts only from the GM or an owner of the creature using the Maneuver (`validRequest`),
  a result is posted only for such a request, and a roll, a payment and a request are refused
  to anyone who does not own the creature (an Observer could press an adversary's Use control).
- **An adversary's Prepared Maneuver against a player's character stayed Preparing for ever**:
  only a roll of its own settled it. It is finished as its request goes out.
- **Who picked a Defense went by the Actor's type.** A player-owned adversary's window asked
  its player for the GM's creature's Defense, and the GM's window answered for a companion a
  player owns. The one window now answers only for a creature no player owns; the rest go by
  the request card. A player-owned adversary outside its Opportunity passes the gate as it pays.
- **The GM's client did not ask whether a roll was the request's one roll.** Two presses in one
  moment each got a result; a roll whose window stood open over a Withdraw went through. A
  second roll now counts for nothing and its card says so, and the request is asked again as
  the die is thrown.
- **A Prepared Maneuver's request was not tied to its preparation.** Finish pressed twice posted
  two, and a card left from an earlier preparation could finish a later one in the Opportunity
  it was Prepared. The request's id is kept on the preparation, and Finish posts one at a time.
- **A request recorded the Combat on the posting client's screen**, so one made while the GM
  viewed another Combat never lapsed. It records the Combat its user is fighting in.
- **A player rolling a Defense the row names alone was not told it was unavailable.** The window
  and the card say so, as a character's own use does.
- **A rule's reroll button on an adversary's result card** would have thrown a die with no
  Threshold and wiped the result. It is not offered, and refused.
- Beside those: an answered Defense stays the one read if the target can no longer use it; a
  Threshold typed in the picker stands over a caller's; and the adversary sheet lists a
  Constellation one of its own Maneuvers rolls (a Combat Style), which otherwise read 10 always.
- **`[EFFECT: ...]`, `[SPEED: 6]` and `[TRAIT: Human]` were told to wrap themselves in EFFECT**,
  two of them cells in the current data, which also took their reading from the red-cell tool.
  Only a word that is an effect tag, and no feature keyword, is told so.
- **A bonus to checks written with a slip was sent the wrong way**: `check 1 condition, aid` was
  told the block, and on a Talent `[CHECK 1 condition, aid]` was told to move to a Maneuver's
  row. The bonus's shape is now asked first, wherever a `CHECK` is read.
- **Three of the build report's new rows could never be reached** (the build's two CHECK
  failures and its summary print with no WARNING in front).
- **The self-test read `actions.json`** and would have stopped every build over a Maneuver named
  with "and" or "against". It asks the Constellations alone, and a missing file is no failure.
- **Pasting the printed cells would have left three standing warnings** (Rescue Haul, Hide,
  Sneak): the block and the guess are now compared only where both speak.
- **"Its CHECK block is read by nothing" was false for a row another act pays for** (Leap): such
  a row is used from its row and rolls. Only a built-in is told so.
- **"Six rows change" undercounted.** Ten do; Calm Animal and Direct Animal were not named.
- A lone bad number (`vs -5`) was told a number "stands alone"; an Activity was told to declare
  a block the build then refuses; a Constellation named with "and" could not be written; and
  six statements in the documents did not match the code.
- **Stated, not changed.** The degree on a player's own roll card is taken as the card says it,
  as a player's own roll always is. A Reaction pays at the click, before its request. A
  player-owned adversary or companion was mended by reading and not driven live.

**Checked.** 245 self-test checks (ten for the kind: every form, every slip, the plan, the
build's census, who may post a request, who may answer, which answer stands, the reading from
the other side, an adversary's number); `node --check` on every module; `build_all.mjs --check`;
the style check (one failure, the em-dash in Dwarf Lore B13 of Mike's uncommitted workbook); the
smoke test on the app; and `build_foundry.mjs --no-compile`, where one document moves, the
Grammar journal: the 120 action documents are byte for byte what they were, so no row's guessed
check changed. **Live in the test world with a GM tab and a player tab, before the review and
again for its mends.** Before: the plan on world Items and the grammar's errors on the Item
window; Trip with `vs Evade or Guard` from request to answer to roll to "Apply to Bandit:
Prone"; a second roll refused; a Grabbed target not asked, and "vs Evade" staying on Evade with
its note; the short picker for two Constellations; the Bandit's Trip on Tess rolled by her
player, the result card from the GM's client, a reroll replacing it; the Bandit against a second
adversary in the GM's one window; nothing paid until the roll; Disarm Prepared at three actions
through Finish, request, answer and roll; a player's seat (an adversary's buttons hidden, a
forged answer ignored, the Threshold withheld); a reload in the middle of a request; `vs 15`;
`relevant vs Guard`; Withdraw; no target; two answers; a request lapsing with its Combat. After
the mends: the forged request and roll doing nothing on the GM's client; a roll made after a
Withdraw refused at the die; a second roll card getting no result and saying so; a reroll still
posting a new result that replaces the first, and the result card itself refused a reroll; a
request recording the Combat its user fights in while the GM views another; Finish pressed twice
posting one request, a card left over from an abandoned preparation unable to finish the next,
and the roll settling the preparation; an adversary's Prepared Maneuver finished as its request
goes out; a Grabbed Tess rolling "vs Evade" for an adversary's Maneuver with the note in the
window and on the card; a character's request paid once, at the roll; the adversary against an
adversary after the rework (the window opening on nothing, "Athletics +4", no Threshold
printed); and the adversary sheet listing Archery for a Maneuver of its own that rolls it. **Not
driven**: a table with no GM connected; a player-owned adversary or companion; a rule's reroll
button on a requested roll; two real windows of one player rolling in the same moment (a second
card stood in for it).

---

## 0.33.0 (2026-11-18): the Conditions workbook

Built from **Player's Handbook v4.25**, which did not move. Mike: "can we build a
conditions.xlsx that includes every condition, and the automation effects (if any) of it?",
then "Yes, the source". Planned first; his decisions, by question: the workbook is the only
authority for a Condition's text; a Condition's lines move adversaries' numbers too; Conditions
only for now (no named Effects sheet); a new row makes a new Condition; Drop Flat keeps its +4
alone against the attack that triggered it; and 0.32.1 was committed first. **No rule kind and
no hook point is new.** None of his four workbooks in progress was converted, built, staged or
written. Of the pack content the Rules Reference journal (its Conditions page) and the Grammar
journal moved.

`data/conditions.xlsx` is the only source for what a Condition says and does. It was filled once
from the handbook's v4.25 Conditions table (22 rows, Supine among them) and the four Conditions
the system has and the table does not (Concealed, Hidden, Undetected, Dead). One row for each:
Condition, Takes, Description, Includes, Automation, System, Listed?, Icon, Notes.

| | 0.32.1 | 0.33.0 |
|---|---|---|
| What a Condition does | Written by hand in four files, for three Conditions | The lines of its row, read by the rules as a Talent's are |
| A Condition's text | Twice: the system's strings and a hand-kept list for the web app, the compendium and the journal, which disagreed | The row's Description, everywhere |
| Off-Guard, Frightened N, Fatigued N on a character | Hard-coded | The same numbers, from the sheet (checked number for number) |
| Prone | Changed no number | Off-Guard; -2 Situation to attacks; +2 Situation to Evade against a ranged Attack |
| Grabbed, Restrained, Blind, Unconscious | Did not make a creature Off-Guard | They do: each counts as what its row includes |
| Supine | A named Effect, a label | A Condition, on the token palette, with Prone's lines |
| Wrong-Footed | Did nothing | Off-Guard against the creature that put it on, and nobody else |
| An adversary under a Condition | Its numbers never moved | Its Thresholds, its attacks, its own die and its Initiative move; its sheet shows the typed number and the one in effect |
| A new Condition | A change to the code | A new row |
| Drop Flat | Prone at the reveal (which changed nothing) | +4 alone on that attack; Prone once it has resolved |
| A reroll against a hidden Threshold | Read the creature as it stood at the reroll, with no Threat | Meets the number the first die met |
| A rerolled Strike with a bonus against that defender | Listed the bonus twice and left it out of the total (since 0.31.0) | Listed once, and counted |

**The rulings** (322 to 324, 330 and 336 are Mike's, by question; the rest are Claude's
readings and his to overrule).

- **322. The workbook is the only source for a Condition** (Mike: "The workbook"). The handbook's
  Conditions table is where it was first filled from and is no longer what the system follows.
  A change to a row is the Conditions build's and never a handbook sync; no redline is proposed
  for one. The HANDBOOK RULE has a fourth part.
- **323. A new row makes a new Condition** (Mike). Its id is its name's letters and digits; its
  static status id is a hash of the id alone, so adding a row never moves another's. The build
  prints `NEW CONDITION: "<Name>"` every time. A name may not be, or begin with, a word a
  `[REQUIRES ...]` block reads as something else. A row deleted is gone at the next build,
  except the Conditions the system itself has: the build refuses a sheet that leaves one of
  those without a row.
- **324. A Condition's lines act for whoever has it, adversaries too** (Mike). So a row reads
  the four modifier tags (`CHECK`, `ATK`, `DEF`, `INIT`) and, after `IFT:`, only what the attack
  answered is (`RANGED`, `MELEE`, `BLOW`, `BLAST`, `BLIGHT`, `BEGUILEMENT`, `TRAIT(...)`).
  Everything that asks about an owner is refused by name (`IF: RANK`, `FOR:`, `IF: ALLIES`, `IF:
  SEEN`, `LIMIT:`, `IF: CLAIM`, `IFT: MARKED`, `EFFECT(...)`), with every other tag and every
  feature block. An adversary's own Talents stay unread, as they always were.
- **325. Includes: a Condition that includes another IS that Condition, once.** Prone includes
  Off-Guard, so a Prone creature takes Off-Guard's lines once however many ways it came to be
  Off-Guard, `[REQUIRES off-guard]` holds for it and `IFT: EFFECT(off-guard)` holds against it.
  It goes down the chain (Restrained, Grabbed, Off-Guard; Unconscious, Prone, Off-Guard).
  `REMOVE: off-guard` does not stand a Prone creature up. `APPLY` and `REMOVE` still act on the
  status itself.
- **326. `-N` is the Condition's own value.** `[EFFECT DEF: -N condition]` on Frightened is -2 at
  Frightened 2. Read only on a row whose Takes is N; refused on a Talent, a Maneuver, a custom
  effect, and a row that takes no value.
- **327. A first Torso Wound and the Torso's Critical Hit effect count as Off-Guard** through the
  Off-Guard row, as they did in code. New with it: such a creature is Off-Guard to
  `EFFECT(off-guard)` and `[REQUIRES off-guard]` too, which it was not.
- **328. `against X`.** An inclusion written `Off-Guard against X` (Wrong-Footed's) holds only
  against the creature that put the including Condition on with a Maneuver's `APPLY`, and to
  nobody else: read where the roll's other party is known (the Threshold that creature's attack
  is read against) and never in the number on the sheet. A Wrong-Footed toggled from the token
  palette names nobody and counts as nothing more. One creature at a time: the last to apply it.
- **329. The row is the word, and the old numbers are a fallback for a world with no rows.**
  Once a row describes a Condition, the row says what it does: its lines, or nothing at all when
  its cell is blank or `N/A`, even for Off-Guard, Frightened and Fatigued. Only while NO row
  describes one of those three (the Conditions file could not be read) do the numbers the system
  had for it stand. So nothing ever counts twice, a world with no Conditions file is 0.32.1,
  and a character and an adversary never disagree about a Condition.
- **330. Drop Flat: the +4 alone** (Mike). Prone goes on once the pairing has resolved, never
  at the reveal, so the attack that triggered Drop Flat meets the +4 and nothing of Prone's.
- **331. An included Condition is whose its includer is.** An Off-Guard that comes from a Prone
  you applied counts as yours for `EFFECT(off-guard, mine)`.
- **332. Unconscious can still be applied by a Maneuver.** It is not one of the Conditions the
  system alone may put on (`SYSTEM_CONDITIONS` stays the eight).
- **333. Supine is a Condition.** A cell parsed while it was a named Effect (0.32.1) means the
  Condition wherever the system reads it, with no rewrite, and an effect left on a creature
  from then is turned into the Condition's own the first time the world loads.
- **334. A Condition's lines have no On / Skip / Off.** The Condition is the switch. The Effects
  tab lists the lines under the Condition's row, read-only.
- **335. An adversary's numbers: typed, and in effect.** The field on its sheet is the number the
  GM typed and is never written from the number in effect, which is shown beside it. A reroll
  meets the number the first die met: the card keeps the attack answered and what the
  Conditions of the creature on the other side were worth then, an adversary's or a character's
  (a character who Dropped Flat is Prone by the time of a reroll, and the first die met the +4
  alone). An adversary's Initiative is read as a character's default one is, an Awareness roll;
  its Gain Control takes the lines a check takes, as a character's does.
- **336. Conditions only, for now** (Mike). No sheet for named Effects in this release.

**In the system.**

- `module/config/conditions.mjs` is a live registry: the built-ins stay in code, and
  `registerConditions(rows)` rebuilds from them plus the workbook's rows, refusing a row it
  cannot take and changing nothing when it does.
- `module/rules/condition-set.mjs` (new, pure) says what a creature has: its statuses closed
  over what each includes, Off-Guard for its Torso, and the "against X" ones kept apart.
  `effectList`, the Maneuvers tab's situation and "Evade unavailable" read the same answer.
- `collectRules` adds one carrier for each Condition a creature has that carries lines, so the
  `bonus` kind's existing `modifiers` hook applies them. `conditionModifiers` is the same held to
  the Conditions alone, for an adversary's numbers and a character's weapon rows.
- The three hard-coded blocks (`data/character/defenses.mjs`, `dice/check/modifiers.mjs`,
  `data/character/offense.mjs`) stand only while no row of the workbook describes their Condition.
- The client reads `content/conditions.json` at startup, always past the cache, rebuilds the
  token palette, and prepares again every creature that has a Condition, on every scene. Sync
  content reads it again and tells every other connected client to; and when the Conditions are
  all that moved, the GM's next load tells them without a question (the world remembers which
  build it last announced, the world setting `conditionsBuild`). A file that cannot be read is
  said in a notice that stays, to the GM and to a player whose client could not read it.
- A weapon row on the character sheet now counts the standing attack lines of the Conditions the
  character has (Frightened's -N was on the die and not on the row).

**The pipeline.** `assets/make_conditions_xlsx.py` scaffolded the workbook once and refuses to
run over it. `xlsx_to_trees.py` knows the workbook by its `Conditions` sheet and stages its rows;
`assets/lib/conditions_build.mjs` reads the cells, registers them and builds
`assets/conditions.json` and the roster's `conditions` block, which `parse_rules.mjs` writes
together and only when the whole sheet reads. `node assets/build_all.mjs --conditions`
(`sync_conditions.cmd`) builds this workbook alone. The style check, the red-cell tool and the
build report know it.

**Worth knowing.**

- The handbook's Prone row ends "or Roll Over to become Prone", which reads like a slip for
  Supine. It was copied as written; the sheet is where to mend it.
- Supine's -2 to attacks has no exception for melee Attacks against adjacent creatures, and
  Supine does not stop movement: the grammar has no word for either yet.
- Frightened and Slowed still do not drop by 1 each round; Stunned, Heedless and Deafened still
  do nothing. Words for what a Condition forbids and how it fades are the next release.
- `N/A` on a row means the Condition changes no number, Off-Guard, Frightened and Fatigued
  included (ruling 329). Their old numbers come back only when the workbook cannot be read.
- A creature that has two Conditions takes the lines of both: one that is both Prone and Supine
  (an Unconscious creature laid on its back; both toggled from the token) takes -2 to attacks
  twice. Drop Prone and Drop Supine each take the other off, so a Maneuver never leaves both.
- `IFT: RANGED` is a ranged Blow. Prone's +2 Evade does not reach a Blast thrown from range.
- "Against X" is the creature that applied the Condition, by its own identity: a Feint rolled
  from an adversary's sheet in the sidebar and not from its token names another body.
- "Blind" and "Deaf" are now names of Blinded and Deafened, so a hand-made effect merely called
  either is read by nothing.
- An adversary's printed Attack Threshold, its Intercept and its Initiative use the number in
  effect.

Verified: `node assets/test_rules.mjs`, 235 checks (eight new, in the section "The Conditions
workbook": the registry, a Condition's row and `-N`, what a creature has, the carrier, a stored
name read as the Condition, and the build's reading of the staged rows); `node --check` on all
178 modules; `node assets/build_all.mjs --check`; the style check (one failure, the em-dash in
Dwarf Lore B13 of Mike's uncommitted workbook); the smoke test on the rebuilt web app (SMOKE
CLEAN); `node assets/build_all.mjs --conditions` run for real, with no other workbook opened
(the Rules Reference journal and the Grammar journal are the only pack documents that move; the
red-cell tool finds no unreadable cell on the Conditions sheet). The full pipeline's own path
through the Conditions step, which cannot be run on Mike's sheets in progress, was run in a
scratch copy of the generated files: the lenient parse wrote the same `conditions.json` and
roster and the same rules for every tree (the eight unread cells' stored messages aside, which
list today's tags); the strict parse stopped on those eight cells with nothing written; and a
slip put into the staged sheet left `conditions.json` and the roster as they were, as a warning
in the lenient run and as a failure in the Conditions run. And live in the test world on
0.33.0, Foundry restarted first, with a GM tab and a player tab:

- **Number for number.** Tess's four Defense Thresholds and her attack, check and Initiative
  previews (with Awareness and with Stealth) were read with the workbook's rows registered and
  with the registry put back to the system's own, under no Condition, Off-Guard, Frightened 2,
  Fatigued 2, a Torso Wound, and Off-Guard with a Torso Wound and Frightened 1 together. Every
  number agreed in every case.
- **The Bandit.** Prone: Evade 13 typed, 11 in effect; Guard 12, 10; its Club 14, 12; against a
  ranged Attack its Evade read 13 and its Guard 10. Frightened 2 on top: 9, 8, 12 and 9 on the
  four, and the Club at 10. Its sheet showed 13 in the field with "11 in effect" beside it, and
  saving a change to another field left the typed Thresholds as they were. Its Effects tab
  listed Prone's two lines and "Counts as Off-Guard" under the row.
- **A Feint's Wrong-Footed**, applied to the Bandit in Tess's name: Guard 10 against Tess, 12
  against Wren and on the sheet. Toggled by hand: 12 against Tess, and the row said why.
- **Supine** from the token: the status under its own id, Wren's Evade 13 to 11 and Guard 10 to
  8; Stand listed and Drop Supine not. The world's Drop Supine and Stand, whose cells were
  parsed in 0.32.1, put the Condition on and took it off, and their cards read as before.
- **A Strike through the attack flow** (declared, the Bandit's Guard committed by the GM, the
  die thrown): a Hit against 10, the card carrying the Threat and -2. With the Bandit stood up
  afterwards a reroll still met 10 (12 as it then stood; 12 for a card with no such record), and
  with the same die it gave the same total, the bonus against that defender listed once.
- **Drop Flat** (a test Talent on Wren, the Bandit's Club): at the reveal Wren was not Prone and
  her Evade read 17; the Defense roll carried Trained +3 and Drop Flat +4 and nothing else; once
  the pairing had resolved she was Prone and her Evade 11.
- **Sync content**: the plan named the Rules Reference journal; a player's tab whose registry
  had been emptied on purpose held the 26 Conditions again a moment after the GM's sync.
- **A file that cannot be read**: the read was made to fail, the GM was told in a permanent
  notice, and the Conditions already in force stood.

**An independent review of the finished change** found no crash and no path where a Condition's
line counts twice or is lost, and twelve findings of medium to low severity. Mended: a GM who
reloaded after a Conditions build left connected players on the old lines (the plan asked the
GM's own client whether the file had moved; the world now remembers what it announced, and a
load announces by itself); a reroll against a character defender read its Conditions as they
then stood (Drop Flat's Prone); the fallback was keyed on a row's lines and not on the row
(ruling 329, as it now reads); a row named "Off'Guard" took Off-Guard's word and detached every
Condition that includes it (refused); what a creature has depended on the order of its statuses
when an includer is itself included, and only the first applier owned an included Condition; an
adversary's Initiative and Gain Control read different lines from a character's; the Intercept
button printed the typed Threshold; a Bandit on a scene not in view kept its old numbers after a
sync; two notices for one failed read, and none for a player; the migration switched a disabled
effect on and dropped an authored one's changes; the build wrote `conditions.json` before the
roster; the build report gave the equipment sheet's duplicate the Conditions' advice. Stated and
not changed: the four under Worth knowing above; a reroll of an adversary's Gain Control reads
its Conditions as they then stand; a slip in `conditions.xlsx` stops the full converter, as a
slip in any workbook does.

Driven again in the test world for the mends: the numbers still agreed in every case with the
fallback keyed on the row; with the Off-Guard, Frightened and Fatigued rows' cells emptied, each
of those and a Torso Wound changed no number of Tess's; a reroll against Wren, who had become
Prone since the first die, met 13 where she then stood at 11; the Bandit's Initiative read 10
Prone, 8 at Fatigued 2 and 8 at Frightened 2, and its Gain Control 14, 14 and 12; after a sync
the world held the build it had announced; and a reload of the GM's tab with the two recorded
builds made stale asked nothing, recorded both, and said it had told every connected client.

Not driven: a table with no GM connected; an unlinked token on a scene nobody is viewing; a
world that had a Supine effect from 0.32.1 to adopt (the step ran and found none); the roll
dialog on screen with a Condition's line in it (the totals were read through the function the
dialog draws from); the Intercept card's button with a Condition on the adversary.

The test world was left as found: Mike's Combat with testpc8 active at round 4, the tokens where
they were, the Bandit Prone as it was, the test Talent, the drive's Combat and the 11 cards it
posted removed, 434 messages (the 433 and one "Content synced" card), its content level with
these sources and its two recorded builds current.

## 0.32.1 (2026-11-18): Stand's two lines, and Supine as a named Effect

Built from **Player's Handbook v4.25**, which did not move. No ruling, and no kind, tag or word
is new: two mends to 0.32.0, from Mike's question about Stand's cell ("should it say instead
`[EFFECT REMOVE: prone]` and `[EFFECT REMOVE: supine]`?"), his "yes, mend both", and his word
that Drop Prone is now two rows, Drop Prone and Drop Supine ("The alternative was some sort of
option box to choose Prone or Supine when dropping"). None of his four workbooks was converted,
built, staged or written. Of the pack content the Grammar journal alone moved.

| | 0.32.0 | 0.32.1 |
|---|---|---|
| Stand with a line for Prone and a line for Supine | "Tess is no longer Prone." and "Tess had no supine to take off." on every use | "Tess is no longer Prone." |
| Escape with a line for Grabbed and a line for Restrained | The same noise | The one that was taken off |
| Nothing at all to take off | Said | Still said, so a use is never silent |
| `supine` after `APPLY` and `REMOVE` | A named Effect in whatever casing was typed | The named Effect "Supine" |
| `[REQUIRES prone or supine]` for a creature a row laid on its back | Never listed Stand: the bare word was always "no" | Lists Stand: the word reads the named Effect Supine |

- **A `REMOVE` that finds nothing says nothing beside a line that did something** (`wordsToSay` in
  `module/rules/applied.mjs`, used by the Maneuver's own card and by the record card).
- **Supine is a named Effect until it is a Condition.** It is in the handbook's Conditions table
  and not in the system (ruling 266). `[EFFECT APPLY: Supine]` puts the Effect on and `[EFFECT
  REMOVE: Supine]` takes it off, shown with its capital whatever the cell's casing
  (`module/rules/kinds/apply.mjs`); the bare word `supine` in a `[REQUIRES ...]` block reads it
  (`module/rules/requires.mjs`). **It is a label**: Supine's own rules (Off-Guard, -2 to Attacks,
  +2 Evade against ranged, no movement but forced) are the table's until the Condition is built.
  When it is, the same cells read the Condition with no rewrite.

The cells for the three rows, for Mike to paste (`AUTOMATION_GRAMMAR.md` section 5 has them too).
Each Drop takes the other state off, so a creature is never both:

```
  Stand ❶          [REQUIRES prone or supine]
                   [EFFECT REMOVE: prone]
                   [EFFECT REMOVE: Supine]

  Drop Prone ⓿     [REQUIRES not prone]
                   [EFFECT APPLY: prone]
                   [EFFECT REMOVE: Supine]

  Drop Supine ⓿    [REQUIRES not supine]
                   [EFFECT APPLY: Supine]
                   [EFFECT REMOVE: prone]
```

Verified: `node assets/test_rules.mjs`, 227 checks (the new cases are in three of them);
`node --check` on all 177 modules; `node assets/build_all.mjs --check`; `build_foundry.mjs
--no-compile` (the Grammar journal alone moves). And live in the test world on 0.32.1, as the
GM, with Tess and test rows carrying the three cells above:

- Drop Supine: "Tess gains Supine." and nothing about Prone; the Effects tab tags it Applied.
- Drop Prone while Supine: "Tess is Prone." and "Tess loses Supine.", so she is never both.
- Stand from Prone: "Tess is no longer Prone." alone. Stand from Supine: "Tess loses Supine."
  alone. Stand from neither: both "had no ... to take off" lines.
- The Maneuvers tab: standing, it lists both Drops and not Stand; Supine, it lists Stand and
  Drop Prone and not Drop Supine; Prone, Stand and Drop Supine and not Drop Prone.

The test world was left as found (Mike's Combat with testpc8 active at round 4, the 11 cards the
check posted removed, 433 messages, its content level with these sources). Left on purpose
beside 0.32.0's fixtures: a world Maneuver Drop Supine (flagged `testFixture: "0.32.1"`), and the
world Stand and Drop Prone now carry the cells above.

## 0.32.0 (2026-11-17): a Maneuver puts Effects on, and takes them off

Built from **Player's Handbook v4.25**, which did not move. Rulings 311 to 321. One kind is new,
`apply`, the twenty-fourth, with two tags (`APPLY`, `REMOVE`), one condition (`COST(<n>)`), one
word (`mine`) and the seventh hook point (`applies`); `AUTOMATION_GRAMMAR.md` carries them
(sections 0, 3, 4, 5, 7, 8 and 10). None of the four workbooks Mike is editing was converted,
built, staged or written, so the release carries the kind alone: the cells for his rows are
printed below and in the grammar document's section 5 for him to paste. Of the pack content the
Grammar journal alone moved.

This is the writing half of named Effects, planned with 0.31.0 (`dazzling-floating-simon.md`).
Mike, 2026-11-15, after Fantasy Grounds: "using a Maneuver can grant a custom Effect on a target
(with a specific duration), and other modifiers/effects can be applied IF that custom Effect field
is on the target." His decisions by question, 2026-11-17: the tags are **APPLY and REMOVE**; an
Effect on yourself lands **at once** and one on another creature is **a button on the card**.
Then: "Build 0.32.0".

```
[EFFECT APPLY: <Effect>[, self | target]; UNTIL: <window>; IF: RESULT(<degree>); IF: COST(<n>)]
[EFFECT REMOVE: <Effect>[, self | target]; IF: RESULT(<degree>); IF: COST(<n>)]
```

| | Through 0.31.0 | 0.32.0 |
|---|---|---|
| Trip's Prone, Demoralize's Frightened, a Grapple's Grabbed | Prose on the card, put on by hand | A button on the check's card, "Apply to Bandit: Prone", pressed once by the roller's owner or the GM |
| "You overcommit and are Off-Guard until your next Opportunity" | By hand, and by hand again to take it off | Lands on the roller as the card is posted, and goes as that Opportunity begins |
| Stand, Drop Prone | Showed their card | Take Prone off, and put it on, as they are used |
| A named Effect ("Taking Cover") | Made by hand on the Effects tab | A Maneuver's row applies it; the Effects tab says who put it there, with what, and until when |
| A result that depends on the actions paid (Trip ❶ against ❷) | Nothing could say it | `IF: COST(2)` |
| "Wrong-Footed to you" | Nothing could say it | `IFT: EFFECT(wrong-footed, mine)` on a bonus line |
| How long an Effect lasts | Not counted for anything but an Aid's result | `UNTIL:`, counted on the Effect, closed on the turn change it names |
| A window's edge | A giver's at the Opportunity's beginning, a recipient's at its end | The same, or written out after APPLY: `giver opportunity end`, `recipient opportunity start` |
| A named Effect on the hover card | The owner and the GM | An applied one for everyone; a hand-made one for the owner and the GM |

### The rulings

- **311. The tags are APPLY and REMOVE, one kind** (Mike). On a Maneuver's own row and nowhere
  else, as `GIVE` is: they say what using that Maneuver does. The Effect is a Condition by its
  name (`frightened 2` for one with a value) or a name of your own, which is a named Effect.
- **312. On yourself at once; on another creature by a button** (Mike). The roller's own lines
  land on the roller's own client as the check's card is posted. A target's lines wait for the
  button on that card, for the roller's owner and the GM. One client writes for a creature: the
  GM's when a GM is connected, else its owner's; a player's press is carried to it. A small card
  records what was applied, and the button gives way to its words on every screen, so a result
  is applied once. **Never automatic from a blind roll**: the roller may not know the degree, so
  the GM's card has the button for the roller's own lines too.
- **313. A Condition already on by other means is left alone** (Claude's). The GM's hand, a
  Critical Hit and a Bind put Conditions on. An APPLY adds nothing to one of those, and its
  window takes nothing off: the card says "already ... by other means". The system knows its own
  by a record on the effect (`flags.starwrought.applied`: who, which Maneuver, the Combat, the
  window, the card).
- **314. Of two APPLYs of one Effect, the later one's window stands** (Claude's).
- **315. Your own act with no check is not prevented** (Claude's). Dropping Prone by choice is
  not stopped by an `IMMUNE` line and does not use it up. Anything by degree is: Stubborn Footing
  refuses the Prone from a Trip, with its own card, as it refuses one from the token palette.
- **316. A window is counted in an encounter** (Claude's). A line with `UNTIL:` is not applied
  outside one, and its card says so. "In an encounter" is a started Combat that the creature
  using the Maneuver, or the one the Effect goes on, is a fighter in, whatever the writing
  client has on screen: a Combat on screen that neither is part of counts nothing for them, and
  one they are fighting in counts though nobody is viewing it. Every window ends with the
  encounter.
- **317. A Condition's value: the higher is kept, and it takes no window** (Claude's).
  `frightened 2` on a creature already Frightened 3 changes nothing; on one Frightened 1 it
  raises it. `UNTIL:` beside a Condition with a value is refused: those move by their own rule.
- **318. `IF: COST(<n>)`** (Claude's, for his rows: Trip, Grapple, Disarm and Demoralize print a
  table of results for each cost). The cost is what the use was paid at. Where nothing is paid
  (outside an encounter, or with action tracking off) a row with one cost reads that cost, and a
  row with a range whose lines wait on the cost asks which version this use is. A Prepared
  Maneuver applies at Finish, with the cost it was Prepared at.
- **319. `mine`** (Claude's, for his "Wrong-Footed to you"). `EFFECT(<name>, mine)` on a bonus
  line holds only for an Effect the creature rolling applied. One put on by any other means is
  nobody's.
- **320. An applied Effect is public** (the second half of ruling 309). Its card announced it, so
  the hover card lists it for everyone, as it lists a Condition. A hand-made one stays the
  owner's and the GM's.
- **321. A target line needs a check, and a row the system runs another way applies nothing**
  (Claude's). `APPLY: ..., target` with no `IF: RESULT` is refused: the button lives on the
  check's card. A built-in (Strike, Recenter, Raise a Shield, Reload, Pass, Gain Control) and a
  row another act pays for (Cast, Move, Step, Crawl, Rush, Leap, Squeeze, Close) never reach
  their lines. So Rush's Off-Guard is still by hand. The build warns about such a line.

### The cells, for Mike to paste

`data/actions_maneuvers.xlsx`, each block on a line of its own in the row's Automation cell.
`AUTOMATION_GRAMMAR.md` section 5 has the same list with notes.

```
  Stand ❶          [EFFECT REMOVE: prone]
  Drop Prone ⓿     [EFFECT APPLY: prone]
  Take Cover ❶     [EFFECT APPLY: Taking Cover]

  Trip ❶ to ❷      [EFFECT APPLY: prone, target; IF: RESULT(critical success)]
                   [EFFECT APPLY: prone, target; IF: RESULT(success)]
                   [EFFECT APPLY: off-guard; UNTIL: giver opportunity; IF: RESULT(critical failure)]
                   [EFFECT APPLY: wrong-footed; UNTIL: giver opportunity; IF: RESULT(failure); IF: COST(2)]

  Shove ❶ to ❷     [EFFECT APPLY: off-guard; UNTIL: giver opportunity; IF: RESULT(critical failure)]
                   [EFFECT APPLY: wrong-footed; UNTIL: giver opportunity; IF: RESULT(failure); IF: COST(2)]

  Disarm ❷ to ❸    [EFFECT APPLY: off-guard; UNTIL: giver opportunity; IF: RESULT(critical failure)]
                   [EFFECT APPLY: wrong-footed; UNTIL: giver opportunity; IF: RESULT(failure); IF: COST(3)]

  Grapple          [EFFECT APPLY: restrained, target; UNTIL: giver opportunity; IF: RESULT(critical success)]
                   [EFFECT APPLY: grabbed, target; UNTIL: giver opportunity; IF: RESULT(success)]
                   [EFFECT APPLY: prone, target; IF: RESULT(critical success); IF: COST(2)]
                   [EFFECT APPLY: prone, target; IF: RESULT(success); IF: COST(2)]
                   [EFFECT APPLY: prone; IF: RESULT(success); IF: COST(2)]
                   [EFFECT APPLY: off-guard; UNTIL: giver opportunity; IF: RESULT(critical failure); IF: COST(1)]
                   [EFFECT APPLY: prone; IF: RESULT(critical failure); IF: COST(2)]

  Demoralize       [EFFECT APPLY: frightened 2, target; IF: RESULT(critical success); IF: COST(1)]
  ❶ to ❸           [EFFECT APPLY: frightened 1, target; IF: RESULT(success); IF: COST(1)]
                   [EFFECT APPLY: frightened 3, target; IF: RESULT(critical success); IF: COST(3)]
                   [EFFECT APPLY: heedless, target; UNTIL: giver opportunity; IF: RESULT(critical success); IF: COST(3)]
                   [EFFECT APPLY: frightened 2, target; IF: RESULT(success); IF: COST(3)]

  Feint ❶          [EFFECT APPLY: wrong-footed, target; UNTIL: giver opportunity end; IF: RESULT(critical success)]
                   [EFFECT APPLY: wrong-footed, target; UNTIL: giver opportunity; IF: RESULT(success)]
                   [EFFECT APPLY: wrong-footed; UNTIL: giver opportunity; IF: RESULT(critical failure)]

  Escape ❶ to ❷    [EFFECT REMOVE: grabbed; IF: RESULT(critical success)]
                   [EFFECT REMOVE: restrained; IF: RESULT(critical success)]
                   [EFFECT REMOVE: grabbed; IF: RESULT(success)]
                   [EFFECT REMOVE: restrained; IF: RESULT(success)]
```

Three things about his rows as they are saved, found while writing these: Grapple's Cost cell
reads 0, so its `COST` lines wait for it to read "1 to 2"; Drop Prone's row is not enabled; and
Trip, Shove, Disarm and Grapple read "vs. Evade or Guard", of which the system reads Evade by
itself (the first Defense named), so a target who would answer with Guard needs the Threshold
typed.

### In the code

- **New, pure:** `module/rules/applied.mjs` (`linesFor`, `needsCost`, `appliedWindow`,
  `appliedRecord`, `settleApplied`, `appliedBy`, `effectCensus`, the words). **The kind:**
  `module/rules/kinds/apply.mjs`, with one hook, `applies`. It has no `use` hook (that would send
  every row carrying it down the use-rule path, which never rolls its check) and no `card` hook
  (that would make the row "paid elsewhere").
- **The grammar:** `module/rules/effects.mjs` (the two tags; `UNTIL` after `GIVE` or `APPLY`,
  with edges after `APPLY` alone; the `COST` condition; `mine`); `module/rules/operators.mjs`
  (`readUntil` with `edges`, `untilEdge`, `untilWords`, `emptyOps().cost`, `effectHolds` with
  `by`); `module/rules/effect-list.mjs` (`listHas` with `mine`; a Condition's own record on the
  list); `module/rules/kinds/bonus.mjs` (`COST` refused; `lists.by`).
- **The hook point:** `ruleApplies` in `module/rules/engine.mjs`.
- **The writes:** `module/rules/effects-state.mjs` (`applyEffectTo`, `removeEffectFrom`,
  `removeAppliedFrom`, `settleAppliedEffects`, called where the pending results are settled and
  at the encounter's end); `module/documents/actor/conditions.mjs` (`setCondition`'s `applied`,
  `raise` and `only` options, each decided inside the write queue); `module/rules/given.mjs`
  (`settle` reads the edge, with today's meanings as the defaults).
- **The use and the roll:** `module/documents/item.mjs` (`#applyCost`, `#applyTarget`,
  `#applyOnUse`; `paid` from Finish); `module/documents/actor/actions.mjs`;
  `module/dice/check.mjs` and `check/card.mjs` (`flags.starwrought.applies`);
  `module/documents/cards/reroll.mjs`.
- **The card:** new `module/documents/cards/apply.mjs` (`applyLinesTo`, `applyOwnFromCard`,
  `drawApplyWidget`, `applyFromCard`, `applyLines`, the `effect:*` messages, the record card);
  routed in `module/documents/chat.mjs` and `starwrought.mjs`.
- **Screens:** `module/helpers/effects.mjs` (`effectAppliedTag`; `apply` in `EFFECT_KINDS`),
  `templates/actor/effects.hbs`, both actor sheets, `styles/chat.css`, `styles/character.css`,
  `lang/en.json` (`STARWROUGHT.Applied.*`).
- **The build:** `assets/build_foundry.mjs` runs `effectCensus` over every cell it read and
  prints three warnings, each with its row in `RULES` in `assets/build_report.py`: a named
  Effect that is read and never applied, an APPLY on a row the system runs another way, and a
  line that waits on a result on a row that rolls no check. The kind's own warning (a name that
  begins with a Condition's) has its row too. Two open decisions were added to
  `assets/open_decisions.json`: this release's readings, and the next step it points at.

### Found by the live drive, and mended

- **A Combat on screen that the creature is no part of counted a window.** With Mike's own
  Combat the viewed one, a line with a window used by Tess, who is not in it, was applied "until
  the encounter ends" in his fight. A window now needs a Combat that the user or the recipient is
  a fighter in (ruling 316).
- **A raised value read "stays Frightened 3."** It reads "is Frightened 3."
- **"Tess is Off-Guard until Tess's next Opportunity."** A creature the sentence has already
  named is "their" the second time.

### The review, after the build

An independent reader took the finished change and found no crash and no double application on
any path, and that a stored GIVE or ALTER window settles and prints exactly as before (all four
APPLY windows were walked for one and two Opportunities, applied in the user's own Opportunity
and in another's, and for a lone fighter: none is off by one). Eleven smaller things. Mended:

- **A window was counted only in the Combat the WRITING client had on screen.** The one writer
  for a target is usually the GM's client; if the GM was viewing another scene or another
  Combat, a line with a window was refused as "none is running" though both creatures were
  fighting, and the record card had already used the button up. The Combat is now found by
  membership among every started Combat, the one the check was rolled in first (ruling 316).
- **A Condition that was switched off blocked or faked an APPLY.** The Effects tab's toggle
  switches any effect off, a Condition's included, and such a Condition is not on the creature.
  The APPLY found the effect, left it alone and said "already ... by other means", or wrote its
  value onto it and said "is Frightened 2" while it stayed off. Any write that puts a Condition
  on now switches its effect on again, and an APPLY makes a switched-off one its own. (The
  first half is older than this release: `setCondition` had always merged onto a switched-off
  effect and left it off.)
- **A forgotten comma was accepted.** `[EFFECT APPLY: prone target; IF: RESULT(success)]` read
  as a named Effect called "prone target" on the user, with no error anywhere. Refused, with
  where the comma goes. A name that merely begins with a Condition's name (`frightened two`)
  still reads as a named Effect, and the build now says so.
- **A private roll's record card was hidden from the roller.** It is posted by the writer (the
  GM's client), and a player who had rolled privately to the GM was neither its author nor one
  of its recipients, so their card kept a button that could only say "already applied". The
  roll's author is added to the whisper. The give card of 0.22.0 had the same shape and is
  mended with it.
- **A window's end could take off an Effect a later APPLY had just refreshed.** The check that
  the Effect was "still the one looked at" compared it with itself. The record the verdict was
  made on is now handed into the Condition's own write queue, where a refresh queued ahead has
  already landed, and the count is written only on the window it was made for.
- **Two values written in one moment could leave the lower.** A Condition's value is now raised
  inside its write queue, never lowered, and one already on keeps whose it was.
- **A relayed request could name any creature.** A card that names its target is held to it; a
  request chooses the creature only when the roll had none targeted, or the one it had is gone.
- **The roller's own side had two possible writers** in the moment before its record arrived:
  the roller's client, and a GM pressing the button. The button for the roller's own side is
  now drawn, and served, for a blind roll alone, which is the one the roller's client leaves.
- **A Maneuver performed as part of another read the wrong cost** where the parent costs
  nothing, and **a Reaction read its printed cost** where the row prints a Reaction half. Each
  now reads what it is paid at.
- **REMOVE could say "no longer Prone" while the creature stayed Prone**, when the status came
  from an effect of the GM's carrying several. It says something else holds it there.
- **The build accepted a line that could never stand**: `IF: RESULT` on a row that rolls no
  check. It warns now, with a row in the build report.

Stated, not changed: a row with a `SUBORDINATE` line applies none of its own APPLY lines (its
use is the other Maneuver's, so they belong on that row); a line on a row with an attack of its
own, or one paid from a card button, applies nothing and the census does not know those rows.

### Verified

- `node assets/test_rules.mjs`: 227 checks pass (eight are new, with the review's cases in them:
  the kind and its forms, its refusals and the forgotten comma, the lines by degree and cost,
  `ruleApplies` with Off and Skip, the record and what each turn change does to a window, GIVE's
  windows settling as before, `mine`, the words and the census with its three warnings).
  `node --check` on all 177 modules. `node assets/build_all.mjs --check` passes. The style check
  has its one known failure, the em-dash in Dwarf Lore B13 of `data/talents_ancestries.xlsx`.
  `build_foundry.mjs --no-compile`: the Grammar journal alone moves.
- **Live in the test world on 0.32.0**, a GM tab and a player tab, with the real actors and
  test rows carrying the cells above:
  - outside an encounter: Tess Dropped Prone though Stubborn Footing would refuse a Prone, Stood
    ("Tess is no longer Prone."), and Took Cover; the named Effect raised her Guard from 16 to
    17 through a Talent's `IF: EFFECT(Taking Cover)`;
  - in an encounter, as the player: Demoralize ❶ on a Critical Failure offered nothing; on a
    Critical Success the card offered "Apply to Bandit: Frightened 2", the press was written by
    the GM's client, the record card followed and the button gave way to its words; a second
    press, and a forged request sent straight to the GM, were both told "already applied";
  - Trip at the Bandit, who was Prone by the GM's hand: "already has Prone by other means";
  - Trip on a Critical Failure put Off-Guard on Tess at once, with its window; a reroll took it
    back and the new card offered the target's Prone;
  - Feint put Wrong-Footed on the Bandit through the end of Tess's next Opportunity, and
    `IFT: EFFECT(wrong-footed, mine)` gave Tess +1 against the Bandit and nothing against Wren;
  - an Off-Guard the GM put on Wren by hand was left alone by Wren's own overcommit and was
    still there after her window would have closed;
  - Wren's Trip at Tess offered "Apply to Tess: Prone"; pressed, Stubborn Footing refused it
    with its card, and the record said "Prone is prevented on Tess.";
  - as Tess's next Opportunity began her Off-Guard went; as it ended the Bandit's Wrong-Footed
    went; neither posted a card;
  - Demoralize ❸ was Prepared, and at Finish its card carried the cost 3 and offered "Frightened
    3; Heedless until Tess's next Opportunity", which the GM pressed;
  - a blind Trip applied nothing by itself and showed the player no widget; the GM's card had
    the button for Tess's own Off-Guard;
  - an applied "Taking Cover" on the Bandit showed on a stranger's hover card, and a hand-made
    effect beside it did not; the Effects tab showed the Applied tag with its tooltip;
  - the encounter's end took every Effect with a window and left the ones with none;
  - outside an encounter, with a Combat on screen that Tess was no part of: the cost was asked
    (Trip prints a range and its lines wait on it), and the Off-Guard was not applied, with the
    card saying why; a Trip with nobody targeted said it had no result to apply;
  - after the review, with both tabs reloaded: the Bandit's Prone switched off, a Trip's button
    put Prone on it and the effect was on again and the line's; with a Combat started that
    neither client was viewing, a Feint rolled privately to the GM applied Wrong-Footed with its
    window counted in that Combat, and the player saw the record; a forged request naming Wren
    for a card that named the Bandit was refused, and so was one for the roller's own side of a
    roll that was not blind; that Combat's end took the Wrong-Footed off.
- **Not driven:** a table with no GM connected (the owner's client as the one writer); a Skip
  or an Off on an owned copy's line (the self-test drives it); a REMOVE by degree (Escape); the
  build warnings on real data (the self-test drives the census); two values written in one
  moment; a subordinate's and a Reaction's cost.
- The test world was left as found: Mike's Combat with testpc8 the active one at round 4, the
  tokens where they were, the Bandit Prone as it was, every probe and its 49 cards removed (431
  messages). Sync content was then run for the Grammar journal; it also brought the 31 Equipment
  Items that world had not yet taken from the equipment build of 0.31.0, and left one "Content
  synced" card (432 messages). Left on purpose, so the cells can be tried before the workbook carries them: world
  Maneuvers Trip, Demoralize, Take Cover and Drop Prone (flagged `testFixture: "0.32.0"`), the
  APPLY and REMOVE lines added to the world Feint and Stand of 0.28.0, and the Talent "Applied
  Reader (0.32.0 fixture)" on Tess.

### Not built

An Effect that carries its own lines, so that a Basic Maneuver's row can give "it takes -2 to its
next Attack against you" to anyone (Talk Them Down, Anticipate, Bolster). "Wrong-Footed TO a
creature" on yourself, and the Wrong-Footed Condition's own effect. A window that ends with
another creature's Opportunity on an Effect that is on you. Ends that are events ("until you
Move, Step or Attack"). A result applied to each of several creatures (Hide, Sneak, Break Them).
Damage, pushes and movement. A Condition's value compared. A target who chooses between two
Defenses. An adversary's row applying by degree. A reroll taking back what the first die put on
ANOTHER creature.

## 0.31.0 (2026-11-17): Effects are read by name

Built from **Player's Handbook v4.25**, which did not move. Rulings 305 to 310. No kind, tag or
hook point is new: the grammar gains one condition, `EFFECT(<name>)`, and `[REQUIRES ...]` three
forms, and `AUTOMATION_GRAMMAR.md` carries them (sections 0, 3, 4, 5, 7, 8 and 10). None of the
four workbooks Mike is editing was converted, built, staged or written. The equipment sheet, which
he saved again after 0.30.0 was built, is rebuilt and in this commit ("The equipment sheet",
below); of the rest of the pack content only the Grammar journal moved.

Mike, 2026-11-17, writing `[REQUIRES ...]` cells down the Basic Actions list: "The more I think
about this, the more I think even the [REQUIRES] grammar should be effects-based... so for example
assuming each Actor has an Effects list of whatever effects they have - conditions, etc., REQUIRES
should just look for a string in that Effects list. So for example, if entering a Bind (and being
Controlled, Neutral, or In Control) become Effects on that list, it becomes very easy to use the
[REQUIRES] grammar to say [REQUIRES bind] ... or maybe even [REQUIRES bind, neutral]". Then: "Plan
both together", with named Effects, step two, which 0.25.0 had set aside. Planned first
(`dazzling-floating-simon.md`); his decisions by question: the tags that put an Effect on and
take it off will be APPLY and REMOVE; an Effect on yourself lands at once and one on another
creature by a button on the card; a named Effect in REQUIRES is written with the word `effect` in
front. **Built as two releases. This is the reading half. The writing half (0.32.0: `APPLY` and
`REMOVE` on a Maneuver's own row) is planned in the same file and not built.**

What the plan found first: most of his list already existed. Every Condition is an effect on the
creature, the Bind already puts its three states on as Conditions (`bound` for a neutral Bind,
`controlling`, `controlled`), and REQUIRES already looked a Condition's name up there. (Claude had
told him `neutral` and `controlled` had no word; they had, and the plan corrected it.) What was
missing was a name for anything that is not a Condition, and lines that read one.

| | Through 0.30.0 | 0.31.0 |
|---|---|---|
| Something on a creature that is no Condition | Nothing could name it | A named Effect: any active effect, by its name |
| `[REQUIRES ...]` asking for one | Not possible | `[REQUIRES effect Taking Cover]` |
| `[REQUIRES ...]` asking for a Bind's state | `bound`, `controlling`, `controlled` | Those, and `bind, neutral`, `bind, controlling`, `bind, controlled` |
| `[REQUIRES ...]` asking what a nearby creature has | Not possible: who is near, never what they have | `creature adjacent with dying`, `foe in reach with effect Marked` |
| A bonus that waits on a Condition or an Effect | Refused: "not read yet" | `IF: EFFECT(<name>)` for you, `IFT: EFFECT(<name>)` for the other party |
| A check read against one creature's Threshold | Knew the target's token, not the creature | Has the creature as its other party |
| The hover card | Conditions; stale if one changed while it was shown | Named Effects too, for the owner and the GM, and it follows a change |
| A bonus to Initiative (`INIT`) | Never applied to an Initiative rolled with Awareness, the default one | Applies |
| `CLAIM(when it's raining)`, `EFFECT(Hunter's Mark)` | An error: the apostrophe opened a quote | Read |
| One Talent with a line on the attack die and another that waits on the defender | Both counted through the Combat window | Counted once, as one circumstance |
| A player adding, removing or switching an effect by hand | Silent | An Adjusted card, for a named Effect |
| An effect's row on the Effects tab | Its name | Its name and how a line reads it: `prone`, `EFFECT(Blessed)`, or "not read" |

### The rulings

- **305. The Effects list** (Mike's idea; the shape is Claude's). A creature's Effects are its
  Conditions and every other active effect on it by its name. Nothing new is stored: a named
  Effect is an effect with a name, made by hand on the Effects tab's Active Effects until a
  Maneuver can apply one. A character's custom effect row counts too, by its label. An effect
  switched off counts for nothing. **A Condition's name is reserved:** `EFFECT(prone)` is always
  the Condition, so an effect merely called "Prone" is read by nothing, and its row says so. An
  Exposed Zone is the Zone's own and is not read as an Effect. A pending result ("Aid from Wren"),
  a used Effect, a mark and a Zone's Critical Hit effect are not on the list and keep their own
  words.
- **306. REQUIRES reads the list in three new forms** (Mike). `effect <Name>` for a named Effect:
  the word in front is his choice, so that a bare word stays a Condition or one of the known
  words and a mistyped word is still an error, with its cell red and its row always listed.
  `bind, <state>` is his example; the comma may be left out, and it is the one comma a block
  reads. `with` after a nearness word asks what that creature has, a Condition or `effect
  <Name>`; a creature whose Effects the system cannot read is "cannot tell", never a "no".
- **307. `EFFECT(<name>)`: `IF:` is you, `IFT:` is the other party** (Claude's reading of his
  Fantasy Grounds note: "other modifiers/effects can be applied IF that custom Effect field is on
  the target"). It is the first condition whose prefix decides its meaning. Read by the bonus
  lines alone (CHECK, ATK, DEF, INIT, SPEED). A bonus that waits on your own Effect is in the
  sheet's Threshold while the Effect is on. One that waits on the other party's is read where
  there is another party: a Threshold read, a Defense roll, each defender's own result of a
  Strike (never the blind attack die), a check against one creature. Refused beside a `FOR` that
  reaches others, an aura's ring included, until a Talent says whose Effect that would be.
- **308. A check read against one creature's Threshold has that creature as its other party**
  (a mend). Demoralize against Guard read the target's live Threshold and carried only its token,
  so `MARKED` matched by the token alone and nothing about the creature could be asked.
- **309. A rule reads a named Effect off any creature; the hover card shows a hand-made one to
  its owner and the GM alone** (Claude's; narrower than the plan, which said "as public as
  Conditions", after the review). A GM may keep a private note as an effect on an adversary, and
  nothing announced it, so a stranger's hover does not show it. One a Maneuver applies, from the
  next release, is announced by its card and will show to everyone as a Condition does. A `with`
  block may still show a player, by a row appearing, that an adversary carries one.
- **310. A player's hand change to a named Effect is said in chat** (Claude's). Adding one,
  removing one, renaming one or switching one now changes what the rules see, so it is an
  Adjusted card, as a hand change to Temporary Vigor is. A Condition toggled on a token is as
  silent as it was, the GM's changes are silent, and the system's own are its cards'.

### In the code

- **New, pure:** `module/rules/effect-list.mjs` (`effectList`, `effectsOn`, `readEffectName`,
  `listHas`, `namedEffects`, `effectSlug`, `conditionTitle`).
- **REQUIRES:** `module/rules/requires.mjs` (the three forms, `BIND_STATES`, the words in
  English, the three answers for `with`); `module/helpers/situation.mjs` (`effects` on the
  situation, and each nearby creature's Conditions and names).
- **The condition:** `module/rules/effects.mjs` (`readCondition`, the plain form into
  `ops.has`, apart from `ops.used`); `module/rules/operators.mjs` (`emptyOps`,
  `refuseComponents`, `effectConditions`, `readsOtherEffects`, `effectHolds`, `needsMoment`,
  `summarizeOperators`); `module/rules/kinds/bonus.mjs` (the parse copies `has` only when the line
  asks for one, so every rule that asks for none is stored exactly as before; the hook).
- **The other party:** `module/dice/check/modifiers.mjs` (`otherOf`).
- **Screens:** `module/canvas/glance.mjs`, `templates/actor/glance.hbs`;
  `module/helpers/effects.mjs` (`effectReadAs`), `templates/actor/effects.hbs`, both actor
  sheets; `module/documents/audit.mjs`; `styles/character.css`; `lang/en.json`.

### Mended on the way

- The hover card did not follow a Condition that went on or off while it was shown (since
  0.19.0): it heard the Actor's and its Items' updates and never an effect's.
- Ruling 308, above.
- Found by the self-test before it left the workshop: an option of the new module was named
  `valueOf`, which every object already has, so its default was never used.

### The design check, before the build

A second reader took the first design against the code and found nine places it would have gone
wrong. The ones that touched this release: the bonus kind's parse returns a fixed list of fields,
so the new condition would have been dropped in silence and the bonus applied always; a check
against a target's Threshold had no creature for `IFT:` to ask (ruling 308); the first sketch of
the list read `actor.effects` and would have missed an Item's transferred effect, where
REQUIRES's Conditions already count one. The rest shape 0.32.0 and are in the plan.

### The review, after the build

An independent reader took the finished change and found no crash and no double count in the
attack flow, and eleven smaller things. Mended:

- **The tag and the list disagreed.** The list took any name by its slug, so an effect called
  "Blessed!" was matched by `EFFECT(Blessed)` while its tag said nothing could read it. One
  function now decides both (`namedEffectOf`): only a name a line could write is on the list.
- **`not` was swallowed into a name.** `[REQUIRES effect not Blessed]` read as an Effect called
  "not Blessed", said in the same words as the block that was meant, and hid its row for good.
  Refused, with where the `not` goes.
- **A Condition with a number** (`EFFECT(Fatigued 2)`) read as an Effect nobody could have.
  Refused: a value is not compared yet. An Exposed Zone is now refused however it is spaced.
- **`IFT: EFFECT(...)` where it could never hold** is refused: on an INIT or a SPEED line, and
  beside `IF: CLAIM(...)`.
- **The `bind,` comma** was read anywhere a word ended in "bind". It is read only where `bind`
  begins an alternative.
- **A tooltip carried an effect's own name unescaped.** Escaped.
- **The hover card showed a GM's hand-made effect on an adversary to everyone** (ruling 309,
  narrowed).
- Three defects older than this release, which it would have made easy to meet:
  - **An `INIT` line never reached the default Initiative.** An Initiative rolled with Awareness
    is asked as a Defense is, for the rules the sheet did not fold in; a bonus to Initiative is
    to no Defense, so it was in neither half. Since 0.13.0.
  - **A straight apostrophe inside parentheses opened a quote.** `CLAIM(when it's raining)` and
    `EFFECT(Hunter's Mark)` were "an opening ' has no closing '". An apostrophe after a letter or
    a digit is now a letter of the word.
  - **One Talent's lines on the attack die and at the pairing both counted.** The pairing's
    modifiers were resolved apart from the die's, so two lines of one source did not collapse:
    `ATK: 1` with `ATK: 2; IFT: EFFECT(prone)` gave +3 where every other roll gives +2. The same
    held for `MARKED` since 0.15.0. The pairing now adds what it is worth beside the die's own.

Stated, not changed: a player who adds or renames a custom effect row is not said in chat,
though its label counts as a named Effect (the row and its lines were always the player's own);
the Maneuvers tab does not look again when another character's custom effect row changes; the
Off-Guard a first Torso Wound makes lasting is a number and not the Condition, so
`EFFECT(off-guard)` does not see it; an effect an Item carries counts however the Item is
carried; two effects updated in one batch would post one set of Adjusted lines twice (the sheets
update one at a time); where a pairing's line and the die's are one circumstance, the card lists
both and the total counts the stronger.

### Verified

- `node assets/test_rules.mjs`: 219 checks pass (four are new, with the review's cases in them:
  the list, the three REQUIRES forms, the condition and its refusals, the hook with and without
  the other party, the INIT mend, the pairing's arithmetic). `node --check` on all 174 modules.
  `node assets/build_all.mjs --check` passes. The style check has its one known failure, the
  em-dash in Dwarf Lore B13 of `data/talents_ancestries.xlsx`. `build_foundry.mjs --no-compile`:
  the Grammar journal alone moves.
- **Live in the test world on 0.31.0**, a GM tab and a player tab, with the real actors:
  - a hand-made effect "Blessed" on Tess turned a `[REQUIRES effect Blessed]` row on, switched
    off turned it off, renamed "Prone" was read by nothing and its tag said why;
  - with `[EFFECT DEF: 2 situation, guard; IF: EFFECT(Blessed)]` on a Talent, Tess's Guard on
    the sheet went 16, 18, 16 as the effect went on and off, and a custom effect row labelled
    Blessed did the same;
  - `[REQUIRES bind, neutral]` held in a neutral Bind with the Bandit and not after it ended;
    `with prone` followed the Bandit's Prone; `with dying` followed Wren's Dying;
  - against the Prone Bandit, `IFT: EFFECT(prone)` gave +1 on an attack that knows its target
    and at the pairing, nothing on the blind die, nothing once the Bandit stood; Tess's Evade
    read against the Bandit as attacker was 14 Prone and 13 standing; an Intimidation check
    read against the Bandit gained +1 only while it was Frightened;
  - the Effects tab showed the tag `EFFECT(Blessed)`, and the Maneuvers tab listed the rows that
    held and the row whose block was an error;
  - as the player: adding, renaming, switching off, switching on and removing an effect posted
    five Adjusted cards; toggling a Condition posted none;
  - after the review: "Blessed!" was on no list and moved nothing; a stranger's hover card
    showed none of an adversary's hand-made effects and the GM's showed it; an `INIT` line
    raised an Initiative rolled with Awareness by 1; `EFFECT(Hunter's Mark)` read.
- **Not driven:** a full Strike clicked through the Combat window against a Prone defender (the
  pairing was read through the function the coordinator calls, with the real actors, and the
  new arithmetic by the self-test); the hover card on screen; a LIMITED user's sheet.
- The test world was left as found (Mike's Combat with testpc8 the active one, the tokens where
  they were, every probe and its cards removed), plus two things: one fixture on purpose, the
  Talent "Effects Reader (0.31.0 fixture)" on Tess, so the new lines can be tried at once; and
  one "Content synced" card, from syncing the Grammar journal (431 messages).

### The equipment sheet, as Mike saved it

Found at the commit, 2026-11-17: `data/equipment.xlsx` had been saved after the last equipment
build of 0.30.0, with **every row enabled** (29 weapons, 8 of them ranged; 27 armor pieces; 3
shields; 3 kinds of ammunition), where the sheet 0.30.0 built enabled one weapon, the Unarmed
Strike. Committing the sheet with stale outputs beside it would have left the repository out of
step with its own source, so the equipment build was run (`node assets/build_all.mjs
--equipment`: that workbook alone, no other read by the converter, none written): 62 of 62 rows
ship. Dagger, Shortsword and Spear are back under the ids they had, 25 more weapons and the 3
shields join them, and the ammunition now has the weapons it feeds (Arrows the two bows, Bolts
the four crossbows, Bullets the Sling), with no warning from the converter. So the loading and
ammunition of 0.29.0 and 0.30.0 act on shipped content for the first time. The 0.30.0 entry
below describes the sheet as it stood when that release was built. Not driven live with the
shipped weapons: 0.30.0's drive used test weapons with the same traits. An open world takes the
new Items by Sync content.

### Not built

The writing half, which is the next release: a Maneuver that puts an Effect on (`APPLY`) or
takes one off (`REMOVE`), with a window, by the degree of its check and the cost paid; "applied
by me". And after it: an Effect that carries its own lines, a Condition's value compared, an
Effect read inside an aura, any kind but a bonus reading one.

## 0.30.0 (2026-11-15): ammunition, `[REACH N]`, the equipment build, and the workbooks' new names

(This entry describes the equipment sheet as it stood when 0.30.0 was built. Mike saved it again
afterwards with every row enabled; that sheet is built and committed with 0.31.0, above.)

Built from **Player's Handbook v4.25** as Mike saved it on 2026-11-15, with the Armor, Shield,
Melee Weapon and Ranged Weapon tables taken out of Chapter 5: `data/equipment.xlsx` is now their
only source (ruling 297). Rulings 297 to 304. One rule kind is new, `reach`, the twenty-third, and
`AUTOMATION_GRAMMAR.md` carries it (sections 0, 2, 4, 8 and 10). `data/equipment.xlsx` was built
with the new equipment-only build; no other workbook was converted, built, staged or written.

Mike, 2026-11-15, after 0.29.0: "I removed the armor and put in a placeholder ... Same for
Shields ... And weapons ... I also renamed many of the spreadsheets to actions_X and talents_X. I
added an Ammunition tab to the equipment.xlsx spreadsheet. The reload trait already does have
words in the book", and then: "for Automation, I want to have a [REACH N] Automation Grammar,
where N is the natural reach for the ancestry." Planned first (`dazzling-floating-simon.md`); his
decisions by question: the Ammunition tab reaches Foundry by an equipment-only build; out of
ammunition a Reload warns and goes on; `[REACH N]` reads set and adjust; recovery after a fight
is left to the table.

| | Through 0.29.0 | 0.30.0 |
|---|---|---|
| Arrows, Bolts, Bullets | Not in the game; a Reload never ran out | Items in the Equipment compendium, ten to a stack; a Reload takes one for each shot it loads |
| A Reload with no ammunition left | (nothing counted) | The weapon is loaded anyway; the card and a notice say there was none |
| An Ancestry's Natural Reach | Its Size's, always | Its Root's `[REACH N]` when it has one; any Talent's `[REACH +1]` adjusts it |
| Building while the talent and action sheets are unfinished | Not possible: the content loop stops on them | `sync_equipment.cmd` builds the equipment workbook alone |
| Armor, shields and weapons | The handbook's Chapter 5 tables, with the sheet a copy | The sheet alone; the book has a placeholder |
| A piece of armor's description | Read by the converter, dropped by the build | On the armor Item |
| Build messages and recommendations | Named `data/maneuvers.xlsx` and the other old names | Name the workbooks as they are now |
| Sync content, in a world still running the older system | Wrote the new content through the old code, losing new fields | Refuses, and says to restart Foundry |

### The rulings

- **297. The equipment tables left the handbook; the sheet is the only source** (Mike). The
  Armor Pieces, Shields, Melee Weapons and Ranged Weapons tables are gone from Chapter 5, each with
  the placeholder "This section will be populated from the Spreadsheets in the StarWrought data
  folder". So what a weapon, a piece of armor, a shield or a kind of ammunition IS comes from
  `data/equipment.xlsx` and nowhere else, as a Talent's and a Maneuver's text has since v4.25. The
  Weapon Traits and Armor Traits tables, and Chapter 5's prose, are still the book's. This is the
  handbook rule's third part. The saved file changed in exactly those four places.
- **298. Ammunition is equipment, and a Reload takes one piece for each shot it loads** (Mike:
  "Count ammunition too", and the Ammunition tab). A row is one kind of ammunition: its name, the
  **Weapon Group** it feeds, its price. A trailing "(10)" in the name is the stack: Arrows, ten of
  them. In play a Reload takes one piece for each shot it adds to the weapon (a Repeating Crossbow
  at 2 of 5 takes three), from the gear the character carries whose Group is the weapon's,
  wherever it is carried. A stack **In hand** is used first, then by name, as the Equipment tab
  lists them (Claude's: that is how a player chooses Silver Arrows over Arrows). Ammunition is
  taken when the weapon is loaded and at no other time: not by a Strike, not by the chip's hand
  correction, not by the shot a cancelled attack returns. A weapon with no Weapon Group is fed by
  nothing, so nothing is counted for it. A weapon starts loaded, so the first shot of a new bow
  costs no arrow.
- **299. Out of ammunition, a Reload warns and goes on** (Mike, by question). The weapon is loaded
  all the same. The Reload's card says what was missing ("No Arrows left for Shortbow. Loaded
  anyway; whether it stands is the table's call."), and the player gets a notice. Nothing is
  refused, as with an empty weapon (ruling 291).
- **300. Recovering ammunition is the table's** (Mike, by question). Nothing counts what was shot
  in a fight. An ammunition row on the Equipment tab shows its count with a minus and a plus
  beside it, each one piece, at no cost; a player's change is a line of the Adjusted card
  ("Arrows: quantity 4 to 5"), as any quantity's is.
- **301. `[REACH N]` sets Natural Reach, and `[REACH +N]` adjusts it** (Mike; by question, "Set
  and adjust"). `[REACH 2]` on an Ancestry's Root is its Natural Reach in feet; `[REACH +1]` or
  `[REACH -1]` on any Talent adjusts it; `[REACH 0]` is allowed and an adjustment of 0 is refused.
  With no block, Natural Reach is the Size's, as it always was. A character reads the blocks off
  the Talents it owns, live (the highest set, should two Talents set one, plus every adjustment,
  never below 0), so an existing character follows the block when Sync content refreshes its copy
  of the Root; nothing is stored at creation. An adversary's reach is its Size's.
- **302. The equipment build** (Mike, by question, with the talent and action sheets unable to
  pass the content loop: "Equipment only"). `sync_equipment.cmd`, or `node assets/build_all.mjs
  --equipment`, converts `data/equipment.xlsx` alone and brings the web app and the Equipment
  pack sources up to it. No other workbook is converted and no tree, action, background or
  language file is written. Handbook drift is a warning, as in the content loop.
- **303. The workbooks' new names change nothing the pipeline decides** (Mike renamed them:
  `actions_maneuvers`, `actions_activities`, `actions_endeavors`, `talents_ancestries`,
  `talents_callings`, `talents_combat_styles`, `talents_cultures`, `talents_defenses`,
  `talents_magic`, `talents_skills`, and `talents_martial` for what was `weapons.xlsx`). The
  converter tells a workbook by what is in it. The index tool reads the Category from the name
  with its prefix removed; the converter treats an actions workbook under its new name as the
  workbook it was; every message names the file as it is now.
- **304. Sync content refuses sources built for a newer system than the world is running**
  (Claude's, from the design check). A release that adds a field ships code and content together.
  A world still running the older code would write each pack document through its own data
  model, which drops the field it does not know, and then record the document as level with the
  sources, so it would never mend. The sync now compares the index's system version with the
  running code and, when the index is newer, says to restart Foundry and writes nothing.

### How it is built

- **The converter** (`assets/xlsx_to_trees.py`): the `Ammunition` sheet (`AMMUNITION_SHEET`,
  `BUNDLE`, the `ammunition` entry of `EQUIPMENT_COLUMNS`; a name column headed Ammunition, Item or
  Weapon), written as the `ammunition` list of `equipment.json`; `check_ammunition` (a Group no
  weapon carries; a weapon with Reload whose Group has no ammunition; ammunition that ships while
  no weapon that takes it is enabled); `equipment_only()` behind `--equipment`, which tells the
  equipment workbook from the others by the sheet names in its package (`sheet_names`,
  `is_equipment_workbook`) and shares `write_equipment` with the full run; `RENAMED_WORKBOOKS` in
  `carry_over_absent`.
- **The build** (`assets/build_all.mjs`): the `--equipment` mode, a step's `equipment` shape (a
  step that names none is skipped), the mode in the build log; `assets/check_style.py --equipment`
  limits the spreadsheet scan to the equipment workbook; `sync_equipment.cmd`. The build report
  that ends every build still reads every workbook, read-only, for its red-cell and index sheets.
- **The pack** (`assets/build_foundry.mjs`): an Ammunition folder and a `gear` Item for each
  enabled row (`gear:<slug>`; `system.ammunition`, `quantity` the stack, the price said "per 10");
  an armor Item's description from the sheet; the Ancestry chassis's `reach` only where its Root
  sets one.
- **Ammunition in play**: `ammunition` and `isAmmunition` on the gear model
  (`module/data/items/gear.mjs`) with a field on its sheet that suggests the book's Weapon Groups;
  `ammunitionFor` and `takeAmmunition` in `module/data/items/weapon-traits.mjs` (pure, driven by
  the self-test); `loadWeapon` in `module/documents/actor/carrying.mjs`, still the one place a
  weapon is loaded, takes the ammunition and reports what was used and what was short, and
  `reloadWeapon` puts it on the Reload card; the count, its two controls (`adjustQuantity`) and
  the chip's "Carried for it" on the Equipment tab.
- **`reach`** (`module/rules/features.mjs`, `module/rules/kinds/features.mjs`): the keyword and
  the kind, a feature block with no hook. `naturalReach` in `module/config/sizes.mjs` is the one
  computation; `_prepareRules` in `module/data/actor.mjs` collects `features.reach` and
  `module/data/character/offense.mjs` uses it, so Total Reach, the reach ring, "in reach", Support
  and Intercept follow. For the cards: `ancestryFacts` in `assets/parse_rules.mjs` carries a
  Root's set to the Ancestry's record; the chassis model, the wizard's card, the chassis sheet, the
  web app and the compendium document print it.
- **The guard** (`planContentSync` in `module/helpers/content-sync.mjs`; the load offer in
  `starwrought.mjs` shows its message).
- **The names**: `workbook_key` in `assets/index_sheets.py`; `assets/make_maneuvers_xlsx.py`
  targets the Maneuvers workbook under its name of today, so it still refuses to overwrite it;
  the messages of `assets/parse_rules.mjs`, `assets/highlight_automation.py`,
  `assets/build_report.py`, `assets/build_foundry.mjs` and the `maneuver` kind; `data/README.txt`
  and the grammar document. `actions.json` and the action documents keep the old names inside
  them until the next full content build writes them again: they are generated, and the full
  converter is not run on the sheets in progress.

### What the equipment build changed

`data/equipment.xlsx` as saved: 1 of 29 weapons enabled (the Unarmed Strike), 27 of 27 armor, 0
of 3 shields, 3 of 3 ammunition. So the pack sources gained Arrows, Bolts and Bullets and their
folder, **lost Dagger, Shortsword and Spear** (switched off in the sheet; a character who holds
one keeps it), and 27 armor pieces gained their descriptions. The Grammar journal moved with the
grammar document. No other pack document moved. The converter warns that the three kinds of
ammunition ship while no weapon that takes them is enabled.

### Left to the table, and not built

- A weapon starts loaded and a Strike takes no ammunition: only a Reload does.
- Two stacks of one kind are two Items; nothing merges them. A Reload empties the first before
  the second.
- Recovery after a fight, and any count of what was shot.
- The web app and the compendium document list neither ammunition nor a ranged weapon's price
  (their ranged table has no price column).
- A set `[REACH N]` does not move when the character's Size is changed by hand: the block stands
  over Size. An adversary's reach is its Size's.
- `[REACH N]` ships as the kind alone: no workbook that was built holds one, so the card, the web
  app and the document print none until the ancestry workbook goes through a full build.
- Each minus or plus by a player is one Adjusted card.
- The About sheet of `data/equipment.xlsx` still says it follows the handbook's Chapter 5 and
  that sheets other than Weapons, Armor and Shields are ignored: Mike's to reword.
- A new kind of ammunition is its own gear Item (Create gear, then name the Weapon Group on its
  sheet). One made by duplicating the compendium's Arrows remembers where it came from, and
  takes the name "Arrows" back the next time the copies are refreshed, as any renamed copy does.
- **The sync's guard protects from 0.30.0 on.** A world still running 0.29.0 or earlier has no
  such guard: if this release's content is synced into it before Foundry is restarted, the three
  ammunition Items are created without their Weapon Group and then read as level. The build's
  last line says to restart first; a world it happened to is mended by `node
  assets/build_foundry.mjs` with Foundry closed, which compiles the packs again from the sources.
- The equipment build does not run `parse_rules`: it reads the `rules` the last full or content
  build left in `trees.json`.
- `actions.json` and the 83 action documents still carry `data/maneuvers.xlsx` as their source;
  the next full content build writes the new names, and every action document moves once then.

### The design check and the review

**Before the build**, a second reader went over the design. Folded in: the sync's guard (304);
the price said "per 10"; the armor descriptions; a stack In hand first, then by name, so a
player can choose between two kinds; the Weapon Groups offered on the gear sheet's field; the
warning for ammunition that ships with no weapon to take it; the build report knowing an
equipment run; and one correction to what the plan said: the build report at the end of every
build reads every workbook, read-only, so "no other workbook is opened" became "no other
workbook is converted".

**After it**, an independent reader went over the whole diff with the change's intent and none
of its conclusions. No blocking defect. It compared the old converter with the new on the
committed data: every output byte for byte the same but `equipment.json`'s new, empty
`ammunition` list. Seven findings, all mended or stated:

1. **The guard cannot protect the release that introduces it** (medium). Stated above, and the
   builds now end with "If the SYSTEM was updated since Foundry was started, restart Foundry
   before you sync."
2. **A player-facing string still named `data/maneuvers.xlsx`** (the Maneuvers tab's empty-list
   hint). Mended.
3. **The converter and the system disagreed on what takes ammunition**: the converter looked for
   a Reload trait, the system for Reload or Capacity above 0. Mended: one rule (`takes_ammunition`).
4. **A Group column headed "Weapon Group" was refused**, because the name column may be headed
   Weapon. Mended.
5. **The one-time Maneuvers scaffold compared against the old workbook name.** Mended.
6. **A renamed duplicate of the compendium's Arrows is renamed back by a copies refresh.** The
   existing refresh rule; stated above.
7. **The Ammunition sheet's two errors had no recommendation in the build report.** Mended.
   Also: the Natural Reach field shows on an Ancestry's sheet alone, and the rules README lists
   the kind.

### Verified

215 self-test checks (2 new: the `reach` kind with its refusals and the Natural Reach
arithmetic; which stacks feed a weapon, their order, and what a Reload takes and leaves),
`node --check` on all 173 modules, `build_all.mjs --check`, the style check (one failure, the
em-dash in Dwarf Lore B13 of `data/talents_ancestries.xlsx`, a workbook in progress; the
equipment build's own style check passes), the equipment build run for real three times with no
workbook's date or size changed, and the index tool and the red-cell tool run dry on a scratch
copy of the renamed workbooks. A trial of the full content loop on a scratch copy stops at
`parse_rules` on the Human sheet, as before: the reason for the equipment build.

**Driven live, a GM tab and a player tab**, Foundry restarted for the 0.30.0 manifest. Sync
content: 3 created, 27 updated, 3 deleted and the folder, the Arrows document carrying its
Weapon Group, a stack of 10 and "1 gp per 10", the armor descriptions in, Tess keeping the
Shortsword the pack lost. The guard refusing an index stamped 0.31.0 with its message. In an
encounter, with test weapons: a bow's Reload taking one Arrow and saying "Arrows: 1 used, 9
left."; the last Arrow; a Reload with an empty stack loading the bow anyway, with the card's
line and the notice; Silver Arrows In hand used before Arrows, and Arrows first once they were
packed; a weapon with no Weapon Group counting nothing and saying nothing; a Repeating Crossbow
at 2 of 5 Prepared, and three Bolts leaving at Finish; the row's count with its minus and plus;
the chip's "Carried for it: 6 (Bolts)"; a player's plus as "Adjusted Arrows: quantity 4 to 5".
`[REACH 3]` on a test Talent making Natural Reach and Total Reach 3, `[REACH +1]` on another
making them 4, `[REACH 0]` with it 1, `[REACH long]` and `[REACH +0]` stored as errors with what
to write, and the reach back to 2 when the Talents were removed.

**Not driven:** a `[REACH N]` on a real Ancestry Root and its print on the wizard's card, the
web app and the document (no built workbook holds one); a world on 0.29.0 syncing 0.30.0's
content; the equipment build from the double-click itself.

The test world was left as found (Mike's Combat with testpc8 untouched), with the three
ammunition Items in its Equipment compendium, the three weapons gone from it, and a "Content
synced" card.

---

## 0.29.0 (2026-11-15): Strike from the Maneuvers tab, loaded weapons, an Unarmed Strike for everyone, and "in sight"

Built from **Player's Handbook v4.25**; no rule in the handbook moved. Rulings 290 to 296. No rule
kind is new: the `requires` kind reads three more words, and `AUTOMATION_GRAMMAR.md` carries them
(sections 4, 5, 7, 8 and 10). No data workbook was converted, built, staged or written, and one
pack document moves: the Automation Grammar journal. Strike's cell is printed below for Mike to
paste.

Mike, 2026-11-15, on how to write Strike's `[REQUIRES ...]` cell: "I can foresee many situations
in the future where we need some sort of 'if you can see an ally' or 'if you can see an enemy'
etc. / For a ranged weapon, it must also be loaded. / There should be 1/2/3 action buttons on the
Strike row on the Maneuvers tab... when you click on it, you can choose what you want to Strike
with (eg unarmed, the weapon in your left hand, the weapon in your right hand, etc.)." Planned
first (`dazzling-floating-simon.md`); his decisions by question: loading is tracked fully; a
Strike with an empty weapon warns and goes on; ammunition is counted too, as its own step after
this one; every character is given an Unarmed Strike now.

| | Through 0.28.0 | 0.29.0 |
|---|---|---|
| The Strike row on the Maneuvers tab | Showed its card and said the weapon's row pays | Three buttons, ❶ Quick, ❷ Deliberate, ❸ Committed; a click asks what to Strike with, and the Strike runs |
| A character with empty hands | Nothing to Strike with | The Unarmed Strike every character has, always in hand |
| A bow after a Strike | Nothing: the Reload and Capacity traits were numbers nothing used | Empty, in an encounter; the row's chip says so |
| A Strike with an empty bow | The same as any Strike | Still happens; a notice, and a "Not loaded" card |
| Reload | Asked "how many actions?", paid, showed its text, touched no weapon | Loads the weapon in hand for that weapon's own Reload cost; three actions is Prepared |
| "A foe you can see" in a `[REQUIRES ...]` block | `foe within 1000`, for want of a word | `foe in sight` |
| The Strike buttons on a weapon's row | Dim until the row was hovered | Full strength |

### The rulings

- **290. A ranged weapon is loaded or it is not, and the system keeps count** (Mike: "For a ranged
  weapon, it must also be loaded"; by question, "Track it fully"). A ranged weapon with the Reload
  trait takes ammunition: every bow, crossbow and sling in the book. Bolas has no Reload and never
  needs loading. The weapon holds its Capacity, or one shot. The count is the weapon's own
  (`system.loaded`); a weapon that never had it written is full, so every weapon made before
  0.29.0 starts loaded and nothing is migrated. A Strike with it **in an encounter** uses one
  shot at the moment the Strike is certain: as the declaration stands, or as a Strike with no
  target is rolled. A throw uses none, and the attack flow's dice, one for each defender, use none
  beyond the declaration's. An attack cancelled before any die gives the shot back with the
  actions. Outside an encounter nothing is counted, as with actions; "in an encounter" is being a
  fighter in a running Combat, whichever Combat anybody is looking at.
- **291. An empty weapon warns and goes on** (Mike, by question). The Strike still happens: the
  player gets a notice, and one "Not loaded" card tells the table. Whether it stands is the
  table's call. Nothing is refused, here as everywhere.
- **292. Reload loads the weapon, at the weapon's own cost** (Claude's reading of the Reload [N]
  trait, "After firing, you must spend N Interact actions before the weapon can fire again", and
  of the Maneuver's ⓿ to ❻ as the span of the book's weapons). The Reload Maneuver loads the
  weapon in hand that takes ammunition and is not full, and asks which when two do. Its cost is
  that weapon's Reload: never a number the player picks. Three or more is Prepared, as any such
  Maneuver is (two actions now, the rest reserved); Finish at the next Opportunity loads it, and
  Abandon loads nothing. A Capacity weapon is filled whole (PHB: "Reloading its full capacity
  takes the listed Reload actions"). With nothing in hand to reload it says so and does nothing.
  Outside an encounter, and with "Track the six-action round" off, it loads for nothing.
- **293. The count is corrected by hand, and a player's correction is said** (Claude's). The
  Loaded chip on the weapon's Equipment row: a click fills an empty weapon, and takes one shot
  from any other. The weapon's own sheet has the number. Neither costs anything. A player's change
  is a line of the Adjusted card ("loaded 4 to 3 of 5"), as every hand change is; the system's own
  writes are said by the Strike's, the refund's and the Reload's cards and nowhere else. A content
  refresh of the owned copy keeps the count.
- **294. Every character has an Unarmed Strike, and it is always in hand** (Mike, by question:
  "Give every character one now"). The Equipment compendium's Unarmed Strike (1d4 bludgeoning;
  Agile, Close, Finesse, Nonlethal), the character's own copy to edit. Existing characters get it
  once, when the GM first opens the world on 0.29.0; a new character is made with it; one that
  already has a natural weapon gets no second. A natural weapon is in hand whatever its carry
  state says, takes no hand, has no control to put it away (and trying costs nothing), is never
  party loot, and is left out of the glance. **It never stands in front of a real weapon**: Total
  Reach's weapon, a Riposte and an Intercept take a real weapon first and the fist only when there
  is no other (a dagger and a fist tie on reach, and the dagger is taken whichever was added to
  the sheet first). What follows, and is new: a character holding only a
  bow has its Natural Reach (2 ft) where the sheet read 0, so it counts for Support, draws a reach
  ring, and is offered an Intercept as an unarmed Quick Strike.
- **295. Strike is run from its own row** (Mike). The Strike row has the three Strike buttons a
  weapon's row has. A click asks what to Strike with: each weapon in hand, the real ones first by
  name, the Unarmed Strike last, each with its attack modifier, the Strike's damage and its reach
  or range, and "not loaded" where that is so. One choice asks nothing. Then the Strike is the
  weapon row's own, with the same declaration, cost, gate and cards. The row's name is a
  Deliberate Strike; the speech bubble still only shows the card; closing the chooser does
  nothing at all. The system does not know a left hand from a right: two weapons in hand are two
  named choices. Strike is a Maneuver the system runs now, as Reload, Recenter and Pass are, so a
  macro that uses the Strike Item Strikes; for an adversary, which has attack rows and no weapons,
  the row is still its card.
- **296. `in sight`, `loaded` and `unloaded`** (Mike: "I can foresee many situations in the future
  where we need some sort of 'if you can see an ally' or 'if you can see an enemy'"). Three more
  words for a `[REQUIRES ...]` block. `foe in sight`, `ally in sight`, `creature in sight`: the
  character can see such a token, at any distance, by the reading every nearness word already
  uses (a clear line past the walls; the other not Hidden or Undetected; a token hidden from the
  players never; for a Blinded character the system does not guess). `weapon loaded` and `ranged
  weapon loaded`: such a weapon in hand is ready to shoot. `weapon unloaded`: a weapon in hand
  takes ammunition and is not full. The two are not opposites: a Repeating Crossbow at 3 of 5 is
  both. `weapon` and `melee weapon` with no trait named mean a held object and never the fist; a
  trait named (`weapon thrown`, `weapon grapple`) counts the fist for a trait it carries.

### For Mike to paste: Strike

Strike's Automation cell on the Basic Actions sheet of `data/maneuvers.xlsx`, in place of the
`N/A`. Four blocks, every one of which must hold: something to Strike with that can reach, a foe
the character can see, and a body that can act.

```
[REQUIRES foe in reach or ranged weapon loaded or weapon thrown]
[REQUIRES foe in sight]
[REQUIRES not restrained]
[REQUIRES not unconscious]
```

This is his rule as he gave it ("EITHER an enemy is within total reach, or visible, if a ranged
weapon is equipped; AND you are not Restrained/Unconscious"), with "loaded" added as he asked.
A foe in reach is always one the character can see, so the second block costs the melee case
nothing. Reload needs no cell: the system runs it and lists it only while a weapon in hand can
be loaded. **The `[REQUIRES weapon reload]` printed for Reload with 0.28.0 is withdrawn; do not
paste it.**

### How it is built

- **`module/data/items/weapon-traits.mjs`** (pure, driven by the self-test): `ammunitionOf(flags,
  loaded)` (what the weapon holds), `shotPlan(ammunition, { inEncounter, thrown })` (what a Strike
  does to the count: `uses`, `left`, `warn`), `nextLoaded` (the chip's click), `isNaturalGroup`,
  `hasNaturalWeapon`, and the one place the order of weapons in hand is decided: `longestMelee`,
  `strikeOptions`, `reloadOptions`.
- **`module/data/items/weapon.mjs`**: the `loaded` field (nullable; null is "never set") and the
  derived `takesAmmunition`, `magazine`, `shots`, `isLoaded`, `isFull`, `reloadCost`; a natural
  weapon is `held` at prepare, whatever its stored state. `loaded` joins the fields a content
  refresh keeps (`helpers/content-sync.mjs`).
- **The Strike's shot has one writer.** A declared Strike's is the **coordinator's**
  (`combat/attack-coordinator.mjs`): the attack record carries `maneuver.shot` and
  `maneuver.unloaded` (`resolveSource` and `maneuverFrom` in `combat/attack-source.mjs`,
  `AttackWorkflow.create`), the shot is taken as the record is registered and given back by
  `#refundStrike`, both through `#queueShot`, one write after another for a weapon, each reading
  the count as it stands when its turn comes; a new declaration waits for a write in flight before
  it reads the count. "In an encounter" is the record's `combatId`, membership of a running
  Combat (`#combatOf`, and `AttackCoordinator.encounterOf` for a caller outside), never the Combat
  a client happens to view. The attacker's client (`module/documents/actor/attack.mjs`) says "not
  loaded" from the record (`#announceUnloaded`) and writes nothing for a declared Strike; a Strike
  with no target has no record, so its shot is taken there, in `beforeRoll` (`settleShot`). The
  flow's blind dice use nothing. `rollAttack` holds a weapon to one Strike at a time (`STRIKING`);
  `strikeWith({ strike, weaponId, dialog })` is the chooser and then `rollAttack`.
- **Reload** (`module/documents/actor/carrying.mjs`): `reloadWeapon({ item, weaponId, prepared
  })` finds the weapon, asks which, gates, pays or Prepares (the preparation remembers the
  weapon), loads and posts the card; `loadWeapon(weapon)` is **the one place a weapon is loaded**,
  where ammunition will later be taken. `setCarryState` does nothing for a natural weapon.
- **`module/documents/maneuvers.mjs`**: `BUILT_IN_MANEUVERS.strike` and `.reload`;
  `CHARACTER_BUILT_INS` (Reload: for an adversary, which has no weapon Items, the row stays the
  plain Maneuver it was); `ENGINE_REQUIRES.reload` (`weapon unloaded`); Strike leaves
  `PAID_ELSEWHERE`, and the language key `Cost.paidByWeapon` is retired.
- **`module/apps/strike-picker.mjs`** (new): `pickStrikeWeapon`, `pickReloadWeapon`,
  `strikeOptionLabel`; one button for each choice, stacked (`styles/chat.css`).
- **The sheet** (`module/apps/actor-sheet.mjs`, `templates/actor/maneuver-row.hbs`,
  `templates/actor/equipment.hbs`, `templates/item/details/weapon.hbs`): the Strike row's buttons
  (`strikeWith`, which uses the row's own Item), the Loaded chip (`toggleLoaded`), the field on
  the weapon's sheet, "Nothing in hand" when only the fist is there. `weaponNumbers` in
  `helpers/actor-context.mjs` is the one reading of a weapon's numbers for the row and the
  chooser.
- **The words** (`module/rules/requires.mjs`, `module/helpers/situation.mjs`): `in sight` is a
  nearness with `range: "sight"`; `loaded` and `unloaded` are states read before a trait; each
  weapon in hand carries `natural`, `takesAmmunition`, `loaded` and `full`.
- **The fist** (`module/helpers/content.mjs`, `unarmedStrikeData`; `starwrought.mjs`,
  `migrateWorld`'s 0.29.0 step; `module/documents/actor.mjs`, `_preCreate`): the compendium's
  Item, a world weapon of the same name standing over it. When the compendium cannot be read the
  step says so and the world's stamp stops at 0.28.0, so the next load tries that step again. It
  is the first step that creates documents, so the elected GM client alone gives
  (`helpers/authority.mjs`), and any other GM client leaves the stamp short the same way.
- **A full weapon is stored as "never set"** (`SwItem#_preUpdate`): a count at or above the
  magazine is written as null, which reads as full whatever the magazine is, so the weapon
  sheet's field cannot pin a bow at 1 of 1 before it is given Capacity.
- **Every reader of "what is in hand"** told about the fist: `data/character/offense.mjs`
  (`reachWeapon`), `documents/movement.mjs` (`interceptWeapon`), `documents/cards/position.mjs`
  (the Riposte), `canvas/glance.mjs`, `helpers/party.mjs` (`isLoot`), `documents/audit.mjs` (the
  `loaded` line).
- **`styles/character.css`**: the Strike pills read at full strength. A child cannot be brighter
  than its parent, so the rule that set the pills' own opacity to 1 inside the dimmed controls
  group did nothing through 0.28.0; the group that holds them is now undimmed and its other controls
  are dimmed.

### The handbook

- **No redline.** The plan said the Reload [N] row of Chapter 5's Weapon Traits table was empty
  and proposed one tracked change. It is not empty: the cell nests a one-cell table that reads
  "After firing, you must spend N Interact actions before the weapon can fire again", which a
  reader of the cell's own paragraphs does not see. That is the reading built, so the book was not
  touched. The trait says "Interact actions" where `data/maneuvers.xlsx` has a Reload Maneuver;
  whether the trait should name the Maneuver is Mike's.
- **The Bind redline, accepted.** Mike saved v4.25 with all four tracked changes of
  `PROPOSALS["bind"]` accepted and nothing else changed (compared paragraph by paragraph with the
  committed file); recorded again with `build_all.mjs --check --accept-phb`.

### Left to the table, and not built

- **Ammunition** is not counted: arrows, bolts and bullets are not items in the book or the data,
  so a Reload never runs out. It is the next step, by Mike's choice, and it needs questions
  answered first (what a bundle is, what it costs, whether a shot can be recovered).
- An empty weapon is said and never refused. A weapon does not reload itself when an encounter
  ends. An adversary's attack rows have no ammunition.
- The Crossbow Fighting Talents that bend reloading (Practiced Loader, Crank and Move, Snap Shot,
  Covered Reload) are not enabled and not built.
- No ranged weapon is enabled in `data/equipment.xlsx`, so loading acts on nothing shipped until
  a bow's row says Yes.
- Cast could have the same buttons with a spell chooser. Not built.
- The Unarmed Strike is Finesse, so it rolls Agility whether or not that is the higher: the
  book's own reading of the trait (ruling 129), now met by every character.
- `in sight` is line of sight and two statuses; light and sight range are not read.
- A character that ends up with no Unarmed Strike (deleted; made by a player while the Equipment
  compendium was hidden from players; an old export imported over a character) is given none
  later: the chooser says to drag one in from the Equipment compendium.
- A weapon left empty when a fight ends is still empty at the next: Reload between fights costs
  nothing, and a Strike with an empty weapon is said outside an encounter too.
- A Reload of three or more needs the Reload row (it ships) to be Prepared; with no such row in
  the world or the pack it is paid whole and loads at once.

### The review

An independent reader went over the whole diff with the change's intent and none of its
conclusions. No blocking defect; two situational faults in how a shot was counted, and five
smaller things. All mended but the last, which is stated.

1. **Whether a Strike used a shot was decided by the Combat the coordinator was viewing.** A GM
   looking at another Combat made a player's bow bottomless, and the reverse case handed back a
   shot never spent. The file already guarded `combatId` against exactly this. Mended: the
   decision is membership of a running Combat, on the record.
2. **Two clients wrote the count as absolute numbers**: the attacker's after the declaration's
   reply, the coordinator's refund from its own copy. A second declaration that replaced the
   first before the first's write landed returned nothing and then took a second shot, and a
   weapon row's Strike button had no one-at-a-time hold. Mended: the coordinator is the one
   writer for a declared Strike, through a chain for each weapon, and `rollAttack` holds a
   weapon to one Strike at a time.
3. **Two comments promised a missing fist on "the GM's next load"**; the step runs once. Mended:
   the comments say what happens, and the chooser's message says where the fist is.
4. **Reload on an adversary only warned** ("nothing in hand to reload"), where through 0.28.0
   the row asked, paid and showed. Mended: the built-in is a character's alone.
5. **Two GM clients opening the world together would each give a fist.** Mended: the elected
   client alone gives.
6. **Smaller.** A Prepared Reload abandoned under an open "Reload which?" still loaded (mended);
   the weapon sheet pinned a never-set count (mended: a full weapon is stored as never set); a
   shot-only refund was headed "Actions returned" (mended: "Shot returned"); a natural weapon
   longer than the real one beside it would have set Total Reach while the dagger was named
   (mended: the longest is the weapon, and only a tie goes to the real one); a stale comment in
   the situation reader (mended).
7. **Stated, not changed:** an archer with a fist in hand has Total Reach, with what follows for
   Support, the reach ring and Intercept. That is ruling 294, and it is Mike's to overrule.

Mended beside it, older than the release: a Blow the GM cancelled while looking at another
Combat returned no actions, since the refund asked `attacker.inEncounter` on the GM's client; it
asks the record's `combatId` now.

### Verified

213 self-test checks (7 new: the three words and their refusals; what a weapon holds; what a
Strike does to the count; the order of weapons in hand, with a claw longer than a dagger; who
already has a natural weapon; the Strike built-in; Reload as a character's alone; and two
widened: the eight rows paid elsewhere, the engine's six), `node --check` on all 173 modules,
`build_all.mjs --check`, the style check (one failure, the em-dash in Dwarf Lore B13 of Mike's
uncommitted workbook), `build_foundry.mjs --no-compile` (one document moves, the Grammar
journal). Foundry was found stopped and started for the 0.29.0 manifest.

**Driven live, a GM tab and a player tab.** The one-time step: eleven characters given one
Unarmed Strike each, said once, the stamp at 0.29.0; a new character made with it; a copy given
no second; a dagger added after the fist still the reach weapon. The Strike row: its three
buttons at full strength; the chooser with a sword and the fist; one choice asking nothing; the
row's name a Deliberate Strike; a second click under an open chooser ignored; a closed chooser
doing nothing; the speech bubble showing the card; a player's Strike from the row through the
GM's Combat window to the die. Loading, with world weapons (none ships enabled): no shot used
outside an encounter; a shot used at the declaration in one; the chip Loaded, Empty and "4 of
5"; a player's click on the chip as an Adjusted line; the field on the weapon's sheet; an empty
weapon's notice and "Not loaded" card with the Strike still declared; a cancelled attack
returning the action and the shot, and only the action when the weapon was empty; Reload listed
only with something to load, ❶ for a bow, "Reload which?" with two empty crossbows, ❷ for the
light one, ❸ Prepared for the heavy one and loaded at Finish, a Prepared Reload abandoned
loading nothing. `[REQUIRES ...]`: Strike's four blocks on a world copy, the row leaving the tab
when the foe was hidden and when the weapon was empty with nobody in reach, and back; a repeater
at 3 of 5 both `loaded` and `unloaded`. The fist: no control to put it away, left out of the
glance, refused as loot, and offered as an Intercept to a character holding only a crossbow.
**After the review's mends, again:** with the GM viewing another Combat, the player's Strike
still used a shot, and the GM's cancel (after a reload of the GM's client, the attack rebuilt
from its card) returned the action and the shot; two Strikes started at once were one
declaration and one shot; a second declaration replacing the first cost one shot, the first's
returned; an empty weapon's card posted from the record; a Strike with no target using its shot
on the attacker's client; a full count stored as never set.

**Not driven:** a Riposte with the fist, a Committed Strike with a ranged weapon Prepared and
Finished, two GM clients opening the world together, a character created by a player (the test
player may not create Actors), an adversary's Reload row (none exists), and the chooser's Quick
damage on a character whose full damage differs from one die (the test characters' do not).

The test world was left with one fixture on purpose, a world copy of Strike carrying the four
blocks, and the eleven Unarmed Strikes, which are the feature. The drive's Combats, test
weapons, probe characters and cards were removed, and Mike's own Combat and character were left
as found.

---

## 0.28.0 (2026-11-15): the Maneuvers tab: even pips, only what applies, Favorites

Built from **Player's Handbook v4.25**; no handbook moved. Rulings 281 to 289. One rule kind is
new, `requires`, the twenty-second, and `AUTOMATION_GRAMMAR.md` carries it (sections 0, 2, 4, 5, 7,
8 and 10). No data workbook was converted, built, staged or written, and one pack document moves:
the Automation Grammar journal. The blocks the Maneuvers want are printed below for Mike to paste.

Mike, 2026-11-15, with a screenshot of the Maneuvers tab: "1. Some of the action pips are different
sizes. 2. (a) Many actions that should unavailable based on the situation are there. I would like
to only show Maneuvers that the system detects are applicable, but still allow the player to click
a button to see all Maneuvers ... For example, if you are not Prone or Supine, you cannot Stand. If
you have no Spells, you cannot Cast. If nobody is within your reach, you cannot Grapple. etc. (b) I
also want players to be able to 'Favorite' maneuvers; these are always at the top of the list and
are always visible." Planned first (`dazzling-floating-simon.md`); his decisions by question: the
conditions are written in the sheets; a row is also left out for the wrong mode, a cost that cannot
be paid, and not your Opportunity; Favorites are the character's.

| | Through 0.27.0 | 0.28.0 |
|---|---|---|
| A cost on a sheet | A font glyph: ⓿ from another font than ❶ to ❻ and so another size, and the "to" of "⓿ to ❻" drawn at the glyph's size | A drawn disc for each number, all one size, and small words between them |
| The Maneuvers tab | Every Basic Maneuver, always (67 rows on the test character) | The ones that apply now; a button lists the rest, dimmed, each saying why |
| Stand, with the character on its feet | Listed | Left out, once its row carries `[REQUIRES prone or supine]` |
| Cast with no spell; Close with no Control; Gain Control with no Bind; Raise a Shield with none in hand; Pass outside an encounter | Listed | Left out, with nothing to write |
| Search, Train and the other Activities and Endeavors, in an encounter | Listed | Left out |
| A Maneuver you cannot pay for, or one outside your Opportunity | Listed | Left out |
| A Maneuver you use all the time | Wherever its group is | Bookmarked: first on the tab, and never left out |

### The pips (no ruling)

The cost glyphs are font characters. ⓿, ⓫ and ⓬ come from another Unicode block than ❶ to ❿, so a
browser borrows them from another font at another size; and a range's whole cost ("⓿ to ❻") was one
string in one large span, so its "to" was drawn at the glyph's size. `costParts(text)` in
`module/config/actions.mjs` takes a printed cost apart (a pip for each number, the Reaction mark,
the words), `costPipsHtml` writes the parts as markup, and the `swCostPips` Handlebars helper hands
it to the templates: each number is `<b class="sw-cost-pip">`, a disc the stylesheet sizes in `em`
(`styles/sheet.css`), the Reaction mark an icon, and "to", "or" and brackets small text. No font
decides a size any more. Applied wherever a sheet draws a cost as a mark of its own: the Maneuvers
tab's rows, the six action pips in both sheets' headers, the Pass and Recenter buttons, the Strike
and Cast buttons, a Talent's row, the Item window's header and its Cast buttons, the adversary
sheet's abilities, and the title of a Maneuver's chat card. On the test character every disc on
the tab measures 20 px, the header's 19.4 px and a button's 16 px. The names on the tab line up in
one column, since the cost now sits in a column as wide as a range.

`system.glyph` is unchanged, and so is everything that reads it as text: tooltips, the Combat
window, the roll dialog, and the chat lines that say what was spent ("❶ Step"), where ⓿ can still
look larger. A card already in the log keeps the glyph it was posted with. A cost printed inside a
small caption stays the font's glyph: the Overview's movement labels ("❶ Speed") and Strike kinds,
the Item window's field labels and the adversary's Reaction chips. Those are ❶ to ❹, one font and
one size, so they were never uneven; they are a second look for a cost, and not the fault Mike saw.

### The rulings

- **281. The Maneuvers tab lists what applies now** (Mike). By default a row that does not apply is
  left out; **Show every Maneuver** at the top of the tab lists them all, the rest dimmed, each with
  why on the row and every reason on hover ("Needs: Prone or Supine", "Costs ❷, 1 action left",
  "Not your Opportunity"). The toolbar says how many are left out. The choice is the user's on that
  device, on every sheet (the client setting `showAllManeuvers`, with no entry in the settings
  window: the tab's button is the switch, as "Show every Constellation" is).
- **282. The conditions are written in the sheets** (Mike: "In your sheets"). A Maneuver's
  Requirements are prose. The part a machine can check is a `[REQUIRES ...]` block in the row's
  Automation cell: every block must hold, `or` inside one gives alternatives, `not` turns a word
  round. The five Maneuvers the system itself runs carry theirs in code and need nothing written
  (`ENGINE_REQUIRES` in `module/documents/maneuvers.mjs`): Cast `spell`, Close `controlling`, Gain
  Control `bind` and `not controlling`, Raise a Shield `shield`, Pass `encounter`. A block in such a
  row's cell replaces the built-in one.
- **283. A row is left out only when the system knows** (Claude's reading of "that the system
  detects"). Every word is true, false or cannot be told. A block fails only when every alternative
  in it is known false. `not` of "cannot tell" is still "cannot tell". So a character with no
  token on the map keeps every Maneuver that asks who is near, and a hand the system is unsure of
  hides nothing.
- **284. The wrong mode** (Mike). In an encounter, an Exploration Activity and a Downtime Endeavor
  are left out: by the Item's group, or by an Exploration or Downtime trait on a Skill sheet's row
  (Treat Wounds, Survey Workmanship, Train Animal, Convalescent Care). Outside an encounter
  everything is listed.
- **285. Cannot afford it** (Mike). In an encounter with the six-action round tracked, a row whose
  cheapest cost is above the actions left is left out. A range is judged by its low end; a Reaction
  half with a cost of its own counts as a way to pay (Aid ❶, or ⓿↺). With "Track the six-action
  round" off nothing is counted.
- **286. Not your Opportunity** (Mike). In an encounter, outside the character's Opportunity, with
  no approval of the GM's standing for an off-turn Maneuver, everything but a Reaction is left out.
  A Reaction, for the tab, is a row with the Reaction flag, the Reaction trait, or a Trigger. Some
  rows carry a Trigger with no ↺ in their Cost cell (Battle Cry, Sure Seat, Steady the Line): the
  tab keeps them listed, though the engine still charges and gates them as plain Maneuvers, the
  open point of 0.23.0. The GM's Approve brings the rest back until it is used.
- **287. What the system can see** (Claude's). The character's Conditions; the Bind; the spells
  owned; a shield in hand and whether it is Raised; a rigid implement in hand; the weapons in hand
  with their reach and traits. A **free hand** is an estimate: a weapon or a shield is a hand (two
  for a weapon held in two, none for a natural weapon), and gear marked In hand is probably one, so
  the answer is yes when everything in hand leaves a hand, no when weapons and shields alone fill
  both, and "cannot tell" between. **Who is near** is every other token on the viewed scene that
  the CHARACTER can see (the walls between the two tokens, and the Hidden and Undetected statuses),
  edge to edge in feet; "in reach" is the longer of the character's own reach and the reach of
  what is in hand (the sheet's Total Reach alone reads 0 with only a bow in hand, and the free hand
  beside it still reaches). A token hidden from the players, a party token and a dead body are not
  counted, and a Blinded character is "cannot tell". So a foe the players cannot see never makes
  Grapple appear. **The GM sees what the player sees**: nothing asks who is looking.
- **288. Favorites** (Mike: "always at the top of the list and ... always visible"). A bookmark on
  every row. Favorites are listed first, in a panel of their own, in the order they were marked,
  and are never left out: one that does not apply is dimmed and says why. A Favorite is listed
  there and not again in its group. They are the character's (`flags.starwrought
  .favoriteManeuvers`, the slugs of the Maneuvers), so they follow it to every device and the GM
  sees them; by slug, so a Favorite holds whether the row is the Basic one or a copy on the sheet.
- **289. Nothing is refused, and a Maneuver is listed once** (Claude's). The tab is a view. A
  dimmed row answers a click as any row does, and no roll, cost or card reads a `[REQUIRES ...]`
  block; a Maneuver used when it does not apply is the table's. Where a character owns a copy of a
  Basic Maneuver (copied down to edit, or granted by a Talent), the copy is listed and the Basic
  row of the same name is not. A panel with nothing to list says "None applies right now. N
  hidden."

### The block

```
[REQUIRES <condition> or <condition> ...]
```

On a Maneuver's own row and nowhere else (refused on a Talent and on a custom effect). The words:
a Condition's name (`prone`, `grabbed`, `restrained`, `hidden`, `off-guard`, `controlling`, ...);
`supine` (accepted, and never true until Supine is built, so a cell is written once); `bind`;
`spell`; `shield`, `shield raised`; `rigid`; `free hand`; `holding`; `weapon`, `melee weapon`,
`ranged weapon`, `weapon <trait>`; `foe`, `ally` or `creature` followed by `adjacent`, `in reach`
or `within <feet>`; `encounter`. A word it does not know is refused with the list. The stored
rule: `{ kind: "requires", line, text, any: [{ test, not?, ... }] }`. As read: `needs: Prone or
Supine`. A feature block: no tag, no hook point, no switch on the Effects tab. Fixed on the way: a
feature keyword wrapped in `[EFFECT ...]` (`[EFFECT REQUIRES: prone]`, `[EFFECT TRAIT Human]`) is
told its own block in place of the list of tags.

### For Mike to paste: what each Maneuver needs

Each goes in the row's Automation cell on `data/maneuvers.xlsx`, in place of an `N/A` or an empty
cell, or on a line of its own beside the row's other blocks. Until a row has its block the tab
always lists it.

```
Basic Actions
  Reload                    [REQUIRES weapon reload]
  Crawl                     [REQUIRES prone]
  Drop Prone                [REQUIRES not prone]
  Stand                     [REQUIRES prone or supine]

Ancestry and Culture Actions
  Steady the Line           [REQUIRES ally adjacent]
  Move Together             [REQUIRES ally adjacent]
  Rescue Haul               [REQUIRES free hand][REQUIRES creature adjacent]

Acrobatics, Animal Handling, Athletics
  Escape                    [REQUIRES grabbed or restrained]
  Tumble Through            [REQUIRES foe adjacent]
  Kip Up                    [REQUIRES prone or supine]
  Calm Animal               [REQUIRES creature within 15]
  Direct Animal             [REQUIRES creature within 30]
  Disarm                    [REQUIRES free hand or weapon disarm][REQUIRES creature in reach]
  Grapple                   [REQUIRES free hand or weapon grapple][REQUIRES creature in reach]
  Reposition                [REQUIRES creature in reach]
  Shove                     [REQUIRES free hand or weapon shove][REQUIRES creature in reach]
  Trip                      [REQUIRES free hand or weapon trip][REQUIRES creature in reach]
  Reliable Anchor           [REQUIRES free hand]

Diplomacy, Guile, Insight
  Rally                     [REQUIRES ally within 30]
  Talk Them Down            [REQUIRES creature within 30]
  Command the Field         [REQUIRES ally within 30]
  Feint                     [REQUIRES foe in reach]
  Feinting Step             [REQUIRES foe in reach]
  Anticipate                [REQUIRES creature within 30]

Medicine, Performance
  Stabilize                 [REQUIRES creature adjacent]
  Treat Persistent Damage   [REQUIRES creature adjacent]
  Bolster                   [REQUIRES ally within 15]
  Captivate                 [REQUIRES creature within 30]
```

Grapple, Disarm, Shove, Trip and Reposition say `creature`, since they may be tried on anyone in
reach; Feint says `foe`, as its Requirements do. Three more read, and are a judgement about how the
table plays: Release `[REQUIRES holding]` (but a Grab held with an empty hand is not something the
system sees), Sneak `[REQUIRES hidden or undetected]` (only if the table sets those Conditions on
the token), Battle Cry `[REQUIRES foe within 30]` (its Range; its Trigger is still the table's).
Rows whose requirement is judgement stay listed always: cover and concealment (Take Cover, Hide),
the place (Squeeze, Balance, Climb, Swim), tools and supplies, a mount, "willing", a settlement,
Quench the Ember (no word for a kind of Persistent Damage), and every Size limit.

Seen in the sheets and not changed: Grapple's row has Cost 0 with the Reaction trait and no
Trigger, so the tab reads it as a free Reaction; Quench the Ember's cell (`[EFFECT: End Persistent
Fire Damage; LIMIT: encounter]`) names no tag and is one of the red cells.

### How it is built

- `module/rules/requires.mjs`, pure and in the self-test: `readRequires` (the words),
  `requireWords` (the same in English), `checkCondition` (true, false, null), `availability`,
  `requiresFor(rules, engine)`, `maneuverStatus(row, situation)` (the four reasons), `freeHands`,
  `arrangeManeuvers` (Favorites first, no row twice). `module/rules/kinds/requires.mjs` wraps the
  reading as the kind. `conditionIdOf` moved from the `prevent` kind into
  `module/config/conditions.mjs`, so both kinds read a Condition's name one way.
- `module/helpers/situation.mjs`, the one Foundry-aware reader: `situationOf(actor)` (the
  Conditions, the Bind, what is in hand, who is near, the encounter, the actions, the Opportunity,
  a standing approval), `maneuverRow(item)` and `statusOf(item, situation)`.
- `module/apps/actor-sheet.mjs`: one builder for the whole tab (`#maneuverRows`,
  `#prepareManeuvers`) in place of three; `templates/actor/maneuver-row.hbs`, one partial for
  every row; the toolbar and the Favorites panel in `templates/actor/actions.hbs`.
- **The tab keeps itself current.** The sheet already redraws for the character's own changes. It
  now also listens, while it is open, for the Combat (made, changed, ended; a Combatant's change),
  for tokens on the scene (made, deleted, moved, hidden, their disposition, which of the
  character's is selected), for another creature's Conditions (a foe that dies or goes Hidden
  beside the character), for walls and doors, and for a world setting; it waits 150 ms for a burst
  to settle (a timer, never an animation frame), works the list out again and redraws the tab only
  when the list changed. A token dragged far from the character redraws nothing. Who is near is
  worked out only when a row asks, and once for the whole tab.

### Left to the table, and not built

Size limits ("no more than one Size larger"), cover and concealment, tools and supplies, mounts and
animals, "can hear you", "willing", whether a Reaction's Trigger has happened, and anything about
the creature TARGETED rather than who is near. Recenter is always listed, since it is always legal.
A row can leave the list while it is being looked at (a token steps out of reach, the Opportunity
passes); a Favorite never does. Outside the Opportunity the tab is short on purpose: Reactions and
Favorites; a click there still asks the GM, as before. The adversary sheet's abilities are not
filtered. The Reaction Talents offered in the Combat window (Parry, Sidestep, Kneel Behind the
Shield) are Talents and not rows of the tab, so a `[REQUIRES ...]` block cannot be written on
them. Supine, a hand count that knows an Arms Wound, hearing, light and sight range are not read.
A Move that Move Together permits is not known to the tab: the ally's Move row still says "Not
your Opportunity" in that Opportunity, though the drag is allowed and is what the Maneuver is.

### The review

An independent review of the diff found no defect in the grammar, the three answers, the four
reasons, the hand count, the sheet's handlers, the escaping or the stylesheet's order, and nine
things elsewhere, none severe. Mended: "in reach" read 0 for a character whose only weapon in hand
is a ranged one, so a block naming reach would have hidden Grapple and Feint from an archer with a
foe beside them; the watch did not hear another creature's Conditions or a wall, so a foe killed
or gone Hidden beside the character stayed counted until something moved; a LIMITED user's glance
sheet could be asked for a part it does not have (a warning on the screen), here and in the
Constellations toggle since 0.19.0; who is near was worked out on every render of every tab, and
is now worked out only when a row asks; the document said "the viewer" where the code reads the
character; `[REQUIRE ...]`, the singular, read as a block while two messages did not know it, and
is no keyword now; a lit bookmark dimmed when its own row was hovered; the Recenter buttons and
the Item window's Cast buttons still printed the font glyph. Stated and not changed: the ally's
permitted Move above, and the small captions that keep the glyph. Two more were found on a second
read before the review reported and mended first: two Maneuvers of one name on a sheet were
listed as one, and a redraw of another tab could make a stale list look current.

### Verified

206 self-test checks (11 new: the cost splitter and its markup; the kind, every word and every
refusal; the words in English; the three answers; a block failing only when every alternative is
known false; the engine's five; the four reasons; the hand count; the arrangement), `node --check`,
`build_all.mjs --check`, the style check (one failure, the em-dash in Dwarf Lore B13 of Mike's
uncommitted workbook), `build_foundry.mjs --no-compile` (one document moves, the Grammar journal).
Live in the test world with a GM tab and a player tab, on Tess, Wren and the Bandit, with world
copies of Stand, Grapple and Feint carrying their blocks: every disc measured equal on the tab, in
the header, on the Strike and Cast buttons, in the Item window, on the adversary sheet and on a new
card; Cast, Close, Gain Control, Raise a Shield and Pass left out and back as the character gained
what they need; Stand appearing as Wren went Prone and leaving as she stood; Feint appearing as the
Bandit was moved beside Tess, leaving when it was hidden from the players, and returning when it
was shown, on the player's sheet with no click; a far token's move redrawing nothing; in an
encounter, the Activities and Endeavors left out, Rush and Cast left out at one action ("Costs ❷, 1
action left"), only the free Maneuvers at none, only the Reactions outside the Opportunity, and
everything back with the GM's approval standing; the toggle and its count; a Favorite marked by the
GM seen by the player, unmarked and marked by the player seen by the GM, listed first, dimmed with
both its reasons on hover, and still used from its dimmed row (the card posted, ❶ spent). The
player and the GM saw the same list throughout. Driven again for the review's mends: a foe one
foot from a character holding only a sling counted as in reach; Feint leaving as the foe beside
Tess was marked dead and returning as it was not, and the same for a wall drawn between them and
taken down; two Maneuvers of one name both listed; a redraw of another tab during the wait not
hiding a change; the Recenter button's pip. Not driven: a LIMITED user's sheet, the bookmark's
hover, a door. Mike's own Combat and character in that world were left as found.

---

## 0.27.0 (2026-11-15): the Bind, automated

Built from **Player's Handbook v4.25**, which this release redlines in place (four tracked changes
of Claude's, below; the file as Mike had saved it is in `backup/pre-0.27.0/`). Rulings 269 to 280.
No data workbook was converted, built, staged or written, and no pack document moves: Gain
Control and Close are engine code, as Strike and Cast are, and their rows' Automation cells stay
`N/A`. `AUTOMATION_GRAMMAR.md` does not move: no rule kind changes.

Mike, 2026-11-15: "what automation do we have around creating, closing, controlling, and/or
breaking a bind?", then "Plan it" (`dazzling-floating-simon.md`; his decisions by question).
Reading the code beside the book found that once a Bind existed the system kept only part of it
honest:

| What happens | Through 0.26.1 | 0.27.0 |
|---|---|---|
| A bound fighter Moves, Steps, Rushes or Crawls | Nothing | The Bind ends, said on the move's card |
| The Controller Steps toward the foe (Close ❶) | Nothing ended a Bind, and the Close row charged ❶ beside the Step's ❶ | A Close: the Bind holds, one ❶ |
| An adversary attacks (another attack, at its partner, at a third-party Controller) | Nothing: the three rules lived in a character's weapon Strike alone | The same rules for every attack |
| A Cast by a bound fighter, or at a Controller | Nothing | Ends the Bind |
| A Strike at a third party with the bound implement | Nothing | The Bind ends with it |
| The Controller Strikes the partner | The Bind ended at the die, and the Zone it held open closed before the damage (since 0.19.0) | That card's damage may still be placed on the Zone |
| Gain Control ❶ | The row paid ❶ and showed its text | Rolled, and applied from the card |
| A Parry that Stops a Deliberate or Committed Strike | Control outright, on a Graze as well as a Miss (ruling 131) | Follows the Talent: see ruling 271 |

### The rulings

- **269. Only a fighter's own movement ends its Bind** (Mike: "Their own movement"; PHB: "Either
  participant Moves or Steps, unless an ability expressly preserves the Bind"). A drag the system
  counts as that fighter's Move, Step, Rush or Crawl in a started encounter ends it. Giving ground
  3 feet, a Shove and a GM repositioning a token do not: the table presses End Bind for those.
- **270. The shield exception** (Mike). "Ending a Bind" says an attack with an unbound weapon ends
  the Bind before the roll; Chapter 5 says "a shield that Controls a foe's weapon opens a Zone for
  the sword in your other hand". Both stand: while your shield holds the Control, your Strike at
  that foe with another weapon is read as a Strike with the bound implement, which resolves
  before the Bind ends. Any other attack with an unbound weapon ends the Bind first.
- **271. Parry follows its Talent**, replacing ruling 131 (Mike: "A free Gain Control roll"). The
  Talent: "If the Strike is a Graze or a Miss, you may immediately attempt to Gain Control of the
  attacking weapon." A Miss hands Control to any Guard with a rigid implement, as the book says.
  Where the Bind a Parry leaves is neutral (a Graze, or a Quick Strike's Miss) the card offers
  **Gain Control ⓿**, at no further cost by the Subordinate Maneuver rule. Riposte stands beside a
  Parry's Stop, whichever it was.
- **272. A Quick Strike that is Stopped forms at most a neutral Bind** (Mike: "Keep the old
  rule"). The sentence was the book's through v4.15 and was lost in v4.21. Without it "Miss. The
  defender gains Control" would Expose a Quick striker, against the Glossary's "a Quick Strike
  never". The system never changed; the sentence is redlined back.
- **273. A Cast is an attack** (Mike). A bound fighter who Casts ends their own Bind before the
  roll; a third party's Cast at a Controller ends that Control.
- **274. Gain Control's Failure makes the Bind neutral**, even when the foe held Control (Mike:
  the row read literally, "Failure A neutral Bind forms").
- **275. Gain Control is a Melee check against the partner's Guard Threshold.** An adversary rolls
  nothing in this system, so for an adversary's Gain Control the partner rolls Guard against the
  adversary's Attack Threshold and the degree is read from the other side, as a Defense roll is
  (Mike chose to build it). Two adversaries settle it by hand.
- **276. A Strike that "resolves before the Bind ends" keeps the Zone on its own card** (Claude's,
  Mike's to overrule). Every Bind an attack ends is ended before its first result card; the Zone
  the attacker's Control held open rides on that pairing's card, and the card's damage may be
  placed there, at Protection 0, with the Wound on a Critical Hit. A damage button may never be
  pressed, so the Bind cannot wait for it.
- **277. Close needs no click** (Claude's). The Controller's Step that ends nearer the foe IS the
  Close: the same ❶ as a Step, and never worse. The Close row says the drag pays.
- **278. Momentary Control** (Mike chose to build it; PHB, Size and Binds). Two or more Sizes
  apart, the smaller fighter's Control falls back to a neutral Bind at the end of its next
  Opportunity, and the larger fighter's movement does not end the Bind. "After its first benefit
  is used" is left to the table, with Make neutral.
- **279. A Bind can be formed by hand** (Mike, who declined it at 0.19.0: automatic endings make a
  way back more useful). Neutral, with the one token targeted; the dialog names both implements.
- **280. Gain Control takes no -2 for a Controlled implement, and a fighter who already Controls
  cannot use it** (Claude's, Mike's to overrule). The row carries the Attack trait and the book
  puts the -2 on "attacks with the Controlled implement"; Gain Control is read as the contest for
  the line, as the Example of Play rolls it, so a Controlled fighter is not handicapped twice.

### How it works

- **One pure module decides everything**: `module/combat/bind-rules.mjs` (no Foundry global, so the
  self-test drives it): `usesBoundImplement`, `attackBindPlan`, `movementBindPlan`, `bindOffer`,
  `gainControlOutcome`, `sizeGap`, `isLarger`, `momentaryFor`, `momentaryStep`. The callers write
  what it says.
- **Attacks, at one moment for every source.** With every die in and before the first result
  card, the coordinator builds the attack's Bind plan once (`AttackCoordinator.#planBinds`, then
  `#endPlannedBinds`):
  the attacker's Bind ends (the bound implement, another weapon, a Cast), and a defender who
  Controls someone else loses the line. The plan is kept on the attack record (`workflow.bind`,
  in `AttackWorkflow.create`, `projectFor` and the card's `PUBLIC_KEYS`), so a sweep at a third
  party and at the partner reads one answer and a coordinator rebuilt mid-resolution does not
  decide again. A Strike or a Cast with no target keeps the attacker's own rule, through the
  same plan (`rollAttack`, `castSpell`).
- **What outlives the Bind rides on the card**: `controlZone` and `controlledAttack` in the flags
  of every Attack and Defense card. The damage roll offers the Zone and the Apply reads it as
  Exposed (`SwDamage.roll`, `SwDamage.apply`, `zoneProtection({ exposed })`), on this client or
  through the GM's relay, for the card's own target only. A reroll copies both and never works
  them out again; an adversary's Attack Threshold is read with the card's answer
  (`attackThreshold(attacker, maneuver, { controlled })`).
- **Every automated end names its Bind** (`endBind({ id, reason })`): one that lands late cannot
  clear a Bind formed a moment later from the new card. The card says why (`Bind.endedBy.*`).
- **Movement** (`settleBindOnMove` in `documents/movement.mjs`): asked for every drag the system
  counts as the fighter's own, whatever the `trackActions` setting. A Close is the Controller's
  Step that ends nearer the partner, centre to centre. `close` joins `PAID_ELSEWHERE`.
- **Gain Control** is `SwActor#gainControl` (`documents/actor/bind.mjs`), a built-in
  (`BUILT_IN_MANEUVERS["gain-control"]`) and a button on the Bind line. The partner is the Bind
  partner, so nothing is targeted; the gate is passed and the ❶ paid when the roll is made. The
  result is drawn under the check card from its flags and the Bind as it stands
  (`documents/cards/gain-control.mjs`): Take Control for the side it favours, shown to that side's
  owner and the GM, or the Bind made neutral; the roller's own side is written at once. An
  adversary posts a request card whose Roll Guard button the partner's owner presses.
- **"Off-Guard until its next Opportunity"** (a Critical Success) is the first condition in the
  system with an expiry of its own. A one-shot token on the Bind record (`pressed`) makes the
  Controlled side put a flagged Off-Guard on itself, so the pair-keeper carries it to a body the
  roller does not own, as it carries the Zone; the turn-change sweep takes it off as that
  fighter's Opportunity begins (`settleBindWindows` in `rules/effects-state.mjs`), and no other
  Off-Guard is touched.
- **Momentary Control**: the Controller carries `flags.starwrought.momentaryControl`, counted in
  the same sweep; both sheets' Bind lines say so while it runs.
- **The Bind line** (both sheets): Gain Control, Take Control, **Make neutral** (the Controller
  lets go; `releaseControl`), End Bind. With no Bind, in an encounter: **Form a Bind**.
- **What a Stop offers** is `bindOffer`, read by `dice/check/position.mjs`.

### Mended on the way

- **A new Zone on a Control that already stood never reached a partner the writer did not own.**
  The pair-keeper compared the state and the partner alone; it compares the Bind's identity, its
  Zone and the Critical Success token too (the sweep at load still compares state alone, so the
  two sides cannot rewrite each other).
- **An adversary's roll against another adversary never took the -2** for a Controlled implement.
- **`FEATURES.md` said a partner you do not own needs its owner's click.** The GM's client, or the
  partner's owner's, has written that side since 0.5.1.

- **`STARWROUGHT.Notify.noItem`** was used by a spell card's damage button and was in no language
  file; it is now.

### Mended after the review

An independent reader went through the diff (no defect in the attack rules, the movement rule or
the pair-keeper; seven findings in what surrounds them, all mended and driven again):

- **A Gain Control card could be applied again.** A Bind keeps its identity through Take Control
  and Make neutral, so an old Success offered its button once more the moment the Control was
  lost: a free Control with no roll. A result is now written once. The Bind card the write posts
  names the check card (`flags.starwrought.gainControlApplied`, `appliedRecord`), the button is
  offered only while nothing has been written from the card, the result changes something, and
  the Bind is still as it stood when the die was thrown; a reroll's card is read against the
  Bind as it stands (`gainControlForReroll`).
- **The adversary's Attack Threshold was printed when the GM pressed Roll Guard.** It is withheld
  whoever rolls, as the attack flow withholds it on every Defense card.
- **Gain Control from the Bind line was not held to one use at a time.** A double-click paid and
  rolled twice. One at a time for a fighter now (`GAINING`), and one write for a card at a time.
- **A blind Gain Control roll acted on its result** on the roller's client (the Zone picker
  opening said the degree). It waits for the GM's button.
- **An adversary's move that ended a neutral Bind was said only on its move card**, which is
  whispered to the GM. The Bind's own card says it in public.
- **The Off-Guard was only ever taken off by a turn change.** Outside an encounter it is not put
  on (the card still says it), and the encounter's end reaches a body that has left the tracker.
- **The attack's plan reached the card after the Binds had ended.** It is written first
  (`#planBinds`, then `#endPlannedBinds`); a coordinator rebuilt in between runs the ends again,
  which names each Bind and so repeats nothing.

### The handbook

`python assets/phb_propose.py Starwrought_Players_Handbook_v4.25.docx --in-place --backup
backup/pre-0.27.0 --proposal bind`: four tracked changes by Claude, for Mike to accept or reject.

- **Binds**: after "Miss. The defender gains Control of the attacking implement.", "A Quick
  Strike that is Stopped forms at most a neutral Bind." (ruling 272).
- **Ending a Bind**: after "...the Bind ends before the attack roll.", "A Cast is such an attack.
  A shield that holds the Control is the exception: its bearer's Strike with another weapon
  against that foe resolves before the Bind ends, as a Strike with the bound implement does."
  (rulings 270 and 273).
- **Conditions, Bound [X]**: "or when a Strike between you resolves" becomes "or when either of
  you attacks", as Ending a Bind has it.
- **Conditions, Controlled [X]**: "Recenter ❶ or Step to end it." becomes "Recenter ❶, Move, or
  Step to end it."

Rulings 269, 271 and 274 to 280 change no sentence of the book: it says "Moves or Steps"
already, and Gain Control, Close and Parry are Maneuver and Talent text, which lives in
`data/*.xlsx` since v4.25.

### Worth knowing

- **A held shield is always the implement that Binds.** The system names a shield before any
  weapon when you Guard. A neutral Bind on your shield ends when you Strike with your sword (the
  book's rule), and a foe who Controls your shield puts no -2 on your sword. Form a Bind lets you
  name the sword instead; the card's button does not.
- **Close is inferred**: any Step by the Controller that ends nearer the foe keeps the Bind.
- **Adversaries are typed numbers.** Off-Guard on an adversary is a token status that moves no
  Threshold, as before, and an adversary's Strike has no damage card, so the Zone it may still
  use is a line on its result card for the GM.
- **With no GM connected**, an end on a body nobody present owns is named in the attack card's
  log and waits.
- **An undo of a move does not bring the Bind back.** Form a Bind does.

### Left to the table

Giving ground, a Shove and a GM's repositioning (End Bind); one Bind for each fighter, where the
book allows one for each implement; a Disarm (a dropped or put-away implement ends the Bind
already); "after its first benefit is used"; two adversaries contesting a Bind; and the Talents
that bend these rules (Winding, Feeling, Catch the Blade, Clinch), none enabled yet.

### Verification

- `node assets/test_rules.mjs`: 195 checks, nine of them new (every rule above from plain data,
  the attack record keeping its plan, the Close and Gain Control rows).
- `node --check`, `python assets/check_style.py`, `node assets/build_all.mjs --check`.
- The redline read against its backup: the same 2,351 paragraphs, four insertions, two deletions.
- An independent review of the diff (seven findings, none in the attack or movement rules; all
  mended, above), and the mended paths driven again.
- Live in the test world with a GM tab and a player tab, the die pinned: each kind of movement,
  a Close, a GM's off-turn drag and giving ground; an adversary's attack, a third party, an ally,
  the carried -2, the Controller's Strike with its damage through the GM's relay, the shield
  exception; Gain Control at all four results, for a player (the Threshold withheld) and for an
  adversary (the player's Guard roll); a Parry's Graze, Miss and free Gain Control; the Off-Guard
  ending (at the partner's next Opportunity, at the encounter's end, and never put on outside
  one), and outliving a GM's own; a momentary Control; Form a Bind; both sheets' Bind lines; an
  old card not offering its result twice; two Gain Controls at once being one.
  **Not driven**: a Cast (no spell ships enabled), a blind Gain Control roll, a reroll of a Gain
  Control card (only a `reroll` rule throws a check's die again), and a table with no GM
  connected.

---

## 0.26.1 (2026-11-15): N/A in an Automation cell means "no automation"

Built from **Player's Handbook v4.25**, as Mike saved it after reviewing the 0.26.0 redline (the
same edition number; `data/SYNC.json` records the file again, below). No ruling: nothing about the
game changes. No data workbook was converted, built, staged or written; the one pack document
that moves is the Grammar journal.

Mike, 2026-11-15: "For Maneuvers, Talents, etc. that do not require automation, I am going to put
N/A in the Automation field. Make sure the engine doesn't confuse that with automation grammar."
Planned first (`dazzling-floating-simon.md`). Reading every place the cell is read showed where
the mark was safe and where it was not:

| Where N/A is typed | Through 0.26.0 |
|---|---|
| A sheet cell holding exactly `N/A`, `None` or a dash, read by the converter | Already an empty cell (`blank_none`, on tree, Background and action sheets alike). Nothing reached Foundry. |
| The same cell, read by the red-cell tool | Painted **red** as "unknown rule kind", with a comment, and listed in `build-report.xlsx`: the tool reads the workbook itself and asks the grammar. |
| Any other spelling in a sheet cell (`NA`, `N.A.`, `[N/A]`, `N/A` under a comment line) | Passed through as text; the grammar refused it; the release build stopped, and the content loop stored an error. |
| A world Item's Automation box in Foundry | Stored as an error, red on the sheet. |

(The plan's table said the converter passed an action sheet's `N/A` through. It does not: every
column of an action row is read through the same `blank_none`. The red cell and the other
spellings were the real gaps.)

- **The grammar skips it.** A line that says only "no automation" is skipped as a blank line and
  a `#` comment are, before anything reads it as a kind word, a tag or a block: no rule, no error,
  never "unknown rule kind". The words are `N/A` in any case, `NA`, `N.A.`, `None` and a lone
  dash, with or without a full stop or square brackets (`isNotApplicable` in
  `module/rules/syntax.mjs`, which imports nothing).
- **It is the whole line.** `[EFFECT N/A]`, `CHECK: N/A` and `N/A for now` are still mistyped
  lines and are refused as before.
- **N/A beside rules is warned about, and the rules stand.** The likeliest slip is an N/A left
  behind when automation was written. The pipeline prints the warning once per cell and
  `build-report.xlsx` lists it with what to do; Foundry ignores warnings, as it always has.
- **A cell that says nothing else is an empty cell to the build** (`isNotApplicableCell`;
  `parse_rules.mjs` and `build_foundry.mjs`): no rules, nothing counted, and the Item's Automation
  box empty, whatever the spelling.
- **The red-cell tool never paints it**, clears a red it painted on an earlier run, and says how
  many cells are marked ("1 marked N/A"), in its last line and at the top of
  `automation-cells-report.md`. A blank cell is a row not reached yet; an N/A cell is one that
  has been.
- `AUTOMATION_GRAMMAR.md` section 1, `data/README.txt` and the rules README say so. A new kind
  must not take `na`, `none` or a dash as its word.

### The handbook, as Mike saved it

Between 0.26.0 and this release Mike went through the redline in
`Starwrought_Players_Handbook_v4.25.docx` and saved it, so the build check reported the
same-numbered file changed. Read against the committed file: **all fourteen tracked changes are
accepted** and none is pending, and three places carry his own edits:

- **Chapter 8**: the Subordinate Maneuver rule is a paragraph of its own under a new heading,
  "Subordinate Maneuvers". Its words are unchanged.
- **Supine**: the cell reads "Off-Guard; -2 Situation to Attacks (except melee Attacks against
  adjacent creatures, Grapples included); +2 Situation to Evade vs. ranged Attacks. You cannot
  Move, Step, Rush, Leap, or Crawl; forced movement affects you normally." and, on a second line,
  "Stand ❶ to clear (you can stand directly from your back), or Roll Over ❶ to become Prone."
  "Lying on your back." and Claude's sentence "Supine is not Prone ..." are not in it, so whether
  a rule that names Prone also means Supine is unsaid.
- **Prone**: a second line, "Stand ❶ to clear, or Roll Over ❶ to become Prone." **This reads like
  a slip**: rolling over from Prone makes you Supine. It is his to mend; the system implements
  neither Supine nor Roll Over (ruling 266).

None of the three changes what the system does, so the file was recorded again with
`node assets/build_all.mjs --check --accept-phb` (ruling 265 said this would be needed once).

### Checked

- `node assets/test_rules.mjs`: 186 checks pass (184 at 0.26.0). New: nineteen spellings each
  read as no rules, no errors and no warnings, in a cell and in the custom effects field; what is
  not the mark (`# N/A`, `N/A for now`, `banana`, `[EFFECT N/A]`, `[TRAIT None]`); a rule beside
  the mark stands with one warning at the mark's line; a mark beside an unreadable line leaves the
  error to speak.
- `python assets/highlight_automation.py --dry-run`, its report sent to a scratch file: 152
  Automation cells in the saved workbooks, one already marked N/A and not painted, no N/A line
  called unreadable, nothing written.
- `node --check`, `python assets/check_style.py` (one failure, the em-dash in Dwarf Lore B13 of
  Mike's uncommitted workbook), `node assets/build_all.mjs --check`.
- The handbook as saved, against the committed file: 2,504 paragraphs to 2,508, 53 tables in
  both, no tracked change pending, three text changes (above).
- Live, in the test world: `N/A` typed into a world Maneuver's Automation box saved with no red
  row and "No rules."; `N/A` above a real line, and the line read; `[EFFECT N/A]` still red. The
  test Item was deleted.

---

## 0.26.0 (2026-11-15): Player's Handbook v4.25

Built from **Player's Handbook v4.25** (Mike's edition of 15 November 2026, with the recommended
changes this sync redlined into it read as accepted; `v4.25-sync-report.md` in the project root
has the whole account and the rulings, 252 to 268). `data/SYNC.json` is stamped v4.25. No data
workbook was converted, built, staged or written: `data/ancestries.xlsx`, `data/maneuvers.xlsx`
and `data/callings.xlsx` are Mike's, in progress. The pack documents that move are the Grammar
journal and the content stamp.

Mike, 2026-11-15: "Plan the sync", and "also for the next release, redline the PHB with the
Subordinate Maneuvers rule." Of v4.25 itself: "I removed ALL Talent details in Chapter 6 as well
as ALL of the Maneuver details from Chapter 8 from the PHB; it is a lot of work to keep it
consistent with the talent spreadsheets in the data folder. Once all of the spreadsheets are
finalized, I will use them to build that part of the PHB." Planned before any code moved
(`dazzling-floating-simon.md`): the book read against v4.24 with v4.24's tracked changes taken as
accepted, the system surveyed for what each changed sentence touches, three decisions asked
before the plan and four more on its first draft, and the attack flow's part checked against the
code by a second reader, whose eleven corrections were folded in (the largest: dice must be thrown
one at a time, or two open dialogs both carry a once-only bonus).

### What v4.25 changed

**Removed.** Chapter 6 (every Constellation's Talents: 586 lines and 82 tables) is one paragraph
and a placeholder. Chapter 8's Maneuver, Activity and Endeavor details are a placeholder. So
**`data/*.xlsx` is the only source for what a Talent, a Maneuver, an Activity or an Endeavor
says** (ruling 264); the handbook stays authoritative for the general rules and for the tables it
still prints. `CLAUDE.md` and `data/README.txt` say so.

**Seven changed sentences**, and what each did here:

| The book | The system |
|---|---|
| Area Attacks: "make one roll per creature ... the PC rolls once per target" | One die for each defender, for every attack a player makes at several targets (below) |
| Persistent Damage: two effects of one type "are treated as two, independent effects" | A Torso Wound's bleed is listed beside another bleed (ruling 261) |
| Reactions: "you may only use one Reaction at a time" | Left to the table, Mike's choice (ruling 262) |
| Multipliers and Divisors: a divisor example and an order | Combined where two effects meet on one value (below) |
| Chapter 5: four weapon-capability paragraphs gone | Nothing in the repository named them (ruling 268) |
| Downtime Mode: "Endeavor", "Retraining or Training" | The web app's two sentences |
| The Proficiency table: "Minimum Talents in Constellation" | The web app's column header; the counts are the same number |

### One die for each defender (rulings 252 to 254, 267)

Mike, asked whether the new sentence was for area spells alone: "ANY attack (whether it is a
spell, or a cleave/sweep attack with a weapon, or an alchemical bomb, etc.) with multiple targets
should be treated in this same way." Through 0.25.0 a player attacker threw one die and it was
read against every defender (ruling 155).

- **A die for each pairing.** The Combat window lists one Roll row per defender, named for the
  defender and showing that defender's revealed answer; the attack card has a Roll Attack button
  on each row, shown to the attacker's owner and the GM, and each row prints its own roll. The
  one attacker button and the roll line above the list are gone. The roll dialog's title names
  the defender ("Shortsword: against Bandit"), read from the attack's own record, for a weapon, a
  spell and an adversary's flat roll alike. An adversary's Blow at player characters is unchanged
  (each player rolls Defense); adversary against adversary is one flat die per defender, the GM's.
- **Dice are thrown one at a time** (ruling 254). Each die is its own roll, so a bonus that
  applies once (a `LIMIT: round` line, a result an ally gave, an armed claim, a custom effect
  lasting one roll) is used by the first die and is gone for the next. `rollFor` queues one
  roller's dice on that roller's client and opens the next dialog only when the die before it has
  been handed in; a second click on a die already being thrown joins it. Outside an encounter a
  once-a-round bonus has no round to count, so every die gets it, as two separate rolls always have.
- **A die is stale only against its own reveal.** A sibling's die landing first, or another GM
  taking the attack up, no longer makes a die "moved on" after it has been thrown.
- **A reroll is one pairing's** (ruling 253). The card rerolled is the only one thrown again, and
  the attack card's row follows it, its printed total included. This reverses ruling 155 and
  0.5.3's "rerolls them all", which followed from the one die.
- **Paid once.** The Strike or Cast is paid when it is declared, as before; a cancel returns it
  only while no die has been thrown.
- **Shift-click rolls with no dialog**, on the Combat window and on the card, as on the sheet.
- **A Prepared Committed Strike keeps every target** (ruling 267). It remembered one and Finished
  against the first alone; a Prepared Cast already kept them all.
- **What several dice change.** Support and Unwieldy are read for each die's own defender (the
  first target's stood for all). Three targets are three chances of a Critical Hit, and three
  Flare offers, from one Maneuver. Pay It Forward's button is on the one card whose die used the
  Aid. The "not holding it" warning is said where the Strike is declared and the Grabbed card
  with the first die, not once per die.
- **A card left mid-attack by 0.25.0** still resolves with its one die, and offers no second roll.

### Multipliers and Divisors (rulings 255 to 257)

Mike: "Where two effects meet". The rule is applied where two effects meet on one value, and
nowhere else.

- **Overlapping Difficult terrain** is 1 plus each region's increase: two regions at ×2 cost ×3,
  where they multiplied (×4). Each region is one effect, whatever its kind (ruling 256, a reading
  of Claude's: two overlapping regions of the same kind are ×3 too).
- **The party's Travel Speed.** An Activity's pace and the terrain's meet: a half-pace Activity
  over Difficult Terrain is a third of the Speed, over Greater Difficult a quarter, and Hustle
  over Difficult Terrain is the plain Speed. Each member's figure is combined first and the
  slowest under the terrain sets the pace; the three printed figures round down (ruling 257; feet
  a minute and miles a day were rounded to the nearest).
- **The Legs.** The Critical Hit effect's halving and a Legs Wound's are two effects: a third.
- **Left as the book words them:** a second Legs Wound "halves what Speed it had left"; a Step,
  a Crawl, a Leap and a Rush take their own fraction of the Speed you have; the damage order
  keeps its own halving and Critical doubling.

### The Critical Hit effects, tracked until a Recenter (rulings 258 to 260)

Not in the first plan. Mike, of the line that listed it as not built: "why not? let's do it!"
Through 0.25.0 a Critical Hit to the Torso set Off-Guard and nothing ended it, and the Arms, Legs
and Head effects were a line on the applied card "for the table to hold".

- Each Zone carries a mark, `system.zones.<zone>.critical`, on characters and adversaries alike.
  The damage pipeline sets it when a Critical Hit that is not a Graze does damage.
- **Arms:** −2 Situation on attack rolls (a character's), on the Attack Threshold and the flat
  roll (an adversary's). With an Arms Wound: −4. Mike, asked: "-4, two effects".
- **Legs:** the Speed is halved, and everything measured from it; a third with a Legs Wound.
- **Head:** no Reactions, the same block a Head Wound sets, so the Combat window offers the basic
  Defense alone.
- **Torso:** Off-Guard, the condition, as before; now read off the Zone as well, so it stands
  exactly as long as the mark does.
- **Recenter ends all four** and its card names the Zones. The Off-Guard the Critical Hit itself
  put on goes with the Torso's effect (ruling 259); one that was already there (the GM's, from
  the token palette) and a Torso Wound's own stay. A Talent that prevents Off-Guard prevents the
  Torso's effect with it.
- **A switch on each Zone** of both sheets, a small burst beside the Exposed toggle, amber while
  the effect runs, sets or ends it by hand. That is the GM's remedy for the book's "an area Attack
  does not automatically gain these location-specific effects", which the system cannot yet tell
  (ruling 260). A switch a player presses is said in chat ("Adjusted: Critical Hit effect on the
  Arms on"), as a Zone Exposed by hand is.
- The Combat window's line for a defender with no Reactions says which it is: a Head Wound, or
  "A Critical Hit to the Head: no Reactions until you Recenter".

### Target what is inside a template (ruling 263)

Not in the first plan either. Mike: "for Areas on the map... is there functionality to place/move
Area templates around, to automatically include targets?" Foundry v14 folded measured templates
into Regions: anyone may draw one in the Regions controls' template mode and move it. The system
adds the step core leaves out.

- When you draw a template, or move, turn or reshape one of yours, **your targets become the
  tokens inside it**. Your next Strike or Cast then declares at all of them and rolls once for
  each. A client setting turns the automatic step off.
- The Regions controls have a **Target what is inside** button, for the selected Region or your
  newest template; `game.starwrought.targetInside(region)` does it from a macro.
- "Inside" is Foundry's own test. **A player never targets what they cannot see**: a token the GM
  has hidden, or one their vision does not reach, so a template drawn over a closed room names
  nobody in it. The GM's automatic step leaves a hidden token out, since the next attack would
  put its name on a public card; the GM's button and the macro, pressed on purpose, take it. Your
  own token is not left out. A Region that carries a behavior (Difficult terrain) is never
  treated as a template.
- This aims an area and rules none of it: a spell's own shape and size are still its Talent's
  words, and no Cast places a template or removes one.

### The redline, in the handbook itself (rulings 265 and 266)

Mike, of the defects the plan listed as his: "please redline the actual Word doc with recommended
changes." Asked where, since the earlier proposals were separate copies and the v4.24 Preparing
one was never merged: in v4.25 itself. `assets/phb_propose.py --in-place` copies the untouched
edition to `backup/pre-0.26.0/`, refuses while Word holds the file, parses the result before it
replaces the edition, and leaves every change a tracked change by the author Claude. Fourteen
paragraphs, each checked against the backup (with every change rejected the text is the backup's):

| Where | Recommended change |
|---|---|
| Chapter 8, the Maneuvers paragraph | Appended, Mike's rule: "When a Maneuver has you perform another Maneuver as part of it, that second Maneuver is subordinate: you pay only the listed cost of the Maneuver you are performing, and the subordinate Maneuver costs no additional actions unless stated otherwise. It keeps its own Requirements, checks, and effects." |
| The cover | v4.23 to v4.25 |
| Chapter 4, Preparing; the Glossary's Prepared; the Preparing condition | Two actions, where Chapter 2 and the Prepared trait already say two |
| Chapter 2, Modifiers | The lost opening words: "When calculating Modifiers, " |
| Chapter 4, Downtime Mode | "an Endeavor" |
| Chapter 4, Area Attacks | "Attack Threshold" |
| Chapter 5, Flares | "the Train Endeavor" |
| Chapter 4, Reactions | "You cannot Counter a Counter or an Intercept." struck; Counter left the book in v4.21 |
| Chapter 3, Culture | "Serrovanians" and "Serrovanian" for a Golarion people |
| The Exploration trait | "you travel at the Speed the Activity lists: Full, Half, or Double your Travel Speed." |
| The Conditions table, Prone | "-2 Situation to Attacks", typed as Supine's is |
| The Conditions table, Supine | Mike's rules, below |

**Supine** (ruling 266). Mike sent rules for the empty cell while the sync was being built:
"review them and include them in the redline with any suggested changes." They are in the cell as
he wrote them, in the table's one-cell style and in the Prone row's own formatting: "Lying on your
back. Off-Guard; -2 Situation to Attacks, except melee Attacks against adjacent creatures
(Grapples included); +2 Situation to Evade vs. ranged Attacks. You cannot Move, Step, Rush, Leap,
or Crawl; forced movement affects you normally. Stand ❶ to clear (you can stand directly from your
back), or Roll Over ❶ to become Prone." Three suggestions of Claude's: Roll Over named in the cell
as the way to Prone; Prone's own −2 typed Situation beside it; and one sentence as its own
insertion, so it can be rejected alone, "Supine is not Prone: a rule that names one does not mean
the other", since Hold Your Ground's immunity, the final Legs Wound and the Unconscious row all
name Prone. His Roll Over ❶ (Motion: "Change from Prone to Supine, or from Supine to Prone") and
Drop Prone's choice are rows for `data/maneuvers.xlsx`, where a Maneuver now lives; the book no
longer lists them. **The system implements none of it**: it has Prone alone until Supine is built.

The sync read the file with these changes as accepted; each is wording or something the system
already does. The stamp records the redlined file, so when Mike accepts or rejects and saves, the
build reports the same-numbered file changed once and `node assets/build_all.mjs --check
--accept-phb` records it again.

### Also

- **Persistent Damage** (ruling 261): `persistentDamageOf` no longer leaves out a Torso Wound's
  bleed when another bleed is present. "Keep the higher" was implemented nowhere else.
- **Words players see.** The web app: "Min. Talents in the Constellation", "an Endeavor", "the
  Train Endeavor", "Playtest v4.25". The compendium's opening sentence names v4.25 for the rules
  and the spreadsheets for the Talents and Maneuvers. The Activity hint no longer cites a table
  the book dropped.
- **Two tools.** `assets/check_style.py` picks the handbook edition by its number (a plain sort
  of the folder read a proposal file, or v4.9, as newer). `assets/phb_propose.py` gains
  `--in-place`, an `insert` edit (a few lost words, nothing struck) and an empty table cell
  filled in the run formatting of the cell above.
- **Mended on the way.** The attack card's fallback write could put its flags a revision behind
  when two dice were submitted close together, where clients ignore the broadcast (traced by the
  second reader, not seen in play). A row's total did not follow a reroll.

### The review

An independent reader went through the diff once the code was complete, with the installed
Foundry's own source beside it. It found no defect in the attack flow (the queue, the staleness
test, who sees which button, a card left by 0.25.0, the Prepared Strike and the Legs' Speed with
no Critical Hit all traced sound) and six elsewhere, none blocking, all mended:

1. **A player's template could target, and name, tokens the player cannot see.** The first cut
   left out only tokens the GM had hidden; vision was never asked. Now a player's template takes
   what core would let them target by a click, and the GM's automatic step leaves a hidden token
   out (ruling 263).
2. **A Critical Hit effect switched by hand by a player was silent.** The audit knew a Zone
   Exposed and not a Zone's Critical Hit effect; it says both now.
3. **Ending the Torso's effect took off any Off-Guard**, the GM's own included, and a Talent that
   prevented Off-Guard left the Zone marked and the −2 standing. The Off-Guard is now the Critical
   Hit's own (ruling 259).
4. **The Combat window called a Head Critical Hit effect a Head Wound.**
5. **`phb_propose.py --in-place --backup .`** would have compared the edition with itself and
   replaced it with no copy kept. A backup folder that is the edition's own is refused.
6. **Overlapping terrain at the two ends**: an impassable region would have failed the terrain
   data's own field, and a region of 0 (free ground) was read as no effect. Impassable is stored
   as core stores it, and free stays free.

### Checked

- An independent review of the diff (above): six findings, none blocking, all mended.
- `node assets/test_rules.mjs`: 184 checks pass (176 at 0.25.0). New: one Roll for each defender
  and each die taking its own pairing off the list; an adversary's attack at a character and an
  adversary; every pairing resolving with its own die, and a card from before 0.26.0 with its
  shared one; a die stale only against its reveal; `combineFactors`, `combineDifficulties`, the
  Travel Speed's pairs, and the Legs' Speed with a Critical Hit, a Wound, both, and the final one.
- `node --check` on every changed module; the language file parses with no key written twice;
  `python assets/check_style.py` (one failure, the em-dash in Dwarf Lore B13 of Mike's uncommitted
  workbook).
- The redline against its backup: 2,504 paragraphs and 53 tables in both, fourteen paragraphs
  changed, every other entry of the package byte for byte the same, the text with every change
  rejected equal to the backup's, the only revision author Claude.
- Live, in the test world, with a GM tab and a player tab, the server restarted on 0.26.0:
  - A Deliberate Strike by Tess at three targets: paid once (6 to 4), three Roll buttons on the
    card each marked for the attacker, the status line naming Tess; two rows asked for at once
    opened one dialog, titled "Shortsword: against Wren", and the second ("against Bandit") only
    after the first die was in; a second request for the same row was the same roll; a third die
    with no dialog; three dice (15, 4, 11), three cards, each row printing its own roll.
  - A reroll of one of the three: that card alone superseded, its row's total and outcome
    following, the other two untouched.
  - A Quick Cast at two: paid once, two dice, two spell cards.
  - An adversary's Blow at two characters and an adversary: two Roll Defense buttons for the
    characters and one Roll Attack for the GM; the GM's dialog titled "Club: against Bandit 2".
  - A cancel before any die returned the action; a cancel after one die of two did not.
  - A custom effect lasting one roll, +5 to attacks, with two dice asked for together: the first
    die carried it and the second did not.
  - A Committed Strike aimed at two tokens, Prepared, its targets released, then Finished:
    declared at both and resolved with two dice.
  - As the player: Roll Attack on each row of their own attack and no Threshold shown; on the
    adversary's Blow, Roll Defense on their own row and no button on the GM's; the Combat window
    with "Tess rolls Attack against Bandit" and "against Bandit 2", one rolled through the dialog
    and one with Shift, both read by the GM's client over the socket.
  - The Critical Hit effects on a character: Arms −2, Speed 6 to 3, Reactions blocked, Evade 13
    to 11 with Off-Guard; with an Arms Wound −4 and with a Legs Wound Speed 2; Recenter ending all
    four with its card naming them, the Wounds' own effects left. On an adversary, through the
    damage pipeline: the Arms' mark set and its Attack Threshold 14 to 12, the Torso's with
    Off-Guard, both ended by Recenter. The switch on the sheet, seen on screen.
  - Two overlapping Difficult regions: the terrain read ×3 with both kinds named, and a real move
    of 7 feet through them cost 13.
  - The Travel Speed with a temporary party at Speed 6: Avoid Notice over Difficult Terrain 2,
    over Greater Difficult 1.5, Hustle over Difficult 6, over Greater Difficult 4.
  - A Torso Wound's bleed listed beside another bleed and a fire.
  - A template drawn in template mode: flagged, its two tokens targeted; moved, the targets
    followed; a Difficult terrain region edited, the targets left alone; the tool with nothing
    selected took the newest template; the setting off, a move targeted nothing.
  - After the review's mends, both tabs reloaded. As the player, whose Regions controls open in
    template mode: a template over all three tokens targeted the three; with the Bandit hidden
    by the GM, a move and the button both targeted the other two, the macro asked for hidden
    tokens included. As the GM: the automatic step left the hidden Bandit out and the button took
    it. A Critical Hit effect switched by the player posted "Adjusted: Critical Hit effect on the
    Arms on" and "off". The Torso's effect put on a flagged Off-Guard and took it off again;
    with Off-Guard already on from the palette, the Zone was marked, and after Recenter the mark
    was gone and that Off-Guard stayed.
  - No console error from the system in either tab. The world was left as it was found: 417
    messages, no Combat, the three tokens in place, the probe token, regions and party deleted.

### Not built

- A way for a Talent to "specify otherwise" and ask for one roll for all its targets. None does.
- A spell's own area: its shape and size as data, the Cast placing the template and removing it.
- Telling an area Attack from another, so its Critical Hit effect is the GM's to switch off.
- Anything holding one Reaction at a time beyond the attack's one answer.
- Supine, Roll Over, and Drop Prone's choice.
- Chapter 6 and the Maneuver reference built from the spreadsheets, the later task Mike named.

---

## 0.25.0 (2026-11-15): Pay It Forward, the Subordinate Maneuver rule, and the Talent that changes it

Built from **Player's Handbook v4.24** (`data/SYNC.json` untouched). **v4.25 is on the shelf and is
not synced by this release**: Mike, 2026-11-15, "I removed ALL Talent details in Chapter 6 as well
as ALL of the Maneuver details from Chapter 8 from the PHB ... Once all of the spreadsheets are
finalized, I will use them to build that part of the PHB." He chose by question to build this
first and sync after, so `build_all.mjs --check` reports handbook drift until that sync is done;
nothing here leans on the book, since Aid and the Talents are read from the sheets. No data moved,
and the only pack document that moves is the Grammar journal.

Mike, 2026-11-14, of the Human's Reciprocal Effort ("You may use Pay It Forward once per round
instead of once per encounter"): "how about this one". Nothing could be typed in its cell, for two
reasons: Pay It Forward itself had no automation, and `ALTER` read no `limit`. His reply: "Plan
it." Pay It Forward's text is in his draft workbook (cost ⓿, once per encounter; "Requirements
You are acting at your own Opportunity and have just finished a check that consumed a beneficial
Aid result from another creature. Effect Immediately after that check resolves, Aid one other
willing ally as a ⓿ Maneuver. Make the normal Aid check and meet its normal requirements. You
cannot target yourself. This does not use another Opportunity and is not a Reaction. A carried,
unconsumed Aid result does not activate this Talent."). Planned before any code moved
(`dazzling-floating-simon.md`), the design checked against the code by a second reader first,
which corrected nine points (a record that would have woken at the fighter's next Opportunity in
the round; a condition stored where every other kind would have read it as a rank that held; an
altered limit stored under the key the summary reads as the line's own). A minor version: one new
rule kind, one new condition and one new `ALTER` property.

**Mike's decisions, by question.** A general rule, in his words: "any time a maneuver says to
perform another maneuver as part of it, it is at the original maneuver's listed cost (i.e. costs
0 additional actions) unless otherwise specified", with the tag word SUBORDINATE. Named Effects,
his Fantasy Grounds idea ("using a Maneuver can grant a custom Effect on a target (with a specific
duration), and other modifiers/effects can be applied IF that custom Effect field is on the
target"), built in two steps ("Two steps"). The recipient is "Anyone but you". With no trigger
the click is refused ("Refuse").

### The two cells

```
Pay It Forward ⓿       [EFFECT SUBORDINATE: Aid; IF: EFFECT(Aid, used); LIMIT: encounter]
Reciprocal Effort      [EFFECT ALTER: Pay It Forward.limit; VALUE: round]
```

**`SUBORDINATE`** (kind `subordinate`, the twenty-first; `module/rules/kinds/subordinate.mjs`), on
a Maneuver's own row and nowhere else, as `GIVE` and `PERMIT` are: using this Maneuver performs
the named Maneuver as part of it. The named Maneuver keeps its own check, results and
requirements; its own cost is never charged, and the cost printed on this row is the only one
paid. One descriptor, the Maneuver. `IF: EFFECT(<name>, used)` is its trigger when it has one,
`LIMIT:` its Frequency, `IF: RANK(...)` the owner's rank. Every other component is refused by
name, and so is a SUBORDINATE inside an `[AURA ...]` block. As read: "performs Aid as part of this
Maneuver, at this Maneuver's own cost, once a roll of yours at this Opportunity has used up Aid,
once an encounter".

**`EFFECT(<name>, used)`**, a new condition and step one of named Effects: a roll of yours, at
your own Opportunity that is still running, has used up the Effect of that name, and it was a
bonus another creature gave you. The name is the Maneuver whose result it was. Read by
`SUBORDINATE` alone; every other kind refuses it by name. The plain `EFFECT(<name>)` and `IFT:
EFFECT(...)` are told they come with step two.

**`ALTER`** learns an eighth property, **`limit`**, with `VALUE: round` or `VALUE: encounter`. It
replaces the `LIMIT:` on the Maneuver's own row and never adds a use. The drafted cell on Mike's
sheet (`VALUE: owner round`) is told to write `round`. Move Together's `LIMIT: round` is alterable
by the same property.

### What happens in play

1. Wren Aids Tess and gives the result, as since 0.22.0.
2. At her own Opportunity Tess makes a roll that uses the bonus up: a check, a Strike, a Cast. She
   now holds the Effect **Aid from Wren (used)**, listed on her Effects tab under Pending results
   until her Opportunity ends.
3. The card of that roll shows a button, **Pay It Forward ⓿: Aid**, for Tess's player and the GM.
   The row in "From your Talents" does the same thing.
4. Either one opens Aid's own roll: the Relevant Check picker, Cooperative Instinct's swap,
   Humanity's +1. Aid's ❶ is not charged. The card says "As part of Pay It Forward ⓿".
5. Aid's card offers Give as any Aid does. Tess cannot pick herself; she may pick Wren.
6. Nothing is spent until the Aid roll is made. A closed dialog costs nothing and uses nothing up.
   Once rolled, the once-per-encounter use is spent and the used Effect goes.
7. Refused, with a notice: no roll of yours at this Opportunity used up another creature's Aid (a
   result still carried, a penalty, a roll on someone else's Opportunity and an Initiative do not
   count); already used this encounter, or this round with Reciprocal Effort.
8. Outside an encounter the row performs Aid and nothing is counted. No button is offered there.

### Rulings (245 to 251; system decisions, Mike's to overrule)

- **245. The Subordinate Maneuver rule** (Mike's) and the `SUBORDINATE` shape, on a Maneuver's own
  row: the subordinate is done at the parent's listed cost and never its own.
- **246. "Performed" is the subordinate's own use**, under the parent's name, on one card;
  nothing, the limit included, is spent until its roll is made.
- **247. Named Effects, step one**: `EFFECT(<name>, used)`, and what leaves a used Effect (a bonus
  from another creature, used up by your roll at your own Opportunity). A penalty leaves nothing.
- **248. "Immediately after that check" is read as "for the rest of that Opportunity."** The
  system cannot tell what else was done in between.
- **249. With no trigger, or within the limit, the use is refused** (Mike's). The recipient is
  anyone but you (Mike's), kept by Aid's own Give step.
- **250. `ALTER ... limit` replaces the limit and never adds a use**; `SUBORDINATE` and `PERMIT`
  both honour it.
- **251. Two doors, one path**: the row, and a button on the card of the roll that used the bonus
  up. A Strike at three defenders shows three buttons; the limit refuses the rest.

### How it is built

- **The kind** (`module/rules/kinds/subordinate.mjs`): `hooks.use` answers a refusal or `{ item,
  perform: { slug, name }, marks }`; `hooks.card` offers the button when a modifier of the card
  is the used result, the Effect is held and the limit is unspent. No new hook point: `ruleUses`
  passes `perform` through, and `ruleCardOffers` passes an offer's `icon` and hands each
  Maneuver's entries the owner's alterations of it (`module/rules/engine.mjs`).
- **The condition** (`module/rules/effects.mjs`, `readCondition`): stored under its own key,
  `ops.used = { name, slug }` (`emptyOps` in `module/rules/operators.mjs`), never in `when`, where
  every kind reads rank conditions and one with no rank would have held for an Untrained owner.
  A kind with a refusal list refuses it for free; `bonus` has none and refuses it in one line.
- **The used Effect** (`module/rules/given.mjs`, pure: `usedEntry`, `usedLive`, `usedOf`,
  `usedEffects`): `flags.starwrought.rules.used.<maneuver> = { id, label, maneuver, maneuverName,
  by, byName, value, type, to, from, combat, round, during }` (`from` is the card of the check
  that gave the result). `markUpdates` in
  `module/rules/effects-state.mjs`, which already deleted a pending result a roll used, writes it
  in the same update when the moment qualifies; the moment (`combat, round, combatant, own`) is
  worked out by `momentFor` in `module/rules/scene.mjs` from `actor.isTurn` and handed in, since
  `markUpdates` is driven from Node. A check, a blind Strike, a Defense roll and marks relayed to
  another client all pass through that one place. The record is held only for its Opportunity
  (`usedLive`) and is taken off by the sweep that ends a Maneuver's Move (`endManeuverMoves`:
  every turn change, a lone fighter's step, the Combat's end) and by the Maneuver it triggers (a
  `per: "effect"` mark, `used:<maneuver>`).
- **A card knows its roll used the result, and which result**: the pending result's modifier
  carries `given: <maneuver>` and `givenFrom: <the give's card>` (`module/rules/kinds/give.mjs`)
  and `cardFlags` keeps both (`module/dice/check/card.mjs`). The button is drawn only where the
  modifier and the used Effect name the same give. A reroll copies the flags as they are.
- **`ALTER`'s `limit`** (`module/rules/kinds/alter.mjs`): stored flat as `per`, since a `limit`
  key would read as the ALTER's own to the summary; left out of the results table and of the
  `gives` hook. `limitOf(rule, alterations)` in `given.mjs` gives the limit that stands and the
  marks a Skip or a one-roll effect owes; `limitKey` and `limitSpent` moved to `operators.mjs`,
  shared by `permit` and `subordinate`.
- **`SwItem`** (`module/documents/item.mjs`): on an answer with `perform`, `#useWithRules` posts
  no card and pays nothing; `#performSubordinate` finds the Maneuver (`#findManeuver`: the
  actor's own copy, the Basic Maneuvers, the world, the pack) and uses it with `partOf: { label,
  cost, marks, gated, note }`. `#useManeuver` takes `partOf` out beside `prepared`: the parent's
  cost replaces the Maneuver's own, the gate and the spend carry the parent's name, and the marks
  are filed where the cost is paid (the roll's `beforeRoll`, or at once with no roll). A
  subordinate with use rules of its own goes through `#useWithRules` the same way. `paidElsewhere`
  no longer answers for a kind that also has a `use` hook, or Pay It Forward's row would have
  said it is paid from a card and skipped the Opportunity gate.
- **The card** (`module/documents/chat.mjs`): the kinds' offers are drawn on Attack and Defense
  cards as well as check cards; the new action `ruleUse` uses the offering Item, which is the
  row's own path; and `registerRuleOfferCards` draws a roller's recent cards that carry a given
  result again when its used Effects change, so the button goes when the Maneuver is used or the
  Opportunity ends. `rollRelevantCheck` (`module/documents/actor/checks.mjs`) takes a `note`, set
  after the picker's subtitle.
- **The Effects tab** (`module/helpers/effects.mjs`, `givenContext`): a used Effect is listed
  under Pending results, read-only, the bin the GM's (`removeUsed`), and is not counted among the
  lines that act on a roll.

### Mended on the way

- **A use the rules refuse no longer asks the GM first.** Off-turn, a Talent or Maneuver with a
  use rule sent its request card to the GM before its rules had their say, so Move Together with
  nobody targeted asked for leave it could not use (0.24.0 had stopped it SPENDING an approval,
  not asking for one). The rules answer first now; the request goes out only for a use they
  allow. Pay It Forward off-turn, which its trigger can never allow, is simply refused.
- **A button that outlived its offer.** A card's rule buttons are computed when the card is
  drawn. Found in the first live drive: Pay It Forward's stayed on the card after the Maneuver
  was used. The roller's cards are drawn again when its used Effects change.

### What the review found

An independent reading of the diff, after the first live drive: seven findings, none blocking,
all low, all mended, and each that can be driven was then driven live.

1. The button was drawn on any card of the roller's that had used an Aid while a used Effect was
   held, so an older card (a Defense roll off-turn that had used another Aid) showed it too. The
   modifier and the used Effect now both name the give, and only the card of that roll offers.
2. On a row with two `SUBORDINATE` lines the second, which is not performed, still had its limit
   filed and its used Effect spent. Nothing of it is counted now.
3. A used Effect whose holder left the Combat (its Combatant or token removed) was never taken
   off, since the sweep walks the fighters. The Combat's end now takes every used Effect of that
   Combat, wherever its holder is.
4. One batch of marks that both left a used Effect and spent the old one of the same Maneuver
   would have asked Foundry to set and delete one key. No caller builds that batch; it is
   hardened, and the Effect just left stands.
5. A `SUBORDINATE` whose rank condition failed answered nothing, so the use fell through to a
   plain one: the row's cost paid for a card that performed nothing. It is refused, saying which
   rank is wanted.
6. The redraw ran on any change to the roller's rule bookkeeping (every FIRST and ONCE mark),
   resetting what a card held unsaved. It runs when the used Effects change, and at no other
   time.
7. A card's offer read the owner's alterations only for a Maneuver, while a use read them for
   any Item. Both read them the same way now.

### Checked

- `node assets/test_rules.mjs`: 176 checks pass (eight new: `subordinate` registered with its two
  hooks, its tag and in `EFFECT_KINDS`; its forms, stored shape and summaries; its refusals by
  message; `EFFECT(<name>, used)` under its own key, the forms of step two, and every other
  kind's refusal; what leaves a used Effect and how long it is held, with `markUpdates` writing
  and spending it; the `use` answers for each refusal, the marks, a rank not reached, outside a
  fight; `ALTER`'s `limit` with `limitOf`, `limitKey`, `limitSpent`, Skip and Off, and `permit`
  honouring it; the `card` offers, tied to the give).
- `node --check`; `python assets/check_style.py` (one failure, the em-dash in Dwarf Lore B13 of
  Mike's uncommitted `data/ancestries.xlsx`); `node assets/build_foundry.mjs --no-compile` (one
  document moves, the Grammar journal); `python assets/build_features_docx.py`;
  `node assets/build_all.mjs --check`, which exits 1 on handbook drift alone (v4.25 unsynced)
  with the stamps, the barrel and the grammar gate passing.
- Live, in the test world, on fixtures (the world Aid with its `GIVE` lines; Pay It Forward as a
  world Maneuver and Tess's own; Reciprocal Effort on Tess). As the GM: Wren's Aid given to Tess;
  Tess's Crafting check at her Opportunity using it, with the used Effect written, listed on the
  Effects tab and the button on the card (seen on screen); the button opening Aid's picker;
  Cancel spending nothing; the roll made with 6 of 6 actions before and after, Humanity's +1 on
  it, the card reading "As part of Pay It Forward ⓿", the limit filed and the Effect gone; Give
  offering Wren and not Tess; a second use refused ("already used this encounter"); with
  Reciprocal Effort the button back, the limit filed by the round, a second use in the round
  refused and the next round allowed; the Effect swept when the turn moved on; a check made on
  Wren's Opportunity leaving no Effect, no button and a refusal; a Critical Failure's penalty
  swallowed leaving nothing; a Strike in the attack flow using an Aid to Melee, with the Effect
  left and the button on the Attack card; the row on the sheet opening the picker, and a
  double-click opening one; a parent costing ❶ paying it when the roll was made and Aid's own
  never; a built-in subordinate refused with nothing spent; the Combat deleted with the Effect
  cleared; outside an encounter the row performing Aid with the notice and nothing written. As
  the player Mike: the button drawn, the roll made as Tess with nothing charged, the limit and
  the Effect settled, and Give on the Aid card.
- Live again after the review's mends. As the player, off-turn: Pay It Forward refused with no
  request card; Move Together with nobody targeted refused first; Move Together with Wren
  targeted still asking the GM. As the GM: an Aid used off-turn and another used at Tess's own
  Opportunity, the button on the second card alone, before and after a redraw; a rank not reached
  refused with nothing paid; a row with two lines performing the first and filing nothing of the
  second; Tess's Combatant deleted while she held the Effect, and the Combat's end taking it.

### Not built, and known limits

- **Named Effects, step two**: a Maneuver that puts a named Effect on its target for a duration,
  `EFFECT(<name>)` without `used`, `IFT: EFFECT(...)`, and `CHECK`, `DEF` and `ATK` lines reading
  either. Planned on its own.
- One `SUBORDINATE` line per row. A subordinate that is a built-in (Recenter, Raise a Shield), a
  Strike, a Cast or a movement row, a parent whose own cost is three or more, and a subordinate
  that names one of its own, are each told they are not performed yet, with nothing spent.
- "Unless otherwise specified": no row charges extra yet, so the grammar has no word for it.
- Choosing the subordinate when the Maneuver is used (Shared Demonstration), one Aid check for
  several allies (Common Purpose, United Effort), Aid before an ally's roll (Timely Aid), Back on
  Track.
- The system does not check that the ally is willing or that Aid's own requirements are met.
- A used Effect is taken off by its holder's responsible client (the GM's, else its first active
  owner's). With neither connected when its Opportunity ends it stays listed, dimmed and held for
  nothing, until the encounter ends.
- A parent row that costs one or two posts its spend card beside the subordinate's card, as any
  rolled Maneuver does since 0.23.0. Pay It Forward, at ⓿, posts the one.
- A `PERMIT` whose rank condition fails still falls through to a plain use (the row's cost, its
  card, nothing permitted). No row writes one; `SUBORDINATE` refuses in that case.
- The client reads an `ALTER` against the Maneuvers of the Actions pack and the world. One that
  names a Maneuver existing only as a character's own Item is "names no Maneuver".

### Offered, not in this release

The Subordinate Maneuver rule as one sentence for the handbook, as a tracked change against v4.25
for Mike to accept or reject. It would sit in Chapter 4 beside "A Strike made as part of another
Maneuver still uses the appropriate Melee or Ranged Proficiency."

### For Mike to add

The release carries the kind alone. `data/maneuvers.xlsx` and `data/ancestries.xlsx` are in
progress and were not converted, built, staged or written. Three things:

- Aid's row (Basic Actions sheet of `data/maneuvers.xlsx`), whose Automation cell is still empty:
  the five `GIVE` lines printed in the 0.22.0 entry. Without them no Aid gives a result to use up.
- Pay It Forward's row, which is not yet on the Ancestry Actions sheet (its text is in the draft
  workbook: Cost 0, Frequency "Once per encounter"), Automation:
  `[EFFECT SUBORDINATE: Aid; IF: EFFECT(Aid, used); LIMIT: encounter]`
- Reciprocal Effort (the Human sheet of `data/ancestries.xlsx`), Automation, in place of the
  `# PROPOSED` draft: `[EFFECT ALTER: Pay It Forward.limit; VALUE: round]`

---

## 0.24.0 (2026-11-14): Move Together, and the Talent that changes it

Built from **Player's Handbook v4.24**, unchanged (`data/SYNC.json` untouched). No data moved, and
the only pack document that moves is the Grammar journal. Mike, 2026-11-14, of the Human's
Coordinated Footwork ("you may choose Step instead of Move for both participants"): "would you
recommend changing the effect of this Talent, or programming in the additional automation
grammar?" The answer was neither yet, because Move Together itself was not automated, and the one
thing that bit in play was that the ally's drag on your Opportunity is off-turn and waited for the
GM (0.19.0). His reply: "Plan it." Planned before any code moved (`dazzling-floating-simon.md`),
the design checked against the code by a second reader first, which corrected eight points (one
record on the user in place of a copy relayed to the ally; a record that would have come back to
life at the user's next Opportunity in the same round; a bent drag losing its permission half
way). A minor version: one new rule kind and one new `ALTER` property.

**Mike's decisions, by question.** You pay at the click ("Pay at the click"). A drag made as part
of Move Together is a Move however short, unless you own the Talent ("A Move, unless the Talent").
A target that fails a requirement is warned about and the Maneuver still happens ("Warn and go
on"); with nobody targeted it refuses. The tag word is PERMIT.

### The two cells

```
Move Together ❶        [EFFECT PERMIT: move; FOR: allies 0; LIMIT: round]
Coordinated Footwork   [EFFECT ALTER: Move Together.movement; VALUE: step]
```

**`PERMIT`** (kind `permit`, the twentieth; `module/rules/kinds/permit.mjs`), on a Maneuver's own
row and nowhere else, as `GIVE` is: using this Maneuver lets the creature you target make one Move
now, outside its Opportunity. One descriptor, what is permitted (`move`, the one word so far).
`FOR:` is required and says who and how near in the grammar's existing words (`allies 0` is an
adjacent ally, as Steady the Line writes it); `self` is refused. `LIMIT:` is the row's Frequency.
`IF: RANK(...)` reads the owner's rank. Every other component is refused by name, and so is a
PERMIT inside an `[AURA ...]` block. As read: "lets an adjacent ally you target make one Move now,
outside its Opportunity, once a round".

**`ALTER`** learns a seventh property, **`movement`**, with the one value `step`. The drafted cell
on Mike's sheet (`VALUE: choose(Move, Step); APPLY: both-participants`) is told what to write.

### What happens in play

1. At your Opportunity, target the ally and use Move Together from "From your Talents". Nobody
   targeted, yourself, a target who is not an ally, or a second use in the round: a notice, and
   nothing is paid. An ally who is not adjacent, has no action left, is not conscious or is not in
   the encounter: the card says so, and it still happens.
2. You pay ❶, said on the Maneuver's own card, which also says who may Move.
3. Your own next drag in that Opportunity is the Maneuver's Move: free, up to one Move (a longer
   drag pays the rest), a Move though short, so it can draw an Intercept. Its card says it was paid
   for when the Maneuver was used.
4. The ally drags with no request to the GM: a Move, ❶ of the ally's own. The GM's drag of the
   ally's token counts the same. When the ally ends farther from you than the row's range, the
   move's card says so; nothing is enforced.
5. If the ally does not move, the ally pays nothing. The permission ends with that Opportunity.
6. With Coordinated Footwork, a drag within half Speed is a Step for either of you: ❶ as before,
   nothing provoked, no difficult terrain. A longer drag is still a Move.
7. The permission is one drag and nothing else: any other Maneuver off-turn still asks the GM, and
   an approval the ally holds for something else is not used up.
8. Outside an encounter: the card only. Nothing is paid, recorded or limited.

### Rulings (239 to 244; system decisions, Mike's to overrule)

- **239. The `PERMIT` shape**, on a Maneuver's own row: `PERMIT: <what>; FOR: <who> [<N>]`, with
  `LIMIT:` and `IF: RANK(...)`.
- **240. A permitted Move is one drag**, during the Opportunity the Maneuver was used in, paid by
  the mover; the GM's drag of that token counts.
- **241. The user's Move is paid at the click** and is one Move's worth; a longer drag pays the
  rest.
- **242. Inside the Maneuver a drag is a Move however short**, never a Rush; `ALTER: <Maneuver>
  .movement; VALUE: step` lets a drag within half Speed be a Step for both. A Speed 0 crawl stays
  a crawl.
- **243. No target, yourself and a creature the `FOR` does not name are refused**, and so is a
  second use within the `LIMIT`; the other requirements warn.
- **244. One record, on the user**, read by the ally's client; no copy on the ally and no relay.

### How it is built

- **The record** (`module/rules/maneuver-move.mjs`, pure): `flags.starwrought.maneuverMove =
  { nonce, combat, round, during, from, userTokenId, allyTokenId, allyName, range, step, moved }`
  on the user. `during` is the combatant whose Opportunity was running when it was used (not
  always the user's own: a GM-approved use is off-turn). It is live only while that Combat, round
  and Opportunity are current (`recordLive`). The ally's client marks its own use on its own actor
  (`flags.starwrought.maneuverMoved = { nonces: [...] }`, the uses it has moved for, the last six
  kept; `usedNonces`, `withUsed`), and the user's drag sets `moved`.
  `moveRoleFor` answers which role a token has under the live records; `asManeuverMove` re-reads a
  classified drag as the Maneuver's (the forced kind, the Moves needed, the one prepaid).
- **The `use` hook point grew** (`ruleUses` in `module/rules/engine.mjs`): the context carries the
  scene, the target's token, the encounter's current combatant, a nonce and the owner's
  alterations of the used Maneuver (`alterationsOf`; Off dropped; a line on Skip handed over as
  `skipped` and a one-roll custom effect to be used up, each with the mark that says so); an
  answer may carry `warn` and `marks`. `encounterContext()` in `module/rules/scene.mjs` returns
  the current combatant's id.
- **`SwItem#useWithRules`** (`module/documents/item.mjs`): the spend is said on the Item's own
  card (`announce: false`, as the no-roll rows of 0.23.0) with the warnings beneath it; the
  payment honours "Track the six-action round" (ruling 236; it ignored the setting); and the
  Opportunity gate is passed after the rules have had their say, so a refused use spends no
  approval. This holds for every Talent and Maneuver with a use rule (Oathbound's mark).
- **The drag** (`module/documents/movement.mjs`): `maneuverMoveOf(token)` is the one answer for
  the charge and the ruler. A live record for the dragged token skips the GM request and
  `mayActNow` (so nothing else's approval is spent), forces the kind, takes one Move off the
  user's charge, marks the record used with a synchronous guard (a second quick drag is not
  free), and notes it on the move's card, the ally's end gap measured from the drag's
  destination. Marking is done outside the tracking block, so with tracking off the Moves are
  still counted as made.
- **The ruler** (`module/canvas/ruler.mjs`) prices through the same helper: the label, the colour
  (the prepaid Move is not painted as unaffordable, and reads "paid") and the one-Move cap.
- **The clear** (`endManeuverMoves` in `module/rules/effects-state.mjs`): a record ends with the
  Opportunity it was used in. On every turn change (a step, a new round, a rewind), each Actor's
  responsible client takes off every record that is not of the Opportunity now running; on a lone
  fighter's step to itself, which writes no Combat update, the stepping client does it for its
  own Actors and the `rules:step` message of 0.22.0 has every other client do it for theirs; and
  the Combat's end takes the records and the marks.

### Mended on the way

- **A bent drag off-turn** (present since 0.19.0). A drag with a Ctrl-click waypoint, or a path a
  region splits, arrives as several pieces, and the "already charged" test ran after the
  Opportunity gate. The second piece of a drag the GM had approved found the approval spent, asked
  the GM again and was refused, leaving the token at its first waypoint, already charged for the
  whole path. The test runs before the gate now.
- **An approval used up by a drop that did not stand** (present since 0.19.0; found by the
  review). The GM's approval of an off-turn drag was spent before the drag was measured, so a drop
  the one-Move cap then refused, or a twitch under half a foot, used it up. It is spent when the
  drag stands.

### What the review found

An independent reading of the diff, after the first live drive: eight findings, none high, all
mended and each then driven live.

1. The ally's "I have moved" mark was cleared at the ally's own next Opportunity, before the
   record it answered had died, so after a GM's Previous Turn the ally could move again. The mark
   now stays until the encounter ends (it is compared by nonce).
2. A record was cleared only when its holder's next Opportunity began, on that fighter's
   responsible client. A player ending the Opportunity of the last fighter with actions wrote no
   Combat update, so nothing cleared it; and a fighter passed over kept one that woke again later
   in the round. A record is now taken off when its Opportunity ends, whoever's it was.
3. A started Combat on screen that the user was no part of wrote the record and the once-a-round
   mark while paying nothing. It now counts nothing, as outside an encounter.
4. A permitted token that was not a fighter was priced by the ruler as the Maneuver's Move while
   its drop landed free. It has no role now, so the ruler and the charge agree.
5. The clear at an Opportunity's start could delete a record written a moment earlier for that
   same Opportunity on a slow client. The clear now leaves a record of the Opportunity running.
6. Two fighters permitting the same ally in one Opportunity let it alternate for ever, since its
   mark held one use. The mark is a short list.
7. Skip on Coordinated Footwork's line was read as On and never spent. It is left out that once
   and cleared by the use, and a one-roll custom effect carrying the line is used up.
8. The approval spent by a refused drop (above).

### Checked

- `node assets/test_rules.mjs`: 168 checks pass (ten new: `permit` registered with its tag and in
  `EFFECT_KINDS`, its forms and stored shape, its refusals by message, its `use` answers for each
  refusal and each warning with the record and the round mark, a Combat the owner is no part of,
  `ALTER`'s `movement` with its summary, the drafted cell's message and a Skip spent by the use,
  `alterationsOf`, `recordLive` and `moveRoleFor` with the mark as a list, and `asManeuverMove`).
- `node --check`; `python assets/check_style.py` (one failure, the em-dash in Dwarf Lore B13 of
  Mike's uncommitted `data/ancestries.xlsx`); `node assets/build_foundry.mjs --no-compile`;
  `python assets/build_features_docx.py`; `node assets/build_all.mjs --check`.
- Live, in the test world, on copies of Move Together (a world Maneuver and Tess's own) and
  Coordinated Footwork, as Aid was proven before its row was written. As the GM: the refusals
  (nobody, yourself, the Bandit) with nothing paid; the main path (one card, ❶ at the click, the
  record with every key, the round mark, a second use refused); Tess's 2 ft drag read as a Move
  for 0 actions with the note, and a second drag an ordinary Step ❶; Wren dragged off-turn by the
  GM for ❶ with the note and the used mark, and a further drag not counted again; the forced
  short Move drawing an Intercept offer from the Bandit; the apart note; the record gone at the
  next Opportunity (no free Move later in the round); the warnings on the card with the Maneuver
  still happening; Coordinated Footwork (the record's `step`, short drags as Steps, no Intercept
  offered; the drafted cell refused with `"APPLY: both-participants" is not a component`); with
  tracking off (nothing spent, the Moves still marked); outside an encounter (the card only). As
  the player Mike: the use paying; Wren's permitted drag, bent at a checkpoint, completing with
  one charge and no request to the GM; a second Wren drag asking the GM; a Strike off-turn still
  gated.
- Live again after the review's mends, each of the eight. As the GM, with three fighters: the
  record gone when the turn passed to Wren, Wren's mark kept, and nothing live after Previous
  Turn; a record written for the Opportunity about to begin left alone by the change into it and
  gone at the next; two records naming Wren in one Opportunity (one Move for each, ❶ each, a third
  drag not counted); Skip on Coordinated Footwork's line (plain Moves that once, the switch back
  to On, a Step at the next use); the last fighter with actions stepping to itself (the record
  gone); the Combat deleted (records and marks gone); Tess outside the tracker (the card only,
  nothing written or limited); Wren outside it (the warning, no role, the drag free). As the
  player Mike: Tess as the last fighter with actions ending her Opportunity, the record cleared by
  the GM's client; an approved off-turn drag of ten feet refused by the cap with the approval
  kept, a twitch keeping it, a four-foot Move spending it and the next drag asking again; and the
  whole of Move Together once more (❶ at the click, Tess's Step free, Wren's drag with no request
  for ❶, a request Wren already had pending left alone).
- **Not seen on screen: the ruler.** Core's ruler needs real pointer waypoints, which the hidden
  pane cannot give. The label, the colour and the cap were checked through the helper the ruler
  and the charge share, with the live tokens.

### Not built, and known limits

- Declaring both routes first, the order (you, then the ally), "can perceive your cue" and
  whether the ally is willing: the card says who may Move, and the rest is the table's.
- A mistaken use cannot be taken back: the once-a-round mark stays for the round.
- A short Move forced by Move Together uses up a once-a-round Speed bonus as any Move does.
- With the `PERMIT` line switched Off on the Effects tab, the click still pays and nothing is
  permitted.
- A GM who repositions the ally during that Opportunity uses the permission and charges the ally.
- Each arrow-key nudge is its own movement, so the first nudge is the Maneuver's Move.
- A record is cleared by its holder's responsible client (the GM's, else its first active
  owner's). With neither connected at the moment its Opportunity ends, it stays until the
  encounter does, and would read as live if that same fighter's Opportunity came again in the
  round.
- `permit` permits a Move and nothing else; a permitted Strike or Step is a word added when a
  Maneuver wants one.

### For Mike to paste

The release carries the kind alone. `data/maneuvers.xlsx` and `data/ancestries.xlsx` are in
progress and were not converted, built, staged or written. Two cells:

- Move Together's row (Ancestry Actions sheet of `data/maneuvers.xlsx`), Automation:
  `[EFFECT PERMIT: move; FOR: allies 0; LIMIT: round]`
- Coordinated Footwork (the Human sheet of `data/ancestries.xlsx`), Automation, in place of the
  `# PROPOSED` draft: `[EFFECT ALTER: Move Together.movement; VALUE: step]`

---

## 0.23.1 (2026-11-14): the Pass row Passes

Built from **Player's Handbook v4.24**, unchanged (`data/SYNC.json` untouched). No data moved and no
pack document moved. Mike, 2026-11-14, asked what a line in the 0.23.0 notes meant ("The Pass row
still only posts its card; the tracker's Pass is the control"), and then: "plan it." Planned
before any code moved (`dazzling-floating-simon.md`). No ruling: it is the
principle of 0.10.1 ("Actions like Recenter should be an Action first") applied to one more row. A
patch.

**What was wrong.** The Maneuvers tab lists Pass ⓿ among the Basic Maneuvers, and clicking its name
only put the Pass card in chat: the Opportunity did not end, the turn did not move and the Combat
did not count it toward a full circuit of Passes. The real Pass was a separate control in two
places, the button beside the action pips on the sheet and the combat tracker's, both calling
`SwActor#pass()`. Since 0.23.0 most rows do something real when clicked, so a click on the Pass row
read as a Pass and was not one.

**What it does now.** `BUILT_IN_MANEUVERS` in `module/documents/maneuvers.mjs` gains `pass`, the
actor's own method, so the row is a third door to the one Pass:

- **At your own Opportunity** the row Passes: the Pass card, the turn moves on, and a full circuit
  of Passes ends the round. A double-click is one Pass (0.23.0 holds a Maneuver to one use at a
  time).
- **When a Pass is not possible** it says why and does nothing, by Mike's choice ("Say why, do
  nothing"), as the sheet's own button and the Raise a Shield row behave: "It is not your
  Opportunity.", "This character is not in the current encounter.", "... cannot Pass while
  Preparing. Finish it or abandon it first."
- The speech bubble beside the name still shows the card and nothing else.
- Pass is not a Maneuver: it asks nothing of the GM and costs nothing, as before.

No new strings; the method, its three refusals and its card are reused as they were.

### Checked

- `node assets/test_rules.mjs`: 158 checks pass (one new: `pass` is a built-in under the slug the
  row's name gives, answers with the actor's own Pass, and is not also a row paid elsewhere).
- `node --check`; `python assets/check_style.py` (one failure, the em-dash in Dwarf Lore B13 of
  Mike's uncommitted `data/ancestries.xlsx`); `node assets/build_foundry.mjs --no-compile`;
  `python assets/build_features_docx.py`; `node assets/build_all.mjs --check`.
- Live, in the test world, from the Pass row on the Maneuvers tab. As the GM: outside an encounter
  (the notice, no card); the speech bubble (the card only); off-turn (the notice); at Tess's
  Opportunity with a double-click (one Pass card, the turn to Wren); Wren's row, then the Bandit's
  own Pass, ending round 1 and beginning round 2; while Preparing (the notice); the sheet's Pass
  button and the tracker's Pass, both still working. As the player Mike: the row of a character
  whose Opportunity it was not (the notice), and Wren's row at her Opportunity (the Pass card,
  the turn to the Bandit), since a Pass writes to the Combat.

### Noticed

- The row says "Frequency: Once per round". Nothing counts Passes per fighter, on the row or on
  the other two controls; the round ends on a full circuit of them.
- Restarting Foundry by stopping its processes leaves a lock in `Config/` that the next start
  refuses for about ten seconds ("already locked by another process"); a second start clears it.

---

## 0.23.0 (2026-11-14): a Maneuver pays its own cost, and the Combat window forgets old attacks

Built from **Player's Handbook v4.24**, unchanged (`data/SYNC.json` untouched). No data moved and no
pack document moved. Two things from Mike on 2026-11-14, planned together before any code moved
(`dazzling-floating-simon.md` in the plans folder; his four decisions by question, below). The
design was checked against the real code by a second reader before the plan was approved, which
corrected twelve points of the first draft: the largest, that the Combat id would never have
reached the card (the card's state is built field by field and filtered through a whitelist), so
every attack would have expired at every reload; and that a GM cancelling an attack a player's
client coordinates would have been overwritten by that client's next write. The rulings are system
decisions, numbered on from 230, because they change what a player is charged and asked. A minor
bump.

**A. "Aid's ❶ is not spent by the system ... why not?"** It was the system's written rule: "Using a
Basic Maneuver from the Maneuvers tab spends nothing by itself; the pips are the table's to click".
The rule dates from when using a Maneuver was only a card. Since 0.19.0 the same click already
passes the Opportunity gate, so the system knew a Maneuver was being performed and still charged
nothing. His answer: "yes, plan it."

**B. "The Exchange window sometimes shows old attacks/defenses in it."** His answers by question: it
is the Combat window, and "it is always there. like if i load my world now, they will still be
there". Four causes, read in the code and then reproduced in the test world on 0.22.0 with three
attacks left unfinished: at load the coordinator revived every chat card whose attack was not
finished, however old and whatever Combat it had belonged to, and opened the window on all of them;
nothing ended an attack when its Combat or its chat card was deleted; the attack's record named no
Combat, so nothing could tell; and after the GM's Reset defenses the window showed the defender's
old pick again.

### Mike's decisions (2026-11-14, by question)

1. An unfinished attack is cancelled **when its Combat is deleted or its chat card is deleted**; a
   reload resumes only attacks of a Combat that still exists; the GM gets a **Cancel** on each
   attack in the window. "Combat end or card deleted."
2. A Maneuver with a range of costs **asks each time**. "Ask each time."
3. Three or more actions is **Prepared, by the book**. "Prepared, by the book."
4. **The name pays**: clicking a Maneuver's name pays and posts, and the speech bubble only shows
   the card. "Yes, the name pays."

### The rulings

- **Ruling 231, a Maneuver used in an encounter pays its printed cost.** Clicking a Maneuver's name
  on the Maneuvers tab, a basic one or one the character owns, pays the cost its row prints.
  Outside an encounter nothing is asked, paid or Prepared. ⓿ pays nothing, and neither does a row
  with no cost (an Activity, an Endeavor). An overspend is said and never refused, as everywhere.
- **Ruling 232, paid when the roll is made.** A Maneuver that rolls a check is paid for in the
  roll's `beforeRoll`, once the dialog has settled, with its own spend card as a Strike has: a
  dialog that is closed, or a Relevant Check picker that is cancelled, charges nothing. A Maneuver
  with no roll is paid at once and its own card carries the spend line, as Recenter's and Raise a
  Shield's do. A Reaction keeps its rule: paid the moment it is used, before any roll. The
  Opportunity gate is passed at the same moment as the payment: a Maneuver that rolls is only asked
  up front whether it may (when it may not, the request card goes to the GM as before), and the
  permit the GM gave is spent when the roll is made, so a closed dialog spends neither the actions
  nor the permit. Through 0.22.0 the permit went at the click.
- **Ruling 233, a range asks each time.** Fourteen basic rows print a range (Trip ❶ to ❷,
  Demoralize ❶ to ❸, Reload ⓿ to ❻). A small window asks, one button per number
  (`SW.actionCostOptions`: every number of a range written "to", the two ends of one written "or"),
  and the system picks none, a Shift-click included, because it is a decision and not a default.
  It is asked BEFORE the Opportunity gate, so a pick that is closed does nothing at all: nothing is
  paid, no request goes to the GM, and a permit the GM gave is still there.
- **Ruling 234, three or more is Prepared.** By the book (PHB v4.24: two actions now, the rest
  reserved): `actor.prepare` with kind "maneuver", which now remembers the Item. Finish at the next
  Opportunity uses the Item again, already paid, and that is when its check is rolled or its card
  posted. The Item is used BEFORE the preparation is settled, so a roll dialog closed at Finish
  loses nothing: the Maneuver is still Prepared and Finish can be pressed again. Abandon returns
  the reserve, as for any preparation.
- **Ruling 235, rows the system pays another way pay nothing from the row**, and their card says
  who pays: Strike (the weapon's row), Cast (the spell's own Cast), Move, Step, Crawl, Rush, Leap
  and Squeeze (moving the token, as the Move, Step, Crawl or Rush the drag measures; a Leap's own
  ❶ to ❸ is not read by the drag and stays the table's), a Maneuver that carries an attack of its
  own, and a Maneuver whose rule pays from a button on a card, read off the rule kinds' own hooks
  rather than a list of names: a `reroll` (Quick Tongue, whose button pays), and a `prevent` on a
  carrier with the Reaction trait (the only carrier the Expose card offers a button for). Without
  it such a row would pay ❶ and its card button ❶ again. A row that only shows its card performs
  nothing, so it asks nothing of the GM either: through 0.22.0 an off-turn click on the Strike row
  spent the permit, and the Strike itself then asked the GM a second time.
- **Ruling 236, the charge honours "Track the six-action round".** Off, no window asks for a cost,
  nothing is paid and nothing is Prepared: a table that asked for no inferred spending gets none.
  Found on the way and reported, not changed: the setting has only ever gated movement in code,
  while its hint and `FEATURES.md` said it turned off Strikes, Reactions and the rest as well. The
  hint and the document now say what the code does.
- **Ruling 237, an unfinished attack ends with its Combat or its card.** The record carries
  `combatId`, the running Combat when the attacker is a fighter in it. At load an unfinished attack
  is resumed only while `AttackWorkflow.expired` says it is not over; an expired card is never
  loaded, and the client the election names for it writes "cancelled" onto the card, with the
  reason in its log. Deleting a Combat cancels its attacks. Deleting an attack's card takes it out
  of every window, and the card is never written back. An expiry, a Combat's end and a card's
  deletion refund nothing: the round the actions were paid in is gone. The GM's Cancel, now also in
  the Combat window, refunds as it always has.
- **Ruling 238, an attack with no Combat is kept only while someone else holds it.** An attack
  declared outside an encounter, and every card written before 0.23.0, names no Combat. Such a card
  is expired at load unless another connected user is its coordinator: a player who reloads in the
  middle of someone else's attack must not drop it, and neither must a GM who logs in while a
  player's client holds a Blow waiting for one. So an attack made outside an encounter does not
  survive a reload of the client coordinating it, and the first load on 0.23.0 closes the cards
  earlier versions left behind.

### What was built

- **`module/config/actions.mjs`** (pure): `actionCostOptions({ cost, costMax, costMode })`, through
  the barrel.
- **`module/documents/maneuvers.mjs`**: `PAID_ELSEWHERE`, by the slug of the plain name, beside
  `BUILT_IN_MANEUVERS`; the module still imports nothing.
- **`module/apps/cost-picker.mjs`** (new): `pickCost`, a `DialogV2` with one button per number; a
  number of three or more reads "❸ Prepare" and the window says what that means.
- **`module/documents/item.mjs`**: `SwItem#use`, case "action", holds a Maneuver to one use at a
  time for an actor (`USING`), then `#useManeuver`, in this order: the built-in table;
  `#chargePlan` (the pick); the Opportunity gate, its label carrying the number chosen (a range
  row's own glyph is "❶ to ❸"), asked now for a card or a preparation and at the roll for a
  Maneuver that rolls; a Maneuver with a use rule (`#useWithRules`, unchanged, which pays itself);
  the Reaction branch (unchanged but for the rows paid elsewhere); Prepare for three or more;
  `beforeRoll` for a check, run after a caller's own (the gate, then the payment); the spend line
  for a card. `prepared: true`, Finish coming back, skips the pick, the gate and the charge and is
  never handed to the roll, whose dialog reads a `prepared` of its own for a Committed Strike.
- **`module/documents/actor/actions.mjs`**: `prepare` accepts and stores `itemUuid` (the
  `preparing` field is a free object, so no schema moved); `finishPrepared` uses the Item first and
  settles after, handing it a `beforeRoll` that stops the roll when the preparation is no longer
  standing.
- **`module/combat/attack-workflow.mjs`** (pure): `combatId` in `create` and `projectFor`;
  `AttackWorkflow.expired(record, { combatExists, heldElsewhere })`.
- **`module/combat/attack-card.mjs`**: `combatId` in the public keys; a cancelled card's status
  line is the plain "Cancelled", the reason in its log (every cancelled card said "Cancelled by
  the GM", which an attack replaced by the attacker's next declaration was not); `statusLine`
  exported for the window.
- **`module/combat/attack-coordinator.mjs`**: `#handleDeclare` stamps `combatId` (`#combatOf`: the
  started Combat the attacker is a fighter in, by membership, since the coordinator is often a GM
  who may be viewing another scene); `rebuild()` skips
  what is expired and `#expireCard` closes it on the elected client, the flags read again first so
  two writers are harmless; `deleteChatMessage` (`#onCardDeleted`: the record marked cancelled in
  memory so a loop in flight stops, its pending catch-up dropped, then forgotten) and
  `deleteCombat` (`#onCombatDeleted`: the coordinator cancels with no refund; with nobody connected
  who may write the card every client drops it and the next load closes it); `#cancel(workflow,
  logKey, { refund })`, since through 0.22.0 the refund was skipped after a Combat's end only by
  which Combat happened to be viewed; `#persist` never re-creates a card a workflow has already
  had (the card module creates a message it cannot find, under the same id); `live()` and
  `outstanding()` leave out an attack whose card is gone.
- **`module/apps/combat-prompt.mjs`** and its template: **Attacks in progress**, the unfinished
  attacks this user may cancel (the GM; the coordinator with no GM connected), one line each with
  Cancel, asked of the coordinator directly; the list never opens the window and keeps an open one
  open; `#dropSpentDrafts` forgets a target's draft once the target shows committed, and every
  defend draft of an attack past its defense phase, so Reset defenses comes back with nothing
  selected, an answer the GM committed for an absent player included.
- **Mended on the way, no ruling**: the Opportunity card's approval note printed a raw "{name}"
  (localized without its data since 0.19.0); the Prepared cards said "1 spent" and "the action
  spent is lost" where two are spent since 0.20.0 (the round's card now counts them); `FEATURES.md`
  said Cancel keeps the attacker's spent actions, which it has not since 0.5.3, and its header
  still named system 0.21.0.
- **Three older defects the review found beside the change, mended**:
  - **Every Talent's and Maneuver's `migrateData` threw, since 0.17.0.** `module/data/items/
    talent.mjs` and `action.mjs` call `migrateAuraVisible` and never imported it, so the call was
    a ReferenceError on every such document, which Foundry logs as a warning and swallows (several
    hundred console warnings at every load). What never ran: the base model's migration, and a
    Talent's Weapons to Melee step. The import is added; the console is quiet.
  - **Commit did nothing for Drop Flat and Kneel Behind the Shield.** The Combat Prompt's Commit
    waited for a Zone from every Posture, though those two need none (Drop Flat Exposes nothing,
    Kneel names its own), so the button was enabled and silent. It asks `postureNeedsZone` now, as
    the row's own disabled state always did.
  - **Two language keys were written twice** in `lang/en.json` (`Field.traits`, the same text; and
    `Reaction.needsTalent`, two texts, of which the later was the one shown). One of each is gone
    and what is shown is unchanged.

### What the review found

An independent read of the diff by a second agent, which also ran the self-test and checked
Foundry's own source for what the change leans on. Nothing of high severity; Part B's election and
write paths held under every two-user interleaving it traced. Nine findings, seven mended:

- **Finish could be pressed twice while its roll dialog stood open**, since the preparation is now
  settled after the roll: two rolls for one payment, or a roll made after an Abandon had returned
  the reserve. Mended: one use at a time (below), and the roll is stopped when the preparation is
  no longer standing.
- **A double-click on a Maneuver's name charged twice** (through 0.22.0 it cost a duplicate card).
  Mended: `use` holds a Maneuver to one use at a time for an actor.
- **The GM's permit was spent where nothing was performed**: by a row that only shows its card,
  and by a roll dialog that was then closed. Both date from 0.19.0 and both contradicted this
  release's "a closed window does nothing". Mended (rulings 232 and 235).
- **A `prevent` rule exempted its row from paying whether or not the row had a button to pay
  from.** Only a carrier with the Reaction trait is offered one, and the shipped Steady the Line
  has no such trait, so it would have been paid nowhere. Mended: the exemption asks for the trait,
  and Steady the Line pays ❶ from its row.
- **A first card write that failed would have hidden the attack for good**, because the new guard
  against re-creating a card read an id the card module names before it creates the message.
  Mended: the id is kept only once the card exists.
- **`combatId` was the coordinator's viewed Combat**, so a GM coordinating from another scene
  would have stamped a fighter's attack as belonging to no encounter. Mended: by membership.
- **The Prepared cards' "1 spent"**, and the sheet's "Field Patch ❹ ❹". Mended.
- **Left as a stated limit: the same user connected in two tabs.** Whether another client holds an
  attack is asked by user, not by session, so a GM's second tab closes the first tab's attack
  outside an encounter, and the first tab's next write opens it again.
- **Left as an open decision: a row printed with a cost and a Reaction half of its own** ("❶
  (⓿↺)", which no shipped row is) pays the Reaction half and never the printed cost.

### Checked

- `node assets/test_rules.mjs`: 157 checks pass (four new: the Combat on the record and its
  projection, `expired`, `actionCostOptions` for every shape in the shipped rows, the
  `PAID_ELSEWHERE` table).
- An independent review of the diff ("What the review found").
- `node --check` on every touched module; `python assets/check_style.py` (one failure, the em-dash
  in Dwarf Lore B13 of Mike's uncommitted `data/ancestries.xlsx`); `node assets/build_foundry.mjs
  --no-compile`; `python assets/build_features_docx.py`; `node assets/build_all.mjs --check`.
- Live, in the test world, with a GM tab and a player tab. **B**: three attacks left unfinished on
  0.22.0 (one outside an encounter, one in a Combat then deleted, one in a Combat still running)
  came back in the window at a reload on 0.22.0, and at the first load of the new code all three
  cards read Cancelled with the reason and the window stayed shut; an attack declared on 0.23.0 in
  a running Combat resumed after a reload; Cancel from the list, with the refund, from the
  defending phase and from the stuck one where the GM has no task ("Waiting for Tess to roll
  Attack"); Reset defenses with one of two defenders committed came back with nothing selected and
  Commit disabled; deleting the Combat cancelled its attack with no refund card; deleting an
  attack's card, alone and in a batch, dropped it, and a request against it afterwards wrote no
  card back; a player declaring with no GM connected, the GM then logging in (the attack kept,
  the GM asked for the Bandit) and cancelling it from the list (the player's client wrote the
  card); a player reloading in the middle of an attack outside an encounter (kept); and one attack
  played through to its resolution across the two clients. **A**: Stand (one card with the spend
  line, 6 to 5); the speech bubble (nothing spent); Aid (the picker cancelled, the roll dialog
  closed, then rolled: only the last paid ❶); Trip (the pick closed by its button and by Escape,
  nothing; ❷ picked and rolled, two spent); Field Patch (Prepared, 6 to 2 with 2 reserved; Finish
  at the next Opportunity with the dialog closed kept it; Finish again rolled and settled);
  Demoralize at ❸ (Prepared, then Abandon returning the reserve); Release ⓿; the Strike, Move and
  Leap rows (the card with who pays); Quick Tongue (nothing from the row) and Steady the Line (❶
  from the row); an overspend (said, not refused); the setting off (no window, nothing paid);
  outside an encounter (the same); and a player off-turn (a closed pick asked nothing of the GM;
  the request card named "Demoralize ❶"; after Approve a closed pick left the permit, and the roll
  paid once and spent it).
- Live again after the review's mends: a double-click on Stand (one card, one action) and on Aid
  (one picker); Finish pressed again under its open dialog (refused, one dialog); Abandon under
  the open dialog and then Roll (no roll, the reserve back); the round's card ("4 actions: 2
  spent, 2 reserved") and the sheet ("Field Patch ❹"); a player with a permit closing Aid's roll
  dialog and clicking the Strike row (the permit still there both times), then rolling Aid (paid
  once, the permit spent); the approval note naming the character; Drop Flat committed for the
  Bandit with no Zone asked; a Talent and a Maneuver built with no migration warning; and an
  attack declared in a Combat carrying that Combat's id.
- Not driven: Clear Chat Log itself, which would have emptied the test world's log (deleting cards
  one at a time and in a batch takes the same path, and the two guards do not depend on the hook);
  deleting a Combat in the instant of a resolution; an adopted copy of a basic Maneuver.

### Left to the table, and noticed

- Gain Control's row pays ❶ and the Take Control button is free; Interact's row pays ❶ and a draw
  or a stow from the Equipment tab pays its own. Use one door.
- The Pass row still only shows its card; the tracker's Pass is the control.
- Grapple prints ⓿ with an Athletics check against Evade, which reads like a slip in the sheet.
- A defender whose token is deleted in the middle of an attack leaves a row nobody can answer;
  Cancel clears it. A roll dialog left open over a cancelled attack still charges a Reaction if it
  is then rolled.
- "Track the six-action round" does not gate Strikes, Casts or Reactions (ruling 236). Whether it
  should is Mike's.
- **Rows with a Trigger and no Reaction trait are now charged as plain Maneuvers.** Five Talent
  Maneuvers ship with a Trigger, a cost of one and no ↺ in the sheet: Battle Cry, Lost in the Dark,
  Reliable Anchor, Steady the Line and Sure Seat (Quick Tongue is the sixth and is spared by its
  card button; No Quarter and Grab an Edge are the same shape at ⓿). Without the trait each is
  gated off-turn, as since 0.19.0, and since 0.23.0 pays ❶ from its row. A ↺ in the row's Cost
  cell makes it the Reaction the Trigger says it is. The same holds for any row whose Cost cell
  was left empty: it reads as one action, and that action is now really spent.
- A row printed with a cost and a Reaction half of its own pays the half and never the cost; and
  one user in two tabs can close and reopen an attack made outside an encounter ("What the review
  found").

---

## 0.22.0 (2026-11-14): what a Maneuver gives, and the Talents that change it

Built from **Player's Handbook v4.24**, unchanged (`data/SYNC.json` untouched). No data moved: the
release carries two Automation rule kinds and nothing else ("The release carries the kinds alone",
below). Mike, 2026-11-14, showed two Human Talents whose cells were `# PROPOSED` notes and asked:
"Do we have automation grammar that allows for this?" Patient Assistance: "If Successful, the
Situation bonus provided by your Aid lasts until the end of the recipient's second upcoming
Opportunity, or until the encounter ends, whichever happens first." Sure Assistance: "A critical
failure on your Aid check grants no penalty to your ally." It did not, and the reason sat under
both: **Aid's own result was not automated.** The Aid row's Automation cell was empty, the +1 to
+4 for the ally and the -1 on a Critical Failure were prose on the card, applied by hand, so a
Talent had nothing to change. His answer to that was "Yes, plan it": Aid's result as the next rule
kind, with the two Talents on top. Planned before any code moved (`dazzling-floating-simon.md` in
the plans folder; his four decisions by question, below), the design mapped by two readers and
attacked against the real code by a third, which replaced three parts of the first draft: the
result is not a custom effect row (the sheet's own form would destroy it), it is not a `CHECK:`
line (a Defense would fold it into the Threshold on the sheet, and a Lore would refuse it), and
nothing counts Opportunities. The rulings are system decisions, numbered on from 222, because they
change what a player is asked. A minor bump: the eighteenth and nineteenth rule kinds and the sixth
hook point.

### Mike's decisions (2026-11-14, by question)

1. **The ally's Constellation is named separately** when the result is given, opening on the one
   the aider rolled (ruling 226). "Named separately."
2. **A button on the card**, pressed by the aider or the GM, never automatic (ruling 226). "A
   button on the card."
3. **Patient Assistance lengthens a Success and a Critical Success** (ruling 225). "Success and
   Critical Success."
4. **A Critical Failure's -1 has the same window as a bonus**, and Patient Assistance does not
   lengthen it (rulings 224 and 225). "Same window as a bonus."

And from his sheet (Carry the Plan's text): **one Aid result pending per recipient**; a new one
replaces the old (ruling 227).

### The rulings

- **Ruling 223, the GIVE shape.** `GIVE: <value> <type>, chosen | <Constellation>; IF:
  RESULT(<degree>)`, written on the Maneuver's own row, because it is the Maneuver's own result: a
  signed whole number and a bonus type, then one descriptor, `chosen` (the Constellation is named
  when the result is given) or a Constellation by name. Exactly one `IF: RESULT(...)` says which
  degree gives it; `IF: RANK(...)` reads the owner's rank and `RANK(roll ...)` the rank rolled
  (ruling 217), which is how Aid's "master with the check you attempted" is said. The first line
  that holds for a degree is that degree's result. A `GIVE` in a Talent's cell or on a custom
  effect row is refused.
- **Ruling 224, the windows.** `UNTIL:` on a `GIVE` line: `giver opportunity` (until the giver's
  next Opportunity begins; what a line has when it says nothing), `recipient opportunity <N>`
  (through the end of the recipient's Nth upcoming Opportunity) and `encounter`. Every window also
  ends with the encounter. A penalty has the window of its own line, which for Aid is the window a
  bonus has.
- **Ruling 225, the ALTER shape, and what it reads.** `ALTER: <Maneuver>.<property>; VALUE:
  <value>`, as Mike drafted it. Read in this release: `duration` (every result's window),
  `beneficial-duration` (the window of the results that give a bonus, so Patient Assistance
  lengthens a Success and a Critical Success and leaves the penalty alone), and the four results
  by degree with `VALUE: nothing`. Any other property is refused as not read yet. His `PRESERVE:`
  is dropped: an ALTER changes one property and leaves the rest, and it never touches the roll, so
  a Critical Failure that gives nothing is still a Critical Failure and still offers a Flare.
- **Ruling 226, given by a button, to a character the giver names, for a Constellation named
  then.** Nothing is given by the roll. The check's card carries a button for the giver's owner
  and the GM; pressing it names the recipient (the one character the giver had targeted, in one
  click, or any other from a dialog) and, for a `chosen` result, the Constellation, opening on the
  one the giver rolled. Recipients are characters, never the giver; an adversary rolls flat and
  holds no such line.
- **Ruling 227, one pending result of a Maneuver to a recipient, used by the next roll with the
  Constellation.** A new Aid result replaces the one pending, whoever gave it. The recipient's
  next roll with the Constellation carries it and it is gone: a check, a Maneuver's check, an
  attack, a Defense roll, an Initiative. It is never part of a Threshold on the sheet, and reading
  a Threshold neither carries it nor uses it up.
- **Ruling 228, the window is counted from the press, on the result itself.** The result remembers
  the Combat, the Combatant its window watches and how many of that fighter's Opportunities have
  begun; nothing else in the system counts them. Outside an encounter a result lasts until it is
  used, replaced or removed. A result given in a Combat applies only while that Combat is the
  encounter, and goes when it is deleted. The turn step a completed circuit of Passes takes before
  the next round is nobody's Opportunity; a lone fighter's step to itself, when nobody else has an
  action left, is one. A total that is itself the roll and writes nothing after it (the tracker's
  own Initiative die, a kept road roll) does not read a pending result, since it could never use
  it up.
- **Ruling 229, the `gives` hook point**, the sixth, calculated in category, defined with the
  `give` kind (ruling 119): `ruleGives(actor, context) -> { table, notes, marks, traces }`, the
  results by degree at the rank rolled. The give it feeds is a triggered moment. One client writes
  it: the GM's when one is connected, else the recipient's player's, and the presser's own only
  when it is that one, so two presses of one card are served in turn. The event is the check
  card's id, and the give card that names it is the record. A give that cannot be written writes
  nothing, posts nothing and tells the presser.
- **Ruling 230, the Effects tab.** A pending result is listed read-only, with who gave it and when
  it ends, and removing one by hand is the GM's (a player does not strike a penalty). A `GIVE`
  line on a copy of a Maneuver the character owns and a Talent's `ALTER` line are switched On /
  Skip / Off like any effect line, and a Skip, or a custom effect that lasts the next roll, is
  spent only by a roll whose degree the line changes: not by another degree, not when an earlier
  line stood in its place, and not when the result it would change was already gone. A reroll
  that lands on the degree spends it then.

### The three cells

For Mike to paste; the release does not write them ("The release carries the kinds alone").

```
Aid (data/maneuvers.xlsx, Basic Actions)
[EFFECT GIVE: 2 situation, chosen; IF: RESULT(critical success); IF: RANK(roll <= expert)]
[EFFECT GIVE: 3 situation, chosen; IF: RESULT(critical success); IF: RANK(roll = master)]
[EFFECT GIVE: 4 situation, chosen; IF: RESULT(critical success); IF: RANK(roll = legendary)]
[EFFECT GIVE: 1 situation, chosen; IF: RESULT(success)]
[EFFECT GIVE: -1 situation, chosen; IF: RESULT(critical failure)]

Patient Assistance (data/ancestries.xlsx, Human)
[EFFECT ALTER: Aid.beneficial-duration; VALUE: recipient opportunity 2]

Sure Assistance (data/ancestries.xlsx, Human)
[EFFECT ALTER: Aid.critical-failure; VALUE: nothing]
```

### The kinds, the engine and the screens

- **The grammar.** `GIVE` and `ALTER` are the last entries of `EFFECT_TAGS`
  (`module/rules/effects.mjs`); `GIVE` is a modifier tag (a value and a type first), `ALTER` takes
  one descriptor. Two components are new, `UNTIL:` and `VALUE:`, each read after its own tag alone
  and refused by name after any other (`CHECK does not take UNTIL`), in the reader rather than in
  the kinds, because `bonus` reads its components without a refusal list. `IF: RESULT(...)` is read
  by `GIVE` as well as `REROLL`. `readUntil`, `untilWords` and the shared bonus-type reader
  `readBonusType` (through 0.21.0 `bonus`'s own) are in `module/rules/operators.mjs`.
- **The kinds.** `module/rules/kinds/give.mjs` and `module/rules/kinds/alter.mjs`. Stored: `{ kind:
  "give", value, type, to: { name, slug, type }, when, until }` and `{ kind: "alter", to, property,
  nothing, until, when }`. Every slip is refused with what to write; the cells Mike drafted for
  later Talents (`Move Together.movement`, `Aid.beneficial-uses`, `Working Knowledge.proficiency`)
  are told the property is not read yet, before the Maneuver is looked up, and his `VALUE:
  no-effect`, `PRESERVE: original-degree` and `recipient-opportunity-end(1)` are each told the
  word that reads.
- **The pure half.** `module/rules/given.mjs`: `buildTable(lines, alterations)`, `sameGiven`,
  `pendingEntry`, `pendingRule`, `givenCarrier`, `settle`, `appliesNow`, and the words for the
  button, the card and the tab. It imports the operators alone, so the self-test drives it from
  Node. In the table the more particular property stands over the general one, whichever line
  comes first (`beneficial-duration` over `duration`), of two changes to one property the later
  stands, and a result names only the Talent whose change it wears.
- **The `gives` hook point.** `ruleGives` in `module/rules/engine.mjs` hands each kind two sets of
  its rules, marked with where each came from: the rules on the Item behind the roll (owned or
  not, since a basic Maneuver is used straight from the compendium) and the roller's own. `give`
  reads the first, `alter` the second. The hook is asked once per entry, and the dispatcher builds
  the table with and without each traced entry, so a Skip or a one-roll custom effect is spent
  only by a degree it changes. What the die did not spend rides on the card (`given.unspent`), and
  a reroll that lands on its degree files it.
- **The roll.** `SwCheck.roll` (`module/dice/check.mjs`) asks `ruleGives` for a character's check
  made from an action Item, once the die has landed, and `cardFlags` writes `flags.given`: the
  whole table, the notes, the Maneuver, the ally targeted and the Combat. `SwItem#use` passes the
  one targeted token as `ally` when it is a character other than the roller; it is not
  `targetUuid`, which would make the ally the roll's other party to `MARKED`. A reroll copies the
  table across.
- **The card.** `module/documents/cards/give.mjs` draws the widget in the chat render pass, from
  the card's flags and the chat log: **Give Wren +1 to Crafting** with **Other...**, or **Give the
  result...**; "Sure Assistance: a Critical Failure gives nothing" when a Talent emptied the
  degree; "Changed by Patient Assistance" under a changed result; "Given to Wren: +1 Situation to
  Crafting" once it is given; and, with no Threshold, that there is nothing to give. The dialog
  lists the characters on the scene and the world's player characters, and the Constellations the
  recipient may roll, its Lores included.
- **The give.** `applyGive`, on the recipient's one writer (`writerFor`: the active GM's client,
  else the recipient's first active owner's) and one card at a time there, re-reads the check
  card, checks the asker owns its roller, takes who and which Constellation from the request and
  nothing else, writes the pending result (`writeGiven` in `module/rules/effects-state.mjs`) and
  posts the give card, spoken by the giver: "Tess gives Wren a +1 Situation bonus to the next
  Crafting roll, until Tess's next Opportunity." A press on any other client is `give:apply` over
  the system socket, answered `give:done` or `give:refused`. A card that was thrown again gives
  nothing, whether or not the reroll could mark it. A roll its roller may not read (a blind roll)
  shows that roller no button.
- **The pending result.** `flags.starwrought.rules.given.<maneuver>` on the recipient.
  `collectRules` indexes it as a one-roll carrier; the `give` kind answers `modifiers` for it on
  the roll's slug, and nothing for the sheet's Defense pass, a Threshold read or a Strike's
  pairing; `markUpdates` removes it with the roll that used it.
- **The windows.** `onTurnChange` (`module/documents/combat.mjs`) settles them as an Opportunity
  ends and as one begins, on each Actor's responsible client (`settleGivenResults`). A lone
  fighter's step to itself writes no Combat update, so nobody else hears it: `settleLoneStep`
  settles this client's Actors and tells the others over the socket (`rules:step`), since late in
  a round, when everyone else is out of actions, that is the usual step. `deleteCombat` clears the
  Combat's results, wherever their holders stand, an unlinked token's Actor included.
- **The Effects tab** lists the pending results under the effect lines, read-only, with a bin for
  the GM, and the tracker's badge counts them. `EFFECT_KINDS` gains `give` and `alter`.

### What else changed

- **A reroll of a check made from a compendium Maneuver** read the Item with `fromUuidSync`, which
  answers the pack's index entry, so the new card had no Item text to print and could fail to
  render. `rerollCheck` (`module/documents/cards/reroll.mjs`) now awaits the document.
- **`onTurnChange` reads who ended and who began before its first await.** Core hands the hook its
  own `previous` and `current` records and writes over them on the next turn change; the round's
  end and the Pass count are now passed copies.
- **The components message names the tag's own components** after `GIVE` and `ALTER` ("after the
  tag come VALUE: and IF:"), so a part such as `PRESERVE:` is not sent looking for a `FOR`.
- **`module/rules/README.md`** said of triggered hook points "None exists yet"; three did. It now
  names them.
- **A `reroll` rule's button was drawn on a card its viewer could not read.** On a blind roll the
  roller's own client drew "Quick Tongue: reroll", which says the degree the card hides. The
  kinds' offers and the Give button are now left off a card whose content the viewer may not see.

### What the review found

Two independent reviewers read the diff, one the grammar and the engine, one the Foundry side.
Fourteen findings, none high, no crash and no hole in who may give what; twelve are mended and
two stand as stated limits.

- **A lone fighter's step missed other players' characters.** When the last fighter with actions
  ended an Opportunity from a player's client, nothing told the GM's client, so a result that
  fighter had given did not close. Now told over the socket (`rules:step`).
- **"Already given" was checked, then written, in two steps.** The GM's own press and a player's
  relayed one could both land. Now one client writes for a recipient, one card at a time.
- **The tracker's own Initiative die carried a pending result and never removed it**, so the next
  roll carried it again. It no longer reads one (`leavePending`); a kept road roll likewise.
- **A reroll used a Skip, or a one-roll change, without spending it**, and three cases spent one
  that had changed nothing: an alteration of a result another Talent had already emptied, the
  second of two rows emptying one degree, and a Skip on a line an earlier line shadowed. The
  dispatcher now compares the table with and without the entry, and the card keeps what is owed.
- **A Constellation named in a cell read with no resolver became `chosen` in the table.** Latent
  (every caller passes a resolver); mended in `buildTable`.
- **Two changes to one Maneuver depended on the order of the lines**, and the card named a Talent
  whose change had been written over. Now by property, as "The pure half" says.
- **A message advised a line the parser refuses** (`GIVE: 1 situation, chosen`, with no degree).
- **A rerolled card could keep its Give button** when the reroll's client could not mark it.
- **An unlinked token's Actor** was never settled or cleared when it was not in the fight, and a
  token's own world Actor was offered as a recipient. A token and the Actor it is drawn from are
  one body now.
- **A blind roll's Give button** said the degree to the roller who may not see it (above).
- **A result held over from another encounter was counted as active** on the tab and the badge.
- **Standing, and stated under "Known limits":** a GM stepping the turn backwards and forwards
  counts an Opportunity twice; and on a table with no GM the note of a circuit's last step is set
  too late to matter on the client that counts the Passes, which costs nothing there.

### Not built, and said so

- **Carry the Plan's two uses** of one result, and **Pay It Forward's** use of a pending result by
  a second character: a pending result is one result, used once, by its holder.
- **The other ALTER properties** Mike has drafted (a Maneuver's movement, range, limit, uses,
  slots, a Talent's proficiency): each is refused as not read yet and comes with its Talent.
- **A Condition given by a result**, a result given by **a Maneuver that rolls no check**, and
  **an adversary as the recipient**.
- **A Threshold that Aid opens on** ("typically 15"): it is still typed in the roll dialog. It
  would be a third kind in one release; it follows as its own small step when Mike says so.
- **Known limits.** With no GM connected and the recipient's player offline, nobody can write the
  result, and the presser is told. With no GM connected a player's client cannot know that a
  circuit of Passes completed, and counts the turn step before the next round as an Opportunity;
  and two presses of one card for two recipients owned by different players are served by two
  clients and can both land. A GM stepping the turn backwards and forwards counts an Opportunity
  twice, so a window of two Opportunities or more can close one early. The tracker's own
  Initiative die does not read a pending result: roll Initiative from the sheet or the party's
  grid to use one. A result already given from a card that is then rerolled stays with whoever
  got it; the reroll gives its own.
- **Found and left alone:** Aid's ❶ is not spent by the system (the shipped row is no Reaction
  and carries no rule that acts on use), so the pip is clicked by hand, as it was.

### Checked

- `node assets/test_rules.mjs`: 153 checks pass, 20 of them new: both kinds' forms, stored shapes
  and every refusal by its exact message; `UNTIL` and `VALUE` refused by name after every other
  tag; the table by degree and rank with each ALTER, both, Off and Skip; the precedence of two
  changes; what spends a Skip or a one-roll effect and what does not; `settle` for a giver's and a
  recipient's window, a lone fighter included; the pending result on a check, an attack, a Defense
  roll, an Initiative and a Lore, and its silence for the sheet's pass, a Threshold read, a
  Strike's pairing, the tracker's die and another Combat; the mark that removes it.
- `node --check` on every changed module; `node assets/build_all.mjs --check` (the thirteen
  stamps, the barrel, the grammar-document gate); `node assets/build_foundry.mjs --no-compile`
  over the committed JSON (one document moves, the Grammar journal); `python
  assets/build_features_docx.py`. `python assets/check_style.py` fails on one cell, the em-dash in
  Dwarf Lore B13 of Mike's uncommitted workbook, and on nothing of this release.
- Two independent reviewers ("What the review found", above).
- Live, in the test world, with a GM tab and a player tab, a Combat of Tess, Wren and a Bandit, a
  world copy of Aid carrying the five lines (a world basic Maneuver of the same name replaces the
  printed one on every Actions tab, so the roll is made from an Item the roller does not own, as
  the shipped one will be) and world copies of the two Talents on Tess:
  - the cells read on the client, and the Item sheet's As read lines;
  - the player's real path: target Wren, Actions tab, Aid, the picker, the roll dialog with a
    Threshold of 15, and the card with **Give Wren +1 to Crafting** and **Other...**;
  - every degree: a Success +1, a Critical Success +2 at an Untrained roll, a Failure with no
    widget, a Critical Failure -1 with the Flare offer; no Threshold, the note; nobody targeted,
    **Give the result...**;
  - the dialog: the recipients, the Constellations opening on the one rolled, Guard chosen;
  - the pending line on the Effects tab (seen), in the tracker's badge, left intact by a sheet
    edit that rewrote the custom effects, removed by the GM's bin;
  - used once: a Stealth roll leaves a Crafting result alone, the Crafting roll carries "Aid from
    Tess +1" and the line is gone, the next roll has none; a Guard result leaves the Guard
    Threshold on the sheet and a Threshold read unchanged and unspent, and the Guard roll uses it;
    a reroll of the ally's roll keeps the +1 it was made with;
  - a second Aid replaces the first, and the card says so;
  - the windows: the default closes as the aider's next Opportunity begins; Patient Assistance
    lasts through the end of the ally's second upcoming Opportunity; the turn step a circuit of
    Passes takes is not counted; a lone fighter's step, pressed by a player, closes a result on a
    character that player does not own; the Combat's end clears every result given in it, one
    held by a character outside the fight included;
  - Sure Assistance: no button, the note, the Flare offer still there; set to Skip, a Success
    leaves it owed, and the reroll that lands on a Critical Failure gives the -1 and spends it;
  - a reroll from a Failure to a Success offers its own result, with the Item's text on the new
    card; the old card, a card given already, the roller, an adversary and a Constellation the
    recipient cannot roll are each refused; two gives of one card at once, one lands;
  - the player's tab: the button on the player's own roller's card and none on another's (a
    forged press refused); the player's give written by the GM's client; a character the player
    does not own, with a GM connected and with none (told, nothing written, the button stays); a
    blind roll shows its roller no button and the GM the button; the tracker's Initiative total
    leaves a pending Awareness bonus out.

### The release carries the kinds alone

`data/maneuvers.xlsx` and `data/ancestries.xlsx` are Mike's, mid-edit by hand, and were not
converted, built, staged or written: the three cells above are his to paste, the pack content did
not move, and the kinds were proven live on a world copy of Aid carrying the five lines and world
copies of the two Talents. Those three were left in the test world on purpose, with tokens for
Tess, Wren and a Bandit, so the Give button can be tried there before the sheets build; the world
Item named "Aid" shadows the pack's Aid in that world and should be deleted once the shipped row
carries the lines. Everything reported for his sheets in the 0.21.0 entry still stands (the
em-dash in Dwarf Lore B13 that fails the style check, the 17 Human Talents naming Maneuvers with no
row, the semicolon in Impossible Improvisation's Prerequisites). Of the sixteen `# PROPOSED` cells,
two now have a line that reads (Patient Assistance, Sure Assistance, in the forms above; his
drafted values do not read and say what does); the eleven other `ALTER` cells will show red with
"the property is not read yet" when uncommented.

---

## 0.21.0 (2026-11-10): the USE tag and the substitute kind

Built from **Player's Handbook v4.24**, unchanged (`data/SYNC.json` untouched). No data moved: the
release carries one Automation rule kind and nothing else ("The release carries the kind alone",
below). Mike, 2026-11-10, asked whether the grammar could say the Human Talent Cooperative
Instinct: "When you Aid, you may use Presence + Origin proficiency in place of the Attribute and
proficiency normally used for that Aid check. Explain the practical assistance or instructions you
provide and meet Aid's other requirements." It could not. His generalisation: "Replacing the
Constellation AND the Attribute bonus for a check with something else." His cell was written
before the kind existed, `[EFFECT USE: Presence, Origin, aid]`, so the tag is his own word. It is
the next rule kind by the one-kind-at-a-time rule (ruling 119), planned before any code moved
(`dazzling-floating-simon.md` in the plans folder; his three decisions by question, below), the
design mapped by four readers and attacked by four critics against the real code, with every
confirmed finding folded in. The rulings are system decisions, numbered on from 214, because they
change what a player is asked. A minor bump: the seventeenth rule kind and the fifth hook point.

### Mike's decisions (2026-11-10, by question)

1. **The swap is offered in the roll dialog, ticked by default when it is better** (ruling 218).
   "I like you recommendation of offering it, ticking it by default when it is a better pair."
2. **Only when the roll is made from the Maneuver's own Item** (ruling 219). "Only from Aid."
3. **The release carries the kind alone.** "I am manually updating the human sheet and the
   maneuvers sheet."

### The rulings

- **Ruling 215, the USE shape.** `USE: <Attribute>, <Constellation>, <Maneuver>`, exactly three
  descriptors: the Attribute the check is made with (might, agility, wits or presence), the
  Constellation whose Proficiency Bonus is borrowed (Origin, a Skill, a Defense), and the Maneuver
  whose check is swapped, by the name the action sheets print. `same` in either of the first two
  places keeps that term ("the term this check would use without this line"); `same, same` swaps
  nothing and is refused.
- **Ruling 216, a substitution replaces the roll's two base terms**, the Attribute Bonus and the
  Proficiency Bonus (one of them with `same`), and nothing else. The roll stays a check in its own
  Constellation, so the Flare preselection, Load Strain on Stealth, Constellation-targeted
  bonuses, rerolls and the road-roll memory are untouched.
- **Ruling 217, the rank a roll records is the rank rolled**, so the borrowed Constellation's when
  a swap stands, and that is the rank every other rule's `IF: RANK(roll ...)` reads. This matches
  Mike's Jack of All Trades prose (its +1 "does not apply to ... a check receiving a substituted
  proficiency bonus"). On the USE line itself `RANK(roll ...)` is the check's own rank, before any
  swap. Aid's "master with the check you attempted" is read at the rank rolled, which the card
  prints.
- **Ruling 218, offered in the roll dialog, ticked by default when it is better** (Mike,
  2026-11-10: "I like you recommendation of offering it, ticking it by default when it is a better
  pair"). "Better" is judged on the whole assembled total, not the two base numbers, because
  another rule may read the rank: the box is ticked only when the swapped total is strictly
  higher, and a tie or a loss is offered unticked. One swap per roll; with no dialog (Shift-click)
  the default applies, and Skip or Off on the Effects tab is how to decline there.
- **Ruling 219, only from the Maneuver's own Item** (Mike, 2026-11-10: "Only from Aid"). A check
  made without that Item is offered nothing. The check a USE names is a Maneuver; a Constellation,
  a Defense, a scope word and a Lore are refused.
- **Ruling 220, checks only, characters only.** Never a Strike, a Cast, a Defense roll, a
  Threshold read or an Initiative; an adversary rolls flat.
- **Ruling 221, the `substitutions` hook point**, the fifth, calculated in category, defined with
  this kind (ruling 119): `ruleSubstitutions(actor, context) -> { candidates, marks }`. A
  candidate's `LIMIT` mark and a one-roll custom effect's removal ride on the candidate and are
  filed only when that swap is the one rolled.
- **Ruling 222, a bonus to a Maneuver applies to a check rolled with a Defense Constellation from
  that Maneuver's Item** (Humanity's +1 on an Aid made with Awareness, which was lost through
  0.20.1). The wider question, whether a bonus to every check reaches a Defense rolled as a check
  (Wind, Recovery, a Search), is untouched and is an open decision
  (`assets/open_decisions.json`).

### The kind, the engine and the screens

- **The grammar.** `USE` is the last entry of `EFFECT_TAGS` (`module/rules/effects.mjs`) and names
  a new kind, `substitute` (`module/rules/kinds/substitute.mjs`, registered in `kinds/index.mjs`):
  descriptors only, no value and no bonus type. `[EFFECT USE: Presence, Origin, aid]` is
  Cooperative Instinct; `[EFFECT USE: same, Origin, aid]` swaps the Proficiency Bonus alone and
  `[EFFECT USE: Presence, same, aid]` the Attribute alone. The components are `IF: RANK(...)` and
  `LIMIT: round | encounter` and no others. Stored on the Item: `{ kind: "substitute", line, text,
  attribute: "presence" | null, proficiency: { constellation, name } | null, to: { name, slug,
  type }, when, limit }`, with `to`, `when` and `limit` under the names `bonus` gives them, so
  `summarizeOperators` reads them and a later flat-bonus form can grow under `proficiency` with no
  migration. As read: "may use Presence + Origin proficiency on checks to Aid" ("may use Origin
  proficiency on checks to Aid" and "may use Presence on checks to Aid" with a term kept).
- **The refusals say what to write.** As the second descriptor: a Maneuver ("a Maneuver has no
  Proficiency Bonus to borrow"), a group (naming its parent, as `RANK` does: "borrow Ranged
  instead"), a Lore, an Attribute word, `roll`, and, the same with and without a resolver, a rank
  word or a bare number ("a flat Proficiency Bonus is not read yet"). As the third: `same`, a
  scope word ("USE never means every check"), a Defense ("its Threshold and its roll against an
  attack are never substituted; name the Maneuver that rolls it"), a Constellation ("a
  Constellation's own checks are not read yet") and a Lore. The slips a count alone would misname
  get their own sentences: `USE: Presence + Origin, aid` (the Talent's own plus; the two are
  descriptors with a comma between them), `USE: 1 condition, aid` ("USE takes no value"; a bonus
  is `CHECK:`), two descriptors (told which of the three is missing and how `same` fills it), and
  four. The components the kind has no use for are refused by name (`FOR`, `IF: SEEN`, `IF:
  ALLIES(...)`, `IFT: <Threat>`, `IFT: MARKED`, `IFT: TRAIT(...)`, `IF: CLAIM(...)`, `IF:
  RESULT(...)`), and `[AURA ...; USE: ...]` is told in its own sentence that "a substitution is
  the owner's own roll and cannot ride an [AURA ...] block", before the component refusal could
  name a `FOR` the author never wrote.
- **The hook.** `hooks.substitutions(entries, context, actor)` answers "this check is about to be
  assembled; which of the owner's rules would swap its base terms?" with candidates that mirror
  the rule (`{ key, item, label, attribute, proficiency, certain: true, mark? }`): one per rule
  whose every `IF` holds (a condition the kind does not know does not hold), whose `LIMIT` is not
  spent, and whose Maneuver is the Item the roll carries (`item.type === "action"`, the plain
  name's slug). It prices nothing, chooses nothing and writes nothing, and it is not named `use`,
  the hook point that draws a Use control on a Talent's row. `ruleSubstitutions` in
  `module/rules/engine.mjs` is `ruleModifiers`' twin over the roller's own rules: a hook that
  throws is reported once and contributes nothing, a candidate that names no carrier, names an
  Attribute the system does not have or swaps nothing is dropped, a key two candidates share is
  suffixed, and a Skip line is dropped and its state cleared only on a roll it would have matched
  (an Off line never arrives).
- **The check engine.** `module/dice/check/substitute.mjs` is the pure half (`swapTerms`,
  `substitutionRecord`, `chooseVariant`, `mergeMarks`); it imports nothing, so the self-test
  drives it from plain Node. `assemble` in `module/dice/check/modifiers.mjs` builds the roll once
  with its own terms and once with each candidate (`cfg.substituteVariants`), and `chooseVariant`
  says which stands: `cfg.substitute` undefined is the default rule, null none (the box unticked),
  a key that candidate; `cfg.substituted` is the record the card keeps. The dialog, `previewTotal`
  and a Shift-click read the same list, and only the rolled variant's marks are written. A check
  rolled with a Defense Constellation from the Maneuver's Item (Aid made with Awareness, Evade,
  Guard or Endure) swaps too, its two base entries found by their tag (below); a Defense roll and
  a Threshold read never swap.
- **The roll dialog.** Above the other offers, a row per swap: "Cooperative Instinct: Presence and
  Origin (Trained) in place of Wits and Crafting (Untrained)" with the signed difference in the
  total beside it, and a checkbox, ticked by default when the swapped total is strictly higher.
  The boxes are mutually exclusive, and the modifier list and the "Before the die" total follow
  the box. So do the other offers: a claim that reads the roll's rank (`IF: RANK(roll =
  untrained); IF: CLAIM(...)`) is offered on the check's own terms and not under a swap that
  borrows a Trained rank, so its row is shown under the variants that offer it, and a ticked row
  counts only when the variant rolled offers it (the adversarial review's one finding in the
  screens; no shipped cell combines the two conditions, a custom effect row can).
- **The card.** The two rows read the terms rolled, and a note says what stood in whose place,
  since a term of zero is dropped from the list: "Cooperative Instinct: Presence and Origin
  (Trained) in place of Wits and Crafting (Untrained)." The flags keep it:
  `flags.starwrought.substituted` (the record: `key`, `itemName`, `attribute`, `proficiency {
  constellation, name, rank }`, `from { attribute, slug, name, rank }`, `attribute` and
  `proficiency` null where the check kept its own term), `flags.starwrought.attribute` (the
  Attribute rolled) and `flags.starwrought.rank` (the rank rolled). A reroll keeps the note.
- **The Relevant Check picker.** A row whose number includes a swap is marked with an asterisk,
  and one hint line under the list names the Talent (`SwCheck.preview(actor, config)` returns `{
  total, substituted }`; `previewTotal` stays its number).
- **The Effects tab.** A USE line is listed with On / Skip / Off like any effect line, and counts
  in the tracker's badge.

### What else changed

- **`readTargetName(written, resolve)`** in `module/rules/operators.mjs` is the one reading of a
  Constellation's or a Maneuver's name in a cell. `bonus`, `reroll` and `substitute` call it;
  through 0.20.1 `bonus` and `reroll` each kept a copy. With the caller's resolver it answers the
  canonical name, the slug and the type, with the resolver's own record under `found`; without
  one, the name as written, the slug made there and a null type. The refusals stay each kind's
  own, and the two kinds' existing whole-object checks are the regression test.
- **A kind's own name typed as a line is told its tag.** `substitute: Presence, Origin, aid` in a
  cell reads: "substitute" is the kind's name, and its tag is USE: write `[EFFECT USE: Presence,
  Origin, aid]` (the bare `USE: ...` on a custom effect row), where the older branch would have
  said "SUBSTITUTE is a feature and is written in brackets", naming a block that does not exist.
  A tag typed with no colon (`use Presence, Origin, aid`) reads: USE is an effect tag and takes a
  colon: write `[EFFECT USE: Presence, Origin, aid]`. A feature keyword typed as a line keeps its
  message.
- **"is not a component" says which mark does what.** A part with no colon after a semicolon is
  most often a descriptor (`USE: Presence; Origin; aid`), so the message now ends "(descriptors
  are separated by commas; a semicolon begins a component)".
- **A roll dialog rebuild keeps the marks of the boxes left ticked** (a defect, no ruling). When
  the dialog rebuilt the roll, the marks of the ticked offers were dropped: an armed claim was not
  spent and a one-roll custom effect was not removed. `prompt()` returns the ticked offers' marks
  and no longer writes `config.ruleMarks`; `SwCheck.roll` appends them after the rebuild's
  `assemble`, each once (`mergeMarks`). Unticking a swap is a rebuild, so this kind made the
  defect routine.
- **A one-roll custom effect is no longer spent by a roll that neither applied nor offered it** (a
  defect older than this release, found beside ruling 222; no ruling). On a Defense rolled as a
  check with no Item (the Wind roll, a Recovery) a one-roll `CHECK: 1 condition, aid` row was
  removed, and a Skip on such a line cleared, though no bonus was applied and no box was drawn:
  the dispatcher's second look (`callHook` in `module/rules/engine.mjs`, which asks whether a
  traced line "reached" a roll asked for its moment rules alone) counted the offer a plain check
  would have shown. It counts applied answers only now. A one-roll bonus to a Defense is still
  spent by that Defense's roll, and a bonus to every check is still spent by a Wind roll (the open
  question of ruling 222).
- **A Defense's two base entries are tagged**, `base: "attribute"` and `base: "proficiency"`,
  where `prepareDefenses` builds them (`module/data/character/defenses.mjs`). The check engine
  finds them by the tag on a check carrying a Maneuver's Item; nothing else reads it.
- **`EFFECT_KINDS` is held to `EFFECT_TAGS`.** The Effects tab's list of the kinds it switches
  (`module/helpers/effects.mjs`) gains `substitute`, and the self-test fails when that list and
  the kinds the effect tags name differ, so a later tag cannot be left off the tab.
- **The self-test is at 133 checks, up from 112** (`assets/test_rules.mjs`, the section headed
  "0.21.0: the substitute kind (USE) and the substitutions hook point"): the registration (one
  hook, `substitutions`, no aliases, no Use control), every accepted form with and without a
  resolver stored whole, each refusal and each slip by its exact message, the components refused
  by name and the AURA block, the kind's name and the colonless tag, the summary,
  `readTargetName`, the dispatcher (the Maneuver's Item and no other; never an attack, a Defense
  or an Initiative; `IF: RANK` both ways and `RANK(roll ...)`; `LIMIT` by round and by encounter;
  Off, Skip and a one-roll custom effect; no rules, no actor, a hook that throws and one that
  answers badly), the pure half (`swapTerms`, `substitutionRecord`, `chooseVariant` with a better
  total, a tie, a worse one, two level, an explicit none and an explicit key, `mergeMarks`),
  `EFFECT_KINDS` against `EFFECT_TAGS`, and ruling 222's slice of `bonus` (Aid made with
  Awareness gets Humanity's +1, once; a plain Endure check, another Maneuver's Item, a bonus to
  every check and a bonus to the Defense itself do not). The adversarial review's fifty-two
  one-line mistakes, each tried against a copy of the suite, added what the first cut could not
  catch: the encounter mark in the shape the system stores, the comparison words on both ranks, a
  kept term at a rank that is not the fallback, marks on two owners, an unknown Attribute with
  something borrowed, the plain-name label, the two slips whose advice would have been refused in
  its turn, the claim that reads the roll's rank at both ranks, and the one-roll effect a Wind
  roll must leave alone.

### Not built, and said so

- A Constellation as the check a USE names: it brings the Initiative question of ruling 111 with
  the first Talent that wants it.
- Offers on plain checks: a check made without the Maneuver's Item is offered nothing.
- `IF: UNSUBSTITUTED`.
- A flat Proficiency Bonus (Working Knowledge's "+3 instead of +0").
- `FOR` and auras: a swap is the owner's own roll.
- `CLAIM`.
- Aid's own outcome bonus, which stays the card's text.

### The release carries the kind alone

Built from Player's Handbook v4.24, unchanged: no handbook moved and `data/SYNC.json` is
untouched. No data moved. Mike is editing `data/ancestries.xlsx` and `data/maneuvers.xlsx` by hand
("I am manually updating the human sheet and the maneuvers sheet"), and the two workbooks are not
part of this release: they were not converted, built or staged. Cooperative Instinct is a Talent
on his in-progress Human sheet, not a shipped Talent; here it is the kind's example and nothing
more. The converter and the content loop were not run, so the pack content does not move
(`build_foundry.mjs --no-compile` over the committed JSON rewrites the Grammar journal, the index
and the stamps), and three Talents whose stored error text lists the effect tags (Halfling
Fortune, Unclouded Mind, Hold Your Ground) will show the longer list, with USE at its end, the
next time the content loop runs.

### For Mike's sheets, reported and not changed

- **Dwarf Lore B13** in `data/ancestries.xlsx` holds an em-dash character, which fails the style
  check: `python assets/check_style.py` exits 1 on that one cell until it is mended.
- **Impossible Improvisation's Prerequisites cell** uses a semicolon where the converter splits on
  commas, so it reads as no requirement.
- **17 Human Talents name Maneuvers with no row yet**, which stops the content loop until the rows
  exist.
- **Torchbearer Human's cell no longer carries the Rally Aura**, and Jack of All Trades and Quick
  Study wait as `# PROPOSED` comments, so they automate nothing once the sheet builds.
- **The Glimmerblood Gnome Bloodline card prints a raw `@Maneuver[Glimmer]` marker today**,
  because the Bloodline chassis text is copied before markers are expanded. A fix belongs with the
  next content build.

Checked by the self-test (133 checks), `node --check` on every touched module, the pipeline's
stamp, stylesheet, barrel and grammar-document checks (`build_all.mjs --check`: the thirteen stamps
read 0.21.0), the style check (its one failure is the em-dash in Dwarf Lore B13 of Mike's
uncommitted `data/ancestries.xlsx`; this work adds none), the red-cell tool run dry with its report
sent elsewhere (Cooperative Instinct's cell, red before the kind existed, reads; 42 of 186 cells do
not, none of them a USE), `build_foundry.mjs --no-compile` over the committed JSON (one document
moves, the Grammar journal, 11 pages), an adversarial review of the code by sixteen agents (six
reviewers by dimension and a skeptic for every finding: ten findings, none high, all confirmed and
all mended, among them the offers that follow the swap box, the one-roll effect a Wind roll must
leave alone, two slips whose advice would have been refused in its turn, and five tests that
could not fail), and live in `starwrought-test` (Foundry restarted for the manifest; a GM tab and
a player tab, Mike's user) on a world copy of Cooperative Instinct on Tess (Presence +2, Origin
Trained), removed afterwards with the sixteen cards it rolled: Aid from the Actions tab through
the picker (44 of 47 rows marked, the three Presence-and-Trained rows level and unmarked, the hint
line naming the Talent); the dialog's row ticked at +4 on Crafting, the terms and the total
following the box; the card `1d20 + 2 + 3 + 1` with the note and the flags (`slug` crafting, `rank`
trained, `attribute` presence, `substituted`); unticked, `1d20 + 1 + 1` at Untrained with Jack of
Trades' +1 back and no note; a tie on Guard offered unticked at +0, Humanity's +1 present (ruling
222); Aid with Awareness swapping on the Defense branch (+5); a Shift-click applying the default; a
plain check and an Initiative with no box; an adversary untouched; an armed claim spent when the
swap was unticked (the rebuild); Off, and Skip with the state back On after one roll; two swaps at
once, one box unticking the other, and a one-roll row removed only when its swap was rolled;
`LIMIT: encounter` unspent while another swap was rolled, spent when its own was, and offered no
more in that Combat; a reroll keeping the note and the flags; a claim that reads the roll's rank
hidden under the swap, shown and counted on the check's own terms, and not counted when forced on
under the swap; as the player, an Attribute-only swap (`USE: Presence, same, aid`: "Presence in
place of Wits", the rank still Untrained) from a one-roll row the owner's own write removed; and
Sync content offering one update, the Grammar journal, whose pages show the tag row, the kind's
section, the messages and the history. Not driven: the content loop (Mike's sheets are in
progress) and the compiled packs.

---

## 0.20.1 (2026-11-08): the build report

Built from **Player's Handbook v4.24**, unchanged (`data/SYNC.json` untouched). No system
behaviour changes; the stamps move because the stamp check wants the thirteen to agree. Mike,
after the v4.24 sync: "now that we are doing content additions and automations, please also
create an excel sheet every build, with build issues/errors that I can fix/need to decide
something/inconsistencies/rulesdecisions. include your recommended solution as well."

- **`build-report.xlsx`, in the project root, rewritten by every `node assets/build_all.mjs`
  run** (full, `--content` and so `sync_content.cmd`, `--skip-slow`, `--check`, `--accept-phb`),
  on success and on failure. `build_all.mjs` now pipes every step's output (printed as before and
  kept), and `finish()` on every path out of the script writes `build/build-log.json` (gitignored)
  and runs `assets/build_report.py` last; the report's exit code never changes the build's.
- **The report** (`assets/build_report.py`) reads the log and adds two analyses of its own so the
  workbook is complete even when the converter refused to write: the red cells (every Automation
  line the grammar cannot read, judged by `highlight_automation.py`'s own functions, with the cause
  and the hint; nothing painted) and the indexes (what `index_sheets.py` would add or report, on
  workbooks loaded and never saved). Every finding is one row: Severity (Error: the build stopped
  on it; Fix: a cell or file to mend; Decision: Mike's call; Note: accepted and said each run),
  Category, Where, Item, Finding in the step's words, Recommendation, Step, First seen, Status
  (`build/report-seen.json` remembers first-seen dates). Four sheets: Summary (mode, outcome, the
  failed step, counts, the handbook on the shelf, "do this first"), Issues (filterable, severity
  coloured), Decisions, Red cells. A table of recognised messages carries the recommendation
  (the Root Rule's two parts, an index row with no sheet, a duplicate row, a missing ring, a
  retired column, an unknown column, an unreadable line by its cause, a granted row typed
  "Maneuver", a trait nothing carries, drift, stamps, style); a message the table does not know
  is a Fix that says so.
- **`assets/open_decisions.json`**, hand-kept: the standing questions only a person can close,
  each with its recommendation, printed on the Decisions sheet beside the machine's Decision rows.
  Seeded with fifteen (Supine, Murovian, the Necromancer root text, the two v4.24 redlines, the
  seventeen granted rows, Rescue Haul, Brace an Object, Drop Prone, the eight red cells wanting
  kinds, the cover's v4.23, the Exploration trait, the caster Callings, Fear, Drilled). A decided
  row keeps its ruling number one build, then goes.
- When Excel holds `build-report.xlsx` open the report is written as
  `build-report.<date-time>.xlsx` and the console says so.

---

## 0.20.0 (2026-11-08): Player's Handbook v4.24

Built from **Player's Handbook v4.24** (`Starwrought_Players_Handbook_v4.24.docx`, Mike's edition
of 8 November, every tracked change read as accepted by his word; the cover still reads v4.23 and
the redline below brings it to v4.24). The repository was synced to v4.21; v4.22 and v4.23 came and
went on the shelf unsynced. Against v4.21 the edition adds four Ancestries with their Bloodlines
(Dwarf, Elf, Gnome, Halfling), two Cultures (Cairnward, Lethra), seven Skill Constellations
(Crafting, Insight, Medicine, Performance, Society, Survival, Thievery) each with an Actions table,
a Chapter 8 "Actions" reference in three kinds (Maneuvers, Activities, Endeavors), new Maneuvers
(Reload ⓿ to ❻, Recall Knowledge ❶ to ❷, Pass ⓿ once a round, Squeeze ❶), Hustle as an Activity on
Endure, Provision gone from the Endeavors, the Exploration trait, the Calling Roots opening "You
become Trained in this Calling", and Preparing at two actions now in Chapter 2 and the Prepared
trait. Chapter 4 (the Exchange, damage, Vigor, Wounds, Load) is unchanged but for two typos. By the
handbook rule every consumer moved with it: `data/*.xlsx` (Mike's restructured workbooks, read as
he wrote them), `assets/roster.json`, the converter and the builders, a new tool for the indexes,
the web app, this system, `FEATURES.md`, this file, `data/README.txt`, `CLAUDE.md`; then
`data/SYNC.json` was stamped. Planned first (`lucky-kindling-walrus.md` in the plans folder; Mike's
four decisions by question, below), then built in the plan's order. The rulings are in
`v4.24-sync-report.md` in the project root (205 to 214, continuing the 0.19.0 entry's 204), with
the handbook's own defects for Mike. Two redlines wait for his acceptance:
`Starwrought_Players_Handbook_v4.24_preparing_proposal.docx` (Chapter 4's procedure and the
Preparing condition brought to two actions, the cover to v4.24) and
`Starwrought_Players_Handbook_v4.24_consistency_proposal.docx` (the typos a machine can fix, the
Downtime Mode paragraph's "Downtime Activities" to "Endeavors", the Necromancer's root text to 8).
A minor bump: an action Item gains four string fields and the Activities' ids are kept.

### Mike's decisions (2026-11-08, by question)

1. **Preparing spends two actions now** and reserves the rest (ruling 205). "Also, redline the PHB to
   eliminate the inconsistency."
2. **The row's Type wins, and a tool regenerates every `_Tree Index`** from the sheets a workbook
   holds (ruling 206). He changed the action columns on purpose, so the converter reads them as
   they are.
3. **Every ungranted Maneuver is basic** (ruling 207).
4. **The Lore template is skills.xlsx's `Lore (LORE_NAME)` sheet** (ruling 208); he deleted
   `data/lore.xlsx`.

### What the book moved, and what the system does about it

- **Preparing, two actions now** (Chapter 2, Reactions and Preparation; the Prepared trait; ruling
  205). `SW.PREPARE_SPEND` (2) in `config/actions.mjs`; `prepare()` spends it and reserves the
  cost less it (a Committed Strike ❸: two spent, one reserved), the Prepared card says how many of
  each, Abandon returns the reserve and says what was lost, and every string that said "one action
  now" says two (`Strike.committedHint`, `Strike.prepared`, the Preparing hints, `Prepared.begun`
  and the two abandon lines, the roster's Preparing condition). Chapter 4's "Spend one now" and the
  Preparing condition's "one action spent" are the redline's.
- **Three kinds of action** (Chapter 8: Maneuvers, Activities, Endeavors; ruling 209). The
  Activities and the Endeavors were hand-kept roster rows (`explorationActions`,
  `downtimeActions`) through 0.19.0; they are rows of Mike's `data/activities.xlsx` and
  `data/endeavors.xlsx` now, and the roster blocks are gone. `assets/build_foundry.mjs` reads a
  row's Type: an Activity is an Exploration Mode Item (category "Exploration Mode", the
  `exploration:<slug>` key the roster row had, so the id on a character's
  `system.exploration.activity` still resolves), an Endeavor a Downtime Mode one (`downtime:`),
  whichever sheet the row sits on (Treat Wounds and Survey Workmanship are Activities on their
  Skill sheets, Train Animal and Convalescent Care Endeavors), and everything else a Maneuver
  grouped by its Category cell (the Basic Actions sheet's Movement, Attack, Defense & Recovery and
  Other Basic Maneuvers) else its sheet. An Activity's `system.exploration` comes from the row's
  Movement Speed, Check and Initiative columns (the two added to `activities.xlsx` this release:
  Hustle Endure / Endure, Search Awareness / Awareness, Avoid Notice Stealth / Stealth, Look
  Harmless Guile / Guile, Investigate choice / choice), Scout's and Defend's effects by name as
  before; an Endeavor's Duration is `system.duration`, which the Downtime panel's clock reads
  (`requirements` through 0.19.0). Hustle rolls Endure now (Athletics for Initiative through
  v4.21). Provision is gone (ruling 211): its hand line, `PROVISION` and
  `Travel.provisionByHand` with it. The Downtime panel prints an Endeavor's Effect when its
  Description is blank, and Look Harmless's degrees are read from the Effect (`degreesOf`), where
  the sheet keeps them. The web app and the compendium docx print Activities (`Activity | Speed |
  Traits | Effect`) and Endeavors (`Endeavor | Duration | Traits | Effect`) from `actions.json`
  by Type and the Maneuvers by Category; the roster tables they printed are gone.
- **The action sheets' columns** (ruling 206, 210). `assets/xlsx_to_trees.py` reads an actions
  workbook by a `_Tree Index` with a Name column and no Tree column; its Type column is any header
  containing "type" (`Type`, `Action Type`; `Category/Type` is the Category) and OPTIONAL: a row's
  own Type cell types it, the index is the fallback, the sheet name the last, and the "not in
  _Tree Index" warning fires only for a row with no Type cell. A row's group is its own Category
  cell else its sheet, never the index's Category column. An index name with no row on any sheet
  retires a roster row of the name as a blank sheet row did (`actions.json` `retired`; ruling 61),
  so Parry, Void, Counter, Intercept and Avert Gaze, whose blank rows Mike deleted, stay off the
  table. The name column is Action, Activity
  or Endeavor. Constellation, Frequency, Range, Target, Duration, Movement Speed, Category, Check
  and Initiative are read and carried to `actions.json`; a header none of these match is warned
  about by name (it was dropped silently). An Activity or Endeavor with no Cost column costs
  `passive`, not a defaulted ❶. The action Item (`data/items/action.mjs`) gains `frequency`,
  `range`, `target` and `duration`, shown on the details tab and both chat cards; `isDowntime`
  joins `isExploration`. **The Constellation column is the check the row rolls** (ruling 210): when
  it names one Constellation or Defense and the Effect attempts or rolls a check, `system.check`
  is enabled on it, with the Defense read from the Effect when it names exactly one after "vs." or
  "against", so Climb rolls Athletics from its row, Hide Stealth, Demoralize Intimidation against
  Guard (Iron Etiquette's Intimidation line now has a shipped Maneuver to fire on); "N/A", a list
  ("Melee or Ranged") or an Effect that rolls nothing leaves the check off, and "Relevant Check"
  opens the picker as before (Aid, Recall Knowledge). The index tool `assets/index_sheets.py`
  (ruling 206) regenerates or updates every workbook's `_Tree Index`: a tree sheet with no row gets
  one with its Category and its other cells blank and named (Primary Attribute and Parent are
  hand-kept), an actions index gets one row per action with the row's Type and the sheet's Category
  or name, an index row whose sheet or row is gone is reported with the nearest name and never
  dropped, filled cells are never touched, and a workbook is saved only when a cell changed, after
  a copy to `backup/index-<date>/`. Run this release: eight rows into `activities.xlsx`, two into
  `endeavors.xlsx`, 35 into `maneuvers.xlsx` (Parry, Void, Counter, Intercept and Avert Gaze
  reported as index names with no row), seven into `skills.xlsx` with their Primary Attribute
  from the book's "Skill Constellation • <Attribute>" lines (Crafting, Insight, Medicine, Society
  and Survival Wits; Performance Presence; Thievery Agility); Murovian reported in `cultures.xlsx`
  (indexed, no sheet; the book has no Murovian Culture).
- **Basic** (ruling 207). A Maneuver, Activity or Endeavor is on every character's Actions tab
  unless a Talent grants it: its Type is `Talent Maneuver`, or a Talent's `[MANEUVER X]` rule or
  `@Maneuver[X]` marker names it (every tree, enabled or not, and the Backgrounds). Through 0.19.0
  the flag read a Type beginning "Basic", which no row carries any more. The build names the rows
  it read as granted though typed "Maneuver" (seventeen: Steady the Line, Quench the Ember,
  Glimmer, Quick Tongue, Oathbound, Tumbling Retreat, Kip Up, Sure Seat, Bull Rush, Reliable
  Anchor, Rally, Talk Them Down, Command the Field, Feinting Step, Battle Cry, No Quarter, Lost in
  the Dark), so Mike can retype them at leisure; Climb, Hide, Grapple, Feint and the rest of the
  Skill actions stay on every sheet as the v4.21 Encounter rows did.
- **The Lore template** (ruling 208). The converter reads the index's `Lore` row from a sheet named
  `Lore (…)` when none is named `Lore`, and strips the `(LORE_NAME)` placeholder from the sheet's
  Talent names, Effects, Automation and requirements and from an action's name and Constellation
  cell (Well-Read on the Lore Actions sheet), so the template is "Lore" with Deep Knowledge,
  Practical Application and Well-Read, the book's three, under the document ids they had.
- **The new content ships.** `packs/_source` carries the Dwarf, Elf, Gnome and Halfling Ancestries
  with their Bloodlines, Cairnward and Lethra, the seven new Skills, 82 of 83 sheet actions (Drop
  Prone's row is off), the eight Activities and the two Endeavors: 48 of 65 Constellations, 183 of
  306 Talents, 65 of 73 chassis, 517 documents. The last pack sources were written on 2026-11-05,
  before any of it was authored, because the content loop failed at `parse_rules` on the 7th and
  at the converter since (Mike asked why his test world showed no new Ancestries).
- **Data corrections from the book** (the handbook wins when the sheets disagree). The Stealth
  Maneuver row "Lost in the Noise" is "Lost in the Dark" (the Talent is Lost in the Noise; the book
  and the Talent's `@Maneuver[Lost in the Dark]` both say so). Engineer, Investigator, Naturalist,
  Scholar and Scribe train Insight, Society or Survival where the sheet said "Investigation", which
  is no Constellation (Effect text and `[... trained]` blocks). Merchant's Description loses an
  em-dash (the absolute style rule; `--accept-phb` runs the style check). The Necromancer's roster
  Opening Vigor is 8 (ruling 212): the Root's `[VIGOR opening 8]` and the Chapter 3 table say 8, the
  root text's "6 Vigor" is the defect and the redline's. The seven Skill index rows, above.
- **Smaller.** Look Harmless's warning reads a held weapon's Reach above 1 (the book's "greater
  than 1"; "Adjacent" through v4.21; ruling 214). Supine, which v4.24 adds to the Conditions table
  with an empty definition, is not implemented until the book says what it does (ruling 213). The
  Source line on every pack document reads "STARWROUGHT Playtest v4.24"; the web app's badge,
  `chargen v4.24` and the sheet constant (`SHEET_V424`) follow, as does the compendium docx's
  edition note. `phb_format.py` reads the roster's two gone blocks as absent rather than failing.
- **Checked** by 112 self-test checks, the content loop (`rules: 248 rules on 121 cells (16 kinds
  in use)`, 8 lines unread on 8 cells, the genuine slips `highlight_automation.py` paints:
  Riverkin's `[SPEED: Swim]`, Small Opening's `IFT: SIZE`, Hold Your Ground, Unclouded Mind,
  Greenblood's "roots", Small Ingenuity's "repair", Halfling Fortune's bare REROLL, Quench the
  Ember's `[EFFECT:`; 47 red before the sync), the smoke test, the style check, the slow release
  steps run one by one with Foundry closed, and live in the test world restarted on the compiled
  packs: 0.20.0 and PHB 4.24 at load, the new Ancestries, Cultures and Skills in the packs, Tess's
  Actions tab with Climb, Hide and Feint and without Rally, Parry or Void, a probe party's road
  with Hustle (Double) and the Downtime panel with Retrain and Train, Dwarf in the wizard, and a
  Committed Strike Prepared from 6 to 3 left with 1 reserved and abandoned back to 4 (the sync
  report has the cards' words). The release pipeline with no flag still exits 1 at `parse_rules`, which in release
  mode stops on the first of those eight cells (Halfling Fortune's); `data/SYNC.json` was stamped
  with `--check --accept-phb`, and `--check` passes. The cells are Mike's to mend.

---

## 0.19.0 (2026-11-08): the playtest's eight

Built from **Player's Handbook v4.21**, unchanged (`data/SYNC.json` untouched; v4.22 to v4.24 on
the shelf unsynced, v4.24 read with every tracked change taken as accepted, by Mike's word, for
the rules behind each item). Mike, after playtesting: eight bugs and enhancements, numbered 1, 2,
4, 5, 6, 7, 9 and 10 in his message, planned first (`playtest-plan-0.19.0.md` in the project
root; his four decisions by question: Abandon stays on the first card, off-turn drags are gated
too, the glance is a hover card plus the LIMITED sheet, Take Control only). No data moved. The
rulings are system decisions, numbered on from 198, because they change what a player is asked.

- **Ruling 199, a fighter with no Opportunity to take is passed over** (item 2: "an actor with 0
  actions remaining should automatically be skipped"). `SwCombat#canTakeOpportunity`: a combatant
  with no free action and nothing reserved cannot afford a Maneuver, so Next Turn, End Opportunity
  and Pass walk past it, its tracker row dims with the reason in the readout's tooltip, and the
  circuit of Passes counts only the combatants who can still act (`opportunityHolders`). When
  nobody can, the round ends: PHB v4.24, "When nobody has any actions left ... the round ends." A
  Preparing fighter keeps its Opportunity whatever its free count, because the book makes it
  Finish or Abandon there. The cost, accepted: a fighter at 0 loses the chance to Drop Prone ⓿ or
  Release ⓿ on its own Opportunity; the GM's Previous Turn gives it back. On the way, a bug since
  0.4.0: the Pass and spend stamps on a Combatant were never cleared and `{ round, turn }` repeats
  every circuit, so a fighter who spent on circuit 1 and Passed on circuit 2 still read as having
  acted and reset the streak; `beginOpportunity` now forgets the stamps as the Opportunity begins,
  and `movedForward` reads the wrap from at or past the last holder, since the fighter who just
  acted may have left the list.
- **Ruling 200, Finish waits for the next Opportunity** (item 6: "it should not let you
  Finish/Abandon it right away in the chat window"). `prepare()` writes `preparing.ready = false`
  and the Combat sets it true when this fighter's next Opportunity begins (`beginOpportunity`, on
  the responsible client): the first card offers Abandon alone with a line saying when Finish
  comes, the Opportunity's card offers both, the sheet's Finish is disabled until then with the
  reason as its tooltip, and `finishPrepared` refuses early with a notice. The GM's click on the
  sheet forces it (`{ force: true }`) for a table that rules otherwise. Abandon stays "at any time",
  the book's words, by Mike's choice.
- **Ruling 201, the Wind roll is public** (item 4). The Wind card goes to the table (`tableFor`:
  public for a player's fighter, the GM's for an adversary) instead of the owners and the GM, and
  its Endure rolls with the visibility fixed (`rollMode` set, the dialog's select disabled with a
  tooltip: `lockRollMode` on `SwCheck.roll`, a new option used by nothing else). The Recovery and
  Persistent cards stay whispered.
- **Ruling 202, a Maneuver outside your Opportunity waits for the GM** (item 5: "any actions a
  player attempts to make when it is not their turn should not be able to be carried out unless
  the GM approves it in the chat window"). `SwActor#canActNow` and `mayActNow`
  (`documents/actor/actions.mjs`) are the one gate: outside an encounter, on the GM's own client,
  at your own Opportunity, and for a Reaction or a Posture (PHB v4.24: a Reaction "may be performed
  outside your Opportunity"; "At 0 actions you still roll your basic Defense, and you may still
  use ⓿ Reactions such as Postures") it says yes; otherwise it refuses, posts one request card
  (`documents/cards/opportunity.mjs`: who wants what, GM-only **Approve** and **Refuse**, public
  for the table) and the Maneuver does nothing. Approve writes a one-shot permit on the actor
  (`flags.starwrought.opportunityPermit`, this round's) and the player performs the Maneuver
  again, which spends it; Refuse says so; a second attempt while one is pending gets the notice
  and no second card; with no GM connected the card waits (ruling 162's precedent). Gated: a
  Strike that is not Intercept or a Riposte (before it declares), a Cast, a Talent or Maneuver
  used from its row, Recenter, Raise a Shield, the visor, drawing or stowing, and a player's drag
  of their combatant's token on the combat's scene (`preMoveToken` refuses it; an approved drag is
  charged as a Move at the Opportunity is). Never gated: Reactions, Postures, Defense rolls,
  rerolls, Finish, Abandon, Pass, the pips, and every Maneuver of the GM's own creatures. The
  "nothing is ever prevented" rule of 0.4.0 to 0.18.1 ends here for off-turn Maneuvers;
  FEATURES.md says so.
- **Ruling 203, Take Control by hand, and the Control's Zone follows the Bind** (item 7: "a way to
  manually Take Control of a Bind on CharSheet, like there is for Breaking the Bind. Also, is
  there automation for the Controlled condition?"). The Bind line on both sheets gains **Take
  Control** beside End Bind while this side does not hold the line (`SwActor#takeControl`: the
  Zone picker, then `formBind` with `state: "controlling"`). The Zone the Control Exposes is now
  part of the Bind (`system.bind.zone`, the same on both sides, mirrored by the pair-keeper): the
  Controlled side's own write opens it, wherever that side is written (this client when it owns
  the partner, else the owner's or the GM's as the mirror reaches it, so the Expose relay is no
  longer needed for a Control), and closes it when the Control ends or moves to another Zone,
  unless a Posture holds it open (PHB v4.24: "Exposure caused specifically by Control ends when
  that Control ends"). Through 0.18.1 the card opened the Zone once and End Bind left it open. The
  check card's Take Control asks the Zone first and still records it on the card for a `prevent`
  Reaction (ruling 172). The Controlled automation, answered: the −2 Situation on a character's
  Strike with the Controlled weapon stood since 0.5.1; it now reaches an adversary's Attack
  Threshold too (`attackThreshold` in `combat/attack-source.mjs`: the row named as the Bind's
  implement, or the creature's only row). The Exposed card is `SwActor#sayExposed` now, so the
  Position buttons and the Bind's writes post one card. Not built, by Mike's choice: a Form Bind
  control for a Bind the GM narrates; Close ❶ as a Maneuver.
- **Ruling 204, the glance** (item 1: "allows players to see certain things about other actors
  --- for example, what weapons and armor are Equipped… what Zones are Exposed or Wounded, etc.").
  `module/canvas/glance.mjs`: rest the mouse on any token you can see and, after a quarter
  second, a card beside it shows what anyone standing near could see: the name, what it holds (a
  raised shield marked), the armor worn on each Zone by piece name, the Zones Exposed or Wounded
  with the Wound count, and the conditions the token shows. The sheet's numbers stay the sheet's:
  Protection and Vigor show to the owner and the GM alone; Thresholds and Load Strain never. The
  card is drawn into the page, not the canvas layer, so the zoom never shrinks it; it follows the
  actor's changes while shown and goes as the mouse leaves or the canvas pans; client setting
  `showGlance`. The same panel is a LIMITED user's whole sheet (`_configureRenderParts` on both
  actor sheets): through 0.18.1 LIMITED permission showed every tab read-only, which is more than
  the GM meant by it. An Observer keeps the full read-only sheet.
- **Item 9, a search box on the Constellations tab.** `<input type="search">` first in the tab's
  toolbar: the Constellations and Talents whose names contain the text (a category's name counts)
  stay, the rest hide, a group with no row left hides too, Escape clears. While a filter is set
  every Constellation renders unfolded so its Talents can be matched; the fold state is kept and
  returns when the box empties. The sheet's first listener outside `actions` (`_onRender`).
- **Item 10, the Token HUD keeps its size when zoomed out.** Core scales the whole HUD layer with
  the canvas zoom, so the token's controls shrank with it. `token-hud.mjs` writes `--sw-hud-scale`
  (1 / zoom, never below 1, capped at 4) on the HUD at render and on every pan, and `hud.css`
  scales the left and right columns back by it, outward from the token, the middle column about
  its centre. At 100% zoom and above nothing changes.

Checked by the 112 self-test checks, `node --check` on every touched module, the pipeline's
stamp, stylesheet and grammar-document checks (the twelve stamps read 0.19.0), the style check
(its one failure is an em-dash in the Merchant background's Description in `data/backgrounds.xlsx`,
Mike's prose, there before this work), and live in the test world with a GM tab and a player tab
(Mike's user): Wren at 0 passed over by Next Turn with the holders down to two and the row's
reason "spent"; everyone at 0 ending round 1 and the actions returning; a spend stamped at Wren's
Opportunity and gone when it came round again; Wren's Committed Strike Prepared with Abandon alone
on the first card and the note, Finish refused early, `ready` true and both buttons on the next
Opportunity's card, the sheet's Finish live for the GM; a neutral Bind taken by hand with the Arms
as the Zone, both sides recording it, the Bandit's Arms open with the Control's own card, its Club
row's Threshold 14 reading 12, End Bind closing the Arms and leaving a Posture's Legs open, the
Threshold back to 14; the Wind card public and its dialog's visibility select disabled on
"publicroll"; as the player, Wren's Strike outside its Opportunity refused with one public request
card carrying no buttons for the player, a second attempt refused without a second card, a
Reaction untouched, an off-turn drag refused before the token moved, the Wind card visible; the
GM's Approve writing the permit and settling the card, Wren's Recenter then going through once
(one action spent) and the next asking again; the glance beside the Bandit's token after the
delay, with the owner's Vigor for the GM and none for the player's view, and testpc6 at LIMITED
opening as the glance alone while Wren's own sheet kept every tab; the filter "ste" leaving Guard
with Riposte and Evade with Sidestep and three groups hidden, the caret kept, Escape restoring
all seven rows; the HUD at the scene's smallest zoom (0.57) scaled by 1.76 outward from the token.
No console errors in either tab. The handbook did not move. The converter is refusing to write
while `data/maneuvers.xlsx`'s index column reads "Action Type" and the two new workbooks
(`activities.xlsx`, `endeavors.xlsx`) use an "Activity" column it does not know; that is Mike's
restructure in progress, and the v4.24 sync that reads them is its own task.

## 0.18.1 (2026-11-05): the code review's twenty-one fixes

Built from **Player's Handbook v4.21**, unchanged (`data/SYNC.json` untouched; v4.22 and v4.23 on
the shelf unsynced). Mike: "do a thorough code review for mistakes, duplications, AND for
performance improvements", over 0.15.0 to 0.18.0, then "Fix all 21". No ruling: nothing here
changes what a player is asked. The eight mistakes:

- **A Skip is spent at the event, never by a render.** `preventersFor` wrote a Skip line's
  clearing mark as it was asked, and it is asked by the Expose widget's press and the GM's close
  as well as by the Condition write; now it is a read that returns the marks, and the acting
  callers spend them (`spendSkips`): `conditionPrevented` and the token palette's hook at the
  Condition write, `exposePreventers` at the roll that posts the card.
- **A ticked claim on a one-roll custom effect spends the row too.** The engine kept the kind's
  claim mark and dropped the traced `effect` mark; an offer now carries every mark as `marks`, the
  dialog files them all, and the row leaves with the roll.
- **A mark the resolving client cannot write is relayed**, as `rules:marks` over the system
  socket to the active GM's client, else to an active owner's (`onRulesSocket` in
  `module/rules/scene.mjs`, routed by prefix beside `party:*`): a Skip on another player's
  Torchbearer line spent on an ally's Defense roll now clears on the owner, and an attacker's roll
  that reads a body it does not own writes that body's FIRST/ONCE marks through the GM. The
  payload is the actor's uuid and the marks' keys and kinds; the recipient writes only what it
  may, under its own view of the Combat.
- **A removed custom effect takes its armed flag with it** (`rowFlagDeletions`: the row's state
  keys and its `armed` entry, on Remove, on a one-roll spend and at the encounter's end).
- **A `]` inside a condition's parentheses no longer ends the block** (`closingBracket` in
  `features.mjs`; AUTOMATION_GRAMMAR.md section 1).
- **The retired-form test looks for the 0.13.0 operators alone**: `VISIBLE` and `DIFFERENT` were
  never a tag line's operators, and a descriptor list ending in such a word was refused with the
  retirement message instead of the kind's own.
- **The terrain row's cost is applied**: picking a kind on a Difficult terrain behavior sets its
  cost to the roster row's `difficulty` unless the same update types one (`_preUpdate`); through
  0.18.0 the column was printed in the docx and read by nothing on the map.
- **`content/terrain.json` is fetched with a cache key** at init (the system's version) as well as
  after a sync (the clock), so a reload after a content loop never reads yesterday's file.

The performance findings: the combat tracker re-renders once per burst on a 50 ms timer and no
longer on every `flags.starwrought.rules` write (only `rules.state` and `system.effects` draw
there); the two startup fetches run together; `grantMissingManeuvers` asks only the Talents that
name a Maneuver, with one pack index; `prepareEffectsUpdate` keeps a row's rules when its text is
unchanged; `openRulesPage` finds the journal in the pack's index and loads that one document. The
duplications: `armClaim` is the one writer of the armed flag for an Item and an effect carrier
alike (`armClaimLine` is its export); `SW.flagKey` and `SW.ruleCarrierKey` replace nine spellings
of the flag-key safing and three of the carrier key; `SW.constellationSlugOf` replaces ten
spellings of a Constellation Item's slug. The simplifications: `readConstellation`'s JSDoc back on
the function, the dead `promptForLoreField` re-export gone, the wizard's `#ensureConstellation`
reading `SwItem.ensureConstellation`'s `{ item, created }` instead of searching first,
`parse_rules.mjs`'s `tally.warned`. The altitude finding: a Lore template Constellation left on a
character from before 0.18.0 is renamed "Lore (unnamed)" once by the 0.18.1 migration step (a
notice says how many), so the Constellations tab and the party's Skills grid print the Item's name
as any row's and keep only the Name this Lore control; its slug stays the template's, and nothing
is named for the player.

**Upgrading:** bump the version in `system.json`, `SYSTEM_VERSION` in `module/config/system.mjs`
and `--sw-css-version-<name>` in the eleven stylesheets (done). The migration step runs once on
the GM's first load and writes only the template Lores' names.

---

## 0.18.0 (2026-11-05): the aura carries its effect, terrain kinds as data, a Lore named when it is Trained

Built from **Player's Handbook v4.21**, unchanged (`data/SYNC.json` untouched; v4.22 and v4.23 on
the shelf unsynced). Mike, 2026-11-05, after the 0.17.0 push, three points: the Rally Aura's two
lines said "15 feet, allies" twice with nothing tying them ("The AURA should be within the
brackets for the EFFECT... or the Effects should be within the AURA's brackets"); how difficult
terrain works, whether a kind can be chosen, and whether to start a list of kinds; and "immediately
when getting Trained in Lore... I should be forced to create the Lore. For example Lore (Circus) or
Lore (Warfare)". His decisions by question: the effect inside the AURA block; the terrain kinds a
roster block he edits. Planned in `eager-wobbling-possum.md` (the plans folder, the sixth plan in
it). The rulings:

- **195. An aura carries its effect; the ring is the FOR.** `[AURA 15 allies; DEF: 1 situation;
  IF: SEEN; IFT: TRAIT(Fear); LIMIT: round]` is the Rally Aura in one block: the grammar parses the
  ring, then what follows the first semicolon as an effect line whose `FOR` is the ring (`{ who:
  allies, range: 15 }`), stores both rules under the block's text, and refuses a `FOR:` inside the
  block ("the ring is the FOR"). `[AURA 15 allies]` alone draws a ring that does nothing;
  `[EFFECT ...; FOR: allies 15]` without a ring stays legal. One effect per block; a second effect
  on the same ring is a second block with the same range and audience, and the first `aura` rule
  of a Talent is the ring drawn. The engine, the hooks and the canvas read nothing new.
- **196. The bare effect line in a cell and the `visible` word are refused**, as 0.17.0's records
  promised: a tag line outside `[EFFECT ...]` in a Talent's, Maneuver's or Background's cell is one
  error quoting the block to write (the custom effects field keeps the bare string; a block reads
  there too); `[AURA ... visible]` is one error. `hasBare`, the `bare` flag and the warning branch
  are gone; `parseAutomation` keeps its `warnings` for whatever warns next.
- **197. The terrain kinds are the roster's.** A hand-kept `terrainKinds` block in
  `assets/roster.json` (name, description, default difficulty, colour; the ten kinds of 0.15.0 with
  their slugs unchanged) is written by the build to `content/terrain.json` and loaded at startup
  into a registry (`registerTerrainKinds`, `module/config/terrain.mjs`), which the Difficult
  terrain behavior's Kind dropdown, the `[EFFECT IGNORE: terrain, <kind>]` descriptors and their
  messages, the ruler's label and the player's overlay all read; the pipeline step and the build
  register the block before parsing, so a cell naming a kind the block lacks fails the build; the
  compendium docx prints the list as an appendix. A kind is added with no code change.
- **198. A Lore is named when it is Trained.** `SwActor#nameLore(field)` is the one method: the slug
  `lore-<field>` and the name "Lore (Field)", the template Constellation renamed or the named one
  made, every owned Talent on the template rewritten to it. The wizard no longer spends a Lore
  point into the unnamed template: the point's one legal purchase prompts for the field once, and
  Cancel leaves the point outstanding with Next blocked ("Name your Lore to spend this point");
  a Background written "Lore (Circus)" asks nothing. Outside the wizard a Talent or the template
  Constellation landing on a character prompts, and Cancel deletes it with a notice. A template
  left from before shows **Name this Lore** on its Constellations row and prints "Lore (unnamed)"
  there and on the party's Skills grid.

Checked by the self-test (109 checks: the nested Rally Aura against its two-block form pairwise,
the FOR refusal with the ring still read, a ring alone, two blocks on one line, the bare line and
`visible` as errors, the terrain registry seeded as the pipeline seeds it), the content loop
(`rules: 63 rules on 33 cells (15 kinds in use), 0 cells warned`; `automation: 36 rules on 21
documents`; `content/terrain.json` written), the smoke test and the style check, and live in
`starwrought-test` (the GM tab, Sync content): Wren's Torchbearer Talent carrying both rules under
the one block, its As read reading the ring and "+1 Situation bonus to Defenses, against an attack
with the Fear trait, for allies within 15 ft who can see you, the first time each round", its
`system.aura` 15 allies; `SW.TERRAIN_KINDS` the ten from `content/terrain.json`, the Difficult
terrain behavior's Kind choices the roster's names, the Test Mud behavior charging Tess (`{
difficulty: 2, kind: "mud" }`) and nothing for Wren; the wizard with the Acrobat Background asking
"Which Lore?" on arrival, Cancel leaving "Trained in Lore, 1 still to spend, Name your Lore to
spend this point" with Next disabled and the step held, the slot's buy button asking again and
"Circus" making Lore (Circus) with Deep Knowledge under `lore-circus`; Deep Knowledge created on
Tess asking the same question, "Warfare" making Lore (Warfare) and filing the Talent under it,
Cancel deleting the Talent with the notice; Name this Lore on a leftover template row renaming it
Lore (Trade). One thing seen and not a defect of the new code: on the Cancel path a template
Constellation "Lore" was created beside this tab's prompt with `swAuto`, by no call this tab made
(the sheet's static was wrapped and saw none, and the setting gate it would need was never read
here); the one maker of such an Item is the auto-open branch of the `createItem` hook as it stood
through 0.17.0, running in another session of the same GM user (Foundry had been relaunched from
Mike's side, and the server still served 0.17.0's manifest). A hook runs on every client of the
creating user, so every GM tab reloads after Sync content; nothing in code answers it. **Not done, said so:** more than one
effect inside one AURA block; an aura on a Maneuver row carrying an effect (untested); a terrain
kind's own multiplier overriding a region's; a Lore renamed after it is named.

---

## 0.17.0 (2026-11-05): every line in brackets, the Grammar journal, and the sheets' UI pass

Built from **Player's Handbook v4.21**, unchanged (`data/SYNC.json` untouched; v4.22 and v4.23 on
the shelf unsynced). Mike, 2026-11-05, after the 0.16.0 push, with five screenshots and seven
points: a button to a Compendium entry holding "an organized and intuitive version of the
Automation Grammar"; "shouldn't ALL of those be enclosed in Brackets? even the `IMMUNE: prone;
LIMIT: encounter` one?"; Edicts and Anathema on the Biography tab and Notes as its own tab; the
Effects tab empty while the Effects panel sat on Overview, and a line the system cannot apply by
itself wanting "an 'apply to next roll' button" rather than a switch; "ALL auras should be
preview-only by default"; the Constellations tab's Talent name to show its Effect on hover and open
the window on click; the Talent window's Description tab in the order Traits, Description, Effect,
Source with boxes sized to their text and the empty Active Effects tab gone. His decisions by
question: `[EFFECT ...]`, Fantasy Grounds' own form; the Active Effects tab removed from Talents,
Constellations and Maneuvers and kept on the physical Items; the `visible` word retired from
`[AURA ...]`. Planned in `eager-wobbling-possum.md` (the plans folder, the fifth plan in it). The
rulings:

- **189. Every line in brackets, and the 0.13.0 form refused.** A cell is blocks in square
  brackets: the feature blocks of 0.16.0 and, for an effect, FG's own wrapper `[EFFECT <tag>: ...;
  <component>; ...]` (`features.mjs` hands an `EFFECT` block's inside to the effect reader, the tag
  names the kind). The stored rules did not change. A bare effect line in a cell (no wrapper)
  reads this one release flagged `bare` with a warning from the pipeline step and the build (`an
  effect line in a cell is written in brackets since 0.17.0; write "[EFFECT <line>]"`); 0.18.0
  refuses it. The custom effects field keeps the bare string, as FG's Character Effects field
  does, and reads the wrapper too. The 0.13.0 operator form (`bonus: +1, Condition, Aid,
  IF(...)`, `grant:`, `aura:`, `prevent:`, and a tag line carrying `IF(...)`-style operators) is
  refused with one error naming the document's section 9; `readLine` and the kinds' legacy
  branches are gone, and `parseAutomation` returns `{ rules, errors, warnings }` with a kind warning
  through `context.warn`. Every cell of `cultures.xlsx`, `backgrounds.xlsx`, `callings.xlsx` and the
  Talent Maneuvers rows is rewritten (backups in `backup/pre-0.17.0/`); `ancestries.xlsx` was open in
  Excel at the tag, and the Human's five cells were wrapped in the follow-up commit once Mike
  closed it, so no repository cell is bare.
- **190. The grammar document is the journal.** `AUTOMATION_GRAMMAR.md` is converted at build time
  (`assets/lib/markdown.mjs`, a hand-rolled converter; no dependency) into the **STARWROUGHT
  Automation Grammar** journal of the Rules pack (`docId("rules", "journal:grammar")`, one page per
  `##` section under a stable id, "0. At a glance" first: every block and tag with one example), so
  the text the person reads in Foundry is the text the build enforces. `openRulesPage(title, {
  journal })` opens either journal; the **Grammar** button sits on every Item's Automation panel and
  on the Effects tab's custom effects heading. The document gate now wants every effect tag,
  component, condition and feature keyword to head a table row.
- **191. Every aura is preview-only until shown.** `rangesOf` falls back to `false` for a Talent's,
  a Maneuver's and a custom ring alike; the Auras window's toggle (`system.auras.visible.<key>`) is
  the one way a ring is shown. The `visible` word of `[AURA ...]` is read with a warning this
  release and refused next, `system.aura.visible` is gone from the Item (the models' `migrateData`
  drop it), and the Item sheet's "Visible by default" checkbox with it.
- **192. A claim line is armed, never switched.** On the Effects tab a line with `IF: CLAIM(...)`
  has no On / Skip / Off but **Apply to next roll** (`armClaimLine`, the 0.15.0 arm reused, a
  custom effect's carrier armable by its key); armed it reads "Armed for the next roll" and the
  Talent row's pin lights too; pressed again it disarms; the roll or Threshold read spends it.
- **193. Edicts, Anathema, Notes.** `details.edicts` and `details.anathema` on the character, two
  editors under Biography; Notes is the seventh tab (`STARWROUGHT.Tab.characterNotes`, since
  `Tab.notes` was the party's "GM Notes").
- **194. The Effects tab holds the panel.** The 0.16.0 Effects panel moved whole from Overview to
  the Effects tab above Foundry's Active Effects; the Overview is the numbers again.
- **UI, no ruling.** The Constellations tab's Talent name is the click that opens the window and
  carries a rich tooltip of the Effect (`talentTip`); the Item window's Description tab reads
  Traits, Description, Effect (or Special Ability and Lore), Source, its boxes fit their text
  (`.starwrought.item prose-mirror { min-height: 0 }`), and `SwItemSheet.NO_EFFECTS_TAB` drops the
  Active Effects part and tab for `talent`, `constellation` and `action`.

Checked by the self-test (108 checks, rewritten to the bracketed shape: every effect block against
its bare twin pairwise, the bare flag and its warning, the 0.13.0 refusal, a feature keyword typed
as a line told to bracket itself, the `visible` warning, the EFFECT block's own refusals), the
content loop (`rules: 63 rules on 33 cells (15 kinds in use), 5 cells warned`, the five the
Human's; `automation: 36 rules on 21 documents`; `grammar journal: 11 pages from
AUTOMATION_GRAMMAR.md`), the document gate over every tag, component, condition and keyword, the
smoke test and the style check, and live in `starwrought-test` (Foundry restarted for the
manifest; the GM tab): the Rules compendium holding both journals, the Grammar journal's eleven
pages in order with "At a glance" first, and the Effects tab's Grammar button opening it there;
Sync content refreshing 28 copies, Tess's Serrovanian line reading `[EFFECT CHECK: ...]` and
Wren's Torchbearer `system.aura` carrying no `visible`; the character sheet's seven tabs, the
Overview without the panel and the Effects tab with it, Humanity's, Close Ranks' and Oathbound's
lines on the three-state switch and Serrovanian's, Contract Literate's and Iron Etiquette's claim
line on Apply to next roll (armed and disarmed, the Talent row's pin lighting with it, a custom
claim effect armable by its key); Biography with the three editors and Notes with its own;
sixteen Talent-name anchors opening the window with the Effect in a rich tooltip; Wren's three
rings preview-only with no mark and the Torchbearer ring shown after `setAuraVisible`; a Talent
window with Description and Details alone, its panels Traits, Description, Effect, Source and a
Grammar control, and a weapon's window keeping its Effects tab; a world Item updated with the
0.13.0 line storing the refusal beside a parsed `[EFFECT ...]` block. **Not done, said so:**
`[EFFECT ...]` with FG's leading name; durations in rounds; the adversary sheet's Biography; a
world Item created with automation text parses it on its first update, not on creation, as since
0.9.0. (The Human's five cells, bare at the tag because Excel held `ancestries.xlsx`, were wrapped
in the follow-up commit; the loop then reads `0 cells warned`.)

---

## 0.16.0 (2026-11-05): the grammar in Fantasy Grounds' shape, Talent Maneuvers, the chassis as automation, Character Effects

Built from **Player's Handbook v4.21**, unchanged (`data/SYNC.json` untouched; v4.22 and v4.23 on
the shelf unsynced). Mike, 2026-11-05, after the 0.15.0 push: his workbook edits (`skills.xlsx`'s
and `callings.xlsx`'s indexes stripped to `Tree | Category | Primary Attribute`, the Callings' tabs
to `Attribute` with Requires, Grants and Aura gone and an `Automation` column; `backgrounds.xlsx`'s
Skills column renamed `Automation` and filled with `grant: 1, Skill, Acrobatics` lines) and five
questions: Steady the Line's prevention belongs on the Maneuver, the Talent only adding it;
shouldn't ALL of a Talent's effects, the Human's trait, Size, Speed and Vigor and the Cultures'
languages included, come from Automation instead of the converter parsing columns; should Stubborn
Footing be a Maneuver; should Close Ranks be an Aura; and "I REALLY, REALLY like the FantasyGrounds
effects automation ... can we use syntax substantially similar to this, instead of syntax we are
currently using?" His decisions by question: both of FG's layers, in FG's shape; the chassis facts
as feature lines on the Root with the index columns retired; Talent Maneuvers as rows in
`maneuvers.xlsx` that I add, granted by a feature line, with a marker in the Effect that reproduces
the Maneuver's text; Stubborn Footing and Close Ranks unchanged, and FG's "Character Effects field
... automated and shown on the Tracker, or on the Character sheet". Planned in
`eager-wobbling-possum.md` (the plans folder, the fourth plan in it). `AUTOMATION_GRAMMAR.md` is
rewritten whole; its section 9 maps every 0.13.0 operator to its component. The rulings:

- **182. Two layers, one stored shape, one release of grace.** A cell holds **feature lines**, blocks
  in square brackets for what owning the Talent does (`[TRAIT Human][SIZE Medium][SPEED 6][VIGOR
  8]`, `[LANGUAGE Common, Serrovine]`, `[Acrobatics trained]`, `[POINT Skill]`, `[MANEUVER Steady
  the Line]`, `[TALENT Weapon Familiarity]`, `[CHOICE Weapon Group]`, `[AURA 15 allies visible]`,
  `[VIGOR opening 12]`, `[SENSES ...]`), and **effect lines** for what it does to a roll, a tag then
  components separated by semicolons (`CHECK: 1 condition, aid; IF: RANK(Origin >= trained)`,
  `DEF: 1 situation, guard; IFT: BLOW; FOR: self+allies 0; IF: ALLIES(>=1, 0)`, `IMMUNE: prone;
  LIMIT: encounter`, `MARK: enemies`, `REROLL: diplomacy; IF: RESULT(critical failure)`, `IGNORE:
  terrain, mud`). `IF:` is the owner or the roll, `IFT:` the other party or the attack, as in FG;
  both prefixes read every condition. The readers (`module/rules/features.mjs`, `effects.mjs`) fill
  the stored rule shapes the kinds have had since 0.13.0 (`when`, `for`, `while`, `against`, `seen`,
  `limit`, `claim`, `marked`), so the `modifiers`, `prevent`, `use` and `card` hook points, the
  engine, the sheet's As read and the claim pin are untouched, and the self-test asserts each new
  line parses to the rule its 0.13.0 twin gave. The 0.13.0 form reads one more release, flagged
  `legacy` on the rule and WARNED about once per cell by the build and the pipeline step; 0.17.0
  refuses it. The 0.10.0 prose form stays refused.
- **183. The chassis is written on the Root, and the columns retire.** Nine feature kinds (`trait`,
  `size`, `speed`, `vigor`, `sense`, `language`, `maneuver`, `talent`, `choice`) join `grant` and
  `aura` as what a block makes. The Human's `[TRAIT Human][SIZE Medium][SPEED 6][VIGOR 8]` and the
  Serrovanian's `[LANGUAGE Common, Serrovine]` are the authoring of the Ancestry's and the Culture's
  facts; a Calling's `[VIGOR opening N]` its Opening Vigor; `[<Skill> trained]` its free Training.
  The `_Tree Index` columns Vigor (and HP), Size, Speed, Senses, Traits and Languages, the Callings'
  Skills column, the tree sheets' Choice and Free Talent columns and the roster's Opening Vigor
  column are retired: read this release with one warning per workbook, and a disagreement with the
  Root's block fails the build as the Grants column's did. A new pipeline step,
  `assets/parse_rules.mjs` (between the converter and `inject`, every mode), parses every cell once
  with the system's grammar, writes `rules` into `trees.json`, `actions.json` and
  `backgrounds.json`, carries the Root's blocks into the roster's `ancestries`, `cultures` and
  `callings` records, and fails on a line it cannot read; the converter still holds no grammar
  (ruling 120), and the web app, the docx and the Foundry build read the records as before. On the
  character the feature lines of ANY owned Talent are read at prepare (`system.features`: a `[SPEED
  +1]` into the Move, `[TRAIT]` into the header's chips, `[LANGUAGE]` and `[SENSES]` into derived
  lists), so a Talent that adds a trait or a language works without the wizard.
- **184. A Talent Maneuver is a row, granted by the Talent.** `[MANEUVER X]` names a row of
  `data/maneuvers.xlsx` (a new "Talent Maneuvers" sheet, Type `Talent Maneuver`, so never basic);
  the row's Cost and Automation are the Maneuver's. When the Talent lands (a drag onto the sheet,
  the wizard's pick, or the GM's ready pass for Talents that gained the rule through Sync content,
  which fires no createItem) the Maneuver is copied from the Actions pack onto the character as an
  owned action Item flagged `grantedBy` the Talent's id, listed on the Actions tab under "From your
  Talents", used from there (a Maneuver whose rules act on use pays its cost and runs them, as a
  Talent did in 0.15.0), its rules indexed on the character as any owned Item's, and deleted with
  the Talent. Steady the Line ❶↺ (`IMMUNE: expose; FOR: allies 0`), Oathbound ❶ (`MARK: enemies` and
  its two `IFT: MARKED` lines) and Quick Tongue ❶↺ (`REROLL: diplomacy; IF: RESULT(critical failure)`)
  are the first three rows, which also ends 0.15.0's missing-glyph problem: the cost is the row's.
  Rally ❶ and Battle Cry ⓿↺ follow when their Constellations are enabled.
- **185. `@Maneuver[Name]` in an Effect prints the Maneuver.** Mike: the Talent's box "should
  reproduce the contents of the Maneuver, so I don't have to manually reproduce the Maneuver's
  details". The pipeline step replaces the marker, wherever the Effect prints (the web app, the
  compendium docx, the Talent Item, the wizard's card), with the Maneuver's block: its name and
  cost, Trigger, Requirements and Effect from the row. A name that is no row fails the build.
- **186. A Trained Root is a directed point.** `[Acrobatics trained]`, FG's own form for a
  proficiency, stores a `grant` with `constellation`, and the wizard makes of it the slot the
  Background grants have always had (`scope: "constellation"`, one slug), which auto-buys the Root
  when the Constellation is unopened and offers a deeper Talent when it is open; `[Lore trained]`
  is a Lore slot the player names. The Talent's `grant` field gains `constellation`; a Skill point
  may buy a Lore, as the slot engine's own case intended. Mike's `grant: 1, Skill, Acrobatics` lines
  read the same way under the legacy branch.
- **187. Character Effects, with FG's three states.** The Overview tab's Effects panel lists every
  effect line the character carries (Talents, Maneuvers, custom), each with its As read summary and
  the switch On / Skip / Off; Skip lets one application pass and returns to On, Off silences the
  line. Custom effects are lines the owner or the GM type in the grammar on the sheet, parsed on
  write (errors shown, never refused) and indexed as a carrier of their own, with a duration: until
  removed, the next roll, or the end of the encounter. The combat tracker shows a badge with the
  count of a combatant's active effects and their summaries on hover.
- **188. Stubborn Footing and Close Ranks stay as they are.** Neither is a Maneuver: the one is
  automatic (no action, no decision), the other adjacency; Close Ranks draws no ring.

Checked by the self-test (103 checks: the new readers, every planned cell against its 0.13.0 twin,
the feature blocks, the refusals, the system's category keys as scopes), the content loop with the
new step (`rules: 63 rules on 33 cells (15 kinds in use), 0 legacy cells warned; chassis: facts from
13 roots; markers: 3 expanded`; `automation: 36 rules on 21 documents (15 kinds in use)`), the
grammar-document gate widened to every tag, component, condition and feature keyword, the smoke
test and the style check, and live in `starwrought-test` (Foundry 14, restarted for the manifest;
the GM tab): Sync content refreshing 57 owned copies and the GM's ready pass granting Oathbound to
Tess and Quick Tongue and Steady the Line to Wren, each on the Actions tab under From your Talents
with the row's cost (❶, ❶↺, ❶↺) and category; Tess's `system.features` reading Common and Serrovine
and the Human trait from Humanity's and the Serrovanian's cells; Oathbound used from the Actions
tab in an encounter paying ❶ (6 to 5) and marking the Bandit; Wren adjacent, the Expose widget's
`preventersFor` offering Steady the Line as a Reaction for Tess (and nothing at four feet); Wren's
Diplomacy pinned to a natural 1 against 15 drawing the "Quick Tongue ❶↺: reroll" button, which paid
❶ and threw again; the Weaponmaster Calling Talent's `grant` reading Skill, Athletics with the
choice (Weapon Group) and the free Talent from the cell; the Human chassis reading Vigor 8, Medium,
6, Human from the Root; the Acrobat Background's chassis grants from `[Acrobatics
trained][Athletics trained][Lore trained]` and the wizard auto-buying the three Roots; the
Weaponmaster step asking the Weapon Group and granting one Athletics point; the Effects panel at
"11 active", Serrovanian's line Off dropping its claim from the Diplomacy offers, a custom "Behind
the cart" `DEF: 1 situation, guard` on Tess moving Guard 15 to 16 and the tracker badge to 12,
cleared with the Combat's deletion (`registerEffectsHooks`). **Four defects found live and fixed
before the tag:** the client's `resolveRuleTarget` hands the system's category key ("skill"), which
the `grant` kind did not read, so the first Sync content's `_preUpdate` re-parse turned every
Trained Root into an Opening point (the kind reads both forms; the self-test holds it); the copies
refresh matched a copy by its exact name, so a Talent whose glyphs left its name (Steady the Line,
its cost now the Maneuver row's) kept a stale copy, as the Jack of All Trades rename had (the match
is glyph-blind now, `nameKey`); the Weaponmaster step offered its free Training twice, once from the
chassis `grants` and once from the Root's directed `grant` (one point: the Talent's duplicate of a
slot the step holds is skipped); and a second `STARWROUGHT.Chargen.trainedIn` key in `en.json` made
the Background slots read "Trained in undefined" (`trainedInFrom`). **Not done, said so:** Rally ❶
and Battle Cry ⓿↺ rows; durations in rounds on a custom effect; dice values on a modifier;
adversaries' rolls; a Skip on a `prevent` line is cleared by the asking (`preventersFor` writes the
mark); the `weapons.xlsx` Melee sheet's retired Choice column (Weapon Familiarity's "Weapon Group
or Technical Weapon"), warned and read, Mike's to move into a `[CHOICE ...]` block.

---

## 0.15.0 (2026-11-05): the Cultures, their Talents' automation, and difficult terrain on the map

Built from **Player's Handbook v4.21**, unchanged (`data/SYNC.json` untouched; v4.22 and v4.23 on
the shelf unsynced). Mike, 2026-11-05, after the 0.14.0 push, three points: the Bloodline card
should carry the Talent's Description as the Ancestry card carries the Human blurb; he restructured
`data/cultures.xlsx` as he had the ancestries and wrote a `Serrovane Lore` and a `Kestrel Reach
Lore` sheet, wanting the Cultures given the Ancestry's treatment in the compendium and the wizard;
and he rewrote the eight Culture Talents and asked for their Automation, asking how a roleplay-only
bonus ("+2 to notice hidden clauses") should be automated ("should we have some sort of 'apply'
button on the Maneuver that applies the bonus to the next roll, similar to FantasyGrounds PF2e
effect automation?"). His decisions by question: **both** a checkbox in the roll dialog and an arm
button on the Talent row; Iron Etiquette's Intimidation fully automated and its "other social
manipulations" by the roleplay path; and for Riverfoot's difficult terrain, "Let's build Difficult
terrain INTO the maps! using a region or some sort of method! so this can be automated. and players
can toggle layers to see what is difficult etc." Planned in `eager-wobbling-possum.md` (the plans
folder, the third plan in it). The grammar grew three operators, three kinds and two hook points,
one Talent at a time as ruling 119 says; `AUTOMATION_GRAMMAR.md` carries all of it. The rulings:

- **174. A claim is the player's decision, at the roll.** `CLAIM(<text>)` on a `bonus` line: the
  bonus is offered in the roll dialog as an unticked checkbox whose hint is the Talent, the bonus
  and the text ("Serrovanian: +1 Condition bonus toward someone who shares your Culture. Tick it if
  this roll is one."), on any roll that shows a dialog; ticked, it joins the roll and prints on the
  card by the Talent's name. The Talent's row on the Constellations tab carries a pin: armed, the
  claim comes to the next roll's dialog ticked and to the next Threshold read (which has no dialog)
  applied, and the pin goes out when either resolves (`flags.starwrought.rules.armed`;
  `module/rules/claims.mjs`). Nothing is applied unasked and nothing is remembered past that one
  roll. Serrovanian, Reacher, Contract Literate, Broker's Eye and Iron Etiquette's second line are
  claims; the sheet's Threshold tooltip lists them with every other rule the position-blind number
  leaves out.
- **175. The other party is read per pairing.** The rules now know who is on the other side of a
  roll (`other` on the roll context): the attacker a Defense roll answers and a Threshold read is
  made against, the roller whose check reads a Threshold, and, for a Strike, each defender as the
  pairing resolves, since the one blind die knows nobody. A rule about the defender (`MARKED`) is
  therefore read by the coordinator per pairing with `pairingOnly` and added to that pairing's total,
  listed on its card and kept in its flags (`pairingModifiers`) so a reroll adds it again; the die
  itself is unchanged. The Combat Prompt's previews pass the attacker too.
- **176. A mark names one creature.** The `mark` kind (`mark: [<Who>] [, <Until>]`, `enemies` or
  `all`, `encounter`): using the Talent names the player's one targeted token as the creature it
  marks (`flags.starwrought.rules.marks.<talent>`: the token, its name, the Combat), refused with a
  notice when nothing or the wrong relation is targeted, said on the Talent's card. The mark holds
  while that Combat is the viewed one; made outside an encounter, while none runs. Nothing clears
  it, as FIRST and ONCE marks are compared and never cleared. The **`use` hook point** is defined
  with it (triggered: the owner's client executes, the Item's use names the event, a refusal stops
  everything and a failed write is logged): `SwItem#use` on a Talent with a cost in its name, or
  with a rule of a kind that acts on use, pays the cost in an encounter, applies the kinds' writes
  and posts the card; the Talent row has the Use control for it. Oathbound's three lines are the
  mark and two `bonus ... MARKED` lines, Attacks and Defenses.
- **177. A reroll pays once, in an encounter.** The `reroll` kind (`reroll: <Target> [,
  IF(Outcome=<Degree>)]`, the Target a Constellation or `Checks`) puts a button on the matching
  check card of the owner's roll ("Quick Tongue: reroll"), drawn from the card's flags for the owner
  and the GM by the **`card` hook point**, defined with it (triggered: the presser's client
  executes, the message id names the event, a failed reroll leaves the first card standing). Pressed,
  it pays the Talent's cost through the owner's actions when a Combat runs and nothing outside one,
  throws the same die again with the first card's modifiers (every check card now carries them in
  its flags), marks the first card superseded and posts the new one naming the Talent and saying its
  Requirements are the table's. A roll against no Threshold has no degree and is never offered;
  Attack and Defense cards keep the 0.5.3 Reroll button. `IF(Outcome=...)` is read by this kind alone
  and refused by the rest by name.
- **178. Difficult terrain is a region behavior with a kind.** A `difficultTerrain` Region behavior
  (`system.json`, `module/data/region-behaviors/difficult-terrain.mjs`) carries a kind (`Mud`,
  `Shallow Water`, `Decking`, `Loose Stone`, `Rubble`, `Undergrowth`, `Snow`, `Ice`, `Sand`, `Other`;
  `SW.TERRAIN_KINDS` in `module/config/terrain.mjs`) and a cost multiplier (2 by default, the book's
  difficult terrain); Foundry charges the cost along every token's path, splits the ruler at the
  edge and slows the animation, and the movement tracker reads the cost as it always has. The
  system's terrain data (`SwTerrainData`, `CONFIG.Token.movement.TerrainData`) keeps the kinds
  crossed, so the ruler's label says "difficult: mud". A token whose actor ignores the kind (the
  `ignore` kind, `ignore: Terrain [, <Kind>, ...]`, no kind meaning all) gets no effect from the
  behavior at all and is never split, charged, slowed or labelled: the decision sits in the
  behavior's `_getTerrainEffects`, the one place Foundry hands it the token (Foundry's own
  `resolveTerrainEffects` never sees it). Overlapping difficulties multiply as core multiplies them.
  A hidden region carries no terrain for anyone (Foundry skips hidden regions), so a terrain region
  is never hidden to keep it secret; instead every client has its own overlay (`canvas/terrain.mjs`,
  a fill in the kind's colour with the kind and the cost named, drawn as the auras are) and a toggle
  in the token controls backed by the client setting `showTerrain`. Riverfoot's two lines are the
  `ignore` and `bonus: +1, Situation, Speed, ONCE(encounter)`.
- **179. A check against a target's Threshold reads it live.** A Maneuver whose check names a
  Defense (Demoralize against Guard), used with exactly one target, reads that target's Threshold
  through `defenseThresholdFor` with the check's Constellation as the Threat (`check` on the Threat
  context) and the roller as the other party, so `AGAINST(<Constellation>)` (the operator's new
  reading, beside the Threat words: only when the check read against this Defense rolls that
  Constellation) and `MARKED` apply; the number prints for a character target or a GM roller and is
  withheld for an adversary as the attack flow withholds it, the degree read all the same, and the
  read's FIRST/ONCE marks are written on the target when the client may. Through 0.14.0 the player
  typed the Threshold. Iron Etiquette's first line is `AGAINST(Intimidation)`; the Maneuvers that
  would read it (Demoralize, Feint, Talk Them Down) are rows Mike has not enabled yet, so it fires
  on a world Item until then.
- **180. A Culture's languages come from the index.** `roster.cultures` is generated from
  `data/cultures.xlsx` as `roster.ancestries` is from `ancestries.xlsx` (`{ name, enabled,
  attribute, languages, blurb, lore, traits, tree }`; the Lore sheet's Summary row the blurb), the
  `_Tree Index` carrying an optional `Languages` column (written this release: "Serrovine, Common",
  "Reachspeak, Common"); while a workbook has none the converter carries the languages from the
  previous roster row with a warning naming the column. The Culture chassis Item gets the blurb, the
  Lore rows, the languages, the traits and the root Talent's Effect as its Special Ability; the web
  app and the compendium docx print a per-Culture section as the ancestries have.
- **181. A Speed bonus moves the Move and nothing else.** `Speed` is a `bonus` scope word: feet
  added to a Move, read by the movement tracker and the ruler with `kind: "move"`; Step, Rush, Leap
  and Crawl stay on the Speed itself, since the book's word is "Move". A FIRST or ONCE on it is
  marked when a Move is charged, so a Step or a Rush first leaves Riverfoot's foot unspent. The
  move's card says where the extra foot came from.

Also in 0.15.0: the wizard's cards print the root Talent's **Description** in italics above its
Effect on every step that stands on a Root (Bloodline, Culture, Calling, Combat Training), and the
Culture step has the Lore panel the Ancestry step got in 0.13.0, from the `Serrovane Lore` and
`Kestrel Reach Lore` sheets; the Culture card's chips are its languages and Key Attribute, and a
root Description that is the blurb word for word (both Culture roots today) is not printed twice.
Every check card carries its modifiers in its flags. `system.json` declares the `RegionBehavior`
type. Checked by 24 new self-test checks (100 pass), the content loop (`automation: 23 rules on 17
documents (7 kinds in use)`), the smoke test and the style check, and live in `starwrought-test`
(Foundry 14 restarted; the GM tab): the Diplomacy dialog's claim unticked, ticked and armed, the pin
spent after the roll; Oathbound used with the Bandit targeted, the mark written and said, Tess's
Guard read 16 bare, 17 against Wren and 18 against the Bandit, and a Deliberate Strike through the
attack flow resolving with "Oathbound +1" on the pairing's card; a Demoralize world Item against
Tess reading her Guard at 17 (15 on the sheet, Wren's Torchbearer and Iron Etiquette) with the
Threshold tooltip naming both; Quick Tongue's button on a Diplomacy critical failure and the new
card superseding the first; a Mud region costing Tess 12 for 8 ft and Wren 8, the ruler's path
split for Tess alone, the overlay toggling off and on; Wren's first Move of 7 ft charged as one Move
with the mark written; the Culture chassis with twelve Lore rows; the wizard's Bloodline leads and
Culture step. **Not done:** the two Talents whose names carry no cost glyph (Oathbound, Quick
Tongue: the sheet's Talent column reads "Oathbound" and the ❶ is in the Effect) pay nothing when
used or rerolled, since the cost is read from the name; Torchbearer's Rally Aura cell waits for
Excel to release `data/ancestries.xlsx`; the player-tab paths (an adversary's Threshold withheld
from a player's Demoralize) were exercised in code only; and the token's landing after a charged
Move was not re-verified in the pane (Foundry's movement animation does not complete there).

---

## 0.14.0 (2026-11-05): the Rally Aura, Traits, and the Lore panel

Built from **Player's Handbook v4.21**, unchanged (`data/SYNC.json` untouched; v4.22 still on the
shelf unsynced). Mike, 2026-11-05, after the 0.13.0 push, with nine points on `data/ancestries.xlsx`
and the wizard: the `Requires` column deleted (Prerequisites is the requirement since ruling 166),
the `_Tree Index`'s `Flare Triggers`, `Meta note` and `Summary` deleted and a `Traits` column added
("we will need to find a good place on the Character Sheet for Traits"), Humanity's Effect
flattened to a +1 to Aid, Jack of Trades renamed **Jack of All Trades**, the Torchbearer Human
rewritten as the **Rally Aura** ("The first time each round an ally within 15 feet who can see you
defends against an Attack with the Fear trait, they gain a +1 Situation bonus to that Defense
check"; "the automation should make sure that it only applies to allies that can SEE the token"),
the Ancestry step's Lore panel to use the window's height, and the question what Steady the Line's
automation does when the Reaction is announced after the GM says "you are Exposed". Planned in
`eager-wobbling-possum.md` (the plans folder, the second plan in it). The rulings:

- **170. `SEEN` is line of sight, nothing finer.** A new flag operator for `bonus` and `prevent`:
  the rule applies only to a recipient who can see the owner. Sight is a straight line between the
  two tokens' centres meeting no sight-blocking wall (Foundry's sight polygon backend), the seer not
  Blinded, and the seen token not hidden nor its actor Hidden or Undetected (`canSeeToken` in
  `module/rules/scene.mjs`, handed to the kinds as `scene.sees`). Light, sight range and hearing
  are not read; the owner always sees themself; a scene with no sight test reads as unseen, so the
  operator is never assumed. The book's v4.15 "see or hear" clause is gone from Mike's text, and
  so is the grammar document's line that said sight was the table's.
- **171. `IF(Trait=<Trait>)` reads the attack, and an unknown trait is a warning.** `Trait` joins
  `Rank` as a reserved word in `IF`: the attack being answered carries that trait. The attack
  record (`maneuverFrom`, `AttackWorkflow.create`) now carries `traits` (the weapon Item's, the
  adversary attack Item's or the spell Talent's `system.traits`), `threatContext` hands them to the
  kinds, and the match is on the trait's first word, case blind (`Thrown 20 ft` carries Thrown).
  Only a Defense in the attack flow knows the attack, so a Defense rolled from the sheet for its own
  sake stays out. There is no closed list of traits: the build collects every trait a shipping
  weapon, action or Talent carries and **warns** on one nothing carries, since the rule reads and
  fires when the first such attack is authored. Today that is Fear: nothing in the data carries it.
  Tree sheets gain an optional `Traits` column, written as `system.traits` on the Talent, so a spell
  Talent can carry one. The Rally Aura's line is `bonus: +1, Situation, Defenses, FOR(allies, 15ft),
  SEEN, IF(Trait=Fear), FIRST(round)`, and it moves the ally's Defense roll against an adversary
  and the Threshold a player attacker rolls against alike, as 0.13.0's position rules did.
- **172. A `prevent` of `Expose` answered after the Zone pick closes the Zone.** Steady the Line's
  button sat in the Expose widget to be pressed before the Zone was picked; pressed after, it paid
  and said "It Exposes nothing" and the Exposed stood. Now the card remembers which Zone it Exposed
  on whom (`flags.starwrought.exposed`, written by the GM's client on the relay path or the card's
  author), its widget shows "Exposed in the Arms" in place of the select with the Reaction buttons
  still there, and the Reaction pressed then closes exactly that Zone (the body's owner locally,
  another player through the GM's client over the `expose:*` socket with the same live reading of
  the Talent's reach, and with no GM connected the Exposed stands, said in a notice) and the card
  says "The Arms Zone is closed again". A Zone Exposed by anything but that card is never touched.
- **173. A character's traits are its chassis's, read live.** The `_Tree Index`'s new `Traits`
  column ("Human") goes onto the Ancestry record, the Ancestry chassis Item (`system.traits`,
  carried by `content/chassis.json`), the web app's Ancestry card and the compendium docx's
  Ancestry table, and the character sheet's header gets a read-only **Traits** field beside the
  five chassis names: the chips of the Ancestry's, Bloodline's and Culture's traits, found by the
  names the sheet stores (`traitChips` in `helpers/actor-context.mjs`), never written on the
  character, so a change to the sheet reaches every character through Sync content and the GM
  edits the chassis, not the sheet.

Also: the ancestry blurb (the app card, the docx's italic line, the chassis description) is the
Lore sheet's Summary row (Mike: the deleted column "was a copy of Summary row in the Ancestry's
Lore tab. So just use that instead"); the Ancestry step's Lore panel fills the height the window
leaves below the cards and scrolls inside itself (`chargen.css`; it stopped at 260px with the rest
of the window empty); Humanity's cell is one line, as its Effect is; the grammar document names
`SEEN`, `IF(Trait=...)`, the Traits column and the Expose undo, with a 0.14.0 history line; the
self-test has 93 checks. **Not done:** Torchbearer's new cell could not be written while Excel
held `data/ancestries.xlsx` open (the line is in `AUTOMATION_GRAMMAR.md`, section 5, for Mike to
paste, or for the next run once the file is closed); the Jack of All Trades rename gives the
Talent a new document id, so a character who owned "Jack of Trades" keeps that copy beside the
new one after Sync content (the test world's Tess).

## 0.13.0 (2026-11-05): the level-1 Human, whole; the operator grammar

Built from **Player's Handbook v4.21**, unchanged (`data/SYNC.json` untouched; no handbook moved;
a v4.22 Mike is editing sits on the shelf unsynced, so the full pipeline reports drift and the
content loop warns). Mike, 2026-11-05, after the 0.12.0 push: his renamed columns in
`data/ancestries.xlsx` (`Feeds` to `Primary Attribute` on the index, `Attribute` on the Human sheet,
"no Attribute cell should ever be blank"; the `Requires` column emptied, "the Prerequisites column
is the one that should have been used in the first place"; `Grants` and `Aura` removed; every Human
Talent enabled), the rewritten `Human Lore` sheet to show in Character Creation and on the
Ancestry's compendium window, Languages off an Ancestry, the question whether a check's bonus moves
its Threshold, and the list of automations a level-1 Human needs. His decisions by question: **one
comprehensive, intuitive grammar**, shown as a plan first and then as a human-readable document
(`AUTOMATION_GRAMMAR.md`, the first commit, "make sure to update it with any automation code
changes"); **logical operands and comma shortcuts, no prose connectives** ("IF(Origin=Trained)",
"Bonus: +1, Condition, Aid"); **prevent and protect one kind**, the recipient `self` by default;
**Talent Point grants move into Automation**; **one release**, a commit per kind. Planned in
`eager-wobbling-possum.md` (the plans folder) and built in nine commits. The rulings:

- **164. The operator grammar.** A rule is `<kind>: <arg>, <arg>, ... [, <OPERATOR>(...)]`: the
  kind's positional arguments, comma-separated, then any operators in capitals with their contents
  in parentheses, the same operator meaning the same thing in every kind and refused by name where
  a kind has no use for it. `IF(<Constellation>=<Rank>)` (also `>=` and `<=`; `Origin` the pooled
  rank; `IF(Rank=Untrained)` the roll's own rank, Handling included), `FOR(<Who>[, <N>ft])`,
  `WHILE(<Who><op><N>[, <N>ft])`, `AGAINST(<Threat>)` (a Threat word, or `Melee` / `Ranged` for a
  Blow by its reach), `FIRST(round)`, `ONCE(encounter)`, `DIFFERENT`, `VISIBLE`
  (`module/rules/operators.mjs`, pure, read once for every kind). Four kinds: `bonus` rewritten to
  it (`bonus: <±N>, <Type>, <Target>`; the Target a Constellation, a Maneuver, or `Defenses`,
  `Checks`, `Attacks`, `Initiative`; the 0.10.0 prose form refused with the new shape printed, and
  a 0.10.0 rule stored on an owned copy still read), `grant: <N>, <Scope> [, DIFFERENT]` (the
  Grants column's successor; `toGrantField` is the wizard's `{ n, mode, scope }`), `aura: <N>ft,
  <Who> [, VISIBLE]` (the Aura column's successor; `toAuraField` is `system.aura`), `prevent:
  <Effect>` (below). `AUTOMATION_GRAMMAR.md` is the reference, kept current in the same commit as
  any change to a kind, an operator or a vocabulary, and `build_all.mjs` fails when a registered
  kind has no section there or an operator is not in its table. The level-1 Human's nine Talents are
  written in it in `data/ancestries.xlsx` (13 rules on 9 documents): Humanity's four lines against
  the Origin, Driven, Quick Study and Versatile Human's grants, Stubborn Footing, Close Ranks, Jack
  of Trades, Torchbearer Human's ring and its first-Defense bonus, Steady the Line.
- **165. `prevent`, the first triggered kind.** A Condition by name, or `Expose`, does not land:
  on the owner by default, on others within range with `FOR`. A carrier without ↺ acts by itself:
  `SwActor#setCondition` asks the `prevent` hook point before a Condition goes on (never off, never a
  Zone's Exposed mirror), skips the write, posts one card naming the Talent ("Stubborn Footing: Tess
  is not Prone") and writes the FIRST/ONCE mark, and the token palette's path asks the same in
  `preCreateActiveEffect`; the client that would have written the Condition is the one that acts,
  the write names the event, and a rule that cannot be read lets the Condition land. A carrier with
  ↺ is offered as that Reaction where the effect would land: the Expose widget on the Exchange card
  lists every Reaction Talent on the scene that reaches the body a Stop would Expose ("Steady the
  Line ❶↺ (Wren)"), its owner presses it, pays the Talent's cost, the card is flagged `prevented`,
  the widget goes and the card says "It Exposes nothing"; a Zone already chosen is not undone, the
  Reaction being answered before the Zone is picked. Outside an encounter a `FIRST(round)` or
  `ONCE(encounter)` applies every time, and the card says so.
- **166. Prerequisites is the requirement when Requires is empty.** A talent sheet with no
  `Requires` column, or an empty one, reads `Prerequisites` as the requirement: each comma- or
  "or"-separated piece that names a Talent of the same sheet becomes `requires`, and the rest stays
  prose that still prints, so "Expert in Melee" on another sheet is untouched. The Human sheet's
  seven dependent Talents require Humanity, Versatile Human or Torchbearer Human through it.
- **167. The sheet's Threshold is position-blind; the roll and the attack flow read the map.** A
  rule that needs the map (`FOR` reaching others, `WHILE`), the Threat (`AGAINST`) or the round
  (`FIRST`, `ONCE`) cannot be read by the character's Defense pass, which has no token and answers
  no Threat; `prepareDefenses` asks for the static rules alone (`staticOnly`) and the Defense roll,
  the Combat Prompt's preview and the coordinator's reveal and resolution ask for the rest
  (`momentOnly`, with the scene, the Threat from the attack's record and the encounter), so Close
  Ranks and Torchbearer land on the card and the preview and nothing is counted twice; the field's
  tooltip says what it leaves out. The marks a `FIRST` or `ONCE` leaves on the recipient
  (`flags.starwrought.rules.round` / `.encounter`, keyed by Talent and line) are written by the
  client that resolved the roll (the roller's own in `SwCheck.roll`, the coordinator's for a
  Threshold read), never by a preview; at a table with no GM an adversary's mark may not be written.
  Another token's rule that reaches this actor is labelled with the owner's name ("Torchbearer Human
  (Tess)"). Allies and enemies are by token disposition, as Support counts them (never a party
  token, a hidden token or a Dying, unconscious or dead body); ranges are edge to edge in feet.
- **168. The `Grants` and `Aura` columns are retired.** An `aura:` line and a `grant:` line in
  Automation are the authoring; a sheet that still has an `Aura` column keeps working, a row with
  both is a converter error, a filled `Grants` cell is read this release with a warning and must
  agree with the line or the build fails. `Primary Attribute` reads as the index's tree-level
  attribute and `Attribute` as the talent-level one, a blank cell on a sheet headed `Attribute` an
  error, a sheet still headed `Feeds` keeping the inherit rule; an unknown header on any sheet is
  warned about by name, so a renamed column is never silently dropped again (the renamed index
  column read as `""` for a build).
- **169. The Lore sheet.** A `<Tree> Lore` sheet beside a tree's sheet (`label | text` rows, no
  header, the author's order) is read as `lore` on the tree and on the Ancestry's chassis record,
  written as `system.lore` on the chassis Item, shown on the Ancestry's Description tab under the
  Description and, in Character Creation, under the card grid for the highlighted card (hover or
  focus; the chosen card otherwise; no re-render). An Ancestry shows no Special Ability panel (its
  effects are its Talents'); Languages show only on a Culture (Mike: "Ancestry doesn't grant a
  language"). The web app and the compendium docx are unchanged.

**The Threshold question** (Mike's item 7): the system has always applied a check's bonuses to its
Threshold (a Defense's is 10 + the same stack its roll uses; every Skill Threshold shown is 10 + the
check's modifier), and the book says so once, in Checks and Thresholds ("including any bonuses and
penalties that apply"). Its Key Terms entry does not repeat the clause, so one sentence is proposed
there as a tracked change in `Starwrought_Players_Handbook_v4.21_thresholds_proposal.docx`
(`assets/phb_propose.py`, `PROPOSALS["thresholds"]`), Mike's to accept; FEATURES.md says the same.

**Also**: the five caster Callings (Spellshaper, Blood Mage, Necromancer, Summoner, Spellblade) left
the pack sources with this release because `data/callings.xlsx` as Mike saved it has their
`Enabled?` cells blank; setting the rows to Yes restores them under the same ids.

**Not done, recorded in CLAUDE.md:** a `prevent` of a Condition on an ally as a Reaction (no Talent
asks for it); Torchbearer's "while they can see or hear you" (no operator reads sight); an
adversary's rolls (flat, as before); the web app and the compendium docx printing the Lore or the
cell.

Checked by the self-test (90 checks: the operator reader, every kind's forms, refusals and summary,
the hooks on fake actors and a fake scene), the converter (zero errors on the renamed workbook), the
content loop, and live (below).

---

## 0.12.0 (2026-11-05): no Defense is ever chosen by the system

Built from **Player's Handbook v4.21**, unchanged (`data/SYNC.json` untouched; no handbook moved).
Mike, 2026-11-05, on the sheet's Standing stance chips: "do we still need this ... since every
Exchange asks what Defense they want to use?" and then "no applying a default, ever: The Attack
Flow should not be an option to turn off... it is critical to the functioning of the system."
Planned first (`eager-wobbling-possum.md` in the plans folder) and built in six steps, one commit
each. The rulings, continuing the v4.21 sync report's numbering:

- **159. No Defense is ever chosen by the system.** "The defender chooses one of the two Defenses
  that answer it" is a choice made per attack in the Combat Prompt, by the defender's controller
  or, explicitly and per defender, by the GM. The standing stance (`system.stance`, the header's
  two chips, the Token HUD's stance button, the whispered stance card, `helpers/stance.mjs`,
  `SwActor#setStance` and `answeringDefense`, `SwCheck.#readDefender`, `SW.LEGACY_STANCES`) is
  gone; the prompt opens with **no Defense selected and Commit disabled** until one is picked, and
  the answers it allows appear once it is; the coordinator's silent `{ defense: "evade" }`
  fallbacks at the reveal, the resolution and the roll are errors now; `rollAttack`'s forced
  `defense` option went with them. The 0.12.0 world migration deletes the field from every actor
  (`Migration.stanceRemoved`), and the model drops it on read.
- **160. The attack flow is not optional.** The `attackFlow` world setting (0.5.0) and its
  roll-at-once path are gone; a stored value is ignored. Every attack at a target declares; with
  no target there is no defender, and a Strike or a Cast rolls against the Threshold typed in the
  dialog.
- **161. A Reaction Strike declares and is answered by a basic Defense alone.** Intercept (a
  character's with the weapon that reached, an adversary's with its longest attack row, both from
  the Intercept card) and the Riposte declare into the flow with `reaction` on the record and
  `basicOnly` on its profile: the prompt offers the two Defenses and no Reaction or Posture (a
  Reaction never triggers a Reaction), the coordinator refuses any answer under it, Intercept's
  ❶↺ is paid at the declaration and returned if the Blow is cancelled before the die, the Riposte
  is free, and a Reaction Blow is never counted by "one Blow at a time" in either direction. The
  adversary's Intercept answer card (the mover's Defense roll outside the flow) and the dead
  Counter button on the check card are gone; an adversary is offered no Riposte, having no weapon
  Item to strike back with.
- **162. With no GM connected an adversary's Defense waits for one** (Mike's choice over the
  attacker answering for the foe). Nothing auto-commits: the Blow stays at "Waiting for defenses"
  with the card naming who waits for a GM, and the coordinator re-sends the prompt when one
  connects. The GM's "Answer with standing stances" control is replaced by **explicit rows for
  absent players**: the GM's prompt lists every uncommitted player character whose player has not
  answered, last, under an "Absent players" heading, with the same controls and the Threshold
  shown (`gmDefendAbsent` in `outstandingFor`); a later commit from the player is refused as
  stale, as before.
- **163. A Cast declares, and the prompt offers the Threat's two Defenses.** A spell Talent's
  Cast with targets declares with the Talent, the Cast kind, the Threat, the Delivery and the two
  permitted Defenses on the record (`maneuver.source: "spell"`, `maneuver.spell`,
  `maneuver.defenses`); the prompt offers those two (Evade / Endure for a Blast, with a line naming
  the Threat) and the Reactions and Postures legal on each (ruling 132; the melee-only ones never);
  the caster's one die is read against every target's Threshold (ruling 155); `SwCheck.resolveAgainst`
  takes a spell source (`source`, `talent`, `cast`, `outcomes`) and resolves with no Strike, the
  spell's three Cast texts as the outcome rows, its subtitle and its damage buttons, and `rerollCard`
  keeps a spell card a spell card; a Focused or Committed Cast in an encounter Prepares with every
  target remembered (`preparing.targetUuids`) and declares against them all when Finished; a Cast
  with no target rolls against a typed Threshold. An adversary still casts nothing (`Cast.npc`).
  0.11.0's higher-Threshold reading, the last Defense the system chose, is gone.

**The coordinator split** promised in CLAUDE.md at the first non-Blow Threat: `attack-socket.mjs`
(the transport: delivery to one user with `recipients`, the reply's correlation, the timeout, the
dispatch of an incoming message with the server's sender stamp; it reads none of the revision,
ownership or election, which stay in the coordinator; the damage, reroll and party relays stay on
their own emits for now, `reroll:*` the first candidate) and `attack-source.mjs` (what the attack
is: `resolveSource` reads a weapon, an attack row or a spell Talent off the attacker's own Items,
so the Threat, the Defenses and the cost are never the declaring client's to say; `maneuverFrom`,
`costOf` for the refund, `attackThreshold`, `meleeAnswers`, `describe` for the card and the
prompt, `castOutcomes`, `resolveArgs` for the resolver, `rollBlind` for the roller's die), with
`attack-coordinator.mjs` keeping how the table agrees. `AttackWorkflow` gains `profileFor`
(the permitted Defenses, basic-only, melee, whether Position applies), `waitingForGm`, the
`gmDefendAbsent` outstanding kind and the record's `source`, `reaction`, `basicOnly`, `threat`,
`defenses` and `spell`, a pre-0.12.0 card reading as the Blow it was; `legalAnswers` and
`isLegalAnswer` take `{ permitted, basicOnly, melee }` (the melee refusal moved in from the
coordinator, so the prompt, the check and the coordinator share one reading); `defenseThresholdFor`
takes `permitted`, so an unavailable Defense falls to the other the Threat allows.

**Checked** by `node assets/test_rules.mjs` (74 checks: ten new over the pure parts, the record's
defaults for a Blow, a spell and a Reaction Strike, `profileFor` on an old record, the GM's absent
rows, `waitingForGm`, `isLegalAnswer` refusing a Defense outside the pair, an answer under
`basicOnly` and a melee Reaction against an arrow), `node assets/build_all.mjs --content`, and
live in the test world (the 0.12.0 changelog's live list is in `CLAUDE.md`'s cleared entry).

**Not done.** Cover the Angle and the size clauses stay the table's; an adversary casts nothing;
a spell's range prints no note; sleeping in armor is unapplied (section 9 of `FEATURES.md`).

---

## 0.11.0 (2026-11-04): Player's Handbook v4.21

Built from **Player's Handbook v4.21** (`Starwrought_Players_Handbook_v4.21.docx`, Mike's
`StarWrought_v4.21_Reorganized_Redline.docx` under `assets/phb_format.py`'s formatting pass, the
visible text unchanged by a character; the cover and footers already read v4.21). The repository
was synced to v4.15; v4.16, v4.17 and the v4.20 draft came and went on the shelf unsynced, and v4.21
reorganises the book into eight chapters and moves the rules below. By the handbook rule every
consumer moved with it (`data/*.xlsx` and the new `data/magic.xlsx`, `assets/roster.json`, the
converter and the builders, the web app, this system, `FEATURES.md`, this file, both READMEs,
`CLAUDE.md`), then `data/SYNC.json` was stamped. The rulings are in `v4.21-sync-report.md` in the
project root (125 to 158, continuing the v4.14 report's numbering), with the handbook's own defects
for Mike and the reviewer's five margin comments answered as the system behaves. Two redlines wait
for Mike's acceptance: `Starwrought_Players_Handbook_v4.21_callings-vigor_proposal.docx` (the
Chapter 3 Calling table's Vigor column brought to the five casters' root texts, Mike's decision) and
`Starwrought_Players_Handbook_v4.21_consistency_proposal.docx` (the typos and the two Reaction card
titles a machine can fix). Planned first (`eager-wobbling-possum.md` in the plans folder; Mike,
2026-11-04: "going forward, let's plan before making changes"), then built in the order the plan
set: data, then the engine's stacking, the constants, the Constellation groups and the Origin, the
Strike Attribute, the Reactions as Talents, the damage pipeline, the spells. A minor bump: the
stored data changes shape in four small ways and the world migration writes them once.

### What the book moved, and what the system does about it

- **Stacking** (Chapter 4, Bonuses and Penalties: "Independent bonuses and penalties stack,
  regardless of type. Count each underlying circumstance only once"). `SW.resolveModifiers`
  (`module/config/modifiers.mjs`) is a sum now, with an optional `source` on a modifier naming the
  circumstance: entries that share one collapse to the strongest bonus and the strongest penalty
  among them, and `suppressed` carries what was set aside. The three types stay on every modifier
  as the book's labels for where the number comes from. Two sources are tagged: `off-guard` on the
  Off-Guard condition and the first Torso Wound (Off-Guard made lasting, so a Wounded fighter who is
  also Off-Guard is −2, not −4), and `rule:<item>:<target>` on the `bonus` kind's applied
  modifiers, so one Talent's rank lines on one target give the higher while two Talents' bonuses
  add. Frightened and Fatigued add; a Parry weapon and a raised shield both add to Guard (ruling
  125); two Scouts give +2 Initiative (ruling 126). Through 0.10.1 the highest bonus and the worst
  penalty of each type were taken. The self-test checks the contract (four new checks).
- **Constellation groups and the Origin** (Chapter 3, Constellations and shared ranks). A tree with
  a Parent is a **group** (a Combat Style within Melee or Ranged, a magical specialty within its
  discipline): `prepareConstellations` (`module/data/character/constellations.mjs`) gives it no
  rank of its own but its parent's rank, bonus and pool in a second pass (`rankFrom`), the sheet's
  row wears the parent's badge dimmed with a hint, and an unopened group shows the parent's rank
  too. Root first stands (ruling 127): a group's points count toward the parent once the parent's
  Root is owned, and the creation wizard refuses a group Talent before it
  (`STARWROUGHT.Chargen.whyNeedsParentRoot`), measuring the tier gate against the parent's pool.
  `SW.ORIGIN_SLUG` (`origin`) is a virtual Constellation: the model derives `system.origin` from
  the Ancestry, Culture and Bloodline skies and `proficiency("origin")` answers from it, so the
  `bonus` kind's `if Origin is Expert` reads the shared rank; the resolvers (the build's and
  `resolveRuleTarget`) answer "Origin" as a Constellation and say whether a name is a group, and the
  kind refuses `if <group> is <Rank>` naming the parent to test instead. The registry carries
  `group` and `parent` (`SwConstellationData` has a `group` field; `isGroupSlug` in the config).
  The Magic category (`magic`) is between the Combat Styles and the Skills.
- **The creation wizard** (Chapter 3, Creating Your Character: thirteen points; "If this is your
  first Calling, you also gain N Vigor and Training in Melee or Ranged", or in one of the five
  disciplines for a caster). The combat training is the first Calling's grant: the **Combat
  Training** step follows the Calling and offers what the chosen Calling's root names
  (`trainingChoicesOf` reads the root's Effect: Melee or Ranged for the five martial Callings, the
  five disciplines for the five casters; the martial pair when nothing readable). The floor stays
  14: the book's thirteen plus the Skill Training every Calling's root text still grants, which
  Chapter 3's count leaves out (the report names it for Mike).
- **The Strike Attribute** (Chapter 4, The Attack: "Melee: Might, or Agility if the weapon has the
  Finesse trait. Ranged: Agility, or Might if the weapon has the Thrown trait"; "A Strike made as
  part of another Maneuver ... If that Maneuver's Key Attribute has a higher bonus than the Strike's
  normal Attribute, you may use it instead"). `attackAttribute` on the weapon is Might, or Agility
  for Finesse or a ranged weapon; `strikeAttributeFor(weapon, { thrown, maneuver })` reads a throw
  as Might (a Finesse dagger thrown is Might, the book's words taken literally; ruling 129) and
  lends a Maneuver's Key Attribute when higher. The roll dialog offers **As part of a Maneuver**: the
  owned Talents and Maneuvers whose Key Attribute beats the weapon's (`maneuverChoicesFor`), none by
  default, the Requirements the table's; the chosen one rebuilds the base terms and the card says
  "via <Maneuver>". The Combat Style substitution of v4.14 and the weapon's `style` field are gone
  (`migrateData` drops the field; a Style is a group with no Attribute of its own to lend), and so
  is the Composite trait (read as nothing now).
- **Reactions are Talents** (Chapter 4, Answering an Attack; the Defense Constellations). The
  table of the ones the system implements is `SW.REACTIONS`, keyed by the slug of the Talent's
  plain name: Give Ground ⓿↺ (Evade Training's own text) and Set Your Feet ⓿↺ (Guard Training's),
  Sidestep ❶↺ (Evade +2, a Step on a Stop), Slip the Line ❶↺ (Evade +2 against melee, a Move to a
  space adjacent to the attacker on a Stop), Drop Flat ⓿↺ (Evade +4, you drop Prone, no Zone
  Exposed), Parry ❶↺ (Guard +2 against melee, a rigid implement, Control on a Stop), Riposte (the
  Quick Strike back instead of Control, when owned), Kneel Behind the Shield ⓿↺ (Guard +4 with the
  shield Raised, the Arms Exposed, rooted), Deflecting Palms ❶↺ (Guard +2 against melee, a hand
  free; the damage reduction is the table's), Cover the Angle ❶↺ (an ally's Blow against your Guard;
  the table's: the prompt offers no answer for another's Blow yet), Intercept ❶↺ (Melee Training's).
  Void and Counter are gone from the book and the system. A character owns a Reaction by owning the
  Talent of that name, or the Training root that grants it (`ownedReactions` in
  `module/helpers/answers.mjs`; `system.reactions.owned` on the actor, the flat booleans by key
  beside it); an adversary owns them all, the GM's to declare. `legalAnswers` offers the owned
  rows on the Defense being rolled (a Reaction of kind "reaction", a Posture of kind "posture"; a
  ⓿↺ Talent in Evade or Guard the table does not know is still a Posture by the general rule, +2
  and a Zone), a Posture's bonus is the table's (`postureBonus`: Drop Flat and Kneel +4), a Zone is
  asked only of a Posture that Exposes one of the defender's choice (`postureNeedsZone`; Kneel
  names its Arms, Drop Flat none), and the reveal applies the drawback (Prone) where it applied the
  Zone. A melee-only Reaction is refused against an arrow (`STARWROUGHT.Prompt.meleeOnly`); the
  card's Stop offers follow the row (`onStop`: step, adjacent with its own card line, control, and
  the Riposte when owned). The standing stance is Evade or Guard alone (`helpers/stance.mjs`,
  `SW.LEGACY_STANCES`: a stance stored as void, parry or counter reads as the Defense it stood on,
  and the migration writes it). One answer per attack (ruling 133).
- **Damage** (Chapter 4, Damage Resolution; Weapon Damage Dice; Damage Delivery). **Weapon dice
  are the rank's**: one at Trained, two at Expert, three at Master, four at Legendary, in the Melee
  or Ranged rank the Strike rolled (Handling's lowered rank included, carried on the card as
  `rank`), a Quick Strike and a Graze one; the level table (two at 4th ... five at 16th) and the
  specialization damage are gone ("do not add them a second time as weapon specialization"; ruling
  153). `SW.weaponDice(rank)`, `system.melee.dice` and `system.ranged.dice`, the Overview's weapon
  dice field reads "1 / 1". **The order**: Immunity, the total, Resistance (a sum since v4.21),
  Weakness (a sum, only if damage remains), the Zone's Protection once for a Zoned Attack (never
  below 1; never for a Pervasive one), the critical doubling, the Deadly die, Temporary Vigor,
  Vigor; through 0.10.1 Weakness came before Resistance and the doubling before Protection.
  `SwDamage.apply` takes `delivery` ("zoned" | "pervasive"), the damage card carries it, and
  Persistent Damage now goes through the pipeline Pervasive (`onPersistentRoll`), where through
  0.10.1 the card named the amount and left the applying to the sheet. The material-weakness step
  and the matched harness's Torso +1 are gone with their tables (ruling 149); `SW.ARMOR_TYPES`
  replaces `MATERIALS` (padded, leather, mail, lamellar, brigandine, splint, plate; `scale` reads
  as lamellar, ruling 141) and the adversary Zone's `material` field is dropped. `force` and
  `psychic` join the damage types (ruling 134). A Quick Strike's Miss costs nothing
  (`STRIKE_KINDS.quick.exposeOnMiss` false; Table 9).
- **Spells, first cut** (Chapter 6, the Magical Constellations; Spellwork: "Cast ❷ to ❹"). The
  magic sheets carry structured spell columns (Threat, Delivery, Range, Die, Damage, Targets,
  Quick, Focused, Committed, Defenses; `data/README.txt`), the converter validates them, and the
  build writes them onto the Talent as `system.spell` (`SwTalentData`; `isSpell`, `spellDefenses`,
  `spellDelivery`, `spellType` derived). A spell Talent's row on the Constellations tab and its
  Item sheet carry the **Cast ❷ ❸ ❹** (`SW.CAST_KINDS`: Quick, Focused, Committed; `SwItem#use` on
  a spell casts it). `SwActor#castSpell` (`module/documents/actor/cast.mjs`) rolls the discipline's
  Proficiency (the Talent's Constellation, or its parent when it is a specialty's) with the
  discipline's Key Attribute as an attack with `source: "spell"` and no Strike, against the higher
  of the two Defenses the Threat permits on the target (the defender's choice read as the choice a
  defender makes, named on the card), pays the actions (a Focused or Committed Cast in an encounter
  is Prepared under the three-action rule, `prepare({ kind: "cast" })`, and resolves at the next
  Opportunity), and prints the three Cast texts as the card's outcome rows. The card's damage
  buttons roll `SwDamage.rollSpell`: the discipline's rank in dice (`SW.spellDice`: one at Trained
  to four at Legendary; one for a Quick Cast; a Quick Cast's Graze deals nothing), the spell's die
  and first type, no Might and no sheet damage bonus (ruling 136), delivered as the spell says; a
  Quick Cast may Critically Hit (ruling 135). Position and Bind offers stay away from a spell. The
  Cast rolls at once, outside the attack flow's declare, commit and reveal: the coordinator still
  declares weapon Blows and adversary attack rows only, and the first non-Blow Threat in the flow
  (the split `CLAUDE.md` names) is not in this release (section 9 of `FEATURES.md`). Areas, pushes,
  conditions on a Hit, summons, Temporary Vigor pools and healing are the Talent's text.
- **The constants.** Support to a maximum of +4 (`SUPPORT_MAX`). Rush ❷ for three times Speed
  (`RUSH_MULTIPLIER` 3, `RUSH_COST` 2; `classifyMove` makes a straight line longer than two Moves a
  Rush), Off-Guard until the next Opportunity in the card's words. Leap ❶ ❷ ❸ at half, one and one
  and a half times Speed less Strain (`LEAP_STEPS`; `system.leap` is the three numbers, the
  Overview prints them). Crawl ❶ half Speed, the Speed the final Legs Wound took (`CRAWL_DIVISOR`;
  ruling 138). Sizes penalise only (Tiny −2 and Small −1 Guard; Large −1, Huge and Gargantuan −2
  Evade; ruling 139). Wind with no exemption (ruling 150 supersedes 74): everyone carrying Load
  Strain rolls at the end of every round, a failure Fatigued +1 and a critical failure +2
  (`WIND_FAIL_RISE`, `WIND_CRIT_FAIL_RISE`); `system.wind.exempt` is always false. Fatigued N on all
  four Defenses. Load Strain a Condition penalty on Stealth, Acrobatics, and the offered Climb or
  Swim (`STRAIN_CHECKS`, `STRAIN_TYPE`). The Attribute Bonus has no +5 cap (`ATTRIBUTE_MAX`
  Infinity; ruling 158: v4.21's Key Terms names none).
- **Armor** (Chapter 5, the armor table and its traits). **Visored** replaces the helm penalties
  by name: the armor Item stores `lowered`, derives `visored`, `visorPenalty` (−1 Gear to Awareness
  and Initiative while lowered) and `effectiveProtection` (one less while raised); the Equipment
  tab's control and `SwItem#toggleVisor` flip it for an action and say so, and the two Maneuvers
  Lower the Visor and Raise the Visor run the same method once Mike authors their rows
  (`documents/maneuvers.mjs`). **Fitted** replaces the matched harness: the Item stores `adjusted`
  (the player's tick on the Item sheet or the Equipment tab), and three adjusted Fitted pieces worn
  are the Fitted Harness that takes 1 off Load Strain (`FITTED_ZONES`, `FITTED_RELIEF`). Clatter
  counts mail, lamellar, brigandine, splint and plate, a Muffled piece never (ruling 142). The
  armor sheet's Material select is the Type.
- **Vigor and rest** (Chapter 4, Vigor). The Endure Bonus to Vigor is gone (ruling 151, Mike's):
  Vigor is 10 + Opening Vigor + Ancestry Vigor × level. **A night's rest restores all of it**;
  **ten minutes' rest** (`SwActor#restTenMinutes`, the Overview's second rest button and the
  Fatigued card's "Ten minutes' rest") restores level × Presence when Presence is positive (ruling
  144) and ends Fatigued, one card. The five casters' Opening Vigor is their root texts' (6 / 8 / 6
  / 6 / 8; ruling 152, Mike's), in the roster and the chassis pack.
- **Comets** (Chapter 7). The Deferred Talent Point is the **Comet** (ruling 145): `system.comets`
  (migrated from `deferred`), the badge and its Spent control on the sheet and the party roster
  (`spendComet`), the Flare card's reminder, and the Milestone award counting one at the fourth
  Milestone ("You also gain a Comet") as well as one for a Milestone point no Flare can take.

### The pipeline and the data

- `data/magic.xlsx`, new: the five disciplines and their ten specialties (Category `Magic`, the
  specialties' `Parent` naming their discipline), every Talent from the book, the spell columns
  filled where the book gives a spell. `data/callings.xlsx`: the five roots renamed "<Calling>
  Calling", the first-Calling clause, the five caster sheets. `data/defenses.xlsx`: the Reaction
  Talents (Sidestep, Slip the Line ❶↺, Drop Flat, Parry, Riposte, Kneel, Deflecting Palms, Cover
  the Angle), the Training roots granting one Posture each, Endure Training without the Vigor
  clause. `data/equipment.xlsx`: the Armor sheet is the book's 27 pieces with `Type` and
  `Description`. `data/ancestries.xlsx`: the Human sheet gained its `Automation` column and
  Humanity's four lines, written against `Origin` (the 0.10.0 item closed:
  `automation: 4 rules on 1 document`). The converter: Category `Magic`, `group: true` on a tree
  with a Parent, the spell columns validated into `node.spell`, Armor `Type` and `Description`,
  `---` as blank. The builders: `spellOf` onto the Talent, `group` on the Constellation and the
  index, the Origin in the rule resolver, the new journal pages (Damage Delivery, Spellwork, Weapon
  Size), the compendium docx's new sections. The web app, by the fork that did its pass: groups,
  the Magic category and the spell block, the Calling's combat training in the wizard, the derive
  pass to v4.21 (the fitted harness, the visor, dice by rank, Rush ❷, the Leap tiers, the rests),
  the Reactions from the roster's `postures` block, the Comet conversion, the migration of old
  Calling roots and armor names, every prose section; smoke test SMOKE CLEAN.
- **The world migration** (0.11.0 step of `migrateWorld`): a stance stored as a Reaction to its
  Defense, `deferred` to `comets`, Scale armor to Lamellar, a weapon's `style` and an adversary
  Zone's `material` dropped; counted and said once (`STARWROUGHT.Migration.v421`). The data models'
  `migrateData` read every one of these across on load already, so a world that opened once under
  0.11.0 before the step was present behaves the same.
- **Checked live** in the test world: Frightened 1 + Fatigued 1 = −2 on Evade and Awareness alike;
  Off-Guard + Torso Wound = −2 once; Shield Fighting, Armored Fighting and Great Weapon Fighting
  wearing Melee's rank; `proficiency("origin")` Trained and Humanity +1 Condition on Hrolda's Aid
  from the refreshed copy, offered unticked on a plain Diplomacy; a Battleaxe thrown reading Might;
  Give Ground and Set Your Feet owned from the roots, Parry, Riposte and Drop Flat owned from
  Talents of those names, Drop Flat folding +4 with no Zone, an unowned Sidestep falling back with
  the note; `migrateData` turning `{stance: "void", deferred: 2}` into `{stance: "evade", comets:
  2}`, Scale into Lamellar, dropping `style`; 15 feet at Speed 6 a Rush ❷ and 18 feet (past the
  Strain-shortened 16) three Moves; the Seamfinder taking 8 slashing on Resistance 2 and Protection
  2 as a Critical Hit for 8 (8 − 2 − 2, doubled), 6 Pervasive with no Protection line, and 11 fire
  through its Weakness 5; a night's rest filling test 1's Vigor and ten minutes' rest healing
  Hrolda 1 (level 1 × Presence 1) and test 1 nothing (Presence 0); Elementalism Training owned by
  test 1 casting Quick ❷ ("Quick Cast ❷ · Blow · Zoned · Elementalism", Elementalism (Trained) +3,
  flags `source: "spell"`, `strike: null`) and its Focused damage card 1d6 fire Zoned; the wizard's
  Combat Training step listing the five disciplines for a Spellshaper and Melee for a Weaponmaster;
  the character, adversary, Talent, armor and weapon sheets rendering with no console error, the
  Overview printing "❷ Rush 16 ft", "❶ 1 / ❷ 4 / ❸ 7 ft" and the two rest buttons.

### Known gaps in this release

The Cast outside the attack flow (above); Cover the Angle, Kneel's rooted Speed and the "no more
than one size larger" clauses as the table's; a Reaction Talent under a name the table does not
have offered only as a ⓿↺ Posture by the general rule; the magic sheets' areas, pushes and
conditions as text; sleeping in armor (Fatigued equal to Load Strain, maximum 3) still not applied.
All in section 9 of `FEATURES.md`.

---

## 0.10.1 (2026-11-04): Player's Handbook v4.15

Built from Player's Handbook v4.15, unchanged: no rule moved, `data/SYNC.json` is untouched, and
no data moved, so the pipeline's outputs stand as 0.10.0 left them. The release is **the first
four architecture recommendations** from an outside review of the system, which Mike is bringing
one at a time on the condition that each is validated as warranted before any code moves and that
a change serve maintainability and keep a reader, human or AI, from changing the wrong code
(Mike, 2026-11-04). All four are splits of a file that had grown by accretion, all four were
done mechanically (every line sliced out by range with a coverage assertion, then the old and the
new compared), and none changes what a player does, save one control on the Item sheet that
now does what it says; the sections below carry the recommendations that followed in the same
release, the twelfth last: **the stylesheet**, `styles/starwrought.css`,
one file of 2,947 lines through 0.10.0, is eleven files, one per window, and the split fixed the
three places where the one file's order, not its authors, decided how a rule read; **the Item
data models**, `module/data/item.mjs`, 873 lines, are one file per type under
`module/data/items/` with the shared pieces beside them one concern per file, which also put the
weapon Trait parser where the build can import it; and **the rules constants**,
`module/config.mjs`, 1,166 lines and the most-changed file in the system, are one file per
concept under `module/config/` with the old path a barrel, which refiled the constants that sat
under the wrong heading and put the version stamp in a file named for it; and **the Item sheet's
details tab**, `templates/item/details.hbs`, 386 lines branching eight ways, is one partial per
type under `templates/item/details/` with the three shared panels beside them, which removed a
panel written out twice. A patch bump; two pills and three card accents now look as they were
written, a carry-state select stands where a checkbox on a derived value stood, and nothing else
on screen or in the data moves.
`Starwrought_Players_Handbook_v4.16.docx` is still on the shelf, untracked and unsynced, as 0.9.0
and 0.10.0 said.

### Added: the action counter on the Token HUD, and a token-bar sweep

The fifteenth recommendation (Mike, 2026-11-04: "When a player selects their token during combat,
you could show a small action counter in the Token HUD, such as 4/6, rather than a full token
bar"). Validated: nothing on the token showed actions; the HUD carried the stance and ring
buttons, the token bars Vigor only, and `actions.value` was offered as a trackable value nobody
had put a bar on. An addition, then, not a replacement.

- **The counter** (`actionsCounter` in `module/apps/token-hud.mjs`): first in the HUD's right
  column, above the stance button, the actions free to spend now over the round's count ("4/6")
  with the sheet's three-state pips beneath (`actionPips`, the one computation the sheet and the
  tracker share), the legend as its tooltip, red at zero as the tracker is. A readout, not a
  button. Shown only while the actor is in an encounter, to owners and the GM, on characters and
  adversaries alike. The HUD re-renders when the actor it shows changes `system.actions`
  (`updateActor`, as the tracker row does), so the number moves as the player spends with the HUD
  open. Styles in `hud.css`.
- **A defect found on the way, fixed by a migration step.** Hrolda's token still pointed its
  first bar at `hp`, which 0.6.0 renamed to Vigor on the actors and not on the tokens, so the bar
  drew nothing. The 0.10.1 step of `migrateWorld` points every prototype and scene token bar on
  `hp` at `vigor`, once, reported as the other steps are (`STARWROUGHT.Migration.tokenBars`). A
  world that already opened under a pre-release 0.10.1 build has its stamp past the step; setting
  the world setting `systemVersion` to `0.10.0` once and reloading runs it.
- **Checked** live: with the stamp set back, the reload retargeted four bars (two prototype, two
  scene) and left none on `hp`; outside an encounter the HUD had the stance button and no
  counter; in one it read "6/6" first in the column, "4/6" after two actions spent without
  reopening it, and "1/6" with free, reserved, reserved, spent, spent, spent after a three-action
  Maneuver was Prepared, the tooltip ending in the legend each time.

### Added: more than six actions a round, for a character too

The fourteenth recommendation (Mike, 2026-11-04: "Ensure the system supports situations where
more than 6 actions are allowed (e.g., maybe some NPCs, or a haste spell)"). Validated: the book
allows it ("some creatures have more or fewer"), an adversary already carried its own number
(`actionsPerRound`, 1 to 12) and every reader honoured it, but a character was six in the actor's
getter and six again in `resetActions`, with no field or condition that could raise it; and above
six the sheet's pips printed ❻ for every later pip, the glyph table ending there.

- **`bonuses.actions`** on the character, an **Actions a round** field on the Overview's
  Adjustments panel beside the Vigor bonus, with a hint. `prepareActions` in
  `module/data/character/actions.mjs` (a new pass, after Vigor) derives `system.actionsPerRound`
  as six plus it, clamped to 0 and the ceiling, so the field reads on both Actor types and an
  Active Effect targeting `system.bonuses.actions` is how a haste spell lands later, with no
  spell system today. Negative for the reverse. Slowed still comes off at the start of each round.
- **One getter.** `SwActor#actionsPerRound` reads `system.actionsPerRound` on both types; the
  reset, the sheet's pips (`actionPips`), the tracker, the ruler's budget, the spend cards and
  the Prepared refund all go through it. The duplicate six in `resetActions` is gone.
- **`ACTIONS_MAX`**, twelve, in `config/actions.mjs` and the barrel: the schema maxima of
  `actions.value`, `actions.reserved` and the adversary's field (12 by literal through 0.10.0),
  the adversary sheet's input, the tracker's slice and the derived clamp all read it.
- **Glyphs ❼ to ⓬** for the seventh to twelfth pip, and six more ruler colours for the seventh
  to twelfth Move, none repeating an earlier hue.
- **No Quickened condition** (Mike's choice): the book has no such word, and it can come with the
  first spell that needs it, as a handbook proposal.
- **Checked** live: the field at +2 derived 8 and the getter agreed; +9 clamped to 12 and −8 to
  0; a round started with "8 of 8", the sheet drew eight numerals to ❽ in three states, the
  tracker "4/8" with eight pips and the legend; Slowed 1 started the next round at "7 of 8"; the
  adversary's own field held at 9 with its input capped at 12. The self-test and the barrel check
  pass; everything restored afterwards.

### Changed: reserved actions read as reserved, on the sheet and in the tracker

The thirteenth recommendation (Mike, 2026-11-04: "Use a more illustrative display in Combat
Tracker and Character Sheet to take Reserved actions into account", with a mock of three pip
states, available, reserved and spent). Validated: the sheet already drew the three states, but
in the Attribute colour for Agility and with the states named only in a tooltip; the combat
tracker lit a pip only while free, built from its own arithmetic, so an action reserved for a
Prepared Maneuver looked spent there and existed only as the text "+2 reserved".

- **One computation.** `actionPips(actor)` in `module/helpers/actor-context.mjs` derives the
  state of every slot (free, reserved, spent), the three counts and a legend ("2 available, 2
  reserved, 2 spent."; `STARWROUGHT.Actions.legend`). The sheet's `actionsContext` and the
  tracker's `actionsReadout` both read it, so the two displays cannot disagree about a Prepared
  Maneuver again.
- **One colour.** A new token, `--sw-reserved` (violet, `#9b6bd6`), on `.starwrought` in
  `starwrought.css`; the sheet's reserved pip and its caption use it in place of `--sw-agility`
  (`character.css`); the tracker's pips carry `sw-free`, `sw-reserved` or `sw-spent` in place of
  the one `sw-lit`, a reserved pip filled in the token's colour (`hud.css`, with the token's value
  as the fallback, since the tracker is core's element outside `.starwrought`).
- **The legend** is appended to both tooltips: the sheet's block and the tracker's line.
- **The big number** in the tracker stays the free count, what a player can act on now; the
  mock's "4/6" counted the reserve in. Mike chose the free count ("Do it" on that reading). The
  pips and the legend carry the reserve, and the "+N reserved" text stays beside the number.
- **Checked** live: in an encounter, one action spent and a three-action Maneuver Prepared,
  the tracker read "2/6" with pips free, free, reserved, reserved, spent, spent in gold, violet
  and hollow, and the sheet's six numerals the same states in the same colours, both tooltips
  ending in the legend; abandoning the Maneuver returned the two pips to free on both.

### Changed: the Actor's verbs, the round's cards and the chat cards, one file each

The twelfth recommendation, the four files of `module/documents/` the review named, all four done
(Mike: "Do all four"). Nothing a player does changes; no method moved off `actor.<name>()`, no
card reads differently, and no socket message changed shape.

- **`documents/actions.mjs` is `documents/movement.mjs`.** The file charged a token drag against
  the six actions and offered the Intercept, and nothing else; its name read as the actions
  workbook or the Actions pack. `registerActionTracking` is `registerMovementTracking`, and
  `starwrought.mjs` and `canvas/ruler.mjs` import the new path.
- **`documents/combat.mjs`** (1,192 lines) keeps the two documents, `SwCombatant` and `SwCombat`,
  and the hooks that move the round (612 lines). Out of it: **`helpers/cards.mjs`** (`cardHtml`,
  `postCard`, `ownersOf`, `tableFor`, `requireOwner`, `actorFromUuid`, the `cardActions` map and
  `registerCardButtons`, which binds every `data-sw-combat` button on render; the card idiom six
  modules import, which imported it from the Combat's file through 0.10.0);
  **`helpers/authority.mjs`** (`isElected`, `responsibleFor`: who counts and who writes when
  every client hears a hook); **`helpers/settings.mjs`** (`setting`, the read that may run before
  the settings are registered; the attack coordinator keeps its private copy, left whole by
  Mike's ruling); **`documents/cards/round.mjs`** (the Recovery, Wind, Persistent Damage and
  Prepared cards, the Pass-while-Preparing note, `persistentDamageOf`, and the seven button
  handlers, registered by `registerRoundCards`, which `registerCombatTracking` calls); and
  **`apps/combat-tracker.mjs`** (the actions readout, the Pass button and the pass streak on
  core's rows, `registerTrackerReadout`, registered by `starwrought.mjs` itself, since the module
  imports `SwCombat` and a registration from `combat.mjs` would close a circle).
  `movement.mjs`, `party-socket.mjs`, `helpers/party.mjs`, `helpers/content-sync.mjs` and
  `canvas/ruler.mjs` import from the new homes; `styles/README.md` names the tracker module.
- **`documents/chat.mjs`** (899 lines) keeps the three entry points: `onRenderChatMessage`, the
  `onCardButton` dispatch, and `onChatSocket`, now a router that validates the address and the
  server's stamp once and hands `damage:*`, `reroll:*` and `expose:*` to the family that answers
  it (195 lines; the three resolvers re-exported under their old names). The handlers live by card
  family in **`documents/cards/`**: `shared.mjs` (`resolveActor`, `resolveTokenDoc`, `ownedActor`,
  `zoneFrom`, `resolveTargets`, the socket name and `replyTo`, the one emit the three families
  answer with; imports only the config, so no family closes a circle through it), `damage.mjs`
  (roll, Apply, the relay and `onDamageSocket`, the applied card), `reroll.mjs` (the dialog, the
  sibling set, the Hero Point, `onRerollSocket`), `flare.mjs`, `position.mjs` (Expose with its
  relay and `onExposeSocket`, the Bind, Give ground, Step, Counter and riposte, charging a
  Reaction, Recenter) and `attack.mjs` (the Threshold prune and the attack card's buttons). The
  `onDamageSocket` alias of `onChatSocket`, kept since 0.5.3's first cut for an importer that
  never existed in the repository, is gone; the name is the damage family's handler now.
- **`documents/actor.mjs`** (2,471 lines, 24 commits, the most-changed file) is the composition,
  the lookups (`resolveActor`, `rulesOfKind`, `tokenOnScene`) and the lifecycle hooks (160
  lines), over thirteen mixins in **`documents/actor/`**, one section each, in the original's
  order: `conditions` (105), `wounds` (the body, Wounds, Dying, Recovery, refusing death,
  treating a Wound; 353), `checks` (the roll data, a check, the Relevant Check picker; 157),
  `defense` (the Defense roll, the stance, the Threshold an answer presents, with the stance words
  and the Posture bonus; 348), `attack` (the Strike, a Maneuver's attack, the declared targets,
  Support, the Grab line, the weapon rank, damage, with `attackFlowOn`; 489), `points` (a Hero
  Point, a Deferred Talent Point; 62), `actions` (six a round; 335), `carrying` (49), `position`
  (Recenter, Expose, Give ground, Step; 125), `auras` (78), `bind` (this actor's side of it; 155;
  the pair-keeper stays `documents/bind.mjs`), `flares` (112) and `rest` (41). Every method body
  is verbatim. A `#private` member is scoped to the class that declares it, so the generator
  asserted that each is called only from its own section, which held for all nine; the one
  static private, the conditions' write queue, is a module-level Map, and the Bind's two calls of
  the static `SwActor.resolveActor` read the pair-keeper's resolver directly, which is what the
  static does. `sameName`, used by the attack and the carry state, is `SW.sameName` in
  `config/names.mjs` and the barrel. `SECTIONS` in `actor.mjs` is the order of layering and
  carries no meaning: no section overrides another's method, and `super` reaches Actor.
- **Checked:** `node --check` and a free-identifier check (every name a file uses that any of
  the split files declares must be declared or imported in that file) on all 28 files; the
  self-test (59 checks) and the style check; a clean world load with no console error. The
  Combat and chat halves by driving one button of each kind in a short encounter before and after
  the split: the tracker's readout, Pass button and streak; the Persistent Damage, Recovery,
  Prepared and ten minutes' rest cards and their buttons; Expose and Recenter through the
  dispatch; a damage card applied to the named target; a Defense card rerolled by the GM with the
  old card superseded; a critical's Flare button opening the picker; a declared Strike's card
  cancelled from its GM control. The Actor by the method surface (the same 59 names and three
  statics on the prototype chain, now fourteen deep) and 785 read-only answers on the world's four
  actors, identical before and after, then every write path once: a condition set and cleared, a
  carry state moved and back, a Hero Point spent, a custom aura added and removed, a Zone Exposed
  and Recentered, a Posture's Zone surviving Recenter and clearing at the round's end, a Bind
  formed with its mirror picked up and ended on both sides, the stance, an encounter joined, two
  actions spent, a Maneuver Prepared and abandoned with its reservation, a Pass stamped, a Flare
  lit and put out, a Hit at 0 Vigor opening a Wound and `adjustWounds` closing it, Dying begun,
  raised and ended, and a night's rest. The test actors, tokens, Combat and messages were
  restored afterwards.

### Changed: the check engine's parts, one module each

The eleventh recommendation: `module/dice/check.mjs`, 1,206 lines and the second most-changed
module, split along the review's own groups, which were the file's. `SwCheck` stays the facade,
so every caller still says `SwCheck.roll`, `resolveAgainst`, `previewTotal`, `strikeCanCrit`,
`chargeReaction`, `rangeNoteFor`, `rerollCard` and the target helpers; about 30 call sites in
nine files are untouched.

- **`module/dice/check/`** (new): `modifiers.mjs` (`assemble`, `baseModifiers`: the base terms,
  the Automation rules' `modifiers` hook call, the caller's own; 152 lines), `dialog.mjs`
  (`prompt`: the pre-roll dialog; 156), `card.mjs` (`toMessage`, `cardContext`, `cardFlags`,
  `canFlare`: the one renderer every result ends in; 194), `position.mjs` (`position`: Settle
  Position; 100) and `strike.mjs` (`strikeCanCrit`, the one rule the engine, the dialog, the card
  and the damage roll all ask; 22). `check.mjs` keeps `roll` and `resolveAgainst`, the order of a
  roll, and the public statics, and is 642 lines. The private methods shared no state and passed
  `cfg`, `parts` and `result` to each other, so each is the same code as a function.
- The docs that named `SwCheck.#baseModifiers` as the `modifiers` hook's first call site (the
  rules README, `engine.mjs`, `FEATURES.md`, `CLAUDE.md`) name `baseModifiers` in
  `dice/check/modifiers.mjs`.
- **Checked** with the die pinned (`CONFIG.Dice.randomUniform` held constant) so every roll is
  deterministic: before and after, `previewTotal` for every Constellation, Defense and
  Initiative on Hrolda; the rendered HTML of the check, Defense and Relevant Check dialogs; and
  the cards and flags of a check, a Defense roll, a check with typed modifiers against a
  Threshold, a resolved attack pairing with a Parry, a resolved Defense pairing with a Posture, a
  Quick Strike's denied critical, a reroll and the card it superseded, normalised and diffed,
  with the test messages deleted after each run. Plus `node --check`, the rules self-test and a
  clean load.

### Changed: the character model's passes, one module each

The tenth recommendation asked for `module/data/item.mjs` split by type (done above as the
second) and `module/data/actor.mjs` split into character-specific and shared calculations. The
shared layer already existed (`SwActorData`, 208 lines); the character's derived data did not.

- **`module/data/character/`** (new) holds `SwCharacterData`'s derived-data passes as exported
  functions over the model, one module each and in the order the pipeline runs them:
  `constellations.mjs` (134 lines), `attributes.mjs` (36), `armor.mjs` (73), `defenses.mjs` (163,
  the Defenses and the stance), `wind.mjs` (38), `vigor.mjs` (34), `offense.mjs` (133: Familiarity,
  Melee and Ranged, weapon dice, Initiative, reach, the attack modifiers, movement, the Reactions),
  and `shared.mjs` for the first Arms Wound's penalty and the Evade availability, which the
  adversary's model uses too. Each module opens with what it reads and what it writes, so the
  implicit contract between passes is written down; `SwCharacterData#prepareDerivedData` is the
  one place the order lives, and the class keeps its schema, `prepareBaseData` and its public
  methods (`armorOnZone`, `strikeAttributeFor`, `proficiency`). `actor.mjs` is 833 lines from
  1,384. Every handbook sync since 0.6.0 landed in one or two of these passes (Vigor and Load
  Strain in v4.11, Wind in v4.12 and v4.13, Counter at Expert, the rules index), which is the
  case for the split: the next one lands in a file named for the rule.
- The passes were private methods sharing no private state, so each is the same code with `data`
  for `this`; nothing was reordered and no value changed. The docs that named
  `SwCharacterData.#prepareDefenses` as the `modifiers` hook's second call site (the rules README,
  `engine.mjs`, `check.mjs`, `FEATURES.md`, `CLAUDE.md`) name `prepareDefenses` in
  `data/character/defenses.mjs`.
- **Checked** by recording, in the running world before and after, the full derived data of every
  Actor and of the scene's synthetic token actor, the getters, and the answers of the public
  methods (`zoneProtection`, `armorOnZone`, `woundCapacity`, `proficiency`, `strikeAttributeFor`,
  the resistances) for every Actor, then diffing; a write and its re-prepare run clean; the rules
  self-test and the style check pass.

### Changed: a Maneuver the system implements is an Action first

The eighth recommendation (Mike, 2026-11-04): "Actions like Recenter should be an Action first,
and a Macro second." Recenter's behaviour, `SwActor#recenter`, was reachable from the Overview's
button, the adversary sheet's, a chat card's and the compendium Macro, while the Recenter Maneuver
Item, the face a player will meet on the Maneuvers tab once its row is enabled, posted its card
and did nothing. Raise a Shield had the same shape: the shield's own `raise()`, and a Maneuver
Item that only talked.

- **`module/documents/maneuvers.mjs`** (new) is the table of Maneuvers the system implements,
  keyed by the slug of the plain name as the `bonus` kind matches a Maneuver ("to Aid"):
  `recenter` runs the actor's method; `raise-a-shield` raises the shield in hand through the
  shield's method, the first of two if two are held, and warns when none is
  (`STARWROUGHT.Actions.noShieldHeld`, new). `SwItem#use` asks the table first for an action
  Item and hands over the actor, the Item and the options; the behaviour pays its own action and
  posts its own card, as it always did. A row renamed in the workbook stops matching and falls
  back to the card, visibly, rather than running the wrong thing. The module imports nothing of
  the system's, so it closes no circle with `documents/item.mjs`.
- **The Recenter Macro is a wrapper.** It finds the Recenter Item in the Actions pack and uses it
  for each selected token's actor; while the row is not enabled in `data/maneuvers.xlsx` (it is
  not, today) the actor's method runs directly, the same behaviour. `assets/build_foundry.mjs`
  carries the new command and the macros pack source changed with it.
- The sheet buttons and the card button stay: they are other doors to the same method. Nothing
  else learned what Recenter is. Enabling the Recenter and Raise a Shield rows is Mike's, as every
  `Enabled?` cell is; the dispatch is what makes enabling them safe.
- **Checked live** with temporary world Items named as the rows are: Recenter used from the Item
  on Hrolda with two Zones Exposed and a Bind formed closed both Zones, ended the Bind on both
  sides and posted one card; Raise a Shield used from the Item raised her held shield, used again
  lowered it, and with the shield stowed warned and did nothing; a near-miss name ("Recentre")
  posted its card as before; the Macro's rebuilt command, run on her token with the row absent
  from the pack, took the fallback and recentered her. The test Items were deleted and her shield
  and actions restored.

### Changed: the automation framework, four fixes from its review

The seventh recommendation was an outside review of the framework. It was written against 0.9.0,
so its largest finding, an unspecified hook contract, had closed in 0.10.0 (`modifiers`, ruling
124), and most of the rest are design notes for the first state-changing kind, which ruling 119
defers to that kind. Four findings were confirmed and cheap, and they land here.

- **The self-test's unknown-kind word is reserved.** `assets/test_rules.mjs` used `aura` as its
  example of a word no kind answers to, in a dozen checks, and the aura is the next kind to ship:
  registering it would have failed every one of them for nothing. The checks use
  `not-a-real-kind` now, a constant with a check of its own that no kind ever registers it, and
  the README's recipe says so.
- **The import circle is gone, not managed.** 0.10.0 moved `RuleSyntaxError` out of the grammar
  so the `bonus` kind would not import it, but `splitArgs` and `keyValues` stayed behind and the
  README's contract still imported all three from the grammar, so the next kind to use a helper
  would have closed the circle again. The three are `module/rules/syntax.mjs` now (`errors.mjs`
  renamed and grown), which imports nothing; the grammar re-exports them, so `test_rules.mjs`
  and any other reader keep their import; the rule for a kind file is one line, import from
  `syntax.mjs` and the config, never the grammar or the registry; and the self-test proves it by
  importing the `bonus` file first and the grammar after.
- **A rule is checked as plain data before it is stored.** The grammar accepted any object from a
  kind's `parse`, so NaN, a function, a Date or a cycle would have gone onto the Item and failed
  later in a write, a hash or a Sync. `plainData` in `grammar.mjs` walks the result: null,
  booleans, finite numbers, strings, arrays and plain objects pass; anything else is the kind's
  bug, reported on the line with the path (`the "aura" kind returned data that cannot be stored
  (range is NaN)`); an undefined property is left out as JSON leaves it, so a stored rule always
  equals its own JSON image. Seven shapes are refused and the undefined idiom accepted in the
  self-test, and the `bonus` kind's data is checked to round-trip.
- **Two policies written into `module/rules/README.md`.** "Calculated and triggered": the two
  categories of hook point, calculated ones answering with data on any client with failures
  isolated to the kind, triggered ones defined, when the first comes, with the one executing
  client, the event's identity for deduplication and what a failure does to the operation,
  on the pattern the attack coordinator and the loot relay already use. And "When a kind changes
  what it stores": no version number on a rule, the text is the version, the build, the copies
  refresh and the next edit re-derive a stale parse, and a kind that changes its shape either
  reads both shapes for a release or re-parses in the world migration.
- Not done, by the same review's own ordering and ruling 119: the triggered contract itself,
  multiplayer deduplication, a general applicability context and ordering between operations
  other than modifiers all wait for the first kind that needs them. The "overlapping lists of
  Item types" point stands as a convention (a schema cannot be composed from a list) until a
  fourth type carries rules.

### Changed: the Bind's pair-keeper

The sixth recommendation read `canvas/bind.mjs`, which drew the chains and kept the two-sided
record whole, and suggested the second half might belong under `documents/` if it grew. It
belonged there already: it was the one module under `canvas/` that writes documents, and two of
its pieces existed twice.

- **`module/documents/bind.mjs`** (new) is the protocol: the mirror table (`MIRROR`), the uuid
  resolver (`resolveActor`), the pickup that writes or clears the partner's side when the writer
  could not (`pickUpMirror`), the elected-writer rule (the active GM, else the connected owner
  with the lowest id), the sweep at ready and at each canvas (`keepPaired`), and
  `registerBindSync`, called from `starwrought.mjs` beside `registerBind`. The code is the
  0.5.1 code, moved whole; the header explains the `swBind` option and the id tombstone where the
  writer and the reader of them now sit together.
- **`canvas/bind.mjs`** draws and nothing else (298 lines from 393): its `updateActor` hook
  redraws, and it imports the mirror table and the resolver from the protocol.
- **Two duplications gone.** `SwActor#formBind` carried its own copy of the mirror table and
  `SwActor.resolveActor` its own copy of the resolver (without the `try` the canvas copy had);
  both now come from `documents/bind.mjs`, the static resolver delegating so its 48 callers are
  unchanged. No import cycle: `documents/bind.mjs` imports nothing of the system's.
- **Checked live** with Hrolda and the adversary on the GM's client, where the pickup never fires
  on its own because the GM owns both sides, so the writes a player's client would make were
  made by hand: Hrolda's side written and stamped unpaired (`swBind.paired` false) was mirrored
  onto the adversary by the hook with the same id, the states crossed (controlling to controlled)
  and the Controlled status set; her side emptied and stamped unpaired with the partner named
  cleared the adversary's side and status; a side written while nobody could mirror it (stamped
  paired, so the hook stayed quiet) was mirrored by the sweep; a partner's side emptied behind
  the sweep's back made the other half a tombstone the sweep cleared; the ordinary two-sided
  form and end left nothing behind; the chain on the map was counted at each step; the resolver
  answers the same by either name. (A first attempt used `pair: false`, which marks a write as
  already paired by design and so proves nothing about the pickup; the changelog says so in case
  someone tries the same.)

### Changed: three of the apps

The fifth recommendation reviewed six app modules. Three are split here; `chargen.mjs` is not (its
step logic is already small named methods and the complexity is the point-slot engine, bound to
the wizard's state, which is a redesign and not a split); `combat-prompt.mjs` and `item-sheet.mjs`
are left, as the review said. Each move is verbatim code with its imports repointed.

- **The actor sheets' shared context is `module/helpers/actor-context.mjs`.** The seven builders
  for the header's live state and the tooltips (`actionsContext`, `bindContext`, `rulesPageOf`,
  `vigorContext`, `zoneWounds`, `lockedTips`, `windTip`; 260 lines) were exports of
  `apps/actor-sheet.mjs`, and the adversary sheet and the party sheet imported the character
  sheet's module to render. They sit beside `helpers/stance.mjs` now, which already plays that
  role for the stance chips; the three sheets import them from there, and `actor-sheet.mjs` is
  1,061 lines of the character sheet alone. The 45 action handlers stay: each is a few lines
  delegating to an actor method.
- **The synchronisation is `module/helpers/content-sync.mjs`; the window stays
  `apps/content-sync.mjs`.** Fetching the index, planning the diff, applying it, refreshing the
  copies and posting the card (`fetchContentIndex`, `planContentSync`, `applyContentSync` and
  their helpers; 650 lines) move whole; the window (338 lines) imports what it calls, `shortHash`
  and the two setting keys exported for it, and re-exports the three entry points and
  `formatWhen`, so a macro's 0.8.0 import path still works. `starwrought.mjs` imports the window
  from the app and the plan functions from the helper.
- **The party sheet's per-tab context is `module/apps/party/`.** The five private methods that
  built each tab's context (the roster row, the Skills grid, the road with Downtime and the
  Investigate options, the loot; 540 lines) are plain exported functions over the party and its
  members, one module per tab (`roster.mjs`, `skills.mjs`, `road.mjs`, `loot.mjs`), with no
  `this`: `prepareRoad`, `prepareDowntime` and `prepareLoot` take the party, the rest took what
  they take. `_prepareContext` calls them, the pick-activity handler imports
  `constellationOptions` from `road.mjs`, and the 27 handlers stay with the sheet, which is 1,251
  lines. Each module imports only what its code uses (`signed` went with the grid; eleven
  `helpers/party.mjs` names left the sheet's import with the context). The feature behaviour was
  never here: it is `helpers/party.mjs`, as 0.7.0 built it.
- **Checked** by rendering the character, the adversary and a party sheet with loot, and the Sync
  content window, before and after, capturing every tab's HTML with whitespace collapsed, and
  diffing: identical. The world loads with no error; the three sync entry points are the same
  functions by either import path.

### Changed: the Item sheet's details tab

- **`templates/item/details.hbs` is a dispatcher** (7 lines): the tab's section, and one include
  of the partial named for the Item's type, `templates/item/details/<type>.hbs`, through Foundry's
  `concat` helper. The eight type partials hold what the eight `{{#if isType}}` branches held, in
  the same order (`constellation` 27 lines, `talent` 92, `chassis` 29, `weapon` 32, `armor` 20,
  `shield` 17, `gear` 3, `action` 80), each opening with a comment naming the shared panels it
  includes. The three shared panels are partials of their own: `details/aura.hbs` (the Talent's
  and the action's, which were two verbatim copies of twenty lines through 0.10.0),
  `details/automation.hbs` (the three types whose models carry rules; the include sites are the
  list now, so `SwItemSheet.RULE_TYPES` and the `hasRulesPanel` flag are gone and the partial's
  comment says where it may be included) and `details/physical.hbs` (the four types you can
  carry; its `isPhysical` guard is gone for the same reason). All twelve are registered in
  `preloadTemplates`, which the dispatcher's comment says a new type must be added to. The
  `isType` flags stay in the context for the two places that still read them (the physical
  panel's Load field; `module/apps/item-sheet.mjs` elsewhere).
- **The carry state is a select.** The physical panel had a checkbox "Worn or wielded" bound to
  `system.equipped`, which is not a schema field but a value `prepareCarry` derives from `state`.
  It was not inert, as the review of it guessed: writing `equipped` tripped the 0.4-era
  `migrateCarryState` on every update, which read the old boolean and wrote `state` from it, so
  the box worked by accident, through a migration, and could only say held-or-not. The control is
  now a select on `system.state` itself (In hand, Worn, Packed; `choices.states` from
  `SW.CARRY_STATES`, label `STARWROUGHT.Field.carryState`, "Where it is"; `Field.equipped` is
  gone from `lang/en.json`), the same three states the character sheet's draw, stow, wear and
  take-off links write. Exercised live: the select changes the Item's state through the form and
  the sheet's derived `equipped` follows.
- **Checked** by rendering one Item of each of the eight types before and after and diffing the
  details tab's HTML with whitespace collapsed: identical for the four types without the physical
  panel, and for the four with it the one difference is the select in place of the checkbox. The
  world loads with no error and `check_style` passes.

### Changed: the rules constants

- **`module/config.mjs` is a barrel** (83 lines) over `module/config/`, twenty files, one concept
  each: `system` (the id, the version stamp, the content paths), `attributes`, `proficiency`,
  `constellations` (the categories, the Defenses, the parent slugs, the moved Talents, and the
  runtime registry with `getConstellation`, `slugify`'s companion `isLoreSlug` among them),
  `exchange` (Threats, Strikes, Reactions, root Postures, and the flat attack and Bind numbers,
  Off-Guard and Unwieldy included), `degrees`, `zones` (Zones, Wounds, damage types, materials),
  `sizes` (sizes, cover, detection), `weapons`, `load` (Load Strain relief, the Endure Vigor
  bonus, where Strain lands, the Wind round, the Fatigued cap, the helm penalties), `recovery`,
  `advancement`, `party` (the party type, the road, the travel figures), `actions` (six a round,
  the glyphs, the costs, the cost parser and renderer), `movement`, `auras`, `items` (type icons,
  feature and physical types, carry states), `conditions`, `modifiers` and `names` (`slugify`,
  `plainName`). Every file opens with a header that says what it holds, that it is pure at module
  scope and why, and which Foundry prototype extension its functions use inside a body
  (`Math.clamp`, `String#titleCase`, `Number.isNumeric`). The barrel re-exports all 108 names
  explicitly, grouped by file, so it reads as the index of where each constant lives and
  `import * as SW from "./config.mjs"` names the whole vocabulary as before: the 38 namespace
  importers, the party model, the build and the self-test are untouched.
- **The refiling.** The split followed concepts, not the old banners, because the banners had
  drifted: the Exchange vocabulary and the version stamp sat under "Constellations", Load Strain
  relief and the Endure Vigor bonus under "Weapons", the Wind round, the Fatigued cap and the helm
  penalties under "Movement", the Item type icons and carry states under "Auras", the Off-Guard
  and Unwieldy penalties under "Conditions", and the travel figures under "Movement". Each now
  sits in the file a reader of the rule would open. Nothing was renamed and no value changed.
- **No import cycle.** Two concept files import another concept file (`exchange` reads
  `MELEE_SLUG` from `constellations`; `conditions` reads `SYSTEM_ID` from `system`); none imports
  the barrel, and the barrel imports nothing but them.
- **The version stamp is in `module/config/system.mjs`**, and the stamp check in `build_all.mjs`
  and `package_system.mjs`, the message that names it, `CLAUDE.md` and `styles/README.md` say so.
- **`build_all.mjs` holds the barrel exact**, in every mode: it imports the barrel and every file
  under `module/config/` in plain Node (which also proves each stays pure) and fails on a name a
  file exports that the barrel does not re-export, a name the barrel re-exports that no file
  provides, a name two files export, or a file that will not import. Tested negative by hand.
- **Four rules constants nothing reads yet** stay where the rule puts them, with a note: `COVER`
  and `DETECTION` in `sizes`, `PHYSICAL_DAMAGE` in `zones`, `CATEGORY_ALIASES` in
  `constellations`. They are the book's tables awaiting a feature, not dead code.
- **Checked** in plain Node by dumping every export of the old module and of the new barrel (the
  108 names, 89 constants as JSON, 19 functions as source, and a table of calls on the pure
  functions with Foundry's three prototype extensions shimmed) and diffing: the names and the
  constants are identical, the calls are identical, and the function sources differ only in the
  line endings the old file carried. Then in the running world: every Item type's schema, the
  derived data of 38 sample Items and of the four Actors, and the registered status effects,
  recorded before and after and diffed; the world loads with no error.

### Changed: the Item data models

- **`module/data/item.mjs` is a barrel** (27 lines): it re-exports the eight models, the two
  Trait functions and the helm penalty from `module/data/items/`, so `starwrought.mjs`'s
  registration import names the same things from the same path. The models are one file per type,
  `constellation.mjs`, `talent.mjs`, `chassis.mjs`, `weapon.mjs`, `armor.mjs`, `shield.mjs`,
  `gear.mjs` and `action.mjs` (31 to 114 lines each), every one opening with a header that names
  the shared pieces it uses; no type file imports another. The shared pieces are one concern per
  file rather than the review's one `shared-fields.mjs`, since each comes as a trio of fields,
  migration and prepare that belongs together and apart from the others, in the idiom of the rule
  kinds: `base.mjs` (`SwItemData` and `describedFields`), `cost.mjs` (`costFields`, `migrateCost`,
  `prepareCost`), `aura.mjs`, `rules.mjs` (the automation framework's two fields and the sheet's
  "As read" view, with the grammar imports), `physical.mjs` (quantity, price, load and the carry
  state) and `weapon-traits.mjs`. The helper functions are exported now, since other files import
  them; nothing else in them changed.
- **`weapon-traits.mjs` is pure**, no Foundry global at module scope or inside, only `config.mjs`,
  so the build imports it as it imports the automation grammar: `assets/build_foundry.mjs` now
  takes `splitTraits` from the system and drops the copy of it that it carried through 0.10.0
  (the same function, so the pack sources are byte-identical). The client never called
  `splitTraits`; it exists for the build, and the file's header says to keep it pure so a
  build-time check of the Traits column, the Aura column's equivalent, can use `parseWeaponTraits`
  without a second parser.
- **The Speed migration moved out of the Item models.** `migrateSpeed` and `LEGACY_SPEED_FLOOR`
  are the one-time world migration's conversions, called from the migration block in
  `starwrought.mjs` alone and nothing an Item reads; they are `module/data/legacy.mjs` now, and
  `starwrought.mjs` imports them from there.
- **`helmPenaltyFor` lives with armor** (`items/armor.mjs`), which derives a Head piece's penalty
  from it; `module/data/actor.mjs` imports it from there instead of from the barrel.
- The comments in `module/apps/item-sheet.mjs` and the paragraph in `CLAUDE.md` that named
  `module/data/item.mjs` for `rulesFields`, `prepareRules` and `attackAttribute` name the new
  files. The sync reports and older changelog entries keep the old path, as records of their time.
- **Checked** by recording, in the running world before and after, every Item type's schema (field
  classes and options, nested) and the full derived data of 38 sample Items across the world and
  the five Item packs (the source, every prepared value, `chatDescription`, and three
  `damageFormula` calls per weapon), then diffing: identical. `node --check` on every module,
  `test_rules` (56 checks), `build_foundry --no-compile` rebuilding the pack sources without a
  byte's difference, and the world loaded with no error.

### Changed: the stylesheet

- **One stylesheet is eleven** (`foundry/starwrought/styles/`, the map in `styles/README.md`),
  loaded in the order `system.json` lists them: `starwrought.css` (the foundation: the stamp, the
  scrollbars, the `--sw-*` tokens, form controls, the two generic buttons, the rules-link idiom,
  `sw-hidden`), `sheet.css` (the chrome every Actor and Item sheet shares), `item.css` (the Item
  sheet's own pieces and the Automation panel), `character.css` (the character and adversary
  sheets), `chargen.css` (the wizard), `hud.css` (the combat tracker, targeting marks and the
  token HUD's stance button, core's elements), `auras.css` (the ring button, the palette, the ring
  toggles, the Ranges line), `chat.css` (the cards and the roll dialogs), `attack.css` (the Combat
  Prompt and the attack card), `party.css` (the party sheet, its dialogs and cards) and
  `content-sync.css` (the Sync content window and its card). Each file opens with a header that
  says what it owns, which templates it serves, which files it builds on and the rules of the
  road, so a reader who opens one cold has them. The rules: a file may rely on the files listed
  before it and never on one after; no selector list is declared twice anywhere in `styles/`
  (`:root` excepted, where the stamps live), so the order never decides; every `.css` in the
  folder is listed in `system.json`. The cross-cutting 0.5.1 block (the player-facing sheet, T1
  to T16) is distributed to its owners with a note on each piece. Foundry's manifest `styles`
  array takes any number of files, loaded as separate links in order; no bundling, no cascade
  layer (the scrollbars' unlayered `*` rule depends on staying unlayered).
- **The stale-copy stamp is per file.** Each stylesheet sets `--sw-css-version-<file name>` on
  `:root` (`--sw-css-version-chat`, and so on; `--sw-css-version-starwrought` where
  `--sw-css-version` was), and `checkForStaleAssets` (`starwrought.mjs`) reads the list off
  `game.system.styles` and compares every stamp with the server's version, so a proxy holding one
  old file among eleven fresh ones is caught and the warning names the file
  (`styles/chat.css 0.10.0`). One stamp in one file would have certified that file alone.
  `STARWROUGHT.Notify.staleStyles` is gone from `lang/en.json`; the path says it.
- **`assets/build_all.mjs` holds the split together.** Its stamp check reads the stylesheet list
  from `system.json` rather than naming one file, and does two more things in every mode,
  `--check` included: it fails on a `.css` in `styles/` that `system.json` does not list (such a
  file loads nowhere and its rules silently never apply), and on a selector list declared twice,
  in one file or across two, naming both (`".starwrought .sw-panel" is declared in both
  styles/sheet.css and styles/content-sync.css; merge them, or make the later one more specific,
  so the load order never decides`). `assets/package_system.mjs` reads the same list for its
  stamp check. Both checks were tested negative by hand in this build.
- **The defects the split exposed, fixed.** Through 0.10.0 six selector lists were declared twice
  in the one file, and in four of them the later declaration silently won:
  - **The Strike pills.** 0.5.1's padding and gap for the pill (T1, sized to the enlarged glyph)
    were in a rule declared before the pill's base rule, which overrode both; the glyph sizing,
    more specific, survived. One rule now (`character.css`), with 0.5.1's values: a pill is a hair
    wider and flatter than it rendered through 0.10.0 (padding 0 0.5rem 0 0.3rem for 0.05rem
    0.4rem, gap 0.25rem for 0.2rem).
  - **`sw-choice` named two components.** The check dialog's options (the three Strikes, the
    Reactions, an offered modifier) and the wizard's choice cards shared the class, so the
    wizard's later rule dressed the dialog's options (edge border, 0.5rem padding, gradient) and
    the dialog's earlier rule sized the wizard's cards (0.78rem, line height 1.3). The options are
    `sw-dialog-option` now (`templates/dice/check-dialog.hbs`, `chat.css`) and wear the look their
    rule always said, the one the Combat Prompt's options copied in 0.5.0: a thin white border, a
    flat background, 0.35rem by 0.5rem padding. The wizard's cards keep the 0.78rem size they have
    shown since 0.4.0, now written in `chargen.css` on purpose with a note saying so; drop two
    lines and the card's name reads at the sheet's 14px.
  - **`.sw-defense` twice**: the base, and `position: relative` for the stance tag, declared with
    the stance; one rule.
  - **Three card accents were dead.** The stance card's gold left border, the wound card's blood
    one and the bind card's dim gold were declared before the base card rule, whose `border`
    shorthand overrode them; the cards rendered with a plain edge border. In `chat.css` the
    accents follow the base and show, as the Exposed, hero, audit and party cards' always did (one
    class more specific, or declared after). The stance card keeps its italic.
  - **`.sw-free-mark`**, used by no template or module, dropped.
- **`FEATURES.md`** section 6's stale-copy paragraph names the eleven files and the per-file
  warning; **`CLAUDE.md`**'s pipeline paragraph names the stamps, the two new checks and the
  README; `module/config.mjs`'s comment on `SYSTEM_VERSION` names the stamps.
- The version stamps read 0.10.1 in `system.json`, `SYSTEM_VERSION` in `config.mjs` and every
  stylesheet. No migration step: nothing stored changes.

### Notes

- **How it was checked.** The split is a script's work: every original line placed by range,
  with an assertion that each non-blank line landed once or was named as replaced or dropped. The
  rule sets of the old file and the eleven new ones were compared (928 rules against 935; the
  only differences are the eleven stamp blocks and the edits above). Then the live test: nine
  windows open on the old file (the character, the adversary, a party, two Items, the wizard, the
  check dialog, the aura palette, Sync content), the computed style of 2,313 elements recorded,
  the system reloaded on the eleven files with the same windows reopened, and the two recordings
  diffed. Nothing was added or lost; the differences were the Strike pills and the table cells
  around them, and the wizard's card size, which is why that size is now written down. The card
  accents were probed directly (`.sw-stance-card` reads a 3px gold left border, `.sw-wound-card`
  blood, `.sw-bind-card` dim gold). No stale-copy warning on load; eleven stylesheets served.
- **Still Mike's.** Whether the wizard's card name should return to the inherited 14px (the size
  it had before 0.4.0's shared rule shrank it), two lines in `chargen.css`. Whether the system
  should put its styles in a Foundry cascade layer (v13 allows it per file); not done, and the
  scrollbar block says why it would have to be partial.
- No ruling: nothing here touches a rule of the game. The count stands at 124.

---

## 0.10.0 (2026-10-03): Player's Handbook v4.15

Built from Player's Handbook v4.15, unchanged: no rule moved, so `data/SYNC.json` is untouched and
the handbook's loose ends stand where 0.9.0 left them. The release is **the first rule kind**, and
with it the first thing the automation framework does in play (Mike, 2026-10-03: "okay, first
automation kind we will create is the Human Ancestry one. The Effect is: 'You gain a +1 Condition
bonus on checks to Aid. If you are Expert in Human, this becomes a +2 Condition bonus. If you are
Master, +3. If you are Legendary, +4.' So we need Automation for something like ... IF
(Constellation Proficiency = VALUE) where VALUE = Untrained, Trained, Expert, Master, Legendary,
Grant [X Value (+1, +2, -1, -2, etc.)]; [Y type (Condition, Situation, Gear, etc.)]; [Z Check
(Constellation or Maneuver Roll)]. In this case, it would use a Maneuver called Aid."). The kind is
`bonus`, Mike's sketch made concrete as one line, `bonus: <value> <Type> to <Target> [if
<Constellation> is <Rank>]`, and Humanity's Effect is four of them, one per sentence. With it comes
the one engine seam a bonus needs, the `modifiers` hook point: the check engine and the Defense
pass each ask every registered kind once for the modifiers its rules put on this roll, so a
Constellation-targeted bonus lands on the roll, the roll dialog's list, the card, the sheet's
Defense Threshold and the Skills grid alike, and a Maneuver-targeted bonus lands on the Maneuver's
own roll and is offered unticked on any other check. Still the standing rule (ruling 119): one kind
in this release, one hook point, no survey of the other Talents, and the aura for Torchbearer is
still the next kind. A minor bump, because a rule now changes a number in play. The decisions are
rulings 121 to 124, continuing the 0.9.0 entry's 120 (see Notes). Humanity's own cell was not
written in this release (Excel held `data/ancestries.xlsx` open; the four lines are in Notes for
Mike to paste), so no cell in the book uses the kind yet. `Starwrought_Players_Handbook_v4.16.docx`
is still on the shelf, untracked and unsynced, as 0.9.0 said; `build_all.mjs` reports the drift
until that sync, which is a later release's, and in content mode goes on (ruling 115).

### Added

- **The `bonus` kind** (`module/rules/kinds/bonus.mjs`, new; ruling 121). The word `bonus`, no
  aliases. One rule: `bonus: <value> <Type> to <Target> [if <Constellation> is <Rank>]`. The value
  is a signed integer (`+1`, `-2`; a bare `1` reads as `+1`; `0` is refused, "a bonus of 0 does
  nothing"). The Type is `Situation`, `Condition` or `Gear`, case blind, the book's three since
  v3.3; the retired words `circumstance`, `status` and `item` are refused by name ("write
  Condition, not status: the book renamed the types in v3.3"), and `untyped` is refused too ("no
  Talent bonus is untyped; name Situation, Condition or Gear"). `to` is required and names the
  Constellation or the Maneuver the bonus applies to, as the trees and the action sheets print it,
  case blind; the slug form (`armored-fighting`) also reads, and the glyphs in a Maneuver's name
  are ignored. `if <Constellation> is <Rank>` is optional: the five rank words (`Untrained`,
  `Trained`, `Expert`, `Master`, `Legendary`, case blind), a bad one refused with the list, `=` in
  place of `is` refused with the shape ("write `if Human is Expert`"), and the test is equality,
  as Mike wrote it. Anything else prints the shape: `bonus: +1 Condition to Aid if Human is
  Expert`. The stored rule is `{ kind: "bonus", line, text, value, type, to: { name, slug, type },
  when: { constellation, name, rank } | null }`, with `to.type` "constellation" or "action" when
  the caller gave the grammar a resolver and `null` when none did (the self-test; the hook then
  matches on slug alone). With a resolver a target that names nothing is refused (`"Aidd" names no
  Constellation or Maneuver`), an `if` Constellation that is a Maneuver or nothing is refused
  (`"Aid" is not a Constellation`), and the Lore template is refused as a target ("a Lore is the
  character's own; a bonus cannot name it"). The summary line reads `+1 Condition bonus to Aid
  while Human is Expert`, `penalty` for a negative value, no `while` without an `if`.
- **The `modifiers` hook point** (`module/rules/engine.mjs`, `ruleModifiers(actor, context)`;
  ruling 124). A kind that affects a roll declares `hooks.modifiers(entries, context, actor)`,
  where `entries` are its own rules on this actor from the index (`rulesOfKind`), `context` is
  `{ kind: "check" | "attack" | "defense" | "initiative", slug, item }` (the roll's kind, the
  Constellation supplying the Proficiency Bonus, and the Maneuver, weapon or Talent behind the roll
  when there is one), and each answer is `{ label, value, type, offer?, key?, hint? }`. The
  dispatcher walks the registry, skips a kind without the hook or with no rules on this actor,
  calls the hook inside a try/catch (a kind's throw is logged as that kind's failure and
  contributes nothing; a roll never dies over a rule), drops a modifier whose value is not a
  non-zero number, and returns `{ applied, offered }`: a modifier without `offer` is applied to
  the roll, one with `offer: true` is offered unticked in the roll dialog, its `key` defaulted to
  `<kind>-<n>` (counting that kind's offers on the roll) when the kind gave none, and a key two
  offers share suffixed so the dialog's checkboxes never collide. That is the whole of what the engine
  knows: a second kind that wants the same moment names `modifiers` in its `hooks` and adds no
  engine code. Pure over the documents, so the self-test drives it from Node with a fake actor.
- **The `bonus` kind's hook.** For each of its rules on the actor: a rule with an `if` clause
  reads `actor.system.proficiency(<constellation>).rank` and fires only when it equals the rank
  named (an adversary has no `proficiency`, so a conditioned rule never fires for one). A
  Constellation target applies when the roll's slug is the target's. A Maneuver target applies
  when the roll's Item is an action of that name (glyphs ignored); when it is not and the roll is a
  check, it is offered instead, with the key `bonus-<item id>-<line>` and the hint "<Talent>: this
  bonus applies to checks to <Target>. Tick it if this roll is one." (ruling 122); it is never
  offered on an attack, a Defense or an Initiative. An applied modifier is labelled with the
  Talent's plain name, so the card's line reads "Humanity +1"; an offered one reads "<Talent>:
  <Target>". Typed stacking is the engine's: two Humanity lines never both fire (one rank at a
  time), and overlapping lines of one type give the highest, by the book's rule.
- **The check engine asks** (`module/dice/check.mjs`). `SwCheck.#baseModifiers`, in its
  non-Defense branch, ends by calling `ruleModifiers` with the roll's kind, slug and Item, pushes
  the applied modifiers onto the base terms and keeps the offered ones on the config; `#prompt`
  lists each offer under the Load Strain offer as an unticked checkbox with its hint, and a ticked
  offer joins the roll through the same loop that carries the Climb-or-Swim toggle, so
  `result.extras` records it and a kept road roll re-counts it (0.7.3). An Initiative rolled with a
  Constellation comes through the same branch, so a Constellation-targeted bonus reaches an Avoid
  Notice Initiative as every modifier of the Constellation's check does (ruling 111). The Defense
  branch is untouched, because the Defense pass (next) has already folded the rules into the
  Defense's own modifiers; a Defense roll, an Initiative rolled with Awareness and a Defense rolled
  as a check all carry a bonus once and never twice. Adversaries still roll flat: the npc early
  return stands, and the rules do not reach them in 0.10.0.
- **The Defense pass asks** (`module/data/actor.mjs`, `SwCharacterData.#prepareDefenses`). Inside
  the per-Defense loop, before `SW.resolveModifiers`, the applied modifiers of
  `ruleModifiers(actor, { kind: "defense", slug })` join the Defense's list. The rule index and the
  Constellation ranks are both final by then, so `bonus: +1 Gear to Guard if Human is Expert` moves
  the Guard Threshold on the sheet, the Guard roll and the Skills grid cell alike, as Frightened
  does. Offers are ignored here; a Threshold is not a dialog.
- **A Relevant Check Maneuver** (`module/documents/item.mjs`, `SwItem#use`; ruling 123). A
  Maneuver whose check is enabled with no Constellation named is a Relevant Check: `use()` opens
  the Relevant Check picker through `actor.rollRelevantCheck` with the Maneuver as the roll's
  `item`, the Maneuver's plain name as the label and its glyph and category as the subtitle, so
  Aid's roll is Aid's and a `bonus ... to Aid` is applied to it rather than offered. A Maneuver
  with a named check (Search's Awareness) already passed itself to `SwCheck.roll` and is matched as
  it stands. `SwActor#rollRelevantCheck` lets a caller's `label` stand (`module/documents/actor.mjs`).
  The build (`assets/build_foundry.mjs`) sets `check: { enabled: true, constellation: "", defense:
  "" }` on a sheet action whose Effect says "relevant check" (case blind) and names no check; Aid's
  row reads Yes since Mike moved it into `data/maneuvers.xlsx` during this build (see Changed), so
  `packs/_source/actions/aid_30d830c3ca03647e.json` ships with it set, the first Maneuver document
  to ship. The Item sheet's "Rolls a check" panel gains a note (`templates/item/details.hbs`;
  `STARWROUGHT.Hint.relevantCheck`): "With no Constellation chosen, the check is a Relevant Check:
  the roller picks the Constellation and says why." No new schema field.
- **The resolvers.** The grammar's parse context now carries an optional `resolve(name)`, which
  the kind uses to settle a target's kind and spelling; the grammar itself is unchanged, since it
  passes the caller's context through to `parse`. The build (`assets/build_foundry.mjs`) builds one
  resolver before the trees loop and hands it to both `automationOf` calls: every Constellation in
  `trees.json` by name or slug, case blind, then every sheet action and every roster `actions` row,
  enabled or not (a disabled action still resolves: the cell is right, the row is simply off; Aid
  was one until Mike enabled it during this build), by plain name; a Constellation wins over an
  action of the same name (none today). The client
  (`module/helpers/content.mjs`, `resolveRuleTarget(name)`, new) answers the same question for
  `SwItem._preUpdate` when a GM edits a world Item's textarea: `SW.constellations` first, then the
  Actions pack's index, then world Items of type action; synchronous, and null while `game` is
  not ready.
- **The self-test's "The bonus kind" section** (`assets/test_rules.mjs`; `SHIPPED_KINDS` is
  `["bonus"]`). Every accepted form (signed and bare values, each type word in mixed case, with
  and without `if`, a slug target, a glyphed Maneuver name), every refusal with its message (0, the
  retired type words, `untyped`, a missing `to`, a bad rank, `=` for `is`, a target the resolver
  does not know, an `if` Constellation that is a Maneuver, a Lore target), the stored shape with
  and without a resolver, the summaries, and `ruleModifiers` over a fake actor: a Constellation
  target applied on its slug and absent on another, the rank gate (the Trained line at Trained, the
  Expert line at Expert, neither at Untrained), a Maneuver target applied when the roll's Item is
  that action and offered with a stable key on a check without it, never offered on an attack, a
  Defense or an Initiative, a throwing hook contributing nothing and not throwing, and zero-value
  modifiers dropped. The two checks that assumed an empty registry now expect `known kinds: bonus`.

### Changed

- **Aid is authored in `data/maneuvers.xlsx` and enabled, and `data/actions.xlsx` is deleted**
  (Mike, 2026-10-03, during this build; data that moved with the release). Aid had been the one
  row of `actions.xlsx`, Mike's untracked working file, not enabled, so it shipped nowhere (ruling
  61) and a fresh clone kept it only through the converter's carry-over of the last
  `actions.json`. He moved it onto the "Watching, Deceiving & Helping" sheet (row 9) with
  `Enabled? = Yes` and deleted the old workbook. The converter reported the move ("'Aid' was
  actions.xlsx's and is now defined in maneuvers.xlsx, which wins"); `assets/actions.json` lists
  40 actions from one workbook, Aid the one enabled; and the build writes
  `packs/_source/actions/aid_30d830c3ca03647e.json`, so **Aid ships for the first time**, the
  roster's Aid row retired under the same document id as before, with `check: { enabled: true,
  constellation: "", defense: "" }` set from its Effect ("Attempt a Relevant Check"): using it
  opens the Relevant Check picker carrying the Maneuver and a `bonus ... to Aid` is applied to
  that roll. The Maneuvers tab's Basic panel carries Aid under Watching, Deceiving & Helping, its
  first row. Aid is not in the workbook's `_Tree Index`, so the converter types it from its Type
  cell with a warning, Mike's to tidy. The sheet's Aid is still the single action ❶ with a
  Relevant Check against Threshold 15, against the book's Prepare plus Reaction; the sheet wins
  (`CLAUDE.md`, Known outstanding work). The carry-over rule stays, with nothing to carry.
- **The registry registers one kind** (`module/rules/kinds/index.mjs`): the import and
  `registerKind(bonus)` at the foot, in place of the "None" block; the header comment says one
  kind ships and the aura for Torchbearer is still next, one at a time.
- **The engine's header** (`module/rules/engine.mjs`) no longer says nothing reads the index: the
  `modifiers` hook point reads it, called from the check engine and the Defense pass.
- **`STARWROUGHT.Rules.none`** reads "No rules." (`lang/en.json`); the "no rule kinds yet" clause
  was true for one release.
- **The build's summary line** (`assets/build_foundry.mjs`) counts its plurals (`1 rule on 1
  document (1 kind in use)`), and reads `automation: no rules (1 kind defined, none in use)` while
  no cell uses the kind, which is today.
- **`module/rules/README.md`** gains the `bonus` kind (syntax, stored shape, summary), a "Hook
  points" section with `modifiers` (when the engine calls it, from where, what it is handed, what
  it may return, applied against offered, the try/catch), the `resolve` context entry under what a
  kind may rely on, and step 5 of "Adding a rule kind" rewritten for generic dispatch: a kind names
  the hook point in its `hooks`; the engine's call sites exist once per hook point and a new kind
  adds none; a new hook point is still defined with the first kind that needs it.
- **`data/README.txt`** names the kind and its syntax under the Automation column's entry, in the
  Aura entry's voice, with Humanity as the example; the action sheets' note and the ADDING CONTENT
  note lose their "no rule kinds yet" clauses.
- **`FEATURES.md`** section 7 is "Automation: the framework and the `bonus` kind", with what the
  kind does on screen and the hook point; `CLAUDE.md`'s standing paragraph names the kind, the hook
  point and its two call sites; `automation-plan.md` gains a 0.10.0 section with decision 1
  resolved and the backlog moved on.
- The version stamps read 0.10.0 in all three places: `system.json`, `SYSTEM_VERSION` in
  `config.mjs` and `--sw-css-version` in the stylesheet. No migration step: the stored rule shape
  is new data on a field that already existed, and a cell written before 0.10.0 holds no rule.

### Notes

- **The rulings, 121 to 124**, numbered on from the 0.9.0 entry's 120.
  - **121. The `bonus` kind's syntax.** Mike's sketch made concrete as `bonus: <value> <Type> to
    <Target> [if <Constellation> is <Rank>]`: the value signed, never 0; the three type words only,
    the retired words refused by name so a cell cannot quietly carry a v3.3 type; the target a
    Constellation or a Maneuver by the name the book prints; the rank condition equality, as he
    wrote it ("Constellation Proficiency = VALUE"), so a Talent that scales by rank writes one line
    per rank, and Humanity's Effect is four lines, one per sentence. Nothing in the syntax says
    "or higher"; a Talent that wants that form says so when it comes.
  - **122. A Maneuver roll is a roll made from the Maneuver's Item.** Where a check is made without
    one, a Maneuver-targeted bonus is offered unticked in the roll dialog and never applied unasked,
    so the judgement "is this roll an Aid?" sits with the player at the edge, as the Load Strain
    Climb-or-Swim toggle does (PHB v4.11, ruling R2); it is never offered on an attack, a Defense
    or an Initiative, which are not checks to anything.
  - **123. A Maneuver whose check is enabled with no Constellation named is a Relevant Check**, and
    opens the picker carrying the Maneuver, so Aid's roll is Aid's and its bonus is applied, not
    offered. The build sets it from an Effect that says "Relevant Check"; Aid, enabled by Mike
    during this build, ships with it set (verified live: the card reads "Aid", "Humanity +1
    condition").
  - **124. The hook point `modifiers` is generic.** The engine asks every registered kind at two
    moments (the check assembly, the Defense pass) and a kind answers for its own rules; a later
    kind that wants the same moment adds no engine code, and a new moment is still defined with the
    first kind that needs it (ruling 119 stands). Mike's question of the day, whether the
    automations are modular enough to tinker with one without touching the rest, is answered by
    construction: a kind is one file, and the dispatch knows no kind's name.
- **Humanity's cell was not written; the four lines are Mike's to paste.** Excel held
  `data/ancestries.xlsx` open, and the Human sheet has no Automation column yet. Add a column
  headed `Automation` (order free; the first word of the header wins) and paste into Humanity's
  cell, one line each:
  `bonus: +1 Condition to Aid if Human is Trained`,
  `bonus: +2 Condition to Aid if Human is Expert`,
  `bonus: +3 Condition to Aid if Human is Master`,
  `bonus: +4 Condition to Aid if Human is Legendary`.
  Then `sync_content.cmd` and Sync content in the open world. Until then no cell in the book uses
  the kind, every `system.rules` is still `[]`, and the build's summary says so (`automation: no
  rules (1 kind defined, none in use)`). "Expert in Human" is the Origin's rank: the three
  Ancestry Roots pool one rank, which `proficiency("human").rank` already returns.
- **What a cell may hold now.** Blank, `#` comments, and `bonus` lines. Any other kind word fails
  the build with `unknown rule kind "<word>" (known kinds: bonus)`, naming the Constellation, the
  Talent and the line, and the loop stops before the sources are written; a `bonus` line the kind
  refuses fails it with the kind's own message. The same lines typed into a world Item's textarea
  save, show their summary or their red row, and reach the actor's index on the next prepare.
- **Adversaries are untouched.** The npc branch of the check engine returns the GM's flat bonus
  as before, and `SwNpcData`'s Defenses are the Thresholds the GM typed, with no modifier pass to
  fold a rule into; a `bonus` rule on an adversary's action is indexed and read by nothing. The
  players own the dice in STARWROUGHT, and an adversary Threshold is the GM's to type.
- **Thresholds move with the Defense pass.** A bonus to a Defense is folded into the Defense's
  own modifiers at prepare, so the number on the sheet, the Skills grid's cell, a Defense roll and
  an Initiative rolled with Awareness all read it once. A bonus to a Skill Constellation reaches
  the roll, the roll dialog's list, the card, the Skills grid cell and the Relevant Check picker's
  numbers through `SwCheck.previewTotal`, and an Initiative rolled with that Constellation (ruling
  111). A Maneuver-targeted bonus reaches the Maneuver's own roll, and the dialog of any other
  check as an offer; it has no Threshold to move.
- **Verified**, in the open test world on the GM's client after `build_all.mjs --content` and Sync
  content: the self-test's 56 checks; a throwaway workbook's `bonus: +2 Situation to Stealth if
  Sync Test is Trained` built onto its Talent (`automation: 1 rule on 1 document (1 kind in use)`),
  carried by Sync content, indexed on Hrolda under `bonus`, her Stealth preview up by 2 and the roll
  dialog listing "Measured Step +2" beside Load Strain; the four Humanity lines typed into her
  copy's textarea parsed through the client resolver to `to.type "action"` with no error, the sheet
  panel reading them back, `rulesOfKind("bonus")` five entries; a plain Stealth check offering
  "Humanity: Aid +1" unticked with its hint and applying nothing; Aid from the pack opening the
  Relevant Check picker with Athletics at +5 (Humanity in it), rolling as "Aid" with "Humanity +1
  condition" among the card's modifiers and nothing offered, the card's flags carrying no offers;
  `bonus: +1 Condition to Guard if Human is Trained` moving Guard from 14 to 15 on the sheet and in
  `previewTotal` for a Defense roll and a Defense-as-check alike, the Expert line silent at Trained,
  and Frightened 1 bringing it back to 14 with both Condition entries listed; `-1 Gear to Athletics`
  taking the Athletics preview from 4 to 3; the error path printing every message as written
  (`write Condition, not status`, `a bonus of 0 does nothing`, `"Aidd" names no Constellation or
  Maneuver`, `"Aid" is not a Constellation`, the `if ... is` shape, the Lore refusal) while `-2 gear
  to stealth` and `+1 Condition to Spear & Polearm Fighting if Melee is Trained` parsed beside
  them; clearing the cell clearing everything; then the throwaway content removed, the loop rerun
  clean, the world resynced (the test Constellation and its Talents gone, Aid in the pack), and the
  web app's smoke test SMOKE CLEAN.
- **What the release touched, and what it left.** New: `module/rules/kinds/bonus.mjs`, and
  `packs/_source/actions/aid_30d830c3ca03647e.json`, Aid's first shipped source, there because
  Mike enabled the row and not because a cell uses the kind. Changed:
  `module/rules/kinds/index.mjs`, `module/rules/engine.mjs`, `module/rules/README.md`,
  `module/dice/check.mjs`, `module/data/actor.mjs`, `module/documents/item.mjs`,
  `module/documents/actor.mjs`, `module/helpers/content.mjs`, `templates/item/details.hbs`,
  `lang/en.json`, `assets/build_foundry.mjs`, `assets/test_rules.mjs`, the three stamps, this
  file, `FEATURES.md`, `CLAUDE.md`, `data/README.txt` and `automation-plan.md`; by Mike's hand,
  `data/maneuvers.xlsx` (Aid's row) and `assets/actions.json` with it, and `data/actions.xlsx`
  deleted. Untouched: the grammar module, the converter's logic (its comments now describe one
  actions workbook), every spreadsheet cell but Aid's row (Humanity's included), the web app's
  code (its Aid text is unchanged, since the sheet's Aid moved as it was), the Constellation
  Compendium docx, the roster, the attack flow, the damage pipeline, conditions, movement, the
  auras on the map, the handbook and `data/SYNC.json`. No document id moves; the shipped pack
  sources that change are Aid's, new, and the four Encounter Mode folders' `sort` (Watching,
  Deceiving & Helping now ships a row, so the sheet folders are numbered from it), and nothing
  else changes until a cell uses the kind.
- The handbook's v4.10 loose ends stand in v4.15 as 0.6.3 listed them; `CLAUDE.md` carries the
  list. `Starwrought_Players_Handbook_v4.16.docx` is on the shelf, untracked and unsynced, as the
  0.7.2 entry says, and `build_all.mjs` reports the drift until that sync, which is a later
  release's; in content mode it is a warning and the run goes on.

---

## 0.9.0 (2026-10-03): Player's Handbook v4.15

Built from Player's Handbook v4.15, unchanged: no rule moved, so `data/SYNC.json` is untouched and
the handbook's loose ends stand where 0.8.0 left them. The release is **the automation framework**,
the second half of what Mike asked for after the content loop (Mike, 2026-10-03: "I'd like an
Automation field in the data .xlsx files. And based on what is in there, when I run
sync_content.cmd (or when you run it as part of a build), it will create the Foundry VTT automation
code. However, I want to make sure the Foundry VTT automation code is well-built. For example, if I
create an automation syntax for the Torchbearer 15' aura, we should create the syntax that will
work for OTHER auras, too, without additional coding."), built to his second instruction and no
further: "Important - do NOT survey the talents yet or build ANY of the automation hooks. just
build the framework. we will build automation syntax hooks one at a time." So this is the skeleton
only, and **it does nothing in play yet.** An Automation column on every Talent sheet (the action
sheets had one) holds one rule per line, `kind: arguments`, in a small grammar that lives in the
system (`module/rules/grammar.mjs`) and is pure enough for Node to import, so `build_foundry.mjs`
parses every cell at build time into rule data on the Item (`system.rules`) and the client parses
the same text identically for the Item sheet; rule kinds are plug-ins with one contract in a
registry that is empty (`module/rules/kinds/index.mjs`); and the Actor indexes every owned Item's
rules (`system.rules { all, byKind, unknown }`, `actor.rulesOfKind(kind)`) for engine hooks that
do not exist yet. No kind is implemented, no hook is wired into a roll, the attack flow, damage, a
condition, movement or an aura, and no Talent's text was read: every non-comment line in a cell is
"unknown rule kind" today, which the build refuses and the sheet marks. Kinds come one at a time
with Mike, each with its hook, its test, its line in `data/README.txt` and its docs; the first is
the aura, for Torchbearer, and it will serve every aura in the book. The design record is
`automation-plan.md` in the project root. A minor bump for a framework: three new modules, a
self-test, a new `automation` field on the Talent and the Constellation and a `rules` array on three Item types, all
with defaults and no migration. The decisions are rulings 118 to 120,
continuing the 0.8.0 entry's 117 (see Notes). `Starwrought_Players_Handbook_v4.16.docx` is still
on the shelf, untracked and unsynced, as 0.8.0 said; `build_all.mjs` reports the drift until that
sync, which is a later release's, and in content mode goes on (ruling 115).

### Added

- **The Automation column on the tree sheets** (`xlsx_to_trees.py`). Every Talent sheet may carry
  an `Automation` column beside `Aura` and `Enabled?` (column order free; the first word of the
  header wins, as for every column). The converter copies a non-empty cell's text through as
  `automation` on the Talent node, exactly as the action sheets' column already travelled, and
  parses nothing: the grammar lives in the system, and Python never holds a second copy of it
  (ruling 120).
- **The grammar** (`module/rules/grammar.mjs`, new; ruling 120). One rule per line: the kind word
  (everything up to the first `:` or whitespace, lower-cased), then its arguments, trimmed; the
  colon optional when there are none; blank lines ignored; a line beginning with `#` a comment.
  `parseAutomation(text, context)` returns `{ rules, errors }`: each rule `{ kind, line, text,
  ...data }` with `data` whatever the kind's `parse` returned, each error `{ line, text, message }`
  with a message a game designer can act on (`unknown rule kind "aura" (no rule kinds are defined
  yet)` while the registry is empty, `known kinds: a, b, c` once it is not; a kind's own
  `RuleSyntaxError` with its line; any other throw caught into an error line, never a crash).
  `summarize(rule)` gives the kind's one-line summary, or the error text, or `unknown rule kind`.
  The shared helpers a kind may use are `splitArgs(text)` (commas outside quotes) and
  `keyValues(parts)` (`key=value` pairs), and nothing more until a kind needs it. No Foundry global
  at module scope and no i18n inside: Node imports it as `build_foundry.mjs` imports `config.mjs`,
  and the sheet localizes around it.
- **The kind registry, empty** (`module/rules/kinds/index.mjs`, new; ruling 119). `KINDS`,
  `registerKind(def)`, `kindOf(word)`, `knownKinds()`. A kind is one file in `module/rules/kinds/`
  exporting `{ id, aliases, parse(args, context), summary(rule), hooks }`: its word (lower-case,
  letters and hyphens), the other words accepted before the colon, its argument syntax and
  validation (a plain object returned, or `RuleSyntaxError` thrown, with `{ itemName,
  constellation, itemType, line }` to hand for the message), its summary line for the sheet, and
  the engine hook points it speaks at, empty in 0.9.0 and defined one at a time with the kind that
  needs them. `registerKind` refuses a definition missing `id`, `parse` or `summary`, or whose id
  or alias is already taken. The index registers nothing; a comment names the first kind to come,
  an aura for Torchbearer, and says it is not here. `module/rules/README.md` (new) is "Adding a
  rule kind", step by step: the file, the contract, the registration, the checks in
  `assets/test_rules.mjs`, the line in `data/README.txt` naming the kind's syntax, the engine hook
  (where it would be wired, and that it is defined with the kind), the docs (CHANGELOG, FEATURES),
  and the content loop that carries it (a kind's code ships with the system; a cell that uses it
  reaches an open world through Sync content).
- **The rule index on the Actor** (`module/rules/engine.mjs`, new). `collectRules(actor)` walks the
  owned Talent, action and Constellation Items (a Constellation Item may carry rules one day),
  reads each one's `system.rules`, and returns `{ all, byKind, unknown }` of `{ rule, item }`
  pairs, with an error entry, or a rule whose kind the registry lacks, sorted into `unknown` with
  its reason; pure over the documents, no side effects; `rulesOfKind(actor, kind)` beside it.
  `SwCharacterData` and `SwNpcData` set `this.rules` from it first thing in `prepareDerivedData`,
  before the Constellations, and `SwActor#rulesOfKind(kind)` is the engine's `rulesOfKind` with
  `this`: the word is trimmed and lower-cased and an alias resolves to its kind's id, as in a cell;
  the answer comes from `system.rules.byKind` when the data model prepared an index, else from the
  Items on the spot (a party has no `SwActorData` and holds loot only, so it answers `[]`); and the
  result is always an array, so a kind's engine hook can later iterate it without a guard and
  without walking the Items. Nothing reads them yet, and the code says so.
- **The parse at build time** (`build_foundry.mjs`; ruling 118). For every Talent node and every
  action with Automation text, the build parses the cell with the system's own grammar, passing
  `{ itemName, constellation, itemType, source }` for its messages (the action's sheet standing in
  for the Constellation). Any error fails the build with one line per error, `automation:
  <Constellation> / <Talent>, line <n>: <message> ("<text>")`, so `sync_content.cmd` stops naming
  the cell before the sources are written, as a bad Aura cell stops the converter; otherwise the
  document carries `system.automation` (the text) and `system.rules` (the parsed rules). The run's
  summary gains `automation: N rules on M documents (K kinds in use)`, which today reads
  `automation: no rules (no rule kinds are defined yet)`. The content hash covers `system`, so a
  changed cell changes the hash and the open world syncs it like any field (ruling 120).
- **The data.** `SwTalentData` and `SwConstellationData` gain `automation` (a string; the action
  model has had it since the column arrived) and `SwTalentData`, `SwActionData` and `SwConstellationData` gain `rules` (an
  array of objects, initial `[]`). Each derives `ruleLines` for the sheet in `prepareDerivedData`,
  through the grammar: one entry per stored rule with the kind word, the line, the text, the kind's
  summary and an error, which is the stored error, or "unknown rule kind" when the registry does
  not know the word. Every Talent, action and Constellation source carries `rules: []` after a
  clean build.
- **The Item sheet's Automation panel** (`templates/item/details.hbs`) shows for Talents and
  Constellations as well as Maneuvers: the textarea, editable where the sheet is, then an **As
  read** list, one row per rule with the kind word in a tag and the summary, and a red row with the
  message for an error or an unknown kind. An empty list says "No rules (the framework has no rule
  kinds yet; they are added one at a time)". The rows' strings are under `STARWROUGHT.Rules.*`,
  and the panel's title and hint (`STARWROUGHT.Section.automation`, `STARWROUGHT.Hint.automation`)
  are reworded to the framework: one rule per line, `kind: arguments`; a `#` line is a comment.
- **A GM's edit saves and is marked, never refused** (`SwItem._preUpdate`; ruling 118). When
  `system.automation` changes on a world Item or an owned copy, the Item parses the new text and
  writes `system.rules` as the parsed rules plus an `{ error, line, text }` entry per line that did
  not parse, so the text always saves, the sheet shows what is wrong, and an engine can skip the
  line. The build never writes an error entry, because the build fails instead.
- **`assets/test_rules.mjs`**, a self-test of the framework, run by `build_all.mjs` in every step-running mode (`--check` runs none)
  (content mode included) as the step `test_rules`, right before `build_foundry`. It registers a
  throwaway kind in process (`test-only`; never shipped) and checks that blank and comment lines
  parse to nothing, an unknown kind is one error naming the word and the line, the throwaway kind
  parses its arguments and `summarize` prints its summary, a kind that throws `RuleSyntaxError`
  yields an error line and no crash, `registerKind` refuses a duplicate id and a definition without
  `parse`, and `collectRules` over a fake actor-like object (a plain `{ items: [...] }` with
  `system.rules`) indexes by kind and sorts errors and unknowns. Exit 1 names the failing check;
  success prints "rules framework: N checks passed".
- **`automation-plan.md`** in the project root: the framework's design record in
  `party-sheet-plan.md`'s voice, with Mike's words, the design, the data, the contract, how a kind
  is added, what was deliberately not done and why, the backlog as Mike framed it, and the
  decisions that are his.

### Changed

- **`data/README.txt`** names the Automation column on the tree sheets (one rule per line, `kind:
  arguments`, `#` comments, no kinds yet so any other line stops the build naming the cell, kinds
  added one at a time and each named there with its syntax when it lands), and the action sheets'
  Automation is the same column now, no longer prose. Its ADDING CONTENT section says what a bad
  cell does to the loop: it stops before the sources are written.
- **`FEATURES.md`** gains section 7, "Automation: the framework", before the content loop (now
  section 8; "What it deliberately does not do" is 9), and `CLAUDE.md` a standing paragraph of the
  same name with the rule that kinds are added one at a time with Mike, each with its hook, its
  test, its README line and its docs.
- **Every `ArrayField` in the system's data models now takes its initial value from a function**
  (`initial: () => []`), never a literal array. Foundry hands one literal to every document whose
  source lacks the field and, since v13, updates an `ArrayField` in place to keep its identity, so
  the literal `[]` on the new `rules` field made seven of Hrolda's Talents share one array: an
  unknown kind typed into one Talent's textarea appeared on all seven until the page reloaded (the
  0.9.0 live test). `traits`, the party's `members` and the road roll's `modifiers` carried the same
  latent hazard and take the function now; nothing stored changes.
- **`build_all.mjs`** runs `test_rules` as a step in every step-running mode (`--check` runs none), before `build_foundry`, so a
  framework that cannot pass its own checks never builds the packs.
- The stylesheet gains the As read list in the sheet's idiom.
- The version stamps read 0.9.0 in all three places: `system.json`, `SYSTEM_VERSION` in
  `config.mjs` and `--sw-css-version` in the stylesheet. No migration step: `automation` and
  `rules` have defaults, so a Talent written before 0.9.0 reads as a blank cell with no rules.

### Notes

- **The rulings, 118 to 120**, the brief's three for the framework, numbered on from the 0.8.0
  entry's 117.
  - **118. The cell is data, not code.** An Automation cell is one rule per line in a small grammar
    that the build parses into rule data on the Item and the client reads with one engine; nothing
    generates JavaScript from a cell. A line the grammar does not know stops the build naming the
    Constellation, the Talent and the line, as a bad Aura cell does; the same line on a world Item
    edited in Foundry saves and is marked on the sheet, never thrown on.
  - **119. Rule kinds are plug-ins with one contract, added one at a time.** A kind is one file:
    its word, its argument syntax and validation, its summary for the sheet, and the engine hooks it
    speaks at, defined with it and not before. The framework ships with none (Mike, 2026-10-03: "do
    NOT survey the talents yet or build ANY of the automation hooks. just build the framework. we
    will build automation syntax hooks one at a time"). A kind serves every Talent that uses its
    word: the aura that will serve Torchbearer serves every aura in the book.
  - **120. One grammar in one place.** The grammar module is the system's, pure enough for Node to
    import, so the build and the client parse a cell identically and the converter carries text
    only. The content loop carries a cell's rules to an open world as it carries any field, and the
    copies refresh overwrites an owned copy's rules from the source, since the cell is the author.
- **No kinds, no survey, by instruction; the first kind is the aura.** Nothing in this release
  reads a Talent's Effect, and no cell in `data/*.xlsx` was filled in: the survey of which Talents
  want which kinds was not made, because Mike said not to make it yet, and the first kind was not
  built, because he said the kinds are built one at a time. Mike's own example sets the order: the
  aura, for Torchbearer Human's 15 feet, written so that it serves every aura in the book without
  more code (ruling 119); the `Aura` column (0.5.1) already draws the ring on the map, and what the
  aura kind adds is the effect inside it. Each kind that follows is one file, its hook defined with
  it and wired nowhere before, its checks in `test_rules.mjs`, its line in `data/README.txt` and its
  prose here and in `FEATURES.md`; `module/rules/README.md` is the recipe.
- **"Create the Foundry VTT automation code" is read as rule data, not generated code** (ruling
  118). A cell that produced JavaScript would put the rules in two places and make every Talent a
  program to review; a cell that is data is parsed once, by one grammar, into one shape the engine
  reads, and the engine is the only code. That is also what makes Mike's "work for OTHER auras,
  too, without additional coding" true by construction: the kind owns the word, and every cell
  that uses the word is served by it.
- **What a cell may hold today.** Blank, or lines beginning with `#`. Any other line fails the
  build with `unknown rule kind "<word>" (no rule kinds are defined yet)`, which is the framework
  working as designed, not a bug: the error names the Constellation, the Talent and the line, and
  the loop stops before the sources are written, so the open world never sees a half-built set.
  The same line typed into a world Item's textarea saves, shows a red "unknown rule kind" row, and
  lands in the actor's `system.rules.unknown`; `rulesOfKind("aura")` returns `[]`; nothing else
  changes.
- **The copies refresh overwrites an owned copy's Automation and rules from the source** (ruling
  120). A Talent on a sheet whose textarea a GM edited diverges from its compendium source; the
  next Sync content with the copies box ticked writes the source's `system.automation` and
  `system.rules` over it, as it writes every field but the character's own, because the cell is
  the author. Whether an edited copy's Automation should instead survive a refresh is Mike's call,
  and is recorded in `automation-plan.md` with the other two decisions that are his: the first
  kind's syntax, and whether the web app and the Constellation Compendium docx should print the
  cell, which neither does today.
- **What the framework touched, and what it left.** New: `module/rules/grammar.mjs`,
  `module/rules/kinds/index.mjs`, `module/rules/engine.mjs`, `module/rules/README.md`,
  `assets/test_rules.mjs`, `automation-plan.md`. Changed: the converter's header map and node, the
  Foundry build's Talent and action builders and its summary, `build_all.mjs`'s steps, the Talent,
  action and Constellation data models, the Item document's `_preUpdate`, the character and
  adversary data models' prepare and the Actor document, the Item sheet and its template, the
  language file, the stylesheet and the three stamps. Untouched: every roll, the attack flow, the
  damage pipeline, conditions, movement, the auras on the map, every spreadsheet cell, the web app,
  the Constellation Compendium docx, the roster, the handbook and `data/SYNC.json`. No document id
  moves; every pack source gains `rules: []`, and every Constellation source `automation: ""`
  beside it, so the next Sync content lists every Talent, action and Constellation as an update,
  which is the fields being written and nothing more.
- The handbook's v4.10 loose ends stand in v4.15 as 0.6.3 listed them; `CLAUDE.md` carries the
  list. `Starwrought_Players_Handbook_v4.16.docx` is on the shelf, untracked and unsynced, as the
  0.7.2 entry says, and `build_all.mjs` reports the drift until that sync, which is a later
  release's; in content mode it is a warning and the run goes on.

---

## 0.8.0 (2026-10-03): Player's Handbook v4.15

Built from Player's Handbook v4.15, unchanged: no rule moved, so `data/SYNC.json` is untouched and
the handbook's loose ends stand where 0.7.5 left them. The release is **the content loop** (Mike,
2026-10-03: "for the next part of the build, I want the ability to add to any of the data
spreadsheets and run a command or a script to incorporate those into the Foundry VTT module. They
don't need automation... we will work on an automation framework after this part. (and add them
into the local web app)"). One command, `node assets/build_all.mjs --content`, or a double-click on
`sync_content.cmd` in the project root, converts the spreadsheets, rebuilds the web app and the
Constellation viewer, renders only the plates whose Constellation changed or is new, writes the
Foundry pack sources with a content hash on every document and an index of them all, and runs the
style check; it never compiles the LevelDB packs and never stops for handbook drift. Then, in the
open Foundry world, a **Sync content** tool (Settings > STARWROUGHT > Sync content, offered to the
GM at load when the index on disk is newer than what the world last synced) diffs the index
against the compendia by document id and content hash, shows what would be created, updated and
deleted, by name, and applies it with the packs unlocked for the moment of the write, no restart.
Through 0.7.5 a content change meant stopping Foundry, building, starting Foundry and relaunching
the world, because the compile fails while Foundry holds the packs open; that is the part removed.
A minor bump for a new tool, two hidden world settings with a settings menu, and a pipeline mode;
no data model moves and no migration, since the hash is a flag and the settings have defaults. The
decisions are rulings 115 to 117, continuing the 0.7.5 entry's 114 (see Notes). The content loop
is the first half of what Mike asked for; the automation framework is next.
`Starwrought_Players_Handbook_v4.16.docx` is still on the shelf as this ships, untracked and
unsynced; `build_all.mjs` reports the drift until that sync, which is a later release's, and in
content mode reports it as a warning and goes on (ruling 115).

### Added

- **`node assets/build_all.mjs --content`**, the content loop's one command (ruling 115). It runs
  `xlsx_to_trees`, `inject`, `render_constellations --changed`, `build_foundry --no-compile` and
  `check_style --quiet`, in that order, and skips `sheet_gen`, `build_phb` and
  `build_features_docx`, saying so: the character sheets, the Constellation Compendium and the
  features docx are release outputs, not content. The version-stamp check runs as it always has (a
  repository invariant, not a handbook matter). The drift check runs too, but in content mode its
  report prints under a "HANDBOOK DRIFT (a warning in content mode)" banner and the run exits 0,
  because adding a Talent to a sheet is not a handbook sync; a failing step still exits 1. The
  closing line: "Content rebuilt: the web app and the viewer are current (reload the browser tab);
  in Foundry, sync the open world from Settings > STARWROUGHT > Sync content." `--content` with
  `--skip-slow` or `--check` is refused ("--content is its own mode"). **`sync_content.cmd`** in the
  project root is the same command for a double-click: it changes to its own folder, runs the
  build and pauses so the window stays open to be read.
- **A content hash on every pack document, and an index of them** (`build_foundry.mjs`; ruling
  116). Every Item and Folder the build writes carries `flags.starwrought.contentHash`: the first
  16 hex characters of the SHA-1 of `JSON.stringify` over a canonical object (keys sorted
  recursively, so the hash is stable across runs and across the order the code assembles fields),
  `{ name, type, img, system, folder, sort }` for an Item and `{ name, type, folder, sorting, sort,
  color }` for a Folder, set once the document is complete. `writeSources()` then writes
  `packs/_source/index.json`: `stamp` (the ISO time of the build, different every run), `build`
  (a SHA-1 over every pack's document hashes in id order, so it changes only when content does;
  the Foundry side compares `build`, and a rerun with nothing changed syncs nothing), `system`
  (the manifest version) and, per pack, its documents and folders, each with `_id`, `name`, `type`,
  `file` (the path relative to `packs/_source/<pack>/`) and `hash`. Foundry serves it as a static
  file under `systems/starwrought/`. Every id and key is what it was: document ids still hash the
  pack and the key, so a document keeps its UUID on every sheet across the change. With
  `--no-compile` the run closes with "Sources and index written. In an open Foundry world:
  Settings > STARWROUGHT > Sync content (the GM is also offered it at load). The compendia on disk
  are compiled when the full pipeline runs with Foundry closed."; the lock-detection message on a
  compile that finds Foundry holding the packs stays.
- **Plates rendered only when their Constellation changed** (`render_constellations.py
  --changed`). A sidecar, `assets/constellations/.plates.json`, maps each plate file to the SHA-1
  of its tree's canonical JSON (the whole tree entry from `trees.json`, keys sorted). With the
  flag the renderer draws only the plates whose hash differs or whose PNG is missing, prunes the
  plates of trees that are gone as before, rewrites the sidecar and prints "rendered: N plates (M
  unchanged)"; without it everything renders as before and the sidecar is still written, so the
  first `--content` run after a full build has hashes to compare.
- **Sync content** (`module/apps/content-sync.mjs`, `templates/apps/content-sync.hbs`; ruling
  116). A GM-only application, one instance, under Settings > STARWROUGHT > Sync content
  (`game.settings.registerMenu`, restricted, the `fa-solid fa-rotate` icon) and as
  `game.starwrought.syncContent()` for a macro. It fetches the index (cache-busted with the clock;
  a notice and nothing more when the file is absent, as on an install that never ran the 0.8.0
  pipeline) and builds **the plan**: for every pack the index names that
  `game.packs.get("starwrought.<pack>")` resolves, the pack's own index with the content hash, the
  folder and the type, and its folders; **create** is every index id the pack lacks, **update**
  every id whose stored hash differs from the index's or is absent (a pack compiled before 0.8.0
  carries none, so the first plan after upgrading lists every document as an update, which is
  the hashes being written and nothing more), **delete** every pack id the index no longer names,
  and the same three for folders; a name on every entry so the plan reads; a pack the index names
  that the world lacks is listed as skipped; `plan.empty` when there is nothing to do, with
  `plan.build` and `plan.stamp` from the index. **The window**: the index's `stamp` as a date and
  time, the stamp the world last synced, the `build` as a short hash; a table per pack with the
  three counts and three collapsible lists of names; the copies line with its checkbox; Refresh
  plan, Sync and Close; the buttons disabled and a progress line while it applies, and the result
  in place of the plan after. An empty plan says "Nothing to sync: the compendia match the sources
  built {when}." Every string is under `STARWROUGHT.Content.*`.
- **Applying the plan.** Per pack, inside one try/finally so a pack is never left unlocked: the
  lock state remembered, `pack.configure({ locked: false })`; folders first, each needed one's
  JSON fetched from `systems/starwrought/packs/_source/<pack>/<file>` with `_key` stripped,
  `Folder.implementation.createDocuments(..., { pack, keepId: true })` and `updateDocuments` for
  the changed; then the Items the same way, `createDocuments` with `keepId` so the UUID the
  sources chose is the UUID the world gets, `updateDocuments` with `recursive: false, diff: false`
  so a key the source dropped leaves the stored document rather than lingering, and
  `deleteDocuments` for the stale; folders deleted last; the lock restored. Everything is counted.
  Then the world settings `contentBuild` and `contentStamp` take the plan's `build` and `stamp`,
  `reloadContentIndexes()` refreshes what the system read at init, every open sheet
  (`foundry.applications.instances` with a `document`) re-renders so lists catch up, and one
  GM-whispered card with the counts (`cardHtml`, the system's idiom, speaker none, whispered to
  `ChatMessage.getWhisperRecipients("GM")`) is posted so there is a record.
- **Refresh the characters' copies** (ruling 117), a checkbox on the plan, ticked by default once
  the world has synced before (unticked on a world's very first sync, when no copy carries a hash
  and every one would be rewritten) and disabled when there is nothing to refresh. For every world
  Actor (character, adversary and party alike; an unlinked token's synthetic actor is skipped),
  for every embedded Item of a type the packs carry, the source is found by
  `_stats.compendiumSource` or `flags.core.sourceId` naming
  `Compendium.starwrought.<pack>.Item.<id>`, else by type and name (case-insensitive) in the
  index. If the copy's own `flags.starwrought.contentHash` differs from the index's or is absent,
  the copy takes the source's `name`, `img` and `system` with the fields that are the character's
  own written back from the copy where the type has them (`system.quantity`, the carry
  `system.state`, a shield's `system.raised`, a Talent's `system.choice.value`, a weapon's
  `system.style`, `twoHands` and `versatileActive`, an action's adversary `attack` block, a
  consumable's `uses`, and a Lore instance's placement: the Constellation a Lore Talent was cloned
  into, the slug and name of a Lore (X) Constellation Item); anything else edited by hand on the
  copy is lost; and the hash; applied per Actor with
  `actor.updateEmbeddedDocuments("Item", updates, { recursive: false, diff: false, swAnnounced: true })`,
  so the copy keeps its `_id` and the Adjusted card says nothing. The plan shows "N copies on M
  characters would be refreshed" before the GM ticks; the result counts per Actor and names them.
- **The offer at load.** On the GM's client, in the ready hook after the migration: the index is
  fetched and its `build` compared with the world's `contentBuild`. When they differ the plan is
  computed; an empty plan records the build and stamp silently, so a fresh world whose compiled
  packs already match the sources is never nagged; otherwise a `DialogV2.confirm`: "The content
  on disk was rebuilt {when} and differs from this world's compendia: {n} to create, {m} to update,
  {k} to delete. Open Sync content?" Yes opens the tool; No does nothing, and the question returns
  at the next load. Any error logs and moves on, and the world loads regardless.
- **`reloadContentIndexes()`** in `module/helpers/content.mjs`: empties the Constellation registry
  (a register call adds or overrides and never removes, so a Constellation the sources dropped
  would otherwise stay on offer in every picker until a page reload), refetches
  `content/constellations.json` and `content/sync.json` (cache-busted), re-registers the
  Constellations and calls `refreshConstellationRegistry()`, then `invalidateBasicActions()`,
  `invalidateChassisIndex()` with `loadChassisIndex()`, and `invalidateExplorationActivities()`
  from `helpers/party.mjs`, so the Basic Maneuvers panel, the wizard's cards and the party's
  Activity lists read the synced content without a reload of the page.

### Changed

- **`build_all.mjs`** gains the `--content` mode, and its usage block names it beside `--check`,
  `--skip-slow` and `--accept-phb`; the full run is what it was, LevelDB compile and drift gate
  included. It also stops trusting `python` on PATH: Mike's first double-click of
  `sync_content.cmd` resolved an interpreter without openpyxl and fell over at the first import, so
  the script now probes for the four modules the steps need (`STARWROUGHT_PYTHON` if set, then
  the project's `.venv`, then `python`, `py -3`, then every install the py launcher lists by
  path), runs every Python step with the first that has them, prints which in its header, and
  when nothing on the machine has them makes `.venv` in the project root and installs them there
  (the modules had been installed into one Windows account's user site, invisible to the PC's
  other account; a venv in the folder is shared by both). `.venv/` is gitignored.
- **`build_foundry.mjs`** keeps `_stats.systemId` on every document, writes `index.json` beside
  the sources from `writeSources()` and stamps the hash in `push()`, the one place every builder
  (`item()`, `folder()`, the rules journal and the macros) passes through once its document is
  complete, so the index lists every pack and every document (the journal's Languages, Exposed and
  Bind pages are built from the sheets and the roster, and must reach an open world too); nothing
  else in the build changes, and no id or key moves. `assets/package_system.mjs` now carries
  `packs/_source` into the release zip, so a system installed from a release has the index and
  the sources the in-game sync reads.
- **`config.mjs`** gains `CONTENT_INDEX_PATH` and `CONTENT_SOURCE_PATH` (where the index and the
  per-pack sources are fetched from), beside `SYSTEM_VERSION`.
- **Two hidden world settings**, `contentBuild` and `contentStamp` (strings), hold the build the
  world last synced to and when it was built, and the `contentSync` menu opens the tool; the
  Handlebars preloader lists the new template, and the stylesheet gains the `sw-content-sync`
  block, compact and in the system's idiom.
- **`data/README.txt`** opens with a new section, "ADDING CONTENT: the loop", before "Index
  columns" (add rows, sheets or a workbook; set `Enabled?` to Yes on what should ship; save;
  double-click `sync_content.cmd`; reload the web app; in Foundry take the Sync content offer or
  open it from Settings, read the plan, Sync), and its closing "To sync after editing" block names
  the two paths: the content loop above, and the full pipeline with Foundry closed for a release.
- The version stamps read 0.8.0 in all three places: `system.json`, `SYSTEM_VERSION` in
  `config.mjs` and `--sw-css-version` in the stylesheet. No migration step: the hash is a flag the
  first sync writes, and a setting never set reads as an empty string, which no `build` equals.

### Notes

- **The rulings, 115 to 117**, the brief's three for the content loop, numbered on from the 0.7.5
  entry's 114.
  - **115. The sources are the content; the compiled packs are a release artifact.** A content
    change is finished when the spreadsheets, the web app and the pack sources agree and the open
    world has synced; the LevelDB compile is for a release or a fresh install, done with Foundry
    closed. `build_all.mjs --content` reports handbook drift as a warning and never stops for it,
    because adding a Talent to a sheet is not a handbook sync.
  - **116. The in-game sync is a diff by id and hash, shown before it is applied, and it deletes
    stale system documents by name.** Document ids hash the pack and the key, so a document keeps its
    id across builds and its UUID on every sheet; a content hash on every document
    (`flags.starwrought.contentHash`) says whether it changed. A document in a system pack that the
    sources no longer carry is stale and is deleted, listed by name in the plan first; a GM's own
    content belongs in the world, not in the system's packs, and the plan says so.
  - **117. Refreshing a character's copy keeps the character's state.** An owned Item whose source
    changed takes the source's name, image and system data, except the fields that are the
    character's own: `quantity`, the carry `state`, a shield's `raised`, a Talent's `choice.value`.
    The copy is found by its recorded compendium source, else by type and name in the index.
    Opt in, ticked by default, counted and named in the plan.
- **What the loop does not do.** The handbook, the Constellation Compendium docx, the PDFs and the
  compiled packs on disk are not touched by `--content`: those are the full
  `node assets/build_all.mjs`, run with Foundry closed, for a release. A fresh install reads the
  compiled packs it was shipped with before its first sync, and the release workflow still compiles
  them on a fresh checkout. Nothing in the loop acts on a Talent's Effect: the Automation column
  travels onto the Item as before and nothing reads it, and the automation framework is the next
  part of the build (Mike: "we will work on an automation framework after this part").
- **The first sync after upgrading writes hashes into the packs and, with the copies box ticked,
  rewrites every owned copy.** A world whose packs were compiled by 0.7.5 or earlier holds
  documents with no `contentHash`, so its first plan lists every document as an update with
  nothing to create or delete; applying it stamps the hash on each, the setting takes the build,
  and the second plan is empty. The characters' copies carry no hash either, so the same plan
  counts every owned Item on every world Actor that resolves to a source, and the box starts
  unticked for that reason: ticked, each copy is rewritten from the current source, keeping the
  character's own fields and losing any hand edit to the rest. A fresh world whose compiled packs
  came from the same build as the sources is recorded silently at load and never asked.
- **A GM's own content belongs in the world.** The plan deletes a stale system document by name
  and shows it before anything is applied (ruling 116); a Talent or weapon the GM wrote into one of
  the system's packs would be listed for deletion, since the sources do not carry it. The diff
  reads and writes the system's own packs alone: a world compendium of the GM's own is never
  touched, and world Actors are read only for the copies refresh, which the GM ticks.
- **The copies refresh is opt in and keeps the character's state** (ruling 117), and the copy
  keeps its `_id`, so nothing on the sheet re-links. The fields it preserves are the four named; a
  key the sources dropped leaves the copy as it leaves a pack document (`recursive: false, diff:
  false`), and a copy whose source cannot be found by its recorded source or by type and name is
  left alone and counted nowhere.
- **What the pipeline touched.** The pipeline itself: `build_all.mjs` (the mode),
  `build_foundry.mjs` (the hash, the index, the closing lines) and `render_constellations.py` (the
  sidecar and `--changed`), with `sync_content.cmd` new in the project root. No roster row,
  compendium page or web app table moves, and no document id changes; every pack source gains the
  hash flag, so the next full pipeline run with Foundry closed recompiles the packs on disk with
  it, and until then the in-game sync writes it into the open world's packs.
- The handbook's v4.10 loose ends stand in v4.15 as 0.6.3 listed them; `CLAUDE.md` carries the
  list. `Starwrought_Players_Handbook_v4.16.docx` is on the shelf, untracked and unsynced, as the
  0.7.2 entry says, and `build_all.mjs` reports the drift until that sync, which is a later
  release's; in content mode it is a warning and the run goes on.

---

## 0.7.5 (2026-10-02): Player's Handbook v4.15

Built from Player's Handbook v4.15, unchanged: no rule moved, so `data/SYNC.json` is untouched and
the handbook's loose ends stand where 0.7.4 left them. The release is phase 4 of the Party Sheet,
the last the plan has, built from part 10 of `party-sheet-plan.md` (Mike, 2026-10-02, after 0.7.4:
"go ahead with phase 4 too"): a **Downtime** panel at the foot of the On the road tab, with the
days the GM gives the party, the three Downtime Activities printed from the Actions pack's Downtime
Mode folder, a Train control per member that Flares a Constellation through the shared picker and
says on the card that it was training, and one line each saying Retrain and Provision are done by
hand. One new field (`system.downtime.days` on the party) with a default and one flag on the
character (`flags.starwrought.trainedAt`), so no world migration; no data moves, so a patch bump to
0.7.5. The decisions are rulings 112 to 114, continuing the 0.7.4 entry's 111 (see Notes). The
system runs ahead of the book on one clause of Table 96, carried as a tracked change in
`Starwrought_Players_Handbook_v4.15_downtime_proposal.docx` for Mike to accept or reject.
`Starwrought_Players_Handbook_v4.16.docx` is still on the shelf as this ships, untracked and
unsynced; `build_all.mjs` reports the drift until that sync, which is a later release's.

### Added

- **The Downtime panel** (plan, part 10; ruling 112). Below the member rows of the On the road
  tab, under its own heading, open to players as the rest of the tab is. Downtime is a panel, not
  a mode: the book's Downtime is days the GM gives and three Activities, and the panel prints both
  and runs nothing. **The days** are `system.downtime.days` on the party (`SwPartyData`; an
  integer, 0 or more, default 0), the GM's "you have ten days" (PHB P348: the GM typically tells
  you how many you have before the world begins to move quickly again), an input for the GM through
  the party form's own submit and a number for a player, with the P348 hint beside it. Nothing
  counts them down, spends them or refuses anything for want of them, and nothing is derived from
  them. **The Activities** are printed from the Actions pack's "Downtime Mode" folder
  (`downtimeActivities` in `module/helpers/party.mjs`: the category read off the Item, since the
  model does not flag it; folder order, then the Items' own sort, then by name; cached once per
  session exactly as `explorationActivities` is, a world action Item of the same name and category
  replacing the printed one, and `invalidateExplorationActivities`, which `starwrought.mjs`
  already calls on any unowned action change, clearing both caches, so no new hook), one row each
  with the name, the Duration from `system.requirements` as a tag (Retrain 1 month, Train 7 days,
  Provision 1 day) and the Effect from `system.description`. The panel holds no table of its own: a
  row Mike adds to the roster's hand-kept `downtimeActions` block ships through
  `build_foundry.mjs` and appears here with no code change, and an empty folder says so.
- **Train** (ruling 113; decision 14). Under the Activities, one entry per member (portrait, name,
  the Train anchor), live for the member's owner and for the GM and offered to nobody else (`train`
  in `helpers/party.mjs`, Owner permission checked first, a notice otherwise). It opens the shared
  Flare picker (`pickFlare(actor, { askReason: false })`: the Opened list, the "Show
  Constellations you have not opened" checkbox, and no reason field, since the reason is the
  training), and Cancel writes nothing. A pick lights that Constellation through the member's own
  `toggleFlare(slug, true, { trained: true })`, so the Flare card is posted as every Flare is,
  spoken by the member and public, with "Flared by seven days' training."
  (`STARWROUGHT.Flare.trained`) as its second line in place of the "Awarded by the GM" line; the
  Deferred reminder follows while the member holds a Deferred Talent Point, as it does on any lit
  Flare. Then the character records `flags.starwrought.trainedAt { level, milestone, time }`, the
  member's level and Milestone count as they stand and the clock (a flag, not schema, as the plan
  says; `trainedAt` reads it and `trainUsed` compares it; the write carries no card concern, since
  the Adjusted card has never watched flags). **The warning.** While the record equals the member's
  current level and Milestone count exactly, the Train control turns amber (`sw-train-used`) with
  "Train already used since the last Milestone" as its tooltip, and the card says so too when a
  second Train is taken anyway. It refuses nothing: the system prevents nothing anywhere else, and a
  GM may rule an exception. The next Milestone award (`awardMilestone`) makes the record stale by
  comparison, since the member's count has moved; nothing clears it, and a flag never written reads
  as never trained. A pick of a Constellation already lit lights nothing again and writes no Flare
  (`toggleFlare` now skips the empty update it used to issue), but the training line is still
  said, with "<name> was already Flared; nothing on the sheet changes." beneath it, so a Train is
  never silent. The road part already redraws on the member hooks, and a flag
  write is an `updateActor` on the member, so the amber mark appears as the card lands.
- **Retrain and Provision, by hand** (ruling 114). Each prints its row with one line under its
  Effect: Retrain's Talent Point is moved by dragging as today, and the restrictions (not out
  of the Origin Constellation, not a Root, not a Talent another Talent you own requires, not one
  that would lower a Proficiency Rank) are the player's and the GM's to honour; Provision's buying
  and selling, the half price and the uncommon-goods check are the table's. The system adds no
  control for either.

### Changed

- **`toggleFlare(slug, state, { reason = "", trained = false } = {})`** passes `trained` to the
  card, which prints "Flared by seven days' training." as its second line when it is set, the
  reason line staying for a GM's reason (both print if both are given), and a "Train already used
  since the last Milestone" note when the member's previous training still stands against their
  current count. One more change reaches every caller that passes `state` true: lighting a
  Constellation that is already lit now writes nothing (0.7.4 ran an empty update) and the lit card
  carries "<name> was already Flared; nothing on the sheet changes." (`STARWROUGHT.Flare.alreadyLit`),
  where 0.7.4 posted a plain Flared card. Train, the critical card's Flare button and the roster's
  GM award can all meet that case, since the picker lists a Flared Constellation; the sheet's Flare
  toggle (no `state`, so it always flips) and the chips that put a Flare out (`state` false) see no
  change.
- **`invalidateExplorationActivities`** clears the Downtime Activities cache beside the Exploration
  one, and its comment says so; the name stays, since the one call site in `starwrought.mjs` fires
  on any unowned action change and that is what both caches wait on.
- **The party sheet's road context** gains `downtime` (the days; the Activities shaped for the
  template with name, duration, description, slug and, on Retrain's and Provision's rows, the
  `byHand` line; one entry per member with `used` and its hints), and the sheet's actions gain `train` (owner or GM, the member
  resolved through `#memberFor`, permission re-checked before writing as the rest do). The Days
  input is the party form's own field, GM only; a player sees the number.
- **The stylesheet** gains the Downtime panel and the amber mark.
- The version stamps read 0.7.5 in all three places: `system.json`, `SYSTEM_VERSION` in
  `config.mjs` and `--sw-css-version` in the stylesheet. No migration step: `system.downtime.days`
  on a party defaults to 0, and a character with no `trainedAt` flag has never Trained.

### Notes

- **The rulings, 112 to 114**, the brief's three for the plan's part 10 and its decision 14,
  numbered on from the 0.7.4 entry's 111.
  - **112. Downtime is a panel, not a mode.** `system.downtime.days` on the party is the GM's "you
    have ten days" (PHB P348): an integer the GM types, shown to players, and nothing in the system
    counts it down, spends it or refuses anything for want of it. The three Downtime Activities print
    from the pack's Downtime Mode folder with their Duration and Effect, data first, so a row Mike
    adds to the roster's `downtimeActions` appears on the panel with no code change.
  - **113. Train lights a Flare through the shared picker, and the system remembers when.** A
    member's Train (the owner's or the GM's) opens `pickFlare` (the dialog the critical card and the
    roster's Flare award use) and lights the chosen Constellation through `toggleFlare`, whose card
    says "Flared by seven days' training" in place of the GM's reason line, so the Flare is said once
    as every Flare is. The character records `flags.starwrought.trainedAt { level, milestone, time }`
    (a flag, not schema, as the plan says). While that equals the member's current level and
    Milestone count the Train control warns "Train already used since the last Milestone" (an amber
    mark and the tooltip; the card too) and refuses nothing (decision 14: the system prevents nothing
    anywhere else, and a GM may rule an exception). The next Milestone award makes the record stale by
    comparison; nothing clears it.
  - **114. Retrain and Provision are done by hand.** Each prints its row and one line: Retrain's
    Talent Point is moved by dragging as today and the restrictions are the player's and the GM's to
    honour; Provision's buying and selling, the half price and the uncommon-goods check are the
    table's. The system adds no control for either.
- **The plan is complete.** The four phases of `party-sheet-plan.md` have shipped: phase 1 (0.7.0;
  rulings 91 to 95), phase 2 (0.7.1; 96 to 100), phase 3 and its second cut (0.7.2 and 0.7.3; 101
  to 110, with 111 in 0.7.4 from the road roll's question) and phase 4 (this release; 112 to 114).
  Each of the plan's sixteen decisions was built to the panel's recommendation by the phase that
  met it, decision 14 (warn, never refuse) by this one, and every one stays Mike's to overrule;
  `CLAUDE.md` lists them. Of its twelve handbook sentences, none is in an edition: items 4, 5, 6 and
  9 and decision 9's strike are in the on-the-road proposal, item 11 is in this release's downtime
  proposal, items 1, 2, 3, 7, 8 and 12 bear on phase 1 and are wanted, not needed, and item 10
  (shared loot and a common purse) is optional for phase 2 (decision 16). Nothing in the four phases
  is enforced: the Deferred count is a reminder with a number on it, a Talent drag is as unpoliced
  as before, the loot values nothing, the Travel Speed moves no token, the Fatigued gate locks a
  select and refuses a pick and nothing else, Begin the encounter rolls nothing, a road roll is kept
  as Initiative only while the GM leaves its box ticked, the days are a number, and Train warns.
- **The system runs ahead of the book on one clause, and says so here.** Table 96's Train row
  reads "You may benefit from Train only once between Milestones."; the system counts that for each
  character (the record is the member's, compared with the member's own level and Milestone count),
  which is what the plan's handbook item 11 asks the book to say.
  `Starwrought_Players_Handbook_v4.15_downtime_proposal.docx`, written by `assets/phb_propose.py`
  (`PROPOSALS["downtime"]`, from 4.15) as a Word tracked change under the author Claude, changes
  that cell alone: "only once between Milestones." to "only once between one Milestone and the
  next, counted for each character." A proposal is not an edition: the drift check ignores the name,
  `data/SYNC.json` is untouched because no edition changed, and the sync follows once Mike accepts
  into a numbered handbook. `Starwrought_Players_Handbook_v4.15_on-the-road_proposal.docx` stands
  beside it as 0.7.2 left it.
- **What phase 4 does not do.** Nothing counts the days: no clock, no calendar, no per-member day
  counters (the judge struck them), and nothing refuses an Activity for want of days. Train refuses
  nothing, a second time or a tenth: the warning is amber, a tooltip and a line on the card, and the
  GM's exception needs no override. There is no "already Flared this session" warning, which would
  need a history the system does not keep (struck). Retrain moves no Talent, since the drag is the
  move and the restrictions are a judgement about the character's sky; Provision buys and sells
  nothing, since the loot values nothing (ruling 96) and the uncommon-goods Threshold is the GM's.
  Nothing is enforced that the book leaves to the table.
- **No GM connected is needed for a Train.** The Flare and the flag are writes to the member's own
  Actor, which its owner may make, so a Train travels no socket, as an Activity pick does; the Days
  field is the GM's own write. Take and Give to the party still go to the active GM's client as
  0.7.1 left them.
- **What the pipeline touched.** Nothing: no roster row, pack document, compendium page or web app
  table moves. The three Downtime Activities already ship in the pack's Downtime Mode folder from
  the roster's `downtimeActions` block and are read as they are; `build_all.mjs` is run for the
  drift check and the version stamps alone.
- The handbook's v4.10 loose ends stand in v4.15 as 0.6.3 listed them; `CLAUDE.md` carries the
  list. `Starwrought_Players_Handbook_v4.16.docx` is on the shelf, untracked and unsynced, as the
  0.7.2 entry says, and `build_all.mjs` reports the drift until that sync, which is a later
  release's.

---

## 0.7.4 (2026-10-02): Player's Handbook v4.15

Built from Player's Handbook v4.15, unchanged: no rule moved in the book, so `data/SYNC.json` is
untouched. One rule moved in the system, on Mike's word. The 0.7.3 entry asked whether an
Initiative rolled with Stealth should take Load Strain as a Stealth check does; the answer (Mike,
2026-10-02): "Yes - ALL active modifiers for any roll should be applied even if that roll is used
for initiative." A patch bump; nothing stored changes, so no migration.

### Changed

- **An Initiative rolled with a Constellation carries every modifier that Constellation's check
  does** (ruling 111). `SwCheck`'s Initiative assembly for a Skill or Combat Style slug is now the
  check assembly for that slug (Attribute, Proficiency, the sheet's check adjustment, Frightened,
  and Load Strain where the check takes it: Stealth) with Initiative's own terms on top (the
  sheet's Initiative adjustment, the helm's penalty, the Combatant's typed modifiers). Through
  0.7.3 a Stealth Initiative took neither the check adjustment nor Load Strain, so a fighter in
  plate Avoiding Notice rolled a worse Stealth check than Stealth Initiative. The default Awareness
  Initiative is unchanged: it was already the Awareness check (the Defense's own modifiers, the
  helm among them) plus the Initiative adjustment. Every Initiative reader follows, since all of
  them ask the engine: the tracker's formula (`_getInitiativeFormula`), the check dialog
  (`rollInitiativeWithCheck`, the sheet's Roll Initiative, the grid's cell) and a kept road roll
  (`beginEncounter`, whose re-count of the die now lands where a fresh die with the same face
  would, Load Strain included).
- **The kept-roll card and the Begin dialog** no longer say that Load Strain comes off: the terms
  Initiative adds to a check are the helm where the check lacked it, the Scouts' bonus and the
  sheet's Initiative adjustment, and the strings name those three.
- The version stamps read 0.7.4 in all three places.

### Notes

- **Ruling 111** (Mike, 2026-10-02): "ALL active modifiers for any roll should be applied even if
  that roll is used for initiative." An Initiative rolled with a Constellation is a check in that
  Constellation and carries everything the check carries; Initiative's own terms go on top. The
  0.7.3 Notes' question is closed by it.
- Phase 4 of the Party Sheet (Downtime) takes the next number, 0.7.5. `Starwrought_Players_Handbook_v4.16.docx`
  is still on the shelf, untracked and unsynced; `build_all.mjs` reports the drift until that
  sync.

---

## 0.7.3 (2026-10-02): Player's Handbook v4.15

Built from Player's Handbook v4.15, unchanged: no rule moved, so `data/SYNC.json` is untouched and
the handbook's loose ends stand where 0.7.2 left them. The release is the second cut of phase 3 of
the Party Sheet, built from what Mike saw on the On the road tab after 0.7.2 (with a screenshot:
"in On the Road, the result of the rolls should be displayed. For example, I rolled Stealth for
Avoid Notice. Also, when the GM Begins the Encounter, they should be able to check a box or
something to use that roll."): a member's Activity roll, once made, is remembered on the character
and shown on their row as a chip, Say the plan prints it, and Begin the encounter asks the GM, one
checkbox per member whose remembered roll is in the Constellation their Activity rolls for
Initiative, whether to keep it as the Initiative roll, writing the total plus Initiative's own terms
onto the Combatant rather than having the die thrown twice. One new field
(`system.exploration.roll` on the character) with a default, so no world migration; no data moves,
so a patch bump to 0.7.3. The decisions are rulings 108 to 110, continuing the 0.7.2 entry's
numbering (see Notes). `Starwrought_Players_Handbook_v4.16.docx` is still on the shelf as this
ships, untracked and not synced here, as the 0.7.2 entry says; `build_all.mjs` reports the drift
until it is, and that sync is a later release's.

### Added

- **The remembered road roll** (ruling 108). `system.exploration.roll { slug, total, natural, time }`
  on `SwCharacterData`, defaults "" / null / null / null: the member's most recent check in the
  Constellation their Activity rolls now, wherever it was rolled (the road row's Roll, an Ask
  everyone card, a Skills grid cell, the character sheet's own Skill roll). It is recorded on the
  roller's own client from the `starwrought.check` hook (`rememberActivityRoll` in
  `module/helpers/party.mjs`, registered once at ready by `registerRoadHooks`, beside the
  Activities-cache invalidation), and only when the roller is a character the current user owns,
  the result's kind is "check", its Constellation is the one the Activity rolls now
  (`activityCheckSlug`: the Item's `check` slug, or the member's own pick for Investigate) and the
  result has a numeric total and its card was public (a blind or whispered roll is not written,
  since the chip is public, ruling 110). An Initiative or Attack roll is never recorded, nor a
  Defense rolled in answer to an Attack (the engine's kind "defense"), nor a check in another
  Constellation; a Defense rolled for its own sake arrives as a check from every entry point, which
  is how a Search's Awareness is remembered; and the attack flow's blind roller (`postCard: false`)
  never reaches the hook, which keeps its meaning of "a card was posted". The write carries
  `swAnnounced`, so no Adjusted card, and posts nothing of its own: the roll's card is the record
  of the die, and the field is a pointer to it with the total and the natural die on it (ruling
  110). `setActivity` clears it in the same update whenever the Activity or the Constellation
  changes, because a Search is not an Avoid Notice; otherwise it stands until a newer roll in the
  same Constellation replaces it, and Begin the encounter leaves it in place.
- **The chip on the row.** After the Initiative tag and before the Combatant chip, when a roll is
  remembered and its Constellation is still the one the Activity rolls now (`roadRoll`; a roll in a
  Constellation the Activity no longer rolls is stale and shown as nothing): a die, the
  Constellation and the total ("Stealth 17"), with the die and the time on hover ("Wren rolled
  Stealth 17 (d20 12) 3 minutes ago; it stands as the Initiative roll when the encounter begins,
  unless the GM unticks it", or, when the Activity rolls another Constellation for Initiative,
  "...; Initiative rolls Awareness instead"). The chip takes the Initiative tag's colour while the
  roll is usable for Initiative (its Constellation is the one `initiativeFor` names) and is dimmed
  when it is not; the time is "just now" under a minute, then "a minute ago" or "{n} minutes ago",
  "an hour ago" or "{n} hours ago", and "a day ago" or "{n} days ago". With the eight shipping rows every
  Activity that rolls now rolls the same Constellation for Initiative (Search Awareness, Look
  Harmless Guile, Avoid Notice Stealth, Investigate the pick), so the dim chip waits on a row whose
  two columns differ. Every client that can read the character sees it, as it sees the pick
  (ruling 110). The row's order is otherwise unchanged.
- **Say the plan prints it.** A member's line ends " Rolled Stealth 17 on the road." while a roll
  is remembered, and says nothing more when the roll is usable for Initiative: the Begin dialog is
  where that is asked.
- **Begin the encounter can keep a road roll as Initiative** (ruling 109). Before anything is
  written, Begin gathers the present members (a token on the viewed scene) whose remembered roll is
  in the Constellation their Activity rolls for Initiative and whose Combatant on the scene's
  unstarted Combat, if there is one, has not rolled (`keepableRolls`; no Combat or no Combatant
  counts as not rolled). When there are none, Begin runs as 0.7.2 built it, with no dialog.
  Otherwise a dialog (`DialogV2` under the party's dialog classes, so the 0.7.2 checkbox fix draws
  its boxes as glyphs) with an intro line and one checkbox per such member, ticked by default
  ("Keep Wren's Stealth 17 as Initiative"), and Begin and Cancel; Cancel writes nothing. Then
  `beginEncounter(party, { keep })`, `keep` the ticked members' uuids. The Combat, the Combatants
  and the two flags are written exactly as before; then, for each kept member whose roll is still
  usable and whose Combatants have no Initiative, the Initiative is the same die re-counted as an
  Initiative: the natural die plus the check engine's Initiative assembly for that Constellation
  (`SwCheck.previewTotal` with `kind: "initiative"`, static and pure) with the Combatant's
  modifiers and the typed extras the check itself carried (the dialog's situational entry, kept on
  the record as `exploration.roll.modifiers`) resolved in one typed-stacking pass, so a +2
  Situation entered for the Stealth check and a Scout's +1 Situation stack as the rule says,
  highest only. Against the check's own total that means the helm's penalty where the check did
  not carry it (an Awareness check does), the sheet's Initiative adjustment in place of its check
  adjustment, the Scouts' +1, and Load Strain coming off a Stealth check, since the engine's
  Initiative never takes it (the fresh die would not either; whether it should is a question for
  the book, see Notes). That number is written onto each of the member's unrolled Combatants with
  `combat.setInitiative`, so the tracker, the row's Combatant chip and the grid's Initiative cell
  read it as they read any rolled Initiative. The card's line for a kept member replaces "rolls
  Stealth for Initiative": "Wren keeps the Stealth 17 rolled on the road as Initiative." or, when
  the terms move it, "Wren keeps the Stealth 17 rolled on the road as Initiative, +1 for
  Initiative's own terms in place of the check's (the helm, the Scouts' bonus, the sheet's
  adjustment; Load Strain comes off, since Initiative never takes it): 18.", the delta signed;
  the Scout's Step line and the Defender's shield line follow as they do. An unticked member rolls
  fresh as before, a kept member has rolled as far as a second Begin is concerned and is left alone
  and named, and the remembered roll stays on the character afterwards. Nothing else about Begin
  changes.

### Changed

- **`setActivity` clears the remembered roll** in the same update when the Activity or the
  Constellation changes, so a chip never outlives the pick it was rolled for.
- **`beginEncounter(party, { keep = [] } = {})`** takes the uuids of the members whose road roll
  is kept; called with none it does what 0.7.2's did. `sayThePlan` appends the remembered roll to a
  member's line. The party sheet's `beginEncounter` action opens the keep dialog first when
  `keepableRolls` finds anyone, and calls straight through when it does not.
- **The party sheet's road rows** carry the member's remembered roll, shaped for the template with
  the name, the total, the die, the relative time, whether it is usable and the hover text; the
  road part redraws on the member's `updateActor` as it has since 0.7.2, so the chip appears as the
  roll's card lands.
- **`registerRoadHooks`** in `module/helpers/party.mjs` is called once from `starwrought.mjs` at
  ready and registers the one `starwrought.check` listener; nothing else listens for the record.
- The version stamps read 0.7.3 in all three places: `system.json`, `SYSTEM_VERSION` in
  `config.mjs` and `--sw-css-version` in the stylesheet. No migration step: `system.exploration.roll`
  on a character defaults to nothing remembered.

### Notes

- **The rulings, 108 to 110**, Mike's two sentences on the On the road tab after 0.7.2, numbered
  on from the 0.7.2 entry's 107.
  - **108. The Activity's roll is remembered on the character.** `system.exploration.roll
    { slug, total, natural, time }` on `SwCharacterData` (defaults "" / null / null / null; no
    migration): the member's most recent check in the Constellation their Activity rolls now,
    wherever it was rolled (the road row's Roll, an Ask everyone card, the Skills grid, the
    character sheet), recorded on the roller's own client from the `starwrought.check` hook when the
    result's kind is "check" and its Constellation is the Activity's check-now Constellation (or
    the member's own pick for Investigate) and its card was public. An Initiative or Attack roll is
    never recorded, nor a Defense rolled in answer to an Attack, nor a check in another
    Constellation; a Defense rolled for its own sake, as a Search's Awareness is, arrives as a check
    and is. `setActivity` clears it when the Activity or the pick
    changes, because a Search is not an Avoid Notice. The row shows it as a chip ("Stealth 17", the
    die and when it was rolled on hover), Say the plan prints it, and it stands until the pick
    changes or a newer roll replaces it. The record is a convenience the GM reads; nothing computes
    with it except ruling 109.
  - **109. Begin the encounter can keep a road roll as the Initiative roll.** The book says a
    character "can roll" their Activity's Constellation when the encounter begins; a roll already
    made in that Constellation on the road is that roll. When a present member's remembered roll is
    in the Constellation their Activity rolls for Initiative and their Combatant has not rolled,
    Begin the encounter asks the GM, one checkbox per such member, ticked by default: "Keep Mike's
    Stealth 17 as Initiative". A kept roll's Initiative is the same die re-counted as an Initiative
    by the check engine: the natural die plus the Initiative assembly for that Constellation
    (`SwCheck.previewTotal`, `kind: "initiative"`) with the Combatant's modifiers and the typed
    extras the check carried, resolved together so same-type bonuses stack as the rule says. Against
    the check's total that is the helm's penalty where the check lacked it, the sheet's Initiative
    adjustment in place of its check adjustment, the Scouts' +1, and Load Strain coming off a
    Stealth check, since the engine's Initiative never takes it. The Combatant's flags are written
    as for anyone, its Initiative is set with `setInitiative`, and the card says so: "Mike keeps the
    Stealth 17 rolled on the road as Initiative." or, when the terms move it, "... as Initiative, +1
    for Initiative's own terms in place of the check's (the helm, the Scouts' bonus, the sheet's
    adjustment; Load Strain comes off, since Initiative never takes it): 18." An unticked member
    rolls fresh as before. No dialog when nobody has a roll to keep. The remembered roll is left in
    place afterwards.
  - **110. The remembered roll is the character's and public.** It is written by the roller (an
    owner writes their own Actor; the GM may roll for anyone) and read by every client that can read
    the character, as the pick is; the card the roll posted is the record of the die, and the chip
    is a pointer to it.
- **What this does not do.** The record is a convenience the GM reads: nothing computes with it
  but a kept Initiative, and that only while the GM leaves the member's box ticked. Begin still
  rolls nothing: a kept total is a number already rolled in public, carried over with Initiative's
  own terms, and the card names both. Nothing is enforced: an unticked member rolls fresh, a roll
  in a Constellation the Activity does not roll now is never remembered (Stealth while Searching
  gets no chip, because Search rolls Awareness), and the GM may still roll any Initiative from the
  tracker over a chip. No adversary Threshold is shown anywhere in it, no token moves, and no card
  is posted for the record itself: the chip points at the card the roll already posted (ruling 110).
- **Where the book stands.** The Avoid Notice row (data since 0.7.2, ruling 103) and P342 say that
  when an encounter begins the character "can roll" the Activity's Constellation; ruling 109 reads
  a roll already made on the road in that Constellation as that roll rather than a second die. No
  new sentence is proposed: `Starwrought_Players_Handbook_v4.15_on-the-road_proposal.docx` stands
  as 0.7.2 left it, so the system runs ahead of PHB v4.15 on the same four sentences and a strike
  and no more.
- **No GM connected is needed for the record.** The roll is written to the roller's own Actor by
  the roller's client (an owner may write their own Actor; the GM may roll for anyone and writes
  the same way), so it travels no socket; the keep dialog and the kept Initiative are the GM's own
  writes, as Begin's always were.
- **Phase 4** (Downtime: the days, Train through the shared Flare picker with its
  once-between-Milestones warning, the Retrain and Provision reminder lines) stands as the plan
  wrote it and takes the next number, 0.7.4, since this release took 0.7.3; `CLAUDE.md` names it
  under Known outstanding work.
- **A question for the book: does an Initiative rolled with Stealth take Load Strain?** The
  engine's Initiative assembly has never carried Load Strain, whichever Constellation is rolled,
  while a Stealth check always does (PHB v4.13, Load Strain: "Climb, Swim, and Stealth checks take
  it as a penalty"). A kept Avoid Notice roll follows the engine, so a Stealth 15 rolled at Load
  Strain 2 is kept as Initiative 17, and the card says Load Strain came off. If an Initiative
  rolled with Stealth is a Stealth check in the book's sense, the fix is one branch in `SwCheck`'s
  Initiative assembly and the kept roll follows it for free; until Mike says, the fresh die and
  the kept die agree with each other.
- **What the pipeline touched.** No data moves: no roster row, pack document, compendium page or
  web app table, so the spreadsheets, `assets/roster.json`, `packs/_source/` and the built HTML
  stand as 0.7.2 left them; `build_all.mjs` is run for the drift check and the version stamps
  alone.
- The handbook's v4.10 loose ends stand in v4.15 as 0.6.3 listed them; `CLAUDE.md` carries the
  list. `Starwrought_Players_Handbook_v4.16.docx` is on the shelf, untracked and unsynced, as the
  0.7.2 entry says, and `build_all.mjs` reports the drift until that sync, which is a later
  release's.

---

## 0.7.2 (2026-10-02): Player's Handbook v4.15

Built from Player's Handbook v4.15, unchanged: no rule moved, so `data/SYNC.json` is untouched and
the handbook's loose ends stand where 0.7.1 left them. The release is phase 3 of the Party Sheet,
built from parts 8 and 9 of `party-sheet-plan.md` (Mike, on phase 2: "Mostly good! The checkbox
here looks odd. Fix that, and go to phase 3!"): the On the road tab, where each member picks an
Exploration Activity and the party reads its Travel Speed off the slowest of them; the Fatigued
gate; Say the plan; and Begin the encounter, which puts the members into a Combat on the viewed
scene with Initiative by Activity written on their Combatants, so every Initiative roll in the
system rolls what the Activity names. The Actor type exists since 0.7.0 and this adds a tab, a
handful of fields and a pipeline change, so a patch bump to 0.7.2; every new field
(`system.exploration` on the character, `system.travel.terrain` on the party, `system.exploration`
on an action Item) has a default, so no world migration. Unlike the two releases before it, this one
touches the data: two positional columns on the roster's hand-kept `explorationActions` rows and an
eighth row, Avoid Notice, so `assets/roster.json`, `packs/_source/` and the compendium docx move
(the web app's Exploration table keeps its three columns and gains the Avoid Notice row). The
system runs ahead of the book
on four sentences and a strike, carried as tracked changes in
`Starwrought_Players_Handbook_v4.15_on-the-road_proposal.docx` for Mike to accept or reject (see
Notes). The decisions are rulings 101 to 107, continuing the 0.7.1 entry's numbering.
`Starwrought_Players_Handbook_v4.16.docx` is on the shelf as this ships, untracked, open in Word
with its cover still reading v4.15 and a Persistent Damage rewrite half-written; it is not synced
here, `build_all.mjs` reports the drift until it is, and that sync is the next release's.

### Added

- **The Exploration Activity, on the character** (plan, part 8; ruling 106). `system.exploration
  { activity, constellation }` on `SwCharacterData`: `activity` is the compendium `_id` of the
  Activity Item in the Actions pack's Exploration Mode folder, with "" meaning Travel, the default;
  `constellation` is a slug, Investigate's chosen Lore or Skill, and "" otherwise. The pick is the
  character's: it is written directly by the owner or the GM (`setActivity` in
  `module/helpers/party.mjs`, which checks Owner permission first; an owner may write their own
  Actor, so unlike a Take it needs no relay and no GM connected), with `swAnnounced` so the Adjusted
  card never doubles it, and announced as one line spoken by the member: "Wren's Activity is now
  Search (Half)." or, when only the Constellation changed, "Toric Investigates with Lore
  (Warfare)." A Fatigued member's pick of anything but Travel is refused with a notice before
  anything is written (ruling 101).
- **The Activity data, through the pipeline** (plan, part 8 and decision 11; rulings 103 and 104).
  Every row of the roster's hand-kept `explorationActions` block gains two positional columns, the
  description column untouched: column 4 is the Constellation the Activity rolls now ("" for none,
  a Constellation name as the trees print it, or `choice` for the member's own pick), column 5 the
  Constellation it rolls for Initiative ("" for Awareness, the default; a name; or `choice`).
  Travel "", ""; Hustle "", "Athletics"; Search "Awareness", ""; Scout "", ""; Defend "", "";
  Investigate "choice", "choice"; Look Harmless "Guile", "Guile"; and a new eighth row, **Avoid
  Notice** (Half; "You move quietly and keep to cover. Roll Stealth; the GM applies it to the
  Awareness Threshold of anyone who might notice you. When an encounter begins, you can roll
  Stealth."; "Stealth", "Stealth"), which P342 names and the Example of Play rolls while Table 95
  has no row for it (ruling 103). `build_foundry.mjs` writes the columns onto the Activity Item as
  `system.exploration { travel, check, initiative, effect }`: `travel` is the Speed word lowercased
  ("full", "half" or "double", an error on anything else); `check` and `initiative` are the slug of
  the named Constellation, resolved against the trees and the four Defenses with an error on a
  name that is neither, `choice` and "" carried as they are; `effect` is "scout" or "defend" by
  the row's name and "" for the rest, because the Scout's bonus and Step and the Defender's shield
  are not Constellations but things Begin the encounter does, so a row Mike adds later needs no
  code unless it does something new. A row that names a check-now Constellation also gets
  `system.check { enabled: true, constellation }`, so Search's Roll rolls Awareness. The document
  key stays `exploration:<slug>`, so the seven existing ids do not move and Avoid Notice is the one
  new document (the pack's `source: "STARWROUGHT Playtest v4.10"` on these rows is left as it
  prints). `SwActionData` carries the matching schema, blank on every other action, and derives
  `exploration.multiplier` and `isExploration`; the web app's two `tbl(...)` calls slice the rows
  to three columns, so its Exploration table changes by the Avoid Notice row alone; `build_phb.js` and `phb_format.py`
  read the rows by position and needed no change, so the compendium docx changes by the new row
  alone.
- **The On the road tab** (plan, part 8; rulings 101, 102, 106 and 107). A third tab on the party
  sheet, after Skills and before Loot, visible to players. The top line is the party's **Travel
  Speed** (`partyTravel` in `helpers/party.mjs`): each member's Speed (`system.moveSpeed`, so a
  Speed adjustment counts) times their Activity's multiplier (Full 1, Half ½, Double 2;
  `SW.ACTIVITY_SPEEDS`), the lowest of those times the terrain (`SW.TERRAIN`: normal 1, Difficult
  ½, Greater Difficult ⅓; PHB P343 to P344), through the book's three formulae in `SW.TRAVEL` (feet
  a minute × 40, rounded; miles an hour ÷ 2, floored as the character's own figure is; miles a day
  × 4, rounded): "120 feet a minute · 1 mile an hour · 12 miles a day", with "Wren sets the pace
  (Search, Half)" naming the pacesetter (the lowest effective Speed; the first on ties), the
  ten-minutes-per-location note while anyone Searches (P346), and the terrain as a select for the
  GM (`system.travel.terrain`, the party's one new field) and a word for a player. Display only
  (ruling 102): nothing moves a token, and a party with no members prints blanks and zeros. Below
  it, for the GM, **Say the plan** and **Begin the encounter**, neither asking a confirm; Begin is
  dimmed with a tooltip while no scene is viewed. Then one row per member: portrait, name, the
  Activity select (the Actions pack's Exploration Mode folder through `explorationActivities`,
  folder order then name, cached per session as the Basic Maneuvers are; a world action Item of the
  same name and category replaces the printed one), the Travel word, the Initiative Constellation
  the pick implies (Awareness, Stealth, Athletics, or Investigate's pick), the Constellation select
  for Investigate (the member's opened Constellations plus their Lores), the warnings in small
  amber type, the Roll button when the Activity rolls now, and the member's Combatant state while
  a Combat holds them (the number once rolled; "ready: Stealth" when flagged and not yet rolled).
  **The warnings** (`activityWarnings`) are read from live data and never enforced (ruling 107):
  Look Harmless with a held weapon whose reach is above 0, named, or worn armor whose Load totals
  more than 1, with the total (the Activity's Requirements); Investigate with no Constellation
  chosen; a `choice` Initiative with no pick, which falls back to Awareness. **The Roll button**
  (owner or GM) rolls the check-now Constellation as the member with no Threshold through the path
  Ask everyone uses, a Defense slug as the Defense check and a Skill as a check, so Search posts
  the ordinary card for the GM to apply; Investigate opens the Relevant Check picker
  (`rollRelevantCheck({ dialog: true, slug })`) on the chosen Constellation. **The Fatigued gate**
  (ruling 101): while a member's Fatigued is above 0 their select is locked to Travel with the
  reason as its tooltip ("Hrolda is Fatigued 2 and can only Travel"), `activityOf` resolves them
  to Travel for the speed line and the cards, and the stored pick is left as it was, so it comes
  back the moment the Fatigue ends (ten minutes' rest, ruling 81). A player's own rows are live and
  the others read-only (ruling 106); every control a player may use is an anchor with a
  `data-action`, since DocumentSheetV2 disables form elements for an Observer, so a player's row
  carries the Activity and the Constellation as anchors that open a small picker dialog (the
  Activity select, and the Constellation select shown only while the chosen Activity asks for
  one), and Set writes the pick. The GM gets working selects on every member.
- **Say the plan** (GM only; the plan's risk 12). One public card spoken by the party: a line per
  member, "Wren: Search (Half); Initiative: Awareness" or "Toric: Investigate (Half), with Lore
  (Warfare); Initiative: Lore (Warfare)", with that member's warnings in a dim line beneath, then
  the speed line, "The party moves at 120 feet a minute, 1 mile an hour, 12 miles a day over
  Difficult terrain: Wren sets the pace (Search, Half).", and the ten-minutes line while anyone
  Searches. A pick posts one line and Say the plan is the record; if the one line proves too many
  at the table, the pick goes quiet and this card stands alone.
- **Begin the encounter** (plan, part 9; ruling 105). GM only. The viewed scene must exist (a
  notice otherwise). The Combat is an unstarted one on that scene, reused, or a new active one
  created on it. For each member, every token of theirs on the scene (matched by Actor id, linked
  or not) becomes a Combatant, one per token as the tracker does, an existing Combatant reused; a
  member with no token there is named in the card's "no token" line and skipped. Then on every
  member Combatant two flags: `flags.starwrought.initiativeConstellation`, the Activity's
  Initiative Constellation ("" reads Awareness; `choice` reads the member's
  `system.exploration.constellation`, or Awareness with a note when none is chosen), and
  `flags.starwrought.initiativeModifiers`, one entry per other member present whose Activity has
  the effect scout, `{ label: "Scout (Hrolda)", value: 1, type: "situation" }`
  (`SW.SCOUT_INITIATIVE_BONUS`; two Scouts give each other one and everyone else two of the same
  type, of which one applies, as the book's stacking rule says; a member with no Scout gets an
  empty list). Present means with a token on the scene: a Scout the card names in its "no token"
  line gives no bonus, and an absent Defender's shield is not raised, since whoever is not in the
  encounter was not travelling with it. A Combatant that already carries an Initiative value is left alone, its flags not
  rewritten, and named in the card. For every member whose Activity has the effect defend, the
  held shield (`actor.system.shield`, else the held shield Item) is written `system.raised` true
  with `swAnnounced`, no action spent and no card of its own, since the Raise a Shield card would
  print a cost; `combat.mjs` lowers it at the Defender's next Opportunity as it lowers any raised
  shield, which is the book's "begins Raised". Then one public card spoken by the party: "The
  encounter begins.", a line per member ("Wren (Avoid Notice) rolls Stealth for Initiative, +1
  Situation from Hrolda."), "Hrolda may Step ⓿ on rolling Initiative." for a Scout, for Look
  Harmless the GM's comparison line with the Activity's four degrees printed from the Item's
  description, to be applied by hand against each enemy's Awareness Threshold (adversary Thresholds
  never reach a player), and, in the card's notes, for an Investigator "Toric rolls for Investigate
  only if the encounter is related to it: the GM's call, before the die." Nothing rolls here:
  players roll their own from the tracker or the sheet, the GM rolls for the absent, and both read
  the flags.
- **Initiative by Activity, everywhere a die is rolled** (ruling 105; the plan's risk 10 closed).
  `SwCombatant._getInitiativeFormula` adds the sum of the Combatant's `initiativeModifiers` to the
  formula, one per type at most (the highest bonus and the worst penalty of each type, as `SwCheck`
  assembles them; with every Scout entry +1 Situation that is +1), and a new `initiativeModifiers`
  getter returns the flag or an empty list. `SwCombat.rollInitiativeWithCheck(combatantId, slug =
  null, { modifiers = null } = {})` defaults the slug to `combatant.initiativeConstellation` and
  the modifiers to the Combatant's flag, passes the modifiers to `SwCheck.roll` as typed
  modifiers, and names the Constellation in the card's subtitle. The character sheet's Roll
  Initiative passed `system.initiative.slug` (Awareness) through 0.7.1 and would have overridden
  the flag; it passes the Combatant's `initiativeConstellation` now, and the Skills grid's
  Initiative cell does the same. The tracker's own roll reads both flags through
  `_getInitiativeFormula`, which since this release asks the check engine for the very total the
  dialog would show (the flagged Constellation's terms, the sheet's Initiative adjustment, the helm
  and the modifiers one per type), where it used to swap two Constellation terms by hand and carry
  the Awareness adjustment into a Stealth roll. The "Roll Initiative by Activity" macro goes
  through `rollInitiativeWithCheck` with the Constellation the player nominates, which replaces the
  flagged one and is written back to the flag after the roll, as the tracker's "roll with" always
  has; the Scouts' modifiers still apply to it, since the macro passes none of its own. A flag
  naming a Constellation nobody can roll (a Lore deleted since it was picked) reads as Awareness
  rather than a made-up name at Might +0.
- **The config.** `ACTIVITY_SPEEDS` (full 1, half ½, double 2), `TERRAIN` (normal 1, difficult ½,
  greater ⅓), `EXPLORATION_EFFECTS` (scout, defend), `SCOUT_INITIATIVE_BONUS` (1) and
  `ACTIVITY_CHOICE` ("choice", the token both roster columns use for the member's own pick) join
  `TRAVEL` in `config.mjs`, each label an i18n key.

### Changed

- **`rollRelevantCheck(options)` accepts `options.slug`**, preselecting that Constellation in the
  Relevant Check picker (set on the select when the dialog renders, the template untouched, and
  taken out of the options passed on to the roll so the player's final pick is what rolls);
  Investigate's Roll is the first caller, and the picker is otherwise unchanged.
- **An Initiative roll through the check dialog carries the sheet's Initiative adjustment when it
  rolls Awareness.** `SwCheck`'s Defense branch returned before the Initiative terms were added, so
  the sheet's, the grid's and the party's Awareness Initiative dropped `system.bonuses.initiative`
  while the tracker's formula kept it; the adjustment is added in that branch now (the helm is
  already among Awareness's own modifiers and is not doubled).
- **The Skills grid's Initiative cell shows the number it will roll.** In an encounter it is
  assembled for the Combatant's flagged Constellation with the Scouts' bonus, through the same path
  the roll uses, so a member flagged Stealth at +0 no longer reads the Awareness +2; out of one it
  is the default modifier as before.
- **"1 mile an hour" and "1 mile a day"** on the speed line and the plan card, the plural otherwise.
- **`SwActionData` gains `system.exploration`** `{ travel, check, initiative, effect }`, written by
  `build_foundry.mjs` on the eight Exploration Mode Activities and blank on every other action,
  with `exploration.multiplier` and `isExploration` (category "Exploration Mode") derived.
- **The party sheet redraws its road part** on the member hooks already wired, on the party's own
  update (the terrain), and on the Combat hooks (`createCombat`, `updateCombat`, `deleteCombat`,
  `createCombatant`, `updateCombatant`, `deleteCombatant`), on the same timer of about 150 ms,
  registered in `_onRender` and released in `_onClose` as the member hooks are, so a member's
  Initiative appears on their row as it is rolled.
- **The party sheet's actions** gain `pickActivity`, `pickConstellation`, `activityRoll`,
  `sayThePlan` and `beginEncounter`, each re-checking permission before writing, as the rest do;
  the GM's row selects and the terrain select are handled in `_onChangeForm` and by the party form's
  own submit.
- **Checkboxes draw as Foundry's square glyph** (Mike, on 0.7.1: "The checkbox here looks odd").
  The stylesheet's text-input dress (background, border, radius, shadow, a form label's line
  height) reached `input[type="checkbox"]` and `input[type="radio"]`, which Foundry draws with
  `appearance: none` and a Font Awesome square, so the Ask everyone dialog's "Players see the
  Threshold" stretched into a tall outlined pill; both types are now exempted from it, which also
  straightens the Milestone preview's and the Split dialog's checkboxes.
- The version stamps read 0.7.2 in all three places: `system.json`, `SYSTEM_VERSION` in
  `config.mjs` and `--sw-css-version` in the stylesheet. No migration step: `system.exploration` on
  a character defaults to Travel with no Constellation, `system.travel.terrain` on a party to
  normal, and an action Item's `system.exploration` to blank.

### Notes

- **The rulings, 101 to 107**, Mike's answers to the plan's parts 8 and 9 and its decisions 6 to
  11, numbered on from the 0.7.1 entry's 100.
  - 101. **A Fatigued character Travels and does nothing else** (decision 6). The book's Fatigued
    row says "can't use Exploration Mode Activities"; read literally the party cannot move once a
    fighter in plate is winded. The Activity select locks to Travel with the reason while Fatigued
    is above 0; the stored pick is left as it was and comes back when the Fatigue ends (ten
    minutes' rest, ruling 81). The proposal's sentence says so in the book.
  - 102. **The party's Travel Speed is the slowest member's, display only** (decision 7). Each
    member's Speed × their Activity's multiplier (Full 1, Half ½, Double 2); the lowest, × the
    terrain (normal 1, Difficult ½, Greater Difficult ⅓, from P343 and P344), through the book's
    three formulae (feet a minute × 40, miles an hour ÷ 2 floored as the character's own figures
    are, miles a day × 4). Named for the pacesetter. Nothing moves a token; the terrain is a select
    on the party and a word on the card.
  - 103. **Avoid Notice lands as data ahead of the book** (decision 8). P342 names it and the
    Example of Play rolls it, and Table 95 has no row; the roster gains the row ("Half; roll
    Stealth, the GM applies it to the Awareness Threshold of anyone who might notice you; Stealth
    for Initiative"), so it ships in the pack, the web app and the compendium docx now, and the
    proposal adds the row to Table 95 for Mike to accept or strike. Decision 9 rides in the same
    proposal: "Earning a Living" struck from P354 for "Provisioning", a Table 96 Activity, until
    there is an income rule.
  - 104. **The Activity data lives in two positional columns on the roster rows** (decision 11):
    what the Activity rolls now and what it rolls for Initiative, as Constellation names, blank,
    or `choice` for the member's own pick (Investigate). `build_foundry.mjs` writes them as
    `system.exploration { travel, check, initiative, effect }` and `system.check` on the Activity
    Item under its existing id; the compendium docx and the formatter read the rows by position
    and change nothing but the new row; the web app prints three columns. The Scout's bonus and
    Step and the Defender's shield are not Constellations: they are `effect` tags the builder sets
    by the row's name (scout, defend) and the system reads from the Item, so a row Mike adds needs
    no code unless it does something new.
  - 105. **Begin the encounter writes Initiative by Activity onto the Combatants, and every roll
    reads it.** A Combat on the viewed scene (an unstarted one reused), every member's token
    added, `initiativeConstellation` set from the Activity (Awareness when it names none;
    Investigate's pick, or Awareness with a note), `initiativeModifiers` carrying one +1 Situation
    per Scout present for every other member present (two Scouts give each other one and everyone
    else two of the same type, of which one applies, as the book's stacking rule says; a member
    with no token on the scene neither gives nor gets one), a Defender's held shield
    Raised with no action spent, and one card. A Combatant that has already rolled is left alone
    and named. The tracker's roll, `rollInitiativeWithCheck`, the sheet's Roll Initiative (which
    passed Awareness through 0.7.1, plan risk 10) and the grid's cell honour the flags. The
    Scout's Step is announced, not moved; Look Harmless's degrees are printed for the GM to compare
    by hand against each enemy's Awareness Threshold (adversary Thresholds never reach a player);
    whether an Investigation was related is the GM's call before the die (judgement at the edge,
    never in a formula).
  - 106. **The pick is the character's.** `system.exploration` on the character, written by its
    owner or the GM directly (an owner may write their own Actor, so no relay), announced as one
    line spoken by the member; "Say the plan" is the record (risk 12).
  - 107. **An Activity's own roll goes through the member's check.** The row's Roll rolls the
    check-now Constellation as the member with no Threshold (Search and Investigate say the GM
    applies the roll, as Ask everyone's blank Threshold does); Investigate opens the Relevant Check
    picker on the chosen Constellation; Look Harmless's Requirements are a warning read from live
    data (a held weapon with Reach, worn Load above 1), never a refusal.
- **The system runs ahead of the book, and says so here.** Four handbook sentences (the party's
  Travel Speed after P344; the Fatigued row; Initiative when Activities differ, appended to P323;
  the Avoid Notice row in Table 95) and the P354 strike of "Earning a Living" for "Provisioning"
  (decision 9) are in
  `Starwrought_Players_Handbook_v4.15_on-the-road_proposal.docx`, written by `assets/phb_propose.py`
  (`PROPOSALS["on-the-road"]`, from 4.15) as Word tracked changes under the author Claude, for Mike
  to accept or reject. A proposal is not an edition: the drift check ignores the name,
  `data/SYNC.json` is untouched because no edition changed, and the system runs ahead of the book
  on all five until Mike accepts into a numbered handbook, at which point the sync follows as the
  handbook rule says.
- **What phase 3 does not do.** Nothing moves a token: the Travel Speed is a line, the terrain a
  word, and the Scout's Step is announced and not taken. Nothing is enforced that the book leaves
  to the table: the Fatigued gate locks a select and refuses a pick, and that is the whole of it;
  Look Harmless's Requirements warn and never refuse; Look Harmless is compared by the GM by hand
  against each enemy's Awareness Threshold, and whether an Investigation was related is the GM's
  call before the die, because a judgement inside a formula cannot be automated. Begin the
  encounter rolls nothing and shows no adversary Threshold. No party token on any map. Phase 4
  (Downtime: the days, Train through the shared Flare picker with its once-between-Milestones
  warning, the Retrain and Provision reminder lines; 0.7.3) stands as the plan wrote it;
  `CLAUDE.md` names it under Known outstanding work.
- **No GM connected is needed for a pick.** A member's Activity is a write to the member's own
  Actor, which its owner may make, so the pick travels no socket; Say the plan and Begin the
  encounter are the GM's own writes. Take and Give to the party still go to the active GM's client
  as 0.7.1 left them.
- **What the pipeline touched.** `assets/roster.json` (the two columns and the Avoid Notice row);
  `packs/_source/actions/`, where the seven Exploration Mode documents gain `system.exploration`
  under their old ids, Search and Look Harmless gain `system.check` as well, and Avoid Notice is
  new with both; the compendium docx (the Avoid Notice row); and the built web app, whose
  Exploration table gains the Avoid Notice row and nothing else, the slice holding it to three
  columns. The spreadsheets are untouched: the
  Exploration Activities are a hand-kept roster block (decision 11), and move to a
  `data/maneuvers.xlsx` sheet whenever the Maneuver rows are being enabled anyway.
- The handbook's v4.10 loose ends stand in v4.15 as 0.6.3 listed them; `CLAUDE.md` carries the
  list.

---

## 0.7.1 (2026-10-02): Player's Handbook v4.15

Built from Player's Handbook v4.15, unchanged: no rule moved, so `data/SYNC.json` is untouched and
the handbook's loose ends stand where 0.7.0 left them. The release is phase 2 of the Party Sheet,
built from parts 6 and 7 of `party-sheet-plan.md` (Mike, on phase 1: "looks good! let's go for the
next phase"): the Loot tab, where the GM stashes what the party found and a player takes it onto
their own character, or gives their own gear to the party, over a relay to the active GM's client;
the party's purse, with Split among the party; and Ask everyone on the Skills grid, one card with a
Roll button per member. The Actor type exists since 0.7.0 and this adds a tab and a relay, so a
patch bump to 0.7.1; the one new field (`system.currency` on the party) has a default, so no world
migration. The decisions are rulings 96 to 100, continuing the 0.7.0 entry's numbering (see Notes).

### Added

- **The Loot tab** (plan, part 6; ruling 96). A party now holds embedded Items, of the four
  physical types alone (weapon, armor, shield and gear, `SW.PHYSICAL_TYPES`; anything else is
  refused at creation, see Changed), and the Loot tab lists them one to a row: image, name,
  quantity, the price string the Item carries, a type tag, and the controls that belong to whoever
  is looking. Items arrive by drop from the Equipment compendium, the Items sidebar or a character
  sheet; the GM's drop from a character copies, as Foundry does, and a drop of a Talent or a
  Maneuver is refused with a notice. For the GM the quantity is an input, **Give to** opens a
  member picker and moves the Item onto that member (it arrives carried and leaves the party), and
  **Delete** removes it; the GM's own drops, edits and deletes post nothing. A player who owns a
  member sees the same rows with **Take** on each, which asks which member when they own two and
  how many when the stack is above one. An empty tab says so. Carry state means nothing on a party
  (nothing is held or worn by one), so it is ignored there, and every Item that reaches a character
  through Take or Give arrives with `system.state` "carried": drawing it is an Interact, as the book
  prices it. The row prints the price the Item carries and nothing computes with it: the book has
  no shared loot and no party purse (coin is per character; the only price rule is Provision's half
  price), so the tab is a convenience that moves Items and coin and values nothing.
- **Take and Give, over the relay** (ruling 97; the plan's risks 5 and 6). A Take is two writes a
  player cannot make alone, a create on their character and a decrement on a party they only
  Observe, so the whole move runs on the active GM's client, asked over the system socket exactly
  as a player's damage Apply, a reroll against a hidden Threshold and an Expose on another's body
  have travelled since 0.5.3. The asking client (`requestTake` and `requestGive` in
  `module/documents/party-socket.mjs`) emits `party:take` or `party:give` with the party's uuid,
  the Item's id, the character's uuid and the count, addressed to `game.users.activeGM` alone, and
  says it was sent; the GM's own Take or Give runs the same code locally, with no socket. The GM's
  client (`onPartySocket`) ignores a message not addressed to it, acts only for a sender the server
  stamped, re-reads the party, the Item and the character from their ids, and trusts the payload
  for nothing but those ids and the count. It checks that the asker owns the destination character
  for a Take or the source character for a Give, that the character is a member of that party, that
  the Item is physical and that the count is in stock; creates on the destination first (a copy of
  the Item's source data with `system.quantity` set to the moved count, and `system.state`
  "carried" when the destination is a character) and decrements or deletes the source second, so a
  failure between the two leaves a duplicate and never a loss; posts the card; and answers
  `party:done` or `party:refused` (gone, not enough, not yours, no member, not physical) to the
  asker alone, shown as a notice. Requests are served in arrival order on the GM's client (a
  promise chain, as `SwActor`'s condition writes are), so two players taking the last potion within
  a second resolve as one Take and one refusal. With no GM connected the Take and Give controls say
  so and write nothing. The drops go the same way (ruling 98): a party Item dragged onto a
  character sheet is a Take of the whole stack rather than Foundry's silent copy, whoever drags it,
  and a player's drag of one of their own Items onto the party sheet is a Give of the whole stack;
  the Loot tab's Take button is where a count is asked. A player's drop from the compendium or the
  sidebar onto the party is the GM's alone and is refused with a notice. Public cards spoken by the
  member, under a title that names the direction ("From the party's loot", "To the party's loot"):
  "Hrolda takes Longsword."; "Wren takes 6 × Arrows (14 left)."; "Hrolda gives 3 × Torch." (the
  Item's name as it is, since the system cannot pluralise one); and for the GM's Give to, "Toric is
  given a Dagger."
- **The purse and Split** (ruling 99). `system.currency { gp, sp, cp }` on the party, the same
  shape as a character's coin so the template idiom carries over: inputs for the GM, read-only
  numbers for a player. **Split among the party** opens a dialog listing every member ticked, then
  `splitPurse`: the coin goes to copper, is divided equally among the ticked members in one
  `Actor.updateDocuments` batch written with `swAnnounced` (so the Adjusted card never doubles it),
  and the remainder is written back to the purse; one card spoken by the party lists each share and
  what stayed.
- **Ask everyone** (plan, part 7; ruling 100). On each row header of the Skills grid the GM has an
  Ask everyone control: a small dialog with an optional Threshold and a checkbox, "players see the
  Threshold", then `askEveryone` posts one public card spoken by the party ("Everyone roll
  Awareness.") with a row per member and a Roll button on each, live only for that member's owner
  and the GM (the render pass that already hides other owners' buttons by `data-owner-uuid` hides
  these too). The button (`rollAskedCheck` in `helpers/party.mjs`) calls the member's own
  `rollCheck` for a Skill or a Lore and `rollDefense` for a Defense, so the card speaks as the
  member and can Flare, with the Threshold prefilled only when the card carries one; a Threshold
  the GM kept hidden is never in the DOM and never in a flag a player can read. Search and
  Investigate say the GM applies the roll to the Thresholds, so a blank Threshold is the normal
  case and the GM reads the totals off the cards.

### Changed

- **The system socket carries `party:*`.** The router in `starwrought.mjs` sends `damage:*`,
  `reroll:*` and `expose:*` to `onChatSocket` as before, `party:*` to `onPartySocket` in the new
  `module/documents/party-socket.mjs`, and everything else to the attack coordinator. Both
  listeners read the asker from the server's stamp on the message and never from the payload.
- **A party Item dropped on a character sheet moves.** The character sheet's `_onDropItem`
  detects an Item whose parent is a party and routes through `requestTake` for the whole stack
  (ruling 98) without letting Foundry copy it; every other drop onto the sheet is as it was.
- **Non-physical Items are refused on a party.** `SwItem._preCreate` returns false with a notice
  when the type is not weapon, armor, shield or gear and the parent is a party, so a Talent, a
  Constellation, a chassis or a Maneuver dropped on the Loot tab never lands.
- **The party sheet redraws its loot** on the party's own Item hooks and its own `updateActor`
  (the purse), on the same timer of about 150 ms the roster and the grid use for the members'
  changes.
- **The chat dispatcher** gains `partyAsk`, the Ask everyone card's button, which hands the click
  to `rollAskedCheck`.
- The version stamps read 0.7.1 in all three places: `system.json`, `SYSTEM_VERSION` in
  `config.mjs` and `--sw-css-version` in the stylesheet. No migration step: `system.currency`
  defaults to 0 of each coin, and a party made under 0.7.0 holds no Items.

### Notes

- **The rulings, 96 to 100**, Mike's answers to the plan's parts 6 and 7, numbered on from the
  0.7.0 entry's 95. 96: the loot and the purse are a convenience with no rule authority; they move
  Items and coin and value nothing, and a row prints a price with nothing computing from it. 97: a
  player's Take or Give runs on the active GM's client over the system socket, the asker read from
  the server's stamp, the destination written before the source, requests served in arrival order,
  and with no GM connected the controls say so and write nothing. 98: dragging a party Item onto a
  character sheet moves the whole stack; the Loot tab's Take button is what asks a count for a
  stack. 99: Split divides the purse in copper equally among the ticked members and the remainder
  stays in the purse. 100: Ask everyone posts one card spoken by the party with a Roll button per
  member that only the member's owner (or the GM) can press, the Threshold optional and hidden from
  players unless the GM shows it.
- **A party Take needs a GM connected.** Phase 1 needed none: every write was the GM's own or a
  player's on a character they own. Take and Give to the party are the first party writes a player
  cannot make alone, and they go to `game.users.activeGM` exactly as damage, rerolls and Expose do;
  with no GM connected the controls say so and nothing is written, and a party Item dragged onto a
  player's sheet is refused rather than copied. The GM's own moves (Give to, Split, drops, deletes,
  edits) never touch the socket. With two GMs every request is addressed to the active GM alone and
  the other GM's client ignores a message not addressed to it (the plan's risk 6).
- **Observer ownership exposes the document**, loot and purse included. Every player can open the
  party and read every row and every coin, which is the point of a shared stash, and the console
  shows the same to anyone with Observer ownership whether the template shows it or not. Nothing
  secret belongs on the party, a hidden Threshold least of all: Ask everyone keeps a Threshold the
  GM did not show out of the DOM and out of any flag a player can read.
- **What phase 2 does not do.** No selling and no shop: Sell at half price was struck by the plan's
  judge because it parses a price to compute a number the GM reads off the row, and Provision's
  half price stays the table's. No price is computed anywhere: the row prints the string the Item
  carries. No Contribute to the purse (struck for the same reason; the GM types the coin in). No
  party token on any map. The Loot tab polices nothing beyond ownership, membership and stock: a
  player may Take anything the party holds, and the table hears it. Phase 3 (the road: the
  Exploration panel, the party's Travel Speed and terrain, the Fatigued gate, Begin the encounter
  with Initiative by Activity; 0.7.2, leaning on four handbook sentences and a pipeline change) and
  phase 4 (Downtime; 0.7.3) stand as the plan wrote them; `CLAUDE.md` names them under Known
  outstanding work.
- **The handbook sentence phase 2 could use** is the plan's item 10 under "What the handbook would
  need" (shared loot and a common purse), marked optional there and not needed for the system to
  behave as described (decision 16). The spreadsheets, `assets/roster.json`, the web app, the
  Constellation Compendium and `packs/_source/` are untouched by this release.
- The handbook's v4.10 loose ends stand in v4.15 as 0.6.3 listed them; `CLAUDE.md` carries the
  list.

---

## 0.7.0 (2026-10-02): Player's Handbook v4.15

Built from Player's Handbook v4.15, unchanged: no rule moved, so `data/SYNC.json` is untouched and
the handbook's loose ends stand where 0.6.3 left them. The release is phase 1 of the Party Sheet,
built from `party-sheet-plan.md` in the project root (2026-10-02, a three-lens design panel and a
judge, written after Mike's question in the v4.14 report, ruling 89; Mike's "Go!" on its
recommendations). A `party` Actor type and one sheet: the GM's console and the players' window at
once, with the roster as a status board, Begin session and Hero Point awards, the party's night,
the Milestone award with the Deferred Talent Point the book names and the system lacked, Take back,
and a Skills grid of every member. A document type is new, so a minor bump to 0.7.0; nothing stored
changes shape (every new field has a default), so no world migration. The decisions Mike took on
the plan are rulings 91 to 95, continuing the v4.14 report's numbering (see Notes).

### Added

- **The party Actor type and its sheet.** Create Actor, type Party. `SwPartyData` extends
  `TypeDataModel` directly, never `SwActorData`, so a party has no Zones, Wounds, Vigor, stance or
  actions and the combat machinery never sees one. It stores only party bookkeeping (`members`, a
  list of uuids in insertion order; `session`, its number and when it last began; `lastAward`, for
  Take back; the GM's `notes`) and reads everything about its members live at render, never copying
  a number off a character; nothing member-dependent is computed in the party's own prepare, so one
  Actor's derived data never depends on another's prepare order. A new party is linked and Observer
  by default (`_preCreate`), so every player can open it and the GM writes it. The sheet
  (`SwPartySheet`, ApplicationV2) is one template set branching on who is looking and on which
  members they own, as the character sheet's header does: a header with the portrait, the name,
  the session number and the GM's three buttons; the roster always open above the tabs; a Skills
  tab and a GM Notes tab. It re-renders itself, debounced on a timer of about 150 ms (never a
  requestAnimationFrame latch), on the member hooks (`updateActor`; an Item created, changed or
  deleted on a member; an Active Effect created, changed or deleted on a member, since Fatigued is
  an effect), and only when the changed document is a member or belongs to one.
- **The roster as a status board.** One row per member: portrait (click opens the sheet), name, the
  level badge with the three Milestone pips and the Deferred badge while above 0, Hero Points with
  the GM's award controls, the Vigor bar with Temporary Vigor and the Spent badge, Wounds with the
  Zones on hover, Dying N, Fatigued N, Load Strain with the same Wind tooltip the character sheet
  builds, Speed, the owning players' colour dots (dim when not connected), the Flared
  Constellations as chips, a GM-only Flare plus, and Remove with a confirm. Members join by drag
  (a linked token resolves to its Actor; an unlinked token, an adversary, a party or a compendium
  Actor is refused with a notice) or by a toolbar button that adds every player's assigned
  character once, in order. A member whose Actor has been deleted prints as a missing row with
  Remove alone, and no console error. Membership posts nothing: the roster is the record. A player
  sees the same board, read-only, with three live things: portrait clicks, the Flare chips on a
  character they own (a click puts one out through `toggleFlare`, which posts its card), and the
  Spent control on their own Deferred badge; a player who owns no member sees the board and an
  empty-state line. Every action handler re-checks permission before writing (the GM for a party
  write; the actor's owner for a put-out Flare or a Spent), since ApplicationV2 actions fire
  regardless of editability.
- **Begin session** (ruling 93). A confirm, then `session.number + 1` and every member's Hero
  Points set to exactly 1, with one card spoken by the party ("Session 12 begins. Every character
  starts with 1 Hero Point.") and a line per member whose count changed ("Wren: 3 to 1"). PHB P73
  and P434 (each session starts with 1; the GM awards more) and Refusing Death's "until the next
  session" all read as a reset; a GM who wants a player to keep a point adds it back in public.
- **Hero Point awards.** On each roster row the GM has a plus that asks for an optional one-line
  reason and writes +1, refused with a notice at the maximum of 3 before anything is written (the
  schema's `max` would otherwise throw mid-batch), and a minus as a correction. Spoken by the
  member: "The GM awards Hrolda a Hero Point: carrying Toric out of the fire (2 of 3)."; "Hrolda's
  Hero Points corrected to 1." The character sheet's Spend button is unchanged, and still has no
  way to add one.
- **The party's night.** A confirm, then `restForTheNight()` on every member in turn, each posting
  its own rest card exactly as the sheet's Rest button does (Vigor restored, Temporary Vigor
  cleared, Fatigued ended and said when it was, Spent cleared once there is Vigor again), then one
  party line. The confirm names the members whose worn Torso piece lacks Comfort; sleeping in armor
  itself stays unimplemented (`FEATURES.md`, section 8).
- **The Milestone award, the Deferred count and Take back** (rulings 91, 92 and 94). Award a
  Milestone opens a dialog listing every member ticked, with a preview line each: "Hrolda:
  Milestone 2 of 3, a Milestone Talent Point (Flared: Melee, Athletics)"; "Wren: Milestone 3 of 3,
  no Constellation Flared, so a Deferred point"; "Kessa: the 4th Milestone, level 3, Vigor 36 to
  45, a Comet". Untick a character who has left or sat the arc out (ruling 91: a Milestone belongs
  to the table). Confirm disables the button while it runs and writes each ticked member:
  `milestone + 1`, or for a member at 3 `level + 1` and `milestone 0`, then reads the recomputed
  maximum and raises current Vigor by the same rise in a second update (ruling 92; P62 says "Vigor
  rises", and a character would otherwise come out of a level at 20 of 36), and `deferred + 1` for
  a member with no Flared Constellation receiving a Milestone point (ruling 94; Table 4: a
  Milestone Talent Point with no Flared Constellation "becomes a Deferred Talent Point", spent "the
  instant a Constellation is Flared"). One public card spoken by the party, one line per member
  ("Hrolda reaches Milestone 2 of 3: a Milestone Talent Point, to be spent now in a Flared
  Constellation: Melee, Athletics."; "Wren reaches Milestone 3 of 3: no Constellation is Flared, so
  the point is Deferred: spend it the instant one Flares (Deferred held: 1)."; "Kessa reaches the
  4th Milestone: level 3. Vigor 36 to 45. A Comet: a Talent Point for any Constellation, Flared or
  not."), and at 5th, 10th and 15th the line says which rank opens (5, 10, 15; the Level-Up
  Checklist's 5, 13, 19 is the book's to fix, plan decision 10). The before-state of every member
  written goes to `lastAward`; **Take back** reverses exactly those numbers on exactly those
  members, refuses with a notice when any of them has since been edited by hand, posts a card and
  clears `lastAward`. No other undo: a Talent spent is the player's to move, as today. Every write
  to a character goes through `actor.update(..., { swAnnounced: true })`, so the Adjusted card
  never doubles any of it.
- **Deferred Talent Points, counted on the character** (ruling 94). A new field,
  `system.deferred` on `SwCharacterData` (an integer, 0 by default, no migration), +1 by a
  Milestone award that finds no Flare and −1 by Spent. The character sheet's header shows a
  Deferred badge beside the Milestone pips while it is above 0, with a **Spent** control for the
  owner or the GM that writes `deferred - 1` and posts a one-line card spoken by the character
  ("{name} spends a Deferred Talent Point."); the roster shows the same badge with the same
  control; and the Flare card carries one more line while the character holds one ("You hold a
  Deferred Talent Point: spend it here now."). It is a reminder with a number on it, not a budget:
  nothing stops a Talent drag and the count is not decremented when one lands (`FEATURES.md`,
  section 8).
- **The Skills grid.** A tab: Constellations as rows, members as columns, because the question at
  the table is "who has Stealth". Rows for the four Defenses (the cell shows the Threshold, since
  that is what a Sneak, a Feint or a Lie is measured against; modifier and rank on hover), an
  Initiative row (live only while a Combat holds the member), the seven Skill Constellations from
  the registry (the Lore template left out), Melee and Ranged (rank and Proficiency, the inherited
  pool on hover), and one row per Lore any member has opened, blank for the others. A Skill cell
  shows the rank letter and the signed modifier from `SwCheck.previewTotal`, so Stealth carries
  Load Strain and a Frightened member's cells carry the penalty; Untrained is dimmed at +0, the
  Threshold is in the tooltip, and the best in each row is marked gold (ties all marked). Clicking
  a cell rolls that check as that member through the member's own `rollCheck`, `rollDefense` or
  the Combat's Initiative roll (Shift-click skips the dialog), so the card speaks as the member and
  can Flare. Players see the same grid, Thresholds included (ruling 95); cells are live only on
  members they own, and a click on another member's cell does nothing.
- **The Flare picker, shared** (`module/apps/flare-picker.mjs`, `pickFlare`). The dialog a
  critical's card opened (the Opened list, the "Show Constellations you have not opened" checkbox,
  the preselection; 0.6.3, ruling 85) is extracted from `flareFromCard`, which calls it and then
  `toggleFlare(slug, true)` as before, so the chat path is unchanged. The roster's GM-only Flare
  plus opens the same picker with an optional one-line reason, and `toggleFlare(slug, state,
  { reason })` prints the reason on the lit card as its own line ("awarded by the GM: <reason>").
  The put-out card, and the silence on a Flare that was never lit, are unchanged.

### Changed

- **Fences, so a third Actor type meets code written for two** (the plan's risk 1). Most reads
  of `system.zones`, `system.actions`, `system.ranges` and `system.stance` already guard on
  presence; five places get an explicit skip of `SW.PARTY_TYPE`: Support's ally count
  (`supportFor` in `documents/actor.mjs`; a friendly party token in reach would otherwise hand
  out +1), `actorsIn` in `combat.mjs` (so no Wind, Recovery, Persistent Damage or reset card is
  ever addressed to a party), the Combat Tracker's actions readout and Pass button, `canAct` (a
  party combatant Passes by necessity and never resets the pass streak), and the check engine
  (`SwCheck.roll` refuses a party roller; a party defender's Threshold stays unknown). A party
  token added to a Combat by mistake survives a round with no card, no readout and no bonus
  (checked live).
- **`MILESTONES_PER_LEVEL` lives in `config.mjs`**, moved from the character sheet, so both sheets
  read one constant; `PARTY_TYPE` (`"party"`) sits beside it, and `HERO_POINTS_MAX` was already
  there.
- The version stamps read 0.7.0 in all three places: `system.json`, `SYSTEM_VERSION` in
  `config.mjs` and `--sw-css-version` in the stylesheet. The manifest's `documentTypes.Actor` gains
  `party`. No migration step: every new field has a default and nothing stored changes shape.

### Notes

- **The rulings, 91 to 95**, Mike's answers to the plan's first five recommendations, numbered on
  from the v4.14 report's 90. 91: a Milestone award goes to every member by default, with a
  checkbox per member to withhold it from one who has left or sat the arc out. 92: when the fourth
  Milestone raises a level, current Vigor rises by the same amount as the maximum, and the card
  prints both numbers. 93: Begin session sets every member's Hero Points to exactly 1, the card
  printing each previous count. 94: Deferred Talent Points are counted on the character and nothing
  is enforced. 95: players see every member's Thresholds on the Skills grid (a world setting is one
  line if the table objects; adversaries' Thresholds never appear on the party sheet in any phase).
- **What phase 1 does not do.** No loot and no purse (phase 2, over a `party:take` relay to the
  active GM's client); no Exploration panel, Travel Speed or Initiative by Activity (phase 3, which
  leans on four handbook sentences the plan drafts and a pipeline change); no Downtime (phase 4);
  no party token on any map; and nothing a party does is enforced: the Deferred count is a
  reminder, the Milestone award writes numbers the GM could type by hand, and the pips, the Flares
  and the Hero Points are the characters' own fields as before. The plan's phases 2 to 4 stand as
  written; `CLAUDE.md` names them under Known outstanding work.
- **Observer ownership exposes the document.** Every player can open the party, which is the
  point; it also means the GM Notes tab, GM-only in the template, is a convenience and not a vault,
  since an Observer can read the document's data from the console. Nothing secret belongs on the
  party.
- **No active GM is needed in phase 1.** Every write the sheet makes is either the GM's own
  (membership, the session, the awards, the night) or a player's on a character they own (a Flare
  put out, a Deferred point Spent), so no request travels the system socket and the no-GM notice
  that `damage:apply` gives does not arise. Take and Give, in phase 2, are the first party writes a
  player cannot make alone, and will go to the active GM's client as damage, rerolls and Expose do.
- **The handbook sentences phase 1 would like** are drafted in the plan under "What the handbook
  would need" (items 1, 2, 3, 7, 8 and 12: the party as a unit, who reaches a Milestone, the
  Deferred point against "never banked", level-up and current Vigor, Hero Points at session start,
  the Level-Up Checklist's gates). None is needed for the system to behave as described; each is
  Mike's to take or redraft. The spreadsheets, `assets/roster.json`, the web app, the Constellation
  Compendium and `packs/_source/` are untouched by this release.
- The handbook's v4.10 loose ends stand in v4.15 as 0.6.3 listed them; `CLAUDE.md` carries the
  list.

---

## 0.6.3 (2026-10-02): Player's Handbook v4.15

Built from Player's Handbook v4.15, which is v4.14's text, character for character, under a
formatting pass (see Notes). Mike accepted the Attended redline and streamlined the Roll
Playing Conventions paragraph and the two Result tables in tracked changes of his own; the
integrator accepted those through Word and wrote the edition under the same file name, mending two
slips on the way (see Notes). No rule moved in the book: the player still rolls, a Threshold is
still ten plus the modifier it stands in for, and the Attack results say what they said in fewer
words. The release is Mike's patch list after 0.6.2: the Flare lists show the Constellations a
character has Opened and nothing else until asked, a Flare from the sheet is said in chat as a Flare
from a card always was, and the composite bow in the Strike Attribute rule is read from a Trait. A
patch release of the rules, so a patch bump, and no world migration. The rulings are 84 to 90 in
`v4.14-sync-report.md`, continuing the v4.13 report's numbering.

### Changed

- **Flare lists show Opened Constellations by default** (ruling 85; Mike: "the drop-down list
  should only show Opened Constellations. There should be a toggle, though, to instead show
  non-Opened Constellations to Flare"). A Constellation is *Opened* for a character when they hold
  its Constellation Item or any Talent in it; a Constellation drawn only because it is Flared counts
  as listed too. The Flare dialog a critical's chat card opens lists those alone, with the rolled
  Constellation preselected, and carries a checkbox, **Show Constellations you have not opened**,
  that rebuilds the list with every shipping Constellation (Enabled, ruling 61) added and each
  unopened one marked "(not opened)"; when the rolled Constellation is itself unopened the checkbox
  starts ticked, so the preselection is in view. The sheet's Constellations tab lists the Opened and
  Flared Constellations as it did, and its toolbar gains a toggle, **Show every Constellation**,
  that adds every shipping Constellation the character has not opened as a slim, dimmed row in its
  own category, trailing the opened ones (name, Key Attribute glyph, Untrained, a "not opened"
  mark, the Flare control and the roll link; no Talent list, no caret; the Lore template is left
  out, since a Lore a character opens is always Lore (X)), so an unopened Constellation can be
  rolled or Flared from the sheet as well as from a card; the button reads **Opened only** while
  the rows are shown. The toggle is the client setting `showUnopenedConstellations` (default off,
  no entry in Configure Settings; the button is the switch), so it holds across sheets and sessions
  for that user, and every character sheet the client has open redraws when it changes. Through
  0.6.2 the dialog listed the character's Constellations and every shipping one together, in one
  list.
- **A Flare goes to chat from every entry point** (ruling 86; Mike: "Flaring a Constellation by
  clicking on the Flare button on the charsheet in Foundry doesn't send that to chat, like changing
  other things does"). `SwActor#toggleFlare` posts the Flare card itself after the update, spoken
  by the actor and public, on the client that made the change: the existing card ("{name} is
  Flared. A Milestone Talent Point may be spent there, and it stays Flared until you do.") when a
  Constellation is lit, and a one-line card ("{name} is no longer Flared") when it is put out.
  `flareFromCard` calls it and posts nothing of its own, so a Flare from a card is said once;
  putting out a Flare that was never lit writes nothing and says nothing. The audit of hand edits
  is left alone: Flares are an object, not a watched field, and the card is the announcement.
- **The composite bow** (ruling 87). PHB v4.14, The Attack: "Your Strike Attribute is the higher of
  two numbers: the weapon's natural Attribute (Might; or Agility for a weapon with the Finesse
  trait, and for any ranged weapon other than a composite bow or a thrown weapon), or the Key
  Attribute of a Combat Style whose root you have and whose weapons you are wielding." The weapon
  trait parser reads a **Composite** Trait (`flags.composite`), and the natural Attribute is now
  Agility for a Finesse weapon and for a ranged weapon that is not Composite, Might otherwise; a
  thrown weapon already read as Might, since a weapon thrown from the hand is not a ranged weapon
  in the model's terms. Through 0.6.2 every ranged weapon read Agility. The item sheet's hint
  states the rule. No composite bow exists in `data/equipment.xlsx` yet, so nothing in the data
  moves until Mike authors one, with "Composite" in its Traits.
- **The siblings moved with the book** (ruling 84). The web app's Checks wiki carries the book's
  results wording, loses its "Meaning for Attacks" column and says where Attacks are read; its
  Combat section's Attack results take the book's new sentences ("Critical Hit. Double damage, or
  the effect's critical result, plus critical effects. For a Blow, the attacker chooses the Zone
  that is struck.", "Graze. Stopped, but partial damage ...", "Miss. Stopped, no damage. For a
  Blow, the attacker is Exposed in a Zone of the defender's choice."), the "Natural 20 / Natural 1"
  row and the Weighted paragraph as the book now places it; and the roster's hand-kept `armorTraits`
  Comfort row takes the book's sentence, "You can sleep in it without increasing your Fatigued value
  by 1.", which the Rules Reference journal's trait table, the Constellation Compendium and the web
  app's armor table all print. No system rule moved: `weighted` was already on the Committed Strike
  alone and `exposeOnMiss` on every Strike. `FEATURES.md`, the READMEs and `CLAUDE.md` name v4.14
  and 0.6.3.

### Notes

- **Mike's streamlined text, and what it did not change.** The Roll Playing Conventions paragraph
  (Chapter 2, Game Conventions) is one paragraph now: "The Player always rolls to determine
  Success. Instead of the GM rolling dice secretly behind a screen, the player always rolls the dice
  to determine if something succeeded or failed. This means that monsters typically have Thresholds
  for most of their stats, for example, Initiative Threshold, Claws Strike Threshold, Guard
  Threshold, Evade Threshold, etc. A Threshold is always ten plus the modifier of the check it
  stands in for: 10 + Attribute Bonus + Proficiency Bonus, plus any bonuses and penalties that
  apply. A creature (including a character) whose Guard is +7 therefore has a Guard Threshold of
  17. If two players are opposed (e.g., one player attacks another player), the player initiating
  the maneuver rolls." The four short paragraphs that followed it are gone. The Degrees of Success
  table has lost its "Meaning for Attacks" column and its lead-in reads "(for Attacks, see the next
  section)"; the Result table's rows are the sentences quoted above and its row heading reads
  "Natural 20 / Natural 1". The paragraph beginning "Only a Committed Strike has the Weighted
  trait" now sits under Strikes, in The Attack, and ends "because a committed blade is there to be
  bound". Nothing the system does moved: the player rolls, the attacker rolls against the
  defender's Threshold, a Threshold is ten plus the modifier, the Committed Strike alone is Weighted
  and every Miss Exposes. The sync report asks Mike to confirm that "the player initiating the
  maneuver rolls" is the attack flow's rule (the attacker rolls, the defender's committed Threshold
  answers), and notes that the table's Hit sentence, "For a Blow, lands on the Torso", has no
  subject.
- **Two slips mended in the edition** (ruling 90). "characyer" to "character", and the Comfort
  row's "without waking increasing your Fatigued value by 1" to "without increasing your Fatigued
  value by 1". Flagged to Mike in the report.
- **The Strike Attribute is implemented as the book says** (ruling 88; Mike: "Do we have this
  implemented in Foundry?"). `strikeAttributeFor` in `module/data/actor.mjs` takes the higher of
  the weapon's natural Attribute (`attackAttribute` in `module/data/item.mjs`) and the Key Attribute
  of a Combat Style whose Root the character owns and in whose Style the weapon is wielded; the
  weapon's Combat Style field (`system.style`) is where "write it on your sheet" lives, and the
  sheet's weapon row shows the Attribute that won with a tooltip naming the Style. The one gap was
  the composite bow, closed above (ruling 87). `FEATURES.md` says so plainly.
- **A party sheet is planned, not built** (ruling 89; Mike: "Is there a built-in 'party sheet' in
  Foundry to do things like award Milestones, see various party-wide things like everyone's Skills,
  add Loot for party members to grab, allow players to choose and roll Exploration Mode activities,
  etc.?"). Foundry core (v13 and v14) has none: the party is a core idea only as the players'
  assigned characters (the Players list, each user's `character`), and the party features Mike
  names come from systems that build their own (pf2e's Party actor, dnd5e's Group actor). The plan,
  recorded in `CLAUDE.md` under Known outstanding work: a `party` Actor type in this system with a
  members list of linked character Actors; a Milestone award button that writes one Milestone to
  every member with a chat card; a Skills grid of every member's rank and bonus for each Skill
  Constellation and Defense, read live; a Loot panel of Items on the party Actor, where a member's
  owner clicks Take and the Item moves to their character with a card; and an Exploration Mode
  panel where each member picks an Activity from the actions compendium's Exploration group and
  rolls its check from the party sheet. Not in 0.6.3.
- **Attended is the book's now.** Mike accepted the v4.13 redline into v4.14: the trait row ("It
  fastens behind the shoulder, beyond your own reach: alone, putting it on takes twice as long.
  Taking it off does not."), the Breastplate's "Plate, Noisy, Attended" cell and the donning
  sentence are in the handbook, so the data and the system no longer run a step ahead of it on that
  item, and the documents stop saying they do. Nothing in the system changed.
- **The formatting pass is v4.15.** Mike asked for one over the handbook (how Traits,
  Constellations, Talents, Defined Terms, Conditions and cross-references are set, and tables banded
  by Word rather than by hand). `assets/phb_format.py` applied the conventions written down in
  `handbook-style.md` to v4.14 and `assets/phb_edit.py` stamped the result v4.15 (cover and, for
  the first time, the page footers, which had read v4.10 since that edition). The visible text is
  byte for byte v4.14's, checked paragraph by paragraph; the script refuses to write otherwise and
  running it on its own output changes nothing. Fifteen SW character and table styles now carry the
  look: one table style with a teal header row and automatic banding on all 74 data tables (the
  hand-painted shading and the black grids are gone), Traits in a pale sage tint in place of the
  green highlighter, Constellations and Talents italic, Talent names bold in their own rows, Key
  Terms leads bold, section references underlined, action glyphs in one font at one size. An
  adversarial verifier compared 35 pages before and after and found one visible inconsistency,
  fixed before the stamp (the Callings table's Free Training column now italic in every cell).
  What the pass left to Mike is listed in `handbook-style.md` under "Open choices" and in the
  v4.14 sync report. Mike then refreshed the contents field and removed Appendix A (This Book's
  Style), whose conventions `handbook-style.md` now carries; `data/SYNC.json` records the hash of
  the edition as he saved it. No rule moved.
- The version stamps read 0.6.3 in all three places: `system.json`, `SYSTEM_VERSION` in
  `config.mjs` and `--sw-css-version` in the stylesheet. No migration step: nothing stored changes
  shape.
- The handbook's v4.10 loose ends stand in v4.14: Key Terms still says ÷ 3, four Trained Defenses
  and Varisians, Drilled still says "Weapons Proficiency Bonus", Table 9's Quick row still says
  "Nothing" (and Key Terms' Weighted entry still says a Quick Strike is never Exposed, against
  Chapter 2's "A Miss Exposes you regardless of commitment"), Melee Training still grants Counter,
  Aid is still "Aid ❶ (⓿↺)" against the sheet's single action, the Example of Play still sums at
  d20+6, and Armored Fighting's heading and table still disagree. `CLAUDE.md` carries the list.

---

## 0.6.2 (2026-10-02): Player's Handbook v4.13

Built from Player's Handbook v4.13. Mike rewrote the Wind bullet in the v4.12 file on the shelf and
dictated the clause; the numbered edition was written with `assets/phb_edit.py` (EDITIONS "4.13"),
and from this release the pipeline also fingerprints the edition it synced to (see Notes). The book
moved in one place, twice over: the "Load Strain 1 or more" gate is back in the Wind sentence, and
the third-round delay is gone, so the Wind check comes at the end of every round from round 1.
Three of Mike's answers to the v4.12 report's questions move the system as well: Fatigued ends
with ten minutes' rest and never with the Combat; the armor-help design is in ("Yes to all"), as
the Attended trait on the Breastplate; and Awareness Training is enabled in `data/defenses.xlsx`,
so every Defense ships. A point release of the rules, so a patch bump, and no world migration. The
rulings are 79 to 83 in `v4.13-sync-report.md`, continuing the v4.12 report's numbering.

### Changed

- **The Wind check comes at the end of every round** (ruling 79). The book: "Wind. If your Load
  Strain is at least 1 and your Endure Threshold is less than 10 + your Load Strain, then at the
  end of every round while in an encounter, you must roll Endure against 10 + Load Strain. On a
  failure your Fatigued rises by 1." `WIND_ROUND` is 1: the first card posts at the end of round 1,
  for a fighter with Load Strain 1 or more whose Endure Threshold is below 10 + Load Strain and who
  is not yet Fatigued 3, unconscious or Dying; the exemption, its live reading and the Load Strain
  tooltip are as 0.6.1 left them. Every string, comment and document that said "the third round"
  now says the end of every round: the sheet's Wind hint and tooltip, the Wind card, the Combat's
  comments, `FEATURES.md`, the READMEs and `CLAUDE.md`. The delay had stood since 0.6.0 and in the
  book through v4.12; the sync report asks Mike whether dropping it was meant.
- **The Strain clause is the book's** (ruling 80). "If your Load Strain is at least 1" is back in
  the sentence, as the v4.12 report asked. The system had kept the gate as its own guess since the
  clause fell out of v4.12, so nothing moves in code; the question is closed.
- **Fatigued ends with ten minutes' rest, and the table says when** (ruling 81; Mike: "it should
  only go away with a 10 minutes' rest"). The Combat's deletion no longer clears it: `onCombatEnds`
  keeps only its own housekeeping, and a fighter who leaves one fight Fatigued carries it into the
  next scene until someone rests. Two things clear it. A night's rest (`restForTheNight`) clears
  Fatigued, since ten minutes is less than a night, and the Rest card says so when it did. And the
  Fatigued card a failed Wind check posts carries a **Ten minutes' rest** button for the actor's
  owner or the GM: it sets Fatigued off and posts a one-line card ("{name} has caught their breath:
  Fatigued ends."); clicked on a fighter who is no longer Fatigued, it says so quietly and does
  nothing else. The judgement (did ten minutes pass?) sits with the table and not in a formula. The
  token palette toggle still works, and the Fatigued hint says the condition ends after ten minutes
  of rest, through the rest card or the card's button. The v4.11 report's ruling 70 is superseded.
- **Attended, on the Breastplate** (ruling 82; Mike: "Yes to all"). A new armor trait, display
  only. Its definition, first in the roster's hand-kept `armorTraits` block (alphabetical: Attended,
  Comfort, Noisy, Quiet): "It fastens behind the shoulder, beyond your own reach: alone, putting it
  on takes twice as long. Taking it off does not." The Breastplate's Traits cell on the Armor sheet
  of `data/equipment.xlsx` reads "Plate, Noisy, Attended" (Material first, so the converter stays
  quiet), and `equipment.json`, the roster's `armorPieces` block, the Equipment compendium, the
  Rules Reference journal's trait table, the web app and the Constellation Compendium follow. The
  armor Item derives `attended` and `donTimeAlone` (twice `donTime` when the traits include
  Attended, else equal to it); the Equipment tab's time tag reads "4 min, 8 alone" on an Attended
  piece, and its hint says why. Nothing else acts on it: no Load, Protection or check reads the
  trait. The handbook does not carry it yet. The wording goes to Mike as tracked changes
  (`Starwrought_Players_Handbook_v4.13_attended_proposal.docx`, the `attended` proposal of
  `assets/phb_propose.py`: the trait row, the Breastplate's cell and a sentence in the donning
  paragraph), so on this one item the data runs a step ahead of the book, at his word.
- **The Awareness Constellation ships** (ruling 83). Mike set Awareness Training's `Enabled?` to
  Yes on the Awareness sheet of `data/defenses.xlsx`; the other four rows stay blank. So Awareness
  ships with its Root alone, every Defense is now one the wizard's Defenses step can Train, and the
  enabled counts are 13 of 31 Constellations and 39 of 177 Talents (the integrator's build stamps
  them into `content/sync.json`).
- **The siblings moved with the book.** The web app's sheet says "Wind each round: Endure vs M"
  (the exempt wording as before), its wiki carries the Strain clause and says every round, and its
  Equipment section prints Attended in the traits table and in the donning sentence; the printed
  sheet's Defense ladder line says "each round"; the Constellation Compendium's armor paragraph says
  every round with the Strain clause and gains the Attended sentence, and its traits table prints
  the roster block. `FEATURES.md`, the READMEs and `CLAUDE.md` name v4.13 and 0.6.2.

### Notes

- **Mike edited v4.12 in place and dictated the clause.** The Wind rewrite was made in the v4.12
  file on the shelf rather than in a new one, so the drift check, which compared version numbers,
  saw nothing move. The edition `Starwrought_Players_Handbook_v4.13.docx` carries his dictated
  sentence through `phb_edit.py` (EDITIONS "4.13"). From this release `build_all.mjs` also records a
  content hash (SHA-256) of the handbook in `data/SYNC.json` at `--accept-phb`, so an in-place edit
  of the synced edition is reported as drift, not only a higher number.
- **Was dropping the third-round delay intended?** The system follows the sentence. If the delay
  was meant to stay, `WIND_ROUND` is one number and the strings say "every round" in a handful of
  places; the sync report asks.
- **The Comfort row still says "waking fatigued"**, lowercase, the old boolean's word, while the
  donning paragraph says "waking Fatigued 1" and the Conditions table defines Fatigued N. Mike's
  cell; the report asks.
- **Sleeping in armor without Comfort still sets nothing.** Unchanged from 0.6.0; the rule is the
  table's.
- The version stamps read 0.6.2 in all three places: `system.json`, `SYSTEM_VERSION` in
  `config.mjs` and `--sw-css-version` in the stylesheet. No migration step: nothing stored changes
  shape.
- The handbook's v4.10 loose ends stand in v4.13: Key Terms still says ÷ 3, four Trained Defenses
  and Varisians, Drilled still says "Weapons Proficiency Bonus", Table 9's Quick row still says
  "Nothing", Melee Training still grants Counter, Aid is still "Aid ❶ (⓿↺)" against the sheet's
  single action, and Armored Fighting's heading and table still disagree. `CLAUDE.md` carries the
  list.

---

## 0.6.1 (2026-10-02): Player's Handbook v4.12

Built from Player's Handbook v4.12. Mike accepted the wind-exemption proposal from
`assets/phb_propose.py` into his working copy, made edits of his own, and saved; the numbered
edition was written from that file with `assets/phb_edit.py`, correcting one clause that had been
saved inverted (see Notes). The book moved in three places: a fighter whose Endure Threshold
already meets the Wind Threshold never rolls for Wind; the Fatigued row of the Conditions table is
the one definition of the condition and no longer ties its end to the fight being over; and Rage's
aftermath is written in the Wind condition's terms. Mike also enabled Endure Training in
`data/defenses.xlsx`, so the Endure Constellation ships. A point release of the rules, so a patch
bump, and no world migration. The rulings are 74 to 78 in `v4.12-sync-report.md`, continuing the
v4.11 report's numbering.

### Changed

- **No Wind check for a fighter whose Endure Threshold meets 10 + Load Strain** (ruling 74). The
  book: "Wind. If your Endure Threshold is less than 10 + your Load Strain, then at the end of the
  third round of an encounter and every round after, you must roll Endure against 10 + Load Strain.
  On a failure your Fatigued rises by 1." The data model derives `wind` (`threshold` = 10 + Load
  Strain, `endureThreshold`, and `exempt` when the Endure Threshold is at least the Wind Threshold)
  once Load Strain and the Defenses are both known; the round-end code posts no Wind card for an
  exempt fighter and otherwise behaves as 0.6.0 did: from the end of the third round, every round,
  a failure raising Fatigued by 1 to the ceiling of 3, and a card already posted still rolls. The
  sheet's Load Strain field carries a tooltip for every viewer, GM or player, giving the Wind
  Threshold and saying whether the character is exempt, with the numbers. The old "Load Strain 1
  or more" clause is gone from the book, and the system keeps it as a gate: an unpenalised fighter
  at Strain 0 is exempt anyway (Wind Threshold 10, Endure Threshold 10 or more), but Frightened N
  can pull an Endure Threshold under 10, and nothing is winding a fighter who carries no Load, so
  no Load Strain means no check (the sync report asks for the clause). The Endure Threshold is the one the Defense
  grid shows, 10 + Might bonus + Endure Proficiency with whatever the Defense path folds in
  (Frightened reaches it; Fatigued does not), so the exemption is read live and a Frightened
  fighter can lose it for a round.
- **The Fatigued row** (ruling 75). The book: "−N Condition (maximum of 3) penalty to Evade, Guard,
  and Attack rolls; can't use Exploration Mode Activities. Ends after ten minutes of rest." The
  roster's `conditions` row, the system's Fatigued hint and the Wind card texts carry the new
  wording; nothing says "once the fight is over" any more. The condition's mechanics are unchanged
  from 0.6.0 (Fatigued N, −N Condition to Evade, Guard and attack rolls, raised one step at a time
  by a failed Wind check, to 3), and the Combat's deletion still clears it (see Notes).
- **Rage's aftermath, in the data** (ruling 76). The Rage Talent's Effect on the Berserker sheet of
  `data/callings.xlsx` takes the book's two sentences verbatim: "Afterward, increase your Fatigued
  by 1 until you spend three actions to catch your breath." and "You may end your Rage as a free
  action, increasing your Fatigued by 1 as though it had run its course." Deaf to Pain is
  unchanged. Rage is not automated, so no code moved; the Constellation Compendium and the web app
  pick the text up from `trees.json`, and the v4.11 report's ruling 73 is closed.
- **The Endure Constellation ships** (ruling 77). Mike set Endure Training's `Enabled?` to Yes on
  the Endure sheet of `data/defenses.xlsx`; the other four Endure Talents stay blank. So the
  Constellation ships with its Root alone, Endure joins Evade and Guard as a Defense the wizard
  can Train (Awareness still waits on its Root), Endure relief and the Endure Bonus to Vigor are
  reachable in play, and the enabled counts are 12 of 31 Constellations and 38 of 177 Talents.
- **The siblings moved with the book.** The web app's sheet says "no Wind check (Endure Threshold N
  meets M)" when the character is exempt and "Wind from round 3: Endure vs M" when not, its wiki
  states the v4.12 rule, and its roster Fatigued row is the book's; the printed sheet's Defense
  ladder line notes the exemption in the words that fit. `FEATURES.md`, the READMEs and `CLAUDE.md`
  name v4.12 and 0.6.1.

### Notes

- **The edition corrects an inverted clause** (ruling 74). Mike's saved sentence read "If 10 +
  your Load Strain is less than your Endure Threshold, then ... you must roll", which would make the
  fit fighter roll and spare the winded one. The accepted proposal carried the intended reading, so
  the `phb_edit.py` entry that writes v4.12 turns the comparison round, and the correction is
  flagged to Mike in the sync report.
- **"Ends after ten minutes of rest" is still approximated by the end of the Combat** (ruling 75).
  Ruling 70 cleared Fatigued when the Combat document is deleted as the nearest thing to "ten
  minutes of rest once the fight is over"; the book no longer says "once the fight is over", so the
  clear is now an approximation of the ten minutes rather than the rule's letter. The report asks
  whether a clear from the rest card should replace it or join it.
- **What Mike trimmed** (ruling 78). Sight and hearing and Speed at the margin each lost their last
  sentence; the first sentence of each still carries the rule, so nothing downstream changes beyond
  no longer quoting them. The Fatigued definition that stood in the Wind bullet is gone (the
  Conditions table's job), and so are that bullet's two flavour sentences. The plate example is now
  two paragraphs, and the Trained-versus-Expert Wind sentence the proposal added was not kept.
- **Sleeping in armor without Comfort still sets nothing.** Unchanged from 0.6.0; the rule is the
  table's.
- The version stamps read 0.6.1 in all three places: `system.json`, `SYSTEM_VERSION` in
  `config.mjs` and `--sw-css-version` in the stylesheet. No migration step: nothing stored changes
  shape.
- The handbook's v4.10 loose ends stand in v4.12: Key Terms still says ÷ 3, four Trained Defenses
  and Varisians, Drilled still says "Weapons Proficiency Bonus", Table 9's Quick row still says
  "Nothing", Melee Training still grants Counter, and Armored Fighting's heading and table still
  disagree. `CLAUDE.md` carries the list.

---

## 0.6.0 (2026-10-02): Player's Handbook v4.11

Built from Player's Handbook v4.11. Mike accepted two proposals from `assets/phb_propose.py` (the
vigor proposal and the armor-balance proposal) with tweaks of his own, and the book moved in two
places: Vigor is an Opening sum from the first Calling plus a per-level share that grows with
Endure, and Load Strain comes off the margins of a fight rather than off Evade. A rules sync is a
minor bump, as 0.4.0 was for v4.10. The rulings are 67 to 73 in `v4.11-sync-report.md`, each
carrying the sync brief's R label as well, so the brief, this entry and the report name the same
thing the same way.

### Changed

- **Vigor is 10 + Opening Vigor + (Ancestry Vigor + Endure Bonus) × level** (ruling 67, R1). The
  book: "At 1st level: Your Ancestry's Vigor + Endure Bonus + your first Calling's Opening Vigor +
  10", and "At every level thereafter: Your Ancestry's Vigor + Endure Bonus." The Calling's number
  is **Opening Vigor** now, paid once by the first Calling: Berserker 12, Ambusher 8, Hunter 10,
  Bravo 10, Weaponmaster 10 (it was 4 / 2 / 3 / 3 / 3 per level). The Ancestry's stays per level
  (Human 8). The **Endure Bonus** is the conditioning clause of Endure Training, 0 at Untrained
  and Trained, 1 at Expert, 2 at Master, 3 at Legendary, read live from the Endure rank, so it is
  0 at 1st level and lifts every level's share once earned. `#prepareVigor` exposes
  `vigor.perLevel` and `vigor.opening`; the chargen review, the sheet's locked-field tooltips and
  the chassis sheet's label say "Opening Vigor" for a Calling and "Vigor per level" for an
  Ancestry. A night's rest is unchanged: level × Presence bonus when that bonus is positive, else
  level.
- **Load Strain never touches Evade** (ruling 68, R2). The book: "It never comes off your Evade",
  and "Armor does not make you easier to hit, and it costs a fighter nothing on the roll, Guard or
  Evade." The untyped Strain modifier is gone from the Evade modifiers and the Evade Threshold.
  Rush and Leap keep their Strain in feet.
- **Climb, Swim and Stealth take Load Strain; nothing else does** (ruling 68, R2). The book:
  "Climb, Swim, and Stealth checks take your Load Strain as a penalty. Nothing else does: a
  grapple, a tumble, and a single Move at full Speed are yours at full strength." A Stealth check
  carries the untyped penalty automatically, labelled Load Strain. The system cannot tell a Climb
  or a Swim from any other Athletics check, so the Athletics roll dialog offers an unticked **Load
  Strain (Climb or Swim)** modifier whenever the actor's Strain is 1 or more; the player ticks it
  when the check is one of those. The old blanket penalty on Might and Agility Skill checks is
  gone.
- **Fatigued is Fatigued N, and the Wind check deepens it** (ruling 69, R3). The book: "On a
  failure they are Fatigued 1, or their Fatigued rises by 1, to a maximum of 3. Fatigued N is a −N
  Condition penalty to Evade, Guard, and attack rolls." Fatigued is a value-carrying condition
  like Frightened N (the sheet's Effects tab and the token palette read "Fatigued N"), applied as
  −N Condition to Evade, Guard and to attack rolls, melee and ranged, in place of the boolean −1
  to Evade and Guard. The Wind reminder posts from the end of the third round for anyone with
  Load Strain 1 or more who is not yet Fatigued 3, unconscious or Dying (it used to stop once
  Fatigued at all); a failed check sets Fatigued 1 or raises it by 1, to 3, and the card says the
  new value. The Wind texts carry the v4.11 wording.
- **Fatigued clears when the encounter ends** (ruling 70, R4). The book: "it lasts until ten
  minutes of rest once the fight is over." The system has no clock for ten minutes of rest, so
  the deletion of the Combat document is what clears it, beside the end-of-combat hooks that
  already clear remembered targets and Intercept charges. No clear existed before: a boolean
  Fatigued stayed until someone toggled it off.
- **Endure relieves Load Strain from Trained** (ruling 71, R5). The book: "Training in Endure
  reduces Load Strain as your Proficiency Rank in it rises: by 1 at Trained, 2 at Expert, 3 at
  Master, and 4 at Legendary." `LOAD_RELIEF` reads Untrained 0, Trained 1, Expert 2, Master 3,
  Legendary 4; it had read Expert 1, Master 2, Legendary 3 since 0.2.0. The Endure Training Talent
  on the Endure sheet of `data/defenses.xlsx` carries the new tail (relief from Trained, and the
  Vigor clause above).
- **The data and the siblings moved with the book.** The roster's `callings` block carries Opening
  Vigor in its third column (every consumer still indexes `[2]`); its `conditions` block reads
  "Fatigued N" with the v4.11 text; the chargen step says a Calling grants "Opening Vigor if it is
  your first Calling". The Constellation Compendium's Callings table is headed "Opening Vigor" and
  its Vigor paragraph prints the new formula (the Ancestry table keeps "Vigor/lvl"). The web app
  derives Vigor by the same formula, shows no Load Strain on Evade, and prints the book's relief
  ladder (Trained 1 to Legendary 4, the very table 0.4.0 "corrected" away to match the old Talent)
  and the v4.11 Wind note; its Mira sample and the smoke test expect 26 (10 + Human 8 + Ambusher
  8 at 1st, up from 20). The character sheets' Mira is 26 as well, and the printed sheet's spec
  (`assets/sheet_spec.json`) drops Load Strain from its Evade formula and prints the new Vigor
  line. The Calling chassis description in the compendium reads "Grants Training in {training},
  and {n} Opening Vigor, added once if it is your first Calling."

### Migration

- **0.6.0 world migration** (ruling 72, R6), run once by the first GM to open the world and
  recorded in `systemVersion`, as the 0.4.0 Speed conversion and the 0.5.1 aura step were.
  `system.details.calling.vigor` held the old per-level number. When the stored value equals the
  old table value for the character's named Calling (Berserker 4, Ambusher 2, Hunter 3, Bravo 3,
  Weaponmaster 3), it is set to that Calling's Opening Vigor, read from `content/chassis.json`
  (`system.vigor` of the Calling) or from the old-to-new table; a value the GM typed is left
  alone. `prepareDerivedData` then clamps `vigor.value` to the new maximum on the next render. A
  chat line says how many characters it touched, as the 0.5.1 step does. A 1st-level Human
  Weaponmaster goes from 21 (10 + (8 + 3) × 1) to 28 (10 + 10 + 8 × 1).
- The version stamps read 0.6.0 in all three places: `system.json`, `SYSTEM_VERSION` in
  `config.mjs` and `--sw-css-version` in the stylesheet.

### Notes

- **The Athletics toggle is a judgement left at the edge** (ruling 68, R2). "Climb or Swim" is a
  fact about the fiction, not about the Constellation rolled, so the system asks rather than
  guesses: the modifier is offered unticked and labelled, and the card shows it when it was taken.
  If Climb and Swim ever become Maneuvers of their own in `data/maneuvers.xlsx`, the toggle can go
  and the penalty can ride on them.
- **"Ten minutes of rest once the fight is over" is approximated by the end of the Combat**
  (ruling 70, R4). A fight that ends and a chase that begins inside the same Combat keeps the
  Fatigued; a GM who deletes the Combat and wants the Fatigued to linger sets it again from the
  palette. "Can't use Exploration Mode Activities" is the table's to hold.
- **Rage's "fatigued" stays as the sheet has it** (ruling 73, R7). The Rage Talent in
  `callings.xlsx` says "Afterward, you're fatigued until you spend three actions to catch your
  breath", in its own sense; nothing in the system acts on it, and the cell is Mike's. The
  system's Fatigued N is the Wind condition.
- **Sleeping in armor without Comfort does not set Fatigued 1.** The rest card never did, and
  nothing was added (R3): the rule is the table's.
- **Mike's open question** (2026-10-02, recorded in the sync report): a fighter past some
  threshold should not have to roll to be Winded at all, and an Armored Fighting Constellation to
  come may carry Talents for it. Nothing is built; the round-end check in `combat.mjs` is the one
  place a gate would go.
- The handbook's v4.10 loose ends stand in v4.11: Key Terms still says ÷ 3 and four Trained
  Defenses and names Varisians, Drilled still says "Weapons Proficiency Bonus", Table 9's Quick row
  still says "Nothing", and Melee Training still grants Counter. `CLAUDE.md` carries the list.

---

## 0.5.3 (2026-10-01): damage lands on the target, one Move per Opportunity, rerolls, rings that read

Built from Player's Handbook v4.10, unchanged. Seven notes from Mike at the table, in one evening.

### Added

- **Reroll, on every Attack and Defense card** (Mike, 2026-10-01: "Players (and the GM) should have
  a 'reroll' option on the Attack, for special cases", "and for Defense rolls, too"). The roller's
  owner and the GM see the button. A small dialog takes the reason, for the record, and offers to
  spend a Hero Point when the roller is a character holding one. The d20 is thrown again with the
  first die's formula and everything else stays as it was: the weapon or attack row, the Strike,
  the defender's Defense, Reaction and Posture, the Proficiency rolled, the modifiers and the
  Threshold where it was shown. Nothing is paid again. The new card says it is a reroll and why;
  the old card stays in the record, dimmed, struck through and with every control disabled. When
  the card hid its Threshold (an adversary's, inside the attack flow) the die is thrown on the
  roller's client and read on the active GM's client over the socket, which checks the die is a
  Roll of the first card's formula and that the asker owns the roller, reads the Threshold again
  from actor data, and answers with the outcome. Inside the flow a player attacker's one die
  resolved against every defender, so rerolling any of those cards rerolls them all with the one
  new die. The attack card that carried the pairings' outcomes follows the new cards, with a line
  in its log. The reroll is of the die, not of what the
  table did with it: damage applied, a Zone Exposed, a Bind formed or a Flare lit from the first
  result stand, and the new card offers its Position again. The Hero Point is spent only once the
  reroll has gone through. The check card's flags gain `modifiers`, `attackId`, `rerollOf` and
  `rerollReason`; the sixteen keys of the 0.5.0 contract are untouched. Two designs of this were
  drawn up independently and judged against the code before it shipped; the plan is in the
  session's workflow transcript, and its risk list shaped the three sentences above.

### Changed

- **The Standing stance is Evade or Guard** (Mike, 2026-10-01: "Standing Stance should only include
  Evade or Guard. Parry and Void will be in Maneuvers, when I Enable them in the xlsx file"). The
  header's chips and the Token HUD's button offer the two basic Defenses; a Reaction is chosen blow
  by blow in the Combat Prompt, and the Reactions appear on the Maneuvers tab once their rows in
  `data/maneuvers.xlsx` are enabled. A stance set to a Reaction before 0.5.3 reads as the Defense
  it stood on, Counter as the better of the two.
- **Wounds can be changed by hand, by a player or the GM, and every change is said in chat** (Mike,
  2026-10-01: "player and GM should be able to change Wounds, and log to chat"). The plus and minus
  beside each Zone's Wound pips were the GM's alone and the minus was silent. Both now show for
  anyone who may edit the sheet: plus takes the Wound through the same path a blow does, so its
  card says it was marked by hand and a Prepared Maneuver, a Torso bleed or Dying follow as they
  would; minus posts a "Wound removed" card naming who pressed it and leaves Dying or Prone from
  that Wound for the table to tidy. One actor method, `adjustWounds`, serves both sheets.
- **The Combat Prompt offers Give Ground and Set Your Feet** (Mike, 2026-10-01: "Where can I choose
  my Posture, like Give Ground or Set Your Feet?"). The two Postures the Defense Training roots grant
  in their own text are no Talents of their own, so the prompt never offered them; it offers them
  now, on the root Talent's id, once Evade Training or Guard Training is owned, with the Reaction
  table's wording as the hint, and the cards name them as the table does. Posture Talents in the
  Defense's Constellation (Slip the Line, Catch the Blade) are offered as before once enabled.
- **Short arrows keep their shaft** (Mike, 2026-10-01: "short distances have non-ideal targeting
  and bind arrows, in terms of readability"). When a targeting arrow is shorter than its distance
  pill, the pill steps off the line to the upper side instead of covering the arrow it describes;
  the Bind chain's label and its Control pill take the lower and upper sides by the same rule, so
  the labels never trade places as the tokens move.

- **One Maneuver per Opportunity, on the map** (Mike, 2026-10-01: "since we can only do one
  Maneuver per opportunity now, we should not be able to Move more than our Speed at one time, in
  combat"). At a combatant's own Opportunity a drag may be one Step, one Move, one Crawl or one
  straight Rush; a drag that would take a second Move (or a second Crawl) is refused before the
  token lands, with a notice saying how far one Move carries you and that a straight Rush is the
  way to go further. The drag ruler paints those squares red on the way and labels them "past one
  Move", so the refusal is never a surprise. This is the system's one block; everything else still
  reports. New world setting **One Maneuver per Opportunity on the map**, on by default; off, the
  move lands and its card counts the Moves for the table, as 0.5.2 did. The ruler and the charge
  now ask one function whose Opportunity it is.
- **Range rings read on a pale map** (Mike, 2026-10-01: "sometimes the Ranges are hard to see,
  depending on the colour of the battlemap tiles"). Every reach and aura ring now sits on a dark
  halo under its coloured outline, the way the targeting arrows and the Bind chain carry an
  underlay, so a gold or mint line still shows on a sand floor. New client setting **Range ring
  contrast**: Normal, or Strong, which thickens the lines and deepens the fills for a bright or
  busy battlemap. The level is part of the ring signature, so changing it redraws at once.
- **The move trail clears when your Opportunity comes round** (Mike, 2026-10-01: "My past Move
  trails should disappear when it is my opportunity to go again"). Core clears every combatant's
  movement history when a turn starts, but only on the active GM's client and only when the Combat
  document changed, so a table with no GM connected, and a lone combatant whose next Opportunity
  writes no update, kept their trails. The client responsible for a combatant now clears its token's
  history as its Opportunity begins, whatever core did. The drag ruler's label also puts the units
  before the glyphs ("12 ft ❶×2", not "12 ❶×2 ft").
- **The Combat Tracker's actions readout can be read** (Mike, 2026-10-01: "# actions remaining in
  combat tracker are very small/hard to read"). The one small circled glyph under each name is now
  a large gold number over the round's count ("5/6"), red at zero, with a pip per action lit while
  unspent, the same pips the sheet shows. Reserved actions and Preparing print beside it as before.
- **A player sees only their own targeting arrows** (Mike, 2026-10-01). The arrows were drawn for
  everyone who could see both tokens; now the GM sees every arrow and a player sees the arrows
  their own user set, so who the adversaries, and the other players, are going for is the GM's to
  reveal. The Combat Tracker's target line under each combatant is unchanged (a question for Mike
  in the report).

### Fixed

- **A player's damage card damaged the player** (Mike, 2026-10-01: "when I roll damage on my
  target as a user, it damages me instead"). The Apply row read the user's selected tokens before
  the creature the card was rolled against, and a player who has just Struck has their own token
  selected. Apply now lands on the creature the card names. When that creature is one the clicker
  cannot write (an adversary, for a player), the active GM's client applies it, asked over the
  system socket with the card's id, the Zone and the multiplier; it reads who was hit and how hard
  from the card itself and who is asking from the server's stamp on the event, allows only the
  card's author or the attacker's owner, holds a Quick Strike to the Torso, and answers the asker
  with "Applied to {name}" or the reason it refused. With no GM connected the player is told so.
  Shift-click spends the card on the selected tokens instead (the GM's redirect, or a player
  taking an adversary's blow on themselves), and a card rolled with no target falls back to the
  selection, then the user's targets. The card's Apply tooltip says all of this.
- The render hook meant to hide the Apply row from players looked for a class the card has not
  carried for several releases, so it did nothing; it is gone, since the row is now for everyone.
- **A declared Strike now pays when it declares** (Mike, 2026-10-01: "I used a deliberate strike,
  but I don't think it reduced my actions by 2"). A character's Strike paid at the roll step, so a
  Blow waiting for its defenders showed no spend, while an adversary's paid at declaration. Both
  pay when they declare; the flow's roll step pays nothing; a Blow cancelled before any die was
  thrown returns the actions with an "Actions returned" card. Prepared and free Strikes paid
  elsewhere and are untouched.
- **One Blow at a time** (Mike, 2026-10-01: "my partner clicked attack twice, and it popped up two
  defense boxes", and a stale Defend task from an earlier attack lingering in the prompt). A
  second declaration by the same attacker now replaces a Blow nobody has answered yet (the
  replaced card says so, its actions come back, and the new Blow pays), and is refused once a
  defender has committed or a die is in flight, with a notice naming the Blow in play. The
  defender's prompt therefore shows one task per attacker.
- **A player could not Expose the Zone the card gave them** (Mike, 2026-10-01: "when my partner
  attacked me with a committed strike, it gave an error saying he could not expose my zone because
  my character is not owned by him"). The Position block offers the Expose to the right side, but
  the Zone lands on the other side's body, which a player cannot write. The choice now goes to the
  GM's client over the system socket, as Apply does: it checks the asker owns the choosing side,
  that both sides are the card's, marks the Zone and posts the Exposed card, and answers the asker.
  The Zone a Controller opens on a Bound partner takes the same path. With no GM connected the
  player is told whose owner must mark it.
- **The out-of-reach warning never reached the attack flow's cards** (Mike, 2026-10-01: "he was
  within my range, but I wasn't within his range. It should have put the warning into chat, while
  still allowing it"). The immediate card worked the note out before the die; the card the flow
  resolves per pairing had the note written as empty. One reading now serves both
  (`SwCheck.rangeNoteFor`), taken from the two tokens as they stand when the Blow resolves, for a
  character's weapon and for an adversary's attack row alike. Said, never refused, as before.
- **0.5.2 shipped with its version stamps still reading 0.5.1** (`SYSTEM_VERSION` in config.mjs
  and `--sw-css-version` in the stylesheet), so every client on 0.5.2 saw the stale-copy warning
  that those stamps exist to raise. Both read 0.5.3 now, and `build_all.mjs` refuses to pass while
  the two stamps and system.json disagree, the check the packaging script already made.

---

## 0.5.2 (2026-10-01): the Bind under the arrow, and locked fields that explain themselves

Built from Player's Handbook v4.10, unchanged. Two pieces of feedback on 0.5.1, both from Mike.

### Changed

- **The Bind chain is drawn lighter, and beneath the targeting arrows** (Mike, 2026-10-01: "The
  Bind line is overpowering the Target Distance arrow"). The rails are a fraction of their old
  width (1.5 to 3.5 pixels at the scene's scale), the underlay, rungs and arrowhead are dimmer, the
  label is smaller with a more transparent pill, and the binds layer now sits under the targets
  layer, so the arrow and its distance pill read over the chain rather than vanishing under it.
  The label stands off the midpoint far enough to clear the distance pill at any zoom, since both
  used to want the same spot.
- **A locked field on the character sheet says what it means** (Mike, 2026-10-01: "any uneditable
  field should have a tooltip with more info"). For a player, Ancestry, Bloodline, Culture,
  Background and Calling are text (0.5.1); hovering one now shows the chassis's description
  followed by its effect: Human gives the ancestry's line and then Humanity's description and
  effect, Soldier gives the story and then what it trains. When the character owns the Root
  Talent, its description and effect stand in for the chassis's summary of it (they said the same
  thing twice), and the Root is named only when its name differs from the chassis's (a Bloodline's
  Root carries the Bloodline's name). Ancestry Vigor, Calling Vigor and Ancestry Speed say where
  the number comes from and what it feeds. The lock line, "Set at character creation. The GM
  changes it.", stays as the footer.

### Added

- **`content/chassis.json`**: every authored chassis, enabled or not, written by `build_foundry.mjs`
  beside the Constellation index. The sheet reads a chassis from the compendium first and from
  this index behind it, so a Background or Calling the Enabled? column has switched off (Soldier
  and Berserker today) still explains itself on a character that chose it, and a name the GM typed
  that matches nothing in the book says so ("Not a chassis the compendium knows"). A world chassis
  Item of the same name wins over both, as a world Basic Action does.

### Fixed

- The world's `systemVersion` stamp now follows a release that carries no migration step. It stayed
  at the last release that had one (0.5.1 after this upgrade), although the comment above
  `migrateWorld` promised it was written on every check.

### Notes

- The text in those tooltips is the spreadsheets' as authored. The three Roots a Human character
  sees still name the pre-v3.3 bonus types ("+1 status bonus", "+1 circumstance bonus"), which the
  style check already counts as an advisory, and Rage's effect in `callings.xlsx` still reads
  "Temp HP", "◆" and "Duration 10 rounds". Mike's cells; the tooltips will follow them.

---

## 0.5.1 (2026-10-01): auras on the map, and the player-facing sheet

### Added

- **Auras: every range a creature carries can be drawn on the map** (Mike, 2026-10-01; ruling 66
  in `v4.10-sync-report.md`). Natural Reach, Total Reach, an Unwieldy dead zone, every Talent or
  Maneuver with a "within N feet" and any ring drawn by hand are one list on the actor, drawn by
  one renderer: whole grid cells measured from the edge of the space with exact diagonals, the way
  the book measures. Each range carries a **Visible** mark, set from the Token HUD's new ring
  button and its palette (one row per range, a Custom row, right-click to switch all off) or from
  the ring icon on the sheet's Talent, Maneuver and Ranges rows. While an encounter runs a
  combatant's Visible ranges are pinned on everyone's map; everything else shows only as the local
  hover, select or drag preview, which is how Reach always worked. Marks live on the actor; the
  data sets the defaults through a new **Aura** column in the spreadsheets (Torchbearer Human
  `15 ft allies visible`, Rally `30 ft allies`, Mark Prey `60 ft`, Battle Cry `15 ft enemies`,
  Rebounding Toss `none`), and the converter warns when an Effect says "within N feet" and the cell
  disagrees. Colour by audience: allies green, enemies red, everyone violet. Hidden tokens show
  nothing to players and a dashed ring to the GM; GM-only custom rings never reach players. Two GM
  controls on the Token layer, **Suppress auras** and **Clear aura marks**, and a client setting
  **Show pinned auras**. Foundry 14's token-attached Regions were considered and rejected because
  their exact-diagonal circle is an octagon that leaves out cells the rules put inside. Owned
  Talents from before the column receive their compendium copy's aura in the migration.
- **The Bind on the map.** A chain between the two bound tokens for everyone who can see both,
  labelled with the implements; a Controlled Bind points from the Controller with a Control pill.
  The Bound, Controlling and Controlled effects say what they are, carry the partner as origin and
  the particulars in their description, and there is one per Bind: condition effects now sit under
  the static ids the token palette uses, so a rules-set status shows lit there and a click toggles
  it instead of laying a twin beside it. A Bind formed from a card against a partner the player
  does not own is completed by the partner's owning client.
- **Exposed on the token**: four statuses (Exposed: Head, Torso, Arms, Legs) mirror the Zones both
  ways, from the sheet, the cards, the Posture reveal, Recenter, the round's end and the palette.
- **Rules pages for the Bind and for Exposed** in the STARWROUGHT Reference journal, opened from
  the Bind and Exposed card titles, the sheet's Bind line and EXPOSED badge, and the Bound row on
  the Effects tab.
- **Adjusted cards.** Whatever a player changes by hand on their character is said in everyone's
  chat, once: actions left, Temporary Vigor, Dying, Hero Points, Size, Senses, Languages,
  Familiarity, the Adjustments fields, Resistances, Weaknesses, Immunities, coin, a Zone Exposed by
  hand, and gear added, dropped, drawn or stowed. The system's own spends and cards are not said
  twice; the GM's edits are silent.
- **Spend Hero Point.** A player's Hero Points show a count and a Spend button that posts to chat;
  only the GM adds them.
- **`data/maneuvers.xlsx`**, the second actions workbook, generated from the roster's 39 Maneuvers
  (Aid stays in `actions.xlsx`) with `Enabled?` blank on every row, so no Basic Maneuver ships
  until Mike enables it (Mike, 2026-10-01: "get rid of all of these"). The converter reads every
  actions workbook in `data/`, errors on a name defined twice, and carries over the actions of a
  workbook that is absent this run (the untracked `actions.xlsx` on a fresh clone).

### Changed

- **The weapon-row Strike buttons print the cost glyph large and gold**, as the Maneuvers tab does
  (Mike: "very hard to see the number of actions").
- **Names print plain beside one gold glyph**: "Bull Rush" and ❷, not "Bull Rush ❷ ❷". The data
  and the compendium keep the glyph in the name, since document ids hash it.
- **The sheet for a player**: Ancestry, Bloodline, Culture, Background, Calling, Ancestry Vigor,
  Calling Vigor and Ancestry Speed are read-only text; Level is a badge with three Milestone star
  pips; Refuse Death is disabled unless Dying with a Hero Point; a Talent, Constellation or
  Chassis opens read-only; a Talent's image opens it rather than sending it to chat. The GM keeps
  every field.
- **The stance chips are labelled "Standing stance"**, with a hint saying the Combat Prompt
  pre-selects it; they stay because the prompt, the GM's standing-stances control, Reaction
  Strikes and the flow-off path all read them.
- **The Biography and Notes editors lay out and save.** The sheet's stylesheet had collapsed the
  editor to nothing and hidden its edit button; an open editor now survives a re-render.

### Fixed

- **A night's rest no longer hands out a Hero Point** at 0.
- **A Defense roll inside a Bind records the adversary attack's name** as the implement rather
  than "weapon".
- **From the adversarial review** (2026-10-01, fifteen agents over the change set): a GM-only
  custom ring is filtered where the range list is read, so it never reaches a player's preview,
  palette or HUD badge; forming a Bind over a Bind with someone else ends the old one first, on
  both sides; every Bind carries an id, kept in the emptied record, so the pair-keeper can tell a
  Bind one side ended while nobody could write the mirror from a mirror never written, and clears
  it instead of re-forming it on every scene load; the rules' condition writes and the migration
  touch only an effect under the condition's static id or carrying that one status, so an
  authored effect with several statuses (a net that is Prone and Restrained) is never deleted as a
  twin; a player who declined a Talent's build-time question has a Choose control on the
  read-only Talent sheet that asks again; a Maneuver from `data/maneuvers.xlsx` is stamped with
  that workbook as its Source, and keeps the book's group (its sheet) as its folder and category
  rather than collapsing into one "Basic Action" heap; a player-owned adversary's reset arrow is
  said in chat like its pips; a custom ring of 0 feet (the adjacent squares) is listed, as the
  renderer always drew it; ring labels print through the same plain-name rule as the sheets;
  switching the reach or aura client setting redraws both layers; an open Biography editor's
  draft is written to the character when the sheet redraws under it (the change the editor fires
  is dropped while a sheet renders), on the adversary sheet too; a canvas layer drawn between the
  canvas turning ready and its hook is destroyed rather than left as a ghost; the empty Maneuvers
  panel now says to enable a row rather than to rebuild; FEATURES.md no longer says a rest leaves
  a Hero Point; `data/README.txt` documents the Aura column.

### Not built

- Mike asked whether each Defense after the first in a round should take a cumulative -1. PHB
  v4.10 has no such rule, so nothing was built; it is recorded under "Questions for the author" in
  the sync report.

---

## 0.5.0 (2026-10-01): Player's Handbook v4.10, the attack flow

### Added

- **The Exchange is played as declare, commit, reveal, roll, resolve** (Mike, 2026-10-01; ruling
  65 in `v4.10-sync-report.md`). A Strike at one or more targets no longer rolls at once: the
  attacker declares the Maneuver and it locks; every defender commits, in private, a Defense
  (Evade or Guard) and an answer (nothing, a Reaction they own, or a ⓿↺ Posture Talent with the
  Zone it Exposes); when all have committed the choices reveal together; then the players roll. A
  player-controlled attacker rolls Attack once and that roll is read against every defender's
  Threshold; a player-controlled defender of an adversary's Blow rolls Defense against the
  adversary's Attack Threshold; player against player is not an opposed roll. Each pairing then
  gets today's full resolution card (Position, damage, the Reaction's charge).
- **The Combat Prompt**, a small non-modal window that opens for whoever has to act: the defend
  prompt (Defense, the answers legal for it, a Zone for a Posture, your Threshold if you are a
  character, Commit; your standing stance pre-selected), the locked state ("2 of 3 defenders
  ready"), Roll Attack and Roll Defense, and a GM row per adversary target. It closes itself when
  you have nothing left to do and reopens from the attack card.
- **One evolving attack card** per attack in chat: attacker, Maneuver, each target's status
  (Waiting, Committed, the revealed answer, the outcome), the roll, who is awaited, and one button
  for the viewer's own next step. GM controls on the card: Cancel, Reset defenses (everyone chooses
  again), Resend prompts, and Answer with standing stances, which commits every defender who has
  not answered with their current stance so an absent player never holds the table.
- **Adversary attacks start from the adversary sheet**: each attack row has the three Strike
  buttons, declaring against the GM's targets; player-controlled targets get the defend prompt and
  then Roll Defense against the attack's Threshold, which players never see. Adversary against
  adversary is the GM rolling the attacker flat against the defender's Threshold.
- **Privacy and authority.** Commitments live only with the coordinator (the GM's client when one is
  connected, else the attacker's) until the reveal; nothing about them is written to a message,
  flag or document before then. Every change goes through the coordinator over the system's new
  socket channel, with a revision number so a stale prompt cannot alter a newer state, and with
  ownership checked on the coordinator, never from a button being visible. Thresholds are computed
  from actor data on the coordinator; a client sends only choices. An adversary's Thresholds are
  never shown to players; a character's Threshold is shown to the attacker only with the new
  world setting `attackShowPcThresholds`. The world setting `attackFlow` switches the whole flow
  off, restoring the 0.4.2 behaviour (the stance read at the die).
- **What the two-client tests settled** (2026-10-01). A request is stale only against a revision
  older than the start of the current phase or than a reset, so one defender's commit never
  refuses another's. Cancel keeps the attacker's spent actions, since the declaration is the
  Maneuver. With no GM connected the attacker's client coordinates, holds the GM controls, and
  answers adversary targets with their standing stances at once; a GM-authored card then waits
  for a GM to return and adopt it, and an adoption before the reveal resets the defense phase. A
  player's reload reopens the prompt from the card; the coordinator's reload restores its private
  commitments from its own browser. The card prints "vs N" only beside a defender the attacker
  rolls against: where the defender rolls, their die meets the adversary's withheld Attack
  Threshold, and the Defense dialog now says so in place of its Threshold box. No enabled ⓿↺
  Posture Talent ships in the current data, so the prompt offers none yet.
- **What the adversarial review settled** (2026-10-01, ten agents over the change set). The
  coordinator reads who is asking from the server's own stamp on each socket message, never from
  the payload, so a forged `userId` cannot act as the GM or another player; requests and replies
  are addressed to one user and the server delivers them to that client alone, so a commitment
  never crosses another player's browser; a state broadcast is a wake-up only, and every client
  takes the state from the card's flags (authored by the coordinator or a GM, which the server
  guarantees), so a forged broadcast cannot replace a record, Expose a Zone or plant a roll; a
  reload believes only cards their coordinator could have authored. Two rolls landing within one
  card write no longer resolve every pairing twice. A roll carries the revision it was built
  against from before its dialog opened, so a Reset and re-reveal while the dialog was up refuses
  the late die instead of reading it against the new answer. A Blow persisted at the reveal
  itself (the coordinator lost between the reveal's two writes) now moves on to the dice when a
  coordinator picks it up. Reset defenses is offered only while defenders are choosing, since a
  die already paid for cannot be unpaid, and a reset closes any Zone a revealed Posture Exposed.
  When the last GM leaves mid-defense the coordinating client answers adversary targets with their
  standing stances rather than stalling. At a table with no GM the coordinating attacker now sees
  and may use the GM controls, as the docs said. The "no coordinator" message no longer tells a
  player to cancel what they cannot, and a slow coordinator is reported as a timeout, not as
  gone. The resolution cards use Foundry 14's `applyMode` and no deprecated roll-mode constant.
  Four unused language keys are gone. The docs now say plainly that the "never shown" rule for
  adversary Thresholds holds inside the flow: a Reaction Strike and the flow-off path print the
  number on their card as 0.4.2 did, and `attackFlow` governs characters' Strikes while an
  adversary's attack row always declares.
- **Every spend is said in public chat** (Mike, 2026-10-01). When a player-controlled actor spends
  actions in an encounter, a card names what it was (in the book's glyph), how many actions it
  took, and how many are left this round, with the reserved count while Preparing. Moves, Raise a
  Shield, Recenter, Prepared and Abandon carry the same line on the card they already post, so
  nothing is said twice; the overspend card now ends with the count too. The GM's adversaries stay
  quiet unless they overspend. Drawing or stowing a weapon is labelled "Interact: <weapon>".
- **Out of reach is said on the attack card** (Mike, 2026-10-01). A melee Strike at a target
  farther than Natural Reach plus the weapon's reach, or a ranged or thrown Strike beyond the
  weapon's range, still rolls; the card notes the distance and the reach for the GM to rule on.

### Changed

- **The cost glyphs on the Maneuvers tab are large and bright** (Mike, 2026-10-01): the ❶ ❷ ❸
  beside each Maneuver and Basic Action went from small text to a 1.45rem gold glyph with a dark
  halo, since the count is what a player reads off that list in a fight. The spend cards use the
  same size.
- **The pre-roll dialog counts actions in figures**: "3 of 6 actions left this round", matching the
  spend cards, where it read "3 of six".
- **The Pronouns row is gone from the User Configuration window** (Mike, 2026-10-01). A
  `renderUserConfig` hook removes the field from Foundry's own sheet on render; the stored value is
  untouched and the row returns if the hook is removed.

---

## 0.4.2 (2026-10-01): Player's Handbook v4.10, equipment authored in a spreadsheet

### Added

- **Weapons, armor and shields are authored in `data/equipment.xlsx`** (Mike, 2026-10-01), built
  from the handbook's Chapter 5 tables and authoritative for them from now on (ruling 64 in
  `v4.10-sync-report.md`). Three tabs: Weapons (Kind Melee or Ranged, Handling, Group, Damage,
  Reach or Range, Traits, Price, Notes), Armor (Zone, Protection, Load, Price, Traits, Material)
  and Shields (Bonus, Hardness, Load, Price, Note), each with the `Enabled?` column; shields have
  a tab of their own because the book keeps them apart from armor and their columns differ. The
  converter writes `assets/equipment.json` with an `enabled` flag on every row and regenerates the
  roster's four equipment blocks from the sheet (every row, since the web app and the Constellation
  Compendium are the authoring views), so hand edits to those blocks are now pointless, as they
  are for the ancestries block. The Foundry build reads `equipment.json`, ships only the enabled
  rows under the same document ids as before (an owned sword keeps its UUID), stamps them with the
  source `data/equipment.xlsx` as it does the sheet's actions, carries a weapon's Notes column into
  its description, falls back to the roster when the file is absent, and stamps the equipment
  counts into `content/sync.json`. The workbook was written with every row enabled; Mike curated it the same day, so Foundry ships 4
  of 29 weapons (Unarmed Strike, Dagger, Shortsword, Spear), 9 of 20 armor pieces (the padded and
  plate pieces) and no shield. Items already on a character sheet are untouched.

---

## 0.4.1 (2026-10-01): Player's Handbook v4.10, the Enabled? gate and Counter at Expert

Two rulings from the author after 0.4.0 shipped, recorded as rulings 60 to 63 in
`v4.10-sync-report.md`. The handbook did not move.

### Added

- **The spreadsheets decide what ships.** Every talent sheet but Lore's, the Backgrounds sheet and
  the action sheets now carry an `Enabled?` column. A row reading Yes ships to Foundry; anything else (blank,
  No) is authored but not visible: no compendium document, no chargen card, no picker entry, no
  Basic Action. A sheet without the column is wholly enabled, since its absence means the sheet has
  not been curated yet (Lore, Languages). A Constellation ships when its Root does. The converter
  keeps every row in `trees.json`, `backgrounds.json` and `actions.json` with an `enabled` flag, so
  the web app and the Constellation Compendium still show the whole book; it warns when an enabled
  Talent sits under a disabled Root, requires a disabled Talent or hands over a disabled Talent
  free, and when an enabled Background grants a disabled Skill. `build_foundry.mjs` writes only the enabled
  documents (document ids are unchanged, so enabling a row later restores the same UUIDs), keeps
  every Constellation in `content/constellations.json` with its flag so a character who already
  owns a Talent of a now-disabled Constellation still resolves it, and stamps the enabled counts
  into `content/sync.json`. Today that is 11 of 31 Constellations and 37 of 177 Talents (Human,
  Serrovane, Evade, Guard, Acrobatics, Athletics, Melee, Lore, Weaponmaster, Dueling and Great
  Weapon Fighting; Lore ships whole because its sheet has no column yet), one Background (Acrobat),
  one Calling (Weaponmaster), one Bloodline (Torchbearer Human) and no Basic Action. The converter also warns that
  Drilled is enabled while the Weapon Familiarity it hands over is not.
- **Chargen with gaps.** Step 0 offers only the Weapon Training whose Root ships (Melee today). A
  card step with nothing enabled says so and lets you continue without a pick; a point slot whose
  named Constellation has no enabled Root, or nothing enabled left to buy (a Calling's free
  Training in a Skill the Background already Trained, with only its Root enabled), says so instead
  of opening an empty picker. The review keeps the book's floor of 14 Talents and also names the
  floor reachable with what is enabled, counting each directed point against the enabled Talents
  that could take it, and measures "short" against that.

### Changed

- **Melee Training grants one Reaction, not two.** Intercept ❶↺ comes with the Root as before.
  Counter ❶↺ now arrives at Expert rank in Melee (the derived rank, which counts a Combat Style's
  points once the Root is owned). The stance chip, its tooltip, the Reaction's hint, the roster's
  Reaction table, the Constellation Compendium, the character sheets, the web app's Reactions
  checklist and the Melee Training Talent's own Effect (reworded in `data/weapons.xlsx`) all say
  so, and a refused Counter stance names the Expert gate. A character saved holding a Counter
  stance at a Melee rank below Expert answers with the basic Defense: the roll sets the stance
  aside with a note, and a one-time world migration (stamped 0.4.1) moves the stored stance back
  to its basic Defense. Adversaries are unchanged: their Reactions are the GM's to declare. The
  handbook still prints Counter under Melee Training; the book is the author's to bring across.
- **Nine Effect cells mended.** Excel's re-save when the `Enabled?` column was added dropped the
  line-break runs that openpyxl had written without `xml:space="preserve"`, welding bold headings
  to the label after them ("PressRequirements"). The cells (Rage, Combat Grab, Missile
  Skirmishing Training, Spear & Polearm Training, Short Grip Strike, Quick Tongue, Rally, Talk
  Them Down, Command the Field) are restored with the line break folded into the heading's run,
  and the converter now warns on any Effect that reads that way.
- **Aid ships nowhere for now.** It is the one row of `data/actions.xlsx`, it is not enabled, and
  the sheet is authoritative for any action it names, so the roster's Aid row stays retired. Enable
  the row and it returns under the same document id.

---

## 0.4.0 (2026-09-28): Player's Handbook v4.10

Not a point release of the rules. Player's Handbook v4.10 rewrites the combat engine, and every
consumer moved with it: the spreadsheets, `roster.json`, the web app, the character sheets, the
Constellation Compendium and this system. The rulings taken where the book is ambiguous are in
`v4.10-sync-report.md` at the project root, numbered, with the questions left for the author.

### Added

- **Six actions a round, spent across Opportunities.** Every combatant receives six actions at the
  start of each round (an adversary its own `actionsPerRound`; Slowed N loses N), and unspent ones
  expire at the end. A Foundry turn is an Opportunity: one Maneuver, or Pass. The turn order wraps
  within the round; a full circuit of Passes ends it, counted as a pass streak on the Combat and
  shown in the tracker header. Pass is a button on the sheet's pips and on the tracker row, live
  only at your own Opportunity; End Opportunity moves play on without Passing. Only an explicit
  Pass counts, or a combatant who cannot act. A table with no GM keeps the streak in memory on one
  elected client. Tracker rows show actions left, the reserved count and an hourglass while
  Preparing.
- **Prepared Maneuvers.** A Committed Strike in an encounter spends one action, reserves two, marks
  the actor Preparing and posts a card; a second card with Finish and Abandon posts when the next
  Opportunity begins. Finish rolls the Strike already paid; Abandon returns the reserve and loses
  the action. A Wound or going down abandons it, a new preparation replaces it, and one that never
  reaches its Opportunity expires with the round. Pass is refused while Preparing.
- **The Exchange.** Three Strikes on every weapon row, ❶ Quick, ❷ Deliberate, ❸ Committed, each
  with its own damage, placement and critical rules; a Quick Strike cannot Critically Hit unless
  the weapon is Agile, and a denied 20 is a Hit that still offers a Flare. The attack card grows a
  Position block once the Result is read: Expose the attacker (any Miss; a Graze against a
  Committed Strike), Form Bind or Take Control when the defender Guarded with a rigid implement,
  the riposte after a Parry, Give ground 3 ft or Step when the defender Evaded, Expose the defender
  on a Committed Hit or a Deliberate Critical Hit, and the Counter's Quick Strike back. Every
  button is an offer to the side the rule favours and is shown only to that actor's owner.
- **Reactions from the same six.** The stance grew from two answers to five: Evade, Guard, Void
  (Evade +2 Situation, Evade Training), Parry (Guard +2 Situation, Guard Training and a rigid
  implement) and Counter (the better basic Defense and a Quick Strike back, Melee Training). The
  attack reads the stance at the roll, folds the +2 into the same Situation stack, charges the ❶ to
  the defender as the roll resolves and drops the stance back to its basic Defense; a Charge button
  covers the case where the attacker's client does not own the defender. A Defense roll against an
  Attack Threshold offers the roller's Reactions in the dialog. A Head Wound blocks Reactions. The
  Token HUD cycles through the stances the actor can actually take.
- **Intercept.** When a Move or Rush carries a token from outside a hostile token's Total Reach to
  inside it, sampled along the path, a card goes to that foe's owners: a Quick Strike button for a
  character (paying ❶↺), or an attack button for an adversary that pays its ❶ and hands the mover a
  Defense roll against the attack's Threshold. Offered only to a foe with Intercept, once per foe
  per move, and never blocks the move.
- **The Bind.** `system.bind` on every actor: neutral, Controlling or Controlled, with the partner
  and both implements named, mirrored onto the partner when one client owns both and otherwise
  left for its owner with a note. Three token statuses (Bound, Controlled, Controlling), a Bind line
  in the sheet header with End Bind, a −2 Situation penalty to attacks with a Controlled weapon, and
  the endings the book lists: a Strike between the two, Recenter, stowing the implement, a
  Controller struck by a third party, and attacking with a weapon other than the Bound one.
- **Support.** +1 Situation to a melee attack per other conscious ally whose Total Reach includes
  the target, to +2, computed from the tokens on the scene, sharing a type with Control's penalty.
- **Vigor, Spent, Wounds per Zone, and Dying from a final Wound.** Vigor is the header bar (10 +
  Ancestry + Calling Vigor at 1st, both again each level; Temporary Vigor drawn on top). At 0 you
  are Spent, a status, not down: every Hit then Wounds the Zone struck, two on a Critical Hit. A
  Critical Hit with a Deliberate or Committed Strike on an Exposed Zone Wounds it; Massive Wounds on
  any Critical Hit; a Graze never Wounds; nonlethal knocks a Spent creature out instead. Each Zone
  counts Wounds against a capacity by Size (2, Large 3, Huge 4, Gargantuan 5, plus an adversary's
  `woundBonus`), with the first effect repeated until the final one: Arms −2 Situation to attacks
  and Guard then useless; Legs Speed halved then Prone; Torso Off-Guard and 1d4 bleed then Dying;
  Head no Reactions then Dying and unconscious. A Wound to a useless limb goes to the Torso; a full
  Torso or Head Wounded again while not Dying begins Dying again. Dying starts at 1, or 2 from a
  Critical Hit, and damage while Dying raises it instead of Wounding. Recovery is Endure against
  10 + Dying + Wounds carried, at the start of each round, prompted by a card. Treat Wound is a
  link on the Zone: Endure against 10 + Wounds carried, ten minutes, one Wound off on a success.
  Refusing Death leaves you Spent and unconscious with your Wounds. A night's rest heals no Wound.
  Wound cards and the applied card say what the body did.
- **Movement in Moves, Steps and Rushes.** A drag within half your Speed and clear of difficult
  terrain is a Step ❶ and never provokes; a straight drag longer than three Moves and within your
  Rush distance is a Rush ❸, charged at once; anything else is one Move ❶ per Speed's worth,
  rounded up, with a note that two Moves is two Opportunities' worth. The card says which and why.
  The drag ruler colours squares pale mint for a Step, one colour per Move (gold first, six in all),
  orange for a Rush and red past what you have left, and the label prints `❶×2` or `❸ Rush`. The
  sheet prints Speed, Step, Rush and Leap; Load Strain comes off Rush and Leap.
- **Round cards.** Recovery at the start of a round while Dying (setting `autoRecovery`, moved from
  the actor's turn to the round); Wind at the end of the third round and after for anyone with Load
  Strain 1 or more, Endure against 10 + Load Strain or Fatigued (−1 Evade and Guard), with the
  status set on a failure; Persistent Damage at the end of every round, rolled fresh from the card,
  with an Endure button to end it and a note that the Torso bleed closes only with the Wound. A
  Zone Exposed by a Posture clears at the end of the round, and Recenter leaves it alone.
- **Melee and Ranged as parents.** Two Weapon Constellations replace Weapons. Every Combat Style
  names one as its parent (a `Parent` column in `combat_styles.xlsx`, `parent` in `trees.json`,
  `parentSlug` on the Constellation Item and `parent` in the content index); a child's points count
  toward the parent's rank once the parent's Root is owned, rank only, Attribute Points counted
  once. The sheet shows a parent's pool and inherited points and a Combat Style's "child of" line.
  `strikeAttributeFor(weapon)` picks the higher of the weapon's natural Attribute and a Combat
  Style's Key Attribute when the weapon's new Style field names a Style whose Root you own.
- **Helms and the Parry trait.** A Closed helm is −2 Situation, an Open helm −1, to Awareness
  checks, the Awareness Threshold and Initiative, matched by the Head piece's name. The Parry
  weapon trait is +1 Gear to Guard while the weapon is held, sharing its type with a raised shield's
  bonus. Flexible, Massive and Unparryable are parsed from trait lines; `rigid` is derived, and a
  bare hand (the Natural Weapons group) is not rigid.
- **Chargen for v4.10.** Step 0 chooses Melee Training or Ranged Training, granted free, each card
  naming the Combat Styles that count toward it. Two Defense Talent Points on two different Defenses
  beside a threat-coverage panel that names the gap. The review prints the Vigor formula, points ÷ 4,
  Trained +3 and the count against the 14-point floor.
- **The Maneuvers pack and the sheet's Maneuvers tab.** The Actions pack is "Maneuvers & Activities",
  regrouped as the book groups them (Motion; Attack; Defense & Recovery; Watching, Deceiving &
  Helping; Handling Things; Special), with Move, Rush, Gain Control, Close, Parry, Void, Counter,
  Intercept and Pass added and a Reactions folder for the Talent-granted Postures (Give Ground, Set
  Your Feet, Posture). Maneuvers and Talents carry the Reaction trait as a flag with its own cost, so
  Aid prints "❶ (⓿↺)". The Item sheet has the cost select over passive and ⓿ to ❻, a Reaction ↺
  checkbox and a Reaction cost. Using a Reaction Maneuver from the sheet spends its cost.
- **Adversaries** carry Vigor typed directly, `actionsPerRound`, `woundBonus`, Wounds per Zone with
  Treat and adjusters, the five stance chips, a Reactions panel, and one Threshold per attack.
- New templates: the stance chips, action pips, Bind line and Wound pips as shared partials, and the
  Wound card. New Handlebars helpers `swActionGlyph` and `swStrikeGlyph`. `minGapAlongPath` in the
  canvas geometry, so the Intercept trigger uses the same edge-to-edge arithmetic as reach.

### Changed

- **No level term in any check.** d20 + Attribute Bonus + Proficiency Bonus + typed bonuses; a
  Threshold is 10 + the same. Defenses, attacks, Initiative and the derived Thresholds all dropped
  it. Adversary Thresholds typed on a sheet are unchanged.
- **Ranks are +3 / +6 / +9 / +12**, gated at levels 1 / 5 / 10 / 15 and 1 / 4 / 9 / 16 points.
  The plates' ring labels say so.
- **Attribute Bonus is points ÷ 4**, rounded down, still capped at +5 (the Key Terms cap is kept
  until the book repeals it; ruling 1).
- **Weapon dice** step at 4th, 8th, 12th and 16th level (were 4th, 12th and 19th).
- **Speed is feet per Move on the one-foot grid.** A Human's is 6; Step is half, Rush five times
  less Load Strain, Leap 10 feet less Load Strain, Crawl 3. Every chassis Speed was re-read from the
  book.
- **Two Defenses at creation, not four.** Trained in all four is no longer granted; two Defense
  Talent Points buy two different Roots.
- **Raise a Shield lasts until your next Opportunity**, and the bonus is derived from the shield's
  raised flag rather than written into the Guard adjustment field. The tracker lowers the shield
  when the Opportunity begins.
- **Recenter** ends any Bind you are in and leaves a Posture's Exposed Zone alone.
- **Protection is 0 on an Exposed Zone only against a Deliberate or Committed Strike.** A Quick
  Strike, and damage that is not a Strike, meets it in full.
- **Zone placement follows the Strike.** A Quick Strike lands on the Torso; a Deliberate or
  Committed Hit may take an Exposed Zone; a Graze is the defender's choice; a Critical Hit the
  attacker's.
- **A raised shield's and a Parry weapon's Guard bonuses are Gear** and do not stack.
- **Conditions** now register 24 token statuses: Spent, Bound, Controlled, Controlling and Preparing
  join the list; Wounded is a single status backed by the per-Zone counts. `conditionValue("wounded")`
  returns the total carried.
- **Naming.** Hit Points are Vigor, Stride is Move, the turn is an Opportunity, Actions are
  Maneuvers (the Actions tab is labelled Maneuvers and keeps its id), "Actions & Activities" is
  "Maneuvers & Activities", the Weapons Constellation is Melee and Ranged, and the cost glyphs are
  ⓿ ❶ ❷ ❸ ❹ ❺ ❻ with ↺ for the Reaction trait. The v3 glyphs ◆ and ◇ still parse everywhere.
- **`showStrideBands` is `showMoveBands`**; the 0.3.x client value stored under the old key seeds
  the new setting's default once, at registration, so a player who had the bands off keeps them
  off. The `autoRecovery` hint now says the check is made at the start of each round.
- **Token resource bars** track `vigor`; `primaryTokenAttribute` is `vigor`; `actions.value` and an
  adversary's `actionsPerRound` are trackable.
- **The converter** (`xlsx_to_trees.py`) validates the `Parent` column (must name a tree, one level
  only, not itself), reads the ancestry index header as Vigor or HP, writes both `vigor` and `hp`
  into the roster's ancestries block for one release, parses ⓿ ❶ to ❻, ↺ and a bracketed Reaction
  cost such as "(⓿↺)" as well as the v3 glyphs, strips glyphs and the trailing cost joiner for
  Requires matching and slugs, and writes `reaction` and `reactionCost` into `actions.json`.
- **`build_foundry.mjs`** carries the parent onto the Constellation Item and the content index,
  writes the Reactions folder from the roster's `postures` block (skipping the four that are also
  Maneuvers so nothing ships twice), keeps a sheet action's document id when it takes a roster row
  over, and reads Vigor from either key.
- **The Constellation Compendium** gained "Rank Math, Attributes and Checks", a Reactions table, a
  "Vigor, Wounds and Dying" appendix, an introduction to the Maneuvers appendix, Shields and Weapons
  paragraphs, parents in the Combat Style headers, and glyph runs in Segoe UI Symbol so ⓿ prints.
- **The character sheets** (fillable and Mira) were rebuilt for v4.10: Vigor with Spent, Wounds per
  Zone with both effects, Speed / Step / Rush / Leap, six action ticks and a Reserved box, Melee and
  Ranged, a Strikes table with the Strike Attribute, a Reactions block, a Bind line, and a reference
  strip; Mira is a Melee Training, Evade and Awareness build at Vigor 20 and Speed 6.
- **The web app** moved with the rules: ÷ 4, no level, ranks +3 to +12 at 5 / 10 / 15, Vigor and
  Spent, Wounds per Zone applied to the derived numbers, Melee and Ranged as parents with the pool
  shown, the threat wheel, two different Defenses at creation, Melee or Ranged Training at step 0,
  Speed in feet, the Recovery Threshold, and a Maneuvers wiki section that an old "Actions" bookmark
  still lands on. The smoke test checks the new pools and that no v3 vocabulary survives in the wiki.
- **`data/README.txt`** documents the `Parent` column, the Vigor header and the v4.10 glyphs.

### Removed

- **The Multiple Attack Penalty**, its Agile ladder, the per-turn attack counter, the `trackMap`
  setting and its hooks, and the adversary sheet's three-step Threshold ladder. `resetAttackCount`
  is exported as a no-op until its callers are gone.
- **The reaction slot** (`system.actions.reaction`). Reactions are paid from the six.
- **The numeric Wounded value.** Wounds are per Zone; an old count had no Zone to go to and is
  dropped by the migration.
- **Stride, Delay and Ready** rows from the roster and the pack; Move, Rush and the Pass row take
  their place.
- **The Task-level Threshold table.** It dated from a baseline where a check carried a level term;
  the roster key stays as an empty list so its readers survive.
- **The Postures table as a table of its own.** The roster's `postures` block is the Reaction table
  now, and its rows ship as a Reactions folder.

### Migrations

The key renames run on first load, in `migrateData`. The Speed conversion is a one-time world
migration: the first GM to open the world runs it at `ready`, it is recorded in the `systemVersion`
world setting, and Speed is stored as typed from then on (a per-load heuristic would have quartered
any v4.10 Speed of 15 or more for ever).

- Actors: `hp` to `vigor` (value, max, temp); `wounded` dropped; `actions.reaction` dropped;
  `details.ancestry.hp` and `details.calling.hp` to `vigor`; `bonuses.hp` to `bonuses.vigor`. The
  world migration brings a stored Speed of 15 or more (a v3 value on the five-foot scale) to
  Speed ÷ 4, so 25 becomes 6, on world actors, world chassis Items and chassis in unlocked packs,
  and says how many it changed. A scene token whose own delta overrides Speed is not visited;
  correct it by hand.
- Items: cost keys `free` to ⓿ and `reaction` to ⓿ with the Reaction flag; a Talent's cost `0` to
  `passive`, and so an Exploration Mode or Downtime Mode Activity's; a Talent filed under the
  retired Weapons slug refiled under Melee (a character whose training was really Ranged moves it
  by hand); a chassis's `hp` to `vigor`; a Constellation's `parent` to `parentSlug`. A Constellation
  Item still carrying the Weapons slug on a character is ignored when the skies are drawn.
- Data: Loose and Move moved from Archery to Ranged, so its compendium id changed with its
  Constellation. A character holding the Archery copy keeps a working Item under the old id, and
  the system files it under Ranged when it prepares the Talent (`MOVED_TALENTS`), so its point
  counts where the book now says.

### Fixed

- **The web app's Endure relief table** read Trained 1 / Expert 2 / Master 3 / Legendary 4 since
  v3.2. Endure Training has relieved 1 at Expert, 2 at Master and 3 at Legendary since then; the
  table now agrees with the Talent and with the system.
- **The converter's name normaliser** dropped only the v3 glyphs, so a Requires cell naming
  "Kip Up" could not match a talent renamed "Kip Up ❶". It strips every cost glyph, a bracketed
  Reaction cost, and the trailing "to" or "or" of a range.
- **The plate renderer** printed a box for ⓿, which DejaVu Sans lacks; it substitutes the nearest
  glyph the font has.
- **The rank rings on the plates** still said Master at L13 and Legendary at L19.

The rest of this list is the adversarial review of the sync (2026-10-01; 44 findings, 40 confirmed,
all applied before the release was stamped; rulings 51 to 59 in `v4.10-sync-report.md`).

- **A Strike made as a Reaction** (Counter, Intercept, the riposte) read and charged the target's
  own Reaction stance, so a Countered fighter in Parry met the attack at +2, paid ❶ and was offered
  a Counter back. It meets the basic Defense only: a Reaction never triggers a Reaction. The
  mover answering an adversary's Intercept likewise rolls the basic Defense, with no Reaction
  offered in the dialog.
- **Counter answered arrows.** A Counter stance was honoured against any attack, charging ❶ and
  offering a Quick Strike back at a bowman thirty feet away. It answers only a melee Blow from a
  foe within Reach; anything else meets the better basic Defense, charges nothing, and the card
  says so.
- **The Bind was offered for whips, Unparryable attacks and arrows**, and never recorded the
  attacking weapon, so the Controlled −2 keyed on the attacker's first held weapon rather than the
  one that was Stopped. The offer requires a bindable attack, the card says when there is nothing
  to bind, and both weapons travel from the card into the Bind.
- **`STRIKE_KINDS.exposeOnMiss` was never read.** It is now the switch the Position block consults,
  and a Quick Strike's Miss Exposes the attacker as the Result table says (ruling 51).
- **Zone Protection double-counted the Zone bonus** on an unarmored Zone of a character, because the
  derived display number already carried it. The raw armor number and the bonus are now separate.
- **The Speed ÷ 4 conversion ran on every load and every update**, so a v4.10 Speed of 16 was
  stored as 4. It is a one-time world migration (see Migrations).
- **A world Constellation Item from 0.3.7 wiped its parent** out of the registry for the whole
  world, because its blank `parentSlug` overwrote the index. A blank world parent falls back to the
  registered one.
- **Movement read the stored Speed, not what the Legs allow**, so an adversary's Legs Wounds never
  reached the ruler or the charge, and a Speed of 0 (the final Legs Wound) was read as the default
  6. Movement reads `moveSpeed`, and a Speed of 0 is charged as **Crawl ❶ per 3 feet**, which never
  provokes; the ruler and the card say Crawl.
- **A lone combatant got six fresh actions on every Next Turn**, and lost its Prepared Maneuver
  with them. Only its Pass ends the round now; any other Next Turn is its next Opportunity.
- **Turning `trackActions` off also switched Intercept offers off.** The gate wraps only the spend;
  classification and the offer run regardless.
- **The Intercept answer card rolled the mover's Defense against whatever they had targeted**
  instead of the interceptor. The button carries the interceptor, so the Position offers name and
  act on the right foe.
- **The old `showStrideBands` value was never read**, although the docs said it was. It seeds the
  new setting's default at registration.
- **Exploration and Downtime Activities printed ⓿** ("Free action"), because they were built with
  the v3 cost key "0". They are passive, in the build and in a 0.3.7 world copy.
- **The adversary sheet listed Parry, Void, Counter and Intercept as "Reactions it has"** for every
  creature. The panel lists only the creature's own Reaction abilities; the four stay live on the
  stance chips for the GM to declare.
- **The weapon sheet's Bind-trait hint never rendered**: it read the trait flags from the wrong
  path.
- **A stance chip disabled by a Head Wound said "needs Evade Training"** to a character who owned
  it. The chip and the token HUD say "You cannot use Reactions." instead.
- **The Equipment tab's attack number omitted the Arms Wound's −2** that every roll applied.
- **The chargen footer called the Background's Lore a free Root.** It is a spent Lore Talent Point,
  as the book and the wizard's own slots say.
- **A ranged weapon in hand counted as a rigid implement on the sheet but not at the roll.** The
  Actor document now trusts the data model: a weapon without the Flexible trait, or a shield.
- **Travel speed in miles per hour** rounds down (Math Conventions), on the sheet and in the app.
- **The web app** counted a Combat Style's points toward Melee or Ranged without the parent's Root
  (ruling 13), dropped a v3.4 Archery "Loose and Move" silently, applied an Arms Wound to Guard but
  not to attacks, halved Speed once whatever the Legs held, printed "1.5 mph", and imported a JSON
  character without migrating it. All six are fixed and the smoke test covers them.
- **The character sheets** clipped Mira's page-2 details at the page edge, dropped the last clause
  of three reference-strip sentences without a word, painted two section captions past their bars,
  ignored her rapier's Parry trait (+1 Gear to Guard), and counted the three Origin points twice
  in the build note. A line that no longer fits fails the build.
- **The plates** matched Requires against glyph-free names with a v3 stripper, so Kip Away and
  Aggressive Block ⓿ hung off their roots; printed a bare "0" for ⓿ (DejaVu Sans has neither ⓿
  nor ⓪); and the retired Weapons plate was never pruned and shipped in the system. The renderer
  prunes what it did not render and `build_foundry.mjs` mirrors it.
- **`data/README.txt`** still said Category must be "Save", that "Defense" was not in the
  converter's vocabulary, and used a Golarion proper noun as its example; `check_style.py` scans it
  now. **The converter** says so when no actions workbook is present and `actions.json` is left as
  found.

---

## 0.3.7 (2026-09-26): Player's Handbook v3.4

### Added

- **Actions are authored in a spreadsheet** (Mike, 2026-09-26). `data/actions.xlsx` is the first
  workbook that is not a Constellation: its index lists actions by Name and Type, its sheets hold
  one action per row (Action, Cost, Traits, Prerequisites, Requirements, Trigger, Description,
  Effect, Automation), and the converter writes `assets/actions.json` from it. The sheet is
  authoritative for any action it names: the roster's row of the same name retires from the
  compendium, the web app and the Constellation Compendium, under the same document id, so an Aid
  already sitting on a character keeps its link. Roster rows the sheet has not reached stay put.
  Aid is the first, and its text now differs from Player's Handbook v3.4 (a single action with a
  Relevant Check, rather than a prepared reaction): the sheet ships as written, and the handbook
  is Mike's to bring across.
- **Basic Actions on the Actions tab.** Every character's Actions tab opens with the Basic Actions,
  grouped and foldable, read straight from the compendium rather than copied onto the sheet, so a
  rewrite in the spreadsheet reaches every character on the next build. Click a name to use it as
  that character (the card goes to chat, or the check it calls for is rolled), or copy it down to
  make it the character's own. The sheet's `Basic Action` type and the roster's Encounter Mode
  rows carry the flag; Exploration, Downtime and Postures do not.
- **Actions carry an Effect, Prerequisites and Automation notes.** Effect is the rules text,
  Description the flavour line above it, and the card prints both. The Automation column travels
  with the action onto its Item sheet as notes; nothing acts on it yet, and that column is where
  the talent-automation grammar will land once it has one.
- **Targeting arrows follow a drag** (Mike, 2026-09-26). While a token is being dragged, its
  arrows and their distances are drawn from the drag clone on the dragging user's own screen,
  whichever end of the arrow is moving, so the number shown is the one the move would produce and
  a player can stop where a target comes into reach, or leaves it, before the move is paid for.
  Everyone else's arrows stay on the committed square and catch up on the drop, because the drag
  clone exists only on the client doing the dragging. The reach bands already did this; the
  arrows now do the same.

### Changed

- **Weapon traits are Situation** (Mike's ruling, 2026-09-26). Gear is reserved for something
  intrinsic to the piece itself: a raised shield's bonus, a weapon's quality, later a magical
  property. Parry, Sweep and Unwieldy describe the moment, not the weapon. This closes the question
  the 0.3.6 rename left open.
- **The converter reads a workbook that is open in Excel** from its last saved version instead of
  skipping it. Skipping wrote a `trees.json` without the open workbook's trees, and nothing said so
  loudly enough.

### Fixed

- **The Constellation Compendium printed `<br>` as text**, 145 times, wherever a cell had a line
  break. The rich-text formatter now breaks the line.
- The web app's How to Play callout still named the retired bonus types.

---

## 0.3.6 (2026-09-26): Player's Handbook v3.4

### Added

- **Relevant Check** (Mike, 2026-09-26): a roll whose Constellation the actor chooses, subject to
  their justification and the GM's approval, which is how Aid is being written. A button on the
  Constellations tab and a macro open a picker of every Constellation at the character's rank,
  Trained first by modifier, Untrained after, with a line for the reason and an optional Threshold.
  The modifier beside each name is the check engine's own, so a Might Skill under Load Strain
  ranks where the roll will land rather than where the training alone would put it. The roll is
  an ordinary check in the chosen Constellation, so a critical can Flare it, and the card's
  subtitle names the Constellation and the reason, which is what the GM approves. Adversaries
  get a warning instead: they carry Thresholds.

### Changed

- **The bonus types are Situation, Condition and Gear** (Mike, 2026-09-26). They were circumstance,
  status and item, which echoed another game's words for the same three ideas. The stacking rule
  is unchanged: highest bonus and worst penalty of each type, added across types. Situation is
  where you stand and what is happening around you (cover, high ground, an ally's help, a foe
  Off-Guard); Condition is something on you (Frightened, a stance); Gear is what you hold or wear
  (a raised shield). The engine still understands the old names, so a macro that passes typed
  modifiers under them lands in the right bucket; Active Effects never carried a type, since they
  can only move the sheet's untyped adjustment fields. One thing the rename deliberately did not
  decide: every weapon trait the book prints (Parry, Sweep, Unwieldy) grants a Situation bonus or
  penalty, which under a source-based scheme reads as Gear. They stay Situation until Mike rules.
- **Player's Handbook v3.4**, written from Mike's v3.3 by `assets/phb_edit.py`, which gained a
  rename mode: it swaps a type word only where it qualifies a bonus or penalty, so "an item, a
  spell" is untouched while "the item bonus to Guard" becomes "the Gear bonus to Guard", and it
  refuses if Word has split the word itself across runs. It also catches the handbook's elided
  form, "+2 circumstance to Evade", which the condition table uses throughout. Nine paragraphs and
  sixty table cells change (82 words), the stacking paragraph gains a sentence naming the three
  types before its examples, and the edition line on the cover moves. Nothing else in the file is
  touched, and no old type word survives in either form.
- **The spreadsheets are being brought across by hand** during the automation pass, so
  `check_style.py` now reports, as an advisory count per file, how many old type words remain in
  shipping content. `data/SYNC.json` stays at v3.3 until that pass is done, so the drift check
  keeps saying so.

---

## 0.3.5 (2026-09-26): Player's Handbook v3.3

Two things the wizard made harder than they needed to be.

### Changed

- **The whole Talent card is the button.** Buying a Talent in the wizard meant clicking its name,
  and only its name: a target one line high, with nothing to say so. The card is now the button,
  lights up gold on hover the way the Constellation chips do, and works from the keyboard.
- **The wizard says when the thing blocking Next is below the fold.** A greyed Next and a small
  footer link were the only cues, and a step with its unspent point out of sight read as "Next is
  broken". Now a bobbing "A point is still to spend below" badge sticks to the bottom edge of the
  pane while that is true (click it to jump), the footer line reads "Next needs: Trained in
  Acrobatics" with an arrow that appears when it is below, and Next's own tooltip names it.

---

## 0.3.4 (2026-09-26): Player's Handbook v3.3

### Added

- **A stale-copy warning.** The "missing scrollbar in Edge" of the last three releases was never
  Edge and never the stylesheet: the server sits behind Cloudflare, which rewrites Foundry's
  `Cache-Control: no-cache` into a four-hour browser cache and caches the files at its own edge, so
  a browser that had visited recently kept the old stylesheet while a fresh one got the new. Every
  file is affected on every update, scripts and templates as much as styles, and the result is
  indistinguishable from a broken release. Foundry reads `system.json` on the server, so
  `game.system.version` is always current; the code and the stylesheet now each carry their own
  version stamp, and at load the system compares all three. A mismatch posts a persistent warning
  naming what is stale and telling the player to hard-reload. `assets/package_system.mjs` refuses
  to package unless the three stamps agree, so a release cannot ship warning about itself. The
  README says how to turn the caching off at Cloudflare, which is the actual fix.

---

## 0.3.3 (2026-09-26): Player's Handbook v3.3

### Added

- **Targeting arrows carry the distance.** Each arrow is labelled with the gap to its target,
  measured edge to edge in whole squares with exact diagonals, the same arithmetic as reach and
  the Unwieldy penalty. Gold when the target is within the source's Total Reach, plain otherwise.

---

## 0.3.2 (2026-09-26): Player's Handbook v3.3

### Changed

- **The attack dialog no longer reveals the defender's answer.** It showed "Evade (10) · stance",
  which told the attacker both the Defense and the number to beat before the die was thrown.
  Now it says only that the defender's stance meets the roll, and the card reveals which Defense
  and what Threshold once the roll is made. A Defense forced from code is still named, since the
  attacker chose it. If the defender was answered with something other than their stance (Evade
  while Grabbed), the card says why, in place of the dialog.
- **A change of stance is no longer announced to the table.** It told everyone, the GM's monsters
  included, which Defense a character had just switched to, and told the players the same about a
  monster. A player's change is now whispered to the GM only; a GM's change goes nowhere. The
  roll's card is where an answer is revealed.

### Fixed

- **Scrollbars that some browsers would not draw.** The bright bar was applied through the
  standard `scrollbar-color` property, which in Chromium means "use the native scrollbar, in these
  colours". Browsers that draw native scrollbars as overlays, Edge among them, then hide the bar
  until the pane is actually scrolling, so a clipped tab looked like one that did not scroll at
  all. Chromium only honours `::-webkit-scrollbar` styling when the standard properties are left at
  `auto`, and that styling forces a classic bar that is always drawn; the system now sets the
  standard properties back to `auto` and carries the design in the `::-webkit-scrollbar` rules,
  keeping `scrollbar-color` only for engines without them.

---

## 0.3.1 (2026-09-26): Player's Handbook v3.3

What the second look at 0.3.0 found.

### Changed

- **The attack dialog no longer offers the attacker a choice of the defender's Defense.** It states
  the defender's answer, "Evade (10) · stance", and that is that: the defender decides, and to be
  answered differently the defender changes their stance on their sheet or Token HUD. The answer is
  still read again at the moment of the roll. A caller can still force a Defense in code, for a
  Talent that targets Awareness or Endure specifically; the dialog then shows the forced one.

### Fixed

- **The character sheet's tabs could not be scrolled.** Not a scrollbar problem: Foundry keeps a
  window's content at `overflow: hidden` on purpose and expects the tab to claim the remaining
  height and scroll it, and ours never did, so everything below the fold was simply clipped with
  no bar at all. The active tab now flexes to fill the window and scrolls, on every sheet.
- **The roll dialog's labels and hint were unreadable on the light UI theme.** Two causes. DialogV2
  wraps its content in its own `<form>`, so the template's nested `<form class="check-dialog-form">`
  was dropped by the parser and every rule on that class, the label colour included, had been dead
  since the dialog was written; the wrapper is a `<div>` now. And Foundry colours form labels and
  hints from theme variables that, under the light UI theme, are dark ink meant for parchment, on
  our night background. The dialog now sets those variables to its own ink.
- **Dropdown lists in the system's windows washed out.** The browser draws a select's list from the
  element's colour scheme rather than its CSS, so it painted our light ink on its own white list.
  The system's selects now declare a dark colour scheme.

---

## 0.3.0 (2026-09-26): Player's Handbook v3.3

The first playtest's findings.

### Added

- **Targeting, made visible.** An arrow on the map from each token to whatever it is targeting, in
  the targeting player's colour, for everyone who can see both tokens; a line under each combatant
  in the Combat Tracker naming its targets; and a red tint on the rows of whoever the active
  combatant has in its sights. Foundry's own indicator is four small brackets only the targeting
  player sees. Targets are written onto the token as they are acquired (`flags.starwrought.targets`),
  so they belong to the creature rather than the user, survive a reload, and are readable by every
  client. A Strike falls back to the one remembered target when you have no live one. Ending the
  combat clears every remembered target on the scene. Client setting `showTargetArrows`.
- **Stance: the defender chooses.** "The defender decides whether to Evade or Guard", and the attack
  dialog had been asking the attacker. Every actor now carries a stance, Evade or Guard, shown as
  two chips in the sheet header and as a button on the Token HUD, one click to flip. The attacker's
  roll reads it: the dialog preselects the defender's stance and marks it, keeps all four Defenses
  for the table that rules otherwise, and the card names whichever was used. The stance and the
  Threshold are read again at the moment of the roll, so a defender who flips while the attacker's
  dialog is open is answered with the Defense they flipped to. A change of stance during an
  encounter is announced in chat. "Evade is unavailable while you are Grabbed or Restrained": a
  Grabbed defender's Evade is marked unavailable on the chips, the HUD and in the dialog, which
  preselects Guard instead; choosing it anyway is allowed and says so.
- **The Unwieldy penalty is applied.** A Strike with an Unwieldy N weapon against a target within N
  feet takes its −2 circumstance penalty automatically, measured edge to edge on the grid with the
  same arithmetic as the reach band, and the card's modifier line says so. Ranged weapons with the
  trait are handled the same way. The Grabbed clause is announced rather than enforced: a warning
  to the attacker and a card in chat, and the roll posts.

### Changed

- **The compiled packs leave git.** They are LevelDB, and a Foundry running against the linked repo
  folder rewrites their log and manifest files every time a world opens, which dirtied the tree on
  every session and invited committing a half-written database. `packs/_source` is committed
  instead, and the release workflow runs `build_foundry.mjs` to compile it before packaging.

### Rulings

Readings the handbook does not settle, taken so the code could be written, and flagged here so
they can be overruled in the text.

- **"Within N feet" is a gap of N or less.** The handbook measures reach edge to edge and treats a
  target at exactly your reach as in reach, so the same inclusive reading is applied to Unwieldy's
  "within N feet". The alternative, strictly less than N, made a Spear's Unwieldy 3 band a square
  ring three cells deep on every side (9-by-9 around a Medium token), which is what the playtest
  saw and read as a bug. It was not a bug under either reading: on a one-foot grid with exact
  diagonals the corner cell two across and two up sits at 2.83 feet, inside 3 either way. The
  inclusive reading adds the cells at exactly 3 feet along each axis, which at least makes the shape
  read as the arithmetic it is.

### Fixed

- **A blank Threshold in the roll dialog was read as zero.** Foundry hands a blank number box back
  as null, the guard let null through, and `Number(null)` is 0, so every untargeted roll of 10 or
  more was a Critical Success with no Threshold line on the card to explain it. A blank box now
  means no Threshold is known. Pre-existing, found while the dialog was being reworked.
- **A check's caller-supplied modifiers were silently dropped.** `SwCheckConfig.modifiers` was
  documented and defaulted and never read: `SwCheck.roll` built its parts from the sheet and the
  dialog alone. Anything a caller worked out for itself, which is now how the Unwieldy penalty
  arrives, went nowhere. Fixed; the parts now include them.
- **Scrollbars on the character sheet were still thin and dim on some elements.** The bright bar
  was applied by a list of tag names, and Foundry sets its own thin dim bar on every element from
  inside a cascade layer, so any element the list missed kept Foundry's. The rule is now `*` as
  well; unlayered styles win over layered ones regardless of specificity, so it takes everything.
  The one bar core hides on purpose, on the collapsed-sidebar chat overlay, stays hidden.

---

## 0.2.0 (2026-08-27): Player's Handbook v3.3

### Added

- **The three-action turn, tracked.** Three actions and a reaction, shown as pips on the sheet
  while an encounter is running, reset at the start of each turn. Spent automatically for Strikes,
  Raise a Shield, Recenter, drawing or stowing a weapon, and moving. Movement is charged by
  distance, which a one-foot grid makes meaningful: 30 feet on a Speed of 25 is two Strides.
  **Nothing is prevented.** Going over the budget posts a card in chat naming what was done and by
  how much it went over, and the action still resolves. Armor is the same: it takes a minute per
  point of Protection, the system says so, and then gets out of the way. World setting
  `trackActions`.
- **Held, worn and packed.** Equipment now has a place rather than a boolean. Held is in your
  hands, worn is on your body, packed is in a bag. The Equipment tab is laid out that way: what is
  in hand, armor by Zone, and everything else together. Taking armor off puts it in your gear, and
  a bare Zone offers whatever you have packed for it. Shields and weapons can be stowed and drawn,
  which was not possible before. Existing characters migrate: worn armor stays worn, a wielded
  weapon stays in hand.
- **Reach, drawn on the map, in grid squares.** Reach is measured edge to edge, so adjacent is a
  gap of zero feet and one intervening square is one foot: it is a question about squares, not a
  radius. Whole cells are lit and every outline runs along a grid line, and because diagonals are
  exact the shape comes out a stepped octagon. Three bands, innermost first: **Unwieldy** in red,
  the dead zone where a long weapon takes its −2; **Natural Reach** in faint blue, what your body
  reaches; **Total Reach** in gold, Natural Reach plus the longest melee weapon in hand. A cell is
  filled in the innermost band it belongs to so the colours do not stack, but each band outlines
  its own edge regardless, because a longspear is Unwieldy 7 against a Natural Reach of 2 and the
  faint ring would otherwise disappear inside the red one. A battleaxe shows 4 feet, a longspear 16
  with red at 7, empty hands your Natural Reach. Client setting `showReach`.
  - **The bands follow a token as it is dragged**, before the move is committed, so a player can see
    what they would threaten from a square and stop there rather than spend a second action fixing
    it. They snap back if the drag is cancelled. The shape does not depend on where the token is, so
    it is built once in the token's own cell coordinates and cached, and a drag only moves the
    container: 0.037 ms per frame at the longest reach in the book, against 4.16 ms to rebuild, or
    about a fifth of one percent of a 60fps frame. The shape is regenerated only when the reach
    numbers, the token's footprint or the scene grid change.
- **The drag ruler, coloured by Strides.** A Stride carries you up to your Speed for one action, so
  a drag across the map is up to three decisions. The squares Foundry highlights are now coloured by
  which action pays for them: green for the first Stride, gold for the second, orange for the third,
  red for anything past what you have left. The ruler line matches, and the waypoint label prints
  the cost in actions beside the cost in feet ("60 ft ◆◆◆", or "90 ft ◆◆◆+1" past a full turn).
  The count runs from where the drag began against the actions remaining, not from the start of the
  turn against a full three, because movement already made has already been charged: walk 30 feet,
  start a fresh drag, and the next 25 are green again. Outside an encounter a full three is assumed.
  Nothing is prevented; the red squares are a warning and the overspend still goes to chat. Client
  setting `showStrideBands`. The ruler extends whatever class is configured rather than a fixed one,
  so it composes with a module that has already replaced it.
- **Distribution to a server that is not this machine.** `assets/package_system.mjs` builds
  `dist/starwrought.zip` with `system.json` at its root, plus a standalone `dist/system.json` for a
  manifest URL. LevelDB's per-process `LOCK` and `LOG` files and the `packs/_source` build inputs
  are left out. Given `--repo owner/name` (or `GITHUB_REPOSITORY`, as inside a GitHub Action) it
  rewrites the manifest and download URLs in both copies, which have to agree because Foundry reads
  `manifest` from the installed system when it checks for updates. `.github/workflows/release.yml`
  runs it on a `v*` tag and attaches both files to a GitHub Release, refusing to publish if the tag
  and the manifest version disagree. The archive name carries no version on purpose: a
  `releases/latest/download/<asset>` URL only resolves if every release names the asset the same.
- **A character-creation wizard.** Nine steps in the handbook's order, forced forward: you cannot
  pass a step with a choice unmade or a Talent Point unspent. Choices are written to the character
  as you make them, and **Back unwinds them**: the Talents that step added are deleted, the fields
  it set are restored, and the points it spent are forgotten. Clicking an earlier step in the trail
  unwinds everything between. State lives on the Actor, so a reload does not lose your place.
  A finished 1st-level character comes out at the handbook's stated 17 Talents.
  - Enforces root-first, Requires as an OR, tier gates measured after the point lands, capstone
    prerequisites, and the rule that identity Roots are never bought.
  - Handles the Become Trained in X keyword properly: it buys the Root when the Constellation is
    closed and a deeper Talent when it is already open, so a Calling and a Background that both
    want Athletics do not waste a point.
  - Handles granted points: a Talent with a Grants clause pushes its point onto the step where you
    took it and blocks Next until it is spent. Opening points offer only Roots.
  - Every Lore is its own Constellation, copied from the one authored template, with its own rank.
- **`FEATURES.md`**, describing what the system does rather than what it contains.
- **`assets/build_all.mjs`**, one command for the whole pipeline plus the handbook drift check.
- **`data/SYNC.json`**, recording the handbook version the repository is synced to. The build
  carries it into the system as `content/sync.json`, readable in game as
  `game.starwrought.rules.phb`.
- A cost range on Actions and Talents (`costMax`, `costMode`), so the sheets print what the book
  prints: "◆ to ◆◆◆" for Strike, "◆ or ◆◆◆" for Disarm.
- The Multiple Attack Penalty dialog now opens on the step the character has reached this turn,
  counted from the start of its turn and reset when the turn comes round. World setting `trackMap`.

### Changed

- **Load Strain relief starts at Expert**, following the v3.2 reword of Endure Training: 1 at
  Expert, 2 at Master, 3 at Legendary, and nothing at Trained. A 1st-level character in mail now
  carries one more point of Strain than before.
- `slugify` and the action-cost parser live once, in `module/config.mjs`, and the content build
  imports them rather than keeping a second copy that could disagree.

### Fixed

- **Diagonals were not being measured exactly.** The handbook is explicit that they are, and the
  manifest was leaving Foundry on its default of equidistant, so a diagonal step cost the same as
  a straight one and every diagonal distance read short. The grid block now declares exact
  diagonals. This is a system-level rule rather than a per-scene one: the Scene document has no
  such field, so it takes effect for every scene, and it needs a Foundry restart to load.
- **Scrollbars are bright everywhere**, not only inside the system's own windows.
- **A dropdown made a choice look like it had already been made.** Picking where a point goes was a
  `<select>` that opened already showing the first entry, so a Defense point read as "Awareness,
  settled" rather than "four Defenses, pick one". Every Constellation a point may go to is now a
  chip, grouped by category the way the sheet groups them, and **nothing is selected until you
  click it**: until then the panel says "Choose where this point goes, then choose a Talent" and no
  Talent list shows. Clicking a chip swaps the list beneath it. A slot with only one Constellation
  in scope still just names it, because there is nothing to choose.
- **Lore appeared in two places at once.** An opened Lore (X) carried the Lore template's authored
  category, which is Skill, while an unopened one filed under Lore. Every Lore now files under
  Lore, on the sheet and in the pickers. That also fixes a Lore Talent Point being unable to reach
  a Lore you had already opened.
- **A blocked step did not say what was blocking it.** If the unspent point was below the fold, the
  only signal was a greyed-out Next and a scrollbar too dim to notice. Scrollbars across the system
  now use the gold-on-black theme with a full-width thumb, and a blocked step names what is
  outstanding in the footer, next to the disabled button. Clicking that name jumps to the slot and
  flashes it.
- **The wizard made you click choices that were not choices.** A point with exactly one legal home
  is now spent for you. "Become Trained in X" against a Constellation you have not opened can only
  buy X's Root, and that purchase is what makes you Trained, so there was nothing to decide and the
  wizard now just does it. The same goes for the Calling point at creation, which can only buy the
  signature technique at its Root. Automatic spends are marked and locked, since there is nothing
  to take them back to; Back still unwinds the choice that granted them. Nothing changes where a
  real choice exists: a Training into a Constellation that is already open still asks, because the
  point buys something deeper there instead of being wasted.
- **Weaponmaster did not hand over Weapon Familiarity, and nothing ever asked which Weapon Group.**
  Drilled says "You gain the Weapon Familiarity Talent for free. Choose one Weapon Group in which
  you are Familiar", and neither half was machine-readable: the effect was prose, so no
  implementation could act on it. Two things were wrong underneath, and both are fixed at the
  source rather than special-cased in the system.
  - The spreadsheets gained a **`Choice`** column (a build-time pick a Talent demands) and a
    **`Free Talent`** column (a Talent handed over with no point spent). Three cells filled: Weapon
    Familiarity asks for a "Weapon Group or Technical Weapon", Drilled asks for a "Weapon Group"
    and hands over Weapon Familiarity. The converter validates that a Free Talent names a real
    Talent somewhere in the book.
  - **Familiarity is now derived from what the Talents recorded**, not only from the free-text
    field on the sheet. Before this, Weapon Familiarity had no mechanical effect at all: nothing
    knew which Group you were Familiar with, so a Practiced weapon still dropped a rank. A
    first-level Weaponmaster with a battleaxe was rolling at +0 Weapons Proficiency instead of +4.
  - The wizard asks the question as the Talent lands, and so does the `createItem` hook, so a
    Talent dragged straight onto a sheet is asked too. The Item sheet shows an unanswered choice
    and lets you fill it in later.
  - **Asked once, not twice.** Drilled's group has to be one you are Familiar with, and the
    Familiarity it hands over is the only one you have, so the two are the same answer. A granting
    Talent's answer now carries across to the Talent it grants whenever it is a legal answer there,
    and the single prompt says so. Weapon Familiarity taken on its own still asks its own, wider
    question, which includes the Technical weapons.
- **The wizard's Constellation picker would not stay open, and showed the wrong Talents.** The
  `<select>` was wired as an ApplicationV2 action, and actions fire on *click*: opening the dropdown
  fired the handler with the value it already had and re-rendered the wizard, which closed the
  dropdown before a choice could land. Picking an option then changed the select without changing
  the list beneath it, so it read "Berserker" over Armored Fighting's Talents. Every Constellation's
  Talent list is now rendered up front with only the selected one shown, and the picker is an
  ordinary `change` listener that toggles between them. Nothing re-renders, so the dropdown behaves
  like a dropdown, and the selection survives the re-render that follows a purchase.
- **Ten Actions had the wrong cost.** The parser counted every diamond in the name, so
  "Strike ◆ to ◆◆◆" became a flat three-action activity, and so did Grapple, Shove, Trip, Disarm,
  Reposition, Ready, Sneak, Demoralize and Recall Knowledge.
- An Action was literally named "Disarm  or": the glyph stripper knew about "to" but not "or".
- Familiarity, Resistances, Weaknesses and Immunities rendered blank on the sheet, because the
  join helper did not know a `SetField` hands it a Set rather than an Array.
- The adversary sheet printed raw i18n keys (`STARWROUGHT.ZONE.HEAD`) in the Zones table.

### Handbook

Written into `Starwrought_Players_Handbook_v3.3.docx` from Mike's v3.2, by `assets/phb_edit.py`:

- *Deadly dX* now says it is a critical effect of the weapon rather than one of the dice rolled for
  damage, so it is added after the doubling and is not itself doubled. Repeated as a note on the
  order of operations.
- Roll Playing Conventions now states the conversion the book had never printed: a Threshold is ten
  plus the modifier of the check it stands in for. Repeated in the Key Terms entry.

---

## 0.1.0 (2026-08-27): Player's Handbook v3.1

First release. A complete system rather than a module on another one.

### Added

- Actor data models for characters and adversaries, and Item data models for Constellations,
  Talents, chassis, weapons, armor, shields, gear and actions.
- Derived data: Attributes from Talents, Proficiency Rank from spend and level with the Origin
  pooled, Hit Points from Ancestry and Calling, the four Defenses and their Thresholds, per-Zone
  Protection with the material step, Load Strain, weapon dice and specialization.
- A check engine with player-facing rolls, target Threshold reading, the Graze band, and the
  Multiple Attack Penalty including the Agile ladder.
- A damage pipeline following the printed order of operations, with per-Zone Protection, the Graze
  Cost, Dying, Wounded, Recovery checks and Refusing Death.
- Flares offered on any critical, including for Constellations the character has never opened.
- Three sheets, chat cards, 19 conditions as token statuses, and initiative by activity.
- Seven compendium packs generated from `data/*.xlsx` by `assets/build_foundry.mjs`.
- A 1-foot grid with Size-driven token footprints.
