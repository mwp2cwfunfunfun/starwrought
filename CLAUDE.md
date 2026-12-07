# STARWROUGHT: working agreement

Classless d20 TTRPG, pf2e-inspired, data-first, built for Foundry VTT.
Full system rules live in `starwrought-core-design.md`. Read it before designing anything.

## Scope

**Application code is in scope (Mike, 2026-08-27).** The old standing rule ("Claude does not update
application code") is retired, not suspended. Claude edits the spreadsheets, the templates, the
pipeline scripts, and the generators, and runs the pipeline. No permission round-trip per file.

What replaces it is not a shorter fence but an ordinary engineering obligation: **know which files
are sources and which are output, and leave the repo building.**

### Sources, and what they generate

| Edit this | Never hand-edit this |
|---|---|
| `data/*.xlsx` | `assets/trees.json`, `backgrounds.json`, `languages.json`, `actions.json` (the converter writes them; `assets/parse_rules.mjs` then writes `rules` into them, 0.16.0) |
| `assets/roster.json` (hand-kept blocks) and `sheet_spec.json` | the `ancestries` block of `roster.json` (the converter overwrites it from `ancestries.xlsx`), and its `weaponsMelee`, `weaponsRanged`, `armorPieces` and `shields` blocks (overwritten from `equipment.xlsx`); `assets/equipment.json` |
| `assets/app_template.html`, `constellation_template.html` | `Starwrought_App.html`, `Starwrought_Talent_Constellations.html` |
| `assets/*.py`, `assets/build_phb.js` | `assets/constellations/*.png` and the `.plates.json` sidecar beside them, the PDFs, the compendium |
| `foundry/starwrought/FEATURES.md` | `Starwrought_Foundry_Features.docx` (`assets/build_features_docx.py` lays the Markdown out as a Word document for printing or a PDF) |
| `foundry/starwrought/` **except** `packs/`, `content/`, `assets/constellations/` | those three, which `assets/build_foundry.mjs` regenerates |
| `data/SYNC.json` (via `build_all.mjs --accept-phb`) | `foundry/starwrought/content/sync.json` |
| `data/conditions.xlsx` (0.33.0) | `assets/conditions.json`, the `conditions` block of `roster.json`, `foundry/starwrought/content/conditions.json` |

**The web app and the Foundry system are siblings, not a chain.** Both read `assets/trees.json`,
`assets/actions.json` and `assets/roster.json` (the Foundry build also reads `assets/equipment.json`,
whose rows the converter mirrors into the roster's equipment blocks for the app); neither reads the
other. Asked whether the app should read the Foundry
compendia instead (Mike, 2026-08-27): no. It would make one consumer depend on another consumer's
output, swap two JSON files for 364, and give the app a shape built for Foundry rather than the
tree structure it actually wants. The thing that keeps them in step is `build_all.mjs` and the
handbook rule, not a shared data path.

Hand-editing a generated file is not forbidden, it is simply pointless: the next pipeline run
destroys it. Fix the source.

### The pipeline

One command runs all of it, then checks for handbook drift and that the system's three version
stamps agree (`system.json`, `SYSTEM_VERSION` in `module/config/system.mjs`, and `--sw-css-version-<name>`
in each of the twelve stylesheets `system.json` lists (eleven, one per window, since 0.10.1; `awareness.css` since 0.48.0) with the map in
`foundry/starwrought/styles/README.md`; a release bumps them all, or every client sees the
stale-copy warning naming the file). The same check fails when a `.css` in `styles/` is not listed
in `system.json`, and when one selector list is declared twice anywhere in `styles/`, since two
declarations would make the load order decide which reads:

```
node assets/build_all.mjs              # every step below, in order, then the drift check
node assets/build_all.mjs --check      # only the drift check
node assets/build_all.mjs --skip-slow  # skip the plates, the sheets, and the compendium docx
node assets/build_all.mjs --accept-phb # record the current handbook as synced, once the work is done
node assets/build_all.mjs --content    # the content loop (0.8.0): spreadsheets to the web app and the pack sources, no compile, drift a warning
node assets/build_all.mjs --equipment  # the equipment workbook ALONE (0.30.0): equipment.json, the roster's four blocks, the web app, the pack sources
node assets/build_all.mjs --conditions # the Conditions workbook ALONE (0.33.0): conditions.json, the roster's conditions block, the web app, the system's content
```

**THE HANDBOOK RULE (Mike, 2026-08-27, standing).** When the PHB moves, everything downstream moves
with it: `data/*.xlsx`, the web app, the Foundry system, the system's `FEATURES.md`, and its
`CHANGELOG.md`, which gets an entry every time even if only to say what moved. `data/SYNC.json`
records the version the repository is synced to; `build_all.mjs` exits 1 while the handbook on the
shelf is newer, and refuses to stamp a new version until the changelog and the features file both
name it. The Foundry system carries the stamp into the game as `game.starwrought.rules.phb`.

**Since PHB v4.25 the rule has two halves (Mike, 2026-11-15; ruling 264).** "I removed ALL Talent
details in Chapter 6 as well as ALL of the Maneuver details from Chapter 8 from the PHB; it is a
lot of work to keep it consistent with the talent spreadsheets in the data folder. Once all of the
spreadsheets are finalized, I will use them to build that part of the PHB." So: **the handbook is
authoritative for the general rules and for the tables it still prints** (Chapters 1 to 5, 7 and
8's general rules, the Conditions and Traits tables, Chapter 5's equipment), and a change there
moves everything downstream as above; **`data/*.xlsx` is the ONLY source for what a Talent, a
Maneuver, an Activity or an Endeavor says**, a change there is the content loop's and never a
handbook sync, and no handbook redline is proposed for one.

**And a third part since 2026-11-15 (Mike; ruling 297): the equipment tables left the book.** "I
removed the armor and put in a placeholder ... Same for Shields ... And weapons": Chapter 5's
Armor Pieces, Shields, Melee Weapons and Ranged Weapons tables now read "This section will be
populated from the Spreadsheets in the StarWrought data folder". So **`data/equipment.xlsx` is
the ONLY source for a weapon, a piece of armor, a shield and a kind of ammunition**; the Weapon
Traits and Armor Traits tables and Chapter 5's prose are still the handbook's. Where this file
says above that the handbook is authoritative for "Chapter 5's equipment", read: for its trait
tables and its prose.

**And a fourth part since 2026-11-18 (Mike; ruling 322): the Conditions.** "can we build a
conditions.xlsx that includes every condition, and the automation effects (if any) of it?",
then, by question: the workbook is the source the system reads and **the only authority for
what a Condition says and does**. `data/conditions.xlsx` was filled once from the handbook's
v4.25 Conditions table; from then on the sheet is the word, a change to a row is the Conditions
build's (`build_all.mjs --conditions`) and never a handbook sync, and no handbook redline is
proposed for one. The table is still printed in the book (Mike takes it out when he chooses), so
the two may differ: the sheet wins, and nothing checks the book against it. Where this file
says above that the handbook is authoritative for "the Conditions and Traits tables", read: for
the Traits tables.

**And a fifth part since 2026-12-06 (Mike; ruling 580): the handbook carries no specifics until
everything is finished, and the sync is no longer deferred.** "sync the handbook/commit the
edited v4.25. Remember though that I am not going to be putting specific talents, etc. in the
handbook until we are DONE done, in the future". So a handbook sync is about the GENERAL RULES
alone; no redline is proposed that puts a specific Talent, Maneuver, weapon, armor piece or
Condition into the book; and when he saves the edition, comparing it with the committed file and
following what moved is ordinary work again (the "big sync at the end" of 2026-12-02 is
withdrawn). The v4.25 as he saved it on 20 November 2026 was synced and stamped with 0.50.0.

The individual steps, from the project root, in this order. They need `openpyxl`, `matplotlib`,
`reportlab`, `python-docx`, and the `docx` npm package; all are installed.

```
python assets/xlsx_to_trees.py        # data/*.xlsx -> trees/backgrounds/languages/actions/equipment JSON and the roster's generated blocks. Refuses to write on errors.
node   assets/parse_rules.mjs         # (0.16.0) every Automation cell parsed once with the system's grammar: `rules` into the JSON, the Root's chassis blocks into the roster records, `@Maneuver[...]` expanded. Exit 1 on a line it cannot read.
python assets/inject.py               # templates + JSON -> the two root HTML files
python assets/render_constellations.py # -> assets/constellations/*.png
python assets/sheet_gen.py            # -> the fillable and Mira character sheets
node   assets/build_phb.js            # -> Starwrought_Constellation_Compendium.docx
node   assets/test_rules.mjs          # the automation framework's self-test (0.9.0): exit 1 on a failing check, else "rules framework: N checks passed"
node   assets/build_foundry.mjs       # -> foundry/starwrought/{packs,content,assets/constellations}
python assets/build_features_docx.py  # FEATURES.md -> Starwrought_Foundry_Features.docx (print or PDF)
python assets/check_style.py          # the two absolute rules below, enforced. Exit 1 on a violation.
```

**Not a step, a status: `python assets/highlight_automation.py`** (2026-11-08; Mike: "Any automation
fields that I may have mis-typed, or for which there are not yet Kinds, highlight those cells in
red"). It reads every workbook directly, hands the Automation cells and the `@Maneuver[...]`
markers to `assets/lib/parse_cells.mjs` (the system's grammar and the build's resolver over the
trees and Maneuver rows read from the same workbooks, so it works while the converter is refusing
to write), paints a cell that does not read solid red with a comment giving the grammar's message
and why (mis-typed, no kind yet, not yet readable), clears its own red when the cell reads again
(a yellow of Mike's underneath is recorded and restored), and writes `automation-cells-report.md`
in the project root. `--dry-run` reports only. The workbooks are loaded with `rich_text=True`, so
the Effect cells' formatting survives the save; a workbook open in Excel is not written.

**The last line of every build is the report (0.20.1; Mike, 2026-11-08: "create an excel sheet
every build, with build issues/errors that I can fix/need to decide something/inconsistencies/
rulesdecisions. include your recommended solution as well").** `build_all.mjs` pipes every step's
output and, on every path out (clean, a failed step, stamps, drift, the stamp, `--check`), writes
`build/build-log.json` and runs `assets/build_report.py`, which writes `build-report.xlsx` in the
project root: Summary, Issues (Severity Error / Fix / Decision / Note, Where, the step's words,
the recommendation, first seen), Decisions, Red cells. It adds its own red-cell analysis
(importing `highlight_automation.py`, writing nothing; the index analysis went with the index,
0.40.0) so a build the converter refused still gets a full report. `assets/open_decisions.json` is HAND-KEPT: the
standing questions only Mike can close, one object each with its recommendation; add a row when
a sync or a build leaves one, mark it decided with the ruling number for one build, then delete
it. A new warning the pipeline learns to print gets its row in `RULES` in `build_report.py`, with
the recommendation, in the same commit. The report's exit code never fails a build.

**THE BUILD SAYS WHAT IS WRONG WITH WHAT IS WRITTEN, NEVER WHAT COULD BE WRITTEN (Mike, 2026-12-02,
standing): "No need for you to look for places where an effect CAN be automated... it just clutters
up the build report."** His example was the converter's "Effect says 'within 10 feet' but no ring
is set: write '[AURA 10 all]' ..." (17 rows of his report that day), which read every Effect's
prose for a distance and asked for a ring. That check is gone from `aura_for` in
`assets/xlsx_to_trees.py` (a filled Aura cell that disagrees with the Effect still warns: two
things he wrote that differ). No step may scan Effect, Description or Requirements prose for
something a cell could automate and report it, as a warning, a note or a red cell. A cell he
wrote that does not read, two things he wrote that disagree, and a thing he wrote that nothing
ships are findings; an empty Automation cell is not. Left as they were, one line each and his
by earlier plans: the build's `checks: ... still read from the Effect's prose` and `resolve: ...
still run by their name` census lines.

**No workbook has a `_Tree Index` since 0.40.0** (Mike, 2026-12-02: "Maintaining _Tree Index is
an unnecessary recordkeeping task"; ruling 403), so `assets/index_sheets.py`, which kept the tabs
current from 0.20.0, is deleted. A tab is what its header row says; Where the source of truth
lives, below, has the rules. A leftover index tab in a workbook is read by nothing.

`build_foundry.mjs` sits next to `build_phb.js` for the same reason: both read `trees.json`,
`actions.json` and `roster.json` (and `build_foundry.mjs` reads `equipment.json`), so both must
re-run whenever any of those change. It writes `packs/_source/*.json` and then
compiles the LevelDB compendia with `@foundryvtt/foundryvtt-cli` (a devDependency); `--no-compile`
stops after the sources. Document ids hash the pack plus the document name, so they survive a
rebuild, which matters because an id becomes a compendium UUID the moment a Talent lands on a
character sheet. `check_style.py` scans the system's `lang/en.json`, its templates, and
`packs/_source/`, so the Foundry content is held to the same two rules as everything else.
Since 0.9.0 `build_foundry.mjs` also imports the system's own grammar module,
`foundry/starwrought/module/rules/grammar.mjs` (pure, as `config.mjs` is), and parses every
Talent's and action's **Automation** cell through it: a line that does not parse fails the build
with `automation: <Constellation> / <Talent>, line <n>: <message> ("<text>")`, the Aura column's
precedent, and a clean cell is written onto the document as `system.automation` (the text) and
`system.rules` (the parsed rules). The converter copies the cell through as text and knows nothing
of the grammar, so Python and JavaScript never hold two parsers. `node assets/test_rules.mjs` is
the framework's self-test, run by `build_all.mjs` in every step-running mode (`--check` runs none) as the step `test_rules`, right
before `build_foundry`. One kind is defined since 0.10.0, `bonus` (the automation framework,
below), so a cell may hold blank lines, `#` comments and `bonus` lines; the summary line reads
`automation: N rules on M documents (K kinds in use)`, its plurals counted, or `automation: no
rules (1 kind defined, none in use)` while no cell uses the kind, which is today.

**THE CONTENT LOOP (Mike, 2026-10-03; system 0.8.0; rulings 115 to 117).** "I want the ability to
add to any of the data spreadsheets and run a command or a script to incorporate those into the
Foundry VTT module... (and add them into the local web app)." `node assets/build_all.mjs --content`,
or a double-click on `sync_content.cmd` in the project root, runs `xlsx_to_trees`, `inject`,
`render_constellations --changed` (a sidecar `assets/constellations/.plates.json` of tree hashes;
only a changed or new Constellation's plate is drawn, gone ones pruned), `build_foundry
--no-compile` and `check_style --quiet`, skips the sheets, the compendium docx and the features
docx, never compiles the LevelDB packs, and reports handbook drift under a "HANDBOOK DRIFT (a
warning in content mode)" banner and exits 0, because adding a Talent to a sheet is not a handbook
sync (ruling 115); **since 2026-11-07 it also runs `parse_rules --lenient`** (Mike, with new
sheets half-authored: "there are some duplicates and other missing items in terms of the
spreadsheets, but let's make a new build anyway"): an Automation line the grammar cannot read is
stored on its Item as an error entry (red on the sheet, skipped in play, the shape the client
gives a GM's bad textarea line) and listed under an "AUTOMATION ERRORS (a warning in content
mode)" banner, while the release pipeline still fails on the first such line; and the converter
resolves a Maneuver on two sheets of one workbook (an enabled row over a disabled one, else the
earlier sheet) and a tree indexed in two workbooks (the first read stands) with a warning each,
never an error, so a restructure in progress builds; a failing step and the stamp check still exit 1, and `--content` with
`--skip-slow`, `--check` or `--accept-phb` is an error (a handbook sync is never stamped from the
mode whose point is that it is not one). `build_all.mjs` resolves the Python its steps run with by
probing for the four modules they import (`STARWROUGHT_PYTHON`, the project's `.venv`, `python`,
`py -3`, then every install `py -0p` lists), makes `.venv` in the project root and installs the
modules into it when nothing on the machine has them, and prints the one it chose: Mike's first
double-click of `sync_content.cmd` ran as the PC's other account and found C:\Python313 without the
user-site modules Dad's account had (2026-10-03). `.venv/` is gitignored. `build_foundry.mjs` stamps every document with
`flags.starwrought.contentHash` (a short SHA-1 of its canonical content, keys sorted) and writes
`packs/_source/index.json` (`stamp`; a `build` hash over every document hash in id order, which
changes only when content does; `system`; and per pack every document and folder with `_id`,
`name`, `type`, `file`, `hash`), which Foundry serves as a static file. In the open world the GM
runs **Sync content** (`module/apps/content-sync.mjs`; Settings > STARWROUGHT > Sync content,
`game.starwrought.syncContent()`, and offered at load when the index's `build` differs from the
world setting `contentBuild`, recorded silently when the plan is empty): a diff of the index
against the compendia by id and hash, shown as a plan (create, update, delete, by name, folders
too; a pre-0.8.0 pack has no hashes, so its first plan is every document as an update) before it
is applied with each pack unlocked for the write and re-locked in a finally, `keepId` on creates,
`recursive: false, diff: false` on updates, stale system documents deleted by name (a GM's own
content belongs in the world; ruling 116), then `contentBuild` and `contentStamp` recorded,
`reloadContentIndexes()` (`helpers/content.mjs`) refreshing the registry, the chassis index, the
Basic Maneuvers and the party's Activities, every open sheet re-rendered and one GM-whispered card
as the record. Ticked by default, the sync also refreshes the characters' owned copies of changed
Items (found by their recorded compendium source, else by type and name), keeping `quantity`,
`state`, `raised`, `choice.value` and the copy's `_id`, written with `swAnnounced` (ruling 117).
The full `build_all.mjs` with Foundry closed is still what compiles the packs, for a release or a
fresh install. Since 0.9.0 the loop also runs `test_rules` (the automation framework's self-test)
before `build_foundry`, and `build_foundry` parses every Automation cell: a line the grammar does
not know fails the step naming the Constellation, the Talent and the line, before the sources are
written, so the open world never syncs a half-built set (the automation framework, below).

**The compiled packs are not in git, and since 0.8.0 they are a release artifact.**
`foundry/install.mjs` links the repo folder into Foundry's data directory, so a running Foundry
rewrites the LevelDB log and manifest files under `packs/<pack>/` every time a world opens;
committed, they dirtied the tree on every session. `packs/_source/*.json` is committed and is the
source of truth, with `index.json` beside it since 0.8.0; `build_foundry.mjs` compiles it locally,
with Foundry closed, and `.github/workflows/release.yml` compiles it again on a fresh checkout
before packaging. An open world is brought up to the sources by Sync content in game, never by a
recompile under it: the compile fails while Foundry holds the packs open, which is the restart the
content loop removes.

### What is expected of a change, not asked permission for

- **Back up before a destructive pass.** `backup/pre-<version>/` is the convention; two exist.
- **Leave it building.** `xlsx_to_trees.py` must report zero validation errors,
  `node assets/smoke_test.js <extracted app script>` must come back SMOKE CLEAN (extract the script
  with the one-liner in `data/README.txt`), and `python assets/check_style.py` must exit 0.
- **Look at it.** The app is HTML: serve it and drive it. Several real bugs in the v1.8 and v3.0
  syncs (mojibake on every plate, a migration that silently dropped a character's Calling, rows
  overflowing the sheet) were invisible to the test suites and obvious in a browser. The Foundry
  system is the same rule: `node foundry/install.mjs`, launch a world on it, and drive a character.
  Its first build had four bugs no unit test would have caught (a module namespace written to at
  init, `getRollData` mutating the live system object, Flares that would not turn off, and raw
  i18n keys on the adversary sheet), and every one of them was obvious on screen in a minute.
- **Say what you changed and what you left.** Version syncs get a `v<version>-sync-report.md` in the
  project root, listing the rulings made on ambiguous PHB text. Those reports are how the handbook
  gets corrected: v3.1 adopted most of the v3.0 report's rulings verbatim.

Still worth a question rather than a guess: **a rules ambiguity with two defensible readings**
(they go in the sync report), and **deleting authored game content**, which is Mike's call every time.

## Standing design rules

**The Root Rule (v0.38).** Every constellation root and every bloodline root must carry (1)
something that gets *rolled*, so the constellation can Flare from the one talent every member owns,
and (2) something that *improves at Expert/Master/Legendary*. The `X Training` roots are the model:
"add the constellation's proficiency to its checks" satisfies both in one clause. Scaling shape is
chosen for flavor, not uniformity (Rage graduates damage, halfling luck graduates uses per session,
Stonewise graduates reach). Keep ancestry and bloodline bonuses narrow and circumstantial, because
every character gets both roots free.

**VTT assumption (Mike's ruling, v0.40, standing).** STARWROUGHT assumes a virtual tabletop. Not
"supports one," assumes one. The grid is 1 foot, diagonals are measured exactly, and every weapon has
a reach in feet. Since 0.42.0 a space has a height, twice its width, and every distance is
measured in three dimensions, body to body. There is no battlemat fallback and no theatre-of-the-mind mode, and Claude should
stop offering them.

What this licenses, and Claude should design accordingly: **arithmetic and tracked state are now
cheap, and decisions are the only real cost.** Per-zone Protection, the material-weakness step, the
damage order of operations, Exposed zones, Wounded, Dying, Persistent Damage, MAP, Load Strain,
attribute derivation and rank thresholds are all things software does for free. Do not simplify a
rule to spare a player arithmetic. Do simplify a rule that asks a player to hold more than one
decision in their head at once.

The standing risk to flag, not to solve: **a rule that needs GM judgement inside a formula cannot be
automated.** "Expose a plausible zone" is the current example. Prefer rules a machine can resolve, and
put the judgement at the edges rather than the middle.

**Style rule (standing, absolute).** No em-dashes in game prose, anywhere, ever. Use periods,
semicolons, colons, commas, or parentheses. Table null-markers and minus signs are fine.

**IP hygiene.** Mechanics may echo pf2e (ORC-licensed); names and prose must be original. No
Golarion proper nouns in anything shipping.

Both of the above are enforced by **`python assets/check_style.py`**, which exits 1 on a violation.
It reads the spreadsheets, the injected JSON, the templates, and the built HTML. Naming the games
themselves (pf2e, D&D) is a note, not a failure: the rule above permits echoing them, and an ORC
notice has to name pf2e. The handbook is scanned as advisory only, since it is Mike's to write.
A line marked `style-ok` is skipped; the only honest use is the migration rename maps, which have to
name the retired terms in order to rename them away.

**Flare triggers** are one universal rule (v0.11): a constellation Flares on a critical success or
critical failure on any roll with consequences, directly related to a talent in that constellation.
Per-tree trigger lists are flavor illustrations, never rules, and should all read as the universal
wording.

**Flares (0.6.3; sync report rulings 85 and 86).** A Constellation is *Opened* for a character when
they hold its Constellation Item or any Talent in it (the entries the data model's
`prepareConstellations` in `module/data/character/constellations.mjs` builds from Items; one drawn only because it is Flared is listed too). The
Flare dialog on a critical's card lists Opened Constellations only, the rolled one preselected, with
a checkbox "Show Constellations you have not opened" that adds every shipping Constellation
(`enabledConstellations()`, ruling 61) marked "(not opened)"; the sheet's Constellations tab has a
toolbar toggle "Show every Constellation" ("Opened only" while on) that adds the unopened ones as
slim, dimmed rows in their own category with a Flare control and the roll link, kept in the client
setting `showUnopenedConstellations` (scope client, no config entry; the button is the switch). The
Lore template is left out of both lists, as the Relevant Check picker leaves it out.
`SwActor#toggleFlare` posts the Flare card itself, lit or put out, spoken by the actor and public,
and `flareFromCard` posts nothing of its own, so a Flare is said once from either entry point;
putting out a Flare that was never lit writes and says nothing; the audit does not watch Flares,
the card is the announcement.

**Bonus types (Mike, 2026-09-26).** Three, named for where the number comes from: **Situation**
(where you stand and what is happening around you: cover, high ground, an ally's help, a foe
Off-Guard), **Condition** (something on you: Frightened, a stance), **Gear** (what you hold or wear:
a raised shield). **Stacking is PHB v4.21's (system 0.11.0; ruling 125): every bonus and penalty
adds, whatever its type, and one circumstance is counted once.** `resolveModifiers` in
`config/modifiers.mjs` sums, and collapses entries that share a `source` to the strongest positive
and strongest negative (Off-Guard and the first Torso Wound are one source; ALL of one Talent's
or one Condition's `bonus` lines are one since 0.36.0, where through 0.35.1 it was its lines on
one target), so the types are labels for where a number comes from and no longer
a stacking rule. Through 0.10.1 it was highest bonus and worst penalty of each type, added across
types. They were circumstance, status and item until PHB v3.3; the engine still maps the old
names (`LEGACY_BONUS_TYPES` in `config.mjs`) for macros that pass typed modifiers, and
`check_style.py` counts the old words left in shipping content as an advisory note (both the
"+2 circumstance bonus" and the elided "+2 circumstance to Evade" forms), because the spreadsheets
are being brought across by hand during the automation pass. Untyped is for the base terms of a
check and the system's own flat adjustments (Load Strain, the Multiple Attack Penalty, the sheet's
adjustment fields); no Talent bonus is untyped. **Weapon traits are Situation** (Mike's ruling,
2026-09-26): Parry, Sweep and Unwieldy describe what the weapon lets you do or stops you doing in
the moment, not what the weapon is. Gear is reserved for something intrinsic to the piece itself,
such as its quality or, later, a magical property. A raised shield's bonus to Guard is Gear.

**Rank math (PHB v4.10, groups and dice PHB v4.21).** Trained 1 pt, Expert 4, Master 9, Legendary
16, gated at L1/L5/L10/L15. The Proficiency Bonus is +3 / +6 / +9 / +12 (Untrained +0), and **level
never touches the die**: a check is d20 + Attribute Bonus + Proficiency Bonus + bonuses and
penalties, and a Threshold is 10 + the same. Every talent costs 1. Capstones (★) are tier L and need
a Master talent in the same constellation. Attribute bonus = points ÷ 4, rounded down (0-3 = +0,
4-7 = +1), **no maximum** since v4.21 (the +5 cap was the old Key Terms sentence; ruling 158;
`ATTRIBUTE_MAX` is Infinity). **There is no min +1.** A single point in a constellation buys
proficiency, not an attribute bonus. **A tree with a `Parent` is a group** (v4.21: a Combat Style
within Melee or Ranged, a magical specialty within its discipline): it keeps its Item, plate, Flare
and row but has no rank of its own; its row wears the parent's rank, bonus and pool
(`isGroupSlug`, `group` on the Constellation Item and the content index), its Talents count toward
the parent once the parent's Root is owned and cannot be bought before it (ruling 127; `canBuy`),
and an Automation `if` may not name one. **The Origin is a Constellation the engine can name**
(`SW.ORIGIN_SLUG`, `system.origin`, `proficiency("origin")`): the pooled Ancestry, Bloodline and
Culture rank, so `if Origin is Expert` reads. **Weapon dice are the rank's** (ruling 153): one at
Trained, two at Expert, three at Master, four at Legendary in the Melee or Ranged rank the Strike
rolled (`WEAPON_DICE_BY_RANK`), one on a Quick Strike or a Graze, and no specialization damage; the
level table (2 at L4 to 5 at L16) is gone.

**The Strike Attribute (PHB v4.21, The Attack; ruling 129).** "Melee: Might, or Agility if the
weapon has the Finesse trait. Ranged: Agility, or Might if the weapon has the Thrown trait." And:
"A Strike made as part of another Maneuver ... If that Maneuver's Key Attribute has a higher bonus
than the Strike's normal Attribute, you may use it instead." Implemented: `attackAttribute` in
`module/data/items/weapon.mjs` is Agility for Finesse and for a ranged weapon, Might otherwise;
`strikeAttributeFor(weapon, { thrown, maneuver })` in `module/data/actor.mjs` reads Might for a
throw (a Finesse dagger thrown included, the book's words taken literally) and the Maneuver's Key
Attribute when one is passed and higher; `maneuverChoicesFor` lists the owned Talents and Maneuvers
whose Key Attribute beats the weapon's, which the roll dialog offers as "As part of a Maneuver",
none by default, and the card says "via <Maneuver>". The v4.14 Combat Style substitution, the
weapon's `system.style` field and the Composite trait are gone (a group has no Attribute of its own
to lend; `migrateData` deletes the field).

**The attack flow (Mike, 2026-10-01; system 0.5.0, sync report ruling 65; not optional and the
only path since 0.12.0, rulings 159 to 163).** Every attack at a target declares first and locks:
a Strike from the weapon row, an adversary's attack row, a spell's Cast ❷ ❸ ❹, a Reaction Strike
(Intercept, the Riposte); every defender commits one of the two Defenses the Threat permits (Evade
or Guard for a Blow; a Blast Evade or Endure, a Blight Endure or Awareness, a Beguilement Awareness
or Guard, or the sheet's `Defenses` column) and an answer (nothing, an owned Reaction, or a ⓿↺
Posture Talent with the Zone it Exposes; against a Reaction Strike the basic Defense alone) in
private; all reveal at once; then the players roll: a player-controlled attacker rolls Attack once
FOR EACH defender, each die against that defender's Threshold alone (0.26.0, ruling 252; PHB
v4.25; one die against them all through 0.25.0), a player-controlled defender of an adversary's
Blow rolls Defense against the Attack Threshold, and player against player is never an opposed
roll. **No
Defense is ever chosen by the system** (Mike, 2026-11-05: "no applying a default, ever"; ruling
159): there is no standing stance (0.12.0 removed `system.stance`, the chips, the HUD button and
every reader; the migration deletes the field), the prompt opens with nothing selected and Commit
disabled, the coordinator refuses to reveal or resolve a pairing with no commitment, and with no
GM connected an adversary's Blow waits for one (ruling 162; the card says who waits). The GM answers
for an absent player from explicit rows in their own prompt (`gmDefendAbsent`), never by a default.
**The flow is not optional** (Mike: "critical to the functioning of the system"; ruling 160): the
`attackFlow` setting is gone; a Strike or Cast with no target rolls against a typed Threshold
because there is no defender. The coordinator (the GM's client when one is connected, else the
attacker's) is the only writer of the attack card and the only holder of commitments before the
reveal; every change is a socket request with a revision number and an ownership check, with the
asking user read from the server's stamp on the socket message and the state taken from the card's
flags, never from a broadcast. Since 0.12.0 the coordinator is three files: `attack-socket.mjs`
(the wire: delivery to one user, the reply's correlation, the timeout, the dispatch with the
server's sender; it reads no revision, ownership or election), `attack-source.mjs` (what the attack
is: `resolveSource` reads a weapon, an attack row or a spell Talent off the attacker's own Items,
so the Threat, the permitted Defenses and the cost are never the declaring client's; `maneuverFrom`,
`costOf`, `describe`, `castOutcomes`, `resolveArgs`, `rollBlind`) and `attack-coordinator.mjs`
(how the table agrees). The record (`attack-workflow.mjs`, pure) carries `maneuver.source`,
`reaction`, `basicOnly`, `threat`, `defenses` and `spell`, with `AttackWorkflow.profileFor` the one
reading of what a defender may answer with and `waitingForGm` the no-GM rule; `legalAnswers`,
`isLegalAnswer` and `defenseThresholdFor` take the permitted pair, basic-only and melee. Decisions
are made in the Combat Prompt window, chat is the record and the recovery, the sheet is the
reference. Inside the flow adversary Thresholds are never shown to players, a Reaction Strike's
and a Cast's included. Since 0.5.3 the same system socket
also carries `damage:*` and `reroll:*` requests to the active GM's client (`chat.mjs`,
`onChatSocket`, since 0.10.1 a router over the card families in `documents/cards/`): a player's
Apply on a creature they cannot write, and a die thrown again on the roller's client but read
against a hidden Threshold on the GM's. Both read everything that matters
from the chat message itself and the asker from the server's stamp, as the coordinator does. Since
0.7.1 it also carries `party:*` (`documents/party-socket.mjs`, `onPartySocket`): a player's Take
from or Give to the party's loot, run on the active GM's client in arrival order, the destination
written before the source, the asker from the server's stamp and the payload trusted for nothing
but ids and a count. The router in `starwrought.mjs` is one line per listener:
`/^(damage|reroll|expose):/` to `onChatSocket`, `/^party:/` to `onPartySocket`, everything else to
the attack coordinator. **A Cast is in the flow since 0.12.0** (ruling 163; PHB v4.21's spells,
rulings 135 and 136): `SwActor#castSpell` (`documents/actor/cast.mjs`) Prepares a Focused or
Committed Cast in an encounter (every target remembered in `preparing.targetUuids`), declares a
Cast with targets through `AttackCoordinator.declare({ talentId, cast, targets })`, pays the Cast's
actions as the declaration stands, and rolls the discipline's Proficiency and Key Attribute blind
at the roll step; `SwCheck.resolveAgainst` with `source: "spell"` resolves each pairing with no
Strike, the spell's three Cast texts as the outcome rows and its damage buttons, and `rerollCard`
keeps a spell card a spell card. An adversary casts nothing through the system (`Cast.npc`). The
0.11.0 reading of the higher of the two Thresholds, the last Defense the system chose, is gone.

**Six actions a round (PHB v4.10).** Every combatant gets six actions at the start of each round,
spent across Opportunities (one Maneuver per Opportunity, or Pass; a full circuit of Passes ends the
round). Reactions ↺ are paid from the same six. Costs are printed ⓿ ❶ ❷ ❸ (up to ❻); a Maneuver of
three or more actions is Prepared (one now, the rest reserved, resolved at the next Opportunity;
a Focused ❸ or Committed ❹ Cast too). There is no Multiple Attack Penalty. **Reactions are Talents
(PHB v4.21; rulings 130 to 133):** `SW.REACTIONS` in `config/exchange.mjs`, keyed by
`slugify(plainName(name))` (give-ground, set-your-feet, sidestep, slip-the-line, drop-flat, parry,
riposte, kneel-behind-the-shield, deflecting-palms, cover-the-angle, intercept), each with its
kind, cost, Defense, bonus, melee-only and rigid flags, `onStop`, `exposes` and `drawback`; a
character owns one by owning the Talent or the Training root that grants it (`ROOT_REACTIONS`:
Evade Training Give Ground, Guard Training Set Your Feet, Melee Training Intercept), an adversary
owns them all; `ownedReactions` and `legalAnswers` in `helpers/answers.mjs` are the one reading.
One answer per attack, a ❶↺ Reaction or a ⓿↺ Posture; Void and Counter are gone from the book, and
no stance exists since 0.12.0 (the Defense is committed per attack, ruling 159). Movement: Rush ❷ for
three Speeds (`RUSH_COST`, `RUSH_MULTIPLIER`), Leap ❶ to ❸ at ½, 1 and 1½ Speed less Strain
(`LEAP_STEPS`), Crawl at half the Speed you had before the final Legs Wound (`CRAWL_DIVISOR`;
ruling 138); Support to +4 (`SUPPORT_MAX`); a Quick Strike's Miss Exposes nothing
(`STRIKE_KINDS.quick.exposeOnMiss`, Table 9); Sizes are penalties only (ruling 139). Vigor replaces Hit Points; at 0 Vigor you are Spent and every
Hit Wounds a Zone; Wounds are per Zone (capacity 2 for Medium or smaller) and the Torso's or Head's
final Wound is Dying.

**Vigor (PHB v4.21).** Vigor max = 10 + your first Calling's Opening Vigor + Ancestry Vigor ×
level, plus any `bonuses.vigor` adjustment (`data/character/vigor.mjs`). Opening Vigor is paid
once: Berserker 12, Ambusher 8, Hunter 10, Bravo 10, Weaponmaster 10, and the casters per their root
texts, Spellshaper 6, Blood Mage 8, Necromancer 6, Summoner 6, Spellblade 8 (Mike's ruling 152; the
Chapter 3 table disagrees and is redlined in
`Starwrought_Players_Handbook_v4.21_callings-vigor_proposal.docx`); the roster's `callings` block,
third column. Ancestry Vigor is per level (Human 8). The Endure Bonus of v4.11 to v4.15 is gone
(ruling 151, Mike's by silence): Endure Training grants Load Strain relief and nothing to Vigor.
**Two rests** (ruling 144): a night's rest restores all Vigor and clears Fatigued; ten minutes' rest
(`restTenMinutes`, the Overview's second button and the Fatigued card's) restores level × Presence
when Presence is positive, else nothing, and lowers Fatigued by 1 (0.36.0, ruling 372; it ended
it whole through 0.35.1). **Comets** replace the Deferred Talent
Point (`system.comets`, migrated from `deferred`; ruling 145): one with every level, and a
Milestone point becomes one when no Flare can take it; counted, never enforced. Endure Training
ships since 0.6.1 (ruling 77) and Awareness Training since 0.6.2 (ruling 83), so every Defense can
be Trained in Foundry.

**Load Strain (PHB v4.21).** Load Strain = the Load of the armor worn and a shield carried, less 1
for a **Fitted Harness** (three worn pieces with the Fitted trait, each ticked `adjusted` on its
Item, the player's word; `FITTED_ZONES`, `FITTED_RELIEF`), less Endure relief (Trained 1, Expert 2,
Master 3, Legendary 4; `LOAD_RELIEF` in `config.mjs`), to a minimum of 0. The matched harness and
its +1 Torso Protection are gone with the material tables. It never touches Evade and is no blanket
penalty on Might or Agility: it shortens Rush and Leap by its value in feet, and it is a Condition
penalty on Stealth and Acrobatics automatically and on Climb and Swim by the Athletics dialog's
unticked "Load Strain (Climb or Swim)" toggle (`STRAIN_CHECKS`, `STRAIN_TYPE`), since the system
cannot tell a Climb from a grapple. **Wind (v4.21):** at the end of every round in an encounter,
from round 1, a fighter with Load Strain 1 or more rolls Endure against 10 + Load Strain; a failure
raises Fatigued by 1, a critical failure by 2 (`WIND_FAIL_RISE`, `WIND_CRIT_FAIL_RISE`), to Fatigued
3 (−N Condition to all four Defenses and attack rolls). The Endure Threshold exemption of v4.12 to
v4.15 (ruling 74) is gone from the book and the system (ruling 150); the data model's `wind` keeps
`threshold`, `endureThreshold` and `due`, and the field's tooltip gives both numbers. Fatigued goes
down with rest and with nothing else (Mike, 2026-10-02): the Combat's end does not clear it.
**Since 0.36.0 (Mike, 2026-11-19; rulings 372 to 374) ten minutes of uninterrupted rest LOWER it
by 1**, as the Fatigued row of `data/conditions.xlsx` says, and a night's rest ends it whole;
`SW.fatiguedAfterRest` (`config/load.mjs`, pure) is the arithmetic, `restTenMinutes` its one
caller, one press one stretch, from the Overview's button and the Fatigued card's, which can be
pressed again; the rest card goes by `tableFor` (public for a player's creature, the GM's for an
adversary). **Armor types, not
materials** (ruling 149): the Armor sheet's `Type` column (padded, leather, mail, lamellar,
brigandine, splint, plate; `ARMOR_TYPES`, Scale migrating to Lamellar) names what a piece is and
turns no damage type poorly; the material-weakness step and the adversary Zone's `material` are
gone. Clatter counts mail, lamellar, brigandine, splint and plate, a Muffled piece never (ruling
142). **Visored** (ruling 140): a Head piece with the trait stores `lowered`; lowered it is −1 Gear
on Awareness checks, the Awareness Threshold and Initiative (`VISOR_PENALTY`), raised it Protects 1
less (`VISOR_RAISED_PROTECTION`); `SwItem#toggleVisor` and the Lower the Visor and Raise the Visor
rows in `documents/maneuvers.mjs` pay the action. The helm penalties by name are gone. **Attended**
(ruling 82) stays display only: `attended` and `donTimeAlone` on the armor Item and the Equipment
tab's time tag. The twelve armor traits are the roster's hand-kept `armorTraits` block. Rulings 68
to 71, 74, 75, 79 to 84, 140 to 144, 149, 150.

**The party (0.7.0; `party-sheet-plan.md`, phase 1; rulings 91 to 95).** A `party` Actor type
(`SW.PARTY_TYPE` in `config.mjs`) whose data model `SwPartyData` extends `TypeDataModel` directly,
never `SwActorData`, so it has no Zones, Wounds, Vigor, stance or actions, and whose `_preCreate`
makes it linked and Observer by default: the GM writes it, every player opens it, and nothing
secret goes on it (the Notes tab is a convenience, not a vault). Rule state stays on the characters
(level, Milestones, Hero Points, Flares, the `deferred` count) and the sheet reads it live at
render, computing nothing member-dependent in the party's own `prepareDerivedData` and
re-rendering on the member hooks (`updateActor`, Items and Active Effects on a member) debounced
on a timer, never a requestAnimationFrame latch. Every rule effect runs through the member's
existing method (`toggleFlare`, `restForTheNight`, `rollCheck`, `rollDefense`, the Combat's
Initiative roll) and every direct write is `actor.update(..., { swAnnounced: true })`, so the party
adds buttons and a handful of cards, never a second rules engine or a doubled Adjusted card. A
party is never a combatant: Support's ally count (`supportFor` in `documents/actor/attack.mjs`),
`actorsIn` and `canAct` (`combat.mjs`), the tracker readout and `SwCheck.roll` skip or refuse
`SW.PARTY_TYPE` explicitly, and nothing draws or counts its token. The
rulings: 91 a Milestone award goes to every member by default, with a checkbox per member to
withhold it; 92 a level from the fourth Milestone raises current Vigor by the maximum's rise; 93
Begin session sets every member's Hero Points to exactly 1; 94 Deferred Talent Points are counted
on the character (`system.deferred`; `system.comets` since 0.11.0, PHB v4.21's name) and nothing
is enforced; 95 players see every member's
Thresholds on the Skills grid. `MILESTONES_PER_LEVEL` lives in `config.mjs` beside
`HERO_POINTS_MAX`; the Flare dialog is the shared `pickFlare` in `module/apps/flare-picker.mjs`,
which `flareFromCard` and the roster both call, and `toggleFlare(slug, state, { reason })` prints
the reason on the lit card and the Deferred reminder while the count is above 0. Since 0.7.1
(phase 2; rulings 96 to 100) the party also holds the loot (embedded Items of `SW.PHYSICAL_TYPES`
only; `SwItem._preCreate` refuses the rest) and a purse (`system.currency`, the character's
shape), and both are a convenience with no rule authority: the book has no shared loot and no
party purse, so they move Items and coin and value nothing (a row prints the Item's price string
and nothing computes with it; ruling 96). A player's Take or Give is two writes an Observer cannot
make, so it runs on the active GM's client over the system socket as `party:take` or `party:give`
(`documents/party-socket.mjs`; ruling 97: the asker from the server's stamp, the destination
written before the source, arrival order, and with no GM connected the controls say so and write
nothing), while the GM's own moves run the same code locally; a party Item dropped on a character
sheet moves the whole stack (ruling 98), Split divides copper equally and leaves the remainder in
the purse (ruling 99), and Ask everyone posts one party card with a Roll button per member that
only the owner or the GM can press, the Threshold hidden from players unless the GM shows it
(ruling 100). Since 0.7.2 (phase 3; rulings 101 to 107) the party has the **On the road** tab
(`templates/actor/party-road.hbs`; the helpers in `module/helpers/party.mjs`). Each member's
Exploration Activity is `system.exploration { activity, constellation }` on the character (the
compendium `_id` of the Activity Item in the Actions pack's Exploration Mode folder, "" meaning
Travel; Investigate's chosen slug), written directly by the owner or the GM with `swAnnounced`
and said in one line by the member (`setActivity`; ruling 106: the pick is the character's, and
an owner may write their own Actor, so no relay and no GM connected). The Activity data is the
rows of `data/activities.xlsx` since 0.20.0 (PHB v4.24's Activities table; two positional columns
on the roster's hand-kept `explorationActions` rows through 0.19.0, ruling 103): the Movement
Speed, Check and Initiative columns (Check and Initiative "", a Constellation or Defense name as
the trees print it, or `choice` for the member's own pick), which `build_foundry.mjs` writes onto
the Activity Item under the id the roster row had as
`system.exploration { travel, check, initiative, effect }` and, for a named check-now
Constellation, `system.check`; the `effect` tags scout and defend are set by the row's name, since
the Scout's bonus and Step and the Defender's shield are not Constellations (ruling 104;
`SW.ACTIVITY_SPEEDS`, `SW.TERRAIN`, `SW.EXPLORATION_EFFECTS`, `SW.SCOUT_INITIATIVE_BONUS` and
`SW.ACTIVITY_CHOICE` in `config.mjs`; the web app slices the rows to three columns, and
`build_phb.js` and `phb_format.py` read by position). The party's Travel Speed (`partyTravel`) is
the slowest member's `moveSpeed` × their Activity's multiplier, × the terrain in
`system.travel.terrain` on the party, through `SW.TRAVEL`, named for the pacesetter and display
only (ruling 102). A Fatigued member is locked to Travel with the reason and the stored pick
untouched (`activityOf`; ruling 101). An Activity's own Roll goes through the member's check with
no Threshold, Investigate opens the Relevant Check picker on the chosen slug
(`rollRelevantCheck({ dialog: true, slug })`), and Look Harmless's Requirements are a warning from
live data (`activityWarnings`; ruling 107). `sayThePlan` posts the record. `beginEncounter` (GM
only) puts every member's tokens on the viewed scene into a Combat (an unstarted one reused) and
writes `flags.starwrought.initiativeConstellation` and `initiativeModifiers` (one +1 Situation
entry per Scout present, for every other member present; a member with no token on the scene
neither gives nor gets one) on their Combatants, raises a Defender's held shield with
no action spent, leaves a Combatant that has rolled alone, and posts one card; nothing rolls
there. `SwCombatant._getInitiativeFormula` (the modifiers one per type at most),
`rollInitiativeWithCheck` (slug and modifiers defaulting to the flags), the character sheet's Roll
Initiative and the grid's cell all read the flags (ruling 105; plan risk 10 closed). The system
runs ahead of PHB v4.15 on four sentences and a strike, carried as tracked changes in
`Starwrought_Players_Handbook_v4.15_on-the-road_proposal.docx` (`assets/phb_propose.py`,
`PROPOSALS["on-the-road"]`); `data/SYNC.json` is untouched. Since 0.7.3 (phase 3's second cut;
rulings 108 to 110) the Activity's roll is remembered on the character: `system.exploration.roll
{ slug, total, natural, time }` on `SwCharacterData`, written on the roller's own client from the
`starwrought.check` hook (`rememberActivityRoll` and `registerRoadHooks` in
`module/helpers/party.mjs`, registered at ready in `starwrought.mjs` beside the Activities-cache
invalidation) when the roller is a character the user owns, the result's kind is "check" and its
Constellation is the one the Activity rolls now (`activityCheckSlug`: the Item's `check` slug, or
`memberPick` for Investigate) and its card was public (a blind or whispered roll is not written,
since the chip is public), with `swAnnounced` and no card of its own, since the roll's card is
the record of the die (ruling 110); never an Initiative or Attack roll nor a Defense rolled in
answer to an Attack (a Defense rolled for its own sake, a Search's Awareness, arrives as a check
and is), never another Constellation, and cleared by `setActivity` in the same update when the
pick changes (ruling 108). The record carries the check's typed extras (`roll.modifiers`, from
`result.extras`, which `SwCheck.roll` now puts on every result). The road row shows it as a chip (`roadRoll`: name, total, die, a relative time, `usable`
when the slug is `initiativeFor`'s; a roll whose slug is no longer the check-now Constellation is
stale and shown as nothing), Say the plan prints it, and `beginEncounter(party, { keep })` keeps
a ticked member's roll as Initiative: the sheet's `beginEncounter` action asks first through a
`DialogV2` with one checkbox per member `keepableRolls` finds (present on the viewed scene,
`usable`, Combatant unrolled), ticked by default, and a kept member's unrolled Combatants get
`combat.setInitiative(id, value)` where `value` is the natural die plus
`SwCheck.previewTotal(actor, { kind: "initiative", slug, modifiers: [...scouts, ...roll.modifiers] })`,
the same die re-counted as an Initiative in one typed-stacking pass (the helm where the check
lacked it, the sheet's Initiative adjustment, the Scouts' +1 stacking with a check's own Situation
entry by the rule), and the card says so with the difference signed when it is not zero (ruling
109). **Ruling 111 (Mike, 2026-10-02, 0.7.4): an Initiative rolled with a Constellation carries
every modifier that Constellation's check does** ("ALL active modifiers for any roll should be
applied even if that roll is used for initiative"): `SwCheck`'s Initiative assembly is the check
assembly for the slug (the check adjustment, Load Strain on Stealth) plus Initiative's own terms
(the helm, the Initiative adjustment, the Combatant's modifiers); through 0.7.3 a Stealth Initiative
took neither Load Strain nor the check adjustment. Nothing computes with the record but that,
nothing is enforced (the GM unticks a box), and the remembered roll stays afterwards. **Since 0.7.5
(phase 4, the plan's last; rulings 112 to 114) the On the road tab ends in a Downtime panel**
(`party-road.hbs`, below the member rows, its own heading). `system.downtime.days` on the party
(`SwPartyData`; an integer, min 0, initial 0) is the GM's "you have ten days" (PHB P348): typed by
the GM in the party form's own field, shown to players as a number, and nothing counts it down,
spends it or refuses anything for want of it; nothing is derived from it (ruling 112). The three
Downtime Activities print from the Actions pack's "Downtime Mode" folder with their Duration
(`system.requirements`) and Effect (`downtimeActivities` in `module/helpers/party.mjs`, the
category read off the Item since the model does not flag it, cached per session exactly as
`explorationActivities` is, a world action Item of the same name and category replacing the
printed one, and `invalidateExplorationActivities` clearing both caches, so no new hook), data
first: a row Mike adds to the roster's hand-kept `downtimeActions` block appears with no code
change. Per member a Train control (the owner's or the GM's; `train` in `helpers/party.mjs`,
Owner permission checked first) opens `pickFlare(actor, { askReason: false })`, the dialog the
critical card and the roster's Flare award use, and lights the pick through
`toggleFlare(slug, true, { trained: true })`, whose card says "Flared by seven days' training."
(`STARWROUGHT.Flare.trained`) in place of the GM's reason line, so the Flare is said once as every
Flare is; then the character records `flags.starwrought.trainedAt { level, milestone, time }` (a
flag, not schema, as the plan says; `trainedAt` reads it, `trainUsed` compares it). While that
equals the member's current level and Milestone count exactly the control is amber
(`sw-train-used`) with "Train already used since the last Milestone" as its tooltip, and the card
says so too, and it refuses nothing (decision 14: the system prevents nothing anywhere else, and a
GM may rule an exception); the next Milestone award makes the record stale by comparison and
nothing clears it; a Constellation already lit is not lit again (`toggleFlare` skips the write),
but the training line is still said, with "was already Flared; nothing on the sheet changes"
beneath it, a line every caller lighting a lit Constellation now gets (ruling 113). Retrain and
Provision print their rows and one line each saying they are done
by hand: Retrain's Talent Point is moved by dragging as today and the restrictions are the player's
and the GM's to honour; Provision's buying and selling, the half price and the uncommon-goods
check are the table's; the system adds no control for either (ruling 114). A Train is a write to
the member's own Actor (the Flare and the flag), so no relay and no GM connected; the Days field is
the GM's own write. The system runs ahead of PHB v4.15 on one clause, Table 96's Train row counted
for each character (the plan's handbook item 11: "only once between one Milestone and the next,
counted for each character"), carried as a tracked change in
`Starwrought_Players_Handbook_v4.15_downtime_proposal.docx` (`assets/phb_propose.py`,
`PROPOSALS["downtime"]`); `data/SYNC.json` is untouched. The plan is built; what remains of it is
Mike's (Known outstanding work, below).

**The automation framework (0.9.0; `automation-plan.md`; rulings 118 to 120).** Mike, 2026-10-03:
"I'd like an Automation field in the data .xlsx files. And based on what is in there, when I run
sync_content.cmd (or when you run it as part of a build), it will create the Foundry VTT automation
code. However, I want to make sure the Foundry VTT automation code is well-built. For example, if I
create an automation syntax for the Torchbearer 15' aura, we should create the syntax that will
work for OTHER auras, too, without additional coding." Then: "Important - do NOT survey the talents
yet or build ANY of the automation hooks. just build the framework. we will build automation syntax
hooks one at a time." So 0.9.0 is the skeleton, and **it does nothing in play**. The pieces: an
`Automation` column on every tree sheet (the action sheets had one), copied through by the
converter as `automation` on the node with no parsing, so Python never holds a second grammar; one
grammar module, `foundry/starwrought/module/rules/grammar.mjs`, pure (no Foundry global at module
scope, no i18n inside; the sheet localizes around it and the build prints its plain English),
imported by `build_foundry.mjs` at build time and by the client at runtime so both parse a cell
identically (`parseAutomation(text, context) -> { rules, errors }`, `summarize(rule)`,
`RuleSyntaxError` with `line` and `text`, `splitArgs`, `keyValues`, `KIND_WORD`); the cell one
rule per line, `kind: arguments`, the colon optional without arguments, blank lines ignored, a `#`
line a comment, the kind word everything up to the first `:` or whitespace, lower-cased; a
registry of rule kinds in `module/rules/kinds/index.mjs` (`KINDS`, `registerKind`, `kindOf`,
`knownKinds`) that registered nothing in 0.9.0 and registers `bonus` since 0.10.0, a kind being
one file in `module/rules/kinds/` exporting
`{ id, aliases, parse(args, context), summary(rule), hooks }` with `registerKind` refusing a
definition missing `id`, `parse` or `summary` or whose id or alias is taken, and the context for
messages `{ itemName, constellation, itemType, line }`; the build failing on a line that does not
parse with `automation: <Constellation> / <Talent>, line <n>: <message> ("<text>")`, the Aura
column's precedent, so `sync_content.cmd` stops before the sources are written (ruling 118), and
with the registry empty the message `unknown rule kind "<word>" (no rule kinds are defined yet)`,
else `known kinds: a, b, c`; `system.automation` and `system.rules` on the Talent, action and
Constellation Items (`{ kind, line, text, ...data }` per rule, `data` whatever the kind's `parse`
returned; `{ error, line, text }` for a line a GM's edit of the textarea left unparsed, written by
`SwItem._preUpdate` so the text always saves and the sheet shows what is wrong, never by the
build, which fails instead, and never refused), with `ruleLines` derived for the sheet;
`collectRules(actor)` in `module/rules/engine.mjs` indexing them on the character and the
adversary at prepare as `system.rules { all, byKind, unknown }` (an error entry or an unknown kind
into `unknown` with its reason), first thing in `prepareDerivedData` before the Constellations,
with `SwActor#rulesOfKind(kind)` reading `byKind`, so a kind's engine hook can later ask without
walking the Items; the Item sheet's Automation panel on Talents and Constellations as well as
Maneuvers, with its **As read** list (the kind word in a tag, the summary, a red row for an error
or an unknown kind, and "No rules." for an empty list; `STARWROUGHT.Rules.*`); and
`assets/test_rules.mjs`, the self-test, as
the `test_rules` step of every `build_all.mjs` mode before `build_foundry`. **The rule: kinds are
added one at a time, with Mike** (ruling 119), each with its file, its hook (defined with the kind
that needs it and wired nowhere before: a hook point chosen before its first kind is a guess), its
checks in `test_rules.mjs`, its line in `data/README.txt` naming its syntax, and its CHANGELOG and
FEATURES prose, by the recipe in `module/rules/README.md`; the first was `bonus` (0.10.0, below),
the next is the aura, for Torchbearer, and a kind serves every Talent that uses its word. Nothing
generates JavaScript from a cell: the cell is data and the engine is the only code, which is what
makes "work for OTHER auras, too, without additional coding" true by construction. The content
loop carries a cell's rules to an open world as any field, and the copies refresh (0.8.0)
overwrites an owned copy's `system.automation` and `system.rules` from the source, since the cell
is the author (ruling 120). In 0.9.0 nothing in `module/rules/` was called by a roll, the attack
flow, the damage pipeline, a condition, movement or the auras on the map, and no Talent's Effect
was read to find out which kinds the book wants: both by instruction; since 0.10.0 the check
engine and the Defense pass call the `modifiers` hook point (below), and nothing else does. Mike's
decisions, recorded in the plan: the first kind's syntax (settled, ruling 121); whether the web app
and the compendium docx should print the cell (neither does); whether an edited copy's Automation
should survive a refresh.

**The first kind, `bonus` (0.10.0; rulings 121 to 124).** Mike, 2026-10-03: "okay, first
automation kind we will create is the Human Ancestry one. The Effect is: 'You gain a +1 Condition
bonus on checks to Aid. If you are Expert in Human, this becomes a +2 Condition bonus. If you are
Master, +3. If you are Legendary, +4.' So we need Automation for something like ... IF
(Constellation Proficiency = VALUE) where VALUE = Untrained, Trained, Expert, Master, Legendary,
Grant [X Value (+1, +2, -1, -2, etc.)]; [Y type (Condition, Situation, Gear, etc.)]; [Z Check
(Constellation or Maneuver Roll)]. In this case, it would use a Maneuver called Aid." The kind
(`module/rules/kinds/bonus.mjs`, no aliases): `bonus: <value> <Type> to <Target> [if
<Constellation> is <Rank>]`; the value a signed integer, a bare `1` reading `+1`, `0` refused ("a
bonus of 0 does nothing"); the Type `Situation`, `Condition` or `Gear`, case blind, the retired
`circumstance`, `status` and `item` refused naming the current word and `untyped` refused ("no
Talent bonus is untyped"); `to` required, a Constellation or a Maneuver by the name the trees and
the action sheets print, the slug form reading too and a Maneuver's glyphs ignored
(`slugify(plainName(name))`); the `if` clause optional, `is` not `=`, the five rank words (keys of
`SW.RANKS`), and EQUALITY, as Mike wrote it, so a Talent that scales by rank writes one line per
rank and Humanity is four, one per sentence (ruling 121); anything else refused printing the shape
`bonus: +1 Condition to Aid if Human is Expert`. Stored on the Item: `{ kind: "bonus", line, text,
value, type, to: { name, slug, type: "constellation" | "action" | null }, when: { constellation,
name, rank } | null }`. `to.type` and the names come from `context.resolve(name) -> { type, slug,
name } | null`, an optional function the two callers of the grammar put on the parse context
(`build_foundry.mjs`, one resolver over every key of `trees.json`, every sheet action and every
roster `actions` row, enabled or not, a Constellation winning over an action of the same name,
passed to both `automationOf` calls; `resolveRuleTarget(name)` in `module/helpers/content.mjs`,
over `SW.constellations`, the Actions pack's index and world action Items, null while `game` is
not ready, for `SwItem._preUpdate`); with a resolver an unknown target, an `if` Constellation that
resolves to a Maneuver or nothing, and a Lore target (`SW.isLoreSlug`) are RuleSyntaxErrors;
without one `to.type` is null and the hook matches on slug alone. Summary: `+1 Condition bonus to
Aid while Human is Expert`, `penalty` when negative, no `while` without an `if`. **The `modifiers`
hook point** (ruling 124): a kind that affects a roll declares `hooks.modifiers(entries, context,
actor) -> Modifier[]`, `entries` its own rules on the actor (`[{ rule, item }]` from `rulesOfKind`),
`context` `{ kind: "check" | "attack" | "defense" | "initiative", slug, item }`, a Modifier
`{ label, value, type, offer?, key?, hint? }`; `ruleModifiers(actor, context) -> { applied,
offered }` in `module/rules/engine.mjs` walks `KINDS`, skips a kind without the hook or without
rules on this actor, calls each inside try/catch (`console.error("STARWROUGHT | the \"<id>\" kind's
modifiers hook failed:", error)` and nothing contributed; a roll never dies over a rule), drops a
non-numeric or zero value, files `offer === true` under `offered` with `key` defaulted to
`<kind>-<n>` when the kind gave none (the kind sets its own), the rest under `applied`;
`previewTotal` ignores offers. Two
call sites, both existing passes and no third: `baseModifiers` in `module/dice/check/modifiers.mjs`, the non-Defense branch,
at its end (`parts.push(...applied); cfg.ruleOffers = offered;`), with the dialog (`prompt` in `module/dice/check/dialog.mjs`) listing
`cfg.ruleOffers` as unticked checkboxes after the Load Strain offer and the existing `extra-<key>`
loop carrying a ticked one into the roll and `result.extras` (so a kept road roll re-counts it,
0.7.3); and `prepareDefenses` in `module/data/character/defenses.mjs` (the character's Defense pass), inside the per-Defense loop before
`SW.resolveModifiers`, applied only, the index and the ranks both final by then, so a Defense roll
(which rolls the Defense's own `modifiers`), an Initiative rolled with Awareness and a Defense
rolled as a check carry a bonus once and never twice. The npc early return stands: adversaries roll
flat and rules do not reach them in 0.10.0. The `bonus` hook: a conditioned rule fires only while
`actor.system.proficiency(when.constellation).rank` (`"untrained"` when absent) equals `when.rank`,
so never on an adversary; a Constellation target applies when `context.slug === to.slug`; a
Maneuver target applies when `context.item.type === "action"` and `slugify(plainName(name))` is
`to.slug`, and on a `check` without it is OFFERED (`key: "bonus-<item.id ?? item.name>-<line>"`,
label `<Talent>: <Target>`, hint "<Talent>: this bonus applies to checks to <Target>. Tick it if
this roll is one."), never on an attack, a Defense or an Initiative (ruling 122); a `to.type` of
null tries both and offers only when the slug matched no Constellation; an applied modifier is
`{ label: plainName(item.name), value, type }`, so the card reads "Humanity +1"; typed stacking is
`SW.resolveModifiers`'s, so two Humanity lines never both fire and overlapping lines of one type
give the highest. **A Relevant Check Maneuver** (ruling 123): `check.enabled` with a blank
`constellation` means a Relevant Check; `SwItem#use` then calls `actor.rollRelevantCheck({ item:
this, label: plainName(this.name), subtitle: "<glyph> <category>", outcomes })` (an npc gets the
existing warning and null), `rollRelevantCheck` lets a caller's `label` stand, `build_foundry.mjs`
sets `check: { enabled: true, constellation: "", defense: "" }` on a sheet action whose Effect
says "relevant check" (case blind) and names no check (Aid, which Mike enabled in
`data/maneuvers.xlsx` on 2026-10-03, so `packs/_source/actions/aid_30d830c3ca03647e.json` ships
with it set and Aid's roll opens the picker carrying the Maneuver), and `templates/item/details.hbs`
says so under the check panel
(`STARWROUGHT.Hint.relevantCheck`); no new schema field. `STARWROUGHT.Rules.none` reads "No
rules." and the build's summary counts its plurals. **Humanity's cell is written since 0.11.0**
(the `Automation` column added to the Human sheet of `data/ancestries.xlsx`, four lines `bonus: +N
Condition to Aid if Origin is <Rank>`, against the Origin since PHB v4.21 names the shared Origin
Proficiency), so the build's summary reads `automation: 4 rules on 1 document (1 kind in use)`; a
`bonus` rule carries its Talent as its `source`, so its lines are one circumstance under v4.21's
stacking, and an `if` that names a group is refused. The
rule stands: one kind at a time, with Mike; the hook point generic, so a later kind that wants the
same moment adds no engine code, and a new moment is defined with the first kind that needs it
(ruling 124; ruling 119 stands).

**The operator grammar and the four kinds (0.13.0; rulings 164 to 169).** Mike, 2026-11-05, on
the second draft of a grammar for every automation a level-1 Human needs: "I am OK using logical
operands like IF(Origin=Trained) and grammatical shortcuts like Bonus: +1, Condition, Aid ... create
Human-readable Automation Grammar/Syntax document; make sure to update it with any automation code
changes." So: **`AUTOMATION_GRAMMAR.md` in the project root is the grammar's reference, written for
the person typing in the cell, and every change to a rule kind, an operator or a vocabulary updates
it in the same commit** (standing rule); `build_all.mjs` fails when a registered kind has no
`### \`<kind>\`` section there or an operator in `module/rules/operators.mjs` is not in its table.
A line is `<kind>: <arg>, <arg>, ... [, <OPERATOR>(...)]`: positional arguments, then operators in
capitals, the same in every kind (`IF`, `FOR`, `WHILE`, `AGAINST`, `FIRST`, `ONCE`, `DIFFERENT`,
`VISIBLE`; `operators.mjs`, pure, `readLine`), and a kind refuses one it has no use for by name.
The 0.10.0 prose form is retired and refused with the new shape. Four kinds: `bonus: <±N>, <Type>,
<Target>` (the Target also `Defenses`, `Checks`, `Attacks`, `Initiative`; `IF(Rank=Untrained)` the
roll's own rank), `grant: <N>, <Scope> [, DIFFERENT]` (the Grants column retired; `toGrantField`
is the wizard's field), `aura: <N>ft, <Who> [, VISIBLE]` (the Aura column retired; `toAuraField`
is `system.aura`, re-derived by the Talent and action models at prepare), `prevent: <Effect>` (a
Condition or `Expose`; the first triggered kind and the second hook point, `prevent`: `setCondition`
and the token palette's `preCreateActiveEffect` ask before a Condition goes on and post one card; a
↺ carrier is offered as a Reaction in the Expose widget, `preventExposeFromCard`, "It Exposes
nothing"). **The sheet's Defense Threshold is position-blind** (ruling 167): a rule that needs the
map (`FOR` reaching others, `WHILE`), the Threat (`AGAINST`) or the round (`FIRST`, `ONCE`) is
answered with `momentOnly` by the Defense roll and `defenseThresholdFor` (the prompt's preview, the
coordinator's reveal and resolution), which pass `module/rules/scene.mjs`'s scene, encounter and
Threat; `prepareDefenses` asks `staticOnly`; `ruleModifiers` also hands a kind the other tokens'
`FOR` rules and returns the FIRST/ONCE marks, which `SwCheck.roll` and the coordinator write on the
recipient (`flags.starwrought.rules.round` / `.encounter`; `writeRuleMarks`), never a preview.
The level-1 Human's nine Talents are written in the grammar in `data/ancestries.xlsx` (13 rules on
9 documents). Next kinds come one at a time, from the Talent that wants each (ruling 119 stands).

**0.14.0 (Mike, 2026-11-05; rulings 170 to 173): the Rally Aura, Traits, the Lore panel.** Mike
rewrote the Torchbearer Human ("The first time each round an ally within 15 feet who can see you
defends against an Attack with the Fear trait, they gain a +1 Situation bonus to that Defense
check") and the grammar grew two readings rather than a kind: **`SEEN`** (a flag operator for
`bonus` and `prevent`: the recipient can see the owner; line of sight between token centres against
sight-blocking walls, the seer not Blinded, the seen not hidden, Hidden or Undetected; nothing
finer, ruling 170; `canSeeToken` in `module/rules/scene.mjs`, `scene.sees`) and
**`IF(Trait=<Trait>)`** (the attack answered carries the trait, matched on its first word; the
attack record carries `traits` from the weapon, the adversary attack Item or the spell Talent, and
`threatContext` hands them on; no closed list, the build WARNS on a trait nothing shipping carries,
ruling 171). Tree sheets have an optional **`Traits`** column (`system.traits` on the Talent) and
the `_Tree Index` a **`Traits`** column (the chassis's creature traits, "Human": on the Ancestry
chassis, the app card, the docx table, and the character header's read-only Traits field, read off
the Ancestry, Bloodline and Culture by name at render, never stored; ruling 173). A `prevent` of
`Expose` pressed after the Zone pick closes the Zone the card recorded Exposing (ruling 172;
`flags.starwrought.exposed` on the card, the GM's client over the `expose:*` socket for another
player's body). The ancestry blurb is the Lore sheet's Summary row (the index's Summary column
gone, with Flare Triggers and Meta note, all optional). **Fear is carried by nothing in the data
yet**, so the Rally Aura fires once a Fear spell or attack is authored.

**0.15.0 (Mike, 2026-11-05; rulings 174 to 181): the Cultures, their Talents' automation, and
difficult terrain on the map.** Mike restructured `data/cultures.xlsx` as he had the ancestries,
wrote a Lore sheet per Culture and rewrote the eight Culture Talents, asking how a roleplay-only
bonus should be automated; his answers: **both** a checkbox in the roll dialog and an arm button
on the Talent row, Iron Etiquette's Intimidation fully automated and the rest by the roleplay path,
and "build Difficult terrain INTO the maps ... players can toggle layers to see what is difficult".
The grammar grew **three operators** (`CLAIM(<text>)`: the bonus is a checkbox in the roll dialog
with the Talent's hint, and the pin on the Talent's row arms it for the next roll or Threshold read,
spent by whichever resolves, `flags.starwrought.rules.armed`, `module/rules/claims.mjs`, ruling 174;
`MARKED`: the roll's other party is the creature this Talent's mark named; `IF(Outcome=<Degree>)`,
read by `reroll` alone), **a new reading of `AGAINST`** (a Constellation: only when the check read
against this Defense rolls it; the check-against-a-target's-Threshold path exists since 0.15.0,
ruling 179: a Maneuver with a Defense named, used with one target, reads it live through
`defenseThresholdFor`, withheld for an adversary), **`Speed` as a `bonus` scope** (feet on a Move,
`kind: "move"`, ruling 181), and **three kinds**: `mark` (names the targeted token on use, holds
while its Combat is the viewed one, never cleared; the **`use` hook point** defined with it,
`ruleUses`, run by `SwItem#use` on a Talent with a cost or a use-kind rule, the Use control on the
row; ruling 176), `reroll` (a button on the matching check card of the owner's roll, the **`card`
hook point**, `ruleCardOffers`, drawn by the chat render pass and run by `rerollByRule` in
`documents/cards/reroll.mjs`, paying the cost in an encounter; every check card carries its
modifiers in its flags now; ruling 177), `ignore` (`ignore: Terrain [, <Kind>, ...]`, no hook
point: the Difficult terrain region behavior asks `ignoresTerrain` at Foundry's own moment). **The
engine knows the other party** (`other` on the roll context, set by `rollDefense`,
`defenseThresholdFor`'s new `attacker` option, the Combat Prompt's previews, and the coordinator's
`#pairingModifiers`, which reads a Strike's defender-dependent rules per pairing with `pairingOnly`
and hands them to `resolveAgainst` as `pairingModifiers`, added to the total and kept in the flags;
ruling 175). **Terrain on the map** (ruling 178): a `difficultTerrain` Region behavior
(`system.json`, `module/data/region-behaviors/difficult-terrain.mjs`; `kind` from
`SW.TERRAIN_KINDS` in `config/terrain.mjs`, `difficulty` 2 by default) whose `_getTerrainEffects`
answers nothing for a token whose actor ignores the kind; `SwTerrainData`
(`CONFIG.Token.movement.TerrainData`) keeping the kinds crossed for the ruler's "difficult: mud";
the player's overlay (`canvas/terrain.mjs`, the `swShowTerrain` token-control toggle, the client
setting `showTerrain`); a hidden region carries no terrain for anyone. **The Cultures as the
Ancestries** (ruling 180): `roster.cultures` generated from `cultures.xlsx` (objects; the index's
optional `Languages` column, written this release; the Lore Summary the blurb), the Culture chassis
with `lore`, `languages`, `traits` and the root's Effect as Special Ability, the app and the docx
printing a per-Culture section, the wizard's Culture step with the Lore panel and every Root-based
card printing the Talent's Description above its Effect. The eight cells are written in
`data/cultures.xlsx` and in `AUTOMATION_GRAMMAR.md` section 5.

**0.16.0 (Mike, 2026-11-05; rulings 182 to 188): the grammar in Fantasy Grounds' shape, Talent
Maneuvers, the chassis as automation, Character Effects.** Mike: "I REALLY, REALLY like the
FantasyGrounds effects automation ... can we use syntax substantially similar to this"; shouldn't
ALL of a Talent's effects (the Human's trait, Size, Speed, Vigor; the Cultures' languages) be
Automation; Steady the Line's prevention belongs on the Maneuver, the Talent only adding it. **The
grammar has two layers** (`AUTOMATION_GRAMMAR.md`, rewritten; ruling 182): **feature lines**, blocks
in brackets for what owning the Talent does (`[TRAIT Human][SIZE Medium][SPEED 6][VIGOR 8]`,
`[LANGUAGE Common, Serrovine]`, `[Acrobatics trained]`, `[POINT Skill]`, `[MANEUVER Steady the
Line]`, `[TALENT Weapon Familiarity]`, `[CHOICE Weapon Group]`, `[AURA 15 allies visible]`, `[VIGOR
opening 12]`, `[SENSES ...]`; `module/rules/features.mjs`), and **effect lines**, a tag then
components after semicolons (`CHECK: 1 condition, aid; IF: RANK(Origin >= trained)`, `DEF: 1
situation, guard; IFT: BLOW; FOR: self+allies 0; IF: ALLIES(>=1, 0)`, `IMMUNE: prone; LIMIT:
encounter`, `MARK: enemies`, `REROLL: diplomacy; IF: RESULT(critical failure)`, `IGNORE: terrain,
mud`; `module/rules/effects.mjs`; `IF:` the owner or the roll, `IFT:` the other party or the
attack, both prefixes reading every condition). **The stored rule shapes and the four hook points
did not change**: the readers fill the same `ops` record, so `bonus`, `prevent`, `mark`, `reroll`
and `ignore` keep their hooks; nine feature kinds (`module/rules/kinds/features.mjs`: `trait`,
`size`, `speed`, `vigor`, `sense`, `language`, `maneuver`, `talent`, `choice`) have none. The
0.13.0 form read one more release and **is refused since 0.17.0** (below).
**The chassis is written on the Root** (ruling 183): the index columns Vigor/HP, Size, Speed,
Senses, Traits, Languages, the Callings' Skills, the tree sheets' Choice and Free Talent, and the
roster's Opening Vigor column are retired, read this release with one warning per workbook, a
disagreement with the Root's block an error; **`assets/parse_rules.mjs`** (between the converter
and `inject`, every mode) parses every cell once, writes `rules` into the JSON, carries the Root's
blocks into the roster's `ancestries`, `cultures` and `callings` records and expands
`@Maneuver[Name]` in an Effect into the Maneuver's block (ruling 185); `build_foundry.mjs` reads
the `rules` rather than parsing again, fills `choice` and `freeTalent` from them, the Background's
and the Calling's `grants` from `[X trained]` rules; the character reads any owned Talent's
feature lines at prepare (`system.features`, `_prepareRules` in `data/actor.mjs`: a `[SPEED +1]`
into the Move, `[TRAIT]` into the header chips, `[LANGUAGE]`, `[SENSES]`). **Talent Maneuvers**
(ruling 184): `[MANEUVER X]` names a row of the new "Talent Maneuvers" sheet of
`data/maneuvers.xlsx` (Type `Talent Maneuver`, never basic; its Cost and Automation the
Maneuver's); `SwItem.grantManeuvers(actor, talent)` copies it from the Actions pack onto the
character flagged `grantedBy` when the Talent lands (the `createItem` hook, the wizard's
`#addTalent`, `grantMissingManeuvers` on the GM's client at ready), `removeGrantedManeuvers` on
`deleteItem`, the Actions tab's "From your Talents" panel, and `SwItem#use` on an action with
use-kind rules pays and runs them (`#useWithRules`). Steady the Line ❶↺, Oathbound ❶ and Quick
Tongue ❶↺ are the first rows. **A Trained Root** (ruling 186): `[Acrobatics trained]` stores a
`grant` with `constellation`, `toGrantField` carries it, the Talent schema has it, and `grantSlot`
in `chargen.mjs` makes the directed slot the Background grants always had; `GRANT_SCOPES.Skill`
includes Lore. **Character Effects** (ruling 187): the Overview tab's Effects panel with On / Skip /
Off per line, custom effect lines in the grammar on the actor (`system.effects`, parsed on write,
indexed as a carrier, durations until removed / the next roll / the end of the encounter), and the
tracker's badge. Every cell of the Human, the Cultures, the Backgrounds, the Callings and the
three Maneuver rows is written in the new shape (`AUTOMATION_GRAMMAR.md` section 5); Excel had
released `ancestries.xlsx`, so Torchbearer's Rally Aura cell is finally in the sheet.

**0.17.0 (Mike, 2026-11-05; rulings 189 to 194): every line in brackets, the Grammar journal, the
sheets' UI pass.** Mike, with five screenshots: "shouldn't ALL of those be enclosed in Brackets?";
a button to a Compendium entry with the grammar; Edicts, Anathema and a Notes tab; the Effects
panel onto the empty Effects tab with an "apply to next roll" button for a line the system cannot
apply by itself; "ALL auras should be preview-only by default"; the Talent name as the click and
the hover; the Talent window reordered with the empty Active Effects tab gone. **Every cell line
is a bracketed block** (ruling 189): the feature blocks and FG's own `[EFFECT <tag>: ...; ...]`
(`features.mjs` returns the block with `effect: true`, `grammar.mjs` hands its inside to the effect
reader; the stored rules unchanged); a bare effect line in a cell reads this release flagged
`bare` with a warning (`parseAutomation` returns `{ rules, errors, warnings }`, a kind warns with
`context.warn`), 0.18.0 refuses it, and the custom effects field (`itemType: "effect"`) keeps the
bare string as FG's does; **the 0.13.0 operator form is refused** with `LEGACY_REFUSAL`
(`readLine` and the kinds' legacy branches gone). **The document is the journal** (ruling 190):
`assets/lib/markdown.mjs` turns `AUTOMATION_GRAMMAR.md` into the "STARWROUGHT Automation Grammar"
journal of the Rules pack at build time (`docId("rules", "journal:grammar")`, a page per `##`
section, "0. At a glance" first), `openRulesPage(title, { journal })` opens either journal, the
**Grammar** button (`rulesJournal` action) sits on every Item's Automation panel and the Effects
tab's custom heading, and the document gate wants every tag, component, condition and keyword to
head a table row. **Every aura is preview-only until shown** (ruling 191): `rangesOf` falls back to
`false` for every ring, `system.auras.visible.<key>` (the Auras window's toggle) is the one way a
ring shows, `system.aura.visible` is gone from the Item (`migrateAuraVisible` in the models), the
`visible` word warned this release and refused next. **A claim line is armed, never switched**
(ruling 192): on the Effects tab a line with `IF: CLAIM(...)` shows **Apply to next roll**
(`armClaimLine` in `helpers/effects.mjs`, the 0.15.0 flag). **Edicts, Anathema, Notes** (ruling
193): `details.edicts` and `details.anathema` on the character; Notes the seventh tab
(`Tab.characterNotes`). **The Effects tab holds the panel** (ruling 194). UI, no ruling: the
Constellations tab's Talent name is the `itemEdit` click with a rich tooltip of the Effect
(`talentTip`); `SwItemSheet.NO_EFFECTS_TAB` drops the Active Effects part and tab for `talent`,
`constellation` and `action`; the Description tab reads Traits, Description, Effect, Source and
`.starwrought.item prose-mirror { min-height: 0 }`. The cells of `cultures.xlsx`,
`backgrounds.xlsx`, `callings.xlsx` and the Talent Maneuvers rows are wrapped (backups in
`backup/pre-0.17.0/`); Excel held `ancestries.xlsx` at the tag, and the Human's five lines were
wrapped in the follow-up commit once Mike closed it.

**0.18.0 (Mike, 2026-11-05; rulings 195 to 198): the aura carries its effect, terrain kinds as
data, a Lore named when it is Trained.** Mike: the Rally Aura's two lines said "15 feet, allies"
twice ("the Effects should be within the AURA's brackets"); how difficult terrain works and whether
to start a list of kinds; "immediately when getting Trained in Lore... I should be forced to create
the Lore". **An AURA block carries its effect** (ruling 195): `[AURA 15 allies; DEF: 1 situation;
IF: SEEN; IFT: TRAIT(Fear); LIMIT: round]`; `grammar.mjs` splits the block on its semicolons
(`splitComponents`), parses the ring with the `aura` kind, then the rest as an effect line whose
`ops.for` is the ring (`parseEffect(text, blockText, extra, ring)`), both rules under the block's
text; a `FOR:` inside is refused ("the ring is the FOR"), `[AURA 15 allies]` alone still draws, one
effect per block, the first `aura` rule of a Talent is the ring drawn. **The bare effect line in a
cell and `visible` are refused** (ruling 196; `hasBare` and the `bare` flag gone; `BARE_CARRIER`
keeps the custom effects field bare). **The terrain kinds are the roster's** (ruling 197): the
hand-kept `terrainKinds` block of `assets/roster.json` (name, description, default difficulty,
colour; slug by `slugify`), written by the build to `content/terrain.json`, registered at startup
(`registerTerrainKinds` in `module/config/terrain.mjs`, `TERRAIN_KINDS` a live view over the
registry) and by `parse_rules.mjs` and `build_foundry.mjs` before parsing; the behavior's `kind`
choices are a function; `Terrain.kind.*` i18n keys retired; the self-test seeds the ten. **A Lore
is named when it is Trained** (ruling 198): `SwActor#nameLore(field)` (`documents/actor/lore.mjs`;
`loreSlug`/`loreName` in `config/names.mjs`; `promptForLoreField` in `apps/lore-name.mjs`;
`SwItem.ensureConstellation(actor, slug, { name })`), the wizard's `#autoSpend` prompting instead of
spending into the template and holding Next until named, `onCreateItem` prompting for a Lore
Talent or the template Constellation and deleting it on Cancel, **Name this Lore** on a template's
Constellations row and "Lore (unnamed)" there and on the party's Skills grid.

**0.53.0 (Mike, 2026-12-06; rulings 608 to 617): Heedless reaches everything with Concentrate,
`Interact` as a part, and the martial sheets.** His message: "Review, reformat (to be
like the other talent spreadsheets we have recently updates), and add content/automation for
everything in talents_martial.xlsx. Then enable all of them", "I agree" to six calls (Second
Nature, Hunter's Aim, Extravagant Parry, Blood in the Water, **and rulings 598 and 603 of 0.52.0,
which are HIS now**), Bull Rush's cell, and of Mark Prey: **"Heedless' extra action should
always apply to all maneuvers with the Concentrate trait"** (608). By question: a row and what
it performs, **"Either one, once"** (609); the things that are no rows, **"Build them all now"**
(610); Master Cut **"+2 on a Riposte"** (616). Planned first (`dazzling-floating-simon.md`).
**No kind, tag, component or hook point is new; `SUBORDINATE` reads a FIFTH ACT, `Interact`.**
**WHY IT MISSED MARK PREY**: 0.37.0 added the raise in `##chargePlan` alone and left the other
roads out on purpose (rulings 380 to 384, Claude's); **in the 0.37.0 paragraph below read
"`rowRaise` raises on `row` and `recenter` alone" and the "NOT raised, on purpose" list as true
through 0.52.1.** **ONE FUNCTION PRICES EVERY PAYMENT: `priced(actor, listed, traits)` in
`module/rules/cost.mjs`** (pure over `costRaise`: `{ n, listed, extra, raise, words, reason }`;
`priced(null, ...)` is the unraised answer), with `raisesCosts(actor)` asked first where a row
must be looked up. **A new place that pays actions asks `priced`, keeps `listed` beside `n`, and
never hands a raised number to `IF: COST(<n>)`** (613; ruling 380 stands). **`costRoad` answers
`{ road, reached, tracked }`**: reached on every road but `passive` and but a word whose
`RESOLVERS` entry is `unraised` (Pass, Close); **`tracked`** (the review) means the payment is
counted only while "Track the six-action round" is on (a row, a row whose line acts when used,
and the words marked `tracked` in `module/documents/maneuvers.mjs`: move, step, crawl, rush,
leap, squeeze, reload, gain-control), and `shownRaise` (`module/helpers/situation.mjs`) shows no
mark for one of those with the setting off; **a new word that pays under `counted` gets the
mark.** `RESOLVERS` keeps `traits` for every word whose payment is in the system's own code
(`KEPT_TRAITS`; the build holds them level with the shipped rows). **THE TRAITS OF A USE** are
`useTraits(actor, item, performs)` in `module/helpers/content.mjs` (the row's and those of
everything it performs: a Maneuver by its row, a Strike, a Move or a Step by the row the system
runs for it, an Interact by the row of that name), asked by the charge (`SwItem##useWithRules`)
and by the tab (`resolveUseTraits`, `performsOf`), so "either one, once" is one answer;
`nativeTraits(actor, word, row)` (async), **`nativeTraitsNow(actor, word)`** (no read: the
coordinator, the ruler, the drag's hook), `nativePrice`, `rowPrice`; **the Basic Maneuvers are
held from ready on** (`holdBasicActions` in `starwrought.mjs`, again whenever forgotten).
**WHERE EACH THING IS PRICED**: a row whose line acts when used, or that performs something, in
`#useWithRules` (no part, no Finish; the raised total to `#performSubordinate` with
`partOf.listed`, and to `#performParts`, whose `prepare` keeps `listed`); a Reaction row in the
Reaction branch of `##useManeuver`; Raise a Shield and the visor in `SwItem#raise({ row })` and
`#toggleVisor(lowered, { row })`; **a Strike and a Cast** in `module/documents/actor/attack.mjs`
(`priceOf`, `preparesAt`: the kind is Prepared OR its price reaches three, `paidLabel`,
`recorded`) and `cast.mjs`, **the declarer pricing only to decide "Prepare or declare", and THE
ATTACK'S RECORD KEEPING WHAT WAS PAID** (`maneuver.cost`, `maneuver.raised`; `paidAt` in
`resolveSource`, `maneuverFrom`, `costOf` in `module/combat/attack-source.mjs`, priced on the
coordinator's client ONLY FOR A FIGHTER IN A RUNNING COMBAT, `fighting`, the word the shot
uses), which the declarer pays and a cancelled Blow returns; `describe()` keeps the kind's own
glyph ("Quick Strike ❶ (Shortsword; Heedless +1)"); Reload and a draw in
`module/documents/actor/carrying.mjs`; Gain Control in `bind.mjs`; a card's button in
`module/documents/cards/reroll.mjs` and `position.mjs`, at the click; **a drag** through
`withRaise(move, extra)` in `module/rules/move-kinds.mjs` (pure; only `charge` grows, once for a
selection and once for each Move, Step or Crawl of an unselected drag; a prepaid drag untouched)
and the one `dragRaise(actor, kind)` in `module/documents/movement.mjs`, which the ruler asks
too; a selection whose price reaches three is Prepared when selected
(`PREPARED_MOVEMENTS`, `chosenCost`, the version kept as `listed`, read by `selectionFrom`;
`module/documents/actor/moving.mjs`); **an answer** through `answerItem` and `answerPrice` in
`module/helpers/answers.mjs` (the Talent that grants it; an adversary's never), charged by the
one `SwCheck.chargeReaction(actor, key, { posture })`, a Posture only where its price is above
nought, with the card's flag `answerDue` and `postureOwed` on a reroll. **Readings, Claude's and
his to overrule**: 611 (three or more is Prepared where the thing is chosen before it happens),
612 (paid in full where it answers something already happening or its Finish would run the use
again: a Reaction, a Posture, a card's button, an unselected drag, Recenter, Raise a Shield, the
visor, a draw, Gain Control, a row whose line acts when used), 613, 614 (a part is never raised
at its own door; a Riposte never; an Intercept once, as the Reaction it is; an adversary's
Reactions never), 615 (a Posture costs its raise; Pass and Close never), 617 (the limits of
Interact as a part). **`Interact` AS A PART**: `ACTS.interact`, **`PART_ACTS`, THE ONE LIST OF
THE ACTS A PART MAY BE, exported from `module/rules/parts.mjs` and read by `ruleUses` in
`engine.mjs`** (the engine's own list lacked "interact", so Quick Draw's parts were performed as
the Interact Maneuver: found by the live drive; **a new act joins `ACTS` and `PART_ACTS` and
nothing else**), `interactPart`, and `#interactAsPart` in `carrying.mjs`, which finds its part
INSIDE the writer's callback. **THE SHEETS** (written at his word through Excel, the files
before them in `backup/pre-0.53.0/`): `data/talents_martial.xlsx` in the Callings' layout
(Talent, Tier, Root, Prerequisites, Description, Effect, Attribute, Enabled?, Automation), all
14 Talents enabled, so **Ranged ships**; **`data/actions_martial.xlsx`, NEW** (Melee Actions:
Quick Draw, Read the Steel, Reactive Strike; Ranged Actions: Aim, Loose and Move); Bull Rush's
cell in `data/actions_skill.xlsx` (`SUBORDINATE: Move`, then `SUBORDINATE: Shove`);
`martial-fields-report.md` lists every cell old and new. Rules text changed: Feeling
("critically fail to Gain Control"), Read the Steel ("armor type"), Sure Grip, Master Cut.
**What the review added (one reader, nine low findings, all mended)** is in the 0.53.0 changelog
entry and `module/rules/README.md`; stated and not changed: the declarer decides "Prepare or
declare" by the Combat its client VIEWS and the coordinator by membership; the attack card's
answer row prints a Reaction's own glyph. **Live-drive facts**: the join form's select is found
with `document.querySelector('select')` (it has no `name` to rely on); `sessionStorage`
survives a reload of the pane tab and holds the baseline of message ids across it; a player
with no character gets a `UserConfig` window at join, closed without saving; a Reaction or a
Posture is picked in the Combat window by `input[type="radio"][value="reaction:<key>"]` or
`[value="posture:<talent id>"]`, the Zone by `select[data-field="zone"]`, then
`button[data-action="commit"]`; `shownRaise(actor, item, { owned, tracking })` takes the
setting as an option, so the tab's marks are checked without changing the world setting.
**The first drive used fixtures with the martial rows' cells** (the compiled packs were still
0.52.1's); after the release build the martial Talents were given to a temporary character from the rebuilt compendium and their rows driven: each Talent granted its row; Aim cost ❷ while Heedless and put Aiming on; Quick Draw's two draws, made together, were free and a third cost ❶; Loose and Move gave a free Step; Read the Steel named the Bandit; Reactive Strike cost ❶, its Quick Strike was free, and cancelling it gave the part back; Bull Rush cost ❷ once, its drag was free and Shove was asked; Aim's and Master Cut's boxes stood in the Strike's roll window. **57 of 65 Constellations, 269 of 335
Talents and 162 actions ship** (56, 256 and 157 before). Checked by the self-test (438 checks),
`node --check`, the style check, the full pipeline in a scratch checkout and then in the
project folder with Foundry closed (67 markers expanded, 0 of 529 cells unread), the smoke test
on the rebuilt web app, `build_all.mjs --check`, and the commit proven in a scratch checkout.
Committed on 2026-12-06 at his word ("Release it") and tagged `v0.53.0`. Not pushed until he
says.

**0.52.1 (Mike, 2026-12-06; no ruling): the Callings.** A content release, at his "Release it":
the Callings pass (the first bullet of Known outstanding work has what was written and what a
later cell must keep) built by the full pipeline and committed, with two Lore paragraphs of his
own (`data/talents_ancestries.xlsx`: the Bloodlines text of Gnome Lore and Halfling Lore). No
system code changed. **THE WEB APP'S WIZARD READS THE SPELLBLADE ROOT'S "Special" SENTENCE**
(`martialToo` and `needsMartialToo` in `assets/app_template.html`: which of Melee and Ranged the
sentence names is what the save waits on), **and the smoke test fails when a Root's reworded
text breaks a reader like that: run the smoke test on the rebuilt app in any pass that rewords
a Root.** Both were found only at the release (the content loop does not run the smoke test):
the Special had said "Trained in either Melee or Ranged", the pass made it Melee, and the
wizard stopped asking; and one check pinned the Berserker Root's v4.21 sentences word for word
(loosened, as the Fatigued row's pin was in 0.36.0: the sheets are the only source for what a
Talent says). **56 of 65 Constellations, 256 of 335 Talents and 157 actions ship** (47, 206 and
132 before): the Ambusher, Berserker, Blood Mage, Bravo, Hunter, Necromancer, Spellblade,
Spellshaper and Summoner join the Weaponmaster. **`data/actions_calling.xlsx` is a built,
committed workbook** (nine tabs, 25 rows), read by the converter as any sheet of actions.
**Driven live as the GM on Foundry 14.371** with a temporary character given fifteen of the
Talents from the compendium (the 0.52.1 changelog entry lists what, number for number): the
grants, the Maneuvers tab's listing and reasons, Rage with Moment of Clarity, Blood in the Water
and End Rage, Panache with Extravagant Parry, Finisher and Feint's rank-gated line, Mark Prey,
Death Echo, the Manifestation rows, Hold Fast's button, Sudden Charge, Guarded Conduit and
Hunter's Aim. **Found by the drive and stated, not changed**: Blood in the Water's `[EFFECT
APPLY: heedless; UNTIL: 10 rounds]` puts Heedless back on a Berserker who had used Moment of
Clarity in the same Rage (kept, since without the line Heedless would end before a renewed
Rage; a word that renews an Effect only where it is still on would mend it). **Live-drive
facts**: a token placed outside the scene's rectangle sees nobody (the scene's own edge blocks
sight), and a move from there is stopped at the edge unless the update passes `teleport: true`
with `constrainOptions: { ignoreWalls: true, ignoreCost: true }`; a Threshold is read for a
test with `actor.defenseThresholdFor({ defense, threat: { threat: "blow", melee: true, traits:
[] }, attacker })` (the Threat's key is `threat`, never `type`); what a row's tab status is can
be asked with `situationOf(actor)` and `statusOf(item, situation, { owned: true })` from
`module/helpers/situation.mjs`; a Talent is given from the compendium with
`actor.createEmbeddedDocuments("Item", [doc.toObject()])`, and its rows are granted by the
`createItem` hook. Not driven: Opportunist, No Escape and Spellstrike from their shipped rows,
the rows with no line beyond a listing, a Rage running out, a player's client, the character
wizard with a new Calling, Sync content. The test world was left as found (452 messages, his
Combat `9czNc59Odlr0iHre` active at round 4 and the game paused, `contentBuild` `cab412af`, **the
"Sync content" offer closed and NOT applied**: it now offers to refresh 39 older copies on 11
characters), and Foundry was shut down. Checked by the full pipeline in the project folder
(every step clean, 432 self-test checks, the style check, 0 of 506 cells unread), the smoke test
on the rebuilt web app,
`build_all.mjs --check`, and the commit proven in a scratch checkout. Committed on 2026-12-06 at
his word ("Release it") and tagged `v0.52.1`. Pushed on 2026-12-06, with 0.52.0, at his word.

**0.52.0 (Mike, 2026-12-06; rulings 596 to 607): a row performs a Strike or a Move, and several
parts in order.** Mike asked for the Callings pass; six Calling Maneuvers Strike or Move as part of
themselves; asked how to write them: **"Build the word first"** (596; and his word of 3 December,
"step, then strike, then step again ... I don't want to hard-code all of those"). Planned first
(`dazzling-floating-simon.md`, Part 1; **Part 2 of that plan, the Callings pass, waits for his
"go" and holds the Talent-by-Talent tables**). **No kind, tag, component or hook point is new.**
**THE WORDS**: a `SUBORDINATE` line may name one of FOUR ACTS in place of a Maneuver, read before
any Maneuver's name: `Quick Strike`, `Focused Strike`, `Move`, `Step` (`ACTS`, `readAct` in
`module/rules/parts.mjs`; stored `to: { name, slug, type: "act", act: "strike" | "move" | "step",
strike?: "quick" | "deliberate" }`); **several `SUBORDINATE` lines on one row are its PARTS, in
the order written** (597); `Strike` alone, `Deliberate Strike`, `Committed Strike` and a count
beside an act (`Move twice`) are refused, each told a line that reads. **THE PURE HALF IS
`module/rules/parts.mjs`** (imports nothing; the self-test drives it; the `subordinate` kind
imports `readAct` from it): `PARTS_FLAG = "parts"`, `partFrom(perform)`, `isLoneManeuver(parts)`,
`partsRecord`, `partsLive(record, encounter)` (the Combat, the round and the Opportunity it was
written in, AND a part still pending), `strikePart(record, { strike, encounter })`,
`movementPart(record, { tokenId, encounter })` (with `run`: the Move parts that follow one
another, which ONE drag may make; always 1 for a Step), `startablePart`, `withPartMade`,
`withPartsMade`, `withPartBack(record, index)` (a part that is done is pending again),
`stepYields(held, { selected, kind })`, `pendingParts`, `partNames`, `asPartMove(move, held, {
cannot })`. **FORWARD ONLY
(598)**: an act is the first pending part of its kind, and every pending part before it becomes
`skipped`. **THE RECORD** is `flags.starwrought.parts = { nonce, name, itemUuid, tokenId, combat,
round, during, parts: [{ act, strike, slug, name, state }] }` on the USER'S OWN ACTOR (an unlinked
token is its own actor: `#performParts` hands a use from the BASE actor's sheet whole to the
token that fights, with that actor's own copy of the row), swept by `endManeuverMoves`
(`module/rules/effects-state.mjs`) with the Move Together record, on every turn change, a lone
fighter's step and the encounter's end (601). **THE USE (`module/documents/item.mjs`)**: the
`use` hook answers one `perform` for each line (`module/rules/engine.mjs` keeps `act` and
`strike`); `#useWithRules` gathers them (`partFrom`) and ROUTES: **one part that is a Maneuver,
on a row under three actions, keeps `#performSubordinate`** (nothing paid until that Maneuver's
roll: Pay It Forward, Battle Cry, Lost in the Dark and the other nine shipped rows are
unchanged); **anything else is `#performParts`**: the Maneuver parts asked first (a row the
system runs itself or pays elsewhere is refused before anything is paid), three or more is
PREPARED through `actor.prepare` (605; Finish comes back with `prepared: true`, which
`#useManeuver` now hands to `#useWithRules`, and `#performParts` settles the preparation itself
before a part is started), then **AT THE CLICK, IN THIS ORDER (599): the gate, `countUse`, the
spend (`announce: false`, said on the row's card), the hooks' writes and marks, the row's own
APPLY and REMOVE lines (`applyOnUse`), the record, the card (`Parts.listed`), then
`advanceParts`, NEVER AWAITED.** **`advanceParts(actor, { dialog })`** (public; one chain at a
time for an actor, `ADVANCING`) starts what the record names next: a Strike part opens
`actor.strikeWith({ strike })`; a Maneuver part is `target.use({ partOf: { cost: 0, marks: [],
gated: false, paid: true, parent: null, own: made, ... } })`, made where its own use stands and
never before; a Move or a Step says "drag the token" and stops; a part that was not made (a
closed chooser or roll window) stops the chain. **`static SwItem.continueParts(actor)`** is the
door for a caller that holds no row: the drag that has just made a part
(`chargeMovement`) and the Strike that has (`#partMade`). **A row clicked again while its
record is live goes on with its parts and pays nothing (602)**, checked first thing in
`#useWithRules`. One row's parts at a time: a second row replaces the first's and its card says
what was given up (604). **`partOf.own`** is a callback a parent hands its subordinate, run
where the subordinate's use stands (`#subordinateStood`, and the `partOf` block of
`#useWithRules`): the lone road's own APPLY and REMOVE lines (606; **in the 0.32.0 paragraph
below read "a row with a `SUBORDINATE` line applies none of its own APPLY lines" as "applies its
lines of no degree about the user"**), or the mark that a Maneuver part is made. **`partOf.paid`**
lets a part's check wait on its target (`#askTarget` posts the request for a paid part and marks
it made as it is posted; an unpaid subordinate is still told `CheckRequest.notAsPart`), so Bull
Rush's Shove, "vs Evade or Guard", asks. **`#subordinateStood` has SIX call sites** (the
self-test counts them). **THE STRIKE (`module/documents/actor/attack.mjs`)**: in `#rollAttack`,
`part = (!blind && !reactionStrike && !prepared && !askedFree) ? this.#strikePartFor(strike) :
null`; a part makes the Strike `free` (the door a Riposte uses: no gate, no spend), by WHICHEVER
door it is made (the chooser, the weapon's own pill, the Strike row); `markPart()` is called as
the Strike is declared and, at no target, in `beforeRoll` (a FOURTH `await sayStrike()`);
`AttackCoordinator.declare({ partOf })`, `maneuverFrom` (kept only for a free Strike, markup out,
80 characters), `AttackWorkflow.create` (`maneuver.partOf`) and `describe()` say it: "Quick
Strike ❶ (Shortsword), as part of Sudden Charge" (`Parts.strikeOf`), on the attack card and in
the Combat window. **An adversary has no weapon Items**: its Strike part is marked made and said
to be by hand (`Parts.strikeByHand`). **THE DRAG (`module/documents/movement.mjs`)**:
`maneuverMoveOf` answers `partMoveOf(token, actor)` (`role: "part"`, with `index`, `part`, `run`)
AFTER a paid selection and BEFORE Move Together, so the off-turn branch, the charge and the ruler
follow from the one helper; `asManeuverMove` hands a part to `asPartMove`; a Move part is a Move
however short (it can provoke an Intercept), a Crawl stays a Crawl, `prepaid = min(run,
actions)` and `parts` is how many parts the drag makes; **`moveCapped(move)`
(`module/rules/move-kinds.mjs`) lets `parts` Moves through** ("Move twice" is one drag of two
Moves' length, or two drags), and the chain note is said only for a capped drag; **A STEP PART IS A
STEP, AND GIVES WAY TO ANYTHING ELSE (603, as the review changed it; THE PLAN HE APPROVED SAID
"REFUSED")**: `stepYields` answers true for a drag that is no Step and for a selected movement,
and `onTokenMoves` then sets `held` to null BEFORE the Opportunity is asked about (`offered`,
`stepStands`), so that drag is an ordinary one in every way (it asks the GM off-turn, pays for
itself, is capped) and the Step stays to be made; the move's card says `Parts.stepStands` and the
ruler `Parts.stepLabel` (`passed: "step"`, never `broke`); `selectionOf` reads through a Step
part (`isStepPart`, exported); refused, a mover with a Step still to make could make no other
movement, since nothing gives parts up. `begun` holds one key for EACH part a drag makes
(`<nonce>:<token>:<index>`), `partMoveOf` READS ON past parts this client has seen dragged
(their mark lands after the drop), and a charge that throws takes its keys back;
`markManeuverMove` writes `withPartsMade`; `maneuverNotes` says `Parts.moveNote`; the cap's
refusal for a run of Move parts is `Parts.movesCapped`. **A Reaction
row's parts pass off-turn with no request** (the Strike is free; the drag is `held`). **A new
door through which a Strike or a movement is made needs nothing: the record is read in
`#rollAttack` and `maneuverMoveOf`. A new KIND of part (a Cast, a Rush) needs its act in `ACTS`,
its reader at its door, and its start in `advanceParts`.** **The build**:
`assets/lib/parts_build.mjs`, `partsCensus({ rows, all })`, three warnings (the Maneuver named is
on no shipping row; the system runs it itself or pays for it another way; it performs a part of
its own), printed by `build_foundry.mjs`; **none of SUBORDINATE's messages had a `RULES` row or a
red-cell hint before 0.52.0**, and all have now; the grammar document's gate (`build_all.mjs`)
holds each act to a table row of the `subordinate` section. **Lang**: `STARWROUGHT.Parts.listed|
listedOutside|outside|replaced|dragNext|strikeByHand|moveNote|stepStands|stepLabel|movesCapped|
whichToken|strikeUnderWay|strikeBack|strikeBackTitle|restByHand|strikeOf`; `Subordinate.oneOnly`
and `Parts.stepRefused` are gone. **WHAT THE REVIEW OF 0.52.0 ADDED (one reader; one high
finding, two medium, the rest low; all mended but what is stated), and a later change must
keep**: **ONE WRITER OF THE RECORD ON A CLIENT, `writeParts(actor, change)` in
`module/documents/parts.mjs`** (a chain for each actor; `change(now)` answers the record to
write or null; every mark is a read-then-write of the whole list, so two in flight lost one):
`#partMade`, `markManeuverMove`, `advanceParts`' `mark`, the fresh record in `#performParts` and
the coordinator's give-back all go through it, and **nothing else calls `setFlag` on
`PARTS_FLAG`** (the self-test holds `item.mjs`, `attack.mjs` and `movement.mjs` to that). **ONE
BLOW AT A TIME (the high finding: a row of two Strikes made one, because the coordinator
REPLACES an attacker's unanswered Blow)**: `liveBlowOf(actor)` (the registry's live non-reaction
Blow of this attacker, else one `noteBlow` noted in the last five seconds, `{ id, pending: true
}`, since a declaration's reply reaches the declaring client before the attack's state does);
`advanceParts` returns while one is live (before any part is started, and after a Strike is
declared; `asked: true` from a click on the row says why); `#rollAttack` REFUSES a Strike that
would be a part while a part's Blow is live (`Parts.strikeUnderWay`); `noteBlow(this, pub)` is
called in `declareStrike` BEFORE `markPart()`, since the mark starts the next part;
**`registerPartsChain(ATTACK_HOOK, actor => SwItem.continueParts(actor))`** (`starwrought.mjs`,
at ready) takes the chain up when any non-reaction Blow this user declared is `complete`, never
for `cancelled`. **A PART GIVEN BACK (600)**: the declaration carries `part: { nonce, index }`
(`declare`, `maneuverFrom` only beside `partOf`, `AttackWorkflow.create`: `maneuver.part`), and
`#refundStrike` writes `withPartBack` when no die was thrown, the nonce is the record's and the
part is `done`, with a "Part given back" card (`Parts.strikeBack`, `strikeBackTitle`); a record
replaced since (another nonce) gets nothing back. **A MANEUVER THAT IS ONE OF SEVERAL PARTS IS
ITS CHEAPEST VERSION (607; his rows say "Shove ❶", "Demoralize ❶ Quick Demoralize")**:
`partOf.listed = SwItem.#cheapestVersion(target)` (the least of `SW.actionCostOptions`), carried
as `plan.version`, which `#applyCost` answers first; `partOf.cost` stays 0; **THE LONE ROAD
STILL READS THE PARENT'S COST** (No Quarter ⓿ reads Demoralize's `COST(0)` lines; bringing it
into line is an open decision). `markPart()` answers whether THIS Strike marked the part, and at
no target a Strike that found it already made pays for itself. An unlinked base actor with
several tokens in the fight and none holding the Opportunity is refused before anything is paid
(`Parts.whichToken`). `#partsOutside` stops after a declared Strike and says what is left
(`Parts.restByHand`). **Once every part is made the record is no longer live, so the row
clicked again is a NEW use and pays** (found in the second live pass; correct, and stated).
**Stated and not changed**: a rank on one line refuses the whole use; a Prepared row with `IF:
EFFECT(x, used)` is refused at Finish and can only be Abandoned; two clients can write one
record at one moment (the GM's give-back and the player's mark). **Not built, each refused or left to the table**: what a part
CHANGES ("It is Off-Guard to this Strike", "does not provoke", "toward that foe", a bonus on that
one Strike); a Committed Strike, a Cast, a Rush, a Leap, a Crawl or a Sneak as a part; Recenter,
Raise a Shield, Reload, Gain Control and Pass as a part; a part at a higher rank only (a rank on
one line refuses the whole use); a choice between parts; another creature's part; a part within a
part. **Live-drive facts**: an attack is cancelled with `game.starwrought.attacks.request("cancel", {
workflowId, expectedRevision })` and rolled with `rollFor(workflowId, "t1", { dialog: false })`;
the GM answers for an adversary in `.application.sw-combat-prompt` (a radio
`input[type="radio"][value="evade"]`, then the button whose text says Commit); two drags with no
wait between them are `tok.update(...)` twice without `await`; deleting a Combat sweeps its
fighters' parts; an owned action Item is made with `createEmbeddedDocuments` and its
cell set by an UPDATE (`system.automation`, and `system.reaction: true` for a `❶↺` row); the
weapon chooser is a DialogV2 titled "Strike with what? (Quick ❶)" with buttons
`button[data-action="weapon-<id>"]`; a request card's buttons are
`button[data-defense="guard"]` and then one whose text begins "Roll"; `ui.notifications.warn`
and `.info` are wrapped to read what was said (the DOM list loses them); a player tab is fronted
with `tabs_select` before it opens a dialog; the game is unpaused for a player's drag and paused
again afterwards. **The release carries the code and the records**: no shipped row carries a
part, and his workbooks were not written. Rulings 597 to 607 are Claude's readings and his to
overrule.

**0.51.1 (Mike, 2026-12-06; no ruling): Torchbearer Human's marker.** A content release of one
cell: `@Maneuver[Rallying Word]` appended to Torchbearer Human's Effect (`data/talents_ancestries
.xlsx`, Human tab), at his word ("you change them to use the @Maneuver"), through Excel, the file
before it in `backup/pre-0.51.1/`. It was the only row of the 37 that grant a Maneuver without
the marker (left off on 2026-12-05 while a marker on a Bloodline's Root printed raw, which 0.51.0
mended). **Every row that grants a Maneuver now carries its marker.** No code changed.
**An Excel save can move a formatted EMPTY cell's style to its row or column**: openpyxl then
reads the cell as unstyled while Excel still shows the formatting, so compare the formatting of
FILLED cells, and ask Excel itself (`VerticalAlignment`) before calling an empty cell changed.
Checked by the workbook compared with its backup (one cell and its row's height), the full
pipeline in the project folder (37 markers expanded, 425 self-test checks, the style check),
the built Bloodline card read in the pack sources, and the commit proven in a scratch checkout.
Not driven in Foundry (the same path was driven for Glimmerblood Gnome in 0.51.0). Committed on
2026-12-06 at his word ("Yes, release it") and tagged `v0.51.1`. Not pushed until he says.

**0.51.0 (Mike, 2026-12-06; rulings 588 to 595): three rulings, and the four Ancestries back.**
Asked which decisions were pressing, Mike answered four at once: "I Enabled some more things";
"the Wound lands"; "any critical hit"; "it should reveal the user". Planned first
(`dazzling-floating-simon.md`). **No kind, word or hook point is new, and no cell changes.**
**(1) A WOUND LANDS ON A CREATURE THAT IS ALREADY DYING (ruling 588)**: `module/dice/damage.mjs`
no longer returns after `increaseDying`; **Dying rises first and only death returns** (ruling
591), then the ordinary Wound triggers and `applyWound` run. `beginDying`
(`module/documents/actor/wounds.mjs`) keeps the higher value, so **one hit raises Dying once**
(592), and the Head's last Wound puts Unconscious on a fighter that was Dying on its feet.
**(2) ANY CRITICAL HIT WOUNDS AN EXPOSED ZONE (ruling 589; RULING 583 IS WITHDRAWN)**: the flag
`woundsExposed` is gone from `STRIKE_KINDS` (`module/config/exchange.mjs`), and `damage.mjs` asks
no Strike, for the Wound and for where the damage card opens. The one new case is an Agile
weapon's Quick Strike that Critically Hits. **In the 0.50.0 paragraph below read "the Strike
table's flag is `woundsExposed`" as "there is no such flag".** **(3) A MANEUVER WHOSE CHECK IS
READ AGAINST A CREATURE'S DEFENSE REVEALS ITS USER TO THAT CREATURE (rulings 590, 593, 594)**: for
who perceives whom it is an attack on that creature, "Revealed unless covered" (ruling 535).
**WHAT ACTING REVEALS IS ONE FUNCTION, `actingReveals(acting, observer, { read })` in
`module/canvas/perception.mjs`**: for an observer that did not KNOW where the acting creature was,
`atLeast hidden` with its place, then `reveal` unless `staysUnseen` (its own shield left out);
`read` false leaves it Hidden and says `unjudged`. The attack flow's `#settleAwareness`
(`module/combat/attack-coordinator.mjs`) and the new `settleManeuverReveal`
(`module/documents/awareness-settle.mjs`) both ask it. **A new thing that counts as an attack for
awareness asks `actingReveals` and writes through the one writer.** **The mark** is
`flags.starwrought.reveals = { tokenUuid, to }` on the check card: `SwItem#rollPlanned` puts it on
(`#revealMark`, `module/documents/item.mjs`) **only where a Defense of the target was READ** (never
a fixed or a typed number, never a Seek, Hide, Sneak or Point Out); `postManeuverResult`
(`module/documents/cards/check-request.mjs`) puts it on an adversary's result card, never for a
reroll; `cardFlags` (`module/dice/check/card.mjs`) copies it; `module/documents/cards/reroll.mjs`
copies none. The one writer settles it in the `createChatMessage` hook of
`registerAwarenessSettling`, keyed `maneuver:<card id>`, only for a check card its roller's own
owner (or a GM) posted, and posts the GM's card ("Tess acted from hiding: Demoralize") only when
something changed. **Not changed (595)**: a Maneuver can still be aimed at a creature its user
cannot see, and the card that asks the target to pick a Defense names the user before the roll.
**What the review added (one reader; one high, two medium, nine low), and a later change must
keep**: **THE REVEAL IS HELD OFF A SEEK, A HIDE, A SNEAK AND A POINT OUT BY THE ROW'S OWN WORD**,
`nativeOf(this, { actorType })?.awareness`, in `#rollPlanned` and in `postManeuverResult`, and
never by what a use handed on: outside an encounter a Sneak is a PLAIN row, Stealth read against
one creature's Awareness, and the first cut (which asked `how.awareness`, a key `#rollPlanned` is
never handed: `#startCheck` passes it under `extra`) revealed the sneaker. **`applyWound` returns
null for a creature ALREADY DYING when nothing lands** (a full Torso or Head struck again: no
Wound card, no empty "Wound:" line, nothing Prepared abandoned; a full Head struck again still
puts Unconscious on a creature that had woken), since with ruling 588 that is every Hit on the
Zone that made it Dying. **`damage.mjs` returns for the dead before anything else**, and the
Exposed Wound still wants a Strike (`&& kind`: `strike: null`, a fall or Persistent Damage,
never Wounds through an Exposed Zone). `abilityHtml` (`assets/build_foundry.mjs`) writes a
chassis card's Special Ability with a Maneuver's block outside the paragraph. **Stated and not
changed**: Persistent Damage on a Dying creature follows the rule for any Spent creature (it
Wounds the Torso while the Torso has room); nonlethal damage on a Dying creature knocks it out;
a base actor with several unlinked tokens, outside its Opportunity, marks its first token, and a
roller whose client is not showing the scene marks nothing; the system's own Gain Control
reveals nothing; with no GM connected the act is never revealed.
**THE BLOODLINE'S CARD**: `assets/parse_rules.mjs` carries a Bloodline Root's expanded Effect into
the roster's `ancestries[].bloodlines` pair once the markers are expanded (the converter copies
the Effect as written), so a `@Maneuver[...]` marker on a Bloodline's Root prints the Maneuver's
block on the chassis card in Foundry, in the web app and in the docx. **The note of 2026-12-05
that such a marker "prints raw on the Bloodline's chassis card" is mended.** **THE HANDBOOK**: two
tracked deletions in v4.25 (`PROPOSALS["exposed-wound"]`, the file before them in
`backup/pre-0.51.0/`), stamped with `--check --accept-phb`. **WORD KEEPS EACH STYLED TERM IN A RUN
OF ITS OWN, AND A `replace` MUST SIT INSIDE ONE RUN**: a sentence that holds styled terms
("Focused Strike", "Exposed") is struck piece by piece, the words between the terms and then each
term; print the paragraph's runs with python-docx before writing the entry. **THE CONTENT**: he
enabled Dwarf, Elf, Gnome and Halfling (47 of 65 Constellations, 206 of 335 Talents); his other
saves that day change nothing that ships but the Unarmed Strike's description (the Weapons sheet
lost its Notes column). **A CONTENT RELEASE WAITS FOR HIS SHEETS TO BE CLOSED**: he was still
saving while the plan was written (a lock file `~$...xlsx` in `data/`); check for one, and for a
running Excel, before the release build. **Live-drive facts**: damage is applied from a script
with `game.starwrought.SwDamage.apply(actor, { base, zone, critical, graze, strike })`; a record
is set with `game.starwrought.awareness.set(scene, [{ subject, observer, op: "set", state }], {
key })` and taken off with `op: "clear"`; a Maneuver with `IF: COST(n)` lines opens the cost
picker even outside an encounter (`.sw-cost-picker button[data-action="cost1"]`) before the roll
window; an adversary's Maneuver on a character posts a request card whose buttons are
`button[data-sw-action="checkDefend"][data-defense="guard"]`; the test scene has Token Vision
off, so light caps nothing there; **a GM-only card reaches every client's `game.messages` with
`visible: false`** (it is not drawn in the player's log: drawn, not secured).

**0.50.0 (Mike, 2026-12-06; rulings 578 to 587): the content release, and the handbook synced
again.** Mike asked what "your workbooks in progress" in the 0.49.2 commit meant, then "Yes, plan
it" (`dazzling-floating-simon.md`; his decisions: the five Constellations his sheets mark as not
enabled are released "as the sheets say"; "yes, commit the deletions. and sync the handbook/commit
the edited v4.25"). **HIS WORKBOOKS ARE COMMITTED AND BUILT (ruling 587), AND THE RULE THAT THEY
ARE "IN PROGRESS, NEVER CONVERTED, BUILT, STAGED OR WRITTEN" IS OVER.** What stands in its place:
**a content release is a build and a commit whenever he asks for one; a workbook is still WRITTEN
only when he asks in so many words** (closed, backed up, through Excel, every cell compared
after); his own `sync_content.cmd` runs go on as before. **Every dated paragraph below that says
a cell "waits to be built", that "the repository's built files were not rebuilt", or that his
workbooks "were not converted, built, staged or written" describes the time before 0.50.0.**
**HOW A CONTENT RELEASE IS MADE**: with Foundry closed, `node assets/build_all.mjs` in the project
folder (it compiles this PC's compendia too); the red-cell tool's `--dry-run` for
`automation-cells-report.md`; then commit everything the build wrote with the workbooks; then
prove the commit in a scratch checkout (`git worktree add --detach`, junction `node_modules`, the
full pipeline exits 0 there and changes nothing). **FOUR OUTPUTS ARE NOT REPEATABLE and differ on
every build** (they carry the time): `Mira_Character_Sheet.pdf`,
`Starwrought_Character_Sheet_Fillable.pdf`, `Starwrought_Constellation_Compendium.docx`,
`Starwrought_Foundry_Features.docx`; every other output is byte for byte the same. **The release
workflow builds the compendia from the committed `assets/*.json`** (`node assets/build_foundry.mjs`
on GitHub, Node 22, no Python), so a server gets content only when those are committed. **What
0.50.0 changed in Foundry**: 43 of 65 Constellations and 162 of 335 Talents ship (48 and 183
before), 132 actions; 51 actions and 30 Talents are new; **Dwarf, Elf, Gnome, Halfling and the
Ambusher stop shipping** (ruling 578: their rows are not enabled; of the ten Callings only the
Weaponmaster ships), and Close Ranks and Driven left the Human. **THE HANDBOOK SYNC (rulings 580
to 586; `v4.25-sync-report.md`, its second section)**: the edited v4.25 differed in 22 places.
**(1) THE TWO-ACTION STRIKE IS "FOCUSED" TO A READER AND `deliberate` TO THE CODE (ruling 581)**:
the key stays in `STRIKE_KINDS`, flags, data attributes, macros and the lang KEYS
(`Strike.deliberate`); only values, comments and documents moved. **In the dated paragraphs below
read "Deliberate" as "Focused".** "Focused" is also the three-action Cast's name, under its own
key. **(2) AN EXPOSED ZONE'S PROTECTION COUNTS AS 0 AGAINST ANY DAMAGE (ruling 582)**:
`zoneProtection` (`module/data/actor.mjs`) answers 0 for an Exposed Zone before anything else and
does not read `strike`; the Strike table's flag is **`woundsExposed`** (it was
`ignoresExposedProtection`) and decides only whether a Critical Hit Wounds an Exposed Zone
(Focused and Committed, never Quick: ruling 583, Chapter 4's words; the Key Terms line is wider
and is his to settle). A damage card with no Strike stored is still applied as a Focused Strike,
which is how a spell's Critical Hit Wounds. **(3) DYING DOES NOT KNOCK A CREATURE OUT (ruling
584)**: `beginDying({ critical, unconscious })` in `module/documents/actor/wounds.mjs` puts
Unconscious on only for the Head's final Wound (`dyingHead` in the Wound loop); **`system.conscious`
is "not Unconscious and not Dead"** (`module/data/actor.mjs`, `module/data/character/offense.mjs`),
and **NO READER ASKS DYING TO DECIDE WHETHER A CREATURE IS IN THE FIGHT**: the automatic Pass and
the Wind check (`documents/combat.mjs`), Support, `eligible` in `rules/scene.mjs`, `givesCover`
and `perceives` in `canvas/perception.mjs`, the Intercept offer, Move Together's warning. **A new
reader of "is this creature out of the fight" asks Unconscious or Dead, never Dying.**
`endDying({ wake })` is a Recovery check's (Unconscious off, Vigor and Spent untouched: ruling
585) and `endDying({ conscious, vigor })` is healing's, as before; Refusing Death puts
Unconscious on by its own line. Nothing is migrated (ruling 586). **What the review added (one
reader; no high finding), and a later change must keep**: **a rest that restores Vigor ends Dying**
(the book's Healing rule; both rests in `module/documents/actor/rest.mjs` call `endDying({
conscious: true, vigor })` and say `Rest.endsDying`); **death and Refusing Death abandon a Prepared
Maneuver** (`abandonPrepared({ reason: "down" })`, `Prepared.abandonedDown`: a conscious Dying
creature may be Preparing). **Stated and not changed: damage on a Dying creature raises its Dying
value and lands no further Wound** (`module/dice/damage.mjs`, older than the release; the book
does not say, and it is his to rule); the Head's Wound line still reads "Dying, and unconscious"
after the creature wakes. **SYNC CONTENT IS OFFERED AT
LOAD WHEN CHARACTERS HOLD OLDER COPIES** (`offerContentSync` in `starwrought.mjs`; found by the
live drive): a release installs the compendia already compiled, so no pack ever has work on a
server, and through 0.49.2 the build was recorded in silence and no character's own Talents were
ever refreshed; now `plan.copies.count` is work too, asked in `Content.offerCopies`, and No
records nothing. **Foundry 14.371 facts** (this PC and the server run it since 2026-12-06): the
join form is `select[name="userId"]` (pick the option by its text, then `requestSubmit()`); the
`launchWorld` POST from `/setup` works; tooltips are drawn as on 14.367, and **the 0.49.2
exception is still needed** (a parent on `data-tooltip-html` does not get its tooltip back).
**The test world's `contentBuild` was overwritten in silence as it loaded on 0.50.0's first
build and was set back to `cab412af`**, the short hash of his own last sync, so the question is
asked there; Claude answered No. **Mike hosts Foundry on an EC2 instance** (reached only through
Session Manager in his browser; the layout and the update steps are in Claude's memory,
`ec2-foundry-server`); it installs the system from the GitHub release, so it sees a release only
after the push.

**0.49.2 (Mike, 2026-12-06; no ruling): tooltips that carry HTML say so.** Mike, about to update
Foundry from 14.367 to 14.371, asked what the update could break; one thing could not be told by
reading, how 14.371 draws a tooltip; asked whether to move the HTML tooltips first: "Yes, plan it"
(`dazzling-floating-simon.md`). **No rule, kind, word or hook point is new, and no cell changes.**
**THE RULE, STANDING: A TOOLTIP WHOSE VALUE IS BUILT AS HTML (it has markup, or the code escapes
names for HTML, or it is HTML with its tags stripped) IS WRITTEN UNDER `data-tooltip-html` (in a
module, `dataset.tooltipHtml`); a plain sentence and a bare language key stay under
`data-tooltip`.** Foundry 14.367 draws both through `cleanHTML`
(`client/helpers/interaction/tooltip-manager.mjs`, lines 251 and 264; a value under `data-tooltip`
is first asked of `game.i18n.has`, and a bare key is localized), and its own doc comment says not
to rely on the plain attribute for HTML. **28 places moved**: 27 in eleven templates
(`constellations`, `header`, `overview`, `party-roster`, `maneuver-row`, `effects`, `glance`,
`npc-statblock`, `npc-header`, `apps/combat-prompt`, `chat/attack-workflow-card`) and the Effects
badge of `module/apps/combat-tracker.mjs`; the values and the code that builds them were not
touched. **THE ONE EXCEPTION: `sw-prompt-cover-buttons` in `templates/apps/combat-prompt.hbs` keeps
`data-tooltip`**, though its hint is escaped text: it holds buttons with tooltips of their own, and
on `pointerleave` 14.367 goes back to a parent's tooltip only through `closest("[data-tooltip]")`
(line 174). **AN ELEMENT WITH TOOLTIPPED DESCENDANTS MUST CARRY THE PLAIN ATTRIBUTE, or its tooltip
stops coming back; and an empty `data-tooltip=""` beside `data-tooltip-html` blocks the tooltip
altogether (line 139), so the two are never written together.** **The self-test's check "tooltips
that carry HTML say so" holds the templates to a LIST** (`HTML_TOOLTIPS`: each template and the
expression it prints, as often as it is printed, 27 in all): **a new HTML tooltip joins the list,
and a tooltip moved without joining it fails**; it holds `data-tooltip-class="sw-tooltip-rich"` to
an HTML tooltip directly before it, pins the exception with its reason, and fails on a module line
that assigns markup or an escaped string to `dataset.tooltip`. It was broken on purpose five ways
and failed each time. **The mask** (`module/documents/cards/unseen.mjs`): `MASKED_ATTRIBUTES` (the
six attributes a name may stand in, each `markup` or `text`), `maskPatterns(names, escape)` (pure:
the escaped forms first, then the names as typed) and `maskText`, now exported. **A new attribute a
card may print a name in joins `MASKED_ATTRIBUTES`.** Nothing leaked before: `givesCover`
(`module/canvas/perception.mjs`) never lets a creature the attacker or the defender cannot locate
give cover, so no card printed an unseen creature's own name in an HTML tooltip (the plan said one
did, and was wrong). **Found and not changed**: the cover line's tooltip names the creature giving
cover to every reader of the card, a third player included, since the mask hides only the
creatures a card's flags name and a cover source is `{ kind, name }` with no token (a row in the
decisions list). **About 320 plain tooltips stay on `data-tooltip`** (119 of them bare keys, which
rely on its localization): a `data-tooltip-text` sweep is his to ask for. **Live-drive facts**:
`game.tooltip.activate(el)` sets the tooltip's `innerHTML` at once, so a tooltip is read with no
pointer (`game.tooltip.tooltip.innerHTML`, then `deactivate()`), and a twin `<span>` with the same
value under another attribute compares the two; `new PointerEvent("pointerleave", { bubbles:
false })` dispatched on a child drives Foundry's return to the parent's tooltip; the hover card
needs `token.hover = true` before `Hooks.callAll("hoverToken", token, true)`; the Combat window
lists a Defense's Reactions and Postures only once a Defense radio is picked (`checked` and a
bubbling `change`); **`game.shutDown()` from the GM tab does nothing while the shared session
cookie is the player's (the last `/join` wins it): close the player tab, rejoin the GM tab
through `/join`, then call it**; with another user active it first asks in a "Return to Setup"
dialog (`button[data-action="yes"]`); Foundry quits cleanly on `CloseMainWindow()` of its process
that has a window; `http://localhost:30000/api/status` answers `{ active, version, world,
systemVersion, users }` with no login. **Mike closed Foundry a minute after he had opened it, just
as the first recording was to be made**: the planned before-and-after recording became one pass
after the change, each value drawn under both attributes side by side, and Foundry was started for
it only once no installer, download or backup could be seen. **The repository's built files were
not rebuilt.** His workbooks in progress, the Conditions sheet and the handbook among them, were
not converted, built, staged or written.

**0.49.1 (Mike, 2026-12-05; rulings 572 and 574 to 577): Speed 0 means no movement at all.** Mike,
at the 0.49.0 commit: "Speed 0 means no movement at all"; planned first
(`dazzling-floating-simon.md`; his decision by question, of a creature the final Legs Wound has put
down: "Yes, still Crawls"). **No kind, word or hook point is new, and no cell changes.** **A
CREATURE WITH NO SPEED AND NO CRAWL CANNOT MOVE BY ITS OWN WILL**: Slowed to 0, an adversary typed
at 0, Legs Wounds short of the last that leave no Speed. A creature the final Legs Wound has put
down keeps its Crawl (ruling 574), and at Speed 1 or more a Crawl is still never less than a foot.
**ONE NUMBER**: `crawlFeet(from)` in `module/config/movement.mjs` (in the barrel): half the Speed a
Crawl is measured from, at least a foot while that Speed is 1 or more, 0 when it is 0; the data
model's `crawl` is `SW.crawlFeet(beforeFinal)` (`_prepareMovement`), and `movementNumbers`
(`module/documents/movement.mjs`) forces no foot. **NO READER FORCES A CRAWL OF A FOOT ANY MORE**
(the self-test walks the modules for it). **ONE TEST**: `standsStill(sys)` in
`module/rules/move-kinds.mjs` (pure; `moveSpeed`, else `speed`, a finite number not above 0, and a
Crawl of 0; a Speed that is not a number is a missing one and answers no). **ONE PLACE ANSWERS
IT: `forbiddenMoves(actor)` in `module/rules/cannot.mjs`** fills each of the six kinds no Condition
already forbids with the marker **`NO_SPEED`** (`"speed:0"`, exported from `move-kinds.mjs` and
handed on by `cannot.mjs`; no Condition's id, which is letters and digits alone), so the drag's
hook, the ruler, the selection, the Sneak, Move Together, the Maneuvers tab and the Overview
follow with no rule of their own. **A READER THAT PRINTS THE REASON TESTS FOR `NO_SPEED` BEFORE IT
ASKS `SW.conditionLabel`**: `forbiddenWords` ("Tess has no Speed and cannot move.",
`Movement.still`), the ruler's `labelFor` and the tab's `reasonText` ("Speed 0: cannot move",
`Movement.stillLabel`), `cannotOf` in `module/documents/item.mjs` ("at Speed 0",
`Movement.atSpeedZero`, for Move Together's "is at Speed 0 and cannot Move"). **A new reader of
`forbiddenMoves` that prints a name does the same.** `lyingFor` answers `still` beside `legless`
(a still mover is both), and **`still` is asked FIRST wherever both are read**
(`module/documents/actor/moving.mjs`, the Sneak in `item.mjs`), so the Legs' own words
(`Movement.noSpeed`: "the only movement is a Crawl") stay for the creature that still Crawls.
`classifyMove` is unchanged but for its comment: it keeps `per = Math.max(1, crawl)` as a guard on
its arithmetic, and a still mover is refused through `no("crawl")`. **The ruler** returns null (the
ruler is core's own) for a still mover where the drop would stand (`#moveAt`'s non-binding read)
and for a trail with no charge remembered (`#madeAt`). **Screens**: the Overview's "Speed 0 /
Cannot move" tile in place of the Crawl row (`movement.still`, `.sw-move-still`,
`Field.speedZero`, `Field.cannotMove`, `Field.cannotMoveHint`); the adversary sheet's Speed in
effect adds the hint's sentence. **Rulings 575 to 577 are Claude's**: what Speed 0 is (no Speed
and no Crawl, so a Speed of 1 with one Legs Wound cannot move, and a Speed of 1 with the final
Wound cannot Crawl); a Condition that already forbids a kind is the one named; nothing new is
refused where a drag is not read. **Stated and not changed**: outside an encounter a creature at
Speed 0 is dragged freely, as for every movement rule; rows that move their user as part of
their own effect (Tumble Through, Climb, Swim, Balance) are still listed, their drag refused;
the Token HUD's three buttons are not greyed; a trail drawn before the Speed fell is read with
the numbers the creature has now. **What the review of 0.49.1 added (one reader; no high or medium finding, seven low; all
mended but two stated), and a later change must keep**: **THE TWO SPEEDS A SHEET'S BOX WRITES
ARE `nullable: false`** (`details.ancestry.speed` and the adversary's `speed`,
`module/data/actor.mjs`): a cleared box was stored as null and read as a Speed of 0, which now
means no movement; it goes back to the initial 6, and a Speed of 0 is typed as 0. The adversary
sheet's `speedInEffect` is built when the Speed in effect differs from the typed one OR the
creature stands still ("Cannot move" beside a typed 0). **`#madeAt` (`module/canvas/ruler.mjs`)
returns null for a trail the mover's present numbers cannot read** (`made && !(numbers.speed >
0) && ((made.kind !== "crawl") || !(numbers.crawl > 0))`), ABOVE `const lying = ...`, which the
self-test pins. The ruler's `barred` asks `lying.cannot[movesAs(facts.selection.kind)]`, as the
hook does (older, 0.48.0: a Prone mover's selected Sneak was shown as a Sneak and dropped as a
Crawl). `Field.cannotMoveHint` names the final Legs Wound as the other case. The self-test's
walk for a forced foot is any `Math.max(1, ...)` over a Crawl on one line, which
`rules/move-kinds.mjs` alone may hold. **Stated by the review and not changed**: Give Ground
still moves a creature at Speed 0 three feet at its owner's click, as it does a Grabbed or a
Supine one (a row in the decisions list); a free Step handed out by a result is announced as
"up to 0 ft". **Live-drive facts**: a real pointer drag needs the
mover's sheet CLOSED and a `pointerover` and a `pointermove` on the token before the
`pointerdown` (the manager's state must be 1), all dispatched on `canvas.app.view`; the ruler's
label is then `#token-ruler-<token id>` (class `token-ruler-labels`). The world's registry
already holds Slowed's `SPEED` line and the movement rows (his built `content/conditions.json`),
so no row was given in memory. **The release carries the code and the records**: no cell waits.
**The repository's built files were not rebuilt**: only the Grammar journal's source (three
pages) was brought across from a scratch build. **`build-report.xlsx` was rewritten by this
release's `--check` runs.** His workbooks in progress and the handbook were not converted, built,
staged or written.

**0.49.0 (Mike, 2026-12-04; rulings 561 to 573): `RESOLVE` on a Condition's row, and Slowed as its
row says.** Mike, deleting the Conditions sheet's System and Notes columns: "I also want to get rid
of the SYSTEM column, since we have [RESOLVE] grammar for this now. And I don't need the Notes
column so will delete that.", then "Yes, plan it" (`dazzling-floating-simon.md`; his decisions by
question: which rows take the block "Also the partly coded"; whether it may rename a Condition "No,
a marker only"; and of Slowed, his own words: "Slowed should do what is in the spreadsheet: Your
Speed has a -N condition penalty, reducing it by N feet. Reduce the penalty by 1 each round."). **No
kind and no hook point is new (thirty-three kinds stand). `RESOLVE` has a THIRD FAMILY of words,
sixteen Conditions; `SPEED` is a tag a Condition's row reads; the sheet's System column is
retired.** **THE WORDS** (`module/rules/native.mjs`): `CONDITION_FAMILY`, sixteen entries made by
`condition(word, name, does, options)`, each with `does` (ONE plain line of what the system's code
does, with no full stop: it is printed inside a sentence), `alone` (the ten only the system puts on
and takes off: bound, controlled, controlling, critically-hit, dead, dying, exposed, preparing,
spent, wounded; the self-test holds them level with the registry's `system: true`) and `zones`
(critically-hit and exposed: one row, four statuses); the six without `alone` are the PARTLY CODED
(ruling 564: the code gives the Condition an effect on its holder, or runs its value, that no line
of its row says: blinded, concealed, hidden, undetected, fatigued, unconscious; NOT Prone,
Off-Guard, Grabbed or Wrong-Footed, which the code only puts on). `ITEM_FAMILIES` is the two
families an Item may declare and `itemWords()` their words. **AN ITEM IS NEVER A CONDITION:
everything that walks the word list for an Item is held to those two families** (`nativeWordOf`, for
a stored block and for the name; `nearestNativeWord( written, prefer, { only })`;
`assets/lib/native_census.mjs`), or a Maneuver named "Hidden" would be run as a Condition and the
census would call all sixteen unused on every build. **A new reader of the word list for an Item
filters by `ITEM_FAMILIES`.** `conditionWordOf(name)` is THE ONE READING of "which word is this
Condition's": a row's name with its table suffix (`Bound [X]`, `Fatigued N`), an alias (`Blind`),
any casing, or a status's own id (a Zone's as its family's: `exposedHead`), matched WHOLE ("Hidden
Blade" is no word). **THE KIND** (`module/rules/kinds/resolve.mjs`): on `itemType: "condition"` the
block must name THAT ROW'S OWN CONDITION (`conditionWordOf(context.itemName)`), is a MARKER (ruling
562: it runs nothing, stops nothing and renames nothing) and is NEVER REQUIRED (ruling 565: a row
without it is run exactly as before, and a missing one is no finding); **every refusal on a
Condition's row ends with the one thing that reads on that row**, `On this row the block is
\`[RESOLVE <word>]\`` or `The system's own code runs nothing for <Name> that its row does not say,
so this row takes no RESOLVE block`; a Condition's word on a Maneuver's or a Talent's row is told
where it belongs, with the word of that row's own family it is a slip for when there is one
(`hidden` on Hide's row). As read: `Spent is the system's own: <does>` for an `alone` word, `beside
the row's lines, the system's own code: <does>` for the others. **A message never says "write" of a
block that does not read where it stands**: `offerBlock(lead, cell, verb)` in
`module/rules/grammar.mjs` parses the mended block on this carrier first, for `[EFFECT RESOLVE: x]`,
for `[RESOLVE: x]` (a slip of its own in `module/rules/features.mjs`, handed on as `error.block`)
and for a bare `resolve: x`; the grammar lets this one block through on a Condition's row and still
refuses every other block there. **THE BLOCK IS LIFTED OUT WHERE THE ROW IS REGISTERED**:
`registerConditions` (`module/config/conditions.mjs`) takes a `kind: "resolve"` rule that READ out
of the row's `rules` and sets `declared` on the record (on all four statuses of a family's row), so
NOTHING THAT READS A CONDITION'S LINES EVER MEETS IT (`conditionHasRules`, the carriers, the Effects
tab's list); an unread block stays among the lines as the error entry it is and declares nothing;
`conditionDeclared(id)` and `conditionIsSystems(id)` are in the barrel. **A reader of a Condition's
`rules` that does NOT go through the registry (a built record of `assets/conditions.json`) must pass
a `resolve` rule over.** **THE BUILD** (`assets/lib/conditions_build.mjs`): a family's row (Exposed,
Critically Hit) takes its one block, `N/A` or nothing, and anything else stops every build (ruling
569); two blocks on a row stop the build; the lines are counted without the block; `system` on a
built record is the registry's word (TRUE FOR A FAMILY'S ROW, whose pseudo-id is no registry key)
and never a column; NO KEY IS ADDED TO A BUILT RECORD (the block rides in its `rules`), so the
committed sheet builds the same `assets/conditions.json`; the drop warning is keyed on the word's
`alone` ("the system alone puts <Name> on and takes it off, and its value is told to drop ..."); and
ONE CENSUS LINE, `conditions: <n> of <m> Conditions the system runs say so with a RESOLVE block
(without one, and run just the same: ...)`, printed by `assets/parse_rules.mjs`, which is a count
and NO FINDING (it carries the words "RESOLVE block", which `is_finding` in `assets/build_report.py`
takes for a finding, so `RULES` has a skip row for it, above the older RESOLVE rows). **THE SYSTEM
COLUMN IS RETIRED** (ruling 568): `assets/xlsx_to_trees.py` stages nothing from it and warns once of
a leftover one; the registry's throw "is marked System, and the system knows no Condition of that
name" is gone; Notes stays optional and carried; the scaffolder (`assets/make_conditions_xlsx.py`)
has no System column and seeds the blocks. **`SPEED` ON A CONDITION'S ROW IS THE CREATURE'S SPEED
ITSELF** (rulings 563, 566, 567): `speed` is in `CONDITION_ROW_TAGS` (`module/rules/syntax.mjs`) and
`CONDITION_DROP_TAGS` (`module/rules/effects.mjs`), so a whole number reads on any Condition's row
(a bonus too), `-N` on a row whose Takes is N, and `UNTIL: each round -1` beside it; **the tag's
branch in `module/rules/kinds/bonus.mjs` stores it under A SCOPE OF ITS OWN, `SCOPES["speed-itself"]
= { name: "Speed", kinds: ["speed"] }` (`SPEED_ITSELF`), when `context.itemType` is a Condition's
row, and under the scope `speed` (kind `move`, feet on a Move) everywhere else**, so a Talent's line
keeps the meaning it was read with and the two never answer for each other; any `IF`, `IFT`, `FOR`
or `LIMIT` there is refused in one sentence ("SPEED on a Condition's row takes no IF, IFT, FOR or
LIMIT: a creature's Speed is worked out with no roll and no attack in hand"); the slug joins
`SCOPE_WORDS` of `give` and `substitute`. **ONE READER**: `_conditionSpeed()` on the shared actor
model (`module/data/actor.mjs`) asks `SW.resolveModifiers(conditionModifiers( this.parent, { kind:
"speed", slug: "", item: null }))` INSIDE `_prepareMovement(base, loadStrain)`, adds the total to
the typed Speed BEFORE the Legs' Wounds (`SW.speedAfterLegs`), never below 0, never throws, and
keeps `speedBase`, `speedShift` and `speedModifiers` for the sheets; both callers follow (the
character through `data/character/offense.mjs`, the adversary's model), and with them every number
worked out from the Speed (Step, Rush, Leap, Crawl, `movementNumbers`, the ruler, the cap, the
party's Travel Speed). **AN ADVERSARY'S STORED `system.speed` IS NEVER ASSIGNED**: its sheet keeps
the typed number in the field and shows "4 in effect" beside it (`speedInEffect` in
`module/apps/npc-sheet.mjs`, `npc-header.hbs`), as for its Defenses; a character's Overview
underlines the Speed (`movement.speedMoved`, `speedTip`, `.sw-move-moved` in `styles/character.css`,
`Field.speedMovedHint`). **A new reader of "what moves this creature's Speed" asks that context, and
NO ROLL MAY USE THE KIND `speed`.** **SLOWED DOES ONLY WHAT ITS ROW SAYS** (ruling 570):
`resetActions` (`module/documents/actor/actions.mjs`) no longer reads `conditionValue("slowed")`,
with NO FALLBACK, so a sheet whose Slowed row carries no line that reads leaves Slowed doing
nothing; its value drops by the 0.39.0 clock (`fadeOf` reads the `UNTIL` off the SPEED line). **AT
SPEED 0 A CREATURE STILL CRAWLS A FOOT FOR EACH ACTION** (`per = Math.max(1, crawl)` in
`classifyMove`, older than this release; found by the live drive against what the plan had told
Mike, "it cannot move", and left: the records say what happens, and it is his to overrule;
**HE OVERRULED IT ON 2026-12-05, RULING 572, "Speed 0 means no movement at all", WHICH 0.49.0
DOES NOT BUILD AND 0.49.1 DOES: the paragraph above**). **ON
SCREEN**: `conditionSystemLine(id)` in `module/helpers/effects.mjs` ("The system's own code:
<does>.", `Conditions.systemRuns`) ends the tooltip of a Condition the system runs on the Effects
tab (`conditionInfo`) and on the token's hover card (`module/canvas/glance.mjs`), from the word's
`does` and whether or not the row carries the block. **The build's report and the red-cell tool**:
each new or changed message has its `RULES` row (the Condition-row RESOLVE rows and the census skip
ABOVE the 0.40.0 RESOLVE rows; the SPEED row above the general "a Condition's row takes" row) and
its hint in `assets/highlight_automation.py`. **The grammar document's gate** (`build_all.mjs`)
holds each of the sixteen words to a table row of the `resolve` section, written as a cell writes
it. **What the reviews of 0.49.0 added (two readers, one for the grammar and the build, one for the
runtime; no high finding, two medium, ten low; all mended but what is stated), and a later change
must keep**: **the line a refusal offers must pass EVERYTHING the row would refuse about it**: the
SPEED refusal on a Condition's row says the `-N` message first when the row takes no N (`takesN`,
`noValue` in `kinds/bonus.mjs`), since `SPEED: -N condition` alone is refused there too; **RESOLVE
with nothing after it, in any wrong shape (`[RESOLVE:]`, `[EFFECT RESOLVE]`, a bare `resolve`), is
asked of its carrier as the EMPTY block** (`offerBlock(lead, "[RESOLVE]")` in `grammar.mjs`;
`error.block` is always set for the stray colon in `features.mjs`), so the kind's own refusal says
which words read there; the kind's example on a Talent's row is `[RESOLVE parry]` (`example` in
`kinds/resolve.mjs`); **a tag a Condition's row reads that is a feature keyword too (`SPEED`,
`CHECK`), written as a block with a bonus after it, is offered the EFFECT form, read on the row
first** (`CONDITION_ROW_TAGS.includes(word) && Object.hasOwn(EFFECT_TAGS, word) &&
isBonusShape(block.data)` in the grammar's Condition-row refusal; `[SPEED: -N condition]` through
the stray-colon test of `features.mjs`, on any row; `[SPEED 6]` and `[SPEED: 6]` are told what they
were); **`N/A` on a line beside a Condition's own block is no clash** (`marker` in
`parseAutomation`: the warning wants a rule that is not a Condition row's `resolve`);
`assets/build_foundry.mjs` counts a Condition's lines without its `resolve` marker; **in `RULES` and
the red-cell hints no advice names an example word for RESOLVE** (the block the message shows is the
one to write), the "that is ..., which still does not read" forms are guarded so the row for THAT
reason is reached, and the messages for an effect tag written as a block of its own have a row
(keyed on `: write ` directly after the lead); `SCOPES.speed.said` is "the feet of a Move" (As read
tells a Talent's `SPEED` line from a Condition's; the stored `name` is unchanged); the Overview's
Crawl row is `Math.max(1, ...)` and is shown when the Speed is 0 (`apps/actor-sheet.mjs`); the
adversary sheet's `speedInEffect` shows `moveSpeed` (what the Legs leave of the slowed Speed) with
`Field.speedLegsHint` after the Conditions' hint, so an adversary with a Legs Wound alone now shows
"3 in effect" too. `conditionWordOf` reads a name with its spaces and marks out, as the registry
reads every name ("Dy-ing" is Dying; the self-test says so and shows it). **Stated and not
changed**: until his sheet is built and synced Slowed does nothing; outside an encounter Slowed
never fades and goes on lowering the Speed, and the party's Travel Speed, until it is taken off by
hand; `[RESOLVE dying] N/A` typed on ONE line is told the older feature-line message. **Live-drive
facts**: a round ends only when every fighter has Passed (`combat.combatant.actor.pass()` for each;
`nextTurn()` past the last fighter does not end it); the join form takes the user name typed into
its text box; after a reload the GM's "Sync content" window is closed with the app's own `close()`
(never Yes). **The release carries the code and the records**: his Conditions sheet as saved at
22:31 on 2026-12-04 (read, never written) already carries the sixteen blocks and Slowed's line and
has no System and no Notes column; it is NOT BUILT, and two lines of it are his own notes (`ALTER
strike - weapon w/ close trait?`, Grabbed line 3 and Grabbing line 1), which the Conditions build
and the content loop skip and list and a release stops on. **The repository's built files were not
rebuilt**: only the Grammar journal's source was brought across from a scratch build.
`build-report.xlsx` was rewritten by this release's `--check` runs, and his report of 21:12 is kept
beside it as `build-report.20261204-2112.xlsx`. His workbooks in progress, the Conditions sheet and
the handbook among them, were not converted, built, staged or written. **Ruling 571 (Mike,
2026-12-05): EVERY CONDITION SHIPS, and the Conditions sheet has no `Enabled?` column** ("let's
assume all conditions are enabled then, and i will delete that column"): a Condition cannot be
left out of Foundry the way a Talent can, since most rows are Conditions the system's own code
uses. A `Listed?` column is still read. No code moved. **The same day, AT HIS WORD ("can you edit
the conditions.xlsx sheet?"), Claude added the `X counts as` column to `data/conditions.xlsx`**,
with `Wrong-Footed` on Hidden and Undetected: through Excel itself (COM, with the workbook closed
and no Excel running), the file as he saved it kept in `backup/pre-0.49.0/`, and every other cell
compared and unchanged. That is how his workbook is written, and only when he asks. **Rulings
572 and 573 (Mike, 2026-12-05, at the commit)**: "Speed 0 means no movement at all" (572; not
built in 0.49.0, where a creature at Speed 0 still Crawls a foot for each action; built as
0.49.1) and "Slowed
outside an encounter can be removed by hand" (573; it does not fade there, as built). **The
Conditions sheet went into the 0.49.0 commit at his word ("conditions.xlsx can go in"), with the
files built from it**: `assets/conditions.json`, the roster's `conditions` block, the web app, `content/conditions.json` and the Rules Reference journal's Conditions and Exposed pages.
**HOW A BUILT WORKBOOK IS COMMITTED WHILE THE WORKING TREE'S BUILT FILES ARE HIS CONTENT RUNS'**
(they then hold workbooks in progress, and a mixed file such as `roster.json` cannot be staged
whole): `git worktree add --detach <scratch> HEAD`; copy the release's own files in (and the
workbook); junction `node_modules`; run `build_all.mjs --conditions` there with
`STARWROUGHT_PYTHON` set; `git add -A` there but for `build-report.xlsx`, `build/` and
`automation-cells-report.md` (a bare `git status` there lists every file the build rewrote with
other line endings, 548 of them: only what `git diff --cached` shows after the add really
changed, 61); run the self-test, `check_style.py`, the smoke test and `build_all.mjs --check`
there (all clean on the committed tree: no Dwarf Lore dash and no handbook drift, which are his
working tree's); commit there; in the main checkout, with nothing staged, `git reset --mixed
<commit>` moves `main` and the index and leaves every working file as it is; tag; **take the
`node_modules` junction out of the scratch checkout BEFORE `git worktree remove`**, or the
removal follows it into the real folder.

**0.48.0 (Mike, 2026-12-04; rulings 533 to 560): awareness: who perceives whom.** Mike: "can/should
we automate Seek? Ideally, I would like to automate teh awareness table so there is correct
representation ... Ideally it would be on an Actor by Actor basis --- that is, even allies should
not automatically be able to see hidden allies", then "No need to stage it... Let's do it ALL, and
with automation where possible" (`dazzling-floating-simon.md`; his decisions by question:
attacking while Hidden or Undetected "Revealed unless covered"; attacked by a creature Hidden or
Undetected to you "A basic Defense only"; moving without Sneak "Detected, like a failed Sneak";
the results of Hide and Sneak "The GM only"; the cells "RESOLVE words"; cover from walls "Graded
by how much is blocked"; an adversary's Hide or Seek "The players roll"; Hidden to a player's
character "A marker where it was last seen"). **No kind and no hook point is new (thirty-three
kinds stand). Four `RESOLVE` words are (`seek`, `hide`, `sneak`, `point out`), one condition
(`IFT: X`), two `VISIBLE` words (`concealment`, `cover`) and one column of the Conditions sheet
(`X counts as`).** **AWARENESS IS HELD FOR ONE PAIR OF CREATURES, AND ONLY KNOWLEDGE IS STORED**:
`flags.starwrought.awareness.to.<observer token id> = { state, at }` on the SUBJECT's token
(states `observed`, `concealed`, `hidden`, `undetected`; `at` the place last known); with no
record the BASELINE stands, the worst of the Hidden, Undetected and Concealed statuses on the
subject's own actor, which mean "to everyone" (ruling 543); the ENVIRONMENT (the light, a
Concealment Region on the line, a Blinded observer) is worked out when asked and NEVER stored
(stored, it would go stale whenever the GM changed scene), and the state is the worse of the two
(ruling 544). **The arithmetic is one pure module, `module/combat/awareness-rules.mjs`** (it
imports the degree table alone; the self-test drives it): the states and their order, records,
`effectiveState`, `environmentCap`, `lightLevel`, `lightCap`, `senseKeyOf`, `wallGrade` (exact
thirds), `staysUnseen`, `viewOf`, `shownAs`, `seekSteps`, `hideOutcome`, `sneakOutcome`,
`moveOutcome`, `pointedOut`, `avoidOutcome`, `stillUnseen`, `degreesAgainst`, `areFoes`,
`readWrongFooted`, `wrongFootedOver`, `AWARENESS_CONDITIONS`, `SEEK_RANGE`. **READS are
`module/helpers/awareness.mjs`** (it imports the pure rules and the config barrel alone):
`knownBetween`, `stateBetween`, `capBetween`, `recordBetween`, `baselineFor`, `othersOf`,
`isCreatureToken`, `awarenessOf`, `clientView`, `unobservedBy`, `wrongFootedBetween`,
`creatureInSquare`; the map's reader is handed in (`setEnvironmentReader`) and answers null on a
client that is not showing the scene. **ONE WRITER, the active GM's client,
`module/documents/awareness.mjs`**: `applyAwareness(scene, ops, { key })` -> `{ changes: [{
subject, observer, from, to, at, was }], repeated }`, `requestAwareness`, `clearSceneAwareness`,
`setWrongFooted`, `addAwarenessHandler`, `isAwarenessWriter`, `hasAwarenessWriter`; the ops are
`set`, `step`, `atLeast`, `hide`, `reveal`, `clear`, `restore`, in one queue for each scene, each
request with a KEY so a repeat is not applied twice; the `awareness:` socket route is in
`starwrought.mjs` before the fallthrough to the attack coordinator. **A new thing that changes
who perceives whom asks `requestAwareness` with a key, and never writes the flag itself.**
`game.starwrought.awareness` has `set(scene, ops, { key })` and `clearScene(scene)`. **EACH
CLIENT DRAWS ITS OWN SCREEN (`module/canvas/awareness.mjs`)** from the best view among its
user's own creatures (ruling 560): a Token class (it extends whatever `CONFIG.Token.objectClass`
holds, installed last at init) whose `isVisible` is core's answer with a veto for Hidden and
Undetected, never for a preview, a controlled token, the GM or the token's own owner, and whose
status icons carry the badge; the last-seen marker layer; the `chatBubbleHTML` hook; targets
released. **Everything that asks `token.visible` (the placeable) follows; a new drawing of the
system's tests that, never `doc.hidden` alone.** The tracker's rows are `SwCombatant#visible`
(`module/documents/combat.mjs`), the drag ruler asks the same view, and the attack flow's cards
and the Combat window mask the name of a creature Undetected to the viewer ("an unseen
creature"; `module/documents/cards/unseen.mjs`, ruling 553). **IT IS DRAWN, NOT SECURED.** The
GM's window is `module/apps/awareness.mjs` (`templates/apps/awareness.hbs`), opened from the
Token HUD's button. **THE CONDITIONS ARE READ AT THE ROLL, FOR ITS TWO CREATURES, NEVER WHEN A
SHEET IS PREPARED**: `awarenessPairFor(actor, other)` (`module/rules/scene.mjs`) answers `{ self,
other, wrongFooted }` (`self`: how the other party perceives the roller); the engine
(`setPairReader`, `pairAwareness`, `pairCarriers` in `module/rules/engine.mjs`) adds carriers
for the pair to the `modifiers` hook point alone, through `conditionCarrier`: the roller's own
state to the other party (the row's lines that wait on `IFT: X`), whatever the row of the OTHER
party's state says under `X counts as` (Hidden and Undetected: Wrong-Footed, so Off-Guard
against that creature), and Wrong-Footed itself while a critical failure's entry stands; a
Condition the roller already holds keeps its own carrier and the pair adds only its `x` lines,
so nothing counts twice. **`IFT: X`** is `ops.x`, stored `x: true` by `bonus` (its `parse`
returns a fixed list of fields), read on a Condition's row whose Takes is X by CHECK, SKILL,
ATK and DEF lines; the other party must be one of the creatures the Condition is held against,
else one of those who applied it, and for the three awareness states only the pair's carrier
answers. **`EFFECT(hidden)`, `EFFECT(concealed)`, `EFFECT(undetected)`** are asked of the pair
where one is known (`effectHolds(rule, lists, pair)` in `module/rules/operators.mjs`: `IF:` is
`pair.self`, `IFT:` is `pair.other`, the state named exactly), take no `mine`, and fall back to
the status with no pair; `needsMoment` is true for `x` and for an awareness state. `canSeeToken`
asks the pair, so `SEEN`, who is near and the Maneuvers tab follow. **`VISIBLE`**
(`module/rules/visible.mjs`) reads `concealment` and `cover` (from `situationOf`, which asks
`hidingFacts` with `sheet: true`), and the words `hidden`, `undetected` and `concealed`, bare or
after `with`, ALWAYS answer "cannot tell", so the tab never says a Hide worked (ruling 538). **`X counts as`**: `assets/xlsx_to_trees.py`
stages it, `assets/lib/conditions_build.mjs` checks it (errors: a filled cell on a row whose
Takes is not X, a name that is no Condition, the row's own name; warnings: a row it is not read
on, a mirror family's row) and `module/config/conditions.mjs` keeps `xCountsAs` (ids) on the
record. **THE ENVIRONMENT IS `module/canvas/perception.mjs`, AND IS READ ONLY ON A CLIENT THAT
SHOWS THE SCENE** (`viewing(scene)`; `lightRead` also wants Token Vision and the world setting
`awarenessLight`): `lightAt` and `lightOn` (Foundry's own sources, at the middle of the body;
inside a darkness source `magical`), `sensesOf` (the Talents' `[SENSES ...]` blocks, the
Ancestry's Senses text, an adversary's Senses field: `low-light`, `darkvision`),
`concealedByRegion` (up to twenty-four points of the line between the two middles),
`wallCoverBetween` (nine points of the subject's footprint asked from the middle of the
observer's: 1 or 2 blocked Lesser, 3 to 5 Cover, 6 to 8 Greater, 9 Total, `sight` false), and
THE ONE COVER FINDER, moved out of the attack coordinator and shared with hiding
(`coverSourcesBetween`, `coverGradeBetween(observer, subject, { shield })`, `givesCover`,
`hidingFacts`, `perceivedAt(subject, at, { hidden })`, `placedAt(doc, at)`); what one pass may
reuse is forgotten on a timer of no length and on `starwrought.perceptionChanged`. The Region
behavior is `module/data/region-behaviors/concealment.mjs`, type `concealment` in `system.json`
(**Foundry must be restarted for it**). **THE ATTACK FLOW**: each target carries `unaware` and
`guessed` (`AttackWorkflow.create`, `projectFor`, `TARGET_KEYS`); `unaware` is read once, as the
attack is declared (the attacker is Hidden or Undetected TO THAT DEFENDER by `stateBetween`);
`AttackWorkflow.profileFor(maneuver, target)` answers a basic Defense alone for it and
`#commitDefense` refuses anything else with the reason `unaware`; **what an attack reveals is
written ONCE, when it has resolved** (`#settleAwareness`, key `attack:<workflow id>`: at least
Hidden with the attacker's place for each defender that did not KNOW where it was, then
`reveal` unless `staysUnseen`, a shield of its own left out), so a cancelled or replaced
declaration reveals nothing; `declaredTargets` (`module/documents/actor/attack.mjs`) drops what
a player's attacker cannot see and tells the GM of an adversary's; **Strike at a square** is a
canvas pick (`module/canvas/pick.mjs`) handed to `declare({ square })` and resolved on the
coordinator (`#squareTarget`: a creature the attacker knows of, never one Undetected to it;
`{ missed: true }` for an empty square, which the attacker's client pays for and says). **ONE
ROLL, MANY CREATURES**: `RESOLVERS` (`module/documents/maneuvers.mjs`) has `seek`, `hide`,
`point-out` and `sneak`, each with `awareness` (and `check`), and with NEITHER `run` NOR
`elsewhere`: **they are PLAIN ROWS to the payment, the raise, the count and the roll**
(`nativeOf` answers `awareness`; `manyPlan` in `module/rules/check.mjs` is their check, never a
Defense of one target), so Heedless raises Seek and Lost in the Dark may perform Hide. The
roll's card is flagged (`flags.starwrought.awareness = { word, tokenUuid, ... }`) and
**`module/documents/awareness-settle.mjs`, on the writer's client, settles it** (`settleAwarenessRoll`,
`concernedBy`, `thresholdOf`, `settlePointOut`, `settleRequestedRoll`, `settleMove`,
`settleEncounterStart`; `once(key, ...)` and `settledCard(key)`: THE RECORD CARD IS WHAT SAYS A
ROLL WAS SETTLED), posting one GM-only result card with no roll in it
(`module/documents/cards/awareness.mjs`, `postAwarenessCard`) and, for a Seek, the seeker's own
(`audience: "seeker"`). The roll window offers no Threshold box for a Hide, a Sneak or a
requested roll (`readByGm` in `module/dice/check/dialog.mjs`); a character's own Seek keeps it.
**An adversary's Seek, Hide and Sneak throw no die**: a request card
(`module/documents/cards/awareness-request.mjs`) has a Roll button for each player-run creature
concerned, read inverted (`degreesAgainst(..., { inverted })`). A critical failure's
Wrong-Footed is `flags.starwrought.awareness.wf.<observer token id> = { combat, opened, from }`
on the subject's token, ended by `sweepWrongFooted` in the clock's sweep (`addClockSweep` in
`module/rules/effects-state.mjs`), and not tracked outside an encounter (ruling 557). A die
thrown again replaces the first (`takeBack`). **SNEAK IS A SELECTED MOVEMENT THAT IS PAID AND
ROLLED AS IT IS SELECTED (ruling 551)**: in an encounter its use asks the version (the cost
picker: Quick Sneak ❶, Creep ❷), pays, counts and rolls Stealth, and the roll writes the
selection record `flags.starwrought.movementChoice` with `kind: "sneak"`, `version`, `paid:
true` and `card` (the check card's id); `CHOSEN_KINDS` has four; the drag is prepaid (charge
0), within half Speed, by any route, read wherever it is made in that Opportunity
(`paidChoice`), and **IS NO SECOND USE OF THE ROW** (`useRow` returns early for it; the row's
own APPLY lines land with its roll; `MOVEMENT_ROWS` stays six); a second use before the drag
abandons it with the actions spent; a drag over the limit is refused with the selection kept
(`Actions.paidRefused`); **a Sneak is a Move to whatever forbids movement** (`MOVES_AS`,
`movesAs`) and to Intercept. After a charged drag the mover's client sends `awareness:moved`
(`tellOfMove` -> `requestMoveSettle`) when the mover has a record, a status or a wf entry, or
the move was a Sneak, and `settleMove` judges ONCE, WHERE THE MOVE ENDS (`perceivedAt`,
`moveOutcome` with `why` of `seen`, `kept`, `bare`, `open`, `failed`, `unsneaked`, `far`). No
Intercept is offered to a foe to which the mover is Hidden or Undetected
(`stateBetween(placedAt(token, end), foe)` in `offerIntercepts`). **ENCOUNTER START AND END**:
`beginEncounter` (`module/helpers/party.mjs`) hands a member on Avoid Notice or Search with a
remembered road roll to the writer (`requestEncounterStart` -> `awareness:begin` ->
`settleEncounterStart`, settled once for a roll; `avoidOutcome`; Search is a free Seek), and at
the encounter's end `sweepStillHidden` posts one GM-only card for each scene
(`module/documents/cards/awareness-end.mjs`: `postEncounterEnd`, `unseenOn`, `stillUnseen`,
`drawEncounterEnd`, `revealAllFromCard`, action `awarenessRevealAll`: the Hidden and Undetected
statuses off, then `reveal` for every unseen pair and every recorded Concealed pair; a
Concealed status, the light and the fog untouched). **With no GM connected nothing is settled**
(ruling 552): the four Maneuvers say so and spend nothing. **The build**: each new message has
its `RULES` row (above the 0.47.0 cover rows; the Conditions build's own filed "Data", never
"Automation cell") and its red-cell hint; the grammar document's gate holds the four words and
the condition. **Twelve stylesheets since this release** (`styles/awareness.css`: the HUD's
button and the window; the awareness chat cards are `chat.css`'s), so FOURTEEN version stamps.
**Live-drive facts**: a region behavior's type is `concealment`; the cost picker is
`.sw-cost-picker` with `button[data-action='cost1'|'cost2'|'close']`; a request card's button is
`[data-message-id="<id>"] button[data-sw-action="awarenessRoll"]`; a pinned die is
`CONFIG.Dice.randomUniform = () => 0.25` for a natural 15; `token.move([wp1, wp2], { animate:
false })` is a bent drag and `token.update({ x, y }, { animate: false, swNoCost: true })` a free
reposition; a temporary party is `Actor.create({ name, type: "party" })`, then `addMember`,
`setActivity`, a road roll by `actor.rollCheck(slug, { dialog: false })` and
`beginEncounter(party, { keep: [] })`; the three awareness rows are given to the registry IN
MEMORY (fetch `/systems/starwrought/content/conditions.json`, replace the rows with `rules` from
`parseAutomation(cell, { itemType: "condition", itemName, takes, resolve })` and `xCountsAs`,
then `SW.registerConditions(rows)` and `applyConditions()`; gone on reload). **What the reviews
of 0.48.0 added (two readers, one for each half; the runtime: one high, two medium, thirteen
lower; the grammar, the engine and the build: one high and latent, one medium, seven lower; all
mended but what is stated), and a later change must keep**: **THE MANEUVERS TAB NEVER ASKS WHO
CAN LOCATE THE CHARACTER** (that is what a Hide changes, so the tab told a player whether a Hide
had worked): `hidingFacts(subject, { sheet })` in `module/canvas/perception.mjs` asks `canLocate`
for the GM's settling and `knowsOf(stateBetween(observer, subject))` for a sheet, and
`situationOf` passes `{ sheet: true }`; **a new reader for a player's own screen passes `sheet:
true`.** **FOUNDRY FIRES `lightingRefresh` ON EVERY ANIMATION FRAME of a moving token with
sight**, so `lightMoved()` (perception.mjs) forgets what was remembered and calls
`starwrought.perceptionChanged` only once the light has been still for 120 ms (500 ms at the
longest), **and nothing else listens to `lightingRefresh`**; `changed({ force })` in
`module/canvas/awareness.mjs` draws only when `pictureOf()` differs from the picture last drawn
(forced at `canvasReady`), and `lookWhenArrived()` looks again when the moving tokens'
`movementAnimationPromise` settles (the GM's window: `#whenArrived`). **A NAME IS MASKED ONLY ON
A CARD THAT IS ABOUT THE CREATURE**: `aboutCard(unseen, flags)` in `cards/unseen.mjs` keeps the
unseen creatures whose token uuid, own actor uuid or base actor uuid the card's flags name, **a
world actor's `Actor.<id>` matched as a whole quoted JSON value** (an unlinked token's actor uuid
ends in its base actor's, found by the second live pass); `redrawMaskedCards` draws again every
masked-kind card the log has drawn. **A LINE THAT TELLS ON A HIDE GOES TO THE GM ALONE**:
`sayLine(sink, actor, text, { gm: true })` (`effects-state.mjs`), read first by `audienceOf` in
`cards/timed.mjs` (the Wrong-Footed sweep's lines). **THE WRITER POSTS THE CARD FOR A SECOND
GM**: `requestAwareness(scene, ops, { key, say })` sends `say: { title, notes, actorUuid, from }`
with `awareness:apply`, the writer's `sayApplied` posts it, and `#settleAwareness` returns on
`result.sent`. In `awareness-settle.mjs`: Seek's `step` op carries `at` (a creature found is
marked where it stands); `sneakOf` takes ANY mover that is no character as cardless (the players
roll); in `settleMove` an adversary's Sneak that does not `staysUnseen` from an observer is
judged at once through `moveOutcome`, and only the rest are asked; `sneakThrownLate` tells the GM
that a Sneak's die thrown again after its move changes nothing; a reroll of an ignored second
roll for one request is passed over (`rethrown`); an Avoid Notice that was not judged is not
keyed. `SwItem##askPointOut` settles a Point Out on the check road too, unless the roll is known
to have failed. **A PAID SELECTION GOES BEFORE A MANEUVER'S MOVE** (`maneuverMoveOf` in
`documents/movement.mjs` answers null while `paidChoice(token)`; this narrows ruling 465). In
`documents/actor/attack.mjs` and `cast.mjs` a finished preparation that names only unseen
targets goes on at nobody (`if (named.length && !aimed.length && !prepared) return null`), and a
Strike asks its square BEFORE `mayActNow` (`squareAsked`, `squarePick`). **AN ATTACK LINE THAT
ASKS AN AWARENESS STATE IS READ AT THE PAIRING** (`asksAwareness(rule)` in `operators.mjs`: the
`bonus` hook lets it through `pairingOnly`, and passes it over when `context.flowDie`, which a
Strike's and a Cast's blind die set through `cfg.flowDie`); **a new roll made before its other
party is known sets `flowDie`.** `otherActorUuid(other)` (`engine.mjs`) finds an other party
known by its token alone, and a hook is handed `context.otherUuid`. Where the defender rolls,
`#resolvePairing` reads an adversary attacker's Condition lines for that one defender
(`conditionModifiers(attacker, { kind: "attack", other })`) in place of `attackShift`. `VISIBLE`'s
`near` case answers null for an awareness word after `with`, and `kinds/visible.mjs` warns
("VISIBLE cannot tell who is ... to whom"). `senseKeysOf` parts a list at a comma, a semicolon,
a newline, a slash, `&` and the word `and`. **The messages offer a line only where it reads**:
the `e.ops.x` block of `kinds/bonus.mjs` tests INIT and SPEED first and offers `IFT:
EFFECT(<name>)` only with no `FOR` that reaches others and no claim; `-N` beside `IFT: X` is told
which of the two this row takes; two awareness states for one side "could never hold together";
`IF: EFFECT(...)` of an awareness state beside `IF: CLAIM(...)` is refused on ATK;
`EFFECT(observed) is not read`; the `mine` refusal says to take `, mine` off. Each has its
`RULES` row and its hint, and the Conditions build warns of a `CANNOT`, `COST`, `IMMUNE`, `MUST`
or `COVER` line on the three rows ("acts only while ... is a status on the token", filed
"Data"). New lang key: `Awareness.sneakThrownLate`. **Found by the live drives and mended**: an
awareness row used from an unlinked token's BASE actor is handed whole to that token's own actor
(`SwItem##useManeuver`, after `#awarenessUse`; the base was charged and posted an overspend
card), and of a base actor's tokens the one whose Opportunity is running is the one meant; the
Combat window asks the view as it draws; the square pick's overlay stays above the tokens.
**Stated and not changed**: a forged socket message from a creature's own owner (a Point Out
with no use paid, an old unused Sneak card, the sender's `destination`); an attack whose stored
coordinator is a player while a GM has since joined reveals nothing; a Point Out row with a use
rule settles nothing; a finished preparation's REMEMBERED targets skip `seenTargets`; Reveal all
on a second GM's client lists nothing; "Bandit King" is still masked on a card about an unseen
"Bandit"; targeted Maneuvers (Trip, Grapple, Feint) neither drop an unseen target nor reveal
their user (an open decision); what an `APPLY ... IF: RESULT(...)` line does on a Seek, Hide or
Sneak row is not established. **The release
carries the code and the records**: the cells are printed in the 0.48.0 changelog entry and
`AUTOMATION_GRAMMAR.md` section 5 for Mike to type. **His sheets as saved on 2026-12-04** (read,
never written): the Conditions sheet has no `X counts as` column, Concealed's two `IFT: X`
lines and Hidden's two read, Hidden and Undetected still carry `[EFFECT APPLY: wrong-footed
[actor]]`, which does not; the five rows (Seek, Point Out, Hide, Sneak, Lost in the Dark) carry
no cell; Take Cover's cell is the 0.47.0 release's now, and there is still no Taking Cover row.
**The repository's built files were not rebuilt**: only the Grammar journal's source was
brought across from a scratch build. His workbooks in progress, the Conditions sheet and the
handbook among them, were not converted, built, staged or written.

**0.47.0 (Mike, 2026-12-04; rulings 516 to 532): cover: Take Cover in the grammar, and cover on
an attack.** Mike: "for Take Cover, can we automate through automation grammar walking through the
cover levels? something like: `[EFFECT APPLY: Taking Cover; UNTIL: movement or attack]` `[EFFECT
COVER: +1 grade]`", then "Yes, plan it" (`dazzling-floating-simon.md`; his decisions by question:
Greater and Taking Cover "Becomes Total"; "The GM, except in cases where it can be automated (for
example, it a token is between you and your target (taking height into account), they should
automatically have lesser cover"; with no cover "Nothing"; "Any movement, any attack"; "Yes,
default Zones"; "Blows and Blasts"; "One commit for both"). **One kind is new, `cover`, the
thirty-third, with NO HOOK, and no hook point is; `UNTIL` reads a third kind of window after
`APPLY`, one that ends at an EVENT.** **THE EVENT WINDOW**: `UNTIL: movement`, `attack` or
`movement or attack`, after `APPLY` alone (`readUntil(text, { edges, drops, events })`,
`UNTIL_EVENTS`, `eventsOf` in `module/rules/operators.mjs`; `GIVE` and an `ALTER` duration refuse
it by name), stored `until: { who: "event", n: 0, events: [...] }`; the applied window is `{ who:
"event", edge: null, combatant: null, n: 0, begun: 0, events }`. **FIVE PLACES BRANCH ON A
WINDOW'S `who` and a new kind of window needs each, or it silently becomes "until the encounter
ends"**: the shapes a slip is told, `untilWords`, `appliedWindow`, `sameApplication`
(`module/rules/applied.mjs`) and the words a timed line says (`module/rules/effects-state.mjs`).
A near miss (`move`, `step`, `crawl`, `leap`, `strike`, `and`, a comma) is told the event's own
word (`EVENT_WORDS`), and what it is told reads. **NO CLOCK COUNTS IT (`settle` keeps it until
the encounter ends); IT IS ENDED AT THE DOORS** by `endEventWindows(actor, event, { sink, quiet
})` in `effects-state.mjs`, which does nothing and says nothing with no such window, so a door may
call it twice: `chargeMovement` (`module/documents/movement.mjs`, beside `settleBindOnMove`, with
its exemptions: never a push, an undo, a GM's off-turn drag); `#endAttackWindows` in
`module/combat/attack-coordinator.mjs` once a declared attack's dice are in, on the attacker AND
on its body in the fight (the token's actor); a Strike's and a Cast's `beforeRoll` at no target,
under `!blind` (`documents/actor/attack.mjs`, `cast.mjs`); `LimitsMixin.#count`
(`documents/actor/limits.mjs`) for a row that carries the Attack trait (`carriesTrait`); and both
spots of the system's own Gain Control (`documents/actor/bind.mjs`). **A new door through which a
creature moves by its own will or attacks needs its call, where the act is final: never at a
blind die, a closed dialog, a Prepare or a cancelled attack.** What ended is said on the move's
card where there is one, else on a card of its own (`documents/cards/timed.mjs`, "No longer in
effect"; `Timed.whyMovement`, `whyAttack`). Outside an encounter a line with an event window puts
nothing on and says so (`Applied.noEncounterEvent`; ruling 525). **THE `cover` KIND**
(`module/rules/kinds/cover.mjs`; `cover` in `EFFECT_TAGS`, `CONDITION_ROW_TAGS` and
`EFFECT_KINDS`): `[EFFECT COVER: +1]`, read ON A CONDITION'S ROW ALONE, a whole number 1 to 3
(`COVER_STEP_MAX`; `+1 grade` reads too), no component; stored `{ kind: "cover", step }`. The
kind's file imports nothing that reaches the registry; **the reader is `coverStepOf(actor)` in
`module/rules/cover.mjs`** -> `{ step, by: [{ id, name, step }] }`, in the pattern of `costRaise`
(a Condition's largest line, Conditions added to the ceiling, one held only "against X" passed
over). **A Condition a row named "Taking Cover" makes has the id `takingcover`.** **Off a
Condition's row a COVER line's components are not judged** (`readComponent` in
`module/rules/effects.mjs` returns early), so the kind's refusal speaks and tells a Maneuver's
row the line that reads there. **Two rules for every tag, from the review**: a tag a Condition's
row alone reads (`COST`, `CANNOT`, `MUST`, `COVER`), typed with nothing after it on another row,
has a line of it that reads on that row asked first (`ROW_ONLY_SAMPLES`, `sampleOf` in
`module/rules/grammar.mjs`), so "write `[EFFECT COVER: ...]`" is never said where no such line
reads; and a tag that takes no component says so before a lost colon is offered
(`noComponentWords` in `effects.mjs`). **THE ARITHMETIC IS ONE PURE MODULE,
`module/combat/cover-rules.mjs`** (it imports `COVER` from `config/sizes.mjs` alone; the self-test
drives it): THE COVERED ZONES ARE THE TRUTH and the grade is their count (`COVER_ORDER` legs,
torso, arms, head; `LANDING_ORDER` arms, head, torso, legs); a pairing's RECORD keeps the BASE
(what the system found or the GM set) apart from the STEP a Condition adds, `{ base, auto, set,
sources, step, by }` (`coverRecord`), so a GM's Greater with Taking Cover is Total;
**`coverFor(cover, { threat, defense })` is THE ONE READING of what stands against an attack**
(`zones`, `grade`, `baseGrade`, `step` the grades really added, `by`, `applies`, `bonus`,
`covered`, `total`); `coverApplies` (a Blow for Evade and Guard and before the reveal, a Blast for
Evade alone, nothing else; `COVER_THREATS`); `gradeBonus` (+1, +2, +4, Total read with +4);
`coverOnCard` (what a result card keeps: `{ grade, zones, bonus, total, step, by }`, null where
cover did not count); `landingZone`, `landsOn`, `offeredZones`; `readCoverPayload`. **A creature
in the line** is `bodiesBetween(a, b, others, grid, { clip = 0.5 })` in `module/canvas/gap.mjs`
(a real length of the line between the two middles inside a third body's box, heights counted;
whoever SHARES A SPACE with either end, by footprint alone, is passed over) and
`tokensBetween` in `module/canvas/geometry.mjs`. **The attack record**: each defender carries
`target.cover` (`AttackWorkflow.create`, `projectFor`, `TARGET_KEYS` in `attack-card.mjs`;
`AttackWorkflow.coverOf(workflow, target, { defense })`); found as the attack is declared
(`#coverFound`, `#coverSources`, `#givesCover`: never a hidden, Hidden, Undetected, Unconscious,
Dying or Dead creature; a raised, held shield with `system.cover` gives Cover; the stronger
stands), the step read again at the reveal and as the pairing resolves (`#refreshCover`), and a
declaration that replaces an unanswered Blow keeps the base the GM had set for the same defender
(`keptCover`). **The GM's control** is `ACTIONS.setCover` (`{ phases: ["defending", "revealed",
"rolling"], gm: true }`) and `#setCover`: GM only whoever coordinates (`coverGm`), until that
defender's die is rolled (`coverLate`), the payload `{ targetId, zones: [...] }` or `{ targetId,
auto: true }`; it bumps no phase line, so no commitment and no die in flight is made stale. In
the Combat window it is `#coverRows` (`module/apps/combat-prompt.mjs`) over `coverControls`
(`module/helpers/cover.mjs`, which also has `coverWords`, `coverBonusFor`, `coverCardNote`).
**WHERE THE BONUS IS ADDED, ONCE**: the Threshold stored on the record is FREE OF COVER; where
the attacker rolls, `#resolvePairing` adds the bonus and `thresholdForCard` adds
`flags.cover.bonus` again when a withheld Threshold is read for a reroll; where the defender
rolls it is one pairing modifier `{ label, value, type: "situation", source: "cover" }`; the
Combat window's preview and per-Defense numbers add `coverBonusFor`. **A new reader of a
pairing's Threshold adds cover the same way.** **TOTAL COVER IS `flags.cover.total`, a field of
its own** through `SwCheck.resolveAgainst({ cover })`, the card's flags and `rerollCard`
(`module/dice/check.mjs`, `check/card.mjs`, `check/position.mjs`): no damage buttons, no Expose
of the defender, and NEVER carried as an immunity (a reroll asks immunity afresh). **The damage
card** (`module/dice/damage.mjs`, `heldToCover`): for a Hit the covered Zones leave the offer and
the landing Zone joins it, the card keeps `flags.covered`, its cover note is said only where the
cover moved the offer; **`applyCard` in `module/documents/cards/damage.mjs`, where both apply
paths end, holds a Hit to the rule**, for the card's own target alone, never a Critical Hit, a
Graze or healing; the GM's relay takes a Quick Strike's Zone as the card offered it behind
cover. **A name on its way into a tooltip is escaped** (`tipName` in `helpers/cover.mjs`:
Foundry sets `data-tooltip` text as HTML). **The build**: each new message has its `RULES` row
(above the 0.45.0 rows) and its red-cell hint; `assets/lib/conditions_build.mjs` warns of a
`COVER` line on a row that takes X and of two on one row; the self-test's hint check names each
hint's own key (a check that any piece of any hint satisfied could not fail). **What the review
of 0.47.0 found (two readers, no high finding; one medium, the rest low; all mended but what is
stated)** is in the changelog; stated and not changed: an Intercept's cover is found where the
mover's token stands on the coordinator's client during its glide (the GM's Auto reads again);
an unlinked adversary's Strike at NO target from its sidebar sheet asks the base actor;
`UNTIL: attacked` is told `attack`. **Live-drive facts**: after a Foundry restart the server
sits at `/setup` and the world is launched by a POST of `{ action: "launchWorld", world:
"starwrought-test" }` to `foundry.utils.getRoute("setup")`; an attack is driven with
`game.starwrought.attacks` (`live()`, `get(id)`, `request(action, { workflowId,
expectedRevision, payload })`, `rollFor(workflowId, targetId, { dialog: false })`), and **a
request with no `expectedRevision` after another request answers `stale`**; a Committed Strike
opens the Strike dialog (it Prepares), so a drive uses `quick` or `deliberate` with `dialog:
false`; a GM reposition that is not the creature's own movement is `token.update({ x, y }, {
animate: false, swNoCost: true })`; a Condition's row is given to the registry in memory by
fetching `/systems/starwrought/content/conditions.json`, appending a row whose `rules` are
`parseAutomation(cell, { itemType: "condition", itemName, takes, resolve })`'s, then
`SW.registerConditions(rows)` and `applyConditions()` (gone on reload); **a world Item whose
cell was parsed while such a row was registered keeps rules that name the Condition after the
reload: put the fixture back before leaving.** **The release carries the code and the
records**: the two cells are printed in the 0.47.0 changelog entry and `AUTOMATION_GRAMMAR.md`
section 5 for Mike to type. **His sheets as saved on 2026-12-04 hold neither** (no Taking Cover
row; Take Cover's cell is `[VISIBLE not effect Taking Cover]` and `[EFFECT APPLY: Taking
Cover]`, read, never written), **and his own content run of 10:15 that day built Gain Control's
finished cell** (0.46.0). **The repository's built files were not rebuilt**: only the Grammar
journal's source was brought across from a scratch build. His workbooks in progress, the
Conditions sheet and the handbook among them, were not converted, built, staged or written.

**0.46.0 (Mike, 2026-12-04; rulings 503 to 515): Gain Control from its cell: `APPLY` sets the
Bind.** Mike, with a draft of the cell: "how about Gain Control? Any opportunity to take that
out of RESOLVE and instead have something like this:", then "Yes, plan it"
(`dazzling-floating-simon.md`; his decisions by
question: an adversary's number "Melee number, attack if blank"; "I will just get rid of my REMOVE
bind lines"; the Off-Guard "A button, like every row"; and of Close, "I will just keep [RESOLVE
close] then"). **No kind, tag or hook point is new, and a stored rule keeps its shape.** **A BIND
LINE** is an `apply` rule with `op: "apply"` whose `effect.condition` is `bound`, `controlling`
or `controlled` (`BIND_CONDITIONS` in `module/rules/applied.mjs`): `[EFFECT APPLY: controlling;
IF: RESULT(success)]`. It sets the WHOLE Bind, both sides, through the code Gain Control has
always used; the status alone would be half a Bind. **Written from the user's side** (no `target`:
`APPLY: controlling, target` is told `controlled`), **it names its result** (`IF: RESULT(...)`
required; a line with none is "not read yet") and takes no `UNTIL`; `bound` is the neutral Bind
(`BIND_STATE`, `BIND_MEANS`, `BIND_AS_READ`); `APPLY: bind, neutral` is told `bound`; **`REMOVE`
of the three is refused in words of its own** (ruling 505; the other five system-run Conditions
are refused as before, and `SYSTEM_CONDITIONS` still lists all eight). The pure helpers:
`isBindLine`, `hasBindLine(rules)`, `bindTable(lines, { cost })` (result to the USER's state
afterwards: `{ critSuccess: "controlling", fail: "neutral", critFail: "controlled" }`),
`bindLineProblems(rules)` (two Bind lines for one result and one version; the build stops,
`assets/build_foundry.mjs`), `bindCardRecord(use, { userUuid, lines, cost, live })`, and
`bindLineOutcome(degree, { state, table })` in `module/combat/bind-rules.mjs`. **A BIND LINE IS
NEVER PUT ON AS A STATUS ALONE: the ONE filter is `standing()` in
`module/documents/cards/apply.mjs`**, which every general write of APPLY lines goes through; the
Bind is written by the Bind's own code alone. **THE NAME GIVES WAY TO THE CELL (ruling 508)**:
`cellRunWordOf(item, family)` in `module/rules/native.mjs` answers the word for a row that is
named for an entry carrying `cell: "bind"` (Gain Control ALONE; a key of `CELL_TESTS`), whose
rules that READ hold a `check` rule AND at least one Bind line, and which carries no `resolve`
rule and no unread line that begins `[RESOLVE`. **A CHECK ALONE DOES NOT GIVE WAY, WHICH IS
NARROWER THAN THE APPROVED PLAN** (the review; **Mike, 2026-12-04, shown both rules: "ok, keep
it narrow"**, so ruling 508 as narrowed is his): the row as his
own content run of 2026-12-03 built it carries his draft, a `[CHECK ...]` block that reads and
eight lines that do not, and under the plan's rule it would have rolled and changed no Bind as
soon as it was synced. `native.mjs` keeps its own `BIND_LINE_CONDITIONS` (it imports the name
rules alone), which the self-test holds level with `BIND_CONDITIONS`. `nativeOf` (`module/rules/cost.mjs`) answers null for such a
row, so every reader of "does the system run this row" follows (the use, `paidElsewhere`,
`costRoad`, the tab, the censuses, `countUse`); `findNative` and `nativeWordOf` still find it by
its name, for the doors that look for "the Gain Control row". **A new reader of the word asks
`nativeOf`, or asks `cellRunWordOf` first** (`assets/lib/limit_build.mjs`,
`assets/lib/native_census.mjs`). A row with `[RESOLVE gain control]`, or named Gain Control with
no `[CHECK ...]` block (the stored `system.check` fields are no block) or no Bind line that
reads, is the system's code as before; **the system's own Gain Control code stays** and still
runs the compendium's row.
**Such a row needs its own `[VISIBLE ...]` block** (the `visible` list of `RESOLVERS` goes with
the code). **THE USE (ruling 509)**: `SwItem##bindUse(actor)` (`module/documents/item.mjs`)
answers `{ bind, partner, token, warnings }` for a row with a Bind line and a check, or `{
refuse }` with no Bind or no partner (a warning, nothing spent); **the partner is what the check
reads and what `target` lines are about, WHATEVER IS TARGETED**, and the road works from the
partner's ACTOR with its token only where it has one (`how.aim = { actor, token }` into
`#startCheck` and `#startAdversaryCheck`; `#askTarget({ token, target })`; `#rollPlanned`'s
`how.target ?? how.token?.actor`; `#applyTarget(actor, bindUse)`; `postCheckRequest({ target,
attack })`, whose record's `tokenUuid` may be ""; `resumeCheck` resolving `request.targetUuid`).
**A new step on that road must not assume a targeted token** (found by the second reader of the
design: a partner with no token crashed the roll after an adversary had paid). The use hands
`cfg.applies.bind = { id, state, partnerUuid, from }`; `SwCheck.roll` (`module/dice/check.mjs`)
puts `bindCardRecord(...)` on `cfg.applied.bind`, so **the card carries
`flags.starwrought.applies.bind = { bindId, userUuid, partnerUuid, state, table, from }`**; the
built-in keeps `flags.gainControl`. **ONE READER, `recordOf(flags)` in
`module/documents/cards/gain-control.mjs`**, answers either in one shape (`table: null` for the
built-in), and `readCard` asks `bindLineOutcome` for a table card and `gainControlOutcome` for
the built-in's, so the widget, the writer rule, the written-once record (`gainControlApplied` on
the Bind card), the stale-card guard (`gc.state` against the live Bind, by id), the redraw
(`registerGainControlCards`) and `answerTo` are the built-in's, shared; a table card never
carries the built-in's Off-Guard token (`pressed: false`). **WHO WRITES (ruling 511)**:
`applyGainControl(message, { quiet, ownSideOnly })`; the roll's own client calls it after the
card is posted (`#rollPlanned`, when `result.config.applied.bind`), **NEVER AWAITED** (the Zone
picker may stand open and the use is over) and with `ownSideOnly: !actor.hasPlayerOwner`, so
the user's gain opens the Zone picker at once and a neutral Bind is written at once; the other
fighter's gain waits for the card's button; **the GM's client posting an adversary's result
card passes `ownSideOnly: true`, and with it a GM's client writes nothing for a Control that a
player-owned creature gains** (the GM owns everything, so without it the Zone picker opened on
the GM's screen for a player's character). **Gain Control's
Off-Guard is the row's own line** (ruling 506): `[EFFECT APPLY: off-guard, target; UNTIL:
recipient opportunity start; IF: RESULT(critical success)]`, the general "Apply to Bandit" button,
offered whether or not the Control was taken. **THE OTHER DOORS**: `SwActor##gainControl`
(`module/documents/actor/bind.mjs`) finds the row (`#gainControlRow`), and a cell-run row is used
through `item.use({ actor, partOf?, dialog? })` BEFORE the "already Controlling" refusal (ruling
513: the row rolls), with `partOf { label, cost: 0, gated: false, note, marks: [], parent: null,
traits: [], from }` for Parry's free attempt (`gainControlFromCard`), whose `from` rides to
`applies.bind.from` so `answerTo(parryCardId)` finds the roll; a row the system runs goes to the
built-in body, never back through `use`; `boundAttack(bind)` is public. **ADVERSARIES (ruling
504)**: the general 0.34.0 road, with the Bind and the bound attack on the request
(`checkRequest.applies.bind`, `checkRequest.attack = { id, name }`); the number is
`bindCheckNumber(typed, { melee, attack })` (pure, `module/rules/check-request.mjs`: the attack's
Threshold stands in only where the check is Melee and nothing is typed),
`bindCheckBase(user, slug, attack)` and `checkRequestThreshold` in
`module/documents/cards/check-request.mjs` (the player's roll; the Conditions' shift added once)
and `#rollPlanned`'s flat base (the GM's own roll, adversary against adversary); `defendFromCard`
refuses the Guard roll once the Bind has gone (`bindStands`, at the press and in `beforeRoll`),
and the waiting request says so; `postManeuverResult` puts `applies.bind` on the adversary's
result card and calls `applyGainControl(..., { quiet: true, ownSideOnly: true })`. **A reroll**
(`appliesForReroll`, `module/documents/cards/reroll.mjs`) is read against the Bind as it stands.
**It is a plain row**: `countUse` counts it (Parry's free attempt too, ruling 515), a Condition's
`COST` reaches it (Prepared at three), `sayForbidden` is said where it pays, and the Size
warning is a notice (ruling 514). **A Bind line changes the Bind you are in and never forms one**
(ruling 512). **The build**: the census (`assets/lib/native_census.mjs`) lists cell-run rows in a
line that begins `own cell:` (no finding; never a `resolve:` line); a cell that has only begun
is among the rows run by their name and is told, by the older warning, that its CHECK block is
read by nothing (the "sets no Bind" warning is GONE with the rule it described); the `RULES`
rows sit above the 0.44.0 LIMIT rows and `is_finding` knows "set the Bind on a"; the red-cell
tool has the hints. **The Item window** (`runNotes`): `Rules.runByCell`, `.cellNotYet` (amber,
IN PLACE OF the plain "run by its name" note, for a row named for a word that gives way whose
cell carries a check or a Bind line and has not taken over: `cellPending`), `.bindLineUnread` (a
Bind line on a row the system's code runs), `.bindLineElsewhere` (on a row paid another way),
`.bindNeedsCheck`, `.bindLineProblem`.
**What the review of 0.46.0 added (two readers; grammar and build side three findings that
mattered, five medium, four low; runtime side no high, one medium, ten low; all mended but what
is stated), and a later change must keep**: **EVERY WAY OF WRITING THE WORD `bind` FIRST AFTER
`APPLY` OR `REMOVE` IS AN ERROR THAT NAMES THE CONDITION** (`bind neutral` had been stored as a
named Effect called "bind neutral", in silence; `bind` alone is told the three; `REMOVE: bind`
is told that nothing ends a Bind yet); a word that only looks like a Bind's state (`neutral`,
`control`, `bind breaker`, a name that begins with one of the three) reads as a named Effect
with a WARNING ("is read as a named Effect of its own and sets no Bind", `RULES` row filed
"Automation", above the older "not the Condition" row); a lost comma on a Bind line
(`controlling target`) is told the user's side and never the comma, and `REMOVE: bound target`
and `REMOVE: bound 2` are told that REMOVE is not read (`removeBindWords`, `mirrorWords`,
`bindNames`, `BIND_NEAR` in `kinds/apply.mjs`); **`bindLineProblems` calls two lines for one
result a clash only when their OTHER conditions are the same** (two that wait on different ranks
are alternatives), and says a pair once; **a hint or a `RULES` row never says to write `APPLY:
<name>` alone**, since a Bind line needs its result (each shows `[EFFECT APPLY: <name>; IF:
RESULT(success)]`); the red-cell hint for a window on a Bind line is keyed on the three names
(`APPLY takes no UNTIL beside a Condition with a value` is an older message); `bindCardRecord`
and `bindLineOutcome` take no list for a Bind or a table, and `bindCheckNumber` takes no blank
attack. On the runtime side: **A CARD'S PARTNER IS HELD TO THE BIND'S OWN PARTNER** (`standing`
in `readCard`: the live Bind's id AND its partner; `postManeuverResult` builds the Bind record
only when the request's named partner is the creature that rolled, `sameBody`);
**`takeControl({ zone, pressed, applies, id })` takes Control of the Bind a card names and no
other, and asks the Bind again once the Zone is picked** (`STARWROUGHT.Bind.goneMeanwhile`,
nothing written); **the card of a roll keeps the offer it answered as
`flags.starwrought.offeredBy`** (`cfg.offeredBy` in `dice/check.mjs`, `dice/check/card.mjs`),
with or without a Bind record, and `answerTo` and the redraw read it; `resumeCheck` asks
`bindStands(request)` (exported from `cards/check-request.mjs`) in its `beforeRoll`, BEFORE the
cost and the count, and counts a per-target limit for a partner with no token
(`request.tokenUuid || request.targetUuid` for a Bind request); a replaced result card is
marked superseded BEFORE the new one's Bind is written; a reroll falls back to `flags.usedOn`
for the creature it is read against. **Stated and not changed**: a cell whose check names two
Defenses cannot be Parry's free attempt (the other fighter must answer first: "notAsPart"); the
Bind's write does not ask `immunityRecord` (the built-in never did; an open decision); a
whispered or blind Guard roll gives a GM-only result card, so a player's Control waits for the
GM's button and the GM picks the Zone; two clients picking a Zone at one moment both write; a
Prepared Bind row whose Bind ended before Finish can only be Abandoned; `IFT: RESULT(...)` reads
on an APPLY line as `IF:` does (older).
**Live-drive facts**: a player tab is joined by typing the user name into the join form (a fetch
POST to `/join` answers `JOIN.ErrorUserDoesNotExist`); both pane tabs share one session cookie,
so after a player has joined, the GM tab must be sent through `/join` again as the GM before it
is reloaded; never `await` a call that opens the Zone picker (start it, sleep, then click
`select[name=zone]` and `button[data-action=ok]`); a pinned die is `CONFIG.Dice.randomUniform =
() => u` with natural `ceil((1 - u) * 20)`; `Start-Process` of the Foundry executable must be
its own short command, since a command that then polls for two minutes is moved to the
background and the process does not stay up. **The release carries the code and the records**:
Gain Control's cell is printed in the 0.46.0 changelog entry and `AUTOMATION_GRAMMAR.md` section 5.
**`data/actions_basic.xlsx` as he saved it at 21:28 on 2026-12-03 already holds it on Gain
Control's row (Attack Maneuvers tab, row 5), character for character** (read, never written),
and **his own content run of 10:15 on 2026-12-04 built it** (its seven lines read in his built
files); a world runs the system's own code for the row until its content is synced. **The repository's built files were not rebuilt**: only the Grammar journal's source
was brought across from a scratch build. His workbooks in progress, the Conditions sheet and the
handbook among them, were not converted, built, staged or written.

**0.45.0 (Mike, 2026-12-03; rulings 488 to 502): what a Condition forbids: `CANNOT` for movement,
and `MUST`.** Mike asked "how should Escape be automateD?"; the answer was that Escape's cell can
be written today but the Conditions it ends do not bite (his sheet's `[EFFECT CANNOT: move]` on
Grabbed and `[EFFECT MUST: escape]` on Restrained did not read), then "Yes, plan it"
(`dazzling-floating-simon.md`; his decisions by question: "Refuse moves, say the rest"; Grabbed
"No movement at all"; a Restrained creature attacked "No, a basic Defense only"; the Conditions
build "Skip unread lines, list them"). **MIKE'S RULE, STANDING: A FORBIDDEN DRAG IS REFUSED, AND A
FORBIDDEN USE IS SAID AND GOES ON.** **One kind is new, `must`, the thirty-second, with NO HOOK,
and no hook point is; `CANNOT` reads kinds of movement as well as a Defense.** **The words**, on
a CONDITION'S ROW alone: `[EFFECT CANNOT: move, step, rush]` (the kinds are `move`, `step`,
`crawl`, `rush`, `leap`, `squeeze`; `movement` is all six; `MOVE_WORDS`, `ALL_MOVEMENT`,
`moveNames` in `module/rules/kinds/cannot.mjs`), stored `{ kind: "cannot", moves: [...], name }`
with NO `defense`, so every reader of a Defense line passes it over, and a Defense line is stored
as it always was (**a Defense and a kind of movement are separate lines**); and `[EFFECT MUST:
escape]` (`module/rules/kinds/must.mjs`; `must` in `EFFECT_TAGS`, `CONDITION_ROW_TAGS` and
`EFFECT_KINDS`; names from the comma list, since a Maneuver's name may have spaces), stored `{
kind: "must", only: [{ slug, name }] }`. Neither kind's file imports anything that reaches the
registry. **The readers are `module/rules/cannot.mjs`'s**, beside `unusableDefenses` and in its
pattern (Condition carriers alone, an "against X" carrier passed over, an unread line's error
entry passed over, never throwing): `forbiddenMoves(actor)` (for each of the six kinds the
Condition that forbids it, or null), `onlyManeuvers(actor)` (`{ only, by, bys }` or null; two
Conditions with a `MUST` allow only what both allow, ruling 498), `mustAllows(must, { word, slug
})` (Pass always, ruling 493), `rowForbidden(row, { cannot, must })` (a `MUST` asked first),
`blockedByMust(actor, head)`, `cannotWalk(cannot)`, `MOVES_BY_HAND`, `MUST_BLOCKS`. A `MUST`
forbids every kind of movement it does not name (ruling 494). **THE GUARD LIVES IN
`forbiddenMoves` AND NOWHERE ELSE (ruling 495)**: `registerConditions`
(`module/config/conditions.mjs`) notes whether any registered row carries a movement `CANNOT` or
a `MUST` (`conditionsSayMovement()`, in the barrel); while none does, `forbiddenMoves` answers by
NAME as the code did through 0.44.0 (Supine all six, Prone all but a Crawl), through `lyingOf`
(`module/rules/move-kinds.mjs`), which also knows the old named Effect Supine; once ANY row says
one, the rows alone decide, FOR EVERY CONDITION, so Prone and Supine then stop only what their
own rows say (the Conditions build warns when that is less than the code did). **A new reader of
"may this creature move" asks `forbiddenMoves`, or `lyingFor` for a token, never a Condition by
name.** **Movement**: `classifyMove(feet, numbers, { terrain, cannot, legless })` (still pure;
`{ prone, supine }` are gone) answers `{ kind: "none", refused, wanted }` for a drag the mover
cannot make, and a mover that can neither Move nor Step Crawls if it may (ruling 496; a mover
that cannot Move but may Step still Steps on a short drag); `lyingFor(actor)`
(`module/documents/movement.mjs`) answers `{ cannot, legless, down }` and is THE ONE PLACE a
token's forbidden kinds are read, for the charge, the ruler and the selection; **in the drag hook
the classification runs ABOVE the off-turn request**, so a forbidden drag is refused before a
card goes to the GM; a selection whose kind is forbidden is set aside and dropped with the
refusal (a Prepared Leap stays Prepared); `forbiddenWords(name, by, kind)`, `kindTitle`;
`supineBinds` is `refusalBinds`; `asManeuverMove(move, held, { cannot })`
(`module/rules/maneuver-move.mjs`) never forces a short drag into a Move the mover cannot make,
so Move Together does not move an ally who cannot Move; the ruler
(`module/canvas/ruler.mjs`) names the Condition in its refusal and its label, and `#madeAt`
paints a move already made as what it was read as (`legless: made ? made.kind === "crawl" :
lying.down && !lying.cannot.crawl`); `#choose` (`module/documents/actor/moving.mjs`) refuses a
forbidden selection; the five walking rows of `RESOLVERS` lost their by-name `visible` lists
(Crawl keeps `prone`). The exceptions are Supine's of 0.43.0: a displacement, the GM's
Unconstrained Movement, a drag outside an encounter, and the GM's drag of a creature outside
its Opportunity; **but while a live Move Together record names that creature as the ally, the
GM's drag is the Maneuver's Move and is refused if the ally cannot Move.** **The tab**:
`maneuverStatus` (`module/rules/visible.mjs`) has a SIXTH reason, `forbidden`, said FIRST
(`STATUS_REASONS = ["forbidden", "visible", "mode", "opportunity", "cost", "limit"]`), handed in
as `row.forbidden` by `situationOf(actor).forbiddenOf(row)` and `statusOf`
(`module/helpers/situation.mjs`); a row is allowed by a `MUST` when its `RESOLVE` word or its
name is listed, or it is Pass. **A FORBIDDEN USE IS SAID ONCE, WHERE THE ACT IS COMMITTED (ruling
497)**: `SwActor#sayForbidden({ item, word, slug, name })` in
`module/documents/actor/limits.mjs` (the base actor of an unlinked token hands it to its
fighting token's actor, as the count does), a notice and one card (`flags.starwrought.kind:
"forbiddenUse"`, "Not while Restrained", whispered by `tableFor`); it is said inside `countUse`
for every row 0.44.0 counts (`countUse(item, { target, moment, quiet })`: `quiet` for a
subordinate's parent and for a Finish), in `prepare()` (`module/documents/actor/actions.mjs`)
for anything Prepared, and at the doors that are never counted: the Strike (`declareStrike` and
the no-target lines of `documents/actor/attack.mjs`, never the blind dice), an adversary's
attack row, the Cast, Recenter, Gain Control, Reload, drawing and stowing, Raise a Shield and
the visor. **A new door through which a creature acts needs its `sayForbidden`, beside its
payment and never inside it** (so it is said outside an encounter too); a closed dialog says
nothing. **Reactions and Postures (ruling 491)**: a standing `MUST` sets `reactions.blocked`
(`MUST_BLOCKS`, a lang key, as a Head Wound's is) and the new `reactions.blockedBy` (the
Condition's id) in the two Reactions passes (`module/data/character/offense.mjs`,
`module/data/actor.mjs`); the Head's own reason comes first; the Combat window
(`Prompt.onlyBasic`), `documents/actor/defense.mjs` (`Reaction.onlyBasic`) and the roll window
(no Reaction offered while blocked) follow, and so do the Intercept and the Riposte. **A new
reader that prints why Reactions are blocked reads `blockedBy` first.** **THE LENIENT CONDITIONS
BUILD (ruling 492)**: `buildConditions({ staged, resolve, lenient })`
(`assets/lib/conditions_build.mjs`) stores a line that does not read as an ERROR ENTRY on its
row, `{ error, line, text }` (the shape an Item's unread line has), and lists it under `unread`;
the row keeps the lines that read; a fault in the sheet's STRUCTURE still stops it (ruling
501); `assets/parse_rules.mjs` takes `--lenient` for the Conditions and prints "CONDITION LINES
NOT READ (a warning in this mode): N lines on M rows did not read."; `build_all.mjs
--conditions` and `--content` pass it, a release does not. **EVERY READER OF A CONDITION'S
`rules` PASSES OVER AN ENTRY WITH `error`** (`collectRules` always did; `conditionHasRules`
counts lines that read; `saysMovement`; `conditionInfo` in `module/helpers/effects.mjs` lists
them apart as `unread`, red on the Effects tab, `Conditions.unreadLine`). One new build
warning (the sheet says a movement word and Prone or Supine stops less than the code did), and
`RULES` rows for it, for the banner (skipped: `findings_from_step` sets its banner to
`automation`) and for the new messages, ABOVE the 0.38.0 rows whose patterns hold "CANNOT".
**Lang keys gone**: `Actions.supineRefused`, `.supineLabel`, `.proneDropsChoice`,
`.proneKeepsPrepared`, `Movement.prone`, `.supine`; **new**: `Movement.forbidden`,
`.forbiddenLabel`, `Actions.forbiddenDropsChoice`, `.forbiddenKeepsPrepared`, `Forbidden.*`,
`Maneuvers.reasonForbidden|reasonOnly|reasonOnlyPass`, `Reaction.onlyBasic`,
`Prompt.onlyBasic`, `Conditions.unreadLine`. **The self-test pins source text** of
`movement.mjs`, `ruler.mjs`, `moving.mjs`, `item.mjs` and the lang keys (the section "What a
Condition forbids (0.45.0)" and about twenty-five older pins): a later edit to those lines
updates the check.
**What the review of 0.45.0 added (two readers, no high finding; one medium and three low on the
runtime side, six medium and seven low on the grammar and build side, all mended but what is
stated), and a later change must keep**: **A MESSAGE SAYS "WRITE" ONLY OF A LINE THAT READS ON THE
CARRIER IT WAS TYPED ON, FOR EVERY TAG**: `module/rules/grammar.mjs` reads a mended line before it
offers it (`offer(lead, cell, effectText, tail)`, and `asBlock(keyword, args)` for a keyword wrapped
in EFFECT; a slip found in `module/rules/features.mjs` throws through `effectSlip(lead, effectText,
tail)`, which puts `offer` on the error for the grammar to finish), and a line that still does not
read is told "`<lead>`: that is `<cell>`, which still does not read: `<why>`" (the red-cell tool
files the cell by that reason). `kinds/cannot.mjs` refuses an excepting word by name and never drops
it (`EXCEPTING`: `all but crawl` had been offered `[EFFECT CANNOT: crawl]`, the opposite), tells a
near word for movement `movement` (`NEAR_MOVEMENT`), and says "one Defense to a line" only where a
Defense or the word `defenses` is written. `kinds/must.mjs` refuses `pass` by name with the line
without it (it had read, as "may use only Pass (and Pass)"), tells two names the resolver knows,
joined by anything but a comma, the comma (`partsOf`), and says "a Reaction Talent or a Posture is
no row of a sheet of actions" (**a row with the Reaction trait, Quick Tongue, CAN be named and is
then allowed**: stated, an open decision). Square brackets inside a block are refused
(`nestedBracket` in `features.mjs`); `SPEED` followed by a bonus is the tag with its colon lost,
never the keyword; a semicolon after `CANNOT` or `MUST` is told the comma
(`module/rules/effects.mjs`); a stored rule that names nothing is summarised, and `onlyManeuvers`
passes a `must` rule with no named Maneuver over. **`mustCensus({ asked, actions })`
(`assets/lib/conditions_build.mjs`), called by `assets/build_foundry.mjs`, holds each `MUST` name to
the sheets of actions as they are NOW** (no row, an Activity or an Endeavor, a row not enabled: a
warning each, filed "Automation" in `RULES`), because the Conditions build alone reads a name
against the actions of the LAST build. The banner's four lines are filed with it in `RULES` (two had
become junk rows of the report), and the content loop lists the unread lines under its CONDITION
ERRORS banner too. **The roll a check request resumes is quiet for a Prepared Maneuver** (`quiet:
request.prepared === true` in `resumeCheck`: it was said where it was Prepared, and had been said
twice). **A `use` hook is handed `cannot` on its context and on its target as PLAIN DATA**
(`cannotOf` in `SwItem##useWithRules`), because a kind's file cannot import
`module/rules/cannot.mjs` (the reader imports the registry, which imports the kind), and
`kinds/permit.mjs` warns of an ally or a user who cannot Move. A selected Rush, Leap or Squeeze that
became forbidden stays listed and says why (`forbidden` out of `statusOf`, `forbiddenNote` on the
row). **Found by the first live drive and mended**: the ruler painted a Grabbed creature's old trail
as Crawls (`#madeAt`, above). **The self-test's round-trip check** ("a message says "write" only of
a line that reads where it stands") parses every cell a `CANNOT` or `MUST` message shows: a new
message of either tag joins its table. **Stated and not changed**: the base actor of an unlinked
token with several fighting tokens, none holding the Opportunity, says nothing (ruling 486's rule);
a free Strike that is no Reaction and has no target is not said (a macro alone reaches it).
**Live-drive facts**: a Combat made for a drive must be `await combat.activate()`d and
`ui.combat.viewed` set, or `game.combat` stays Mike's; the ruler's label is read from
`#measurement` / `#hud` text and only while the tab is FRONTED (`tabs_select`); a large object
returned from the pane's script tool can fail ("Object reference chain is too long": return
`JSON.stringify` of plain values); rows are given to the registry IN MEMORY, per tab, by
parsing cells with `parseAutomation(cell, { itemType: "condition", itemName, takes, resolve })`
and calling `SW.registerConditions(rows)` then `applyConditions()` (gone on reload, no file
written); a `nextRound()` lets a Prepared Maneuver expire, so step with `nextTurn()` to come
back round to the fighter; **Foundry was found closed before the second pass** (Mike had used the
world in between: his own Sync content and a Catch Breath, at 20:25 on 2026-12-03), so it was
started again, the world relaunched from `/setup`, and the baseline taken afresh (452 messages).
**The release carries the code alone, and Mike typed the cells while it was being built**: his
Conditions sheet as saved at 20:05 on 2026-12-03 has Grabbed `[EFFECT CANNOT: movement]`, Prone
`[EFFECT CANNOT: move, step, rush, leap, squeeze]`, Supine `[EFFECT CANNOT: movement]` and
Restrained `[EFFECT MUST: escape]`, and `data/actions_basic.xlsx` as saved at 20:17 has the Escape
cell; each reads. NEITHER IS BUILT: until he runs `sync_conditions.cmd` (which now builds his sheet,
listing the 15 lines on 9 rows it cannot read) and syncs, nothing changes at the table. **The
repository's built files were not rebuilt**: only the Grammar journal's source was brought across
from a scratch build. His workbooks in progress, the Conditions sheet and the handbook among them,
were not converted, built, staged or written.

**0.44.0 (Mike, 2026-12-03; rulings 470 to 487): how often a Maneuver may be used: the `[LIMIT
...]` block.** Mike, of his Pass cell `[LIMIT: round]`, which was refused: "What automation grammar
should we use to specify how often maneuvers can be used? Or, keeping in line with our "don't
refuse... just notify" philosophy, maybe we should have it under visible", then "Yes, plan it"
(`dazzling-floating-simon.md`; his decisions by question: a round is "Not again until that
fighter's Opportunity comes round in the next round, counted from the use, the way durations are
counted", an Opportunity "the next opportunity of the actor", an encounter "Not for the rest of
this combat"; Move Together and Pay It Forward "Say it and go on"; the scope "All of those and
day"; 0.43.0 "One commit for both"). **MIKE'S RULE, STANDING: A LIMIT NEVER REFUSES. A used-up
row leaves the Maneuvers tab, and a use past its limit goes ahead and is said.** **One kind is
new, `limit`, the thirty-first, with NO HOOK, and no hook point is.** **`LIMIT` IS A KEYWORD AND
A COMPONENT**: the block `[LIMIT <n> <window> [per target]]` on a MANEUVER'S OWN ROW (`[LIMIT 1
round]`, `[LIMIT 2 encounter]`, `[LIMIT 1 opportunity]`, `[LIMIT 1 day]`, `[LIMIT 1 encounter per
target]`; also `[LIMIT round]`, `once`, `twice`, `per` before the window), and `; LIMIT: round`
after an effect, UNCHANGED (it limits that one line, and its round is still the tracker's).
`LIMIT` sits after `CHOICE` in `FEATURE_KEYWORD_LIST`. **The pure half is
`module/rules/limit.mjs`** (it imports `syntax.mjs` alone; the self-test drives it): `readLimit`,
`cellFor`, `limitCell`, `limitWords`, `sameLimit`, `frequencyAsLimit` (a Frequency cell read as
a limit), `limitsWritten`, **`rowLimitOf(rules, alterations)`, THE ONE READING OF A ROW'S LIMIT**
(the row's `limit` rule, else the first `permit` or `subordinate` rule with a `LIMIT:`, then an
owner's `ALTER: <Maneuver>.limit` changing the WINDOW, to `round` or `encounter`, ruling 487;
`limitOf` in `given.mjs` and `limitKey` / `limitSpent` in `operators.mjs` are DELETED), the record
(`USES_FLAG`, `usesKey(name)`, `useRecord`, `recordsOf`, `allRecords`), `limitCounts(limit, now)`
(a fight window counts only in a fight; ruling 479: outside one only `day`), `limitStatus(limit,
records, now, { target })` -> `{ n, used, spent, known, counted }` (a record of another Combat
counts for nothing; a per-target limit with nobody named is not `known`), `standingUses`,
`sweepUses(records, change, order, { at })`, and the slips' words (`noColon`, `offRow`,
`LIMIT_SLIP_OPENS`). **A LIMIT slip is told to write the block ONLY ON A MANEUVER'S ROW**
(`limitSlip` in `module/rules/grammar.mjs`: `context.itemType === "action"` or no itemType); on a
Talent, a Condition's row or a custom effect it is told what that row can use (`offRow`). The
kind is `module/rules/kinds/limit.mjs`; stored `{ kind: "limit", n, per, target }`. **THE
RECORDS ARE ON THE ACTOR IN THE FIGHT**: `flags.starwrought.uses.<usesKey(name)>.<randomID> = {
per, combat, anchor, init, since, target, opened }`, an object keyed by an id so one client's
add and another's sweep never overwrite each other (a sweep writes `-=<id>` alone, and the
`<name>` key stays as `{}`); keyed by the Maneuver's NAME, so a Basic row and an owned copy
share a count; stamped as a Condition's clock is (`fightOf`, exported from
`documents/actor/conditions.mjs` since this release, and `momentIn`), `opened` the Combat's
server stamp as the writer saw it. **`module/documents/actor/limits.mjs` (`LimitsMixin`) IS THE
ONE PLACE A USE IS COUNTED AND THE ONE PLACE A USE PAST ITS LIMIT IS SAID**: `countUse(item, {
target, moment })` (never throws into the use; the fight by MEMBERSHIP, never the Combat a client
views; **the base actor of an unlinked token hands the count to its fighting token's actor**,
the one whose Opportunity is running when there are several, and counts nothing when none has
it, ruling 486; an adversary's `day` limit is not counted, ruling 485; the notice
`Limit.pastNotice` and one card, `flags.starwrought.kind: "pastLimit"`, whispered by `tableFor`,
so the GM alone for an adversary), `countNative(word)` (the row found by `findNative`, for a door
that carries no row), `limitStanding(item, { target })` (for a screen and for an offer),
`clearUses()`. **A USE IS COUNTED WHERE IT BECOMES FINAL (ruling 476), and a new road through
`SwItem##useManeuver` needs its `countUse`**: the no-check road, outside the payment block and
never for a row paid elsewhere; the wrapped `beforeRoll`, installed for EVERY rolled use since
this release; the Reaction branch, at the click, with the latch `tallied` so the roll or the
card that follows does not count again (a check request carries it: `postCheckRequest({ tallied
})`, `request.tallied`); `resumeCheck`'s own `beforeRoll`, stamped from the use
(`request.moment`) and for the creature the request named; an adversary's Maneuver the player
rolls against, where the adversary pays; `#useWithRules`, after its refusals and its gate; the
PARENT of a subordinate wherever `partOf` is used up (`partOf.parent`); `pass()` in
`documents/actor/actions.mjs`, by `countNative("pass")`, BEFORE the turn moves on (so the row,
the sheet's button and the tracker's all count); `rerollByRule` and `preventExposeFromCard`. A
closed dialog and an abandoned preparation count nothing; a free row and a use with
`trackActions` off count. **`permit` and `subordinate` no longer refuse a second use and hand
back no limit mark** (ruling 474); the subordinate's card offer asks `limitStanding` and is
withheld once the row is used up (ruling 484). **In the dated paragraphs below (0.24.0, 0.25.0)
read "a second use within the limit is refused" as "is said and goes on".** **The sweeps are
silent and are part of the clock's one entry** (`module/rules/effects-state.mjs`):
`settleUses(combat, turn)` inside `sweepClock` (an Opportunity begins: that actor's
`opportunity` records go, except one opened since the turn change; `round` records go when
`roundsPassed` says a round passed since the use), `endUses(combat)` at the encounter's end (the
fighters, and those who left the tracker), and `restForTheNight` calls `clearUses()`. **The
tab**: `situationOf(actor).limitOf(item)`, `statusOf` builds `row.limit`, and the pure
`maneuverStatus` has a FIFTH reason, `{ code: "limit", n, per, target, used }` ("Used: once a
round", `Maneuvers.reasonLimit`); a `per target` row is never left out (ruling 480). **The Item
window** (`runNotes`): `limitNotCounted` (a row the system runs, Pass excepted), `limitOverLine`
(a block beside a `LIMIT:` on the row's own line; the block stands, ruling 481), `limitTwice`.
**Counted now** (ruling 477): every Maneuver used from its own row, Pass, a row paid from a
card's button. **NOT counted yet**: the other system-run Maneuvers (`COUNTED_NATIVES` is `pass`
alone) and an adversary's attack rows. **The build** (`assets/lib/limit_build.mjs`, pure,
`readRowLimit`, called by `build_foundry.mjs` where a row's mode and Frequency are both known):
ERRORS for a LIMIT block on an Activity's or an Endeavor's row and for two blocks on one row;
WARNINGS for a block on a system-run row, a block beside a line's `LIMIT:`, and a Frequency cell
that reads as a known phrase and differs from the block; **NEVER a note for a row with a
Frequency and no block**; each message has its `RULES` row (above the 0.41.0 Activity rows) and
its red-cell hint, and `is_finding` knows "LIMIT block". **Live-drive facts**: a lone fighter's
Pass ends the round by `registerPass`; **FOUNDRY v14's `Combat#setupTurns` does `this.round++`
IN MEMORY when the current turn index falls off the end of the order (the current fighter
removed and last in the order), so clients show round N+1 while the server holds N until the
next Combat write, and a round-ending write that comes first is swallowed** (older than this
release, core's, not changed; a row in `assets/open_decisions.json`); `Item.create` drops
`system.reaction: true` and the Automation text must be set by an UPDATE to be parsed; the roll
dialog is `.application.check-dialog` (take the last one). **What the review of 0.44.0 added (two
readers; no high finding; three medium and fifteen low, all mended but the few stated), and a
later change must keep**: **a slip message says "write" only of the limit that was TYPED**
(`blockAdvice`, `noColon`, `notAnEffect`, `inBrackets` in `rules/limit.mjs`; `cellFor` answers
null for words that do not read, and the block is then shown as an example with the reader's
own message, "Of what was typed: ..."); **the COMPONENT with its colon lost is offered its colon
only for `round` and `encounter`** (`readComponent` in `rules/effects.mjs`; a Condition's row is
told it takes no LIMIT); `readLimit` takes one trailing period, `one` / `two` / `three`, `every
1 round` and a comma before `per target`, reads `[LIMIT 2 rounds]` as twice a round, and refuses
a semicolon ("the block is the limit alone") and a word left hanging; an `ALTER ... limit` with
a number in its VALUE is told the window alone changes; **ONE MOVE TOGETHER STANDS AT A TIME**:
`flags.starwrought.maneuverMove` is one record, so a second use in the SAME Opportunity
(possible since nothing refuses it) takes the first's place, and `permit`'s hook pushes a `warn`
line saying which Move is lost (`recordLive(standing, encounter)`); a record for each use is not
built; **`pass({ item })` registers `game.combat.combatant`, never `this.combatant`** (of two
unlinked tokens of one adversary the first by id need not be the one whose Opportunity runs),
holds a fighter to ONE PASS AT A TIME (`PASSING`, by Combat and Combatant id) and counts the row
it was handed (`countNative("pass", { item })`; `RESOLVERS.pass.run` is `(actor, item) =>
actor.pass({ item })`); **`finishPrepared` is ONE AT A TIME for an actor** (`FINISHING`, by uuid;
the body is `#finishOnce`), since a no-roll Maneuver is used, counted and carded before the
preparation is settled; **a `per target` limit reads the target AT THE CLICK** (`aimed`, where
`tally` is made in `SwItem##useManeuver`), never when the count is written after the roll
window. **Stated and not changed**: the count follows the payment's older order (Quick Tongue
before its reroll, a use-rule row before its spend; two owners rolling one answered request, or
pressing Finish on two clients, can count twice); the empty `uses.<name>` object stays; a
rewind leaves a `round` record's `since` in the future; a record made under one window counts
against whatever limit stands later; a request answered a circuit later is stamped at its use;
an actor in two started Combats is counted in the first found; `limitStanding` reads the base
actor's alterations for an unlinked token. **The release
carries the code and the records**: the twelve cells are printed in the 0.44.0 changelog entry
and `AUTOMATION_GRAMMAR.md` section 5 for Mike to type (Pass's with a caveat: holding your
actions is a Pass at every Opportunity, so `[LIMIT 1 round]` on Pass posts a card each time).
**The repository's built files were not rebuilt**: only the Grammar journal's source was brought
across from a scratch build. His workbooks in progress, the Conditions sheet and the handbook
among them, were not converted, built, staged or written.

**0.43.0 (Mike, 2026-12-03; rulings 453 to 469): selected movement: a drag is a Crawl, a Step or a
Move unless Rush, Leap or Squeeze was selected.** Mike: "If a movement-changing maneuver hasn't
been selected (currently Rush, Squeeze, and Leap?), then dragging will assume crawl if (prone or
supine); step if (not prone) AND (not supine) AND <=50% speed; or else move". Planned first
(`dazzling-floating-simon.md`; his decisions by question: a Supine drag "Refuse it"; selecting
"Row and Token HUD"; Rush's Off-Guard "I will add that as an Automation row"; the Running Long
Jump "Run-up plus the Leap"; the three-action Leap "Prepared, by the book"; Difficult terrain
under a Leap "No, plain feet"). **No kind, tag or hook point is new; three `RESOLVE` words change
what they do: `rush`, `leap` and `squeeze` SELECT.** **THE TWO TABLES ARE ONE PURE MODULE,
`module/rules/move-kinds.mjs`** (it imports nothing of Foundry; the self-test drives it):
`classifyMove(feet, numbers, { terrain, prone, supine })` (nothing selected: Supine refused,
`kind: "none"`, asked first; Prone or Speed 0 a Crawl; within half Speed with no Difficult
terrain a Step; else a Move), `chosenMove(feet, selection, numbers, { straight, distance })`
(Rush straight up to `numbers.rush` for ❷; Leap versions 1, 2, 3, which are also their costs,
straight, the third longer than `numbers.step` and up to `speed + leap[3]`; Squeeze up to half
Speed for ❶; it ALWAYS answers the selected kind and its actions, with `broke` "bent", "long" or
"short", and the caller refuses or notes), `chosenLimits`, `leapVersion`, `moveCapped`,
`lyingOf`, the record (`CHOICE_FLAG = "movementChoice"`, `choiceRecord`, `choiceLive(record,
encounter)`, `selectionKey`, `selectionFrom`) and the lists `CHOSEN_KINDS`, `LEAP_VERSIONS`,
`RUNNING_LEAP`, `PROVOKING_KINDS` (move, rush, leap, squeeze) and `MOVEMENT_ROWS` (the six
words). `rushInstead` is retired: **a long straight drag is no longer a Rush by itself.** **THE
SELECTION IS ONE RECORD ON THE MOVER'S OWN ACTOR**, `flags.starwrought.movementChoice = { nonce,
kind, version, cost, itemUuid, name, tokenId, combat, round, during }`, written with
`swAnnounced`, live only in the Opportunity it was made in and only for its token, swept by
`endManeuverMoves` (`module/rules/effects-state.mjs`) beside the Move Together record, marked
used synchronously in `onTokenMoves` (`consumed`) and deleted first thing in the charge.
**AN UNLINKED TOKEN IS ITS OWN ACTOR**: `chooseMovement` on a base actor delegates to the
fighting token's synthetic actor (found live: a flag on the base cannot be taken off through a
token's delta, and `endManeuverMoves` sweeps no base actor). **Selecting**
(`module/documents/actor/moving.mjs`, `MovingMixin`: `chooseMovement({ kind, item, token })`,
`movementSelection`): `RESOLVERS.rush`, `.leap`, `.squeeze` in `module/documents/maneuvers.mjs`
have `run` (Move, Step and Crawl stay "paid by moving"), so the row's click selects and the
Token HUD's three buttons (`module/apps/token-hud.mjs`, through `findNative`) do the same;
outside an encounter the row's card; Prone or Supine a notice; a second click the cancel;
outside the Opportunity `canActNow()` then the usual request through `mayActNow`; asked BY
TOKEN (`combatantOf`, `dragIsRead` in `movement.mjs`). Selecting is free and silent; the drag
pays. **THE THREE-ACTION LEAP IS PREPARED WHEN SELECTED** (as a three-action Reload: `mayActNow`,
then `actor.prepare({ kind: "maneuver", label, cost: 3, itemUuid, movement: "leap" })`, only
while actions are counted; `prepare` gained `movement`): a preparation that is `ready` and
carries `movement` is read by the drag as the selection, already paid, and the charge calls
`settlePreparation()` and spends nothing; `finishPrepared` answers the "drag the token" notice
and leaves it standing; its Prepared card, ready card and window have words of their own
(`STARWROUGHT.Movement.*`) and offer no Finish; met Prone the drag is a Crawl and the Leap stays
Prepared. **The drag** (`module/documents/movement.mjs`): **ONE READER, `selectionOf(token)`**
(the live record for this token, else a ready Prepared Leap, null where the hook would not
charge), asked by the hook AND by the ruler (`module/canvas/ruler.mjs`), with `lyingFor`
(Prone and Supine from `effectsOn(actor)`, closed over what a Condition counts as, so an
Unconscious creature Crawls); the Supine refusal sits after a zero-cost displacement is passed
and before the off-turn request, and is skipped for `movement.constrainOptions.ignoreCost` (a
GM's Unconstrained Movement: free and unread); a selected drag that breaks its limits is
refused while `capMoves` is on and THE SELECTION STAYS (the refusal names the row to select
again, or Abandon for a Prepared Leap); with it off it is charged and the card says what it
broke; a Move Together Move wins over a selection; **a Leap reads the path's DISTANCE wherever
the others read its cost** (plain feet; core's distance counts the climb). **THE DRAG IS THE USE
OF THE ROW IT IS READ AS (ruling 456)**: `useRow` calls `SwItem#applyOnUse(actor, { cost })`
(public since this release) on the selection's row, or on the Move, Step or Crawl row, AFTER
the cost is paid and BEFORE `offerIntercepts`, and the words go on the move's card (a small
card of their own with tracking off); so Rush's Off-Guard is the row's line `[EFFECT APPLY:
off-guard; UNTIL: giver opportunity]`, and the reminder sentence (`rushOffGuardByHand`) stands
only while the row carries no line. Intercept is offered for `PROVOKING_KINDS`, never a Step or
a Crawl. **The tab**: `visible` on the six movement entries of `RESOLVERS` (Move, Step, Rush,
Leap, Squeeze `not prone`, `not supine`; Crawl `prone`), a selected row marked and ALWAYS
LISTED (`applicable: status.applicable || selected` in `module/apps/actor-sheet.mjs`).
**`pickCost`** (`module/apps/cost-picker.mjs`) gained `names`, `prepare` and `prepareHint`.
**THE WINDOW'S STAMP (mended beside it; it guards every `APPLY` with a window)**: an Effect put
on in the first moment of an Opportunity was ended by that same Opportunity's sweep, which runs
late on the GM's client (core awaits its turn events before `combatTurnChange`). A window of
Opportunities now stores `opened`, the Combat's server stamp (`combat._stats.modifiedTime`) as
its writer saw it (`appliedWindow(until, { ..., opened })` in `module/rules/applied.mjs`, from
`applyLinesTo` in `module/documents/cards/apply.mjs`; part of `sameApplication`'s shape); the
began-sweep is handed `at`, the turn change's own stamp, noted SYNCHRONOUSLY in an
`updateCombat` hook (`noteTurnStamp`, `turnStampOf` in `module/documents/combat.mjs`); and
`settle` (`module/rules/given.mjs`, `openedSince`) passes over a window with `opened >= at`. A
window with no stamp settles as it did. **Only APPLY windows are stamped; GIVE's pending
results are not.** **The build**: `effectCensus(carriers, { runsElsewhere, runsItself,
byMoving, takesUse, slugOf })`, `byMoving` asked FIRST (true for a row whose word is one of
`MOVEMENT_ROWS`): a mover's line with no `IF: RESULT` is read and not warned; a line that waits
on a result or names a target warns once for the row ("this Maneuver is used by moving its
token ..."), with its `RULES` row ABOVE the "run by the system another way" row; a `[CHECK
...]` block on Rush, Leap or Squeeze is reported unread through `runsItself`. **The self-test
pins source text** of `movement.mjs`, `ruler.mjs`, `effects-state.mjs`, `moving.mjs`,
`actions.mjs` and the lang keys (the check "movement: what Node cannot drive is held to its
source ..."): a later edit to those lines updates the check. **What the review of 0.43.0 added
(two readers, no high finding, six medium, twenty-one low), and a later change must keep**:
**WHICH HOOK COMES FIRST DEPENDS ON THE CLIENT**: core's `Combat#_onUpdate` calls
`_manageTurnEvents`, which awaits its turn events only for the ACTIVE GM, so there
`updateCombat` is heard before `combatTurnChange`; on every other client `combatTurnChange` is
called inside `_onUpdate`, BEFORE `updateCombat` (confirmed live on the player's tab). So
`turnStampOf` reads the noted map only on the active GM's client and the Combat's own
`_stats.modifiedTime` everywhere else, and answers null when that stamp is no newer than the
last update this client heard (`lastUpdate`, noted for EVERY Combat update: a turn change with
no update behind it, the current Combatant deleted, has no stamp). **A LONE FIGHTER'S STEP
BEGINS ITS OPPORTUNITY ON THE RESPONSIBLE CLIENT** (older than the release, since 0.19.0: it
began only on the client that stepped, so a player's lone fighter kept its raised shield and
its Prepared Maneuver was never `ready`): `onStepSocket` (`module/rules/effects-state.mjs`)
calls the hook `starwrought.loneStep` with `{ local: false }`, `combat.mjs` hears it and calls
`beginOpportunity`, and `nextTurn` calls the same hook with `{ local: true }` after its own
`beginOpportunity`, which the listener passes over (the Token HUD hears both). **THE RULER NEVER
READS A DROPPED PATH AFRESH**: a waypoint whose `stage` is not "planned" (the glide, the trail)
goes to `#madeAt`, which paints it as what the charge read that movement as
(`movementReadAs(id)` in `movement.mjs`, remembered by `rememberMove` in `onTokenMoves` and
handed on to the later pieces of a split path; a "pending" waypoint carries no id, so the
token's `movement.id` stands in), marks it `done`, and `#refusal` and the budget test pass a
`done` move over. The Supine label is shown where `supineBinds(token)` says the drop is refused
(never for a GM with `core.unconstrainedMovement` on, and also for a player's drag that would
only have asked). `#factsFor` reads the mover's Effects, its Maneuver's Move and its selection
ONCE a tick. **`lyingFor` ANSWERS A MOVER WITH NO SPEED AS PRONE** (`legless`; the final Legs
Wound without the Condition): nothing is selected, a selection made before is dropped, the drag
is a Crawl, in words of their own (`Movement.noSpeed`, `Actions.noSpeedDropsChoice`,
`.noSpeedKeepsPrepared`). **`chooseMovement` is ONE AT A TIME for a mover** (`CHOOSING`, by
uuid; the body is `#choose`), asks the Opportunity again after the Leap's window, and delegates
to an unlinked token's actor with THAT actor's copy of the row. **`finishPrepared` never
settles a preparation that carries `movement`**: it calls `this.chooseMovement({ kind,
prepared: true })` on the actor that holds it, before the row is looked for. `useRow`'s
`carries` is an APPLY about the mover that waits on no result (a REMOVE or a target line does
not silence the Rush reminder). `selectionFrom` reads only `movement: "leap"` on a preparation,
always as the Running Long Jump, and `choiceLive` only the three kinds. A Prepared Leap's
client-side key is dropped in a `finally` on the charge. **Stated and not changed**: a lone
fighter's step carries no stamp (an Effect put on in the moment after it is unguarded, and the
GM's sweep for the step can take a selection made in that moment); the tab's `visible` asks
Prone and not Speed; a jump Load Strain takes to nothing leaves the Running Long Jump its
run-up alone. **Live-drive facts**: a real
pointer drag in the pane is synthetic PointerEvents on `canvas.app.view` (pointerup on the VIEW
only: on `window` it cancels as outside); `token.move([wp1, wp2], { animate: false })` reaches
`preMoveToken` as one bent path; `token.update({ x, y }, { animate: false, constrainOptions: {
ignoreCost: true } })` stands in for Unconstrained Movement; Tess cannot be made Prone
(Stubborn Footing); a fighter with no action left is passed over, so "the next Opportunity" may
be next round. **The release carries the code alone**: the Rush cell is printed in the 0.43.0
changelog entry for Mike to paste; Squeeze's cell as he saved it (`[VISIBLE prone or supine]`)
lists it only when it cannot be selected. **The repository's built files were not rebuilt**:
only the Grammar journal's source was brought across from a scratch build. His workbooks in
progress, the Conditions sheet and the handbook among them, were not converted, built, staged
or written.

**0.42.0 (Mike, 2026-12-03; rulings 441 to 452): elevation in the distance measure: a space has
a height; and Reload on the Maneuvers tab (its own paragraph, below).** Mike asked what decides `foe in reach`, then of one sentence of the answer:
""Elevation is not read. The gap is measured on the flat." why not?", then "Yes, plan it"
(`dazzling-floating-simon.md`; his decisions by question: the vertical gap runs "Between the
bodies", and a space is "Twice its width" tall). **No kind, tag, word or hook point is new, and
no cell changes.** **THE MEASURE**: the gap between two creatures is `Math.hypot(the flat gap
between their footprints, the vertical gap between their bodies)`. A body spans its elevation to
its elevation plus its height; the vertical gap is the lower one's head to the higher one's
feet, and 0 when the heights touch or overlap (a foe on a 3 ft crate is as near as one on the
ground; one on a 10 ft wall beside a Medium creature is 4 ft away). **Two tokens on one elevation
measure exactly as they did.** **A space is twice as tall as it is wide** (`tall` on each row of
`SIZES` in `module/config/sizes.mjs`: Tiny 2, Small 4, Medium 6, Large 10, Huge 20, Gargantuan
30 ft; `tall` and not `height`, which is a token's Y size). **THE HEIGHT IS THE SIZE'S, READ
WHEN THE GAP IS MEASURED (ruling 443): NOTHING IS WRITTEN TO A TOKEN, and there is no
`migrateWorld` step.** `SW.bodyHeight(size, { depth, distance })` (in the barrel) is the one
computation: the token's Z-Size (`depth`, grid spaces) when it is anything but Foundry's default
1, else the Size's `tall`; with no Size the Z-Size is all there is. **Why the height is not kept
in the token's Z-Size** (the second reader of the plan): `depth` is a movement field in Foundry
14, so writing it IS a movement (a wall can refuse it, it leaves an undo step on a fighter in a
started Combat, it fires region move events), and a token made another way would have read as
1 ft in silence. **The arithmetic is one pure file, `module/canvas/gap.mjs`** (it imports
nothing; the self-test drives it, which it cannot do with `geometry.mjs`): `footprintOf` and
`cellGap` (moved from `geometry.mjs`), `spanOf`, `verticalGap`, `gapOf`, `minGapOnPath` (each
leg sampled a grid cell at a time along its run and A FOOT at a time along its climb; a point of
the path may carry its own `width`, `height` and `tall`), `centreOf`, `centreGap`. **ONE PLACE A
TOKEN BECOMES A BODY: `bodyOf(doc, at)` in `module/canvas/geometry.mjs`** (`at` is a waypoint
standing in for the token's own place: the document still holds the origin while `preMoveToken`
runs); `gapBetween`, `minGapAlongPath` and the new `endsNearer` (a Close in a Bind: nearer
between the middles of the two bodies, in three dimensions) are wrappers over the pure file;
`footprint` and `cellGap` are no longer exported from `geometry.mjs`. **A new reader of distance
hands `gapBetween` two tokens, or a token and `bodyOf(token, waypoint)`, and NEVER builds a flat
answer of its own from `x`, `y`, `width` and `height`** (the self-test holds every module
outside `module/canvas/` to that, by function name). Every reader that already handed
`gapBetween` two tokens followed with no change (the rule engine's `scene.gap`, `nearOf` in
`module/helpers/situation.mjs`, the targeting arrow, a Strike's reach and range notes, Support,
the thrown reading); three in `module/documents/movement.mjs` built positions of their own and
were moved over: `offerIntercepts` (the origin and every waypoint carry their elevation, so a
descent into a reach is an entry and a pass overhead is not), `maneuverNotes` (Move Together's
end gap) and `settleBindOnMove` (a Close). **FOUNDRY ANIMATES A MOVE THROUGH THE DOCUMENT (found
live)**: while a token's movement animates, its TokenDocument reports the values ON THE WAY
(`x`, `y`, `elevation`, `depth`, its sizes) and `_source` holds where it was sent; `updateToken`
fires once, as the move begins; the placeable's `movementAnimationPromise` settles on arrival;
a browser tab in the background gets no animation frames, so there a move does not end until
the tab is looked at. So: **a token's PLACE is read as the document gives it** (a distance to a
gliding token is to where it is on screen, as it always was), **its Z-SIZE is read from
`_source`** (a setting and no place: a Z-Size typed in the token window is animated from 1
through values `bodyHeight` would take for a height somebody set), and **the Maneuvers tab looks
again when a moving token has arrived** (`#lookWhenArrived` and `#movingTokens` in
`module/apps/actor-sheet.mjs`: who is moving is asked BEFORE the rows are read, and `_onRender`
asks too, for a sheet opened mid-move; the tab could be left a step behind by any animated move
since 0.28.0). The tab's `TOKEN_WATCH_KEYS` gained `depth`, and it watches `updateActor` for
ANOTHER creature's `system.size`, since a creature's height is its Size's. **A test that moves a
token and reads a distance at once passes `{ animate: false }`, and never reuses one options
object for two token updates** (Foundry defines the movement on it: "Cannot redefine
property"). **Screens**: `system.tall` on a character (`module/data/character/offense.mjs`) and
an adversary (`module/data/actor.mjs`); the Overview's Space reads "3 × 3 ft, 6 ft tall"
(`Field.spaceTall`, `Field.spaceHint`) and an adversary's Size says it on hover
(`Field.spaceOfSize`). **WHAT STAYS FLAT, on purpose (ruling 446)**: the drawn reach bands and
aura rings (`ringRuns`: a creature above a ring can be inside the drawing and outside the
reach), the sight line (`canSeeToken`: Foundry's walls have no height), Give Ground's push, and
the Bind's chain as it is drawn. **Rulings 443 to 447 are Claude's** (the height read at measure
time, with the Z-Size standing in; the two parts as one straight line; every reader follows;
what stays flat; a Prone or Supine creature keeps its height). **Stated and not changed**:
Foundry's own regions and templates still see a token as its Z-Size, 1 ft unless it is set;
scene levels are not read; a creature whose Size changes is measured at its new height at once
while its placed tokens keep their footprint (the second half is older); a drag that changes
elevation was already charged by what Foundry measures; "nearer" in a Close between bodies of
different heights is not literally the old flat test (no Close gained or lost within about
20 ft). **No handbook sentence is proposed** (the sync is deferred; a row in
`assets/open_decisions.json`). **The repository's built files were not rebuilt**: only the
Grammar journal's source was brought across from a scratch build. His workbooks in progress,
the Conditions sheet and the handbook among them, were not converted, built, staged or written.

**ALSO IN 0.42.0: RELOAD ON THE MANEUVERS TAB (rulings 448 to 452).** Mike, of the answer to
"what are the coded conditions for [VISIBLE weapon unloaded]" ("the check ignores whether you
carry ammunition or can pay Reload"): "can we code this in? I have Ammunition in the equipment
spreadsheet." Planned first (his decisions by question: with no ammunition "Leave the tab only";
the weapon's own cost, "Yes"; "One commit for both"). **`weapon unloaded` now also asks that
ammunition for the weapon is NOT KNOWN TO BE MISSING.** `reloadable(weapon)` in
`module/rules/visible.mjs` (pure) is THE ONE TEST (not the fist, takes ammunition,
`full === false`, `ammunition !== false`), asked by the word and by the cost.
`ammunitionCarried(group, stacks)` in `module/data/items/weapon-traits.mjs` is THE ONE COUNT:
every stack that feeds the Weapon Group, wherever it is carried (in hand, worn or packed, which
is where a Reload takes it from), an empty stack nothing, and NULL for no Weapon Group (nothing
is counted for such a weapon, so nobody may ask it for ammunition); the Loaded chip's tooltip
(`#loadedChip`) counts with it too. `situationOf` hands each weapon in hand `ammunition` (true,
false, or null for "not counted") and `reloadCost`; a caller that hands no `ammunition` reads as
through 0.41.0. **A ROW THAT PAYS A COST OTHER THAN ITS OWN SAYS SO IN `RESOLVERS`
(`weaponCost: true` on `reload`), AND THE TAB FOLLOWS**: `maneuverRow` reports `weaponCost`,
`statusOf` sets `row.costs = costsFor(row, situation)` (the Reload costs of the weapons
`reloadable` counts, each once, the cheapest first; the row's printed costs when there is
nothing to reload), and `maneuverStatus` is unchanged, so the test is every row's: the whole
cost against the actions left, in an encounter with the round tracked (a Light Crossbow with 1
left reads "Costs ❷, 1 action left"; a Reload of three with two left is left out though it would
be Prepared, ruling 452). **RELOAD ITSELF IS AS IT WAS (ruling 448; ruling 299 stands)**:
`reloadWeapon`, `loadWeapon` and `reloadOptions` were not touched, so used from a dimmed row it
loads the weapon and warns, and it still offers every unloaded weapon in hand. The Reload row
still prints its own cost; only the dimmed row's reason names the weapon's. **A new reader of
"is there something to reload" asks `reloadable`, and one of "how much ammunition is carried"
asks `ammunitionCarried`.** Rulings 450 to 452 are Claude's (where ammunition counts; the word
carries the test and the cheapest fed weapon decides; the cost test is every row's).
**Stated by the review of the Reload half and not changed**: a weapon with no ammunition carried
lends no cost, so a cell that lists Reload another way (`[VISIBLE ranged weapon]`) reads it as
payable at the row's cheapest printed cost, where the Reload would charge the weapon's; the costs
`costsFor` hands back carry no raise (Reload's road is never raised: a raised row that one day
pays a weapon's cost must add it there); `maneuverRow` reads `weaponCost` off the word whoever
the actor is, because THE TAB IS A CHARACTER'S (an adversary's sheet that ever asks must pass its
actor type to `nativeOf`); `not weapon unloaded` is now true for an empty weapon with nothing
carried, and no row writes it.

**0.41.0 (Mike, 2026-12-03; rulings 429 to 440): the Activity words: `TRAVEL SPEED`, `INIT
OPTION`, `CHECK` on an Activity, and Scout's line.** Mike wrote `[EFFECT INIT: OPTION endure]` on
Hustle and the build asked for a number: "I want make sure when someone is using that exploration
activity, it gives them an option to roll initiative with Endure. is there a better way to do
this?", then "Yes, plan it" (`dazzling-floating-simon.md`; his decisions by question: ask at the
roll, and Scout's +1 as his own line, mended; and of Investigate, "I changed teh text to this:
When an encounter begins, you can choose your Relevant skill for Initiative, subject to your GM's
discretion"). **Two kinds are new, `travel` and `initiative`, the twenty-ninth and thirtieth, each
with NO HOOK.** **The words, on an Exploration Activity's own row**: `[TRAVEL SPEED
full|double|half]` (`{ kind: "travel", speed }`), `[INIT OPTION <Constellation>|relevant]`
(`{ kind: "initiative", relevant, constellation, name }`; a Maneuver, a Lore, the Origin and a
group refused), `[CHECK <Constellation>|relevant]` (the `check` kind unchanged; on an Activity one
Constellation, no `vs`, no `or`, ruling 436) and `[EFFECT INIT: <value> <type>; FOR: allies]` (an
ordinary `bonus` rule, the Activity's GIFT). **`INIT` IS A KEYWORD AND A TAG, AS `CHECK` IS**
(`KEYWORD_AND_TAG` in `module/rules/features.mjs`; `TRAVEL` and `INIT` sit before `VISIBLE` in
`FEATURE_KEYWORD_LIST`): `[INIT OPTION Endure]` is the block and `[EFFECT INIT: 1 situation]` the
bonus, each form written the other way is told what to write, and the self-test reads every
offer back. **ONE READING: `activityPlanOf(rules, stored, storedCheck)` in
`module/rules/activity.mjs`** (pure) answers `{ travel, check, initiative, gives, effect,
declared }`, the row's blocks first, else the stored `system.exploration` fields, so the
Activities built before the words keep working (`relevant` is the stored word
`SW.ACTIVITY_CHOICE`); the action model derives `system.activityPlan`; `explorationOf`
(`module/helpers/party.mjs`) returns it in the shape it had, plus `gives`. **A new reader of "what
is this Activity" asks the plan, never `system.exploration`.** **AN OFFER, NOT AN ORDER (rulings
430, 434, 435)**: `initiativeFor(actor, item)` answers `options`, `usual`, `offered`,
`offeredName` and the joined `name` ("Awareness or Endure"; an offer equal to the usual, or one
nobody can roll, offers nothing); `beginEncounter` writes THREE flags on every unrolled member
Combatant, on every run: `initiativeOptions` (the offered slugs), `initiativeConstellation` (""
while a choice is open, else the usual) and `initiativeModifiers`; `SwCombatant#initiativeOptions`,
`#initiativeChoices(modifiers, { pending })` (each option with its `previewTotal`; a lone option's
total is not worked out) and `#initiativeConstellation` (the flag, else `bestOption`: the higher
total, the Activity's on a tie); `SwCombat#rollInitiativeWithCheck(id, null, { dialog })` asks
through `pickInitiative` (`module/apps/initiative-picker.mjs`) whenever more than one is on offer
and no Constellation is named, takes `bestOption` with `dialog: false`, and writes the flag after
the roll, so the member is asked again on a second roll; `SwCombat#rollInitiative` stamps the
higher on an owned member Combatant BEFORE the tracker's die. **The character sheet's Roll
Initiative and the party grid's cell pass NO Constellation**: naming one skips the question.
**THE GIFT (rulings 431, 438, 439)**: `activityGifts(item)` (the row's INIT lines through
`giftOf`; a `scout`-effect row with none gives +1 Situation to allies, by its name) is read by
`beginEncounter` alone: `FOR: allies` the other members present, `FOR: self+allies` all of them,
no FOR the member; each entry is `{ label: "Scout (Wren)", value, type, source: "activity:<member
uuid>" }`, so one member's Activity counts once and two Scouts add; `giftProblem(rule)` (a target,
a distance, `FOR: enemies`, a LIMIT, an IF) stops the build and is an amber note in the Item
window. **A SHEET COPY ADDS NOTHING**: `collectRules` (`module/rules/engine.mjs`,
`isExplorationActivity`) does not file an INIT line of an owned Exploration Activity, or the line
would reach every ally on every Initiative on top of the gift. **THE BUILD**
(`assets/lib/activity_build.mjs`, pure: `readActionRow`, `travelWordOf`; `rowReading` in
`assets/build_foundry.mjs` calls it for every row): **no parse context can tell an Activity's row
from a Maneuver's (both are `itemType: "action"`), so the BUILD refuses `TRAVEL SPEED` and `INIT
OPTION` off an Activity's row**, and `CHECK` on an Endeavor's; two of one block, a CHECK with `vs`
or `or`, and a gift problem are errors; a block and a column that disagree, and an owned-only
effect line on an Activity no Talent grants, are warnings; the block wins and a column is read
where there is no block (ruling 437); `assets/parse_rules.mjs` writes the block's word onto the
action record's `speed`, so the web app and the docx keep printing the Speed column. **NO WARNING
FOR A BLOCK NOT WRITTEN** (the standing rule above): a row with no `TRAVEL SPEED` block travels at
Full and is not reported. Each new message has its row in `RULES` and its hint in
`assets/highlight_automation.py`. **The Item window** (`runNotes` in
`module/apps/item-sheet.mjs`): `Rules.activityGift`, `Rules.activityGiftProblem`,
`Rules.activityOnly`. **What the review of the runtime added, and a later change must keep**:
**the by-name Scout +1 is for a row with NO INIT line** (`declared.init` on the plan, `wroteGift`
out of `explorationOf`): a row that writes a line which cannot be read as a gift gives nothing,
as its Item window says; **a cleared Initiative reopens the choice** (`SwCombatant#_preUpdate`
takes the recorded Constellation off when `initiative` is set to null and an offer stands, and
`SwCombat#resetAll` does the same on the sources before core's reset, which replaces the
Combatants whole and never reaches `_preUpdate`); **a lowered visor is on an Initiative rolled
with ANY Constellation** (`module/dice/check/modifiers.mjs`: the Defense branch adds it for
Endure, Evade and Guard, an older fault that would have tipped the choice; Awareness carries it
inside its own modifiers); the party grid's number, while the choice is open, is
`bestOption(combatant.initiativeChoices(null, { pending: true }))`, as the window counts; the
Begin card prints no "+0 from ...". **Stated and not changed**: the sheet-copy guard drops an
Activity's INIT lines and no other line (a Talent may grant an Activity, whose other lines are
its owner's as they were; the build warns of one on an Activity nobody is granted); a Combat
begun before 0.41.0 and not yet rolled keeps its fixed Constellation until Begin is pressed
again, and a change of Activity or a Combatant added after Begin is not followed until then;
`Combatant#rollInitiative(formula)` from a macro rolls the higher and records nothing.
**What the review of the grammar added, and a later change must keep**: **a message says
"write ..." only of a line that READS** (`readEffectLine`'s comma branch in
`module/rules/effects.mjs` reads the mended line again, through the grammar's `stillWrong`
where the grammar calls it, which goes on through the kind and an AURA block's ring, and says
"With semicolons the line is ..., which still does not read: ..." when it does not; `mendCommas`
changes a comma outside parentheses and quotes alone); a slip written where no block is read
(`NO_BLOCK_CARRIERS`: the custom effects field, a Condition's row) is never told to write a
block; a feature kind's own name typed as a line is told its KEYWORD (`initiative:` is `INIT`,
`sense:` is `SENSES`), and a bonus under it the tag; an AURA block's line on an Activity's row
is told about the block (`giftProblem` reads the rule's own text); `[TRAVEL: SPEED half]` and
`[INIT :OPTION Endure]` are told the block with no colon; **in `RULES` and in the red-cell
tool's hints a row is keyed on a message's OPENING words, never on a sentence another message
carries too**, and the carrier refusal's row sits above the INIT row. Stated and not changed:
with no resolver in the parse context any word after `OPTION` reads.
**Found against the plan and told to Mike**: the committed sheet's Look
Harmless had Guile in its Check column as well as its Initiative column, so the planned cell
(`[TRAVEL SPEED half]` `[INIT OPTION Guile]`) takes its road Roll button away; `[CHECK Guile]`
keeps it. **The release carries the code and the records**: the eight cells are printed in the
0.41.0 changelog entry and `AUTOMATION_GRAMMAR.md` section 5 for him to paste; the compendium's
Activities are unchanged and work from their stored fields, and the choice at the roll reaches
them at once (Hustle offers Endure, Avoid Notice Stealth, Look Harmless Guile). **The repository's
built files were not rebuilt** (they are from his own content run of 2026-12-02 22:46): the build
was proven in scratch copies, and only the Grammar journal's source was brought across (the
gitignored `packs/_source/index.json` is still his run's, so the test world's pending Sync
content offer is his build's and was closed, not applied). **`build-report.xlsx` was rewritten by this
release's `--check` runs** (his dated copy `build-report.20261202-2246.xlsx` stands). His workbooks
in progress, the Conditions sheet and the handbook among them, were not converted, built, staged
or written.

**0.40.1 (Mike, 2026-12-02; rulings 420 to 428): `exposed` and `critically hit` after `VISIBLE`,
and Critically Hit as a Condition.** Mike wrote `[VISIBLE bind or exposed]` on Recenter and was
refused: "Exposed *is* a condition"; then "yes to exposed, but change 'critical hit' to 'critically
hit'; I have just made a condition called "critically hit"", and "I just set the "takes" to Zone
in the conditions.xlsx file". Planned first (`dazzling-floating-simon.md`). **No kind, tag or hook
point is new.** **THE MIRROR PATTERN, now two families**: a status that MIRRORS a Zone. Exposed
uses the record's `zone` (`ZONE_CONDITIONS`, `setExposed`, `system.zones.<zone>.exposed`);
Critically Hit uses **`criticalZone`** (`CRITICAL_CONDITIONS`, `setCriticalEffect`,
`system.zones.<zone>.critical`); the derived **`mirror`** flag means either. **`zone` still means
Exposed ALONE: a reader that means "any status that mirrors a Zone" asks `mirror`, and a new
family gets its own field, never `zone`** (reusing it would make `setExposed` light the wrong
status). **THE ZONE IS THE TRUTH (ruling 423)**: every rule and every `VISIBLE` word reads the
Zone, never the status. **The registry** (`module/config/conditions.mjs`): four built-ins
`criticallyHitHead|Torso|Arms|Legs` (`statusId` `starwroughtcHead|cTors|cArms|cLegs`, one icon,
`system: true`), `MIRROR_FAMILIES`, `mirrorFamilyOf(name)` (which family a name begins with, once
squeezed), `FAMILY_IDS` (the ONE row of each family fills its four), `OPTIONAL_FAMILIES`
(`registerConditions` answers `optional: ["criticallyHit"]` for a sheet with no such row, apart
from `missing`, which still refuses a sheet with no Exposed row); `conditionWords()` and the word
index leave mirror statuses out, so NO CELL NAMES ONE OF THE EIGHT; `conditionNameFree` and
`RESERVED_CONDITION_NAMES` refuse a new Condition named, or beginning with, either family.
**ONE READING OF THE WORDS AS WRITTEN: `zoneStateOf(written)`** (`module/config/conditions.mjs`,
in the barrel) answers `{ family, zone, extra }` or null, by the WORDS typed and never by letters
squeezed together (the review: squeezed, `ex posed` and `critic ally hit` read as the word);
`exposed-legs`, `exposedLegs` and `Exposed: Legs` are the word and a Zone, and `extra` is what
follows the word that is no Zone. **The words** (`module/rules/visible.mjs`, pure):
`readZoneState(words, written)` reads `exposed` and `critically hit`, each with a Zone after it
or none, as `{ test: "exposed" | "criticallyHit", zone? }`, and refuses an `extra` ("name a
Zone"); `readWith` reads them after `with` as `{ mirror, zone? }` and tells a `not` there where
it goes; `refuseZoneAsEffect` answers `effect exposed`, for the exact shape alone; `termWords` has the English ("an Exposed Zone", "the Legs not
Critically Hit"); `bare` answers from `s.exposed` / `s.critical` (`zonesHave`: null with no
list, so "cannot tell" stays listed). `module/helpers/situation.mjs`: `zonesMarked(actor, mark)`,
and `situationOf` hands `exposed` and `critical` for the character and for each `near` entry.
**ONLY `VISIBLE` READS THEM (ruling 428)**: `readEffectName` (`module/rules/effect-list.mjs`)
refuses both names in their EXACT shape (the word alone, or the word and a Zone), so
`EFFECT(...)`, `APPLY` and `REMOVE` refuse them, each told `[VISIBLE exposed]` / `[VISIBLE
critically hit]` reads it; **a name that merely begins with one (`Exposed Nerve`, `Critically
Hit Hard`) is a named Effect**, where through 0.40.0 any name beginning "exposed" was refused.
`IMMUNE` (`kinds/prevent.mjs`) refuses a Critically Hit Zone and an Exposed Zone that is named,
each in words of its own; **`IMMUNE: exposed` alone is still its older word for Expose**. **The mirror** is Exposed's, copied:
`setCriticalEffect(zone, on, { announced })` (`module/documents/actor/position.mjs`) writes the
Zone and then `setCondition(SW.CRITICAL_CONDITIONS[zone], want)`; `registerExposedStatuses`
(`starwrought.mjs`) carries a token toggle of EITHER family to its Zone (`mirrorOf(effect)`,
`carryToZone`), the `updateActor` hook carries a direct write of `critical` to the status,
`preCreateActiveEffect` asks no `prevent` for a mirror status, and `recenter()` takes the
statuses off itself, EVERY Zone's and not only the marked ones (the review), so a status that
strayed from its Zone does not outlive it. **THE EFFECTS TAB'S SWITCH IS A THIRD DOOR, FOR BOTH
FAMILIES (the review; ruling 425)**: an `updateActiveEffect` hook carries a change of `disabled`
on a mirror status to its Zone, so switching "Exposed: Legs" or "Critically Hit: Arms" off there
closes the Zone, which takes the status away (through 0.40.0, for Exposed since 0.5.1, it left a
switched-off row and the Zone open); a write of the system's own that switches a row back on
finds the Zone agreeing and does nothing more. Each side checks before it writes. **A new door
to a mirror status goes through `setExposed` or `setCriticalEffect`, never a bare effect
write.** **The Torso (ruling 426)**: with the
Off-Guard prevented the Zone is not marked, the status is set back to what the Zone says, and
`SwDamage.apply` sets `critEffect` only when `setCriticalEffect` answers a marked Zone (through
0.40.0 the card printed a prevented effect); a Torso ALREADY marked asks for no second Off-Guard
(the review: it spent a preventer and said "Prevented" while the Zone stayed marked). **`migrateWorld`'s 0.40.1 step** gives the status to
world actors and unlinked tokens whose Zone was already marked; its gate names the version. **A
new release that adds a `migrateWorld` step adds `&& !needs("<version>")` to the gate, or the
step never runs.** **Screens**: `conditionZoneLine(id)` (`module/helpers/effects.mjs`) is the
Zone's own effect line, on the Effects tab's tooltip and the hover card
(`module/canvas/glance.mjs`, which lists Critically Hit statuses and still leaves Exposed's
out); `effectReadAs` tags a mirror status with nothing. Lang: `Condition.criticallyHit`,
`.criticallyHitHint`, the four `Condition.criticallyHit<Zone>`, `Action.recenterCritical` ("No
longer Critically Hit: {zones}."), `Damage.critEffect` ("Critically Hit:"),
`Audit.criticalOn|Off`, `Migration.criticallyHit`. **The build**
(`assets/lib/conditions_build.mjs`): `FAMILY_ROWS`, `familyRowOf(name)`; the record's `id` is the
family's (`exposed`, `criticallyHit`), `builtIn: true`, and its `takes` is `zone` whatever the
cell says, so the tables print "Critically Hit [Zone]"; a sheet with no Critically Hit row is ONE
WARNING (ruling 424; the committed sheet has none); a family row's Automation cell is NOT READ:
anything but `N/A` or a blank is the one ERROR; an Includes or a Takes other than Zone (a blank
among them) is a warning; each message has its row in `RULES` (`assets/build_report.py`), **the
two "carries no lines" errors filed ("Error", "Data") and never "Automation cell"** (the review:
the report drops parse_rules' "Automation cell" findings that are no Error, so in the Conditions
build and the content loop the message that stopped the build was on no sheet; the Exposed
row's had that fault since 0.33.0). The registry says a name that begins with a family's by what
it is, before it looks at the System cell. **The grammar document** has the two words in the `visible` table,
"A Zone's own state", the message rows and section 11's "Two rows describe four statuses
each". **Its section 5 block "What each Maneuver needs, and which the system runs (0.40.0)" was
found MISSING from the working copy at the review (in the 0.40.0 commit, removed by no tool of
the session) and was restored from the commit**, with Recenter's cell as this release has it; if
Mike took it out on purpose it goes again (`assets/open_decisions.json`). **Before a release's
grammar patch, diff `AUTOMATION_GRAMMAR.md` against HEAD and account for every hunk.** **Recenter's cell is `[VISIBLE bind or exposed or critically hit]` `[RESOLVE recenter]`**,
which replaces the 0.40.0 advice to take the block off. **Also in this commit**: the converter's
ring suggestion taken out (THE BUILD SAYS WHAT IS WRONG WITH WHAT IS WRITTEN, above), and the
`[MANEUVER ...]` message naming "a sheet of actions (a data/actions_*.xlsx workbook)". **The
repository's built files were not rebuilt** (they are from Mike's own content runs of the
evening): the build was proven in scratch (`git archive HEAD` plus the working tree's code), and
only the Grammar journal's source and the gitignored `packs/_source/index.json` were brought
across. His workbooks in progress, the Conditions sheet and the handbook among them, were not
converted, built, staged or written.

**0.40.0 (Mike, 2026-12-02; rulings 403 to 419): no `_Tree Index`, the `RESOLVE` word, and
`VISIBLE` in place of the old keyword.** Mike, of Strike's cell: "for native functions like Strike
and Cast, I think I should have a RESOLVE grammar ... That way it is explicit when an action uses a
built-in/native automation"; "remove the _Tree Index requirement ... Maintaining _Tree Index is an
unnecessary recordkeeping task"; and "I also want to change teh REQUIRES automation grammar with
VISIBLE... since that is what it really is doing, anyway". Planned first
(`dazzling-floating-simon.md`; his decisions by question: RESOLVE is for "anything that has complex
code that will not otherwise be fully specified in the Automation column", Exploration Activities
left for now; the general Posture rule gets the word `posture`; "REQUIRES is not only refused, but
removed altogether from the code, so in the future it may be used for a different purpose. VISIBLE
is required right away"; the words after it left alone; the four older talent workbooks moved once,
with the eleven Reaction cells written in the same pass; the 21 blurbs dropped; Armored Fighting's
Key Attribute Might; the roster's old `actions` block deleted). **One kind is new, `resolve`, the
twenty-eighth, with NO HOOK; one is renamed, `visible`.** **RESOLVE**: the words are one pure
module, `module/rules/native.mjs` (it imports `config/names.mjs` alone): sixteen Maneuver words
(strike, cast, move, step, crawl, rush, leap, squeeze, close, recenter, pass, gain-control, reload,
raise-a-shield, lower-the-visor, raise-the-visor) and eleven Reaction words (give-ground,
set-your-feet, sidestep, slip-the-line, drop-flat, parry, riposte, kneel-behind-the-shield,
deflecting-palms, intercept, posture), `readNativeWord`, `nearestNativeWord(written, prefer)` (every
word of both families is looked at), and **`nativeWordOf(item, family)`, the Item's own block, else
its name, with `declared` saying which**. The code says "native" because every kind's parse context
already carries a `resolve`, the resolver of a target's name. The kind
(`module/rules/kinds/resolve.mjs`; `RESOLVE` before `EFFECT` in `FEATURE_KEYWORD_LIST`) is a feature
block read on a Maneuver's own row (a Maneuver word) and on a Talent's own row (a Reaction word),
refused on the other and everywhere else; stored `{ kind: "resolve", what, name, family }`.
**THE SIX TABLES ARE ONE: `RESOLVERS` in `module/documents/maneuvers.mjs`**, word by word (`run`,
or `elsewhere` the line a row says when another act pays, `visible` the system's own conditions,
`characterOnly`, `raised`, `traits`); `BUILT_IN_MANEUVERS`, `PAID_ELSEWHERE`, `CHARACTER_BUILT_INS`,
`BUILT_IN_TRAITS`, `RAISED_BUILT_INS` and the engine's conditions table are gone, and the dated
paragraphs below name them as they were then. **Every reader goes by the word**: `nativeOf(item,
{ actorType })` in `module/rules/cost.mjs` (`{ word, name, declared, resolver, runs, elsewhere }`)
is asked by `SwItem##useManeuver`, `#performSubordinate` (which refuses a row the system runs for
ANYBODY), `paidElsewhere`, `costRoad`, the two censuses, `maneuverRow` and the Strike pills;
`findNative(actor, word, { anywhere })` in `module/helpers/content.mjs` (a declared row before a
named one, the actor's own before the Basic) is asked by Recenter's cost, Gain Control, Reload and
the Recenter Macro (`game.starwrought.findNative`). **Reactions** (`module/helpers/answers.mjs`):
`reactionKeyOf` (the Talent's block, else its name), `isGenericPostureFor` (`[RESOLVE posture]`,
else a free Reaction of the Defense's own Constellation), `postureDefenseOf`, `reactionRunBy`
(`declared`, `name`, `root`, `rule`), and **ONE REACTION TO A TALENT: a Root that declares a word
is that word alone and no longer carries its Training's grant** (`ownedReactions`, `postureRule`;
the review's one medium finding). **THE BLOCK WINS OVER THE NAME, AND A ROW WITH NO BLOCK IS STILL
RUN BY ITS NAME (ruling 416)**, because the shipped content was built before the word existed; the
Item window says so under As read (`runNotes`: by its name, its Root or the general rule, with what
to write; a second block; `posture` on a Talent of no Defense), and the build lists every such row
(`assets/lib/native_census.mjs`, `nativeCensus`, called by `build_foundry.mjs` before a source is
written: two blocks on a row, or a block on an Activity or an Endeavor, stop the build). **Ending
the name fallback is a later step that needs its own plan** (a world Item or a hand-made copy never
gains a block by itself). Cover the Angle has no word until it has code, and a spell needs none
(ruling 418). **VISIBLE**: the kind is `visible` (`module/rules/kinds/visible.mjs`, the pure
`module/rules/visible.mjs`: `readVisible`, `visibleWords`, `visibleFor`; the tab's reason code
`visible`; As read "listed while: ..."), every word after the keyword unchanged; **nothing in the
code reads the old keyword, not even to say what replaced it**, so a cell that still carries it is
told what any unknown keyword is told, and a stored rule of the old kind is an unknown kind (red,
ignored). The talent sheets' `Requires` column is something else and stays. In the dated
paragraphs below read the kind `requires`, `[REQUIRES ...]`, `module/rules/requires.mjs`, `readRequires`,
`requiresFor` and `ENGINE_REQUIRES` as `visible`, `[VISIBLE ...]`, `module/rules/visible.mjs`,
`readVisible`, `visibleFor` and the `visible` list of a `RESOLVERS` entry. **NO `_Tree Index`**:
`assets/xlsx_to_trees.py` has one classifier (`sheet_kind`): a `Talent` column makes a tab a
Constellation, an `Action Name` (Action, Activity, Endeavor) column a sheet of actions, `<Name>
Lore` that Constellation's Lore, `About` and a leftover index tab ignored. A Constellation is named
for its tab and listed in tab order (410); its Category comes from the workbook's file name (411:
ancestries, cultures, callings, skills, defenses, combat_styles, magic, martial; any other name
stops the build); its Key Attribute is its Root row's Attribute cell (412; blank is an error); a
group names its parent in a `Parent` column on its Root row (413). The Root's blocks are the ONLY
source of the chassis (`assets/parse_rules.mjs`): an Ancestry's Root with no `[VIGOR n]` is an
error, a missing `[SIZE]`, `[SPEED]` or a Culture's `[LANGUAGE]` a warning. Actions: each row's own
Type cell types it (any header containing "type"; `Action Name` and `Action Type` no longer
collide), its group is its Category cell else its tab; the actions index, `retired`,
`prior_languages` and the carry-over of a missing workbook's actions are gone (414), and the
converter warns which actions of the last build are on no sheet now. **A CONSTELLATION NEVER
LEAVES THE BUILD IN SILENCE (the review of the pipeline): its tab is the only thing that says it
exists**, so `damaged_header(ws)` makes two slips ERRORS on a tab nothing reads (a row above the
header row; a first row with a Tier column and no Talent column) and `trees_gone` names, in a
warning, every Constellation of the last `trees.json` that no tab is read as now (the twin of
`actions_gone`; a tab deleted on purpose is named once). A tab named `<X> Lore` is Lore by its
NAME unless its first row is wholly a header (Talent, Tier and Effect; or a name column and
Effect). `named_for_content(fname)` keeps a workbook named `talents_...`, `actions_...` or for a
Category from being read as the equipment or the Conditions workbook (`is_equipment_workbook` and
`is_conditions_workbook` take the file name; the full run, both one-workbook runs, the style check
and the red-cell tool pass it). A hidden tab is read like any other. The converter keeps the
bracketed chassis facts of an Ancestry's `meta` from the last `trees.json` until `parse_rules`
rewrites them, as it keeps the roster record's facts, so a parse that stops leaves both whole.
**A new converter message needs its `RULES` row ABOVE any older row whose pattern it would match**
(the Constellations' "of the last build ... on no sheet now" sits above the actions' row). **Kept
by fixed lists in `build_foundry.mjs` (415)**: `LEGACY_ACTION_KEYS` (nine Maneuvers keep the compendium id their old
roster row gave), Parry and Intercept ship no action document, and the Rules Reference journal's
Recenter, Gain Control and Close rows are read from the sheet rows. `assets/index_sheets.py` and
`assets/make_maneuvers_xlsx.py` are deleted, the index analysis left the build report, the roster's
`actions` block is deleted (a copy in `backup/pre-0.40.0/roster.json`), and the red-cell tool reads
a workbook by the converter's classifier, so the three new actions workbooks are checked.
**`assets/migrate_tree_index.py` is the ONE-TIME write** (dry run unless `--write`; `--data`,
`--backup`, `--no-reactions`): on `talents_combat_styles`, `talents_defenses`, `talents_magic` and
`talents_martial` it wrote each Root's Attribute, a `Parent` column, an `Automation` column with
the eleven `[RESOLVE ...]` cells on Evade, Guard and Melee, and removed the index tab, with the
originals in `backup/pre-0.40.0/`. **The grammar document's gate** (`build_all.mjs`) holds every
RESOLVE word to a table row of the `resolve` section. **In the repository's built files only this
moved** (no workbook in progress was converted): the web app and the compendium docx (the roster's
Maneuver tables gone, the Magic table's About column gone, the Reaction table now lists Parry and
Intercept), and the pack sources (six empty action folders deleted, the Rules Reference journal's
three rows, the Recenter Macro, the Grammar journal); `trees.json` and `actions.json` keep their
content until the next content build, which is when the new tab order and the dropped blurbs
appear. His workbooks in progress, the Conditions sheet and the handbook among them, were not
converted, built, staged or written.

**0.39.0 (Mike, 2026-11-19; rulings 393 to 402): durations in rounds, counted from when they are
applied, and a Condition's value that drops.** Mike, of Frightened's "It does not yet drop by 1
at the end of each round: lower it by hand", then: "there are going to be many talents and
abilities with various durations... whats the best way to use an elegant system to accomodate
them all?" A survey of the sheets first, then planned (`dazzling-floating-simon.md`; his
decisions by question). **MIKE'S RULES, STANDING: (1) a duration is written ON THE LINE, after
`UNTIL:`, never in a column and never as a block of its own ("what if there are two effects but
you just want one to reduce?"); (2) "durations like opportunities and rounds are always counted
when it was applied. So if someone was 3rd in initiative, and the effect lasts for 1 round, it
will last until their first turn in the next round": THERE IS NO ROUND'S END AND NO ROUND'S
START AS AN ENDING, and he is rewording the sheets' "end of the round" as "for # round(s)"; (3)
"any time a condition or effect changes, it should show in chat, just like when other things
change": A NEW TIMED CHANGE SAYS ITS LINE AND IS NEVER SILENT.** **No kind, tag or hook point
is new.** **The grammar** (`module/rules/operators.mjs`): `readUntil(text, { edges, drops })`
reads `<N> round(s)` (1 to 99; `for 2 rounds` and `for the next 2 rounds` too) as `{ who:
"round", n }` wherever a window is read (after `UNTIL:` on APPLY and GIVE, as an ALTER's
duration VALUE), and, with `drops`, `each [<N>] round(s) -<k>` as `{ who: "round", n, step,
each: true }`; `readRounds` tells every near miss what to write, the retired round's end first;
a Condition's row is told its ONE shape for anything else (`dropShape`); `untilWords` says "for
2 rounds" and "its value drops by 1 each round". `readComponent` (`module/rules/effects.mjs`)
lets `UNTIL:` follow `CHECK`, `SKILL`, `ATK`, `DEF`, `INIT` ON A CONDITION'S ROW alone
(`CONDITION_DROP_TAGS`, `drops`), skips the `UNTIL` of a tag that row does not read (the grammar
refuses the tag), and `componentAsBlock` answers a component written as a line of its own
(`[EFFECT UNTIL: ...]`, `[UNTIL ...]`); `kinds/bonus.mjs` stores `until` on the rule ONLY WHEN
SET (a rule with none is stored as it was), refuses a plain window on a Condition's row
(ruling 402) and the drop off a Takes-N row. **The clock is `module/rules/clock.mjs`, pure,
importing nothing**: a STAMP `{ combat, anchor, init, since }` (the Combat, the Combatant whose
Opportunity was running, that fighter's Initiative, the round); `momentIn(combat, stored)` (the
moment now, or a stored one of the same Combat; `rules/scene.mjs` hands it on and has
`encounterMoment()`); `standIn(stamp, order)` (the anchor while it is in the fight, else the
next after its place, ties by id and the unrolled last as Foundry sorts, wrapping to the top;
null with nobody); `roundsPassed(stamp, change, order)` (`{ began, round }` counts only for the
stand-in and only in a round later than `since`; `{ roundEnded }` is the last resort; a rewind
counts nothing, a jump counts the difference). **A WINDOW IN ROUNDS** is `{ who: "round", n,
anchor, init, since }` (with `combatant: null, begun: 0`) on a pending result or an applied
Effect, under keys of its own, and is NEVER WRITTEN WHILE IT RUNS (`roundWindowOver`; `settle`
in `rules/given.mjs` answers "keep" or "expire" alone for it); `normalUntil`, `pendingEntry({
..., moment })`, `pendingWindowWords`, `appliedWindow(until, { ..., moment })` and
`sameApplication` (the stamp is part of what an application is) each have the branch; the two
older shapes are stored and settled exactly as before. **THE MOMENT IS THE MANEUVER'S USE
(ruling 400)**: the check card keeps it (`flags.starwrought.given.moment`, `.applies.moment`;
`cfg.moment ?? encounterMoment()` in `dice/check.mjs`), a check request keeps it
(`record.moment`, handed to `resumeCheck`'s config and to the adversary's result card), and
`applyLinesTo({ moment })` / `applyGive` count from it; a window of Opportunities is still
counted from the press. **A CONDITION'S OWN CLOCK** is `flags.starwrought.clock` on the
Condition's effect: the stamp, `count` and `holder` (the Combatant the creature fights as).
`fadeOf(rules)` says what its row asks (`{ every, step }`); `conditionClockFor(actor, id,
stored)` (`documents/actor/conditions.mjs`; the Combat by MEMBERSHIP, `fightOf`) stamps it as
the Condition goes on, is RAISED or is switched back on, in `#writeCondition` and in two hooks
of `starwrought.mjs` for the paths that bypass it (`preCreateActiveEffect` for the token
palette, `preUpdateActiveEffect` for the Effects tab's switch). `settleConditionClocks`
(`rules/effects-state.mjs`) sweeps the FIGHTERS of the Combat on each one's responsible client:
a clock that is not running there (`clockRuns(clock, combat, holders)`: another Combat's, or a
holder that is no longer one of the creature's Combatants, so a creature that left the tracker
and came back starts again) is stamped with the fighter whose Opportunity just ended, never on
a round's end alone; the dead lose their clock; `tickFade` counts; and the value is lowered by
`setCondition(id, null, data, { drop, from })`, decided INSIDE the write queue and only on the
clock the tick was worked out from (`sameClock`). **ONE CLOCK TO A CONDITION (ruling 398)**:
`N` is one number, every `-N` line follows it, and `assets/lib/conditions_build.mjs` stops the
build on two lines that disagree (`fadesDisagree`), warns on the same drop twice and on a drop
on a row marked System. **THE CLOCK'S ONE ENTRY is `settleGivenResults(combat, change, { sink
})`**: `{ ended, round }`, `{ began, round }` or `{ roundEnded }`; it runs the Bind's windows,
the applied Effects, the Conditions' clocks and the pending results. `onTurnChange`
(`documents/combat.mjs`) hands it the rounds, `endRound(combat, round, sink)` runs it ONCE for
the round's end, and `settleLoneStep` / `onStepSocket` pass `combat.round`. **A new thing that
counts time joins that sweep.** **WHAT THE CLOCK SAYS (ruling 396)**: every sweep puts a PLAIN
line in a sink (`timedLines()`, `sayLine(sink, actor, text, { from, open })`), and the caller
posts (`postTimedLines`, which imports `documents/cards/timed.mjs` only when there is something
to say, so `effects-state.mjs` still loads in Node; `withSink` posts in a `finally` for a sweep
called alone; `onTurnChange` makes one sink for the whole turn change). One card for each
creature and audience (`flags.starwrought.kind: "timed"`, "As time passes" / "The encounter
ends"). Said now, silent through 0.38.0: a Condition's drop, an applied Effect's or Condition's
window closing (rounds or Opportunities), a pending result expiring unused, the Gain Control
Off-Guard, a Posture's Exposed Zone at the round's end (`clearPostureExposed` returns the
Zones), and at the encounter's end all of those and the custom effect rows of duration
"encounter". `goneWords` says "is no longer" for a Condition, "loses" for a named Effect, and
"still counts as" when the creature has the Condition another way (`stillCounts`, through
`conditionSetOf`). **WHO SEES A LINE (ruling 401) is `audienceFor`, pure, in
`effects-state.mjs`**: the audience of the card that put the thing on (`from`: the GM alone
for a blind roll, the whisper and the author for a whispered one), the GM alone for a hidden
token (asked of the fights' own tokens), the table for a thing the token shows (`open`), the
owners and the GM when the card is gone and the token does not show it, else `tableFor`.
**LEFT QUIET, and told to Mike**: a raised shield coming down, the "(used)" marker lapsing, a
Condition toggled by hand on a token and a death (the last two are the next release, by his
choice). **SLOWED AND STUNNED ARE NOT IN THIS RELEASE**: neither has a line to carry an `UNTIL`
(the next word would be something like `[EFFECT ACTIONS: -N; UNTIL: each round -1]`). **The
release carries the code alone**: Frightened's cell (`[EFFECT CHECK: -N condition; UNTIL: each
round -1]`) and its reworded Effect are printed in the 0.39.0 changelog entry for Mike to
paste, and until he saves it nothing drops. **The Conditions sheet was built as he saved it**
(Notes cells alone had changed: "Hard-coded"): 26 Conditions, 13 rules on 9 rows. His four
workbooks in progress were not converted, built, staged or written.

**0.38.0 (Mike, 2026-11-19; rulings 385 to 392): a Condition may take a Defense away, the
`CANNOT` word, for Grabbed.** Mike: "Grabbed currently is hard-coded to 'cannot Evade' ... I
would like to make that an automation grammar to prevent the use of a Defense." Planned first
(`dazzling-floating-simon.md`; his decisions by question: the word is CANNOT; Grabbed keeps
taking Evade away, by its row, and he pastes the line; in the Combat window an unusable Defense
is DISABLED). **The `cannot` kind, the twenty-seventh, has NO HOOK POINT**
(`module/rules/kinds/cannot.mjs`; `cannot` in `EFFECT_TAGS`, `CONDITION_ROW_TAGS` and
`EFFECT_KINDS`): `[EFFECT CANNOT: <Defense>]`, read ON A CONDITION'S ROW ALONE, one of the four
Defenses by name (`defenseKeyOf` in `rules/check.mjs`), no component; stored FLAT, `{ kind:
"cannot", defense, name }`; As read "cannot use Evade". **What was written decides the message,
never the number of commas** (`wordsOf`: `move, step` is "not read yet", `evade guard` is "one
Defense to a line", a value first and a Defense with words beside it have messages of their
own). The kind's file imports nothing that reaches the registry. **The reader is
`module/rules/cannot.mjs`**: `unusableDefenses(actor)` answers, for each of the four Defenses,
the id of the Condition that takes it away, or null (Condition carriers alone through
`rulesOfKind`; an "against X" carrier passed over; `reasonOf(item, held)` walks the creature's
own set up to the Condition it HAS, ruling 392). **IT RUNS INSIDE BOTH DEFENSE PASSES AND NEVER
THROWS.** The two passes (`prepareDefenses` in `data/character/defenses.mjs`, the npc model in
`data/actor.mjs`) write its answer onto `system.defenses[key].unavailable` for ALL FOUR
Defenses, where every reader of an unusable Defense already looked, each generic over the key;
`unavailableEvade` and `heldConditions` are gone from `data/character/shared.mjs`. **THE ROW IS
THE WORD (ruling 386; ruling 329's rule): a Condition whose row carries no `CANNOT` line takes
no Defense away, Grabbed included. THE OLD RULE IS A GUARD** (`EVADE_BY_HAND` in
`rules/cannot.mjs`): Evade while Grabbed or Restrained stands for each of the two only while
THAT Condition has no row (the Conditions file could not be read). **IT IS ABOUT ANSWERING**
(ruling 389): an attack, or a Maneuver's check read against the Defense; nothing outside an
answer reads `unavailable`, so the Wind check, the default Initiative, a Search and a Defense
rolled from the sheet never ask. **One rule for "may this Defense answer"** is in
`helpers/answers.mjs` (pure): `unusableReason`, `usableAnswers` (with NONE usable every one
permitted stands, basic and alone, ruling 390) and `refusedDefense`; `legalAnswers` offers no
Reaction and no Posture on an unusable Defense and `isLegalAnswer` refuses a refused one, so
the Combat window and the coordinator cannot disagree. **The Combat window**
(`apps/combat-prompt.mjs`, `templates/apps/combat-prompt.hbs`): the option is `disabled`, with
its OWN number (`#basicThreshold` with `[d]`); a draft whose Defense became refused is cleared
with its answer and Zone; the window redraws on `createActiveEffect`, `updateActiveEffect` and
`deleteActiveEffect`, by a timer; **`#onCommit` reads the draft BEFORE `this.render()`** (a
render prepares its context at once, and that clears a refused draft). **The coordinator**
(`combat/attack-coordinator.mjs`): `#commitDefense` refuses with the reason `unusableDefense`
(`STARWROUGHT.Attack.unusableDefense`). **AN ANSWER IS JUDGED ONCE, AT THE REVEAL, AND STANDS
(ruling 391)**: `defenseThresholdFor({ ..., frozen })` in `documents/actor/defense.mjs`; frozen,
the Defense, the Reaction and the Posture stand as given (no move off an unusable Defense, no
Head Wound drop, no "Talent since removed" drop) and only the numbers are read as they are
now. `#reveal` reads UNFROZEN and stores the Reaction and Posture only if the read kept them,
with the note, which the attack card now prints (`revealed.note`; `combat/attack-card.mjs`,
`templates/chat/attack-workflow-card.hbs`); `#thresholdFor` hands `reaction` and `posture`
back; `#resolvePairing` and `thresholdForCard` (a reroll) read FROZEN with the one Defense
permitted, and a card with no Defense a reader knows is read as `resolveAgainst` reads it (the
Reaction's own Defense, else Evade). **A new caller that reads a Threshold for an answer
already revealed passes `frozen: true`.** Mended with it, older than the release: the note was
stored and printed nowhere; a Reaction or Posture on a Defense that moved was still revealed,
charged and its Zone Exposed; a reroll moved to Awareness (all four Defenses were permitted);
the warned option printed the other Defense's number; a Head Wound between the reveal and the
die took the Reaction's +2 off while it was still charged; a request card naming two Defenses
is redrawn when a Condition moves on its target. **The sheets** mark an unusable Defense
(`cannotTip`, `sw-defense-cannot`; `overview.hbs`, `npc-statblock.hbs`). **The build**:
`assets/lib/conditions_build.mjs` warns when no `CANNOT: evade` line reaches Grabbed or
Restrained (asked of what each counts as), and when a `CANNOT` line sits on a Condition that
takes X (it reaches everyone); their rows in `RULES` are filed under "Automation" and sit ABOVE
the older rows that hold the word "cannot" (the table is case blind, first match wins); the
red-cell tool's hints come before the immunity hints and tell a misspelt Defense "did you
mean". **GRABBED'S LINE IS IN HIS SHEET** (he pasted `[EFFECT CANNOT: evade]` at 20:11 on
2026-11-19, before the commit), so Grabbed and Restrained take Evade away as they did; a sheet
in which no such line reaches them has lost the rule, and the Conditions build warns every
time. **The Conditions sheet was built as he saved it at 20:11 on 2026-11-19**: 26 Conditions,
13 rules on 9 rows; Grabbed carries its line; Heedless carries its `COST` line (he pasted
it) and a reworded Effect; Controlled and Controlling write `[X]`. His four workbooks in
progress were not converted, built, staged or written.

**0.37.0 (Mike, 2026-11-19; rulings 375 to 384): a Condition may raise what a thing costs, the
`COST` word, for Heedless.** Mike, of the Heedless row ("Maneuvers with Concentrate take 1 extra
action"): "how should we automate Heedless?", then "Yes, plan it". Planned first
(`dazzling-floating-simon.md`; his decisions by question: a raised cost that reaches three is
Prepared, by the book; a free Maneuver costs ❶; Recenter, which carries Concentrate, costs ❷; a
Condition's row only). **The `cost` kind, the twenty-sixth, has NO HOOK POINT, as `ignore` has
none** (`module/rules/kinds/cost.mjs`; `cost` in `EFFECT_TAGS`, `CONDITION_ROW_TAGS` and
`EFFECT_KINDS`): `[EFFECT COST: <n>; IF: TRAIT(<Trait>)]`, read ON A CONDITION'S ROW ALONE, a
whole number 1 to 6 (`COST_RAISE_MAX`), exactly one `TRAIT(...)` named by one word, every other
component refused; stored FLAT, `{ kind: "cost", value, trait, name }`. **On a COST line
`TRAIT(...)` is the thing being USED** (the effect reader stores a trait the same after `IF:` and
`IFT:`; the kind decides what it is about). **THE KIND'S FILE IMPORTS NOTHING THAT REACHES THE
REGISTRY** (`syntax.mjs` and `operators.mjs` alone), and **the reader is `module/rules/cost.mjs`'s**:
`costRaise(actor, traits)` reads the actor's rule index, which is the engine's, the engine imports
the registry and the registry imports the kind, so with the reader in the kind's file an import of
it before the registry threw "Cannot access 'cost' before initialization" (the review; both
readers; the self-test imports each of the two files first, in a process of its own;
`kinds/ignore.mjs` has had that shape since 0.15.0 and loads only because the engine is reached
before it: stated, not changed). `costRaise`: Condition carriers alone, one carrier once (its
largest matching line), carriers added (ruling 381), an "against X" carrier passed over, a stored
value above the ceiling read as the ceiling; `carriesTrait` wants the trait written ALONE
(`traitGroups`: a trait written "A or B" is neither, ruling 384); `raiseWords` ("Heedless +1") is
for a spend's label and `raiseReason` ("Heedless: Concentrate takes 1 extra action") for a card's
line. **WHAT A RAISE REACHES IS THE SAME MODULE**, asked by the charge, the sheets and the build so
they cannot disagree: `costRoad(item, { actorType, owned })` names the road a Maneuver's cost
takes, in the order `SwItem##useManeuver` takes them (`builtin`, `recenter`, `use`, `elsewhere`,
`reaction`, `passive`, `row`), and `rowRaise` raises on `row` and `recenter` alone; `raisedCosts`;
the build's `costCensus` and `builtInTraitNotes`; `paidElsewhere`, which MOVED there from
`documents/item.mjs`. **A new road through `##useManeuver` needs its line in `costRoad`.** **The
raise is added in `##chargePlan` alone**, at its two `picked: true` answers, so a row that method
never charges is never raised by construction (a passive row, a Reaction, one paid elsewhere); the
plan carries `n` (what is paid), `listed` (the row's own cost for this use, the VERSION) and
`raise`. **`IF: COST(<n>)` READS THE VERSION, NEVER A RAISED PRICE** (ruling 380): `##applyCost`
answers `listed`, `actor.prepare({ listed, note })` stores `listed` beside `cost` in
`system.actions.preparing` (free-form, no migration) and `finishPrepared` hands `listed` back as
`paid` and `cost` as `charged`, which only the Finish card's glyph reads; an APPLY line's As read
says "when the 1-action version is used" (`ruleWords` in `rules/applied.mjs`). NOT raised, on
purpose: `##useWithRules` (a row with a use rule; it has no Prepared branch), the Reaction branch,
a `partOf` use, Strikes, Casts, movement, the built-ins but Recenter. **The price is settled at
the click**: a request waiting on its target and a Prepared Maneuver keep the price they began
at. **Recenter** pays in its own code: `SwActor#recenterCost({ item })` reads the row's traits
(the row the built-in hands in, `BUILT_IN_MANEUVERS.recenter: (actor, item) => actor.recenter({
item })`, else `findManeuver(actor, "recenter")` in `helpers/content.mjs`, which MOVED from
`item.mjs`), and only when no row can be read do `BUILT_IN_TRAITS` (`documents/maneuvers.mjs`)
stand in, which the build holds to the shipped row; `RAISED_BUILT_INS` names the built-ins that
ask. **The raise goes wherever the cost goes** (ruling 382): `##chargePlan` pays nothing outside
an encounter or with `trackActions` off, and Recenter's `spendActions` pays in an encounter
whatever the setting, raise included. **Saying why**: the reason is folded into the spend's LABEL
where the plan is settled ("Seek ❷ (Heedless +1)"), so it reaches the GM's leave card, the spend
and overspend cards and a check's `request.label`; the Maneuver's own card (the no-check path),
the Prepared card (`note`) and Recenter's card carry `STARWROUGHT.Cost.raised`; a check card's
subtitle and a request card's head (`glyph`) show what is paid; **an actor whose spends are not
announced (a GM's adversary) has no spend card, so its Maneuver's own card carries the reason
line whatever `announcesSpends` says and its check card's subtitle carries "(Heedless +1)"**.
**The cost picker** (`apps/cost-picker.mjs`, `pickCost({ extra, why })`) shows each version with
its price ("❶ for ❷"), says Prepare by the price, and ANSWERS THE VERSION. **The sheets**
(`helpers/situation.mjs`): **`shownRaise(actor, item, { owned, tracking })` is what a sheet
shows, `rowRaise` and nothing for a `row` while `trackActions` is off** (the charge then never
asks; Recenter's stands), asked by `situationOf(actor).raiseOf` and by the adversary sheet's
`raiseByItem`; `statusOf(item, situation, { owned })` answers `raise`, `maneuverRow(item,
{ extra })` hands the raised costs to the pure `maneuverStatus`, `raiseMark` is the "+1" and its
tooltip; `#maneuverSignature` carries the raise; `recenterButton` (`helpers/actor-context.mjs`)
is both sheets' Recenter button. **Messages**: `APPLY: prone; COST: 2` is told to write `IF:
COST(2)`, after `APPLY` and `REMOVE` alone, the two tags that read the condition
(`readComponent`); `TRAIT(A, B)` on any line is told one trait; `COST: 1,` is refused; `COST(<n>)`
is said everywhere to be the version used. **The build**: the COST census in
`assets/build_foundry.mjs` (a trait no shipping Maneuver carries outright, or only rows that cost
no actions; a trait carried by something the raise does not reach; a basic row read as used from
the compendium), its rows in `RULES` BEFORE the immunity rows (whose patterns a COST message would
match), and the red-cell tool's hints told apart by the tag's own opening words. **A WARNING of
the `parse_rules` or `build_foundry` step must not be filed under "Automation cell" in `RULES`**:
the report puts the Red cells analysis in the place of those steps' "Automation cell" findings,
and that analysis lists failures only (the review: three older warnings were never on the Issues
sheet; they are "Automation" now). **The release carries the kind alone**: Heedless's cell is
`N/A` in the sheet and is printed in the 0.37.0 changelog entry for Mike to paste. **The
Conditions sheet was built as he saved it at 16:58 on 2026-11-19**: 26 Conditions, 11 rules on 7
rows, Frightened the one line, Grabbed reworded. His four workbooks in progress were not
converted, built, staged or written.

**0.36.0 (Mike, 2026-11-19; rulings 366 to 374; 372 to 374 are the rest change folded into it,
under Load Strain above): a bare `CHECK` reaches every roll, and `SKILL`
is the narrow word.** Mike, of Frightened's three lines: "is this redundance ... Since Defense
rolls/thresholdes and Attack rolls/thresholds are checks too?", then "Can't CHECK include ALL
rolls/thresholds, but ATK and DEF just mean attack checks and defense checks respectively?"
Planned first (`dazzling-floating-simon.md`; his decisions by question: every roll and Threshold;
lines of one Condition or Talent that meet on a roll count once, the stronger; `SKILL` for the
narrow meaning). **One tag is new, `SKILL`; no kind and no hook point is.** **Two scopes**
(`SCOPES` in `module/rules/kinds/bonus.mjs`; `scopeReaches(slug, kind)` the one test): the NEW
scope `rolls` (`check`, `initiative`, `attack`, `defense`; name "every roll and Threshold") is
what a bare `[EFFECT CHECK: ...]` parses to; the scope `checks` (`check`, `initiative`; now named
"Skill checks") is UNCHANGED and is what the bare tag `[EFFECT SKILL: ...]` parses to. **A STORED
RULE KEEPS THE MEANING IT WAS READ WITH** (ruling 369): a rule stored before 0.36.0 with
`to.slug: "checks"` behaves as it did and becomes `rolls` only when its cell is parsed again (a
content build, the Conditions build, a world Item's Automation box saved); `summary()` names a
scope as `SCOPES` knows it now, so such a rule reads "to Skill checks". `SKILL` takes no
descriptor (told to write `CHECK: ..., <target>`); `skill` written as a `CHECK` target is told
the tag; a scope word as a target is refused, `rolls` included, in `bonus`, `give` and
`substitute`. `skill` is in `EFFECT_TAGS` AFTER `check` (the grammar names a kind by its first
tag), in `MODIFIER_TAGS` (`module/rules/effects.mjs`) and in `CONDITION_ROW_TAGS`
(`module/rules/syntax.mjs`). **ONE CARRIER IS ONE CIRCUMSTANCE** (ruling 367): the `bonus`
hook's `source` is `rule:<carrierKey>` (it was `rule:<carrierKey>:<target slug>`), so
`resolveModifiers` keeps the strongest bonus and the strongest penalty of ALL of one Talent's or
one Condition's lines that reach a roll; through 0.35.1 two lines to different targets that
reached one roll both counted. This holds on every path because every consumer resolves the
UNION of what the Defense pass stored and what the moment adds (`dice/check.mjs`,
`dice/check/modifiers.mjs`, `dice/check/dialog.mjs`, `documents/actor/defense.mjs`, the npc
model, `npcInitiative`, `weaponNumbers`, `checkShift`); **a new consumer must do the same, and
never add a resolved total to separately resolved lines of the same carriers.** **AN EVERY-ROLL
LINE IS COUNTED ONCE BECAUSE THE DEFENSE PASS FOLDS IT IN**: `prepareDefenses` asks `kind:
"defense"`, which `rolls` reaches, so the line is in each Defense's stored modifiers, and a roll
that rolls those (a Defense roll, a Defense rolled as a check, an Initiative with Awareness)
asks `momentOnly`, which drops a static line. A scope that does not reach `defense` (`checks`)
is not stored there and stays out of those rolls, which is `SKILL`'s quirk, kept from the old
bare CHECK. This settles the wide half of ruling 222's open question (ruling 370). **Mended
with it**: `callHook` in `module/rules/engine.mjs` asks the second look as the Defense pass
asked (`kind: "defense"`, no Item, `staticOnly`), so a one-roll custom effect or a Skip is
spent only by a roll whose Defense number held the line (a static line to Skill checks was
spent by a Wind roll through 0.35.1); `conditionalDefenseRules` in `module/apps/actor-sheet.mjs`
lists any scope that reaches `defense`; `weaponNumbers` (`module/helpers/actor-context.mjs`)
asks `ruleModifiers(...staticOnly).applied` for a character, so a Talent's standing attack line
is in the weapon row's number; the npc model's `defenses[key].conditions`, `attackModifiers`
and `checkNumber().conditions` hold what COUNTED (`resolveModifiers(...).applied`); `source`
rides on a roll's `extras` and a kept road roll's `modifiers`. **The build**:
`overlappingLines(rules)` in `assets/lib/conditions_build.mjs` and ONE warning for a Condition's
row whose lines of one sign reach one roll ("A Condition counts once on a roll, so only the
stronger ..."), in place of the two "takes both" warnings; its row is in `RULES`. A Talent's
cell gets no such warning. **Not built**: `prepareDefenses` passes no `rank`, so a static line
with `IF: RANK(roll ...)` never holds on a Defense: such a line reaches checks, attacks and an
Initiative rolled with a Skill, and the kind WARNS at parse (`context.warn`) for a bare `CHECK`
and for `DEF`. **What the review of 0.36.0 added (two readers, seventeen findings, two medium),
and a later change must keep**: **SYNC CONTENT NEVER PARSES A CELL** (it passes `swBuilt: true`
with each source document it writes, pack documents and owned copies alike, and
`SwItem#_preUpdate` then leaves the `system.rules` the build parsed; through 0.35.1 it parsed
the text again under the running grammar for every Item the sync wrote, so a client newer than
the pack sources changed the meaning of whichever copies it happened to write; a world Item is
parsed again only when the TEXT of `system.automation` is in the change, a custom effect row
when its text or its label changes, `prepareEffectsUpdate`); `roadRoll` hands `source` back
out of the record; `SwCheck.resolveAgainst` puts `listed` on its result (the die's lines and
the pairing's less what their shared source set aside), which the card prints, while
`modifiers` and the flags stay the die's lines and then the pairing's, which a reroll splits
by position; `callHook`'s second look passes `rank: undefined`; a message that says what to
write prints the value AS WRITTEN (`written` in `bonus.mjs`: `-N`, never the sign it is stored
as); a comma with nothing after it (`CHECK: 1 situation, `) is refused in `effects.mjs`, since
with no target the line would read as every roll; a tag in a block of its own (`[SKILL 1
situation]`, `readBlock`) and a tag inside EFFECT with its colon lost (any tag, `grammar.mjs`)
are told what to write, and `highlight_automation.py` has the hint; `overlappingLines` returns
`covers` (one of the pair is a bare `CHECK`) and knows a scope beside a named target and every
Defense or Awareness beside `INIT`, and the build's "can go" clause is printed only for a pair
a bare `CHECK` covers (a `SKILL` line does not reach the default Initiative, so an `INIT` line
beside it is not spare). **Stated and not built**: a set-aside line still files its `LIMIT`
mark, and a ticked claim weaker than a standing line of the same carrier is spent for nothing.
**The smoke test no longer pins the wording of a Condition's row** (`assets/smoke_test.js`): it
failed the day Mike reworded Fatigued, and the sheet is the only authority for that text.
**The Conditions sheet was built as Mike saved it at 14:44 on 2026-11-19** (`build_all.mjs
--conditions`): 26 Conditions, 13 rules on 7 rows; Deafened carries `[EFFECT IMMUNE:
TRAIT(Auditory)]` and Includes Off-Guard (his edit); Bound writes `[X]`; Frightened's three
lines were read again, the middle one now `rolls`, the numbers the same, and the build says
the `DEF` and `ATK` lines can go. The two Talent cells (Contract Literate, Jack of All Trades)
are printed in the 0.36.0 changelog entry for him to change; their stored rules are still the
narrow `checks`.

**0.35.1 (Mike, 2026-11-19; rulings 361 to 365): `[X]` in a Condition's text is the creature it
is about.** Mike, of Bound's "Your implement is in a neutral Bind with X's": "should we make it
some sort of variable? like $bind_partner?", then "There might be a day where I want to just
have an "X" somewhere though ... since we use brackets for automation, how about [X]". Planned
first (`dazzling-floating-simon.md`; his decisions by question: the reference tables print `[X]`
as typed, nobody named reads "that creature", only `[X]` this release). **It is TEXT, not
grammar: no kind, tag, word or hook point is new, and the Automation cell never reads it.** On a
row whose Takes is X the Effect (or the Description) writes `[X]`; a bare X is a letter and is
never touched. **The pure half is in `module/config/conditions.mjs`** (in the barrel):
`CONDITION_TEXT_X`, `conditionTakesCreature(id)` (the row's Takes is X; a built-in with no row
takes none), `hasConditionTextX(text)` and `fillConditionText(text, { x, fallback })`, which
fills every `[X]` with the name, else with the fallback given a capital where the placeholder
begins a sentence or a paragraph, and escapes nothing (the caller escapes the filled text).
**Who X is** is `conditionCreature(actor, id, effect)` in `module/helpers/effects.mjs` (ruling
364): for `bound`, `controlling` and `controlled` the Bind partner
(`fromUuidSync(system.bind.partnerUuid).name`, as `bindContext` names it, and only while the
Bind's state is that Condition's, so one toggled by hand names nobody); for any other row that
takes X (Wrong-Footed) the applied record on the Condition's own effect (`appliedOf(...).byName`;
`ownEffectOf` finds the effect when the caller has none). `conditionTexts(actor, id, effect)`
returns both texts filled, with `STARWROUGHT.Conditions.unnamedCreature` ("that creature") as
the fallback (`Conditions.thatCreature` is the longer phrase of the "Counts as ... against"
line). **Two screens show a Condition's text for one creature and both go through it**:
`conditionInfo` (the Effects tab's tooltip) and `glanceData` in `module/canvas/glance.mjs` (the
hover card and the LIMITED sheet), each filling BEFORE it escapes. **Every reference table prints
the text as typed** (`listedRows`, `pageRows`, the web app, the docx): nothing there changed.
**A new reader that shows a Condition's text for one creature calls `conditionTexts`; one with
no creature in mind prints `conditionEffect` as typed.** `buildConditions` in
`assets/lib/conditions_build.mjs` warns, and never fails, on a row that takes X and writes a
bare X with no `[X]` anywhere (`BARE_X`; the form of every such row through 0.35.0; quiet once
the row has one `[X]`) and on `[X]` in a row whose Takes is not X; both have rows in `RULES`.
**The release carries the code alone**: the four cells (Bound, Controlled, Controlling,
Wrong-Footed) are printed in the 0.35.1 changelog entry for Mike to paste, his sheet still
writes the bare X, and until he saves it the Conditions build warns on three rows and the
tooltips read as before.

**0.35.0 (Mike, 2026-11-19; rulings 350 to 360): immunity to a trait, and the Conditions sheet's
two texts.** Mike, revising `data/conditions.xlsx`: "I am changing the name of the "Description"
column to "Effect", and added a "Description" column for flavor text, to bring it in line with
other spreadsheets. I am changing the name of Blind to Blinded. For automation, I want to add an
automation to make the person immune to attacks/spells/effects/etc. with the Visual trait. We
already have [IMMUNE] in automation grammar, so should we extend it to allow for adding of
Traits in there?" Planned first (`dazzling-floating-simon.md`; his decisions by question: the
line is `[EFFECT IMMUNE: TRAIT(Visual)]` and a Condition after `IMMUNE:` stays a bare word;
immunity stops Maneuvers and attacks; say it and go on; on an attack the attacker's own side
stands as rolled; the flavor in the journal and on the sheet; a Condition's row only). **No kind
and no hook point is new.** **The two texts**: the sheet's columns are Condition | Takes |
Description | Effect | Includes | Automation | System | Listed? | Icon | Notes; **Effect is the
rules text and is required** (a sheet with no Effect column is a converter error that says what
to rename, never a guess), **Description is one line of flavor**. `CONDITION_COLUMNS` and
`parse_conditions_workbook` in `assets/xlsx_to_trees.py` stage both; `assets/lib/conditions_build.mjs`
(`textsOf`, `listedText`, `listedRows`, `registryRows`) writes each record of
`assets/conditions.json` with `description` (the flavor) and `effect`, keeps the roster's
`conditions` block at two slots (`[name, effect]`, so the web app, the docx and the smoke test
read what they read before), and reads a record of the older one-text shape as Effect with no
flavor; the registry record (`module/config/conditions.mjs`) holds `effect` and `flavor`, and
**`conditionDescription` is gone for `conditionEffect(id)` and `conditionFlavor(id)`**, so a
reader that was missed fails at import. The flavor shows in two places: `conditionInfo` in
`module/helpers/effects.mjs` (the Effects tab's tooltip: flavor in `<em>`, then the Effect, each
escaped) and `conditionPageRows` in `assets/build_foundry.mjs` (the Rules Reference journal's
Conditions page, built from the registry rows, with a warning when they and the roster block
disagree); the hover card (`module/canvas/glance.mjs`), the web app and the docx keep the Effect
alone. `RESERVED_CONDITION_NAMES` gains "expose" and "trait". **The line** (`module/rules/kinds/prevent.mjs`;
`IMMUNE` joins `CONDITION_ROW_TAGS` in `module/rules/syntax.mjs`): `[EFFECT IMMUNE:
TRAIT(<Trait>)]` is read ON A CONDITION'S ROW ALONE, one trait named by ONE WORD (the word
`traitKey` compares: `TRAIT(Reach)`, never `TRAIT(Reach 5)`; the name is stored with its first
letter a capital), nothing after it; any descriptor that begins the form (`isTraitWord`) is told
first where the form is read, then one trait to a line, then the name; refused on a
Talent, a Maneuver and a custom effect ("is read on a Condition's row for now"); `IMMUNE:
<Condition>` and `expose` are refused on a Condition's row; stored as the kind's own rule with
two more fields, `{ kind: "prevent", effect: "trait", trait: "visual", name: "Visual" }`, so
every rule stored before is unchanged. **The question** is the existing `prevent` hook point
asked as a calculation: `ruleTraitImmunity(actor, traits, { other })` in `module/rules/engine.mjs`
calls `rulePreventers` with `effect: "trait"`, the thing's trait keys in `threat.traits` and NO
scene and NO encounter (every client answers the same, nothing is spent);
`module/rules/immunity.mjs` is the pure half (`traitGroups`, `traitKeysOf`, `coveredGroup`,
`joinNames`, `immunityWords`); `module/rules/prevent.mjs` has `traitImmunity`, `immunityNote`
and **`immunityRecord(target, name, traits, { other, key })` -> `{ targetUuid, target, traits,
by, note }` or null, the one thing a caller asks**. **A thing's separate traits are
alternatives; one trait written "Auditory or Visual" needs both** (ruling 357). **The hook
passes over a Condition held only "against X"** (`carrier.condition.against`) unless
`context.other` is one of those creatures (ruling 359). **Where it is asked, each for itself**
(ruling 358: judged when a thing would land): the roll window (`#rollPlanned` in
`module/documents/item.mjs`, which also sets `usedOn`, and `partOfTraits` for a subordinate,
whose parent hands its traits through `partOf.traits`; `defendFromCard`); the card as it is
posted (`immunityOf` and `itemTraitsOf` in `module/dice/check/card.mjs`: `cfg.immunity`,
`flags.immune`, `flags.itemTraits`, `flags.usedOn`; a player's Defense rolled for an
adversary's Maneuver asks about the roller); a request card as it is drawn (`drawRequest`; the
record stores `traits`); **the write** (`applyOnce` in `module/documents/cards/apply.mjs`, the
target side alone, hands `applySide` no lines and one note, so the record card is posted and the
button gives way; `giveOnce` in `cards/give.mjs` refuses with the note); and **the attack**
(`AttackCoordinator.#resolvePairing` asks and `SwCheck.resolveAgainst({ immune })` carries it:
the note, no damage buttons, and `position()` in `module/dice/check/position.mjs` offers no
Expose of the defender, and no Control's Zone note beside "no damage"). **A reroll asks again,
never copies** (the review: a defender Blinded by mistake stayed "immune" on every reroll):
`rerollCard` asks with the attack's traits as the first card kept them (`flags.threat.traits`),
`rerollCheck` hands `itemTraits` and `usedOn` back and reads a withheld Threshold with
`flags.itemTraits`. **A request carries one list of traits** (`postCheckRequest({ traits })`
adds a parent's to the Item's; the window, the player's roll card's Threat and the adversary's
result card's `itemTraits` all read `request.traits`), and **a waiting request card is drawn
again when a Condition comes to its target or goes** (`conditionsMoved` in
`registerCheckRequestCards`). **Nothing is refused** (ruling 354), and the attacker's own side
stands as rolled (ruling 355). **There is no override**: while the creature has the Condition,
Apply applies nothing however often it is pressed (take the Condition off, apply, put it back);
deleting the small "immune" card brings the button back only for a creature since cured. **A
new place that lands something on a creature asks `immunityRecord` first, and a new card that an
Apply or a Give can be pressed from must carry `flags.itemTraits`.** The lang keys are
`STARWROUGHT.Immune.note|attack|applied|given|givenRefused`. The build's trait census
(`assets/build_foundry.mjs`) keeps two lists, held to what the table compares: `traitsAsked`
(an `IFT: TRAIT(...)`, which reads a carried trait by its first word) and `immuneAsked` (an
immunity, which reads "Auditory or Visual" as both keys); its warning now reads `TRAIT(<name>):
no shipping weapon, Maneuver, attack or Talent carries the trait ...`, with its row in `RULES`.
`pageRows` (the journal's Conditions page rows) is in `assets/lib/conditions_build.mjs` beside
`listedRows`, so the self-test drives it. **In `assets/build_report.py` an `automation:` line
now takes the recommendation of its own `RULES` row** when one is filed under "Automation cell"
(through 0.34.0 every such line took the generic one, so those rows were never reached), and
`why` in `assets/highlight_automation.py` has hints for the four immunity messages. A new
Condition's name is refused when the ID it makes is a reserved word too
(`conditionNameFree(id)`: "Trai't").
**The sheet was built as Mike saved it** (`build_all.mjs --conditions`): 26 Conditions, each
with both texts, 12 rules on 6 rows, Blinded's line read, **Deafened's cell still `N/A`**. His
four workbooks in progress were not converted, built, staged or written.

**0.34.0 (Mike, 2026-11-19; rulings 337 to 349): a Maneuver's check is declared.** Mike: "when
I add new talents I don't want to hard-code what the check is. So wouldn't it make sense if the
check was also using automation grammar, as well as the success/failure effects?", then "make
sure there is room for the Checker to choose (eg Athletics or Acrobatics) or for the Checked to
choose". Planned first (`dazzling-floating-simon.md`; his decisions by question: the word is
CHECK; "'or' should always mean the actor being affected by the choice chooses", left of `vs`
the user and right of it the target; the target chooses by buttons on a chat card; "players
ALWAYS roll vs. NPCs"; an adversary has a typed number for each Skill). **The `check` kind, the
twenty-fifth, is a feature block on a MANEUVER'S OWN ROW with NO HOOK and no hook point**
(`module/rules/kinds/check.mjs`, a wrapper; `check` in `FEATURE_KEYWORDS`, `CHECK` before
`EFFECT` in `FEATURE_KEYWORD_LIST`; never in `EFFECT_TAGS` or `EFFECT_KINDS`): `[CHECK
<Constellation> or <Constellation> vs <Defense> or <Defense>]`, `relevant` on the left for any
Constellation, one number on the right for a fixed Threshold; stored `{ kind: "check", rolls:
"relevant" | [{ slug, name }], against: null | { defenses: [keys] } | { threshold: n } }`. **The
pure half is `module/rules/check.mjs`**: `readCheck` (split on the word `vs`; a Maneuver, a
Lore, the Origin and a duplicate refused, with `against`, `versus`, a comma and `and` told what
to write), `checkWords`, `checkSummary`, and **`planOf(rules, stored)`, the ONE reading of what
a Maneuver rolls** (`{ enabled, declared, relevant, rolls, defenses, threshold, extra }`: the
row's rule, else the three stored fields `system.check`, which stay for a row with no block),
`storedCheck(plan)`, `userPicks`, `targetPicks`. The action model derives `system.checkPlan`.
**A new reader of "what does this Maneuver roll" asks the plan, never `system.check`**
(`#useManeuver`, `maneuverAttributeOf`, the Item window's `declaredCheck`, the build's
`checkOf`). `splitAlternatives` in `module/rules/syntax.mjs` is the one reading of `a or b`,
shared with `requires.mjs`. **A bonus to checks stays `[EFFECT CHECK: 1 condition, aid]`**, and
each form written the other way is told the right one (`effects.mjs`; `readBlock` in
`features.mjs` for a first word ending in a colon). **The use** (`module/documents/item.mjs`):
the two old forks of `#useManeuver` are `#startCheck(actor, { check, config, subtitle, note,
applies, cost, label, prepared, paid, partOf, gate })`: the user's pick
(`SwActor#pickConstellation({ only, item, threshold, askThreshold, dialog })` in
`documents/actor/checks.mjs`, split out of `rollRelevantCheck`), then the target's
(`usableDefenses`: one Defense named is read as it stands, ruling 345; exactly one usable is
read, ruling 344; else a request), then `#rollPlanned`, the one roll function
(`readTargetThreshold({ ..., permitted })` in `helpers/threshold-read.mjs` is told the Defenses
the row names, never all four, and answers `targetNote` when the one read is unavailable).
**The request** (rulings 346, 347): `module/rules/check-request.mjs` (pure: `usableDefenses`,
`validAnswer`, `standingAnswer`, `requestState` open / answered / rolled / withdrawn / lapsed,
`userDegree`, `adversaryCheck`) and `module/documents/cards/check-request.mjs`
(`postCheckRequest`, `answerOf`, `resultOf`, `resultCardOf`, `stateOf`, the handlers
`answerFromCard`, `withdrawFromCard`, `rollFromCard`, `defendFromCard`, `postResultFromCard`,
`postManeuverResult`, `drawCheckRequest`, `registerCheckRequestCards`), modelled on the Gain
Control request. **NOTHING IS WRITTEN TO A REQUEST AFTER IT IS POSTED**: its state is the cards
that name it (`flags.starwrought.kind` `checkRequest` with the record `checkRequest`;
`checkAnswer { from, defense }` or `{ from, withdrawn }`; a check card's `flags.check { from }`),
the first valid one in log order, the author checked every time. `SwItem#resumeCheck(request,
{ requestId, defense })` makes the roll from what the request stored and never re-enters `use`;
its `beforeRoll` asks `resultOf` again (one request, one roll), that a Prepared Maneuver still
stands, `mayActNow` only for `gate: "permit"`, and pays `request.cost`; a Prepared Maneuver's
Finish returns early on `{ pending: true }` and `SwActor#settlePreparation()`
(`documents/actor/actions.mjs`) settles it after the roll. **Adversaries** (rulings 340, 341,
348): the npc model has `checks` (an `ObjectField`, written `system.checks.<slug>`),
`checkBase(slug)` and `checkNumber(slug) -> { base, threshold, shift, conditions }` (blank 10; a
Defense slug reads the typed Defense Threshold; `conditionModifiers` moves it); the sheet's
Checks block (every enabled Skill, Melee, Ranged) and a Use control on its own Maneuvers
(`itemUse`); `#startAdversaryCheck`: against a player's character with a Defense named the
adversary pays and a `mode: "roll"` request goes out, the player's Defense is rolled as `kind:
"check"`, withheld, against `checkRequestThreshold`, with `flags.check { from, inverted: true,
defense, userUuid, itemUuid, slug }`, and **the active GM's client posts the adversary's own
result card** (`postManeuverResult`: the same die, `userDegree`, `ruleApplies(user, { item,
rank: "untrained" })`, `flags.check { from, resultOf }`, `rerollOf` the result it replaces; the
`checkResult` button is the GM's when none was connected); else the GM rolls flat (`flatBonus:
checkBase - 10`, `flatLabel`), the Constellation and the target's Defense asked in one window
(`module/apps/check-picker.mjs`, `pickAdversaryCheck`; the Defense opens on nothing), with
`withholdThreshold` when the target is an adversary. `SwCheck.roll` reads APPLY lines for an
npc too; `rerollCheck` re-reads an inverted card through `checkRequestThreshold`. **The build**
(`assets/build_foundry.mjs`): `checkOf(a)` reads the block first (`declaredChecks`; two blocks
fail the build), else `guessedCheck(a)`, the old prose guess; warns when block and prose
disagree; refuses a block on an Activity or Endeavor row; prints `checks: N rows declare ...;
M still read from the Effect's prose (names)`; `effectCensus` takes `takesUse` (a kind with a
`use` hook) and warns on a CHECK block nothing reads; each message has its row in `RULES`. **A
kind that takes the whole use (a `use` hook: MARK, PERMIT, SUBORDINATE) and a `CHECK` block on
one row do not combine.** **What the review of 0.34.0 added (two readers, nineteen findings, one
high), and a later change must keep**: **a REQUEST'S OWN AUTHOR is checked** (`validRequest` in
`rules/check-request.mjs`, read by `recordOf`: the GM, or an owner of the creature using the
Maneuver; a `roll` request never names a character as its user), because this is the first card
chain that acts UNASKED on the GM's client (a player's roll card makes it post the adversary's
result), so a card with a request's flags from anybody else is no request and `validRoll`
answers false with no request behind it; `postManeuverResult` posts only for such a request in
`mode: "roll"`, not withdrawn, and only for its ONE roll or that roll thrown again
(`countsForRequest`, which walks `rerollOf`; a second roll's card says it does not count);
`requestStillWaits(requestId, { mode, defense })` is asked AGAIN as the die is thrown, by
`defendFromCard` and `resumeCheck` (rolled, withdrawn or lapsed while the window stood open);
`#startCheck` refuses anyone who does not own the actor; **a Prepared Maneuver's request is
tied to its preparation** (`finishPrepared` writes the request card's id as
`preparing.request`, refuses a second Finish while `requestWaiting(id)`, and `resumeCheck`
wants `preparing.request === requestId`), and an adversary's Prepared Maneuver is settled as
its `roll` request goes out; **the GM's one window answers only for a creature no player owns**
(`needDefense = twoWays && game.user.isGM && !target.hasPlayerOwner`; otherwise `#askTarget`,
the one place a request for an answer is posted, for a character and an adversary alike), a
player-owned adversary passes `mayActNow` as it pays, and **an adversary's flat bonus is built
in `#rollPlanned`** for every road to its own roll; the request's `combat` is the Combat its
user is a fighter in (`fightOf`, by membership, never `game.combat`); an answered Defense is
read with `permitted: [defense], answered: true`; `rerollCheck` refuses a card with
`check.resultOf` and the chat pass offers no rule button on one; the adversary sheet's Checks
block adds any Constellation its own Maneuvers roll. In the grammar: **`isBonusShape`
(`rules/check.mjs`) is asked FIRST wherever a `CHECK` is read** (the kind before its carrier
refusal, `grammar.mjs`'s two branches), so a bonus with its colon lost is told the effect form
on any carrier; `readBlock` tells only a word that IS an effect tag and no feature keyword to
wrap itself in EFFECT (`[EFFECT: ...]`, `[SPEED: 6]`, `[TRAIT: Human]` keep "is not a feature
keyword", which `highlight_automation.py` keys on); `and` is a word of some names, so with a
resolver the names decide; `effectCensus` takes `runsItself` (a built-in alone is told its
CHECK block is unread: a row another act pays for, Leap, is still used from its row and rolls)
and reads a declared row as rolling whatever `rolls` it is handed; the build compares a block
with its guess only where both speak; **a build line with no WARNING in front needs its
substring in `is_finding` in `build_report.py`, or its `RULES` row is never reached.** **The
release carries the kind alone**: the cells for 32 rows are in
the 0.34.0 changelog entry and `AUTOMATION_GRAMMAR.md` section 5 for Mike to paste; his four
workbooks were not converted, built, staged or written. **Next, by his word: Gain Control in
the grammar (one new word for Bind results), then the words for what a Condition forbids and
how it fades.**

**0.33.0 (Mike, 2026-11-18; rulings 322 to 336): the Conditions workbook.** Mike: "can we build
a conditions.xlsx that includes every condition, and the automation effects (if any) of it?",
then "Yes, the source". Planned first (`dazzling-floating-simon.md`; his decisions by question:
the workbook is the only authority, adversaries too, Conditions only for now, a new row makes a
new Condition, Drop Flat's +4 alone, commit 0.32.1 first). **No kind and no hook point is new.**
**The registry** (`module/config/conditions.mjs`): `CONDITIONS` is LIVE, emptied and refilled in
place as `TERRAIN_KINDS` is; the built-ins stay in code (private `BUILT_INS`, each with `system:
true` when the system runs it, `aliases` for `blinded`/`deafened`) and `registerConditions(rows)`
REBUILDS from them plus the workbook's rows (`{ created, matched, missing }`; throws, changing
nothing, on a row it cannot take). A row that names no built-in MAKES A CONDITION (Supine the
first): id from its name (`newConditionId`), a static status id hashed from the id alone
(`newStatusId`). A built-in keeps its id, i18n `name`, status id and `numeric`; a row gives it
`label`, `description`, `includes`, `rules`, `listed`, and an icon when the cell is filled. The
one "Exposed" row describes the four Zone statuses. `conditionIdOf` reads a live word index (id,
key word, label, aliases; spaces and hyphens out); `conditionLabel`, `conditionNameKey` (what a
screen localizes: the row's label, else the built-in's i18n key), `conditionDescription`,
`conditionHasRules`, `conditionHasRow`, `conditionsRegistered`, `conditionNameFree` (a new name
may not be a word, or begin with one, that a `[REQUIRES ...]` block reads as something else),
and a new name that differs from another Condition's only by a mark its id drops ("Off'Guard")
is refused, since it would take that Condition's word. **Two exports are
named `CONDITIONS`**: the registry (config) and the list of condition WORDS in
`module/rules/effects.mjs`; a tool that needs both aliases one. **The grammar**: a Condition's
row is `itemType: "condition"` (`CONDITION_ROW`, `CONDITION_ROW_TAGS` in `module/rules/syntax.mjs`)
and reads CHECK, ATK, DEF, INIT alone, with only the Threat conditions after `IFT:`; `N` as a
value (`-N`; `module/rules/effects.mjs`) is stored `value: ±1, scale: "N"`, read on a Condition's
row whose Takes is N and refused everywhere else (`context.takes`). **What a creature HAS** is
`module/rules/condition-set.mjs` (pure): `closeConditions({ direct, torso })` closes the
statuses over each Condition's `includes` and adds Off-Guard for a Torso Wound or the Torso's
Critical Hit effect (the STORED `zones.torso.wounds` / `.critical`: `_prepareRules` runs before
`_prepareWounds`); an inclusion written `against X` is kept apart by the uuid of whoever applied
the including Condition (`flags.starwrought.applied.by`), and a hand-toggled one names nobody
(`unknown`); the answer does not depend on the order of the statuses, and an included Condition
is every applier's (`bys`). `effectList` reads the same closure (`conditions`, `against`, `by`,
`bys`, `via`, `direct`), `listHas(list, ref, { by, viewer })` and `effectHolds` pass the VIEWER (the roller
for `IFT:`, the other party for `IF:`), `situationOf` and (through 0.37.0) `unavailableEvade(heldConditions(actor))`
read it too (since 0.38.0 a row's `CANNOT` line says which Defense is taken away, `unusableDefenses`); `APPLY` and `REMOVE` stay on the raw statuses. **The carrier**: `collectRules` adds
`conditionCarriers(actor)`, one `{ id: "condition:<id>", type: "condition", condition: { id,
value, against, via, direct } }` for each Condition held that carries lines, named for what it
comes through ("Off-Guard (Prone)", "Off-Guard (Torso)"), so the `bonus` kind's `modifiers` hook
applies a Condition's lines, multiplies an `N` rule by the carrier's value, and reads an
"against X" carrier only where `context.other` is one of its creatures (it passes `pairingOnly`).
A Condition's line has no On / Skip / Off (`rulesOfKind` reads no state for it; `effectGroups`
leaves it out; `conditionInfo` lists it read-only). **`conditionModifiers(actor, context)`** is
`ruleModifiers` held to the Condition carriers with no scene. **THE OLD NUMBERS ARE GUARDS, NOT
GONE**: the Off-Guard, Frightened and Fatigued blocks of `data/character/defenses.mjs`,
`dice/check/modifiers.mjs` and `data/character/offense.mjs` stand only while
`SW.conditionHasRow(id)` is false, that is while NO ROW of the workbook describes the Condition
(the file could not be read): such a world keeps the numbers the system always had and nothing
counts twice. **THE ROW IS THE WORD (ruling 329): a row whose cell is blank or `N/A` means the
Condition changes no number, Off-Guard, Frightened and Fatigued included.** (The guard was keyed
on the row's LINES until the review: `N/A` on Off-Guard then put the old -2 back for the status
and not for a Prone creature or an adversary.) `weaponNumbers` (`helpers/actor-context.mjs`)
adds the carriers' standing attack lines. **Adversaries** (ruling
324): the npc model's `defenses[key]` carries `base` (typed; the sheet's input is bound to it and
never to `threshold`), `threshold` (in effect), `shift`, `conditions`; `attackModifiers`,
`attackShift`, `attacks[].inEffect`; `defenseThresholdFor`'s npc branch asks `conditionModifiers`
whole (static and moment) and adds the answer's bonus; `attackThreshold(attacker, maneuver,
{ controlled, conditions })`; the npc branch of `baseModifiers` adds them for every kind but
`defense`; `npcInitiative` in `documents/combat.mjs` reads an adversary's Initiative as a
character's default one is (the lines that reach Awareness, and the INIT lines; never a CHECK
line); an adversary's Gain Control takes the lines a CHECK takes (`checkShift` in
`documents/cards/gain-control.mjs`), never its attack lines; the Intercept button prints
`attacks[].inEffect`. An adversary's own Talents stay unread.
**A reroll meets the first die's number** (ruling 335): `resolveAgainst` takes `threat` and
`conditionShift`, the card keeps both (`dice/check/card.mjs`), `thresholdForCard` and
`rerollCard` hand them back; `defenseThresholdFor({ conditionShift })` sets the Conditions'
lines as they stand aside and adds the stored total, FOR A CHARACTER DEFENDER TOO (its
Condition lines are the modifiers whose `source` begins `rule:condition:`; `isConditionLine`);
a card from before 0.33.0 carries neither and is read live. **And
`rerollCard` hands the die's modifiers and the pairing's back APART** (a defect since 0.31.0,
found by the live drive: a rerolled Strike listed its `IFT: EFFECT` or `MARKED` bonus twice and
lost it from the total). **Drop Flat** (ruling 330): Prone goes on once the pairing has
RESOLVED (`#applyReveal` reads `target.outcome`, keys `…:zone` and `…:prone`; `rollDefense` puts
it on after the die outside the flow), never at the reveal. **Supine** (ruling 333) is a
Condition: a reference stored while it was a named Effect means the Condition (`conditionOfRef`
in `module/rules/effect-list.mjs`: `listHas`, `applyEffectTo`, `removeEffectFrom`, the `apply`
kind's lines, `bare()`'s `supine` and `effect` cases), and `migrateWorld`'s 0.33.0 step turns a
status-less effect named for a row-made Condition into the Condition's own (the elected GM
client, only once the rows are registered; else the stamp stops at 0.32.1; never one that is
switched off or carries changes of its own). **The client**
(`helpers/content.mjs`): `loadConditions()` fetches `content/conditions.json` ALWAYS past the
cache, at init (Foundry does not await the hook), `ready` awaits `conditionsReady()` and calls
`applyConditions()` (`CONFIG.statusEffects = statusEffectList()`, then every Actor that has a
status or a Wounded or struck Torso is `reset()`: the world's, every scene's unlinked tokens,
every Combat's fighters); one read at a time (`conditionsLoading`); a failed read leaves the
registry as it was and is said once, in a notice that stays, to the GM and to a player whose
client could not read it. **Sync content** reads them again and calls `announceConditions(build)`
(`helpers/content-sync.mjs`), which emits `content:conditions` (every other client answers by
reading the file itself) and records the world setting `conditionsBuild`, the build the world
last ANNOUNCED. The index carries `conditions` (the hash, also in `index.build`);
`plan.conditions.changed` is asked of that setting and of this client's own copy, never of this
client alone (the review: a GM who had just reloaded held the new file, read "unchanged", and
left connected players on the old lines); and `offerContentSync` announces by itself, with no
question, when no pack has work and the Conditions moved. **The
pipeline**: `assets/make_conditions_xlsx.py` scaffolded the workbook ONCE from the handbook's
table (it refuses to run over it; `cell_text` reads nested tables); `xlsx_to_trees.py` knows the
workbook by its `Conditions` sheet (`parse_conditions_workbook`, `--conditions`) and only STAGES
the rows (`build/conditions.staged.json`); `assets/lib/conditions_build.mjs` (`buildConditions`,
`registryRows`) parses the cells, registers, refuses a sheet that leaves a built-in without a
row or carries a name a cell cannot write, and builds `assets/conditions.json` and the roster's
`conditions` block (`[name with its Takes suffix, description]`, Listed rows only), which
`parse_rules.mjs` writes TOGETHER and only when the sheet reads (the roster first, then
conditions.json, the staged rows used up last, so a write that fails part way is done again) (first thing, before any tree
cell, so the trees are parsed against the Conditions; `--conditions` does nothing else;
`--lenient` leaves conditions.json as it was and says so); `build_foundry.mjs` registers them
before parsing and writes `content/conditions.json`; `build_all.mjs --conditions`
(`sync_conditions.cmd`) is the one-workbook loop, generalised with `--equipment` as `single`;
`check_style.py --conditions`, `highlight_automation.py`, `lib/parse_cells.mjs` and
`build_report.py` (`RULES` rows for every new message) know the workbook. **`data/conditions.xlsx`
is a built, committed workbook, as `data/equipment.xlsx` is: before committing it, run
`python assets/xlsx_to_trees.py --conditions` and `node assets/parse_rules.mjs --conditions`
and see whether `assets/conditions.json` moves; if it does, run `build_all.mjs --conditions`.**
Mike's four workbooks in progress were not converted, built, staged or written.

**0.32.1 (Mike, 2026-11-18; no ruling): Stand's two lines, and Supine as a named Effect.** Mike,
of Stand's cell: "should it say instead `[EFFECT REMOVE: prone]` `[EFFECT REMOVE: supine]`?",
then "yes, mend both", and "I split Drop Prone into Drop Prone, and Drop Supine. The alternative
was some sort of option box to choose Prone or Supine when dropping." **A `REMOVE` that finds
nothing says nothing beside a line that did something** (`wordsToSay(done)` in
`module/rules/applied.mjs`, pure; used by `#applyOnUse` in `documents/item.mjs` and `applySide`
in `documents/cards/apply.mjs`; when nothing at all was taken off every line is said, so a use or
a press is never silent). **Supine is a NAMED EFFECT until it is a Condition** (it is in the
handbook and not in the system, ruling 266): `[EFFECT APPLY: Supine]` and `[EFFECT REMOVE:
Supine]` read it as one, named "Supine" whatever the casing typed (`kinds/apply.mjs`), and the
bare word `supine` in `[REQUIRES ...]` is true while the creature has that Effect (`bare()` in
`module/rules/requires.mjs`: `has(s?.effects, "supine") === true`, so with no list of Effects it
is the known "no" it always was). It is a label: Supine's own rules are the table's. **When
Supine is built as a Condition, `readEffectName` reads the Condition first, so the same cells
keep working; `bare()`'s one line then reads the Condition.** The cells: Stand `[REQUIRES prone
or supine][EFFECT REMOVE: prone][EFFECT REMOVE: Supine]`; Drop Prone `[REQUIRES not
prone][EFFECT APPLY: prone][EFFECT REMOVE: Supine]`; Drop Supine `[REQUIRES not supine][EFFECT
APPLY: Supine][EFFECT REMOVE: prone]` (each Drop takes the other state off). Printed in the
0.32.1 changelog entry and `AUTOMATION_GRAMMAR.md` section 5 for him to paste.

**0.32.0 (Mike, 2026-11-17; rulings 311 to 321): a Maneuver puts Effects on, and takes them off.**
Mike: "Build 0.32.0", the writing half of named Effects, planned with 0.31.0
(`dazzling-floating-simon.md`; his decisions by question: the tags are APPLY and REMOVE, an Effect
on yourself lands at once, one on another creature is a button on the card). **The `apply` kind,
the twenty-fourth** (`module/rules/kinds/apply.mjs`), two tags for one kind, on a MANEUVER'S OWN
ROW and nowhere else: `[EFFECT APPLY: <Effect>[, self | target]; UNTIL: <window>; IF:
RESULT(<degree>); IF: COST(<n>)]` and `[EFFECT REMOVE: <Effect>[, self | target]; IF: ...]`; the
Effect a Condition (`frightened 2` for one with a value, 1 with none) or a named Effect; stored
`{ kind: "apply", op: "apply" | "remove", effect: { name, slug, condition, value? }, who, when,
until, cost }`. Refused: the Conditions the system runs (`SYSTEM_CONDITIONS` in
`module/rules/applied.mjs`: the Bind's three, wounded, dying, dead, spent, preparing; an Exposed
Zone by `readEffectName`), `UNTIL` beside a numeric Condition and after `REMOVE`, a `target` line
with no `IF: RESULT` (ruling 321), a number after a Condition with no value or after `REMOVE`,
an APPLY inside `[AURA ...]`. **It has ONE hook, `applies`, the seventh hook point, calculated**
(`ruleApplies(actor, { item, rank })` in `module/rules/engine.mjs` -> `{ lines, skipped }`: the
rules on the Item behind the use, as `ruleGives`; every line whose rank conditions hold, WHATEVER
its degree and cost; Off dropped, a Skip under `skipped` with its mark). **NO `use` AND NO `card`
HOOK, on purpose**: `usableByRule` would send the row down `#useWithRules`, which never rolls its
check, and `paidElsewhere` would call it paid from its card. **The pure half is
`module/rules/applied.mjs`**: a LINE (`{ op, effect, who, until, degree, cost }`), `linesFor(lines,
{ degree, cost })` (lines of no degree always stand; a cost line only when the cost paid is
known and equal), `needsCost`, `appliedWindow`, `appliedRecord` (every key always: `slug`, `name`,
`condition`, `by`, `byName`, `maneuver`, `maneuverName`, `combat`, `until`, `from`),
`settleApplied`, `appliedBy`, `effectCensus`, the words. **An applied Effect is an ActiveEffect
with `flags.starwrought.applied`**: that record is how the system knows what is ITS to refresh
and to end. **A Condition already on by other means is left alone** (ruling 313):
`setCondition(id, value, data, { force, applied })` in `documents/actor/conditions.mjs`, where
`applied: true` returns an effect with no record untouched, decided inside the write queue.
**The writes** (`module/rules/effects-state.mjs`): `applyEffectTo(actor, line, record, { force })`
-> `{ ok, refreshed }` or `{ skipped: "window" | "prevented" | "already" | "stronger" }` (a
numeric Condition only when it raises the value, the record only on one put on fresh),
`removeEffectFrom` (`absent`, `held` for an Off-Guard a Critical Hit or a Gain Control holds),
`removeAppliedFrom(actor, from)`, `settleAppliedEffects(combat, change, { over })`, called by
`settleGivenResults` after `settleBindWindows` and by `endEncounterEffects`: **expiry was built
before anything could apply**. **Windows** (rulings 314, 316): `readUntil(text, { edges })` in
`operators.mjs` reads `end`, `start`, `begin` only for `apply` (`COMPONENT_TAG.UNTIL` is `["give",
"apply"]`); `untilEdge(until)` is the explicit edge, else a giver's `begin` and a recipient's
`end`; `settle` in `given.mjs` reads it, so a pending result's window (no `edge` key) settles as
it did; the applied window is `{ who, edge, combatant, n, begun }` on the record. **"In an
encounter" for a window is a started Combat the user or the recipient is a combatant in**
(`runningCombat(giver, recipient, preferred)` in `documents/cards/apply.mjs`: the Combat the
check card recorded, then the one viewed, then every other in `game.combats`), BY MEMBERSHIP
and never by what a client views (found live with Mike's own Combat on screen, and by the review
for a GM viewing another Combat); outside one a line with `UNTIL` is `skipped: "window"`.
**Three options of `setCondition` are decided INSIDE its write queue**: `applied` (above; an
effect that is switched off is not on, so it is switched on and becomes the line's), `raise`
(a numeric value is only ever raised, and one already on keeps whose it was) and `only` (a
Condition goes off only while its effect still carries THAT application: `sameApplication` in
`applied.mjs`, which `endApplied` and the `begun` write ask, so a later APPLY's refresh is never
taken off by the earlier window). **Any write that puts a Condition on now switches a
switched-off effect on again** (older than 0.32.0: `setCondition` merged onto it and left it
off). **The use** (`documents/item.mjs`): `applying` is `!elsewhere` and an apply
rule (a built-in returns before it), so a row the system runs another way applies nothing
(ruling 321); `#applyCost(plan, paid)` (Finish's `paid`, else `plan.n`, `#chargePlan` now
answering `picked`, else the row's one cost, else `pickCost` when a line waits on the cost,
undefined for a closed pick; ruling 318); `#applyTarget` (the one targeted token, never the
user's own body); `#applyOnUse(actor, { cost })`, the no-check path and `#useWithRules`, lines of
no degree about the user, `force: true` (ruling 315), said on the Maneuver's own card;
`finishPrepared` passes `paid: prep.cost`. **The roll** (`dice/check.mjs`): asked only when the
use handed over `cfg.applies { cost, target }`; `cfg.applied` becomes `flags.starwrought.applies
{ lines, maneuver, target, cost, combat }` (`check/card.mjs`); `#applyOwnLines` after
`toMessage` and after `postResult`; `rerollCheck` copies the flags. **The card**
(`documents/cards/apply.mjs`, modelled on `give.mjs`, whose `sameBody`, `wasRerolled` and
`writerFor` it imports): `applyLinesTo` (the one write every path shares, plain-text words),
`applyOwnFromCard` (the roller's lines at once, never when `message.blind`; a reroll's card
first takes back what `rerollOf` put on the roller), `drawApplyWidget` (class `sw-card-effects`:
`sw-card-apply` was the damage and Expose widgets' already; **the roller's own side has a button
on a blind roll's card alone**, since the roller's client is that side's one writer everywhere
else), `applyFromCard`, `applyLines` (one side of one card at a time, `applying`; **a card that
names its target is held to it**, and a `self` request is served for a blind roll alone),
`effect:apply` / `effect:done` / `effect:refused` routed in `chat.mjs` and `starwrought.mjs`,
the record card `{ kind: "applied", from, who, words }` read by `appliedRecords(messageId)`
and whispered to whoever saw the check PLUS the check's author (`recordWhisper`; the give card
too since 0.32.0), `registerApplyCards`. **`COST(<n>)`** is a
condition (`ops.cost`, 0 to 12), read by `apply` alone; `bonus` refuses it in a line of its own.
**`mine`** (ruling 319): `EFFECT(<name>, mine)` stores `mine: true` on the `has` entry;
`listHas(list, ref, { by })` and `effectHolds(rule, { self, other, by })`; `effectList` keeps a
Condition's own record under `applied`. **Screens**: `effectAppliedTag` in `helpers/effects.mjs`
(the Applied tag on both sheets' Effects rows), the glance's `full || e.applied` (ruling 320),
`apply` in `EFFECT_KINDS`. **The parse refuses a forgotten comma** (`APPLY: prone target`, which
read as a named Effect "prone target" on the user) and WARNS through `context.warn` on a name
that begins with a Condition's (`frightened two`). **The build**: `effectCensus` in
`assets/build_foundry.mjs` (a named Effect read and never applied; an APPLY on a built-in or
paid-elsewhere row; an `IF: RESULT` line on a row that rolls no check, known from `rolls` on the
carrier), each with its row in `RULES` in `build_report.py`. A subordinate reads its parent's
cost and a Reaction its Reaction half's (`#applyCost`); a row with a `SUBORDINATE` line applies
none of its own APPLY lines. **A new card widget class must not reuse `sw-card-apply`**, and
**a pinned die in the test world is `CONFIG.Dice.randomUniform = () => 0.001` for a natural 20
and `0.999` for a natural 1.** The release carries the kind alone: the cells for Stand, Drop
Prone, Take Cover, Trip, Shove, Disarm, Grapple, Demoralize, Feint and Escape are printed in the
0.32.0 changelog entry and `AUTOMATION_GRAMMAR.md` section 5 for Mike to paste, and his four
workbooks were not converted, built, staged or written.

**0.31.0 (Mike, 2026-11-17; rulings 305 to 310): Effects are read by name.** Mike, writing
`[REQUIRES ...]` cells down the Basic Actions list: "even the [REQUIRES] grammar should be
effects-based ... assuming each Actor has an Effects list of whatever effects they have,
conditions, etc., REQUIRES should just look for a string in that Effects list", then "Plan both
together" with named Effects, step two. Planned first (`dazzling-floating-simon.md`; his decisions
by question: the writing tags will be APPLY and REMOVE, an Effect on yourself lands at once and
one on another creature by a button on the card, a named Effect in REQUIRES has the word `effect`
in front). **Built as two releases; 0.31.0 is the READING half and adds no kind, tag or hook
point. 0.32.0, the `apply` kind (`APPLY` and `REMOVE` on a Maneuver's own row, the `applies` hook
point, windows, the `effect:*` relay), was planned in the same file and is built (above).**
**The Effects list** (ruling 305; `module/rules/effect-list.mjs`, pure): a creature's Conditions
(its statuses, each with its value) and its NAMED EFFECTS, every other active effect on it by
`slugify(plainName(name))`, plus a character's custom effect rows by their label. Nothing new is
stored; a named Effect is an ActiveEffect with a name (the sheets' "new effect" control), carries
NO status id, and a disabled or suppressed one counts for nothing. `effectsOn(actor)` gathers it
(`statuses`, `appliedEffects` else `effects`, `system.effects`); `readEffectName(written)` reads a
name a cell writes (**a Condition's name is reserved**: `EFFECT(prone)` is the Condition; an
Exposed Zone is refused; a name is letters, digits, spaces, hyphens and apostrophes, never a word
of the grammar); `listHas`, `namedEffects`. **Bind states were already Conditions** (`bound` is a
neutral Bind, `controlling`, `controlled`), which Claude had told Mike were missing and corrected.
**REQUIRES** (ruling 306; `module/rules/requires.mjs`): `effect <Name>` (`{ test: "effect", slug,
name }`; a bare word stays a Condition or a known word, so a typo is still an error and fails
open), `bind, <state>` (`{ test: "bind", state }`; the comma is taken out in `readRequires`, the
one comma a block reads) and `<who> <distance> with <Condition | effect Name>` (`with` on the
`near` term; a creature whose Effects were not given is "cannot tell"). `situationOf`
(`module/helpers/situation.mjs`) gives `effects` and each `near` entry its `conditions` and
`effects`. **`EFFECT(<name>)`** (ruling 307; `readCondition` in `module/rules/effects.mjs`) is
stored under its own ops key, `has = [{ name, slug, condition, on }]`, apart from step one's
`used`: **the prefix decides whose, `IF:` the creature rolling (`on: "self"`) and `IFT:` the
roll's other party (`on: "other"`), the one condition of which that is true.** `operators.mjs`:
`effectConditions`, `readsOtherEffects`, `effectHolds`; `needsMoment` is true for an other-party
rule, so a self rule is in the sheet's Threshold while the Effect is on and an other-party rule
is read at the Threshold read, the Defense roll, a Strike's pairing (`pairingOnly` lets it
through beside `MARKED`; the blind die knows nobody) and a check against a target. Read by the
`bonus` kind alone (`parse` copies `has` only when set, so a rule that asks for none is stored
as before; **`bonus`'s `parse` returns a fixed list of fields, so a new ops key not copied there
is dropped in silence**); refused beside a `FOR` that reaches others (an aura's ring included)
and by every other kind through `refuseComponents`. **A check read against one creature's
Threshold has that creature as its other party** (ruling 308; `otherOf` in
`module/dice/check/modifiers.mjs` falls back to `cfg.targetActor`). **A rule reads a named Effect
off any creature; the glance shows a hand-made one to its owner and the GM alone** (ruling 309,
narrowed by the review from the plan's "as public as Conditions": a GM may keep a private note
as an effect on an adversary; one a Maneuver applies in 0.32.0, with `applied` on it, shows to
everyone; `module/canvas/glance.mjs`, which now also redraws on the three ActiveEffect hooks),
and `with` may still show a player that an adversary carries one. **One function decides what
is a named Effect, `namedEffectOf(name)`** (glyphs out, then `readEffectName`'s shape): the
list, the sheets' tag and the glance share it, so an effect called "Blessed!" is on no list.
`readEffectName` refuses `not` in front, a Condition with a number (`Fatigued 2`) and an Exposed
Zone however spaced; `bonus` refuses `IFT: EFFECT` on INIT and SPEED lines and beside `CLAIM`.
**Three older defects the review found were mended**: an `INIT` line never reached an Initiative
rolled with a Defense Constellation, the default one (the `momentOnly` skip in `bonus.mjs`, since
0.13.0); an apostrophe after a letter opened a quote in `splitOperands` and `splitComponents`
(`WORD_CHAR` in `operators.mjs`); and `SwCheck.resolveAgainst` resolved the pairing's modifiers
apart from the die's, so one Talent's lines on both counted twice (it adds the difference now).
**A player's hand change to a named Effect is an Adjusted card** (ruling 310;
`module/documents/audit.mjs`: created, deleted, renamed, switched; never a Condition's own
effect, the GM, or a write passing `swAnnounced` or `swChecked`). The Effects tab's Active
Effects rows of both sheets carry a tag saying how a line reads each (`effectReadAs` in
`module/helpers/effects.mjs`: `prone`, `EFFECT(Blessed)`, or "not read" with why). **An option
of a pure function is never named `valueOf`** (destructuring finds Object's own; the self-test
caught it). His four workbooks in progress were not converted, built, staged or written. **The
equipment sheet was rebuilt at the commit** (2026-11-17): `data/equipment.xlsx` had been saved
after 0.30.0's last equipment build with EVERY row enabled (29 weapons, 8 ranged; 27 armor; 3
shields; 3 ammunition), so `build_all.mjs --equipment` was run before it was committed, and the
pack sources hold all 62 rows. **Before committing `data/equipment.xlsx`, run the equipment-only
converter and see whether `assets/equipment.json` moves; if it does, run the equipment build.**

**0.30.0 (Mike, 2026-11-15; rulings 297 to 304): ammunition, `[REACH N]`, the equipment build, and
the workbooks' new names.** Mike, after 0.29.0: he took the armor, shield and weapon tables out of
the handbook (the third part of the HANDBOOK RULE, above), renamed eleven workbooks (the table
under Where the source of truth lives), added an Ammunition tab to `data/equipment.xlsx`, and
asked for "a [REACH N] Automation Grammar, where N is the natural reach for the ancestry".
Planned first (`dazzling-floating-simon.md`; his decisions by question: an equipment-only build,
out of ammunition warn and go on, `[REACH N]` set and adjust, recovery left to the table).
**The equipment build** (ruling 302): `python assets/xlsx_to_trees.py --equipment`
(`equipment_only`; the equipment workbook is told from the others by the sheet names in its
package, `sheet_names` and `is_equipment_workbook`, so no other workbook is loaded; it shares
`write_equipment` with the full run) and `node assets/build_all.mjs --equipment`
(`sync_equipment.cmd`): that step, `inject`, `test_rules`, `build_foundry --no-compile` and
`check_style --quiet --equipment` (of the spreadsheets, the equipment workbook alone); a step
names its `equipment` shape in `STEPS` or is skipped; drift is a warning; it takes no other flag.
The build report at the end of every build still reads every workbook, read-only. **Use it while
Mike's talent and action workbooks cannot pass the content loop; it is the one build allowed on
his data today, and `data/equipment.xlsx` is therefore a built, committed workbook.**
**Ammunition** (rulings 298 to 300): the converter reads the Ammunition sheet (`AMMUNITION_SHEET`,
`BUNDLE`: "Arrows (10)" is Arrows, ten to a stack) into `equipment.json`'s `ammunition`, with
`check_ammunition`'s three warnings (each has its row in `RULES` in `build_report.py`);
`build_foundry.mjs` ships a `gear` Item for each enabled row (`system.ammunition` the Weapon
Group, `quantity` the stack, the price said "per 10"). In play the gear model has `ammunition`
and `isAmmunition` (`module/data/items/gear.mjs`); `ammunitionFor` (the character's stacks for a
weapon's Group: one In hand first, then by name) and `takeAmmunition` (`takes`, `used`, `short`,
`left`, `kind`, `kinds`) are pure, in `module/data/items/weapon-traits.mjs`; **`loadWeapon` in
`documents/actor/carrying.mjs`, the one place a weapon is loaded, is the one place ammunition is
taken**: one piece for each shot it adds, the quantities written with `swAnnounced`, and the
weapon LOADED FULL whatever was found (Mike: warn and go on); `reloadWeapon` prints a line for
each kind used and, when short, the `Ammunition.short*` line and a notice. Never taken by a
Strike, the chip or a refund; a weapon with no Weapon Group counts nothing. The Equipment tab's
ammunition row has a count and `adjustQuantity` minus and plus (a player's change is the audit's
existing `quantity` line); the Loaded chip's tooltip says what is carried.
**`[REACH N]`** (ruling 301; the `reach` kind, the twenty-third, a feature block with no hook):
`[REACH 2]` sets Natural Reach in feet (0 allowed), `[REACH +1]` adjusts it (0 refused);
`naturalReach(size, { set, add })` in `module/config/sizes.mjs` (in the barrel) is the one
computation; `_prepareRules` collects `features.reach` (the highest set among the owned Talents,
the sum of the adds) and `data/character/offense.mjs` sets `system.reach` from it, which every
reader of Natural Reach already goes through. **Read live off the Talents owned, never stored at
creation** (unlike Speed), so a character follows its Root's block once Sync content refreshes
its copy; an adversary's reach is its Size's. For display only, `ancestryFacts` in
`assets/parse_rules.mjs` writes a Root's set as the roster record's `reach`, and the chassis
model (`reach`, nullable), `CHASSIS_FIELDS`, the wizard's card, the chassis sheet, the web app
and `build_phb.js` print it.
**Sync content refuses sources newer than the running code** (ruling 304): `planContentSync`
throws (`swVersionMismatch`) when `index.system` is newer than `SW.SYSTEM_VERSION`, since an
older client would write the new documents through a data model that drops their new fields and
record them level. **A release that adds a field to an Item needs Foundry restarted before the
sync, and a live drive of one must restart Foundry first.** The guard protects from 0.30.0 on: a
world still running older code has none, so both loops end by saying to restart Foundry after a
system update (`RESTART_FIRST` in `build_all.mjs`). **The equipment build runs no `parse_rules`**:
`build_foundry` reads the `rules` the last full or content build left in `trees.json`, so never
run the strict `parse_rules` on Mike's sheets in progress before it (a strict failure strips
them). The sheet as 0.30.0 built it enabled ammunition
and no weapon that takes it, with Dagger, Shortsword and Spear switched off (Mike enabled every
row afterwards; built with 0.31.0); 27 armor pieces gained their descriptions. What takes ammunition is one rule in two
languages: `takes_ammunition` in the converter and `ammunitionOf` in the system (ranged, and a
Reload or a Capacity above 0).

**0.29.0 (Mike, 2026-11-15; rulings 290 to 296): Strike from the Maneuvers tab, loaded weapons, an
Unarmed Strike for everyone, and "in sight".** Mike, on writing Strike's `[REQUIRES ...]` cell: "I
can foresee many situations in the future where we need some sort of 'if you can see an ally' or
'if you can see an enemy' ... For a ranged weapon, it must also be loaded. There should be 1/2/3
action buttons on the Strike row on the Maneuvers tab... when you click on it, you can choose what
you want to Strike with". Planned first (`dazzling-floating-simon.md`; his decisions by question:
loading tracked fully, an empty weapon warns and goes on, ammunition counted too as ITS OWN NEXT
STEP, every character given an Unarmed Strike now). **Loaded** (rulings 290, 291, 293): a ranged
weapon with the Reload trait takes ammunition; the pure half is in
`module/data/items/weapon-traits.mjs` (`ammunitionOf`, `shotPlan`, `nextLoaded`), the weapon model
stores `system.loaded` (null is "never set" and reads as FULL, so nothing was migrated) and derives
`takesAmmunition`, `magazine` (its Capacity, else 1), `shots`, `isLoaded`, `isFull`, `reloadCost`;
`PRESERVED_PATHS` in `helpers/content-sync.mjs` keeps `loaded`. A Strike uses a shot ONLY IN AN
ENCOUNTER and only where it is certain, never on the blind per-defender dice and never for a
throw; an empty weapon is a notice and one "Not loaded" card (`#announceUnloaded`) and the Strike
goes on. **A declared Strike's shot has ONE WRITER, the coordinator** (the review's mend): the
record carries `maneuver.shot` and `maneuver.unloaded` (`resolveSource`, `maneuverFrom`,
`AttackWorkflow.create`), the shot is taken in `#handleDeclare` as the record is registered and
given back by `#refundStrike`, both through `#queueShot` in `combat/attack-coordinator.mjs` (a
chain for each weapon, each write reading the count when its turn comes; a new declaration waits
for a write in flight before `resolveSource` reads the count), and the attacker's client only
posts the card the record asks for. A Strike with no target has no record, so its shot is taken
on the attacker's client in `beforeRoll` (`settleShot` in `documents/actor/attack.mjs`). **"In an
encounter" for a shot is membership of a running Combat** (`#combatOf`, the record's `combatId`;
`AttackCoordinator.encounterOf(actor)` for a caller outside), never `actor.inEncounter`, which
reads the Combat a client VIEWS; the refund of actions asks the record the same way since 0.29.0.
`rollAttack` holds a weapon to one Strike at a time (`STRIKING`; never the flow's blind dice or a
Reaction's Strike). **A full weapon is stored as null** (`SwItem#_preUpdate` writes a count at or
above the magazine as "never set"), so read `system.shots` and never `_source.system.loaded`.
**Every write of `system.loaded` the system makes passes `{ swAnnounced: true }`**; a player's
hand change is an Adjusted line (`STARWROUGHT.Audit.loaded` in `documents/audit.mjs`). The chip on
the Equipment row is `toggleLoaded`. **Reload** (ruling 292): `BUILT_IN_MANEUVERS.reload` is
`SwActor#reloadWeapon({ item, weaponId, prepared })` in `documents/actor/carrying.mjs`: the weapon
in hand that takes ammunition and is not full (`reloadOptions`; `pickReloadWeapon` when two), the
gate, THAT WEAPON'S Reload N as the cost (never a pick), Prepared at three with the weapon
remembered in `preparing.weaponId`, and **`loadWeapon(weapon)`, the one place a weapon is loaded,
which is where ammunition will be taken**; free outside an encounter or with `trackActions` off;
`ENGINE_REQUIRES.reload` is `weapon unloaded`; `CHARACTER_BUILT_INS` in `documents/maneuvers.mjs`
passes an adversary by (it has no weapon Items, so its Reload row stays a plain Maneuver). **The fist** (ruling 294): every character has the
Equipment compendium's Unarmed Strike (`unarmedStrikeData` in `helpers/content.mjs`, a world
weapon of the name standing over the pack's), given once by `migrateWorld`'s 0.29.0 step (the
first step that CREATES documents, so the elected GM client alone gives, `isElected`; the
stamp stops at 0.28.0 when the pack cannot be read or the client was not the elected one, so the
step runs again, and nothing else ever gives a missing fist) and at creation by
`SwActor._preCreate` (`updateSource({ items: [one new Item] })`), never to a character that
`hasNaturalWeapon`. **A natural weapon is always in hand** (the weapon model sets `held` at
prepare whatever the stored state), takes no hand, is refused by `setCarryState` at no cost, is
never loot (`isLoot`), is left out of the glance, and **never stands in front of a real weapon**:
`longestMelee` (the longest reach, a real weapon before a natural one on a tie), `strikeOptions`
and `reloadOptions` in `weapon-traits.mjs` are the one place the
order of weapons in hand is decided, read by `reachWeapon` (`data/character/offense.mjs`),
`interceptWeapon` (`documents/movement.mjs`) and the Riposte (`documents/cards/position.mjs`).
**A new reader of "which weapon is in hand" goes through those helpers.** A character holding
only a bow now has its Natural Reach (2 ft), counts for Support and is offered an Intercept as an
unarmed Quick Strike. **Strike** (ruling 295): `BUILT_IN_MANEUVERS.strike` is
`SwActor#strikeWith({ strike, weaponId, dialog })` for a character (an adversary still gets the
card), the chooser is `module/apps/strike-picker.mjs` (`pickStrikeWeapon`, one button for each
weapon in hand, one choice asking nothing; `strikeOptionLabel` over `weaponNumbers` in
`helpers/actor-context.mjs`), and then the weapon row's own `rollAttack`; Strike left
`PAID_ELSEWHERE` (eight rows now) and `Cost.paidByWeapon` is retired; the row's three buttons are
`strikeWith` in the sheet, which uses the row's own Item. **The words** (ruling 296; no new kind):
`foe|ally|creature in sight` (`range: "sight"`: any token the nearness reading already counts),
`weapon loaded`, `ranged weapon loaded`, `weapon unloaded` (states read before a trait;
`WEAPON_STATES`), and `weapon` with no trait named is never a natural weapon. **The handbook was
not touched**: the Reload [N] cell that the plan called empty nests a one-cell table ("After
firing, you must spend N Interact actions before the weapon can fire again"), which python-docx's
`cell.text` does not read; **look in the raw XML before calling a handbook cell empty.** Mended on
the way: the Strike pills on a weapon's row were dim until hovered (a child's opacity cannot
exceed its parent's; `styles/character.css` undims the controls group that holds them with
`:has`). The release carries no new content: Strike's cell is printed in the 0.29.0 changelog
entry and `AUTOMATION_GRAMMAR.md` section 5 for Mike to paste, the Reload block printed with
0.28.0 is withdrawn, and his workbooks were not converted, built, staged or written.

**0.28.0 (Mike, 2026-11-15; rulings 281 to 289): the Maneuvers tab: even pips, only what applies,
Favorites.** Mike, with a screenshot of the tab: "Some of the action pips are different sizes";
"Many actions that should unavailable based on the situation are there. I would like to only show
Maneuvers that the system detects are applicable, but still allow the player to click a button to
see all Maneuvers ... if you are not Prone or Supine, you cannot Stand. If you have no Spells, you
cannot Cast. If nobody is within your reach, you cannot Grapple"; and "I also want players to be
able to 'Favorite' maneuvers; these are always at the top of the list and are always visible."
Planned first (`dazzling-floating-simon.md`; his decisions by question: the conditions written in
the sheets, also hidden for the wrong mode, a cost that cannot be paid and not your Opportunity,
Favorites on the character). **Every cost on a sheet is a drawn pip** (no ruling): `costParts` and
`costPipsHtml` in `module/config/actions.mjs` (pure, in the barrel), the `swCostPips` Handlebars
helper, `.sw-cost-pip` (a disc sized in `em`, the numeral cut dark with `-webkit-text-fill-color`
so `color` stays the disc's), `.sw-cost-join` and `.sw-cost-react` in `styles/sheet.css`; used at
every `.sw-action-glyph` site, in `action-pips.hbs` and on the Pass, Recenter and Item-window Cast
buttons; `system.glyph` is unchanged and every tooltip, dialog and spend line still reads it as
text, as do the small captions (the Overview's movement labels and Strike kinds), which were
never uneven. **A cost on a sheet goes through `{{swCostPips <glyph text>}}`.** **The `requires` kind, the twenty-second**
(ruling 282): a feature block on a MANEUVER'S OWN ROW and nowhere else, `[REQUIRES <condition> or
<condition>]`, every block on the row to hold, `or` for alternatives, `not` for a word turned
round; the words are a Condition's name (`conditionIdOf` in `module/config/conditions.mjs`, shared
with `prevent`), `supine` (accepted, known false until built), `bind`, `spell`, `shield`, `shield
raised`, `rigid`, `free hand`, `holding`, `weapon` with `melee`, `ranged` or a trait, `foe`,
`ally` or `creature` with `adjacent`, `in reach` or `within <feet>`, and `encounter`; stored `{
kind: "requires", any: [{ test, not?, ... }] }`; `REQUIRES` sits before `EFFECT` in
`FEATURE_KEYWORD_LIST`; **no hook and no hook point**, never in `EFFECT_TAGS` or `EFFECT_KINDS`.
**Everything the tab decides is one pure module, `module/rules/requires.mjs`** (`readRequires`,
`requireWords`, `checkCondition`, `availability`, `requiresFor`, `maneuverStatus`, `freeHands`,
`arrangeManeuvers`), driven by the self-test. **Three answers, not two** (ruling 283): a word is
true, false or null ("cannot tell"); a block fails only when every alternative is known false;
`not` of null is null; so a row is left out only when the system knows. **The four reasons**
(rulings 284 to 286; `maneuverStatus`, `STATUS_REASONS`): `requires`; `mode` (in an encounter, an
Exploration Activity or a Downtime Endeavor, by `isExploration` / `isDowntime` or the trait);
`opportunity` (in an encounter, not the turn, no permit, anything but a Reaction, which for the
tab is the flag, the trait or a Trigger); `cost` (in an encounter with `trackActions` on, the
cheapest of `actionCostOptions` and a Reaction's own cost above the actions left). **The engine's
five** carry their conditions as the same words in code: `ENGINE_REQUIRES` in
`module/documents/maneuvers.mjs` (cast `spell`; close `controlling`; gain-control `bind`, `not
controlling`; raise-a-shield `shield`; pass `encounter`); a block in the cell replaces them.
**The situation is read in one place**, `module/helpers/situation.mjs` (`situationOf`,
`maneuverRow`, `statusOf`; ruling 287): `actor.statuses`, `system.bind.state`, spell Talents, held
shields, weapons and gear, `freeHands`, and who is near (every other token on the viewed scene the
CHARACTER's token can see by `canSeeToken`, never a `hidden` token, a party token or a dead body,
null with no token on the scene or while Blinded; `gapBetween`; "in reach" the longer of
`reachesOf(actor).total` and `.natural`, since `totalReach` is 0 with only a ranged weapon in
hand; a lazy getter, worked out only when a row asks and once for the tab), the
encounter, the actions left, `isTurn` and `hasPermit`, never `canActNow()`, which is true for any
GM: **the GM sees what the player sees**. **The tab** (`module/apps/actor-sheet.mjs`):
`#maneuverRows` builds every row once (the Talents' Maneuvers, the character's own, then the
Basic ones, so an owned copy stands over the Basic row of its name), `#prepareManeuvers` arranges
them (`context.maneuvers`; the old `basicActions`, `talentActions` and `actionItems` are gone),
`templates/actor/maneuver-row.hbs` is the one row partial, the toolbar's button is
`toggleAllManeuvers` over the client setting `showAllManeuvers` (no config entry, the
Constellations toggle's pattern; ruling 281), and the bookmark is `toggleFavorite` over
`flags.starwrought.favoriteManeuvers` on the character, slugs in the order marked, written with
`swAnnounced` (ruling 288). **It watches** while open (`#watchManeuvers`, released in `_onClose`;
`MANEUVER_WATCH_HOOKS`): the Combat and Combatant hooks, `createToken`, `deleteToken`,
`controlToken`, `canvasReady`, the three ActiveEffect hooks (another creature's Conditions), the
three Wall hooks, `createSetting` and `updateSetting`, and `updateToken` for x, y, size, hidden,
disposition; a 150 ms `setTimeout`, then a fresh signature of the rows against the one last drawn
(kept in `_onRender` only when the `actions` part was among the parts rendered, since every
render prepares the whole context), and a render of the `actions` part only when they differ,
never on a LIMITED user's sheet, which is the glance alone. **Nothing is refused** (ruling 289): a
dimmed row is used as any row. **Only a Basic row gives way to a row of its name**
(`arrangeManeuvers`, `isBasic`): two Items of one name on a sheet are both listed. The release carries the kind alone: the
twenty-eight blocks are printed in the 0.28.0 changelog entry and in `AUTOMATION_GRAMMAR.md`
section 5 for Mike to paste, and his workbooks were not converted, built, staged or written.

**0.27.0 (Mike, 2026-11-15; rulings 269 to 280): the Bind, automated.** Mike asked "what
automation do we have around creating, closing, controlling, and/or breaking a bind?", then "Plan
it" (`dazzling-floating-simon.md`; his decisions by question: only a fighter's own movement ends
a Bind, the shield exception, Parry follows its Talent, the Quick Strike rule kept, a Cast is an
attack, Gain Control's Failure makes the Bind neutral, and three extras built: Form a Bind by
hand, an adversary's Gain Control, momentary Control by Size). **Every Bind decision is one pure
module, `module/combat/bind-rules.mjs`** (`usesBoundImplement`, `attackBindPlan`,
`movementBindPlan`, `bindOffer`, `gainControlOutcome`, `sizeGap`, `isLarger`, `momentaryFor`,
`momentaryStep`, `BIND_END_REASONS`, `MOMENTARY_FLAG`, `PRESSED_FLAG`), driven by the self-test;
the callers only write. **Attacks** (rulings 270, 273, 276): with every die in and before the
first result card, `AttackCoordinator.#planBinds` builds the plan ONCE for the whole attack and
`#endPlannedBinds` writes it after the card holds it
(`workflow.bind`, in `AttackWorkflow.create`, `projectFor` and `PUBLIC_KEYS`: the attacker's Bind
ends for the bound implement, another weapon or a Cast; a defender Controlling someone else loses
the line; the shield exception reads the shield-bearer's Strike at the Controlled partner as one
with the bound implement), ends every Bind it may write by identity (`endBind({ id, reason })`)
and names the rest in the attack card's log; what outlives the Bind rides on each card's flags,
`controlZone` (the Zone the attacker's Control held open: `SwDamage.roll` offers it,
`SwDamage.apply` and `zoneProtection({ exposed })` read it as Exposed, for the card's own target,
through the GM's relay too) and `controlledAttack` (an adversary's Threshold:
`attackThreshold(attacker, maneuver, { controlled })`, `thresholdForCard`); a reroll copies both.
A Strike or a Cast with no target runs the same plan in `rollAttack` and `castSpell`. Through
0.26.1 the three rules lived in a character's weapon Strike alone, at the blind die, so the Zone
closed before the Controller's own damage. **Movement** (rulings 269, 277, 278):
`settleBindOnMove` in `documents/movement.mjs`, from `chargeMovement` and outside the
`trackActions` block, for every drag the system counts as the fighter's own (never `swNoCost`,
an undo, a GM's off-turn drag, a token outside the encounter); a **Close** is the Controller's
Step that ends nearer the partner, centre to centre, with no click (`close` is in
`PAID_ELSEWHERE`, which ended a double charge); the larger of two fighters two or more Sizes
apart keeps the Bind. **Gain Control** (rulings 274, 275, 280): `SwActor#gainControl({ item,
free, note, from, dialog })` in `documents/actor/bind.mjs`, `BUILT_IN_MANEUVERS["gain-control"]`
and a Bind-line button; a character's Melee check against the partner's Guard
(`helpers/threshold-read.mjs`, `readTargetThreshold`, which `SwItem` shares), gate and ❶ at the
roll; an adversary posts a request card (`GAIN_CONTROL_REQUEST`) and its partner rolls Guard
(`kind: "check"`, slug guard) against `attackThreshold(..., { controlled: false })`, read through
`gainControlOutcome(..., { inverted })`; the card's flags carry `gainControl { bindId, userUuid,
partnerUuid, state, inverted, from }` and `documents/cards/gain-control.mjs` draws the result and
the one button from them and the live Bind (`drawGainControlWidget`, `applyGainControl`,
`rollGuardFromCard`, `answerTo`, `registerGainControlCards`). **A result is written once** (the
review): the Bind card the write posts carries `flags.starwrought.gainControlApplied` (the check
card's id; `appliedRecord`, the `applies` option of `takeControl`, `releaseControl` and
`formBind`), and the button is offered only while none exists, the result changes something and
the Bind is still in the state the roll began from (`gc.state`; `gainControlForReroll` sets it to
the live state for a reroll's card); `GAINING` holds a fighter to one Gain Control at a time; the
adversary's Attack Threshold is withheld whoever rolls; a blind roll is not auto-applied. **The
Bind record gained
`pressed`** (a one-shot token: the Controlled side's `#writeBind` puts a flagged Off-Guard on
itself, `flags.starwrought.pressed` on the effect, only in an encounter, taken off by
`settleBindWindows` in `rules/effects-state.mjs` as that fighter's Opportunity begins and at the
encounter's end, which also reaches a body that left the tracker: the first condition with an
expiry of its own), and the Controller of a momentary Control carries
`flags.starwrought.momentaryControl`, counted in the same sweep and ended with
`releaseControl()` (also the Bind line's Make neutral). **`pickUpMirror` is strict on a live
update** (id, Zone and `pressed` too) and lenient in the load sweep. **Parry** (ruling 271,
replacing 131): `bindOffer` in `dice/check/position.mjs`; a Parry's neutral Bind adds the
`gainControlFree` button (`gainControlFromCard`: forms the Bind if absent, then
`gainControl({ free: true })`, once for a card). **Form a Bind by hand** (ruling 279):
`formBindByHand` and `apps/bind-picker.mjs`, on both sheets' header while in an encounter and in
no Bind. **The handbook**: `PROPOSALS["bind"]`, four tracked changes in v4.25 itself (backup in
`backup/pre-0.27.0/`). Not driven live: a Cast (no spell ships enabled) and a table with no GM.

**0.26.1 (Mike, 2026-11-15; no ruling): N/A in an Automation cell means "no automation".** Mike:
"For Maneuvers, Talents, etc. that do not require automation, I am going to put N/A in the
Automation field. Make sure the engine doesn't confuse that with automation grammar." Planned
first (`dazzling-floating-simon.md`). **A line that says only "no automation" is skipped by the
grammar as a blank line and a `#` comment are** (`isNotApplicable` in
`module/rules/syntax.mjs`, pure; called first thing in `parseAutomation`'s line loop): `N/A` in
any case, `NA`, `N.A.`, `None`, a lone dash, with or without a full stop or square brackets. It
is the whole LINE: `[EFFECT N/A]`, `CHECK: N/A` and `N/A for now` are still mistyped lines.
`N/A` beside rules is one warning (`NOT_APPLICABLE_WITH_RULES`, with its row in `RULES` in
`build_report.py`) and the rules stand. A cell that says nothing else is an empty cell to the
build (`isNotApplicableCell`; `parse_rules.mjs` and `automationOf` in `build_foundry.mjs`), so
the Item's Automation box is empty. `highlight_automation.py` never paints such a cell, clears
an old red, and counts them ("N marked N/A"; `notApplicable` in `lib/parse_cells.mjs`'s reply):
**a blank cell is a row Mike has not reached, an N/A cell one he has**. The converter needed no
change (`blank_none` already blanks an exact `N/A`, `None` or dash in every column of every
sheet; the gaps were the red-cell tool, the other spellings, and a world Item's textarea). **A
new kind must not take `na`, `none` or a dash as its word, tag or keyword.**

**0.26.0 (Mike, 2026-11-15; rulings 252 to 268): the PHB v4.25 sync.** The first handbook sync
since v4.24 (`v4.25-sync-report.md`; planned in `dazzling-floating-simon.md`, Mike's decisions by
question, three before the plan and four on its first draft). v4.25 removed every Talent's and
every Maneuver's details from the book (the HANDBOOK RULE's two halves, above; ruling 264) and
changed seven sentences. **One die for each defender** (ruling 252; Area Attacks, and Mike: "ANY
attack ... with multiple targets should be treated in this same way"): every pairing the attacker
rolls keeps its own whole roll on `target.roll` (`AttackWorkflow.rollDataFor`; `workflow.attackRoll`
is never written again and is read only for a card 0.25.0 left mid-attack); `outstandingFor` lists
one `rollAttack` per waiting pairing; `#submitRoll` fills the named pairing alone; a die is stale
only against its own reveal (`AttackWorkflow.rollCurrent`, `#rollCurrent` in the coordinator), not
the phase line; `AttackCoordinator.rollFor(workflowId, targetId, { dialog })` QUEUES one roller's
dice on the roller's client (`#rolling` by pairing, `#rollQueues` by roller, `#rollNow` the die),
so a once-only bonus is used by the first die before the second is built (ruling 254), and a
second click on a pairing joins the first; the card has a Roll Attack button on each row whose
`ownerUuid` is the ATTACKER (the one attacker button and the header roll line are gone), the
Combat Prompt one task per die; `rollBlind(attacker, maneuver, target, link, { dialog, first })`
names the defender in the dialog (`targetName`, `cfg.dialogTitle`); a Shift-click rolls with no
dialog. **A reroll is one pairing's** (ruling 253; `siblingResolutions` is gone; reverses ruling
155 and 0.5.3). **A Prepared Committed Strike keeps every target** (ruling 267;
`preparing.targetUuids`, `rollAttack`'s `targetUuids`). **Multipliers and Divisors combine where
two effects meet on one value, and nowhere else** (rulings 255 to 257; `combineFactors`,
`applyFactors`, `combineDifficulties`, `speedAfterLegs` in `module/config/movement.mjs`, pure):
overlapping Difficult terrain (`SwTerrainData.resolveTerrainEffects`: two at ×2 are ×3), the
party's Travel Speed (`partyTravel`: `ACTIVITY_SPEEDS` and `TERRAIN` carry an `effect`, each
member's figure combined first, the three printed figures rounded down), and the Legs; a Step, a
Crawl, a Leap, a Rush, a second Legs Wound and the damage order are left as the book words them.
**The Critical Hit effects are tracked until a Recenter** (rulings 258 to 260):
`system.zones.<zone>.critical` on the shared actor model, set by the damage pipeline through
`SwActor#setCriticalEffect` (`documents/actor/position.mjs`), cleared by `recenter()`, switched
by hand from the burst on each Zone of both sheets (`toggleCritical`); Arms −2 Situation
(`SW.ARMS_CRITICAL_PENALTY`: a character's `attackModifiers`, an adversary's `attackThreshold` and
flat roll; −4 beside an Arms Wound, Mike's answer), Legs the Speed (a third with a Wound), Head
`reactions.blocked`, Torso Off-Guard (the condition, and read off the Zone in `prepareDefenses`;
the Off-Guard is the Critical Hit's OWN, put on only when none is there, flagged
`flags.starwrought.criticalHit` on the effect, and taken off by `_endCriticalOffGuard` only when
flagged, so the GM's palette Off-Guard outlives a Recenter; ruling 259). A switch by hand goes
through the audit (`CRITICAL` in `documents/audit.mjs`).
**Persistent Damage**: two effects of one type are two (ruling 261; `persistentDamageOf` no
longer hides the Torso Wound's bleed beside another). **One Reaction at a time** is left to the
table (ruling 262, Mike's choice). **Target what is inside a template** (ruling 263;
`module/canvas/area-targets.mjs`): Foundry v14's templates are Regions drawn in template mode; the
system flags one as it is created (`flags.starwrought.template`, `preCreateRegion`), and when its
maker draws, moves or reshapes it their targets become the tokens inside (`tokensInside`,
`TokenDocument#testInsideRegion`; client setting `templateTargets`), with a Regions-controls
button and `game.starwrought.targetInside()` for the same by hand; a Region with a behavior is
never a template; a player never targets what they cannot see (`token.hidden`, or
`!token.object.visible`), and the GM's automatic step leaves a hidden token out while the button
takes it (`hidden` option). **The redline is in the edition itself** (ruling 265; `phb_propose.py
--in-place`, `PROPOSALS["v4.25-redline"]`, backup in `backup/pre-0.26.0/`): fourteen paragraphs,
the Subordinate Maneuver rule in Chapter 8 among them and **Mike's Supine rules** in the
Conditions table (ruling 266: redlined, NOT built; the system has Prone alone and no Roll Over).

**0.25.0 (Mike, 2026-11-15; rulings 245 to 251): Pay It Forward, the Subordinate Maneuver rule,
and the first named Effect.** Planned first (`dazzling-floating-simon.md`; Mike's decisions by
question: a general Subordinate Maneuver rule with the tag word SUBORDINATE, named Effects in two
steps, the recipient anyone but you, no trigger refused) and built as one rule kind, one condition
and one `ALTER` property; no data and no handbook moved, and the rulings are system decisions in
the 0.25.0 changelog entry. Mike asked what to type in Reciprocal Effort's cell ("You may use Pay
It Forward once per round instead of once per encounter"); nothing could be typed until Pay It
Forward itself was automated, and its text was in no file of the repository (it is in his draft
workbook, `C:\Users\Dad\Downloads\StarWrought_Human_Talents.xlsx`, Talent Maneuvers sheet: ⓿, once
per encounter, "have just finished a check that consumed a beneficial Aid result from another
creature ... Aid one other willing ally as a ⓿ Maneuver"). **THE SUBORDINATE MANEUVER RULE (Mike,
standing): "any time a maneuver says to perform another maneuver as part of it, it is at the
original maneuver's listed cost (i.e. costs 0 additional actions) unless otherwise specified."**
**`SUBORDINATE`** (ruling 245; kind `subordinate`, the twenty-first,
`module/rules/kinds/subordinate.mjs`), on the MANEUVER'S OWN ROW and nowhere else: `SUBORDINATE:
<Maneuver>; IF: EFFECT(<name>, used); LIMIT: round | encounter; IF: RANK(...)`, one descriptor (a
Maneuver; a Constellation and the row itself refused), stored `{ kind: "subordinate", to: { name,
slug, type }, used: { name, slug } | null, limit, when }`; two hooks on existing points, `use`
(a refusal, or `{ item, perform: { slug, name }, marks }`) and `card` (a `ruleUse` button).
**`EFFECT(<name>, used)`** (ruling 247; `readCondition` in `module/rules/effects.mjs`, `CONDITIONS`,
`EFFECT_STATES`): NAMED EFFECTS, STEP ONE of two (Mike's Fantasy Grounds idea: "using a Maneuver
can grant a custom Effect on a target (with a specific duration), and other modifiers/effects can
be applied IF that custom Effect field is on the target"). Stored under its OWN ops key, `ops.used
= { name, slug }` (`emptyOps`, `refuseComponents` in `module/rules/operators.mjs`), never in
`when`, where a condition with no rank holds for an Untrained owner; read by `subordinate` alone,
refused by every other kind (`bonus` in one line of its own), the plain `EFFECT(<name>)` and `IFT:
EFFECT(...)` refused as step two. **The used Effect** (`module/rules/given.mjs`, pure: `usedEntry`,
`usedLive`, `usedOf`, `usedEffects`, `isUsedKey`, `usedFlagKey`): `flags.starwrought.rules.used
.<maneuver> = { id: "used:<maneuver>", label, maneuver, maneuverName, by, byName, value, type, to,
from, combat, round, during }` (`from` the card of the check that gave the result), written by `markUpdates(actor, marks, moment)` in
`module/rules/effects-state.mjs` in the same update that deletes a pending result a roll used,
only when the moment qualifies (an encounter, an Opportunity running, the roller's OWN, a bonus,
given by another); the moment is `momentFor` in `module/rules/scene.mjs` (`actor.isTurn`), handed
in because `markUpdates` is driven from Node. Every roll passes through that one place (a check, a
blind Strike, a Defense roll, relayed marks). Held only for its Opportunity; taken off by
`endManeuverMoves` (the 0.24.0 sweep: every turn change, a lone fighter's step, the Combat's end)
and by the Maneuver it triggers (a `per: "effect"` mark `used:<maneuver>`); `removeUsed` is the
GM's bin; the Combat's end also takes every used Effect of that Combat from a holder who left the
fight. **A card knows its roll used a result, and which**: the `give` kind's modifier carries
`given: <maneuver>` and `givenFrom: <the give's card id>`, `cardFlags`
(`module/dice/check/card.mjs`) keeps both, and the button is offered only where `givenFrom` and
the used Effect's `from` agree. **`ALTER`'s eighth property,
`limit`** (ruling 250; `LIMIT_PROPERTY`, `LIMIT_VALUES` in `given.mjs`), `VALUE: round | encounter`,
stored FLAT as `per` (a `limit` key would read as the ALTER's own to `summarizeOperators`),
replaces the row's `LIMIT:` and never adds a use; `limitOf(rule, alterations)` is the limit that
stands, `limitKey` and `limitSpent` are in `operators.mjs` since this release, shared by `permit`
and `subordinate`, so Move Together's limit is alterable too. **Performing** (ruling 246;
`module/documents/item.mjs`): on an answer with `perform`, `#useWithRules` posts no card and pays
nothing; `#performSubordinate` finds the Maneuver (`#findManeuver`: the actor's own, the Basic
Maneuvers, the world, the pack) and uses it with `partOf: { label, cost, marks, gated, note }`;
`#useManeuver` takes `partOf` out beside `prepared`: the PARENT's cost replaces the Maneuver's
own, the gate and the spend carry the parent's name, and the marks are filed where the cost is
paid (the roll's `beforeRoll`, or at once with no roll), so a closed dialog spends nothing;
`paidElsewhere` no longer answers for a kind that also has a `use` hook; `rollRelevantCheck` takes
a `note`. **The card** (ruling 251; `module/documents/chat.mjs`): the kinds' offers are drawn on
Attack and Defense cards as well as check cards (`RULE_OFFER_CARDS`), an offer may name its
`icon`, `ruleUse` uses the offering Item (`useByRule`), and `registerRuleOfferCards` redraws a
roller's recent cards that carry a given result when `flags.starwrought.rules.used` changes (and
at no other time: a redraw resets what a card holds unsaved), so a button goes when the Maneuver
is used or the Opportunity ends. **Refused** (ruling 249): in a fight, no used Effect held, a
second use within the limit, and a rank the line asks for that the owner has not reached (with no
answer the use fell through to a plain one). **A use the rules refuse no longer asks the GM
first** (mended on the way): off-turn, `#useManeuver` and the Talent path leave the request card
to `#useWithRules`, after the refusals, so Move Together with nobody targeted is refused and
asks for nothing. **"Immediately after that check"**
is the rest of that Opportunity (ruling 248). **Not built**: named Effects, step two (a Maneuver
granting one to a target; bonus lines reading `IF:` or `IFT: EFFECT(<name>)`); a built-in, a
Strike, a Cast or a movement row as the subordinate; a Prepared parent; two `SUBORDINATE` lines on
a row; a subordinate chosen at use; one Aid for several allies. **The client's resolver wants the
Maneuver in the pack or the world**: an `ALTER` naming a Maneuver that exists only as a
character's own Item is "names no Maneuver" (seen live; the test world has a world fixture).
**The release carries the kind alone**: Pay It Forward has no row, Aid's row has no `GIVE` lines
and Reciprocal Effort's cell is a draft, all on Mike's sheets in progress, and
`data/ancestries.xlsx` and `data/maneuvers.xlsx` were not converted, built, staged or written.

**0.24.0 (Mike, 2026-11-14; rulings 239 to 244): Move Together, and the Talent that changes it.**
Planned first (`dazzling-floating-simon.md`; Mike's decisions by question: pay at the click, a Move
however short unless the Talent, warn and go on, the tag word PERMIT) and built as one rule kind
and one `ALTER` property; no data and no handbook moved, and the rulings are system decisions in
the 0.24.0 changelog entry. Mike asked whether Coordinated Footwork's Effect should change or the
grammar should grow; neither could be answered until Move Together itself was automated, where the
one thing that bit in play was the ally's off-turn drag waiting for the GM (0.19.0). **`PERMIT`**
(ruling 239; kind `permit`, the twentieth, `module/rules/kinds/permit.mjs`), on the MANEUVER'S OWN
ROW and nowhere else (`context.itemType === "action"`), on the existing `use` hook point:
`PERMIT: move; FOR: allies 0; LIMIT: round`, one descriptor (`move`, `PERMIT_WHAT`), `FOR`
required and never `self` (`PERMIT_WHO`), `LIMIT` the row's Frequency, `IF: RANK(...)` the owner's
rank (never `roll`), refused inside an `[AURA ...]` block; stored `{ kind: "permit", what, for:
{ who, range }, limit, when }`. **`ALTER` reads a seventh property, `movement`**, value `step`
(`MOVEMENT_PROPERTY`, `MOVEMENT_VALUES` in `module/rules/given.mjs`; its own parse branch in
`kinds/alter.mjs`, stored `movement: "step"`, left out of `buildTable` and of the `gives` hook).
**The `use` hook point grew** (`ruleUses` in `module/rules/engine.mjs`): the context carries
`scene`, the target's `token` and `tokenId`, `encounter.combatant` (`encounterContext()` in
`module/rules/scene.mjs`), a `nonce` and `alterations` (`alterationsOf(actor, item)`: the owner's
`alter` rules naming the used Maneuver, Off dropped, a line on Skip handed over `skipped` and a
one-roll custom effect to be used up, each with the `marks` the kind hands back when the use
counted; the used Item's own lines still read a Skip as On), and an answer may carry
`refuse`, `warn` and `marks`. **`SwItem#useWithRules`** (`documents/item.mjs`) refuses before it
gates (a refused use spends no GM permit), pays with `announce: false` and the spend line on the
Item's own card with the warnings (`warns` in `templates/chat/item-card.hbs`), honours
`trackActions`, applies the answer's `write` and files its `marks` (`writeRuleMarks`); this holds
for every Item with a use rule. **The record is pure and lives on the USER alone** (ruling 244;
`module/rules/maneuver-move.mjs`): `flags.starwrought.maneuverMove = { nonce, combat, round,
during, from, userTokenId, allyTokenId, allyName, range, step, moved }`, live only while its
Combat, round and `during` (the combatant whose Opportunity was running at the use) are current
(`recordLive`); the ally's client writes `flags.starwrought.maneuverMoved = { nonces: [...] }` on
its own actor (the uses it has moved for, the last six kept, `usedNonces` and `withUsed`: two
fighters may permit one ally in an Opportunity) and the user's drag sets `moved`; no relay. `moveRoleFor` reads the role of a token under
the live records and `asManeuverMove(move, held)` re-reads a classified drag (`kind`, `moves`,
`prepaid`, `charge`, `forced`). **The drag** (rulings 240 to 242; `documents/movement.mjs`):
`maneuverMoveOf(token)` is the one answer for the charge and the ruler; a live record skips the GM
request and `mayActNow`, counts for the GM's drag of the ally's token, forces a Move however short
(never a Rush; a Step within half Speed only with `step`; a Speed 0 crawl stays a crawl), takes
one Move off the user's charge, marks the use with a synchronous guard (`begun`) outside the
tracking block, and notes it on the move's card (`maneuverNotes`: paid for at the use, made
outside the fighter's own Opportunity, and the ally's end gap when it is above the row's range,
said and never enforced). `canvas/ruler.mjs` prices through the same helper (the label's "paid",
the colour, the cap); a token that is not a fighter in the encounter has no role. **A record ends
with the Opportunity it was used in**: `endManeuverMoves(combat, { current, round, ended })` in
`module/rules/effects-state.mjs` takes off every record that is not of the Opportunity now
running, on each Actor's responsible client, from `onTurnChange` (any change: a step, a new
round, a rewind; a record written for the Opportunity that has just begun is left), from a lone
fighter's step (`settleLoneStep` locally and `onStepSocket` on every other client, `current`
null), and from `endEncounterEffects`, which takes the marks too; the ally's mark is never
cleared before the Combat ends, since it is compared by nonce. **The owner must be in the fight**:
`inFight` in the hook is a started Combat AND `actor.inEncounter`, else the card only.
**Refused** (ruling 243): nobody
targeted, yourself, a creature the `FOR` does not name, a second use within the `LIMIT`.
**Warned, and it still happens**: a gap above the range, no action left, not conscious, not in the
encounter. **Mended on the way, no ruling**: in `onTokenMoves` the "already charged" test for a
path split by waypoints ran after the Opportunity gate, so the second piece of a GM-approved
off-turn drag asked the GM again and the token stopped at its first waypoint already charged for
the whole path (since 0.19.0); the test runs first; and the GM's approval of an off-turn drag was
spent before the drag was measured, so a drop the cap refused or a twitch used it up (the review's
find; `permit` in `onTokenMoves`, spent beside `charged.add`). **Not built**: the order and the declared
routes, "can perceive your cue", willingness, a use taken back, a permitted Strike or Step as the
descriptor. **The release carries the kind alone**: Move Together's row and Coordinated Footwork
are on Mike's sheets in progress, the two cells are in the changelog for him to paste, and
`data/ancestries.xlsx` and `data/maneuvers.xlsx` were not converted, built, staged or written.

**0.23.0 (Mike, 2026-11-14; rulings 231 to 238): a Maneuver pays its own cost, and the Combat
window forgets old attacks.** Planned first (`dazzling-floating-simon.md`; Mike's decisions by
question: an unfinished attack ends with its Combat or its card and the GM gets a Cancel in the
window, a range of costs asks each time, three or more is Prepared by the book, the name pays and
the speech bubble only shows); no data and no handbook moved, and the rulings are system decisions
in the 0.23.0 changelog entry. **A. A Maneuver used from the sheet in an encounter pays its printed
cost** (ruling 231; Mike: "Aid's ❶ is not spent by the system ... why not?"; through 0.22.0 only a
Reaction, a built-in and one with a use rule paid). `SwItem#use`, case "action", in this order: the
built-in table; `#chargePlan` (nothing outside an encounter, with `trackActions` off (ruling 236),
for a Reaction, a passive row or a row paid elsewhere; a range of costs opens `pickCost` in
`module/apps/cost-picker.mjs`, one button per number of `SW.actionCostOptions`, pure, in
`module/config/actions.mjs`, and a closed pick ends the use before the gate, so it never spends the
GM's permit; ruling 233); the Opportunity gate, its label carrying the number chosen; a use-rule
Maneuver (`#useWithRules`, unchanged); the Reaction branch (unchanged: paid at once); **three or
more is Prepared** (ruling 234: `actor.prepare({ kind: "maneuver", itemUuid })`, and
`finishPrepared` uses the Item again with `prepared: true` BEFORE it settles the preparation, so a
roll dialog closed at Finish loses nothing); one or two with a check are paid in the roll's
`beforeRoll`, after a caller's own, so a closed dialog charges nothing (ruling 232); one or two with
no check are paid at once with `announce: false` and the Item's card carries the spend line.
`prepared` is `use`'s own word and is stripped before the roll config, whose dialog reads a
`prepared` of its own. **Rows paid elsewhere** (ruling 235): `PAID_ELSEWHERE` in
`module/documents/maneuvers.mjs` (strike, cast, move, step, crawl, rush, leap, squeeze, each with
the i18n line its card says; the module still imports nothing) and `paidElsewhere(item)` in
`documents/item.mjs`, which also answers for an Item with `system.attack.enabled` and for one whose
rules carry a kind with a `card` hook (Quick Tongue's `reroll`) or a `prevent` hook on a carrier
with the Reaction trait, asked of the registry (the row would otherwise pay and the card's button
pay again). A new Maneuver the system pays for another way is a row in that table. A row that only
shows its card skips the Opportunity gate. **The gate is passed where the cost is paid**: a
Maneuver that rolls asks `canActNow()` up front (and `mayActNow` only to send the request card
when the answer is no) and passes `mayActNow` inside `beforeRoll`, so a closed dialog spends
neither the actions nor the GM's permit. **One use at a time**: `use` holds a Maneuver in `USING`
(actor uuid and Item uuid) around `#useManeuver`, so a double-click is one Maneuver and a second
Finish under an open dialog is refused; `finishPrepared` hands the Item a `beforeRoll` that stops
the roll when the preparation is no longer standing. **B. An unfinished attack ends
with its Combat or its card** (rulings 237 and 238; Mike: "it is always there. like if i load my
world now, they will still be there"). The attack record carries `combatId` (`#combatOf`: the started
Combat the attacker is a fighter in, by membership and not by `inEncounter`, which reads the viewed
Combat alone; `AttackWorkflow.create`, `projectFor`, and `PUBLIC_KEYS` in `attack-card.mjs`: a new
field on the record reaches the card only when it is in all three).
`AttackWorkflow.expired(record, { combatExists, heldElsewhere })`, pure, is the one reading: never
a finished attack; a Combat gone; no Combat unless another connected user is the stored
coordinator. `AttackCoordinator.rebuild()` never loads an expired card, and the client the
election names (`coordinatorFor(flags) === game.user.id`) writes it cancelled with `#expireCard`
(flags read again first; no refund); `register()` hears `deleteChatMessage` (`#onCardDeleted`: the
record marked cancelled in memory, the pending catch-up dropped, `#drop`) and `deleteCombat`
(`#onCombatDeleted`: the coordinator's `#cancel(..., { refund: false })`, else `#drop` when nobody
connected may write the card); `#persist` never re-creates a card a workflow has had; `live()` and
`outstanding()` go through `#inPlay`. A cancelled card's status is the plain "Cancelled"
(`Attack.cancelledStatus`), the reason in its log. The Combat Prompt's **Attacks in progress**
(`#watchList`, `mayControl`, the `cancelAttack` action asking the coordinator directly, since
`documents/cards/attack.mjs` imports the prompt) never opens the window and keeps an open one
open; `#dropSpentDrafts` forgets a draft once its target shows committed, so Reset defenses comes
back with nothing selected. **Three older defects mended beside it** (found by the review):
`migrateAuraVisible` was called and never imported in `data/items/talent.mjs` and `action.mjs`, so
every Talent's and Maneuver's `migrateData` threw (swallowed by Foundry, logged) from 0.17.0 to
0.22.0; the Combat Prompt's Commit waited for a Zone from every Posture, so it did nothing for
Drop Flat and Kneel Behind the Shield (it asks `postureNeedsZone` now); two i18n keys were written
twice. **0.23.1 (Mike, 2026-11-14: "plan it"; no ruling): the Pass row Passes.**
`BUILT_IN_MANEUVERS.pass` in `documents/maneuvers.mjs` is `actor.pass()`, so the row is a third
door to the one Pass beside the sheet's button and the tracker's; when a Pass is not possible
(not the actor's Opportunity, no encounter, Preparing) the method says why and does nothing, and
so does the row, by Mike's choice, the speech bubble being the door that shows the card. **Not
built**: Gain Control and Interact paid in two places, a Leap's
own cost, a row printed with a cost and a Reaction half of its own (it pays the half), and
`trackActions` over Strikes, Casts and Reactions (it has only ever gated movement in code; the
hint and FEATURES now say so).

**0.22.0 (Mike, 2026-11-14; rulings 223 to 230): what a Maneuver gives, and the Talents that
change it.** Planned first (`dazzling-floating-simon.md`; Mike's decisions by question: the ally's
Constellation named separately, a button on the card, Patient Assistance on a Success and a
Critical Success, the penalty's window a bonus's) and built as two rule kinds; no data and no
handbook moved, and the rulings are system decisions in the 0.22.0 changelog entry. Mike showed
Patient Assistance ("the Situation bonus provided by your Aid lasts until the end of the
recipient's second upcoming Opportunity") and Sure Assistance ("A critical failure on your Aid
check grants no penalty to your ally") and asked whether the grammar could say them. It could not,
because **Aid's own result was prose on the card**; so Aid's result is written first, and the
Talents change it. **`GIVE`** (ruling 223; kind `give`, `module/rules/kinds/give.mjs`), on the
MANEUVER'S OWN ROW and nowhere else (`context.itemType === "action"`): `GIVE: <value> <type>,
chosen | <Constellation>; IF: RESULT(<degree>)`, a modifier tag, one descriptor (`chosen`: the
Constellation is named when the result is given), exactly one `IF: RESULT(...)`, `IF: RANK(roll
...)` the rank ROLLED (ruling 217), the first line that holds for a degree its result; stored `{
kind: "give", value, type, to: { name, slug, type }, when, until }`. **`UNTIL:`** (ruling 224), a
component read after `GIVE` alone: `giver opportunity [N]` (the default; until the giver's Nth next
Opportunity BEGINS), `recipient opportunity <N>` (through the END of the recipient's Nth upcoming
Opportunity), `encounter`; `readUntil` and `untilWords` in `module/rules/operators.mjs`.
**`ALTER`** (ruling 225; kind `alter`, `kinds/alter.mjs`), on a Talent (or a custom effect row), in
the shape Mike drafted: `ALTER: <Maneuver>.<property>; VALUE: <value>`, **`VALUE:`** read after
`ALTER` alone and stored as `ops.set`; properties read: `duration`, `beneficial-duration` (a
window) and `critical-success`, `success`, `failure`, `critical-failure` (`VALUE: nothing`); any
other is refused as not read yet BEFORE the Maneuver is looked up; his `PRESERVE:` is no component
(an ALTER changes one property and never the roll, so a Critical Failure that gives nothing still
Flares). Both components are refused by name after every other tag in `readComponent`
(`effects.mjs`), since `bonus` reads its ops with no refusal list. **The pure half is
`module/rules/given.mjs`**: `buildTable(lines, alterations)` (the first line for a degree; then
the alterations by property, results set to nothing, `duration`, `beneficial-duration`, so the
more particular stands whatever the order, and of two changes to one property the later),
`sameGiven`, `pendingEntry`, `pendingRule`, `givenCarrier`, `settle`, `appliesNow`, the words.
**The `gives` hook point** (ruling 229; the sixth, calculated): `ruleGives(actor, context) -> {
table, notes, marks, traces }` in `module/rules/engine.mjs` hands each kind its rules on the Item
behind the roll (`from: "item"`, owned or not, since a basic Maneuver is used straight from the
compendium) and the roller's own (`from: "own"`); `give` reads the first, `alter` the second;
asked once per entry, and the table built with and without each traced entry, so a Skip or a
one-roll custom effect is spent only by a degree it CHANGES (never a shadowed line, never an
alteration of a result already gone); what the die did not spend is `traces`, kept on the card as
`given.unspent`, and `rerollCheck` files the marks of the ones the new die lands on. **The roll**:
`SwCheck.roll` asks for a character's check from an action Item after the die and `cardFlags`
writes `flags.starwrought.given { table, notes, maneuver, ally, combat, unspent }` (every degree at
the rank rolled, so a reroll copies it); `SwItem#use` passes the one targeted character as `ally`
(`#allyFor`), never `targetUuid`. **The give is triggered** (ruling 226;
`module/documents/cards/give.mjs`): `drawGiveWidget` in the chat render pass (Give Wren +1 to
Crafting / Other... / Give the result..., the notes, "Given to Wren: ..."; nothing on a card its
viewer may not read, nor on one that was thrown again, `wasRerolled`), `giveFromCard` with its
dialog, `applyGive` on the recipient's ONE writer (`writerFor`: the active GM's client, else the
recipient's first active owner's; one card at a time there, `giving`; it re-reads the card, the
asker must own its roller, who and which Constellation the only things taken from the request),
`give:apply` / `give:done` / `give:refused` over the system socket through `onChatSocket`, and the
give card (`flags.starwrought.kind: "given"`, `from` the check card's id), which IS the record that
the result was given (`givenRecord`; `registerGiveCards` re-renders the check card when one is
created or deleted). A token's Actor and the world Actor it is drawn from are one body (`sameBody`).
**The pending result** (ruling 227) is `flags.starwrought.rules.given.<maneuver slug>` on the
recipient, one per Maneuver, never a `system.effects` row (the sheet's form rewrites those);
`collectRules` indexes it as a one-roll carrier with one resolved `give` rule (`pending: true`),
the `give` kind's `modifiers` hook answers for it on the roll's slug and never under `staticOnly`,
`read`, `pairingOnly` or `leavePending` (so it is never in the sheet's Threshold, a Threshold read
never spends it, and a total that is itself the roll and writes nothing after, the tracker's own
Initiative die in `SwCombatant#_getInitiativeFormula` and a kept road roll, never carries it), and
`markUpdates` deletes the flag with the roll that used it. **The window** (ruling 228) is
counted on the entry (`until { who, combatant, n, begun }`) from the press, in the encounter
viewed: `onTurnChange` in `documents/combat.mjs` calls `settleGivenResults` (`rules/effects-state.mjs`)
as an Opportunity ends and as one begins, each Actor's responsible client writing; the elected
client remembers the turn step a completed circuit of Passes takes (`roundEndSteps`) and does not
count it; a lone fighter's step to itself writes no Combat update, so `settleLoneStep` settles
this client's Actors and tells the others (`rules:step`, `onStepSocket`, routed by
`onRulesSocket`); `deleteCombat` clears the Combat's results (`holdersOf`: the fighters, the
scene's tokens, the world's Actors); outside an encounter a result lasts until used, replaced or
removed. **The Effects tab** (ruling 230): `givenContext` in `helpers/effects.mjs` lists the
pending results read-only with a GM-only bin (`removeGiven`), one held over from another
encounter dimmed and uncounted; `EFFECT_KINDS` gains `give` and `alter`. **Three defects fixed on
the way, no ruling**: `rerollCheck` read the check's Item with `fromUuidSync`, which answers a
pack's index entry for a compendium Maneuver, so a reroll's card had no Item text (now awaited);
`onTurnChange` read `previous` and `current` after its awaits, which core rewrites on the next
turn change; and a `reroll` rule's button was drawn for a roller on their own blind roll, saying
the degree the card hid (the kinds' offers and the Give button are left off a card whose content
the viewer may not see). **Not built**: Carry the Plan's two
uses, Pay It Forward, a Condition given by a result, a give from a Maneuver with no check, an
adversary as the recipient, the other ALTER properties, and a Threshold Aid opens on. **The
release carries the kinds alone**: Aid's row and the two Talents are on Mike's sheets in progress,
the three cells are in the changelog for him to paste, and `data/ancestries.xlsx` and
`data/maneuvers.xlsx` were not converted, built, staged or written; the pack content did not move.

**0.21.0 (Mike, 2026-11-10; rulings 215 to 222): the USE tag and the substitute kind.** Planned
first (`dazzling-floating-simon.md`; Mike's decisions by question: offered and ticked when better,
only from Aid, the kind alone) and built as one rule kind; no data and no handbook moved, and the
rulings are system decisions in the 0.21.0 changelog entry. Mike asked whether the grammar could
say the Human's Cooperative Instinct ("When you Aid, you may use Presence + Origin proficiency in
place of the Attribute and proficiency normally used for that Aid check"; his generalisation:
"Replacing the Constellation AND the Attribute bonus for a check with something else"); his cell,
`[EFFECT USE: Presence, Origin, aid]`, was written before the kind, so the tag is his word. **The
shape** (ruling 215): `USE: <Attribute>, <Constellation>, <Maneuver>`, exactly three descriptors,
`use` the last entry of `EFFECT_TAGS` in `module/rules/effects.mjs`, naming the kind `substitute`
(`module/rules/kinds/substitute.mjs`; descriptors only, no value). The first is an Attribute or
`same`; the second the Constellation whose Proficiency Bonus is borrowed (Origin, a Skill, a
Defense) or `same` (a Maneuver, a Lore and a group refused, a rank word or a number as "a flat
Proficiency Bonus is not read yet"); `same` is "the term this check would use without this line"
and `same, same` is refused; the third is a Maneuver by name (a Constellation, a Defense, a scope
word, a Lore and `same` refused). Components: `IF: RANK(...)` and `LIMIT:` alone; `[AURA ...; USE:
...]` is refused in its own sentence. Stored: `{ kind: "substitute", line, text, attribute: <key>
| null, proficiency: { constellation, name } | null, to: { name, slug, type }, when, limit }`
(`to`, `when`, `limit` under `bonus`'s names, so `summarizeOperators` reads them; a flat-bonus
form would grow under `proficiency`); As read "may use Presence + Origin proficiency on checks to
Aid". **What a swap is** (rulings 216, 217, 219, 220): it replaces the roll's two base terms, the
Attribute Bonus and the Proficiency Bonus, and nothing else; the roll stays a check in its own
Constellation (the Flare preselection, Load Strain on Stealth, Constellation-targeted bonuses,
rerolls and the road-roll memory untouched). The rank a roll records, and every other rule's `IF:
RANK(roll ...)` reads, is the rank rolled, so the borrowed Constellation's when a swap stands
(Mike's Jack of All Trades prose: its +1 "does not apply to ... a check receiving a substituted
proficiency bonus"); on the USE line itself `RANK(roll ...)` is the check's own rank, before any
swap; Aid's "master with the check you attempted" is read at the rank rolled, which the card
prints. Kind `check` only, characters only, and only when the roll carries the named Maneuver's
Item (`item.type === "action"`, `slugify(plainName(item.name)) === to.slug`; Mike: "Only from
Aid"): never a Strike, a Cast, a Defense roll, a Threshold read or an Initiative, an adversary
rolls flat, and a check made without the Item is offered nothing. **The `substitutions` hook
point** (ruling 221; the fifth, calculated in category, defined with the kind):
`hooks.substitutions(entries, context, actor)` answers candidates that mirror the rule (`{ key,
item, label, attribute, proficiency, certain: true, mark? }`), pricing, choosing and writing
nothing, and is NOT named `use` (that hook point draws a Use control, `usableByRule`);
`ruleSubstitutions(actor, context) -> { candidates, marks }` in `module/rules/engine.mjs` is
`ruleModifiers`' twin over the roller's own rules (`context.rank` the check's own rank), a
candidate keeping its `marks` (its LIMIT, a one-roll custom effect's removal), which are filed
only when that swap is the one rolled, the top-level `marks` clearing a Skip line that would have
matched. **The check engine** (ruling 218; Mike: "I like you recommendation of offering it,
ticking it by default when it is a better pair"): `module/dice/check/substitute.mjs` is the pure
half (`swapTerms`, `substitutionRecord`, `chooseVariant`, `mergeMarks`; it imports nothing and the
self-test drives it from Node); `assemble` in `module/dice/check/modifiers.mjs` builds the
variants once (the check with its own terms, then one per candidate) onto
`cfg.substituteVariants`, and `chooseVariant` says which stands: `cfg.substitute` undefined is the
default rule (the swap whose whole assembled total is STRICTLY the highest, else none; "better" is
never the two base numbers, since another rule may read the rank), null none, a key that
candidate; `cfg.substituted` is the record, `cfg.attribute` stays the roll's own and `cfg.rank` is
the rank rolled; the dialog, `previewTotal` and a Shift-click read the one list, only the rolled
variant's marks are written, and one swap stands per roll. A Defense's two base entries carry
`base: "attribute"` and `base: "proficiency"` from `prepareDefenses`, so a check rolled with a
Defense Constellation from a Maneuver's Item finds and replaces them; a Defense roll and a
Threshold read never swap. **The screens**: the roll dialog's row above the other offers
("Cooperative Instinct: Presence and Origin (Trained) in place of Wits and Crafting (Untrained)",
the signed difference in the total beside it, a checkbox ticked by default when the swapped total
is strictly higher; the other offers follow the box too, the dialog drawing the union of the
variants' `ruleOffers`, each row remembering the variants that offer it, so a claim that reads the
roll's rank is shown under the terms it is offered on and a ticked row counts only when the
variant rolled offers it); the card's note in the same words and its flags
`flags.starwrought.substituted` (`key`, `itemName`, `attribute`, `proficiency { constellation,
name, rank }`, `from { attribute, slug, name, rank }`), `attribute` (the Attribute rolled) and
`rank` (the rank rolled); the Relevant Check picker's asterisk on a row whose number includes a
swap, with one hint line under the list naming the Talent (`SwCheck.preview(actor, config)`
returns `{ total, substituted }`; `previewTotal` stays its number); the Effects tab's On / Skip /
Off on a USE line (`substitute` in `EFFECT_KINDS`, which the self-test holds equal to the kinds
`EFFECT_TAGS` names), Skip or Off being how to decline a roll made with no dialog. **A bonus to a
Maneuver reaches a check rolled with a Defense Constellation from that Maneuver's Item** (ruling
222; the one exception to the `momentOnly` skip in `module/rules/kinds/bonus.mjs`; Humanity's +1
on an Aid made with Awareness, lost through 0.20.1); whether a bonus to every check reaches a
Defense rolled as a check is an open decision. **Three defects fixed on the way, no ruling**: a roll
dialog rebuild dropped the marks of the boxes the player left ticked (an armed claim not spent, a
one-roll custom effect not removed; `prompt()` now returns them and `SwCheck.roll` appends them
after the rebuild, each once); a kind's own name typed as a line (`substitute: ...`) is told
its tag rather than "is a feature" (a tag with no colon is told the colon); and, older than the
release and found by the adversarial review beside ruling 222, `callHook`'s second look under
`momentOnly` (`module/rules/engine.mjs`) counts APPLIED answers only, so a one-roll custom effect
or a Skip on a bonus to a Maneuver is no longer spent by a Defense rolled as a check with no Item
(a Wind roll), where the bonus was neither applied nor offered. `readTargetName` in
`module/rules/operators.mjs` is the one reading of a target's name for `bonus`, `reroll` and
`substitute`. **Not built**: a Constellation as the check a USE names (the Initiative question of
ruling 111, with the first Talent that wants it), offers on plain checks, `IF: UNSUBSTITUTED`, a
flat Proficiency Bonus (Working Knowledge's "+3 instead of +0"), `FOR` and auras, `CLAIM`, and
Aid's own outcome bonus, which stayed the card's text until 0.22.0. **The release carries the kind alone**:
Cooperative Instinct is a Talent on Mike's in-progress Human sheet, not a shipped one, and
`data/ancestries.xlsx` and `data/maneuvers.xlsx`, which he is editing by hand, were not converted,
built or staged; the pack content did not move.

**0.20.0 (Mike, 2026-11-08; rulings 205 to 214): the PHB v4.24 sync.** The first handbook sync
since v4.21 (`v4.24-sync-report.md`; planned in `lucky-kindling-walrus.md`, Mike's four decisions
by question). **Preparing spends two actions now** (ruling 205; `SW.PREPARE_SPEND`; Chapter 2 and
the Prepared trait say two, Chapter 4 and the Preparing condition still say one and are redlined
in `Starwrought_Players_Handbook_v4.24_preparing_proposal.docx`). **Three kinds of action**
(ruling 209): a row typed Activity is an Exploration Mode Item and one typed Endeavor a Downtime
Mode Item wherever it sits, from `data/activities.xlsx`, `data/endeavors.xlsx` and the Skill
sheets, under the ids the roster rows had; the roster blocks are gone; Hustle rolls Endure;
Provision is gone (ruling 211). **The row's Type wins and `assets/index_sheets.py` keeps every
`_Tree Index` current** (ruling 206). **Every ungranted Maneuver is basic** (ruling 207). **The
Lore template is skills.xlsx's sheet** (ruling 208). **The Constellation column is the check a
row rolls** (ruling 210). The Necromancer's Opening Vigor is 8 (ruling 212), Supine waits for a
definition (213), Look Harmless's Reach limit is 1 (214). The book's new Ancestries, Cultures and
Skills, which Mike authored in the sheets between the 5th and the 8th, reach the pack sources for
the first time with this release.

**0.19.0 (Mike, 2026-11-08; rulings 199 to 204): the playtest's eight.** Planned first
(`playtest-plan-0.19.0.md`; Mike's four decisions by question) and built in one release; no data
moved and the rulings are system decisions in the 0.19.0 changelog entry. **A fighter with no action
left and nothing reserved is passed over** (ruling 199; `SwCombat#canTakeOpportunity`, the one
reading behind `nextTurn`, `opportunityHolders` and the tracker's dimmed row; a Preparing fighter
keeps its Opportunity; when nobody can act the round ends; the Pass and spend stamps on a Combatant
are forgotten as its Opportunity begins, a 0.4.0 bug). **Finish waits for the next Opportunity**
(ruling 200; `preparing.ready`, written by `beginOpportunity`; Abandon any time; the GM's sheet
click forces). **The Wind card and roll are public** for a player's fighter (ruling 201;
`lockRollMode` on `SwCheck.roll`). **A Maneuver outside your Opportunity waits for the GM**
(ruling 202; `SwActor#canActNow` / `mayActNow` in `documents/actor/actions.mjs` is the one gate,
called before the effect by every spend site and `preMoveToken`; the request card in
`documents/cards/opportunity.mjs` with GM-only Approve and Refuse; a one-shot permit flag; never a
Reaction, a Posture, a Defense roll, a reroll, Finish, Abandon, Pass, the pips or the GM's own
creatures; "nothing is ever prevented" now reads "an overspend is never prevented"). **Take Control
by hand and the Control's Zone on the Bind** (ruling 203; `SwActor#takeControl`, `system.bind.zone`
on both sides, opened and closed by the Controlled side's own `#writeBind`, so the Expose relay is
not needed for a Control; `SwActor#sayExposed` is the one Exposed card; `attackThreshold` reads the
−2 for an adversary; `apps/zone-picker.mjs` is the shared dialog). **The glance** (ruling 204;
`module/canvas/glance.mjs`, `glanceData` read by the hover card and by both sheets'
`_configureRenderParts` for a LIMITED user; client setting `showGlance`). The Constellations tab's
filter box (`#filter`, `_onRender`, the sheet's one listener outside `actions`) and the Token HUD's
zoom counter-scale (`--sw-hud-scale`) are UI with no ruling.

## Where the source of truth lives

**THE WORKBOOKS WERE RENAMED ON 2026-11-15 (Mike; system 0.30.0, ruling 303).** A talent workbook
is `data/talents_<what>.xlsx` and an actions workbook `data/actions_<what>.xlsx`:

| Was | Is |
|---|---|
| `maneuvers.xlsx`, `activities.xlsx`, `endeavors.xlsx` | `actions_maneuvers.xlsx`, `actions_activities.xlsx`, `actions_endeavors.xlsx` |
| `ancestries.xlsx`, `cultures.xlsx`, `callings.xlsx`, `skills.xlsx` | `talents_ancestries.xlsx`, `talents_cultures.xlsx`, `talents_callings.xlsx`, `talents_skills.xlsx` |
| `defenses.xlsx`, `combat_styles.xlsx`, `magic.xlsx` | `talents_defenses.xlsx`, `talents_combat_styles.xlsx`, `talents_magic.xlsx` |
| `weapons.xlsx` | `talents_martial.xlsx` |
| `backgrounds.xlsx`, `languages.xlsx`, `equipment.xlsx` | unchanged |

The converter tells a tab by what is in it. **Since 0.40.0 one fact comes from a talent
workbook's NAME: the Category of its Constellations** (ruling 411, which reverses ruling 303's
"the names decide nothing" for that one fact): the name with its `talents_` prefix removed must
be ancestries, cultures, callings, skills, defenses, combat_styles, magic or martial, and any other
name stops the build. **Mike restructured the actions workbooks again on 2026-11-20**:
`actions_maneuvers`, `actions_activities` and `actions_endeavors` are deleted in his working tree
and `actions_basic.xlsx`, `actions_origin.xlsx` and `actions_skill.xlsx` replace them (no index
tab; read by the converter since 0.40.0; **committed and built since 0.50.0**, when the three
old workbooks left git). **Since 0.52.1 `actions_calling.xlsx` is the fourth**: the Maneuvers
the Callings' Talents grant, one tab for each Calling that has any. **Since 0.53.0
`actions_martial.xlsx` is the fifth**: the five Maneuvers the Melee and Ranged Talents grant
(tabs Melee Actions and Ranged Actions).
This section and Known outstanding work name the files as they are NOW.
**The dated release paragraphs under Standing design rules and the Cleared paragraphs name them
as they were then**: read `data/maneuvers.xlsx` there as `data/actions_maneuvers.xlsx`, and so on.
`actions.json` and the action documents keep the old names inside them until the next full
content build writes them again.

- **The highest-numbered `Starwrought_Players_Handbook_v*.docx` is authoritative for the general
  rules and for the tables it still prints; since v4.25 it no longer says what a Talent or a
  Maneuver does, and `data/*.xlsx` is their only source** (the HANDBOOK RULE, above; ruling 264).
  It is hand-authored in Word. `assets/phb_edit.py` exists for the cases where Claude is asked to
  change it: it appends a sentence to a named paragraph in that paragraph's own run formatting,
  substitutes a literal inside one paragraph, or renames a word wherever it qualifies a bonus or
  penalty (the v3.4 type rename), and copies every other byte of the package through untouched.
  Its edits are the `EDITIONS` table, one entry per version it has produced, run as
  `python assets/phb_edit.py <in> <out> --to <version>`. It writes a NEW numbered file rather than
  editing one in place, so the version Mike authored stays the version Mike authored. Verify with a
  diff of the two documents: entry count, paragraph count, and the exact list of changed lines,
  each explained by the intended edit. The edition line is the first cell of the cover table, so
  `doc.paragraphs` never shows it; read it as `doc.tables[0].rows[0].cells[0]`. **`assets/phb_propose.py`
  is the other tool** (2026-10-02): the same surgical edits, but left as Word tracked changes (author
  "Claude") in a `<name>_proposal.docx` for Mike to accept or reject, its `PROPOSALS` table one entry
  per proposal made; a proposal is not an edition, the drift check ignores the name, and the sync
  follows only once Mike accepts into a numbered handbook. **Since the v4.25 sync a redline goes
  into the edition itself** (Mike, 2026-11-15: "please redline the actual Word doc with
  recommended changes"; the separate v4.24 Preparing proposal was never merged; ruling 265):
  `python assets/phb_propose.py <edition.docx> --in-place --backup backup/pre-<version> --proposal
  <name>` copies the untouched edition to the backup folder first (never overwriting a backup that
  differs), refuses while Word holds the file open, parses the result as XML before it replaces
  the edition, and leaves every change a tracked change by the author Claude for Mike to accept
  or reject where he works. The sync then reads the file with those changes as accepted (each
  must be wording or something the system already does) and stamps the redlined file; when Mike
  accepts or rejects and saves, the drift check reports the same-numbered file changed and
  `build_all.mjs --check --accept-phb` records it again. Its edits also include `insert` (a few
  lost words or one letter, nothing struck) and an empty table cell filled in the run formatting
  of the cell above. Mike also edits the current edition in
  place as well as accepting redlines (v4.13's Wind bullet was rewritten in the v4.12 file on the
  shelf), so `build_all.mjs` records the edition's SHA-256 in `data/SYNC.json` at `--accept-phb`
  and reports drift when the same-numbered file changes, not only when a higher number appears.
  He also hands over tracked changes of his own in a numbered file (v4.14: the Attended redline
  accepted and the Roll Playing Conventions paragraph streamlined); the integrator accepts those
  through Word and writes the edition under the same file name, mending any slip and flagging it
  in the sync report (ruling 90). **`assets/phb_format.py` is the formatting tool** (v4.15,
  2026-10-02): it applies the conventions in `handbook-style.md` (the SW character and table
  styles: Traits tinted, Constellations and Talents italic, one table style with automatic banding,
  the heading look in the heading styles) to the newest edition and writes a new file whose visible
  text it refuses to let differ by one character; rerun it on each new edition, then stamp the
  result with `phb_edit.py`, which also carries the version into the page footers. A formatting
  change is a change to `handbook-style.md` and the conventions table at the top of the script,
  never a hand edit of runs.
  Check for a newer one before starting a sync; v3.1 landed while the
  v3.0 sync was still being written. `data/*.xlsx` is authoritative for the app; where the book
  still prints the same thing (a general rule, a Chapter 3 or Chapter 5 table) and the two
  disagree, the handbook wins and the sheets need a pass; for a Talent's or a Maneuver's own text
  there is nothing in the book to disagree with since v4.25, and the sheet is the word.
- **`assets/build_phb.js` deliberately does not regenerate the handbook.** That would put rules prose
  in two places and guarantee drift. It builds `Starwrought_Constellation_Compendium.docx`: the
  creation menus, all 30 constellations, and the reference appendices, every table read from
  `trees.json` and `roster.json`. That is content that must track the data exactly.
- `data/*.xlsx` holds all game content. **No workbook needs a `_Tree Index`, and none is read
  (0.40.0; rulings 403 and 410 to 414).** A tab is what its header row says: a `Talent` column
  makes it a Constellation, named for the tab and listed in the order of the tabs; an `Action Name`
  (or Action, Activity, Endeavor) column makes it a sheet of actions; `<Name> Lore` is that
  Constellation's Lore (by its name, before its first row is looked at); `About` is ignored, and
  so is an index tab left in a workbook; a hidden tab is read like any other. A tab with a
  `Talent` column needs Tier, Effect and Attribute columns too; a row typed above the header row,
  or a Talent header renamed on a sheet that still has Tier, stops the build, and a Constellation
  of the last build that no tab is read as now is named in a warning. A
  Constellation's Category is its workbook's (the file name), its Key Attribute its Root row's
  Attribute cell, and a group's parent the `Parent` cell of its Root row.
- An Ancestry's chassis is its Root's blocks, `[TRAIT Human][SIZE Medium][SPEED 6][VIGOR 8]`, and
  nothing else (the index columns that once carried them are read by nothing): `assets/parse_rules.mjs`
  writes the `ancestries` block of `roster.json` from them every run, stops the build on a Root
  with no `[VIGOR n]`, and warns on one with no `[SIZE ...]` or `[SPEED n]` (Medium and 6 ft are
  assumed). The blurb is the `<Tree> Lore` sheet's Summary row. A Calling's Vigor is the third
  column of the hand-kept `callings` block of `roster.json`, its **Opening Vigor** (paid once, at
  1st level, by the first Calling; every consumer indexes `[2]`), which must agree with the Root's
  `[VIGOR opening N]`; its free Training is the Root's `[<Skill> trained]`. The Ancestry's Vigor
  stays per level.
- A Culture's record in the `cultures` block of `roster.json` (objects: name, enabled, attribute,
  languages, blurb, lore, traits, tree; ruling 180) is built from its tab, its Lore sheet's Summary
  row (the blurb) and its Root's `[LANGUAGE ...]` and `[TRAIT ...]` blocks; a Root with no
  `[LANGUAGE ...]` grants none, with a warning. The root Talent's Effect is the Culture chassis's
  Special Ability.
- `<Tree> Lore` sheets are the tree's player-facing text, read by the converter for every tree
  (`lore` on the tree) and carried to the Ancestry and Culture chassis, the wizard's Lore panel and
  the chassis Item's Description tab; the web app and the docx do not print them (Mike's call).
- Tree sheet columns: Talent, Tier, Root, Requires, Prerequisites, Description, Effect,
  **Attribute** (0.13.0; `Feeds` through 0.12.0: on a sheet headed `Attribute` a blank cell is an
  error, Mike's "no Attribute cell should ever be blank"; a sheet still headed `Feeds` inherits the
  tree's), **Enabled?**, **Automation** (0.9.0; since 0.16.0 the two layers of
  `AUTOMATION_GRAMMAR.md`: feature lines in brackets and effect lines of a tag and components, one
  line per rule, copied through as text by the converter and parsed by `assets/parse_rules.mjs` and
  `build_foundry.mjs`, which fail on a line they do not know; **`N/A` alone in the cell is Mike's
  mark that the row needs no automation** (0.26.1: skipped by the grammar, an empty cell to the
  build, never red, counted apart by the red-cell tool; a blank cell is a row not reached yet;
  **and since the evening of 2026-12-05 it is also his mark for a row that cannot be automated
  yet**: he took the `# Not automated:` notes of the skills pass out of both skill workbooks and
  chose `N/A` for the Human pass, with what stays by hand listed in a report file and never in
  the cell); **on a Maneuver's row the
  cell also declares the check it rolls, `[CHECK Athletics vs Evade or Guard]`** (0.34.0;
  a row with no block rolls what the build guesses from its Constellation column and Effect),
  **and how often it may be used, `[LIMIT 1 round]`** (0.44.0; a row's Frequency cell is still
  printed, and counted by nothing where the row has no block), **and may set the Bind its user
  is in, `[EFFECT APPLY: controlling; IF: RESULT(success)]`** (0.46.0), **and on Seek, Hide, Sneak
  and Point Out it names the word that settles who perceives whom, `[RESOLVE seek]`** (0.48.0;
  a row of one of those names is settled so with no block);
  **on an Exploration Activity's row it says the Travel Speed, the check, what is offered for
  Initiative and what the Activity gives the party** (0.41.0: `[TRAVEL SPEED half]`, `[CHECK
  Endure]`, `[INIT OPTION Endure]`, `[EFFECT INIT: 1 situation; FOR: allies]`);
  an Effect cell may carry
  `@Maneuver[Name]`, expanded by the step), **Traits** (0.14.0, optional, comma separated:
  `system.traits` on the Talent, so a spell can carry the trait a defender's `IFT: TRAIT(...)`
  names). **Retired, still read where a sheet has them:** `Aura` (0.13.0; an `[AURA ...]` block is
  the authoring; both on a row is an error), `Grants` (0.13.0; a `[POINT ...]` block), `Choice` and
  `Free Talent` (0.16.0; `[CHOICE ...]` and `[TALENT ...]` blocks; a filled cell warns and must
  agree with the block). A
  sheet with no `Requires` column, or an empty one, reads `Prerequisites` as the requirement (the
  pieces naming a Talent of the same sheet; ruling 166). An unknown header is warned about by name.
  A `<Tree> Lore` sheet (label | text rows) is the tree's player-facing text, `lore` on the tree
  and the ancestry record (ruling 169). Column order does
  not matter; the first word of the header does. `Root` = `x` for a constellation root, `h` for a bloodline root. A tree sheet may carry
  a **Parent** column, filled on its Root row (0.40.0; the index's column through 0.39.0): a tree
  that names one is a **group** within it (a Combat Style within Melee or Ranged, a magical
  specialty within its discipline), written as `group: true`, and the converter errors on a Parent
  that names no tree or has a parent of its own, and warns on a Parent cell on any other row. The
  Root row's Attribute cell is the tree's Key Attribute (0.40.0), so it may not be blank. **The spell
  columns** (v4.21; `data/talents_magic.xlsx`): `Threat`, `Delivery`, `Range`, `Die`,
  `Damage`, `Targets`, `Quick`, `Focused`, `Committed`, `Defenses`; a row with a Threat is a spell,
  validated against the vocabulary in `data/README.txt` and written as `node.spell`, which
  `build_foundry.mjs` puts on the Talent as `system.spell`. Action glyphs ride in the Talent name in the
  v4.10 symbols (❶ ❷ ❸, ⓿, ↺ beside a cost); the v3 ◆ and ◇ still convert.
- **`Choice`** is a build-time pick the talent's effect demands, written as what is being chosen
  ("Weapon Group", "Weapon Group or Technical Weapon"). **`Free Talent`** names a talent handed
  over outright with no point spent, and may live in another constellation; the converter checks it
  exists. Both were added 2026-08-27 because Drilled's "you gain Weapon Familiarity for free,
  choose one Weapon Group" was prose only, so no implementation could act on it and Weapon
  Familiarity had no mechanical effect anywhere. If an effect asks the player to pick something
  **once, at build time**, it needs a Choice cell. Per-use picks (a Zone, a target, a Defense) do
  not; only two talents in the book qualify.
- **`Enabled?` decides what ships to Foundry** (Mike, 2026-10-01; sync report rulings 60 to 62).
  On every talent sheet but Lore's, the Backgrounds sheet and the action sheets: Yes ships,
  anything else is authored but not visible in Foundry, and a sheet without the column is wholly
  enabled (it has not been curated yet; Lore and Languages today). A Constellation ships when its Root does. The
  converter keeps every row, with `enabled` on each talent, tree, background and action, and warns
  on an enabled row that leans on a disabled one; `build_foundry.mjs` writes only the enabled
  documents, keeps every Constellation in the content index with its flag, and stamps the enabled
  counts into `content/sync.json`. The web app and the compendium docx show the whole book. A
  disabled sheet action still retires the roster row of its name (the 39 blank Maneuver rows today;
  Aid was one until Mike set its row to Yes on 2026-10-03, and it ships since).
- **`data/equipment.xlsx` is the equipment workbook** (Mike, 2026-10-01; ruling 64). Index-less,
  recognised by its Weapons, Armor and Shields sheets (an About sheet is ignored). Weapons: Weapon,
  Kind (Melee or Ranged), Handling, Group, Damage, Reach (melee) or Range (ranged), Traits, Price,
  Notes, Enabled?. Armor: Piece, Zone, Protection, Load, Price, Traits, Type (the v4.21 armor
  type; a `Material` header still reads), Description, Enabled?; `---` is a blank.
  Shields: Shield, Bonus, Hardness, Load, Price, Note, Enabled?. The converter writes
  `assets/equipment.json` and regenerates the roster's four equipment blocks from it (every row),
  so the app and the compendium docx keep reading the roster unchanged; `build_foundry.mjs` reads
  `equipment.json` and ships only the enabled rows under the same document ids. It was built from the
  handbook's Chapter 5 tables, which left the book on 2026-11-15: **the sheet is the only source
  now** (ruling 297), and there is nothing in the handbook for it to disagree with. Since 0.30.0
  it has a fourth sheet, **Ammunition**: Ammunition (or Item, or Weapon) | Group | Price |
  Description | Enabled?, one kind per row, a trailing "(10)" in the name the stack, Group the
  Weapon Group it feeds; written as `equipment.json`'s `ammunition` list (never a roster block:
  the web app and the docx do not list it) and shipped as `gear` Items (`gear:<slug>`) in an
  Ammunition folder of the Equipment pack. The Armor sheet's Description reaches the armor Item
  since 0.30.0. **`node assets/build_all.mjs --equipment` (`sync_equipment.cmd`) builds this
  workbook alone**, for a build made while the talent and action workbooks cannot pass the
  content loop.
- **`data/conditions.xlsx` is the Conditions workbook** (Mike, 2026-11-18; system 0.33.0; rulings
  322 and 323), the ONLY source for what a Condition says and does. Index-less, recognised by its
  `Conditions` sheet (an About sheet is ignored): Condition | Takes (blank, N, Zone, X) |
  Description (one line of flavor; 0.35.0) | Effect (the rules text players read; required;
  `[X]` in it is the creature the Condition is about, on a row whose Takes is X, 0.35.1;
  the column headed Description through 0.34.0) | Includes | X counts as (0.48.0, optional: what
  the creature X counts as against whoever has the Condition to it, read on the Concealed, Hidden
  and Undetected rows) | Automation | Listed? |
  Icon | Notes (optional, read by nothing), one row for each
  Condition; the suffix the handbook's table prints ("Frightened N", "Bound [X]") reads off the
  name and is put back from Takes wherever a table is printed. Two rows describe four statuses
  each, one for each Zone, and carry no lines: Exposed, and since 0.40.1 Critically Hit (Takes
  Zone; the cell holds the row's one block, `[RESOLVE exposed]` or `[RESOLVE critically hit]`,
  `N/A` or nothing); a sheet with no Critically Hit row still builds, with one warning. **The
  sheet has no `Enabled?` column, and every row ships (Mike, 2026-12-05; ruling 571)**: a
  Condition cannot be left out of Foundry the way a Talent can, and a column of that name is
  read by nothing. **The
  System column is retired (0.49.0, ruling 568)**: which Conditions the system runs is the
  system's own list, a sheet that still has the column builds with one warning, and the row of
  a Condition the system runs may say so with its own block, `[RESOLVE dying]`, beside any lines
  it carries (a marker, never required; `AUTOMATION_GRAMMAR.md` section 4, `resolve`, lists the
  sixteen). The converter STAGES the rows
  (`build/conditions.staged.json`) and `assets/parse_rules.mjs` writes `assets/conditions.json`
  (every row, with its parsed `rules`, and a new Condition's static status id) and the roster's
  `conditions` block (the Listed rows, `[name, effect]`) together, only when the whole sheet
  reads; `build_foundry.mjs` writes `content/conditions.json` for the client. A row that names no
  Condition the system has MAKES one (the build prints `NEW CONDITION`); a row the system needs
  may not be deleted (the build refuses). A Condition's row reads `CHECK` (with no target every
  roll and Threshold, 0.36.0), `SKILL` (0.36.0), `ATK`, `DEF` and
  `INIT`, with `-N` for its own value, since 0.35.0 `IMMUNE` for a trait (`[EFFECT IMMUNE:
  TRAIT(Visual)]`), since 0.37.0 `COST` for a cost raised by a trait (`[EFFECT COST: 1; IF:
  TRAIT(Concentrate)]`), and since 0.38.0 `CANNOT` for a Defense taken away (`[EFFECT CANNOT:
  evade]`), since 0.45.0 `CANNOT` for kinds of movement (`[EFFECT CANNOT: movement]`, `[EFFECT
  CANNOT: move, step, rush, leap, squeeze]`) and `MUST` for the only Maneuvers a creature may
  use (`[EFFECT MUST: escape]`), since 0.47.0 `COVER` for cover made better while a creature has
  the Condition (`[EFFECT COVER: +1]` on Taking Cover), since 0.48.0 a modifier line on a row
  whose Takes is X may end `; IFT: X`, counting only against the creature the Condition is about
  (`[EFFECT DEF: 4 situation, evade; IFT: X]` on Hidden), since 0.49.0 `SPEED` for the Speed
  itself of whoever has the Condition (`[EFFECT SPEED: -N condition; UNTIL: each round -1]` on
  Slowed; a whole number on any row, a bonus too), and since 0.39.0 a modifier line may end `; UNTIL: each round -1`, the Condition's
  own value dropping for each round that passes since it went on, on a row whose Takes is N;
  a row's lines count once on a roll, the stronger (0.36.0); Includes is how
  one Condition counts as another, with
  `against X` (`AUTOMATION_GRAMMAR.md`, section 11). **`node assets/build_all.mjs --conditions`
  (`sync_conditions.cmd`) builds this workbook alone.** **Since 0.45.0 that build and the content
  loop go on past a line they cannot read** (ruling 492): the line is stored on its row as an
  error, does nothing in play, shows red under its Condition and is listed under `CONDITION
  LINES NOT READ`; a fault in the sheet's structure still stops every build, and a release
  still stops on the first unread line. The handbook still prints its Conditions
  table; the sheet wins, and nothing checks the book against it.
- The pipeline warns on any root that breaks the Root Rule, so violations surface on the next sync.
- **The three actions workbooks since 0.20.0 (PHB v4.24, Chapter 8; Mike's restructure of
  2026-11-07, read as written, rulings 206 to 210):** `data/actions_maneuvers.xlsx` (a Basic Actions sheet
  whose Category column carries the book groups, Ancestry and Culture Actions sheets, one
  `<Skill> Actions` sheet per Skill, every row naming its Constellation), `data/actions_activities.xlsx`
  (the eight Exploration Activities: Activity, Movement Speed, Check, Initiative) and
  `data/actions_endeavors.xlsx` (Retrain and Train, with a Duration). **Since 0.40.0 a sheet of
  actions is any tab with an Action Name (Action, Activity or Endeavor) column, in any workbook,
  and no index is read**: its Type column is any header containing "type" (`Type`, `Action Type`;
  `Category/Type` is the Category), the row's own Type cell types it (Maneuver, Talent Maneuver,
  Activity, Endeavor) and the sheet is the fallback, with a warning; a row's group is its own
  Category cell else its tab. An action ships only from a row of a workbook now in `data/` (ruling
  414): the `retired` list and the carry-over of a missing workbook's actions are gone, and the
  converter warns which actions of the last build are on no sheet now. The name column is
  Action, Activity or Endeavor; Constellation, Frequency, Range, Target, Duration, Movement Speed,
  Category, Check and Initiative are carried to `actions.json` and the Item (`frequency`, `range`,
  `target`, `duration`). **Since 0.41.0 an Activity's Automation cell says what the Movement
  Speed, Check and Initiative columns said** (`[TRAVEL SPEED half]`, `[CHECK Endure]`, `[INIT
  OPTION Endure]`; rulings 429 and 437): the block wins, a column is still read where the row has
  no block for the same thing, and the two disagreeing is a warning. An Activity is an Exploration Mode Item under its old `exploration:` id
  and an Endeavor a Downtime Mode one under `downtime:`, whichever sheet it sits on; the roster's
  `explorationActions` and `downtimeActions` blocks are gone, and since 0.40.0 its `actions` block
  too (ruling 406: the sheets are the only source for a Maneuver). Basic (ruling 207): every Maneuver,
  Activity or Endeavor a Talent does not grant (`[MANEUVER X]`, `@Maneuver[X]`, or Type `Talent
  Maneuver`). The Constellation column is the check the row rolls when the Effect attempts or
  rolls one, the Defense read from "vs." or "against" in the Effect (ruling 210); **since
  0.34.0 that is only the guess for a row with no `[CHECK ...]` block in its Automation
  cell, and the block is the word** (ruling 342). The "(LORE_NAME)"
  placeholder is stripped from names and Constellation cells, and the Lore template is
  talents_skills.xlsx's `Lore (LORE_NAME)` sheet (ruling 208; `lore.xlsx` deleted by Mike). What follows
  is the history of the one workbook through 0.19.0.
- **`data/actions_maneuvers.xlsx` was the one actions workbook** (the format Mike's, 2026-09-26, as
  `data/actions.xlsx`; the file his since 2026-10-01, 0.5.1, T17; the only one 2026-10-03 to
  2026-11-07). The converter recognised an actions workbook by its `_Tree Index` carrying
  `Name | Type | Meta note` instead of `Tree | Category`; every other sheet in it holds one action
  per row. Columns (first word wins): Action, Cost, Traits, Type,
  Prerequisites, Requirements, Trigger, Description, Effect, Automation. Cost takes glyphs or
  words (`◆`, `◆ to ◆◆◆`, `↺`, `◇`, `1 or 3`, `reaction`); without a Cost column the glyphs in the
  name are read, and with neither the action costs one action and the converter says which ones.
  It writes `assets/actions.json`, which `build_foundry.mjs`, `inject.py` and `build_phb.js` all
  read. **The sheet is authoritative for any action it names:** a `roster.json` row of the same
  name is retired from the compendium, the app and the compendium docx, under the same document
  id, so an action already on a character sheet keeps working. Roster rows the sheet does not
  carry yet stay until it does. Actions typed `Basic Action`, and the roster's Encounter Mode
  rows, are flagged `basic` and appear on every character's Actions tab straight from the
  compendium, never copied. The Automation column is stored on the Item (`system.automation`) and
  shown on its sheet; since 0.9.0 it is the same column as on a tree sheet, one rule per line in
  the framework's grammar and parsed by the build into `system.rules`, no longer prose, and since
  0.10.0 a `bonus` line in it acts; a Maneuver's name is also what a Talent's `bonus ... to
  <Maneuver>` is matched against, and a Maneuver whose Effect says "Relevant Check" and names no
  check opens the picker carrying the Maneuver when used (the automation framework, above).
  The workbook holds the Encounter Mode Maneuvers, one sheet per Chapter 2 group, scaffolded once
  from the roster's `actions` block by `assets/make_maneuvers_xlsx.py` (names plain, glyphs in
  Cost, Requirements and Trigger lifted into their columns, Type `Basic Action`, the 0.5.1 `Aura`
  column with Seek at `30 ft`, `Enabled?` blank on every row, and Aid left to `actions.xlsx`,
  which then held it alone) and Mike's to edit since; the script refuses to overwrite it. Blank is
  the point: a roster Maneuver named by a row is retired under its old document id and ships
  nowhere until its row reads Yes. **Aid moved here on 2026-10-03**, during the 0.10.0 build: Mike
  authored it on the sheet "Watching, Deceiving & Helping" (row 9) with `Enabled? = Yes` and
  deleted `data/actions.xlsx`, which had never been committed. The converter handled the move
  ("'Aid' was actions.xlsx's and is now defined in actions_maneuvers.xlsx, which wins"), `assets/actions.json`
  lists 40 actions from this workbook alone, Aid the one enabled, and Aid ships for the first time,
  under the document id the roster's row had (`packs/_source/actions/aid_30d830c3ca03647e.json`,
  with `check` set from its Effect). Aid is not yet in the `_Tree Index`, so the converter types
  it from its Type cell with a warning; that is Mike's to tidy. The converter still reads every
  actions workbook in `data/`, errors on an action defined in two, skips an `About` sheet, stamps
  each action with its `workbook` and `sheet`, and carries over as found the actions of a
  workbook the last `actions.json` names that is missing from `data/`, with a warning: the rule
  that kept Aid retired on a fresh clone while it lived in the untracked file, now with nothing to
  carry, and kept for the next workbook that goes missing.
- A workbook open in Excel is converted from its last saved version (Excel saves atomically). It
  used to be skipped, which silently wrote a `trees.json` without its trees.

## Known outstanding work

- **0.53.0 leaves to the table or to Mike** (Heedless reaches everything with Concentrate;
  the martial sheets): **nothing waits for him to type.** On the server, after the push, he
  updates STARWROUGHT from Setup, opens the world and answers Yes to the Sync content question.
  Rulings 611 to 615 and the limits of 617 are Claude's readings and
  his to overrule (`assets/open_decisions.json`, `0.53.0-claudes-readings`); the two to know
  are 612 (a raised Reaction, Posture or card button is paid in full, however much) and 615 (a
  long drag with nothing selected costs one more for EACH Move). The martial pass's changes to
  rules text are in `martial-fields-report.md` and the row `martial-pass-2026-12-06`; the one
  to know is Reactive Strike, whose Strike is an ordinary free Quick Strike and no true
  Intercept. Not built (`0.53.0-not-built`): a part's Strike raised for the weapon picked
  afterwards; a row whose line acts when it is used, Prepared at three; `COST` on a Talent's or
  a Maneuver's own row; the raised price on the Token HUD's tooltips. Not driven live: a reroll of
  a raised Posture's card, a table with no GM, an adversary's raised Maneuver, Raise a Shield,
  the visor, Reload and Gain Control with a raising trait, a Leap or a Squeeze selected at a
  raised price, the ruler's "+1" on screen, the character wizard picking Ranged. The test world
  was driven on 0.53.0 with a GM tab and a player tab (**Foundry was started for it and shut
  down again**) and left as found (452 messages, his Combat with testpc8 active at round 4 and
  the game paused, every token where it was, the Bandit Prone, Tess as she was), **its pending
  "Sync content" offer closed and NOT applied**, and no fixture added; the world's own version
  stamp reads 0.53.0 now. After the release build the martial Talents were given to a temporary character from the rebuilt compendium and their rows driven: each Talent granted its row; Aim cost ❷ while Heedless and put Aiming on; Quick Draw's two draws, made together, were free and a third cost ❶; Loose and Move gave a free Step; Read the Steel named the Bandit; Reactive Strike cost ❶, its Quick Strike was free, and cancelling it gave the part back; Bull Rush cost ❷ once, its drag was free and Shove was asked; Aim's and Master Cut's boxes stood in the Strike's roll window. **Bullets below that say Ranged, Weapon Familiarity or Reactive
  Strike are off, that Heedless does not reach Mark Prey or Well-Read, or that Bull Rush
  performs nothing, describe the time before 0.53.0.**
- **The Callings pass (2026-12-06; released as 0.52.1; no code, no ruling).** Part 2 of `dazzling-floating-simon.md`, started at his "Go". His ask: "go through
  all of talents_callings.xlsx. Fill in any descriptions that are missing, add in Automation
  language where possible. If you strongly recommend changing a talent ... do so. Do not leave
  any cell highlighted; leave all rows as Enabled? Yes. Add / edit maneuvers as necessary by
  creating actions_calling.xlsx in the same format as actions_skill.xlsx." **Claude wrote three
  workbooks at his word, through Excel, with the files closed** (the files before it are in
  `backup/pre-0.52.1/`): `data/talents_callings.xlsx` (198 cells on 55 rows: 49 Descriptions, 13
  names, 34 Effects, 52 Automation cells, 50 Enabled? cells; 49 yellow fills cleared);
  **`data/actions_calling.xlsx`, NEW** (nine tabs, `<Calling> Actions`, 25 rows typed `Talent
  Maneuver`, all Enabled? Yes; the Spellshaper has none); and `data/actions_skill.xlsx` (two
  lines added to Feint and to Demoralize, at his "Yes, add them": `[EFFECT APPLY: Panache; UNTIL:
  encounter; IF: RESULT(success); IF: RANK(Bravo >= trained)]` and the same for a Critical
  Success). Compared afterwards: 332 and 1,013 untouched filled cells unchanged in value, runs
  and style, and every written cell equal to what was meant. Also changed: seven summaries in
  the roster's hand-kept `callings` block, `data/README.txt`, two blocks in `AUTOMATION_GRAMMAR.md`
  section 5 ("The Callings", "The Callings' Maneuvers"; "The Backgrounds and the Callings" is
  "The Backgrounds" now) with the Grammar journal's source brought across from a scratch build
  (one page), and a row in `assets/open_decisions.json` (`callings-pass-2026-12-06`).
  **`calling-fields-report.md` (project root) lists every cell old and new, the calls that are
  his, and what stays by hand with the word it would need.** **The shape**: a Talent the book
  prints as an action is a plain Talent (no glyph in its name) that grants a row, `[MANEUVER X]`
  in its cell and `@Maneuver[X]` in its Effect; twenty-one Talents grant the 25 rows; six Roots
  that held an action in their text grant it as a row (Rage and End Rage, Panache, Mark Prey,
  Death Echo and Release the Echo, Spellbound Edge, Call Manifestation with Command and Dismiss
  Manifestation); 28 cells are `N/A`. **A thing a character holds is a NAMED EFFECT** (Raging,
  Panache, Death Echo, Manifestation, Spellbound Edge, Extravagant Parry): one row puts it on
  with its window (`[EFFECT APPLY: Raging; UNTIL: 10 rounds]`), the Talent's bonus lines read it
  (`IF: EFFECT(Panache)`), `[VISIBLE effect X]` lists the rows that need it, and the rows that
  spend it take it off. The rows with parts (0.52.0) are Opportunist, Sudden Charge, Finisher, No
  Escape and Spellstrike. **Proven in a scratch copy first** (the content loop exit 0: 157 of 157 actions, 56 of 65
  Constellations, 256 of 335 Talents, 62 markers expanded and none printed raw; the red-cell dry
  run 0 of 506 unread), **then built and released as 0.52.1 at his "Release it"** (the 0.52.1
  paragraph under Standing design rules has the live drive and the commit). Nine more Callings
  ship; Ranged, Weapon Familiarity and Reactive Strike on `talents_martial.xlsx` stay off. **What the pass met, and a later cell must keep**:
  (1) **the converter's Root Rule reads a Root's RAW Effect, before `@Maneuver[...]` markers are
  expanded**, so a Root whose rolled thing moved to a row needs a sentence of its own that names
  it (Bravo Calling's "which you use when a Strike of yours critically succeeds ..."); (2)
  **`ROLLS_A_CHECK` in `assets/build_foundry.mjs` guesses a row's check from "attempt" or "roll"
  followed by "check" in its Effect**, so a row with no `[CHECK ...]` block must not use those
  words together unless it rolls; (3) one Talent's lines count once on a roll, the stronger, so
  lines that rise by rank need no upper bound (`IF: RANK(Bravo >= master)` beside the base
  line); (4) `SPEED` on a Talent reaches a Move alone, so the Bravo's "+1 foot to your Speeds" is
  by hand on a Step, a Rush and a Leap; (5) **a mark is read by its own carrier's lines alone**,
  so Mark Prey's `[EFFECT MARK: enemies]` is read by nothing on another Talent, and Hunter's Aim
  is a `CLAIM`; (6) a line with a window puts nothing on outside an encounter, so the held
  things are tracked in a fight alone; (7) Mark Prey keeps his Concentrate trait, and the build
  warns on each run that a `COST` raise does not reach it (as Well-Read); (8) in
  `actions_skill.xlsx` only the FIRST tab has the teal header row and each tab its own widths
  and frozen panes: the new workbook's nine tabs were made uniform (the teal header, one set of
  widths, frozen at C2). **Excel COM facts**: a script's `param($Spec)` and a local `$spec` are
  ONE variable in PowerShell (the first write failed on it, with nothing written); a hidden
  Excel can take up to a minute to exit after `Quit()`, so wait for the process to go before the
  next write; frozen panes are set by selecting the cell and `ActiveWindow.FreezePanes`; a cell
  with bold labels is written by setting the value, clearing bold and italic, then
  `Characters(start, length).Font.Bold`. Rule changes that are his to overrule are in the
  report's "Read these first"; the three to raise are Second Nature (+1 to +4, one lower than
  his numbers), Hunter's Aim (a standing rule once per round, where it was a two-action
  Maneuver) and Extravagant Parry (one case, +2). Found beside it and left: Bull Rush
  (`actions_skill.xlsx`) could now carry `SUBORDINATE: Move` and `SUBORDINATE: Shove`; Guile
  Actions row 2 has two yellow cells of his; his save of `data/talents_ancestries.xlsx` is still
  uncommitted and was not touched.
- **0.52.0 leaves to the table or to Mike** (a row performs a Strike or a Move): **nothing
  waits for him to type**: no shipped row carries a part, and the rows that will are Part 2 of
  the plan, the Callings pass, which waits for his "go". Rulings 597 to 607 are Claude's
  readings and his to overrule (`assets/open_decisions.json`, `0.52.0-claudes-readings`); the
  three to know are **603, which differs from the plan he approved** (a drag longer than a Step
  under a Step part is an ordinary drag that pays for itself, where the plan refused it), 598
  (no going back to a part passed over) and 607 (a Maneuver that is one of several parts is its
  cheapest version, while a row whose one part is a Maneuver still reads the row's own cost).
  Not built: what a part changes ("It is Off-Guard to this Strike", "does not provoke"); a
  Committed Strike, a Cast, a Rush, a Leap, a Crawl or a Sneak as a part; Recenter, Raise a
  Shield, Reload, Gain Control and Pass as a part; a choice between parts; another creature's
  part; a part within a part; a way to give a row's parts up before the Opportunity ends.
  Stated by the review and not changed: a rank on one line refuses the whole use; a Prepared
  row whose line waits on `IF: EFFECT(x, used)` is refused at Finish and can only be Abandoned;
  the GM's client giving a part back and the player's client marking another at one moment can
  lose one write; an adversary's Strike part is made by hand and its attack row pays again. Not
  driven live: a Cast, two GMs, a table with no GM, an adversary with several tokens of one
  actor. The test world was driven on 0.52.0 with a GM tab and a player tab (**Foundry was
  started for it and shut down again**) and left as found (452 messages, his Combat with
  testpc8 active at round 4 and the game paused, every token where it was, the Bandit Prone),
  **its pending "Sync content" offer closed and NOT applied**, and no fixture added: the ten
  rows the drive made on Tess and the one on the Bandit were deleted. To try 0.52.0 there:
  make an action Item on Tess named Sudden Charge, Cost 2, with three lines in its Automation
  box (`[EFFECT SUBORDINATE: Move]` twice, then `[EFFECT SUBORDINATE: Quick Strike]`), start a
  Combat with Tess and the Bandit, target the Bandit, use the row, and drag her twice.
- **0.51.0 leaves to the table or to Mike** (three rulings, the four Ancestries): **two tracked
  deletions wait in the handbook** for him to accept or reject (Chapter 4, for ruling 589); when
  he saves the file the build reports it changed, and it is recorded again with `--check
  --accept-phb`. Rulings 591 to 595 are Claude's readings and his to overrule
  (`assets/open_decisions.json`, `0.51.0-claudes-readings`); the one to know is 595: a Maneuver
  can still be aimed at a creature its user cannot see. Not built: a targeted Maneuver refused
  or dropped for an unseen target; the request card masked for an unseen user; a reveal for a
  row read against a typed number. Still not shipping: nine of the ten Callings, eight Combat
  Styles, and Ranged (while every bow and crossbow ships). Not driven live: a reroll of a
  Maneuver's card, a Prepared Maneuver's Finish, two GMs, a table with no GM, the character
  wizard picking one of the four Ancestries (they are in the chassis compendium it reads).
- **Since 0.50.0 (2026-12-06) every workbook is built and committed, and the handbook is synced.**
  The bullets below that say a cell waits to be built, that a sheet is not built or not
  committed, or that the handbook sync is deferred, describe the time before it; `git status`
  is clean after that commit but for the two dated copies of the build report he keeps.
  **0.50.0 leaves to the table or to Mike**: on the server, after the push, he updates
  STARWROUGHT from Setup, opens the world and answers Yes to the Sync content question (it
  refreshes the characters' own copies). Five Constellations stopped shipping because their
  rows are not enabled (Dwarf, Elf, Gnome, Halfling, Ambusher; 49 Talents), and Close Ranks and
  Driven left the Human: a character that owns one keeps its copy. Rulings 581 to 586 are
  Claude's readings of the edited v4.25 and his to overrule (`assets/open_decisions.json`); the
  two to know are 583 (a Critical Hit Wounds an Exposed Zone with a Focused or Committed Strike,
  as Chapter 4 says, where the Key Terms line now says any Critical Hit) and 584 (a Dying
  creature that is conscious is a full fighter, and stays Spent at 0 Vigor when a Recovery check
  ends its Dying). Five cells of `data/talents_ancestries.xlsx` keep a stale red fill until the
  red-cell tool is run for real. The test world's fixtures now shadow shipped rows there, and
  its GM is asked at each load to refresh 21 older copies on 9 characters (Claude answered No).
  **Open for him**: whether a Wound lands on a creature that is already Dying (today the Dying
  value rises and no Wound lands, so a Torso-Dying fighter hit in the Head never goes
  unconscious by it). Not driven live: a Dying fighter through a whole round of an encounter,
  healing a Dying creature from a damage card, a player's client. On Foundry 14.371, still to try: Sync content
  writing the Grammar journal, removing the fighter whose Opportunity is running, a hidden token
  for a player who owns two, a pack macro on a player's hotbar.
- **His sheets as saved at 21:12 on 2026-12-04, which several bullets below predate** (read,
  never written; `assets/open_decisions.json` was tidied against them that evening, at his word,
  and is the current list of what waits). `data/actions_basic.xlsx` carries every cell the
  releases through 0.48.0 printed for it (the `RESOLVE` blocks, Recenter, Gain Control, Aid's
  `CHECK` and `GIVE` lines, Escape, Pass with `[LIMIT 1 round]`, Seek, Point Out with the trait
  `Auditory or Visual`, Interact `N/A`, Recall Knowledge `[CHECK relevant]`, the eight Activity
  cells, the two Endeavors' `N/A`) but two: **Rush has no `[EFFECT APPLY: off-guard; UNTIL: giver
  opportunity]` line, and Squeeze still reads `[VISIBLE prone or supine]`**. Take Cover's cell is
  red only for want of the Taking Cover row in `data/conditions.xlsx`. The Activities' speed words
  still sit under the Frequency header. `data/actions_origin.xlsx` still holds the old
  `[REQUIRES` keyword (3 blocks on 2 rows); `data/actions_skill.xlsx` and
  `data/talents_skills.xlsx` were filled in on 2026-12-05 (the skills pass, the next bullet), so
  the skill rows no longer hold it and carry their `LIMIT`, Hide, Sneak and Lost in the Dark
  cells. **As saved at 21:17
  that evening `data/actions_basic.xlsx` has those two as well** (Rush's line, and Squeeze reading
  `[VISIBLE not grabbed]`, `[VISIBLE not prone]`, `[VISIBLE not supine]`), and no cell of it is
  unread once the Conditions sheet below is built. **The Conditions sheet as it stands at 13:40 on
  2026-12-05** has no System, Notes or `Enabled?` column (every Condition ships, ruling 571) and no
  `Listed?` column (so all 29 rows are listed); it carries the sixteen `[RESOLVE ...]` blocks,
  Slowed's `SPEED` line, his Taking Cover row, and the `X counts as` column with `Wrong-Footed` on
  Hidden and Undetected, which Claude added at his word (the file as he saved it at 13:37 is in
  `backup/pre-0.49.0/`); the two note lines are gone and no line is unread: built strictly in a
  scratch copy it gives 29 Conditions, 29 rules on 15 rows. **It is in the 0.49.0 commit since
  2026-12-05, with the files built from it.** Grabbing and Taking
  Cover have no icon of their own, and Supine's is the scaffolder's placeholder. **Contract Literate is built as an every-roll line**: its
  cell still says `CHECK` and his content runs have parsed it again (what the 0.36.0 entry warned
  of), so `[EFFECT SKILL: ...]` and another content build are needed before the next Sync
  content. His content build of 21:12 stopped at the style check, on the em-dash in Dwarf Lore
  B13. **In `assets/open_decisions.json` one decided row is kept on purpose**,
  `handbook-v4.25-changed-again`: it is the only line of the build report that says the handbook
  sync is deferred, beside a drift finding whose own advice is to plan a sync.
- **The skills pass (2026-12-05; no release, no code, no ruling).** Mike: "go through each skill
  action and skill talent; complete missing fields (description, automation, etc.)"; planned first
  (`dazzling-floating-simon.md`; his decisions by question: what cannot be said gets a `#` note,
  half an Effect gets the lines that read and a note for the rest, clear slips are mended, and
  Claude writes the workbooks). **Claude wrote 151 cells on 91 rows, through Excel, with both
  files closed: 103 cells on 44 of the 45 rows of `data/actions_skill.xlsx` and 48 cells on 47 of
  the 60 rows of `data/talents_skills.xlsx`**; the files as he saved them (13:53 and 13:52) are in
  `backup/pre-0.49.0/`, every other cell was compared with them afterwards (no value, format or
  column width changed), and `skill-fields-report.md` in the project root lists every cell, old
  and new. Written: 35 Descriptions (34 actions, and Society Training); every Automation cell of
  the actions sheet in words the grammar has (`VISIBLE` in place of the old keyword on 21 rows, a
  `CHECK` block on every row that rolls, `APPLY` and `REMOVE` on Trip, Shove, Disarm, Grapple,
  Demoralize, Feint, Kip Up, Grab an Edge and Reliable Anchor, the ten `LIMIT` blocks,
  `SUBORDINATE` on Battle Cry, No Quarter, Lost in the Dark, Well-Read and Feinting Step,
  `[RESOLVE hide]` and `[RESOLVE sneak]`); `N/A` on the 15 Roots and on Train Animal; lines on
  seven Talents (Slip the Grasp, Gentle Hand, Tool Sense, Practical Application, Practiced Act,
  Weather Eye, Coordinated Effort); and 65 lines that begin `# Not automated:` (39 on actions, 26
  on Talents). **That is the convention for "what this row still does by hand"** (Mike, by
  question: `N/A` keeps meaning "needs none" and blank "not reached"; the pipeline skips the line
  as any comment). Mended: Grapple's Cost `1 to 2` and its trait `Attack` (it was `0` and
  `Reaction`); `Talent Maneuver` on the twelve rows a Talent grants; `❶↺` or `⓿↺` on the six
  Reaction rows whose Cost had no glyph; Cost `N/A` on four Activities and Endeavors; `Motion` on
  Tumbling Retreat and Kip Up. **What the second reader caught, and a later cell must keep**: (1)
  **a self `APPLY: wrong-footed` counts against nobody** (Wrong-Footed is "Off-Guard against X",
  X is whoever applied it, and the user applied it to itself; its tooltip then names the user), so
  "you are Wrong-Footed to the target" is a NOTE on Disarm, Shove, Trip, Feint and Tumble
  Through, **and `AUTOMATION_GRAMMAR.md` section 5 no longer prints that line for Trip, Shove,
  Disarm and Feint** (corrected the same day at his word, "Yes, correct it", with the paragraph
  under the block saying why, Grapple's stale Cost remark mended, a pointer to the sheet for the
  Skill rows' cells, and the `# Not automated:` convention listed with the cell's other
  conventions; the Grammar journal's source was rebuilt from the document in a scratch root and
  brought across, two of its twelve pages changed; the 0.49.0 changelog entry has a section for
  it); (2) **`GIVE ... chosen` cannot say "+1 to its next
  Defense"** (the card offers the Constellation rolled first, every Constellation after it, and a
  Wind check or an Initiative would use the result up), so Rally's bonus is a note, as Bolster's
  is; (3) **a `SUBORDINATE` reads the PARENT's cost against the performed row's `IF: COST(n)`
  lines**, so Demoralize carries `COST(0)` lines for No Quarter's free Demoralize, and Bull Rush
  performs nothing (Shove's `COST(2)` lines would land at Bull Rush's ❷): its row pays ❷ and is a
  note. Open for him (`assets/open_decisions.json`, the `skills-pass-` rows): Well-Read
  (Concentrate) is no longer raised by Heedless, since its rule acts when it is used, and the
  build warns each run; Grapple with the Attack trait ends Taking Cover (ruling 526 assumed it
  carried none); Battle Cry is `❶↺` from his `1`, where the book before v4.25 printed it free.
  Listed in the report and not touched: the second Brace an Object (Guile tab), Sneak's trait
  `Move`, Anticipate's Effect cell carrying its own Frequency and Requirements, Battle Dressing's
  "+3 instead of +2", five Effect cells where a result runs into the line before it, "vs.
  against" in Captivate, "CriticalFailure" in Overextending Feint. **Not built**: proven in
  scratch copies only (every cell written reads; `checks: 31 rows declare the check with a CHECK
  block; 4 still read from the Effect's prose (Seek, Rescue Haul, Hide, Sneak)`; no skill row is
  reported as mistyped; the content loop still stops at the style check on Dwarf Lore B13, with
  five unread lines in `data/talents_ancestries.xlsx` and three old-keyword blocks in
  `data/actions_origin.xlsx`). `sync_content.cmd` and Sync content are his. **The 26 Talent notes
  are a list of the words to build next**: a Maneuver's result changed by a Talent (9), more
  targets, more range or a bigger Size (6), a cost made cheaper (4), a penalty on another
  creature's roll (3), something set off by a Strike (2), movement that draws no Reaction (1), a
  bonus handed on after an Activity (1). Converter facts the pass leaned on: a Description cell
  in italics is built as `<i>` in the Item (every Description of his is), and a cell that holds
  only `#` lines builds as an Item with its text and no rules. **Found beside the correction and
  mended the same day at his word ("Yes, plan it"; planned in `dazzling-floating-simon.md`)**:
  the Grammar journal printed a bold phrase that holds a code span with its asterisks (the
  document's ``**`N/A` means the row needs no automation**``; 87 phrases on eight of the twelve
  pages, since the journal was first built, 0.17.0), because `inline()` in
  `assets/lib/markdown.mjs` styled the text between two code spans piece by piece. **It now sets
  each code span aside behind a placeholder (two private-use characters around the span's
  number, written as character codes, never typed), styles the WHOLE text once and puts the spans
  back**, so bold and italic read across code and never inside it; and italics need something
  that is no space right inside each asterisk, so `2 * 3 * 4` stays as written and two stray
  asterisks cannot pair up across a paragraph. The same inputs built through the old and the new
  converter differ in the journal alone (and the index's hash of it): 509 bold phrases became
  596, the one italic stands, and no other character of the twelve pages moved. The self-test
  has two checks of the converter, its first (416 checks): the cases, and **that the real
  document leaves no `**` showing outside code on any page**, so a bold phrase left open in
  `AUTOMATION_GRAMMAR.md` now fails the self-test. Looked at as a picture of two rebuilt pages
  (headless Edge on a scratch file: the browser pane shows a local file as a snapshot its tools
  cannot read); not driven inside Foundry, where the journal arrives only through Sync content.
  Seen and left, his to ask for: the converter has no nested lists, so the six sub-bullets of
  section 11 ("a Condition's value that drops") are drawn level with the bullet above them.
- **29 new Skill actions (2026-12-05; no release, no code, no ruling).** Mike: "some of the skills
  have only a few (or none, for Society) actions... come up with some good ones", then, shown the
  proposals, "Add all 29". **Claude appended 29 rows to `data/actions_skill.xlsx` at his word,
  through Excel, with the file closed**, each below its tab's last row; the file as he saved it
  at 18:06 is in `backup/pre-0.49.2/`, every old cell was compared with it afterwards (960 cells:
  no value, bold or italic run, style, width or row height changed), and each new row equals its
  row in `skill-action-proposals.xlsx` (project root, NOT in `data/`, read by no build; its
  Summary tab says what the system does for each row and what stays by hand). The rows: Society
  4 (Pass Unremarked, Ask Around, Read Standing, Draw Up Papers), Insight 3 (Read Resolve, Weigh
  the Words, Read the Company), Survival 4 (Follow the Trail, Pick the Route, Make Camp, Lay a
  Snare), Lore 2 (Brief the Party, Search the Record), Performance 3 (Goad, Keep the Beat,
  Marching Cadence), Thievery 3 (Lift, Sleight, Case the Place), Diplomacy 3 (Make a Request,
  Call for Surrender, Win Them Over), Guile 3 (Sell the Lie, Draw the Eye, Assume a Role),
  Intimidation 1 (Lean On), Crafting 2 (Repair, Fit Armor), Stealth 1 (Stash): 12 Maneuvers, 14
  Activities, 3 Endeavors, every one basic. **`Enabled?` reads Yes on all 29 since 19:58 the same
  day: Claude typed it at his word ("Enable all 29"), through Excel, with the file closed**; the
  file as it stood after the append (18:48) is
  `backup/pre-0.49.2/actions_skill.20261205-1848.xlsx`, 1,395 cells were compared with it
  afterwards, and nothing but the 29 cells changed, each now as his older Yes cells are (at the
  top of the cell); all 74 rows of the workbook read Yes. Every Automation cell reads (the
  system's grammar and `readActionRow`), and in a scratch copy of the workbook as it stands the
  content build makes all 29 documents (111 of 111 actions enabled) with no warning that names
  one (until 20:23 that evening, only with Convalescent Care's cell mended in the copy: below).
  **Automatic as written**: Goad (Heedless on the target, by degree,
  with its window), Keep the Beat (`GIVE` to Endure with `UNTIL: 1 round`, which the Wind check
  at the round's end takes: the default window would end at the giver's next Opportunity, before
  it), Lift's Off-Guard on a Critical Failure, Call for Surrender listed only while a creature
  within 30 feet is Spent, Frightened or Wounded, six Activities' Travel Speeds and four
  Initiative offers (Society, Insight, Survival, Guile). The rest roll the right check and leave
  the result to the table. **Four readings are Claude's and his to overrule** (a row in
  `assets/open_decisions.json`): the social asks go against Guard, as Talk Them Down and
  Demoralize do; Read Resolve and Weigh the Words go against the target's Guile, typed in the
  roll window as for Anticipate; Fit Armor gives the Fitted trait's "adjusted to you" to
  Crafting; and **Draw the Eye fights the automated Hide**, which still finds no cover, so the GM
  sets Hidden in the Awareness window (automatic needs a word). Facts the rows lean on: an
  Endeavor's row may carry no `CHECK` block and an Activity's names one Constellation with no
  `vs` (0.41.0), a Lore cannot be named in `CHECK` (so `[CHECK relevant]`), Recall Knowledge
  already answers a creature's Thresholds (so Read Standing and Read Resolve give who leads and
  what it intends), and Repair is the "proper repair" Field Patch and Pick Lock already name.
  **Found beside it, in his sheet as saved at 18:06**: Convalescent Care, an Endeavor, carried
  `[CHECK Medicine]`, on which the content build stopped ("a CHECK block is written on an
  Endeavor's row"), **and at his word ("Yes, set N/A") Claude set that one cell to `N/A` at
  20:23, through Excel** (the file before it:
  `backup/pre-0.49.2/actions_skill.20261205-1958.xlsx`; 1,423 cells compared afterwards, that
  cell alone changed, its style and its row's height kept); and the `# Not automated:` notes of
  the skills pass are gone from both skill workbooks but for Tumble Through's, so the new cells
  carry none. **With that, the content loop run in a scratch copy of the tree as it stands goes
  through `build_foundry` (111 of 111 actions enabled, the sources and the index written, no
  line naming Convalescent Care or any of the 29 rows) and stops only at its last step, the
  style check, on the em-dash in Dwarf Lore B13 and its copies** (his cell, known since
  2026-12-04); 8 lines on 7 cells of his other workbooks are listed as unread, as before. Not
  built in the repository: `sync_content.cmd` and Sync content are his.
- **The Human pass (2026-12-05; no release, no code, no ruling).** Mike, with a draft workbook
  attached (`C:\Users\Dad\Downloads\StarWrought_Human_Talents (2).xlsx`, saved 2026-11-20, the
  newer of his drafts): "go through talent_ancestries.xlsx and actions_origin.xlsx, and ONLY FOR
  THE HUMAN, put in what could be automated and what can't be, add missing content, fix errors";
  planned first (`dazzling-floating-simon.md`; his decisions by question: **a cell that cannot be
  automated says `N/A`**, as his skill sheets read since he took the `# Not automated:` notes out
  of them, and **the 18 Maneuvers his Talents named with no row are added, enabled**). **Claude
  wrote both workbooks at his word, through Excel, with the files closed.** On the Ancestry
  Actions tab of `data/actions_origin.xlsx`: 18 rows below Move Together (the text of his draft's
  Talent Maneuvers tab, column for column; Constellation Human, typed `Talent Maneuver`,
  Prerequisites the granting Talent, Cost a number or `❶↺`, Enabled? Yes; Range and Target
  blank) and two cells of Move Together (`[REQUIRES` to `[VISIBLE`, typed `Talent Maneuver`). On
  the Human tab of `data/talents_ancestries.xlsx`: 56 cells (31 Automation, 24 Effect, and
  Impossible Improvisation's Prerequisites, whose semicolon read as no requirement). The files as
  he saved them are `backup/pre-0.49.2/talents_ancestries.xlsx` and `actions_origin.xlsx`;
  compared afterwards, 1,086 cells are unchanged, 58 changed as planned, and the 18 rows equal
  the rows prepared. `human-fields-report.md` (project root) lists every cell old and new,
  fifteen calls that are his to change, and what each row still does by hand with the word it
  would need. **The Maneuvers' cells**: `[EFFECT SUBORDINATE: Aid]` on Common Purpose, United
  Effort and Shared Demonstration (cost 2) and on Timely Aid (`❶↺`, with `[LIMIT 1 round]`);
  `[EFFECT SUBORDINATE: Rallying Word]` on Lead the Charge and Rally the Company; Pay It
  Forward's own line (0.25.0); Try Another Way `[EFFECT REROLL: checks; IF: RESULT(failure)]`,
  the same for a Critical Failure, and `[LIMIT 1 encounter]`; We Stand Together `[VISIBLE
  encounter]`, `[EFFECT REMOVE: frightened]`, `[LIMIT 1 day]`; Cover Their Opening `[VISIBLE
  melee weapon or shield]`, `[VISIBLE ally adjacent with exposed]`, `[LIMIT 1 round]`; `[VISIBLE
  ...]` and `[LIMIT ...]` blocks alone on Rallying Word, Steady the Line, Unbroken Courage, Back
  on Track, One for All, Resourceful Adjustment and Impossible Improvisation; Reform the Line
  `N/A`. **The Talents' cells**: `[MANEUVER X]` on the 18 that grant one (17 with `@Maneuver[X]`
  back at the end of the Effect; Torchbearer Human, which grants Rallying Word, without);
  Reciprocal Effort `[EFFECT ALTER: Pay It Forward.limit; VALUE: round]`; Quick Study `[POINT
  Skill]`; Jack of All Trades `[EFFECT SKILL: 1 condition; IF: RANK(roll = untrained)]` (a
  Condition bonus, as its Effect says); `N/A` on Carry the Plan, Lead by Example, Heartening
  Words, Far Reaching Voice, Shared Resolve, Working Knowledge, Fast Learner, Borrowed Technique,
  Seasoned Generalist and Practical Repertoire; seven Effect cells given back the line breaks
  his draft has (no word changed). No `# PROPOSED H1` line is left on the tab; each is in the
  report. **What a second reader and the code settled, and a later cell must keep**: (1) **a
  `SUBORDINATE` on a Reaction row is not gated off-turn and pays its Reaction cost at the
  subordinate's roll** (`gated = !this.system.reaction` and `partOf.gated` in
  `documents/item.mjs`), and a Reaction whose Cost cell is `1` with the trait is gated and
  charged as a plain row, so a Reaction's Cost is `❶↺`; (2) a subordinate that rolls no check
  (Rallying Word) is performed: its card is posted "as part of", the parent's cost is paid once,
  and the parent's own card is not posted; (3) **`[EFFECT IMMUNE: expose; FOR: allies 0]` on a
  `❶↺` row puts a button on the attack card that closes the Zone with no check**
  (`preventExposeFromCard`), so it is wrong for a Maneuver whose Effect asks for a check first
  (Cover Their Opening: left off); (4) **a `@Maneuver[X]` marker in a BLOODLINE Root's Effect
  prints raw on the Bloodline's chassis card**: the converter copies that Effect into
  `ancestry.bloodlines`, `assets/parse_rules.mjs` expands markers in tree nodes and Backgrounds
  alone, and `assets/build_foundry.mjs` builds `specialAbility` from the copy (a Culture Root's
  is read after the expansion); not mended, which is why Torchbearer Human has no marker; (5)
  `REROLL` reads `checks`, or nothing, for any check, is offered on every check card of the
  owner that shows the degree, and is not withheld once the row is used up; (6) the four rows
  Far Reaching Voice doubles are listed out to 30 feet, since no line can say "30 with that
  Talent" and a row wrongly hidden is worse than one wrongly listed; (7) a Traits cell that
  holds a sentence builds as one trait (Shared Demonstration's sentence went to the end of its
  Effect); (8) the web app keeps the text as written under `effectSource`, so a search for a raw
  marker reads `effect`. **Proven in a scratch copy** (`build_all.mjs --content`): 129 of 129
  actions, the 19 Human Maneuvers built and none basic, 19 Talents granting, 33 markers
  expanded and none printed raw, unread lines 7 on 6 cells (8 on 7 before: Move Together's is
  mended), and the loop still stopping only at the style check on Dwarf Lore B13. **Outside the
  plan, and told to him**: the Trigger and Requirements columns of Ancestry Actions were given
  the widths his Culture Actions tab has (they were sized for Move Together, which has neither,
  and Back on Track's Trigger was cut off at Excel's tallest row; the file before it is
  `backup/pre-0.49.2/actions_origin.20261205-2134.xlsx`), the 32 Human rows changed were sized to
  their text again, and his yellow highlight was left on every cell changed. **This closes, of
  the "Mike's Human sheet is in progress" bullet below**: the semicolon, the Talents that named
  Maneuvers with no row, the `# PROPOSED` comments, Pay It Forward's row and Reciprocal Effort's
  cell; and of this list's first bullet, the old keyword in `data/actions_origin.xlsx`, which is
  now on Rescue Haul alone (Culture Actions, two blocks, not touched: his word was the Human
  only). **Not done, and his**: the Bloodline marker defect. (The grammar document, the five
  unread lines on the Dwarf, Elf and Halfling tabs, Dwarf Lore B13 and Rescue Haul's cell were
  done later the same evening: the next bullet.) Not built in the repository, not committed, not
  driven in Foundry: `sync_content.cmd` and Sync content are his.
- **The other four Ancestries, the Culture Actions tab and the grammar document (2026-12-05; no
  release, no code, no ruling).** Mike, quoting the Human pass's "not touched" list: "fix these:
  Dwarf, Elf, Gnome and Halfling tabs, including the Dwarf Lore dash that stops the style check.
  The Culture Actions tab. Rescue Haul there still has two `[REQUIRES ...]` lines that do not
  read. The grammar document's Human examples, which still show the Human from before your
  redesign." No plan round trip: the decisions were the Human pass's own (`N/A` for what cannot
  be said; missing Maneuver rows added from his own text). **Claude wrote both workbooks at his
  word, through Excel, with the files closed**; the files as they stood are
  `backup/pre-0.49.2/talents_ancestries.20261205-2134.xlsx`, `actions_origin.20261205-2137.xlsx`
  and `actions_origin.20261205-2211.xlsx`; compared afterwards, 1,405 cells are unchanged, 27
  single cells changed as planned and the 2 new rows equal the rows prepared.
  `ancestry-fields-report.md` (project root) lists every cell old and new, eleven calls that are
  his to change, and what each row still does by hand with the word it would need. **In
  `data/talents_ancestries.xlsx`, 23 cells**: `N/A` on Hold Your Ground, Dwarven Resolve,
  Forge-Blood Dwarf, Stone Listener, Delver's Frame, Light Recovery, Watchful Reverie, Unclouded
  Mind, Shaped Glimmer, Glimmer Dance, Tunnel Runner, Hearty Appetite, Shared Fortune, Find Your
  Courage and Riverkin Halfling (four of them had held a line that did not read, or his own
  note); Quench the Ember `[MANEUVER Quench the Ember]` with `@Maneuver[Quench the Ember]` back
  at the end of its Effect; Glimmerblood Gnome `[MANEUVER Glimmer]` (a Bloodline's Root: no
  marker); Greenblood Elf `[EFFECT IGNORE: terrain, undergrowth]` (`roots` and `low branches`
  are no terrain kinds; the Undergrowth kind's own words cover roots); Small Ingenuity `[EFFECT
  CHECK: 1 condition, crafting; IF: CLAIM(when repairing a hand-held object or a small
  mechanical component)]`; Small Opening `[EFFECT CHECK: 1 condition, escape; IF: CLAIM(when
  escaping a creature larger than you)]`; Steady Hands `[EFFECT SKILL: 1 condition; IF:
  EFFECT(frightened)]`; and Dwarf Lore B13's long dash, now a comma. **In
  `data/actions_origin.xlsx`**: on Culture Actions, Rescue Haul `[VISIBLE free hand]`, `[VISIBLE
  creature adjacent]`, `[CHECK Athletics vs 15]`, `[EFFECT APPLY: prone; IF: RESULT(critical
  failure)]`, Quick Tongue's Cost `❶↺` and its type and Oathbound's `Talent Maneuver`; on
  Ancestry Actions, two rows below Impossible Improvisation, Quench the Ember (Dwarf, Cost 1,
  `[LIMIT 1 encounter]`) and Glimmer (Gnome, Cost 2, `N/A`), word for word from
  `HEAD:data/actions_maneuvers.xlsx`, typed `Talent Maneuver`, Enabled? Yes. **What the second
  reader, the code and the build settled, and a later cell must keep**: (1) **a `REROLL` line on
  a TALENT is never counted and never limited** (`countUse` returns for anything but an action
  Item; a Talent's cost is passive), its button is offered on every `check` card that failed
  (a Wind check, a Recovery, a Defense rolled against an adversary's Maneuver and Gain Control's
  Melee check are `check` cards too) and again on the rerolled card, so the lines were not
  written on Halfling Fortune; **asked, Mike said "Yes, make the row"**: Fortunate is row 23 of
  Ancestry Actions (Halfling, Cost 0, `Talent Maneuver`, Frequency "Once per day", Trigger "You
  fail or critically fail a Skill check.", its Effect the Root's own words, `[EFFECT REROLL:
  checks; IF: RESULT(failure)]`, the same for a Critical Failure, `[LIMIT 1 day]`, Enabled? Yes;
  its Description is Claude's), granted by `[MANEUVER Fortunate]` added to Halfling Fortune's
  cell; a row's use is counted when the button is pressed (`rerollByRule` calls `countUse`), a
  `day` limit counts outside an encounter, and a press past it is said and goes on; the Root's
  Effect keeps its prose (a marker is safe on an Ancestry's Root, whose Effect no chassis card
  prints; not added); the files before it are `talents_ancestries.20261205-2211.xlsx` and
  `actions_origin.20261205-2215.xlsx`; (2) **`IGNORE: terrain,
  <kind>` ignores the kind at any difficulty and on every movement, and lets a short drag be a
  Step** (`ignoresTerrain` takes no difficulty and no movement kind), so the "no Step into it"
  and "Greater Difficult Terrain still counts" sentences of Greenblood Elf and Marsh Walker are
  by hand; (3) `SKILL` reaches an Initiative rolled with a Skill and every `check` card,
  Attack-trait rows and Gain Control's Melee check among them; (4) a claim's text is printed
  after "+1 Condition bonus", so it begins "when ..." or "toward ..."; (5) **a `[MANEUVER X]` on
  a DISABLED Talent whose row is not enabled is a WARNING on every build** (an error on an
  enabled Talent), which is why the two rows are enabled though all 44 Talents of the four tabs
  read No: the two Maneuvers ship with no Talent that grants them yet; (6) `[CHECK Athletics vs
  15]` opens the roll window on 15 and the number can be changed; (7) **a cell that mixes bold
  and plain text is written through Excel by setting the value and putting the bold back**
  (`Characters(start, length).Font.Bold`, which works past 255 characters; the script scans the
  bold flags first, allows one splice, and checks them again), as Dwarf Lore B13 and Quench the
  Ember's Effect were. **The grammar document** (`AUTOMATION_GRAMMAR.md`; no word changed):
  section 1 says `N/A` is the mark for a row that needs no line AND for one no word can say
  yet, and that what stays by hand is listed in a report (`skill-fields-report.md`,
  `human-fields-report.md`, `ancestry-fields-report.md`), never in the cell; section 5's "The
  level-1 Human" is "The Human" (the nine Talents with lines, the nineteen that grant a
  Maneuver, the ten `N/A`) and "The Human's Maneuvers" (the nineteen rows of Ancestry Actions,
  with what each leaves to the table); "The Talent Maneuvers" is "The Cultures' Maneuvers"
  (Oathbound, Quick Tongue, Rescue Haul); the Aid, Move Together and Pay It Forward paragraphs
  say the cells are in the sheets; Broker's Eye is printed as the sheet has it; the Grammar
  journal's source was rebuilt from the document in a scratch root and brought across (four of
  its twelve pages changed). **Proven in a scratch copy** (`build_all.mjs --content`): **the
  content loop runs to its end, exit 0, for the first time since the Dwarf Lore dash**: 132 of
  132 actions (with the Fortunate row), no unread line in any workbook (7 on 6 cells before), 34 markers expanded and
  none printed raw, no warning that names one of these rows; the self-test passes (422 checks)
  and `build_all.mjs --check` reports handbook drift alone. **This closes, of this list's first
  bullet**: the old keyword in `data/actions_origin.xlsx` (no workbook holds it now), and Dwarf
  Lore B13. **Found beside it and left, his**: Dwarven Resolve and Find Your Courage still say
  "at the end of a round" and "the normal end-of-round reduction" (0.39.0 has no round's end);
  Delver's Frame and Tunnel Runner say "instead of the normal 3 feet" where the Squeeze row
  says half your Speed; Glimmer's Description is Shaped Glimmer's (his old row had it so); no
  Talent on the Cairnward tab grants Rescue Haul, so it is basic; Shared Burden, Shelterwise, A
  Face for the Occasion and Crowdwise (`data/talents_cultures.xlsx`, not in his ask) have empty
  cells; five cells keep the red-cell tool's red until the tool runs again. Not built in the
  repository, not committed, not driven in Foundry: `sync_content.cmd` and Sync content are his.
- **Foundry 14.367 to 14.371, read against the code (2026-12-05; nothing changed, nothing
  updated).** Mike: "I need to update Foundry... look at all of the changes between the current
  version I have installed, and this one ... for anything that might break this module, OR for
  anything that might constitute an improvement". Installed: Version 14 Build 367 (the app at
  `D:\FoundryVTT\Foundry Virtual Tabletop`, its data at `D:\FoundryVTT\Data`, where
  `systems\starwrought` is a JUNCTION into this repository: the system is never uninstalled or
  updated from Foundry's Setup screen). The notes of 14.368, 14.369, 14.370 and 14.371 were read
  whole (329 items) and each item that names an API was searched for in `module/`, the
  templates and the manifest; four were read in 14.367's own source
  (`resources\app\client\...`). **Nothing breaks by reading.** (1) 14.371 forbids creating a
  document with `keepId: true` under an id that exists (and adds
  `Document.createOrReplaceDocuments`): the system's creates with a kept id all make sure the id
  is free first (the attack card, `module/combat/attack-card.mjs`; a Condition's effect,
  `module/documents/actor/conditions.mjs`, inside a try; the 0.33.0 migration, which deletes
  first; Sync content, `module/helpers/content-sync.mjs`, which creates only what the pack lacks
  and deletes a journal before creating it again). (2) No `Combat#previous`, `DialogV2.query`,
  calendar, `changeTab`, `getDependentTokens`, Macro creation or token release is in the code,
  so the fixes there touch nothing of ours. (3) **The in-memory round bump of 0.44.0 is Foundry's
  bug and 14.370 fixes it**: `Combatant._preDeleteOperation` is static and read `this.turn`, so it
  found no surviving fighter (its issue 14912). **Not known until it is run on 14.371**: whether
  the new limit on socket message sizes lets Sync content write the Grammar journal (about 480 KB
  in one write; the Talents pack is 265 KB in one write on a first sync); how a tooltip is drawn
  (14.367 draws `data-tooltip` AND an `aria-label` fallback as cleaned HTML; 14.371 changed the
  `aria-label` case; since 0.49.2 the 28 tooltips that carry HTML use `data-tooltip-html`, about
  320 plain ones and one HTML one, the Combat window's row of cover buttons, stay on
  `data-tooltip`, and the system never relies on `aria-label`); the five pack macros on a player's hotbar (a macro's author is no longer its
  owner, and a Player's script macro waits for the GM's approval before others may run it); the
  turn events when the fighter whose Opportunity is running is removed (they follow the fixed
  code). **14.371 is a full reinstall** (Electron 45), not an in-app update. **To try after the
  update**: Sync content; remove the current fighter, last in the order; hover a Talent's name,
  and the row of cover buttons in the Combat window;
  hide a token from the player who owns Tess and Wren (14.370 fixes a core leak for a player with
  two owned tokens); drag a pack macro to a player's hotbar. **Improvements on offer**:
  `data-tooltip-html`, which 14.367 already reads, for the tooltips that carry HTML (**done as
  0.49.2**); `CONFIG.Region.templateModeConfig` and its `gridBased` (14.370) when a
  spell's own area is built; the Region layer's "Draw Grid Spaces" tool (14.370) for Difficult
  terrain and Concealment; token-attached Regions, whose hidden state is its own since 14.371,
  for an area that follows a creature. **For Claude's own live drives**: 14.369 ends a user's
  first session when the same user logs in again, and 14.371 drops sockets whose session is gone
  and blocks some setup actions while a world is active, so the two-tab GM and player routine
  and the `launchWorld` POST may need changing. The row `foundry-14.371-update` in
  `assets/open_decisions.json` carries the test list.
- Open rules question: halfling luck converts a critical failure into a failure, which removes the
  crit that would have Flared the Origin. Undecided whether a Flare triggers on the die or on the
  final result. (Halflings are not in the current data, so this is dormant until they return.)
- Two roots break the Root Rule on purpose, both Human bloodlines: **Versatile Human** ("You gain 1
  Opening Talent Point") and **Torchbearer Human** (allies' first Defense roll). Neither rolls, and
  neither scales. The pipeline warns on both every sync. Either they get a scaling clause or the
  Root Rule gets an exemption for bloodlines.
- The Expert, Master and Legendary tiers are thinly written: through v4.15 three Melee Talents
  (*Reactive Strike*, *Winding*, *Master Cut*) were the only non-Trained ones, and v4.21 adds one
  tier-E child per caster Calling. Everything else is Trained.
- **Armored Fighting's Key Attribute is contradictory and was still open in v4.14** (not rechecked
  cell by cell in v4.21; its Layered Guard still names Scale, which v4.21's armor table dropped). Its section heading
  says *Combat Style • Presence*; the Combat Styles summary table says **Might**. The data uses
  Presence, following the heading, as Shield Fighting was resolved. One cell in `talents_combat_styles.xlsx`
  either way. **This is the tree-level `Feeds` only.** Armored Fighting's per-talent `Feeds`
  overrides are deliberate and mixed (Mike, 2026-08-27): six Might including the root, three
  Presence, two Wits, two Agility. Resolving the heading-vs-table question must not flatten them.
- **Drilled's Effect in the book still says "Weapons Proficiency Bonus"** (through v4.14; not
  rechecked in v4.21). There is no Weapons Constellation; the data reads it as Melee. One sentence
  in the handbook.
- **Key Terms lags the rules in v4.21.** It still calls the Combat Styles children with ranks of
  their own ("parents"), says Attribute Bonus is points divided by 3, and defines Persistent
  Damage as "one die or one round"; Character Mechanics, Chapter 3 and the data say groups, ÷ 4
  and the Damage Resolution text. The v4.21 sync report lists these with the other handbook
  defects (the Chapter 3 Calling table, "our four Defenses", "Reashspeak", Master Cut and the
  Example of Play still naming Counter and Void, Staggered, Bleeding, Clatter and Sustain
  undefined, "Varisian" in a Culture row, the Cast heading splitting the Attack table). The two
  text-only ones are proposed as tracked changes in
  `Starwrought_Players_Handbook_v4.21_v4.21-consistency_proposal.docx`; the rest are Mike's.
- **The Example of Play** was rewritten in v4.21 around Set Your Feet, Gain Control and Protection
  before doubling, and still names Counter and Void in one exchange. Its sums were not re-audited.
- **The action sheets since 0.20.0 (Mike's restructure of 2026-11-07, read as written):** 82 of
  83 rows ship (Drop Prone's row is blank); Parry, Void, Counter, Intercept and Avert Gaze were
  index names with no row on any sheet (no index is read since 0.40.0; Parry and Intercept are kept
  out of the Maneuvers by a fixed list, the Reactions being Talents since v4.21). Seventeen rows typed "Maneuver" are granted by a Talent and the build reads them as not
  basic, naming them each run, until Mike retypes them "Talent Maneuver" (Steady the Line, Quench
  the Ember, Glimmer, Quick Tongue, Oathbound, Tumbling Retreat, Kip Up, Sure Seat, Bull Rush,
  Reliable Anchor, Rally, Talk Them Down, Command the Field, Feinting Step, Battle Cry, No Quarter,
  Lost in the Dark). Rescue Haul is granted by no Talent's block or marker, so it is basic until
  the Cairnward Talent names it. Brace an Object sits on the Crafting and the Guile sheets (the
  first stands).
  Lower the Visor and Raise the Visor have system behaviour behind them (`documents/maneuvers.mjs`)
  and no row yet. Murovian was an index row of `talents_cultures.xlsx` with no sheet; the index is
  read by nothing since 0.40.0, so it is a tab for Mike to write if the Culture is ever authored.
- **Two `Enabled?` loose ends for Mike:** Drilled is enabled while the Weapon Familiarity it hands
  over free is not (the converter warns), and the Lore template sheet in `talents_skills.xlsx` has no
  column, so Lore ships whole.
- **Sleeping in armor without Comfort is not implemented.** v4.21: Fatigued equal to your Load
  Strain, to a maximum of 3, on waking. The rest card restores Vigor and clears Fatigued and
  nothing else; the party's rest confirm names who slept in such a piece; the rule is the table's.
- **Attended** stays display only (donning time alone); the v4.13 report's suggestion to rename
  the Breastplate to Cuirass still floats, Mike's call.
- **The v4.15 party-sheet proposals were written against v4.15** (`on-the-road`, `downtime` in
  `assets/phb_propose.py`); whether v4.21 carried any of their sentences was not checked, and a
  proposal wanted now must be regenerated against the v4.21 edition.
- **The Party Sheet plan is built; what remains of it is Mike's** (`party-sheet-plan.md` in the
  project root; phase 1 shipped as system 0.7.0, rulings 91 to 95; phase 2, loot and the purse
  over the `party:*` relay and Ask everyone, as 0.7.1, rulings 96 to 100; phase 3, the road, as
  0.7.2, rulings 101 to 107, and its second cut, the road roll remembered on the character and kept
  as Initiative when the GM ticks it, as 0.7.3, rulings 108 to 110, with the Initiative assembly
  carrying every modifier of the Constellation's check as 0.7.4, ruling 111; phase 4, Downtime, as
  0.7.5, rulings 112 to 114: the Days field, the three Downtime Activities from the pack's Downtime
  Mode folder, Train through the shared Flare picker with its once-between-Milestones warning, and
  the Retrain and Provision lines). **The decisions.** Each of the plan's sixteen was built to the
  panel's recommendation by the phase that met it (14, warn and never refuse a second Train, by
  phase 4), and every one stays Mike's to overrule: 1 to 5 (the Observer Actor and the relay, the
  party's Milestone, Vigor rising with a level, Hero Points to exactly 1, the Deferred count, now
  the Comets count), 6 to
  9 and 11 (the Fatigued gate, the slowest member's pace, the Avoid Notice row, the Earning a Living
  strike, the roster columns), 10 (the card prints 5, 10, 15; P567 is the book's), 12 and 13
  (players see Thresholds; characters only may join), 14, 15 and 16 (Loot before Exploration; no
  sentence on shared loot). **The handbook sentences.** None of the plan's twelve is in an edition.
  Phase 3 runs ahead of the book on four and a strike: the party's Travel Speed after P344 (item
  4), the Fatigued row's "can Travel but take no other Exploration Mode Activity" (item 5, decision
  6), Initiative when Activities differ, appended to P323 (item 6), the Avoid Notice row in Table
  95 (item 9, decision 8), and "Earning a Living" struck from P354 for "Provisioning" (decision 9),
  all five Word tracked changes under the author Claude in
  `Starwrought_Players_Handbook_v4.15_on-the-road_proposal.docx` (`assets/phb_propose.py`,
  `PROPOSALS["on-the-road"]`; gitignored as every `*_proposal.docx` is). Phase 4 runs ahead on one
  clause: Table 96's Train row, "only once between Milestones." to "only once between one Milestone
  and the next, counted for each character." (item 11, which the `trainedAt` flag embodies), in
  `Starwrought_Players_Handbook_v4.15_downtime_proposal.docx` (`PROPOSALS["downtime"]`). Both are
  for Mike to accept or reject; a proposal is not an edition: `data/SYNC.json` is untouched, the
  drift check ignores the names, and the sync follows once Mike accepts into a numbered handbook.
  Until then the system's Travel Speed, Fatigued gate, Initiative by Activity, Avoid Notice row and
  per-character Train count have no sentence in the book behind them. The remaining sentences are
  wanted, not needed: items 1, 2, 3, 7, 8 and 12 bear on phase 1, and item 10, shared loot and a
  common purse, is optional for phase 2 (decision 16). **Nothing in the four phases is enforced:**
  the Comets count is a reminder with a number on it, a Talent drag is as unpoliced as before,
  the loot values nothing (no selling, no price computed, no party token; a player's Take needs a
  GM connected), the Travel Speed moves no token, the Fatigued gate locks a select and refuses a
  pick and nothing else, Look Harmless's Requirements warn, Begin the encounter rolls nothing, a
  road roll is kept as Initiative only while the GM leaves its box ticked (0.7.3; the record itself
  is a convenience the GM reads), the Downtime days are a number nothing counts down, Train warns
  and never refuses, and Retrain and Provision have no control (0.7.5).
- **The Result table's Hit row lacks the Quick qualifier** (v4.14; not rechecked in v4.21). The
  system holds a Quick Hit to the Torso. Two words in one cell, Mike's.
- **A spell's effects beyond the die are the table's** (0.11.0; the Cast is in the flow since
  0.12.0). Areas on the map, pushes, conditions on a Hit, summons, Temporary Vigor pools, healing
  and a second damage type stay the Talent's text until a rule kind reads them; a spell's range
  prints no note on the card. **An adversary casts nothing through the system** (`Cast.npc`; its
  attack rows are Blows): an adversary's spell is the GM's narration and a character's Defense
  answers it from the sheet, until adversaries get spell rows or Talents. The damage, reroll and
  party relays stay on their own emits (`documents/cards/shared.mjs`, `party-socket.mjs`);
  `reroll:*` is the first to move onto `attack-socket.mjs` when one wants a correlated reply.
- **Reactions the engine leaves to the table** (0.11.0; ruling 130): Cover the Angle (an adjacent
  ally's melee Blow against your Guard) is offered nowhere; Kneel Behind the Shield's rooted Speed,
  the "no more than one size larger" clauses of Parry and Deflecting Palms, and Deflecting Palms'
  damage reduction are notes on the card; a ⓿↺ or ❶↺ Reaction Talent under a name `SW.REACTIONS`
  does not know is offered only as a generic Posture; an adversary is offered no Riposte (0.12.0),
  having no weapon Item to strike back with. A new Reaction in the book is one row in the table
  (`config/exchange.mjs`) and its i18n strings.
- **The next rule kind comes from the next Talent** (`automation-plan.md`, `AUTOMATION_GRAMMAR.md`).
  (0.31.0 added no kind: it gave the grammar a condition, `EFFECT(<name>)`, and `visible` three
  words.) Thirty-three kinds ship (sixteen since 0.16.0, `substitute` since 0.21.0, `give` and `alter` since
  0.22.0, `permit` since 0.24.0, `subordinate` since 0.25.0, `visible` since 0.28.0 (under an older name
  through 0.39.0), `reach` since 0.30.0,
  `apply` since 0.32.0, `check` since 0.34.0, `cost` since 0.37.0, `cannot` since 0.38.0, `resolve` since 0.40.0,
  `travel` and `initiative` since 0.41.0, `limit` since 0.44.0, `must` since 0.45.0, `cover` since 0.47.0): the effect
  kinds `bonus`, `prevent`, `mark`, `reroll`, `ignore`, `substitute`, `give`, `alter`, `permit`,
  `subordinate`, `apply`, `cost`, `cannot`, `must`, `cover`, the creation kinds `grant` and `aura`,
  the feature kinds `trait`, `size`, `speed`, `reach`, `vigor`, `sense`, `language`, `maneuver`,
  `talent`, `choice`, and `visible`, `check`, `resolve` and `limit`, the blocks on a Maneuver's own row (and,
  for `resolve`, a Reaction Talent's and, since 0.49.0, the row of a Condition the system runs) that the Maneuvers tab, the use and the Combat window read, and
  `travel` and `initiative`, the blocks on an Exploration Activity's own row that the party's road
  and Begin the encounter read; the
  level-1 Human, the two Cultures, the
  three Backgrounds, the Calling Roots and the three Talent Maneuvers are written whole in the
  Fantasy Grounds shape. What the grammar does not yet read: a `prevent` of a Condition on an ally
  as a Reaction (no Talent asks for it; the Expose Reaction is built); adversaries' rolls (flat);
  hearing, light and sight range (`SEEN` is line of sight and three statuses); a `reroll` on an
  Attack or Defense card (those keep the 0.5.3 button); durations in rounds and dice values on a
  modifier (FG has them; no Talent wants them yet); and, for `substitute` (0.21.0), a Constellation
  as the check a USE names (it brings the Initiative question of ruling 111 with the first Talent
  that wants it; an open decision), offers on plain checks (a swap is offered only from the
  Maneuver's own Item), `IF: UNSUBSTITUTED`, a flat Proficiency Bonus (Working Knowledge's "+3
  instead of +0"), `FOR` and auras, `CLAIM`; and, for `give` and `alter` (0.22.0), two uses of one
  pending result (Carry the Plan), a Condition given
  by a result, a result from a Maneuver that rolls no check, an adversary as the recipient, the
  `ALTER` properties beyond the eight (each refused as not read yet; eleven of Mike's drafted
  cells named one at 0.22.0; Coordinated Footwork's and Reciprocal Effort's are now told what to
  write), and
  a Threshold a Maneuver's check opens on (Aid's "typically 15", offered to Mike as
  the next small step); and, for `permit` (0.24.0), anything permitted but a Move (a Strike, a
  Step as the descriptor), the order and the declared routes of Move Together, "can perceive your
  cue", willingness, and a use taken back; and, for `subordinate` (0.25.0), a built-in, a Strike,
  a Cast or a movement row as the subordinate, a Prepared parent, two `SUBORDINATE` lines on one
  row, a subordinate chosen when the Maneuver is used (Shared Demonstration), one Aid check for
  several allies (Common Purpose, United Effort), Aid before an ally's roll (Timely Aid), Back on
  Track, a row that charges extra for its subordinate ("unless otherwise specified" has no word
  yet). NAMED EFFECTS, STEP TWO, is built whole: its reading half (0.31.0: the plain
  `EFFECT(<name>)` after `IF:` and `IFT:` on the bonus lines, and `[REQUIRES effect <Name>]`)
  and its writing half (0.32.0: the `apply` kind, `APPLY` and `REMOVE` on a Maneuver's own row,
  `COST(<n>)` and `mine`). Not planned, and what the next rows will ask for: an Effect that
  carries its own lines (a Basic Maneuver's row cannot carry a reading line for everyone: Talk
  Them Down, Anticipate, Bolster), the Wrong-Footed Condition's own effect and "Wrong-Footed TO a
  creature" on yourself, a window that ends with another creature's Opportunity on an Effect
  that is on you, ends that are events, a result for each of several creatures, a target who
  chooses between two Defenses, a Condition's value compared, an Effect read inside an aura.
  **The 0.13.0 form is refused since 0.17.0**
  (a GM's world Item still in it shows the refusal on its sheet and its lines are skipped). **A
  bare effect line in a cell and the `visible` word of `[AURA ...]` are refused since 0.18.0**
  (both warned in 0.17.0); the custom effects field keeps the bare form. **A terrain kind is a
  roster row** (0.18.0): adding one is a row in `terrainKinds`, no code; picking a kind on a region
  brings the row's cost (0.18.1). **A Lore left unnamed from before 0.18.0** reads "Lore
  (unnamed)" (the 0.18.1 migration renamed the Item once) and shows Name this Lore on its row;
  nothing names it for the player. **The rules' flag keys go through `SW.flagKey` and
  `SW.ruleCarrierKey`, a Constellation Item's slug through `SW.constellationSlugOf`, and the
  armed flag's one writer is `armClaim`** (0.18.1, the code review); a mark a client cannot write
  is relayed as `rules:marks` to the GM's client or an active owner's (`onRulesSocket`,
  `module/rules/scene.mjs`), and `preventersFor` is a read whose `marks` the acting caller spends
  (`spendSkips`), never a render.
  **The retired columns** (the index's Vigor/HP, Size, Speed, Senses,
  Traits, Languages, the Callings' Skills, the tree sheets' Choice and Free Talent, the roster's
  Opening Vigor) are read this release with a warning and refused next; `talents_martial.xlsx`'s Melee
  sheet still carries Weapon Familiarity's Choice "Weapon Group or Technical Weapon" in the column
  and no Automation column, Mike's to move into `[CHOICE Weapon Group or Technical Weapon]`. **Fear
  is carried by nothing in the data** (no weapon, attack or spell Talent has the trait), so the
  Rally Aura reads and fires on nothing until one is authored; the build warns. **Iron Etiquette's
  Intimidation line fires on nothing shipped** until the Demoralize row (or Feint, Talk Them Down)
  is enabled in `data/actions_maneuvers.xlsx`; a world Item with a Defense named reads it today. **Rally ❶
  and Battle Cry ⓿↺** are Talents that grant Maneuvers; Mike enabled their Constellations
  (Diplomacy, Intimidation, with Guile and Stealth) in `data/talents_skills.xlsx` on 2026-11-05, so the
  Talents ship, but their rows on the Talent Maneuvers sheet and their `[MANEUVER X]` cells are
  still to be written, as the Steady the Line, Oathbound and Quick Tongue rows were. The Jack of All
  Trades rename gives the Talent a new document id; a character who owned "Jack of Trades" keeps
  the stale copy beside the new one after Sync content. Each new kind, by the recipe in
  `module/rules/README.md`: its file, its hook point (`modifiers`, `prevent`, `use`, `card`,
  `substitutions` or `gives` if one serves it, else a new one defined with it; ruling 119), its checks in
  `assets/test_rules.mjs`, its
  section in `AUTOMATION_GRAMMAR.md`, its CHANGELOG and FEATURES prose. No survey of the Talents
  until Mike asks for one. Also his: whether the web app and the compendium docx should print the
  cell or the Lore (neither does), and whether an edited copy's Automation should survive the
  copies refresh (today it does not; the cell is the author, ruling 120). A Talent's Effect stays
  prose the sheet displays (`FEATURES.md`, section 9) until a kind reads it. The spell rows'
  structured columns are data the engine reads directly (the Aura precedent), not a kind; a
  spell's text effects are candidates for kinds later.
- **Mike's Human sheet is in progress (2026-11-10), reported and not changed by 0.21.0.**
  `data/talents_ancestries.xlsx` and `data/actions_maneuvers.xlsx` are his, mid-edit by hand and uncommitted, and
  were not converted, built or staged; Cooperative Instinct, the `substitute` kind's example, is a
  Talent on that sheet and not a shipped one. Five things wait there for him: Dwarf Lore B13 holds
  an em-dash, which fails the style check (`check_style.py` exits 1 on that one cell); Impossible
  Improvisation's Prerequisites cell uses a semicolon where the converter splits on commas, so it
  reads as no requirement; 17 Human Talents name Maneuvers with no row yet, which stops the
  content loop until the rows exist; Torchbearer Human's cell no longer carries the Rally Aura,
  and Jack of All Trades and Quick Study wait as `# PROPOSED` comments (16 cells hold only such
  notes, naming tags the grammar does not have: ALTER, PREPARE, CONDITION and extra IF
  conditions), so they automate nothing once the sheet builds; and the Glimmerblood Gnome
  Bloodline card prints a raw `@Maneuver[Glimmer]` marker today, because the Bloodline chassis
  text is copied before markers are expanded (a fix belongs with the next content build). The pack
  content did not move in 0.21.0, so Halfling Fortune, Unclouded Mind and Hold Your Ground, whose
  stored error text lists the effect tags, show the longer list (with USE, and since 0.22.0 GIVE
  and ALTER) the next time the content loop runs. **0.22.0 (2026-11-14) did not touch the two
  workbooks either.** Three cells wait for him to paste, printed in the 0.22.0 changelog entry and
  in `AUTOMATION_GRAMMAR.md` section 5: Aid's five `GIVE` lines (Basic Actions row of
  `data/actions_maneuvers.xlsx`, whose Automation cell is empty), and Patient Assistance's and Sure
  Assistance's `ALTER` lines (the Human sheet), whose `# PROPOSED` drafts do not read as written
  (`Aid.duration` with `recipient-opportunity-end(1)`, and `VALUE: no-effect; PRESERVE:
  original-degree`): each is told the word that does. Until Aid's row carries its lines the two
  Talents change nothing, and Aid's card offers no Give button. **0.24.0 (2026-11-14) did not
  touch them either, and two more cells wait**, printed in the 0.24.0 changelog entry and in
  `AUTOMATION_GRAMMAR.md` section 5: `[EFFECT PERMIT: move; FOR: allies 0; LIMIT: round]` on Move
  Together's row (Ancestry Actions sheet of `data/actions_maneuvers.xlsx`) and `[EFFECT ALTER: Move
  Together.movement; VALUE: step]` on Coordinated Footwork (the Human sheet), whose `# PROPOSED`
  draft (`VALUE: choose(Move, Step); APPLY: both-participants`) is told what to write. Until Move
  Together's row carries its line the ally's drag asks the GM as before. **By 2026-11-15 his saved
  workbooks carry four of those five** (read, never written): Move Together's `PERMIT` line, and
  Patient Assistance's, Sure Assistance's and Coordinated Footwork's `ALTER` lines. **Aid's row
  still has an empty Automation cell**, so no Aid gives a result on shipped content. **0.25.0
  (2026-11-15) did not touch the workbooks either, and three things wait**, printed in the 0.25.0
  changelog entry and in `AUTOMATION_GRAMMAR.md` section 5: Aid's five `GIVE` lines; Pay It
  Forward's ROW, which is on no sheet of `data/actions_maneuvers.xlsx` yet (its text is in his draft
  workbook: Cost 0, Frequency "Once per encounter"), with `[EFFECT SUBORDINATE: Aid; IF:
  EFFECT(Aid, used); LIMIT: encounter]`; and `[EFFECT ALTER: Pay It Forward.limit; VALUE: round]`
  on Reciprocal Effort (the Human sheet), whose `# PROPOSED` draft (`VALUE: owner round`) is told
  to write `round`. **Mike's draft workbook** (`C:\Users\Dad\Downloads\StarWrought_Human_Talents
  .xlsx`, outside the repository) holds all twenty draft Human Maneuvers on its Talent Maneuvers
  sheet, each with a `# PROPOSED H1` cell in a grammar of his own drafting (`TRIGGER`, `SELECT`,
  `AID`, `ACTION`, `CONDITION`, `TEMPVIGOR`, `PREPARE`, `BORROW`; the spec is its Grammar
  Extensions sheet): read it for what a Maneuver says and what he wants of it, and write each in
  the shipped grammar's shape, one kind at a time, as Pay It Forward was.
- **PHB v4.25 is synced (0.26.0, 2026-11-15), and Mike has accepted the redline** (recorded with
  0.26.1; `v4.25-sync-report.md`; the file as he first saved it is in `backup/pre-0.26.0/`). The
  sync left fourteen tracked changes of Claude's in the edition itself: the Subordinate Maneuver
  rule in Chapter 8 (his ask), the cover to v4.25, Preparing to two actions in three places, the
  Modifiers paragraph's lost opening, "an Endeavor", "Attack Threshold", "Train Endeavor", the
  Exploration trait, "Serrovanians" for a Golarion people, the Counter sentence struck, Prone's
  −2 typed, and his Supine rules in the Conditions table. He accepted all fourteen in Word the
  same day and edited three places: the Subordinate rule now sits under its own "Subordinate
  Maneuvers" heading (its words unchanged); the Supine cell is in his final wording WITHOUT
  Claude's "Supine is not Prone ..." sentence, so whether a rule that names Prone also means
  Supine is unsaid; and the Prone row gained "Stand ❶ to clear, or Roll Over ❶ to become Prone.",
  whose last word reads like a slip for Supine (his to mend). The file was recorded again with
  `build_all.mjs --check --accept-phb`, which is the routine whenever he saves the edition:
  compare it with the committed file first (accepted or not, what else changed), follow anything
  that moves a rule, then stamp. **Supine is not built** (ruling 266): the system has
  Prone alone; building it is a condition (Off-Guard, −2 to Attacks except melee against an
  adjacent creature, +2 Evade against ranged, no movement but forced) and two rows of his,
  **Roll Over ❶** (Motion: "Change from Prone to Supine, or from Supine to Prone") and Drop
  Prone's choice, on `data/actions_maneuvers.xlsx`, where a Maneuver now lives. Still in the book and
  his: a `### Kestrel Reach` heading twice was not rechecked; "One activity per day" beside
  "Endeavor". Building Chapter 6 and the Maneuver reference from the sheets is a later task he
  named; `assets/build_phb.js` is the nearest generator.
- **0.49.2 leaves to the table or to Mike** (tooltips that carry HTML): **nothing waits for him
  to type**, and nothing changes that he can see on 14.367. After the reinstall of 14.371: hover
  a Talent's name on the Constellations tab, and the row of cover buttons in the Combat window
  under Attacks in progress (if 14.371 goes back to a parent that carries `data-tooltip-html`,
  the one exception can move too). Open for him (`assets/open_decisions.json`): the sweep of the
  about 320 plain tooltips to `data-tooltip-text`, whose upside is that a name with `<` or `&`
  in it would show as typed in every tooltip; and the cover line's tooltip naming the creature
  that gives cover to a third player whose creatures do not know of it. Not driven: Foundry
  14.371, a table with no GM. The test world was driven on 0.49.2 with a GM tab and a player tab
  (**Foundry was started for it and shut down again**) and left as found (452 messages, his
  Combat with testpc8 active at round 4 and the game paused, every token where it was, the
  Bandit Prone), **its pending "Sync content" offer closed and NOT applied**, and no fixture
  added; the world's own version stamp reads 0.49.2 now.
- **0.49.1 leaves to the table or to Mike** (Speed 0 means no movement at all): **nothing waits
  for him to type.** Rulings 575 to 577 are Claude's readings and his to overrule
  (`assets/open_decisions.json`, `0.49.1-speed-0-readings`); the one to know is 577: outside an
  encounter, for the GM's drag outside the creature's Opportunity and for the GM's Unconstrained
  Movement, a creature at Speed 0 still goes where its token is put, as for every movement rule.
  Not built: a drag refused outside an encounter; the movement rows that are no kind of movement
  to the system (Tumble Through, Climb, Swim, Balance) left out at Speed 0; the Token HUD's three
  buttons greyed; Give Ground refused for a creature that cannot move (it still moves one three
  feet at its owner's click, at Speed 0 as while Grabbed or Supine: `give-ground-cannot-move` in
  the decisions list). Not driven live: a table with no GM. The test world was driven
  on 0.49.1 with a GM tab and a player tab (**Foundry was found closed, was started, and was shut
  down again afterwards**) and left as found (452 messages, his Combat with testpc8 active at
  round 4 and the game paused, every token where it was, the Bandit Prone and typed at Speed 6),
  **its pending "Sync content" offer closed and NOT applied**, and no fixture added. To try
  0.49.1 there: start a Combat with Tess and the Bandit, toggle Slowed on Tess's token and set
  its value to 6 on her Effects tab, then drag her, press Rush on her Maneuvers tab, press Show
  every Maneuver, and read her Overview; set the value to 5 and drag her a foot.
- **0.49.0 leaves to the table or to Mike** (RESOLVE on a Condition's row, and Slowed): **nothing
  waits for him to type**: his Conditions sheet carries the sixteen blocks and Slowed's line, and
  **it is committed with its built files since 2026-12-05. A world needs Foundry restarted on
  0.49.0 and Sync content, and until then Slowed does nothing at all there** (the lost actions
  went with the release, and a world's content holds Slowed's old cell as an unread line). As saved on 2026-12-05 the two note
  lines are gone and the sheet reads whole. Rulings 564 to 570 are
  Claude's readings and his to overrule (`assets/open_decisions.json`); the two to know are 566
  (Slowed lowers the Speed itself, before the Legs divide it, never below 0) and 570 (no fallback).
  **Both questions were answered on 2026-12-05**: Speed 0 means no movement at all (ruling 572;
  the plan he approved had said so, the code of 0.49.0 Crawls a foot for each action, and **0.49.1
  builds it**); and Slowed does not fade
  outside an encounter, where it is taken off by hand (ruling 573; it keeps its value there and
  goes on lowering the Speed, and the party's Travel Speed). His Slowed Effect text
  says "penality". **`Enabled?` is settled (ruling 571, 2026-12-05): every Condition ships, and the
  column is gone from his sheet**; with no `Listed?` column all 29 rows are in the reference tables. **His copy of the sheet is the committed one since 2026-12-05.** Not built: words for lost actions and dropped items (Stunned, Dead,
  Unconscious: the next step, with him); `REMOVE`, `APPLY` and `ALTER` on a Condition's row; a row
  renamed by its block; a build that asks for a missing block; a Talent's `SPEED` line lowering the
  Speed itself; a Condition's `SPEED` line that waits on anything. Stated by the reviews and not
  changed: `[RESOLVE dying] N/A` on one line is told the older feature-line message; an adversary
  with a Legs Wound and no Condition now shows its moving Speed beside the field too. Not driven
  live: the ruler's label on screen (it reads the numbers the drag was charged by), the party's
  Travel Speed (the world has no party Actor), a table with no GM, the sheet built from his workbook
  itself (the cells were given in memory). The test world was driven on 0.49.0 with a GM tab and a
  player tab (**Foundry restarted for the manifest**) and left as found (452 messages, his Combat
  with testpc8 active at round 4 and the game paused, every token where it was, the Bandit Prone),
  **its pending "Sync content" offer closed and NOT applied**, and no fixture added. To try 0.49.0
  there once his sheet is built and synced: start a Combat with Tess and the Bandit, toggle Slowed
  on Tess's token and set its value to 2 on her Effects tab, read her Overview's Speed and drag her;
  step through a round (every fighter Passes) and watch it drop; toggle Slowed on the Bandit and
  read "4 in effect" beside its Speed; hover Fatigued or Dying on an Effects tab for the system's
  line.
- **0.48.0 leaves to the table or to Mike** (awareness): **five cells and one column wait for him
  to type** (the 0.48.0 changelog entry, What to type): in `data/conditions.xlsx` a column headed
  `X counts as`, with `Wrong-Footed` in it on Hidden and on Undetected, the line `[EFFECT APPLY:
  wrong-footed [actor]]` off Hidden (its two `DEF` lines stay) and Undetected's cell `N/A`; in
  `data/actions_basic.xlsx` Seek `[RESOLVE seek]` and Point Out `[RESOLVE point out]` with Traits
  `Auditory or Visual`; in `data/actions_skill.xlsx` Hide `[RESOLVE hide]`, Sneak `[RESOLVE
  sneak]` and Lost in the Dark `[EFFECT SUBORDINATE: Hide]` with Cost `❶↺`. **The display, the
  four Maneuvers, the light, the fog, the walls and the attack rules work at once, from the
  shipped rows; the NUMBERS wait for the Conditions sheet** (Concealed's +2, Hidden's +4,
  Wrong-Footed to what you cannot see). Rulings 543 to 560 and the readings made while it was
  built are Claude's and his to overrule (`assets/open_decisions.json`); the four to know are 544
  with 546 (a scene with Token Vision on, no global light and no lights is dark, so everyone
  without darkvision is Hidden to everyone: light it, or turn off the world setting "Light
  decides who is seen"), 550 (outside an encounter a move never reveals a hidden creature), 553
  (a chat card outside the attack flow still names a creature its reader cannot see) and 554 (a
  right guess at a square is unmistakable: the attack card names what was hit). **Restart
  Foundry after updating**: the release adds a Region behavior and a twelfth stylesheet to the
  manifest. Not built: an area attack against creatures the caster cannot see (the GM adds the
  target); hearing, scent and touch as senses of their own (Stone Listener, Sensitive Hearing);
  Killing Stillness's degree, Knife in the Dark, Blindsight, the Hunter Calling's sense,
  Hunter's Aim, Look Harmless's results; hidden objects and traps (Seek keeps the Threshold the
  GM types); the light a hidden creature carries; scenes with several Levels; `X counts as` on
  other rows (Grabbed and Grabbing); `RESOLVE` words for Avoid Notice and Search (they go by the
  Activity's name); an adversary's Avoid Notice; a Cast at a square; a line that
  asks for "none of the three" (Observed). It is drawn, not secured. **Two open points from the
  reviews**: targeted Maneuvers (Trip, Grapple, Feint, Demoralize) do not drop a target their
  user cannot see, do not reveal their user, and their request cards are not masked (only
  Strikes and Casts do); and what a line that waits on a result does on a Seek, Hide or Sneak
  row, whose one roll has no single degree. Stated by the reviews and not changed: a forged
  socket message from a creature's own owner (a free Point Out, an old unused Sneak card, the
  move's end as the sender gives it); an attack whose stored coordinator is a player while a GM
  has since joined reveals nothing; a Point Out row with a use rule settles nothing; a Prepared
  Strike's remembered targets are attacked whether or not they have hidden since; with two GMs,
  Reveal all on the second GM's screen lists nothing; "Bandit King" is still masked on a card
  about an unseen "Bandit". Not driven live: a Sneak's die thrown again after its move, a Point
  Out row with a check, Move Together with a paid Sneak, two GMs, `IF: EFFECT(hidden)` on an
  attack line through a real attack (the self-test alone), an adversary's `IFT: X` attack line,
  the per-frame redraw measured on a busy scene, the ruler's label for a Sneak on screen, a
  Prepared Sneak, Sneak as a subordinate, action tracking off, a table with no GM. **`build-report.xlsx` was rewritten by this release's `--check` runs.** The test world was driven on 0.48.0 with a GM tab and a
  player tab (**Foundry restarted twice for the manifest**: once for the Region behavior, once
  for the version) and left as found (452 messages, his Combat with testpc8 active at round 4
  and the game paused, every token where it was, the Bandit Prone, no awareness record on any
  token, no party Actor), **its pending "Sync content" offer closed and NOT applied**, and no
  fixture added. To try 0.48.0 there: right-click the Bandit's token and press the Awareness
  button on its HUD, set it Hidden to Tess, and look at the player's screen; start a Combat with
  Tess, Wren and the Bandit, draw a region over Tess with the Concealment behavior and use Hide
  from her Maneuvers tab, then Seek as Wren; press Sneak on Tess's Maneuvers tab, pick Creep
  and drag her; with the Bandit Hidden to Tess, target nothing and Strike, and choose Strike at
  a square.
- **0.47.0 leaves to the table or to Mike** (cover): **the two cells wait for him to type**
  (the 0.47.0 changelog entry, What to type): a new row in `data/conditions.xlsx` (Condition
  `Taking Cover`, Takes blank, Automation `[EFFECT COVER: +1]`) and Take Cover's cell in
  `data/actions_basic.xlsx` (`[VISIBLE not taking cover]` and `[EFFECT APPLY: taking cover;
  UNTIL: movement or attack]`). **As saved at 14:37 on 2026-12-04 Take Cover's cell is the
  release's, character for character; the Taking Cover row is still not in
  `data/conditions.xlsx`**, so until it is, `[VISIBLE not taking cover]` does not read and the
  `APPLY` puts on a named Effect no `COVER` line reads. Cover on an attack needs no cell and works at once. Rulings
  524 to 532 are Claude's readings and his to overrule (`assets/open_decisions.json`); the three
  to know are 526 (Grapple and Feint carry no Attack trait, so they do not end Taking Cover; a
  defender's Riposte does), 527 (a raised tower shield gives Cover against every attacker,
  whichever way it faces) and 529 (under Total Cover the attacker still pays, uses its shot and
  may Expose itself on a Miss). Not built: cover from walls and terrain found by the system;
  concealment; cover remembered between attacks; Take Cover's Requirements, and Hide's; cover on
  a Maneuver's own check and on a Strike at no target; a damage card for an adversary's attack;
  `COVER` on a Talent's or a Maneuver's row, a step downward, and a `COVER` that holds only
  against the creature X; the Talents that name cover (Clear the Line, Steady Release, Hunter's
  Aim, Covered Reload, Woven Wall, Living Camouflage); "Total cover works both ways". The roll
  window's hand-typed Situational modifier still counts, so cover typed there as well counts
  twice. Not driven live: a Blast (no spell ships enabled), a table with no GM, an Intercept
  during the glide, a Critical Hit with a Control's Zone behind cover. **`build-report.xlsx` was
  rewritten by this release's `--check` runs.** The test world was driven on 0.47.0 with a GM
  tab and a player tab (**Foundry restarted for the manifest**) and left as found (452 messages,
  his Combat with testpc8 active at round 4 and the game paused, every token where it was, the
  Bandit Prone), **its pending "Sync content" offer closed and NOT applied** (it is his 4
  December build's now), and no fixture added: the world's Take Cover fixture (0.32.0) was put
  back as it was. To try 0.47.0 there: start a Combat with Tess, Wren and the Bandit, put Wren
  between the other two, target the Bandit and Strike with Tess ("Lesser Cover (+1): Legs
  covered" on the attack card); as the GM open the Combat window and press Cover or a Zone
  under Attacks in progress; drag a Tower Shield from the Equipment compendium onto Wren, raise
  it and attack her.
- **0.46.0 leaves to the table or to Mike** (Gain Control from its cell): **the cell is in his
  workbook as saved** (`data/actions_basic.xlsx`, saved 21:28 on 2026-12-03, Attack Maneuvers
  tab: Gain Control's row holds the release's cell character for character, with no `[RESOLVE
  gain control]` block, and Close holds `[VISIBLE bind, controlling]` and `[RESOLVE close]`),
  **and his own content run of 10:15 on 2026-12-04 built it: Sync content in Foundry is what
  remains**; until then a world runs the system's own code for Gain Control. **The row as his
  content run of 21:10 the evening before built it held his earlier draft**: its `[VISIBLE ...]` and `[CHECK Melee vs Guard]` blocks
  read and none of its eight lines does, each told what to write (the `REMOVE` lines go; `bind,
  control` and `bind, controlled` are `controlling` and `controlled`; a semicolon goes before
  `IF:`; `TARGET, DURATION: 1 Opportunity` is `target; UNTIL: recipient opportunity start`).
  With that draft the system's code still runs the row, which is the review's narrowing of
  ruling 508 and differs from the plan he approved (a check alone was to be enough): **his
  decision, 2026-12-04, "ok, keep it narrow"**. Rulings 509 to 515 are Claude's readings and
  his to overrule
  (`assets/open_decisions.json`); the two to know are 509 (the row is used on the Bind partner
  whatever is targeted) and 513 (used while already Controlling, the row rolls, and a Failure
  loses the Control). **Two open points from the review**: whether the Bind's write should ask
  if the partner is immune to the Maneuver's traits (neither road asks today), and a cell whose
  check names two Defenses, which cannot be Parry's free attempt. Not built: `REMOVE` of a Bind
  Condition and a row that ends a Bind (Disarm); a row that forms a Bind where there is none; a
  Bind line with no result; Close in the grammar and several parts in order (`SUBORDINATE`; his
  standing word is that multi-part Maneuvers grow that tag and are never hard-coded); the
  Talents that bend Gain Control (Feeling, Winding); retiring the system's own Gain Control
  code, which belongs with ending the name fallback. The Off-Guard is no longer tied to the
  Control (offered on a Critical Success whether or not the Control was taken), and an
  adversary's attempt posts two cards. Not driven live: a table with no GM, a Prepared row that
  sets the Bind, two clients picking a Zone at once, a check that names two Defenses.
  **`build-report.xlsx` was rewritten by this release's `--check` runs.** The test world was
  driven on 0.46.0 with a GM tab and a player tab (**Foundry was found closed and was started,
  and restarted once for the manifest**) and left as found (452 messages, his Combat with
  testpc8 active at round 4 and the game paused, every token where it was, the Bandit Prone),
  **its pending "Sync content" offer closed and NOT applied**, with one fixture on purpose: a
  WORLD Maneuver named Gain Control (flagged `testFixture: "0.46.0"`) with the release's cell,
  which stands over the pack's row there until deleted. To try 0.46.0 there: start a Combat with
  Tess and the Bandit, target the Bandit and press Form a Bind on Tess's sheet, then use Gain
  Control from her Maneuvers tab (a Success opens the Zone picker; a Critical Success also
  offers "Apply to Bandit: Off-Guard"); press Gain Control on the Bind line of the Bandit's
  sheet to have Tess's player roll Guard.
- **0.45.0 leaves to the table or to Mike** (what a Condition forbids): **his sheets as saved carry
  the cells, and none is built** (the four Conditions rows, saved 20:05 on 2026-12-03, and Escape's
  cell, saved 20:17): `sync_conditions.cmd`, `sync_content.cmd` and then Sync content are his to
  run, and until then the code's own Prone and Supine rules stand and Grabbed and Restrained stop
  nothing. The `[VISIBLE not grabbed]`, `[VISIBLE not prone]` and `[VISIBLE not supine]` blocks on
  his Move, Step, Rush and Leap rows can go (left in, they hide those rows by name whatever the
  Conditions sheet says). **15 lines on 9 rows of his Conditions sheet are still unread**, skipped
  and listed by the lenient build: `DEF: ...; IFT: X` (Concealed, Hidden), `APPLY: wrong-footed
  [actor]` (Hidden, Undetected; told that brackets do not nest), `ACTIONS: lose all`, `ACTIONS: lose
  N` and `DROP: held` (Dead, Unconscious, Stunned), `SPEED -N situation; UNTIL: each round -1`
  (Slowed), `REMOVE: supine` and `REMOVE: prone` (Prone, Supine), `APPLY: supine; IF: not prone`
  (Unconscious). They are the next words, one at a time with him. Rulings 493 to 502 are Claude's
  readings and his to overrule (`assets/open_decisions.json`); the three to know are 494 (a `MUST`
  forbids every kind of movement it does not name, so a Restrained creature cannot Crawl or Step),
  495 (the first built sheet that says a movement word or a `MUST` takes over from the code for
  EVERY Condition) and 500 (under a `MUST` Reactions and Postures are always taken away). **The
  Combat window leaves a Restrained creature's Reactions out and does not grey them**, as for a Head
  Wound; listing them greyed is his to ask for. His sheet makes a new Condition, Grabbing; his
  Unconscious row includes Supine (it was Prone), so an Unconscious creature cannot Crawl; with no
  `Listed?` column every row is listed, Dead among them; its `Enabled?` column is read by nothing;
  his actions sheets name Go Prone and Go Supine where the last build had Drop Prone and Drop
  Supine. A `MUST` can name a row that carries the Reaction trait (an open decision). Not built:
  `CANNOT` for Reactions alone or for acting at all; Grabbing ending when the two move out of reach;
  the grabber found without targeting; Escape's free Step; Crawl listed for a creature that is down
  for another reason than Prone; a forbidden drag refused outside an encounter; an adversary's sheet
  filtering its Maneuvers; the Token HUD's Rush, Leap and Squeeze buttons greyed. Not driven live: a
  Cast and the visor rows, a table with no GM, a sheet built from his workbook itself.
  **`build-report.xlsx` and `automation-cells-report.md` were rewritten by this release's `--check`
  and dry runs.** The test world was driven twice on 0.45.0 with a GM tab and a player tab, **and
  Mike used it between the two passes** (above), so Foundry was started again and is left running
  with the GM joined. It is as he left it (452 messages, his Combat with testpc8 active at round 4
  and the game paused, every token where it was, the Bandit Prone, his own Sync content applied),
  with one fixture on purpose: a WORLD Maneuver named Escape (flagged `testFixture: "0.45.0"`) with
  the release's cell, which stands over the pack's Escape there until deleted. To try 0.45.0 there
  once his sheet is built and synced: start a Combat with Tess and the Bandit, toggle Grabbed on
  Tess's token and drag her; toggle Restrained, open her Maneuvers tab, Strike anyway, then use
  Escape.
- **0.44.0 leaves to the table or to Mike** (how often a Maneuver may be used): **the twelve
  cells wait for him to type** (the 0.44.0 changelog entry, What to type: `[LIMIT 1 round]` on
  Tumbling Retreat, Kip Up, Command the Field and No Quarter; `[LIMIT 1 encounter]` on Battle
  Cry and Well-Read; `[LIMIT 1 encounter per target]` on Talk Them Down and Captivate; `[LIMIT 1
  round per target]` on Anticipate and Bolster; Move Together already carries its limit on its
  `PERMIT` line). **Pass is his to decide**: holding your actions is a Pass at every Opportunity,
  so `[LIMIT 1 round]` on Pass posts a "Past its limit" card each time and takes the Pass row off
  the tab after the first (the sheet's and the tracker's buttons stay); the recommendation is to
  leave the block off Pass. Rulings 476 to 487 are Claude's readings and his to overrule
  (`assets/open_decisions.json`); the three to know are 478 (a Reaction limited to once a round
  is free again a round after the Opportunity it was used in), 480 (a `per target` row is never
  hidden) and 483 (a counted use is never given back). **An effect line's `LIMIT: round` still
  follows the tracker's round** (an open decision). Not built: a limit on the system-run
  Maneuvers other than Pass and on an adversary's attack rows; a limit on a Talent's own row (a
  Reaction Talent, a Talent with a cost); a use given back; a window in minutes or sessions,
  "once every two rounds", a limit shared by several rows; `ALTER` changing the number, or the
  window to `opportunity` or `day`; a reset button. **One Move Together stands at a time** within one
  Opportunity: a second use there takes the first's place and says which Move is lost (an open
  decision). Stated by the review and not changed: the count follows the payment's older order,
  so two clients rolling or finishing one thing at once can still count twice; a rewind of
  rounds leaves a `round` record standing until the encounter ends; a record counts against
  whatever limit stands later. **Foundry's own round is bumped in memory** when the fighter
  whose Opportunity is running is removed and was last in the order (older, core's, found by
  the live drive, an open decision). Not driven live: a table with no GM, a rewind of rounds. The test world was driven
  on 0.44.0 with a GM tab and a player tab (**Foundry restarted for the manifest**) and left as
  found (450 messages, his Combat with testpc8 active at round 4 and the game paused, every
  token where it was, the Bandit Prone), **its pending "Sync content" offer of his 2 December
  build closed and NOT applied**, and one fixture on purpose: a WORLD basic Maneuver "Catch
  Breath (0.44.0 fixture)" (⓿, flagged `testFixture: "0.44.0"`) with `[LIMIT 1 round]`, listed
  on every Maneuvers tab there until deleted. To try 0.44.0 there: start a Combat with Tess, use
  Catch Breath from her Maneuvers tab twice in a round (the row leaves the tab after the first;
  press Show every Maneuver for "Used: once a round", and use it again for the notice and the
  card), then step through a round and watch it come back at her Opportunity.
- **0.43.0 leaves to the table or to Mike** (selected movement): **one cell waits for him**, on
  the Rush row of `data/actions_basic.xlsx` beside `[RESOLVE rush]`: `[EFFECT APPLY: off-guard;
  UNTIL: giver opportunity]` (the 0.43.0 changelog entry, What to type); until it is in the
  sheet a Rush's card keeps its reminder sentence and puts nothing on. **Squeeze's cell as he
  saved it, `[VISIBLE prone or supine]`, lists Squeeze only when it cannot be selected**, so it
  is on the tab only under Show every Maneuver until the cell is turned round (the Token HUD's
  button selects it either way). Rulings 460 to 469 are Claude's readings and his to overrule
  (`assets/open_decisions.json`); the three to know are 462 (a selected drag that breaks its
  limits is refused and the selection stays, where it could have fallen back to a Move), 464 (a
  Leap and a Squeeze into a reach draw an Intercept) and 468 (a Prepared Leap has no Finish to
  press: the drag is its Finish). Not built: Squeeze's own Off-Guard, "cannot Evade" and Close
  weapons only; where a Running Long Jump's run-up ends and its jump begins; a check on a Leap
  (a `[CHECK ...]` block on Rush, Leap or Squeeze is rolled by nothing, and the build says so);
  rows that move you as part of their own cost (Tumble Through, Sneak), where the row pays and
  the drag still pays; a selection kept across Opportunities. Prone and Supine are read in code
  for movement until the Conditions sheet has `CANNOT` words for it; Grabbed's "can't Move"
  waits for those too. Stated by the review and not changed: a lone fighter's step carries no
  stamp for the window mend; only `APPLY` windows are stamped (a `GIVE`'s pending result is
  not); the Maneuvers tab still lists Rush, Leap and Squeeze for a creature with no Speed left
  and no Prone; a jump Load Strain takes to nothing; the HUD's Leap tooltip says ❶ to ❸ whatever
  the row prints. Not driven live: a table with no GM; the ruler during the glide on screen.
  The test world was driven on 0.43.0 with a GM tab and a player tab (Foundry restarted for the
  manifest) and left as found (450 messages, his Combat with testpc8 active at round 4 and the
  game paused, every token where it was, the Bandit Prone), **its pending "Sync content" offer
  of his 2 December build closed and NOT applied**, and one fixture on purpose: a WORLD Maneuver
  named Rush (flagged `testFixture: "0.43.0"`) with `[RESOLVE rush]` and the Off-Guard line,
  which stands over the pack's Rush there until deleted. To try 0.43.0 there: start a Combat
  with Tess and the Bandit, click Rush on Tess's Maneuvers tab and drag her in a straight line
  (Off-Guard goes on, and comes off at her next Opportunity); right-click the Bandit's token at
  its Opportunity and press the Leap button; make Wren Prone and drag her (a Crawl).
- **0.42.0 leaves to the table or to Mike** (elevation in the measure): rulings 443 to 447 are
  Claude's readings and his to overrule (`assets/open_decisions.json`); the two to know are 443
  (the height is the Size's at the moment of measuring, a token's Z size other than 1 standing
  in its place, so nothing was written to any token) and 447 (a Prone or Supine creature keeps
  its height). **The handbook has no sentence for how tall a space is or for a vertical gap**:
  held for the big sync, and not proposed now. Not built: falling and any damage from it; flying
  and climbing with their speeds and costs; a Prone or Supine creature lying lower than it
  stands; high ground as a bonus; sight over a wall or between scene levels; rings drawn for the
  elevation they are read at; cover by elevation; a spell's area in three dimensions. Stated by
  the review and not changed: "nearer" in a Close between bodies of different heights; the
  Foundry side (`bodyOf`, `endsNearer`, the wait for a moving token) is held by checks of its
  source and by the live drive, since nothing in Node can drive a canvas; the check that no
  reader builds a flat gap of its own matches function names, so a new `Math.hypot` over `x` and
  `y` written elsewhere would pass it. Not driven live: a move that also resizes the mover, a
  grid that is not 1 ft, scene levels, a table with no GM. The test world was driven on 0.42.0
  with a GM tab and a player tab (Foundry restarted for the manifest) and left as found (450
  messages, his Combat with testpc8 active at round 4, every token where it was at elevation 0
  and Z size 1), **its pending "Sync content" offer of his 2 December build closed and NOT
  applied**, and no fixture added. To try 0.42.0 there: put the Bandit's token beside Tess's,
  open Tess's Maneuvers tab, raise the Bandit's elevation to 10 in its Token HUD (Strike stays:
  the gap is 4 and her reach is 4) and then to 11 (Strike leaves); target the Bandit as Tess and
  read the arrow's number; open the Bandit's token window and set its Z size to 2; open Tess's
  Overview and read "3 × 3 ft, 6 ft tall". **The Reload half** (rulings 448 to 452): 450 to
  452 are Claude's readings and his to overrule; the one to know is 452 (a Heavy Crossbow with
  2 actions left is left off the tab, though a Reload of three is Prepared). The Reload row
  still prints its own cost. Not built: Reload refusing or loading only what ammunition there
  is, a word of its own for "ammunition carried", ammunition for an adversary's attack rows.
  Stated by the review and not changed: an unfed weapon lends no cost (a cell that lists Reload
  another way reads it as payable at the row's cheapest printed cost); `not weapon unloaded` is
  now true for an empty weapon with nothing carried; the tab is a character's.
  To try it there: drag a Shortbow and Arrows from the Equipment compendium onto Tess, put the
  bow in hand, click its Loaded chip until it reads Empty and open her Maneuvers tab (Reload is
  listed); set the Arrows to 0 on her Equipment tab (Reload leaves; Show every Maneuver dims
  it and says why). The drive's lent Items, Combat and card were removed.
- **0.41.0 leaves to the table or to Mike** (the Activity words): **the eight cells wait for him
  to type**, in the Exploration Activities tab of `data/actions_basic.xlsx` (the 0.41.0 changelog
  entry, What to type, and `AUTOMATION_GRAMMAR.md` section 5): Travel, Hustle, Search, Avoid
  Notice, Scout, Defend, Look Harmless, Investigate. As he saved the tab, five cells are red
  (each told what to write) and the lenient content loop builds the Activities with their speeds
  read, Avoid Notice at Full, no check and no offer, and Scout's +1 by its name. **Look Harmless
  loses its road "Roll Guile" button with the planned cell**; `[CHECK Guile]` beside the offer
  keeps it (an open decision). Rulings 433 to 440 are Claude's readings and his to overrule
  (`assets/open_decisions.json`); the two to know are 434 (every Activity's Initiative
  Constellation is an offer now, the compendium's included: Avoid Notice offers Stealth where it
  always rolled it) and 440 (the GM's "keep the road roll" box stays, ticked by default, though
  no Activity's text grants it any longer). His speed words sit under the Frequency header of
  that tab (each Activity would print "Frequency: Double"); his two Endeavor cells hold prose and
  stay red (`N/A` is the mark until an Endeavor has words); "Intiative" on Hustle and Avoid
  Notice and "when an encounter begins" twice on Defend are his to mend. Not built: `RESOLVE`
  words for the Activities and Endeavors the system runs (Defend's raised shield, Look Harmless's
  warnings and the Scout's Step still go by the row's name); Look Harmless's results against each
  enemy's Awareness; Hustle's hours and its Fatigued; a Threshold on an Activity's check, or two
  Constellations for it; a choice made ahead of time on the road tab; a gift that reaches
  enemies, reads a distance or waits on a rank; a red cell for `TRAVEL SPEED` on a Maneuver's row
  (the build says it; the red-cell tool cannot tell the rows apart). Not driven live: a table
  with no GM. **`build-report.xlsx` was rewritten by this release's `--check` runs** (his dated
  copy stands). The test world was driven on 0.41.0 with a GM tab and a player tab (Foundry
  restarted for the manifest) and left as found (450 messages, his Combat with testpc8 active at
  round 4, the tokens where they were), **its pending "Sync content" offer of his 2 December
  build closed and NOT applied** (it is his to apply: 36 to create, 120 to update, 82 to
  delete), and eight fixtures on purpose: WORLD Activities Travel, Hustle, Search, Avoid Notice,
  Scout, Defend, Look Harmless and Investigate with the cells above (flagged `testFixture:
  "0.41.0"`), which stand over the pack's Activities there until deleted. The world has no party
  Actor (the drive made one and deleted it). To try 0.41.0 there: make a party, add Tess and
  Wren, open its On the road tab, set Tess to Hustle and read "Initiative: Awareness or
  Endure"; press Begin the encounter, then Roll Initiative on Tess's sheet.
- **0.40.1 leaves to the table or to Mike** (`exposed`, `critically hit`, Critically Hit the
  Condition): **one cell waits for him**, Recenter's, in `data/actions_basic.xlsx`: `[VISIBLE bind
  or exposed or critically hit]` and `[RESOLVE recenter]` (the 0.40.1 changelog entry). His
  Critically Hit row reads as he wrote it (Takes Zone, System Yes, `N/A`), and **its text reaches
  Foundry only when the whole Conditions sheet builds**, which it does not yet for its other
  words; until then the four statuses show the system's own name and the Zone's effect line.
  Rulings 423 to 428 are Claude's readings and his to overrule (`assets/open_decisions.json`);
  the two to know are 425 (the Effects tab's switch on an Exposed or a Critically Hit status now
  closes the Zone) and 427 (`exposed` counts a Zone a Posture opened, which a Recenter does not
  close). **Nothing new ends a Critical Hit effect**: a Recenter or the burst, as since 0.26.0,
  so it outlasts the encounter and a night's rest, and the status now shows that (an open
  decision). **The grammar document's block of Maneuver cells was restored** (above): his to say
  if the removal was meant. Not built: `exposed` or `critically hit` after `EFFECT(...)` (a bonus
  cannot ask whether a foe has an Exposed Zone); a Maneuver that applies Critically Hit; "a
  special effect ... depending on what hit you" beyond the four Zone effects; a word for a
  Zone's Wounds or for which Zone a Posture or a Control opened. Stated by the review and not
  changed: an actor imported from a compendium with a Zone already marked gets no status until
  its burst is pressed or it Recenters; an Off-Guard of the GM's own that is switched off is
  switched on and taken for the Critical Hit's by a Torso Critical Hit (older); a row named
  "Critic Ally Hit" is the Critically Hit row to the registry, which reads every name with its
  spaces out; a prevented token toggle of "Critically Hit: Torso" still uses the preventer up. A
  GM's toggle by hand is not said in chat, as for any Condition (hand toggles are the release
  that follows the timed changes, by his choice). Not driven live: a table with no GM, a Critical
  Hit through the whole attack flow, the row's own text. **One user signed in twice doubles the
  mirror's writes and the Adjusted cards** (both sessions pass the `userId === game.user.id`
  test): a test artifact, seen when both pane tabs had become the player; rejoin one as the GM.
  The test world was driven on 0.40.1 with a GM tab and a player tab and left as found but for
  its "Content synced" cards: his Combat with testpc8 active at round 4, the Bandit Prone, and
  one fixture on purpose, a WORLD Maneuver named Recenter with the cell above (flagged
  `testFixture: "0.40.1"`), which stands over the pack's Recenter there until deleted. To try
  0.40.1 there: press the burst beside a Zone on Wren's sheet and watch "Critically Hit" appear
  on her token and Recenter appear on her Maneuvers tab; switch the status off on her Effects
  tab; target the Bandit, Strike with Tess and press Apply on a Critical Hit's damage card.
- **0.40.0 leaves to the table or to Mike** (no index, RESOLVE, VISIBLE): **two things wait
  for him in his three actions workbooks** (the 0.40.0 changelog entry, What to type): Find
  `[REQUIRES` and Replace with `[VISIBLE` (62 blocks on 42 rows; Gain Control's, Reload's and Raise a
  Shield's cells reworded into words that read; Recenter's cell reads since 0.40.1), and the fourteen
  `[RESOLVE ...]` cells of the Maneuver rows (Strike, Cast, Close, Gain Control, Reload, Raise a
  Shield, Recenter, Pass, Move, Step, Rush, Crawl, Squeeze, Leap). The eleven Reaction cells are
  written, in `data/talents_defenses.xlsx` and `data/talents_martial.xlsx`. Until the cells ship,
  every row the system runs is run by its name (the build lists them: 20 on the shipped content).
  Rulings 410 to 419 are Claude's readings and his to overrule (`assets/open_decisions.json`); the
  two to know are 410 (Cultures and Skills follow the order of their tabs at the next content
  build) and 416 (the block wins, over the name and over being the Root). **THE HANDBOOK SYNC IS
  DEFERRED (Mike, 2026-12-02: "we will do a big handbook sync after the module is finalized")**:
  the saved v4.25 changed since it was stamped (Deliberate Strike is Focused Strike, the Recovery
  results, an Exposed Zone's Protection, the Conditions table a placeholder), `build_all.mjs
  --check` reports that drift alone, which is expected, and no sync is proposed or stamped
  meanwhile. **Owed next, each its own plan**: the Conditions sheet's new words
  (`CANNOT: move`, `ACTIONS: lose N`, `DROP: held`, `MUST: escape`, `SPEED -N`, `IFT: X`, an
  `Enabled?` column, a Grabbing row: the sheet does not build as saved, so Frightened's pasted
  line is not live); RESOLVE for the Activities and Endeavors the system runs (his `[TRAVEL
  SPEED half]` and `[INIT OPTION Stealth]` words are built, 0.41.0); and the end of the name fallback. Not built:
  Cover the Angle, a Cast chooser (the word for an Exposed Zone after VISIBLE is built, 0.40.1). Stated by the reviews and not changed: for a row that is not Basic, `findNative` reads
  the whole Actions pack once; a tab with a Talent column, an action's name column and no Tier is
  a sheet of actions wherever it sits; an Ancestry new to the roster holds no Vigor until its
  first parse succeeds. **Found beside it and left for the handbook sync**: the web app's two
  Encounter passages (`assets/app_template.html`), the compendium's Appendix C
  (`assets/build_phb.js`) and the roster's Prepared trait row still say a Prepared Maneuver
  spends "one action now"; the system has spent two since 0.20.0. FEATURES.md's spell section
  also still says "one now" and that a Cast rolls outside the attack flow (stale since 0.12.0). **The repository's `trees.json` and `actions.json` are one build
  behind the four migrated workbooks, on purpose**: no content build can run while his workbooks
  are in progress, so the Reaction cells, the tab order and the dropped blurbs reach the pack
  sources at his next content build, which will also take Steady the Line, Quench the Ember and
  Glimmer out of the compendium (in the last build, on no sheet now) and will stop on 20
  `@Maneuver[...]` markers until their rows exist. `talents_ancestries`, `talents_callings`,
  `talents_cultures` and `talents_skills` keep an index tab that nothing reads. Not driven live:
  a table with no GM, a Cast, the visor rows. The test world was driven on 0.40.0 with a GM tab
  and a player tab and left as found but for one "Content synced" card (449 messages): its
  content level with these sources, Mike's Combat with testpc8 active at round 4, the fixtures
  of earlier releases in place, its six world Maneuvers that carried the old keyword retyped as
  `[VISIBLE ...]` and its world Strike carrying `[RESOLVE strike]`, Foundry running on 0.40.0
  with both tabs joined. To try 0.40.0 there: open the world Strike's window and read its As
  read list; make a world Maneuver named "Attack" with `[RESOLVE strike]` in its Automation box
  and use it from Tess's Maneuvers tab; open the pack's Recenter and read the note under As read.
- **0.39.0 leaves to the table or to Mike** (durations in rounds): **Frightened's cell waits
  for him to paste** into `data/conditions.xlsx` (the 0.39.0 changelog entry: `[EFFECT CHECK: -N
  condition; UNTIL: each round -1]`, and its Effect reworded, since it no longer drops "at the
  end of each round"); until then nothing drops. He is rewording the sheets' "end of the round"
  and "beginning of the round" as "for # round(s)" himself. Rulings 397 to 402 are Claude's
  readings and his to overrule (`assets/open_decisions.json`); the two to know are 397 (when
  the stand-in is the first fighter the count falls as the next round opens, up to a circuit
  early) and 399 (outside an encounter no rounds pass, so Frightened keeps its value). **The
  survey's 11 "round" rows cannot use the word yet**: nine are Talents (APPLY is read on a
  Maneuver's own row alone) and two need an Effect that carries its own lines. Not built:
  Slowed's and Stunned's drops (no line to carry one; an `ACTIONS` word is the next step, with
  him); `UNTIL: 2 rounds` on a Condition's own row; a count of rounds on a custom effect row;
  the survey's other endings (events, "used" on an applied Effect, clock time, a night's rest,
  Sustain); APPLY from a Talent's own row. **Chat, the next release (his choice)**: a Condition
  toggled by hand on a token, and a death (a pop-up only today); the audit skips a Condition's
  own effect and `#writeCondition`'s writes are not all marked, so that release must mark every
  system write of a Condition first. Still quiet and his to say: a raised shield coming down,
  the "(used)" marker lapsing. Stated by the review and not changed: the older window shapes
  keep a round window's `anchor`, `init`, `since` after a refresh by merge (harmless: `who`
  decides the branch); a stand-in wraps to the top of the order. Not driven live: a table with
  no GM, a lone fighter, a rewind or a jump of rounds, a defeated and skipped anchor, a reroll,
  an adversary's result card. The test world was driven on 0.39.0 with a GM tab and a player
  tab, Frightened's line given to the registry IN MEMORY (no file written), and left as found
  but for one "Content synced" card (442 messages): Mike's Combat with testpc8 active at round
  4, the Bandit Prone, the fixtures of earlier releases untouched, Foundry running on 0.39.0
  with the GM joined. To try 0.39.0 there once the cell is in the sheet and synced: start a
  Combat with Tess, Wren and the Bandit, toggle Frightened on the Bandit's token, set its value
  to 2 on its Effects tab, and step through the rounds.
- **0.38.0 leaves to the table or to Mike** (a Condition takes a Defense away): **Grabbed's
  line is in his sheet and built** (`[EFFECT CANNOT: evade]`, pasted at 20:11 on 2026-11-19;
  Restrained needs none). Its Notes cell still says "Evade is marked unavailable by the
  system" (a sentence to put there is in the 0.38.0 changelog entry; nothing reads the cell).
  **If the line ever leaves the sheet, Grabbed and Restrained take no Defense away**, which
  the code held through 0.37.0; the Conditions build then warns every time. The
  `0.38.0-grabbed-cell` row of `assets/open_decisions.json` was deleted with 0.39.0.
  Rulings 388 to 392 are Claude's readings and his to overrule; the one to know is 391 (an
  answer is judged at the reveal and stands: a Condition or a Head Wound that arrives after it
  takes nothing away, and a reroll meets the same answer). Not built: `CANNOT` for anything but
  a Defense (movement, a Maneuver, Reactions, "no action other than Escape": the next words of
  the same tag, one at a time with him); `CANNOT` on a Talent, a Maneuver or a custom effect; a
  Condition held only against one creature taking a Defense away against that creature. Stated
  by the review and not changed: a Defense's name is read loosely (`"evade"`, `Evade!`); on a
  Talent's cell a component's slip is told before the off-row refusal, as with `COST`; As read
  stays "cannot use Evade", the words Mike was shown; a card from before 0.38.0 of a defender
  who had committed a Defense it could not use is rerolled against the Defense the card names.
  A Defense rolled from the sheet for its own sake offers its Reactions as ever (389). Not
  driven live: a Blast's pair and a Reaction Strike against a Grabbed defender (the self-test's
  and the reviewer's run of the real coordinator), a table with no GM. The test world was
  driven on 0.38.0 with a GM tab and a player tab, the line given to the registry IN MEMORY (no
  file written), then checked once more with the line from the built sheet itself, and left
  as found but for two "Content synced" cards (441 messages): its content and Conditions are
  level with these sources (Heedless's and Grabbed's lines live there), Mike's Combat with testpc8 is the active one at round 4, the Bandit is Prone as
  found, the fixtures of earlier releases are untouched, and Foundry is running on 0.38.0 with
  the GM joined. To try 0.38.0 there: toggle Grabbed
  on Tess's token, start a Combat with her and the Bandit in it, open the Bandit's sheet,
  target Tess and attack with its Club: her Evade is greyed out in the Combat window.
- **0.37.0 leaves to the table or to Mike** (a Condition raises a cost): **Heedless's line is in
  his sheet since 18:45 on 2026-11-19 and was built with 0.38.0** (`[EFFECT COST: 1; IF:
  TRAIT(Concentrate)]`), so Heedless is live after a Sync content. Rulings 380 to 384 are Claude's readings and his
  to overrule (`assets/open_decisions.json`); the one to know is the word's reach: a Maneuver
  paid from its own row, and Recenter. Not reached, and the build warns when a `COST` line names
  a trait one carries: Strikes, Casts, movement, Reactions (rows and Talents), Raise a Shield,
  the visor, a character's Reload, Gain Control, Pass, a row whose rule acts when it is used or
  from a card's button, a Maneuver performed as part of another. Not built: `COST` on a Talent, a
  Maneuver or a custom effect; a cost made cheaper; a Maneuver named as the target; a refund when
  the Condition goes while a Maneuver is Prepared or waits on its target (the price is settled at
  the click). Getting Heedless onto a creature is by hand, except where a Maneuver's row applies
  it (Demoralize's ❸ Critical Success: `[EFFECT APPLY: Heedless, target; UNTIL: giver
  opportunity; IF: RESULT(critical success); IF: COST(3)]`); Rage is a Talent, and a Talent
  cannot apply an Effect yet. Stated by the review and not changed: `kinds/ignore.mjs`'s import
  shape; the first draw of an adversary's sheet in a session reads the whole Actions pack to
  find Recenter's row; a build warning that names a Maneuver may take an earlier `RULES` row's
  advice. Not driven live: a request card for a raised Maneuver answered by its target, two
  Conditions raising one cost, a table with no GM. The test world was driven on 0.37.0 with a GM
  tab and a player tab, the Heedless line given to the registry IN MEMORY (no file written), and
  left as found but for one "Content synced" card (439 messages): its content and Conditions are
  level with these sources (Heedless still `N/A` there), Mike's Combat with testpc8 is the active
  one at round 4, the Bandit is Prone as found, the fixtures of earlier releases are untouched,
  and Foundry is running on 0.37.0 with the GM joined. To try 0.37.0 there once the cell is in
  the sheet and synced: toggle Heedless on Tess's token, start a Combat with her in it, and use
  Seek, Pick Lock and Recenter from her sheet.
- **0.36.0 leaves to the table or to Mike** (a bare `CHECK` is every roll): **two cells wait
  for him to change** (the 0.36.0 changelog entry): Contract Literate to `[EFFECT SKILL: 2
  condition; IF: CLAIM(...)]` in `data/talents_cultures.xlsx`, and Jack of All Trades to
  `[EFFECT SKILL: 1 situation; IF: RANK(roll = untrained)]` on the Human sheet when its cell is
  written. **Both must be changed BEFORE the next content build**: a cell that still says
  `CHECK` then becomes an every-roll line, and Contract Literate's claim would be offered on
  attack and Defense rolls and could be spent by a foe's attack (Sync content does not change
  them). Frightened is the one line `[EFFECT CHECK: -N condition]` since his save of 16:58 on
  2026-11-19 (built with 0.37.0). **Ten minutes' rest lowers Fatigued by 1 since this release** (Mike:
  "Yes, plan it"; a night's rest still ends it; folded into 0.36.0, rulings 372 to 374), as his
  reworded Fatigued row says; the row's Notes cell still says "the rests that end it" (a
  sentence to paste is in the changelog); "unless otherwise specified" (Rage's "catch your
  breath", sleeping in armor) and Frightened's and Slowed's drop at each round's end are not
  built. Found by that live drive and mended: an adversary's rest card was public, and goes to
  the GM alone now. Rulings 369 to 371 and 374 are
  Claude's readings and his to overrule. Not built: an every-roll line with `IF: RANK(roll
  ...)` on a Defense (warned of); `SKILL` on a check rolled with a Defense's Constellation (a
  claimed one is still offered there, the old quirk); a `LIMIT` kept unused when its line is
  set aside; a build warning for a Talent's cell whose lines meet on a roll; `REROLL`'s own
  "any check", the sheet's "Check bonus" field and the out-of-encounter Initiative number, each
  as it was. Ticking both offered boxes of one Talent on one roll now gives the stronger. Not
  driven live: a claim armed by its pin and spent by a foe's attack, a kept road roll through
  the party sheet's own dialog, a table with no GM. The test world was driven on 0.36.0 with a
  GM tab and a player tab and left as found but for one "Content synced" card (438 messages):
  its content and its Conditions are level with these sources (Deafened's line, Bound's `[X]`,
  Frightened's three lines as read again), Mike's Combat with testpc8 is the active one at
  round 4, the Bandit is Prone as found, the fixtures of earlier releases are untouched, and
  Foundry is running on 0.36.0 with the GM joined.
- **0.35.1 leaves to the table or to Mike** (`[X]` in a Condition's text): **three of the four
  cells still wait for him to paste** into `data/conditions.xlsx` (the 0.35.1 changelog entry:
  Controlled and Controlling with `[X]` for each X, and Wrong-Footed as "Off-Guard against [X]
  only."; Bound has its `[X]` since the build of 2026-11-19). Until he saves them the build
  warns on Controlled and Controlling and their tooltips read as before; then run `node
  assets/build_all.mjs --conditions` and Sync content. Rulings 364 and
  365 are Claude's readings and his to overrule (who X is; where `[X]` is read). The About
  sheet wants one more sentence (the changelog has it). Not built: `[N]` and `[Zone]`; a choice
  of the token's name over the sheet's; `[X]` in the reference tables naming anybody. The
  description inside a Bind's own ActiveEffect (Foundry's effect window) keeps the lang Hints.
  The test world was driven on 0.35.1 with the four new texts in the registry IN MEMORY (no
  file written) and left as found but for one "Content synced" card (the Grammar journal; 437
  messages): Mike's Combat with testpc8 active at round 4, the 0.35.0 fixtures untouched,
  Foundry restarted for the 0.35.1 manifest and left running with the GM joined.
- **0.35.0 leaves to the table or to Mike** (immunity to a trait, and the two texts):
  **Deafened's row has its line since 2026-11-19** (`[EFFECT IMMUNE: TRAIT(Auditory)]`, built
  with 0.36.0; Mike also made Deafened count as Off-Guard), and it reaches further than
  Blinded's: Demoralize, Rally, Talk Them Down, Command the
  Field, Anticipate, Battle Cry, Bolster and Direct Animal are all Auditory. **At the table
  today the feature is mostly the note**: no Visual or Auditory Maneuver on the sheets carries
  an `APPLY`, `REMOVE` or `GIVE` line, and no weapon, attack or spell carries either trait; only
  Calm Animal triggers Blinded (Point Out and Glimmer target nobody, Captivate needs both senses
  gone, No Quarter reaches its target through Demoralize). Rulings 356 to 360 are Claude's
  readings and his to overrule (`assets/open_decisions.json`); the one to know is 357 (Calm
  Animal, Auditory and Visual, does nothing to a creature that is only Blinded). **The About
  sheet of `data/conditions.xlsx` is his to reword** (three sentences; the wording is in the
  0.35.0 changelog entry), and the Prone row's Effect still ends "or Roll Over to become Prone".
  Not built: the line on a Talent, a Maneuver or a custom effect; anything after it; several
  traits in one line; `IMMUNE: <Condition>` on a Condition's row; a Maneuver whose whole use is a
  `MARK`, a `PERMIT` or a `SUBORDINATE` line reaching an immune creature; another creature's
  aura or bonus; damage applied by hand; marking a defender immune before it commits. **There
  is no override** (the plan's "delete the small immune card" works only for a creature since
  cured; while it has the Condition the way round is to take the Condition off, apply, and put
  it back): whether the GM should have an "Apply anyway" is an open decision. The note names the
  one token targeted at the use, whether or not the Maneuver is aimed at it. An immune defender
  still pays for the Reaction it answers with. Tokens that already carry "Blind" keep that name
  on the effect until toggled off and on. **The test world keeps fixtures from the 0.35.0
  drive on purpose** (flagged `testFixture: "0.35.0"`): a world Maneuver "Dazzle" (❶, the Visual
  trait, `[CHECK Performance vs Awareness]` with `[EFFECT APPLY: frightened 1, target; IF:
  RESULT(success)]` and `frightened 2` on a Critical Success), the Bandit's own copy of it, and
  the Bandit's typed Performance 13. To try 0.35.0 there: toggle Blinded on the Bandit from its
  token, target it and use Dazzle from Tess's Maneuvers tab (the window's line, the card's, and
  "Apply to Bandit" applying nothing); toggle Blinded on Tess, open the Bandit's sheet, target
  Tess and press Use on its Dazzle (the request card says she is immune, and stops saying so
  when Blinded is taken off); hover a Condition on a sheet's Effects tab for the flavor in
  italics. The drive deleted its Combats, its test weapon and every card it posted, then ran
  Sync content for the two journals, which left one "Content synced" card (436 messages); it
  left Mike's Combat with testpc8 the active one at round 4, the tokens where they were, the
  Bandit Prone as found, and Foundry running on 0.35.0 with the GM joined.
- **0.34.0 leaves to the table or to Mike** (a Maneuver's check, declared): **the cells wait
  for him to paste** into `data/actions_maneuvers.xlsx` (the 0.34.0 changelog entry and
  `AUTOMATION_GRAMMAR.md` section 5, "Declaring a check": 32 rows; ten change what is read
  today: Trip, Shove, Disarm, Grapple and Reposition, whose target then picks Evade or Guard;
  Calm Animal and Direct Animal, which then read the animal's Guard; Rescue Haul, guessed as a
  Cairnward check; Hide and Sneak, guessed against one target's Awareness); until a row has its
  block it rolls the build's guess. Gain Control's cell stays `N/A`. Rulings 342 to 349 and the
  additions to 341 are Claude's readings and his to overrule (`assets/open_decisions.json`); the
  two to know are 345 (a Grabbed target is read against Evade when the row says only Evade,
  with a note, where it was read against Awareness in silence) and 346 (a request stands after
  the user's Opportunity has ended). Not built: an `ALTER` of a check, several targets from one
  use, a Constellation that is no Defense on the right of `vs` (Seek, Anticipate, Stabilize,
  Hide and Sneak keep a typed Threshold; an open decision), a pick kept secret, a subordinate
  whose check asks the target, a Talent carrying `CHECK`, an adversary's own Talents and
  bonuses on its number. An adversary uses only Maneuvers it owns, and nothing fills its
  numbers. Stated by the review and not changed: the degree on a player's own roll card is
  taken as the card says it; a Reaction pays at the click, before its request, and a Withdraw
  returns nothing; a request made outside an encounter never lapses. Not driven live: a table
  with no GM, a player-owned adversary or companion (mended by reading), a rule's reroll button
  on a requested roll, two real windows of one player rolling at once. **The test world keeps
  fixtures from the 0.34.0 drive on purpose**: the world Trip (`[CHECK Athletics vs Evade or
  Guard]` above its 0.32.0 APPLY lines), the world Demoralize (`[CHECK Intimidation vs
  Guard]`), a world Disarm (flagged `testFixture: "0.34.0"`, `[CHECK Athletics vs Evade or
  Guard]`, cost 2 to 3), the Bandit's own copy of Trip and its typed Athletics 14. To try
  0.34.0 there: target the Bandit and use Trip from Tess's Maneuvers tab (the request card,
  the GM's answer, then Roll); open the Bandit's sheet, target Tess and press Use on its Trip
  (Tess's player gets the Roll buttons, and the Bandit's result card follows). The drive
  deleted its Combats, its probe Items and token and every card it posted (434 messages), then
  ran Sync content for the Grammar journal, which left one "Content synced" card (435); it left
  Mike's Combat with testpc8 the active one at round 4 and the tokens where they were, and
  Foundry running on 0.34.0 with the GM joined.
- **0.33.0 leaves to the table or to Mike** (the Conditions workbook). **What a Condition
  FORBIDS and how it FADES have no word yet** (planned as 0.34.0, which became the `[CHECK
  ...]` block; now after Gain Control's grammar, one word at a time with him, with the
  named Effects sheet he set aside): Supine does not stop movement and its -2 has no exception
  for melee Attacks against adjacent creatures; "cannot Move or Step" and "no action other than
  Escape" are by hand; Frightened and Slowed do not drop by 1 at a round's end; Stunned
  does nothing (Heedless has its word since 0.37.0, `COST`, and Deafened its line since
  2026-11-19, and Grabbed's Evade its word since 0.38.0, `CANNOT`, which reads a Defense alone
  so far); still code are Slowed's lost actions, Blinded's sight, Hidden and Undetected, and
  Fatigued's maximum, Wind check and rests. **Five things wait in `assets/open_decisions.json`**:
  Claude's readings (rulings 325, 327 to 329, 331, 332, 334, 335), of which 329 is the one to
  know (the row is the word: emptying the Off-Guard, Frightened or Fatigued row's Automation
  cell switches that Condition's numbers off for everyone); Supine's attack line; a creature
  both Prone and Supine taking the lines of both, and `IFT: RANGED` being a ranged Blow (no +2
  Evade against a Blast from range); the Prone row's "Roll Over to become Prone", copied from the
  handbook as written; and the handbook's Conditions table, still printed. Stated by the review
  and not changed: "against X" matches the applier by its own uuid (a Feint rolled from an
  adversary's sidebar sheet and not its token names another body); "Blind" and "Deaf" are names
  of Blinded and Deafened now, so a hand-made effect merely called either is read by nothing; a
  reroll of an adversary's Gain Control reads its Conditions live; a slip in `conditions.xlsx`
  stops the full converter, as a slip in any workbook does; with no `assets/conditions.json` the
  build leaves an old `content/conditions.json` where it is. Roll Over has no row. A rule that names Prone still means
  Prone and not Supine. Wrong-Footed is to one creature at a time, and one toggled from the
  token names nobody. An adversary's own Talents stay unread. **Not built**: a Condition's row
  reading anything but CHECK, ATK, DEF, INIT; a value compared (`EFFECT(frightened 2)`); `N` in
  a Talent's line; a Condition's lines on an unlinked token of a scene nobody is viewing until
  it is next prepared. **The test world** was driven on 0.33.0 and left as found (434 messages:
  the 433 and one "Content synced" card; Mike's Combat with testpc8 active at round 4; the
  Bandit Prone, as found; its content level with these sources); its world Maneuvers Stand, Drop
  Prone and Drop Supine still carry the 0.32.1 cells, which now mean the Condition. To try
  0.33.0 there: toggle Supine or Prone on Wren from the token and watch Evade and Guard on her
  sheet; open the Bandit's sheet (it is Prone) and read "11 in effect" beside Evade and the
  lines under Prone on its Effects tab; change a cell in `data/conditions.xlsx`, double-click
  `sync_conditions.cmd`, then Sync content.
- **0.32.0 leaves to the table or to Mike** (a Maneuver puts Effects on): **the cells wait for
  him to paste** into `data/actions_maneuvers.xlsx` (the 0.32.0 changelog entry and
  `AUTOMATION_GRAMMAR.md` section 5: Stand, Drop Prone, Take Cover, Trip, Shove, Disarm, Grapple,
  Demoralize, Feint, Escape); until a row has its lines it applies nothing. Three things about
  his rows as saved: Grapple's Cost cell reads 0 (its `COST` lines wait for "1 to 2"), Drop Prone
  is not enabled, and Trip, Shove, Disarm and Grapple say "vs. Evade or Guard", of which the
  build reads Evade until the row carries `[CHECK Athletics vs Evade or Guard]` (0.34.0). Rulings 313 to 318, 320 and 321 are Claude's readings and his to overrule
  (a Condition by other means left alone; the later window stands; a voluntary act never
  prevented; no window outside an encounter; the higher value kept; COST; an applied Effect
  public; a target line needs a check). Not built: an Effect that carries its own lines, the
  Wrong-Footed Condition's own effect, ends that are events, several targets from one card,
  damage, pushes and movement, an adversary's row applying by degree, a reroll taking back what
  the first die put on ANOTHER creature. (Rush's Off-Guard is the Rush row's own line since
  0.43.0: a drag is the use of the row it is read as.) Not driven live: a table with no GM (the owner's client as the one writer), a
  Skip or an Off on an owned copy's line, a REMOVE by degree. **The test world keeps fixtures
  from the 0.32.0 drive on purpose** (flagged `testFixture: "0.32.0"`): world Maneuvers Trip,
  Demoralize, Take Cover and Drop Prone with the cells above, the APPLY and REMOVE lines added
  to the world Feint and Stand of 0.28.0, and the Talent "Applied Reader (0.32.0 fixture)" on
  Tess (`ATK: 1 situation; IFT: EFFECT(wrong-footed, mine)` and `DEF: 1 situation, guard; IF:
  EFFECT(Taking Cover)`). They shadow the pack's rows in that world until deleted. To try
  0.32.0 there: start a Combat with Tess and the Bandit, target the Bandit, use Demoralize from
  Tess's Maneuvers tab and press "Apply to Bandit" on the card when it is a Success; use Take
  Cover and watch Tess's Guard and her Effects tab; use Drop Prone and then Stand. The drive
  deleted its Combats and the 49 cards it posted over two passes (431 messages), then ran Sync
  content, which brought the Grammar journal and the 31 Equipment Items that world was behind on
  (the weapons and shields built with 0.31.0: its Equipment compendium holds all 62 now) and
  left one "Content synced" card (432 messages); it took off everything it had put
  on Tess, Wren and the Bandit (the Bandit's Prone left as found), and left Mike's Combat with
  testpc8 the active one at round 4 and the tokens where they were.
- **0.31.0 leaves to the table or to Mike** (Effects read by name): a hand made the only named
  Effects until 0.32.0; a Condition's value is not compared; no kind but `bonus` reads `EFFECT(<name>)`; an adversary's own rolls are
  flat, though its Effects are read by `IFT` and `with`. Rulings 305 (a custom effect row counts
  as a named Effect by its label; a Condition's name is reserved), 309 (named Effects are public)
  and 310 (a player's hand change is an Adjusted card, a Condition toggle is not) are Claude's
  readings and his to overrule. **0.30.0 and 0.31.0 went in as one commit on 2026-11-17, tagged
  `v0.31.0` alone** (no `v0.30.0` tag: the release workflow would package 0.31.0's files under
  it); the four workbooks in progress are in it as renames with their last committed content,
  his edits unstaged. Not driven live: a full Strike clicked through
  the Combat window against a Prone defender (the pairing was read through the function the
  coordinator calls, with the real actors), the hover card on screen, a LIMITED user's sheet.
  **The test world keeps one fixture from the 0.31.0 drive on purpose**: the Talent "Effects
  Reader (0.31.0 fixture)" on Tess (flagged `testFixture: "0.31.0"`), four lines: +1 to attacks
  and +1 Evade against a Prone creature, +2 Guard while Tess has an effect named Blessed, +1
  Intimidation against a Frightened one. To try 0.31.0 there: open Tess's Effects tab, press the
  plus beside Active Effects, name the effect Blessed, and watch Guard go from 16 to 18; write
  `[REQUIRES effect Blessed]` in the Automation box of any Maneuver she owns and watch it leave
  the Maneuvers tab when the effect is switched off. The drive deleted its probe rows, its
  effects and the five Adjusted cards it posted, ran Sync content for the Grammar journal (one
  "Content synced" card: 431 messages), left Mike's Combat with testpc8 the active one at round
  4 and the tokens where they were, and Foundry running on 0.31.0 with the GM joined. **Foundry
  was found closed at the commit**, after the equipment sheet was rebuilt, so that world's
  Equipment compendium is one build behind (it holds Arrows, Bolts and Bullets and one weapon):
  the 0.32.0 drive ran that sync (the 28 other weapons and the 3 shields are there now). The
  shipped ranged weapons were not driven live.
- **0.30.0 leaves to the table or to Mike** (ammunition, `[REACH N]`, the equipment build):
  (when 0.30.0 was built his saved sheet enabled only the Unarmed Strike among weapons, so
  Dagger, Shortsword and Spear left the pack; **he has since enabled every row, built and
  committed with 0.31.0 on 2026-11-17**, so all 29 weapons, the 3 shields and the ammunition
  ship and the converter's three ammunition warnings are quiet). Rulings 298
  (a stack In hand first, then by name; ammunition taken at the Reload and never at the Strike)
  and 304 are Claude's readings and his to overrule. The About sheet of `data/equipment.xlsx`
  still says it follows the handbook's Chapter 5 and ignores sheets other than Weapons, Armor
  and Shields: his to reword. Not built: recovery after a fight or any count of shots spent
  (his choice), merging two stacks, ammunition and ranged prices in the web app and the docx
  (the roster's ranged block has no price column), a `[REACH N]` that follows a Size changed by
  hand, reach rules on an adversary. **`[REACH N]` ships as the kind alone**: no built workbook
  holds one, so its display code runs for the first time at his next full content build. The
  four workbooks he is still editing (`actions_maneuvers`, `talents_ancestries`,
  `talents_callings`, `talents_skills`) are NOT to be converted, built, staged or written; the
  equipment build is the one that may run.
- **0.29.0 leaves to the table or to Mike** (Strike, loading, the fist; ammunition was the next
  step and is built, 0.30.0). **Strike's cell waits for
  him to paste** (the 0.29.0 changelog entry and `AUTOMATION_GRAMMAR.md` section 5: `[REQUIRES foe
  in reach or ranged weapon loaded or weapon thrown]`, `[REQUIRES foe in sight]`, `[REQUIRES not
  restrained]`, `[REQUIRES not unconscious]`); until then the tab always lists Strike. Rulings
  292, 293 and 294 are Claude's readings and his to overrule (Reload at the weapon's own cost and
  free outside an encounter; the chip's free correction; an archer with a fist threatening at 2
  ft, and the Finesse fist always rolling Agility). The eight ranged weapons ship since the
  equipment sheet built with 0.31.0 (none did through 0.30.0), so loading acts on shipped
  content; it was driven live only with test weapons of the same traits. Not built: the Crossbow Fighting
  Talents that bend reloading (Practiced Loader, Crank and Move, Snap Shot, Covered Reload), a
  Cast chooser, ammunition on an adversary's attack rows, a weapon reloading itself when an
  encounter ends. The Reload [N] trait says "N Interact actions" where the sheet has a Reload
  Maneuver (Mike, 2026-11-15, confirmed the trait's words stand): a wording pass in Word, by
  hand, if he wants one (the cell nests a table the redline tool refuses).
- **0.28.0 leaves to the table or to Mike** (the Maneuvers tab; since 0.29.0 the Reload block of
  the list below is WITHDRAWN, Reload's condition being in code, so twenty-seven remain): **the twenty-eight
  `[REQUIRES ...]` blocks wait for him to paste** into `data/actions_maneuvers.xlsx` (the 0.28.0 changelog
  entry and `AUTOMATION_GRAMMAR.md` section 5 print them; Reload, Crawl, Drop Prone, Stand, Steady
  the Line, Move Together, Rescue Haul, Escape, Tumble Through, Kip Up, Calm Animal, Direct Animal,
  Disarm, Grapple, Reposition, Shove, Trip, Reliable Anchor, Rally, Talk Them Down, Command the
  Field, Feint, Feinting Step, Anticipate, Stabilize, Treat Persistent Damage, Bolster, Captivate;
  and three that are a judgement, Release, Sneak and Battle Cry); until a row has its block the
  tab always lists it. Rulings 283, 287 and 289 are Claude's readings and his to overrule (a row
  left out only when the system knows; what counts as near and as a free hand; nothing refused and
  a Maneuver listed once). Not read: Size limits, cover and concealment, tools and supplies,
  mounts and animals, "can hear you", "willing", a Reaction's Trigger, anything about the creature
  targeted rather than who is near, a hand lost to an Arms Wound, and Supine as a Condition
  (since 0.32.1 the word reads the named Effect Supine, which Drop Supine's APPLY puts on; when
  Supine is built `bare()` in `module/rules/requires.mjs` is its one line).
  A row with a Trigger and no ↺ in its Cost cell is a Reaction to the tab and a plain Maneuver to
  the engine (the 0.23.0 open point; a ↺ in the cell settles both). Grapple's row reads Cost 0
  with the Reaction trait, so the tab lists it off-turn as a free Reaction. The Reaction Talents
  (Parry, Sidestep, Kneel Behind the Shield, Deflecting Palms) are Talents offered in the Combat
  window and not rows of the tab, so their Requirements have no block; the adversary sheet's
  abilities are not filtered. A Move that Move Together permits is not known to the tab (the
  record is on the user; the ally's Move row still says "Not your Opportunity" while the drag is
  allowed). Chat lines that say what was spent keep the font glyphs, so ⓿ can still look larger
  there, and the small captions on the Overview keep theirs. A button's pip is smaller than a
  row's, as its glyph was. Not driven live: a LIMITED user's sheet, the bookmark's hover, a door.
- **0.27.0 leaves to the table or to Mike** (the Bind): the four tracked changes of
  `PROPOSALS["bind"]` wait in `Starwrought_Players_Handbook_v4.25.docx` for him to accept or
  reject (compare with the committed file and re-stamp when he saves, as for every redline);
  rulings 276 and 280 are Claude's readings and his to overrule (the Zone kept on the card,
  no -2 on Gain Control) and 277 is his (2026-11-19, "Keep as is": Close is the Controller's Step alone); giving ground, a Shove and a GM's
  repositioning end no Bind; a fighter holds ONE Bind, where the book allows one for each
  implement ("Track no more than one Bind per implement"); a held shield is always the implement
  a card's Bind names (`rigidImplement`), so a shield-bearer's neutral Bind ends on a sword
  Strike and a foe Controlling the shield puts no -2 on the sword (Form a Bind lets the player
  name the sword); a Disarm, "after its first benefit is used" and two adversaries contesting a
  Bind are by hand; Off-Guard on an adversary moves no Threshold and an adversary's Strike has no
  damage card, so the Zone it may still use is a line for the GM; with no GM connected an end on
  a body nobody present owns waits; an undo of a move does not bring a Bind back. The Talents
  that bend these rules are not enabled and not built: **Winding** ("your Strikes against that
  foe do not end the Bind"), **Feeling** (a Critical Failure on Gain Control leaves a neutral
  Bind), **Catch the Blade**, **Clinch**. Whether an Attack-trait check (Gain Control, Disarm,
  Grapple, Trip) should take the attacker's attack penalties (an Arms Wound, Fatigued) is unsaid:
  none does today.
- **0.26.0 leaves to the table or to Mike:** a Talent that "specifies otherwise" and asks for one
  roll for all its targets (no column says so; none exists); a spell's own area (its shape and
  size as data, the Cast placing the template and removing it: columns for `data/talents_magic.xlsx`,
  planned on its own); telling an area Attack from another, so its Critical Hit effect is the
  GM's to switch off on the Zone; one Reaction at a time beyond the attack's one answer (his
  choice, ruling 262); the order of the dice when a Controlled weapon is swept at the Bind
  partner and another; two overlapping regions of the SAME kind, which count as two effects (×3;
  ruling 256, Claude's reading, his to overrule); a Persistent Damage
  effect other than a Torso Wound's bleed, which still has no sheet field or control; an
  adversary's Off-Guard, which has never moved its typed Thresholds.
- **Whether a bonus reaches a Defense rolled as a check: half settled by 0.36.0** (ruling 370). A
  bonus to EVERY ROLL (a bare `CHECK`) reaches a Defense rolled as a check (Wind's Endure, a
  Recovery, a Search with Awareness), once, through the Defense's own number. Still out of
  those rolls, and still open (a row in `assets/open_decisions.json`): a `SKILL` line, and a
  bonus to a Maneuver made without its Item. Ruling 222 itself is unchanged: a bonus to a
  Maneuver applies to a check rolled with a Defense Constellation from that Maneuver's Item.
- **The five caster Callings are disabled in `data/talents_callings.xlsx`** as Mike saved it on 2026-11-05
  (their `Enabled?` cells blank), so Spellshaper, Blood Mage, Necromancer, Summoner and Spellblade
  and their Talents left the pack sources in 0.13.0; setting the rows to Yes restores them under
  the same ids. Whether that was meant is his to say.
- **PHB v4.24 is synced (0.20.0, 2026-11-08); its defects are Mike's** (`v4.24-sync-report.md`):
  the cover reads v4.23, Chapter 3's Culture section has two `### Kestrel Reach` headings, Supine is
  in the Conditions table with no definition (not implemented, ruling 213), the Necromancer's root
  text says 6 Opening Vigor against the table's and the data's 8 (ruling 212), Chapter 4's Downtime
  Mode still says "Downtime Activities" and names Provision, the Exploration trait says half Speed
  while Travel is Full, and Blade Brake's "forced movemt" and the Lore template's "side by sid" are
  typos the proposal tool could not place. Two redlines wait:
  `Starwrought_Players_Handbook_v4.24_preparing_proposal.docx` and
  `Starwrought_Players_Handbook_v4.24_consistency_proposal.docx`. **The release pipeline with no
  flag exits 1 at `parse_rules`** until the eight red Automation cells read (release mode stops on
  the first unreadable line, Halfling Fortune's; `automation-cells-report.md`): the stamp was made
  with `--check --accept-phb` and `--check` passes.
- **The test world carries 0.15.0's fixtures**: a "Test Mud" region with the Difficult terrain
  behavior east of Tess, a world "Demoralize ❶" action Item on Wren with its check against Guard,
  Tess as a Serrovanian with the four Serrovane Talents and Wren as a Reacher with the four Kestrel
  Reach ones (their `details.culture.name` set), and a mark on Tess naming the Bandit. The GM's
  Combat was deleted (again after the 0.19.0 live drive, which also left its probe cards in the
  chat log and put testpc6's ownership back to default; the 0.20.0 drive left its Prepared and
  Abandon cards too, and deleted its probe party and probe character). The world has no party
  Actor. The 0.21.0 drive (2026-11-10) found the viewed scene, Stonecutters' Quarter, with no
  tokens, used an empty Combat for the encounter limit and deleted it, removed its probe copy of
  Cooperative Instinct from Tess and the sixteen Aid cards it rolled, and left one "Content synced"
  card (the Grammar journal). Tess's old "Jack of Trades" copy still carries its 0.13.0 cell and
  its stored rule, which fires. **The 0.22.0 drive (2026-11-14) left three fixtures on purpose**,
  so that Aid's Give button can be tried there before Mike's workbooks build: a WORLD action Item
  named "Aid" (basic, flagged `testFixture`, carrying the five `GIVE` lines; a world basic Maneuver
  of the same name replaces the printed one on every Actions tab, so it shadows the pack's Aid in
  that world until it is deleted, and should be deleted once the shipped row carries the lines),
  the Talents "Patient Assistance" and "Sure Assistance" on Tess with their `ALTER` cells, and
  tokens for Tess, Wren and a Bandit on Stonecutters' Quarter. It deleted its Combats, its
  testpc1 token and the 57 cards it posted, cleared every pending result and put the two Talents'
  switches back to On. Nothing in the repository depends on them. The 0.23.0 drive (2026-11-14)
  left those fixtures as they were, deleted its Combats and the cards it posted, and closed the
  three attacks it had left unfinished on purpose. **The 0.24.0 drive (2026-11-14) left three
  more fixtures on purpose**, so Move Together can be tried there before Mike's workbooks build:
  a WORLD action Item "Move Together" (flagged `testFixture`, with the `PERMIT` cell), Tess's own
  copy of it (the one her "From your Talents" panel uses) and the Talent "Coordinated Footwork" on
  Tess with its `ALTER` cell (delete it, or switch its line Off, to see plain Moves). It deleted
  its Combats and the 40 cards it posted (416 messages again), cleared the records, marks, request
  and permit flags it left on Tess and Wren, and put the tokens back (Tess 1200,1200; Wren
  1320,1200). Mike, the player user, owns Tess and Wren. **The 0.25.0 drive (2026-11-15) left
  three more fixtures on purpose** (flagged `testFixture: "0.25.0"`), so Pay It Forward can be
  tried there before Mike's row exists: a WORLD action Item "Pay It Forward" (cost 0, with the
  `SUBORDINATE` cell; the client's resolver needs the Maneuver in the world or the pack for an
  `ALTER` to name it), Tess's own copy of it (listed under "Maneuvers and Activities", since no
  Talent granted it) and the Talent "Reciprocal Effort" on Tess with its `ALTER` cell (delete it,
  or switch its line Off, for once an encounter). To try it: with the world "Aid" fixture, Wren
  Aids Tess and presses Give; at Tess's Opportunity she rolls a check with that Constellation;
  the button is on that card. It deleted its two Combats and the 36 cards it posted (417
  messages, the one above 416 being a "Content synced" card from the 0.24.0 session), its probe
  Items, and the marks and the request flag it left on Tess; the tokens were never moved. The
  server was restarted for the 0.25.0 manifest and left running, the GM joined. **The 0.26.0
  drive (2026-11-15) left nothing**: the world was launched on the 0.26.0 manifest (Foundry asked
  to migrate and made its own backup of the world first), and the drive's probe token (a second
  Bandit), its regions, its temporary party Actor, its Combats and the cards it posted were all
  deleted (417 messages again); the Bandit's Prone is older than the drive and was left. To try
  0.26.0 there: target two or three tokens and Strike (one Roll row each in the Combat window);
  in the Regions controls draw a circle over tokens as a player and watch the targets follow it;
  press the burst beside a Zone's shield for a Critical Hit effect and Recenter to end it. **The
  0.27.0 drive (2026-11-15) left nothing**: Foundry was found stopped and was started for the
  0.27.0 manifest (no migration was asked), and the drive's Combat, its probe shield, the Size and
  Protection it lent the Bandit and the 163 cards it posted were all removed (417 messages again,
  the three tokens back at 1200, 1320 and 1440; the Bandit's Prone left as found). To try 0.27.0
  there: start a Combat, target the Bandit and press Form a Bind on Tess's sheet; drag Tess a
  Step away (the Bind ends on the move's card); Form it again, press Gain Control on the Bind
  line, and Step toward the Bandit for a Close. **The 0.28.0 drive (2026-11-15) found the world
  used by Mike since** (a character testpc8 with its token, a started Combat holding it alone, and
  two Cast cards; 420 messages) and left all of that as found: its own Combat was deleted and his
  made the active one again, the Bandit put back at 1440,1200, the two cards it posted deleted
  (420 messages again), Tess's Favorites flag removed. **It left three fixtures on purpose**
  (flagged `testFixture: "0.28.0"`), so the filter can be tried there before the workbook carries
  the blocks: WORLD action Items "Stand" (`[REQUIRES prone or supine]`), "Grapple" (`[REQUIRES
  free hand or weapon grapple][REQUIRES creature in reach]`) and "Feint" (`[REQUIRES foe in
  reach]`), each a copy of the pack's row with the block added; a world basic Maneuver of the same
  name replaces the printed one on every Maneuvers tab, so they shadow the pack's rows in that
  world until deleted, and should be deleted once the shipped rows carry the blocks. Foundry was
  restarted for the 0.28.0 manifest and left running, the GM joined; the pane's own client setting
  `showAllManeuvers` was left off. To try 0.28.0 there: open Wren's Maneuvers tab, toggle Prone on
  her token and watch Stand appear; drag the Bandit beside Tess and watch Feint appear on hers;
  press the bookmark on a row; press Show every Maneuver. Tess cannot be made Prone outside an
  encounter (Stubborn Footing prevents it every time there). **The 0.29.0 drive (2026-11-15)
  found Foundry stopped** and the world one "Content synced" card further on (421 messages, Mike's
  Combat with testpc8 still the active one), started it for the 0.29.0 manifest, and the one-time
  step gave all eleven characters the Unarmed Strike, which stays: it is the feature. Its own
  Combats, its probe characters, the test weapons it lent Tess (a bow, three crossbows, Bolas)
  and the 41 cards it posted over two passes were removed (421 messages again, the tokens where
  they were, Tess's Shortsword back in hand, Mike's Combat the active one), and Sync content was
  then run for the Grammar journal, which left one "Content synced" card (422). Foundry was left
  running on 0.29.0, the GM joined. **It left one fixture on purpose**
  (flagged `testFixture: "0.29.0"`): a WORLD action Item "Strike", a copy of the pack's row with
  the four `[REQUIRES ...]` blocks of the 0.29.0 changelog entry, so the cell can be tried before
  the workbook carries it; it shadows the pack's Strike in that world until deleted, and should be
  deleted once the shipped row carries the blocks. No ranged weapon ships enabled, so to try
  loading there make a world weapon with the traits `Ranged 120` and `Reload 1`, put it in Tess's
  hand in an encounter and Strike: the chip on its Equipment row goes Empty, the Maneuvers tab
  lists Reload, and the next Strike posts the "Not loaded" card. To try the rest: open WREN's
  Maneuvers tab (the Bandit is in Wren's reach; with the fixture's cell Tess, a sword in hand and
  no foe in reach, does not list Strike, which is the cell working) and press ❶ on the Strike row:
  the chooser lists the Shortsword and the Unarmed Strike; hide the Bandit, or drag it away, and
  watch Strike leave the tab. **The 0.30.0 drive (2026-11-15) found the world used by Mike since**
  (his Combat with testpc8 at round 4; 428 messages) and left that as found. Foundry was restarted
  for the 0.30.0 manifest, and Sync content was run: the Equipment compendium there now holds
  Arrows, Bolts and Bullets and no longer Dagger, Shortsword or Spear (Tess and Wren keep the
  Shortswords they hold), and the armor pieces carry their descriptions. The drive's Combat, its
  test weapons, ammunition and Talents on Tess and its ten cards were removed (429 messages: the
  one "Content synced" card stays). **Foundry was found closed again before the drive's last
  step**, so the Grammar journal in that world is one build behind: the GM is offered the sync at
  the next load. Left on purpose, as before: the world Items Strike (0.29.0), Stand, Grapple and
  Feint (0.28.0), Aid, Move Together and Pay It Forward. To try 0.30.0 there: drag Arrows from
  the Equipment compendium onto Tess, make a world weapon with the group Bows and the traits
  `Ranged 120` and `Reload 1`, put it in her hand in an encounter, Strike and Reload, and watch
  the Arrows row count down; write `[REACH 3]` in the Automation box of any Talent she owns and
  watch Natural Reach on the Overview.
- **0.25.0 leaves to the table or to Mike:** that the ally Aided by Pay It Forward is willing and
  that Aid's own requirements are met; "immediately after that check", read as the rest of that
  Opportunity (ruling 248), so a Move or another Maneuver between the check and the Aid is not
  seen; a used Effect whose holder has no responsible client connected when its Opportunity ends,
  which stays listed, dimmed and held for nothing, until the encounter ends; a parent row that
  costs one or two, which posts its spend card beside the subordinate's card (two cards, as any
  rolled Maneuver since 0.23.0; Pay It Forward at ⓿ posts one); the button on an Attack card,
  which appears once for each defender of one roll, the limit refusing the rest; and the Threshold
  the free Aid opens on, typed in the picker as for every Aid.
- **0.24.0 leaves to the table or to Mike:** Move Together's declared routes, its order (you,
  then the ally), "can perceive your cue" and the ally's willingness; a mistaken use, which cannot
  be taken back (the once-a-round mark stays for the round); a short Move forced by the Maneuver
  using up a once-a-round Speed bonus; the `PERMIT` line switched Off on the Effects tab, where
  the click still pays and nothing is permitted; a GM who repositions the ally in that
  Opportunity, which uses the permission and charges the ally; arrow-key nudges, each its own
  movement, so the first is the Maneuver's Move; a record whose holder has no responsible client
  connected when its Opportunity ends, which stays until the encounter does. **The ruler's label and colours
  for a Maneuver's Move were not seen on screen** (core's ruler needs real pointer waypoints,
  which the hidden pane cannot give): they were checked through `maneuverMoveOf` and
  `asManeuverMove`, the helper the ruler and the charge share.
- **0.23.0 leaves to the table or to Mike:** Interact's row pays ❶ while a draw or a stow from
  the Equipment tab pays its own, so it is two doors with one price (Gain Control's row was the
  other such pair until 0.27.0 made it roll); the Pass row Passes since 0.23.1, and its "Once per
  round" is counted only where its row carries a `[LIMIT ...]` block (0.44.0; then from all three Pass controls, and never refused); a Leap and a Squeeze
  are selected first and charged at their own cost since 0.43.0; Grapple prints ⓿ with an Athletics check against
  Evade, which reads like a slip in the sheet; "Track the six-action round" gates movement and the
  sheet's Maneuvers and nothing else, and whether it should gate Strikes, Casts and Reactions is
  his; a defender whose token is deleted in the middle of an attack leaves a row nobody can answer
  (the GM's Cancel clears it); a roll dialog left open over a cancelled attack still charges a
  Reaction if it is then rolled; Clear Chat Log was not pressed in the live drive (card deletion,
  alone and in a batch, was); one user in two tabs can close and reopen an attack made outside an
  encounter (whether another client holds it is asked by user, not by session). **Rows with a
  Trigger and no Reaction trait are charged as plain Maneuvers since 0.23.0**: Battle Cry, Lost in
  the Dark, Reliable Anchor, Steady the Line and Sure Seat ship at a cost of one with no ↺ in the
  sheet (Quick Tongue too, spared by its card button; No Quarter and Grab an Edge at ⓿), so each
  pays ❶ from its row and is gated off-turn; a ↺ in the row's Cost cell is Mike's to write, and
  the same holds for any row whose empty Cost cell reads as one action. A row printed with a cost
  and a Reaction half ("❶ (⓿↺)") pays the half and never the cost: an open decision.
- **0.19.0 leaves to the table or to Mike:** (a Form Bind control and Close ❶ as a Maneuver,
  both declined then, are built since 0.27.0); the out-of-turn permit is
  one Maneuver this round and a player with no GM connected waits; the glance shows an adversary's
  gear by name and never its numbers, which the GM may want a setting for; the Token HUD's
  counter-scale is capped at 4×, and the pane's smallest zoom (0.57 on the test scene) was the only
  one driven.

Cleared 2026-12-06 (Heedless reaches everything with Concentrate, `Interact` as a part, and the
martial sheets, system 0.53.0; rulings 608 to 617 in the 0.53.0 changelog entry; planned in
`dazzling-floating-simon.md`, Mike's answers: "Either one, once", "Build them all now", "+2 on a
Riposte"): Heedless's extra action reaching a plain row and Recenter alone, so that Mark Prey
and Well-Read cost what they print, now anything that costs actions and carries the trait,
wherever it is paid, through one price function: a row whose line acts when it is used, a row
that performs others (once for the whole use), a Reaction row, a card's button, a Strike by its
weapon, a Cast by its spell, an answer in the Combat window by its Talent, a drag by its row,
and Reload, Raise a Shield, the visor, a draw and Gain Control; a price of three Prepared where
the thing is chosen before it happens; the attack's record keeping what was paid, so a
cancelled Blow returns it; Quick Draw, which would have posted its card and charged the draws
anyway, now two free draws through a fifth act, `Interact`; `data/talents_martial.xlsx` in the
Callings' layout with every Talent described and enabled, so Ranged ships; five Maneuvers in
the new `data/actions_martial.xlsx`; Bull Rush performing a Move and then Shove. Found by the
live drive and mended: the engine kept a list of acts of its own that lacked "interact", and
the Zone picker's note said a raised Posture costs nothing. Checked by 438 self-test checks,
`node --check` on every changed module, the style check, the sheets compared with their
backups, the full pipeline in a scratch checkout and then in the project folder with Foundry
closed, the smoke test on the rebuilt web app, `build_all.mjs --check`, one independent review
of the finished change (nine low findings, none a wrong payment, all mended), live in the test
world on Foundry 14.371 as the GM and as a player with fixtures that carry Concentrate, the
martial rows then driven from the shipped compendia, and the commit proven in a scratch
checkout (the 0.53.0 changelog entry lists what, and what was not driven). Not built, and said
so: a part's Strike raised for the weapon picked afterwards, a row whose line acts when it is
used Prepared at three, `COST` on a Talent's or a Maneuver's own row. `data/SYNC.json` is
untouched. Committed on 2026-12-06 at his word ("Release it") and tagged `v0.53.0`: the three
workbooks, everything the build wrote, the code and the records. Left out: the two dated copies
of the build report he keeps. Not pushed until he says.

Cleared 2026-12-06 (the Callings, system 0.52.1; no ruling; Part 2 of
`dazzling-floating-simon.md`, written at Mike's "Go" and released at his "Release it"): 49 Calling
Talents with an empty, highlighted Description and nine Callings that did not ship, now every
Talent described, every row enabled and nine more Callings in Foundry; Talents that were printed
as actions with a cost glyph in their name and did nothing, now plain Talents that grant 25 rows
of the new `data/actions_calling.xlsx`; Rage, Panache, a Death Echo and a Manifestation, which
nothing tracked, now named Effects that one row puts on, the Talent's lines read and the rows
that spend them take off; the Calling Maneuvers that Strike or Move, now the first shipped rows
to use 0.52.0's parts; Feint and Demoralize giving a Bravo Panache; four caster Roots with his
note "NEEDS Expert/Master/Legendary increases", and the Spellshaper's with none, now written;
Second Nature's specialization damage, which left the game with v4.21, now a flat bonus. Checked
by every cell compared with the backups, every line read by the system's grammar, the full
pipeline in the project folder, `build_all.mjs --check`, the commit proven in a scratch
checkout, and live in the test world as the GM (the 0.52.1 changelog entry lists what, and what
was not driven). Found by the drive and stated: Blood in the Water puts Heedless back after
Moment of Clarity. Not built, and said so: words for damage, Vigor and Protection, a trigger
that offers a Reaction row, a mark read from another row. `data/SYNC.json` is untouched.
Committed on 2026-12-06 at his word and tagged `v0.52.1`: the three workbooks, his save of
`data/talents_ancestries.xlsx`, everything the build wrote, and the records. Left out: the two
dated copies of the build report he keeps. Pushed on 2026-12-06 at his word.

Cleared 2026-12-06 (a row performs a Strike or a Move, system 0.52.0; rulings 596 to 607 in the
0.52.0 changelog entry; planned in `dazzling-floating-simon.md`, Part 1, Mike's "Build the word
first"): a Maneuver that says to Strike or to Move as part of itself paying twice, once for the
row and once for the Strike or the drag, now paying its printed cost alone, with each part made
by its usual door at no cost; `SUBORDINATE` naming one Maneuver and no more, now also naming a
Quick Strike, a Focused Strike, a Move or a Step, and written several times on a row for its
parts in the order written, forward only; a row of three or more refused, now Prepared; a row
with a `SUBORDINATE` line applying none of its own `APPLY` and `REMOVE` lines, now applying
those of no degree; a part's check that asks its target refused, now asked. No kind, tag,
component or hook point is new. Checked by 432 self-test checks, `node --check` on every
changed module, the style check, `build_all.mjs --check`, a scratch build of the committed data
(only the Grammar journal moves), live in the test world on Foundry 14.371 as the GM and as a
player (the 0.52.0 changelog entry lists what), one independent review of the finished change
(one high finding: a row of two Strikes made one, because the attack flow replaces an
attacker's unanswered Blow; two medium: a pending Step part refused every other movement, and
a Maneuver part read `COST(0)`; eight low; all mended but what is stated) and a second live
pass for the mends. One ruling differs from the plan he approved and is flagged to him: 603, a
drag longer than a Step under a Step part is an ordinary drag, where the plan refused it. Not
built, and said so: what a part changes, a Committed Strike, a Cast or a Rush as a part, a
choice between parts. The release carries the code and the records: no shipped row carries a
part, and his workbooks were not converted, built, staged or written (his saves of
`data/talents_ancestries.xlsx` and `data/talents_callings.xlsx` stay out of the commit).
`data/SYNC.json` is untouched. The commit was proven in a scratch checkout (the self-test, the
style check, `build_all.mjs --check` and a build of the pack sources, which changes nothing
there). Committed on 2026-12-06 at his word and tagged `v0.52.0`: the code, the records and
the build report. Left out: his saves of the two workbooks, and the two dated copies of the
build report he keeps. Pushed on 2026-12-06 at his word, with 0.52.1 (Part 2, the Callings pass).

Cleared 2026-12-06 (three rulings and the four Ancestries, system 0.51.0; rulings 588 to 595 in
the 0.51.0 changelog entry and `v4.25-sync-report.md`; planned in `dazzling-floating-simon.md`,
Mike's four answers): damage on a Dying creature raising its Dying value and nothing more, now
also Wounding the Zone it lands on, so a fighter Dying on its feet can be knocked out by a Head
Wound; a Critical Hit Wounding an Exposed Zone only with a Focused or Committed Strike (ruling
583, mine), now with any Strike, with Chapter 4's two sentences marked as tracked deletions in
the handbook; a Maneuver aimed at a creature revealing nothing, now revealing its user to that
creature as a Strike does, for a character's Maneuver and an adversary's; what an attack reveals
written out in the coordinator, now one function both ask; a `@Maneuver[...]` marker on a
Bloodline's Root printed raw on the Bloodline's card, now printed as the Maneuver's block; Dwarf,
Elf, Gnome and Halfling, which stopped shipping with 0.50.0, enabled by him and shipping again.
Checked by 425 self-test checks, `node --check` on every changed module, the full pipeline in
the project folder twice (every step clean; 0 of 414 cells unread), the smoke test, the style
check, `build_all.mjs --check` (exit 0 with the redlined edition stamped), the redline compared
with its backup (two paragraphs, no table), the commit proven in a scratch checkout (the staged tree is the working tree itself (64 files added, 62 changed against 0.50.0); the full pipeline exits 0 there and changes only the four dated documents and the build report),
live in the test world on Foundry 14.371 with a GM tab and, for one pass, a player tab (the
0.51.0 changelog entry lists what), one independent review (one high finding: a plain Sneak
used outside an encounter revealed the sneaker; two medium; nine low; all mended but what is
stated) and a second live pass for the mends. Not driven: a reroll of a Maneuver's card, a
Prepared Maneuver's Finish, two GMs, a table with no GM, the character wizard with one of the
four Ancestries. Not built, and said so: a targeted Maneuver refused for an unseen target, the
request card masked for an unseen user. The handbook carries two tracked deletions of Claude's
for him to accept or reject; `data/SYNC.json` is stamped on that file. Committed on 2026-12-06
at his word (the plan he approved) and tagged `v0.51.0`: the workbooks as he saved them,
everything the build wrote, the redlined handbook, the code and the records. Left out: the two
dated copies of the build report he keeps. Not pushed until he says.

Cleared 2026-12-06 (the content release, and the handbook synced again, system 0.50.0; rulings
578 to 587 in `v4.25-sync-report.md` and the 0.50.0 changelog entry; planned in
`dazzling-floating-simon.md`, Mike's decisions: release as the sheets say, commit the deletions,
sync the handbook and commit the edited v4.25): a month of his sheet work that existed only on
this PC, with three workbooks never in git, now built by the full pipeline and committed, so
GitHub and a server hold the Talents and Maneuvers of today and no longer those of 8 November;
the rule that his workbooks are never built or committed, ended; the 13 older handbook editions
and two drafts he had deleted, deleted in git; the edited v4.25, deferred since 2 December, synced
and stamped: Deliberate Strike now Focused Strike where a person reads it, an Exposed Zone's
Protection 0 against any damage, Dying no longer knocking a creature out (the Head's final Wound
does), and a Recovery check waking the creature with its Vigor untouched; three cells of
`data/talents_callings.xlsx` renamed at his word through Excel. Found by the live drive and
mended: Sync content was never offered after a release install, so a server's characters kept
their old Talents. Checked by 424 self-test
checks, `node --check` on every changed module, the full pipeline in the project folder twice
(every step clean; the style check clean; 0 of 412 cells unread), the smoke test on the rebuilt
web app, `build_all.mjs --check` (exit 0 once the edition was stamped), the commit proven in a
scratch checkout (the staged tree is the working tree itself (89 files added, 297 changed, 97 deleted against 0.49.2); the full pipeline exits 0 there and changes only the four dated documents and the build report with its bookkeeping file), the web app looked at in a browser, live in the test world on Foundry
14.371 as the GM (the 0.50.0 changelog entry lists what, number for number), one independent
review of the three rule changes (no high finding; one medium, stated and left: damage on a
Dying creature raises its Dying value and lands no further Wound; five low, three mended: a rest
that restores Vigor ends Dying, death and Refusing Death abandon a Prepared Maneuver, the
Recovery card's wording) and a second live pass for the mends. Not driven: a Dying fighter
through a whole round of an encounter, healing a Dying creature from a damage card, a player's
client. Not built, and said so: whether a Wound lands on a creature already Dying; anything
about attacks on an unconscious creature succeeding without a roll. `data/SYNC.json` is stamped
v4.25 again (`--check --accept-phb`, 2026-12-06). Committed on 2026-12-06 at his word (the plan
he approved) and tagged `v0.50.0`: the ten workbooks, everything the build wrote, the edited
handbook, the 15 deletions, the code and the records. Left out: the two dated copies of the
build report he keeps. Not pushed until he says.

Cleared 2026-12-06 (tooltips that carry HTML say so, system 0.49.2; no ruling; planned in
`dazzling-floating-simon.md`, Mike's "Yes, plan it" to moving the HTML tooltips before the Foundry
update): 28 tooltips whose value is built as HTML, written under the plain `data-tooltip`, which
Foundry 14.367 draws as HTML and says not to rely on, now under `data-tooltip-html` (27 in eleven
templates and the tracker's Effects badge), with one left on purpose, the Combat window's row of
cover buttons, whose own tooltip would stop coming back; the mask for an unseen creature's name,
which read `data-tooltip` alone and the name as typed alone, now reading all three tooltip
attributes and the escaped form of a name inside an HTML tooltip (nothing leaked before); the
rule written down and held by a self-test check with a list of the 27 expressions. Checked by 423
self-test checks, the new check broken on purpose five ways, `node --check` on the changed
modules, `build_all.mjs --check` (handbook drift alone), a reading of Foundry 14.367's tooltip
manager, and live in the test world with a GM tab and a player tab: every HTML tooltip on screen
drawn through Foundry's own tooltip and again under the plain attribute, all identical (160 as
the GM, the five Reaction and Posture options, 132 as the player), every one of the 28 places on
screen, the exception coming back as designed, and the mask on a real attack card as the player
(the 0.49.2 changelog entry lists what). One claim of the plan was wrong and was corrected in the
records: no card printed an unseen creature's name in an HTML tooltip. No independent review: a
change of an attribute's name at 28 places, proven by the side-by-side comparison. Not driven:
Foundry 14.371. The release carries the code and the records: no cell waits, and his workbooks in
progress, the Conditions sheet and the handbook among them, were not converted, built, staged or
written. `data/SYNC.json` is untouched. Committed on 2026-12-06 at his word and tagged `v0.49.2`,
in one commit with the records made since 0.49.1: the grammar document as the Human pass and the
ancestry pass left it, the Grammar journal's source built from it, `human-fields-report.md`,
`ancestry-fields-report.md` and `skill-action-proposals.xlsx`. Left out of the commit: his
workbooks in progress (the three new actions workbooks, `talents_ancestries`, `talents_callings`,
`talents_cultures`, `talents_skills`), the deletion of the three old actions workbooks, the
handbook and his deletion of the older editions, and the built files his own content runs left
(the web app, the viewer, `trees.json`, `roster.json`, `actions.json`, the pack sources but the
Grammar journal, the system's content files, the plates, the build reports,
`automation-cells-report.md` and `build/report-seen.json`). Not pushed until he says.

Cleared 2026-12-05 (Speed 0 means no movement at all, system 0.49.1; rulings 572 and 574 to 577 in
the 0.49.1 changelog entry; planned in `dazzling-floating-simon.md`, Mike's decision by question:
a creature the final Legs Wound has put down still Crawls): a creature at Speed 0 dragged a foot
for each action, because every reader forced a Crawl of at least a foot, now refused every drag
at its Opportunity ("Tess has no Speed and cannot move."), unable to select a Rush, a Leap, a
Squeeze or a Sneak, with the ruler, the Maneuvers tab, the Overview, the adversary's sheet and
Move Together's card saying so; the Crawl's number worked out in four places, now one function
(`crawlFeet`), which answers 0 when there is no Speed; the answer given in one place
(`forbiddenMoves`, with the marker `NO_SPEED`), so every reader follows; a creature the final
Legs Wound has put down Crawling as it did. Mended beside it, found by the review: a cleared
Speed box read as a Speed of 0 (the two fields are never empty now), an adversary typed at 0
saying nothing on its sheet, a trail painted as Crawls of a foot once the Speed fell, and,
older, the ruler setting a selected Sneak aside by the wrong word. Checked by 422 self-test
checks, `node --check` on every changed module, `build_all.mjs --check` (handbook drift alone),
the style check (the em-dash in Dwarf Lore B13 and its copies in his own built files), a scratch
build for the Grammar journal (three pages moved), live in the test world with a GM tab and a
player tab (the 0.49.1 changelog entry lists what), one independent review of the finished
change (no high and no medium finding; seven low, all mended but two stated) and a second live
pass for the mends. Not built, and said so: a drag refused outside an encounter, Give Ground
refused for a creature that cannot move, the handbook sync (deferred by Mike until the module is
finalized). The release carries the code and the records: no cell waits, and his workbooks in
progress, the Conditions sheet and the handbook among them, were not converted, built, staged or
written. `data/SYNC.json` is untouched. Committed on 2026-12-05 at his word ("Commit it") and
tagged `v0.49.1`. Left out of the commit: his workbooks in progress (the three new actions
workbooks, `talents_ancestries`, `talents_callings`, `talents_cultures`, `talents_skills`), the
deletion of the three old actions workbooks, the handbook and his deletion of the older
editions, and the built files his own content runs left (the web app, the viewer, `trees.json`,
`roster.json`, `actions.json`, the pack sources but the Grammar journal, the system's content
files, the plates, the build reports, `automation-cells-report.md` and
`build/report-seen.json`). Not pushed until he says.

Cleared 2026-12-04 (`RESOLVE` on a Condition's row, and Slowed as its row says, system 0.49.0;
rulings 561 to 571 in the 0.49.0 changelog entry; planned in `dazzling-floating-simon.md`, Mike's
decisions by question: also the partly coded, a marker only, and Slowed doing what the spreadsheet
says): the Conditions sheet's System column, which said which Conditions the system runs, now
retired, the system's own list deciding and a row saying so in its own cell with `[RESOLVE <its own
name>]` (a third family of sixteen words: the ten the system alone puts on and takes off, and the
six whose rows carry lines beside code of their own), a marker that is never required, lifted out of
the row's lines where the row is registered, with every refusal on a Condition's row ending in the
one thing that reads there; Slowed taking N actions away each round in the system's code whatever
its row said, now doing what its row says, `[EFFECT SPEED: -N condition; UNTIL: each round -1]`: the
Speed itself lowered by N feet before the Legs divide it, never below 0, for a character and an
adversary alike, N dropping by 1 for each round that passes, and no action lost; `SPEED` on a
Condition's row stored under a scope of its own, so a Talent's `SPEED` line is feet on a Move as it
was; an adversary's typed Speed never written, its sheet showing the number in effect beside it; the
tooltip of a Condition the system runs ending with one line of what the code does. No kind and no
hook point is new. Checked by 414 self-test checks, `node --check` on every changed module,
`build_all.mjs --check` (handbook drift alone), the style check (the em-dash in Dwarf Lore B13 and
its copies in his own built files), scratch builds of the committed sheet (the same
`conditions.json` and roster, one new warning), of a copy of his sheet as saved (strict stops on his
two note lines alone; lenient 28 Conditions, 28 rules on 14 rows, sixteen of sixteen rows
declaring), of the wrong cases and of the pack sources (the Grammar journal alone moves), a second
reader on the design before the plan was shown (four corrections that mattered), live in the test
world with a GM tab and a player tab (which found the plan wrong about Speed 0: a creature there
still Crawls a foot for each action), two independent reviews of the finished change (no high
finding; two medium, a refusal that offered a line the same row refuses and Slowed doing nothing
until the sheet is built, and ten low; all mended but three stated) and a second live pass for the
mends (the 0.49.0 changelog entry lists what, and what was not driven). Not built, and said so:
words for lost actions and dropped items (Stunned, Dead, Unconscious), `REMOVE`, `APPLY` and `ALTER`
on a Condition's row, the handbook sync (deferred by Mike until the module is finalized). The
release carries the code and the records: his saved sheet already carries the cells and is his to
build and sync, and his workbooks in progress, the Conditions sheet and the handbook among them,
were not converted, built, staged or written. `data/SYNC.json` is untouched. On 2026-12-05 he ruled that
every Condition ships (571; the `Enabled?` column left his sheet), and at his word Claude added the
`X counts as` column to `data/conditions.xlsx` (the 0.49.0 paragraph, above). **Committed on
2026-12-05 at his word ("commit. conditions.xlsx can go in") and tagged `v0.49.0`**, in one commit
with that day's records (the skills pass and its report, the grammar document's correction, the
journal converter's mend) and with his two answers recorded as rulings 572 and 573. **The
Conditions sheet went in, with the files built from it in a scratch checkout of the committed
tree** (the 0.49.0 paragraph says how, and why the working tree's own built files could not be
staged): `assets/conditions.json`, the roster's `conditions` block, the web app, `content/
conditions.json` and the Rules Reference journal, beside the Grammar journal; on that tree the
self-test (416 checks), the style check, the smoke test and `build_all.mjs --check` are all clean.
Left out: his other workbooks in progress (the three new actions workbooks, `talents_ancestries`,
`talents_callings`, `talents_cultures`, `talents_skills`), the deletion of the three old actions
workbooks, the handbook and his deletion of the older editions, and the built files his own content
runs left (the viewer, `trees.json`, `actions.json`, the other pack sources, the system's other
content files, the plates, the build reports, `automation-cells-report.md` and
`build/report-seen.json`; and, in the working tree, his runs' copies of the files the commit
carries from the scratch build, which show as changed until his next content build is committed).
Not pushed until he says.

Cleared 2026-12-04 (awareness: who perceives whom, system 0.48.0; rulings 533 to 560 in the
0.48.0 changelog entry; planned in `dazzling-floating-simon.md`, Mike's decisions by question:
revealed unless covered, a basic Defense only, detected like a failed Sneak, the GM only,
RESOLVE words, graded by how much is blocked, the players roll, a marker where it was last
seen): Hidden and Undetected as one status on a creature, hidden from everyone at once, now a
state for every pair of creatures (Observed, Concealed, Hidden, Undetected), what an observer
knows stored on the subject's token and what the light and the fog allow worked out when asked;
every player's screen showing every token, now drawn from what that player's own creatures know
(no token and a last-seen marker for Hidden, nothing for Undetected, a badge for Concealed, the
name masked on the cards that are about an unseen creature); Seek, Hide, Sneak and Point Out,
which only rolled, now settled by the GM's screen against every creature concerned from the one
roll, with the players rolling for an adversary's; Sneak a selected movement, paid and rolled as
it is selected; a defender that cannot see its attacker answering with a basic Defense alone, a
player unable to aim at what their creature cannot see, Strike at a square, and what an attack
reveals written once as it resolves; light, darkvision and low-light vision, a Concealment
region and cover from walls read off the map; the numbers (Concealed's +2, Hidden's +4,
Wrong-Footed to what you cannot see) read at the roll for its two creatures from the Conditions
sheet's own `IFT: X` lines and its new `X counts as` column; Avoid Notice and Search read as an
encounter begins, and a GM's card with Reveal all as it ends. No kind and no hook point is new.
Checked by 409 self-test checks, `node --check` on every module, `build_all.mjs --check`
(handbook drift alone), the style check (the em-dash in Dwarf Lore B13 and its copies in his own
built files), scratch builds of the committed data (the Grammar journal alone moves; the
committed Conditions sheet unmoved), of a sheet with the column and the three rows and of the
five cells (every line reads), and of a copy of his sheet as saved (11 lines on 8 rows unread,
15 on 9 before), two second readers on the design before the plan was shown (about seventy
findings), live in the test world with a GM tab and a player tab after each of the nine steps
(six faults found by the drives and mended, an unlinked adversary's Sneak charged to its base
actor among them), two independent reviews of the finished change (the runtime: one high, the
Maneuvers tab telling a player whether a Hide had worked, two medium and thirteen lower; the
grammar, the engine and the build: one high and latent, `IF: EFFECT(hidden)` on an attack line
never read for the attack's two creatures, one medium and seven lower; all mended but what is
stated) and a second live pass for the mends (the 0.48.0 changelog entry lists what, and what
was not driven). Not built, and said so: an area attack against what the caster cannot see,
hearing and scent as senses, the Talents that bend awareness, hidden objects and traps, targeted
Maneuvers at an unseen creature, the handbook sync (deferred by Mike until the module is
finalized). The release carries the code and the records: the five cells and the column are his
to type, build and sync, and his workbooks in progress, the Conditions sheet and the handbook
among them, were not converted, built, staged or written. `data/SYNC.json` is untouched.
Committed on 2026-12-04 at his word and tagged `v0.48.0`. Left out of the commit: his workbooks
in progress (the three new actions workbooks, `talents_ancestries`, `talents_callings`,
`talents_skills`), the Conditions sheet, the deletion of the three old actions workbooks, the
handbook and his deletion of the older editions, and the built files his own content runs left
(the web app, the viewer, `trees.json`, `roster.json`, `actions.json`, `conditions.json`, the
pack sources but the Grammar journal, the system's content files, the plates, the build reports,
`automation-cells-report.md` and `build/report-seen.json`). Not pushed until he says.

Cleared 2026-12-04 (cover: Take Cover in the grammar, and cover on an attack, system 0.47.0;
rulings 516 to 532 in the 0.47.0 changelog entry; planned in `dazzling-floating-simon.md`, Mike's
decisions by question: Greater and Taking Cover becomes Total, the GM sets cover except where it
can be automated, nothing with no cover, any movement and any attack end it, the default Zones,
Blows and Blasts, one commit with 0.46.0): his draft of Take Cover's cell, of which neither word
read, now `UNTIL: movement or attack` after `APPLY`, a window that ends at an event and is
counted by no clock, and `[EFFECT COVER: +1]` on a Condition's row (the `cover` kind, the
thirty-third, with no hook); cover itself, a table nothing read with a bonus typed by hand, now
part of the attack flow: found by the system for each defender (a creature in the line, heights
counted; a raised tower shield) or set by the GM from the Combat window (grades, Zones, Auto),
with the default Zones, a Situation bonus on Evade and Guard against a Blow and on Evade against
a Blast, counted once on both roller shapes and through a reroll; Total Cover resolved as rolled
with no damage and no Expose; a Hit held off the covered Zones on the damage card and at both
apply paths; Taking Cover ended, and said, by the creature's own movement and by its attack at
six doors, and never by a push, a cancelled Strike or a Prepare. Checked by 371 self-test checks,
`node --check` on every module, `build_all.mjs --check` (handbook drift alone), the style check
(the em-dash in Dwarf Lore B13 and its copies in his own built files), scratch builds of the
committed data (the Grammar journal alone moves; the committed Conditions sheet unmoved) and of
a Taking Cover row with Take Cover's cell (both read, and the row makes the Condition), two
second readers on the design before the plan was shown (eighteen findings), live in the test
world with a GM tab and a player tab (one fault found by the drive: a damage card's "lands on
the Torso" note beside the cover's own), an independent review of the finished change by two
readers (no high finding; on the grammar side one medium, a `COVER` line with a component on a
Maneuver's row told to write a line that does not read there, and eleven lower; on the runtime
side six low; all mended but what is stated) and a second live pass for the mends (the 0.47.0
changelog entry lists what, and what was not driven). Found on the way and told to him: his own
content run of 10:15 that day built Gain Control's finished cell (0.46.0), which now waits only
for Sync content. Not built, and said so: cover from walls and terrain, concealment, cover
remembered between attacks, cover on a Maneuver's own check, the cover Talents, the handbook
sync (deferred by Mike until the module is finalized). The release carries the code and the
records: the two cells are his to type, build and sync, and his workbooks in progress, the
Conditions sheet and the handbook among them, were not converted, built, staged or written.
`data/SYNC.json` is untouched. Committed on 2026-12-04 at his word ("OK!"), in one commit with
0.46.0, and tagged `v0.47.0` alone (no `v0.46.0` tag: the release workflow would package
0.47.0's files under it). Left out of the commit: his workbooks in progress (the three new actions workbooks,
`talents_ancestries`, `talents_callings`, `talents_skills`), the Conditions sheet, the deletion of
the three old actions workbooks, the handbook and his deletion of the older editions, and the
built files his own content runs left (the web app, the viewer, `trees.json`, `roster.json`,
`actions.json`, `conditions.json`, the pack sources but the Grammar journal, the system's content
files, the plates, the build reports, `automation-cells-report.md` and `build/report-seen.json`).
Not pushed until he says.

Cleared 2026-12-04 (Gain Control from its cell, system 0.46.0; rulings 503 to 515 in the 0.46.0
changelog entry; planned in `dazzling-floating-simon.md`, Mike's decisions by question: an
adversary's number its Melee number and the bound attack's when blank, the `REMOVE` lines gone,
the Off-Guard a button like every row, Close kept as `[RESOLVE close]`): his draft of Gain
Control's cell, which did not read because `APPLY` refused Bound, Controlling and Controlled,
now three names `APPLY` takes on a Maneuver's own row, each setting the whole Bind, both sides,
through the code Gain Control has always used, written from the user's side, by its result and
with no window; a row named Gain Control run by the system's code whatever its cell said, now
run by its own cell once that cell declares its check and carries a line that sets the Bind,
with no `RESOLVE` block; the check read against whatever was targeted, now against the Bind
partner, with or without a token; the Zone of a Control picked by whoever pressed, now by
whoever gains it (the user at once, the other fighter from a button, a player's character from
the player's own screen); an adversary's attempt that only the built-in could make, now the
general road, the player rolling Guard against the adversary's Melee number or the bound
attack's Threshold; adversary against adversary, by hand, now rolled by the GM; Parry's free
attempt and the sheet's Bind-line button, now using the row. No kind, tag or hook point is new.
Checked by 353 self-test checks, `node --check` on every module, `build_all.mjs --check`
(handbook drift alone), the style check (the em-dash in Dwarf Lore B13 and its copies in his own
built files), scratch builds of the committed data (the Grammar journal alone moves), of a row
with the cell, of two lines for one result (the build stops) and of his own draft (the system's
code keeps the row), a second reader on the design before the plan was shown (fourteen
findings), live in the test world with a GM tab and a player tab (no fault found by the drive),
an independent review of the finished change by two readers (on the grammar and build side three
findings that mattered: a check alone took the row over, which would have broken his own built
row at its next sync; two lines for one result stopped the build even when each waited on a
different rank; a lost comma was offered a line that is refused; and `APPLY: bind neutral` was
stored as a named Effect in silence; on the runtime side no high finding, one medium, a card's
partner not held to the Bind, and ten low; all mended but what is stated) and a second live pass
for the mends (the 0.46.0 changelog entry lists what, and what was not driven). **Ruling 508 as
built is narrower than the plan he approved**; shown both rules, he chose it ("ok, keep it
narrow"). Not built, and said so: `REMOVE`
of a Bind Condition, a row that ends or forms a Bind, a Bind line with no result, Close in the
grammar, the handbook sync (deferred by Mike until the module is finalized). The release carries
the code and the records: the cell is already in his workbook as saved and is his to build and
sync, and his workbooks in progress, the Conditions sheet and the handbook among them, were not
converted, built, staged or written. `data/SYNC.json` is untouched. Committed on 2026-12-04 at
his word, in one commit with 0.47.0 (tagged `v0.47.0` alone). Not pushed until he says.

Cleared 2026-12-03 (what a Condition forbids, system 0.45.0; rulings 488 to 502 in the 0.45.0
changelog entry; planned in `dazzling-floating-simon.md`, Mike's decisions by question: refuse moves
and say the rest, Grabbed no movement at all, a Restrained creature a basic Defense only, skip
unread lines and list them): his sheet's `[EFFECT CANNOT: move]` on Grabbed and `[EFFECT MUST:
escape]` on Restrained, neither of which read, now `CANNOT` with kinds of movement (`movement` for
all six) and the `must` kind, the thirty-second, with no hook; Prone and Supine stopping movement by
their names in the code, now by their rows once a built sheet says any such word, with the code's
rules standing until then; Grabbed and Restrained stopping nothing, now a forbidden drag refused
before any request goes to the GM, the ruler saying so before the drop, and a forbidden use said
once, where it is committed, and never refused; a Restrained creature offered its Reactions and
Postures, now a basic Defense only, with no Intercept and no Riposte; the walking rows' by-name
conditions on the Maneuvers tab, now a sixth reason, said first; the Conditions build stopping on
the first line it could not read, so that a sheet with one word not built yet built nothing, now
going on past it, the line stored as an error on its row, red in play and listed, while a release
still stops. Mended beside it, found by the first live drive: the ruler painted a Grabbed creature's
old trail as Crawls. Checked by 343 self-test checks, `node --check` on every module, `build_all.mjs
--check` (handbook drift alone), the style check (the em-dash in Dwarf Lore B13 and its copies in
his own built files), scratch builds of the committed data (the Grammar journal alone moves; the
committed Conditions sheet byte for byte, strict and lenient) and of his sheet as saved (strict
stops on 15 lines; lenient builds 28 Conditions with the four rows reading), a second reader on the
design before the plan was shown (thirteen corrections), an independent review of the finished
change by two readers (no high finding; one medium and three low on the runtime side, six medium and
seven low on the grammar and build side, all mended but two stated: a message offered a line that
meant the opposite of what was typed or did not read where it was typed, `MUST: pass` read, and a
Prepared Maneuver that waited on a request was said twice) and live in the test world with a GM tab
and a player tab, before the review and again for its mends (the 0.45.0 changelog entry lists what,
and what was not driven). Not built, and said so: the other words in his sheet, `CANNOT` for
Reactions alone, the handbook sync (deferred by Mike until the module is finalized). The release
carries the code and the records: he typed the cells himself while it was being built, and his
workbooks in progress, the Conditions sheet and the handbook among them, were not converted, built,
staged or written. `data/SYNC.json` is untouched. Committed on 2026-12-03 at his word and tagged
`v0.45.0`. Left out of the commit: his workbooks in progress (the three new actions workbooks,
`talents_ancestries`, `talents_callings`, `talents_skills`), the Conditions sheet, the deletion of
the three old actions workbooks, the handbook and his deletion of the older editions, and the
built files his own content runs left (the web app, the viewer, `trees.json`, `roster.json`,
`actions.json`, the pack sources but the Grammar journal, the system's content files, the plates,
the build reports, `automation-cells-report.md`, `build/report-seen.json` and
`build/conditions.staged.json`). Not pushed until he says.

Cleared 2026-12-03 (how often a Maneuver may be used, system 0.44.0; rulings 470 to 487 in the
0.44.0 changelog entry; planned in `dazzling-floating-simon.md`, Mike's decisions by question: a
round counted from the use, Move Together and Pay It Forward said and gone on with, every window
and day, one commit with 0.43.0): a row's Frequency, printed and counted by nothing, now the
block `[LIMIT 1 round]` on the Maneuver's own row (the `limit` kind, the thirty-first, with no
hook), counted where a use becomes final and never refused: a used-up row leaves the Maneuvers
tab, and a use past its limit goes ahead with a notice and one "Past its limit" card;
`[LIMIT: round]` refused as an unknown block, now told what to write, on a Maneuver's row and
off it; the windows `opportunity`, `round` (a round from the use, by the clock every duration
uses), `encounter` and `day`, and `per target`; Move Together and Pay It Forward, which refused
a second use, now counted like every row and saying it; the `LIMIT:` on a `PERMIT` or
`SUBORDINATE` line, now read as the row's limit; Pass counted from all three of its doors.
Checked by 326 self-test checks, `node --check` on every module, `build_all.mjs --check`
(handbook drift alone), the style check (the em-dash in Dwarf Lore B13 and its copies in his own
built files), a scratch build of the committed data (the Grammar journal alone moves), the cells
built in a scratch workbook, a second reader on the design before the plan was shown (about
twenty corrections), live in the test world with a GM tab and a player tab (no fault found in
the release's own code; one of Foundry's, stated), an independent review of the finished change
by two readers (no high finding; three medium and fifteen low, all mended but the few stated: a
slip told to write a limit nobody typed, a lost colon offered where it does not read, and a
second Move Together in one Opportunity replacing the first in silence) and a second live pass
for the mends (the 0.44.0 changelog entry lists what, and what was not driven). Not built, and said so: a limit on the other Maneuvers the system runs, on
a Talent's own row, a use given back, the handbook sync (deferred by Mike until the module is
finalized). The release carries the code and the records: the twelve cells are his to type, and
his workbooks in progress, the Conditions sheet and the handbook among them, were not
converted, built, staged or written. `data/SYNC.json` is untouched. Committed on 2026-12-03 at
his word, in one commit with 0.43.0 (`56ca43c`), and tagged `v0.44.0` alone (no `v0.43.0` tag:
the release workflow would package 0.44.0's files under it). Left out of the commit: his
workbooks in progress (the three new actions workbooks, `talents_ancestries`,
`talents_callings`, `talents_skills`), the Conditions sheet, the deletion of the three old
actions workbooks, the handbook and his deletion of the older editions, and the built files his
own content run of 2026-12-02 left (the web app, the viewer, `trees.json`, `roster.json`,
`actions.json`, the pack sources but the Grammar journal, the system's content files, the
plates, the build reports, `build/report-seen.json` and `build/conditions.staged.json`). Not
pushed until he says.

Cleared 2026-12-03 (selected movement, system 0.43.0; rulings 453 to 469 in the 0.43.0 changelog
entry; planned in `dazzling-floating-simon.md`, Mike's decisions by question: a Supine drag
refused, selecting from the row and the Token HUD, Rush's Off-Guard as an Automation row, the
Running Long Jump a run-up plus the Leap, the three-action Leap Prepared, a Leap in plain feet): a
drag read by its length and shape alone, a long straight one a Rush by itself, now a Crawl, a
Step or a Move unless Rush, Leap or Squeeze was selected first, from the row or from three
buttons on the Token HUD, for the next drag in that Opportunity; Leap and Squeeze charged as the
Move the drag measured, now at their own cost, a Leap in plain feet and the Running Long Jump
Prepared when selected and jumped by the drag at the next Opportunity; Prone and Supine unread
for movement, now a Crawl and a refusal; Rush's Off-Guard a sentence on the card, now the Rush
row's own line, since a drag is the use of the row it is read as; the Intercept for a Move and
a Rush, now for a Leap and a Squeeze too; the build's warning on a movement row's line, now
only for one that waits on a result or names a target. Mended beside it: an Effect put on in
the first moment of an Opportunity ended at once by that Opportunity's late sweep (reproduced
live, now stamped); the Rush printed as ❸ and five Speeds in four places; the ruler not showing
the cap on a drag the GM had allowed; and, older and found by the review, a lone fighter's next
Opportunity never beginning when a player stepped it with a GM connected. Checked by 313
self-test checks, `node --check` on every module, `build_all.mjs --check` (handbook drift
alone), the style check (the em-dash in Dwarf Lore B13 and its copies in his own built files),
a scratch build of the committed data (the Grammar journal alone moves), a second reader on the
design before the plan was shown (ten corrections), an independent review of the finished
change by two readers (no high finding; six medium and twenty-one low, all mended but five
stated) and live in the test world with a GM tab and a player tab, before the review and again
for its mends (the 0.43.0 changelog entry lists what, and what was not driven). Not built, and
said so: Squeeze's own limits, a check on a Leap, the run-up told from the jump, the handbook
sync (deferred by Mike until the module is finalized). The release carries the code and the
records: the Rush cell is his to type, and his workbooks in progress, the Conditions sheet and
the handbook among them, were not converted, built, staged or written. `data/SYNC.json` is
untouched. Committed on 2026-12-03 at his word, in one commit with 0.44.0 (`56ca43c`, tagged
`v0.44.0` alone). Not pushed until he says.

Cleared 2026-12-03 (elevation in the distance measure, and Reload on the Maneuvers tab, system
0.42.0; rulings 441 to 452 in the
0.42.0 changelog entry; planned in `dazzling-floating-simon.md`, Mike's decisions by question:
between the bodies, twice its width): the gap between two creatures measured on the flat with
elevation read nowhere (a foe 30 ft overhead adjacent when its token sat beside yours), now
three-dimensional, the vertical part from the lower body's head to the higher one's feet and
joined to the flat part as one straight line; a space with no height, now twice as tall as it is
wide, read from the Size each time a gap is measured, a token's Z size standing in when it is
set; the Intercept blind to a descent, now reading the path's climb; a Close blind to a Step
upward, now nearer between the middles of the two bodies; three readers in the movement code
building flat positions of their own, now through `bodyOf`; and, in the same release at his
word ("can we code this in?", "One commit for both"), Reload listed on the Maneuvers tab with
an empty quiver and whatever it cost, now left out when no ammunition is carried for the
unloaded weapon in hand and, in an encounter, when that weapon's own Reload costs more than the
actions left, with Reload itself untouched. The Reload half had an independent review of its own (no high and no medium finding; six low:
four mended, the rest stated) and its own live drive as the GM. Mended beside it, older than the
release and found by the live drive: the Maneuvers tab left a step behind by any animated move
(since 0.28.0), now looking again when the token has arrived. Checked by 307 self-test checks,
`node --check` on every module, `build_all.mjs --check` (handbook drift alone), the style check
(the em-dash in Dwarf Lore B13 and its copies in his own built files), a scratch build of the
committed data (the Grammar journal alone moves), a second reader on the design before the plan
was shown (ten corrections, one of which moved the height off the token), an independent review
of the finished change (no high and no medium finding; nine low: seven mended, one closed by
looking, the rest stated) and live in the test world with a GM tab and a player tab, before the
review and again for its mends (the 0.42.0 changelog entry lists what, and what was not
driven). Not built, and said so: falling, flying, climbing, high ground, cover and sight by
elevation, rings by elevation, the handbook sync (deferred by Mike until the module is
finalized). No cell waits for him: the release changes no word. His workbooks in progress, the
Conditions sheet and the handbook among them, were not converted, built, staged or written.
`data/SYNC.json` is untouched. Committed on 2026-12-03 at his word, both halves together, and
tagged `v0.42.0`. Left out of the commit: his workbooks in progress (the three new actions
workbooks, `talents_ancestries`, `talents_callings`, `talents_skills`), the Conditions sheet,
the deletion of the three old actions workbooks, the handbook and his deletion of the older
editions, and the built files his own content run of 2026-12-02 left (the web app, the viewer,
`trees.json`, `roster.json`, `actions.json`, the pack sources but the Grammar journal, the
system's content files, the plates, the build reports, `build/report-seen.json` and
`build/conditions.staged.json`). Not pushed until he says.

Cleared 2026-12-03 (the Activity words, system 0.41.0; rulings 429 to 440 in the 0.41.0 changelog
entry; planned in `dazzling-floating-simon.md`, Mike's decisions by question: ask at the roll,
Scout's +1 as his own line mended, and Investigate reading like the others): `[EFFECT INIT:
OPTION endure]` asked for a number, with no way to say an Activity lets a member roll another
Constellation for Initiative, now the block `[INIT OPTION Endure]` (the `initiative` kind, the
thirtieth, with no hook); an Activity's Travel Speed, check and Initiative read from three
columns his new tab does not have, now also its Automation cell, `[TRAVEL SPEED half]` (the
`travel` kind, the twenty-ninth) and `[CHECK Endure]`, with one reading of an Activity
(`activityPlanOf`) that falls back to the stored fields; the Initiative Constellation fixed by
the Activity (Hustle always rolled Endure), now an offer chosen at the roll in a short window,
the higher total first, the tracker's die taking the higher; Scout's +1 by the row's name, now
the row's own line, `[EFFECT INIT: 1 situation; FOR: allies]`, with the name standing for a row
that has none; a sheet copy of an Activity, which would have given every ally its line on every
Initiative, now adding nothing. Mended beside it, older than the release and found by the
review: a lowered visor missing from an Initiative rolled with Endure, Evade or Guard. Checked
by 299 self-test checks, `node --check` on every module, `build_all.mjs --check` (handbook drift
alone), the style check (one failure, the em-dash in Dwarf Lore B13), the builds proven in
scratch copies (the committed data: the Grammar journal alone moves; the committed Activities
sheet with its three columns taken out and cells that say what they said: the eight documents
unchanged; his own tab: five red cells as saved, none with the cells above), an independent
review by two readers (no high-severity finding; one medium and seven low on the runtime side,
eleven low on the grammar and build side, all about what a slip is told; all mended but the
few stated) and live in the test world with a GM tab and a player tab, before the review and
again for its mends (the 0.41.0 changelog entry lists what). Found against the plan and told to
him: Look Harmless's road Roll button. Not built, and said so: `RESOLVE` for the Activities,
Look Harmless's results, Hustle's hours, the handbook sync (deferred by Mike until the module
is finalized). The release carries the code and the records: the eight cells are his to type,
and his workbooks in progress, the Conditions sheet and the handbook among them, were not
converted, built, staged or written. `data/SYNC.json` is untouched. Committed on 2026-12-03 at
his word and tagged `v0.41.0`. Left out of the commit: his workbooks in progress (the three new
actions workbooks, `talents_ancestries`, `talents_callings`, `talents_skills`), the Conditions
sheet, the deletion of the three old actions workbooks, the handbook and his deletion of the
older editions, and the built files his own content run of 2026-12-02 left (the web app, the
viewer, `trees.json`, `roster.json`, `actions.json`, the pack sources but the Grammar journal,
the system's content files, the plates, the build reports, `build/report-seen.json` and
`build/conditions.staged.json`). Not pushed until he says.

Cleared 2026-12-02 (`exposed` and `critically hit` after `VISIBLE`, and Critically Hit as a
Condition, system 0.40.1; rulings 420 to 428 in the 0.40.1 changelog entry; planned in
`dazzling-floating-simon.md`, Mike's words: "Exposed *is* a condition", "change 'critical hit' to
'critically hit'; I have just made a condition called "critically hit"", and Takes Zone): Mike's
`[VISIBLE bind or exposed]` on Recenter refused because no word read an Exposed Zone, now read,
with a Zone after the word or none; Recenter's other reason to be listed, a Critical Hit effect,
now the word `critically hit`; a Critical Hit effect that was a mark on the Zone and nothing on
the token, now a Condition, four statuses that mirror the Zones as Exposed's do, put on by a
Critical Hit's damage, taken off by a Recenter, moved by the sheet's burst, the token's palette
and the Effects tab's switch, shown wherever a Condition shows; his Critically Hit row, which
would have stopped the Conditions build, now the one row for the four; `critically hit` after
`APPLY` or inside `EFFECT(...)` quietly making a named Effect nobody could have, now refused and
told what reads it; the applied card printing a Torso effect that had been prevented, now
printing nothing. Also in the commit: the converter's ring suggestion taken out, at his word
("No need for you to look for places where an effect CAN be automated"), and the `[MANEUVER ...]`
message that named a workbook which no longer exists. Checked by 290 self-test checks, `node
--check` on every module, `build_all.mjs --check` (handbook drift alone), the style check (one
failure, the em-dash in Dwarf Lore B13), the builds proven in scratch copies of the committed
data (the Grammar journal and the index alone move; the committed Conditions sheet one warning
and unmoved; with his row no warning and 27 records), an independent review by two readers (no
high-severity finding; two medium on the grammar and build side, `IMMUNE` misdescribed and an
error the report dropped; the Effects tab's switch, a second Torso Critical Hit and a strayed
status on the system side; the words read by letters and not by words; all mended, four stated)
and live in the test world with a GM tab and a player tab, before the review and again for its
mends (the 0.40.1 changelog entry lists what, and what was not driven). Found at the review and
restored: section 5's block of Maneuver cells, missing from the working copy of the grammar
document. Not built, and said so: the two words after `EFFECT(...)`, a Maneuver that applies
Critically Hit, the rest of the Conditions sheet's new words, the handbook sync (deferred by Mike
until the module is finalized). The release carries the code and the records: Recenter's cell is
his to type, and his workbooks in progress, the Conditions sheet and the handbook among them,
were not converted, built, staged or written. `data/SYNC.json` is untouched. Committed on
2026-12-02 at his word and tagged `v0.40.1`. Left out of the commit: his workbooks in progress
(the three new actions workbooks, `talents_ancestries`, `talents_callings`, `talents_skills`), the
Conditions sheet, the deletion of the three old actions workbooks, the handbook and his deletion
of the older editions, and the built files his own content runs of that evening left (the web
app, the viewer, `trees.json`, `roster.json`, `actions.json`, the plates, the build report and
`build/report-seen.json`). Not pushed until he says.

Cleared 2026-12-02 (no `_Tree Index`, the `RESOLVE` word, and `VISIBLE` in place of the old
keyword, system 0.40.0; rulings 403 to 419 in the 0.40.0 changelog entry; planned in
`dazzling-floating-simon.md`, Mike's decisions by question): a row the system's own code runs known
by its NAME alone, so a renamed Strike or Parry quietly became a plain row, now declared in its
cell with `[RESOLVE <word>]` (the `resolve` kind, the twenty-eighth, with no hook), the block
winning over the name and the name standing where there is no block; six tables keyed by a name,
now one, `RESOLVERS`, keyed by the word and read through `nativeOf` and `findNative`; the keyword
of the Maneuvers tab's block, now `VISIBLE`, with the old keyword gone from the code altogether; a
`_Tree Index` tab in every workbook, kept by hand and by a tool, now read by nothing, a tab being
what its header says; a Constellation's Category, Key Attribute and Parent in the index, now the
workbook's name, the Root row's Attribute and a Parent column; the roster's 40 old Maneuver rows,
deleted, with the three things they quietly did kept by fixed lists; the `Action Type` column
never read, mended; the three new actions workbooks passed by the converter and the red-cell tool,
now read; the four older talent workbooks, written once with their originals backed up. Mended
beside it, found by the review of the system code: a Root that declared another Posture carried two
on one Talent; an adversary's Maneuver could perform Reload as part of itself; "did you mean"
offered a word of the wrong row; a second block, and `posture` on a Talent of no Defense, said
nothing. Checked by 289 self-test checks, `node --check` on every module, `build_all.mjs --check`
(handbook drift alone), the style check (one failure, the em-dash in Dwarf Lore B13), the smoke
test on the rebuilt app, the converter proven in a scratch folder on the committed data and on a
copy of his data as saved, the one-time write compared cell by cell with its backups (1,157 cells
unchanged, 92 written, none over a filled cell), two independent reviews (the system code; and
the pipeline, which found nothing severe, one medium finding, a Constellation's tab with a damaged
header dropped behind one warning where the index used to stop the build, and eight small ones,
all mended and driven in scratch copies, twelve cases, with both converter proofs run again and
every output byte for byte the same), and live in the test world with a GM tab and a player tab, before the reviews and
again for their mends (the 0.40.0 changelog entry lists what, and what was not driven). Not built,
and said so: RESOLVE on an Activity or an Endeavor, a word for an Exposed Zone, Cover the Angle,
a Cast chooser, the handbook sync, the Conditions sheet's new words, the end of the name fallback.
The release carries the code, the four migrated workbooks and the records: the cells of his
Maneuver rows are his to type, and his workbooks in progress, the Conditions sheet and the
handbook among them, were not converted, built, staged or written. `data/SYNC.json` is untouched.
Committed on 2026-12-02 at his word and tagged `v0.40.0`, his workbooks in progress (the three new
actions workbooks, `talents_ancestries`, `talents_callings`, `talents_skills`), the Conditions
sheet, the deletion of the three old actions workbooks, the handbook and the v4.24 draft left out;
not pushed until he says.

Cleared 2026-11-19 (durations in rounds, system 0.39.0; rulings 393 to 402 in the 0.39.0
changelog entry; planned in `dazzling-floating-simon.md` after a survey of the sheets, Mike's
decisions by question: the duration on the line, rounds counted from when applied, `UNTIL: each
round -1` and `UNTIL: 2 rounds`, both built now, every change shown in chat with the timed ones
in this release): Frightened's "Reduce by 1 at the end of each round", lowered by hand, now
`UNTIL: each round -1` on its row's line, the value dropping for each round that passes since
the Condition went on, on a clock kept on the Condition's own effect; no way to say an Effect
or a result lasts some rounds, now `UNTIL: 2 rounds` after APPLY and GIVE and as an ALTER's
duration, a window that is never written while it runs; a round's end offered as an ending,
withdrawn at his word and refused by name; every sweep of the clock silent ("a window closing
is not an event"), now one "As time passes" card for each creature and audience, sent to
whoever saw the thing go on. Checked by 282 self-test checks, `node --check` on every module,
`build_all.mjs --check`, the style check (one failure, the em-dash in Dwarf Lore B13), the
smoke test, the Conditions build on the sheet as saved, a second reader on the design before
the plan was shown, an independent review by two readers (no wrong count and no wrong stored
rule; the medium findings were a Condition's clock stamped at a late press and not at the
use, a clock that caught up every missed round after being switched off and on or after
leaving the tracker, and messages on a Condition's row that named shapes the row does not
read; all mended but two stated) and live in the test world with a GM tab and a player tab,
before the review and again for its mends (the 0.39.0 changelog entry lists what, and what was
not driven). One thing Mike was told wrongly and then corrected: that 11 rows could use a
round's ending at once; on the day only Frightened does. Not built, and said so: Slowed's and
Stunned's drops, hand toggles and a death in chat, the survey's other endings, APPLY from a
Talent's row. The release carries the code alone: Frightened's cell is his to paste. His four
workbooks in progress were not converted, built, staged or written. No handbook moved and
`data/SYNC.json` is untouched. Committed on 2026-11-20 at his word and tagged `v0.39.0`, his
edits to the four workbooks and the v4.24 draft left out; not pushed until he says.

Cleared 2026-11-19 (a Condition takes a Defense away, system 0.38.0; rulings 385 to 392 in the
0.38.0 changelog entry; planned in `dazzling-floating-simon.md`, Mike's decisions by question:
the word is CANNOT, Grabbed keeps taking Evade away by its row, the Combat window disables a
Defense that cannot be used): "Evade is unavailable while Grabbed or Restrained", written in the
system's code, now `[EFFECT CANNOT: evade]` on Grabbed's row (the `cannot` kind, the
twenty-seventh, with no hook point), read by one reader for all four Defenses, with the code's
rule kept as a guard for a Condition no row describes; an unusable Defense only marked in the
Combat window and silently answered with the other, now disabled there for a player, for the
GM's row for an adversary and for an absent player, refused by the coordinator by name, with no
Reaction or Posture offered on it, and struck through on both sheets; an answer judged again
at every read, now judged once at the reveal and standing from then on. Mended beside it, older
than the release, four found by the second reader of the design and two by the review: the
attack card never printed why a Defense was switched; a Reaction on a Defense that moved was
still revealed, charged and its Zone Exposed; a reroll could be read against Awareness; the
warned option printed the other Defense's number; a Head Wound between the reveal and the die
took a Reaction's +2 off while it was still charged; a request card's disabled button outlived
its Condition. Checked by 271 self-test checks, `node --check` on every module,
`build_all.mjs --check`, the style check (one failure, the em-dash in Dwarf Lore B13), the
smoke test, the Conditions build on the sheet as saved (Heedless's line, which he pasted, is
live with it), a second reader on the design before the plan was shown, an independent review
of the finished change by two readers (no wrong stored rule and no fault in how the flow
refuses a Defense; fifteen findings, one about the release as it stands and the rest low, all
mended but four stated) and live in the test world with a GM tab and a player tab, before the
review and again for its mends (the 0.38.0 changelog entry lists what, and what was not
driven). Mike pasted Grabbed's line at 20:11 the same day and it is built into the release; a
sheet without it loses the rule, and the build warns. Not built, and said so: `CANNOT` for anything but a Defense; on a Talent, a
Maneuver or a custom effect. His four workbooks in progress were not converted, built, staged
or written. No handbook moved and `data/SYNC.json` is untouched. Committed on 2026-11-19 at
his word ("After I paste", once the line was in the sheet) and tagged `v0.38.0`, his edits to
the four workbooks and the v4.24 draft left out; not pushed until he says.

Cleared 2026-11-19 (a Condition raises a cost, system 0.37.0; rulings 375 to 384 in the 0.37.0
changelog entry; planned in `dazzling-floating-simon.md`, Mike's decisions by question: Prepared
at three by the book, a free Maneuver costs ❶, Recenter costs ❷, a Condition's row only):
Heedless's "Maneuvers with Concentrate take 1 extra action", prose nothing read, now
`[EFFECT COST: 1; IF: TRAIT(Concentrate)]` on its row (the `cost` kind, the twenty-sixth, with
no hook point): a Maneuver paid from its own row costs one more, a cost raised to three is
Prepared, Recenter costs ❷ from every door, the picker shows each version with its price, and
the card and the sheets say why; a Maneuver's results by cost, which a raise would have
misread, now reading the version used (`listed` beside `n`); `COST(<n>)` described as the
actions paid, now as the version; "is this row's cost raised" answered in three places, now one
module for the charge, the sheets and the build. Mended beside it, older than the release and
found by the review: three warnings of the build that the report never showed. Checked by 265
self-test checks, `node --check` on every module, `build_all.mjs --check`, the style check (one
failure, the em-dash in Dwarf Lore B13), the smoke test on the rebuilt app, the Conditions build
on the sheet as saved, an independent review by two readers (no wrong payment and no raised price
reaching an `IF: COST` line; fourteen findings, all low, all mended but three stated: the kind's
file imported the engine and so could not be imported first; a GM's adversary never said why; the
"+1" promised a cost the tracking setting had switched off) and live in the test world with a GM
tab and a player tab, before the review and again for its mends (the 0.37.0 changelog entry lists
what, and what was not driven). Not built, and said so: Strikes,
Casts, movement, Reactions and the other Maneuvers the system runs itself; `COST` on a Talent; a
cost made cheaper. The release carries the kind alone: Heedless's cell is his to paste. The
Conditions sheet was built as he saved it at 16:58 (Frightened one line, Grabbed reworded); his
four workbooks in progress were not converted, built, staged or written. No handbook moved and
`data/SYNC.json` is untouched. Committed on 2026-11-19 at his word as `b552497` and tagged
`v0.37.0`, his edits to the four workbooks and the v4.24 draft left out; not pushed until he
says.

Cleared 2026-11-19 (ten minutes' rest lowers Fatigued by 1, folded into system 0.36.0; rulings
372 to 374 in the 0.36.0 changelog entry; planned in `dazzling-floating-simon.md`, Mike's
decisions by question: a night's rest still ends it, fold it into 0.36.0): the Fatigued row's
new words, "Reduce by 1 after every ten minutes of uninterrupted rest", against a system that
ended Fatigued whole after ten minutes, now the rest lowering it by 1 for each press, from the
Overview's button and the Fatigued card's; an adversary's rest card shown to the whole table,
now the GM's alone. Checked by the self-test (259 checks), the gates, the Conditions build
(the app's two Wind sentences; `assets/conditions.json` did not move) and live as the GM and
as the player (the 0.36.0 changelog entry lists what). No handbook moved: the book says how
Fatigued ends in its Conditions table alone, which the sheet overrides.

Cleared 2026-11-19 (a bare `CHECK` is every roll, system 0.36.0; rulings 366 to 371 in the 0.36.0
changelog entry; planned in `dazzling-floating-simon.md`, Mike's decisions by question: every
roll and Threshold, once and the stronger, `SKILL` for the narrow meaning): Frightened's three
lines, which Mike called redundant since Defense and Attack rolls are checks too, now sayable as
one, a bare `CHECK` reaching every roll and Threshold (the new scope `rolls`); the narrow
meaning a bare `CHECK` had, now the tag `SKILL` over the unchanged scope `checks`, so no stored
rule changed meaning; two lines of one Condition or Talent to different targets both counting
on a roll they both reached, now one carrier one circumstance, its strongest bonus and its
strongest penalty; a bonus to every check never reaching a Defense rolled as a check (an open
decision since 0.21.0), now reaching it once through the Defense's own number; the build's "a
row takes both" warnings, now one that says which lines meet and that the stronger counts.
Mended beside it, each found by the second reader of the design: a one-roll effect used up by
a Defense rolled as a check that never applied it; the Threshold tooltip's list; the weapon
row's number missing a Talent's standing attack line; an adversary's hints listing every line
of a row; a kept road roll forgetting whose each bonus was. Checked by 258 self-test checks,
`node --check` on every module, `build_all.mjs --check`, the style check (one failure, the
em-dash in Dwarf Lore B13), the smoke test on the rebuilt app (its pin on Fatigued's wording
taken out), the Conditions build on the sheet as Mike saved it that day (Deafened's line and
its Off-Guard, Bound's `[X]`, five reworded Effects, Frightened's three lines read again),
an independent review by two readers (seventeen findings, two of them medium: Sync content
parsed every cell again on the client, which under this release's grammar would have changed
Contract Literate's meaning on whichever copies a sync wrote; and a kept road roll lost its
sources on the way back out of the record; all mended but two stated) and live in the test
world with a GM tab and a player tab, before the review and again for its mends (the 0.36.0
changelog entry lists what, and what was not driven; 258 checks then, 259 with the rest
change). Not built, and said
so: an every-roll line with a roll-rank condition on a Defense; `SKILL` on a check rolled with
a Defense's Constellation; a `LIMIT` kept unused when its line is set aside. Two cells are his
to change before the next content build, and his four workbooks in progress were not converted,
built, staged or written. No handbook moved and
`data/SYNC.json` is untouched. Committed on 2026-11-19 at his word, with the rest change
folded in, and tagged `v0.36.0`, his edits to the four workbooks and the v4.24 draft left out;
not pushed until he says.

Cleared 2026-11-19 (`[X]` in a Condition's text, system 0.35.1; rulings 361 to 365 in the
0.35.1 changelog entry; planned in `dazzling-floating-simon.md`, Mike's decisions by question:
`[X]` and never a bare X, the tables print it as typed, "that creature" when nobody is named,
only `[X]` this release): the bare X in the four rows that are about one other creature, which
nothing filled in, now `[X]`, printed as the creature's name on the sheet's tooltip and the
token's hover card (the Bind partner for Bound, Controlled and Controlling; whoever applied it
for Wrong-Footed; "that creature" for one toggled by hand) and as typed in every reference
table. Found by the live drive and mended: the fallback read "the creature that put it on", an
older string of the sheet's, where Mike chose "that creature". Checked by 249 self-test checks,
`node --check`, `build_all.mjs --check`, the style check (one failure, the em-dash in Dwarf
Lore B13), the smoke test, the Conditions build on the sheet as saved (three warnings, the rows
still in the old form) and live in the test world with a GM tab and a player tab, the four new
texts given to the registry in memory (the 0.35.1 changelog entry lists what). No independent
review: a small change with two readers of one pure function. The release carries the code
alone: the four cells are his to paste, and his workbooks were not written. No handbook moved
and `data/SYNC.json` is untouched. Committed on 2026-11-19 at his word and tagged `v0.35.1`,
his edits to the four workbooks and the v4.24 draft left out; not pushed until he says.

Cleared 2026-11-19 (immunity to a trait, and the Conditions sheet's two texts, system 0.35.0;
rulings 350 to 360 in the 0.35.0 changelog entry; planned in `dazzling-floating-simon.md`,
Mike's decisions by question: `[EFFECT IMMUNE: TRAIT(Visual)]` with a Condition staying a bare
word, Maneuvers and attacks, say it and go on, the attacker's side stands as rolled, the flavor
in the journal and on the sheet, a Condition's row only): the Conditions sheet's one text,
which his renamed columns would have turned into flavor shipped as rules, now two, Effect (the
rules, required) and Description (a line of flavor), with the flavor in italics on the journal's
Conditions page and in the sheet's tooltip; "You are immune to Visual effects" as prose in the
Blinded row, now `[EFFECT IMMUNE: TRAIT(Visual)]`, the `prevent` kind's third form, read on a
Condition's row alone and asked through the existing `prevent` hook point as a calculation; a
Visual Maneuver used on a Blinded creature rolled and applied as on anyone, now rolled and paid
for with the window and the card saying the creature is immune and nothing landing on it; a
Visual attack on a Blinded defender, now resolved as rolled with the note, no damage buttons and
no Expose of the defender, the attacker's side standing; the row "Blind", now "Blinded". Found
by the live drive and mended: a Maneuver with a typed Threshold named no creature on its card
(`usedOn`), and a Critical Hit on an immune defender still offered to Expose its Zone.
Checked by 248 self-test checks, `node --check` on every module, `build_all.mjs --check`, the
style check (one failure, the em-dash in Dwarf Lore B13), the smoke test on the rebuilt app,
the Conditions build run for real on the saved sheet before the review and after its mends
(25 of 26 Effects are the old Description's text, Blinded's is his rewording; the roster block
and the web app move in Blinded's row only), an independent review by two readers (fifteen
findings, two of them medium: the "delete the immune card" way round an immunity that the plan
described does not work, and two `TRAIT(...)` on one line were told to write what they had
written; all mended but three stated) and live in the test world with a GM tab and a player
tab, before the review and again for its mends (the 0.35.0 changelog entry lists what, and what
was not driven: a table with no GM, an adversary's subordinate, a spell with the trait). Not built, and said so: the line on a Talent, a Maneuver or a custom effect, and
anything after it. His four workbooks were not converted, built, staged or written; the
Conditions sheet was built as he saved it. No handbook moved and `data/SYNC.json` is untouched.
Committed on 2026-11-19 at his word and tagged `v0.35.0`, his edits to the four workbooks and
the v4.24 draft left out; not pushed until he says.

Cleared 2026-11-19 (a Maneuver's check is declared, system 0.34.0; rulings 337 to 349 in the
0.34.0 changelog entry; planned in `dazzling-floating-simon.md`, Mike's decisions by question:
the word is CHECK, `or` is whoever it affects, buttons on a chat card, players always roll
against adversaries, a typed number for each Skill): the check a Maneuver rolls, guessed by the
build from the row's Constellation column and its Effect's prose, now declared on the row as
`[CHECK <Constellation> or <Constellation> vs <Defense> or <Defense>]` (the `check` kind, the
twenty-fifth, with no hook), with the guess kept for a row that has no block; "vs. Evade or
Guard" read as Evade alone, now the target's pick by buttons on a request card; a row naming two
Constellations rolling nothing, now the user's pick in a short window; a fixed Threshold, now
`vs 15`; "vs Evade" against a target that cannot use Evade read against Awareness in silence,
the last place the system chose a Defense, now read against Evade and said; an adversary's
Maneuver that could only be shown, now used from its sheet, rolled by the player against the
adversary's typed number when it is used on a character, and by the GM otherwise; an
adversary's row applying nothing by degree, now applying from its result card. Also recorded:
ruling 277 is Mike's ("Keep as is": Close is the Controller's Step alone). Checked by 245
self-test checks, `node --check` on every module, `build_all.mjs --check`, the style check (one
failure, the em-dash in Dwarf Lore B13), the smoke test, `build_foundry.mjs --no-compile` (the
Grammar journal alone moves; the 120 action documents byte for byte as they were), an
independent review by two readers (nineteen findings, one high: a request's author was never
checked, so a player could have the GM's client post an adversary's result; all mended but
three stated) and live in the test world with a GM tab and a player tab, before the review and
again for its mends (the 0.34.0 changelog entry lists what, and what was not driven). Not
built, and next by his word: Gain Control in the grammar, with one word for Bind results; then
the words for what a Condition forbids and how it fades. The release carries the kind alone:
the 32 cells are his to paste, and his four workbooks were not converted, built, staged or
written. No handbook moved and `data/SYNC.json` is untouched. Committed on 2026-11-19 at his
word and tagged `v0.34.0`, his edits to the four workbooks and the v4.24 draft left out; not
pushed until he says.

Cleared 2026-11-18 (the Conditions workbook, system 0.33.0; rulings 322 to 336 in the 0.33.0
changelog entry; planned in `dazzling-floating-simon.md`, Mike's decisions by question: the
workbook is the only authority, adversaries too, Conditions only for now, a new row makes a new
Condition, Drop Flat's +4 alone, commit 0.32.1 first): the Conditions as a fixed table in code
with their effects written by hand in four files, now `data/conditions.xlsx`, a live registry
over the built-ins, and a carrier for each Condition a creature has, read by the `bonus` kind's
existing hook; a Condition's text kept twice and disagreeing, now the row's Description
everywhere; Prone changing no number, Grabbed, Restrained, Blind and Unconscious not making a
creature Off-Guard, now each counting as what its row includes; Supine as a label, now a
Condition a row made; Wrong-Footed doing nothing, now Off-Guard against the creature that
applied it; an adversary's numbers untouched by any Condition, now moved, with the typed number
kept in the field and the one in effect beside it; a new Condition as a code change, now a row;
Drop Flat's Prone at the reveal, now after the pairing resolves; a reroll reading a hidden
Threshold as the creature stood at the reroll and with no Threat, now meeting the number the
first die met. Mended on the way, older than the release and found by the live drive: a
rerolled Strike listed its bonus against that defender twice and left it out of the total
(since 0.31.0). Checked by 235 self-test checks, `node --check` on 178 modules, `build_all.mjs
--check`, the style check (one failure, the em-dash in Dwarf Lore B13), the smoke test on the
rebuilt app, the Conditions build run for real with no other workbook opened, the full
pipeline's path through the Conditions step run in a scratch copy of the generated files, an
independent review of the finished change (no crash and no double count; twelve findings of
medium to low severity, all mended but the few stated under Known outstanding work), and live in
the test world with a GM tab and a player tab after a restart of Foundry, before the review and
again for its mends (the 0.33.0 changelog entry lists what, number for number, and what was not
driven). Not built, and said so: the words for
what a Condition forbids and how it fades, and the named Effects sheet (0.34.0). His four
workbooks were not converted, built, staged or written. No handbook moved and `data/SYNC.json`
is untouched. Committed on 2026-11-18 at his word and tagged `v0.33.0`, his edits to the four
workbooks and the v4.24 draft left out; not pushed until he says.

Cleared 2026-11-18 (Stand's two lines and Supine as a named Effect, system 0.32.1; no ruling):
"had no supine to take off" said on every Stand beside "is no longer Prone", now left out
whenever another line of the card did something; `supine` after APPLY and REMOVE in whatever
casing was typed, now the named Effect "Supine"; the bare word `supine` in REQUIRES always "no",
now true while the creature has that Effect, so Stand is listed for a creature Drop Supine laid
on its back. Checked by 227 self-test checks, `node --check`, `build_all.mjs --check` and live
in the test world as the GM (the 0.32.1 changelog entry: the five card cases and the Maneuvers
tab standing, Prone and Supine). The test world keeps a world Maneuver Drop Supine (flagged
`testFixture: "0.32.1"`) beside 0.32.0's fixtures, its Stand and Drop Prone carry the three
cells, its content is level with these sources (433 messages), and Foundry was restarted for
the 0.32.1 manifest and left running with the GM joined. His four workbooks were not converted,
built, staged or written; the three cells are his to paste. Committed on 2026-11-18 at his word
(his answer when the Conditions workbook was planned: "Yes, commit 0.32.1 first") and tagged
`v0.32.1`; not pushed until he says.

Cleared 2026-11-17 (a Maneuver puts Effects on, and takes them off, system 0.32.0; rulings 311 to
321 in the 0.32.0 changelog entry; planned with 0.31.0 in `dazzling-floating-simon.md`, Mike's
decisions by question: APPLY and REMOVE, at once on yourself and a button for another creature;
then "Build 0.32.0"): Trip's Prone, Demoralize's Frightened and a Grapple's Grabbed, prose on the
card and put on by hand, now `[EFFECT APPLY: prone, target; IF: RESULT(success)]` on the
Maneuver's own row (the `apply` kind, the twenty-fourth, on the `applies` hook point, the
seventh) and a button on the check's card, written once by the creature's one writer with a
record card behind it; an overcommit's Off-Guard, by hand twice, now landing on the roller as
the card is posted and going as its window closes; Stand and Drop Prone, cards only, now taking
Prone off and putting it on; a named Effect, made by hand, now applied by a row and tagged on
the Effects tab with who, what and until when; a result that depends on the actions paid, now
`IF: COST(<n>)`; "Wrong-Footed to you", now `IFT: EFFECT(wrong-footed, mine)`; a window's edge,
now written out after APPLY while a GIVE window reads as it did. Found by the live drive and
mended: a Combat on screen that the creature was no part of counted a window. Mended beside it,
older than the release and found by the review: `setCondition` merged onto a switched-off
Condition and left it off; the give card of a private roll was hidden from its roller. Checked
by 227 self-test checks, `node --check` on 177 modules, `build_all.mjs --check`, the style check
(one failure, the em-dash in Dwarf Lore B13), `build_foundry.mjs --no-compile` (the Grammar
journal alone moves), an independent review of the finished change (no crash, no double
application, GIVE's windows unchanged; eleven smaller findings, all mended but two parts that are
stated: a `SUBORDINATE` row's own APPLY lines, and a line on a row with an attack of its own) and
live in the test world with a GM tab and a player tab, before the review and again for its mends
(the 0.32.0 changelog entry lists what, and what was not driven: a table with no GM, a Skip or
an Off on an owned copy's line, a REMOVE by degree). Not built, and said so: an Effect that
carries its own lines, the Wrong-Footed Condition's own effect, ends that are events, several
targets from one card. The release carries the kind alone: the cells for ten rows are Mike's to
paste, his four workbooks were not converted, built, staged or written, and one pack document
moved. No handbook moved and `data/SYNC.json` is untouched. Committed on 2026-11-18 at his word
and tagged `v0.32.0`, his edits to the four workbooks and the v4.24 draft left out; not pushed
until he says.

Cleared 2026-11-17 (Effects read by name, system 0.31.0; rulings 305 to 310 in the 0.31.0
changelog entry; planned in `dazzling-floating-simon.md` with 0.32.0, Mike's decisions by
question: APPLY and REMOVE, at once on yourself and a button for another creature, the word
`effect` in front): a state that is no Condition, which nothing could name, now a named Effect,
any active effect on a creature by its name; `[REQUIRES ...]` asking only for Conditions and
fixed words, now also `effect <Name>`, `bind, <state>` and what a nearby creature has (`with`);
a bonus that waits on a Condition or an Effect, refused as "not read yet" since 0.25.0, now
`IF: EFFECT(<name>)` for the roller and `IFT: EFFECT(<name>)` for the other party; a check read
against one creature's Threshold knowing only its token, now the creature; the hover card stale
when a Condition changed under it, now following it and listing named Effects for the owner and
the GM; a player's hand-made effect silent, now an Adjusted card; Claude's wrong word to Mike
that the Bind's states had no REQUIRES words, corrected. Mended beside it, older than the
release and found by the review: an `INIT` line never reaching the default Initiative (since
0.13.0), an apostrophe inside parentheses opening a quote, and one Talent's lines on the attack
die and at the pairing both counting. Checked by 219 self-test checks, `node --check` on 174
modules, `build_all.mjs --check`, the style check (one failure, the em-dash in Dwarf Lore B13),
`build_foundry.mjs --no-compile` (the Grammar journal alone moves), a second reader on the design
before the plan was shown (nine corrections), an independent review of the finished change (no
crash and no double count; eleven smaller findings, eight mended and the rest stated) and live
in the test world with a GM tab and a player tab, before the review and again for its mends
(the 0.31.0 changelog entry lists what, and what was not driven: a full Strike clicked through
the Combat window, the hover card on screen, a LIMITED sheet). Not built, and next: 0.32.0, the
`apply` kind. Mike's four workbooks in progress were not converted, built, staged or written;
the equipment sheet, which he had saved with every row enabled after 0.30.0 was built, was
rebuilt with the equipment build at the commit (62 of 62 rows ship). No handbook moved and
`data/SYNC.json` is untouched. Committed with 0.30.0 in one commit, tagged `v0.31.0`.

Cleared 2026-11-15 (ammunition, `[REACH N]`, the equipment build and the workbooks' new names,
system 0.30.0; rulings 297 to 304 in the 0.30.0 changelog entry; planned in
`dazzling-floating-simon.md`, Mike's decisions by question: an equipment-only build, out of
ammunition warn and go on, `[REACH N]` set and adjust, recovery left to the table): ammunition
that did not exist, so a Reload never ran out, now Arrows, Bolts and Bullets from the Ammunition
tab of `data/equipment.xlsx`, a Reload taking one piece for each shot it loads and saying what is
left, loading anyway and saying so with none; Natural Reach as the Size's alone, now the
`[REACH N]` block (the `reach` kind, the twenty-third) read live off the Talents a character
owns; no way to build while the talent and action sheets cannot pass the content loop, now
`build_all.mjs --equipment` and `sync_equipment.cmd`, which built `data/equipment.xlsx` (3
ammunition Items in, Dagger, Shortsword and Spear out as his sheet says, 27 armor pieces given
their descriptions); tools and messages naming workbooks that were renamed, now the names of
today, the index tool reading the Category through the prefix and the converter knowing the
three actions workbooks by either name; the handbook's equipment tables, now gone from the book
and the sheet the only source (the HANDBOOK RULE's third part), the saved file compared (four
places, the four tables) and stamped with `--check --accept-phb`; Sync content writing new
content through older code, now refused. Mike's note that the Reload trait has words in the
book: agreed, nothing changed. Checked by 215 self-test checks, `node --check` on every module,
`build_all.mjs --check`, the style check (one failure, the em-dash in Dwarf Lore B13 of
`data/talents_ancestries.xlsx`), the equipment build run for real three times with no workbook
written, a second reader on the design (sixteen points: the guard, "per 10", the armor
descriptions, the stack order, the report's mode and the "not opened" claim corrected), an
independent review of the diff (no blocking defect; seven findings, five mended and two stated:
the guard cannot protect the release that introduces it, and a renamed duplicate of the pack's
Arrows is renamed back by a copies refresh) and live in the test world with a GM tab and a
player tab after a restart of Foundry (the 0.30.0 changelog entry lists what, and what was not
driven: a `[REACH N]` on a real Root, a world on 0.29.0 syncing 0.30.0's content). Not built,
and said so: recovery or any count of shots spent, merging stacks, ammunition and ranged prices
in the web app and the docx, reach rules on an adversary. The four workbooks Mike is still
editing were not converted, built, staged or written.

Cleared 2026-11-15 (Strike from the Maneuvers tab, loaded weapons, an Unarmed Strike for everyone
and "in sight", system 0.29.0; rulings 290 to 296 in the 0.29.0 changelog entry; planned in
`dazzling-floating-simon.md`, Mike's decisions by question: loading tracked fully, warn and go on,
count ammunition too as its own next step, give every character an Unarmed Strike now): the Strike
row that only showed its card, now three buttons, a chooser of what is in hand and the weapon
row's own Strike; a character with empty hands having nothing to Strike with, now the Unarmed
Strike every character has, always in hand and never in front of a real weapon; the Reload and
Capacity traits read into numbers nothing used, now a count on the weapon that a Strike in an
encounter uses and a cancelled attack returns; an empty weapon, now said and never refused; a
Reload row that asked how many actions and touched no weapon, now loading the weapon in hand at
that weapon's own cost, Prepared at three; "a foe you can see" written as `foe within 1000`, now
`foe in sight`, with `weapon loaded` and `weapon unloaded` beside it; the Strike pills dim until
hovered, now at full strength. Also recorded: Mike's saved v4.25 with the four Bind redlines
accepted and nothing else changed, compared with the committed file and stamped again. The plan's
one handbook redline was NOT made: the Reload [N] cell it called empty nests a table that already
says what the system does. Checked by 213 self-test checks, `node --check` on every module, the
style check (one failure, the em-dash in Dwarf Lore B13 of Mike's uncommitted workbook),
`build_all.mjs --check`, `build_foundry.mjs --no-compile` (one document moves, the Grammar
journal), a second reader on the design before the build (four guards adopted: stowing a fist
costs nothing, the fist is no loot, the glance leaves it out, Strike is the Maneuver's own
behaviour), an independent review of the diff (no blocking defect; two faults in how a shot was
counted and five smaller things, all mended but one stated: the shot's writer is now the
coordinator alone and "in an encounter" is membership, a weapon is held to one Strike at a time,
Reload is a character's built-in alone, the elected GM alone gives the fist, a full weapon is
stored as never set, the longest weapon is the reach weapon) and live in the test world with a GM
tab and a player tab, before the review and again for its mends (the 0.29.0 changelog entry lists
what, and what was not driven: a Riposte with the fist, a Committed ranged Strike, two GM clients
together, a player-created character). Mended beside it, older than the release: a Blow the GM
cancelled while viewing another Combat returned no actions. Not built, and said so: ammunition
(the next step), the Crossbow Fighting Talents, a Cast chooser. The release carries no content:
Strike's cell is Mike's to paste, his three workbooks were not converted, built, staged or
written, and one pack document moved.

Cleared 2026-11-15 (the Maneuvers tab, system 0.28.0; rulings 281 to 289 in the 0.28.0 changelog
entry; planned in `dazzling-floating-simon.md`, Mike's decisions by question: the conditions
written in the sheets, also hidden for the wrong mode, a cost that cannot be paid and not your
Opportunity, Favorites on the character): the cost glyphs of different sizes (⓿ from another font
than ❶ to ❻, and the "to" of a range drawn as large as the glyphs), now a drawn disc for each
number wherever a sheet marks a cost; the Maneuvers tab listing every Basic Maneuver whatever the
character could do, now the ones that apply, with a button for the rest dimmed and saying why; a
Maneuver's Requirements as prose nothing could check, now `[REQUIRES ...]` blocks on the
Maneuver's own row (the `requires` kind, the twenty-second, with no hook) and the engine's five in
code; Activities and Endeavors listed in an encounter, a Maneuver listed that could not be paid
for or was not the character's to perform, now left out; no way to keep a Maneuver to hand, now
Favorites on the character, first and never left out; the tab stale until the character's own
document changed, now watching the Combat, the scene's tokens, other creatures' Conditions and
the walls, and redrawing only when the list changed. Mended on the way: a feature keyword wrapped
in `[EFFECT ...]` told the list of tags; the Constellations toggle asking a LIMITED user's glance
sheet for a part it does not have (since 0.19.0). Checked by 206 self-test checks, `node --check`,
`build_all.mjs --check`, the style check (one failure, the em-dash in Dwarf Lore B13 of Mike's
uncommitted workbook), `build_foundry.mjs --no-compile` (one document moves, the Grammar journal),
an independent review of the diff (nine findings, none severe: eight mended, one of them in part,
and one stated; two more found and mended on a second read before it reported) and live in the test world with a GM
tab and a player tab, before the review and again for its mends (the 0.28.0 changelog entry lists
what). Not built, and said so: Size limits, cover, tools, mounts, hearing, a Reaction's Trigger,
Supine, a block on a Reaction Talent, the adversary sheet. The release carries the kind alone:
Mike's three workbooks were not converted, built, staged or written, the twenty-eight blocks are
his to paste, and one pack document moved. No handbook moved and `data/SYNC.json` is untouched.

Cleared 2026-11-15 (the Bind, automated, system 0.27.0; rulings 269 to 280 in the 0.27.0
changelog entry; planned in `dazzling-floating-simon.md`, Mike's decisions by question: their own
movement, the shield exception, a free Gain Control roll after a Parry, the Quick Strike rule
kept, a Cast is an attack, a Failure makes the Bind neutral, and Form a Bind, an adversary's Gain
Control and momentary Control all built): no movement ending a Bind, now a fighter's own Move,
Step, Rush or Crawl ending it, with a Close and the larger of two far apart keeping it; the three
attack rules living in a character's weapon Strike alone, now one plan for every attack of every
source, decided once before the first result card; the Controller's own Strike losing the Zone it
opened, now the Zone kept on that card for its damage; Gain Control's row paying ❶ and showing
its text, now rolled and applied from the card, for a character and for an adversary; Close
charged twice, now the Step itself; a Parry's Stop taking Control outright (ruling 131), now the
Talent's free Gain Control where the Bind is neutral; no way to form a Bind but a card, now Form a
Bind on both sheets; Size and Binds unbuilt, now a momentary Control counted and the larger
fighter's movement kept; a new Zone on a standing Control never reaching a partner the writer
did not own; an adversary's flat roll never taking the Controlled -2; FEATURES saying a partner
needs its owner's click. Four tracked changes in v4.25 itself (`PROPOSALS["bind"]`, the file
before them in `backup/pre-0.27.0/`), stamped with `--check --accept-phb`. Checked by 195
self-test checks, `node --check`, the style check (one failure, the em-dash in Dwarf Lore B13 of
Mike's uncommitted workbook), `build_all.mjs --check`, a second reader on the design before the
plan was shown (the plan once per attack, the id-guarded end, the strict mirror, the windows in
the sweep), an independent review of the diff (seven findings, none in the attack or movement
rules, all mended: an old Gain Control card offering its result again, the adversary's Threshold
printed for a GM roller, a double-click rolling twice, a blind roll acted on, an adversary's move
ending a Bind unsaid to players, the Off-Guard with nothing to end it outside an encounter, the
plan written after the ends) and live in the test world with a GM tab and a player tab, before
the review and again for its mends (the 0.27.0 changelog entry lists what). Not driven: a Cast, a
blind Gain Control roll, a reroll of a Gain Control card, a table with no GM. Mike's three
workbooks were not converted, built, staged or written, and no pack document moved.

Cleared 2026-11-15 (N/A in an Automation cell, system 0.26.1; no ruling; planned in
`dazzling-floating-simon.md`): an `N/A` cell painted red by the red-cell tool and listed in the
build report as an unknown rule kind, `NA`, `N.A.` or `[N/A]` stopping the release build, and
`N/A` typed into a world Item's Automation box stored as an error, now a line the grammar skips
as it skips a comment, a cell the build reads as empty, and a count of its own in the red-cell
tool's report; `N/A` beside rules, now a warning with the rules standing. Also recorded: Mike's
saved v4.25 with all fourteen tracked changes accepted and three edits of his own, compared with
the committed file and stamped again. Checked by 186 self-test checks, a dry run of the red-cell
tool on the saved workbooks (152 cells, one already marked N/A, none of them called unreadable,
nothing written), `node --check`, the style check (one failure, the em-dash in Dwarf Lore B13),
`build_all.mjs --check`, and live in the test world. Mike's three workbooks were not converted,
built, staged or written.

Cleared 2026-11-15 (the PHB v4.25 sync, system 0.26.0; rulings 252 to 268 in
`v4.25-sync-report.md`; planned in `dazzling-floating-simon.md`, Mike's decisions by question:
every multi-target attack rolls once per target, multipliers where two effects meet, the
Subordinate rule in Chapter 8; then on the plan's first draft: redline the Word file itself,
templates in this sync, one Reaction at a time left to the table, the Critical Hit effects
tracked with the Arms' −2 stacking; and his Supine rules sent while it was being built): the
handbook drift every build had reported since v4.25 landed, now synced and stamped; "the
handbook wins" for a Talent's or a Maneuver's own text, now the spreadsheets as their only
source, the HANDBOOK RULE in two halves; a player attacker's one die read against every
defender, now one die for each, queued one at a time on the roller's client, stale only against
its own reveal, with a Roll button on each row of the card and a task for each in the Combat
window, a reroll one pairing's, and a Prepared Committed Strike keeping every target;
multipliers applied in sequence (overlapping Difficult terrain ×4, a half-pace Activity over
Difficult Terrain a quarter), now combined where two effects meet; the Arms, Legs and Head
Critical Hit effects "for the table to hold" and a Torso Off-Guard nothing ended, now a mark on
each Zone the system computes from and Recenter ends, with a switch on both sheets; a Torso
Wound's bleed hidden beside another bleed, now listed; no use of Foundry's templates, now the
tokens inside one becoming its maker's targets; the Subordinate Maneuver rule with no sentence
in the book, the v4.24 Preparing redline never merged, the cover's v4.23, the Modifiers
fragment, "a Endeavor", a Golarion people in Chapter 3 and Supine's empty cell, now fourteen
tracked changes in v4.25 itself (`phb_propose.py --in-place`, the untouched file in
`backup/pre-0.26.0/`); `check_style.py` reading a proposal file as the edition. Checked by 184
self-test checks, `node --check`, the style check (one failure, the em-dash in Dwarf Lore B13 of
Mike's uncommitted workbook), the smoke test on the rebuilt app, the redline diffed against its
backup, a second reader on the attack-flow design before the plan was shown (eleven
corrections), an independent review of the diff (no defect in the attack flow; six findings
elsewhere, none blocking, all mended: a player's template naming tokens they cannot see, a silent
manual switch, the Torso's Off-Guard taking the GM's own with it, a Head Critical Hit called a
Head Wound, a backup folder that was the edition's own, impassable and free terrain in an
overlap) and live in the test world with a GM tab and a player tab, before the review and again
for its mends (the 0.26.0 changelog entry lists what). Not built, and said so: a Talent that
"specifies otherwise", a spell's own area, telling an area Attack from another, Supine and Roll
Over, Chapter 6 from the sheets. Mike's three workbooks in progress were not converted, built,
staged or written; the stamp was made with `--check --accept-phb`.

Cleared 2026-11-15 (Pay It Forward, the Subordinate Maneuver rule and the first named Effect,
system 0.25.0; rulings 245 to 251 in the 0.25.0 changelog entry; planned in
`dazzling-floating-simon.md`, Mike's decisions by question: a general Subordinate Maneuver rule
with the tag word SUBORDINATE, named Effects in two steps, the recipient anyone but you, no
trigger refused, and Pay It Forward before the v4.25 sync): Pay It Forward, of which nothing was
automated and whose text was in no file of the repository, now `[EFFECT SUBORDINATE: Aid; IF:
EFFECT(Aid, used); LIMIT: encounter]` on its own row (the `subordinate` kind, the twenty-first, on
the `use` and `card` hook points): a roll at your own Opportunity that uses up another creature's
Aid leaves the Effect "Aid from Wren (used)" for that Opportunity, the card of that roll and the
row both open Aid's own roll at the row's cost, and nothing is spent until that roll is made;
Reciprocal Effort's `# PROPOSED` cell, which the grammar could not say, now `[EFFECT ALTER: Pay It
Forward.limit; VALUE: round]`, `ALTER`'s eighth property, which `permit` honours too. Mended on
the way: a use the rules refuse asked the GM for leave first when made off-turn; a card's rule
button outlived its offer. Checked by 176 self-test checks, `node --check`, the style check (one
failure, the em-dash in Dwarf Lore B13 of Mike's uncommitted workbook), `build_foundry.mjs
--no-compile` (one document moves, the Grammar journal), `build_all.mjs --check` (exit 1 on
handbook drift alone, v4.25 unsynced; the stamps, the barrel and the grammar gate pass), an
independent review of the diff (seven findings, none blocking, all mended) and live in the test
world with a GM tab and a player tab, before the review and again after its mends, the cards and
the Effects tab seen on screen (the 0.25.0 changelog entry lists what). Not built, and said so in
the changelog: named Effects, step two; a built-in, a Strike, a Cast or a movement row as the
subordinate; a Prepared parent; two subordinates on a row; a subordinate chosen at use; one Aid
for several allies. The release carries the kind alone: Mike's two workbooks in progress were not
converted, built, staged or written, three things are his to add (Aid's `GIVE` lines, Pay It
Forward's row, Reciprocal Effort's cell), and the pack content did not move. No handbook was
synced: v4.25 is on the shelf and `data/SYNC.json` is untouched.

Cleared 2026-11-14 (Move Together, and the Talent that changes it, system 0.24.0; rulings 239 to
244 in the 0.24.0 changelog entry; planned in `dazzling-floating-simon.md`, Mike's decisions by
question: pay at the click, a Move however short unless the Talent, warn and go on, the tag word
PERMIT): Move Together, of which nothing was automated and whose ally waited for the GM to
approve an off-turn drag, now `[EFFECT PERMIT: move; FOR: allies 0; LIMIT: round]` on its own row
(the `permit` kind, the twentieth, on the `use` hook point): ❶ at the click on the Maneuver's own
card, the user's next drag that Move already paid, the ally's drag with no request and ❶ of its
own, each a Move however short, the refusals and the warnings, one record on the user that ends
with its Opportunity; Coordinated Footwork's `# PROPOSED` cell, which the grammar could not say,
now `[EFFECT ALTER: Move Together.movement; VALUE: step]`, `ALTER`'s seventh property; the ruler
pricing through the helper the charge uses. Mended on the way: a bent off-turn drag stopped at
its first waypoint already charged for the whole path (since 0.19.0); the GM's approval used up
by a drop the cap refused; a use rule's Item gating before its refusal, announcing its spend on a
second card and ignoring `trackActions`. Checked by 168 self-test checks, `node --check`,
`build_all.mjs --check`, the style check (one failure, the em-dash in Dwarf Lore B13 of Mike's
uncommitted workbook), `build_foundry.mjs --no-compile` (one document moves, the Grammar journal),
an independent review of the diff (eight findings, none high, all mended) and live in the test
world with a GM tab and a player tab, before the review and again after its mends (the 0.24.0
changelog entry lists what). Not seen: the ruler's label and colours on screen. Not built, and
said so in the changelog: the declared routes and their order, "can perceive your cue",
willingness, a use taken back, anything permitted but a Move. The release carries the kind
alone: Mike's two workbooks in progress were not converted, built, staged or written, the two
cells are his to paste, and the pack content did not move. No handbook moved and
`data/SYNC.json` is untouched.

Cleared 2026-11-14 (the Pass row Passes, system 0.23.1; no ruling; planned in
`dazzling-floating-simon.md`, Mike's decision by question: say why and do nothing when a Pass is
not possible): the Pass ⓿ row of the Basic Maneuvers, which only put its card in chat and so read
as a Pass that was not one, now the actor's own Pass through the built-in table. Checked by 158
self-test checks, the gates, and live from the row as the GM and as a player (outside an
encounter, off-turn, at the Opportunity with a double-click, a full circuit ending the round,
while Preparing, the speech bubble, and the sheet's and the tracker's Pass still working). No
handbook and no data moved.

Cleared 2026-11-14 (a Maneuver pays its own cost, and the Combat window forgets old attacks, system
0.23.0; rulings 231 to 238 in the 0.23.0 changelog entry; planned in `dazzling-floating-simon.md`,
Mike's decisions by question: Combat end or card deleted, ask each time, Prepared by the book, the
name pays): "Using a Basic Maneuver from the Maneuvers tab spends nothing by itself", the system's
rule since the tab existed, now a Maneuver used in an encounter paying the cost its row prints
(when the roll is made; at once with the line on its own card when it has no roll; after a pick
when the row prints a range; as a Prepared Maneuver finished from its own Item when it costs three
or more), with the rows the system pays another way saying so and paying nothing; every unfinished
attack card revived at every reload and opened in the Combat window, however old, now resumed only
in the Combat it was declared in (`combatId` on the record, `AttackWorkflow.expired`), the rest
closed on the elected client at load, which also closed the cards earlier versions left; an attack
that outlived its Combat or its chat card, now cancelled with the one and dropped with the other,
the card never written back; no way for the GM to end an attack stuck where the GM had no task,
now Attacks in progress with Cancel under the tasks; the Defense picked before a Reset defenses
coming back ticked, now forgotten once committed; the refund after a Combat's end decided by which
Combat was viewed, now never given there. Fixed on the way: the Opportunity card's raw "{name}",
"1 spent" and "the action spent is lost" on the Prepared cards, FEATURES saying Cancel keeps the
spent actions and naming system 0.21.0, the `trackActions` hint claiming more than the code does,
and three older defects the review found beside the change (every Talent's and Maneuver's
`migrateData` throwing since 0.17.0 for want of an import; Commit doing nothing for Drop Flat and
Kneel Behind the Shield; two language keys written twice). Checked by 157 self-test checks, `node
--check`, `build_all.mjs --check`, the style check (one failure, the em-dash in Dwarf Lore B13 of
Mike's uncommitted workbook), `build_foundry.mjs --no-compile`, an independent review of the diff
(nine findings, none high, seven mended and two stated) and live in the test world with a GM tab
and a player tab, before the review and again after its mends, the bug first reproduced there on
0.22.0 with three attacks left unfinished (the 0.23.0 changelog entry lists what). Not driven: Clear Chat Log itself. No handbook moved and `data/SYNC.json` is
untouched; Mike's two workbooks in progress were not converted, built, staged or written, and the
pack content did not move.

Cleared 2026-11-14 (what a Maneuver gives, and the Talents that change it, system 0.22.0; rulings
223 to 230 in the 0.22.0 changelog entry; planned in `dazzling-floating-simon.md`, Mike's decisions
by question: the ally's Constellation named separately, a button on the card, Patient Assistance on
a Success and a Critical Success, the penalty's window a bonus's): Aid's +1 to +4 for the ally and
its -1 on a Critical Failure, prose on the card and applied by hand, now five `GIVE` lines on Aid's
own row (the `give` kind) read through the `gives` hook point, the sixth (`ruleGives`), into a
table of results by degree on the check card's flags; Patient Assistance's and Sure Assistance's
`# PROPOSED` cells, which the grammar could not say, now `[EFFECT ALTER: Aid.beneficial-duration;
VALUE: recipient opportunity 2]` and `[EFFECT ALTER: Aid.critical-failure; VALUE: nothing]` (the
`alter` kind), with `UNTIL:` and `VALUE:` each read after its own tag alone; the result given by a
button on the card for the aider's owner and the GM (`module/documents/cards/give.mjs`), in one
click to the character targeted or through a dialog, written by one client for a recipient (the
GM's, else the recipient's player's) and asked of it as `give:apply` from any other; one result of
a Maneuver pending on a character
(`flags.starwrought.rules.given`), used by its next roll with the Constellation and never part of
a Threshold; its window counted on the entry and settled on the turn change, with the turn step a
circuit of Passes takes left out; the Effects tab's Pending results, read-only, the bin the GM's.
Fixed on the way: a reroll of a check made from a compendium Maneuver read the pack's index entry
in place of the Item; `onTurnChange` read core's `previous` and `current` after its awaits; a
`reroll` rule's button drawn for a roller on their own blind roll; the rules README's "None exists
yet" of triggered hook points. Checked by 153 self-test checks, `node --check`, `build_all.mjs
--check`, the style check (one failure, the em-dash in Dwarf Lore B13 of Mike's uncommitted
workbook), `build_foundry.mjs --no-compile` (one document moves, the Grammar journal), an
adversarial review by two agents (fourteen findings, none high, twelve mended and two stated as
limits) and live in the test world with a GM tab and a player tab (the 0.22.0 changelog entry
lists what). Not built, and said so in the changelog: Carry
the Plan's two uses, Pay It Forward, a Condition given by a result, a give from a Maneuver with no
check, an adversary as the recipient, the other ALTER properties, a Threshold Aid opens on. The
release carries the kinds alone: Mike's two workbooks in progress were not converted, built,
staged or written, the three cells are his to paste, and the pack content did not move. No
handbook moved and `data/SYNC.json` is untouched.

Cleared 2026-11-10 (the USE tag and the substitute kind, system 0.21.0; rulings 215 to 222 in the
0.21.0 changelog entry; planned in `dazzling-floating-simon.md`, Mike's decisions by question:
offered and ticked when better, only from Aid, the kind alone): Cooperative Instinct's "Presence +
Origin proficiency in place of the Attribute and proficiency normally used for that Aid check",
which the grammar could not say, now `[EFFECT USE: Presence, Origin, aid]`, the `substitute` kind
(`module/rules/kinds/substitute.mjs`; three descriptors, `same` for a term the check keeps, every
slip refused with what to write) on the `substitutions` hook point, the fifth (`ruleSubstitutions`
in `module/rules/engine.mjs`); a check rolled with its own two base terms and no others, now
assembled once with them and once with each candidate, the strictly highest total standing by
default (`module/dice/check/substitute.mjs`, `chooseVariant`; `cfg.substitute`,
`cfg.substituteVariants`, `cfg.substituted`), the swap offered in the roll dialog from the
Maneuver's own Item alone, said on the card and kept in its flags (`substituted`, `attribute`,
`rank`), marked in the Relevant Check picker and switched On / Skip / Off on the Effects tab; a
bonus to a Maneuver lost on a check rolled with a Defense Constellation from that Maneuver's Item
(Humanity's +1 on an Aid made with Awareness), now applied (ruling 222); the marks of the boxes
left ticked dropped when the roll dialog rebuilt the roll (an armed claim not spent, a one-roll
custom effect not removed), now kept and written once; a kind's own name typed as a line told "is
a feature", now told its tag; `bonus`'s and `reroll`'s two copies of the reading of a target's
name, now `readTargetName` in `module/rules/operators.mjs`; a one-roll custom effect or a Skip on
a bonus to a Maneuver spent by a Wind roll that neither applied nor offered it, now left alone
(`callHook` counts applied answers only); the roll dialog's other offers drawn for the variant it
opened on alone, now following the swap box. Checked by 133 self-test checks, `node --check`,
`build_all.mjs --check`, the style check (one failure, the em-dash in Dwarf Lore B13 of Mike's
uncommitted workbook), the red-cell tool run dry (Cooperative Instinct's cell reads),
`build_foundry.mjs --no-compile` (one document moves, the Grammar journal), an adversarial review
by sixteen agents (ten findings, none high, all mended) and live in the test world with a GM tab
and a player tab (the 0.21.0 changelog entry lists what). Not
built, and said so in the changelog: a Constellation as the check a USE names, offers on plain
checks, `IF: UNSUBSTITUTED`, a flat Proficiency Bonus, `FOR` and auras, `CLAIM`, Aid's own outcome
bonus. The release carries the kind alone: Mike's two workbooks in progress
(`data/ancestries.xlsx`, `data/maneuvers.xlsx`) were not converted, built or staged, and the pack
content did not move. No handbook moved and `data/SYNC.json` is untouched.

Cleared 2026-11-08 (the PHB v4.24 sync, system 0.20.0; rulings 205 to 214 in `v4.24-sync-report.md`;
planned in `lucky-kindling-walrus.md`, Mike's four decisions by question: two actions now with a
redline, the row's Type with an index tool, every ungranted Maneuver basic, skills.xlsx's Lore
sheet): the converter refusing `data/maneuvers.xlsx` over its renamed index and ignoring
`activities.xlsx` and `endeavors.xlsx`, now reading all three as Mike wrote them (the Type column
optional, nine new columns carried, the name column Action, Activity or Endeavor); the
`_Tree Index` tabs, now regenerated by `assets/index_sheets.py` (52 rows added across four
workbooks, the seven Skills with their attributes from the book); the roster's `explorationActions`
and `downtimeActions` blocks, now the two workbooks' rows under the same document ids;
Preparing's one action, now two; the `basic` flag reading a Type that no row carries, now every
ungranted Maneuver; the Lore template in a deleted workbook, now skills.xlsx's sheet with the
placeholder stripped; the five Backgrounds training "Investigation", the Stealth row misnamed
"Lost in the Noise", the Necromancer's 6, the Merchant's em-dash, all brought to the book; and the
pack sources, last written 2026-11-05, now carrying the Dwarf, Elf, Gnome, Halfling, Cairnward,
Lethra and seven Skill Constellations Mike authored since. Checked by 112 self-test checks, the
content loop (8 red cells of 137, the genuine slips), the smoke test, the style check, the slow
release steps run one by one and the test world (the 0.20.0 changelog entry and the report say
what). `data/SYNC.json` is stamped v4.24 with `--check --accept-phb`; the release pipeline with
no flag stops at `parse_rules` on the first red cell until Mike mends them.

Cleared 2026-11-05 (the code review of 0.15.0 to 0.18.0, system 0.18.1; Mike: "do a thorough code
review for mistakes, duplications, AND for performance improvements", then "Fix all 21"; the 0.18.1
changelog entry lists every finding and its fix): a Skip spent by a chat render, now spent at the
event; a ticked claim on a one-roll custom effect leaving the row, now spending it; another
owner's mark dropped when unwritable, now relayed over the system socket; a removed row's armed
flag, now cleared; a `]` inside CLAIM text, now read; the legacy test's two stray words; the
terrain row's cost, now applied on pick; the terrain file's cache key; the tracker's burst
rendering and the flag-write re-renders; the startup fetches, the Maneuver grant's index, the
effects re-parse and the journal lookup; the three duplications under one helper each; the four
simplifications; the unnamed Lore's migration. Checked by 112 self-test checks (three new), the
content loop, the smoke test, the style check and live (the 0.18.1 changelog entry says what). No
handbook moved and `data/SYNC.json` is untouched; no ruling.

Cleared 2026-11-05 (the aura carries its effect, terrain kinds as data, a Lore named when it is
Trained, system 0.18.0; rulings 195 to 198 in the 0.18.0 changelog entry; planned in
`eager-wobbling-possum.md`, the sixth plan, Mike's decisions by question: the effect inside the AURA
block, the terrain kinds a roster block): the Rally Aura's duplicated "15 feet, allies", now one
block with the ring as the effect's FOR; the bare effect line and `visible`, refused as promised;
the ten terrain kinds in code, now the roster's `terrainKinds` block through a registry the
behavior, the grammar, the ruler and the overlay read; a Lore point spent into the unnamed
template, now a name asked in the wizard, on a drop and from the Constellations row, with Next
held until it is given. Checked by 109 self-test checks, the content loop, the smoke test, the
style check and live (the 0.18.0 changelog entry lists what; a second GM session on the old code
is the one thing seen that was not a defect). No handbook moved and `data/SYNC.json` is untouched.

Cleared 2026-11-05 (every line in brackets, the Grammar journal, the sheets' UI pass, system
0.17.0; rulings 189 to 194 in the 0.17.0 changelog entry; planned in `eager-wobbling-possum.md`, the
fifth plan, Mike's decisions by question: `[EFFECT ...]` as FG's own form, the Active Effects tab
off the data Items only, `visible` retired): Mike's seven points after the 0.16.0 push, each
built: `[EFFECT ...]` blocks with the bare line's one release of grace and the 0.13.0 form refused;
the grammar document as a journal in the Rules pack with a Grammar button where a line is typed;
Edicts, Anathema and a Notes tab; the Effects panel on the Effects tab with Apply to next roll on
claim lines; every aura preview-only until shown; the Talent name as the click and the hover; the
Item window reordered, fitted and without its empty tab. Checked by the self-test, the content
loop, the smoke test, the style check and live (the 0.17.0 changelog entry lists what). The Human's
five cells in `ancestries.xlsx`, bare at the tag because Excel held the file, were wrapped in the
follow-up commit. No handbook moved and `data/SYNC.json` is untouched.

Cleared 2026-11-05 (the grammar in Fantasy Grounds' shape, system 0.16.0; rulings 182 to 188 in
the 0.16.0 changelog entry; planned in `eager-wobbling-possum.md`, the fourth plan, Mike's decisions
by question: both FG layers in FG's shape, the chassis as feature lines with the columns retired,
Talent Maneuvers as rows with an Effect marker that reproduces the Maneuver, FG's Character Effects
field): the 0.13.0 operator grammar, now feature lines in brackets and effect lines of a tag and
components (`features.mjs`, `effects.mjs`; the stored shapes and the four hook points unchanged;
the old form read one release with a warning); the chassis columns and the Choice and Free Talent
columns, now the Root's blocks, parsed once by `assets/parse_rules.mjs` for every consumer; the
Steady the Line, Oathbound and Quick Tongue Talents, now `[MANEUVER X]` over rows of the new Talent
Maneuvers sheet, granted and removed with the Talent, used from the Actions tab's From your Talents
panel with the row's cost, and printed into the Talent's Effect by `@Maneuver[X]`; `[X trained]` as
the wizard's directed point; the Overview tab's Effects panel with On / Skip / Off, custom effect
lines with three durations, and the tracker's badge; the grammar-document gate over every tag,
component, condition and keyword. Four defects found live and fixed before the tag: the client's
category key unread by `grant` (a Sync content re-parse had made every Trained Root an Opening
point), the copies refresh blind to a name whose glyphs left (now `nameKey`, glyph-free), the
Weaponmaster step's doubled free Training, and a duplicate `Chargen.trainedIn` i18n key. Checked by
103 self-test checks, the content loop (`rules: 63 rules on 33 cells (15 kinds in use)`;
`automation: 36 rules on 21 documents`), the smoke test, the style check and live (the 0.16.0
changelog entry lists what). Foundry was restarted for the manifest; the test world keeps its
0.15.0 fixtures and now has the three Maneuvers on Tess and Wren. No handbook moved and
`data/SYNC.json` is untouched.

Cleared 2026-11-05 (the two Cultures, system 0.15.0; rulings 174 to 181 in the 0.15.0 changelog
entry; planned in `eager-wobbling-possum.md`, the third plan, Mike's decisions by question: both the
checkbox and the arm button, Intimidation automated and the rest claimed, difficult terrain built
into the maps as regions): the Bloodline card and every Root-based card printing the Talent's
Description; the Cultures given the Ancestry's treatment (the generated `cultures` block with the
index's `Languages` column, the chassis's Lore, the app's and docx's per-Culture sections, the
wizard's Culture Lore panel); the eight cells written in `data/cultures.xlsx`; `CLAIM` with the pin,
`MARKED` with `mark` and the `use` hook point, `reroll` with `IF(Outcome=...)` and the `card` hook
point, `AGAINST(<Constellation>)` with the check that reads a target's Threshold live, `Speed`, and
`ignore: Terrain` with the Difficult terrain region behavior, the terrain data, the ruler's label
and the player's overlay; the engine's `other` party per Defense roll, Threshold read and Strike
pairing; the Defense tooltip listing the rules the sheet's number leaves out. Checked by 100
self-test checks, the content loop (`automation: 23 rules on 17 documents (7 kinds in use)`), the
smoke test, the style check and live (the 0.15.0 changelog entry lists what). No handbook moved and
`data/SYNC.json` is untouched.

Cleared 2026-11-05 (the level-1 Human, whole, system 0.13.0; rulings 164 to 169 in the 0.13.0
changelog entry; planned in `eager-wobbling-possum.md`, Mike's decisions by question: one grammar
shown as a plan first, logical operands and comma shortcuts, prevent and protect one kind, grants
into Automation, one release): Mike's renamed columns read (`Primary Attribute`, `Attribute` with a
blank cell an error, Prerequisites as the requirement when Requires is empty, unknown headers
warned); the `Human Lore` sheet read and shown on the Ancestry's Description tab and under the
highlighted card in Character Creation, Special Ability off an Ancestry, Languages only on a
Culture; `AUTOMATION_GRAMMAR.md` written first and the build holding the code to it; the operator
grammar (`operators.mjs`) with `bonus` rewritten to it, `grant` and `aura` replacing the retired
columns, and `prevent` as the first triggered kind with the `prevent` hook point (`setCondition`,
the token palette's `preCreateActiveEffect`, the Expose widget's Reaction button); the engine
reading other tokens' `FOR` rules through `scene.mjs` and remembering `FIRST`/`ONCE` marks; the
sheet's Threshold position-blind and the prompt, the card and every roll reading the map, the
Threat and the round; the nine Human Talents' cells written (13 rules on 9 documents); the Key
Terms Threshold sentence proposed in `Starwrought_Players_Handbook_v4.21_thresholds_proposal.docx`.
No handbook moved and `data/SYNC.json` is untouched.

Cleared 2026-11-05 (no Defense is ever chosen by the system, system 0.12.0; rulings 159 to 163 in
the 0.12.0 changelog entry; planned first in `eager-wobbling-possum.md`, Mike: "Plan it... BUT no
applying a default, ever: The Attack Flow should not be an option to turn off... it is critical to
the functioning of the system", and by question: with no GM an adversary's Blow waits, and spells
come into the flow in the same change): the standing stance (0.4.2 to 0.11.0: `system.stance`, the
header chips, the HUD button, the whispered card, `helpers/stance.mjs`, `setStance`,
`answeringDefense`, `SwCheck.#readDefender`, `LEGACY_STANCES`, the GM's "Answer with standing
stances", the no-GM auto-commit, the silent Evade fallbacks) gone with a migration step deleting
the field; the `attackFlow` setting gone; the prompt opening with nothing selected and the GM's
explicit rows for absent players; Intercept (a character's and an adversary's) and the Riposte
declaring as Reaction Strikes answered by a basic Defense alone, the Intercept answer card and the
dead Counter button gone; a Cast declaring with the Threat's two Defenses offered, resolved with
no Strike and rerolled as a spell card, a Prepared Cast keeping every target; and the coordinator
split into `attack-socket.mjs`, `attack-source.mjs` and the coordinator, with `profileFor`,
`waitingForGm` and the record's `source`, `reaction`, `basicOnly`, `threat`, `defenses`, `spell`.
Checked by ten new self-test checks (74 pass), the content loop, and live (the GM tab and a
player tab: the migration notice and no `stance` left on any actor; no chips and no HUD button;
a Strike's prompt with nothing selected and Commit disabled until a pick; the GM's absent-player
row; the no-GM wait and the prompt on the GM's return; a character's and an adversary's Intercept
and a Riposte as Reaction Blows with two Defenses and no answers; a Quick Cast's prompt offering
Evade and Endure, a Focused Cast Prepared and Finished against two targets with one die and two
cards, the spell's damage buttons and a reroll). No handbook moved and `data/SYNC.json` is
untouched; the rulings are system decisions, recorded in the changelog as the 0.10.x entries'
were not, because these change what a player is asked.

Cleared 2026-11-04 (the v4.21 handbook sync, system 0.11.0; `v4.21-sync-report.md`, rulings 125 to
158; Mike: "going forward --- let's plan before making changes", so the plan went through plan
mode first): the edition formatted from `StarWrought_v4.21_Reorganized_Redline.docx` as
`Starwrought_Players_Handbook_v4.21.docx` with the Calling table and the text defects left as
tracked-change proposals; the five caster Callings, the five magical Constellations with their ten
specialties (`data/magic.xlsx`, structured spell columns), the Reactions as Talents, the new armor
table, the Comets, the roster's new blocks; the converter's groups, spell columns and armor Type;
the web app and the compendium docx; and the system: same-type stacking replaced by v4.21's sum with
a `source` collapse (125), groups wearing the parent's rank with the Origin nameable (127, 128), the
Strike Attribute as the weapon's with a Maneuver's Key Attribute offered (129), Reactions from an
owned-Talent table with one answer per attack and Void and Counter gone (130 to 133), weapon dice by
rank and no specialization (153), the damage order Immunity, Resistance, Weakness, Protection once
for Zoned, doubling, Deadly, with Pervasive and Persistent damage through the pipeline and the
material step gone (137, 149), spells as `system.spell` cast at once outside the attack flow (134
to 136), Visored and Fitted (140 to 142), two rests (144), Comets (145), Wind without exemption and
a critical failure at +2 (150), the Endure Bonus dropped (151), the casters' Opening Vigor per the
root texts (152), the reviewer's five margin comments answered (154 to 158, the Attribute cap
among them). Not done, and recorded above: spells inside the attack flow, Cover the Angle and the
size clauses, sleeping in armor, the handbook defects Mike's to fix. `data/SYNC.json` is stamped
v4.21 by `--accept-phb` at the end of this sync.

Cleared 2026-11-04 (the action counter on the Token HUD, system 0.10.1; the fifteenth
recommendation, Mike's own: "show a small action counter in the Token HUD, such as 4/6, rather
than a full token bar"): nothing on the token showed actions; now `actionsCounter` in
`module/apps/token-hud.mjs`, first in the HUD's right column in an encounter only, the free count
over the round's count with the shared three-state pips (`actionPips`) and the legend tooltip, a
readout re-rendered on the shown actor's `system.actions` changes; and a defect found on the way,
token bars left on `hp` by the 0.6.0 rename, fixed by the 0.10.1 step of `migrateWorld`
(`STARWROUGHT.Migration.tokenBars`; a world already stamped 0.10.1 by a pre-release build runs it
by setting `systemVersion` to `0.10.0` once). Checked live: four bars retargeted, the counter
absent outside an encounter and moving from 6/6 to 4/6 to 1/6 with the reserve shown. No handbook
moved and `data/SYNC.json` is untouched; no ruling.

Cleared 2026-11-04 (more than six actions a round, system 0.10.1; the fourteenth recommendation,
Mike's own: "Ensure the system supports situations where more than 6 actions are allowed (e.g.,
maybe some NPCs, or a haste spell)"): an adversary already had `actionsPerRound` (its field, 1 to
12) and a character was six in two places with nothing to raise it; now `bonuses.actions` on the
character (the Overview's "Actions a round" adjustment, an Active Effect's target for a haste-like
effect, negative allowed) and `prepareActions` in `module/data/character/actions.mjs` deriving
`system.actionsPerRound` as six plus it, clamped to 0 and `SW.ACTIONS_MAX` (12, the system's
ceiling, now read by the schema maxima, the adversary's input, the tracker's slice and the clamp);
`SwActor#actionsPerRound` the one getter over the field on both types, read by the reset, the
pips, the tracker, the ruler and the refund; glyphs ❼ to ⓬ and six more ruler colours. No
Quickened condition (Mike's choice; it comes with the first spell that needs it, as a proposal).
Checked live at +2 (8 of 8, eight pips), +9 (12), −8 (0) and Slowed 1 (7 of 8). No handbook moved
and `data/SYNC.json` is untouched; no ruling.

Cleared 2026-11-04 (reserved actions on the pips, system 0.10.1; the thirteenth of the
recommendations, Mike's own: "Use a more illustrative display in Combat Tracker and Character
Sheet to take Reserved actions into account"): the tracker lit a pip only while free, from its own
arithmetic, so a reserved action looked spent there; now `actionPips(actor)` in
`module/helpers/actor-context.mjs` is the one computation of the three states, the counts and the
legend ("2 available, 2 reserved, 2 spent.", `STARWROUGHT.Actions.legend`) behind the sheet's
`actionsContext` and the tracker's `actionsReadout`; the token `--sw-reserved` (violet) replaces
the borrowed Agility colour on the sheet and fills the tracker's `sw-reserved` pip (`sw-free`,
`sw-reserved`, `sw-spent` in place of `sw-lit`); the legend ends both tooltips; the tracker's big
number stays the free count by Mike's choice, the mock's "4/6" having counted the reserve in.
Checked live with a Maneuver Prepared and abandoned. No handbook moved and `data/SYNC.json` is
untouched; no ruling.

Cleared 2026-11-04 (the four Actor-side documents, system 0.10.1; the twelfth of the architecture
recommendations, all four parts by Mike's "Do all four"): `documents/actions.mjs`, which charged
a token drag and offered the Intercept and nothing else, is `documents/movement.mjs`
(`registerMovementTracking`); `documents/combat.mjs` (1,192 lines) keeps `SwCombatant`, `SwCombat`
and the round's hooks (612), with the card idiom in `helpers/cards.mjs` (`cardHtml`, `postCard`,
`ownersOf`, `tableFor`, `requireOwner`, `actorFromUuid`, `cardActions`, `registerCardButtons`),
the election in `helpers/authority.mjs` (`isElected`, `responsibleFor`), the safe read in
`helpers/settings.mjs` (`setting`), the round's cards and their buttons in
`documents/cards/round.mjs` and the tracker's readout in `apps/combat-tracker.mjs`
(`registerTrackerReadout`, called by `starwrought.mjs` so the module may import `SwCombat` without
a circle); `documents/chat.mjs` (899) keeps the render pass, the `onCardButton` dispatch and
`onChatSocket`, now a router by prefix (195), over `documents/cards/{shared,damage,reroll,flare,
position,attack}.mjs`, each family answering its own socket messages through `shared.mjs`'s
`replyTo`, the never-imported `onDamageSocket` alias dropped; and `documents/actor.mjs` (2,471,
the most-changed file) is the composition, the lookups and the lifecycle (160) over thirteen
mixins in `documents/actor/` (`conditions`, `wounds`, `checks`, `defense`, `attack`, `points`,
`actions`, `carrying`, `position`, `auras`, `bind`, `flares`, `rest`), bodies verbatim, each
`#private` asserted to be called only from its own section, the conditions' static write queue a
module Map, the Bind's `SwActor.resolveActor` calls the pair-keeper's resolver, and `sameName` now
`SW.sameName` in `config/names.mjs`. Checked by a free-identifier check on all 28 files, a clean
load, one button of each card kind driven in a short encounter, the Actor's method surface (59
names, three statics) and 785 read-only answers on four actors identical before and after, and
every write path once (the 0.10.1 changelog entry lists them). **"`documents/actor.mjs`" in this
file names the class; a method's body is in the section file named for it.** No handbook moved and
`data/SYNC.json` is untouched; no ruling.

Cleared 2026-11-04 (the check engine's parts, system 0.10.1; the eleventh of the architecture
recommendations): `module/dice/check.mjs` (1,206 lines) split along its own groups into
`module/dice/check/` (`modifiers`, `dialog`, `card`, `position`, `strike`), `SwCheck` the facade
with `roll`, `resolveAgainst` and every public static, so no caller moved; `check.mjs` 642 lines.
Checked with the die pinned (`CONFIG.Dice.randomUniform` constant): preview totals, three
dialogs' HTML and eight cards with their flags diffed before and after. No handbook moved and
`data/SYNC.json` is untouched; no ruling.

Cleared 2026-11-04 (the character model's passes, system 0.10.1; the tenth of the architecture
recommendations, whose Item half was the second): `SwCharacterData`'s nine derived-data passes,
now exported functions over the model in `module/data/character/` (`constellations`,
`attributes`, `armor`, `defenses` with the stance, `wind`, `vigor`, `offense`, and `shared` for
the Arms Wound penalty and the Evade availability the adversary uses too), each headed with what
it reads and writes; `prepareDerivedData` the one place the order lives; the class keeping its
schema, base data and public methods; `actor.mjs` 833 lines from 1,384; the shared base
`SwActorData` untouched, since it already was the shared layer. Checked by diffing every Actor's
full derived data and public-method answers before and after in the running world. No handbook
moved and `data/SYNC.json` is untouched; no ruling. **The next handbook sync lands in the pass
named for the rule** (Wind in `wind.mjs`, Vigor in `vigor.mjs`).

Cleared 2026-11-04 (a Maneuver the system implements is an Action first, system 0.10.1; the
eighth of the architecture recommendations, Mike's own: "Actions like Recenter should be an
Action first, and a Macro second"): `module/documents/maneuvers.mjs`, the table of Maneuvers the
system implements keyed by the slug of the plain name (`recenter` runs `SwActor#recenter`;
`raise-a-shield` raises the held shield through its own method, warning with
`STARWROUGHT.Actions.noShieldHeld` when none is held), asked first by `SwItem#use` for an action
Item; the Recenter Macro now uses the Recenter Item from the Actions pack for each selected token
and runs the method directly while the row is not enabled; the sheet and card buttons unchanged.
Through 0.10.0 the Recenter and Raise a Shield Maneuver Items, used, posted a card and did
nothing. Checked live with temporary world Items named as the rows are (Zones closed, Bind ended
both sides, shield raised and lowered, the no-shield warning, a near-miss name falling back to
the card, the Macro's fallback). Enabling the two rows in `data/maneuvers.xlsx` stays Mike's. No
handbook moved and `data/SYNC.json` is untouched; no ruling.

Cleared 2026-11-04 (the automation framework's review, system 0.10.1; the seventh of the
architecture recommendations, an outside review written against 0.9.0): its largest finding, an
unspecified hook contract, had closed in 0.10.0; four confirmed findings fixed: the self-test's
unknown-kind word is `not-a-real-kind` (a constant, with a check that no kind takes it), never a
real kind's name; `module/rules/syntax.mjs` holds `RuleSyntaxError`, `splitArgs` and `keyValues`
and imports nothing (`errors.mjs` renamed and grown), so a kind file imports from it and the
config and never from the grammar or the registry, and the self-test imports the `bonus` file
first to prove no circle; the grammar's `plainData` refuses a kind's data that is not JSON-plain
(NaN, a function, a Date, a cycle) as the kind's bug with the path, and drops undefined as JSON
does; and `module/rules/README.md` states the two hook-point categories (calculated, answering
with data on any client; triggered, defined with the first such kind with its one executing
client, event identity and failure rule) and the stale-parse policy (no version on a rule, the
text is the version). The rest of the review waits for the first triggered kind (ruling 119).
No handbook moved and `data/SYNC.json` is untouched; no ruling.

Cleared 2026-11-04 (the Bind's pair-keeper, system 0.10.1; the sixth of the architecture
recommendations): the half of `canvas/bind.mjs` that wrote documents (the mirror pickup when the
writer owns one side, the elected writer, the sweep at ready), now `module/documents/bind.mjs`
with `registerBindSync` beside `registerBind` in `starwrought.mjs`; `canvas/bind.mjs` only draws;
the mirror table and the uuid resolver defined once there and imported by `documents/actor.mjs` (since the actor split, `documents/actor/bind.mjs` and `actor.mjs`)
(whose `formBind` carried a copy of the table and whose static `resolveActor` now delegates) and
by the canvas. Checked live by forcing the pickup both ways with pairing off, a sweep over a
half-emptied pair, and the chain counted on the map. No handbook moved and `data/SYNC.json` is
untouched; no ruling.

Cleared 2026-11-04 (three of the apps, system 0.10.1; the fifth of the architecture
recommendations, which reviewed six): the seven context builders the character, adversary and
party sheets share, exports of `apps/actor-sheet.mjs` that two other sheets imported, now
`module/helpers/actor-context.mjs` beside `stance.mjs`; the synchronisation of
`apps/content-sync.mjs` (fetch, plan, apply, the copies, the card) now
`module/helpers/content-sync.mjs`, the window importing it and re-exporting the three entry
points so the 0.8.0 import path holds; the party sheet's five per-tab context builders, now plain
functions over the party in `module/apps/party/{roster,skills,road,loot}.mjs`, the 27 handlers
and the member hooks staying with the sheet (the feature behaviour was always
`helpers/party.mjs`). Not split, by the same review: `chargen.mjs` (the step logic is already
small methods; the point-slot engine is the complexity and is bound to the wizard's state),
`combat-prompt.mjs` and `item-sheet.mjs`. Checked by diffing every tab's rendered HTML of the
three sheets and the Sync content window before and after. No handbook moved and `data/SYNC.json`
is untouched; no ruling.

Cleared 2026-11-04 (the Item details tab split, system 0.10.1; the fourth of the architecture
recommendations): the 386-line `templates/item/details.hbs` branching eight ways, now a 7-line
dispatcher including `templates/item/details/<type>.hbs` by name through Foundry's `concat`, one
partial per Item type and three shared panels beside them (`aura`, written out twice through
0.10.0; `automation`, whose include sites are now the list of types that show it, so
`SwItemSheet.RULE_TYPES` and `hasRulesPanel` are gone; `physical`), all twelve registered in
`preloadTemplates`, which a new type must be added to; and the physical panel's "Worn or
wielded" checkbox on the derived `system.equipped`, which worked only by tripping the 0.4
`migrateCarryState` on every write, now a select on `system.state` (In hand, Worn, Packed;
`STARWROUGHT.Field.carryState`). Checked by diffing each type's rendered details HTML before and
after (identical but for that control) and exercising the select live. No handbook moved and
`data/SYNC.json` is untouched; no ruling.

Cleared 2026-11-04 (the rules constants split, system 0.10.1; the third of the architecture
recommendations): the one 1,166-line `module/config.mjs`, the most-changed file in the system,
now an 83-line barrel of explicit named re-exports over `module/config/`, twenty files, one
concept each (`system`, `attributes`, `proficiency`, `constellations` with the runtime registry,
`exchange`, `degrees`, `zones`, `sizes`, `weapons`, `load`, `recovery`, `advancement`, `party`,
`actions`, `movement`, `auras`, `items`, `conditions`, `modifiers`, `names`), every one pure at
module scope and headed to say so; the split refiled by concept rather than by the drifted
banners (the Exchange and the version stamp out of "Constellations", Load Strain and the Endure
Vigor bonus out of "Weapons", Wind, Fatigued and the helms out of "Movement", the Item types out
of "Auras"), renamed nothing and changed no value; `SYSTEM_VERSION` is in
`module/config/system.mjs` and the stamp checks read it there; `build_all.mjs` imports the barrel
and every file in plain Node and fails on a name a file exports that the barrel does not, or the
reverse, or a file that will not import; no file imports the barrel, so no cycle. Checked by a
node dump of all 108 exports (names, constants, function source, a call table) before and after,
identical but for the old file's line endings, and the live world's Item schemas, 38 Items' and
four Actors' derived data and the status effects, identical. **In this file, "`X` in
`config.mjs`" still means the barrel; the constant's own file is the concept's under
`module/config/`.** No handbook moved and `data/SYNC.json` is untouched; no ruling.

Cleared 2026-11-04 (the Item data models split, system 0.10.1; the second of the architecture
recommendations): the one 873-line `module/data/item.mjs`, now a 27-line barrel over
`module/data/items/`, one file per Item type (`constellation`, `talent`, `chassis`, `weapon`,
`armor`, `shield`, `gear`, `action`, each with a header naming the shared pieces it uses, no type
file importing another) and the shared pieces one concern per file (`base`, `cost`, `aura`,
`rules`, `physical`, `weapon-traits`), the review's single `shared-fields.mjs` declined because
each concern is a trio of fields, migration and prepare that belongs together and apart;
`weapon-traits.mjs` pure, so `assets/build_foundry.mjs` imports `splitTraits` from the system and
drops the copy it carried (pack sources byte-identical), and a build-time check of the Traits
column can use `parseWeaponTraits` without a second parser; the one-time Speed migration out of
the Item models into `module/data/legacy.mjs`; `helmPenaltyFor` with armor, where `actor.mjs`
imports it. Checked by recording every Item type's schema and 38 sample Items' full derived data
in the running world before and after and diffing (identical), `node --check`, `test_rules`, the
build, and a clean world load. No handbook moved and `data/SYNC.json` is untouched; no ruling.

Cleared 2026-11-04 (the stylesheet split, system 0.10.1; the first of Mike's architecture
recommendations from an outside review, each to be validated before any code moves): the one
2,947-line `styles/starwrought.css`, now eleven files, one per window, in the order `system.json`
lists them, each opening with what it owns, what it serves and what it builds on, with the map and
the rules in `foundry/starwrought/styles/README.md` (a file relies only on the files before it; no
selector list declared twice, `:root` excepted; every `.css` in the folder listed in the manifest);
the one stale-copy stamp, now one per file (`--sw-css-version-<name>`), read off
`game.system.styles` by `checkForStaleAssets` so the warning names the stale file; the stamp check
in `build_all.mjs` and `package_system.mjs` reading the manifest's list and `build_all.mjs` failing
on an unlisted stylesheet or a repeated selector list; and the four places where the old file's
order silently decided a rule, fixed: the Strike pills' 0.5.1 padding, dead behind the base rule,
now the one rule; `sw-choice` shared by the check dialog's options and the wizard's cards, the
options now `sw-dialog-option` in their own authored look and the cards keeping the size the
collision gave them, written down; `.sw-defense` once; the stance, wound and bind cards' accents,
dead behind the base card's `border` shorthand, now showing. The split was done by a script slicing
the old file by line range with a coverage assertion, the rule sets compared, and the computed
styles of 2,313 elements across nine open windows diffed before and after on the live system
(identical but for the pills and the pinned wizard size). Not done, Mike's call: whether the
wizard's card names should return to 14px (two lines in `chargen.css`), and whether to adopt
Foundry's cascade layers (the scrollbar block would have to stay out). No handbook moved and
`data/SYNC.json` is untouched; no ruling, the count stands at 124.

Cleared 2026-10-03 (the first rule kind, system 0.10.0): the empty registry, now one kind, `bonus`
(`module/rules/kinds/bonus.mjs`; `bonus: <value> <Type> to <Target> [if <Constellation> is
<Rank>]`, Mike's sketch made concrete, the rank test equality as he wrote it, the three type words
only with the retired words refused by name, the target a Constellation or a Maneuver by the
book's name; ruling 121); the framework reading nothing in play, now the `modifiers` hook point
(`ruleModifiers` in `module/rules/engine.mjs`), generic dispatch over every registered kind from
two existing passes, the check assembly and the Defense pass, so a later kind that wants the same
moment adds no engine code (ruling 124); a Maneuver-targeted bonus applied to a roll made from the
Maneuver's Item and offered unticked on any other check, never on an attack, a Defense or an
Initiative (ruling 122); a Maneuver whose check is enabled with no Constellation named, now a
Relevant Check that opens the picker carrying the Maneuver, set by the build from an Effect that
says "Relevant Check" (ruling 123; Aid ships with it set, the first shipped Maneuver document); the
grammar's parse context carrying a `resolve` from both its callers; `STARWROUGHT.Rules.none` and
the build summary's plurals; the self-test's bonus section; the recipe's step 5 rewritten for
generic dispatch. Also cleared the same day, by Mike's hand during the build: the never-committed
`data/actions.xlsx` and its one row. Mike moved Aid into the tracked `data/maneuvers.xlsx`
("Watching, Deceiving & Helping", row 9) with `Enabled? = Yes` and deleted `actions.xlsx`; the
converter said "'Aid' was actions.xlsx's and is now defined in maneuvers.xlsx, which wins",
`assets/actions.json` lists 40 actions from one workbook, and Aid ships for the first time under
the roster row's old document id, so a fresh clone now regenerates every action and the carry-over
rule has nothing to carry. Not done: Humanity's cell (Excel held `data/ancestries.xlsx` open; the
four lines are Mike's to paste, Known outstanding work, above), Aid's `_Tree Index` row (the
converter warns), any survey, any second kind, and adversaries, which roll flat. No handbook moved
and `data/SYNC.json` is untouched;
`Starwrought_Players_Handbook_v4.16.docx` stays on the shelf unsynced; the rulings (121 to 124)
are recorded in the 0.10.0 changelog entry. The next kind is the aura (Known outstanding work,
above).

Cleared 2026-10-03 (the automation framework, system 0.9.0): the Automation column with no grammar
behind it, now one grammar in one place (`foundry/starwrought/module/rules/grammar.mjs`, pure, so
`build_foundry.mjs` and the client parse a cell identically and the converter carries text only;
ruling 120) over an `Automation` column on every tree sheet as well as the action sheets; the cell
as data, one rule per line, `kind: arguments`, `#` a comment, parsed by the build into
`system.rules` on the Talent, action and Constellation Items, a line the grammar does not know
stopping the build naming the Constellation, the Talent and the line, and the same line typed into
a world Item saved and marked on the sheet, never thrown on (ruling 118); rule kinds as plug-ins
with one contract (`{ id, aliases, parse, summary, hooks }`, enforced by `registerKind` in
`module/rules/kinds/index.mjs`), the registry empty, each kind to be added one at a time with Mike
with its hook defined with it (ruling 119); the rules indexed on the character and the adversary at
prepare (`collectRules` in `module/rules/engine.mjs`; `system.rules { all, byKind, unknown }`;
`SwActor#rulesOfKind`), read by nothing yet; the Item sheet's Automation panel with its As read
list; `assets/test_rules.mjs` as the `test_rules` step of every `build_all.mjs` mode; the recipe in
`module/rules/README.md`; and `automation-plan.md` in the project root. Not done, by Mike's
instruction: the survey of the Talents, any rule kind, any engine hook. No handbook moved and
`data/SYNC.json` is untouched; `Starwrought_Players_Handbook_v4.16.docx` stays on the shelf
unsynced; the rulings (118 to 120) are recorded in the 0.9.0 changelog entry. The first kind is
the aura (Known outstanding work, above).

Cleared 2026-10-03 (the content loop, system 0.8.0): the stop, build, start and relaunch round
trip a content change needed through 0.7.5, because the LevelDB compile fails while Foundry holds
the packs open; now `node assets/build_all.mjs --content` (and `sync_content.cmd` for a
double-click): the spreadsheets converted, the web app and the viewer rebuilt, only the changed or
new plates rendered against the `.plates.json` sidecar, the pack sources written with
`flags.starwrought.contentHash` on every document and `packs/_source/index.json` over them, the
style check run, no compile, and handbook drift printed as a warning (ruling 115); and in the open
world **Sync content** (`module/apps/content-sync.mjs`; Settings > STARWROUGHT > Sync content,
`game.starwrought.syncContent()`, offered to the GM at load when the index's `build` differs from
`contentBuild`), a diff by id and hash shown as a plan before it is applied, stale system documents
deleted by name (ruling 116), and the characters' owned copies refreshed with `quantity`, `state`,
`raised` and `choice.value` kept (ruling 117). No handbook moved and `data/SYNC.json` is
untouched; `Starwrought_Players_Handbook_v4.16.docx` stays on the shelf unsynced; the rulings (115
to 117) are recorded in the 0.8.0 changelog entry. The automation framework is the next part.

Cleared 2026-10-02 (the Party Sheet, phase 4, system 0.7.5): the Downtime the plan's part 10
described, the last phase, now a panel at the foot of the On the road tab (Mike: "go ahead with
phase 4 too"): the days the GM gives as `system.downtime.days` on the party, an integer nothing
counts down (ruling 112); the three Downtime Activities printed from the Actions pack's Downtime
Mode folder with their Duration and Effect (`downtimeActivities` in `module/helpers/party.mjs`,
cached and cleared beside the Exploration ones), so a row added to the roster's `downtimeActions`
needs no code; Train per member through the shared `pickFlare` with no reason field, lighting the
pick through `toggleFlare(slug, true, { trained: true })`, whose card says "Flared by seven days'
training.", and recording `flags.starwrought.trainedAt { level, milestone, time }` on the
character, the control amber with "Train already used since the last Milestone" while the record
equals the member's count and refusing nothing (ruling 113; decision 14); Retrain and Provision
printing one line each saying they are done by hand (ruling 114). The book's "only once between
Milestones" counted for each character is one tracked cell in
`Starwrought_Players_Handbook_v4.15_downtime_proposal.docx` (the plan's handbook item 11), for Mike
to accept or reject. No handbook moved and `data/SYNC.json` is untouched; no data moved, so the
pipeline's outputs stand as 0.7.2 left them; the rulings (112 to 114) are recorded in the 0.7.5
changelog entry. The plan is built.

Cleared 2026-10-02 (system 0.7.4): the 0.7.3 question whether an Initiative rolled with Stealth
takes Load Strain, answered by Mike ("ALL active modifiers for any roll should be applied even if
that roll is used for initiative"): `SwCheck`'s Initiative assembly now carries everything the
Constellation's check does (the check adjustment, Load Strain on Stealth) before Initiative's own
terms, so a fresh Avoid Notice Initiative, the tracker's formula, the grid's cell and a kept road
roll all agree with the Stealth check (ruling 111, recorded in the 0.7.4 changelog entry). No
handbook moved and `data/SYNC.json` is untouched.

Cleared 2026-10-02 (the Party Sheet, phase 3's second cut, system 0.7.3): Mike's two sentences on
the On the road tab after 0.7.2 (the result of the rolls shown on the tab; a box to use that roll
when the GM Begins the Encounter), now the Activity's roll remembered on the character from the
`starwrought.check` hook (`system.exploration.roll`; `rememberActivityRoll` in
`module/helpers/party.mjs`), for a check in the Constellation the Activity rolls now and nothing
else, cleared by `setActivity` when the pick changes (ruling 108); the chip on the member's row
with the die and the time on hover, and Say the plan printing it; Begin the encounter asking the GM
first, one ticked checkbox per present member whose roll is in their Initiative Constellation and
whose Combatant has not rolled (`keepableRolls`), and keeping a ticked roll as Initiative as the
same die re-counted by the check engine's Initiative assembly with the Scouts' bonus and the
check's own typed extras in one pass (`SwCheck.previewTotal`), written with `setInitiative` and
named on the card (ruling 109); the record the roller's own write and public, the roll's card the record of the
die (ruling 110). No handbook moved and `data/SYNC.json` is untouched; no data moved, so the
pipeline's outputs stand as 0.7.2 left them; the rulings (108 to 110) are recorded in the 0.7.3
changelog entry.

Cleared 2026-10-02 (the Party Sheet, phase 3, system 0.7.2): the road the plan's parts 8 and 9
described, now the On the road tab: each member's Exploration Activity on the character
(`system.exploration`, written by its owner or the GM and said in one line, ruling 106); the
Activity data as two positional columns on the roster's `explorationActions` rows and the Avoid
Notice row, written by `build_foundry.mjs` onto the Activity Items under their old ids (rulings
103 and 104); the party's Travel Speed off the slowest member and the terrain, display only
(ruling 102); the Fatigued gate holding a member to Travel with the stored pick untouched (ruling
101); an Activity's own Roll through the member's check and Look Harmless's Requirements as a
warning (ruling 107); Say the plan; and Begin the encounter writing Initiative by Activity and the
Scouts' +1 Situation onto the Combatants and raising a Defender's shield, with every Initiative
roll in the system reading the flags, the character sheet's Roll Initiative among them (ruling
105; plan risk 10 closed). The checkbox dress (the Ask everyone dialog's tall pill) mended in the
stylesheet. No handbook moved and `data/SYNC.json` is untouched; the system runs ahead of the book
on four sentences and a strike, carried in `Starwrought_Players_Handbook_v4.15_on-the-road_proposal.docx`
for Mike to accept or reject; the rulings (101 to 107) are recorded in the 0.7.2 changelog entry.

Cleared 2026-10-02 (the Party Sheet, phase 2, system 0.7.1): the loot and the purse the plan's
part 6 described, now the Loot tab (embedded Items of the four physical types, `SwItem._preCreate`
refusing the rest) with the GM's Give to and Delete, a player's Take, and Give to the party, the
player's moves relayed to the active GM's client as `party:take` and `party:give` over the system
socket (`documents/party-socket.mjs`; destination first, source second, arrival order, the asker
from the server's stamp) and the character sheet's drop of a party Item moving the whole stack;
`system.currency` on the party with Split in copper; and Ask everyone on the Skills grid, one party
card with a Roll button per member and the Threshold hidden unless shown. No handbook moved and
`data/SYNC.json` is untouched; the rulings (96 to 100) are recorded in the 0.7.1 changelog entry.

Cleared 2026-10-02 (the Party Sheet, phase 1, system 0.7.0): the party sheet, planned in the v4.14
sync (ruling 89), now built as a `party` Actor type and sheet with the roster as a status board,
Begin session, Hero Point awards with a reason, the party's night, the Milestone award with its
preview and Take back, and the Skills grid; the Deferred Talent Point the book names in Table 4 and
the system lacked, now `system.deferred` on the character with a Spent control and a reminder on
the Flare card (ruling 94); the Flare dialog bound to the chat card, now the shared `pickFlare`
with the GM's reason on the lit card; `MILESTONES_PER_LEVEL` in the sheet, now in `config.mjs`;
and the three places a third Actor type would have met code written for two (Support's ally count,
`actorsIn`, the tracker readout), fenced. No handbook moved and `data/SYNC.json` is untouched; the
rulings (91 to 95) are recorded in the 0.7.0 changelog entry.

Cleared 2026-10-02 (the v4.14 sync, system 0.6.3): the Flare dialog listing every shipping
Constellation at once, now the Opened ones with a checkbox for the rest, and the sheet's
Constellations tab with no way to Flare an unopened Constellation, now its toolbar toggle (ruling
85); a Flare from the sheet going unannounced, now said in chat from either entry point (ruling 86);
every ranged weapon reading Agility, now the Composite trait (ruling 87); the Strike Attribute
question, verified as implemented (ruling 88); the party sheet question, answered and planned
(ruling 89); the Attended redline, accepted into v4.14, so the "data ahead of the book" bullet
closes; the Comfort row's lowercase "fatigued", now "You can sleep in it without increasing your
Fatigued value by 1." in the book and the roster (ruling 84); two slips mended in the edition
(ruling 90). The sync report records the rulings (84 to 90).

Cleared 2026-10-02 (the v4.13 sync, system 0.6.2): the third-round delay on the Wind check, now the
end of every round from round 1 (ruling 79, flagged to Mike in case the delay was meant to stay);
the v4.12 report's question on the Strain 1 or more clause, now the book's own words (ruling 80);
Fatigued clearing when the Combat is deleted, now ending only with ten minutes' rest, by the
Fatigued card's button or a night's rest (ruling 81, superseding 70); the armor-help question, now
the Attended trait on the Breastplate, display only (ruling 82); the Awareness Constellation
disabled, now shipping with its Root alone so every Defense ships (ruling 83). The sync report
records the rulings (79 to 83).

Cleared 2026-10-02 (the v4.12 sync, system 0.6.1): Mike's open question on the Wind check, answered
in the book (no Wind check when the Endure Threshold meets 10 + Load Strain, read live; the
inverted clause in his saved file corrected by the edition, ruling 74); the Wind bullet's own
Fatigued definition and the "once the fight is over" clause (ruling 75); Rage's "fatigued" in its
own sense, now the Wind condition's Fatigued raised by 1 in the Berserker cell (ruling 76, closing
73); the Endure Constellation disabled, now shipping with its Root alone (ruling 77). The sync
report records the rulings (74 to 78).

Cleared 2026-10-02 (the v4.11 sync, system 0.6.0): Load Strain on Evade and on every Might or
Agility Skill check; the boolean Fatigued and its −1; Endure relief starting at Expert; the
Calling's Vigor per level, now Opening Vigor; the web app's relief table, back to the book's
Trained 1 to Legendary 4. The sync report records the rulings (67 to 73).

Cleared 2026-09-28 (the v4.10 sync): the check formula's level term, the ÷ 3 divisor and the
1/5/13/19 rank gates everywhere downstream; the Multiple Attack Penalty and its `trackMap` setting;
Hit Points, Stride, the three-action turn and the reaction slot; the Weapons Constellation, now
Melee and Ranged with the Combat Styles as their children; the four-Defenses grant at creation; the
numeric Wounded value; the web app's Endure relief table (wrong since v3.2); the converter's glyph
normaliser and the plate renderer's missing ⓿; the Task-level Threshold table; and the roster's
Postures table, now the Reaction table. Loose and Move moved from Archery to Ranged.

Cleared 2026-10-01 (the v4.10 review, 40 findings): a Reaction Strike reading the target's stance;
Counter answering ranged attacks; the Bind offered for unbindable attacks and keyed on the wrong
weapon; the Speed ÷ 4 heuristic running on every load; the Zone-bonus double count in
`zoneProtection`; movement reading the stored Speed instead of `moveSpeed` and Speed 0 as 6 (now
Crawl); the lone combatant's round reset; Intercept offers coupled to `trackActions`; the app's
ungated parent pool and its silent drop of Loose and Move; the sheets' clipped and dropped text;
the plates' glyph-blind Requires matching, bare "0" and stale Weapons plate; the Activities printed
as ⓿; and the `data/README.txt` categories and Golarion example. The sync report records the
rulings (51 to 59).

Cleared 2026-08-27: the de-Paizo pass (cultures are now Serrovane and Kestrel Reach); the stale
`build_phb.js`, now a data-driven compendium builder; the missing and orphaned constellation plates;
the `Save`/`Heritage` category names; the converter's cp1252 crash and the matching mojibake in the
plate renderer; the character sheet's three-Defense layout. The 8-vs-10 Combat Styles table and the
three `TBD$$$$$` background descriptions were fixed by v3.1.
