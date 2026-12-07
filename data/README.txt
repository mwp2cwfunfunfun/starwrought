STARWROUGHT talent authoring
============================
Any number of .xlsx files in this folder: split them however you like (e.g. one per
category). NO WORKBOOK NEEDS A "_Tree Index" SHEET, AND NONE IS READ (0.40.0; Mike, 2026-12-02:
"remove the _Tree Index requirement ... Maintaining _Tree Index is an unnecessary recordkeeping
task"). A tab is what its own header row says it is, so adding a Constellation is adding a tab
and adding a Maneuver is adding a row. The converter merges every file; the same tree in two
files is a WARNING and the first one read stands; the same action in two files is an ERROR. A
workbook open in Excel (~$lock file present) is converted from its last saved version, with a
warning saying so.
  WHAT A TAB IS, read off row 1 (the first word of a header decides, in any column order):
    a Talent column                              a Constellation's sheet (Tree columns, below). It
                                                 then NEEDS Tier, Effect and Attribute columns: a
                                                 tab with a Talent column and no Tier is an ERROR,
                                                 not a tab of notes. (A tab with a Talent column,
                                                 an action's name column and no Tier is a sheet of
                                                 actions that names the granting Talent.)
    an Action, Activity or Endeavor column       a sheet of actions (ACTIONS WORKBOOKS, below);
                                                 "Action Type" is the Type column, not the name
    a tab named "<Tree> Lore"                    that tree's player-facing text (label | text rows).
                                                 The NAME decides before row 1 does, since a Lore
                                                 sheet has no header: a first label of "Talents"
                                                 or "Activity" is still Lore. Only a first row that
                                                 is wholly a header (Talent, Tier and Effect) makes
                                                 a tab of that name a Constellation, "Sea Lore" say
    Backgrounds, Languages                       known by the tab's name, as ever
    Conditions                                   the Conditions workbook, as ever
    Weapons, Armor, Shields, Ammunition          the equipment workbook, as ever
    About, and a _Tree Index left in a workbook  ignored, in silence
    anything else                                ignored, with ONE WARNING that names the tabs
  A HIDDEN TAB IS READ LIKE ANY OTHER: hiding a tab in Excel does not take it out of the build.
  To park a Constellation, set Enabled? on its Root, or move the tab to a workbook outside data/.
  A WORKBOOK NAMED talents_<what> OR actions_<what> IS NEVER THE EQUIPMENT OR THE CONDITIONS
  WORKBOOK, whatever its tabs are called: a Constellation's tab may be named Weapons or
  Conditions, and a tab of those names with no Talent column there is said in the one warning.
  A CONSTELLATION NEVER LEAVES THE BUILD IN SILENCE. Its tab is the only thing that says it
  exists, so the converter guards the two slips that would lose one: a row typed above the header
  row (the header must be row 1) and a Talent header renamed on a sheet that still has its Tier
  column are both ERRORS that name the tab; and every Constellation of the last build that no
  tab is read as now is named in a WARNING ("constellations: 1 Constellation of the last build is
  on no sheet now ..."), as the actions of the last build are. A tab you deleted or renamed on
  purpose is named there once, on the build that takes it out.
  WHAT THE INDEX USED TO SAY, and where each fact is now:
    which tabs are trees        the tab's header row (above)
    the tree's name             the tab's name ("Lore (LORE_NAME)" is the Lore template)
    the Category                the WORKBOOK'S NAME (THE WORKBOOKS' NAMES, below)
    the Key Attribute           the Root row's Attribute cell (Tree columns, below)
    the Parent of a group       a Parent column on the tree's sheet, filled on the Root row
    the order of the trees      the order of the tabs, workbook by workbook
    an action's Type            the row's own Type cell
    the chassis, the blurb      the Root's Automation blocks, and the Lore sheet's Summary row
  The four workbooks that still had an index when it went (talents_combat_styles, talents_defenses,
  talents_magic, talents_martial) were brought across ONCE by assets/migrate_tree_index.py: it
  wrote each index's Primary Attribute into the Root row's blank Attribute cell, added the Parent
  column, wrote the Reactions' Automation cells, and removed the tab. It is a one-time tool: a
  dry run by default, --write to save (after a copy to backup/pre-0.40.0/), and it refuses a
  workbook open in Excel or one whose index says something a sheet cannot hold.
THE WORKBOOKS' NAMES (Mike, 2026-11-15; system 0.30.0)
  A talent workbook is talents_<what>.xlsx and an actions workbook actions_<what>.xlsx:
    talents_ancestries, talents_cultures, talents_callings, talents_skills, talents_defenses,
    talents_combat_styles, talents_magic, talents_martial (weapons.xlsx until the rename);
    actions_basic, actions_origin, actions_skill (Mike's three since 2026-11-20; they were
    actions_maneuvers, actions_activities and actions_endeavors until then), and
    actions_calling (2026-12-06: the Maneuvers the Callings' Talents grant), and
    actions_martial (2026-12-06, 0.53.0: the Maneuvers the Melee and Ranged Talents grant).
  backgrounds.xlsx, languages.xlsx, equipment.xlsx and conditions.xlsx kept their names.
  THE NAME OF A TALENT WORKBOOK DECIDES THE CATEGORY OF ITS CONSTELLATIONS (0.40.0; it was the
  index's Category column until then), read with the talents_ prefix removed:
    ancestries -> Ancestry     cultures -> Culture     callings -> Calling     skills -> Skill
    defenses -> Defense        martial (or weapons) -> Weapon                  magic -> Magic
    combat_styles -> Combat Style
  A workbook that holds Constellation sheets under any other name is an ERROR that lists these
  names: rename the file, or move the sheets. A COPY LEFT IN data/ ("talents_skills - Copy.xlsx")
  is such a workbook, and the message says it reads like a copy: move it out, every workbook in
  this folder is read. An actions workbook, backgrounds.xlsx,
  languages.xlsx, equipment.xlsx and conditions.xlsx are told by what is in them, so their names
  decide nothing. Older notes in this file and in the changelog name the files as they were then.

THESE WORKBOOKS ARE THE ONLY SOURCE FOR TALENTS AND MANEUVERS (Mike, 2026-11-15; PHB v4.25)
  "I removed ALL Talent details in Chapter 6 as well as ALL of the Maneuver details from Chapter 8
  from the PHB; it is a lot of work to keep it consistent with the talent spreadsheets in the data
  folder. Once all of the spreadsheets are finalized, I will use them to build that part of the
  PHB." So what a Talent, a Maneuver, an Activity or an Endeavor says is whatever its row here
  says: there is no handbook text for it to disagree with, a change to a row is the content loop's
  and never a handbook sync, and no handbook redline is proposed for one. The handbook is still
  the word for the general rules and for the tables it still prints (the Traits tables, Chapter
  3's creation tables): where a sheet restates one of those and the two disagree, the handbook
  wins and the sheet needs a pass. (The Conditions table is no longer one of them: since
  2026-11-18 conditions.xlsx is the only source for a Condition, THE CONDITIONS WORKBOOK below.) SINCE 2026-11-15 THE SAME HOLDS FOR
  EQUIPMENT: Mike took the Armor, Shield, Melee Weapon and Ranged Weapon tables out of Chapter 5
  ("This section will be populated from the Spreadsheets in the StarWrought data folder"), so
  equipment.xlsx is the only source for a weapon, a piece of armor, a shield and ammunition. The
  Weapon Traits and Armor Traits tables are still the book's. A new Maneuver that a
  rule in the book names (Roll Over, for Supine) is a row here, not a paragraph there.

THE CONDITIONS WORKBOOK (Mike, 2026-11-18; system 0.33.0)
  "can we build a conditions.xlsx that includes every condition, and the automation effects (if
  any) of it?" conditions.xlsx is the ONLY source for what a Condition says and does. The system,
  the web app, the compendium and the Rules Reference journal all read it. It was first filled
  from the handbook's Conditions table (22 rows, Supine among them) plus the four Conditions the
  system has and the table does not (Concealed, Hidden, Undetected, Dead); from here on the sheet
  is the word, and the handbook's table is Mike's to keep or to take out of the book.
  One sheet, Conditions, one row for each Condition (an About sheet is ignored). Columns, first
  word of the header:
    Condition    its name ("Frightened"). The table's suffix reads too ("Frightened N", "Exposed
                 [Zone]", "Bound [X]") and is put back from Takes wherever a table is printed.
    Takes        blank, N (a value: Frightened 2), Zone (the system's own only: Exposed, and
                 since 0.40.1 Critically Hit), or X (a creature).
    Description  one line of flavor, as on a talent sheet (0.35.0). Shown in italics above the
                 Effect in the Rules Reference journal and in the Condition's tooltip on a sheet.
                 May be blank.
    Effect       the rules text players read: the tooltip on the Condition's row of a sheet and on
                 the token's hover card, and the reference tables. REQUIRED under this name since
                 0.35.0 (through 0.34.0 this column was headed Description): a sheet with no Effect
                 column stops the build, which will not guess which text a lone Description holds.
                 [X] (0.35.1): on a row whose Takes is X, write [X] where the name of the creature
                 the Condition is about should appear ("[X] Controls your weapon"). The sheet's
                 tooltip and the token's hover card print the name (the Bind partner for Bound,
                 Controlled and Controlling; whoever applied it for any other row; "that creature"
                 when nobody is named). The reference tables print [X] as typed. A bare X is only
                 a letter. The Description cell reads [X] the same way.
    Includes     other Conditions this one also counts as, comma separated. Prone: Off-Guard. A
                 creature is Off-Guard once, however many ways it got there. "Off-Guard against X"
                 means only against the creature that put this Condition on, and needs Takes = X.
    X counts as  (0.48.0; optional) on a row whose Takes is X: Conditions the creature X counts as,
                 against whoever has this Condition to it, comma separated. Hidden and Undetected:
                 Wrong-Footed (the creature that cannot see you is Wrong-Footed to you, and so
                 Off-Guard against you alone). Includes says what YOU count as; this says what X
                 does. Read on the Concealed, Hidden and Undetected rows; on any other row the
                 cell is kept, does nothing, and the build says so. A name that is no Condition,
                 the row's own name, or a filled cell on a row whose Takes is not X stops the build.
    Automation   lines in the grammar, as on a Talent. A Condition's row reads CHECK, SKILL, ATK,
                 DEF and INIT, which act for whoever has the Condition (a character or an
                 adversary). CHECK with no target is EVERY ROLL AND THRESHOLD since 0.36.0 (Skill
                 checks, Initiative, attacks, Defenses), so Frightened can be the one line [EFFECT
                 CHECK: -N condition]; SKILL is the checks that are no attack and no Defense; ATK
                 and DEF are attacks and Defenses (Fatigued: DEF and ATK, two lines). One
                 Condition counts once on a roll: where two of a row's lines reach it, only the
                 stronger applies, and the build says which lines meet. A row
                 after IFT: may ask about the attack answered (RANGED, MELEE, BLOW, BLAST, BLIGHT,
                 BEGUILEMENT, TRAIT(...)), and, on a row whose Takes is X, about that creature:
                 IFT: X (0.48.0). [EFFECT DEF: 4 situation, evade; IFT: X] on Hidden is +4 Evade
                 against the one creature you are Hidden to, and nothing against anyone else. No
                 parentheses, never after IF:, never on an INIT line, never beside -N (a row takes
                 N or X, not both), and on a Condition's row alone (a Talent asks IFT:
                 EFFECT(<name>)). Only such bonus lines are read for one creature: a CANNOT, COST,
                 IMMUNE, MUST or COVER line on the Concealed, Hidden or Undetected row acts only
                 while the Condition is a status on the token (to everyone), and the build says
                 so. -N is the Condition's own value: [EFFECT DEF: -N
                 condition] on Frightened is -2 at Frightened 2. N/A is a row that needs none.
                 IMMUNITY TO A TRAIT (0.35.0): [EFFECT IMMUNE: TRAIT(Visual)] on Blinded,
                 [EFFECT IMMUNE: TRAIT(Auditory)] on Deafened. Whoever has the Condition is immune
                 to anything with that trait: a Maneuver used on it puts nothing on it, an attack
                 or a spell deals it no damage, and Foundry says so and goes on. One trait to a
                 line, nothing after it, and on a Condition's row alone for now. Separate traits
                 on a Maneuver are each enough (Calm Animal: Auditory, Visual); one trait written
                 "Auditory or Visual" (Captivate) needs both.
                 A COST RAISED BY A TRAIT (0.37.0): [EFFECT COST: 1; IF: TRAIT(Concentrate)] on
                 Heedless. While a creature has the Condition, a Maneuver that carries the trait
                 costs that many more actions (a cost that reaches three is Prepared). A whole
                 number from 1 to 6, one trait named by one word, and on a Condition's row alone
                 for now. SINCE 0.53.0 IT REACHES EVERYTHING THAT COSTS ACTIONS (Mike: "Heedless'
                 extra action should always apply to all maneuvers with the Concentrate trait"):
                 a Maneuver's row, a Strike with a weapon that carries the trait, a Cast of a spell
                 that does, a Reaction or a Posture whose Talent does, a drag whose row does, and
                 Reload, Raise a Shield, the visor, a draw and Gain Control by their rows. A row and
                 the Maneuvers it performs are raised once together. Pass is never raised.
                 A DEFENSE TAKEN AWAY (0.38.0): [EFFECT CANNOT: evade] on Grabbed. Whoever has
                 the Condition cannot answer an attack, or a Maneuver's check, with that Defense:
                 it is greyed out in the Combat window and struck through on the sheet. One
                 Defense to a line (evade, guard, endure, awareness), nothing after it, and on a
                 Condition's row alone for now. A Condition that counts as another inherits its
                 line: Restrained counts as Grabbed, so it needs none. A Defense rolled for its
                 own sake (a Wind check, Initiative) is not refused.
                 KINDS OF MOVEMENT TAKEN AWAY (0.45.0): [EFFECT CANNOT: movement] on Grabbed and
                 Supine, [EFFECT CANNOT: move, step, rush, leap, squeeze] on Prone. The kinds are
                 move, step, crawl, rush, leap and squeeze, with commas between; movement is all
                 six. There is no word for "all but": "all but crawl" is refused, and every kind
                 but a Crawl is the list Prone has. A Defense stays on a line of its own. In an
                 encounter a drag the Condition
                 forbids is refused ("Tess is Grabbed and cannot Move."), the ruler says so before
                 the drop, and Rush, Leap and Squeeze cannot be selected. A creature that can
                 neither Move nor Step Crawls if it may, which is Prone. The row leaves the
                 Maneuvers tab. Forced movement and the GM's own drag of a creature outside its
                 Opportunity still work, and outside an encounter no drag is refused.
                 ONLY SOME MANEUVERS (0.45.0): [EFFECT MUST: escape] on Restrained. The creature
                 may use only the Maneuvers named (commas between; Pass is always allowed and is
                 not written: "pass" in the list is refused). A name is the one its row of a sheet
                 of actions prints; a Reaction Talent or a Posture is no such row and cannot be
                 named. The full build warns when a name's row is gone, switched off, or is an
                 Activity or an Endeavor, since the creature could then use nothing but Pass.
                 Every other row leaves its Maneuvers tab. Used anyway, a Maneuver,
                 a Strike or a Cast goes ahead with a notice and a small "Not while Restrained"
                 card. Every kind of movement the line does not name is refused, and the creature
                 answers an attack with a basic Defense only (no Reaction, no Posture).
                 THE SWITCH IS FOR THE WHOLE SHEET: until a built sheet carries a movement CANNOT
                 or a MUST on some row, the system's own rules stand (Prone Crawls, Supine cannot
                 move). From the first such line the rows alone decide, so Prone and Supine then
                 stop only what their own rows say; the build warns when that is less than before.
                 COVER MADE BETTER (0.47.0): [EFFECT COVER: +1] on Taking Cover. The cover a
                 creature HAS against an attacker is that many grades better while it has the
                 Condition (a whole number, 1 to 3; "+1 grade" reads too; nothing after it):
                 Lesser to Cover, Cover to Greater, Greater to Total. With no cover against an
                 attacker it gives nothing. What cover a creature has is found or set on each
                 attack (a creature in the line, a raised tower shield, the GM's buttons) and is
                 never written in a cell. The Maneuver puts the Condition on:
                 [EFFECT APPLY: taking cover; UNTIL: movement or attack] on Take Cover's row.
                 The build warns of the line on a row that takes X (it is better against every
                 attacker) and of two COVER lines on one row (the largest alone counts).
                 A VALUE THAT DROPS (0.39.0): [EFFECT CHECK: -N condition; UNTIL: each round -1]
                 on Frightened. For each round that passes since the Condition went on, its
                 value falls by 1, and at 0 it is gone. Written after UNTIL: on ONE of the
                 row's CHECK, SKILL, ATK, DEF or INIT lines, on a row whose Takes is N (also
                 "each 2 rounds -1", "each round -2"). N is the Condition's one number: every
                 line that reads -N follows it down. A ROUND IS COUNTED FROM WHEN THE THING
                 GOES ON, never to the round's start or end: it has passed when the fighter
                 whose Opportunity it was begins their first Opportunity of the next round.
                 A raise starts the count again; lowering by hand does not. Only a fighter in
                 a running encounter is counted. A row with no such line (Stunned) cannot say
                 its drop yet.
                 THE SPEED ITSELF (0.49.0; Mike: "Slowed should do what is in the spreadsheet:
                 Your Speed has a -N condition penalty, reducing it by N feet. Reduce the penalty
                 by 1 each round."): [EFFECT SPEED: -N condition; UNTIL: each round -1] on Slowed.
                 On a Condition's row SPEED is the creature's Speed itself, in feet: a Move, a
                 Step, a Rush, a Leap, a Crawl, the ruler and the party's Travel Speed all follow.
                 It is taken off before the Legs' Wounds divide the Speed, and the Speed never
                 falls below 0. AT 0 THE CREATURE CANNOT MOVE AT ALL (0.49.1; Mike: "Speed 0
                 means no movement at all"): a drag at its Opportunity is refused, and it selects
                 no Rush, Leap, Squeeze or Sneak. At Speed 1 or more a Crawl is never less than a
                 foot. A whole number reads on
                 any row, -N on a row whose Takes is N, with UNTIL: each round -1 beside it and
                 nothing else: no IF, IFT, FOR or LIMIT. An adversary's typed Speed is never
                 changed; its sheet shows the number in effect beside it. SLOWED DOES ONLY WHAT ITS
                 ROW SAYS: the actions the system used to take each round are gone, with no
                 fallback. (On a Talent, SPEED is feet on a Move, as it always was.)
                 THE SYSTEM'S OWN CODE (0.49.0; Mike: "I also want to get rid of the SYSTEM column,
                 since we have [RESOLVE] grammar for this now"): [RESOLVE dying] on the Dying row.
                 The row of a Condition the system's own code runs may say so with a block that
                 names THAT ROW'S OWN CONDITION and nothing else. Sixteen rows take it. Ten are the
                 system's alone, and carry nothing else: Bound, Controlled, Controlling, Critically
                 Hit, Dead, Dying, Exposed, Preparing, Spent, Wounded. Six carry lines beside code
                 of their own, and keep their lines: Blinded, Concealed, Hidden, Undetected,
                 Fatigued, Unconscious. The block is A MARKER: it changes nothing in play, is NEVER
                 REQUIRED (a row without it is run exactly as before, and the build does not
                 complain), and is no line of the row. On any other row (Frightened, Prone,
                 Supine, Slowed: their rows say all they do) it is refused, and the message ends
                 with the one block that reads on that row, or says the row takes none. The build
                 prints one count: "conditions: 6 of 16 Conditions the system runs say so with a
                 RESOLVE block (without one, and run just the same: ...)". Two blocks on one row
                 stop the build.
    (System)     RETIRED in 0.49.0, and read by nothing. A sheet that still has the column builds,
                 with one warning that says to delete it. Which Conditions the system runs is the
                 system's own list; the block above is how a row says so.
    Listed?      Yes prints the row in the reference tables. A sheet without the column lists all.
    (Enabled?)   NOT A COLUMN OF THIS SHEET (Mike, 2026-12-05): every Condition ships to Foundry. Most
                 rows are Conditions the system's own code uses, so none can be left out the way a
                 Talent can. A column of that name is read by nothing, and the build says so.
    Icon, Notes  optional. Notes is yours (what the code still does for the row); never read, and
                 a sheet without the column builds the same.
  A NEW ROW MAKES A NEW CONDITION: its own status on the token palette, and a name every cell can
  write ([EFFECT APPLY: Supine], [VISIBLE supine]). The build prints NEW CONDITION: "<Name>" for
  each, every time, so a slip in a name is seen at once. A row deleted from the sheet is gone at
  the next build, except the Conditions the system itself has: the build refuses to go without
  one of those. THE ROW IS THE WORD: a row whose Automation cell is N/A (or blank) means the
  Condition changes no number, Off-Guard, Frightened and Fatigued included; the numbers the
  system had for those three come back only when this workbook cannot be read at all. The same
  holds for Grabbed and Evade since 0.38.0: with no CANNOT line on its row, Grabbed takes no
  Defense away, and the build says so.
  TWO ROWS DESCRIBE FOUR STATUSES EACH (0.40.1; Mike, 2026-12-02: "I have just made a condition
  called "critically hit"", Takes Zone): Exposed, and Critically Hit. The system keeps one status
  for each Zone (Exposed: Head, Torso, Arms, Legs; Critically Hit: Head, Torso, Arms, Legs), and
  each status MIRRORS its Zone: the system puts it on and takes it off with the Zone, and a
  status toggled on the token writes the Zone. Critically Hit goes on the Zone a Critical Hit
  strikes when it deals damage and comes off at a Recenter, or by the burst beside the Zone on a
  sheet. The row is  Critically Hit | Takes Zone | Automation [RESOLVE critically hit] (or N/A,
  or nothing; 0.49.0) : it holds the text and the icon for all four, and Exposed's is the same
  with [RESOLVE exposed]. Anything else in its cell stops the build (what a Critical Hit does to each Zone is
  the system's own: Arms -2 to attacks, Legs half Speed, Head no Reactions, Torso Off-Guard), and
  an Includes on it is read by nothing. Its Takes is printed as Zone whatever the cell says, with
  a warning when the cell says anything else. A SHEET WITH NO CRITICALLY HIT ROW STILL BUILDS, with one
  warning, and the four statuses then show the system's own text; a sheet with no Exposed row is
  refused, as it always was. A new Condition may not be named Exposed or Critically Hit, or
  begin with either.
  BUILD IT ALONE: double-click sync_conditions.cmd, or run
    node assets/build_all.mjs --conditions
  It converts conditions.xlsx ALONE, reads its cells, and writes assets/conditions.json and the
  roster's conditions block together; then the web app, the Foundry system's content and the
  style check on that one workbook. No other workbook is opened. Then Sync content in the open
  world, which reads the Conditions again on every connected client.
  A LINE IT CANNOT READ NO LONGER STOPS IT (0.45.0; Mike: "Skip unread lines, list them"). The
  line is listed after the build under CONDITION LINES NOT READ, does nothing in play, and shows
  red under its Condition on the Effects tab in Foundry; the row's other lines still act. The
  content loop (sync_content.cmd) does the same. A fault in the sheet's STRUCTURE still stops it
  and writes nothing (a row the system needs is missing, a name that cannot be written,
  "against X" on a row whose Takes is not X), and the full release build still stops on the
  first line that does not read.
  The workbook was scaffolded once by assets/make_conditions_xlsx.py, which refuses to run over it.
  The grammar's own account of a Condition's row is AUTOMATION_GRAMMAR.md, section 11.

ADDING CONTENT: the loop (Mike, 2026-10-03; system 0.8.0)
  EQUIPMENT ALONE (0.30.0; Mike, 2026-11-15, with the talent and action workbooks still being
  authored and unable to pass the loop below): double-click sync_equipment.cmd, or run
    node assets/build_all.mjs --equipment
  It converts equipment.xlsx ALONE (equipment.json and the roster's four equipment blocks),
  rebuilds the web app, writes the Foundry pack sources and runs the style check on that one
  workbook. No other workbook is converted, and no tree, action, background or language file is
  written. (The build report at the end still reads every workbook, read-only.) Then Sync
  content in the open world, as below. AFTER A SYSTEM UPDATE RESTART FOUNDRY FIRST: content is
  written through the code the world is running, and older code drops the fields it does not
  know. From 0.30.0 the sync refuses sources built for a newer release than the world runs; a
  world still on 0.29.0 or earlier does not, which is why the build's last line says it too.
  Add rows to a sheet, a sheet to a workbook, or a whole new workbook in this folder. Nothing
  else has to be told about it: a new Constellation is a new tab with the Tree columns and its
  Root row (in the workbook named for its Category, as the first section says), and a new
  Maneuver, Activity or Endeavor is a row with its Type cell on any sheet of actions (ACTIONS
  WORKBOOKS, below); weapons, armor and shields live in equipment.xlsx and nowhere else (EQUIPMENT
  WORKBOOK, below). Set Enabled? to Yes on anything that should ship to Foundry; the web app shows everything
  regardless. Save the workbook (leaving it open in Excel is fine: the last saved version converts).
  Then double-click sync_content.cmd in the project root, or from the project root run
    node assets/build_all.mjs --content
  It converts every workbook, rebuilds the web app Starwrought_App.html and the constellation
  viewer (reload the browser tab), renders the plate of a new or changed Constellation and prunes
  a gone one's, writes the Foundry pack sources with their content index, and runs the style
  check. It never compiles the LevelDB compendia (a running Foundry holds them open) and never
  stops for a newer handbook on the shelf: that is printed as a warning, because adding content is
  not a handbook sync.
  Then in Foundry, as the GM, in the open world: take the Sync content offer at load, or open
  Settings > STARWROUGHT > Sync content at any time. Read the plan (created / updated / deleted, by
  name), tick or untick "refresh the characters' copies" (an owned Talent or weapon takes the new
  text while keeping its quantity, carry state, raised shield and chosen option), and press Sync.
  Nothing restarts, and nothing already on a sheet changes its UUID.
  THE BUILD REPORT (0.20.1; Mike, 2026-11-08): every build_all.mjs run, this loop included, ends
  by writing build-report.xlsx in the project root: Summary (mode, outcome, what to do first),
  Issues (every finding with Severity, Where, the step's words and Claude's recommendation; filter
  by Severity: Error stopped the build, Fix is a cell or file to mend, Decision is yours, Note is
  accepted and said each run), Decisions (the standing questions, from assets/open_decisions.json
  plus the machine's), Red cells (every Automation line the grammar cannot read, with the cause).
  Open it after a build; close it before the next, or the report is written beside it with a
  date in its name.
  What the loop does NOT do: the handbook, the Constellation Compendium docx, the PDFs and the
  compiled packs on disk. Those belong to a release: close Foundry and run the full pipeline,
  node assets/build_all.mjs (the two paths are set out at the bottom of this file). Since 0.9.0
  the loop also reads the Automation column (Tree columns, below): a line the framework does not
  know STOPS the build, naming the Constellation, the Talent and the line, before the sources are
  written. The grammar is AUTOMATION_GRAMMAR.md in the project root (0.13.0: bonus, grant, aura
  and prevent, with the operators IF, FOR, WHILE, AGAINST, FIRST, ONCE, DIFFERENT, VISIBLE; 0.14.0:
  SEEN and IF(Trait=<Trait>)).

The tree (what the _Tree Index said until 0.40.0, and where each thing is written now):
  An unknown header on any sheet is WARNED about by name (0.13.0), so a renamed column is never
  silently dropped.
  Name: the tab's name. Category: the workbook's name (THE WORKBOOKS' NAMES, at the top). One of
  Skill, Defense, Weapon, Combat Style, Calling, Ancestry, Culture, Magic (v4.21: the five
  disciplines and their specialties, in talents_magic.xlsx).
  Key Attribute: the Root row's Attribute cell (Tree columns, below). Every tree needs one: a
  blank Root cell is an ERROR, and "TBD" WARNS on any tree and is an ERROR on a Skill, Defense,
  Weapon, Combat Style or Magic tree, which needs it as the untrained fallback.
  Traits: the creature traits the tree's chassis confers ("Human") are the Root's [TRAIT ...]
  block. They print on the web app's Ancestry card and the compendium docx's Ancestry table,
  and in Foundry on the Ancestry chassis (system.traits) and the character sheet's header, read off
  the Ancestry, Bloodline and Culture by name at render and never stored on the character.
  Parent (v4.10; a GROUP since PHB v4.21): names the Constellation this tree is a group of Talents
  within, in the Parent column of the tree's own sheet, on the Root row. A Combat Style names
  Melee or Ranged; a magical specialty (Flamecraft, Stormcraft, ...)
  names its discipline (Elementalism, ...). A tree with a Parent has NO rank of its own: every
  Talent bought in it counts once toward the parent's rank and feeds its Attribute once, its row
  in Foundry wears the parent's badge, and a Flare lit on it records the particular training. The
  parent's own Talents must still be bought. The converter writes group: true on such a tree and
  ERRORS on a Parent that names no tree, one that has a parent of its own, or a tree named as
  its own Parent.
  The Ancestry chassis (Vigor per level, Size, Speed, Senses, Traits, Natural Reach) is the Root's
  Automation blocks, [TRAIT Human][SIZE Medium][SPEED 6][VIGOR 8], read by parse_rules.mjs onto
  the "ancestries" block of roster.json, so the chassis is authored once, on the Root. Speed is
  feet per Move (a Human's is 6). The one-line blurb the app card, the compendium docx and the
  Ancestry chassis print is the Lore sheet's Summary row (0.14.0).
  A Calling's Training is its Root's [<Skill> trained] block (the index's Skills column until
  0.40.0) and its Opening Vigor the Root's [VIGOR opening N] block, which parse_rules.mjs carries
  onto the roster's hand-kept callings block (its third column; paid once, at 1st level, by your first Calling: Berserker 12,
  Ambusher 8, Hunter, Bravo and Weaponmaster 10; the v4.21 casters per their root texts), not
  Vigor per level. The Ancestry's Vigor stays per level; the two meet in Vigor = 10 + Opening
  Vigor + Ancestry Vigor × level (v4.21; the Endure Bonus to Vigor of v4.11 to v4.15 is gone).
  A Culture generates a record of the "cultures" block of assets/roster.json, as an Ancestry
  does of the ancestries block: one record per Culture tree, every one with its enabled flag
  (name, attribute, languages, blurb, lore, traits, tree), so hand edits to that block are
  pointless. Its languages are the Root's [LANGUAGE Common, Serrovine] block and its traits the
  Root's [TRAIT ...] block. The blurb the app card, the compendium docx and the Culture
  chassis print is the "<Tree> Lore" sheet's Summary row, and the Culture chassis's Special
  Ability in Foundry is its Root Talent's Effect; nothing parses the Effect prose for languages.
  A sheet named "<Tree> Lore" beside a tree's sheet (0.13.0) is the tree's player-facing text:
  label | text rows, no header row, in the order you want them read (Summary, About, If you
  want..., You Might..., Others Probably..., Physical Description, Society, Beliefs, Popular
  Edicts, Popular Anathemas, Names, as the Human Lore sheet has them). Rich text carries as the
  Effect column's does. An Ancestry's Lore shows on its compendium window's Description tab and
  under the highlighted card in Character Creation. A Lore sheet for a name that is no
  Constellation's sheet in the same workbook WARNS and is not read.

Tree columns:   Talent | Tier (T/E/M/L) | Root | Requires | Prerequisites | Description | Effect |
                Attribute (or Feeds) | Choice | Free Talent | Enabled? | Automation | Traits
                and, on the magic sheets only, the SPELL columns:
                Threat | Delivery | Range | Die | Damage | Targets | Quick | Focused | Committed | Defenses
                Retired (0.13.0), still read where a sheet has them: Aura (write "aura: 15ft,
                allies" in Automation instead; both on one row is an ERROR) and Grants (write
                "grant: 1, Calling"; the converter WARNS on a filled Grants cell, and a cell that
                disagrees with the line fails the build).
  Column ORDER does not matter; the first word of the header does.
  Traits (0.14.0, optional): the Talent's traits, comma separated as the action sheets' column is,
        written as system.traits on the Talent. Its one use so far: a spell Talent carrying a trait
        a defender's Automation rule names ("Fear" for the Torchbearer Human's Rally Aura,
        IF(Trait=Fear)). Nothing in the data carries Fear yet; the build WARNS, and the rule fires
        when the first Fear spell or adversary attack is authored.
  Attribute (0.13.0; "Feeds" through 0.12.0): the Attribute this Talent's point feeds. On a sheet
        headed "Attribute" a BLANK cell is an ERROR ("no Attribute cell should ever be blank",
        Mike, 2026-11-05); on a sheet still headed "Feeds" a blank inherits the Root's, until
        that sheet is renamed too. "TBD" WARNS on either.
        THE ROOT ROW'S CELL IS THE CONSTELLATION'S KEY ATTRIBUTE (0.40.0; the index's Primary
        Attribute until then): the untrained fallback, the Attribute a check in the Constellation
        rolls, and the word on its plate. So the Root's cell (Root = x) may NEVER be blank, on a
        sheet headed either way: a blank one, or a word that is no Attribute, is an ERROR naming
        the sheet. Every other row may still feed another Attribute (Armored Fighting's rows do).
  Parent (0.40.0, optional; the index's Parent column until then): on the ROOT ROW, the
        Constellation this tree is a group of Talents within (see Parent under The tree, above).
        A cell on any other row is ignored with a WARNING. A sheet with no Parent column, or a
        blank cell on its Root row, is a Constellation with a rank of its own.
  Spell columns (PHB v4.21, Spellwork): a row with a Threat is a spell, and the Foundry system
        gives its Talent the Cast ❷ / ❸ / ❹ buttons; a row without one is an ordinary Talent
        whatever else the sheet says. Threat is Blow, Blast, Blight or Beguilement (ERROR
        otherwise). Delivery is Zoned or Pervasive (ERROR otherwise; blank with damage WARNS, and
        Zoned is assumed). Range is "N ft" or "adjacent" (ERROR otherwise; blank WARNS). Die is
        "dN" (the spell rolls one such die per rank of the discipline, Trained 1 to Legendary 4; a
        Quick Cast one). Damage is the damage types, comma-separated ("fire", "force, cold"); a
        Die with no type WARNS. Targets is prose ("one creature", "every creature in a 3 ft
        line"). Quick, Focused and Committed are the three Cast texts, what the sheet and the card
        print for each; a spell with none of them WARNS. Defenses overrides the Threat's pair
        ("Evade or Endure"); blank, the Threat decides; a word that is no Defense is an ERROR.
        Nothing else is validated: an area, a push, a condition on a Hit, a summons or a healing
        line stays prose the card prints, as a Talent's Effect does.
  Automation (0.9.0; Fantasy Grounds' shape since 0.16.0, every line in brackets since 0.17.0):
        what the Foundry system should DO with the talent, in the grammar the system owns. THE
        REFERENCE IS AUTOMATION_GRAMMAR.md IN THE PROJECT ROOT (and, in Foundry, the Automation
        Grammar journal in the Rules compendium, built from it): every block and tag with an
        example, the components and conditions, the vocabularies, the book written out, what a
        rule does and does not do in play, and the build's messages. It is kept current with every
        change to the code, and the build fails when a kind, a tag, a component or a keyword it
        knows is not named there. In short, a line is blocks in square brackets:
              [TRAIT Human][SIZE Medium][SPEED 6][VIGOR 8]                the chassis, on the Root
              [REACH 2]   [REACH +1]                                      Natural Reach in feet (0.30.0):
                                                                          set on an Ancestry's Root, adjusted
                                                                          on any Talent; with no block it is
                                                                          the Size's (Medium 2)
              [LANGUAGE Common, Serrovine]  [SENSES Low-light vision]
              [Acrobatics trained]  [POINT Calling]  [POINT 2 Skill different]   points at creation
              [MANEUVER Steady the Line]  [TALENT Weapon Familiarity]  [CHOICE Weapon Group]
              [AURA 15 allies]                                            the ring on the map (preview-only until shown)
              [EFFECT CHECK: 1 condition, aid; IF: RANK(Origin >= trained)]   a typed bonus to a roll
              [EFFECT DEF: 1 situation, guard; IFT: BLOW; FOR: self+allies 0]
              [EFFECT IMMUNE: prone; LIMIT: encounter]                    an effect does not land
              [EFFECT MARK: enemies]                                      name one creature on use
              [EFFECT REROLL: diplomacy; IF: RESULT(critical failure)]    throw a check's die again
              [EFFECT IGNORE: terrain, mud, shallow water]                difficult terrain costs nothing
              [EFFECT USE: Presence, Origin, aid]                         a check made with other terms
              [EFFECT GIVE: 1 situation, chosen; IF: RESULT(success)]     on a MANEUVER'S row: what a result gives an ally
              [EFFECT ALTER: Aid.critical-failure; VALUE: nothing]        a talent changes what a Maneuver gives
              [EFFECT PERMIT: move; FOR: allies 0; LIMIT: round]          on a MANEUVER'S row: it lets an ally Move now
              [EFFECT CHECK: 2 situation, diplomacy; IF: CLAIM(when trading)]   the player's checkbox
        Blank lines are nothing, a line beginning with "#" is a comment, case never matters, one
        trailing period inside a block is tolerated.
        N/A MEANS NO AUTOMATION (Mike, 2026-11-15; system 0.26.1): type N/A alone in the cell of a
        row you have looked at and decided needs none. It is no rule and no error: the cell is an
        empty one to the pipeline (nothing reaches the Foundry Item), highlight_automation.py never
        paints it and counts it apart ("12 marked N/A"), and a blank cell stays what it was, a row
        not reached yet. A comment line that begins "# Not automated:" says what a row still
        does by hand (the skill sheets, 2026-12-05); it is skipped like any comment.
        n/a, NA, N.A., None and a lone dash read the same, bracketed or not
        ([N/A]). It is the whole line: N/A inside a block ([EFFECT N/A]) is still a mistyped
        effect. A cell that says N/A and also carries rules WARNS, and the rules are used.
        The converter copies the cell through as text
        and parses nothing; parse_rules.mjs parses it (below), and a line it does not know is an
        ERROR that stops the release build (node assets/build_all.mjs) naming the Constellation,
        the Talent and the line, before the sources are written. The content loop
        (sync_content.cmd, build_all --content) is LENIENT since 2026-11-07: the same line is
        listed under an AUTOMATION ERRORS banner and stored on its Item as an error, red on the
        Item sheet and skipped in play, so a half-authored sheet still builds. The same line typed
        into a world Item's textarea in Foundry saves and is marked the same way. The action
        sheets take the same column. A bare effect line ("IMMUNE: prone; LIMIT: encounter" with no
        [EFFECT ...]) is refused in a cell since 0.18.0 (it is the sheet's custom effects field's
        form alone); the 0.13.0 operator form ("bonus: +1, Condition, Aid, IF(Origin=Trained)") and
        the 0.10.0 prose form are refused, the message naming the document's map to the new shape.
        An AURA block may carry its effect after a semicolon (0.18.0), the ring as the effect's FOR:
              [AURA 15 allies; DEF: 1 situation; IF: SEEN; IFT: TRAIT(Fear); LIMIT: round]
        USE (0.21.0; rulings 215 to 222) lets a check made from a Maneuver's own row be rolled with
        another Attribute and another Constellation's Proficiency Bonus. Exactly three descriptors,
        [EFFECT USE: <Attribute>, <Constellation>, <Maneuver>]:
              [EFFECT USE: Presence, Origin, aid]     Presence and the Origin's Proficiency Bonus
              [EFFECT USE: same, Origin, aid]         the Proficiency Bonus alone
              [EFFECT USE: Presence, same, aid]       the Attribute alone
        The Attribute is might, agility, wits or presence; the Constellation is Origin, a Skill or a
        Defense (a Maneuver, a Lore and a group are refused); "same" in either place is the term
        this check would use without this line, and "same, same" is refused. The third names a
        MANEUVER by its row's name, never a Constellation, a Defense or a scope word, since a USE
        never means every check. It takes IF: RANK(...) and LIMIT: alone. In Foundry the swap is
        offered in the roll dialog only when the roll is made from that Maneuver's Item, ticked
        when its total is strictly higher, one to a roll; checks only, characters only; the line
        has On / Skip / Off on the sheet's Effects tab.
        ALTER (0.22.0; rulings 223 to 230) is a talent's change to one property of what a Maneuver
        GIVES another character (the GIVE lines on the Maneuver's own row; see the action sheets,
        below): [EFFECT ALTER: <Maneuver>.<property>; VALUE: <value>].
              [EFFECT ALTER: Aid.beneficial-duration; VALUE: recipient opportunity 2]   Patient Assistance
              [EFFECT ALTER: Aid.critical-failure; VALUE: nothing]                      Sure Assistance
        The properties read are duration and beneficial-duration (VALUE a window: giver opportunity,
        recipient opportunity <N>, encounter) and the four results, critical-success, success,
        failure and critical-failure (VALUE nothing). Any other property is refused as not read yet.
        There is no PRESERVE: an ALTER changes one property and leaves the rest. A GIVE line in a
        talent's cell is refused: it belongs on the Maneuver's row.
        ALTER also reads the property movement (0.24.0; rulings 239 to 244), with the one value
        step, for a Maneuver whose row carries a PERMIT line (the action sheets, below):
              [EFFECT ALTER: Move Together.movement; VALUE: step]                       Coordinated Footwork
        A drag within half Speed made as part of that Maneuver is then a Step for both movers.
        There is no APPLY: and no choose(...): the one line covers both.
        ALTER also reads the property limit (0.25.0; rulings 245 to 251), with the value round or
        encounter, for a Maneuver whose row carries a LIMIT: (the action sheets, below):
              [EFFECT ALTER: Pay It Forward.limit; VALUE: round]                        Reciprocal Effort
        It REPLACES the row's own limit and never adds a use; a row with no LIMIT: stays unlimited.
        Write the word alone: "owner round" is refused, since a limit is always its owner's.
        RED CELLS (2026-11-08; Mike: "highlight those cells in red"): python assets/highlight_automation.py
        paints every Automation cell the grammar cannot read, and every Effect cell whose
        @Maneuver[Name] names no row, solid red (FF9999) with a cell comment giving the grammar's
        message for each bad line and WHY: mis-typed (with the nearest name when one is close), no
        kind yet (the grammar has no word for what the line asks), or not yet readable (the cell is
        right but the tab it names is one the converter does not read: no Talent header and no
        Action, Activity or Endeavor header). It reads every workbook by the converter's own rule
        for what a tab is, so a workbook with no index is checked like any other (0.40.0; through
        0.39.0 such a workbook was skipped whole). It writes automation-cells-report.md in the project root with the
        same list, the kinds the cells ask for, and the data-shape notes. Fix the cell and run it
        again: its own red and comment go, and a yellow of yours underneath is put back. It reads
        the workbooks directly through assets/lib/parse_cells.mjs (the system's parser and the
        build's resolver), so it works while the converter is refusing to write; --dry-run reports
        without writing; a workbook open in Excel is reported, not written. Not a pipeline step.
        THE ONE PARSE (0.16.0): node assets/parse_rules.mjs runs right after the converter, in
        every pipeline mode, and parses every Automation cell once (tree sheets, action sheets,
        the Backgrounds sheet) with the system's grammar, writing the parsed `rules` beside
        `automation` in trees.json, actions.json and backgrounds.json for every consumer; a line
        it does not know is the ERROR described above, raised there (an error entry on the Item
        under --lenient), and a line the grammar warns about is a WARNING naming the cell. The
        converter, likewise, lets a build through a restructure in progress (2026-11-07): the same
        Maneuver on two sheets of one workbook is a WARNING and one row stands (an enabled row
        over a disabled one, else the earlier sheet), and a tree on a sheet of two workbooks is a
        WARNING with the first workbook's standing; an action in two WORKBOOKS stays an ERROR. The
        same step reads the Root Talent's feature lines
        ([VIGOR 8], [SIZE Medium], [SPEED 6], [SENSES Low-light vision], [TRAIT Human],
        [LANGUAGE Common, Serrovine]; a Calling's [VIGOR opening 12]) onto the roster's ancestry,
        culture and callings records. THE ROOT'S BLOCKS ARE THE ONLY SOURCE OF THE CHASSIS SINCE
        0.40.0: the index columns that once said the same (Vigor or HP, Size, Speed, Senses,
        Traits, Languages, Skills) went with the index. An Ancestry Root with no [VIGOR n] block
        is an ERROR (the Ancestry cannot be built); with no [SIZE ...] or [SPEED n] block Medium
        and 6 ft are assumed with a WARNING; a Culture Root with no [LANGUAGE ...] block WARNS
        and grants no language. The tree sheets' Choice and Free Talent columns are RETIRED,
        read with one warning per sheet, and a filled cell that disagrees with the Root's block
        is an ERROR naming the column (the Grants column's precedent). It also expands @Maneuver[Name] in any Talent's or
        Background's Effect into the named Maneuver's block (name and cost glyphs, Trigger and
        Requirements when the row has them, then its Effect) from the matching row of the actions
        workbook, keeping the text as written as `effectSource`; a name that is no row is an ERROR.
        Its last line counts what it did: "rules: N rules on M cells (K kinds in use), L legacy
        cells warned; chassis: facts from X roots; markers: Y expanded".
  Enabled? (Mike, 2026-10-01): "Yes" (any case) means the talent ships to Foundry; blank, "No" or
        anything else means it does not. A sheet WITHOUT the column is wholly enabled: a missing
        column means the sheet has not been curated yet, not that it is all off. A constellation
        is enabled when its root (the "x" row) is, since a constellation exists in play when its
        Root does. The converter keeps EVERY row and writes enabled: true|false on each; Foundry
        (the play surface) ships only the enabled rows, while the web app, the compendium docx and
        the plates still show the whole book. It WARNS on an enabled talent under a disabled root,
        and on an enabled talent whose Requires or Free Talent names a disabled talent.
  Choice: a build-time pick the talent demands, written as WHAT is chosen ("Weapon Group",
        "Weapon Group or Technical Weapon"). The Foundry system turns it into a picker when the
        talent is taken and remembers the answer, which is what gives the talent its effect.
        Only for picks made ONCE when the talent is bought; per-use picks (a Zone, a target,
        a Defense) need nothing here. Two talents in the book qualify.
  Free Talent: a talent this one hands over outright, no point spent. May name a talent in
        another constellation (Drilled hands over Weapon Familiarity, which is authored in
        Melee). The converter ERRORS if it names no talent anywhere in the book.
  Root: "x" marks the constellation root, "h" marks a bloodline root (Ancestry trees only).
        EVERY tree needs exactly one "x", identity trees included, even though their roots are
        granted by the chargen choice rather than bought.
  Requires: comma- or "or"-separated talent names, which must exist in the SAME sheet.
  Prerequisites: free prose for narrative gates ("Raised in Serrovane"), not validated; and, on
        a sheet with NO Requires column or an EMPTY one (the Human sheet since 0.13.0; Mike: "the
        Prerequisites column is the one that should have been used in the first place"), the
        requirement too: each comma- or "or"-separated piece that names a Talent of the same
        sheet becomes a Requires, and the rest stays prose that still prints.
  Grants (retired 0.13.0): write "grant: <N>, <Scope>" in Automation (AUTOMATION_GRAMMAR.md). A
        filled cell still reads this release, WARNS, and must agree with the line.
  Action glyphs go in the Talent NAME, not the Effect, in the v4.10 symbols: ❶ ❷ ❸ (one to three
  actions, up to ❻), ⓿ (free), ↺ beside a cost for a Reaction: "Second Wind ❶", "Battle Cry ⓿↺",
  "Parry ❶↺", "Double Slice ❷". A range is "Strike ❶ to ❸" or "Disarm ❶ or ❸". The v3 glyphs
  ◆ (one action per diamond) and ◇ (free) still convert. Requires-matching strips trailing
  glyphs, so Requires "Kip Up" matches the talent "Kip Up ❶".

BACKGROUNDS (backgrounds.xlsx)
  The "Backgrounds" sheet holds one Background per row. Columns (first word wins, order free):
    Background | Description | Effect | Enabled? | Automation | Rarity | Skills | Lore
  Automation (0.16.0) is the tree sheets' column: the Background's Training is its
  "[Athletics trained][Acrobatics trained][Lore trained]" lines, which the Foundry chassis reads as
  its grants. Skills (comma-separated constellations) and Lore are the retired way of saying the
  same and still read where a sheet has them. Enabled? works as on a tree sheet: "Yes" ships the Background to Foundry, anything
  else keeps it out, and a sheet without the column ships every row. Every row is still written
  to assets/backgrounds.json with its flag. The converter WARNS when an enabled Background grants
  a Skill whose constellation root is disabled, since that Training point has nowhere to land.

ACTIONS WORKBOOKS (actions_basic.xlsx, actions_origin.xlsx, actions_skill.xlsx, actions_calling.xlsx, actions_martial.xlsx; PHB v4.24's three kinds)
  A SHEET OF ACTIONS IS ANY TAB WHOSE ROW 1 HAS A NAME COLUMN headed Action, Activity or Endeavor
  ("Action Name" reads; "Action Type" is the Type column and never the name), in any workbook
  (0.40.0; through 0.39.0 a workbook needed a  Name | Type | Category  index to be read at all, so
  Mike's three workbooks of 2026-11-20, which have none, were skipped). Any number of workbooks
  are read; the same action in two of them is an ERROR, a duplicate on
  two sheets of ONE workbook is a WARNING (an enabled row beats a disabled one, else the earlier
  sheet stands), and a sheet named "About" is skipped as notes for the author (as in the equipment
  workbook). One action per row. Columns (first word wins, order free):
    Action (or Activity, or Endeavor) | Cost | Traits | Type | Constellation | Prerequisites |
    Requirements | Trigger | Frequency | Range | Target | Duration | Movement Speed | Category |
    Check | Initiative | Description | Effect | Automation | Aura | Enabled?
  Type is the row's own Type cell (Maneuver, Talent Maneuver, Activity, Endeavor), in the column
    whose header contains "type" ("Type", "Action Type"; "Category/Type" is the Category). A row
    with NO Type cell is typed from its sheet with a WARNING naming it (Activity or Endeavor when
    the name column or the tab says so, Talent Maneuver on a tab named for Talents, else
    Maneuver): fill the cell. An ACTIVITY is an Exploration Mode Item in Foundry (the party sheet's road;
    category "Exploration Mode", its old `exploration:` document id), an ENDEAVOR a Downtime Mode
    one (the Downtime panel; `downtime:`), whichever sheet the row sits on (Treat Wounds on the
    Medicine sheet is one as Search is); neither spends actions, so neither needs a Cost. Every
    other row is a Maneuver, grouped in the pack, the app and the docx by its Category cell (the
    Basic Actions sheet's Movement Maneuvers, Attack Maneuvers, ...) else its sheet.
  BASIC (Mike, 2026-11-08): a Maneuver, Activity or Endeavor is on every character's Actions tab
    in Foundry unless a Talent grants it: its Type is "Talent Maneuver", or a Talent's
    [MANEUVER X] block or @Maneuver[X] marker names it (Rally, Battle Cry, Kip Up, the Ancestry and
    Culture Maneuvers). The build names the rows it read as granted though typed "Maneuver".
  Constellation (0.20.0): the Constellation the row rolls, read rather than inferred from the
    sheet. When it names exactly one Constellation or Defense and the Effect attempts or rolls a
    check, the Foundry Item's check is enabled on it (Climb rolls Athletics from its row, Hide
    Stealth); the Defense it is measured against is read from the Effect when it names one after
    "vs." or "against" (Demoralize vs. Guard). "N/A", a blank, a list ("Melee or Ranged") or an
    Effect that rolls nothing leaves the check off. An Effect saying "Relevant Check" opens the
    picker (Aid, Recall Knowledge).
  Frequency, Range, Target, Duration (0.20.0): strings carried to the Item and printed on its
    sheet, its card, the app and the docx. (A Frequency is COUNTED only where the Automation
    cell carries a [LIMIT ...] block, since 0.44.0: HOW OFTEN, below.) Duration is an Endeavor's clock on the Downtime panel
    ("7 days"); Movement Speed is an Activity's Travel Speed word (Full, Half, Double; blank reads
    as Full); Check and Initiative name the Constellation or Defense an Activity rolls now and
    for Initiative, "choice" for the member's own pick (Investigate), blank for nothing now and
    Awareness for Initiative. SINCE 0.41.0 THE AUTOMATION CELL SAYS ALL THREE (THE ACTIVITY WORDS,
    below), and these three columns are read only where a row has no block for the same thing;
    a block and a column that disagree are a warning, and the block is the one read. Defend's
    shield is an effect set by the row's name, and so is a Scout's +1 where the row has no line.
  The "(LORE_NAME)" placeholder is stripped from an action's name and its Constellation cell
    (Well-Read on the Lore Actions sheet), as it is from the Lore template's Talent names.
  Cost takes glyphs or words: ❶, ❷, ❸ (up to ❻), ⓿ (free), ↺ beside a cost for a Reaction
    ("❶↺", "⓿↺"), "❶ to ❸", "❶ or ❸", "❶ (⓿↺)" for a Maneuver whose Reaction half has a cost of
    its own (the book's Aid; the sheet's Aid costs ❶), "1 or 3", "reaction", "free". The v3 forms
    ◆, ◆◆◆, ◇ and "◆ to ◆◆◆" still
    read. Without a Cost column the glyphs in the Action name are read, as for talents; with
    neither, the action costs one action ❶ and the converter names the ones it defaulted. Effect
    is required; a cell reading "None" counts as blank.
  Description is the flavour line; Effect is the rules, rich text welcome. Automation (0.9.0) is
    the same column as on a tree sheet, no longer prose: one bracketed block per line in the
    grammar of AUTOMATION_GRAMMAR.md (feature blocks and [EFFECT ...] blocks, 0.16.0 and 0.17.0),
    parsed by assets/parse_rules.mjs and build_foundry.mjs, which stop on a line they do not know
    (the content loop stores it as a red error line instead). An action's name is also what a
    talent's CHECK line names as its target, so a roll made from the action's row carries the
    bonus, and what a talent's USE line names third (0.21.0), so the swap of Attribute and
    Proficiency Bonus is offered on a roll made from the action's row and on no other. An action
    whose Effect says "Relevant Check" and names no check opens the Relevant Check picker when it
    is used, carrying the action, so Aid's roll is Aid's (0.10.0).
    GIVE (0.22.0; rulings 223 to 230) is written HERE, on the action's own row, and nowhere else:
    what a result of the action's check gives ANOTHER character, one line for each degree that
    gives something. Aid's row, whole:
          [EFFECT GIVE: 2 situation, chosen; IF: RESULT(critical success); IF: RANK(roll <= expert)]
          [EFFECT GIVE: 3 situation, chosen; IF: RESULT(critical success); IF: RANK(roll = master)]
          [EFFECT GIVE: 4 situation, chosen; IF: RESULT(critical success); IF: RANK(roll = legendary)]
          [EFFECT GIVE: 1 situation, chosen; IF: RESULT(success)]
          [EFFECT GIVE: -1 situation, chosen; IF: RESULT(critical failure)]
    A signed value and a bonus type, then "chosen" (the Constellation is named when the result is
    given) or a Constellation by name; exactly one IF: RESULT(<degree>); IF: RANK(roll ...) is the
    rank rolled, and the first line that holds for a degree is its result; UNTIL: <window> sets
    how long it may be used (giver opportunity when left out). In Foundry the check's card carries
    a Give button for the roller and the GM; the recipient's next roll with the Constellation
    uses the result. A talent changes it with ALTER (the tree sheets' Automation, above).
    PERMIT (0.24.0; rulings 239 to 244) is written HERE too, on the action's own row: using the
    action lets the creature you target make one Move now, outside its Opportunity. Move
    Together's row:
          [EFFECT PERMIT: move; FOR: allies 0; LIMIT: round]
    One descriptor, what is permitted (move, the one word so far). FOR: is required and says who
    and how near (allies 0 is an adjacent ally; self is refused). LIMIT: round or encounter is the
    row's Frequency. IF: RANK(...) reads the owner's rank. In Foundry the user pays the row's cost
    at the click and their own next drag is that Move, already paid; the target then drags with no
    request to the GM and pays its own action; each is a Move however short, unless a talent's
    ALTER makes a short one a Step. Nobody targeted, yourself and the wrong kind of creature are
    refused; a second use within the LIMIT is said and goes on since 0.44.0 (HOW OFTEN, below);
    the other requirements are warned about on the card.
    SUBORDINATE (0.25.0; rulings 245 to 251) is written HERE too, on the action's own row: using
    the action performs another Maneuver as part of it. THE SUBORDINATE MANEUVER RULE (Mike,
    2026-11-15): the Maneuver performed is done at THIS row's listed cost and its own cost is never
    charged, unless the row says otherwise (no row does yet). Pay It Forward's row:
          [EFFECT SUBORDINATE: Aid; IF: EFFECT(Aid, used); LIMIT: encounter]
    One descriptor, the Maneuver performed, by name. IF: EFFECT(<Maneuver>, used) is the trigger,
    when the row has one: a roll of yours at your own Opportunity has just used up a bonus another
    creature's Maneuver of that name gave you (a USED EFFECT; the plain EFFECT(<name>) is another
    condition, below, and a SUBORDINATE line does not take it). LIMIT: round or encounter is the row's Frequency, which
    a talent's ALTER of its limit replaces. IF: RANK(...) reads the owner's rank. In Foundry the
    row and a button on the card of the roll that used the bonus up both open the subordinate
    Maneuver's own roll, named for this row; nothing is spent until that roll is made. With no
    trigger the use is refused; past the LIMIT it is said and goes on since 0.44.0 (HOW OFTEN,
    below), and the card's button is withheld. For this to work Aid's own row must carry
    its GIVE lines, or no Aid gives a result to use up.
    A STRIKE OR A MOVE AS A PART, AND SEVERAL PARTS IN ORDER (0.52.0; rulings 596 to 607; Mike,
    2026-12-06: "Build the word first"). In place of a Maneuver's name a SUBORDINATE line may name
    one of five acts: Quick Strike, Focused Strike, Move, Step, and since 0.53.0 Interact (a draw
    or a stow on the Equipment tab). One part to a line; a row that
    Moves twice writes the line twice; several lines are the row's parts, in the order written:
          [EFFECT SUBORDINATE: Move]
          [EFFECT SUBORDINATE: Move]
          [EFFECT SUBORDINATE: Quick Strike]         Sudden Charge, Cost 2
          [EFFECT REMOVE: Panache]
          [EFFECT SUBORDINATE: Quick Strike]         Finisher, Cost 1
          [EFFECT SUBORDINATE: Quick Strike]         Opportunist, Cost ❶↺ (a Reaction row)
          [EFFECT SUBORDINATE: Move]
          [EFFECT SUBORDINATE: Shove]                Bull Rush, Cost 2
          [EFFECT SUBORDINATE: Interact]
          [EFFECT SUBORDINATE: Interact]             Quick Draw, Cost ⓿↺: two free draws or stows
    In Foundry such a row pays its printed cost when it is used, and nothing else is paid: the
    weapon chooser opens for a Strike part (the Strike is free, and its card says whose part it
    is), the next drag is a Move or Step part (already paid), a Maneuver part is used at no cost.
    In order, never backwards; what is left is lost when the Opportunity ends; a row costing 3 or
    more is Prepared and its parts are made at Finish. An Interact part is the next draw or stow
    on the Equipment tab, free and with no request to the GM. The row's own APPLY and REMOVE lines with
    no IF: RESULT run when it is used. A Strike at a target holds the next part until its attack
    is complete, so two Quick Strike lines make two Strikes; one cancelled before any die comes
    back. A Step part is a Step: a longer drag, or a movement selected first, is an ordinary one
    and leaves the Step to be made. A Maneuver that is one of several parts is its cheapest
    version to its IF: COST(n) lines (Shove as a part of Bull Rush is Shove at Cost 1). NOT READ: what the part is like ("it is Off-Guard to this
    Strike", "does not provoke", "toward that foe"), which stays in the Effect's prose; Strike
    with no kind (name Quick or Focused); Committed Strike, Cast, Rush, Leap, Crawl and Sneak as
    a part; Recenter, Raise a Shield, Reload, Gain Control and Pass as a part (the build warns).
  EFFECTS BY NAME (0.31.0; Mike, 2026-11-17: "REQUIRES should just look for a string in that
    Effects list"; the block he meant is written VISIBLE since 0.40.0, and the old word is read
    by nothing). A creature's Effects are its Conditions (prone, off-guard, and the Bind's
    bound, controlling and controlled among them) and every other active effect on it, by its
    name: a NAMED EFFECT, put on by a Maneuver's APPLY line (below) or by hand in Foundry (the
    plus beside Active Effects on a sheet's Effects tab). Three ways to read one:
          [VISIBLE effect Taking Cover]              on an action's row: listed only with that Effect
          [VISIBLE bind, neutral]                    ... only in a neutral Bind (controlling, controlled)
          [VISIBLE creature adjacent with dying]     ... only beside a creature that has it
          [EFFECT DEF: 1 situation; IF: EFFECT(Taking Cover)]     a bonus while YOU have it
          [EFFECT ATK: 1 situation; IFT: EFFECT(prone)]           a bonus while the OTHER PARTY has it
    IF: is the creature rolling and IFT: the roll's other party; only CHECK, ATK, DEF, INIT and
    SPEED lines read EFFECT(<name>). A bare word in [VISIBLE ...] is still a Condition or a known
    word, so a named Effect there always has the word "effect" in front, and a typo is an error.
    A Condition's name is reserved: EFFECT(prone) is always the Condition.
  A ZONE'S OWN STATE (0.40.1; Mike, 2026-12-02: "Exposed *is* a condition", and "change 'critical
    hit' to 'critically hit'"). Two words after VISIBLE, each with a Zone after it or none:
          [VISIBLE exposed]                          listed while any of your Zones is Exposed
          [VISIBLE exposed legs]                     ... while that Zone is (head, torso, arms, legs)
          [VISIBLE critically hit]                   ... while any Zone carries a Critical Hit effect
          [VISIBLE critically hit arms]              ... while that Zone does
          [VISIBLE foe in reach with exposed]        ... beside a foe one of whose Zones is Exposed
          [VISIBLE bind or exposed or critically hit]     Recenter's cell: the three things it ends
    Both read after "not" ("not exposed" is no Zone Exposed). They read the Zone itself, never the
    status on the token. ONLY VISIBLE READS THEM: EFFECT(exposed), [EFFECT APPLY: critically hit],
    [EFFECT IMMUNE: critically hit] and "effect exposed" are refused, each told what to write.
    ([EFFECT IMMUNE: exposed] alone still reads: the older word for an Expose that does not land.)
    The word is read by its words: "exposed legs", "exposed-legs", "exposedLegs" and "Exposed:
    Legs" are one thing, "ex posed" is an error, and a name that only begins with one of the
    words ("Exposed Nerve") is a named Effect like any other.
  PUTTING EFFECTS ON (0.32.0; Mike, 2026-11-17: the tags are APPLY and REMOVE). On an action's
    own row, what using it puts on a creature or takes off, one block to a line:
          [EFFECT APPLY: prone, target; IF: RESULT(success)]            Trip: the target is Prone
          [EFFECT APPLY: off-guard; UNTIL: giver opportunity; IF: RESULT(critical failure)]
          [EFFECT APPLY: frightened 2, target; IF: RESULT(critical success); IF: COST(1)]
          [EFFECT APPLY: Taking Cover]                                  Take Cover: a named Effect
          [EFFECT REMOVE: prone]                                        Stand
    The Effect is a Condition (a number after one that carries a value) or a name of your own.
    After it, "self" (the default: whoever uses the action) or "target" (the one creature it is
    used on). IF: RESULT(<degree>) is the result of the action's check; with none the line stands
    whenever the action is used. IF: COST(<n>) is the version of the action that was used, by
    its listed cost (never a price a Condition raised), for a row that prints a table for each
    cost. A COUNT OF ROUNDS reads too since 0.39.0: UNTIL: 2 rounds (also after GIVE, and as an
    ALTER's VALUE), counted from when the Maneuver was used; "round end" and "next round" do not.
    AN EVENT reads too since 0.47.0, after APPLY alone: UNTIL: movement or attack (or movement,
    or attack, by itself). The Effect ends when the creature it is on moves by its own drag (a
    Step, a Crawl and a Rush included; never a push) or attacks (a Strike or a Cast once its
    dice are in, or an action with the Attack trait when it is used). No clock counts it, it
    ends with the encounter, and outside an encounter the line puts nothing on and says so.
    "move", "step", "crawl" and "strike" are each told the word that reads.
    UNTIL: says how long: giver opportunity (until the
    user's next Opportunity begins), giver opportunity end, recipient opportunity (through the
    end of the next Opportunity of the creature the Effect is on), recipient opportunity start,
    encounter; with none, until something takes it off. In Foundry an Effect on the user lands
    at once and one on a target is a button on the check's card. A target line needs
    IF: RESULT(...). A line that reads what you put on a creature: IFT: EFFECT(wrong-footed, mine).
    Not for the rows the system runs itself (Strike, Cast, Recenter, Reload, Move, Step, Rush).
  SETTING THE BIND (0.46.0; rulings 503 to 515; Mike drafted Gain Control's cell in the
    grammar). After APPLY the Bind's three Conditions set the whole Bind, both sides:
          [EFFECT APPLY: controlling; IF: RESULT(success)]      you Control the other fighter's weapon
          [EFFECT APPLY: bound; IF: RESULT(failure)]            the Bind becomes neutral
          [EFFECT APPLY: controlled; IF: RESULT(critical failure)]   the other fighter Controls yours
    Written from the side of whoever uses the action, so with no "target"; every such line
    names its result with IF: RESULT(...), and takes no UNTIL. The name is the Condition's:
    "bound", never "bind, neutral" or "bind neutral" (that is how a [VISIBLE ...] block
    asks); each is told the name. A word that only looks like one ("neutral", "control",
    "Bound Hands") reads as a named Effect of its own, sets no Bind, and the build says so.
    REMOVE of the three is not read: a Bind has one state at a time, so the new one replaces
    the old. Two such lines for one result stop the build, unless each waits on a different
    rank (those are alternatives). In Foundry the row is used on the Bind partner
    whatever is targeted; whoever gains the Control picks the Zone (the user at once, the
    other fighter from a button on the card); a line changes the Bind you are in and never
    forms one.
    GAIN CONTROL'S OWN CELL, with NO [RESOLVE gain control] block (a row named Gain Control
    whose cell declares its own [CHECK ...] AND has a line that sets the Bind and reads,
    with no RESOLVE, is run by its cell; with the RESOLVE block, with no CHECK block, or
    with no such line, the system's own code runs it as before, so a cell that is half
    written is safe to build):
          [VISIBLE bind, neutral or bind, controlled]
          [CHECK Melee vs Guard]
          [EFFECT APPLY: controlling; IF: RESULT(critical success)]
          [EFFECT APPLY: off-guard, target; UNTIL: recipient opportunity start; IF: RESULT(critical success)]
          [EFFECT APPLY: controlling; IF: RESULT(success)]
          [EFFECT APPLY: bound; IF: RESULT(failure)]
          [EFFECT APPLY: controlled; IF: RESULT(critical failure)]
    Close keeps [VISIBLE bind, controlling] and [RESOLVE close].
  WHO PERCEIVES WHOM (0.48.0; rulings 533 to 560; Mike, 2026-12-04: "even allies should not
    automatically be able to see hidden allies"). Every pair of creatures has a state of its
    own, Observed, Concealed, Hidden or Undetected, and four rows settle it. Each takes one
    block, and is otherwise a plain row: it is paid, counted and rolled as any row is.
          [RESOLVE seek]         rolls Awareness, read against the Stealth of each creature within
                                 30 feet that the seeker does not have Observed; a creature found
                                 (Undetected to Hidden) is marked where it stands
          [RESOLVE hide]         rolls Stealth, read against the Awareness of each creature that can
                                 locate the hider and that it has concealment or cover from
          [RESOLVE sneak]        asks Quick Sneak or Creep, pays, rolls Stealth; the next drag is
                                 the Sneak, within half Speed
          [RESOLVE point out]    no roll: the creature targeted, or the one in a square clicked
                                 (with a [CHECK ...] block beside it the roll is made first, and
                                 the pointing is settled unless the roll is known to have failed)
    A row named Seek, Hide, Sneak or Point Out is run this way by its name, so the cells make it
    explicit and nothing waits on them. No [CHECK ...] block is needed (Seek rolls Awareness, Hide
    and Sneak Stealth, by their word); one on the row names another Constellation, and a number
    after "vs" is the Threshold the roll window opens on (a Seek for a hidden object). A Defense
    after "vs" is not read there: each creature concerned is read for itself. Hide needs no
    [VISIBLE ...] block: the row is listed while the map says the creature has concealment or
    cover from some creature it knows of, so it stays listed after a Hide, whatever the roll
    did. On a row of another name the same is written
          [VISIBLE concealment or cover]
    The words hidden, undetected and concealed after VISIBLE, bare or after "with" (foe within
    30 with hidden), read and always answer "cannot tell": each is a state to one creature at a
    time, and what a Hide did is the GM's to know. Such a block never takes its row off the
    tab, and the build warns of it ("concealed or cover" is one slip from the line above).
    Point Out's Traits say which senses carry it: "Auditory, Visual" (two traits) leaves out an
    ally immune to either, so a Blinded ally is told nothing; "Auditory or Visual" (one trait)
    leaves out only an ally that can neither hear nor see. Lost in the Dark performs Hide:
          [EFFECT SUBORDINATE: Hide]         and its Cost cell: ❶↺
    The ↺ in the Cost cell is what makes a row a Reaction to the system; the Reaction trait
    alone does not. An adversary's Seek, Hide and Sneak throw no die: the players roll, each for
    their own creature. A bonus that waits on awareness, on a talent or an action a character
    owns, asks the two creatures of the roll:
          [EFFECT ATK: 1 situation; IFT: EFFECT(hidden)]            against a creature Hidden to you
          [EFFECT ATK: 2 situation; IF: EFFECT(hidden)]             against a creature you are Hidden to
          [EFFECT DEF: 1 situation, evade; IF: EFFECT(concealed)]   against a creature you are Concealed to
    On an attack such a line is read for each defender. One state to a side of a line: for
    "Hidden or Undetected" write a line for each (one talent's lines count once). EFFECT(observed)
    is not read, and neither is "mine" beside a state. A list of senses in a [SENSES ...] block
    is parted at a comma, a semicolon, a slash, & and the word "and".
    The numbers themselves (Concealed's +2, Hidden's +4, Wrong-Footed to what you cannot see)
    are the Conditions sheet's: its IFT: X lines and its X counts as column, above.
  THE CHECK IT ROLLS (0.34.0; Mike, 2026-11-19: "wouldn't it make sense if the check was also
    using automation grammar, as well as the success/failure effects?"). On an action's own row,
    one block that says what it rolls and what the roll is read against:
          [CHECK Athletics]                           roll Athletics; the Threshold is typed
          [CHECK Athletics vs Guard]                  against the target's Guard
          [CHECK Athletics or Acrobatics vs Guard]    whoever USES it picks which is rolled
          [CHECK Athletics vs Evade or Guard]         the TARGET picks which Defense answers
          [CHECK relevant]                            any Constellation, picked when rolled (Aid)
          [CHECK Crafting vs 15]                      a Threshold of 15, which the roll may change
    Left of "vs": relevant, or Constellations by the names the trees print (a Skill, a Defense,
    Melee, Ranged, a Combat Style; never a Lore, never a Maneuver). Right of "vs": Defenses, or a
    whole number. "or" is a choice, made by whoever it affects: left of "vs" the one using it,
    right of "vs" the target. One CHECK block to a row. In Foundry the target's pick is a card
    with a button for each Defense, pressed by the target's player (the GM for an adversary); and
    when an adversary uses the action on a player's character, the player rolls the Defense they
    pick against the adversary's number for that Constellation (typed on the adversary's sheet).
    A row with NO block keeps the old guess from its prose (the Constellation column, "attempt
    ... check" in the Effect, the word after "vs."), and the build lists those rows by name.
    CHECK with no colon is this block. CHECK: with a colon, inside [EFFECT ...], is still a bonus
    to checks. On an ACTIVITY'S row it names one Constellation or "relevant" and nothing after it
    (0.41.0; next). Not for an Endeavor, and nothing reads it on the rows the system runs itself
    (Strike, Recenter, Reload, Pass, Raise a Shield, and Gain Control while the system's code
    runs it; a Gain Control row run by its own cell rolls its CHECK block, 0.46.0, above).
  THE ACTIVITY WORDS (0.41.0; rulings 429 to 440; Mike, 2026-12-03, of Hustle's cell: "I want
    make sure when someone is using that exploration activity, it gives them an option to roll
    initiative with Endure"). On an Exploration Activity's own row (a row whose Type cell says
    Activity), the Automation cell says what the three columns used to:
          [TRAVEL SPEED half]                         the Travel Speed on this Activity (full, double, half)
          [CHECK Endure]                              the check it rolls on the road (the Roll button)
          [CHECK relevant]                            ... the member's own pick (Investigate)
          [INIT OPTION Endure]                        the member MAY roll Endure for Initiative
          [INIT OPTION relevant]                      ... or the Constellation they picked
          [EFFECT INIT: 1 situation; FOR: allies]     Scout: the other members get it on their Initiative
    INIT OPTION is a block of its own: [EFFECT INIT: ...] stays a bonus to Initiative, so
    [EFFECT INIT: OPTION endure] is refused and told to write [INIT OPTION Endure]. The offer is a
    CHOICE: in Foundry the member is asked at the roll, their usual Constellation (Awareness) or
    the Activity's, each with its total, the higher first; the tracker's own die takes the higher,
    the Activity's on a tie. CHECK on an Activity's row has no "vs" and no "or": the GM applies
    the roll. The INIT line is the Activity's GIFT, read once, when Begin the encounter is pressed:
    FOR: allies is the other party members on the scene, FOR: self+allies all of them, no FOR the
    member alone; it reads its value, its type and its FOR and nothing else (a distance, FOR:
    enemies, a LIMIT or an IF on it stops the build). One Activity counts once on a roll, the
    stronger of its lines; two Scouts add. A Scout row with no line still gives its +1.
    One of each to a row. TRAVEL SPEED or INIT OPTION on a Maneuver's or an Endeavor's row stops
    the build; any other effect line on an Activity nobody is granted is a warning (nothing reads
    it). The eight cells are in AUTOMATION_GRAMMAR.md, section 5, The Exploration Activities.
  HOW OFTEN (0.44.0; rulings 470 to 487; Mike, 2026-12-03: "What automation grammar should we
    use to specify how often maneuvers can be used? ... keeping in line with our "don't refuse...
    just notify" philosophy"). On a MANEUVER'S own row the Automation cell says how often it may
    be used, in a block of its own:
          [LIMIT 1 round]                             once a round
          [LIMIT 2 encounter]                         twice an encounter
          [LIMIT 1 opportunity]                       once in each Opportunity of yours
          [LIMIT 1 day]                               once a day (a night's rest ends the day)
          [LIMIT 1 encounter per target]              once an encounter for each creature targeted
    Also read: [LIMIT round] (one use), "once" and "twice" for the number, "per" before the window
    ([LIMIT once per round]). A ROUND IS COUNTED FROM THE USE, the way durations are: the row is
    free again when the Opportunity it was used in comes round in a later round. NOTHING IS
    REFUSED: in Foundry a row that is used up leaves the Maneuvers tab (dimmed, "Used: once a
    round", under Show every Maneuver), and a use past the limit goes ahead with a notice and a
    small "Past its limit" card. A use is counted when its cost is paid, or when a Prepared
    Maneuver is finished; a closed roll window counts nothing. Outside an encounter only a day
    limit is counted. A "per target" row never leaves the tab.
    LIMIT with no colon is this block. LIMIT: with a colon is still a component after an effect
    ([EFFECT IMMUNE: prone; LIMIT: encounter]) and limits that one line; [LIMIT: round] alone is
    told to write [LIMIT 1 round]. The LIMIT: on Move Together's PERMIT line and on Pay It
    Forward's SUBORDINATE line is read as the row's limit, so those two cells need no change; a
    block on the same row stands over it (the build warns).
    The Frequency column is still printed and is counted by nothing: the block is what is
    counted. The build never asks for a block; it warns only when a block and a Frequency cell it
    can read disagree. A LIMIT block on an Activity's or an Endeavor's row, or two on one row,
    stops the build. On a row the system runs itself (Strike, Cast, Recenter, Gain Control,
    Reload, Raise a Shield, the six made by dragging) nothing counts the block yet, Pass
    excepted, and the build says so. (A Gain Control row run by its own cell, 0.46.0, is a
    plain row and is counted, Parry's free attempt included.) PASS: holding your actions is a Pass at every Opportunity,
    so [LIMIT 1 round] on Pass posts a card each time; leave it off unless that is wanted.
    The cells for the twelve rows that carry a Frequency are in AUTOMATION_GRAMMAR.md, section 5.
  Aura (0.5.1): the range the action draws around its user, in the same grammar as on a talent
    sheet: "30 ft", "15 ft allies", "15 ft enemies", "visible" appended to show the ring by
    default, blank (or "none") for no aura. A blank cell is never questioned, whatever the
    Effect says: the build does not look for rings you have not written (2026-12-02).
  Writes assets/actions.json, every action stamped with the `sheet` and `workbook` it came from.
    THE SHEETS ARE THE ONLY SOURCE OF AN ACTION (0.40.0): the roster's hand-kept `actions` block,
    which printed the Maneuvers no sheet carried, is gone (every row of it had been named by a
    sheet since 0.20.0), and so is the index that could keep a name off the table with no row. An
    action ships from a row or not at all. A row keeps the document id the roster's row of its
    name had, so a Maneuver already on a character sheet keeps working. A row of the roster's
    Reactions table (the `postures` block, still hand-kept) whose name a sheet row carries is
    left to the sheet row. Basic rows (above) appear on every character's Actions tab in Foundry,
    read from the compendium rather than copied.
  Enabled? works as on a tree sheet: "Yes" ships the action to Foundry, anything else keeps it
    out, and a sheet without the column ships every row. Every action is still written to
    actions.json with its flag. Aid reads Yes (Mike, 2026-10-03) and ships.
  AN ACTION THAT LEAVES THE SHEETS LEAVES THE BUILD, AND THE CONVERTER SAYS SO: when the last
    actions.json names an action that is on no sheet now, the run WARNS with the names ("N actions
    of the last build are on no sheet now and are no longer written"). A renamed row is a new
    action under a new document id; a deleted row's Item leaves the compendium at the next Sync
    content. Nothing is carried over from a workbook that is missing from this folder (through
    0.39.0 the converter kept a missing workbook's actions as it last found them).
  The three workbooks (Mike's restructure of 2026-11-20; they replaced actions_maneuvers.xlsx,
    actions_activities.xlsx and actions_endeavors.xlsx, which are deleted): actions_basic.xlsx
    holds the Maneuvers every character has, the Exploration Activities and the Endeavors;
    actions_origin.xlsx the Maneuvers an Ancestry's or a Culture's Talents grant;
    actions_skill.xlsx the Skill Constellations' action tables, each row naming its Constellation.
    actions_calling.xlsx (2026-12-06, made in the format of actions_skill.xlsx) holds the Maneuvers
    the Callings' Talents grant, one tab for each Calling that has any ("Berserker Actions"; the
    Spellshaper has none): 25 rows, each typed Talent Maneuver, naming its Calling under
    Constellation and its granting Talent under Prerequisites, and granted by that Talent's
    [MANEUVER ...] block. A Talent the book prints as an action ("Finisher" with a cost glyph in
    its name) is a plain Talent there and a row here.
    actions_martial.xlsx (2026-12-06, 0.53.0, in the same format) holds the five Maneuvers the
    Melee and Ranged Talents of talents_martial.xlsx grant, on the tabs Melee Actions (Quick Draw,
    Read the Steel, Reactive Strike) and Ranged Actions (Aim, Loose and Move).
    Which workbook or tab a row sits on decides nothing but its group when the row has no Category
    cell: the row's Type cell says what it is, and its Constellation cell what it rolls.
    History: maneuvers.xlsx was scaffolded once from the roster's Maneuver tables (2026-10-01) by
    a script that went with 0.40.0, and was Mike's to edit from then on; Parry, Void, Counter,
    Intercept and Avert Gaze, which the old index named with no row, are in no sheet and ship
    nowhere (the Reactions are Talents since PHB v4.21).
EQUIPMENT WORKBOOK (equipment.xlsx)
  The ONLY source for weapons, armor, shields and ammunition (Mike, 2026-10-01, v4.10 sync
  report ruling 64; the only source since 2026-11-15, when the handbook's Chapter 5 tables it
  was built from left the book). The converter recognises it by the names of its Weapons,
  Armor, Shields and Ammunition sheets, and ignores an About sheet in it.
  Shields are their own sheet because their columns differ from armor's. One piece per row.
  Columns (first word wins, order free):
    Weapons: Weapon | Kind | Handling | Group | Damage | Reach | Range | Traits | Price | Notes | Enabled?
    Armor:   Piece | Zone | Protection | Load | Price | Traits | Type | Description | Enabled?
             (Type was headed Material through v4.15; both headers read)
    Shields: Shield | Bonus | Hardness | Load | Price | Note | Enabled?
    Ammunition: Ammunition | Group | Price | Description | Enabled?   (0.30.0; the name column
             may also be headed Item or Weapon)
  AMMUNITION (0.30.0; Mike added the sheet on 2026-11-15, the system counting what a Reload
    uses). One kind per row. A trailing "(10)" in the name is the stack: "Arrows (10)" is the
    item Arrows, ten to a stack, and Price is the stack's ("1 gp" ships as "1 gp per 10"). Group
    is the WEAPON GROUP it feeds, spelled as the Weapons sheet spells it (Bows, Crossbows,
    Slings): that is how a Reload finds it, one piece for each shot it loads, from whatever the
    character carries for that Group, a stack In hand first and then by name. With none left the
    weapon is loaded anyway and the Reload's card says so. A Group is required (ERROR); the
    converter WARNS on a Group no weapon carries, on a weapon with the Reload trait whose Group
    has no ammunition, and on ammunition that ships while no weapon that takes it is enabled.
    Written as the `ammunition` list of equipment.json and as gear Items in an Ammunition folder
    of the Equipment pack; the web app and the compendium docx do not list it.
  Kind is Melee or Ranged, and decides which roster table the weapon lands in. Handling is
    Intuitive, Practiced or Technical. Damage is dice, a space and a type letter ("1d8 S"; B, P
    or S). Group is the weapon group the Combat Styles name ("Swords", "Crossbows").
  Reach is the MELEE column ("Adjacent" or "N ft") and Range the RANGED one ("N ft"). A Melee row
    needs a Reach and a Ranged row needs a Range (ERRORS); the other column stays blank. A thrown
    melee weapon's range is a trait ("Thrown 10 ft"), as the book prints it. The converter WARNS
    on a distance it cannot read as feet and on a value in the wrong column (the roster's melee
    table has no Range and its ranged table no Reach, so such a value reaches equipment.json only).
  Traits are comma-separated as the book prints them. equipment.json carries them as a list; the
    roster blocks get them joined back with ", ". "---", the v4.21 armor table's marker for a piece
    with no Traits, reads as blank (so do "-", "—", "none" and "n/a").
  Type (Armor; PHB v4.21's armor types, the Material column until v4.15) is Padded, Leather,
    Mail, Lamellar, Brigandine, Splint or Plate (Scale still reads, for an old sheet; Foundry
    migrates a stored scale piece to lamellar). Blank, it is derived from the first Trait, which is
    how the older books printed a piece ("Padded, Comfort" is Padded); a first Trait that is no
    type is then an ERROR, and a Type that disagrees with the first Trait is a WARNING. Description
    is the piece's one line of prose, carried to the armor Item's description (since 0.30.0;
    through 0.29.0 the converter read it and the Foundry build dropped it).
    Zone is Head, Torso, Arms or Legs. The Visored and Fitted traits are what the system acts on
    since 0.11.0 (a lowered visor, an adjusted harness); Comfort, Noisy, Quiet and Attended read as
    before.
  Protection, Load, Bonus and Hardness must be whole numbers (ERRORS). Bonus is the shield's Gear
    bonus to Guard when Raised, 0 for the Tower Shield, whose footnote is its Note. Notes
    (Weapons) is free prose: Unarmed Strike carries the book's "Varies; typically" remark there,
    with the typical values in the data columns. Price is "5 gp" or blank.
  Duplicate names on a sheet, and the same piece in two workbooks, are ERRORS.
  Writes assets/equipment.json (weapons, armor, shields, ammunition; every row with its enabled
    flag) AND
    regenerates the roster.json blocks weaponsMelee, weaponsRanged, armorPieces and shields from
    EVERY row, enabled or not, in the positional shapes the web app, the Constellation Compendium
    docx and the Foundry build already read. Those four blocks are generated the way the
    ancestries block is: hand edits to them are pointless, the next run overwrites them, and the
    run says so. The armor types list, handling and the weapon and armor trait tables stay
    hand-kept in roster.json; nothing asked for them. A checkout without the workbook keeps equipment.json and
    the roster as found, with a warning saying so.

TERRAIN KINDS (0.18.0): terrainKinds is a hand-kept block of assets/roster.json, rows of
  [name, description, difficulty, colour]. Each row is a kind of difficult terrain the map's
  Difficult terrain region behavior can be: named in its Kind select, in a Talent's
  [EFFECT IGNORE: terrain, <kind>] descriptors (checked against the block by parse_rules.mjs and
  build_foundry.mjs, so an unknown kind's message lists these names), on the ruler's label and in
  the player's overlay (the colour, #rrggbb). The slug is slugify(name) ("Shallow Water" is
  shallow-water), so renaming a row changes the slug a region stores. difficulty is the kind's
  usual multiplier, 1 to 5, printed in the Constellation Compendium docx's Difficult terrain table
  (the region's own Cost field is what Foundry charges). Keep an Other row: it is the behavior's
  initial kind. The build writes the block to foundry/starwrought/content/terrain.json and refuses
  a missing block, a repeated name, a bad colour or difficulty, or no Other. Adding a kind is a row
  here and a content loop; no code changes.
  Enabled? works as on a tree sheet: "Yes" ships the row to Foundry, anything else keeps it out,
    and a sheet without the column ships every row. Every row is still written to equipment.json
    with its flag, and every row still goes into the roster blocks, because the web app and the
    compendium docx are the authoring views of the whole book. Foundry (build_foundry.mjs) reads
    equipment.json and ships only the enabled rows, under the same document ids as before, so an
    Item already on a character sheet keeps its UUID when its row is disabled and re-enabled.

RICH TEXT: bold / italic / underline / strikethrough / font color applied INSIDE the
Effect or Description cell mirrors into the app, the tree explorer, and the Player's Handbook.
Newlines in a cell become <br>.

Rules the converter enforces as ERRORS: exactly one root per tree; capstones (★) must be tier L;
Requires must name real talents in the same tree; tier must be T/E/M/L; Effect can't be empty;
Ancestry Vigor (or HP) must be a whole number; a blank Attribute cell on a sheet headed Attribute;
an Aura cell beside an "aura:" Automation line. Every talent costs 1.

It WARNS (does not block) on the Root Rule: every root should hang on something that gets ROLLED
and should IMPROVE at Expert/Master/Legendary. The culture roots pass (their Diplomacy bonus
scales); the two Human bloodline roots still break it on purpose, and since v4.21 so do the five
caster Callings' roots and the magical Training roots, whose texts name no higher tiers yet. See
v3.0-sync-report.md section 4 and the v4.21 report.
It also WARNS on Enabled? gaps: an enabled talent whose constellation root is disabled, an enabled
talent whose Requires or Free Talent names a disabled talent, and an enabled Background granting a
Skill whose root is disabled. The run ends its counts with one line of what Foundry will ship
("enabled for Foundry: N of 31 constellations, N of 177 talents, ...").

To sync after editing, from the project root, one of two paths:

  THE CONTENT LOOP (Foundry may stay open; ADDING CONTENT at the top of this file):
  sync_content.cmd   or   node assets/build_all.mjs --content
    -> assets/trees.json + backgrounds.json + languages.json + actions.json + equipment.json, and
       the generated blocks of roster.json                       (xlsx_to_trees.py)
    -> the same JSON with every Automation cell parsed once into `rules`, the Roots' feature lines
       on the roster records, the @Maneuver markers expanded    (parse_rules.mjs, 0.16.0)
    -> Starwrought_App.html + the constellation viewer           (inject.py)
    -> assets/constellations/*.png, only the plates whose Constellation changed or is new; the
       sidecar .plates.json beside them remembers the rest        (render_constellations.py --changed)
    -> the automation framework's self-test, no output of its own (test_rules.mjs, 0.9.0)
    -> foundry/starwrought/packs/_source/**, with index.json; an Automation line the framework
       does not know stops here, naming the cell                 (build_foundry.mjs --no-compile)
    -> foundry/starwrought/content/{constellations,chassis,sync}.json, the runtime indexes the
       in-game Sync re-reads, and foundry/starwrought/assets/constellations/*.png, copied from
       assets/ and pruned to match                                 (build_foundry.mjs, the same run)
    -> the style check, the version stamps, and handbook drift as a warning
  then, in the open Foundry world, as the GM: Settings > STARWROUGHT > Sync content.

  THE FULL PIPELINE (Foundry CLOSED: a release, or a handbook sync):
  node assets/build_all.mjs
    everything above, every plate, plus the fillable and Mira character sheets (sheet_gen.py), the
    Constellation Compendium docx (build_phb.js), the compiled LevelDB compendia (build_foundry.mjs
    compiles them, which fails while Foundry holds them open) and the features docx; then the
    version stamps and the handbook drift check, which exits 1 while the handbook on the shelf is
    newer than data/SYNC.json says.

  The steps one at a time, if you want one of them alone:
  python assets/xlsx_to_trees.py             -> assets/trees.json + backgrounds.json + languages.json
                                                + actions.json + equipment.json, and the ancestries,
                                                cultures, weaponsMelee, weaponsRanged, armorPieces and
                                                shields blocks of roster.json
  node   assets/parse_rules.mjs              -> the same files with `rules` beside every Automation cell,
                                                the chassis facts and the @Maneuver markers (0.16.0)
  python assets/inject.py                    -> Starwrought_App.html + the constellation viewer
  python assets/render_constellations.py     -> assets/constellations/*.png (--changed: only what moved)
  python assets/sheet_gen.py                 -> the fillable and Mira character sheets
  node   assets/build_phb.js                 -> Starwrought_Constellation_Compendium.docx
  node   assets/build_foundry.mjs            -> the pack sources and index.json, the runtime indexes under
                                                foundry/starwrought/content/ (constellations.json,
                                                chassis.json, sync.json), the plates copied into
                                                foundry/starwrought/assets/constellations/, and the
                                                compiled packs (--no-compile: everything but the
                                                LevelDB compile)

Then check it still runs, and still reads right:
  python -c "import re,io; h=io.open('Starwrought_App.html',encoding='utf-8').read(); io.open('app.js','w',encoding='utf-8',newline='\n').write(max(re.findall(r'<script>(.*?)</script>',h,re.S),key=len))"
  node assets/smoke_test.js app.js           -> expects SMOKE CLEAN
  python assets/check_style.py               -> no em-dashes in game prose, no borrowed setting names

No PYTHONUTF8 needed: the scripts declare their encodings. Needs openpyxl, matplotlib, reportlab,
python-docx and the docx npm package. build_all.mjs (and so sync_content.cmd) finds a Python that
has the four modules on its own: it tries STARWROUGHT_PYTHON if set, then the project's own .venv,
then python on PATH, then the py launcher, then every install the launcher lists, and names the
one it chose in its header. A double-click can resolve a different python than a shell does, and
a `pip install --user` lands in one Windows account's profile where another account's python
cannot see it (this PC has two accounts), which is why it probes rather than trusts. When nothing
on the machine has them it makes .venv in the project root (gitignored) and installs the four
modules into it, a minute or two the first time, and uses that from then on; .venv belongs to the
folder, so every account that can read the folder shares it. The individual steps above run with
whichever python you type; to use the project's, type .venv\Scripts\python instead of python.
