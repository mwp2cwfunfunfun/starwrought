# STARWROUGHT Automation: the grammar

This is the reference for the **Automation** column of the data workbooks (`data/*.xlsx`), written
for the person typing in the cell. The Foundry system reads the cell with one parser
(`foundry/starwrought/module/rules/`) at build time and in play, so what is written here is what
the system does. Every change to a rule kind, a tag, a keyword or a vocabulary updates this document
in the same commit (CLAUDE.md, standing rule, 2026-11-05), and the build fails when a kind, a tag, a
component or a keyword the system knows is not named here. In Foundry the same text is the
**STARWROUGHT Automation Grammar** journal in the Rules compendium, one page per section, opened by
the Grammar button beside any Automation panel and the sheet's custom effects.

The grammar has the shape of Fantasy Grounds' Pathfinder 2 automation. Every line of a cell is **blocks in square
brackets**, as FG's PC feature automation is:

- **Feature blocks**: what owning the Talent does to the character.
  `[TRAIT Human][SIZE Medium][SPEED 6][VIGOR 8]`, `[Acrobatics trained]`, `[MANEUVER Steady the Line]`.
- **Effect blocks**, `[EFFECT ...]`: what the Talent does to a roll, a tag then components separated
  by semicolons, FG's own wrapper for an effect inside a feature.
  `[EFFECT CHECK: 1 condition, aid; IF: RANK(Origin >= trained)]`, `[EFFECT IMMUNE: prone; LIMIT: encounter]`.

```
[TRAIT Human][SIZE Medium][SPEED 6][VIGOR 8]
[EFFECT CHECK: 1 condition, aid; IF: RANK(Origin >= trained)]
[EFFECT DEF: 1 situation, guard; IFT: BLOW; FOR: self+allies 0; IF: ALLIES(>=1, 0)]
[MANEUVER Oathbound]
```

## 0. At a glance

Every block the cell reads, one example each. Case never matters.

| write | it means | section |
|---|---|---|
| `[TRAIT Human]` | the character is given the trait | 2 |
| `[SIZE Medium]` | the body's Size | 2 |
| `[SPEED 6]`, `[SPEED +1]` | Speed in feet per Move, or an adjustment to it | 2 |
| `[REACH 2]`, `[REACH +1]` | Natural Reach in feet, or an adjustment to it | 2 |
| `[VIGOR 8]`, `[VIGOR opening 12]` | Vigor per level; a Calling's Opening Vigor | 2 |
| `[SENSES Low-light vision]` | a sense. `low-light vision` and `darkvision` are read by the light (0.48.0) | 2 |
| `[LANGUAGE Common, Serrovine]` | languages known | 2 |
| `[Acrobatics trained]`, `[Lore trained]` | a Trained Root at creation, one directed Talent Point | 2 |
| `[POINT Skill]`, `[POINT 2 Skill different]` | Talent Points at creation, by scope | 2 |
| `[MANEUVER Steady the Line]` | the Maneuver of that name is the character's | 2 |
| `[TALENT Weapon Familiarity]` | a Talent handed over free | 2 |
| `[CHOICE Weapon Group]` | a pick the Talent demands at creation | 2 |
| `[AURA 15 allies]` | a ring on the map, preview-only until shown | 2 |
| `[AURA 15 allies; DEF: 1 situation; IF: SEEN]` | a ring that carries its effect: the ring is the effect's FOR | 2 |
| `[VISIBLE prone or supine]` | on a Maneuver's own row: when the Maneuvers tab lists the row. It is listed only while every `VISIBLE` block on it holds, and nothing is ever refused by it | 2 |
| `[VISIBLE effect Blessed]` | ... you have a named Effect, anything on you that is no Condition (0.31.0) | 2 |
| `[VISIBLE bind, neutral]` | ... you are in a Bind in that state: `neutral`, `controlling`, `controlled` (0.31.0) | 2 |
| `[VISIBLE creature adjacent with dying]` | ... a creature that near has a Condition, or `with effect <Name>` a named Effect (0.31.0) | 2 |
| `[VISIBLE bind or exposed or critically hit]` | ... one of your Zones is Exposed, or carries a Critical Hit effect; `exposed legs` and `critically hit arms` for one Zone (0.40.1). Recenter's cell | 2 |
| `[VISIBLE concealment or cover]` | ... the light, fog or something in the way keeps a creature you know of from seeing all of you (0.48.0). What Hide needs | 2 |
| `[RESOLVE strike]` | on a Maneuver's own row: the system's own code runs this row, whatever the row is called (0.40.0) | 2 |
| `[RESOLVE seek]`, `[RESOLVE hide]`, `[RESOLVE sneak]`, `[RESOLVE point out]` | on a Maneuver's own row: the row is paid, counted and rolled as any row is, and the GM's screen then settles who perceives whom from that one roll, creature by creature (0.48.0) | 2 |
| `[RESOLVE parry]`, `[RESOLVE posture]` | on a Talent's own row: the Talent gives that Reaction, which the system's own code runs; `posture` is the general Posture rule (0.40.0) | 2 |
| `[RESOLVE dying]`, `[RESOLVE fatigued]` | on a **Condition's own row** of `data/conditions.xlsx`: the system's own code runs this Condition, alone (Dying) or beside the row's lines (Fatigued). A marker: it names the row's own Condition, changes nothing in play and is never required (0.49.0) | 4, 11 |
| `[LIMIT 1 round]`, `[LIMIT 1 encounter per target]` | on a Maneuver's own row: how often it may be used, in one `opportunity`, `round`, `encounter` or `day`. A used-up row leaves the Maneuvers tab, and a use past the limit goes ahead and is said: nothing is refused (0.44.0) | 2, 4 |
| `[CHECK Athletics vs Guard]` | on a Maneuver's own row: the check the Maneuver rolls, and the Defense it is read against (0.34.0) | 2 |
| `[CHECK Athletics or Acrobatics vs Evade or Guard]` | ... `or` is a choice, made by whoever it affects: left of `vs` the one using the Maneuver, right of it the target | 2 |
| `[CHECK relevant]`, `[CHECK Crafting vs 15]` | ... any Constellation, picked when it is rolled; a Threshold the row names | 2 |
| `[TRAVEL SPEED half]` | on an **Exploration Activity's own row**: the Travel Speed while on the Activity, `full`, `double` or `half` (0.41.0) | 2, 4 |
| `[INIT OPTION Endure]` | on an Exploration Activity's own row: a member on it may roll that Constellation for Initiative, in place of their usual one. `[INIT OPTION relevant]` offers the one they picked for the Activity (0.41.0) | 2, 4 |
| `[CHECK Endure]`, `[CHECK relevant]` | on an Exploration Activity's own row: the check it rolls on the road, one Constellation or the member's own pick, with no `vs` (0.41.0) | 2, 4 |
| `[EFFECT CHECK: 1 condition, aid]` | a bonus to checks of a Constellation or Maneuver (none named: every roll and Threshold, 0.36.0) | 3 |
| `[EFFECT SKILL: 1 situation]` | a bonus to checks that are no attack and no Defense, and to an Initiative rolled with a Skill (0.36.0) | 3 |
| `[EFFECT ATK: 1 condition]` | a bonus to every Strike and Cast | 3 |
| `[EFFECT DEF: 1 situation, guard]` | a bonus to a Defense (none named: all four) | 3 |
| `[EFFECT INIT: 1 situation]` | a bonus to Initiative | 3 |
| `[EFFECT INIT: 1 situation; FOR: allies]` | on an Exploration Activity's own row: the Activity's gift. When the encounter begins every other party member there gets it on their Initiative (Scout; 0.41.0) | 4 |
| `[EFFECT SPEED: 1 situation]` | feet on a Move | 3 |
| `[EFFECT SPEED: -N condition; UNTIL: each round -1]` | on a **Condition's own row**: the creature's Speed itself, in feet, while it has the Condition; here lowered by the Condition's value, which drops each round (Slowed; 0.49.0) | 11 |
| `[EFFECT IMMUNE: prone]`, `[EFFECT IMMUNE: expose]` | a Condition, or an Expose, does not land | 3 |
| `[EFFECT IMMUNE: TRAIT(Visual)]` | on a Condition's row: whoever has the Condition is immune to anything with the trait (0.35.0) | 4, 11 |
| `[EFFECT MARK: enemies]` | using it names one creature | 3 |
| `[EFFECT REROLL: diplomacy]` | the card of a matching roll offers the die again | 3 |
| `[EFFECT IGNORE: terrain, mud]` | difficult terrain of those kinds costs nothing | 3 |
| `[EFFECT USE: Presence, Origin, aid]` | a check made from that Maneuver may be rolled with that Attribute and that Constellation's Proficiency Bonus in place of its own (`same` keeps a term) | 3 |
| `[EFFECT GIVE: 1 situation, chosen; IF: RESULT(success)]` | on a Maneuver's own row: that result of its check gives another character a bonus (or a penalty) on its next roll with a Constellation, named when it is given (`chosen`) or by the line | 3 |
| `[EFFECT ALTER: Aid.critical-failure; VALUE: nothing]` | on a Talent: one property of that Maneuver is changed (a result to nothing, a window with `Aid.beneficial-duration`, its movement to a Step with `Move Together.movement; VALUE: step`, or how often it may be used with `Pay It Forward.limit; VALUE: round`) | 3 |
| `[EFFECT PERMIT: move; FOR: allies 0; LIMIT: round]` | on a Maneuver's own row: using it lets the adjacent ally you target make one Move now, outside its Opportunity, once a round | 3 |
| `[EFFECT SUBORDINATE: Aid; LIMIT: encounter]` | on a Maneuver's own row: using it performs that Maneuver as part of it, at this row's own cost and never the other's (the Subordinate Maneuver rule) | 3 |
| `[EFFECT SUBORDINATE: Quick Strike]` | ... or makes a Quick Strike as part of it, free, since the row's cost paid for it. Also `Focused Strike`, `Move` and `Step`. Several such lines on one row are its parts, made in the order written (0.52.0) | 3 |
| `[EFFECT APPLY: prone, target; IF: RESULT(success)]` | on a Maneuver's own row: that result of its check puts a Condition or a named Effect on the creature it was used on, by a button on the card (0.32.0) | 3 |
| `[EFFECT APPLY: off-guard; UNTIL: giver opportunity; IF: RESULT(critical failure)]` | ... or on yourself, at once, for a time | 3 |
| `[EFFECT APPLY: taking cover; UNTIL: movement or attack]` | ... or whenever the Maneuver is used, when no result is named; here until the creature moves or attacks (Take Cover; 0.47.0) | 3 |
| `[EFFECT REMOVE: prone]` | on a Maneuver's own row: using it takes the Condition or the named Effect off (0.32.0) | 3 |
| `[EFFECT APPLY: controlling; IF: RESULT(success)]` | on a Maneuver's own row: that result of its check sets the Bind its user is in, both sides. `controlling`: you Control the other fighter's weapon. `bound`: the Bind is neutral. `controlled`: the other fighter Controls yours (Gain Control; 0.46.0) | 3 |
| `[EFFECT DEF: -N condition]` | on a **Condition's own row** of `data/conditions.xlsx`: what the Condition does to whoever has it, with `N` for its own value (Frightened 2 is -2). A Condition's row reads `CHECK`, `SKILL`, `ATK`, `DEF` and `INIT` (0.33.0), `IMMUNE: TRAIT(...)` (0.35.0), `COST` (0.37.0), `CANNOT` (0.38.0), `MUST` (0.45.0), `COVER` (0.47.0) and `SPEED` (0.49.0), and its own `[RESOLVE ...]` block where the system runs the Condition (0.49.0) | 11 |
| `[EFFECT COST: 1; IF: TRAIT(Concentrate)]` | on a **Condition's own row**: while a creature has the Condition, what it uses that carries the trait costs that many more actions (Heedless; 0.37.0) | 3 |
| `[EFFECT CANNOT: evade]` | on a **Condition's own row**: while a creature has the Condition it cannot answer an attack, or a Maneuver's check, with that Defense (Grabbed; 0.38.0) | 3 |
| `[EFFECT CANNOT: move, step]` | ... or it cannot make those kinds of movement: `move`, `step`, `crawl`, `rush`, `leap`, `squeeze`, or `movement` for all six. A drag of a forbidden kind is refused (Grabbed, Prone, Supine; 0.45.0) | 3 |
| `[EFFECT MUST: escape]` | on a **Condition's own row**: while a creature has the Condition it may use only the Maneuvers named, and Pass. Anything else leaves its Maneuvers tab and is said when used anyway (Restrained; 0.45.0) | 3 |
| `[EFFECT COVER: +1]` | on a **Condition's own row**: while a creature has the Condition, the cover it has against an attacker is that many grades better: Lesser to Cover, Cover to Greater, Greater to Total. With no cover it gives nothing (Taking Cover; 0.47.0) | 3, 4 |
| `; UNTIL: recipient opportunity 2` | ... a GIVE's window: `giver opportunity` (the default), `recipient opportunity <N>`, `<N> rounds`, `encounter`. After APPLY, how long the Effect lasts, with `end` or `start` for the edge | 3 |
| `; UNTIL: movement or attack` | ... after APPLY alone: until the creature the Effect is on moves or attacks; `movement` or `attack` alone read too (0.47.0) | 3 |
| `; UNTIL: 2 rounds` | ... a duration in ROUNDS, counted from when the thing goes on (0.39.0) | 3 |
| `[EFFECT CHECK: -N condition; UNTIL: each round -1]` | on a **Condition's own row**: the Condition's value drops by 1 for each round that passes since it went on (Frightened; 0.39.0) | 11 |
| `; VALUE: nothing` | ... what an ALTER's property becomes | 3 |
| `; IF: RANK(Origin >= trained)` | ... while the owner's rank is at least that | 3 |
| `; IF: RANK(roll = untrained)` | ... while the rank the roll is made at is that (the borrowed Constellation's when a `USE` stands; on a `USE` line itself, the check's own rank before the swap). A Defense's number is read with no roll in hand, so a line that reaches Defenses with this condition (a bare `CHECK`, a `DEF`) is never part of one: the build warns | 3 |
| `; IF: SEEN` | ... for a recipient who can see the owner | 3 |
| `; IF: ALLIES(>=1, 0)` | ... while that many allies stand within the range (`ENEMIES`, `ALL`) | 3 |
| `; IF: CLAIM(when trading)` | ... when the player says so (a checkbox in the roll dialog, or Apply to next roll) | 3 |
| `; IF: RESULT(critical failure)` | ... on that degree (REROLL, GIVE, APPLY and REMOVE only) | 3 |
| `; IF: COST(2)` | ... when the version of the Maneuver listed at that many actions is the one used, whatever was paid for it (APPLY and REMOVE only; 0.32.0) | 3 |
| `; IF: EFFECT(Aid, used)` | ... once a roll of yours at your own Opportunity has used up a bonus another creature's Aid gave you (SUBORDINATE only) | 3 |
| `; IF: EFFECT(Taking Cover)` | ... while YOU have that Condition or named Effect (CHECK, SKILL, ATK, DEF, INIT and SPEED lines; 0.31.0) | 3 |
| `; IFT: EFFECT(prone)` | ... while the roll's OTHER PARTY has that Condition or named Effect (the same lines; 0.31.0) | 3 |
| `; IFT: EFFECT(wrong-footed, mine)` | ... and only when YOU put it there with a Maneuver's APPLY (0.32.0) | 3 |
| `; IFT: EFFECT(hidden)` | ... while the roll's other party is Hidden TO YOU; `IF: EFFECT(hidden)` while you are Hidden to it. `concealed` and `undetected` read the same way: each is one creature's state to another (0.48.0) | 3 |
| `; IFT: TRAIT(Fear)` | ... against an attack carrying the trait | 3 |
| `; IFT: MARKED` | ... against the creature the MARK named | 3 |
| `; IFT: X` | on a **Condition's own row** whose Takes is X: against the creature the Condition is about, and nobody else (Hidden to X; 0.48.0) | 3, 11 |
| `; IFT: BLOW` (`BLAST`, `BLIGHT`, `BEGUILEMENT`, `MELEE`, `RANGED`) | ... against that Threat, or a Blow by its reach | 3 |
| `; IFT: CHECK(intimidation)` | ... against a check of that Constellation read on this Defense | 3 |
| `; FOR: allies 15` | ... given to allies within 15 ft (`self`, `enemies`, `all`, `self+allies`) | 3 |
| `; LIMIT: round`, `; LIMIT: encounter` | ... the first time each round, or each encounter, for that one line. A Maneuver's own limit is the block `[LIMIT 1 round]` (0.44.0) | 3 |

## 1. The cell

- A line is one or more blocks in square brackets. A cell may hold any number of lines; a
  `[EFFECT ...]` block is best on a line of its own, for reading.
- A blank line is nothing. A line beginning with `#` is a comment.
- **`N/A` means the row has been looked at and gets no line** (0.26.1). Type it alone in the cell
  of a Talent or a Maneuver that needs no automation, and, since the evening of 2026-12-05, of
  one whose Effect no word of this document can say yet. It is no rule and no error: the pipeline
  treats the cell as empty, the Foundry Item's Automation box stays empty, and the red-cell tool
  never paints it and counts it apart, so a blank cell is one you have not reached yet and an
  `N/A` cell is one you have.
- **What a row still does by hand is listed in a report, never in the cell** (2026-12-05). A row
  that can be said in part carries the lines that read and nothing else; a row that cannot be
  said at all carries `N/A`. `skill-fields-report.md`, `human-fields-report.md` and
  `ancestry-fields-report.md` in the project root list, row by row, what stays with the table
  and the word each row would need. (The skills
  pass first wrote that in the cell, as a comment beginning `# Not automated:`; those comments
  were taken out the same day. A `#` line is still skipped like any comment.)
- `n/a`, `NA`, `N.A.`, `None` and a lone dash read the same as `N/A`, with or
  without brackets (`[N/A]`). It is the whole line: `N/A` inside a block (`[EFFECT N/A]`) is a
  mistyped effect and is still refused. A cell that says `N/A` and also carries rules is warned
  about, and the rules are what the build uses. On a Condition's row its own `[RESOLVE ...]`
  block is a marker and no rule (0.49.0), so `N/A` on a line beside it is no clash and is not
  warned about: the two together say "the system runs this, and the row has no lines".
- Case does not matter anywhere: `[effect check: 1 Condition, Aid]`, `[trait human]` and
  `IF: rank(ORIGIN >= Trained)` all read.
- Spaces are free around commas, colons and semicolons. One trailing period inside a block is tolerated.
- Names are the book's: Constellations (`Guard`, `Stealth`, `Elementalism`), Maneuvers (`Aid`, `Steady the Line`),
  Conditions (`prone`), Threats (`BLOW`), ranks (`trained`), Attributes (`presence`). A Maneuver's
  cost glyphs are ignored (`Aid` and `Aid ❶` are one name). The slug form (`armored-fighting`)
  reads too.
- Feet are a number with `ft` attached or not: `15`, `15ft`, `15 ft`. `0` means adjacent.
- A block ends at the first `]` outside parentheses (0.18.1): a `CLAIM(...)` text may say
  "[per the table]" and the block runs on to its own `]`. Outside a condition's parentheses
  nothing a block carries contains one.

A line the parser cannot read **fails the release build** (`node assets/build_all.mjs`) with the
Constellation, the Talent, the line number and what is wrong, before anything is written to the
pack sources. **The content loop is lenient** (`sync_content.cmd`, `node assets/build_all.mjs
--content`; since 2026-11-07): the same line is listed under an AUTOMATION ERRORS banner and
stored on its Item as an error, which the Item sheet's Automation panel shows in red and the
engine skips, exactly as a GM's wrongly edited textarea line is treated in an open world; the
lines that did read on the same cell are rules as usual. So a sheet half-authored (a `[Medicine
trained]` before the Medicine sheet exists) still builds, and the release stops until it is
mended. Nothing is ever thrown at the table over a cell.

**Red cells in the workbooks.** `python assets/highlight_automation.py` (2026-11-08) paints every cell
this parser cannot read solid red in `data/*.xlsx`, with a cell comment giving the message for each
line and why: mis-typed (the nearest name offered when one is close), no kind yet (nothing in this
document reads what the line asks), or not yet readable (the cell is right, but the name it uses
is a tab the converter reads nothing from, because its header row says neither a Constellation's
sheet nor a sheet of actions; no workbook has a `_Tree Index` since 0.40.0, so a tab is what its
header says). Fix the
cell and run it again and its red goes. `automation-cells-report.md` in the project root lists the
red cells and the kinds they ask for.

**A bare effect line in a cell is refused** (since 0.18.0; it read with a warning in 0.17.0).
`IMMUNE: prone; LIMIT: encounter` on a line of its own, without the `[EFFECT ...]` wrapper, is one
error quoting the block to write. The bare line is the form of the sheet's custom effects alone
(section 6), as FG's Character Effects field takes the bare string.

**The 0.13.0 form is refused since 0.17.0.** A line in the old operator shape (`bonus: +1,
Condition, Aid, IF(Origin=Trained)`, `grant: 1, Calling`, `aura: 15ft, allies, VISIBLE`, `prevent:
Prone, ONCE(encounter)`, or a `mark:`, `reroll:` or `ignore:` line carrying `IF(...)`-style
operators) is one error naming this document; section 9 maps each old operator to its component.
The 0.10.0 prose form (`bonus: +1 Condition to Aid if Human is Expert`) stays refused.

## 2. Feature lines: what owning the Talent does

A feature line is one or more **blocks** in square brackets, `[KEYWORD data]`, any number on a line.
Each block is one rule.

| block | means | stored kind |
|---|---|---|
| `[TRAIT Human]` | the character has the trait (the Ancestry's on its Root; any Talent may add one) | `trait` |
| `[SIZE Medium]` | the body's Size: Tiny, Small, Medium, Large, Huge, Gargantuan | `size` |
| `[SPEED 6]` | Speed in feet per Move; `[SPEED +1]` or `[SPEED -1]` adjusts it | `speed` |
| `[REACH 2]` | Natural Reach in feet, an Ancestry's own, written on its Root (0.30.0); `[REACH +1]` or `[REACH -1]` on any Talent adjusts it. With no block, Natural Reach comes from Size | `reach` |
| `[VIGOR 8]` | Vigor per level (the Ancestry's); `[VIGOR opening 12]` a Calling's Opening Vigor | `vigor` |
| `[SENSES Low-light vision]` | a sense, added to the list | `sense` |
| `[LANGUAGE Common, Serrovine]` | languages known, comma separated | `language` |
| `[Acrobatics trained]` | a Trained Root in that Constellation at creation, FG's own form for a proficiency: one directed Talent Point that buys the Root (a Background's, a Calling's). `[Lore trained]` lets the player name the Lore. Only `trained` reads: nothing grants a higher rank at creation | `grant` |
| `[POINT Skill]` | a Talent Point at creation, by scope: `Opening` (a Root of a Constellation not yet opened), `Calling`, `Skill` (a Lore included), `Lore`, `Defense`, `Combat Style`, `Comet` (anywhere you qualify); `[POINT 2 Skill different]` is two points in different Constellations | `grant` |
| `[MANEUVER Steady the Line]` | the Maneuver of that name, a row of a sheet of actions (a `data/actions_*.xlsx` workbook), is the character's: copied onto the sheet when the Talent lands, listed under "From your Talents", used from there, gone with the Talent. The row's own Cost and Automation are the Maneuver's | `maneuver` |
| `[TALENT Weapon Familiarity]` | a Talent handed over free, no point spent (the Free Talent column's successor) | `talent` |
| `[CHOICE Weapon Group]` | a build-time pick the Talent demands (the Choice column's successor) | `choice` |
| `[AURA 15 allies]` | the ring on the map: range in feet, whom it is about (`allies`, `enemies`, `all`). Every ring is preview-only until its owner shows it from the Auras window (0.17.0; the old `visible` word is refused) | `aura` |
| `[AURA 15 allies; DEF: 1 situation; IF: SEEN; IFT: TRAIT(Fear); LIMIT: round]` | the ring **carrying its effect** (0.18.0): after the semicolon, one effect line (section 3) whose `FOR` is the ring, so "15 feet, allies" is said once; a `FOR:` inside the block is refused. Stored as two rules, the ring and the effect. A second effect on the same ring is a second block with the same range and audience, drawn once; two rings on one Talent draw the first | `aura`, and the effect's kind |
| `[VISIBLE prone or supine]` | on a **Maneuver's own row**: when the Maneuvers tab lists the row (0.28.0; the keyword is `VISIBLE` since 0.40.0). The tab lists the row only while every block on it holds; `or` inside a block gives alternatives, `not` turns a word round, and a second block is a condition that must also hold. Nothing is refused by it. The words are in section 4 | `visible` |
| `[CHECK Athletics vs Evade or Guard]` | on a **Maneuver's own row**: the check the Maneuver rolls (0.34.0). Left of `vs`, what is rolled: a Constellation, several joined by `or` (the user's own pick), or `relevant`. Right of it, what the roll is read against: a Defense, several joined by `or` (the target's pick), or a number. With no `vs` the Threshold is typed when it is rolled. The forms are in section 4. `CHECK:` with a colon, inside `[EFFECT ...]`, is a different thing: a bonus to checks (section 3). On an **Exploration Activity's own row** the block is the check the Activity rolls on the road: one Constellation or `relevant`, and no `vs` (0.41.0) | `check` |
| `[TRAVEL SPEED half]` | on an **Exploration Activity's own row**: the Travel Speed while a member is on the Activity, `full`, `double` or `half` (0.41.0). One block to a row. Section 4 | `travel` |
| `[INIT OPTION Endure]` | on an **Exploration Activity's own row**: the Constellation a member on the Activity MAY roll for Initiative, in place of their usual one; `[INIT OPTION relevant]` offers the one the member picked for the Activity (0.41.0). One block to a row. `INIT:` with a colon, inside `[EFFECT ...]`, is a different thing: a bonus to Initiative (section 3). Section 4 | `initiative` |
| `[LIMIT 1 round]` | on a **Maneuver's own row**: how often the Maneuver may be used (0.44.0): the number of uses, then the window, `opportunity`, `round`, `encounter` or `day`, then `per target` when each creature targeted is counted apart. One block to a row. Nothing is refused by it: a used-up row leaves the Maneuvers tab, and a use past the limit goes ahead and is said. `LIMIT:` with a colon, after an effect and a semicolon, is a different thing: that one line's own count (section 3). Section 4 | `limit` |
| `[EFFECT ...]` | an effect block: section 3 | the tag's kind |

**The chassis is written on the Root.** The Human's `[TRAIT Human][SIZE Medium][SPEED 6][VIGOR 8]`
and the Serrovanian's `[LANGUAGE Common, Serrovine]` are the authoring of the Ancestry's and the
Culture's facts since 0.16.0, and **since 0.40.0 they are the only source**: no workbook has a
`_Tree Index` any more, so the columns that once carried Vigor, Size, Speed, Senses, Traits,
Languages and a Calling's Skills are read by nothing. An Ancestry's Root with no `[VIGOR n]` stops
the build (it would ship Vigor 0 in silence); one with no `[SIZE ...]` or `[SPEED n]` is taken as
Medium and 6 ft, with a warning; a Culture's Root with no `[LANGUAGE ...]` grants none, with a
warning. The roster's hand-kept Opening Vigor column must still agree with a Calling's `[VIGOR
opening N]`.
The pipeline (`assets/parse_rules.mjs`) carries the Root's blocks into the roster records the web
app, the compendium docx and the Foundry build read, so every consumer sees one source.

**`@Maneuver[Name]` in an Effect cell.** A Talent that grants a Maneuver need not repeat the
Maneuver's text: `@Maneuver[Oathbound]` in its Effect is replaced, wherever the Effect prints (the
web app, the docx, the Talent Item, the wizard's card), by the Maneuver's block: its name and cost,
Trigger, Requirements and Effect from the row. A name that is no row fails the build.

## 3. Effect blocks: what the Talent does to a roll

```
[EFFECT TAG: <value> <type>, <descriptor>; <component>; <component> ...]
```

The **tag** names what is modified. A **modifier tag** (`CHECK`, `SKILL`, `ATK`, `DEF`, `INIT`,
`SPEED`, `GIVE`) takes a signed whole number and a bonus type (`situation`, `condition` or `gear`, the
book's three; FG's `[bonus]`), then at most one descriptor after a comma (`GIVE` exactly one). The
other tags (`IMMUNE`, `MARK`, `REROLL`, `IGNORE`, `USE`, `ALTER`, `PERMIT`, `SUBORDINATE`, `APPLY`,
`REMOVE`, `COST`, `CANNOT`, `MUST`, `COVER`) take descriptors alone; `USE` takes exactly three, `ALTER`, `PERMIT`,
`SUBORDINATE` and `COST` exactly one (`COST`'s is its number of extra actions), `CANNOT` one
Defense or a list of kinds of movement, `MUST` a list of Maneuvers, `COVER` one (its number of
grades), `APPLY` and `REMOVE` one or two,
and never a value or a type. No bonus is untyped.

| tag | modifies | descriptor | stored kind |
|---|---|---|---|
| `CHECK: 2 condition, diplomacy` | checks of a Constellation or made from a Maneuver (`CHECK: 1 condition, aid`); with no descriptor EVERY ROLL AND THRESHOLD: Skill checks, Initiative, attacks, Defenses (0.36.0, ruling 366; through 0.35.1 it meant what `SKILL` means). With `IF: RANK(roll ...)` a bare `CHECK` reaches checks, attacks and an Initiative rolled with a Skill, and no Defense (the build warns): for checks alone write `SKILL` | a Constellation or a Maneuver by name; a Lore is refused | `bonus` |
| `SKILL: 1 situation` | every check that is no attack and no Defense, an Initiative rolled with a Constellation among them (ruling 111). Never a check or an Initiative rolled with a Defense's Constellation, so not the default Initiative (it rolls Awareness) and not an adversary's. The narrow word, and what a bare `CHECK` meant through 0.35.1 (0.36.0, ruling 368) | none: to name a Constellation or a Maneuver write it after `CHECK` | `bonus` |
| `ATK: 1 condition` | every Strike and Cast | none | `bonus` |
| `DEF: 1 situation, guard` | a Defense's roll and Threshold; with no descriptor all four | `evade`, `guard`, `endure`, `awareness` | `bonus` |
| `INIT: 1 situation` | Initiative. On an **Exploration Activity's own row** the line is the Activity's gift: `INIT: 1 situation; FOR: allies` goes to the other party members when the encounter begins, and is read by nothing else (0.41.0; section 4, `initiative`) | none | `bonus` |
| `SPEED: 1 situation` | feet on a Move (not a Step, a Rush or a Leap) | none | `bonus` |
| `IMMUNE: prone` | the Condition does not land; `IMMUNE: expose` a Zone a Stop would Expose stays closed (FG's own `IMMUNE: [condition]`) | a Condition by name, or `expose`; on a Condition's row, `TRAIT(<Trait>)` (0.35.0, section 4) | `prevent` |
| `MARK: enemies` | using the Talent or Maneuver names one creature, the player's target, until the encounter ends; `enemies` or `all` | who may be named | `mark` |
| `REROLL: diplomacy` | the card of a matching roll offers to throw the die again; no descriptor means any check | a Constellation | `reroll` |
| `IGNORE: terrain, mud, decking` | difficult terrain of those kinds costs nothing; `IGNORE: terrain` alone every kind | `terrain`, then kinds | `ignore` |
| `USE: Presence, Origin, aid` | the two base terms of a check made from a Maneuver's own Item, written `USE: <Attribute>, <Constellation>, <Maneuver>`: the Attribute Bonus and the Proficiency Bonus are the named Attribute's and the named Constellation's in place of the check's own, offered in the roll dialog; nothing else on the roll changes (0.21.0) | exactly three: an Attribute or `same`, a Constellation or `same`, then a Maneuver by name | `substitute` |
| `GIVE: 1 situation, chosen` | what a result of this Maneuver's check gives ANOTHER character: a bonus or penalty on that character's next roll with a Constellation. Written on the Maneuver's own row, one line for each degree that gives something, each with `IF: RESULT(<degree>)` (0.22.0) | exactly one: `chosen` (the Constellation is named when the result is given) or a Constellation by name | `give` |
| `ALTER: Aid.critical-failure` | one property of a Maneuver, changed by a Talent: `ALTER: <Maneuver>.<property>; VALUE: <value>`. The properties read are in the Property vocabulary below (0.22.0; `movement` since 0.24.0, `limit` since 0.25.0) | exactly one: the Maneuver by name, a dot, the property | `alter` |
| `PERMIT: move` | using this Maneuver lets the creature you target make one Move now, outside its Opportunity, paying for it itself; your own next drag is the Maneuver's Move, already paid. Written on the Maneuver's own row, with `FOR:` saying who may be permitted and how near (`FOR: allies 0` is an adjacent ally) and `LIMIT:` its Frequency (0.24.0), which is read as the row's own limit since 0.44.0 (section 4, `limit`) | exactly one: what is permitted (`move`) | `permit` |
| `SUBORDINATE: Aid` | using this Maneuver performs the named Maneuver as part of it. The named Maneuver keeps its own check, results and requirements; its own cost is never charged, and the cost printed on THIS row is the only one paid (the Subordinate Maneuver rule, below). Written on the Maneuver's own row, with `IF: EFFECT(<name>, used)` its trigger when it has one and `LIMIT:` its Frequency (0.25.0), which is read as the row's own limit since 0.44.0 (section 4, `limit`). Since 0.52.0 the name may also be `Quick Strike`, `Focused Strike`, `Move` or `Step`, and a row may carry several `SUBORDINATE` lines, its parts in order | exactly one: the Maneuver performed, by name, or one of the four acts | `subordinate` |
| `APPLY: prone, target` | using this Maneuver puts a Condition or a named Effect on a creature: `APPLY: <Effect>[, self \| target]`. With `IF: RESULT(<degree>)` on that result of its check, with none whenever it is used; `UNTIL:` says how long. On yourself it lands at once; on a target by a button on the card. Written on the Maneuver's own row (0.32.0) | the Effect (a Condition, `frightened 2` for one with a value, or a name of your own), then `self` (the default) or `target` | `apply` |
| `REMOVE: prone` | using this Maneuver takes a Condition or a named Effect off a creature: `REMOVE: <Effect>[, self \| target]`, with the same `IF:` components and no `UNTIL:`. Written on the Maneuver's own row (0.32.0) | the Effect, then `self` (the default) or `target` | `apply` |
| `COST: 1` | while a creature has this Condition, what it uses costs that many MORE actions: `COST: <n>; IF: TRAIT(<Trait>)`. A whole number from 1 to 6, and the one condition it takes, the trait of the thing being used. Written on a Condition's own row and nowhere else yet (0.37.0; Heedless). Not the condition `COST(<n>)` below, which asks which version of a Maneuver was used | the number of extra actions | `cost` |
| `CANNOT: evade` | while a creature has this Condition it cannot use that Defense to answer an attack, or a Maneuver's check read against it: `CANNOT: <Defense>`, one of Evade, Guard, Endure, Awareness (0.38.0; Grabbed). Or it cannot make those kinds of movement: `CANNOT: move, step`, any of `move`, `step`, `crawl`, `rush`, `leap`, `squeeze`, or `movement` for all six (0.45.0; Grabbed, Prone, Supine). A Defense and a kind of movement are separate lines. No component follows it. Written on a Condition's own row and nowhere else yet | one Defense, or kinds of movement | `cannot` |
| `MUST: escape` | while a creature has this Condition it may use only the Maneuvers named, and Pass: `MUST: <Maneuver>[, <Maneuver> ...]`. Every other row leaves its Maneuvers tab and is said when used anyway, every kind of movement the line does not name is refused, and its Reactions and Postures are taken away. No component follows it. Written on a Condition's own row and nowhere else yet (0.45.0; Restrained) | the Maneuvers, by name | `must` |
| `COVER: +1` | while a creature has this Condition, the cover it has against an attacker is better by that many grades: `COVER: +<n>`, a whole number from 1 to 3 (`+1 grade` reads too). Lesser becomes Cover, Cover Greater, Greater Total; with no cover against an attacker it gives nothing. What cover a creature has is found or set on each attack, never written in a cell. No component follows it. Written on a Condition's own row and nowhere else yet (0.47.0; Taking Cover) | the number of grades | `cover` |

**The Subordinate Maneuver rule** (Mike, 2026-11-15; ruling 245). When a Maneuver says to perform
another Maneuver as part of it, the other is done at the first Maneuver's listed cost: it costs no
additional actions, unless the row says otherwise. So an Aid made as part of Pay It Forward ⓿ costs
nothing, whatever Aid's own row prints. Everything else about the subordinate Maneuver stands: its
check, its results, its requirements. No row says otherwise yet, so the grammar has no word for an
extra cost; one comes with the first row that charges it. **The same rule covers a Strike, a Move
and a Step made as part of a Maneuver** (0.52.0; Mike, 2026-12-06: "Build the word first"): each
costs nothing more, and a row may name several parts, made in the order written (section 4,
`subordinate`).

A bonus to a Constellation moves its **Threshold as well as its roll** (section 7). A bonus to a
Maneuver is applied when the roll is made from that Maneuver's Item and otherwise **offered**
unticked in the roll dialog ("Humanity: Aid"; ruling 122). A `USE` is **offered** in the roll dialog
too, but only when the roll is made from the Maneuver's own Item and never on another check: a
checkbox naming the two pairs ("Cooperative Instinct: Presence and Origin (Trained) in place of
Wits and Crafting (Untrained)") with the signed difference in the total beside it, ticked by
default when the swapped total is strictly higher (rulings 218 and 219; section 4, `substitute`).

**Components** follow the tag, each after a semicolon:

| component | means |
|---|---|
| `IF: <condition>` | about the owner, or the roll itself |
| `IFT: <condition>` | about the other party: the attacker you answer, the defender your Strike meets, the attack itself |
| `FOR: allies 15` | who receives it: `self` (the default), `allies`, `enemies`, `all`, `self+allies`, within that range of the owner; `FOR: self` takes no range |
| `LIMIT: round` | the first time it would apply to each recipient in a round, and not again until the next round |
| `LIMIT: encounter` | the first time in an encounter, and not again until the next. Outside an encounter either applies every time, said on the card |
| `LIMIT: round` after `PERMIT` or `SUBORDINATE` | the Maneuver's own Frequency, the older way of writing it: read as the row's limit, as `[LIMIT 1 round]` is, counted on the user and never refused (0.44.0; section 4, `limit`) |
| `UNTIL: recipient opportunity 2` | after `GIVE`: the window in which the result may be used (the Window vocabulary below); with none, `giver opportunity`. After `APPLY` (0.32.0): how long the Effect stays, where the window may also name its edge (`giver opportunity end`, `recipient opportunity start`); with none the Effect stays until something takes it off. Either may be counted in rounds, `UNTIL: 2 rounds` (0.39.0). After `APPLY` alone the window may end at an event, `UNTIL: movement or attack` (0.47.0; Events, below). On a **Condition's own row** a `CHECK`, `SKILL`, `ATK`, `DEF` or `INIT` line may say `UNTIL: each round -1`, which is the Condition's own value dropping (section 11). Every other tag refuses it by name, `REMOVE` included |
| `VALUE: nothing` | after `ALTER` alone: what the property becomes, `nothing` for a result and a window for a duration (`VALUE: recipient opportunity 2`). Every other tag refuses it by name |

Both `IF:` and `IFT:` accept every condition (FG's own users mix them); the idiomatic prefix is the
one in the table. Several `IF:`/`IFT:` components on one line must all hold.

| condition | means | idiom |
|---|---|---|
| `RANK(Origin >= trained)` | the owner's rank in that Constellation: `=`, `>=` or `<=`; `Origin` is the pooled Ancestry, Bloodline and Culture rank; a group (a Combat Style, a magical specialty) is refused naming its parent | `IF:` |
| `RANK(roll = untrained)` | the rank the roll is made at, Handling included (`roll` is the reserved word): the borrowed Constellation's when a `USE` stands (ruling 217); on a `USE` line itself, the check's own rank, before any swap | `IF:` |
| `SEEN` | the recipient can see you: a straight line from their token's centre to yours crosses no sight-blocking wall, your token is not hidden, and you are Observed or Concealed TO THAT CREATURE (ruling 170; since 0.48.0 the last part is asked of the two creatures, so a Blinded recipient, or one you are Hidden to, does not see you while another does) | `IF:` |
| `ALLIES(>=1, 0)` | how many allies stand within the range of the owner; `>=`, `<=`, `=`, `>`, `<` | `IF:` |
| `ENEMIES(>=2, 15)` | how many enemies stand within the range | `IF:` |
| `ALL(>=3, 5)` | how many creatures of either side stand within the range | `IF:` |
| `CLAIM(when trading)` | the player decides: the bonus is a checkbox in the roll dialog with these words as its hint, unticked; the Effects tab's "Apply to next roll" and the pin on the Talent's row arm it for the next roll (ruling 174) | `IF:` |
| `RESULT(critical failure)` | the roll's degree: `critical success`, `success`, `failure`, `critical failure`. Only `REROLL` (the degree that offers the die again), `GIVE` (the degree that gives the result) and `APPLY` and `REMOVE` (the degree that puts the Effect on, or takes it off) read it | `IF:` |
| `COST(2)` | which version of the Maneuver was used, by its listed cost (0.32.0; ruling 318), for a row that prints a table of results for each cost (Trip, Grapple, Demoralize). Never a price a Condition raised (0.37.0, ruling 380): a Heedless creature that pays ❷ for a ❶ Maneuver gets the ❶ results. 0 to 12. Only `APPLY` and `REMOVE` read it. Where nothing is paid (outside an encounter, or with action tracking off) a row with one cost reads that cost, and a row with a range asks which version this use is | `IF:` |
| `EFFECT(Aid, used)` | a used Effect (0.25.0): a roll of yours, made at your own Opportunity that is still running, has used up the Effect of that name, and it was a bonus another creature gave you. The name is the Maneuver whose result it was. Only `SUBORDINATE` reads it, and only after `IF:` | `IF:` |
| `EFFECT(Taking Cover)`, `EFFECT(prone)` | a creature HAS it now (0.31.0): a Condition by its name, or a named Effect, anything on the creature that is no Condition (the Effects list, below). **The prefix says whose: `IF:` is the creature rolling, `IFT:` the roll's other party.** A line may hold one of each. Only the `bonus` lines read it (CHECK, SKILL, ATK, DEF, INIT, SPEED), and not beside a `FOR` that reaches others, an aura's ring included. After `IFT:` it is refused on an INIT or a SPEED line (neither has another party) and beside `IF: CLAIM(...)` (a claim is asked before the other party is known) | `IF:` or `IFT:` |
| `EFFECT(wrong-footed, mine)` | the same, narrowed to an Effect that the creature rolling put there with a Maneuver's `APPLY` (0.32.0; ruling 319): "Wrong-Footed to you". An Effect put on by any other means (a GM's hand, a Critical Hit, another creature's Maneuver) is not yours. Read after either prefix, by the same lines | `IFT:` |
| `EFFECT(hidden)`, `EFFECT(concealed)`, `EFFECT(undetected)` | awareness (0.48.0; rulings 543 and 544): each of the three is one creature's state TO another, so where the roll has two parties the question is asked of those two and never of a status. `IF: EFFECT(hidden)`: you are Hidden to the roll's other party. `IFT: EFFECT(hidden)`: the other party is Hidden to you. The state is the one named and no other (Undetected is not Hidden), and it is the worse of what is known and what the light and the fog allow at that moment. A roll at nobody asks the creature's own status, which means "to everyone". Such a line is never part of the number on a sheet, and `mine` is refused: there is nobody for it to be. **On an attack line it is read for each defender**, as the attack resolves against that one, and never on the die rolled before the defenders are known: `[EFFECT ATK: 2 situation; IF: EFFECT(hidden)]` counts against a defender you are Hidden to and not against one that sees you. Two of the three for one side of one line are refused (a creature is in one state to another: write a line for each, and one Talent's lines count once); `IF: EFFECT(hidden)` beside `IF: CLAIM(...)` is refused on an `ATK` line; and `EFFECT(observed)` is refused, since Observed is no Condition and a line cannot yet ask for "none of the three" | `IF:` or `IFT:` |
| `TRAIT(Fear)` | the attack answered carries the trait (a weapon's, an adversary attack's or a spell Talent's), matched on its first word; the build warns when nothing shipping carries it (ruling 171). On a `COST` line it is the trait of the thing being USED, written `IF: TRAIT(Concentrate)`, one word, and only a trait the thing carries outright counts (0.37.0) | `IFT:` |
| `MARKED` | the other party is the creature this Talent's or Maneuver's `MARK` named (FG's `IFT: CUSTOM(Hunt Prey)`) | `IFT:` |
| `X` | the other party is the creature this Condition is about (0.48.0): on a Condition's row whose Takes is X, the X of "Hidden to X". No parentheses. Read by the `bonus` lines that have another party (CHECK, SKILL, ATK, DEF), so `[EFFECT DEF: 4 situation, evade; IFT: X]` on Hidden's row is +4 Evade against the one creature you are Hidden to and nothing against anyone else. Refused on a Talent, a Maneuver and a custom effect, on a row whose Takes is not X, and on INIT and SPEED lines | `IFT:` |
| `BLOW` | the Threat answered is a Blow (a weapon's Strike, an adversary's attack row) | `IFT:` |
| `BLAST` | the Threat answered is a Blast | `IFT:` |
| `BLIGHT` | the Threat answered is a Blight | `IFT:` |
| `BEGUILEMENT` | the Threat answered is a Beguilement | `IFT:` |
| `MELEE` | a Blow that reached by hand | `IFT:` |
| `RANGED` | a Blow that reached by a missile or a throw | `IFT:` |
| `CHECK(intimidation)` | the check read against this Defense rolls that Constellation (a character's Demoralize against your Guard reads your live Threshold, ruling 179) | `IFT:` |

**Who.** Allies are tokens of the same disposition as the owner on the scene, as the Support rule
counts them: never a party token, a hidden token, or a Dying, unconscious or dead body. Enemies are
tokens of the opposite disposition. `all` is everyone but the owner. Ranges are measured edge to
edge in feet; `0` is adjacency.

**A range is three-dimensional (0.42.0).** A creature's space is twice as tall as it is wide (a
Medium creature stands 6 ft). Where two creatures stand at different elevations, the vertical part
of the distance runs from the top of the lower body to the feet of the higher one, and joins the
flat part as one straight line. So an ally on a 3 ft crate beside you is adjacent (`0`), and one
10 ft overhead is 4 ft away. This holds for every distance a cell writes: `FOR: allies 15`, the
ring of an `[AURA ...]` block as its effect reads it, `ALLIES(...)`, `ENEMIES(...)`, and the
`[VISIBLE ...]` words `adjacent`, `in reach` and `within <feet>`. The ring an aura DRAWS stays on
the ground. No word in the grammar changed.

**Rank.** `untrained`, `trained`, `expert`, `master`, `legendary`.

**Attribute.** `might`, `agility`, `wits`, `presence`: the first descriptor of `USE`. The word
`same` stands there, or in the second descriptor, for a term the check keeps: it means "the term
this check would use without this line".

**Window** (0.22.0). How long a result a Maneuver gave may be used, after `UNTIL:` on a `GIVE` line
and after `VALUE:` on an `ALTER` of a duration. `giver opportunity` is until the giver's next
Opportunity begins, and is what a `GIVE` has when it says nothing; `giver opportunity 2` waits for
the second. `recipient opportunity 2` runs through the END of the recipient's second upcoming
Opportunity (an Opportunity already running when the result is given is not counted). `encounter`
is until the encounter ends. Every window also ends with the encounter, and outside an encounter a
result lasts until it is used, replaced or removed.

After `UNTIL:` on an `APPLY` line (0.32.0) the same words say how long the Effect stays on the
creature, and the window may name its edge, which a `GIVE` window never does:

| window | the Effect stays |
|---|---|
| `giver opportunity` | until the next Opportunity of the creature that used the Maneuver BEGINS ("until your next Opportunity") |
| `giver opportunity end` | through the END of that creature's next Opportunity ("until the end of your next Opportunity") |
| `recipient opportunity` | through the END of the next Opportunity of the creature the Effect is on |
| `recipient opportunity start` | until that creature's next Opportunity BEGINS |
| `giver opportunity 2`, `recipient opportunity 2 start` | the same, counting to the second |
| `encounter` | until the encounter ends |
| no `UNTIL:` | until something takes it off: a `REMOVE` line, or a hand |

An Opportunity already running when the Effect is applied is never the one counted. A window is
counted in an encounter, so a line with `UNTIL:` is not applied outside one, and its card says so
(ruling 316). `start` may also be written `begin`.

**Events** (0.47.0; rulings 516, 520, 525 and 526). After `UNTIL:` on an `APPLY` line, and nowhere
else, a window may end when the creature the Effect is on does something:

| window | the Effect stays |
|---|---|
| `movement or attack` | until that creature moves or attacks, whichever comes first (Take Cover) |
| `movement` | until it moves |
| `attack` | until it attacks |

- **Movement is any movement of the creature's own**: a Move, a Step, a Crawl, a Rush, a Leap or
  a Squeeze, by its own drag in an encounter. Being pushed does not end it, nor does a drag the
  GM makes outside the creature's Opportunity, an undo, or a drag with Unconstrained Movement
  on. This is the rule a Bind uses.
- **An attack is** a Strike or a Cast once its dice are in, a Reaction's Strike included, or a
  Maneuver with the Attack trait once its use is final (Trip, Shove, Disarm, Reposition, Bull
  Rush, Gain Control). A Strike that is cancelled ends nothing, and neither does Preparing one:
  the Finish does.
- **The words are these two.** `move`, `step`, `strike`, `you Move, Step or Attack`, `movement
  and attack` and the like are told what to write. One kind of movement alone has no word.
- **Counted by no clock**: no turn change and no round ends it. It also ends with the
  encounter. Outside an encounter the line is not applied, and its card says so (ruling 525).
- **`GIVE` and an `ALTER` of a duration refuse it** by name, and so does `APPLY` beside a
  Condition with a value.
- **Said in chat when it ends**: on the move's own card where there is one, else on a small
  card headed "No longer in effect".

**Rounds** (0.39.0; rulings 393, 394 and 397). Mike, 2026-11-19: "durations like opportunities
and rounds are always counted when it was applied. So if someone was 3rd in initiative, and the
effect lasts for 1 round, it will last until their first turn in the next round."

| window | it lasts |
|---|---|
| `1 round` | until the fighter whose Opportunity it was, when the thing went on, begins their FIRST Opportunity of the next round |
| `2 rounds`, `<N> rounds` | until that fighter's first Opportunity of the Nth round after (1 to 99) |
| `each round -1` | on a Condition's own row alone: the Condition's value drops by 1 at each such moment, and at 0 the Condition is gone |
| `each 2 rounds -1`, `each round -2` | the same, every second round; or by 2 (1 to 9) |

- **There is no round's end and no round's start.** `round end`, `end of the round`, `next
  round` and the like are told to write a count.
- **The book's own words read**: `for 2 rounds`, `for the next 2 rounds`, `the next 2 rounds`.
  `round` and `rounds` read alike after any count, `every` reads as `each`, and the minus may be
  the hyphen or the minus sign a word processor makes of it.
- **A round holds several circuits of Opportunities**, so only that fighter's FIRST Opportunity
  of a round counts. "1 round" is therefore not a fixed amount of play: put on late in a round
  by the first fighter in the order, it ends as the next round opens.
- **If that fighter is out of the fight** (defeated and passed over by the tracker, or removed
  from it), the next fighter in the order stands in for them (ruling 397): the next one after
  its place, wrapping to the top. With nobody left, or when nobody's Opportunity was running
  as the thing went on, the count falls at the round's end.
- **Counted from the Maneuver's use** (ruling 400): its check card remembers the round and whose
  Opportunity it was, so an Apply or Give button pressed late does not move the count, and a
  request that waited on its target is counted from when it was made. (A window of
  Opportunities is still counted from the press, as before.)
- **A window in rounds is read wherever a window is**: after `UNTIL:` on `APPLY` and `GIVE`, and
  after `VALUE:` on an `ALTER` of a duration (`VALUE: 2 rounds`). `each round -1` is read on a
  Condition's own row and nowhere else.
- **A result given before the Combat has started** and lasting some rounds is counted from
  round 0 with nobody's Opportunity, so `1 round` ends with round 1.

**Property** (0.22.0). What an `ALTER` may change of the results a Maneuver gives, after the dot:
`duration` (every result's window), `beneficial-duration` (the window of the results that give a
bonus, so a penalty keeps its own), and the four results by degree, `critical-success`, `success`,
`failure`, `critical-failure`, each of which is changed to `nothing`. Since 0.24.0 one more, which
is not about what the Maneuver gives: `movement`, changed to `step`, so that a drag within half
Speed made as part of the Maneuver is a Step for everyone who moves in it (Coordinated Footwork, of
Move Together). Since 0.25.0 another: `limit`, changed to `round` or `encounter`, which changes the
window of the Maneuver's own limit (Reciprocal Effort, of Pay It Forward: once a round in place of
once an encounter); it never adds a use or changes the number, and a row with no limit stays
unlimited (section 4, `limit`). Any other
property is refused as not read yet. Where two lines change one Maneuver, `beneficial-duration`
stands over `duration` in either order, and of two changes to one property the later stands.

**The Effects list** (0.31.0; rulings 305 to 310). Mike, 2026-11-17: "assuming each Actor has an
Effects list of whatever effects they have, conditions, etc.", a line "should just look for a
string in that Effects list." A creature's Effects are two things, and nothing new is stored for
either:

- **Its Conditions.** Every Condition is an effect on the creature, and so are the Bind's three
  states (`bound` for a neutral Bind, `controlling`, `controlled`), Preparing, Spent, Wounded and
  Dying. A line names one by the book's name; spaces, hyphens and case do not matter.
- **Its named Effects:** every other active effect on it, by its name. The GM (or the player, on
  their own sheet) adds one on the Effects tab with the plus beside "Active Effects" and names it
  ("Blessed"); the tag beside it says how a line reads it, `EFFECT(Blessed)`. A character's custom
  effect rows count too, by their label. An effect that is switched off counts for nothing. A
  name is letters, digits, spaces, hyphens and apostrophes, and case and spacing do not matter
  when it is read. An effect named with anything else ("Blessed!", "Cover, Greater") is on no
  list, since no line could write its name, and its tag says "not read".

A Condition's name is reserved: `EFFECT(prone)` is always the Condition, so an effect that is only
CALLED "Prone" is read by nothing, and its tag says so. An Exposed Zone is the Zone's own and is
not read as an Effect; nor, since 0.40.1, is a Critically Hit Zone. `[VISIBLE exposed]` and
`[VISIBLE critically hit]` read both, off the Zone itself (section 4, `visible`), and no other
line reads a Zone's state. (`IMMUNE: expose`, which may also be written `exposed`, is an older
word about something else: an Expose that does not land.) Only the exact shape is the Zone's
state, the word alone or the word and one Zone: a name that merely begins with one (`Exposed
Nerve`, `Critically Hit Hard`) is a named Effect like any other.

Three lines read the list: `[VISIBLE ...]` on a Maneuver's row (section 4), and `IF: EFFECT(...)`
and `IFT: EFFECT(...)` on a bonus line (the table above). A rule reads a named Effect off any
creature. The hover card shows one made by hand to the creature's owner and the GM alone (a GM
may keep a private note as an effect on an adversary); one a Maneuver applies (0.32.0) shows to
everyone, as a Condition does (rulings 309 and 320).

What the name may not be: `not` in front (it turns a whole condition round: `[VISIBLE not effect
Blessed]`; a bonus line has no `not` yet); a Condition with a number (`Fatigued 2`: a value is
not compared, so write `fatigued`); `or` or `and` as a word. The Off-Guard a first Torso Wound
makes lasting is a number on the Defenses and not the Condition, so `EFFECT(off-guard)` does not
see it.

**Three things are called an effect, and a line reads only the first by `EFFECT(<name>)`:**

| what | where it shows | read by |
|---|---|---|
| a Condition or a named Effect ON a creature, put there by a hand, by the system or by a Maneuver's `APPLY` | the token, the hover card, the Effects tab's Active Effects (an applied one wears an Applied tag) | `EFFECT(<name>)`, `[VISIBLE <condition>]`, `[VISIBLE effect <Name>]` |
| a pending result ("Aid from Wren") and a used Effect ("Aid from Wren (used)") | the Effects tab's Pending results | the next roll with its Constellation; `EFFECT(Aid, used)` on a `SUBORDINATE` line |
| a line of Automation (an `[EFFECT ...]` block on a Talent, or a custom effect row's lines) | the Effects tab's rule lines, with On, Skip, Off | nothing reads a line; a line reads the roll |

So `EFFECT(Aid)` does not see a pending "Aid from Wren"; a custom effect row LABELLED "Rage" is the
named Effect Rage, whatever its lines say.

**Named Effect** (0.25.0, step one; 0.31.0, the reading half of step two; 0.32.0, the writing half). Mike, 2026-11-15, after
Fantasy Grounds: "using a Maneuver can grant a custom Effect on a target (with a specific
duration), and other modifiers/effects can be applied IF that custom Effect field is on the
target." Step one is an Effect the SYSTEM leaves: when a roll of yours uses up a bonus another
creature's Maneuver gave you, at your own Opportunity, you hold an Effect named for that result
with "(used)" after it (**Aid from Wren (used)**) until that Opportunity ends, listed on the
Effects tab under Pending results. `IF: EFFECT(<Maneuver>, used)` reads it. A penalty a roll
swallowed, a roll on another fighter's Opportunity, an Initiative, and a result the GM binned or
whose window closed leave nothing. Since 0.31.0 a bonus line reads an Effect a creature has
(`IF: EFFECT(<name>)`, `IFT: EFFECT(<name>)`). Since 0.32.0 a Maneuver puts one on (`APPLY`) and
takes one off (`REMOVE`), with a window, and `EFFECT(<name>, mine)` asks whether you were the one
who put it there (section 4, `apply`).

**Trait.** Any word; the attack's traits are the weapon's Traits column, the adversary attack Item's
Traits, or the spell Talent's `Traits` column on its tree sheet.

**Terrain kind.** The names of the hand-kept `terrainKinds` block of `assets/roster.json` (0.18.0;
today `mud`, `shallow water`, `decking`, `loose stone`, `rubble`, `undergrowth`, `snow`, `ice`,
`sand`, `other`), which is also the Difficult terrain region behavior's dropdown, so the words in a
cell and on the map are one vocabulary; a row added to the block is a kind a cell may name.

## 4. The kinds, by their stored names

The sheet's **As read** list and the build's messages name a rule by its kind. These are the words,
each with the blocks that make it.

### `bonus`
A typed bonus or penalty to a roll, and to the Threshold that roll's Constellation presents. Made by
`[EFFECT CHECK: ...]`, `SKILL`, `ATK`, `DEF`, `INIT` and `SPEED`. Every component applies.

### `prevent`
An effect does not land: a Condition, or an Expose. Made by `[EFFECT IMMUNE: ...]`. Takes every
component but `CLAIM`. With `FOR` the prevention reaches others; when the carrier is a Reaction (↺
in its cost) it is offered as that Reaction where the effect would land, and the owner pays its cost.

**Immunity to a trait (0.35.0; rulings 350 to 360).** Mike, of the Blinded Condition: "We already
have [IMMUNE] in automation grammar, so should we extend it to allow for adding of Traits in
there?" On a Condition's row of `data/conditions.xlsx`:

```
[EFFECT IMMUNE: TRAIT(Visual)]        Blinded
[EFFECT IMMUNE: TRAIT(Auditory)]      Deafened
```

Whoever has the Condition is immune to anything that carries the trait. A trait is always written
`TRAIT(...)`, as after `IFT:`; a Condition after `IMMUNE:` stays a bare word, so the two can never
be confused.

- **One trait to a line, named by one word.** Two immunities are two lines. The word is the
  trait's first word, without its value: `TRAIT(Reach)`, never `TRAIT(Reach 5)`.
- **Nothing after it.** No `IF:`, `FOR:` or `LIMIT:`: the line acts for whoever has the Condition,
  as a row's other lines do, so it asks nothing about an owner and every client answers the same.
- **Read on a Condition's row alone, for now.** On a Talent, a Maneuver or a custom effect it is
  refused and says so. A Talent's immunity to a trait comes with the first Talent that asks for it.
- **A Condition's name is not read there yet.** `[EFFECT IMMUNE: frightened]` on a row is refused:
  a Condition that another one counts as would still count, which is half a rule.

**How a thing's traits are read** (ruling 357). Only the first word of a trait is compared
(`Reach 5` is `reach`), as everywhere.

- **Separate traits** are each a way the thing works. Calm Animal is Auditory and Visual: a
  creature immune to either one is immune to it.
- **One trait written with `or`** is alternatives. Captivate's is "Auditory or Visual": it works
  through either sense, so a creature is immune only when it is immune to both. A Blinded creature
  that can hear is still Captivated.
- **A Maneuver performed as part of another** carries its parent's traits too: No Quarter is
  Visual, and performs Demoralize.

**What it does in play.** The system says it and goes on (Mike): nothing is refused, the use is
made and paid for, and nothing lands on the immune creature.

- **A Maneuver with the trait, used on the creature.** The roll window says so before the roll
  ("Bandit is immune to Visual effects (Blinded). Nothing this does lands on Bandit."), and so do
  the check card and a request card. The roll is made as always, and what it puts on the roller
  still lands. Pressing "Apply to Bandit" applies nothing: a small card says why, and the button
  gives way. A result that would be given to an immune ally is refused, with the reason.
- **An attack or a spell with the trait.** The defender commits a Defense and the dice are rolled
  as for any attack. The result card says the defender is immune and offers no damage to roll.
  Everything else stands as rolled, the attacker's own side included (a Zone Exposed on a Miss, a
  Bind).
- **Judged when a thing would land** (ruling 358): each card asks as it is posted, a reroll's
  card among them, and the write asks again. A creature Blinded after the roll and before the
  button is immune; one cured in between is not.
- **There is no override.** While the creature has the Condition, Apply applies nothing however
  often it is pressed. If the table rules that it is affected after all, take the Condition off,
  press Apply, and put it back. If it was cured after the small "immune" card was posted, delete
  that card and the Apply button comes back.
- **A Condition held against one creature alone** (an `against X` inclusion) makes its holder
  immune to that creature's things and nobody else's.

**Not read:** a Maneuver whose whole use is a `MARK`, a `PERMIT` or a `SUBORDINATE` line (Command
the Field still lets a Deafened ally Move); another creature's aura or bonus whose carrier has the
trait; damage applied by hand from a damage card; a defender marked immune before it commits a
Defense (it still pays for a Parry); and what a Blinded or Deafened creature itself cannot do.

### `mark`
Using the Talent or Maneuver names one creature. Made by `[EFFECT MARK: ...]`. Takes `IF: RANK(...)` alone.

### `reroll`
The card of a matching roll offers to throw the die again, at the cost in the carrier's name. Made
by `[EFFECT REROLL: ...]`. Takes `IF: RANK(...)` and `IF: RESULT(...)`.

A reroll that may be used only so often goes on a Maneuver's row, beside a `[LIMIT ...]` block:
the row's use is counted when the button is pressed, and a press past the limit is said and goes
on. On a Talent's own cell nothing counts it, and the button stays on every matching card. The
Halfling's Fortunate is a row for that reason: `[EFFECT REROLL: checks; IF: RESULT(failure)]`, the
same for a Critical Failure, and `[LIMIT 1 day]`, granted by `[MANEUVER Fortunate]` on Halfling
Fortune. `checks`, or no descriptor, is every `check` card: a Wind check, a Recovery check and a
Defense rolled against an adversary's Maneuver are such cards too.

### `ignore`
Difficult terrain of named kinds costs nothing. Made by `[EFFECT IGNORE: ...]`. Takes `IF: RANK(...)` alone.

### `substitute`
A check made with another Attribute and another Constellation's Proficiency Bonus (0.21.0; rulings
215 to 222). Made by `[EFFECT USE: ...]`. It is for a Talent such as Cooperative Instinct (Mike,
2026-11-10: "When you Aid, you may use Presence + Origin proficiency in place of the Attribute and
proficiency normally used for that Aid check"; and his generalisation: "Replacing the Constellation
AND the Attribute bonus for a check with something else").

```
[EFFECT USE: <Attribute>, <Constellation>, <Maneuver>]

[EFFECT USE: Presence, Origin, aid]        Cooperative Instinct
[EFFECT USE: same, Origin, aid]            the Proficiency Bonus alone; the check keeps its Attribute
[EFFECT USE: Presence, same, aid]          the Attribute alone
[EFFECT USE: Presence, Origin, aid; IF: RANK(Origin >= expert); LIMIT: encounter]
```

Exactly three descriptors, in this order (ruling 215):

- **The Attribute** the check is made with: `might`, `agility`, `wits` or `presence`, or `same`.
- **The Constellation** whose Proficiency Bonus is borrowed, by the name the trees print: `Origin`,
  a Skill or a Defense, or `same`. A Maneuver and a Lore are refused, a group is refused naming its
  parent (as `RANK` does), and so is a rank word or a number: a flat Proficiency Bonus is not read
  yet.
- **The Maneuver** whose check is swapped, by the name the action sheets print (`aid`; its cost
  glyphs are ignored). A Constellation, a Defense, a scope word (`checks`), a Lore and `same` are
  refused: a `USE` never means every check (ruling 219).

`same` is "the term this check would use without this line". `same, same` swaps nothing and is
refused. The likely slips have messages of their own (section 8): a `+` between the two terms, as
the Talent's prose has it; a value and a type; two descriptors; four.

Takes `IF: RANK(...)` and `LIMIT:` alone. On a `USE` line `RANK(roll ...)` is the check's own rank,
before any swap. Every other component is refused by name (`FOR`, `IF: SEEN`, the counts,
`IF: CLAIM(...)`, `IF: RESULT(...)`, and every condition about the other party: `IFT: TRAIT(...)`,
`IFT: MARKED`, a Threat, `IFT: CHECK(...)`), and a `USE` after the ring of an `[AURA ...]` block is
refused in its own words: a substitution is the owner's own roll.

**As read:** `may use Presence + Origin proficiency on checks to Aid`; with one term kept, `may use
Origin proficiency on checks to Aid` or `may use Presence on checks to Aid`. The components follow
as on any line (`..., while Origin is at least Expert, once each encounter`), a `RANK(roll ...)` as
`while the check's own rank is Untrained`.

In play:

- **It replaces the two base terms and nothing else** (ruling 216): the Attribute Bonus and the
  Proficiency Bonus. The roll stays a check in its own Constellation, so the Flare preselection,
  Load Strain on Stealth, bonuses to that Constellation, rerolls and the road-roll memory are
  untouched.
- **The rank recorded is the rank rolled** (ruling 217): the borrowed Constellation's when a swap
  stands. Every other rule's `IF: RANK(roll ...)` reads that rank, and the card prints it; Aid's
  "master with the check you attempted" is read there.
- **Offered, and only from the Maneuver's own Item** (rulings 218 and 219; Mike: "Only from Aid").
  A check made from the Maneuver's Item shows a checkbox in the roll dialog, "Cooperative Instinct:
  Presence and Origin (Trained) in place of Wits and Crafting (Untrained)", with the signed
  difference in the total beside it. A check made without that Item is offered nothing.
- **Ticked when it is better** (ruling 218; Mike: "ticking it by default when it is a better
  pair"). Better is judged on the whole assembled total, not on the two base numbers, because
  another rule may read the rank: the box is ticked only when the swapped total is strictly
  higher, and a tie or a loss is offered unticked. One swap stands on a roll. With no dialog (a
  Shift-click) the default applies.
- **The card says so**: "Cooperative Instinct: Presence and Origin (Trained) in place of Wits and
  Crafting (Untrained)." The card keeps the record in its flags (`flags.starwrought.substituted`,
  beside the Attribute rolled, `flags.starwrought.attribute`, and the rank rolled,
  `flags.starwrought.rank`). In the Relevant Check picker a row whose number includes a swap is
  marked with an asterisk, and one hint line under the list names the Talent.
- **Checks only, characters only** (ruling 220): never a Strike, a Cast, a Defense roll, a
  Threshold read or an Initiative; an adversary rolls flat.
- **A limit is spent by the swap that is rolled** (ruling 221): a `LIMIT:` is never spent by a
  swap that was offered and left unticked.
- **On / Skip / Off** on the Effects tab switch the line like any effect line (section 6), and
  Skip or Off is how a swap is declined on a roll with no dialog.

### `give`
What a result of a Maneuver's check gives another character (0.22.0; rulings 223 to 230). Made by
`[EFFECT GIVE: ...]`, and written **on the Maneuver's own row**, because it is the Maneuver's own
result. It is for Aid (PHB v4.24): a Success gives the ally a +1 Situation bonus, a Critical Success
+2 (+3 "if you're a master with the check you attempted", +4 if legendary), a Critical Failure a -1
Situation penalty. Through 0.21.0 that was prose on the card, applied by hand.

```
[EFFECT GIVE: <value> <type>, chosen | <Constellation>; IF: RESULT(<degree>); IF: RANK(...); UNTIL: <window>]

[EFFECT GIVE: 2 situation, chosen; IF: RESULT(critical success); IF: RANK(roll <= expert)]
[EFFECT GIVE: 3 situation, chosen; IF: RESULT(critical success); IF: RANK(roll = master)]
[EFFECT GIVE: 4 situation, chosen; IF: RESULT(critical success); IF: RANK(roll = legendary)]
[EFFECT GIVE: 1 situation, chosen; IF: RESULT(success)]
[EFFECT GIVE: -1 situation, chosen; IF: RESULT(critical failure)]        Aid's row, whole
```

- **The value and the type**, as on any modifier tag: a signed whole number, then `situation`,
  `condition` or `gear`. A negative value is a penalty.
- **One descriptor**: `chosen`, or a Constellation by name. `chosen` means the Constellation is
  named when the result is given, opening on the one the giver rolled (Mike, 2026-11-14: "Named
  separately"); a named Constellation fixes it. A Maneuver, a Lore, a group and a scope word are
  refused (a Lore is reached through `chosen`).
- **Exactly one `IF: RESULT(<degree>)`** says which result gives it (ruling 223). One line for
  each degree that gives something; a degree with no line gives nothing.
- **`IF: RANK(...)`** chooses between lines for one degree: the owner's rank in a Constellation,
  or `RANK(roll ...)`, the rank ROLLED (ruling 217), which is how "a master with the check you
  attempted" is written. **The first line that holds for a degree is its result**, so order the
  lines for one degree from the narrowest condition to the widest.
- **`UNTIL: <window>`** (section 3, Window). With none the window is `giver opportunity`.

Refused by name: `FOR`, `IF: SEEN`, the counts, `IF: CLAIM(...)`, `LIMIT`, every condition about
the other party, and a `GIVE` after the ring of an `[AURA ...]` block. A `GIVE` in a Talent's cell
or on a custom effect row is refused in its own words: a Talent changes what a Maneuver gives with
`ALTER`.

**As read:** `gives a +1 Situation bonus to the next roll with the Constellation chosen, on a
Success, until the giver's next Opportunity`.

In play (rulings 226 to 229):

- **Nothing is given by the roll.** The check's card carries the result of its degree, and for
  the giver's owner and the GM a button: **Give Wren +1 to Crafting** when the giver had one
  character targeted (one click), with **Other...** beside it, or **Give the result...** when
  nobody was targeted. Other and Give the result open a dialog: who, and for a `chosen` result
  which of that character's Constellations. Never automatic (Mike: "A button on the card").
- **Pressing it puts one line on the recipient's Effects tab**, "Aid from Tess: +1 Situation bonus
  to the next Crafting roll, until Tess's next Opportunity", and posts a card that says the same.
  That card is the record: the button on the check card gives way to "Given to Wren: +1 Situation
  to Crafting" on every client.
- **One result of a Maneuver is pending on a character at a time.** A new Aid result replaces the
  one pending, whoever gave it, and the give card says so.
- **The recipient's next roll with that Constellation carries it, and it is gone**: a check, a
  Maneuver's check, an attack, a Defense roll, an Initiative. It prints on the card as "Aid from
  Tess +1". It is never part of a Threshold on the sheet, and reading a Threshold (an attack
  resolved against it) neither carries it nor uses it up.
- **Unused, it goes when its window closes**, or with the encounter. The window is counted from
  the press of the button, so press it when the Aid is made. Outside an encounter a result lasts
  until it is used, replaced or removed, and a result given in one encounter is never applied in
  another.
- **Recipients are characters, and never the giver.** An adversary rolls flat and holds no such
  line.
- **A check made against no Threshold has no degree**, and its card says there is nothing to give.
- **A reroll gives its own result.** The first card's table holds every degree, so the new card
  offers what its own degree gives, and the card that was thrown again gives nothing. A result
  already given from the first card stays with whoever got it.
- **One client writes it**: the GM's when a GM is connected, else the recipient's own player's,
  so two presses of one card are served in turn and the second is told it was already given. With
  neither connected nothing is given and the presser is told.
- **A roll its roller may not read** (a blind roll) shows that roller no button: the button's
  words would say the degree. The GM has it.
- **The tracker's own Initiative die does not read a pending result.** Roll Initiative from the
  sheet, or from the party's grid, to use one.

### `alter`
A Talent that changes one property of what a Maneuver gives (0.22.0; rulings 223 to 230). Made by
`[EFFECT ALTER: ...]`, in the shape Mike drafted in the cells of two Human Talents before the kind
existed (2026-11-14): Patient Assistance ("the Situation bonus provided by your Aid lasts until the
end of the recipient's second upcoming Opportunity") and Sure Assistance ("A critical failure on
your Aid check grants no penalty to your ally").

```
[EFFECT ALTER: <Maneuver>.<property>; VALUE: <value>; IF: RANK(...)]

[EFFECT ALTER: Aid.beneficial-duration; VALUE: recipient opportunity 2]     Patient Assistance
[EFFECT ALTER: Aid.critical-failure; VALUE: nothing]                        Sure Assistance
[EFFECT ALTER: Aid.duration; VALUE: encounter]                              every result of Aid
[EFFECT ALTER: Move Together.movement; VALUE: step]                         Coordinated Footwork
[EFFECT ALTER: Pay It Forward.limit; VALUE: round]                          Reciprocal Effort
```

- **One descriptor**: the Maneuver by the name the action sheets print, a dot, the property
  (section 3, Property). Case, spaces and a Maneuver's cost glyphs do not matter.
- **`VALUE:`** says what the property becomes: a window for `duration` and `beneficial-duration`,
  the word `nothing` for a result, the word `step` for `movement`, `round` or `encounter` for
  `limit`. It is read after `ALTER` alone.
- **`limit`** (0.25.0; ruling 250) is how often the Maneuver may be used, from Reciprocal Effort
  (Mike's draft: "You may use Pay It Forward once per round instead of once per encounter"). It
  changes the WINDOW of the row's limit to `round` or `encounter`, whether the row writes that
  limit as a `[LIMIT ...]` block or as the `LIMIT:` on its `PERMIT` or `SUBORDINATE` line (0.44.0;
  ruling 487; see `limit`). It never adds a use: the number stands, and a row with no limit stays
  unlimited. It is read where the use is counted and where the Maneuvers tab reads the row, so
  Move Together's limit can be altered the same way. Mike's drafted value, `owner round`, is told
  to write `round`: a limit is always its owner's. A number in the value (`VALUE: 2 encounter`)
  is told that an ALTER changes the window and never the number of uses.
- **`movement`** (0.24.0; ruling 242) is the one property that is not about what the Maneuver
  gives. It is read when the Maneuver is USED, by the `permit` kind below: with it, a drag within
  half Speed made as part of that Maneuver is a Step (one action, nothing provoked, no difficult
  terrain), for the user and for the one permitted alike; a longer drag is still a Move. Mike's
  draft of the cell, `VALUE: choose(Move, Step); APPLY: both-participants`, is told the word and
  that `APPLY:` is no component: the Step is always for both, and it is a choice only in that a
  short drag is one.
- **`IF: RANK(...)`**: the owner's rank, or `RANK(roll ...)`, the rank rolled.

An `ALTER` changes one property and leaves the rest, so there is no `PRESERVE:`. It never touches
the roll: a Critical Failure that gives nothing is still a Critical Failure, and still offers a
Flare. A property not in the list is refused as **not read yet**, naming the ones that are, before
the Maneuver is looked up, so a cell drafted for a later version says what is missing rather than
what is misspelt. Refused by name: `FOR`, `LIMIT`, `IF: CLAIM(...)`, `IF: RESULT(...)` (the
property names the degree), every condition about the other party, `UNTIL`, and an `ALTER` after
the ring of an `[AURA ...]` block.

**As read:** `Aid's results that give a bonus last through the recipient's second upcoming
Opportunity`; `Aid's Critical Failure gives nothing`.

In play:

- **Read from everything the roller carries**: a Talent, an owned Maneuver, a custom effect. The
  card of the Maneuver's check shows the changed result, and under its button "Changed by Patient
  Assistance".
- **A result changed to nothing** shows no button and the note "Sure Assistance: a Critical
  Failure gives nothing", so the table can tell it from a degree that never gave anything.
- **`beneficial-duration` reaches the results that give a bonus** (Mike: a Success and a Critical
  Success). A penalty keeps its own window (Mike: "Same window as a bonus", the window a bonus has
  without the Talent).
- **Two changes to one Maneuver.** The more particular property stands over the general one,
  whichever line comes first: `beneficial-duration` over `duration`. Of two changes to ONE
  property the later line stands, and the card names only the Talent whose change it shows.
- **On / Skip / Off** on the Effects tab, as any effect line (section 6). A Skip, and a custom
  effect that lasts the next roll, is spent only by a roll whose degree the line CHANGES: Sure
  Assistance set to Skip is not used up by a Success, and a change that altered nothing (a result
  another Talent had already emptied) is not used up at all. A reroll reads the first card's
  results, so a line the first die did not spend is spent by the reroll that lands on its degree.
  A `movement` line is read when its Maneuver is used: on Skip it is left out that once (the drags
  are plain Moves) and the Skip is spent by a use that counted, never by a refused use or one
  outside an encounter; Off is Off; a custom effect that lasts the next roll is used up the same way.
  A `limit` line is read the same way: on Skip the row's own window stands that once, and the
  use that is counted clears the Skip.

### `permit`
Using this Maneuver lets the creature you target make one Move now, outside its Opportunity
(0.24.0; rulings 239 to 244). Made by `[EFFECT PERMIT: ...]` on a Maneuver's own row, from the
Human's Move Together (Mike, 2026-11-14): "You Move up to your Speed. The chosen ally may then
spend ❶ of its own actions to immediately Move up to its Speed as part of this same Maneuver. It
must finish adjacent to you." Through 0.23.1 the ally's drag on your Opportunity waited for the GM,
as any Maneuver outside an Opportunity does. The word is Mike's choice: a permit is what the GM's
Approve gives a player off-turn, and this is the same thing given by a Maneuver.

```
[EFFECT PERMIT: <what>; FOR: <who> [<N>]; LIMIT: round | encounter; IF: RANK(...)]

[EFFECT PERMIT: move; FOR: allies 0; LIMIT: round]                          Move Together ❶
```

- **One descriptor**, what is permitted: `move`, the one word in this version.
- **`FOR:`** is required and says who may be permitted and how near, in the words the grammar
  already has: `allies`, `enemies` or `all`, with a range in feet. `FOR: allies 0` is an adjacent
  ally. `self` and `self+allies` are refused: nobody needs leave at
  their own Opportunity.
- **`LIMIT: round`** (or `encounter`) is the Maneuver's Frequency. Since 0.44.0 it is read as the
  ROW's limit (see `limit`): counted on the user, from the use, and never refused. The block
  `[LIMIT 1 round]` on the row says the same thing and stands over it. A Talent's `ALTER:
  <Maneuver>.limit` changes its window (0.25.0; see `alter`).
- **`IF: RANK(...)`** reads the owner's rank. `RANK(roll ...)` is refused: there is no roll.

Written on a Maneuver's own row and nowhere else, as `GIVE` is. Refused by name: `UNTIL`,
`VALUE`, `IF: CLAIM(...)`, `IF: RESULT(...)`, `IF: EFFECT(...)`, every condition about the other
party, and a `PERMIT` after the ring of an `[AURA ...]` block.

**As read:** `lets an adjacent ally you target make one Move now, outside its Opportunity, once a
round`.

In play, in an encounter:

- **Used with one creature targeted.** The Maneuver's row shows the Use control. **Refused, with
  nothing paid**: nobody targeted, yourself, and a target who is not one the `FOR` names. **Warned
  on the card, and it still happens** (Mike: "Warn and go on"): a target farther than the `FOR`
  range, with no action left, unconscious or dying, or not in the encounter. Tokens that look
  adjacent are sometimes a foot apart.
- **A second use within the limit is not refused** (0.44.0; ruling 474; Mike: "Say it and go
  on"). It does everything again: it pays, and a second ally may Move. The row has left the
  Maneuvers tab by then, and the use is said on a "Past its limit" card, as for every limit. Its
  round is counted from the use, where through 0.43.0 it was the tracker's round. One use
  stands at a time: a second use in the SAME Opportunity takes the place of the first, so a
  Move the first allowed and that has not been made yet (the first ally's, or your own) is
  lost, and the second use's card says so. Make the Moves of one use before using it again.
- **You pay at the click** (Mike's choice), on the Maneuver's own card. Your own next drag in that
  Opportunity is the Maneuver's Move, already paid: one Move's worth, so a longer drag pays for
  the rest.
- **The one permitted** drags its token with no request to the GM, and pays for the Move from its
  own actions. The GM's own drag of that token counts as the Move too. One drag: any other
  Maneuver off-turn still asks the GM, and an approval the GM gave that fighter for something else
  is not used up.
- **A Move, however short** (ruling 242): a drag made as part of the Maneuver is never a Step and
  never a Rush, so it can provoke an Intercept, and the one-Maneuver cap holds it to one Move. A
  fighter the final Legs Wound has put down still Crawls, and one at Speed 0 with no Crawl is not
  moved at all (0.49.1). An `ALTER` of the Maneuver's `movement` to `step` (above) lets a
  drag within half Speed be a Step for both.
- **Where it ends.** When the one permitted ends farther from you than the `FOR` range, its move's
  card says so (Move Together: "It must finish adjacent to you"). Said, not enforced.
- **It lasts the Opportunity it was used in.** One record on the user names both tokens; it is
  taken off when that Opportunity ends (the turn moves on, forwards or back; a lone fighter steps
  to itself; the encounter ends). If the one permitted never moves, it pays nothing. Two fighters
  may permit the same ally in one Opportunity: it moves once for each.
- **You must be in the fight.** With a Combat on screen that you are no part of, nothing is paid,
  recorded or limited, as outside an encounter. A permitted creature that is not a fighter in it
  is warned about on the card and its drag is free, as any drag of a token outside the tracker.
- **Outside an encounter** nothing is paid, recorded or limited: the card only. With "Track the
  six-action round" off nothing is spent, and the Moves are still marked as made.
- **On / Skip / Off** on the Effects tab: Off, the Maneuver permits nothing (the click still pays,
  and so does the drag); Skip on the `PERMIT` line itself is read as On, as for every line that
  acts on use (a Skip on a Talent's `ALTER` of its movement is honoured; see `alter`).

### `subordinate`
Using this Maneuver performs another Maneuver as part of it (0.25.0; rulings 245 to 251). Made by
`[EFFECT SUBORDINATE: ...]` on a Maneuver's own row. The rule behind it is Mike's (2026-11-15):
"any time a maneuver says to perform another maneuver as part of it, it is at the original
maneuver's listed cost (i.e. costs 0 additional actions) unless otherwise specified" (section 3,
the Subordinate Maneuver rule). The first row is the Human's Pay It Forward ⓿ (his draft):
"Requirements You are acting at your own Opportunity and have just finished a check that consumed
a beneficial Aid result from another creature. Effect Immediately after that check resolves, Aid
one other willing ally as a ⓿ Maneuver. Make the normal Aid check and meet its normal requirements.
You cannot target yourself."

```
[EFFECT SUBORDINATE: <Maneuver>; IF: EFFECT(<name>, used); LIMIT: round | encounter; IF: RANK(...)]

[EFFECT SUBORDINATE: Aid; IF: EFFECT(Aid, used); LIMIT: encounter]          Pay It Forward ⓿
```

- **One descriptor**, the Maneuver performed, by the name the action sheets print. A Constellation
  and the row's own Maneuver are refused.
- **`IF: EFFECT(<name>, used)`** is the trigger, when the row has one (section 3, Named Effect): a
  roll of yours at your own Opportunity, still running, has used up a bonus another creature's
  Maneuver of that name gave you. A row with no trigger is performed whenever it is used.
- **`LIMIT: encounter`** (or `round`) is the Maneuver's Frequency. Since 0.44.0 it is read as the
  ROW's limit (see `limit`): counted on the user and never refused. The block `[LIMIT 1
  encounter]` on the row says the same thing and stands over it. A Talent's `ALTER:
  <Maneuver>.limit` changes its window (Reciprocal Effort).
- **`IF: RANK(...)`** reads the owner's rank. `RANK(roll ...)` is refused: the row has no roll of
  its own.

Written on a Maneuver's own row and nowhere else, as `GIVE` and `PERMIT` are. Refused by name:
`FOR`, `UNTIL`, `VALUE`, `IF: CLAIM(...)`, `IF: RESULT(...)`, every condition about the other
party, and a `SUBORDINATE` after the ring of an `[AURA ...]` block.

**As read:** `performs Aid as part of this Maneuver, at this Maneuver's own cost, once a roll of
yours at this Opportunity has used up Aid, once an encounter`.

In play, in an encounter:

- **Two doors, one path** (ruling 251). The Maneuver's row shows the Use control, and the card of
  the roll that used the bonus up shows a button for the roller's owner and the GM ("Pay It Forward
  ⓿: Aid"), on a check's card, a Strike's or a Cast's, or a Defense roll's. Only the card of the
  roll that used THAT bonus up shows it: an older card that used another Aid does not. The button
  does what the row does, and it goes when the Maneuver is used or the Opportunity ends. A Strike
  at three defenders posts three cards and three buttons; once the row is used up the buttons are
  withheld (0.44.0; ruling 484).
- **What is performed is the subordinate Maneuver's own use** (ruling 246): for Aid, the Relevant
  Check picker, the roll dialog with whatever your Talents put on an Aid (Cooperative Instinct's
  swap, Humanity's bonus), and Aid's card with its Give button. The card says "As part of Pay It
  Forward ⓿". Pay It Forward posts no card of its own.
- **The cost is this row's and never the subordinate's** (ruling 245): Aid's ❶ is not charged.
  A row that printed ❷ would pay ❷, once, when the subordinate's roll is made.
- **Nothing is spent until that roll is made.** A roll dialog that is closed has paid nothing, has
  counted no use and has left the used Effect where it was. Once rolled, the use is counted
  against the row's limit and the used Effect is spent: one bonus used, one Pay It Forward.
- **Refused, with a notice** (Mike: "Refuse"): the trigger does not hold (no roll of yours at this
  Opportunity used up another creature's bonus; a result you still carry does not count), and a
  rank the line asks for that you have not reached. Off-turn the refusal comes first: the GM is
  not asked for leave the Maneuver could not use.
- **A second use within the limit is not refused** (0.44.0; ruling 474). With the trigger held it
  goes ahead and is said on a "Past its limit" card; the row has left the Maneuvers tab and the
  card's button is withheld by then, so it takes the row under Show every Maneuver to do it.
- **"Immediately after that check"** is read as the rest of that Opportunity (ruling 248): the
  system cannot tell what else was done in between.
- **Who is Aided** is chosen on Aid's own card, as for any Aid. You cannot pick yourself; you may
  pick the creature whose Aid you used (Mike: "Anyone but you").
- **Outside an encounter**, and in a Combat you are no part of, the Maneuver is performed and
  nothing is asked or counted. No button is offered there.
- **On / Skip / Off** on the Effects tab: Off, the click only shows the Maneuver's card; Skip on
  the `SUBORDINATE` line itself is read as On, as for every line that acts on use.

What this version does not perform as a NAMED Maneuver, each told so with nothing spent: a
built-in (Recenter, Raise a Shield, the visor, Pass, Reload, Gain Control, and since 0.43.0 Rush,
Leap and Squeeze, whose rows select), one the system pays another way (the Cast row), and a
Maneuver that names a part of its own. The build warns about each. A Strike, a Move and a Step are
written as the acts they are, below.

#### A Strike or a Move as a part, and several parts in order (0.52.0)

Rulings 596 to 606. Mike, 2026-12-03: "maybe a future maneuver says 'step, then strike, then step
again'. I don't want to hard-code all of those"; and 2026-12-06, when the Callings needed it
(Sudden Charge: "Move twice, then Quick Strike"): "Build the word first."

| Write | The part |
|---|---|
| `[EFFECT SUBORDINATE: Quick Strike]` | a Quick Strike ❶, with any weapon in hand |
| `[EFFECT SUBORDINATE: Focused Strike]` | a Focused Strike ❷ |
| `[EFFECT SUBORDINATE: Move]` | a Move, however short |
| `[EFFECT SUBORDINATE: Step]` | a Step, and no longer |
| `[EFFECT SUBORDINATE: Interact]` | a draw or a stow on the Equipment tab (0.53.0) |
| `[EFFECT SUBORDINATE: <Maneuver>]` | that Maneuver's own use, as above |

```
Sudden Charge ❷     [EFFECT SUBORDINATE: Move]
                    [EFFECT SUBORDINATE: Move]
                    [EFFECT SUBORDINATE: Quick Strike]
Finisher ❶          [VISIBLE effect Panache]
                    [EFFECT REMOVE: Panache]
                    [EFFECT SUBORDINATE: Quick Strike]
Opportunist ❶↺      [EFFECT SUBORDINATE: Quick Strike]
Bull Rush ❷         [EFFECT SUBORDINATE: Move]
                    [EFFECT SUBORDINATE: Shove]
Quick Draw ⓿↺       [EFFECT SUBORDINATE: Interact]
                    [EFFECT SUBORDINATE: Interact]
```

- **The five acts are read before any Maneuver's name**, so `Move`, `Step` and `Interact` mean
  the act and never the row of that name. Each takes the components a Maneuver takes (`IF: EFFECT(<name>,
  used)`, `IF: RANK(...)`, `LIMIT:`).
- **One part to a line.** A row that Moves twice writes the line twice. **Several lines are the
  row's parts, in the order written** (ruling 597).
- **The row's printed cost is the only one paid, and it is paid at the click** (ruling 599), as a
  Maneuver with no roll is: the Opportunity gate, the count against its `[LIMIT ...]`, the spend,
  the row's own `APPLY` and `REMOVE` lines of no degree, then its card, which lists the parts.
  (A row whose ONE part is a Maneuver, and that costs less than three, keeps the road above:
  nothing is paid until that Maneuver's own roll.)
- **A Strike part** opens the weapon chooser at once. The Strike is of the kind the row names,
  costs nothing, asks the gate nothing, and is otherwise an ordinary Strike: the attack flow, the
  shot, what it ends. Its attack card and the Combat window say whose part it is ("Quick Strike ❶
  (Shortsword), as part of Sudden Charge"). Any Strike of that kind you make while the part is
  waiting is that part, by whichever door: the chooser, the weapon's own pill, the Strike row.
- **One part's Strike at a time.** A Strike at a target waits for its defenders, and nothing more
  of the row is started until that attack is complete: then the next part starts by itself (the
  next Strike's chooser, a Maneuver's own use, or the word to drag). So a row of two Strikes
  makes two. A second part's Strike tried while the first is still being answered is refused and
  says so.
- **A Move or a Step part** is your next drag, already paid: the ruler says "paid" and the move's
  card says whose part it is. A Move part is a Move however short, so it can provoke an Intercept.
  One drag makes as many Move parts as it is Moves long: "Move twice" is one drag of two Moves'
  length, or two drags.
- **A Step part is a Step** (ruling 603), and nothing else is: a drag that is longer than a Step,
  or crosses Difficult terrain, is an ordinary drag. It pays for itself, the ruler says so before
  you let go ("not its Maneuver's Step, which is still to make"), its card says so, and the Step
  stays to be made. A movement you selected (a Rush, a Leap, a Squeeze, a Sneak) also goes before
  a Step part. A Move part never gives way: it is a Move however long, up to the Moves the row
  names.
- **An Interact part** (0.53.0) is your next draw or stow on the Equipment tab: free, and with no
  request to the GM outside your Opportunity. A small card says what came to hand and whose part
  it was. One line for each item: Quick Draw, "an item in each hand", is two lines. `draw`,
  `stow` and the like are told to write `Interact`. That it is one item in each hand is not
  checked.
- **A Maneuver part** is used at no cost, as soon as the parts before it are made. If its check
  asks the target to choose a Defense (Shove is "vs Evade or Guard"), the request card goes out as
  for any Maneuver. **It is the Maneuver's cheapest version** (ruling 607): a part with versions
  (Demoralize ❶ to ❸) reads its `IF: COST(<n>)` lines at its lowest cost, since the row's cost pays
  for all the parts together and says nothing of the version of any one. (A row whose ONE part is
  a Maneuver still reads the row's own cost as the version, as since 0.32.0.)
- **Forward only** (ruling 598). The parts are made in the order written. You may pass a part
  over by making a later one, and then you cannot go back to it: after Blade Dance's first Step,
  a second Step skips the Strike.
- **A part is used up when it is made** (ruling 600), with one way back: **a Strike part whose
  attack is cancelled before any die is thrown comes back** (the GM's Cancel), as an ordinary
  Strike gets its actions back, and a card says so. A chooser or a roll window that is closed has
  made nothing, and **clicking the row again goes on with what is left** (ruling 602), paying
  nothing. Once every part is made, clicking the row is a new use.
- **Until the Opportunity ends** (ruling 601). What is left of a row's parts is lost when the
  Opportunity it was used in ends. **One row's parts at a time** (ruling 604): using another such
  row gives up what was left of the first, and its card says so.
- **A Reaction row** (Opportunist ❶↺, No Escape ❶↺) pays when it is clicked, and its Strike or
  drag is then made outside your Opportunity with no request to the GM: the row was the Reaction.
- **A row of three or more is Prepared, by the book** (ruling 605): two actions now, the rest
  reserved, and its parts are made when you Finish at your next Opportunity. Through 0.51.1 such a
  row was refused.
- **Outside an encounter** nothing is paid, counted or tracked: the Strike chooser still opens,
  a Maneuver part is still used, and drags are free as always.
- **An adversary** has no weapon Items, so its Strike part is made by hand from one of its attack
  rows, and the system says so.

**As read:** `makes a Quick Strike as part of this Maneuver, at this Maneuver's own cost`.

Not read yet, each refused or left to the table: what a part CHANGES ("It is Off-Guard to this
Strike", "this movement does not provoke", a bonus on that one Strike); a Committed Strike, a
Cast, a Rush, a Leap, a Crawl or a Sneak as a part; a Reload or a raised shield as a part; a part that exists only at a higher rank
beside parts that do not (a rank on one line refuses the whole use below that rank); a choice
between parts; a part made by another creature; a part within a part.

### `apply`
Using this Maneuver puts a Condition or a named Effect on a creature, or takes one off (0.32.0;
rulings 311 to 321). Made by `[EFFECT APPLY: ...]` and `[EFFECT REMOVE: ...]` on a Maneuver's own
row: two tags, one kind. This is the writing half of named Effects (Mike, 2026-11-15: "using a
Maneuver can grant a custom Effect on a target (with a specific duration)"; and 2026-11-17, by
question: the tags are APPLY and REMOVE, and an Effect on yourself lands at once while one on
another creature is a button on the card).

```
[EFFECT APPLY: <Effect>[, self | target]; UNTIL: <window>; IF: RESULT(<degree>); IF: COST(<n>)]
[EFFECT REMOVE: <Effect>[, self | target]; IF: RESULT(<degree>); IF: COST(<n>)]

[EFFECT APPLY: prone, target; IF: RESULT(success)]                                  Trip
[EFFECT APPLY: off-guard; UNTIL: giver opportunity; IF: RESULT(critical failure)]   an overcommit
[EFFECT APPLY: frightened 2, target; IF: RESULT(critical success); IF: COST(1)]     Demoralize ❶
[EFFECT APPLY: taking cover; UNTIL: movement or attack]                             Take Cover (0.47.0)
[EFFECT REMOVE: prone]                                                              Stand
[EFFECT APPLY: controlling; IF: RESULT(success)]                                    Gain Control (0.46.0)
```

- **The Effect** is a Condition by its name, or any other name, which is a named Effect (section 3,
  the Effects list). A Condition that carries a value takes a number, `frightened 2`, and is 1
  with none. A named Effect's name is letters, digits, spaces, hyphens and apostrophes, in the
  casing you want it shown in.
- **Who** is `self` (the default: the creature using the Maneuver) or `target` (the one creature
  it is used on).
- **`IF: RESULT(<degree>)`**: on that result of the Maneuver's check, one line for each degree. A
  row may hold several lines for one degree. With none, the line stands whenever the Maneuver is
  used.
- **`IF: COST(<n>)`**: only when that version of the Maneuver was used, by its listed cost (a
  price a Condition raised is never the version: the `cost` kind, below).
- **`UNTIL:`** on an APPLY line: how long (section 3, Window). With none, until something takes
  it off. Since 0.47.0 it may end at an event, `UNTIL: movement or attack` (section 3, Events).
- **`IF: RANK(...)`** reads the owner's rank, and `RANK(roll ...)` the rank rolled.

Written on a Maneuver's own row and nowhere else, as `GIVE` is. Refused, each by its message:

- **The Conditions the system itself runs**: `wounded`, `dying`, `dead`, `spent`, `preparing`,
  an Exposed Zone and (0.40.1) a Critically Hit Zone. They follow what happens to the creature.
  The Bind's three, `bound`, `controlling` and `controlled`, were among them through 0.45.0;
  since 0.46.0 `APPLY` reads them and sets the Bind (Setting the Bind, below). `REMOVE` of the
  three is still refused.
- **`UNTIL:` beside a Condition with a value** (ruling 317): Frightened and the like move by
  their own rule. And `UNTIL:` after `REMOVE`.
- **A `target` line with no `IF: RESULT(...)`** (ruling 321): a target's Effect lands from the
  card of the Maneuver's check, and a Maneuver with no check has no such card.
- **A number after a Condition with no value** (`prone 2`), and a number after `REMOVE`.
- `FOR`, `LIMIT`, `VALUE`, `IF: CLAIM(...)`, `IF: EFFECT(...)`, `IF: SEEN`, every condition about
  the other party, and an APPLY after the ring of an `[AURA ...]` block.

**As read:** `puts Prone on the target, on a Success`; `puts Off-Guard on you until your next
Opportunity, on a Critical Failure`; `puts Frightened 2 on the target, on a Critical Success, when
the 1-action version is used`; `takes Prone off you`.

In play:

- **On yourself it lands at once** (ruling 312). A Maneuver with no check applies its lines as it
  is used, once its cost is paid, and says so on its own card ("Tess is no longer Prone."). A
  Maneuver with a check applies your own lines for the degree rolled as its card is posted, and a
  small card under it says what landed.
- **On another creature it is a button on the card**, for the roller's owner and the GM: "Apply
  to Bandit: Prone". The creature is the one token you had targeted when you used the Maneuver;
  with none, the button reads "Apply to your target" and takes the one token the presser has
  targeted then. One client writes for a creature, the GM's when a GM is connected, else its
  owner's; a player's press is carried to it. A small card records what was applied, and the
  button gives way to its words on every screen, so a result is applied once.
- **Never from a blind roll.** The roller may not know the degree, so nothing lands by itself;
  the GM's card has the button for the roller's own lines too. That is the only card with a
  button for the roller's own side: on every other the roller's client has already landed it.
- **A card that names its target is held to it.** The button puts the result on the creature
  that was targeted at the roll and on no other; only a card with nobody targeted takes the
  presser's target.
- **A private roll's record is seen by whoever saw the roll**, the roller included.
- **A Condition that is already on by other means is left alone** (ruling 313). The GM's hand, a
  Critical Hit and a Bind put Conditions on too: an APPLY adds nothing to such a Condition, its
  window takes nothing off, and the card says "already ... by other means". A Condition whose
  effect is SWITCHED OFF on the Effects tab is not on: an APPLY switches it on again and it
  becomes the line's.
- **Of two APPLYs of one Effect, the later one's window stands** (ruling 314).
- **An `IMMUNE` line still stops it.** A Talent that carries `[EFFECT IMMUNE: prone]` refuses the
  Prone from a Trip, with its own card, as it refuses one from the token palette. The exception is your own act with no check
  (ruling 315): Dropping Prone by choice is not stopped by an `IMMUNE` line and does not use it up.
- **A window is counted in an encounter** (ruling 316): a started Combat that the creature using
  the Maneuver, or the one the Effect goes on, is a fighter in, whatever Combat or scene the
  writing client has on screen. A line with `UNTIL:` is not applied outside one, and the card
  says so. Every window ends with the encounter.
- **A Condition's value** (ruling 317): `frightened 2` on a creature already Frightened 3 changes
  nothing; on one Frightened 1 it raises it to 2.
- **`REMOVE`** takes a Condition off whoever put it on, since it is the Maneuver's own act (Stand
  ends Prone). The exceptions, each said on the card as "something else holds it there": an
  Off-Guard that a Critical Hit or a Gain Control holds, which has an end of its own, and a
  Condition that comes from an effect of the GM's carrying several (a net that is Prone and
  Restrained). A named Effect of that name goes, applied or made by hand.
- **A `REMOVE` that finds nothing says nothing** beside a line that did something (0.32.1). Stand
  carries one for Prone and one for Supine, and Escape one for Grabbed and one for Restrained:
  the creature has one of the two, so the card says "Tess is no longer Prone." and not also
  "Tess had no Supine to take off." When nothing at all was taken off, the card says so.
- **Supine is a Condition since 0.33.0**, made by its row of the Conditions workbook (section
  11). `[EFFECT APPLY: Supine]`, `[EFFECT REMOVE: Supine]` and `[VISIBLE prone or supine]` mean
  the Condition, with no rewrite: a cell parsed while Supine was only a named Effect (0.32.1) is
  read as the Condition wherever the system finds it, and an effect left on a creature from
  those days is turned into the Condition's own the first time the world loads.
- **A reroll** is a new card. What the first die put on YOU is taken back before the new result
  lands; what it put on another creature stays, for the GM to take off.
- **A check with no Threshold has no result**, so its lines that wait on one apply nothing, and
  the card says so.
- **The cost** (ruling 318) is the VERSION of the Maneuver that was used, by its listed cost: the
  row's one cost, or the one picked from a range. It is never a price a Condition raised (0.37.0,
  ruling 380: a Heedless creature that pays ❷ for the ❶ version reads the `COST(1)` lines). Where
  nothing is paid (outside an encounter, or with action tracking off) a row with one cost reads
  that cost, and a row with a range of costs whose lines wait on the cost asks which version this
  use is. A Prepared Maneuver applies at Finish, with the version it was Prepared as. A Reaction
  reads the cost of its Reaction half where the row prints one, and a Maneuver performed as part
  of another reads its parent's listed cost.
- **Applied Effects are public** (ruling 320): the hover card lists one for everyone, as it lists
  a Condition. On the Effects tab an applied Effect wears an **Applied** tag whose tooltip says
  who put it there, with which Maneuver, and until when.
- **"Applied by me"** (ruling 319): `IFT: EFFECT(wrong-footed, mine)` on a bonus line holds only
  against a creature YOU put the Effect on. That is how "Wrong-Footed to you" is written.
- **On / Skip / Off** on the Effects tab, for a copy of the Maneuver the character owns: Off, the
  line applies nothing; Skip, it is passed over once, by the use it would have stood for.

**Setting the Bind (0.46.0; rulings 503 to 515).** Mike wanted Gain Control written in the
grammar, so that rows which change a Bind are not hard-coded one by one. Bound, Controlling
and Controlled are Conditions, but each mirrors a Bind record that holds the partner, both
implements and the Zone, so the status alone would be half a Bind. After `APPLY` each of the
three sets the whole Bind, both sides, through the code Gain Control has always used.

```
[EFFECT APPLY: controlling; IF: RESULT(<degree>)]    you Control the other fighter's weapon, and pick the Zone
[EFFECT APPLY: bound; IF: RESULT(<degree>)]          the Bind becomes neutral
[EFFECT APPLY: controlled; IF: RESULT(<degree>)]     the other fighter Controls your weapon, and picks the Zone
```

- **Written from the user's side** (ruling 510), so with no `target`: `APPLY: controlling,
  target` is told that from the user's side this is `controlled`.
- **It names its result**: one `IF: RESULT(...)` on every Bind line, since the Zone a Control
  holds open is picked from the card of the Maneuver's check. Two Bind lines for one result
  (and one version of the Maneuver) stop the build. Two that wait on different things beside
  the result, a rank each, are alternatives: the first that holds for the roll is the one read.
- **No `UNTIL`**: a Bind lasts until something ends it or changes its state.
- **The name is the Condition's**: `bound`, never `bind, neutral`. After `APPLY` a comma
  separates the Effect from `self` or `target`; `bind, neutral` is how a `[VISIBLE ...]` block
  asks for the state. Every way of writing the word `bind` first is told the Condition's
  name (`bind neutral`, `bind-neutral`, `bind, control`), and `bind` alone is told the three.
- **A name that only looks like one is a named Effect, and the build says so**: `neutral`,
  `control`, `bind` with other words, or a name that begins with one of the three (`Bound
  Hands`) reads as an Effect of its own and sets no Bind. It is a warning, never an error.
- **`REMOVE` of the three is not read** (ruling 505). A Bind has one state at a time, so the
  line that applies the new state replaces the old one. A row that ENDS a Bind has no word yet.
- **As read:** `takes Control of the other fighter's weapon in the Bind you are in, on a Success`;
  `makes the Bind you are in neutral, on a Failure`; `gives the other fighter Control of your
  weapon in the Bind you are in, on a Critical Failure`.

In play:

- **The row is used on the Bind partner, whatever is targeted** (ruling 509). The check reads
  the partner's Defense, and the row's `target` lines are about the partner. With no Bind the
  use is a warning and nothing is spent.
- **A Bind line changes the Bind you are in. It does not form one** (ruling 512).
- **Whoever gains the Control writes it and picks the Zone** (ruling 511). The user's own gain
  lands as the card is posted, and the Zone picker opens for them. A neutral Bind is written
  at once too. The other fighter's gain waits for a button on the card, "Take Control for
  Bandit", for that fighter's owner or the GM. A Control that a player's character gains from
  an adversary's attempt is a button on the adversary's result card, on the player's screen.
- **Written once, and only while the Bind is as the roll found it.** The Bind card the write
  posts names the check's card; a card whose Bind has since changed or ended offers nothing.
- **A Bind line is never put on as a status alone.** The general `APPLY` button and the roll's
  own write pass it over; only the Bind's own write reads it.
- **A reroll** is read against the Bind as it stands then.
- **Other lines of the row work as on any row.** Gain Control's Off-Guard on a Critical
  Success is `[EFFECT APPLY: off-guard, target; UNTIL: recipient opportunity start; IF:
  RESULT(critical success)]`, a button on the card (ruling 506), offered whether or not the
  Control was taken.
- **An adversary's number** (ruling 504). When an adversary uses a row that sets the Bind, its
  number for a Melee check is the one typed for Melee on its sheet; with none typed, the
  Threshold of the attack that holds the Bind, where every other check would read 10.
- **The row is a plain row** (rulings 513 and 515): a `[LIMIT ...]` block counts it, Parry's
  free attempt included; a Condition's `COST` line reaches it; and used while its user already
  Controls, it rolls, so a Failure there loses the Control.

Which rows this is, for Gain Control: `resolve`, below ("The name gives way to the cell").

What this version does not do:

- **A row the system runs another way applies nothing** (ruling 321): a built-in (Strike,
  Recenter, Raise a Shield, Reload, Pass, and Gain Control while the system's own code runs
  it) and a row another act pays for (Cast, Close). The build warns about such a line.
- **A movement row is used by its drag** (0.43.0; ruling 456): Move, Step, Crawl, Rush, Leap and
  Squeeze. When a drag lands in an encounter, the row it was read as is used: that row's `APPLY`
  and `REMOVE` lines about the mover that wait on no result are applied, once the cost is paid
  and before an Intercept is offered, and their words are on the move's card. That is how Rush's
  Off-Guard is written: `[EFFECT APPLY: off-guard; UNTIL: giver opportunity]` beside
  `[RESOLVE rush]`. A line on such a row that waits on a result (`IF: RESULT`) or names a
  `target` applies nothing there, and the build warns about it. A click on the row applies
  nothing: on Rush, Leap and Squeeze it selects, and on Move, Step and Crawl it shows the card.
  Outside an encounter a drag is read as nothing, so nothing lands.
- **A row with a use rule** (`MARK`, `PERMIT`) does not roll its own check, so only its lines with
  no `IF: RESULT` apply. **A row with a `SUBORDINATE` line applies its own lines of no degree
  about the user** (0.52.0; through 0.51.1 it applied none): where the row's use stands, which is
  the click for a row with parts (Finisher's `[EFFECT REMOVE: Panache]`) and the subordinate's own
  roll for a row whose one part is a Maneuver. A line there that waits on a result or names a
  `target` still applies nothing: the row rolls no check of its own.
- **A row that rolls no check** never meets an `IF: RESULT`. The build warns about such a line.
- **Two ends that are events are read** (0.47.0): the creature's own movement and its attack,
  `UNTIL: movement or attack` (Take Cover; section 3, Events). **The others are by hand**: "until
  they Interact" (Disarm), Sustained, minutes. Write no `UNTIL:` and the Effect stays until removed.
- **An adversary's row applies by degree from its own result card** (0.34.0): used on a
  player's character, the player rolls the Defense and the adversary's result card follows
  with the buttons; used on another adversary, the GM rolls it. An adversary's own Talents and
  bonuses are not read.
- **Trip and Grapple know their result when the row declares its check** (0.34.0): `[CHECK
  Athletics vs Evade or Guard]` asks the target which Defense. A row with no `[CHECK ...]`
  block reads the one Defense the build guesses from its prose.
- **A Basic Maneuver's row cannot carry a reading line for everyone.** "It takes -2 to its next
  Attack against you" needs a line on the creature that reads the Effect; such a line lives on a
  Talent or on a Maneuver a character owns. An Effect that carries its own lines is not built.
- **A value is applied, never compared**: `EFFECT(frightened)` reads any value.

The build warns, and does not fail, in four cases (section 8 has the words): a line reads a named
Effect that no Maneuver applies (a typo of the name, or an Effect meant to be added by hand); an
APPLY sits on a row the system runs another way; a line waits on a result on a row that rolls no
check; a name begins with a Condition's name and so reads as a named Effect of its own.

### `visible`

When the Maneuvers tab lists a Maneuver (0.28.0, rulings 281 to 289; the keyword is `VISIBLE`
since 0.40.0, ruling 409). Mike, of the Maneuvers tab: "I would like to only show Maneuvers that
the system detects are applicable ... if you are not Prone or Supine, you cannot Stand. If you have
no Spells, you cannot Cast. If nobody is within your reach, you cannot Grapple." And of the
keyword: "that is what it really is doing, anyway". A Maneuver's Requirements column is prose,
which nothing can check; a `[VISIBLE ...]` block says the part of it a machine can, and what it
decides is whether the row is listed.

- **Where.** On a Maneuver's own row (an action sheet's Automation cell), and nowhere else: on a
  Talent or a custom effect it is refused. A Maneuver a Talent grants is a copy of its row, so it
  carries the block too. It sits beside the row's other blocks, on the same line or its own.
- **Every block must hold.** `[VISIBLE free hand or weapon grapple][VISIBLE creature in reach]` is "a
  free hand or a Grapple weapon, AND somebody in reach".
- **`or` gives alternatives** inside one block. There is no `and` and no comma: a condition that
  must also hold is a second block.
- **`not` turns one word round:** `not prone`, `not controlling`, `not foe adjacent`.

The words:

| word | true when |
|---|---|
| a Condition's name: `prone`, `grabbed`, `restrained`, `hidden`, `undetected`, `off-guard`, `controlling`, `controlled`, `bound`, ... | the character has that Condition. Spaces, hyphens and case do not matter |
| `supine` | the character is Supine: the Condition its row of the Conditions workbook makes (0.33.0; section 11), which a row puts on with `[EFFECT APPLY: Supine]` (Drop Supine) and the token palette toggles. Through 0.32.1 the word read a named Effect called Supine, and it still reads one beside the Condition, for a world where the workbook could not be read |
| `bind` | the character is in a Bind, of any kind (`bound` is the neutral Bind alone) |
| `bind, neutral`, `bind, controlling`, `bind, controlled` | the character is in a Bind in that state (0.31.0). The comma may be left out, and it is the one comma a block reads. The same as the Conditions `bound`, `controlling` and `controlled`, read off the Bind's own record |
| `effect <Name>` | the character has a named Effect (0.31.0): anything on it that is no Condition, by its name (`effect Blessed`; section 3, the Effects list). The word in front keeps a bare word a Condition or one of these words, so a mistyped word is still an error. `effect prone` is the Condition |
| `spell` | the character owns a spell |
| `shield`, `shield raised` | a shield is in hand; it is in hand and Raised |
| `rigid` | a rigid implement is in hand: a weapon that is neither Flexible nor a natural weapon, or a shield |
| `free hand` | a hand is free. An estimate: a weapon or a shield in hand is a hand (two for a weapon held in two, none for a natural weapon), and gear marked In hand is probably one. When the system cannot tell, the row is shown |
| `holding` | anything is in hand |
| `weapon`, `melee weapon`, `ranged weapon` | a weapon is in hand, of that kind. A held object: the Unarmed Strike every character has (0.29.0) is never one |
| `weapon <trait>`, `melee weapon <trait>` | a weapon in hand carries the trait, matched on the trait's first word: `weapon reload`, `weapon thrown`, `weapon grapple`, `weapon trip`, `weapon disarm`, `weapon shove`. The Unarmed Strike counts here, for a trait it carries |
| `weapon loaded`, `ranged weapon loaded` | such a weapon in hand is ready to shoot (0.29.0): it has a shot in it, or it needs no loading (Bolas). A melee weapon needs none either, so `ranged weapon loaded` is the usual word |
| `weapon unloaded` | a weapon in hand takes ammunition, is not full (0.29.0) and has ammunition carried for it (0.42.0): something the Reload Maneuver could load, and something to load it with. Ammunition counts wherever it is carried (in hand, worn or packed), an empty stack is none, and a weapon with no Weapon Group is asked for none. Not the opposite of `loaded`: a Repeating Crossbow at 3 of 5 is both |
| `foe adjacent`, `ally adjacent`, `creature adjacent` | such a token touches the character's on the map: no gap on the flat, and (0.42.0) the two bodies' heights touching or overlapping |
| `foe in reach` (`ally`, `creature`) | such a token is within the character's reach, edge to edge and, where the two stand at different elevations, body to body (0.42.0) |
| `foe within 30` (`ally`, `creature`; any number of feet) | such a token is within that many feet, edge to edge and body to body |
| `foe in sight` (`ally`, `creature`) | the character can see such a token, at any distance (0.29.0). Sight is the reading every nearness word already uses: a clear line between the two tokens past the walls, and the other not Hidden or Undetected. For a Blinded character the system does not guess, and the row stays listed |
| `... with <Condition>`, `... with effect <Name>` | after any of the four nearness words (0.31.0): such a token is that near AND has the Condition or the named Effect. `creature adjacent with dying` is Stabilize's; `foe in reach with effect Marked` |
| `encounter` | the character is a fighter in a running encounter |
| `exposed` | one of the character's Zones is Exposed, whichever (0.40.1). A Zone a Posture Exposed counts, though a Recenter does not close that one |
| `exposed head`, `exposed torso`, `exposed arms`, `exposed legs` | that Zone is Exposed. `exposed-legs`, `exposedLegs` and `Exposed: Legs`, as the token's status prints it, read the same |
| `critically hit` | one of the character's Zones carries a Critical Hit effect, the one that lasts until a Recenter (0.40.1) |
| `critically hit head` (`torso`, `arms`, `legs`) | that Zone does |
| `... with exposed`, `... with critically hit arms` | after any of the four nearness words: such a token is that near AND a Zone of its is Exposed, or Critically Hit. `foe in reach with exposed` |
| `concealment` | the light, or a Concealment region, keeps some creature the character knows of from seeing all of it (0.48.0). Read on the map; with no token on the scene viewed the system cannot tell, and the row stays listed. Asked of every creature the character KNOWS is there, whatever that creature makes of the character: who can locate the character is what a Hide changes, and the tab must not follow that (ruling 538) |
| `cover` | something gives the character at least Lesser Cover from a creature it knows of (0.48.0): a wall, or a creature in the line. Never a shield of its own. `concealment or cover` is what Hide needs |
| `hidden`, `undetected`, `concealed` | these three read, and always answer "cannot tell" (0.48.0): each is a state to ONE creature at a time, and what a Hide or a Sneak did is the GM's to know, so a row that names one is always listed and the tab never says a Hide worked. The same after `with` (`foe within 30 with hidden`): cannot tell, never "no". The block reads with a warning, since it never takes its row off the tab (`concealed or cover` is one slip from Hide's `concealment or cover`) |

**A Zone's own state (0.40.1; rulings 420 to 428).** Exposed is a Condition, and so since 0.40.1
is Critically Hit (section 11): each is four statuses on the token, one for each Zone, that MIRROR
the Zone. No cell names one of the eight as a Condition, so the block has a word for each family.

- **The Zone is the truth, not the status.** The two words read the Zone itself. The status
  follows the Zone from every door (the token's palette, the sheet's own controls, and the switch
  on a sheet's Effects tab), so the two do not part; if one ever strays, the Zone is what counts.
- **Read by its words.** `exposed legs`, `exposed-legs`, `exposedLegs` and `Exposed: Legs` are the
  word and a Zone; `ex posed` and `critic ally hit` are no word of the grammar, and `exposed
  flank` is told to name a Zone.
- **With no Zone named, any Zone.** `not exposed` is "no Zone is Exposed"; `not exposed legs` is
  "the Legs are not".
- **Only this block reads them.** `EFFECT(exposed)`, `[EFFECT APPLY: critically hit]`, `[EFFECT
  IMMUNE: critically hit]` and `effect exposed` are refused, each told what to write. A bonus line
  cannot yet ask whether a foe has an Exposed Zone.
- **Recenter's cell** is `[VISIBLE bind or exposed or critically hit]` `[RESOLVE recenter]`: those
  are the three things a Recenter ends.

`foe` is a token of the opposite disposition, `ally` one of the same, `creature` any other token.
`enemy`, `enemies`, `foes`, `allies` and `creatures` read the same.

**The system hides a row only when it knows.** Each word is true, false, or cannot be told: the
character's token is not on the map, a hand the system is unsure of. A block fails only when every
alternative in it is known false; anything it cannot tell leaves the row listed. A token the
character cannot see is not counted (a wall between the two tokens, or the Hidden or Undetected
Condition on the other), and neither is a token hidden from the players, a dead body or a party
token; so a hidden foe never makes Grapple appear. Nothing asks who is looking at the sheet: the
GM's copy lists what the player's does. "In reach" is the longer of the character's own reach and
the reach of what is in hand.

**It decides what is listed, and refuses nothing.** The block is read by the Maneuvers tab alone
(section 7). A player who shows every Maneuver may still use one whose block fails; no roll, cost or
card reads it. The sheet's As read list says `listed while: Prone or Supine`.

**A row the system itself runs keeps the system's conditions until it has its own.** Cast
(`spell`), Close (`controlling`), Gain Control (`bind`, and `not controlling`), Raise a Shield
(`shield`), Pass (`encounter`) and Reload (`weapon unloaded`) carry theirs in code, under the word
the row is run by (`resolve`, below). A `[VISIBLE ...]` block in such a row's cell replaces them.
Strike carries none in code: its conditions are a cell, printed in section 5.

**Reload is judged by the weapon's cost (0.42.0).** In an encounter the tab leaves a row out when
its cheapest cost is above the actions left. Reload's row prints the range the book's weapons
span, so for the row run as `reload` the tab reads the Reload cost of the weapon in hand that
`weapon unloaded` counts, the cheapest where two could be loaded: a Light Crossbow with 1 action
left reads "Costs ❷, 1 action left". No word says this and no cell changes. Reload itself is as
it was: used from a dimmed row it still loads the weapon, and warns when no ammunition is carried.

**Not read, and the table's:** Size limits ("no more than one Size larger"), cover and concealment,
tools and supplies, mounts and animals, "can hear you", "willing", what a Reaction's Trigger needs,
and anything about the creature TARGETED rather than who is near. Since 0.31.0 a block may ask
what a creature that is near HAS (`with`), which is as close as it comes: Stabilize's row is
listed beside any Dying creature, whichever one is then targeted. A Condition's value is not
compared (`frightened` is any value). Of a Zone only Exposed and Critically Hit are read: not its
Wounds, and not which Zone a Posture or a Control opened.

### `check`

The check a Maneuver rolls, declared (0.34.0; rulings 337 to 349). Mike, of Gain Control and of the
Talents still to be written: "when I add new talents I don't want to hard-code what the check is.
So wouldn't it make sense if the check was also using automation grammar, as well as the
success/failure effects?", and: "make sure there is room for the Checker to choose (eg Athletics or
Acrobatics) or for the Checked to choose". Through 0.33.0 the build GUESSED a row's check from its
prose (the Constellation column, the words "attempt ... check" in the Effect and the word after
"vs."), and the guess read "vs. Evade or Guard" as Evade alone, rolled nothing for a cell that
names two Constellations, and could not say a Threshold.

```
[CHECK Athletics]                           roll Athletics; the Threshold is typed when it is rolled
[CHECK Athletics vs Guard]                  against the target's Guard
[CHECK Athletics or Acrobatics vs Guard]    the one using the Maneuver picks which is rolled
[CHECK Athletics vs Evade or Guard]         the target picks which Defense answers
[CHECK relevant]                            any Constellation, picked when it is rolled (Aid)
[CHECK relevant vs Guard]                   the same, against the target's Guard
[CHECK Crafting vs 15]                      a Threshold of 15, which the roll window may still change
```

- **Where.** On a Maneuver's own row, beside its `VISIBLE`, `RESOLVE` and `EFFECT` blocks, and
  since 0.41.0 on an Exploration Activity's own row, in the narrower form `initiative` describes
  below (one Constellation or `relevant`, no `vs`). Nowhere else: on a Talent or a custom effect
  it is refused. A Maneuver a Talent grants is a copy of its
  row, so a Talent that needs a roll grants one (`[MANEUVER <Name>]`) and the row carries the check.
- **Left of `vs`: what is rolled.** `relevant`, or a Constellation by the name the trees print: a
  Skill, a Defense, Melee, Ranged, a Combat Style. Never a Maneuver, never Origin, and never a
  Lore, which is each character's own (write `relevant`, and the Lore is picked when it is rolled).
- **Right of `vs`: what the roll is read against.** One of the four Defenses, or a whole number
  from 1 to 60. With no `vs` the Threshold is typed in the roll window, as it always was.
- **`or` is a choice, and whoever it affects makes it** (ruling 338; Mike: "on the left side of
  the 'vs' the actor chooses. On the right side of the 'vs' the target chooses"). No word hands a
  choice to the other side. There is no `and` and no comma.
- **One block a row.** A Maneuver rolls one check; a second block stops the build.
- **`CHECK` and `CHECK:` are two things.** `[CHECK Athletics vs Guard]` declares the check;
  `[EFFECT CHECK: 1 condition, aid]` is a bonus to checks, as it has been since 0.16.0. Mike chose
  the word because it does not say who rolls (ruling 337). Each written the other way is told the
  form that was meant.

**In play, for a character.** One Constellation and one Defense roll exactly as before. A choice
on the left opens a short window listing those Constellations, each with its total, before the
roll. A choice on the right, with one creature targeted, posts a request card: "Tess uses Trip
(Athletics) on the Bandit. The Bandit answers with:", and a button for each Defense, which only
the target's player can press (the GM for an adversary, or for a player who is away). The answer
is its own card, with a Roll button for the user's player; the roll and its result are the normal
check card, with its APPLY buttons. Nothing is paid until that roll is made.

- **No Defense is ever chosen by the system.** A request has buttons and no default, and the
  first answer from the target's side stands. Only when the target can use exactly ONE of the
  Defenses named (Evade cannot be used while Grabbed, by its row's `CANNOT` line) is nobody asked,
  and that one is read.
- **One Defense named is the one read**, even when the target cannot use it, and the card says
  so. Through 0.33.0 such a check moved by itself to another Defense.
- **The user picks first, the target answers second**, knowing the pick: declare, then defend.
- **A request** can be withdrawn before it is answered, lapses with the encounter it was made
  in, and gives one roll. One made at the user's own Opportunity stands though that Opportunity
  has since ended.
- **With no token targeted** nothing is asked and the Threshold is typed. One target at a time.

**In play, for an adversary** (ruling 340; Mike: "players ALWAYS roll vs. NPCs"). Used on a
player's character, where the row names a Defense: the adversary pays at once, and the request
card has a Roll button for each Defense. The character's player presses one and rolls that
Defense, against the adversary's number for the Constellation the Maneuver rolls (a typed number
for each Skill, and for Melee and Ranged, on the adversary sheet's Checks block; blank is 10; its
Conditions move it; ruling 341), which stays hidden. A second card follows, spoken by the
adversary: the Maneuver's result, read from the other side (the player's Failure is its Success),
with its result row and its APPLY buttons for the GM. Used on another adversary, or with nobody's
Defense to read, the GM rolls for it: the die's bonus is the typed number less 10, and one window
asks whatever the row leaves to choose.

**A row with no block works as it did.** The build still guesses its check from the row's
Constellation column and its Effect, lists those rows once, and warns when a block names a
Constellation or a Defense other than the one that guess reads (the block is the one read; a
block that names no Defense where the Effect names one is taken as meant). The
Item carries the plan every reader asks (`system.checkPlan`): the block when there is one, else
the three fields the build has always written. The Maneuver's own window shows a declared check
in its check panel.

**The build says so** when a block is on a row the system runs itself (Strike, Recenter,
Reload, Pass, Raise a Shield, and Gain Control where the row carries `[RESOLVE gain control]`:
nothing reads it; a row NAMED Gain Control with its own block and no `RESOLVE` block is run by
its cell since 0.46.0, so there the block is the check it rolls) or beside a line that takes the whole
use (`MARK`, `PERMIT`, `SUBORDINATE`: the check is never rolled), and it refuses one on an
Endeavor, which rolls nothing through the system. (Through 0.40.1 it refused one on an Activity
too, whose check was a column of the sheet; since 0.41.0 the block is how an Activity says it.) A row the system only PAYS for another way (Move, whose cost is the drag's)
is still used from its row, and does roll a declared check. Rush, Leap and Squeeze select since
0.43.0, so a block on one of them is rolled by nothing, and the build says so.

**Not read, and the table's:** the Threshold of a Constellation that is no Defense (Seek against
Stealth, Anticipate against Guile); a Threshold worked out from the target (Stabilize's 10 + Dying
+ Wounds); a check compared against each of several creatures (Hide, Sneak, Captivate); a choice
kept secret from the other side; an `ALTER` of a Maneuver's check; a Maneuver performed as part
of another whose check asks its target to choose, which is refused with the reason.

### `cost`

A cost raised by a Condition (0.37.0; rulings 375 to 384). Mike, of the Heedless row ("Maneuvers
with Concentrate take 1 extra action"): "how should we automate Heedless?" **Since 0.53.0 it
reaches everything that costs actions** (ruling 608; Mike, 2026-12-06: "Heedless' extra action
should always apply to all maneuvers with the Concentrate trait").

```
[EFFECT COST: <n>; IF: TRAIT(<Trait>)]

[EFFECT COST: 1; IF: TRAIT(Concentrate)]                                       Heedless
```

- **`<n>`** is a whole number of EXTRA actions, 1 to 6.
- **`IF: TRAIT(<Trait>)`** is the trait of the thing being used: one trait to a line, named by one
  word (Reach, not Reach 5). It is the one condition a `COST` line takes, and it is required.
- **Read on a Condition's row alone** (ruling 379), as `IMMUNE: TRAIT(...)` began. The line acts
  for whoever has the Condition, a character or an adversary. On a Talent, a Maneuver or a custom
  effect it is refused and told so.
- **Not read yet**, each refused by name: a cost made cheaper (`COST: -1`), a cost raised for
  everything (no trait), a Maneuver named after a comma.

Stored `{ kind: "cost", value, trait, name }`. As read: `things with the Concentrate trait cost 1
more action`. No hook point: the places that settle a cost ask one reader (`costRaise`, in
`module/rules/cost.mjs`), as the terrain asks the `ignore` kind's.

**What it does.**

- **The cost is the cost** (ruling 376). ⓿ becomes ❶ (377). ❶ becomes ❷. ❷ becomes ❸, and three
  or more is Prepared, by the book: two actions now, finished at the next Opportunity.
- **A row with a range** (Recall Knowledge ❶ to ❷) asks which version, and each button says the
  version and what it will cost ("❶ for ❷").
- **`IF: COST(<n>)` reads the version used, never the raised price** (ruling 380). A Prepared
  Maneuver remembers both numbers.
- **One Condition counts once, its largest line that matches; two Conditions add** (381).
- **A trait must be carried outright** (384): a Maneuver whose trait is written "Auditory or
  Visual" is neither for a cost.
- **The raise goes wherever the cost goes** (382). Outside an encounter nothing is paid, so
  nothing is raised, and an attack's card says no reason. With "Track the six-action round" off,
  rows paid from the tab, drags, a selected Rush, Leap or Squeeze, Reload and Gain Control pay
  nothing and wear no mark; a Strike, a Cast, a Reaction, a raised shield, the visor and
  Recenter pay either way, so they still pay their raise and keep their mark.
- **The price is settled when the thing is used or declared.** A request waiting on its target, a
  declared attack and a Prepared Maneuver keep the price they began at, whether the Condition
  has ended or begun since. An attack cancelled before any die gives back what was paid.
- **The card says why**: the spend reads "Seek ❷ (Heedless +1)", and a Maneuver's own card, a
  Prepared card and Recenter's card carry "Heedless: Concentrate takes 1 extra action, so this
  costs more than its row prints." An adversary's spending is never announced, so its reason is
  on its Maneuver's card, or beside the cost on the card of its check. **A Strike and a Cast keep
  the kind's own glyph** on the attack's card, with the reason beside the name: "Quick Strike ❶
  (Shortsword; Heedless +1)". The version does not change.
- **The sheets show it**: "+1" beside a row's cost on the Maneuvers tab and on an adversary's
  sheet, with the reason on hover; a row that can no longer be paid for is left out, or dimmed;
  the Recenter button shows what Recenter costs. Since 0.53.0 also beside a weapon's Strike
  pills, a spell's Cast buttons and an adversary's attack rows, on the Strike kinds of the roll
  window ("costs ❷", and "Prepared" where the price reaches three), beside each answer in the
  Combat window, and on the ruler ("❶ Step +1").

**What it reaches (0.53.0; ruling 608).** Anything that costs actions and carries the trait,
wherever it is paid. One function prices them all (`priced`, in `module/rules/cost.mjs`):

| The thing | The traits read | Three or more |
|---|---|---|
| A Maneuver paid from its own row; Recenter | the row's | Prepared (Recenter is paid in full, as before) |
| A row whose line acts when it is used (`MARK`, `PERMIT`) | the row's | paid in full |
| A row that performs other Maneuvers, or parts (`SUBORDINATE`) | the row's, and those of everything it performs, **once** for the whole use | Prepared when the row has several parts; a row that performs one Maneuver pays at that Maneuver's roll |
| A Reaction row; a row paid from a card's button (`REROLL`, a Reaction's `IMMUNE`) | the row's | paid in full |
| A Strike | the Strike row's and the weapon's (an adversary's attack row's own) | Prepared: a raised Focused Strike |
| A Cast | the Cast row's and the spell Talent's | Prepared: a raised Quick Cast |
| Raise a Shield, the visor, Reload, a draw or a stow (the Interact row), the system's own Gain Control | that row's | Reload is Prepared; the others are paid in full |
| A Reaction or a Posture answered in the Combat window, and an Intercept | the Talent's that grants it | paid in full |
| A drag (a Move, a Step, a Crawl; a selected Rush, Leap or Squeeze) | the row's the drag is the use of | a selection is Prepared when it is selected; an unselected drag is paid in full |

- **A free thing raised costs ❶** (ruling 377), a Posture too: a ⓿↺ Posture whose Talent carries
  the trait costs ❶ while the Condition lasts.
- **A row and what it performs are raised once** (Mike: "either one, once"): Well-Read ⓿, which
  performs Recall Knowledge, costs ❶ whether the row, Recall Knowledge or both carry Concentrate,
  and Recall Knowledge's `IF: COST(<n>)` lines still read the version (ruling 380).
- **A part is never raised at its own door.** A row with parts pays its raise once, at the click,
  for the row, its Moves and its Strike together.
- **A drag with nothing selected is raised for each Move, Step or Crawl it is charged for**; a
  selected Rush, Leap or Squeeze once. Only the charge grows: the cap and the count of Moves are
  the row's own.
- **A Riposte is never raised** (it is free: the Parry before it was the Reaction), and an
  Intercept is raised once, as the Reaction it is. **An adversary's Reactions are never raised**:
  it owns them with no Talent that could carry a trait. Its Maneuvers and attack rows are.
- **Never raised**: Pass, which costs nothing, and a Close, which is priced as the Step it is.
  Outside an encounter nothing is paid, so nothing is raised.

Not built: a Strike that is a part of a row, raised for the weapon picked afterwards; a row whose
line acts when it is used, Prepared at three; `COST` on a Talent's or a Maneuver's own row; a cost
made cheaper.

### `cannot`

A Defense a Condition takes away (0.38.0; rulings 385 to 392). Mike: "Grabbed currently is
hard-coded to 'cannot Evade' ... I would like to make that an automation grammar to prevent the
use of a Defense." The word is his choice.

```
[EFFECT CANNOT: <Defense>]
[EFFECT CANNOT: <kind of movement>[, <kind> ...]]

[EFFECT CANNOT: evade]                                                          Grabbed
[EFFECT CANNOT: movement]                                                       Grabbed, Supine (0.45.0)
[EFFECT CANNOT: move, step, rush, leap, squeeze]                                Prone (0.45.0)
```

- **`<Defense>`** is one of the four, by name: Evade, Guard, Endure, Awareness. One Defense to a
  line; a second Defense is a second line.
- **Nothing follows it**: no `IF:`, `IFT:`, `FOR:` or `LIMIT:`.
- **Read on a Condition's row alone** (ruling 388). The line acts for whoever has the Condition,
  a character or an adversary. On a Talent, a Maneuver or a custom effect it is refused and
  told so.
- **Kinds of movement** (0.45.0; below): `move`, `step`, `crawl`, `rush`, `leap`, `squeeze`,
  any of them with commas between, or `movement` for all six. A Defense and a kind of movement
  are separate lines.
- **There is no word for "all but".** `all but crawl`, `only crawl` and `movement except
  crawl` are refused, naming the word, since dropping it would forbid the opposite of what
  was meant. List each kind the creature cannot make: every kind but a Crawl is
  `[EFFECT CANNOT: move, step, rush, leap, squeeze]`.
- **Not read yet**, each refused by name: anything else. Reactions alone, and acting at all,
  have no word yet; "may use only Escape" is `MUST` (the next section).

Stored `{ kind: "cannot", defense, name }`. As read: `cannot use Evade`. No hook point: the two
Defense passes ask one reader (`unusableDefenses`, in `module/rules/cannot.mjs`) and write its
answer onto the Defense, where every reader of an unusable Defense already looks. A movement
line is stored `{ kind: "cannot", moves: [...], name }`, with no `defense`, so every reader of
a Defense line passes it over. As read: `cannot Move, Step or Rush`, or `cannot move at all
(Move, Step, Crawl, Rush, Leap or Squeeze)`. Its reader is `forbiddenMoves`, in the same file.

**What it does.** It is about ANSWERING (ruling 389).

- **In the Combat window** the Defense is disabled and cannot be picked, with the reason on
  hover, while another Defense the attack allows can be used (ruling 387). This holds for a
  player, for the GM answering for an adversary and for the GM answering for an absent
  player. The coordinator refuses such a commitment by name, whatever the window sent.
- **With no usable Defense among those the attack allows**, every one stays pickable, marked,
  and answers basic and alone (ruling 390). The card says so.
- **Reactions and Postures go with their Defense**: none is offered on a Defense that cannot be
  used.
- **A Maneuver's check** asks the target only among the Defenses it can use, and a request
  card's button for one it cannot is disabled (0.34.0, unchanged). One Defense named is still
  the one read, and the card says it could not be used.
- **An answer is judged when the answers are revealed, and stands from then on** (ruling 391).
  A Defense that became unusable after it was committed is answered with the other one, basic,
  and the attack card says so. After the reveal a new Condition takes nothing away, and a
  reroll meets the Defense the first die met.
- **The sheets mark it**: the Defense's name is struck through on the character's Overview and
  on the adversary's stat block, with the reason on the mark.
- **The Condition named is the one the creature has** (ruling 392): a creature that is only
  Restrained reads "Restrained", though the line is Grabbed's row's.

**What it does not touch.** A Defense rolled for its own sake: the Wind check's Endure,
Initiative rolled with Awareness, a Search, a Recovery, a Defense rolled from the sheet. A
Condition held only against one creature (Wrong-Footed's kind of inclusion) takes no Defense
away: such a carrier is passed over.

**The row is the word.** A Condition whose row carries no `CANNOT` line takes no Defense away,
Grabbed included. Through 0.37.0 the code made Evade unusable while Grabbed or Restrained;
that stands for each of the two only while no row of the workbook describes it (the Conditions
file could not be read). The build warns of a sheet in which no `CANNOT: evade` line reaches
Grabbed or Restrained.

**An answer already revealed is not judged again** (ruling 391): neither its Defense nor its
Reaction or Posture. A Head Wound that lands between the reveal and the die takes nothing off
it, and a reroll meets what the first die met.

**Kinds of movement (0.45.0; rulings 488 to 490 and 494 to 496).** Mike's Conditions sheet
wrote `[EFFECT CANNOT: move]` on Grabbed, and through 0.44.0 only the code's own Prone and
Supine rules stopped a drag. His decisions: "Refuse moves, say the rest", and for Grabbed "No
movement at all".

- **A forbidden drag is refused**, with a notice ("Tess is Grabbed and cannot Move."), and the
  ruler says it before the drop ("Grabbed: cannot Move"). Nothing is charged.
- **What a drag is read as** (ruling 496). A creature that can neither Move nor Step Crawls,
  if it may: that is Prone. One that cannot Move but may Step still Steps on a short drag,
  and a longer one is refused. One that cannot Step but may Move makes a Move of a short drag.
- **Rush, Leap and Squeeze cannot be selected** while forbidden, and one selected earlier is
  dropped by the drag that would have used it.
- **The exceptions are the ones a Supine drag always had**: forced movement, the GM's
  Unconstrained Movement, a drag outside an encounter (movement is read only in one), and the
  GM's own drag of a creature outside its Opportunity.
- **Move Together moves no ally who cannot Move.**
- **On the Maneuvers tab** a forbidden movement row leaves, and under Show every Maneuver it
  is dimmed with the reason ("Grabbed: cannot Move"), in and out of an encounter. The five
  walking rows carry no conditions of the system's own any more: what the Conditions forbid is
  the reason. A `[VISIBLE not prone]` block typed on such a row still hides it by name.
- **The Condition named is the one the creature has** (ruling 392), as for a Defense.
- **A Condition held only against one creature forbids nothing**: a drag has no other party.

**The switch is for the whole sheet** (ruling 495). A sheet that says no movement word leaves
the code's own rules standing: a Prone creature can only Crawl and a Supine one cannot move,
each by its name, as through 0.44.0. The first built sheet in which ANY row carries a movement
line or a `MUST` takes over from the code for every Condition. Prone and Supine then stop only
what their own rows say, and the build warns when that is less than the code stopped, naming
the kinds and the cell that puts them back.

A mover with no Speed left can only Crawl, as before: that is the token's Speed and no
Condition's.

### `must`

The only Maneuvers a creature may use (0.45.0; rulings 491, 493, 494, 497 to 500 and 502).
Mike's Conditions sheet, on Restrained ("As Grabbed but can't take any action other than
Escape"). The word is his. It is read as "may use only": nothing compels the creature to use
the Maneuver.

```
[EFFECT MUST: <Maneuver>[, <Maneuver> ...]]

[EFFECT MUST: escape]                                                           Restrained
```

- **`<Maneuver>`** is a Maneuver by the name its row prints, glyphs left out (`Escape ❶` is
  Escape, both versions; ruling 499). More than one is a comma list, since a name may have
  spaces: `MUST: escape, stand`, `MUST: escape, take cover`. Two lines on one row add.
- **Pass is always allowed** (ruling 493) and is not written: a creature that could not Pass
  could not end its Opportunity. `pass` in the list is refused, and shown the line without it.
- **Nothing follows it**: no `IF:`, `IFT:`, `FOR:`, `LIMIT:` or `UNTIL:`.
- **Read on a Condition's row alone.** The line acts for whoever has the Condition, a
  character or an adversary. On a Talent, a Maneuver or a custom effect it is refused and told
  so.
- **Refused, each in its own words**: a Constellation, a Defense, "nothing", `pass`, two names
  joined by anything but a comma (`escape or stand`, `Escape; Stand`), and a name no row has.
- **A Reaction Talent or a Posture cannot be named** (ruling 500): it is no row of a sheet of
  actions, and a creature under a `MUST` has none. A row of a sheet of actions that carries
  the Reaction trait (Quick Tongue) is a row like any other: named, it is allowed, from its
  row or from its card's button.
- **The build asks about the names again** where the Conditions and the sheets of actions
  are both in hand (the build of the pack sources). A `MUST` that names a row which is gone,
  switched off, or an Activity or an Endeavor is a warning: the creature could then use
  nothing but Pass.

Stored `{ kind: "must", only: [{ slug, name }] }`. As read: `may use only Escape (and Pass)`.
No hook point: the readers are `onlyManeuvers`, `mustAllows` and `forbiddenMoves`, in
`module/rules/cannot.mjs`.

**What it does** (Mike: "Refuse moves, say the rest").

- **The Maneuvers tab** lists the rows the line names, and Pass. Every other row leaves, and
  under Show every Maneuver it is dimmed with the reason ("Restrained: only Escape"). A row is
  allowed by its `[RESOLVE ...]` word or by its name.
- **Used anyway, the thing goes ahead** and is said: a notice to whoever did it, and one "Not
  while Restrained" card to the table (to the GM alone for an adversary). That covers a
  Maneuver's row, a Talent used from its row, a Strike, an adversary's attack row, a Cast,
  Recenter, Gain Control, Reload, Raise a Shield, the visor, drawing and stowing, and a
  Reaction offered by a card's button (ruling 502).
- **It is said once, when the act is committed** (ruling 497): where it pays, or where it is
  Prepared, and then not again at the Finish. A closed dialog says nothing. A Maneuver
  performed as part of another is said for itself, and its parent is not.
- **Every kind of movement the line does not name is forbidden** (ruling 494), so a drag is
  refused as under a `CANNOT`. `MUST: escape, crawl` leaves the Crawl.
- **Reactions and Postures are taken away** (ruling 491; Mike: "No, a basic Defense only").
  The creature answers an attack with a basic Defense alone. The Combat window offers none and
  says why ("Restrained: a basic Defense only."), as it does for a Head Wound, whose own reason
  comes first. The creature is offered no Intercept and no Riposte.
- **Two Conditions that each carry a `MUST`** allow only what both allow (ruling 498), which
  may be nothing but Pass.
- **The Condition named is the one the creature has**: a creature whose Condition counts as
  Restrained reads its own Condition's name.

**What it does not do.** It refuses no use. It does not reach a Condition held only against
one creature. An adversary's sheet does not filter its Maneuvers (the card says it), and the
Token HUD's Rush, Leap and Squeeze buttons are not greyed out (the click says why).

### `cover`

The cover a creature has is better by some grades while it has a Condition (0.47.0; rulings
516 to 532). Mike's draft of Take Cover's cell, 2026-12-04: "can we automate through
automation grammar walking through the cover levels? something like: `[EFFECT APPLY: Taking
Cover; UNTIL: movement or attack]` `[EFFECT COVER: +1 grade]`". Both words are read. The
`COVER` line goes on the Condition's row, and the Maneuver puts the Condition on.

```
[EFFECT COVER: +<n>]

[EFFECT COVER: +1]                                                          Taking Cover
```

- **`<n>`** is a whole number of grades, 1 to 3. `+1 grade` and `2 grades` read too.
- **It raises cover the creature has** (ruling 517; Mike: "Becomes Total"): Lesser becomes
  Cover, Cover becomes Greater, Greater becomes Total. Each grade covers the next uncovered
  Zone in the order Legs, Torso, Arms, Head (ruling 528).
- **With no cover against an attacker it gives nothing** (ruling 519; Mike: "Nothing"). The
  line raises cover; it makes none.
- **Nothing follows it**: no `IF:`, `IFT:`, `FOR:`, `LIMIT:` or `UNTIL:`. It acts for as long as
  the Condition is on the creature, so how long is the `UNTIL:` of the `APPLY` line that puts
  the Condition on.
- **Read on a Condition's row alone** (ruling 524). On a Maneuver's row it is told the line
  that puts the Condition on, whatever follows it (`[EFFECT COVER: +1; UNTIL: movement or
  attack]`, the two lines merged, is told the same); on a Talent or a custom effect it is told
  it is not read yet.
- **Refused, each in its own words**: 0, a number below 0 (cover made worse has no word yet), a
  number above 3, a grade by its name (`COVER: greater`), a second number after a comma.
- **One Condition counts once**, its largest line. Two Conditions that each carry a `COVER`
  line add, to three grades. A Condition held only against one creature is passed over.

Stored `{ kind: "cover", step }`. As read: `the cover the creature has is 1 grade better`. No
hook point: the reader is `coverStepOf`, in `module/rules/cover.mjs`, and the arithmetic is
`module/combat/cover-rules.mjs`.

**Cover on an attack.** "+1 grade" needs a grade to step from, so this release also reads
cover itself, where an attack is declared (Mike: "The GM, except in cases where it can be
automated"; "Yes, default Zones"; "Blows and Blasts").

- **Each defender of an attack has a cover line**: on the attack card, in the defender's
  Combat window, and for the GM under Attacks in progress.
- **Found by the system** (ruling 527): a creature standing in the straight line between the
  two, from the middle of one body to the middle of the other, heights counted, gives Lesser
  Cover. A raised tower shield gives Cover. The stronger stands; they do not add. A creature
  that is hidden, Hidden, Undetected, Unconscious, Dying or Dead gives none, and neither does
  one that shares a space with either of the two.
- **Set by the GM** (ruling 531): buttons for None, Lesser, Cover, Greater and Total, an Auto
  button that goes back to what the system found, and a toggle for each Zone. The GM alone
  sets it, until that defender's die is rolled. Nothing is remembered from one attack to the
  next, though a second click that replaces an attack nobody has answered keeps what was set.
- **The Zones by default** (ruling 521): Lesser covers the Legs; Cover the Legs and Torso;
  Greater the Legs, Torso and Arms; Total all four.
- **A Condition's `COVER` line rides on top** of what was found or set, read as the pairing
  resolves.
- **The bonus** is +1, +2 or +4 Situation to the Defense that answers: Evade or Guard against
  a Blow, and Evade against a Blast (ruling 522). A Blast answered with Endure, a Blight and
  a Beguilement get nothing. The defender sees it in the numbers before committing.
- **Total Cover** (ruling 529): the attack resolves as rolled, read with Greater's +4, and the
  card says the defender cannot be targeted. No damage is offered and the defender is not
  Exposed. The attacker's own side stands as rolled. Nothing is refused.
- **Where a Hit lands** (rulings 521 and 530): a covered Zone is not offered on the damage
  card. A Hit that would land on one lands on the Arms, or on the Head if the Arms are covered
  too; with both covered below Total, on the Torso, else the Legs. A Critical Hit chooses
  freely. A Graze is the defender's to place and is not moved.
- **A reroll meets the same cover**: the result card keeps it.

**What it does not do.** Cover is read on an attack in the attack flow alone (ruling 532): a
Strike at no target gets none, and neither does a Maneuver's own check (Trip, Shove). Walls and
terrain are not found by the system: the GM sets that cover. Concealment is not read. An
adversary's attack has no damage card, so its result card says which Zones are covered and
where a Hit lands. A bonus typed by hand in the roll window still counts, so cover typed
there as well would count twice.

### `resolve`

What the system's own code runs (0.40.0; rulings 407, 408 and 416 to 419). Mike: "for native
functions like Strike and Cast, I think I should have a RESOLVE grammar ... That way it is
explicit when an action uses a built-in/native automation". Through 0.39.0 the system knew such a
row by its NAME alone: a row named Strike Struck and a Talent named Parry was the Parry Reaction,
and either one, renamed, quietly became a plain row. The block is for anything with complex code
that the Automation cell does not otherwise fully say.

```
[RESOLVE <word>]

[RESOLVE strike]            on the Strike row of an actions sheet
[RESOLVE gain control]      a word of several is written with spaces
[RESOLVE parry]             on the Parry Talent's row of the Guard sheet
[RESOLVE posture]           on a free Reaction Talent's row: the general Posture rule
[RESOLVE dying]             on the Dying row of the Conditions sheet (0.49.0)
```

- **One block to a row, one word from the fixed list below.** A word the list does not hold is
  refused, with the nearest one when one is close. Two `RESOLVE` blocks on one row stop the build.
- **Maneuver words are read on a Maneuver's own row, Reaction words on a Talent's own row, and
  a Condition's word on that Condition's own row of the Conditions sheet** (0.49.0). Each is
  refused on the others, and told where it belongs. On a custom effect the block is refused, and
  on an Activity's or an Endeavor's row the build stops: those have no word yet.
- **Spaces, hyphens and case do not matter:** `gain control`, `gain-control` and `Gain Control`
  are one word.
- **The block wins over the name** (ruling 416). A row called "Attack" with `[RESOLVE strike]`
  Strikes, and a row called "Strike" with `[RESOLVE recenter]` Recenters.
- **A row with no block is still run by its name**, as it always was, until the blocks have
  shipped and Mike says to end that (ruling 416). The build lists every such row, and the row's
  own window says so under its As read list, with the block to write. `posture` is the one word
  that is never read from a name.
- **The name gives way to the cell, for Gain Control alone** (0.46.0; ruling 508). A row named
  Gain Control whose cell BOTH declares its own check with a `[CHECK ...]` block AND carries
  at least one line that sets the Bind and reads, with no `RESOLVE` block, is run by its
  cell: its check, and its `APPLY` lines that set the Bind (`apply`, above). With `[RESOLVE
  gain control]`, with no `[CHECK ...]` block, or with no line that sets the Bind, the
  system's own code runs it as before. **A check alone does not take over**: a cell that is
  half written (a `[CHECK ...]` block, and lines that do not read yet) keeps the system's
  code, so a row never rolls and then changes no Bind. A `RESOLVE` block that is mistyped
  keeps the system's code too. The row's own window says which under its As read list (in
  amber while a cell has begun and has not taken over), and the build lists the rows run by
  their own cell. The Bind line's Gain Control button on a sheet and Parry's free attempt find
  the row by its name either way, and use it as it is run. Such a row needs its own
  `[VISIBLE ...]` block: the system's own conditions for Gain Control go with the code.
- **A Talent keeps the Reaction's own name on screen.** A Talent renamed "Turn Aside" with
  `[RESOLVE parry]` is offered as "Parry" in the Combat window.
- **A spell needs no block** (ruling 418). Its spell columns (Threat, Delivery and the rest)
  declare it.

The words on a **Maneuver's own row**:

| write | what the system's own code does |
|---|---|
| `[RESOLVE strike]` | the row's own buttons: a character is asked what to Strike with, and the weapon's own Strike is made. An adversary's row shows its card |
| `[RESOLVE cast]` | nothing is run from the row: a spell's own Cast buttons cast, and pay. Listed while the character owns a spell |
| `[RESOLVE move]`, `[RESOLVE step]` | nothing is run from the row: dragging the token moves, and the drag is what is charged. With nothing selected a drag within half Speed over no Difficult terrain is the Step and any other is the Move. Listed while not Prone and not Supine |
| `[RESOLVE crawl]` | nothing is run from the row: a Prone creature's drag (or that of one the final Legs Wound has left no Speed) is the Crawl, ❶ for each half Speed, never less than a foot. Listed while Prone |
| `[RESOLVE rush]` | SELECTS (0.43.0): the next drag in this Opportunity is the Rush, one straight line up to three Speeds less Load Strain, for ❷. A second click cancels. Listed while not Prone and not Supine |
| `[RESOLVE leap]` | SELECTS (0.43.0), after asking which version: Quick Jump ❶ (straight, up to half Speed), Standing Long Jump ❷ (up to Speed), Running Long Jump ❸ (a run-up of more than half Speed, then up to one and a half Speeds), each jump less Load Strain and measured in plain feet. The ❸ version is Prepared when it is selected, and the drag at the next Opportunity is the jump. Listed while not Prone and not Supine |
| `[RESOLVE squeeze]` | SELECTS (0.43.0): the next drag is the Squeeze, up to half Speed, for ❶. Listed while not Prone and not Supine |
| `[RESOLVE close]` | nothing is run from the row: the Controller's Step that ends nearer the Bind partner is the Close, and the drag pays. Listed while Controlling |
| `[RESOLVE recenter]` | closes every Exposed Zone, ends the Bind and ends the Critical Hit effects. Its cost is raised by a Condition's `COST` line (Heedless), as every row's here is since 0.53.0 but Pass and Close |
| `[RESOLVE pass]` | the character's Pass. Listed in an encounter |
| `[RESOLVE gain control]` | the Melee check against the Bind partner's Guard, and what its result does to the Bind. Listed while in a Bind and not Controlling. A row can say all of this in its own cell instead, with no `RESOLVE` block (0.46.0) |
| `[RESOLVE reload]` | loads the weapon in hand at that weapon's own Reload cost, taking ammunition. A character's alone: on an adversary the row is a plain Maneuver. Listed while a weapon in hand is not full |
| `[RESOLVE raise a shield]` | raises the shield in hand. Listed while a shield is in hand |
| `[RESOLVE lower the visor]`, `[RESOLVE raise the visor]` | lowers, or raises, the Visored helm that is worn, at the Maneuver's cost |
| `[RESOLVE seek]` | SETTLES (0.48.0): the row is used as any row is (paid, raised, counted) and rolls Awareness; the GM's screen then reads that one roll against the Stealth of each creature within 30 feet that the seeker does not have Observed, and each Success moves that creature one state toward Observed, a Critical Success two. A creature brought from Undetected to Hidden is FOUND: the seeker knows where it is, and its player's screen marks the place. The GM is told every result; the seeker's players are told what was found |
| `[RESOLVE hide]` | SETTLES (0.48.0): rolls Stealth; the GM's screen reads that one roll against the Awareness of each creature that can locate the hider and that it has Concealment or at least Lesser Cover from, and a Success makes it Hidden to that creature. The GM alone is told, so the row does not leave the tab when a Hide works: it is listed while the map says the creature has concealment or cover from some creature it knows of |
| `[RESOLVE point out]` | SETTLES (0.48.0): no roll. The creature targeted, or the one in a square clicked on the map, becomes Hidden rather than Undetected, or Concealed rather than Hidden, to each ally that can hear or see the one pointing. On a row that also declares a check, the roll is made first and the pointing is settled unless the roll is known to have failed |
| `[RESOLVE sneak]` | SELECTS and SETTLES (0.48.0), in an encounter: the row asks which Sneak (Quick Sneak ❶ or Creep ❷), is paid and rolls Stealth, and the next drag in this Opportunity is the Sneak, already paid, by any route within half Speed. When the token has moved, the GM's screen reads that one roll against the Awareness of each creature the mover was Hidden or Undetected to, where the move ended: a Success keeps it hidden where it still has concealment or cover, a Failure is detected, and a Critical Failure of a Quick Sneak leaves the mover Wrong-Footed to that creature. A creature that is no character throws no die (the players roll, each for their own creature), and where its move ends in the open to a creature it is detected at once, with nobody asked. A Sneak's die thrown again after its move was judged changes nothing, and the GM is told so. Using the row again before the drag abandons the Sneak (the actions stay spent). Outside an encounter the row is a plain row. The GM alone is told |

"Listed while" is the condition the system carries in code for that word, in the words of
`visible` above. A `[VISIBLE ...]` block of the row's own replaces it.

**The four words that SETTLE are plain rows to everything else** (0.48.0; rulings 533 to 560).
Seek, Hide, Point Out and Sneak are paid from their own row, so a Condition's `COST` line raises
them (Heedless raises Seek, which carries Concentrate), a `[LIMIT ...]` block counts them, and
another Maneuver may perform one as part of itself (`[EFFECT SUBORDINATE: Hide]` on Lost in the
Dark). A `[CHECK ...]` block on the row says which Constellation is rolled; it is never read
against one target's Defense, since every creature concerned is read for itself. An
adversary's Seek and Hide are rolled by the players, each for their own creature, and so is its
Sneak, once it has moved. With no GM connected none of the four can be settled: the Maneuver
says so and spends nothing.

**A Sneak is a Move to everything that asks about movement.** A Condition that forbids a Move
forbids a Sneak (`[EFFECT CANNOT: move]`, and a `MUST` that does not name it), and a Sneak into
a foe's reach offers that foe an Intercept, unless the mover is Hidden or Undetected to it as
the move begins. The row's own `APPLY` lines land with its roll, as any rolled Maneuver's do;
the drag is the rest of that use and never a second one. **A move made with no Sneak** by a
creature that is Hidden or Undetected to someone is a failed Sneak against that creature, and
any move that ends with no concealment and no cover from a creature leaves the mover Observed by
it (in an encounter, for a fighter's own movement).

The words on a **Talent's own row**, each a Reaction:

| write | what the system's own code does |
|---|---|
| `[RESOLVE give ground]` | a free Posture on Evade: +2, and a Zone of your choice is Exposed (Evade Training's) |
| `[RESOLVE set your feet]` | a free Posture on Guard: +2, and a Zone of your choice is Exposed (Guard Training's) |
| `[RESOLVE sidestep]` | a ❶ Reaction on Evade: +2, and a Graze or a Miss offers a Step |
| `[RESOLVE slip the line]` | a ❶ Reaction on Evade against a melee Blow: +2, and a Graze or a Miss offers a Move to a space beside the attacker |
| `[RESOLVE drop flat]` | a free Posture on Evade: +4, no Zone Exposed, and you are Prone once the attack has resolved |
| `[RESOLVE parry]` | a ❶ Reaction on Guard against a melee Blow, with a rigid implement in hand: +2, and a Graze or a Miss forms a Bind and offers a free Gain Control |
| `[RESOLVE riposte]` | no answer of its own: with it, a Parry that stops the Blow also offers a Quick Strike back |
| `[RESOLVE kneel behind the shield]` | a free Posture on Guard: +4, and the Arms are Exposed. The rooted Speed is a note on the card |
| `[RESOLVE deflecting palms]` | a ❶ Reaction on Guard against a melee Blow: +2. Its free hand and its damage reduction are notes on the card |
| `[RESOLVE intercept]` | a ❶ Reaction: when a foe's movement leaves your reach, the move's card offers a Quick Strike (Melee Training's) |
| `[RESOLVE posture]` | the general Posture rule (ruling 408): a free answer worth +2 on the Defense whose Constellation the Talent is filed under, Evade or Guard, with a Zone of your choice Exposed (ruling 419). Catch the Blade |

The words on a **Condition's own row** of `data/conditions.xlsx` (0.49.0; rulings 561, 562, 564,
565 and 569). Mike, deleting the sheet's System column: "since we have [RESOLVE] grammar for
this now", and by question: "Also the partly coded" and "No, a marker only". Ten Conditions are
the system's alone: only its code puts them on and takes them off, and their rows carry no other
line.

| write | what the system's own code does |
|---|---|
| `[RESOLVE bound]` | put on and taken off with the Bind itself, while neither fighter Controls it |
| `[RESOLVE controlled]` | put on and taken off with the Bind itself, while the other fighter Controls it: the Zone they chose is Exposed, and attacks with the bound implement take -2 |
| `[RESOLVE controlling]` | put on and taken off with the Bind itself, while this fighter Controls it |
| `[RESOLVE critically hit]` | one status for each Zone, put on by a Critical Hit's damage with that Zone's own effect and taken off by a Recenter. One row describes all four |
| `[RESOLVE dead]` | put on when a Dying creature dies: it takes no Opportunity, gives no cover and no Support, and its other Conditions stop counting rounds |
| `[RESOLVE dying]` | put on by the Torso's or the Head's last Wound and counted by the system: a Dying creature takes no Opportunity and gives no cover and no Support |
| `[RESOLVE exposed]` | one status for each Zone, kept level with the Zone itself, which the attack and the damage read. One row describes all four |
| `[RESOLVE preparing]` | put on while a Maneuver of three or more actions is Prepared, and taken off when it is finished, abandoned or expires |
| `[RESOLVE spent]` | put on at 0 Vigor and taken off when Vigor returns: while it stands every Hit Wounds |
| `[RESOLVE wounded]` | put on while any Zone carries a Wound: the Wounds themselves are counted on the Zones |

Six more are **partly coded** (ruling 564): the row carries lines of its own, and the system's
code also gives the Condition an effect on whoever has it, or runs its value, that no line of
the row says. Their block sits beside the row's lines.

| write | what the system's own code does, beside the row's lines |
|---|---|
| `[RESOLVE blinded]` | whatever a Blinded creature looks at is at best Hidden to it, and it cannot tell who is near |
| `[RESOLVE concealed]` | who perceives the creature: the status on its token counts as Concealed to everyone, and each screen draws it so |
| `[RESOLVE hidden]` | who perceives the creature: the status on its token counts as Hidden to everyone; it is not drawn for those it is Hidden to, gives no cover, draws no Intercept, and an attack may reveal it |
| `[RESOLVE undetected]` | who perceives the creature: the status on its token counts as Undetected to everyone; it is drawn for nobody it is Undetected to and no guess at a square finds it |
| `[RESOLVE fatigued]` | raised by a failed Wind check, to a maximum of 3; lowered by ten minutes' rest and ended by a night's; a Fatigued creature is held to Travel on the road |
| `[RESOLVE unconscious]` | an Unconscious creature takes no Opportunity, perceives nothing, and gives no cover and no Support |

- **The block names the row's own Condition, and nothing else.** `[RESOLVE dying]` reads on the
  Dying row and on no other. Another Condition's word, a Maneuver's or a Reaction's word, and
  any word on a row the system runs nothing for (Frightened, Prone, Supine, Slowed: their rows
  say all they do) are refused, and each refusal ends by saying the one block that reads on
  that row, or that the row takes none. The row's name is read as the sheet writes it: the
  suffix of a table (`Bound [X]`, `Fatigued N`), an alias (`Blind`) and the casing never matter.
- **A marker only** (ruling 562). The block runs nothing and stops nothing: the system knows its
  Conditions by their own ids, whatever a cell says. It does not rename a Condition, and a row
  may not borrow another Condition's code with it.
- **Never required** (ruling 565). A row without its block is run exactly as before, and the
  build does not complain of a missing one. It prints one line of count, which is no finding:
  `conditions: 6 of 16 Conditions the system runs say so with a RESOLVE block (without one, and
  run just the same: ...)`.
- **The block is no line.** It is lifted out of the row's lines when the row is registered, so a
  row that carries only its block changes no number, and the lines beside a block act as they
  did. Two `RESOLVE` blocks on one row stop the build.
- **Exposed and Critically Hit** (ruling 569) each describe four statuses with one row and carry
  no lines: their cell holds the block, `N/A` or nothing, and anything else stops the build.
- **On screen.** The tooltip of such a Condition on a sheet's Effects tab, and the token's hover
  card, end with one line saying what the system's code does for it, whether or not the row
  carries the block.

Stored `{ kind: "resolve", what, name, family }`. As read: `run by the system's own code: Strike`,
`the Parry Reaction, run by the system's own code`, and for a Condition `Spent is the system's
own: put on at 0 Vigor ...` or `beside the row's lines, the system's own code: raised by a failed
Wind check ...`. No hook and no hook point: the block is read by the code that already ran
these rows.

**What the block does not do.** It names the code and writes none of it. A Reaction's cost, its
Defense and its bonus are the system's table for that word, not the Talent's Cost cell. And a word
adds nothing to a row that is not what the word says: `[RESOLVE strike]` on Aid's row would make
Aid's row the Strike row.

**What else is read on such a row.** On a row the system RUNS (`strike`, `recenter`, `pass`,
`gain control`, `reload`, `raise a shield` and the two visor words) nothing else in the cell is
read when the row is used: a `CHECK` block and `APPLY`, `REMOVE`, `GIVE`, `MARK`, `PERMIT` and
`SUBORDINATE` lines do nothing there, and the build says so. On a row the system PAYS FOR another
way (`cast`, `close`, `move`, `step`, `crawl`) the row is still used from the sheet for its card
and its check; it pays nothing, and a click applies none of its `APPLY` lines. The `VISIBLE`
blocks are read on every row.

**The six movement rows are used by the drag** (0.43.0; ruling 456). A drag in an encounter is
read as one of them, and that row's `APPLY` and `REMOVE` lines about the mover that wait on no
result land with it (`apply`, above). On `rush`, `leap` and `squeeze` the click selects and
nothing else in the cell is read by it: a `CHECK` block there is rolled by nothing.

**How a drag is read** (rulings 453 to 455). With nothing selected: refused while Supine, and
at Speed 0 with no Crawl to fall back on (0.49.1; ruling 572, Mike: "Speed 0 means no movement at
all"); a Crawl while Prone, or counting as Prone, or put down by the final Legs Wound, which
leaves a Crawl on the Speed the creature had (ruling 574); a Step within half Speed over no
Difficult terrain; else a Move. A Rush, a Leap and a Squeeze happen only when selected first, from the row
or from the Token HUD's three buttons, for the next drag in that Opportunity. A selected drag
that breaks its limits (bent, too long, too short for the run-up) is refused while "Cap moves" is
on, and the selection stays; with it off the drag is charged as selected and its card says what it
broke. Selecting is free and says nothing in chat: the drag pays.

**Not read, and no word yet:** what the system does for an Exploration Activity or an Endeavor
by its NAME (Defend's raised shield, Look Harmless's warnings, the line that announces the Scout's
Step, Train), left for now by Mike's word (ruling 407). What an Activity says of its Travel
Speed, its check and its Initiative has words of its own since 0.41.0 (`travel` and `initiative`,
below), and none of them is a `RESOLVE` word; Cover the Angle, which has a row in the system's table and no code that offers it (ruling
418); a Cast chooser on the Cast row.

### `travel`

An Exploration Activity's Travel Speed, said on the Activity's own row (0.41.0; ruling 429).
Through 0.40.1 a Movement Speed column of the sheet said it.

```
[TRAVEL SPEED full]      Travel
[TRAVEL SPEED double]    Hustle
[TRAVEL SPEED half]      Search, Avoid Notice, Scout, Defend, Look Harmless, Investigate
```

- **Where.** On an Exploration Activity's own row (a row whose Type cell says Activity), and
  nowhere else. On a Talent, a Constellation, a Condition's row and a custom effect the block is
  refused. On a Maneuver's or an Endeavor's row the build stops: nothing can tell those rows from
  an Activity's while the cell is read, so the build is where it is said.
- **One word:** `full`, `double` or `half`. A number is refused (`x2`, `1/2`).
- **One block to a row.** Two stop the build.
- **The block wins over the column** (ruling 437). A sheet that still has a Movement Speed column
  is read from it where a row has no block; where both speak and differ the build warns, and the
  block is the one read. A row with neither travels at full Speed.

Stored `{ kind: "travel", speed }`. As read: `travels at half Speed on this Activity`. No hook and
no hook point: the party's road reads the Activity's plan off the Item.

**In play.** The party's Travel Speed is the slowest member's Speed at the pace of their Activity,
as it was (the party sheet's On the road tab). The Activities table of the web app and of the
compendium document prints the block's word in its Speed column.

### `initiative`

The Constellation an Exploration Activity OFFERS for Initiative, said on the Activity's own row
(0.41.0; rulings 430 and 432 to 435). Mike, of `[EFFECT INIT: OPTION endure]` on Hustle: "I want
make sure when someone is using that exploration activity, it gives them an option to roll
initiative with Endure." Through 0.40.1 an Initiative column of the sheet named the Constellation,
and it was no option: a member who was Hustling always rolled Endure.

```
[INIT OPTION Endure]      Hustle
[INIT OPTION Stealth]     Avoid Notice
[INIT OPTION Guile]       Look Harmless
[INIT OPTION relevant]    Investigate: the Constellation the member picked for the Activity
```

- **An offer, never an order** (ruling 434). The member's usual Constellation (Awareness, unless
  the character's own default is another) is always the other choice. So a block names ONE
  Constellation by the name the trees print, most often a Skill or a Defense (any Constellation
  with a rank of its own reads), or `relevant`. A Maneuver, a Lore (write `relevant`), Origin and
  a group (name its parent) are refused, and so are two names joined by `or` or a comma.
- **Where.** As `TRAVEL SPEED`: an Exploration Activity's own row alone, one block to a row, and
  the block wins over an Initiative column.
- **`INIT` and `INIT:` are two things,** as `CHECK` and `CHECK:` are (ruling 433). `[INIT OPTION
  Endure]` is the offer; `[EFFECT INIT: 1 situation]` is a bonus to Initiative, as it has been
  since 0.16.0. Each written the other way is told the form that was meant.

Stored `{ kind: "initiative", relevant, constellation, name }`. As read: `offers Endure for
Initiative (the member's usual Constellation is the other choice)`. No hook and no hook point.

**In play** (ruling 430; Mike: "Ask at the roll").

- **The road tab** prints both on the member's row: "Initiative: Awareness or Endure".
- **Begin the encounter** writes the offer onto the member's Combatant and fixes nothing. Its card
  says the same.
- **Roll Initiative**, from the character sheet or the party's Skills grid, opens a short window
  first: one button for each Constellation, with the total its roll opens on, the higher first.
  Then the usual roll window. Closing the first rolls nothing. A Shift-click skips both and rolls
  the higher.
- **The tracker's own die and Roll All** open no window, so they take the higher total and record
  which it was. On a tie the Activity's is taken (ruling 435).
- **Every Activity's Initiative Constellation is an offer** since this release, the Activities
  already in the compendium among them (ruling 434): Avoid Notice offers Stealth where it always
  rolled it.
- **The offer is made by Begin the encounter.** A Combat started by hand offers nothing.
- **`relevant` with no pick made** offers nothing, until the member picks a Constellation for the
  Activity on the road tab.

**The Activity's gift: `[EFFECT INIT: ...]` on its row** (rulings 431, 438 and 439). An INIT line
on an Exploration Activity's own row is an ordinary bonus line with one reader: Begin the
encounter, for the party members who are on the scene.

```
[EFFECT INIT: 1 situation; FOR: allies]        Scout: every other member there gets +1 Situation
[EFFECT INIT: 1 situation; FOR: self+allies]   everyone there, the member included
[EFFECT INIT: 1 situation]                     the member alone
```

- **It reads its value, its type and its `FOR`, and nothing else.** A distance, `FOR: enemies` or
  `all`, a `LIMIT`, an `IF`, an `IFT` and an `UNTIL` on such a line stop the build, and so does
  the line written inside an `[AURA ...]` block (an Activity has no ring): it is read once, with
  no roll, no map and no round to ask a condition of.
- **One Activity counts once on a roll.** Two lines of one Activity that reach the same member
  give the stronger, as a Talent's lines do. Two members on Scout still give +1 each.
- **A copy of the Activity on a character's sheet adds nothing.** The line is never a bonus on
  its owner's own rolls.
- **A Scout row with no line still gives its +1 Situation, by its name** (ruling 439), so a world
  on the compendium as it was built before 0.41.0 loses nothing.
- **Any other line that only an owner's rolls read** (a `CHECK`, a `DEF`, an `IMMUNE`) is read on
  a character who owns the row. On an Activity no Talent grants nobody does, and the build warns.

**The check an Activity rolls on the road** is the `check` block, in a narrower form on an
Activity's row (ruling 436): `[CHECK Endure]` names one Constellation, and `[CHECK relevant]` the
member's own pick. There is no `vs` and no `or`: the GM applies the roll. The road tab's Roll
button rolls it, and a copy of the Activity used from a sheet rolls the same.

**Not read, and the table's:** Hustle's hours and its Fatigued; Look Harmless's results against
each enemy's Awareness; a Threshold on an Activity's check, or a choice of two Constellations for
it; a choice made ahead of time on the road tab; a gift that reaches enemies, reads a distance or
waits on a rank; and what the system still does for an Activity by its NAME (Defend's raised
shield, Look Harmless's warnings, the line that announces the Scout's Step), which waits for
`RESOLVE` words of its own. The GM's "keep the road roll" box at Begin the encounter is left as it
was (ruling 440): offered when the road roll used a Constellation the member may roll for
Initiative.

### `limit`

How often a Maneuver may be used, said on the Maneuver's own row (0.44.0; rulings 470 to 487).
Through 0.43.0 a row's Frequency ("Once per round") was printed and counted by nothing, and two
rows alone refused a second use (Move Together, Pay It Forward). Mike wrote `[LIMIT: round]` on
Pass and asked for a grammar "in line with our "don't refuse... just notify" philosophy".

```
[LIMIT <n> <window>]
[LIMIT <n> <window> per target]

[LIMIT 1 round]                    Kip Up, Tumbling Retreat, Command the Field, No Quarter
[LIMIT 1 encounter]                Battle Cry, Well-Read
[LIMIT 1 encounter per target]     Talk Them Down, Captivate
[LIMIT 1 round per target]         Anticipate, Bolster
[LIMIT 2 encounter]                twice an encounter
[LIMIT 1 opportunity]              once in each of your Opportunities
[LIMIT 1 day]                      once between one night's rest and the next
```

- **Where.** On a Maneuver's own row, and nowhere else. On a Talent, a Constellation, a
  Condition's row and a custom effect the block is refused. On an Activity's or an Endeavor's row
  the build stops: nothing can tell those rows from a Maneuver's while the cell is read, so the
  build is where it is said.
- **The number** is the uses in one window, 1 to 99. Left out, it is 1: `[LIMIT round]`. `once`
  or `one`, `twice` or `two`, and `thrice` or `three` read as 1, 2 and 3, and `per`, `a`, `an`,
  `each`, `every`, `in`, `time` and `times` may sit between the words, so `[LIMIT once per
  round]`, `[LIMIT 3 times per day]` and `[LIMIT every 1 round]` read. `[LIMIT 2 rounds]` is
  twice a round, never "every two rounds". One trailing period is tolerated, and so is a comma
  before `per target`. As read and the messages print the short form.
- **The window** is one word: `opportunity`, `round`, `encounter` or `day`.
- **`per target`**, last, counts each creature targeted apart. `(per target)` in parentheses reads
  too, as the sheets' Frequency cells write it.
- **One block to a row.** Two stop the build. The block is the limit alone: nothing follows it
  after a semicolon (`[LIMIT 1 round; IF: ...]` is refused; a condition on a row's limit is not
  read yet).
- **`LIMIT:` with a colon is something else**: a component, after an effect and a semicolon, that
  limits that ONE line (`[EFFECT IMMUNE: prone; LIMIT: encounter]`; section 3). It is unchanged,
  and its round is the tracker's. `[LIMIT: round]`, `[EFFECT LIMIT: round]` and `limit: round`
  on a Maneuver's row are each told to write `[LIMIT 1 round]`: the block in the words typed,
  when they read. When they do not (`[LIMIT: 1 combat]`), the block is shown as an example and
  the message says what is wrong with what was typed, so nothing is told to write a limit it
  did not type. And after an effect, `; LIMIT 1 round` with no colon is told that the component
  reads `round` or `encounter` alone, and that a number belongs in the block.

Stored `{ kind: "limit", n, per, target }`. As read: `may be used once a round`. No hook and no
hook point: the use counts itself, and the Maneuvers tab and the build read the rule off the Item.

**Nothing is ever refused** (Mike's rule; ruling 471). In play:

- **A used-up row leaves the Maneuvers tab.** Under Show every Maneuver it is dimmed and says
  "Used: once a round". A Favorite and a selected movement row stay listed, dimmed.
- **Used anyway, it goes ahead.** Whoever used it gets a notice, and one small "Past its limit"
  card goes to the table (to the GM alone for an adversary).
- **A use is counted when it becomes final** (ruling 476): when its cost is paid, or, for a
  Prepared Maneuver, when it is finished. A closed dialog and an abandoned Prepared Maneuver count
  nothing. A free Maneuver counts, and so does one used with "Track the six-action round" off. A
  counted use is never given back (483).
- **When it is free again** (ruling 472):

  | window | free again |
  |---|---|
  | `opportunity` | when your next Opportunity begins |
  | `round` | a round after the use: when the Opportunity it was used in comes round in a later round, as every duration in rounds is counted (section 3, Window) |
  | `encounter` | when this Combat ends |
  | `day` | after a night's rest |

  A use made in someone else's Opportunity (a Reaction) is free again when THAT Opportunity comes
  round (478).
- **Outside an encounter only `day` is counted** (479). "In an encounter" is a started Combat the
  creature is a fighter in, whichever Combat a client has on screen.
- **`per target`** counts the one creature targeted at the use. Such a row never leaves the tab,
  since the tab cannot tell whom you will name; the card is said when the creature targeted has
  had its share, and a use with nobody targeted is counted for nobody and not said (480).
- **A use is counted under the limit that stood when it was made** (482), so a Talent gained or
  switched Off later does not judge it again.
- **The count is the Maneuver's, by its name**: a Basic row and a character's own copy of it share
  one count.
- **What is counted in this version** (477): every Maneuver used from its own row (plain, rolled,
  a Reaction, Prepared, one with a `MARK`, `PERMIT` or `SUBORDINATE` line, one performed as part
  of another, an adversary's); Pass, from its row, the sheet's button and the tracker's; and a row
  paid from a card's button (Quick Tongue). **Not yet**: the other Maneuvers the system runs
  itself (Strike, Cast, Recenter, Gain Control, Reload, Raise a Shield, the visor, and the six
  made by dragging a token), and a row paid by its own attack. The build warns when a row the
  system runs carries the block, and the Item window says so.
- **An adversary** has no night's rest, so a `day` limit on its row is not counted (485). An
  unlinked adversary used from its sidebar sheet is counted on its token in the fight when the
  system can tell which that is, and not at all when it cannot (486).

**The older way still reads** (ruling 481). `LIMIT:` on a row's own `PERMIT` or `SUBORDINATE`
line was the Maneuver's Frequency before the block existed, and is read as the row's limit: once
a round or once an encounter. A block on the same row stands over it, and the build says to take
the line's off. Neither kind refuses a second use any more (474; see `permit` and `subordinate`).
A limit read from such a line stands even while that line is switched Off on the Effects tab.

**A Talent may change the window** (ruling 487): `[EFFECT ALTER: Pay It Forward.limit; VALUE:
round]` changes the row's window to `round` or `encounter`, and never the number, nor whether
each target is counted apart. A row with no limit stays unlimited.

**Two rounds on one row.** A row that carries a `[LIMIT ...]` block and an effect line with its
own `; LIMIT: round` counts two different rounds: the block's from the use, the line's by the
tracker. The Item window says so.

**Not read, and the table's:** a limit over more than one round ("once every two rounds"), in
minutes or sessions, or shared by several rows; a limit on a Talent's own row (a Reaction Talent,
a Talent with a cost); a use given back; `ALTER` changing the number, or the window to
`opportunity` or `day`; and a way to reset a count by hand (a wrong count only dims a row and
posts a card).

### `grant`
Talent Points at creation: `[POINT ...]` by scope, `[<Constellation> trained]` directed at one Root.

### `aura`
The ring on the map, `[AURA ...]`. A drawing: what happens inside it is the Talent's other lines.

### `trait`
`[TRAIT X]`.

### `size`
`[SIZE X]`.

### `speed`
`[SPEED N]` or `[SPEED +N]`.

### `reach`
`[REACH N]` or `[REACH +N]` (0.30.0; ruling 301). Mike: "for Automation, I want to have a
`[REACH N]` Automation Grammar, where N is the natural reach for the ancestry."

```
[TRAIT Human][SIZE Medium][REACH 2][SPEED 6][VIGOR 8]     the Human's Root
[REACH 1]                                                  a short-armed Ancestry, whatever its Size
[REACH +1]                                                 a Talent that lengthens the reach
```

- **`[REACH N]` sets Natural Reach**, in feet: the distance a creature reaches with nothing in
  hand, to which a weapon's own Reach is added for Total Reach. It belongs on the Ancestry's Root.
  `[REACH 0]` is allowed (a Tiny creature's). `ft` may be written.
- **`[REACH +N]` and `[REACH -N]` adjust it**, on any Talent. An adjustment of 0 is refused.
- **With no block, Natural Reach comes from Size**, as it always did: Tiny 0, Small 1, Medium 2,
  Large 4, Huge 8, Gargantuan 12. A block stands over that, so an Ancestry's reach no longer has
  to follow its Size.
- **A character reads it off the Talents it owns**, live: the Root's `[REACH N]` (the highest,
  should two Talents set one) plus every adjustment, never below 0. So an existing character
  follows the block as soon as its copy of the Root carries it (Sync content refreshes the copy);
  nothing is stored at creation. Everything that uses Natural Reach follows: Total Reach, the reach
  ring, "in reach" in a `[VISIBLE ...]` block, Support, Intercept.
- **For the cards.** The build carries a Root's `[REACH N]` to the Ancestry's record, and the
  Ancestry's card in Character Creation, its Item sheet, the web app and the compendium document
  print it. An Ancestry with no block prints nothing, since its reach is its Size's.
- **A set stands over Size.** `[REACH 2]` on a Medium Ancestry's Root is still 2 when that
  character's Size is changed by hand to Large. Write the block where an Ancestry's reach is not
  its Size's, or accept that the block, not the Size, is the word.
- An adversary's reach is its Size's: rules do not reach adversaries.

### `vigor`
`[VIGOR N]` or `[VIGOR opening N]`.

### `sense`
`[SENSES X]`. Two senses are read since 0.48.0 (ruling 546), by their first words, on a
character's Talents and in an adversary's Senses field (a list is parted at a comma, a
semicolon, a slash, `&` and the word `and`, so "low-light vision and darkvision" is both):
`low-light vision` (dim light does not
make a creature Concealed to you) and `darkvision` (neither dim light nor darkness does
anything to what you see). A darkness source on the map is magical darkness, and leaves a
creature in it Hidden to both. Any other sense is listed on the sheet and read by nothing.

### `language`
`[LANGUAGE X, Y]`.

### `maneuver`
`[MANEUVER X]`.

### `talent`
`[TALENT X]`.

### `choice`
`[CHOICE X]`.

## 5. The book, written in the grammar

### The Human

The Human tab of `data/talents_ancestries.xlsx` as it stands since 2026-12-05: thirty-eight
Talents. Nine carry lines of their own:

```
Humanity              [TRAIT Human][SIZE Medium][SPEED 6][VIGOR 8][REACH 2]
                      [EFFECT CHECK: 1 condition, aid]
Cooperative Instinct  [EFFECT USE: Presence, Origin, aid]
Patient Assistance    [EFFECT ALTER: Aid.beneficial-duration; VALUE: recipient opportunity 2]
Sure Assistance       [EFFECT ALTER: Aid.critical-failure; VALUE: nothing]
Coordinated Footwork  [EFFECT ALTER: Move Together.movement; VALUE: step]
Reciprocal Effort     [EFFECT ALTER: Pay It Forward.limit; VALUE: round]
Versatile Human       [POINT Opening]
Quick Study           [POINT Skill]
Jack of All Trades    [EFFECT SKILL: 1 condition; IF: RANK(roll = untrained)]
```

Nineteen grant a Maneuver. Eighteen do it with a Talent of the Maneuver's own name:

```
Move Together         [MANEUVER Move Together]            Effect: ... @Maneuver[Move Together]
Torchbearer Human     [MANEUVER Rallying Word]
```

and so, each for its own name, do Pay It Forward, Common Purpose, Timely Aid, Shared
Demonstration, Cover Their Opening, United Effort, Reform the Line, Back on Track, One for All,
Steady the Line, Lead the Charge, Rally the Company, Unbroken Courage, We Stand Together, Try
Another Way, Resourceful Adjustment and Impossible Improvisation. Torchbearer Human is a
Bloodline's Root and grants Rallying Word with the block alone: an `@Maneuver[...]` marker in a
Bloodline Root's Effect is printed as typed on the Bloodline's card, so its Effect carries none.

Ten carry `N/A`, because no word says their Effect yet: Carry the Plan, Lead by Example,
Heartening Words, Far Reaching Voice, Shared Resolve, Working Knowledge, Fast Learner, Borrowed
Technique, Seasoned Generalist and Practical Repertoire.

Three of the lines in words. Humanity's bonus to Aid carries no rank condition. Quick Study's
point is handed out by the creation wizard; taken later, it is spent by hand. Jack of All Trades reaches every Skill check rolled at Untrained,
an Initiative rolled with an untrained Skill among them, which its Effect leaves out.

### The Human's Maneuvers (the Ancestry Actions tab of `data/actions_origin.xlsx`)

```
Move Together             ❶    [VISIBLE ally adjacent]
                               [EFFECT PERMIT: move; FOR: allies 0; LIMIT: round]
Pay It Forward            ⓿    [EFFECT SUBORDINATE: Aid; IF: EFFECT(Aid, used); LIMIT: encounter]
Common Purpose            ❷    [VISIBLE ally within 15]
                               [EFFECT SUBORDINATE: Aid]
Timely Aid                ❶↺   [VISIBLE ally within 15]
                               [EFFECT SUBORDINATE: Aid]
                               [LIMIT 1 round]
Shared Demonstration      ❷    [VISIBLE ally in sight]
                               [EFFECT SUBORDINATE: Aid]
Cover Their Opening       ❶↺   [VISIBLE melee weapon or shield]
                               [VISIBLE ally adjacent with exposed]
                               [LIMIT 1 round]
United Effort             ❷    [VISIBLE ally within 15]
                               [EFFECT SUBORDINATE: Aid]
Reform the Line           ❷    N/A
Back on Track             ❶↺   [VISIBLE ally within 15]
                               [LIMIT 1 encounter]
One for All               ❷    [VISIBLE encounter]
                               [VISIBLE ally within 30]
                               [LIMIT 1 day]
Rallying Word             ❶    [VISIBLE ally within 30]
Steady the Line           ❶↺   [VISIBLE ally within 30]
                               [LIMIT 1 round]
Lead the Charge           ❷    [EFFECT SUBORDINATE: Rallying Word]
Rally the Company         ❷    [VISIBLE ally within 30]
                               [EFFECT SUBORDINATE: Rallying Word]
Unbroken Courage          ❶    [VISIBLE ally within 30]
                               [LIMIT 1 encounter]
We Stand Together         ❷    [VISIBLE encounter]
                               [EFFECT REMOVE: frightened]
                               [LIMIT 1 day]
Try Another Way           ❶↺   [EFFECT REROLL: checks; IF: RESULT(failure)]
                               [EFFECT REROLL: checks; IF: RESULT(critical failure)]
                               [LIMIT 1 encounter]
Resourceful Adjustment    ⓿    [LIMIT 1 encounter]
Impossible Improvisation  ⓿    [LIMIT 1 day]
```

Every row is typed `Talent Maneuver`, names its granting Talent under Prerequisites, and is
granted by that Talent's `[MANEUVER ...]` block. A Reaction's Cost cell is `❶↺`: a plain `1`
beside the Reaction trait is charged and gated as an ordinary Maneuver.

What the lines do, and what they leave to the table:

- **The rows that perform Aid** (`SUBORDINATE: Aid`) open Aid's own roll at the row's cost, so
  Aid's five `GIVE` lines give the result. By hand: the second and third allies of Common
  Purpose and United Effort, that Timely Aid comes before the ally's roll, and the Maneuver
  Shared Demonstration shows, which charges its own action when it is used.
- **Cover Their Opening carries no `IMMUNE: expose` line.** That line would put a button on the
  attack card that closes the Zone with no check, and this Maneuver asks for an Aid check first.
  The row is listed while an adjacent ally has an Exposed Zone; the check and the Zone are by hand.
- **The Torchbearer's rows are listed out to 30 feet**, the reach Far Reaching Voice gives them,
  since no line can say "30 feet with that Talent, 15 without". Rallying Word's Steady and
  Bolster, the Frightened that Steady the Line lowers and Unbroken Courage ends, and what each
  ally chooses in Rally the Company are by hand. Lead the Charge performs Rallying Word; its Move
  is dragged, and the drag charges its own action.
- **Try Another Way** puts a reroll button on every failed check card of its owner. "Not an
  Attack" and "at your own Opportunity" are the table's.
- **We Stand Together** takes Frightened off its user. The allies, the Temporary Vigor and the
  Stand are by hand.
- **Reform the Line, Back on Track, One for All, Resourceful Adjustment and Impossible
  Improvisation** are listed, limited and paid for; what they do is by hand.

`human-fields-report.md` in the project root lists each row with the word it would need.

### The two Cultures

```
Serrovanian         [LANGUAGE Common, Serrovine]
                    [EFFECT CHECK: 1 condition, diplomacy; IF: CLAIM(toward someone who shares your Culture)]
Oathbound           [MANEUVER Oathbound]                 Effect: @Maneuver[Oathbound]
Contract Literate   [EFFECT SKILL: 2 condition; IF: CLAIM(noticing hidden clauses, traps or altered terms in an agreement)]
Iron Etiquette      [EFFECT DEF: 1 condition; IFT: CHECK(intimidation)]
                    [EFFECT DEF: 1 condition; IF: CLAIM(against a social manipulation other than Intimidation)]
Reacher             [LANGUAGE Common, Reachspeak]
                    [EFFECT CHECK: 1 condition, diplomacy; IF: CLAIM(toward someone who shares your Culture)]
Quick Tongue        [MANEUVER Quick Tongue]              Effect: @Maneuver[Quick Tongue]
Riverfoot           [EFFECT IGNORE: terrain, mud, decking, loose stone, shallow water]
                    [EFFECT SPEED: 1 situation; LIMIT: encounter]
Broker's Eye        [EFFECT CHECK: 2 condition, diplomacy; IF: CLAIM(when trading)]
                    [EFFECT CHECK: 2 condition, guile; IF: CLAIM(when trading)]
```

### The Backgrounds

```
Acrobat             [Acrobatics trained][Athletics trained][Lore trained]
Soldier             [Athletics trained][Intimidation trained][Lore trained]
Criminal            [Guile trained][Stealth trained][Lore trained]
```

### The Callings (`data/talents_callings.xlsx`)

The ten tabs as they stand since 2026-12-06: fifty-five Talents. Every Root carries its Trained
Skill and its Opening Vigor (`[Athletics trained]`, `[VIGOR opening 12]`), which are left out
below. Six Talents carry lines of their own:

```
Berserker Calling     [EFFECT DEF: -1 condition, evade; IF: EFFECT(Raging)]
Bravo Calling         [EFFECT DEF: 1 situation, evade; IF: EFFECT(Panache)]
                      [EFFECT DEF: 2 situation, evade; IF: EFFECT(Panache); IF: RANK(Bravo >= master)]
                      [EFFECT SPEED: 1 situation; IF: EFFECT(Panache)]
                      [EFFECT SPEED: 2 situation; IF: EFFECT(Panache); IF: RANK(Bravo >= expert)]
                      [EFFECT SPEED: 3 situation; IF: EFFECT(Panache); IF: RANK(Bravo >= legendary)]
Extravagant Parry     [EFFECT DEF: 2 situation, guard; IF: EFFECT(Extravagant Parry)]
Hunter's Aim          [EFFECT ATK: 2 situation; IF: CLAIM(when you make a Focused Strike at your prey); LIMIT: round]
Guarded Conduit       [EFFECT DEF: 1 situation, guard; IF: EFFECT(preparing); IFT: BLOW]
Weaponmaster Calling  [CHOICE Weapon Group]
                      [TALENT Weapon Familiarity]
                      [EFFECT ATK: 2 condition; IF: CLAIM(with a weapon of one of your chosen Weapon Groups)]
```

Twenty-one grant Maneuvers, twenty-five rows in all, each with a `[MANEUVER ...]` block and an
`@Maneuver[...]` marker in its Effect:

```
Opportunist           [MANEUVER Opportunist]              Effect: ... @Maneuver[Opportunist]
Berserker Calling     [MANEUVER Rage]
                      [MANEUVER End Rage]
Death Echo            [MANEUVER Death Echo]
                      [MANEUVER Release the Echo]
Call Manifestation    [MANEUVER Call Manifestation]
                      [MANEUVER Command]
                      [MANEUVER Dismiss Manifestation]
Bravo Calling         [MANEUVER Panache]
Hunter Calling        [MANEUVER Mark Prey]
```

and so, each for a row of its own name, do Sudden Charge, Blood in the Water, Moment of Clarity,
Scar Ward, Finisher, Opportune Parry, Extravagant Parry, No Escape, Read the Veil, Borrowed
Resolve, Harvest the Fallen, Spellbound Edge, Spellstrike, Interposing Form and Hold Fast. A
Talent the book prints as an action is a plain Talent here (no cost glyph in its name) and a row
of `data/actions_calling.xlsx`.

Twenty-eight carry `N/A`, because no word says their Effect yet (damage, Vigor and Protection
have no word): Surprise Attacker, Twist the Blade, Bleeding Wound, Unbalancing Blow, Thick Hide,
Deaf to Pain, Crimson Focus, Sanguine Reach, Deeper Offering, Nimble Recovery, Bravo's Entrance,
Elegant Buckler, Running Mark, Read the Quarry, Hobbling Strike, Grave Pressure, Flicker Step,
Attuned Edge, Selective Pattern, Far Reaching, Hidden Pattern, Lingering Form, Long Leash,
Fighting Together, Hardened Manifestation, Hold the Line, Punishing Blow and Second Nature.

The lines in words:

- **One Talent's lines count once on a roll, the stronger.** So the Bravo's lines need no upper
  bound: at Master both Evade lines hold and the +2 counts.
- **`SPEED` on a Talent is feet on a Move**, so Panache's Speed bonus lengthens a Move and not a
  Step, a Rush or a Leap.
- **Hunter's Aim and the Weaponmaster's bonus are claims**: a checkbox in the Strike's roll
  window, since no word says "a Focused Strike", "your prey" on another row's mark, or "a weapon
  of this Group". Hunter's Aim is once a round by its `LIMIT`.
- **Guarded Conduit** reads the Preparing Condition, so it holds while anything is Prepared, and
  only against a Blow.

### The Callings' Maneuvers (`data/actions_calling.xlsx`)

```
Opportunist             ❶↺   [VISIBLE foe in reach]
                             [EFFECT SUBORDINATE: Quick Strike]
                             [LIMIT 1 round]
Rage                    ❶    [VISIBLE not effect Raging]
                             [EFFECT APPLY: Raging; UNTIL: 10 rounds]
                             [EFFECT APPLY: heedless; UNTIL: 10 rounds]
End Rage                ⓿    [VISIBLE effect Raging]
                             [EFFECT REMOVE: Raging]
                             [EFFECT REMOVE: heedless]
Sudden Charge           ❷    [EFFECT SUBORDINATE: Move]
                             [EFFECT SUBORDINATE: Move]
                             [EFFECT SUBORDINATE: Quick Strike]
Blood in the Water      ⓿↺   [VISIBLE effect Raging]
                             [EFFECT APPLY: Raging; UNTIL: 10 rounds]
                             [EFFECT APPLY: heedless; UNTIL: 10 rounds]
Moment of Clarity       ⓿    [VISIBLE heedless]
                             [EFFECT REMOVE: heedless]
                             [LIMIT 1 encounter]
Scar Ward               ❶↺   [LIMIT 1 round]
Panache                 ⓿↺   [VISIBLE not effect Panache]
                             [EFFECT APPLY: Panache; UNTIL: encounter]
Finisher                ❶    [VISIBLE effect Panache]
                             [EFFECT REMOVE: Panache]
                             [EFFECT SUBORDINATE: Quick Strike]
Opportune Parry         ⓿↺   [VISIBLE effect Panache]
Extravagant Parry       ❶    [VISIBLE free hand or weapon parry]
                             [EFFECT APPLY: Extravagant Parry; UNTIL: giver opportunity]
Mark Prey               ❶    [VISIBLE foe in sight]
                             [EFFECT MARK: enemies]
No Escape               ❶↺   [VISIBLE foe in sight]
                             [EFFECT SUBORDINATE: Move]
Death Echo              ⓿↺   [VISIBLE not effect Death Echo]
                             [EFFECT APPLY: Death Echo; UNTIL: encounter]
                             [LIMIT 1 round]
Release the Echo        ⓿    [VISIBLE effect Death Echo]
                             [EFFECT REMOVE: Death Echo]
Read the Veil           ❶    [VISIBLE creature within 6]
Borrowed Resolve        ❶↺   [VISIBLE effect Death Echo]
                             [VISIBLE ally within 6]
                             [EFFECT REMOVE: Death Echo]
                             [LIMIT 1 round]
Harvest the Fallen      ❶    [VISIBLE not effect Death Echo]
                             [EFFECT APPLY: Death Echo; UNTIL: encounter]
                             [LIMIT 1 encounter]
Spellbound Edge         ❶    [EFFECT APPLY: Spellbound Edge; UNTIL: giver opportunity end]
Spellstrike             ❹    [VISIBLE foe in reach]
                             [EFFECT SUBORDINATE: Focused Strike]
Call Manifestation      ❷    [VISIBLE not effect Manifestation]
                             [EFFECT APPLY: Manifestation; UNTIL: encounter]
Command                 ❶    [VISIBLE effect Manifestation]
Dismiss Manifestation   ⓿    [VISIBLE effect Manifestation]
                             [EFFECT REMOVE: Manifestation]
Interposing Form        ❶↺   [VISIBLE effect Manifestation]
                             [EFFECT REMOVE: Manifestation]
                             [LIMIT 1 round]
Hold Fast               ⓿↺   [EFFECT IMMUNE: expose]
```

Nine tabs, one for each Calling that has rows (the Spellshaper has none). Every row is typed
`Talent Maneuver`, names its Calling under Constellation and its granting Talent under
Prerequisites, and is granted by that Talent's `[MANEUVER ...]` block.

What the lines do, and what they leave to the table:

- **A thing a character holds is a named Effect**: Raging, Panache, a Death Echo, a
  Manifestation, Spellbound Edge, Extravagant Parry. One row puts it on with its window, the
  bonus lines on the Talent read it (`IF: EFFECT(Panache)`), `[VISIBLE effect ...]` lists the
  rows that need it, and the rows that spend it take it off. A line with a window puts nothing
  on outside an encounter, so these are tracked in a fight alone.
- **Rage** also puts Heedless on for the same ten rounds; End Rage and Moment of Clarity take it
  off, whoever put it on. Blood in the Water starts the ten rounds again for both, so it puts
  Heedless back on a Berserker who had used Moment of Clarity. The Temporary Vigor, the damage
  and the Fatigued when the Rage ends are by hand.
- **Panache is gained three ways.** Feint's and Demoralize's rows (`data/actions_skill.xlsx`)
  each carry `[EFFECT APPLY: Panache; UNTIL: encounter; IF: RESULT(success); IF: RANK(Bravo >=
  trained)]` and the same line for a Critical Success, so a Bravo's own Feint or Demoralize puts
  it on. After a critical Strike, and after a miss against Extravagant Parry, the Panache row is
  clicked.
- **The rows with parts** (section 4, `subordinate`) are Opportunist, Sudden Charge, Finisher, No
  Escape and Spellstrike: the row's cost is the only one paid, and Spellstrike is Prepared. What
  the part is like stays in the Effect's prose: Off-Guard to Opportunist's Strike, Finisher's
  dice, No Escape's "toward it" and "does not provoke", Spellstrike's spell die.
- **Mark Prey** names the targeted creature. Nothing reads that mark yet: the Hunter's precision
  damage is by hand. It carries Concentrate, so it costs ❷ while Heedless (0.53.0; ruling 608).
- **Hold Fast** puts a button where its owner would be Exposed; the Vigor is by hand.
- **Every Reaction row is clicked by its owner when its Trigger happens.** The `[VISIBLE ...]`
  blocks only say when the row is listed.
- **Scar Ward, Opportune Parry, Read the Veil, Command and Release the Echo** are listed, limited
  and paid for; what they do is by hand.

`calling-fields-report.md` in the project root lists each cell old and new, with the word each
by-hand Effect would need.

### The martial Talents (`data/talents_martial.xlsx`)

Melee and Ranged, written and enabled on 2026-12-06 (0.53.0).

```
Melee Training (Root)   [RESOLVE intercept]
Weapon Familiarity      [CHOICE Weapon Group or Technical Weapon]
Quick Draw              [MANEUVER Quick Draw]
Turn the Weapon         N/A
Sure Grip               [EFFECT DEF: 2 situation, guard; IF: CLAIM(against a Disarm of a weapon you are Familiar with)]
Read the Steel          [MANEUVER Read the Steel]
Reactive Strike         [MANEUVER Reactive Strike]
Feeling                 N/A
Winding                 N/A
Master Cut              [EFFECT ATK: 2 situation; IF: CLAIM(on a Riposte)]

Ranged Training (Root)  N/A
Aim                     [MANEUVER Aim]
                        [EFFECT ATK: 1 situation; IF: EFFECT(Aiming); IF: CLAIM(on your next ranged Strike at the creature you Aimed at)]
Loose and Move          [MANEUVER Loose and Move]
Steady Release          N/A
```

- **Sure Grip, Master Cut and Aim are claims**: a checkbox in the roll window, or the pin on the
  Talent's row. Aim's box is offered only while the Effect Aiming is on.
- **By hand**: Turn the Weapon's damage type and smaller die; Sure Grip keeping the weapon in
  hand; Feeling (on a Critical Failure to Gain Control, press Make neutral); Winding (form the
  Bind again after your Strike ends it); Steady Release (the GM lowers the cover in the Combat
  window); Aim's choice of Zone on a Hit.

`martial-fields-report.md` in the project root lists each cell old and new, with the word each
by-hand Effect would need.

### The martial Talents' Maneuvers (`data/actions_martial.xlsx`)

```
Quick Draw        ⓿↺   [EFFECT SUBORDINATE: Interact]
                       [EFFECT SUBORDINATE: Interact]
Read the Steel    ❶    [VISIBLE creature in sight]
                       [EFFECT MARK: all]
Reactive Strike   ❶↺   [VISIBLE melee weapon]
                       [VISIBLE foe in reach]
                       [EFFECT SUBORDINATE: Quick Strike]
Aim               ❶    [VISIBLE ranged weapon]
                       [VISIBLE foe in sight]
                       [EFFECT APPLY: Aiming; UNTIL: giver opportunity end]
Loose and Move    ⓿    [VISIBLE ranged weapon]
                       [EFFECT SUBORDINATE: Step]
                       [LIMIT 1 round]
```

Two tabs, `Melee Actions` and `Ranged Actions`. Every row is typed `Talent Maneuver` and is
granted by its Talent's `[MANEUVER ...]` block.

- **Quick Draw** is clicked, and the next two draws or stows on the Equipment tab are free.
- **Read the Steel** names the targeted creature; what it tells and the 1 Protection ignored are
  by hand.
- **Reactive Strike** is clicked when its Trigger happens. Its Strike is an ordinary Quick Strike,
  free, so the defender may answer with a Reaction where a true Intercept allows a basic Defense
  only. The disrupted Maneuver is by hand.
- **Aim** carries Concentrate, so it costs ❷ while Heedless. Its Effect lasts through the end of
  your next Opportunity.
- **Loose and Move**'s Step is your next drag, free. Nothing checks that a ranged Strike came
  first.

### The Cultures' Maneuvers (the Culture Actions tab of `data/actions_origin.xlsx`)

```
Oathbound        ❶    [EFFECT MARK: enemies]
                      [EFFECT ATK: 1 condition; IFT: MARKED]
                      [EFFECT DEF: 1 condition; IFT: MARKED]
Quick Tongue     ❶↺   [EFFECT REROLL: diplomacy; IF: RESULT(critical failure)]
Rescue Haul      ❷    [VISIBLE free hand]
                      [VISIBLE creature adjacent]
                      [CHECK Athletics vs 15]
                      [EFFECT APPLY: prone; IF: RESULT(critical failure)]
```

Oathbound and Quick Tongue are typed `Talent Maneuver` and granted by the Talents of their
names. Rescue Haul names a Talent of its own under Prerequisites, and no Talent on the Cairnward
tab grants it yet, so it is a basic Maneuver until one does. Its 15 is what the roll window
opens on ("typically 15": the roll may change it); the movement of its Success and Critical
Success is dragged by hand, and that drag is charged as a Step or a Move of its own. (An
`IMMUNE: expose` line with `FOR: allies 0` on a `❶↺` row is the
form for a Reaction that keeps an adjacent ally from becoming Exposed with no check, as the
Human's first Steady the Line was written; no row carries it today.)

### Aid, and two Talents that change it (0.22.0)

```
Aid  ❶                [CHECK relevant vs 15]
                      [EFFECT GIVE: 2 situation, chosen; IF: RESULT(critical success); IF: RANK(roll <= expert)]
                      [EFFECT GIVE: 3 situation, chosen; IF: RESULT(critical success); IF: RANK(roll = master)]
                      [EFFECT GIVE: 4 situation, chosen; IF: RESULT(critical success); IF: RANK(roll = legendary)]
                      [EFFECT GIVE: 1 situation, chosen; IF: RESULT(success)]
                      [EFFECT GIVE: -1 situation, chosen; IF: RESULT(critical failure)]
Patient Assistance    [EFFECT ALTER: Aid.beneficial-duration; VALUE: recipient opportunity 2]
Sure Assistance       [EFFECT ALTER: Aid.critical-failure; VALUE: nothing]
```

The six lines are Aid's row on the General Maneuvers tab of `data/actions_basic.xlsx`; the two
Talents are the Human's. All three cells are in the sheets as printed. What the system does not
read of Aid, and the table does: whether the help makes sense. Its Threshold ("typically 15")
is what the roll window opens on. (Its ❶ is paid when the roll is made since 0.23.0.)

### Move Together, and the Talent that changes it (0.24.0)

```
Move Together  ❶      [EFFECT PERMIT: move; FOR: allies 0; LIMIT: round]
Coordinated Footwork  [EFFECT ALTER: Move Together.movement; VALUE: step]
```

The first line is on Move Together's row on the Ancestry Actions tab of `data/actions_origin.xlsx`,
beside its `[VISIBLE ally adjacent]`; the second is the Human Talent's cell. Both are in the
sheets as printed. What the system does not read of Move
Together, and the table does: that both routes are declared before either moves, that you move
first, that the ally can perceive your cue, and that the ally is willing.

### Pay It Forward, and the Talent that changes it (0.25.0)

```
Pay It Forward  ⓿     [EFFECT SUBORDINATE: Aid; IF: EFFECT(Aid, used); LIMIT: encounter]
Reciprocal Effort     [EFFECT ALTER: Pay It Forward.limit; VALUE: round]
```

The first line is Pay It Forward's row on the Ancestry Actions tab of `data/actions_origin.xlsx`;
the second is the Human Talent's cell. Both are in the sheets as printed. Pay It Forward needs
Aid's own five `GIVE` lines above to be on Aid's row, as they are, since without them no Aid
gives a result to use up. What the system does not read of Pay It
Forward, and the table does: that the ally is willing, and that Aid's own requirements are met.

What the system does not read, and the table does: whom Oathbound may name ("a creature that has
either formally challenged you, or that has broken a bargain or a truce with you"; the mark takes
the targeted enemy); Quick Tongue's Requirements (a settlement, and not used there within a
month); Broker's Eye's "always know an item's fair price"; and which agreement, trade or social
manipulation is in front of the player, which is what `CLAIM` asks them. Iron Etiquette's two
lines are one Talent, so an Intimidation match and a ticked claim together are +1, not +2 (PHB
v4.21's stacking collapses one source).

### What each Maneuver needs, and which the system runs (0.40.0)

A `[VISIBLE ...]` block goes on every row whose Requirements, Target or Effect names something the
system can check, and a `[RESOLVE ...]` block on every row the system's own code runs. Each goes
in the row's Automation cell, in place of an `N/A` or an empty cell, on a line of its own beside
the row's other blocks. Until a row has a `VISIBLE` block the Maneuvers tab always lists it, and
until it has its `RESOLVE` block it is run by its name.

The rows the system runs. The `VISIBLE` blocks are the ones in Mike's actions workbooks, with
three cells reworded into words that read (Gain Control, Reload, Raise a Shield). Recenter's
block reads since 0.40.1, which gave the grammar a word for an Exposed Zone and one for a
Critical Hit effect (through 0.40.0 the row carried no `VISIBLE` block and was always listed):

```
  Strike ❶ to ❸        [VISIBLE foe in reach or ranged weapon loaded or weapon thrown]
                       [VISIBLE foe in sight]
                       [VISIBLE not restrained]
                       [VISIBLE not unconscious]
                       [RESOLVE strike]

  Cast ❷ to ❹          [VISIBLE not restrained]
                       [VISIBLE not unconscious]
                       [VISIBLE spell]
                       [RESOLVE cast]

  Close ❶              [VISIBLE bind, controlling]
                       [RESOLVE close]

  Gain Control ❶       [VISIBLE bind]
                       [VISIBLE not controlling]
                       [RESOLVE gain control]
                       (or the whole of it written in the cell, with no RESOLVE block:
                       "Setting the Bind (0.46.0)", below)

  Reload               [VISIBLE weapon unloaded]
                       [RESOLVE reload]

  Raise a Shield ❶     [VISIBLE shield]
                       [VISIBLE not shield raised]
                       [RESOLVE raise a shield]

  Recenter ❶           [VISIBLE bind or exposed or critically hit]
                       [RESOLVE recenter]

  Pass ⓿               [RESOLVE pass]

  Move ❶               [VISIBLE not grabbed]
                       [VISIBLE not prone]
                       [VISIBLE not supine]
                       [RESOLVE move]

  Step ❶               the same three blocks, then [RESOLVE step]

  Rush ❷               the same three blocks, then [RESOLVE rush]
                       [EFFECT APPLY: off-guard; UNTIL: giver opportunity]

  Crawl ❶              [VISIBLE prone]
                       [RESOLVE crawl]

  Squeeze ❶            [VISIBLE prone or supine]
                       [VISIBLE not grabbed]
                       [RESOLVE squeeze]

  Leap ❶ to ❸          [RESOLVE leap]
```

Rush's `APPLY` line is new with 0.43.0 (ruling 456): the drag is the use of the row, so the
Off-Guard goes on as the Rush lands and comes off as the Rusher's next Opportunity begins. Until
the line is in the sheet a Rush's card keeps its reminder sentence and puts nothing on.

Squeeze's `VISIBLE` cell is printed as it is in the workbook. It lists Squeeze while Prone or
Supine, which is when it cannot be selected (ruling 461), so with that cell Squeeze is on the tab
only under Show every Maneuver. The Token HUD's button selects it either way.

And on the Talents that give a Reaction, each on the Talent's own row: the Evade and Guard sheets
of `data/talents_defenses.xlsx` and the Melee sheet of `data/talents_martial.xlsx`. These eleven
were written into the workbooks with 0.40.0:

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

Cover the Angle has no cell: a block there would claim automation that does not exist (ruling
418).

### Reading Effects (0.31.0)

And on a Talent or a Maneuver a character owns, a bonus that waits on an Effect:
```
  [EFFECT ATK: 1 situation; IFT: EFFECT(prone)]              +1 to attacks against a Prone creature
  [EFFECT DEF: 1 situation; IF: EFFECT(Taking Cover)]        +1 to Defenses while you have Taking Cover
  [EFFECT CHECK: 1 situation, intimidation; IFT: EFFECT(frightened)]   +1 to Intimidation against the Frightened
```

An Effect that is no Condition is put on by a Maneuver's `APPLY` line (below), or by hand: the plus
beside "Active Effects" on the Effects tab of either sheet, then its name.

### Putting Effects on (0.32.0)

What the rows of `data/actions_maneuvers.xlsx` say today, written with `APPLY` and `REMOVE`. They
are for Mike to paste: no workbook was written. Each block goes on a line of its own in the row's
Automation cell, beside any `[VISIBLE ...]` block the row has.

```
  Stand ❶          [VISIBLE prone or supine]
                   [EFFECT REMOVE: prone]
                   [EFFECT REMOVE: Supine]

  Drop Prone ⓿     [VISIBLE not prone]
                   [EFFECT APPLY: prone]
                   [EFFECT REMOVE: Supine]

  Drop Supine ⓿    [VISIBLE not supine]
                   [EFFECT APPLY: Supine]
                   [EFFECT REMOVE: prone]
                   (0.32.1; Mike split Drop Prone in two rather than have a box ask which. Each row
                   takes the other state off, so a creature is never both, and Dropping Prone while
                   Supine turns it over)

  Take Cover ❶     [VISIBLE not taking cover]
                   [EFFECT APPLY: taking cover; UNTIL: movement or attack]
                   (0.47.0: Taking Cover is a Condition, made by its row of data/conditions.xlsx,
                   and it ends when the creature moves or attacks; Cover, below)

  Trip ❶ to ❷      [EFFECT APPLY: prone, target; IF: RESULT(critical success)]
                   [EFFECT APPLY: prone, target; IF: RESULT(success)]
                   [EFFECT APPLY: off-guard; UNTIL: giver opportunity; IF: RESULT(critical failure)]
                   (a Failure at ❷ leaves you Wrong-Footed to the target: by hand, see below)

  Shove ❶ to ❷     [EFFECT APPLY: off-guard; UNTIL: giver opportunity; IF: RESULT(critical failure)]
                   (a Failure at ❷ leaves you Wrong-Footed to the target: by hand, see below)

  Disarm ❷ to ❸    [EFFECT APPLY: off-guard; UNTIL: giver opportunity; IF: RESULT(critical failure)]
                   (a Failure at ❸ leaves you Wrong-Footed to the target: by hand, see below)

  Grapple          [EFFECT APPLY: restrained, target; UNTIL: giver opportunity; IF: RESULT(critical success)]
                   [EFFECT APPLY: grabbed, target; UNTIL: giver opportunity; IF: RESULT(success)]
                   [EFFECT APPLY: prone, target; IF: RESULT(critical success); IF: COST(2)]
                   [EFFECT APPLY: prone, target; IF: RESULT(success); IF: COST(2)]
                   [EFFECT APPLY: prone; IF: RESULT(success); IF: COST(2)]
                   [EFFECT APPLY: off-guard; UNTIL: giver opportunity; IF: RESULT(critical failure); IF: COST(1)]
                   [EFFECT APPLY: prone; IF: RESULT(critical failure); IF: COST(2)]
                   (its Cost cell reads "1 to 2" since 2026-12-05, so the COST lines are read)

  Demoralize       [EFFECT APPLY: frightened 2, target; IF: RESULT(critical success); IF: COST(1)]
  ❶ to ❸           [EFFECT APPLY: frightened 1, target; IF: RESULT(success); IF: COST(1)]
                   [EFFECT APPLY: frightened 3, target; IF: RESULT(critical success); IF: COST(3)]
                   [EFFECT APPLY: heedless, target; UNTIL: giver opportunity; IF: RESULT(critical success); IF: COST(3)]
                   [EFFECT APPLY: frightened 2, target; IF: RESULT(success); IF: COST(3)]
                   (❷ Break Them, many creatures at once, is by hand: a card has one target)

  Feint ❶          [EFFECT APPLY: wrong-footed, target; UNTIL: giver opportunity end; IF: RESULT(critical success)]
                   [EFFECT APPLY: wrong-footed, target; UNTIL: giver opportunity; IF: RESULT(success)]
                   (a Critical Failure leaves you Wrong-Footed to that creature: by hand, see below)

  Escape ❶ to ❷    [EFFECT REMOVE: grabbed; IF: RESULT(critical success)]
                   [EFFECT REMOVE: restrained; IF: RESULT(critical success)]
                   [EFFECT REMOVE: grabbed; IF: RESULT(success)]
                   [EFFECT REMOVE: restrained; IF: RESULT(success)]
```

And on a Talent, a line that reads what a Maneuver of yours put on a creature:

```
  [EFFECT ATK: 1 situation; IFT: EFFECT(wrong-footed, mine)]      +1 to attacks against a creature you Wrong-Footed
  [EFFECT DEF: 1 situation; IF: EFFECT(Taking Cover)]             +1 to Defenses while you have Taking Cover
```

What these rows say that a line cannot yet: "Wrong-Footed TO a creature" on yourself (a line
with no `target` would put the Condition on you, but Wrong-Footed is Off-Guard against whoever
applied it, section 11, and you applied it: it would count against nobody and name you in its
tooltip. So no row carries that line, and Trip's, Shove's, Disarm's and Feint's Wrong-Footed on
yourself is by hand until there is a word), a window that ends with ANOTHER creature's
Opportunity on an Effect that is on you (Tumble Through's Critical Failure), damage, pushes and
movement, a result applied to each of several creatures (Hide, Sneak, Captivate), "its next Attack
against you" (Talk Them Down, Anticipate, Bolster: a Basic row cannot carry the line that reads
it), and a degree raised by an Exposed Zone (Trip's Special).

Since 2026-12-05 the Skill rows carry their cells in `data/actions_skill.xlsx` itself, and the
sheet is the word where it differs from the block above: Grapple's Tackle (the target knocked
Prone or Supine, the user's choice) is by hand there, and Demoralize has lines for its ❷ version
and for No Quarter's free use. What each row still does by hand is listed in
`skill-fields-report.md` in the project root, not in the cell (section 1).

### The Conditions (0.33.0)

The rows of `data/conditions.xlsx` that carry lines or count as another Condition, as the
workbook was first filled (section 11 says how a row is read). Every other row is `N/A`.
Frightened is shown as the one line it can be since 0.36.0; the three lines it was filled with
(`DEF`, `CHECK`, `ATK`) give the same numbers.

```
  Condition      Takes  Includes               Automation
  Off-Guard                                    [EFFECT DEF: -2 situation, evade]
                                               [EFFECT DEF: -2 situation, guard]
  Frightened     N                             [EFFECT CHECK: -N condition; UNTIL: each round -1]   (0.39.0; to type)
  Fatigued       N                             [EFFECT DEF: -N condition]
                                               [EFFECT ATK: -N condition]
  Prone                 Off-Guard              [EFFECT ATK: -2 situation]
                                               [EFFECT DEF: 2 situation, evade; IFT: RANGED]
                                               [EFFECT CANNOT: move, step, rush, leap, squeeze]   (0.45.0; to type)
  Supine                Off-Guard              (the same two lines)
                                               [EFFECT CANNOT: movement]           (0.45.0; to type)
  Grabbed               Off-Guard              [EFFECT CANNOT: evade]              (0.38.0)
                                               [EFFECT CANNOT: movement]           (0.45.0; to type)
  Restrained            Grabbed                [EFFECT MUST: escape]               (0.45.0; to type)
                                               (it counts as Grabbed, so it cannot Evade or move either)
  Blinded               Off-Guard              [EFFECT IMMUNE: TRAIT(Visual)]      (0.35.0)
  Deafened                                     [EFFECT IMMUNE: TRAIT(Auditory)]    (0.35.0; to type)
  Unconscious           Prone                  N/A
  Wrong-Footed   X      Off-Guard against X    N/A
  Heedless                                     [EFFECT COST: 1; IF: TRAIT(Concentrate)]   (0.37.0)
```

"Cannot Move or Step" and "no action other than Escape" have words since 0.45.0: `CANNOT` with
kinds of movement, and `MUST`.

**Since 0.49.0 a row of a Condition the system runs may say so, and Slowed is its row** (rulings
561 to 570). The cells, in the Automation column of `data/conditions.xlsx`; a row not listed
stays as it is. Mike's sheet as saved at 22:31 on 2026-12-04 already carries them (read, never
written), and waits for the Conditions build:

```
  Condition        Automation
  Blinded          [RESOLVE blinded]
                   [EFFECT IMMUNE: TRAIT(Visual)]
  Bound            [RESOLVE bound]
  Concealed        [RESOLVE concealed]
                   (and its two DEF lines, as they are)
  Controlled       [RESOLVE controlled]
  Controlling      [RESOLVE controlling]
  Critically Hit   [RESOLVE critically hit]
  Dead             [RESOLVE dead]                   (its two lines go: ACTIONS and DROP are no words yet)
  Dying            [RESOLVE dying]
  Exposed          [RESOLVE exposed]
  Fatigued         [RESOLVE fatigued]
                   [EFFECT DEF: -N condition]
                   [EFFECT ATK: -N condition]
  Hidden           [RESOLVE hidden]
                   (and its two DEF lines; the APPLY line goes)
  Preparing        [RESOLVE preparing]
  Slowed           [EFFECT SPEED: -N condition; UNTIL: each round -1]
  Spent            [RESOLVE spent]
  Unconscious      [RESOLVE unconscious]
                   [EFFECT CANNOT: awareness]
                   [EFFECT CANNOT: guard]
                   [EFFECT CANNOT: evade]
                   [EFFECT IMMUNE: TRAIT(Auditory)]
                   [EFFECT IMMUNE: TRAIT(Visual)]
  Undetected       [RESOLVE undetected]
  Wounded          [RESOLVE wounded]
```

The block is never required: a row without it is run exactly as before.

What these rows say that a line cannot yet: Supine's "except melee Attacks against adjacent
creatures" (its -2 reaches those too), Stunned's lost actions (Slowed's Speed and its drop are
its row's line since 0.49.0, and the system takes no action for Slowed any longer), what
Blinded and Deafened cannot perceive (their immunity to Visual and Auditory effects is a line
since 0.35.0), and Fatigued's maximum, Wind check and rests, which stay the system's and which
its row may now say with `[RESOLVE fatigued]`.

### Declaring a check (0.34.0)

The rows of `data/actions_maneuvers.xlsx` whose check the build still guesses, each with the block
that says it. Paste the block into the row's Automation cell, beside what is there.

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
rolled and the Threshold is typed.

### The Exploration Activities (0.41.0)

The eight rows of the Exploration Activities tab, each with its cell. Paste the cell in place of
what the row's Automation cell holds.

```
  Travel           [TRAVEL SPEED full]
  Hustle           [TRAVEL SPEED double] [CHECK Endure] [INIT OPTION Endure]
  Search           [TRAVEL SPEED half] [CHECK Awareness]
  Avoid Notice     [TRAVEL SPEED half] [CHECK Stealth] [INIT OPTION Stealth]
  Scout            [TRAVEL SPEED half] [EFFECT INIT: 1 situation; FOR: allies]
  Defend           [TRAVEL SPEED half]
  Look Harmless    [TRAVEL SPEED half] [INIT OPTION Guile]
  Investigate      [TRAVEL SPEED half] [CHECK relevant] [INIT OPTION relevant]
```

The four `CHECK` blocks keep the Roll button those rows have on the road. Look Harmless had one
too in the last build, since Guile sat in its Check column as well as its Initiative column: the
cell above takes it away, and `[CHECK Guile]` beside the offer keeps it. Search offers nothing
for Initiative, because Awareness is the usual Constellation already. Scout's line is Mike's own,
with semicolons where his first draft had commas and without `LIMIT: 1 check`: Initiative is
rolled once, so there is nothing to limit. An Endeavor has no words yet, and `N/A` is its mark.

### How often a Maneuver may be used (0.44.0)

The twelve rows whose Frequency cell says a limit, each with the block to add to its Automation
cell, beside whatever the cell already holds.

```
  Tumbling Retreat     [LIMIT 1 round]
  Kip Up               [LIMIT 1 round]
  Command the Field    [LIMIT 1 round]
  No Quarter           [LIMIT 1 round]
  Battle Cry           [LIMIT 1 encounter]
  Well-Read            [LIMIT 1 encounter]
  Talk Them Down       [LIMIT 1 encounter per target]
  Captivate            [LIMIT 1 encounter per target]
  Anticipate           [LIMIT 1 round per target]
  Bolster              [LIMIT 1 round per target]
  Move Together        nothing to add: the `LIMIT: round` on its PERMIT line is read as the row's limit
  Pass                 [LIMIT 1 round] [RESOLVE pass]      read the note below first
```

**Pass.** Holding your actions means Passing at every Opportunity until the round ends, so a
second Pass in a round is ordinary play. With `[LIMIT 1 round]` on Pass, the row leaves the tab
after the first Pass and each later one posts a "Past its limit" card. The round still ends on a
full circuit of Passes. Whether Pass carries the block is Mike's to say; without it the cell is
`[RESOLVE pass]` alone.

### What a Condition forbids (0.45.0)

Four rows of `data/conditions.xlsx`, each with the lines to add to its Automation cell beside
whatever the cell already holds.

```
  Grabbed       [EFFECT CANNOT: evade]
                [EFFECT CANNOT: movement]
  Restrained    [EFFECT MUST: escape]
  Prone         [EFFECT CANNOT: move, step, rush, leap, squeeze]
  Supine        [EFFECT CANNOT: movement]
```

- `CANNOT: move` on Grabbed leaves Step, Crawl, Rush, Leap and Squeeze possible; `movement`
  is all six.
- `CANNOT: move, step, rush` on Prone leaves Leap and Squeeze possible, and `CANNOT: move,
  step, crawl, rush` on Supine the same two. The build says so.
- On the Move, Step, Rush and Leap rows of the actions workbook, a `[VISIBLE not grabbed]`,
  `[VISIBLE not prone]` or `[VISIBLE not supine]` block can go: the Conditions say it now.
  Left in, it keeps hiding the row by name, whatever the Conditions sheet says.

Escape, now that Restrained matters. A Success or better ends both; a Critical Failure on the
one-action version leaves the creature Restrained for a round:

```
[VISIBLE grabbed]
[CHECK Athletics or Acrobatics vs Endure]
[EFFECT REMOVE: grabbed; IF: RESULT(critical success)]
[EFFECT REMOVE: restrained; IF: RESULT(critical success)]
[EFFECT REMOVE: grabbed; IF: RESULT(success)]
[EFFECT REMOVE: restrained; IF: RESULT(success)]
[EFFECT APPLY: restrained; UNTIL: 1 round; IF: RESULT(critical failure); IF: COST(1)]
```

`[VISIBLE grabbed]` lists Escape for a Restrained creature too, since Restrained counts as
Grabbed.

### Setting the Bind (0.46.0)

Gain Control, written in its own cell. With a check of its own, a line that sets the Bind
and no `[RESOLVE gain control]` block, the row is run by these lines and not by the system's
own code:

```
[VISIBLE bind, neutral or bind, controlled]
[CHECK Melee vs Guard]
[EFFECT APPLY: controlling; IF: RESULT(critical success)]
[EFFECT APPLY: off-guard, target; UNTIL: recipient opportunity start; IF: RESULT(critical success)]
[EFFECT APPLY: controlling; IF: RESULT(success)]
[EFFECT APPLY: bound; IF: RESULT(failure)]
[EFFECT APPLY: controlled; IF: RESULT(critical failure)]
```

- No `REMOVE` lines: a Bind has one state at a time, so the new one replaces the old.
- After `APPLY` the name is the Condition's, `bound`, `controlling`, `controlled`, and never
  `bind, neutral`.
- A semicolon goes before `IF:`, the window is `UNTIL:`, and `target` is lower case.
- The row needs the `[VISIBLE ...]` block: without `RESOLVE` the system's own conditions for
  Gain Control are not read.
- Until the row carries the cell and is built and synced, the system's own code runs it, as it
  runs any row with `[RESOLVE gain control]`, with no `[CHECK ...]` block, or with no line
  that sets the Bind and reads. A cell that is half mended is therefore safe to build: the
  lines that do not read are listed, and the system's code runs the row until one that sets
  the Bind does.

Close stays the system's (Mike: "I will just keep [RESOLVE close] then"; ruling 507):

```
[VISIBLE bind, controlling]
[RESOLVE close]
```

What a line cannot say yet: a row that ends a Bind (Disarm), a row that forms one where there
is none, a Bind line with no result, several parts in order (Close's step, then its strike),
and the Talents that bend Gain Control (Feeling, Winding).

### Cover (0.47.0)

Take Cover, written in the grammar. Two cells, built together: the Condition's row carries the
`COVER` line, and the Maneuver's row puts the Condition on.

A new row of `data/conditions.xlsx`. Condition `Taking Cover`, Takes blank, and in its
Automation cell:

```
[EFFECT COVER: +1]
```

Take Cover's row of `data/actions_basic.xlsx`:

```
[VISIBLE not taking cover]
[EFFECT APPLY: taking cover; UNTIL: movement or attack]
```

- Against Mike's draft: `UNTIL: movement or attack` reads as he wrote it; the `COVER` line
  moves to the Condition's row, where `+1 grade` reads too; and Taking Cover is a Condition,
  so its name follows `APPLY` and `VISIBLE` with no `effect` in front.
- Until the Conditions sheet has the row, `taking cover` after `APPLY` is a named Effect that
  no `COVER` line reads, and `[VISIBLE not taking cover]` does not read. `sync_content.cmd`
  builds the two in the right order.
- Used outside an encounter, Take Cover puts nothing on and says so: the window is read in an
  encounter alone.
- An older cell that reads Taking Cover keeps reading: `IF: EFFECT(Taking Cover)` and `[VISIBLE
  effect Taking Cover]` both find the Condition.

What a line cannot say yet: cover from a wall or from terrain, found by the system; cover
remembered between attacks; Take Cover's own Requirements; cover made worse; a `COVER` line on
a Talent (Woven Wall, Living Camouflage) or one that asks about the attacker (Clear the Line,
Hunter's Aim).

### Awareness (0.48.0)

Who perceives whom, creature by creature. Three workbooks. The four Maneuvers work from the
rows as they stand, because a row named Seek, Hide, Sneak or Point Out is run by its name; the
numbers (Concealed's +2, Hidden's +4, Wrong-Footed to what you cannot see) wait for the
Conditions sheet.

`data/conditions.xlsx`: a new column headed `X counts as`, and the three rows.

```
  Concealed [X]    Automation    [EFFECT DEF: 2 situation, evade; IFT: X]
                                 [EFFECT DEF: 2 situation, guard; IFT: X]
                   X counts as   (blank)

  Hidden [X]       Automation    [EFFECT DEF: 4 situation, evade; IFT: X]
                                 [EFFECT DEF: 4 situation, guard; IFT: X]
                   X counts as   Wrong-Footed

  Undetected [X]   Automation    N/A
                   X counts as   Wrong-Footed
```

- Against the sheet as Mike saved it on 2026-12-04: Concealed's cell reads as it is, now that
  `IFT: X` is a word. Hidden keeps its two `DEF` lines and loses `[EFFECT APPLY: wrong-footed
  [actor]]`. Undetected's whole cell is that same line, so it becomes `N/A`.
- What that line meant is the `X counts as` cell: X, the creature that cannot see you, counts
  as Wrong-Footed against you, and Wrong-Footed's own row makes that Off-Guard against you.
- `X` in a row is the creature the Condition is about. For these three rows it is whichever
  creature the roll is against, read from the two of them at that moment: what that creature
  knows of you, and what the light and the fog allow.
- The `DEF` lines name no Threat, so the +2 and +4 also count against a Blast met with Evade
  and a Beguilement met with Guard. Cover counts against fewer. Hidden's +4 and cover add: they
  are two circumstances.

The Maneuvers. Seek and Point Out are on `data/actions_basic.xlsx`; Hide, Sneak and Lost in the
Dark on `data/actions_skill.xlsx`:

```
  Seek ❶              [RESOLVE seek]

  Point Out ❶         [RESOLVE point out]
                      and its Traits cell: Auditory or Visual

  Hide ❶              [RESOLVE hide]

  Sneak ❶ to ❷        [RESOLVE sneak]

  Lost in the Dark    [EFFECT SUBORDINATE: Hide]
                      and its Cost cell: ❶↺
```

- **Point Out's Traits.** The Effect says "hear or see". Written `Auditory, Visual`, two
  traits, an ally immune to either gets nothing, so a Blinded ally is told nothing. Written
  `Auditory or Visual`, one trait, only an ally that can neither hear nor see is left out.
- **Hide needs no `VISIBLE` block.** With `[RESOLVE hide]`, or by its name, the row is listed
  while the map says the creature has concealment or cover from someone it knows of.
  `[VISIBLE concealment or cover]` says the same on a row of another name. (Never "from someone
  that can locate it": that is what a Hide changes, and the tab would then say whether the Hide
  worked.)
- **Lost in the Dark's Cost.** The Reaction trait alone does not make a row a Reaction to the
  system: the ↺ in the Cost cell does. Without it the row can be used only at the creature's
  own Opportunity, when its Trigger cannot happen.
- **No `[CHECK ...]` block is needed.** Seek rolls Awareness and Hide and Sneak roll Stealth by
  their word. A block on the row names the Constellation rolled in its place. A Defense after
  `vs` is not read there, since each creature concerned is read for itself; a number after it
  (`[CHECK Awareness vs 15]`) is the Threshold the roll window opens on, which is how a Seek
  is read against a hidden object.
- A bonus that waits on awareness, on a Talent or a Maneuver a character owns:

```
  [EFFECT ATK: 1 situation; IFT: EFFECT(hidden)]     +1 to attacks against a creature that is Hidden to you
  [EFFECT DEF: 1 situation, evade; IF: EFFECT(concealed)]   +1 Evade against a creature you are Concealed to
```

What a line cannot say yet: `X counts as` on any other row (Grabbed and Grabbing); a sense of
hearing, scent or touch (Stone Listener, Sensitive Hearing); a Talent that changes what a Hide
or a Sneak does (Killing Stillness, Knife in the Dark); a `RESOLVE` word for Avoid Notice and
Search, which go by the Activity's name; hidden objects and traps, for which Seek keeps the
Threshold the GM types.

### A Strike or a Move as a part (0.52.0)

A Maneuver that tells you to Strike or to Move as part of it names the part on its own row, one
line for each, in the order they are made (section 4, `subordinate`). The Callings' rows in
`data/actions_calling.xlsx` are the first to carry such lines, shipped with 0.52.1 (The
Callings' Maneuvers, above). The shapes:

```
"Move twice, then make a Quick Strike."              ❷     [EFFECT SUBORDINATE: Move]
                                                           [EFFECT SUBORDINATE: Move]
                                                           [EFFECT SUBORDINATE: Quick Strike]
"Spend your Panache. Make a Quick Strike."           ❶     [VISIBLE effect Panache]
                                                           [EFFECT REMOVE: Panache]
                                                           [EFFECT SUBORDINATE: Quick Strike]
"Trigger ... Make a Quick Strike against it."        ❶↺    [EFFECT SUBORDINATE: Quick Strike]
"Trigger ... Move up to your Speed toward it."       ❶↺    [EFFECT SUBORDINATE: Move]
"Move up to your Speed, then Shove."                 ❷     [EFFECT SUBORDINATE: Move]
                                                           [EFFECT SUBORDINATE: Shove]
"Make a Focused Strike." (a row of four actions)     ❹     [EFFECT SUBORDINATE: Focused Strike]
"Step, Quick Strike, then Step again."               ❷     [EFFECT SUBORDINATE: Step]
                                                           [EFFECT SUBORDINATE: Quick Strike]
                                                           [EFFECT SUBORDINATE: Step]
```

- The row's cost is the only one paid, at the click. A Reaction row's Cost cell reads `❶↺`, so
  that it is a Reaction and its parts may be made outside your Opportunity.
- What the Strike or the Move is like ("it is Off-Guard to this Strike", "toward that foe", "this
  movement does not provoke") stays in the Effect's prose: the line says only that the part is
  made and that it is free.
- A row of three or more is Prepared, and its parts are made at Finish.
- The row's own `APPLY` and `REMOVE` lines of no degree land when it is used, so a row may spend a
  named Effect and then Strike.
- Since 0.53.0 a draw or a stow is a part too: `"Draw or stow an item in each hand."` is two
  `[EFFECT SUBORDINATE: Interact]` lines (Quick Draw). Bull Rush's cell in
  `data/actions_skill.xlsx` is the Move and the Shove above.

## 6. Character Effects

The character sheet's **Effects** tab (0.16.0, the Overview's panel through 0.16.0; Mike: FG's
"Character Effects field ... automated and shown on the Tracker, or on the Character sheet") lists
every effect line the character carries, from Talents, Maneuvers and the custom effects below, each
with its As read line. A line the system applies by itself has FG's three-state switch **On / Skip
/ Off**: Skip lets the next application pass and returns to On; Off silences the line until it is
turned back on. A line the system cannot apply by itself, one with `IF: CLAIM(...)`, has instead
**Apply to next roll** (0.17.0): pressed, the bonus comes ticked in the next roll dialog or is
applied to the next Threshold read, and the button goes out; the pin on the Talent's row is the
same switch. **Custom effects** are lines the owner or the GM types on the sheet in the bare form,
as FG's field takes them (`ATK: 2 situation; LIMIT: round`, `DEF: 1 situation, guard; IF:
CLAIM(behind the cart)`; the `[EFFECT ...]` wrapper reads there too), with a duration: until
removed, the next roll, or the end of the encounter. They act exactly as a Talent's lines do. The
combat tracker shows a badge with the count of a combatant's active effects and their summaries on
hover. The Grammar button on the panel opens this document's journal.

A `USE` line (0.21.0) is a third case. The system neither applies it by itself nor waits for it to
be armed: it **offers** the swap in the roll dialog, and the line has **On / Skip / Off** like any
effect line. **On**: offered when the roll is made from the Maneuver the line names. **Skip**: left
out of the next such roll, then back On (a roll that is not that Maneuver's does not spend the
Skip). **Off**: never offered. On a roll with no dialog (a Shift-click) a swap that would come
ticked is applied, so Skip and Off are the ways to decline it there. A custom effect may be a `USE`
line too (`USE: Presence, Origin, aid`), with the same three durations; one that lasts the next
roll leaves only when its swap is the one rolled.

**Pending results** (0.22.0) are a list of their own on the tab, under the effect lines: what
another character's Maneuver has given this one and it has not yet used ("Aid from Tess: +1
Situation bonus to the next Crafting roll, until Tess's next Opportunity"). A pending result has no
switch. The next roll with its Constellation uses it, its window closes it, and the bin beside it
is the GM's alone: a player does not strike a penalty a failed Aid left. It counts in the tab's
total and in the tracker's badge. A `GIVE` line on a copy of a Maneuver the character owns, and an
`ALTER` line on a Talent, are effect lines like any other and have On / Skip / Off; an `ALTER` may
be a custom effect too (`ALTER: Aid.critical-failure; VALUE: nothing`). A `GIVE` may not: it is
written on the Maneuver's row.

## 7. What a rule does in play, and what it does not

- **A bonus to a Constellation moves its Threshold.** A Defense's Threshold is 10 plus the same
  modifiers its roll uses, so `[EFFECT DEF: 1 situation, guard]` raises the Guard Threshold on the
  sheet, in the Combat Prompt's preview and on the attack card, and the Guard roll alike. A Skill's
  Threshold, wherever one is shown (the party's Skills grid, the Relevant Check picker), is 10 plus
  the check's own modifier, so it moves too. **Both of the player's paths are covered:** a player
  defending against an adversary's attack rolls their Defense, and the roll carries the bonus (and
  writes the LIMIT mark); a player attacking a player rolls against the defender's Threshold (one
  die for each defender since 0.26.0), and the Threshold the coordinator reads carries it. A rule that needs the attack (`IFT:` Threats,
  `IFT: TRAIT`, `IFT: CHECK`), the map (`FOR` reaching others, `ALLIES(...)`, `SEEN`), the other
  party (`IFT: MARKED`) or the round (`LIMIT`) is read at those moments and nowhere they are unknown.
- **Position is read where a token is known.** The sheet's Defense Threshold is computed without
  the map, so it does **not** include such bonuses; its tooltip lists the rules it leaves out; the
  Combat Prompt's preview, the attack card's Threshold and every roll made with a token on the
  scene do include them.
- **`LIMIT: round` and `LIMIT: encounter` are remembered on the recipient** (a flag on the Actor,
  `flags.starwrought.rules.round` or `.encounter`, keyed by the Talent and the line, naming the
  Combat and the round). The client that resolves the roll writes the mark: the coordinator's
  client for an attack read against a Threshold, the roller's for a Defense roll or a check; a
  preview writes nothing. A client that may not write the recipient (a player's Defense roll
  spending a Skip on another player's Torchbearer line; an attacker's roll reading a body it does
  not own) hands the mark over the system socket to the GM's client, else to an active owner's
  (0.18.1); only a table with neither sees the rule apply again.
- **A Maneuver's own limit is counted on its user** (0.44.0; the `limit` kind). One record for
  each use, `flags.starwrought.uses.<maneuver>.<id>`, on the actor that is in the fight, written
  where the use becomes final and taken off as its window ends: the user's next Opportunity, a
  round from the use, the Combat's end, a night's rest. Nothing is refused: the row leaves the
  Maneuvers tab, and a use past the limit goes ahead with a notice and one card. The sweep is
  silent: a row coming back onto the tab is no change to a Condition or an Effect. An effect
  line's own `LIMIT:` (above) is a different count, by the tracker's round, and is unchanged.
- **A claim is the player's decision, at the roll** (ruling 174). A `CLAIM` bonus is a checkbox in
  the roll dialog, unticked, hint and all; ticked, it joins the roll and prints on the card by the
  Talent's name. Apply to next roll (the Effects tab) and the pin on the Talent's row arm it for
  the next roll (the box comes ticked) or the next Threshold read (applied, since no dialog shows);
  both go out when either resolves. Nothing is applied unasked, and nothing is remembered past that
  one roll.
- **The other party is read per pairing** (ruling 175). A Defense roll and a Threshold read know
  the attacker; a Strike's blind die knows nobody (it is thrown before any Threshold is read; one
  for each defender since 0.26.0, where through 0.25.0 one die was read against them all), so a
  rule about the defender (`IFT: MARKED`) is read as each pairing resolves and added to that
  pairing's total, listed on its card and kept for a reroll of it. **Each of those dice is its own
  roll**: the attacker's own `LIMIT:` line, a pending result an ally gave and an armed claim are
  used by the first die and are gone for the next, and the dice are thrown one at a time so that
  holds. Outside an encounter a `LIMIT: round` line has no round to count and every die carries it. A Strike with no target rolls against a typed Threshold and has no other party.
- **A mark names one creature** (ruling 176). `flags.starwrought.rules.marks.<carrier>` on the owner:
  the targeted token, its name and the Combat it was made in. It holds while that Combat is the
  viewed one; made outside an encounter it holds until the next encounter starts or the Maneuver is
  used again. Using the Maneuver asks for exactly one target of the kind `MARK` names.
- **A reroll pays once, in an encounter** (ruling 177). The button on the card pays the carrier's
  cost through the owner's actions when a Combat is running and charges nothing outside one; the new
  card names the Talent and says its Requirements are the table's.
- **A check against a Threshold reads it live** (ruling 179). A Maneuver whose check names a Defense
  (Demoralize against Guard), used with one target, reads that target's Threshold through the same
  fold the attack flow uses (the Threat `check` and the attacker known, so `IFT: CHECK(...)` and
  `IFT: MARKED` apply), prints the number for a character target or a GM roller, and withholds an
  adversary's as the flow does.
- **Terrain is on the map** (ruling 178). A Difficult terrain region behavior carries a kind and a
  multiplier; `[EFFECT IGNORE: terrain, <kind>]` makes the owner's token cross that kind as open
  ground. A region the GM hides carries no terrain for anyone (Foundry's rule), so a terrain region
  is never hidden to keep it secret; players toggle their own overlay instead.
- **A `prevent` of a Condition** refuses the write wherever the system sets the Condition (Drop
  Flat once its attack has resolved, the final Legs Wound, the token palette, the Effects tab) and posts one card
  saying which Talent prevented it. **A `prevent` of `expose`** is answered on the resolution card:
  the Expose widget shows the Reaction's button for each ally whose Maneuver reaches the attacker;
  pressed, the ally's cost is paid, the card says "It Exposes nothing", and the Expose widget is
  gone. **Pressed after the Zone was picked** it closes the Zone this card Exposed, and the card
  says so (ruling 172). A Zone Exposed by anything but this card is never touched.
- **A Talent Maneuver** (`[MANEUVER X]`) is an owned action Item copied from the Actions pack when
  the Talent lands (a drag onto the sheet, the wizard, or the GM's ready pass after Sync content),
  flagged with the Talent that granted it, listed under "From your Talents", and deleted with the
  Talent. Its cost is the row's Cost column; its rules are the row's Automation, indexed on the
  character as any owned Item's are.
- **An aura is a preview until shown** (0.17.0). `[AURA ...]` draws on hover, on selection and
  while the token is dragged; the Auras window on the token's HUD shows a ring to everyone for the
  encounter, and that choice is the character's (`system.auras.visible`), not the cell's.
- **A substitution swaps two terms, at the roll, when the player lets it** (0.21.0; rulings 216 to
  220; section 4, `substitute`). A `USE` line is offered in the roll dialog of a check made from
  the Maneuver's own Item, ticked when the swapped total is strictly higher, one swap to a roll.
  It replaces the Attribute Bonus and the Proficiency Bonus and nothing else, the card names both
  pairs, and the rank the roll records is the rank rolled. Never a Strike, a Cast, a Defense roll,
  a Threshold read or an Initiative, and never an adversary's roll.
- **A rule about the roll's rank reads the rank rolled** (ruling 217). A line such as Jack of All
  Trades' `IF: RANK(roll = untrained)` does not hold on a roll whose swap borrows a Trained
  Proficiency Bonus (Mike's Talent text: the +1 "does not apply to ... a check receiving a
  substituted proficiency bonus"). That is why "better" is judged on the whole total: the swap is
  priced with the +1 gone, and the check as it was with the +1 in.
- **A bonus to a Maneuver follows the Maneuver onto a Defense's check** (ruling 222). A check
  rolled with a Defense Constellation from that Maneuver's Item (an Aid made with Awareness)
  carries a bonus to the Maneuver (Humanity's +1 to Aid), which it lost through 0.20.1. Since
  0.36.0 a bonus to EVERY ROLL (a bare `CHECK`) reaches a Defense rolled as a check (Wind,
  Recovery, a Search), once, through the Defense's own number, which settles the wide half of
  that question. A `SKILL` line and a bonus to a Maneuver made without its Item still stay out
  of it.
- **One Talent or Condition counts once on a roll** (0.36.0; ruling 367). Of its lines that
  reach a roll, the strongest bonus and the strongest penalty count, and the rest are set
  aside. `CHECK: -1` beside `DEF: -2` gives Defenses -2 and every other roll -1. Through 0.35.1
  two lines to different targets that reached one roll both counted. Two Talents, or two
  Conditions, still add. A line that is set aside still uses up what it carries: its `LIMIT` is
  counted as used, and a ticked claim weaker than a standing line of the same Talent is spent for
  nothing. An attack's card lists the lines that counted.
- **An every-roll line that asks about the roll's own rank reaches no Defense** (0.36.0).
  `[EFFECT CHECK: 1 situation; IF: RANK(roll = untrained)]` counts on checks, attacks and an
  Initiative rolled with a Skill. A Defense's number is read with no roll in hand, so the line is
  never part of one: not on a Defense roll, a Defense rolled as a check (the Wind roll), or the
  default Initiative. The build warns. Not built: reading a Defense's own rank for it.
- **A line keeps the meaning it was read with** (0.36.0; ruling 369). A rule stored before
  0.36.0 from a bare `CHECK` is the narrow scope still, and says "to Skill checks" on its sheet.
  It becomes an every-roll line when its cell is parsed again: at a content build (a Talent's or
  a Maneuver's cell), at the Conditions build (a Condition's row), when the text in a world
  Item's Automation box is changed (saving another field of the Item does not), or when a custom
  effect row's text or its label is changed. Sync content never parses a cell: it writes the
  rules the build parsed. To keep the narrow meaning, write `SKILL` before that.
- **A claim on a bare `CHECK` is offered on every roll** (ruling 371): attacks and Defense rolls
  too, and an armed one is applied to, and spent by, the next roll or Threshold read, a foe's
  attack included. Write `SKILL`, or name a target, for a claim about one kind of check.
- **What a substitution does not read yet** (0.21.0). Not built: a Constellation as the check a
  `USE` names (it brings the Initiative question of ruling 111 with the first Talent that wants
  it); offers on plain checks, made without the Maneuver's Item; `IF: UNSUBSTITUTED`; a flat
  Proficiency Bonus (Working Knowledge's "+3 instead of +0"); `FOR` and auras; `CLAIM`. Aid's own
  outcome is read since 0.22.0 (the next entries).
- **A Maneuver's result is given by a button, to one character, for one roll** (0.22.0; rulings
  226 and 227; section 4, `give`). The check's card carries the result of its degree; the giver's
  owner or the GM presses Give; the recipient holds one pending result of that Maneuver, which its
  next roll with the Constellation carries and removes. A check, a Maneuver's check, an attack, a
  Defense roll and an Initiative are rolls; the Threshold on the sheet and a Threshold read are
  not, so a pending bonus to Guard helps a Guard ROLL and never the number an attacker reads.
- **A window is counted on the result itself** (ruling 228). Nothing in the system counts
  Opportunities, so a pending result remembers the Combat, the Combatant its window watches and
  how many of that fighter's Opportunities have begun. `giver opportunity` closes as the giver's
  next Opportunity begins; `recipient opportunity 2` closes as the second of the recipient's
  upcoming Opportunities ends. The turn step a completed circuit of Passes takes on its way to the
  next round is nobody's Opportunity and is not counted. A lone fighter's step to itself, when
  nobody else has an action left, IS one: one Opportunity ended and the next began. Each
  character's window is settled by the GM's client, else by its own player's.
- **A change to what a Maneuver gives is read with the check** (ruling 225; section 4, `alter`).
  The roller's `ALTER` lines are applied to the Maneuver's results when the check is made, and the
  card keeps the whole table, every degree at the rank rolled, so a reroll and a reload read the
  same answer. An `ALTER` never changes the roll or its degree.
- **What a give does not read yet** (0.22.0). Not built: two uses of one result (Carry the Plan);
  a Condition given by a result; a result given by a Maneuver that rolls no check; an adversary as
  the recipient; the `ALTER` properties beyond the eight (a Maneuver's range, uses, slots); and a
  Threshold a
  Maneuver's check opens on (Aid's "typically 15"), which is still typed. With no GM connected the
  turn step that ends a round by Passes may be counted as an Opportunity by a player's client, and
  two presses of one card for two recipients owned by different players can both land. A GM
  stepping the turn backwards and forwards again counts an Opportunity twice, so a window of two
  Opportunities or more can close one early.
- **What a permit does not read** (0.24.0). It permits a Move and nothing else. Not read, and the
  table's: that routes are declared first, the order of the two Moves, whether the cue can be
  perceived, whether the ally is willing. A mistaken use cannot be taken back, since the
  once-a-round mark stays for the round. A short Move forced by the Maneuver uses up a
  once-a-round Speed bonus as any Move does. A GM who repositions the permitted token during that
  Opportunity uses the permission and charges it. Each arrow-key nudge is its own movement, so the
  first nudge is the Maneuver's Move.
- **A subordinate Maneuver is its own use under its parent's name** (0.25.0; rulings 245 and 246;
  section 4, `subordinate`). The parent row posts no card and pays nothing of its own: the cost,
  the limit and the used Effect are all settled when the subordinate's roll is made, so a closed
  dialog has spent nothing. The parent's cost is the only one paid.
- **A used Effect is left by the roll that used a bonus up, and lasts that Opportunity** (ruling
  247; section 3, Named Effect). It is written with the roll's own bookkeeping, by the roller's
  client or the one that writes for it, for a check, a Strike, a Cast and a Defense roll alike. It
  is taken off when its Opportunity ends (the turn moves on, forwards or back; a lone fighter steps
  to itself; the encounter ends) and when the Maneuver it triggers is used. The GM may bin it.
- **A row's parts are a record on its user, for one Opportunity** (0.52.0; rulings 596 to 607;
  section 4, `subordinate`). A row that names a Strike, a Move or a Step, or more than one part,
  pays at the click and leaves the list of its parts on the creature that used it. A Strike of the
  named kind and the next drag are then free, by their usual doors, in the order written and never
  backwards. A Strike at a target holds the rest until its attack is complete, and one cancelled
  before any die gives its part back. What is left is lost when that Opportunity ends.
- **What a subordinate does not read** (0.25.0; narrowed in 0.52.0). Not performed, and told so: a
  built-in, the Cast row or a selected movement's row as the subordinate; a part within a part; a
  subordinate chosen when the Maneuver is used (Shared Demonstration); one Aid check for several
  allies (Common Purpose, United Effort); Aid before an ally's roll (Timely Aid). Not read, and the
  table's: that the ally is willing, and that the subordinate's own requirements are met. A used
  Effect whose holder has no client connected to take it off when its Opportunity ends stays
  listed, dimmed, until the encounter ends; it is held for nothing by then. A roll made by the GM
  for a player's character leaves the Effect as that player's own roll would.
- **A `[VISIBLE ...]` block decides what the Maneuvers tab lists, and nothing else** (0.28.0;
  section 4). By default the tab shows only the Maneuvers that apply now; **Show every Maneuver**
  at its top shows the rest dimmed, each with why on hover ("Needs: Prone or Supine"). A row is
  left out for four reasons: a block of its own that fails; in an encounter, an Exploration
  Activity or a Downtime Endeavor; in an encounter with the six-action round tracked, a cheapest
  cost above the actions left; and in an encounter outside the character's Opportunity with no
  approval of the GM's standing, anything but a Reaction. A Favorite (the bookmark on a row) is
  listed first and never left out. The list is worked out again when the character's Conditions,
  gear, Bind or actions change, when the Opportunity moves, when a token on the scene moves, when
  another creature's Conditions change, and when a wall or a door changes.
  Nothing is refused by it: a Maneuver shown with the button can be used. It is the character
  sheet's alone; an adversary's abilities are not filtered, and a Reaction Talent offered in the
  Combat window is not a row of the tab.
- **A `[RESOLVE ...]` block says the system's own code runs the row, and changes nothing by
  itself** (0.40.0; section 4). A row that carries the block is run exactly as a row of that name
  always was: the Strike row's buttons, a Recenter, a Pass, a Parry in the Combat window. What the
  block adds is that the row no longer depends on what it is called. A row with no block is still
  run by its name, and its window says so under the As read list ("The system's own code runs
  this as Strike, because of its name"), with the block to write. Where a character has two rows
  for one word, the system finds the one that carries the block first (Recenter's cost, Gain
  Control, Reload). A Talent that declares a Reaction is offered in the Combat window under the
  Reaction's own name.
- **An Activity's words are read on the road and when the encounter begins** (0.41.0; rulings
  429 to 440; section 4, `travel` and `initiative`). `[TRAVEL SPEED ...]`, `[CHECK ...]` and
  `[INIT OPTION ...]` on an Exploration Activity's row are one plan on the Item: the row's blocks
  first, else the fields the build stored from the sheet's old columns, so an Activity built
  before the words existed answers as it did. The Constellation named for Initiative is an offer:
  Begin the encounter writes it on the member's Combatant, the roll asks which, and a die thrown
  with no window takes the higher total, on a tie the Activity's. An Activity's `[EFFECT INIT:
  ...]` line is given by Begin the encounter to the party members who are there, and is never a
  bonus on the rolls of a character who owns a copy of the Activity.
- **Sight is read, hearing is not.** `SEEN` is line of sight between token centres against
  sight-blocking walls plus three statuses; light, sight range and hearing are the table's.
  `[VISIBLE foe in sight]` (0.29.0) is the same reading, asked by the Maneuvers tab of every
  other token on the scene.
- **A loaded weapon is the weapon's own count, and nothing refuses an empty one** (0.29.0). The
  `loaded` and `unloaded` words read the count on the weapon in hand: a Strike with it in an
  encounter uses a shot, the Reload Maneuver fills it for that weapon's Reload cost, and the chip
  on its Equipment row corrects it by hand. A Strike with an empty weapon still happens and its
  card says so. Outside an encounter nothing is counted. Ammunition itself (arrows, bolts) is not
  counted yet.
- **An Effect is read where it stands** (0.31.0; rulings 305 to 310). `IF: EFFECT(<name>)` asks
  the creature rolling, and a bonus that waits on it is in the sheet's Threshold for as long as
  the Effect is on: put Taking Cover on and Guard moves on the sheet. `IFT: EFFECT(<name>)` asks
  the roll's other party, so it is read only where there is one: the Combat window's preview, the
  card, a Strike's pairing with each defender (never the blind attack die), a Defense roll, and a
  check read against one creature's Threshold. An adversary's Effects are read as a character's
  are. A `[VISIBLE effect ...]` block and a `with` are read by the Maneuvers tab, which looks
  again whenever an effect on any creature changes (a custom effect row on ANOTHER character is
  the one change it does not hear until something else moves). A named Effect is put on by a
  Maneuver's `APPLY` (below) or by a hand: the Effects tab's Active Effects, where a player's
  change is said in chat (a custom effect row's label is not: the row is the player's own, as its
  lines are). The hover card lists a creature's hand-made Effects for its owner and the GM, and
  an applied one for everyone. Where one Talent has a line on the
  attack die and another line that waits on the defender (`ATK: 1` and `ATK: 2; IFT:
  EFFECT(prone)`), the two are one circumstance, counted once: +2 against a Prone defender, not
  +3.
- **A Maneuver puts Effects on, and takes them off** (0.32.0; rulings 311 to 321; section 4,
  `apply`). An `APPLY` or `REMOVE` line on a Maneuver's own row acts when the Maneuver is used
  from its row: with no `IF: RESULT`, as the cost is paid, on the Maneuver's own card; with one,
  after the check, on the creature using it at once and on the creature targeted by the button on
  the card ("Apply to Bandit: Prone"), which the roller's owner or the GM presses once. The
  client that writes a target is the GM's, or its owner's with no GM; with neither connected the
  presser is told and nothing lands. An `IMMUNE` line stops a Condition as it stops one from the
  token palette. A Condition already on by other means is left alone. A window (`UNTIL:`) is
  counted in the encounter the Effect was applied in and closes on the turn change it names; the
  Effect goes then with no card, and every window ends with the encounter. Outside an encounter a
  line with a window is not applied. `EFFECT(<name>, mine)` on a bonus line holds only for an
  Effect the creature rolling applied. Nothing is applied by a Maneuver the system runs another
  way (a Strike, a Cast), by an adversary's roll, from a blind roll by itself, or by a
  check that had no Threshold. A movement row's lines about the mover land with the drag that is
  read as that row (0.43.0).
- **A Condition may raise what a thing costs** (0.37.0; the `cost` kind). Heedless: a Maneuver
  with Concentrate takes 1 extra action. Since 0.53.0 (ruling 608) the raise is added wherever
  actions are paid: a row, a Strike, a Cast, a drag, a Reaction or a Posture in the Combat window,
  and the Maneuvers the system runs itself. A cost raised to three is Prepared where the thing is
  chosen before it happens (a Maneuver's row, a Strike, a Cast, a Reload, a selected movement);
  a Reaction, a Posture, a card's button and an unselected drag are paid in full. A Maneuver
  already Prepared is not charged again when the Condition comes on, and nothing is returned
  when it goes.
- **A Condition may take a Defense away** (0.38.0; the `cannot` kind). Grabbed: Evade. It is
  about answering an attack or a Maneuver's check. A Defense rolled for its own sake (the Wind
  check, Initiative with Awareness, a roll from the sheet) is not refused.
- **A Condition may forbid movement, or leave a creature a few Maneuvers** (0.45.0; `CANNOT`
  with kinds of movement, and the `must` kind). A forbidden drag is refused, in an encounter;
  outside one no drag is read. A forbidden Maneuver, Strike or Cast leaves the Maneuvers tab,
  and used anyway it goes ahead with a notice and a card: nothing but a drag is refused. A
  creature under a `MUST` answers an attack with a basic Defense alone. Still the table's:
  what stops a creature using Reactions alone, or acting at all; a grab that ends when the
  two move apart; and the `[VISIBLE ...]` blocks typed on a movement row, which still hide it
  by name.
- **A Condition may make cover better, and cover counts on an attack** (0.47.0; the `cover`
  kind). Each defender of an attack has cover that the system found (a creature in the line, a
  raised tower shield) or the GM set, raised a grade by Taking Cover where there is any. It is
  a Situation bonus to the Defense that answers a Blow, or a Blast met with Evade, and a Hit
  may not be placed on a covered Zone. Since 0.48.0 a wall gives cover the system finds
  (ruling 540): nine points of the defender's space are asked from the middle of the attacker's,
  and one or two hidden by a wall is Lesser Cover, three to five Cover, six to eight Greater,
  all nine Total. Still the table's: cover from terrain unless the GM sets it, and cover on a
  Maneuver's own check.
- **Who perceives whom is held creature by creature** (0.48.0; rulings 533 to 560). Each pair of
  creatures has a state, Observed, Concealed, Hidden or Undetected: the worse of what the
  observer KNOWS (a record on the subject's token, written by the GM's screen alone; a Hidden,
  Undetected or Concealed status on a token is that state "to everyone") and what the light and
  the fog allow at that moment, which is never stored. Each player's screen is drawn from the
  best view among that player's own creatures: no token and no tracker row for Undetected, no
  token and a marker where it was last seen for Hidden, a badge for Concealed. A roll or a
  Threshold read that has another party reads the pair: Concealed's and Hidden's `IFT: X`
  lines, the `X counts as` cell, `IF:` and `IFT: EFFECT(hidden)`, and `SEEN`. Seek, Hide, Sneak
  and Point Out are settled from one roll, read against each creature concerned. In an
  encounter a fighter's own move and its attack change the state by themselves. A defender
  that cannot see its attacker answers with a basic Defense alone. The light, a Concealment
  region and the walls are read on a screen that shows the scene: with the GM on another scene
  only what is known counts, and the GM is told. With no GM connected nothing is settled, and
  the Maneuvers say so and spend nothing. It is drawn, not secured: the data still reaches
  every client, as with Foundry's own hidden tokens. Still the table's: an area attack against
  creatures the caster cannot see, hearing, scent and touch as senses of their own, hidden
  objects and traps, and the light a hidden creature carries.
- **Nothing reads a Talent's Effect text.** What the cell does not say, the system does not do:
  every clause with no line for it is the table's.
- **Adversaries.** A rule on an adversary's Item is indexed but no adversary roll asks for
  modifiers (adversaries roll flat), and no adversary casts. A `prevent` on an adversary works,
  since Conditions are set on adversaries as on characters.

## 8. The messages the build prints

| message | what to do |
|---|---|
| `unknown rule kind "<word>" (an effect begins with a tag: CHECK, SKILL, ATK, ..., in brackets as [EFFECT ...]; a feature is a bracketed block: TRAIT, SIZE, ...)` | the word before the colon is neither a tag nor a keyword; check the spelling, or the line is prose that belongs in the Effect column |
| `the 0.13.0 form ("bonus: +1, Condition, Aid, IF(...)") is retired since 0.17.0; AUTOMATION_GRAMMAR.md section 9 maps each operator to its component` | an old cell; rewrite it by section 9 |
| `an effect line in a cell is written in brackets: write "[EFFECT <line>]"` | wrap the line (the bare form is the custom effects field's alone). Where the wrapped line would still not read, the message says that instead: the row "that is ..., which still does not read", below |
| `the ring is the FOR: an effect inside [AURA ...] reaches whom the ring is about, within its range; drop the FOR` | a `FOR:` inside an AURA block |
| `after the ring, an AURA block carries one effect, \`[AURA <N> <who>; <tag>: ...]\`` | what follows the ring's semicolon is no effect line |
| `EFFECT wraps an effect line, \`[EFFECT <tag>: ...]\`: CHECK, SKILL, ATK, ...` | the word after EFFECT is no tag |
| `"<TAG>" is an effect tag, and an effect goes in an EFFECT block with a colon after the tag: write \`[EFFECT <TAG>: ...]\`` | a tag in a block of its own, `[SKILL 1 situation]`, `[IMMUNE prone]` (0.36.0). The tag alone, `[MUST]`, is shown the shape and told to write nothing: `..., as in \`[EFFECT MUST: ...]\`` (0.45.0) |
| `<TAG> is an effect tag and takes a colon: write \`[EFFECT <TAG>: ...]\`` | a tag inside EFFECT with its colon lost, `[EFFECT SKILL 1 situation]` (0.36.0; any tag, where through 0.35.1 only `CHECK` was told so; `SPEED`, which is a keyword too, is told so since 0.45.0 when a bonus follows it: `[EFFECT SPEED 5 situation]`). A tag that a Condition's row alone reads (`COST`, `CANNOT`, `MUST`, `COVER`), typed with nothing after it on another row, is told `<TAG> is an effect tag and takes a colon: that is \`[EFFECT <TAG>: ...]\`, which still does not read: <why>` (0.47.0) |
| `<TAG>: a comma with nothing after it; name the target after the comma, or take the comma out` | `[EFFECT CHECK: 1 situation, ]`: a target was deleted and its comma left. Refused, since with no target the line would mean every roll (0.36.0) |
| `EFFECT is written \`[EFFECT <tag>: ...]\`, as in \`[EFFECT IMMUNE: prone; LIMIT: encounter]\`` | an empty `[EFFECT]` |
| `"<word>" is not a feature keyword: write TRAIT, SIZE, SPEED, REACH, VIGOR, SENSES, LANGUAGE, POINT, MANEUVER, TALENT, CHOICE, LIMIT, AURA, TRAVEL, INIT, VISIBLE, CHECK, RESOLVE, EFFECT, or [<Constellation> trained]` | the block's first word, which is no keyword |
| `VISIBLE is a block of its own, not an effect: write \`[VISIBLE prone]\`` | a feature keyword wrapped in `[EFFECT ...]` (0.28.0); every keyword is told the same in its own word (`LIMIT` in the words of its own rows, below) |
| `<what the slip is>: that is \`[EFFECT <TAG>: ...]\`, which still does not read: <why>` | any slip of the rows above whose mended line is not read where it stands (0.45.0): a `MUST` or a `CANNOT` typed on a Talent or a Maneuver in any of its slipped forms, `SPEED` with its colon lost on a Condition's row, a keyword wrapped in EFFECT on a Condition's row. **A message says "write" only of a line that reads on the row it was typed on.** Mend what the reason after the colon names; the red-cell tool files the cell by that reason |
| `square brackets do not nest: "[actor]" stands inside another block. A block is \`[KEYWORD data]\` or \`[EFFECT <tag>: ...]\`, with no brackets inside it` | a bracket inside a block, `[EFFECT APPLY: wrong-footed [actor]]` (0.45.0). Take the inner brackets out |
| `VISIBLE is written on the Maneuver's own row: it says when the Maneuvers tab lists that Maneuver` | a `[VISIBLE ...]` block on a Talent or a custom effect |
| `RESOLVE names what the system's own code runs, as in \`[RESOLVE strike]\`: <the words>` | an empty `[RESOLVE]` (0.40.0). On a Talent's row the example is `[RESOLVE parry]` and the words are the Reactions (0.49.0): the example is always a block that reads on the row it is shown on. The empty block in any other shape (`[RESOLVE:]`, `[EFFECT RESOLVE]`, the bare word `resolve`) is told its slip and then the same: `RESOLVE has no colon: that is \`[RESOLVE]\`, which still does not read: RESOLVE names what the system's own code runs, ...` |
| `"<word>" is not something the system runs by a word; did you mean \`[RESOLVE <nearest>]\`? The words on a Maneuver's row: ...` | a word the list of section 4 does not hold. The nearest word of either list is offered when one is a slip away (one letter, for a word of five letters or fewer); when it is a word of the other row the message says so (`That is a Reaction, written on the row of the Talent that gives it.`). On a Talent's row the list is the Reactions |
| `"strike" is a Maneuver the system runs, so \`[RESOLVE strike]\` is written on that Maneuver's own row. On a Talent's row RESOLVE names a Reaction: ...` | a Maneuver's word on a Talent's row |
| `"parry" is a Reaction, so \`[RESOLVE parry]\` is written on the row of the Talent that gives it. On a Maneuver's row RESOLVE names: ...` | a Reaction's word on a Maneuver's row |
| `RESOLVE takes one word: a row is run by one thing, as in \`[RESOLVE strike]\`` | a comma, an `or` or an `and` inside the block (on a Talent's row the example is `[RESOLVE parry]`) |
| `RESOLVE is written on a Maneuver's own row, on the row of the Talent that gives a Reaction, or on the row of a Condition the system runs: it says the system's own code runs that row` | the block on a custom effect |
| `RESOLVE has no colon: write \`[RESOLVE dying]\`` | `[RESOLVE: dying]` (0.49.0). The block is the keyword, a space and the word. When the block without its colon still does not read on that row, the message shows it and says why |
| `\`[RESOLVE dying]\` is written on the Dying row: on a Condition's row the block names that row's own Condition and nothing else. On this row the block is \`[RESOLVE fatigued]\`` | on a Condition's row (0.49.0): another Condition's word. EVERY refusal of the block on a Condition's row ends the same way: with the one block that reads on that row, or with `The system's own code runs nothing for <Name> that its row does not say, so this row takes no RESOLVE block` |
| `"strike" is a Maneuver the system runs, so \`[RESOLVE strike]\` is written on that Maneuver's own row. On this row the block is ...` / `"parry" is a Reaction, so ...` | on a Condition's row: a Maneuver's or a Reaction's word |
| `"<word>" is not something the system runs by a word. On this row the block is ...` / `RESOLVE names the Condition the system's own code runs. ...` / `RESOLVE takes one word: a row is run by one thing. ...` | on a Condition's row: a word no list holds (`[RESOLVE supine]`, `[RESOLVE frightened]`: the system's code runs nothing for those that their rows do not say), an empty block, two words. The empty block in a wrong shape (`[RESOLVE:]`, `[EFFECT RESOLVE]`, `resolve`) ends the same way, after its slip: `RESOLVE has no colon: that is \`[RESOLVE]\`, which still does not read: RESOLVE names the Condition the system's own code runs. On this row the block is \`[RESOLVE dying]\`` |
| `"hidden" is a Condition the system runs, so \`[RESOLVE hidden]\` is written on that Condition's own row of the Conditions sheet; did you mean \`[RESOLVE hide]\`? On a Maneuver's row RESOLVE names: ...` | a Condition's word on a Maneuver's or a Talent's row (0.49.0). The word of that row's own that is a slip away is offered when there is one |
| `<row>: the row has 2 RESOLVE blocks; the block says one thing, that the system's own code runs <Name>, so keep one` | the Conditions build, which stops: two blocks on one Condition's row |
| `conditions: 6 of 16 Conditions the system runs say so with a RESOLVE block (without one, and run just the same: ...)` | the Conditions build's count, every run (0.49.0). No finding, and not on the build report: the block is never required (ruling 565) |
| `WARNING: ... / Conditions: the System column is retired and read by nothing. ... Delete the column` | the converter (0.49.0): a Conditions sheet that still has a System column. It builds, and the column is ignored (ruling 568) |
| `<row>: the Exposed row describes the four Zones' statuses together and carries no lines; an Exposed Zone is the Zone's own. Its cell holds \`[RESOLVE exposed]\`, N/A or nothing` (the same for Critically Hit) | the Conditions build, which stops: anything but its one block on a row that describes four statuses (ruling 569) |
| `SPEED on a Condition's row takes no IF, IFT, FOR or LIMIT: a creature's Speed is worked out with no roll and no attack in hand, so a condition could never hold. Write the line alone, as \`SPEED: -N condition\`, or with \`UNTIL: each round -1\` on a row that takes N` | a condition after `SPEED` on a Condition's row (0.49.0). The line it shows is the one typed, without its condition. When that line carries `-N` and the row takes no N, the `-N` message is said in its place (`\`-N\` is the Condition's own value, and this Condition takes none: ...`), since the line alone would not read there either |
| `"SPEED" is an effect tag, and an effect goes in an EFFECT block with a colon after the tag: write \`[EFFECT SPEED: -N condition]\`` | on a Condition's row (0.49.0): a tag the row reads that is also a feature keyword, written as a block with its EFFECT and its colon lost (`[SPEED -N condition]`, `[CHECK -N condition]`), as `[DEF -N condition]` always was. `[SPEED: -N condition]`, a stray colon and a bonus after it, is told the same on any row (`"SPEED:" begins an effect line, ...`). `[SPEED 6]` and `[SPEED: 6]` are the feature, and are told what they were |
| `<row>: the row has 2 RESOLVE blocks; a row is run by one thing, so keep one` | the build, which stops: two `[RESOLVE ...]` blocks on one row (in a world Item's window the second is marked and does nothing) |
| `<row>: a RESOLVE block is written on a Maneuver's row, or on the row of the Talent that gives a Reaction. An Activity the system runs has no word yet, so take the block out` | the build, which stops: the block on an Activity's or an Endeavor's row |
| `WARNING: <row>: the row is named for Strike and its block says [RESOLVE recenter]; the block is the one read ...` | the build: a row (or a Talent) named for one word that declares another. The block wins |
| `WARNING: <row>: the system runs this row as Recenter ([RESOLVE recenter]), so its MARK line is read by nothing` | the build: a `MARK`, `PERMIT` or `SUBORDINATE` line on a row the system's own code runs |
| `WARNING: [RESOLVE strike]: 2 Basic rows are run as Strike (...); for a character who owns none of them the first stands, so keep one` | the build: two Basic rows to one word |
| `WARNING: <Talent>: [RESOLVE posture] is the general Posture rule, for a Talent of Evade or Guard; this one is filed under Stealth, so it is offered nowhere` | the build: `posture` on a Talent of another Constellation. Under Endure or Awareness it says the Talent is offered there all the same |
| `resolve: 3 of 20 rows the system runs declare it with a RESOLVE block; 17 are still run by their name (...)` | the build's summary, every run: which rows are left to declare. A Root is listed with the Reaction its Training grants, a free Reaction of a Defense as such |
| `resolve: no shipping row is run as: lower the visor, raise the visor, ...` | the build's summary: the words no enabled row declares or is named for |
| `CHECK is written on the Maneuver's own row: it says what that Maneuver rolls. A Talent that needs a roll grants a Maneuver, ...` | a `[CHECK ...]` block on a Talent or a custom effect (0.34.0) |
| `CHECK is written \`[CHECK <Constellation> or <Constellation> vs <Defense> or <Defense>]\`, as in \`[CHECK Athletics vs Evade or Guard]\`` | an empty block; with `: an \`or\` has nothing beside it`, a dangling `or` |
| `"<name>" names no Constellation: CHECK rolls a Skill, a Defense, Melee, Ranged or a Combat Style by the name the trees print, or \`relevant\`` | a name left of `vs` that is no Constellation |
| `"<name>" is a Maneuver: CHECK names the Constellation that is rolled` / `a Lore is each character's own ...` / `Origin is a rank a rule may ask about ...` | a Maneuver, a Lore or Origin left of `vs` |
| `"<name>" is not a Defense: after \`vs\` CHECK names Awareness, Evade, Guard, Endure, or a number; the Threshold of another Constellation is not read yet` | a Constellation that is no Defense right of `vs` |
| `CHECK has one \`vs\`` / `"against": CHECK writes it \`vs\`` / `CHECK names what is rolled before \`vs\`` / `CHECK names a Defense or a number after \`vs\`` | two `vs`; `against` or `versus`; nothing on one side of it |
| `CHECK joins alternatives with \`or\` ... with no comma` / `CHECK has no \`and\`` / `"<name>" is named twice` / `\`relevant\` already means any Constellation ...` | a comma or an `and`; a name given twice; `relevant` beside another name |
| `a Threshold is a whole number from 1 to 60, not <n>` / `a Threshold is a whole number from 1 to 60, with no sign, ..., not <n>` / `after \`vs\` a number stands alone` | a number out of range; a signed or fractional number; a number as one of a choice |
| `a bonus to checks is an effect: write \`[EFFECT CHECK: 1 condition, aid]\`. The check a Maneuver rolls is \`[CHECK Athletics vs Guard]\`, with no colon and no number first` | `[CHECK 1 condition, aid]`: the bonus written as the block, on a Maneuver, a Talent or a custom effect alike |
| `CHECK is an effect tag and takes a colon: write \`[EFFECT CHECK: 1 condition, aid]\`` | `[EFFECT CHECK 1 condition, aid]`, or `check 1 condition, aid` typed as a line: the bonus with its colon lost |
| `"CHECK:" begins an effect line, and an effect goes in an EFFECT block: write \`[EFFECT CHECK: ...]\`; the check a Maneuver rolls has no colon, as in \`[CHECK Athletics vs Guard]\`` | `[CHECK: 1 condition, aid]`: a tag that lost its EFFECT (any effect tag is told to wrap itself; a word that is no tag, such as `[TRAIT: Human]`, or is a feature keyword first, such as `[SPEED: 6]`, is told the keywords) |
| `CHECK is written \`CHECK: <value> <type>, <descriptor>\` ... The check a Maneuver rolls is a block of its own, with no EFFECT and no colon: \`[CHECK Athletics vs Evade]\`` | `[EFFECT CHECK: Athletics vs Evade]`: the block written as the tag |
| `<row>: the row has 2 CHECK blocks; a Maneuver rolls one check, and a choice is written with \`or\` inside the one block` | two `[CHECK ...]` blocks on one row; the build stops |
| `<row>: a CHECK block is written on an Endeavor's row. An Endeavor rolls no check through the system; take the block out` | a `[CHECK ...]` block on an Endeavor; the build stops. On an Activity's row the block is read since 0.41.0 |
| WARNING: `<row>: the CHECK block says "<check>" and the row's Constellation column and Effect read as "<check>"; the block is the one read, so mend whichever is wrong` | a block names a Constellation or a Defense other than the one the row's column and Effect read as |
| WARNING: `<row>: the system runs this Maneuver itself (its own button or method), so its CHECK block is read by nothing` | a block on Strike, Recenter, Reload, Pass or Raise a Shield, or on a Gain Control row the system's code still runs: one with `[RESOLVE gain control]`, or one whose cell has no line that sets the Bind and reads (0.46.0: with a check of its own, such a line and no `RESOLVE` block, a row named Gain Control is run by its cell, and its block is read) |
| WARNING: `<row>: a PERMIT line takes the whole use of this Maneuver, so the check its CHECK block declares is never rolled` | a block beside a `MARK`, `PERMIT` or `SUBORDINATE` line |
| `TRAVEL is written \`[TRAVEL SPEED <full \| double \| half>]\`, as in \`[TRAVEL SPEED half]\`` | an empty `[TRAVEL]` or `[TRAVEL SPEED]` (0.41.0) |
| `TRAVEL has SPEED after it: write \`[TRAVEL SPEED half]\`` | `[TRAVEL half]` |
| `TRAVEL has no colon: write \`[TRAVEL SPEED half]\`` | `[TRAVEL: SPEED half]`: the keyword with a stray colon. With no Travel Speed after it the three blocks that read are printed |
| `"<word>" is not a Travel Speed: write full, double or half, as in \`[TRAVEL SPEED half]\`` / `TRAVEL SPEED takes one word, full, double or half ...` | a word that is no Travel Speed (a number is told that a Travel Speed is a word); two words |
| `TRAVEL SPEED is written on an Exploration Activity's own row: it says how fast a member travels while on that Activity` / `INIT OPTION is written on an Exploration Activity's own row: ...` | either block on a Talent, a Constellation or a custom effect |
| `INIT is written \`[INIT OPTION <Constellation>]\`, as in \`[INIT OPTION Endure]\`: ...` | an empty `[INIT]` or `[INIT OPTION]` |
| `INIT has OPTION after it: write \`[INIT OPTION Endure]\`. The member may roll it for Initiative or keep their usual Constellation; an Activity never fixes one` | `[INIT Endure]`, `[INIT relevant]` |
| `INIT OPTION names one Constellation, as in \`[INIT OPTION Endure]\`: the member's usual Constellation is always the other choice` | `[INIT OPTION Endure or Stealth]`, or a comma |
| `"<name>" is a Maneuver: INIT OPTION names the Constellation a member may roll for Initiative ...` / `"<name>" is a group and has no rank of its own; offer <parent> instead` / `a Lore is each character's own, so no row can name one: write \`[INIT OPTION relevant]\` ...` / `Origin is a rank a rule may ask about ...` / `"<name>" names no Constellation: INIT OPTION names one Constellation by the name the trees print, most often a Skill or a Defense ...` | what follows OPTION is a Maneuver, a group, a Lore, Origin, or nothing the data knows |
| `"INIT" is an effect tag, and an effect goes in an EFFECT block with a colon after the tag: write \`[EFFECT INIT: 1 situation]\`` | `[INIT 1 situation]`: a bonus to Initiative written as the block, on any carrier |
| `"INIT:" begins an effect line, and an effect goes in an EFFECT block: write \`[EFFECT INIT: ...]\`; what an Activity offers for Initiative has no colon, as in \`[INIT OPTION Endure]\`` | `[INIT: 1 situation]`: the tag that lost its EFFECT |
| `what an Activity offers for Initiative has no colon: write \`[INIT OPTION Endure]\`` | `[INIT: OPTION Endure]`, `[INIT :OPTION Endure]`. With nothing after `OPTION` the shape is printed, `[INIT OPTION <Constellation>]`, with the example |
| `what an Activity offers for Initiative is a block of its own, with no EFFECT and no colon: write \`[INIT OPTION endure]\`. \`INIT:\` after EFFECT is a bonus to Initiative, as in \`[EFFECT INIT: 1 situation]\`` | `[EFFECT INIT: OPTION endure]`: the offer written as the bonus tag (Mike's first draft). With nothing after `OPTION` the shape is printed. In the custom effects field and on a Condition's row, which read no block, the tag's own shape is told |
| `"FOR:" is a component, and a component follows a semicolon, not a comma: write \`[EFFECT INIT: 1 situation; FOR: allies]\`` | a component (`IF`, `IFT`, `FOR`, `LIMIT`, `UNTIL`, `VALUE`) written after a comma, on any effect line (0.41.0); the block is printed with its semicolons, and only a comma outside parentheses and quotes is changed |
| `"FOR:" is a component, and a component follows a semicolon, not a comma. With semicolons the line is \`[EFFECT INIT: 1 situation; FOR: allies; LIMIT: 1 check]\`, which still does not read: LIMIT is written \`LIMIT: round\` or \`LIMIT: encounter\`` | the same slip on a line that has another. "write" is said only of a line that reads, so the slip that is left is told with the first |
| `<row>: a TRAVEL SPEED block is written on a Maneuver's row. Only an Exploration Activity has a Travel Speed ...` / `<row>: an INIT OPTION block is written on an Endeavor's row. Only an Exploration Activity offers a Constellation for Initiative ...` | the build, which stops: either block on a row whose Type cell does not say Activity |
| `<row>: the row has 2 TRAVEL SPEED blocks; an Activity has one Travel Speed, so keep one` / `... 2 INIT OPTION blocks; an Activity offers one Constellation for Initiative ...` / `... 2 CHECK blocks; an Activity rolls one check, so keep one` | the build, which stops: a block written twice on an Activity's row |
| `<row>: an Activity's CHECK block names what is rolled and nothing after it, as in \`[CHECK Endure]\`: the GM applies the roll ...` / `<row>: an Activity's CHECK block names one Constellation ...` | the build, which stops: a `vs`, or a choice written with `or`, in an Activity's `[CHECK ...]` block |
| `<row>: an Activity's INIT line is read once, when the encounter begins: LIMIT: is not read on an Activity's row ... ("<line>")` | the build, which stops: an Activity's `[EFFECT INIT: ...]` line with a distance, `FOR: enemies` or `all`, a `LIMIT`, an `IF`, an `IFT` or an `UNTIL`, or one written inside an `[AURA ...]` block (told `an AURA block is not read on an Activity's row ...`) |
| WARNING: `<row>: the TRAVEL SPEED block says "half" and the row's Movement Speed column says "Double"; the block is the one read, so mend whichever is wrong` | a block and the sheet's column disagree. The same is said of `the Activity's CHECK block` (against the Check column, or the row's Constellation column and Effect) and of `the INIT OPTION block` (against the Initiative column) |
| WARNING: `<row>: this line is read on a character who owns the row, and no Talent grants this Activity, so nothing reads it ("<line>"). ...` | a `CHECK`, `SKILL`, `ATK`, `DEF`, `SPEED`, `IMMUNE`, `REROLL`, `IGNORE` or `USE` line on an Activity that no Talent grants |
| `how often a Maneuver's own row may be used is a block with no colon: write \`[LIMIT 1 round]\`. With a colon LIMIT is a component, after an effect and a semicolon, as in \`[EFFECT PERMIT: move; FOR: allies 0; LIMIT: round]\`` | `[LIMIT: round]` (Mike's Pass cell), `[LIMIT:round]` or `[EFFECT LIMIT: round]` on a Maneuver's row (0.44.0). The words typed are kept when they read: `[LIMIT: twice per encounter]` is told `[LIMIT 2 encounter]` |
| `how often a Maneuver's own row may be used is a block with no colon, as in \`[LIMIT 1 round]\`. Of what was typed: "combat" is not a window LIMIT reads: write \`encounter\`, as in \`[LIMIT 1 encounter]\`. With a colon LIMIT is a component, ...` | the same slip with words that do not read (`[LIMIT: 1 combat]`, `[LIMIT: every 2 rounds]`, `[LIMIT: 0 round]`). "write" is said only of the limit that was typed, so the example is shown as an example and the reader's own message follows. With nothing typed (`[LIMIT:]`) the example stands alone |
| `how often a Maneuver's own row may be used is a block in brackets: write \`[LIMIT 1 round]\`` | `limit: round` or `LIMIT 1 round` with no brackets, on a Maneuver's row (with words that do not read: `..., as in \`[LIMIT 1 round]\`. Of what was typed: ...`) |
| `how often a Maneuver's own row may be used is a block of its own, not an effect: write \`[LIMIT 1 round]\`` | `[EFFECT LIMIT 1 round]`: the block wrapped in EFFECT, with no colon typed |
| `after an effect LIMIT is written \`LIMIT: round\` or \`LIMIT: encounter\`. How often the row itself may be used, with a number, another window or \`per target\`, is a block of its own, \`[LIMIT 1 round]\`` | `[EFFECT PERMIT: move; FOR: allies 0; LIMIT 1 round]`: the block's words where the component goes, its colon lost. The colon is offered (`write \`LIMIT: round\``) only for the two words the component reads. Off a Maneuver's row the second sentence is left out |
| `a Condition's row takes no LIMIT: its lines act for whoever has the Condition, every time` | `; LIMIT round` with its colon lost on a Condition's row, which takes no LIMIT with a colon either |
| `with a colon LIMIT is a component: it follows an effect and a semicolon and limits that one line, as in \`[EFFECT IMMUNE: prone; LIMIT: encounter]\`. How often a row may be used is the block \`[LIMIT 1 round]\`, read on a Maneuver's own row alone` / `a Condition's row has no limit to count. ...` | the same three slips on a row that is no Maneuver's (a Talent, a custom effect, a Condition's row). No block reads there, so nothing is offered to write |
| `a LIMIT block is written on a Maneuver's own row: it says how often that Maneuver may be used. After an effect and a semicolon, \`LIMIT: round\` limits that one line` | a `[LIMIT ...]` block on a Talent, a Constellation or a custom effect |
| `LIMIT says how often the row may be used, as in \`[LIMIT 1 round]\`: ...` / `LIMIT names its window: opportunity, round, encounter or day, ...` / `LIMIT names one window: ...` / `in LIMIT the number comes first: ...` / `LIMIT's number is 1 to 99: ...` / `LIMIT takes one limit, since a row has one: ...` / `a limit counted for each creature ends \`per target\`, ...` / `a LIMIT block is the limit alone, and nothing follows it after a semicolon, ...` | the block's shape: empty, no window, two windows, the number after the window, a number out of range, two limits in one block (a comma, `or`, `and`; a comma before `per target` is read), `target` without `per` or a word left hanging at the end (`1 encounter each`), a component after the limit |
| `"turn" is not a window LIMIT reads: write \`opportunity\`, as in \`[LIMIT 1 opportunity]\`` | a near word for a window: `turn` is `opportunity`; `combat`, `fight` and `battle` are `encounter`; `rest` and `night` are `day` |
| `LIMIT reads one number, the uses in one window: a limit over more than one round is not read yet. The nearest that reads is \`[LIMIT 1 round]\`` | `[LIMIT every 2 rounds]`, `[LIMIT 1 2 rounds]`: a window of more than one round has no word yet. The message names the window typed: `[LIMIT every 2 encounters]` is told `more than one encounter` and `[LIMIT 1 encounter]` |
| `"<word>" is not read after LIMIT yet: a limit is a number, then opportunity, round, encounter or day, then \`per target\` when each creature is counted apart, as in \`[LIMIT 1 round]\`` | any other word in the block (`fortnight`, `session`, `minute`) |
| `<row>: a LIMIT block is written on an Activity's row. Only a Maneuver's uses are counted against a limit; take the block out` / `... on an Endeavor's row. ...` | the build, which stops: the block on a row whose Type cell says Activity or Endeavor |
| `<row>: the row has 2 LIMIT blocks; a row has one limit, so keep one` | the build, which stops |
| WARNING: `<row>: a LIMIT block is written on a row the system's own code runs (Strike), and such a row's uses are not counted yet (only Pass's are); nothing reads [LIMIT 1 round]` | the block on a Maneuver the system runs itself, by its `[RESOLVE ...]` block or its name, other than Pass |
| WARNING: `<row>: the row carries a LIMIT block and a LIMIT on its PERMIT line; the block is the row's limit and the one counted, so take \`LIMIT: round\` off the PERMIT line` | both ways of writing the row's limit on one row (`SUBORDINATE` too) |
| WARNING: `<row>: the LIMIT block says "once an encounter" and the row's Frequency cell ("Once per round") reads as "once a round"; the block is the one counted, so mend whichever is wrong` | the block and the sheet's Frequency cell disagree. A Frequency cell with no block beside it is never mentioned |
| `checks: <n> rows declare the check with a CHECK block; <m> still read from the Effect's prose (<names>)` | not an error: which rows are left to declare |
| `"<word>" is not something VISIBLE can check: write a Condition (...), supine, bind, spell, shield, shield raised, rigid, free hand, holding, weapon, ...` | a word section 4's table does not list |
| `"<words>": say how near, as in \`foe adjacent\`, \`foe in reach\`, \`foe in sight\` or \`ally within 30\`` | `foe`, `ally` or `creature` with no distance, or one that is none |
| `VISIBLE joins alternatives with \`or\`, and a condition that must ALSO hold is a second block` / `VISIBLE has no \`and\`` | a comma, a semicolon or an `and` inside the block |
| `"<words>": one \`not\` is enough` / `an \`or\` has nothing beside it` | a doubled `not`; a dangling `or` |
| `"<words>": a Bind's state is neutral, controlling, controlled, as in \`bind, neutral\`` | a word after `bind` that is no state (0.31.0) |
| `"<words>": name the Effect, as in \`effect Taking Cover\`` | the word `effect` with nothing after it (0.31.0) |
| `"<words>": after \`with\` write a Condition (\`creature adjacent with dying\`), a named Effect (\`foe in reach with effect Marked\`) or a Zone's state (\`foe in reach with exposed\`)` | what follows `with` is none of the three (0.31.0; the Zone's state since 0.40.1); a bare name is not read as an Effect there either |
| `"<words>": \`not\` goes in front of the whole condition, as in \`not foe in reach with exposed\` (no foe that near has one)` | `foe in reach with not exposed`, `creature adjacent with not dying`: a `not` after `with` (0.40.1; through 0.40.0 it was told only what may follow `with`) |
| `"<words>": after \`exposed\` name a Zone (head, torso, arms, legs), as in \`exposed legs\`, or nothing for any Zone` / `... after \`critically hit\` name a Zone ..., as in \`critically hit legs\`, ...` | `exposed flank`, `critically hit hard`: the word after is no Zone (0.40.1) |
| `"<words>": an Exposed Zone is no named Effect; drop the word \`effect\`, as in \`[VISIBLE exposed]\`` / `... a Critically Hit Zone is no named Effect; drop the word \`effect\`, as in \`[VISIBLE critically hit]\`` | `[VISIBLE effect exposed]`, `foe in reach with effect critically hit`: a Zone's state takes no `effect` in front (0.40.1). The advice names the Zone that was written (`[VISIBLE critically hit arms]`). A name that only begins with the word, `effect Exposed Nerve`, is a named Effect and is not told this |
| `"<name>" cannot be an Effect's name: ...` | a name that is a word of the grammar (`or`, `not`, `self`, `target`, `none`, a dash), that holds `or` or `and` as a word, or that has a character other than letters, digits, spaces, hyphens and apostrophes (0.31.0) |
| `"<words>": an Exposed Zone is read off the Zone, not as an Effect; only \`[VISIBLE exposed]\` reads it` | `EFFECT(exposed)`, `[EFFECT APPLY: exposed head]` (0.31.0; through 0.40.0 it ended "no line reads it yet") |
| `"<words>": a Critically Hit Zone is read off the Zone, not as an Effect; only \`[VISIBLE critically hit]\` reads it` | `EFFECT(critically hit)`, `[EFFECT APPLY: critically hit]` (0.40.1). Through 0.40.0 the name read as a named Effect that nothing ever put on |
| `"<words>": \`not\` goes in front of the whole condition, as in \`[VISIBLE not effect Blessed]\`; a bonus line has no \`not\` yet` | `effect not Blessed`, `EFFECT(not prone)`: `not` is never part of a name (0.31.0) |
| `"<words>": a Condition's value is not compared yet; write \`fatigued\`, which is any value` | a Condition's name with a number after it, `EFFECT(Fatigued 2)` (0.31.0) |
| `<TAG> has no other party, so IFT: EFFECT(<name>) could never hold; for an Effect of your own write \`IF: EFFECT(<name>)\`` | `IFT: EFFECT(...)` on an INIT or a SPEED line (0.31.0) |
| `<TAG> does not read IFT: EFFECT(<name>) beside IF: CLAIM(...): a claim is asked at the die, before the other party is known` | the two on one line (0.31.0) |
| `EFFECT is written \`EFFECT(<name>)\`, \`EFFECT(<name>, mine)\` or \`EFFECT(<name>, used)\`, as in ...` | an `EFFECT` with no name, an empty part, or three parts |
| `"<word>": the second word is \`used\` (a roll of yours has just used the Effect up) or \`mine\` (you put it there); an Effect a creature has now is written \`EFFECT(<name>)\`` | a second word that is neither |
| `APPLY is written on the Maneuver's own row: it says what using that Maneuver puts on a creature or takes off. A line that READS an Effect goes on a Talent, as in ...` | an `APPLY` or a `REMOVE` on a Talent or a custom effect row (0.32.0) |
| `APPLY names the Effect: a Condition (\`prone\`, \`frightened 2\`) or a name of your own (\`Taking Cover\`), as in ...` | an `APPLY` or `REMOVE` with nothing after the colon |
| `"<word>": after the Effect comes \`self\` (you, and the default) or \`target\` (the creature the Maneuver is used on)` | a second descriptor that is neither; also what `APPLY: 1 situation, prone` is told, since APPLY takes no value |
| `"prone target": a comma goes before \`target\`, as in \`APPLY: prone, target\`` | the comma left out before `self` or `target`; without this the line would read as a named Effect called "prone target" on yourself |
| WARNING: `"frightened two" is read as a named Effect of its own, not the Condition Frightened; for the Condition write \`frightened\`, with a whole number for its value` | a name that BEGINS with a Condition's name: the line reads, as a named Effect, and the build says so in case the Condition was meant |
| WARNING: `<row>: this Maneuver rolls no check, so its APPLY and REMOVE lines that wait on a result (IF: RESULT) never stand; declare the check with a [CHECK ...] block on the row, or drop the IF: RESULT` | an `IF: RESULT` line on a row that declares no check and whose prose names none |
| WARNING: `<row>: this Maneuver is run by the system another way ..., so its APPLY and REMOVE lines apply nothing` | a line on a built-in or on a row another act pays for |
| WARNING: `EFFECT(<Name>): no Maneuver applies an Effect of that name (read by ...); ...` | a named Effect that a line reads and no row's `APPLY` puts on |
| `APPLY on a target lands from the card of the Maneuver's check, so it names the result: add \`IF: RESULT(<degree>)\`, as in ...` | `APPLY: ..., target` with no degree (ruling 321) |
| `APPLY takes one \`IF: RESULT(...)\` (2 given): write one line for each degree` | two degrees on one line |
| `APPLY cannot put on Wounded: the system runs that Condition itself (Wounds, Dying, Spent and Preparing follow what happens to the creature)` | `wounded`, `dying`, `dead`, `spent`, `preparing` after APPLY or REMOVE. Through 0.45.0 the Bind's three were refused here too |
| `APPLY: bound sets the Bind from the card of the Maneuver's check, so it names the result: add \`IF: RESULT(<degree>)\`, as in \`APPLY: controlling; IF: RESULT(success)\` (a line that sets the Bind when the Maneuver is merely used is not read yet)` | `bound`, `controlling` or `controlled` after APPLY with no degree (0.46.0; ruling 510) |
| `"controlling, target": a line that sets the Bind is written from the side of the creature using the Maneuver, with no \`target\`. Seen from that side this is \`controlled\` (the other fighter Controls your weapon)` | a Bind line with `target`. The state is named as the other fighter's side would see it: `controlled, target` is told `controlling`, and `bound, target` is told `bound`. The same is said when the comma before `target` was left out (`controlling target`), where the comma alone would not make the line read |
| `APPLY takes no UNTIL beside Controlling: a Bind lasts until something ends it or changes its state` | `UNTIL:` on a Bind line |
| `"bind, neutral": after APPLY a Bind's state is named by its Condition, \`bound\` (the Bind is neutral); the comma here goes before \`self\` or \`target\`` | `APPLY: bind, neutral`, the way a `[VISIBLE ...]` block asks for the state. `bind, control` and `bind, controlling` are told `controlling`, and `bind, controlled` is told `controlled`. With the comma left out (`bind neutral`, `bind-neutral`) the same is said without the last clause |
| `"bind": after APPLY a Bind's state is named by its Condition: \`bound\` (the Bind is neutral), \`controlling\` (you Control the other fighter's weapon), \`controlled\` (the other fighter Controls your weapon). A row that forms a Bind where there is none is not read yet` | `APPLY: bind` with no state, `bind, target`, `bind target` |
| `REMOVE does not take Controlled off: a Bind has one state at a time, so the line that APPLIES the new state replaces the old one, and this line can go (a row that ends a Bind is not read yet)` | `REMOVE: bound`, `controlling` or `controlled` (ruling 505); with the comma lost (`REMOVE: bound target`) or a number after it (`REMOVE: bound 2`) too |
| `"bind, neutral": REMOVE does not take a Bind's state off. A Bind has one state at a time, so the line that APPLIES the new state replaces the old one, and this line can go` | `REMOVE: bind, neutral` and its like, with the comma or without |
| `"bind": REMOVE does not end a Bind, and does not take its state off. A row that ends a Bind is not read yet; a Bind's state changes by the line that APPLIES the new one` | `REMOVE: bind` |
| WARNING: `"neutral" is read as a named Effect of its own and sets no Bind; a Bind's state after APPLY is named \`bound\` (the Bind is neutral)` | `neutral`, `control`, `bind` with other words (`bind breaker`), or a name that begins with one of the three (`Bound Hands`). The line reads, as a named Effect; it is said in case a Bind's state was meant |
| `<row>: two lines set the Bind on a Success (Controlling and Bound): a Bind has one state at a time, so one result takes one line` | two Bind lines for one result and one version of the Maneuver, waiting on nothing else or on the same thing; the build stops. Two that wait on different ranks are alternatives and are sound |
| `own cell: 1 row is run by its own cell in place of the system's code for the name (Gain Control)` | not a finding: the build's count of the rows that the name gives way for |
| `"prone 2": Prone carries no value; write \`prone\`` | a number after a Condition that has none |
| `REMOVE takes a Condition off whole: write \`REMOVE: frightened\`` | a number after `REMOVE` |
| `APPLY takes no UNTIL beside a Condition with a value: Frightened 2 moves by its own rule` | `UNTIL:` on a numeric Condition (ruling 317) |
| `REMOVE does not take UNTIL` | a window on a `REMOVE` |
| `APPLY is what using a Maneuver does and cannot ride an [AURA ...] block; write it on the Maneuver's row as ...` | an `APPLY` after an aura's ring |
| `COST is written \`COST(<n>)\`, the version of the Maneuver used by its listed cost, as in \`IF: COST(2)\`` / `COST is given twice` | the contents of `COST`: a whole number from 0 to 12, once |
| `after a semicolon the cost is a condition: write \`IF: COST(2)\`, the version of the Maneuver that was used. \`COST:\` at the start of a line is another thing ...` | `APPLY: prone; COST: 2`: the tag's shape where the condition was meant, after `APPLY` or `REMOVE`, the two tags that read the condition (0.37.0). After any other tag `; COST: 2` is told that COST is a tag and begins its own line |
| `` `COST:` raises what a thing costs and is read on a Condition's row for now (the Conditions sheet, as Heedless's `[EFFECT COST: 1; IF: TRAIT(Concentrate)]`); a Talent's or a Maneuver's own change of cost is not read yet `` | a `COST` line on a Talent, a Maneuver or a custom effect (0.37.0) |
| `COST names the trait of what costs more, as in \`[EFFECT COST: 1; IF: TRAIT(Concentrate)]\`; a cost raised for everything is not read yet` / `COST names one trait to a line: ...` / `COST takes one condition, the trait of what costs more ...: a rank or a result is not read on it` | a `COST` with no trait, with two (two `IF: TRAIT(...)`, or `TRAIT(Auditory or Visual)`), or with another condition |
| `"Reach 5" is not a trait's name: one word of letters, digits, hyphens and apostrophes, as in \`[EFFECT COST: 1; IF: TRAIT(Concentrate)]\` (a trait is named without its value: Reach, not Reach 5)` | a `COST` whose trait is more than one word, or ends in a hyphen |
| `TRAIT names one trait, as in \`TRAIT(Fear)\`, not "Concentrate, Manipulate": write a line for each trait` | two traits and a comma inside one `TRAIT(...)`, on any line (0.37.0) |
| `COST: a comma with nothing beside it; COST takes one number, ..., so take the comma out` | `COST: 1,` or `COST: , 1` |
| `COST is written \`COST: <n>; IF: TRAIT(<Trait>)\` ...: the number of extra actions comes first` / `...: a whole number of extra actions first, not "<word>"` / `a cost raised by 0 does nothing` / `a cost made cheaper is not read yet: COST takes a whole number above 0, the extra actions` / `COST raises a cost by 1 to 6 actions: a round has six` | the number of a `COST` |
| `COST takes one number and nothing after a comma yet: a Maneuver named as the target is not read yet. ...` / `COST does not take <component>` | a descriptor after a comma, or `FOR:`, `LIMIT:` and the like, on a `COST` |
| `WARNING: COST with TRAIT(<Trait>): no shipping Maneuver carries the trait "<trait>" outright, so nothing costs more yet (asked by ...)` | not a failure: the line reads and raises nothing. A misspelt trait, or a trait no Maneuver carries written alone |
| `WARNING: COST with TRAIT(<Trait>): only Maneuvers that cost no actions carry the trait "<trait>" (<names>), so nothing costs more yet (asked by ...)` | not a failure: only Activities or Endeavors carry the trait, and they cost no actions |
| `WARNING: COST with TRAIT(<Trait>) does not reach <Name> (<why>), ...: a COST line raises whatever is paid in actions (asked by ...)` | not a failure, and a note since 0.53.0: the things named carry the trait and cost no actions (a Talent with no cost of its own), so there is nothing to raise |
| `WARNING: Recenter: the traits kept for when its row cannot be read (...) differ from the row's (...); update BUILT_IN_TRAITS ...` | not a failure, and Claude's to mend: the row's traits are what the system reads; the kept list only stands in when the row cannot be read |
| `` `CANNOT:` says what a creature cannot use and is read on a Condition's row for now (the Conditions sheet, as Grabbed's `[EFFECT CANNOT: evade]`); a Talent's or a Maneuver's own is not read yet `` | a `CANNOT` line on a Talent, a Maneuver or a custom effect (0.38.0) |
| `CANNOT is written \`CANNOT: <Defense>\`, as in \`[EFFECT CANNOT: evade]\`, or with kinds of movement, as in \`[EFFECT CANNOT: move, step]\`: name the Defense (...) or the movement (...)` / `CANNOT names one Defense to a line: write \`[EFFECT CANNOT: evade]\` and a second line for a second Defense` | a `CANNOT` with nothing after it, or with two Defenses however they are joined (`evade, guard`, `evade or guard`, `evade guard`, `evade/guard`), or `all defenses`, `any Defense`, `both evade`. Since 0.45.0 `all`, `both` and `any` with no Defense beside them name nothing, and get the next row's message |
| `CANNOT names a Defense (...), as in \`[EFFECT CANNOT: evade]\`, or kinds of movement (move, step, crawl, rush, leap, squeeze, or \`movement\` for all six), as in \`[EFFECT CANNOT: move, step]\`: "act" is not read yet. What else a creature cannot do (use Reactions, act at all) has no word yet; "may use only Escape" is \`[EFFECT MUST: escape]\`` | a `CANNOT` in which nothing written is a Defense or a kind of movement (`reactions`, `act`, a Defense misspelt) |
| `CANNOT takes one Defense and nothing beside it: write \`[EFFECT CANNOT: evade]\`` / `CANNOT takes no value and no type, only the Defense or the movement: write \`[EFFECT CANNOT: evade]\`` | a Defense with words beside it (`evade 2`, `use, evade`), or the shape of a bonus line (`CANNOT: -2 situation, evade`, `CANNOT: 1, move`) |
| `CANNOT: a comma with nothing beside it; take the comma out, as in \`[EFFECT CANNOT: evade]\` or \`[EFFECT CANNOT: move, step]\`` / `CANNOT does not take <component>` | `CANNOT: evade,`, or `IF:`, `IFT:`, `FOR:`, `LIMIT:`, `UNTIL:` after a `CANNOT` |
| `a Defense and a kind of movement are separate lines: write \`[EFFECT CANNOT: evade]\` and \`[EFFECT CANNOT: move]\`` | `CANNOT: evade, move` (0.45.0) |
| `"<word>" is not a kind of movement CANNOT reads: the kinds are move, step, crawl, rush, leap, squeeze, or \`movement\` for all six. The line without it is \`[EFFECT CANNOT: move]\`` | a word beside a kind of movement that is neither a kind nor a Defense (`move, run`) |
| `` `movement` is every kind already: write `[EFFECT CANNOT: movement]` `` | `movement` with a kind beside it (`movement, crawl`) |
| `"but" is not read: CANNOT has no word for "all but". List each kind the creature cannot make (move, step, crawl, rush, leap, squeeze, or \`movement\` for all six), as in \`[EFFECT CANNOT: move, step, rush, leap, squeeze]\`, which is every kind but a Crawl` | an excepting word: `all but crawl`, `only crawl`, `crawl only`, `movement except crawl`, `move, step, not crawl` (0.45.0). The word is named and never dropped, since the line without it would forbid the opposite |
| `"moves" is not a kind of movement CANNOT reads: every kind at once is \`[EFFECT CANNOT: movement]\`, and single kinds are listed (move, step, crawl, rush, leap, squeeze), as in \`[EFFECT CANNOT: move, step]\`` | a near word for movement: `all moves`, `moving`, `all movements` |
| `CANNOT takes nothing after a semicolon: kinds of movement are separated by commas, as in \`[EFFECT CANNOT: move, step]\`, and a Defense is a line of its own` / `MUST takes nothing after a semicolon: Maneuvers are separated by commas, as in \`[EFFECT MUST: escape, stand]\`` | a semicolon where a comma belongs: `CANNOT: move; step`, `MUST: Escape; Stand` |
| `` `COVER:` makes the cover a creature has better and is read on a Condition's row for now (the Conditions sheet, as Taking Cover's `[EFFECT COVER: +1]`): it lasts as long as the Condition does. A Maneuver puts that Condition on, as in `[EFFECT APPLY: taking cover; UNTIL: movement or attack]` `` | a `COVER` line on a Maneuver's row (0.47.0), whatever follows it (`COVER: +1; UNTIL: movement or attack` is told the same). On a Talent the message ends "a Talent's own cover is not read yet", on a custom effect "a custom effect's own cover is not read yet" |
| `COVER is written \`COVER: +<n>\`, as in \`[EFFECT COVER: +1]\`: the number of grades the creature's cover is better by` / `...: a whole number of grades, not "<text>"` | a `COVER` with nothing after it, or with something that is no whole number (`one`, `1.5`, `+1 step`, `N`) |
| `"<grade>": COVER takes a number of grades, as in \`[EFFECT COVER: +1]\`. A grade given outright is not read yet: what cover a creature has against an attacker is found or set on the attack` | a grade by its name: `COVER: lesser`, `greater`, `total`, `half` |
| `cover made better by 0 grades does nothing` / `cover made worse is not read yet: COVER takes a whole number above 0, the grades the cover is better by` / `COVER makes cover better by 1 to 3 grades: from Lesser, three reach Total` | `COVER: 0`, `COVER: -1`, `COVER: 4` |
| `COVER takes one number and nothing after a comma, as in \`[EFFECT COVER: +1]\`` / `COVER: a comma with nothing beside it; COVER takes one number, as in \`[EFFECT COVER: +1]\`, so take the comma out` / `COVER takes nothing after a semicolon: it is a number of grades, as in \`[EFFECT COVER: +1]\`, and it acts for as long as the Condition is on the creature` / `COVER does not take <component>` | `COVER: +1, +2`; `COVER: +1,`; `COVER: +1; greater`, and a component word with its colon lost (`COVER: +1; UNTIL movement`: a tag that takes no component says so before a colon is offered, as `CANNOT` and `MUST` do); or `IF:`, `IFT:`, `FOR:`, `LIMIT:`, `UNTIL:` after a `COVER`. All of these on a Condition's row: off it the line is told where it is read |
| `` `MUST:` names the only Maneuvers a creature may use and is read on a Condition's row for now (the Conditions sheet, as Restrained's `[EFFECT MUST: escape]`); a Talent's or a Maneuver's own is not read yet `` | a `MUST` line on a Talent, a Maneuver or a custom effect (0.45.0) |
| `MUST is written \`MUST: <Maneuver>[, <Maneuver> ...]\`, as in \`[EFFECT MUST: escape]\`: name the Maneuver the creature may still use` / `MUST: a comma with nothing beside it; take the comma out, as in \`[EFFECT MUST: escape]\`` / `MUST does not take <component>` | a `MUST` with nothing after it, with an empty place in its list, or with `IF:`, `IFT:`, `FOR:`, `LIMIT:` or `UNTIL:` after it |
| `"<name>" names no Maneuver: MUST names the only Maneuvers the creature may use, by the name each row prints, as in \`[EFFECT MUST: escape]\` (a Reaction Talent or a Posture is no row of a sheet of actions and cannot be named: a creature under a MUST has none)` / `"<Name>" is a Constellation: MUST names the only Maneuvers the creature may use, ...` | a name no row of a sheet of actions has (a Reaction Talent among them), or a Constellation or a Defense |
| `MUST names the Maneuvers a creature may still use, as in \`[EFFECT MUST: escape]\`: "nothing" is not one. A creature that may do nothing at all has no word yet (Pass is always allowed)` / `MUST takes no value and no type, only the Maneuvers: write \`[EFFECT MUST: escape]\`` | `nothing`, `none`, `no actions`, `pass only`; or the shape of a bonus line |
| `MUST takes a comma between Maneuvers: "escape or stand" is written \`Escape, Stand\`, as in \`[EFFECT MUST: escape, stand]\`` | two names the sheets know, joined by `or`, `and`, `/`, `&`, `+` or a space (0.45.0). A name of two words that is one row (`take cover`) is one Maneuver |
| `Pass is always allowed under a MUST and is not written: write \`[EFFECT MUST: Escape]\`` / `Pass is always allowed under a MUST and is not written: name the other Maneuvers the creature may use, as in \`[EFFECT MUST: escape]\`. A creature that may do nothing but Pass has no word yet` | `pass` in the list, beside other names (the line without it is shown) or alone |
| `WARNING: data/conditions.xlsx / Conditions / Restrained: MUST names "Escape", and no sheet of actions has a row of that name now: the creature could use nothing but Pass. Mend the name in the Condition's cell, or add the row` / `..., and that row is an Activity, not a Maneuver: nothing in an encounter uses it, ...` / `..., and that row is not enabled (its Enabled? cell is not Yes): it does not ship, ...` | not a failure, from the build of the pack sources (0.45.0): the Conditions build read the name against the actions of the build before it, and the row has since been renamed, removed or switched off, or it is an Activity or an Endeavor. Mend the name, or the row, then build the Conditions again |
| `WARNING: ... / Conditions: the sheet says what a Condition forbids, so its rows alone decide what stops movement. Through 0.44.0 the system's own code stopped a Prone creature's Move, Step, Rush, Leap or Squeeze; as built Prone no longer stops Leap or Squeeze. Write [EFFECT CANNOT: move, step, rush, leap, squeeze] in the Prone row's Automation cell, or leave it if that is meant` | not a failure: the sheet says a movement word (a `CANNOT` with kinds of movement, or a `MUST`), so the code's own Prone and Supine rules no longer stand, and Prone or Supine stops less than the code did. Asked of what each counts as. Said once for each of the two (0.45.0) |
| `CONDITION LINES NOT READ (a warning in this mode): N lines on M rows did not read.` | not a failure, in the Conditions build and the content loop (0.45.0): each line listed under it is stored on its Condition as an error, does nothing in play and shows in red under the Condition on a sheet's Effects tab; the rest of the row stands. A release still stops on the first of them |
| `WARNING: ... / Conditions: no CANNOT line takes Evade away while Restrained or Grabbed. Through 0.37.0 the system did that in its own code; the row says it now, so as built ... take no Defense away. Write [EFFECT CANNOT: evade] in the Grabbed row's Automation cell ..., or leave it if that is meant` | not a failure: the sheet builds, and Grabbed (or Restrained) takes no Defense away until a line reaches it |
| `WARNING: ... / <Condition>: a CANNOT line on a Condition that takes X takes the Defense away against everyone, not against X alone (which has no word yet)` | not a failure: the line is read for whoever has the Condition, against every attacker. Said of a Defense line alone: a kind of movement has no other party |
| `<TAG> does not take IF: COST(<n>)` | `COST` on any line but an `APPLY` or a `REMOVE`; a bonus line adds "the version of a Maneuver that was used is read by APPLY and REMOVE" |
| `"end": a window's edge is written after APPLY alone; here a giver's window ends as that Opportunity begins and a recipient's as it ends` | `end`, `start` or `begin` in a `GIVE` window or an `ALTER` of a duration |
| `"APPLY" is a tag and begins its own line; one effect per line, ...` | `APPLY:` written as a component of another line (a draft of Coordinated Footwork's did) |
| `IFT: EFFECT(<name>, used) is not read: a used Effect is your own roll's, so it is written \`IF: EFFECT(<name>, used)\`` | the used form after `IFT:` |
| `<TAG> does not take EFFECT(<name>)` | the plain form on a line that is no bonus (IMMUNE, USE, REROLL, MARK, IGNORE, GIVE, ALTER, PERMIT, SUBORDINATE) |
| `<TAG> does not take IF: EFFECT(<name>, used): a used Effect is what a SUBORDINATE line waits for. For an Effect you have now, write \`IF: EFFECT(<name>)\`` | the used form on a bonus line |
| `<TAG> does not read EFFECT(...) beside a FOR that reaches others (an aura's ring is one): ...` | `EFFECT(...)` with `FOR: allies ...`, or inside an `[AURA ...]` block (0.31.0) |
| `IF: EFFECT(<name>) is given twice` | the same name twice after the same prefix; one after `IF:` and one after `IFT:` is fine |
| `X takes nothing in parentheses: it is the bare word X, the creature a Condition is about` | `IFT: X(Tess)`: X names nobody in the cell. It is whoever the Condition is about when the roll is made (0.48.0). The message offers no line: `IFT: X` reads on one kind of row alone |
| `X is the roll's other party (the creature the Condition is about): it is asked after IFT:, never after IF:` | `IF: X`: the prefix is `IFT:` |
| `IFT: X is given twice` | keep one |
| `<TAG> reads IFT: X on the row of a Condition whose Takes is X, where X is the creature the Condition is about; for a creature that has a Condition or an Effect write \`IFT: EFFECT(<name>)\`` | `IFT: X` on a Talent, a Maneuver or a custom effect. There X is nobody: ask what the other creature has. The second half is said only where that form reads: never beside a `FOR` that reaches others, in an aura's block, or beside a claim |
| `<TAG> has no other party, so IFT: X could never hold` | `IFT: X` on an `INIT` or a `SPEED` line, on any carrier |
| `` `-N` is the value of a Condition that takes N, and `IFT: X` the creature of one that takes X: a row takes one or the other, so a line cannot use both `` | `-N` and `IFT: X` on one line of a Condition's row. The message ends with what to do on this row: a whole number in place of N on a row that takes X, the `IFT: X` out on a row that takes N |
| `IFT: EFFECT(Hidden) and IFT: EFFECT(Undetected) could never hold together: ...` | two of Concealed, Hidden and Undetected for one side of one line. A line for each says "either" |
| `ATK does not read IF: EFFECT(Hidden) beside IF: CLAIM(...): ...` | an awareness state of your own beside a claim on an attack line: the claim is asked at the die, and who is Hidden to whom when each defender is known |
| `EFFECT(observed) is not read: ...` | Observed is no Condition, and a line cannot yet ask for none of the three |
| `VISIBLE cannot tell who is <state> to whom, so this block never takes the row off the Maneuvers tab; ...` | a warning, and the block reads: `hidden`, `undetected` or `concealed` in a `[VISIBLE ...]` block, bare or after `with` |
| `` `IFT: X` is the creature a Condition is about, and this Condition is about nobody: put X in the row's Takes cell `` | `IFT: X` on a row whose Takes is blank, `N` or `Zone` |
| `EFFECT(<name>, mine) is not read: <name> is one creature's state to another, asked of the two creatures of the roll, so nobody's doing is asked of it. Take \`, mine\` off` | `mine` beside `hidden`, `concealed` or `undetected`. No line is offered: what is left reads wherever the line already reads `EFFECT(...)` |
| `TRAIT is a feature and is written in brackets: \`[TRAIT Human]\`` | a feature keyword typed as a line, without its brackets |
| `"substitute" is the kind's name, and its tag is USE: write \`[EFFECT USE: Presence, Origin, aid]\`` | a kind's stored name typed as a line (`substitute: Presence, Origin, aid`; 0.21.0): an effect is written with its tag. On a custom effect row the message offers the bare `USE: Presence, Origin, aid`. A feature kind's name is told its keyword, which is not always the name (`initiative: OPTION Endure` is told `[INIT OPTION Endure]`, `sense: ...` is told `[SENSES ...]`; 0.41.0), and a bonus under it is told the tag (`initiative: 1 situation` is told `[EFFECT INIT: 1 situation]`) |
| `USE is an effect tag and takes a colon: write \`[EFFECT USE: Presence, Origin, aid]\`` | a tag typed without its colon (`use Presence, Origin, aid`; 0.21.0); any tag is told the same in its own word (`CHECK is an effect tag and takes a colon: ...` when what follows reads like a bonus; `check Athletics vs Guard` is told its brackets), but `SPEED`, which is a feature keyword first |
| `a [ has no closing ]` | a bracket left open |
| `CHECK is written \`CHECK: <value> <type>, <descriptor>\` ... a signed whole number first` | the value is missing or not a number. `GIVE` is told the same with its own example, `GIVE: 1 situation, chosen; IF: RESULT(success)` |
| `no Talent bonus is untyped; name situation, condition or gear after the value` | the bonus type is missing |
| `write condition, not status: the book renamed the types in v3.3` | the retired type words (circumstance, status, item) |
| `CHECK takes one descriptor, a Constellation or a Maneuver, not N` | two descriptors after the comma |
| `"<word>" is not a Defense: DEF takes evade, guard, endure or awareness, or none for all four` | the descriptor of DEF |
| `ATK takes no descriptor` | ATK, INIT and SPEED name nothing |
| `"<name>" names no Constellation or Maneuver` | the target is misspelt, or the Maneuver's row is not on an action sheet yet (a disabled row still resolves) |
| `"<word>" is not a condition: IF: takes RANK, SEEN, ALLIES, ...` | the word inside IF or IFT |
| `RANK is written \`RANK(<Constellation> <op> <rank>)\`` | the contents of RANK |
| `"<word>" is not a rank: write Untrained, Trained, Expert, Master or Legendary` | the rank word |
| `"<name>" is a group and has no rank of its own; test <parent> instead` | `RANK(Dueling = expert)`: write the parent |
| `"<word>" is not a Degree: write Critical Success, Success, Failure or Critical Failure` | the degree in RESULT |
| `IF(Outcome=...) is only read by a kind that acts after the die (reroll, give)` | a RESULT condition on anything but REROLL and GIVE |
| `"<word>" is not a Threat (...) or a Constellation` | the word after IFT: that is neither |
| `a Threat is written bare: \`IFT: BLOW\`` | `IFT: CHECK(blow)` |
| `<TAG> does not take <component>` | a component the tag has no use for (`IMMUNE does not take IF: CLAIM(...)`) |
| `"<TAG>" is a tag and begins its own line; one effect per line` | two tags in one block |
| `"<part>" is not a component: after the tag come IF:, IFT:, FOR: and LIMIT: (descriptors are separated by commas; a semicolon begins a component)` | what follows a semicolon is none of the four. The words in parentheses are added (0.21.0) when the part has no colon: most often a descriptor that followed a semicolon (`USE: Presence; Origin; aid`). After `GIVE` the list is `IF: and UNTIL:`, after `ALTER` it is `VALUE: and IF:` (0.22.0), so a `PRESERVE:` is not sent looking for a `FOR` |
| `<TAG> does not take UNTIL` / `<TAG> does not take VALUE` | `UNTIL:` after any tag but `GIVE` and `APPLY`, or `VALUE:` after any tag but `ALTER` (0.22.0) |
| `<TAG> does not take UNTIL: a bonus lasts as long as the thing that carries it. How long an Effect lasts is written after APPLY (\`APPLY: Taking Cover; UNTIL: 2 rounds\`), and a Condition's own value drops by \`UNTIL: each round -1\` on its row of the Conditions workbook` | `UNTIL:` after `CHECK`, `SKILL`, `ATK`, `DEF`, `INIT` or `SPEED` on a Talent or a Maneuver (0.39.0) |
| `<TAG> does not take UNTIL: a custom effect lasts as its Duration says (until removed, the next roll, or the encounter), and a count of rounds is not read there yet` | the same on a custom effect row of the Effects tab |
| `UNTIL is a component, not a line of its own: it follows an effect after a semicolon, as in ... A row with no such line to carry it cannot say how its value drops yet` / `<WORD> is a component, not a line of its own: ...` | `[EFFECT UNTIL: each round -1]` or `[UNTIL each round -1]`; any of `IF`, `IFT`, `FOR`, `VALUE` written the same way (0.39.0). `LIMIT` written so is a row's own limit since 0.44.0, and has rows of its own above |
| `<WORD> is a component and takes a colon: write \`<WORD>: ...\`` | `; UNTIL each round -1`: a component with its colon lost. For `LIMIT` the colon is offered only when the word after it is `round` or `encounter` (0.44.0) |
| `UNTIL is given twice` / `VALUE is given twice` | one window, one value |
| `a window is written \`giver opportunity\`, \`recipient opportunity <N>\`, \`<N> rounds\` or \`encounter\`, not "<text>"` | the words after `UNTIL:` on a `GIVE` line, or after `VALUE:` on an `ALTER` of a duration. After `APPLY` the list is longer: `giver opportunity`, `giver opportunity end`, `recipient opportunity`, `recipient opportunity start`, `<N> rounds`, `movement or attack` or `encounter` (0.47.0) |
| `"<text>": write \`UNTIL: movement or attack\`. \`movement\` is any movement of the creature's own (a Step, a Crawl and a Rush included) and \`attack\` any attack it makes` | a near miss of the event window after `APPLY` (0.47.0): `move or attack`, `you Move, Step or Attack`, `movement and attack`, `movement, attack`. One event alone is told `UNTIL: movement` (`move`, `step`, `moving`, and the other kinds of a creature's own movement: `crawl`, `rush`, `leap`, `squeeze`) or `UNTIL: attack` (`strike`) |
| `"<text>": a window that ends when the creature moves or attacks is read after APPLY alone, as in \`APPLY: taking cover; UNTIL: movement or attack\`` | the event window after `GIVE`, or as an `ALTER`'s duration (0.47.0) |
| `"<text>": a round is counted from when the effect goes on, never from the round's start or end: write how many rounds it lasts, as in \`1 round\`` | `round end`, `end of the round`, `round start`, `next round` (0.39.0; rulings 393 and 394) |
| `"<text>": on a Condition's row write \`each round -1\`: its value drops for each round that passes since it went on, never at a round's start or end` | the same on a Condition's own row |
| `"<word>" is not a count of rounds: write a whole number from 1 to 99, as in \`2 rounds\`` / `"<text>" does not say how many: write \`1 round\` or \`2 rounds\`` / `a duration in rounds is written \`<N> rounds\`, as in \`2 rounds\`, not "<text>"` | a count of rounds that is 0, above 99 or missing; anything else with the word `round` in it |
| `` `each round -1` lowers a Condition's own value as rounds pass, and is written on that Condition's row of the Conditions workbook; here write how long it lasts, as in `2 rounds` (beside a Condition with a value APPLY takes no UNTIL at all: that Condition moves by its own row) `` | `each round -1`, or a drop in any other order, after `APPLY`, `GIVE` or as an `ALTER`'s value |
| `on a Condition's row UNTIL says how its value drops as rounds pass: write \`each round -1\` (or \`each 2 rounds -1\`), not "<text>"` | on a Condition's row: anything after `UNTIL:` that reads as no window at all (`forever`, `each turn -1`, nothing) |
| `"<text>": a value that drops is written \`each round -1\` (or \`each 2 rounds -1\`)` / `"<text>" does not say how much it drops: write \`each round -1\`` / `"<text>": the drop is a minus and a whole number from 1 to 9, as in \`each round -1\`` | on a Condition's row: `1 round -1`, `-1 per round`; `each round`; `each round 1`, `each round -10` |
| `<TAG> on a Condition's row reads \`UNTIL: each round -1\`, which lowers the Condition's own value as rounds pass; how long the Condition itself lasts (<the window in words>) is not read on its row yet` | `UNTIL: 2 rounds` or `UNTIL: giver opportunity` on a Condition's own row (ruling 402) |
| `` `UNTIL: each round -1` lowers a Condition's own value, and this Condition takes none: put N in the row's Takes cell `` | the drop on a row whose Takes is not N |
| `<row>: lines <a> and <b>: two lines say different things of how the value drops (UNTIL: each ... on both). A Condition has one value and one clock: keep the UNTIL on one line` | the Conditions build: two lines of one row with different drops (ruling 398). It stops the build |
| WARNING: `<row>: lines <a> and <b>: <N> lines carry the same UNTIL: each ... ; the Condition has one value, so once is enough` | the Conditions build: the same drop written on more than one line. It builds |
| WARNING: `<row>: the system alone puts <Name> on and takes it off, and its value is told to drop as rounds pass (UNTIL: each ...): at 0 the clock would take the Condition off behind the system's own rules for it` | the Conditions build: a drop on one of the ten Conditions the system alone runs (Dying). It builds. Through 0.48.0 this was asked of the System column |
| `"<word>" is not a count of Opportunities: write a whole number from 1 to 9, as in \`recipient opportunity 2\`` | the count in a window |
| `GIVE is written on the Maneuver's own row: it says what a result of that Maneuver's check gives. A Talent changes it with ALTER, as in \`[EFFECT ALTER: Aid.critical-failure; VALUE: nothing]\`` | a `GIVE` in a Talent's cell or on a custom effect row |
| `GIVE says which result of the check gives it: add \`IF: RESULT(<degree>)\`, as in \`GIVE: 1 situation, chosen; IF: RESULT(success)\`` | a `GIVE` with no degree |
| `GIVE takes one \`IF: RESULT(...)\` (<N> given): write one line for each degree` | two degrees on one line |
| `GIVE names what the bonus is to after a comma: chosen (named when the result is given) or a Constellation, as in \`GIVE: 1 situation, chosen; IF: RESULT(success)\`` | a `GIVE` with no descriptor |
| `GIVE takes one descriptor, chosen or a Constellation, not <N>` | two descriptors or more |
| `"<name>" is not a Constellation: GIVE names one, or chosen for one named when the result is given` / `"<name>" is a Maneuver: GIVE names the Constellation the recipient rolls, or chosen ...` | the descriptor of `GIVE` |
| `"<word>" is a scope word; GIVE names one Constellation, or chosen for one named when the result is given` | `rolls`, `checks`, `defenses`, `attacks`, `initiative` or `speed` as the descriptor |
| `"<name>" is a group and its Talents roll the parent; write <parent> instead` | a group as the descriptor of `GIVE` |
| `a Lore is the character's own; write chosen, and the Lore is named when the result is given` | a Lore as the descriptor of `GIVE` |
| `GIVE does not take FOR` / `GIVE does not take LIMIT` / `GIVE does not take IF: SEEN` / `GIVE does not take IF: CLAIM(...)` / `GIVE does not take IFT: TRAIT(...)` | a component `GIVE` has no use for: it takes `IF: RESULT(...)`, `IF: RANK(...)` and `UNTIL:` alone |
| `a give is what a Maneuver's check gives and cannot ride an [AURA ...] block; write it on the Maneuver's row as \`[EFFECT GIVE: 1 situation, chosen; IF: RESULT(success)]\`` | a `GIVE` after the ring's semicolon |
| `an alteration is written \`ALTER: <Maneuver>.<property>; VALUE: <value>\`, as in \`ALTER: Aid.critical-failure; VALUE: nothing\` (<N> descriptors given, 1 wanted: the Maneuver, a dot, the property)` | no descriptor, or a comma in it |
| `"<text>": an alteration names the Maneuver, a dot, and the property it changes, as in \`ALTER: Aid.critical-failure; VALUE: nothing\`` | no dot, or nothing on one side of it |
| `the property "<word>" is not read yet: ALTER reads duration, beneficial-duration, critical-success, success, failure, critical-failure and movement` | a property of a later version (`Aid.beneficial-uses`, `Working Knowledge.proficiency`): told before the Maneuver is looked up |
| `"<value>": a Maneuver's movement is changed to \`step\` in this version, as in \`ALTER: <Maneuver>.movement; VALUE: step\` (a drag within half Speed made as part of the Maneuver is then a Step, for everyone who moves in it)` | any value but `step` on `movement` (`VALUE: choose(Move, Step)`) |
| `"<name>" names no Maneuver` / `"<name>" is a Constellation: ALTER changes what a Maneuver gives, as in \`ALTER: Aid.critical-failure; VALUE: nothing\`` | the name before the dot |
| `ALTER says what the property becomes: add \`VALUE: ...\`, as in \`ALTER: Aid.critical-failure; VALUE: nothing\`` / `VALUE: says what the property becomes, as in \`VALUE: nothing\` or \`VALUE: recipient opportunity 2\`` | no `VALUE:`, or an empty one |
| `"<value>": a result is changed to nothing in this version, as in \`ALTER: <Maneuver>.<property>; VALUE: nothing\`` | any value but `nothing` on a result (`VALUE: no-effect`) |
| `ALTER does not take FOR` / `ALTER does not take LIMIT` / `ALTER does not take IF: CLAIM(...)` / `ALTER does not take IFT: TRAIT(...)` | a component `ALTER` has no use for: it takes `VALUE:` and `IF: RANK(...)` alone. An `IF: RESULT(...)` gets the message above: the property names the degree |
| `an alteration changes the owner's own Maneuver and cannot ride an [AURA ...] block; write it as its own \`[EFFECT ALTER: Aid.critical-failure; VALUE: nothing]\`` | an `ALTER` after the ring's semicolon |
| `PERMIT is written on the Maneuver's own row: it is what using that Maneuver lets another creature do` | a `PERMIT` in a Talent's cell or on a custom effect row |
| `a permission is written \`PERMIT: <what>; FOR: <who> [<N>]\`, as in \`PERMIT: move; FOR: allies 0; LIMIT: round\` (<N> descriptors given, 1 wanted: what is permitted)` | no descriptor, or two (`PERMIT: move, ally`: the ally is said with `FOR`) |
| `"<word>": PERMIT permits a move in this version, as in \`PERMIT: move; FOR: allies 0; LIMIT: round\`` | anything but `move` |
| `PERMIT says who may be permitted: add \`FOR: allies 0\` (an adjacent ally), as in \`PERMIT: move; FOR: allies 0; LIMIT: round\`` | no `FOR:` |
| `PERMIT is for another creature (FOR: allies, enemies, all), not "<who>": nobody needs leave at their own Opportunity` | `FOR: self` or `FOR: self+allies` |
| `PERMIT acts when the Maneuver is used, before any roll: \`IF: RANK(roll ...)\` has no roll to read; name a Constellation, as in \`IF: RANK(Origin >= expert)\`` | the rank rolled on a `PERMIT` |
| `PERMIT does not take UNTIL` / `PERMIT does not take VALUE` / `PERMIT does not take IF: CLAIM(...)` / `PERMIT does not take IFT: TRAIT(...)` / `PERMIT does not take IFT: MARKED` | a component `PERMIT` has no use for: it takes `FOR:`, `LIMIT:` and `IF: RANK(...)` alone |
| `a permission is given when its Maneuver is used and cannot ride an [AURA ...] block; write it as its own \`[EFFECT PERMIT: move; FOR: allies 0; LIMIT: round]\`` | a `PERMIT` after the ring's semicolon |
| `a subordinate Maneuver is written \`SUBORDINATE: <Maneuver>\`, as in \`SUBORDINATE: Aid; IF: EFFECT(Aid, used); LIMIT: encounter\` (<n> descriptors given, 1 wanted: the Maneuver performed; a row that performs two writes two lines, one part to a line)` | no name after `SUBORDINATE:`, or two on one line (`SUBORDINATE: Move, Move`). One part to a line (0.52.0) |
| `"<name>" names no Maneuver: SUBORDINATE names the Maneuver performed, as in \`SUBORDINATE: Aid; ...\`, or one of \`Quick Strike\`, \`Focused Strike\`, \`Move\`, \`Step\` or \`Interact\`` / `"<Name>" is a Constellation: SUBORDINATE names the Maneuver performed, ...` / `<Name> cannot be its own subordinate: name the Maneuver it performs` | a name no row of a sheet of actions has and that is none of the five acts; a Constellation; the row's own name |
| `"<written>" is an Interact: write \`SUBORDINATE: Interact\`, on a line of its own for each item drawn or stowed` | `draw`, `stow`, `draw or stow` and the like after `SUBORDINATE` (0.53.0): the act is named `Interact` |
| `"Strike" names no kind of Strike, and the row's one cost must not buy a Strike that costs more than the row does: write \`SUBORDINATE: Quick Strike\` or \`SUBORDINATE: Focused Strike\`` | `SUBORDINATE: Strike` (0.52.0) |
| `the two-action Strike is the Focused Strike: write \`SUBORDINATE: Focused Strike\`` | `SUBORDINATE: Deliberate Strike`, the code's own word for it (0.52.0) |
| `a Committed Strike is Prepared, and is not performed as part of another Maneuver yet: write \`SUBORDINATE: Quick Strike\` or \`SUBORDINATE: Focused Strike\`` | `SUBORDINATE: Committed Strike` (0.52.0). Not read yet |
| `one part to a line: a row that performs Move more than once writes \`SUBORDINATE: Move\` on a line of its own for each time` | a count beside an act: `Move twice`, `2 Moves`, `3 moves`, `Moves`, `Quick Strikes` (0.52.0) |
| `SUBORDINATE is written on the Maneuver's own row: it is the Maneuver that using that row performs as part of itself` | a `SUBORDINATE` in a Talent's cell or on a custom effect row |
| `SUBORDINATE acts when the Maneuver is used, before any roll of its own: \`IF: RANK(roll ...)\` has no roll to read; ...` / `SUBORDINATE does not take FOR` (and `UNTIL`, `VALUE`, `IF: CLAIM(...)`, `IFT: TRAIT(...)`, `IFT: MARKED`, `EFFECT(<name>)`) | a component `SUBORDINATE` has no use for: it takes `IF: EFFECT(<name>, used)`, `IF: RANK(...)` and `LIMIT:` alone |
| WARNING: `<row>: SUBORDINATE names Shove, whose row is not enabled, so using this row performs nothing and says so; set that row's Enabled? cell to Yes` / `..., and no sheet of actions has a row of that name now, ...` | the build (0.52.0): the Maneuver a line names is on no shipping row |
| WARNING: `<row>: SUBORDINATE names Recenter, which the system runs itself (Recenter), and such a row is not performed as part of another Maneuver yet; using this row spends nothing and says so` / `..., which is paid for another way (its own button or the spell), ...` | the build (0.52.0): the Maneuver named is one the system runs itself, or pays for another way. A Strike, a Move and a Step are written as the acts |
| WARNING: `<row>: SUBORDINATE names Look Again, which performs a part of its own; a part within a part is not read yet, so Look Again is refused when this row is used` | the build (0.52.0): the Maneuver named carries a `SUBORDINATE` line itself |
| `FOR is written \`FOR: <who> [<N>]\`` / `FOR: self takes no range` | the recipients |
| `LIMIT is written \`LIMIT: round\` or \`LIMIT: encounter\`` | the limit |
| `a who is written self, allies, enemies, all or self+allies` | the FOR subject |
| `a range is written <N>ft, as in 15ft` | the feet |
| `"<word>" is not a Condition or Expose` | the IMMUNE descriptor |
| `"<words>": IMMUNE reads \`expose\` with no Zone after it, as in \`IMMUNE: expose\`: an Expose that does not land, whichever Zone it names` | `IMMUNE: exposed head` (0.40.1). `IMMUNE: exposed` alone still reads, as Expose |
| `"<words>": a Critically Hit Zone is read off the Zone and nothing prevents it by name; only \`[VISIBLE critically hit]\` reads it` | `IMMUNE: critically hit`, `IMMUNE: Critically Hit: Arms` (0.40.1). A Talent that prevents Off-Guard prevents the Torso's Critical Hit effect with it |
| `` `IMMUNE: TRAIT(...)` is read on a Condition's row for now (the Conditions sheet, as Blinded's `[EFFECT IMMUNE: TRAIT(Visual)]`); a Talent's immunity to a trait is not read yet `` | `IMMUNE: TRAIT(...)` on a Talent, a Maneuver or a custom effect (0.35.0) |
| `IMMUNE names one trait to a line: write \`[EFFECT IMMUNE: TRAIT(Visual)]\` and a second line for a second trait` / `TRAIT(...) names a trait` / `"<name>" is not a trait's name: one word ...` | two traits in one `TRAIT(...)`, or two `TRAIT(...)` on one line; an empty one, or the bare word `trait`; a name of two words (`Reach 5`, `visual effects`) or with a mark in it |
| `on a Condition's row IMMUNE names a trait, as \`[EFFECT IMMUNE: TRAIT(Visual)]\`; immunity to a Condition or an Expose is not read on a Condition's row yet` | `[EFFECT IMMUNE: prone]` or `expose` on a Condition's row |
| `` `IMMUNE: TRAIT(...)` takes nothing after it on a Condition's row yet (no IF:, IFT:, FOR: or LIMIT:): the line acts for whoever has the Condition, so it is written alone `` | `LIMIT:`, `FOR:`, `IF:` or `IFT:` after `IMMUNE: TRAIT(...)` |
| `"<word>" is not a terrain kind: write Mud, Shallow Water, ...` | a kind not in the Difficult terrain behavior's list |
| `a substitution is written \`USE: <Attribute>, <Constellation>, <Maneuver>\`, as in \`USE: Presence, Origin, aid\`` | a `USE` with no descriptor; with one alone the message ends `(1 descriptor given, 3 wanted)` |
| `USE takes three descriptors, the Attribute, the Constellation and the Maneuver, not <N>: \`USE: Presence, Origin, aid\`` | four descriptors or more |
| `the Attribute is missing: USE takes three descriptors, as in \`USE: same, <first>, <second>\` to keep the check's own Attribute (might, agility, wits or presence names another)` | two descriptors, the first of them no Attribute word |
| `the Constellation is missing: USE takes three descriptors, as in \`USE: <first>, same, <second>\` to keep the check's own Proficiency Bonus` | two descriptors, an Attribute and a Maneuver |
| `a term is missing: USE takes three descriptors, and same twice swaps nothing; name the Attribute, the Constellation, or both, as in \`USE: Presence, same, <Maneuver>\` or \`USE: same, Origin, <Maneuver>\`` | two descriptors, `same` and a Maneuver (`USE: same, aid`): a second `same` would swap nothing |
| `the Maneuver is missing: USE never means every check; name the Maneuver whose check is swapped third, as in \`USE: Presence, Origin, aid\` (write same for a term the check keeps)` | two descriptors, the Attribute and the Constellation: the check was left off; also two descriptors ending in `same`, which the third place never takes |
| `"<descriptor>": the Attribute and the Constellation are two descriptors with a comma between them, as in \`USE: Presence, Origin, aid\`` | a `+` between the two terms, as the Talent's prose has it (`USE: Presence + Origin, aid`) |
| `USE takes no value: it names the terms a check is made with, \`USE: <Attribute>, <Constellation>, <Maneuver>\`, as in \`USE: Presence, Origin, aid\`; a bonus is \`CHECK: 1 condition, aid\`` | a number first (`USE: 1 condition, aid`): `USE` is no modifier tag |
| `"<word>" is not an Attribute: write might, agility, wits or presence, or same to keep the check's own` | the first descriptor of `USE` |
| `\`roll\` is RANK's word; in a USE line write same for a term the check keeps` | `roll` as the first or the second descriptor of `USE` |
| `\`USE: same, same\` swaps nothing: name the Attribute, the Constellation, or both, as in \`USE: Presence, Origin, aid\`` | both terms kept |
| `"<word>": a flat Proficiency Bonus is not read yet; the second descriptor is the Constellation whose Proficiency Bonus is borrowed, or same` | a rank word or a number as the second descriptor (`trained`, `+3`): not built, section 7 |
| `"<word>" is an Attribute, and the first descriptor is where it goes; the second is the Constellation whose Proficiency Bonus is borrowed, or same` | an Attribute word as the second descriptor |
| `"<name>" is not a Constellation: a Maneuver has no Proficiency Bonus to borrow` | a Maneuver as the second descriptor |
| `"<name>" is a group and has no rank of its own; borrow <parent> instead` | a group as the second descriptor (`USE: Presence, Archery, aid`): write the parent |
| `a Lore is the character's own; a substitution cannot borrow it` / `a Lore is the character's own; a substitution cannot name it` | a Lore as the second or the third descriptor |
| `same keeps one of the first two terms; the third descriptor names the Maneuver whose check is swapped, as in \`USE: Presence, Origin, aid\`` | `same` as the third descriptor |
| `"<word>" is a scope word, and USE never means every check: name the Maneuver whose check is swapped, as in \`USE: Presence, Origin, aid\`` | `rolls`, `checks`, `defenses`, `attacks`, `initiative` or `speed` as the third descriptor |
| `"<word>" is a Defense: its Threshold and its roll against an attack are never substituted; name the Maneuver that rolls it` | a Defense as the third descriptor |
| `"<name>" is a Constellation: USE reads a Maneuver's check in this version, as in \`USE: Presence, Origin, aid\`; a Constellation's own checks are not read yet` | a Constellation as the third descriptor: not built, section 7 |
| `USE does not take FOR` / `USE does not take IF: SEEN` / `USE does not take IF: ALLIES(...)` / `USE does not take IFT: <Threat>` / `USE does not take IFT: MARKED` / `USE does not take IF: CLAIM(...)` / `USE does not take IFT: TRAIT(...)` | a component `USE` has no use for: it takes `IF: RANK(...)` and `LIMIT:` alone. `IFT: CHECK(...)` is told `IFT: <Threat>`, and an `IF: RESULT(...)` gets the reroll message above |
| `a substitution is the owner's own roll and cannot ride an [AURA ...] block; write it as its own \`[EFFECT USE: Presence, Origin, aid]\`` | a `USE` after the ring's semicolon in an `[AURA ...]` block |
| `"<name>" is not a Maneuver: a [MANEUVER ...] names a row of a sheet of actions (a data/actions_*.xlsx workbook)` | the Maneuver's row is missing, or (the build) not enabled. Through 0.40.0 the message named one workbook, which no longer exists |
| `"<name>" is not a Constellation` | `[<name> trained]` names no Constellation; the same words answer a `RANK(...)` or the second descriptor of a `USE` that names none |
| `[<name> expert]: a Root is Trained; nothing grants Expert at creation` | only `trained` reads |
| `POINT is written \`[POINT <N> <Scope> [different]]\`` / `"<word>" is not a grant scope: write Opening, Calling, Skill, Lore, Defense, Combat Style or Comet` | the point block |
| `SPEED is written \`[SPEED 6]\` ... or \`[SPEED +1]\`` / `VIGOR is written \`[VIGOR 8]\` ... or \`[VIGOR opening 12]\`` | the chassis blocks |
| `REACH is written \`[REACH 2]\` (the Natural Reach in feet) or \`[REACH +1]\` (an adjustment), not "<text>"` / `an adjustment of 0 does nothing` | a `[REACH ...]` block that is no number, or `[REACH +0]` (0.30.0) |
| `"<word>" is not a Size: write Tiny, Small, Medium, Large, Huge or Gargantuan` | the Size block |
| `AURA is written \`[AURA <N> <who>]\`` | the ring block |
| `[AURA ... visible]: every ring is preview-only and the Auras window shows one; drop the word` | drop `visible` |
| `"N" is a Condition's own value and is written on that Condition's row of the Conditions workbook, as in \`DEF: -N condition\` on Frightened; here write a whole number` | `-N` on a Talent, a Maneuver or a custom effect (0.33.0) |
| `\`-N\` is the Condition's own value, and this Condition takes none: put N in the row's Takes cell, or write a whole number` | `-N` on a row of the Conditions workbook whose Takes is not N |
| `<TAG> is not read on a Condition's row yet: a Condition's lines are CHECK, SKILL, ATK, DEF, INIT, SPEED, IMMUNE, COST, CANNOT, MUST, COVER` / `a Condition's row takes \`[EFFECT ...]\` lines (CHECK, SKILL, ATK, DEF, INIT, SPEED, IMMUNE, COST, CANNOT, MUST, COVER) and, for a Condition the system runs, its own \`[RESOLVE ...]\` block; this block is not read on a Condition's row yet` | another tag, or another feature block, on a Condition's row |
| `SKILL takes no descriptor: to name a Constellation or a Maneuver write \`CHECK: 1 situation, stealth\`` | a target after `SKILL` (0.36.0) |
| `for checks that are no attack and no Defense write the tag: \`SKILL: 1 situation\`` | `skill` or `skill checks` written as the target of a `CHECK` |
| `"<word>" is a scope word; CHECK takes a Constellation or a Maneuver, or no descriptor for every roll and Threshold (SKILL, ATK, DEF and INIT are the narrower tags)` | `rolls`, `checks`, `attacks`, `defenses` or `initiative` as the target of a `CHECK` |
| `... / Conditions: sheet needs Condition and Effect columns. Since 0.35.0 Effect is the rules text ... and Description is its one line of flavor: head the rules column Effect` | the Conditions sheet has no Effect column: the build stops, and does not guess which text a lone Description holds |
| `WARNING: ... / Conditions / <Name>: no Effect; players will read nothing for this Condition` | not a failure: a row with an empty Effect cell (an empty Description, the flavor line, is never said) |
| `WARNING: the roster's conditions block and assets/conditions.json disagree; run the Conditions build ...` | the two are written together, and one is from an older build: run `node assets/build_all.mjs --conditions` |
| `<TAG> on a Condition's row does not take <component> yet: the line acts for whoever has the Condition, and may ask only about the attack it answers (IFT: RANGED, MELEE, BLOW, BLAST, BLIGHT, BEGUILEMENT, TRAIT(...))` | `IF: RANK(...)`, `FOR:`, `IF: ALLIES(...)`, `IF: SEEN`, `LIMIT:`, `IF: CLAIM(...)`, `IFT: MARKED` or `EFFECT(...)` on a Condition's row |
| `NEW CONDITION: "<Name>" is made by its row (the system has no Condition of that name). If it is a slip for another row's name, mend the row.` | not a failure: a row of the Conditions workbook that names no Condition the system has makes one. Printed every build, so a typo in a name is seen at once |
| `... / Conditions: no row for <names>. Every Condition the system has needs its row: the workbook is the only source for what a Condition says` | a row the system needs was deleted or renamed; put it back |
| `... / Conditions / <Name>: Includes says "against X", and this Condition's Takes is not X: there is no creature for X to be` | set Takes to X, or drop `against X` |
| `... / Conditions / <Name>: X counts as says "<names>", and this Condition's Takes is not X: there is no creature for X to be` | the `X counts as` cell is filled on a row that is about nobody. Put `X` in its Takes cell, or empty the cell. Stops the build (0.48.0) |
| `"<Name>": X counts as "<Other>", which is no Condition` / `"<Name>": X cannot count as <Name> itself` | the `X counts as` cell names Conditions by the Condition column, comma separated, and never the row's own. Stops the build |
| `WARNING: ... / Conditions / <Name>: X counts as is not read on this row yet: it is read on the Concealed, Hidden and Undetected rows, where X is the creature that does not see you` | not a failure: the cell is kept and does nothing (ruling 558). If the row should make X count as something, say so |
| `WARNING: ... / Conditions / <Name>: the <Family> row describes the four Zones' statuses together, and its X counts as is read by nothing; ...` | Exposed and Critically Hit carry no lines and no `X counts as`: empty the cell |
| `"<Name>" would be read as the Condition "<Other>" wherever a cell names it: the two names differ only by a mark; rename the row` | a row whose name is another Condition's but for an apostrophe or the like |
| `"<Name>" includes "<Other>", which is no Condition` / `"<Name>" includes itself` / `two rows describe the Condition "<Name>"` / `"<Name>" cannot name a Condition: the word already means something else where a Condition is read` / `"<Name>" cannot name a Condition: Critically Hit is the system's own, and ONE row named Critically Hit describes its four statuses (Head, Torso, Arms, Legs)` (the same for Exposed; 0.40.1) / `"<Name>": only the system's own Conditions take a Zone (Exposed, Critically Hit)` | a row the registry cannot take; nothing is written. (`"<Name>" is marked System, and the system knows no Condition of that name` went with the System column in 0.49.0) |
| `WARNING: ... / Conditions / <Name>: lines 1 and 2 both reach Defenses; lines 2 and 3 both reach attacks. A Condition counts once on a roll, so only the stronger of two such lines applies there; a bare CHECK reaches every roll and Threshold, so a line of the same size beside it can go` | not a failure: two lines of one row, of one sign, reach one roll. Since 0.36.0 only the stronger counts there (through 0.35.1 both did, and the warning said so). The last clause is printed only when one of the lines is a bare `CHECK`: two narrower lines each still count where the other does not reach (a `SKILL` line does not reach the default Initiative, so an `INIT` line beside it is not spare) |
| `WARNING: CHECK with IF: RANK(roll ...) is not read on a Defense yet: ... For checks alone write SKILL` / `WARNING: DEF with IF: RANK(roll ...) is not read on a Defense yet: ...` | not a failure: a line that reaches Defenses asks about the roll's own rank, and a Defense's number is read with no roll in hand. The line counts on checks, attacks and an Initiative rolled with a Skill (a `DEF` line never counts). Write `SKILL` if the bonus is for checks (0.36.0) |
| `CONDITION ERRORS (nothing written)` / `CONDITION ERRORS (a warning in content mode)` | the Conditions workbook did not read: `assets/conditions.json` and the roster's `conditions` block are left as they were. Since 0.45.0 a line that cannot be read stops only a release; in the Conditions build and the content loop what stops the sheet is a fault in its structure (a Condition the system needs with no row, a name a cell cannot write, `against X` on a row that takes no X). The lines that did not read are listed under the same banner, so one run says all of it |
| `WARNING: TRAIT(<Trait>): no shipping weapon, Maneuver, attack or Talent carries the trait "<trait>" yet (asked by ...); the rule holds once one is authored` | not a failure: a trait named after `IFT:` or in `IMMUNE: TRAIT(...)` that nothing carries. Often a slip of the pen (`TRAIT(Visaul)`); else the rule waits for something authored with that trait |
| `<Ancestry> / <Root>: the Root carries no [VIGOR n] block, so the Ancestry has no Vigor per level and cannot be built. ...` | the build, which stops (0.40.0): an Ancestry's Root is the only source of its Vigor, since no `_Tree Index` column says it any more |
| `WARNING: <Ancestry> / <Root>: the Root carries no [SIZE ...] block; Medium is assumed (write [SIZE Medium] to say so)` / `... no [SPEED n] block; a Speed of 6 ft is assumed (write [SPEED 6] to say so)` | not a failure: write the block so the sheet says it |
| `WARNING: <Culture> / <Root>: the Root states no [LANGUAGE ...] block, so the Culture grants no language. ...` | not a failure: write `[LANGUAGE Common, Serrovine]` on the Root |
| `<tree> / <Root>: the Root carries [<KEYWORD>] 2 times; one states the fact` | a chassis block written twice on one Root |

## 9. Refused since 0.17.0: the 0.13.0 operators

A line in the 0.13.0 shape, `kind: <arg>, <arg>, ... [, <OPERATOR>(...)]`, is refused with one
error naming this section. Its operators, and the component each became:

| operator | component since 0.16.0 |
|---|---|
| `IF(<Constellation>=<Rank>)`, `IF(Rank=<Rank>)`, `IF(Trait=<Trait>)`, `IF(Outcome=<Degree>)` | `IF: RANK(...)`, `IF: RANK(roll ...)`, `IFT: TRAIT(...)`, `IF: RESULT(...)` |
| `FOR(<Who>[, <N>ft])` | `FOR: <who> [<N>]` |
| `WHILE(<Who><op><N>[, <N>ft])` | `IF: ALLIES(<op><N>[, <N>])` (ENEMIES, ALL) |
| `AGAINST(<Threat>)`, `AGAINST(<Constellation>)` | `IFT: BLOW` (BLAST, BLIGHT, BEGUILEMENT, MELEE, RANGED), `IFT: CHECK(...)` |
| `SEEN` | `IF: SEEN` |
| `FIRST(round)` | `LIMIT: round` |
| `ONCE(encounter)` | `LIMIT: encounter` |
| `CLAIM(<text>)` | `IF: CLAIM(<text>)` |
| `MARKED` | `IFT: MARKED` |
| `DIFFERENT` | `[POINT N <Scope> different]` |

And the old kind lines: `bonus: +1, Condition, Aid` is `[EFFECT CHECK: 1 condition, aid]`; `bonus:
+1, Situation, Defenses` is `[EFFECT DEF: 1 situation]`; `bonus: +1, Situation, Attacks` is
`[EFFECT ATK: 1 situation]`; `prevent: Prone` is `[EFFECT IMMUNE: prone]`; `grant: 1, Skill` is
`[POINT Skill]`; `aura: 15ft, allies` is `[AURA 15 allies]`. The old aura line's last word, which
showed a ring to everyone, became nothing: every ring is preview-only since 0.17.0. Since 0.40.0
that word is the keyword of the `[VISIBLE ...]` block alone (section 2).

## 10. The grammar's own history

- **0.9.0** (2026-10-03): the framework; one rule per line, `kind: arguments`, no kinds.
- **0.10.0**: `bonus: <value> <Type> to <Target> [if <Constellation> is <Rank>]`, prose connectives.
- **0.13.0** (2026-11-05): the operator grammar, Mike's direction ("logical operands and
  grammatical shortcuts"); `bonus` rewritten to it and the 0.10.0 prose form retired; `grant`,
  `aura`, `prevent`; the operators `IF`, `FOR`, `WHILE`, `AGAINST`, `FIRST`, `ONCE`, `DIFFERENT`,
  `VISIBLE`.
- **0.14.0** (2026-11-05): `SEEN` and `IF(Trait=<Trait>)`, for the Torchbearer Human's Rally Aura;
  a `Traits` column on tree sheets.
- **0.15.0** (2026-11-05): the two Cultures' eight Talents. `CLAIM(<text>)` and the arm pin, `MARKED`
  with the `mark` kind, `reroll` with `IF(Outcome=...)`, `AGAINST(<Constellation>)` and the check
  that reads a target's Threshold, `Speed` as a bonus target, `ignore: Terrain` with the Difficult
  terrain region behavior.
- **0.16.0** (2026-11-05): the grammar in Fantasy Grounds' shape, Mike's direction: feature lines in
  brackets and effect lines of tags and components; the chassis facts as feature lines on the Root
  and the index columns retired; Talent Maneuvers as rows granted by `[MANEUVER X]` with
  `@Maneuver[X]` in the Effect; Trained Roots as `[X trained]`; Character Effects with the On / Skip
  / Off switch and custom effect lines. The 0.13.0 form read one more release with a warning.
- **0.17.0** (2026-11-05): every line in brackets, Mike's question answered in FG's own form: an
  effect line is `[EFFECT ...]`, a bare line in a cell reads one more release with a warning; the
  0.13.0 form refused; `visible` retired from `[AURA ...]`, every ring preview-only until shown;
  this document as the Automation Grammar journal in the Rules compendium with section 0 as its
  first page; claim lines on the Effects tab with Apply to next roll.
- **0.18.0** (2026-11-05): an AURA block carries its effect after a semicolon, the ring as the
  effect's FOR (Mike: the Rally Aura said "15 feet, allies" twice); the bare effect line in a cell
  and the `visible` word refused, as promised; the terrain kinds a roster block (section 3's
  vocabulary is the block's names); a Lore named the moment it is Trained.
- **0.18.1** (2026-11-05): the code review's fixes, no new word. A `]` inside a condition's
  parentheses no longer ends the block; the retired-form test looks for the 0.13.0 operators alone
  (`VISIBLE` and `DIFFERENT` were never a tag line's, and a descriptor ending in one was refused
  for the wrong reason); a mark the resolving client cannot write is relayed to one that can; a
  Skip is spent at the event, never by a render; a ticked claim on a one-roll custom effect spends
  the row too; a removed row takes its armed flag with it; a terrain kind picked on a region brings
  the roster row's cost.
- **0.21.0** (2026-11-10): the `USE` tag and the `substitute` kind, from Mike's Cooperative Instinct
  ("you may use Presence + Origin proficiency in place of the Attribute and proficiency normally
  used for that Aid check") and his own cell, written before the kind existed: `USE: <Attribute>,
  <Constellation>, <Maneuver>`, exactly three descriptors, `same` for a term the check keeps
  (ruling 215). It replaces a check's two base terms and nothing else (216); the rank recorded,
  which every other rule's `RANK(roll ...)` reads, is the rank rolled (217); it is offered in the
  roll dialog, ticked when the whole total is strictly higher, one to a roll (218), only from the
  Maneuver's own Item, and only a Maneuver may be named (219); checks only, characters only (220);
  the `substitutions` hook point, the fifth, defined with the kind (221). A bonus to a Maneuver
  reaches a check rolled with a Defense Constellation from that Maneuver's Item (222). A `USE`
  line has On / Skip / Off on the Effects tab. Fixed on the way, no new word: a roll dialog that
  rebuilt the roll dropped the marks of the boxes the player left ticked (an armed claim was not
  spent, a one-roll custom effect not removed); a kind's own name typed as a line (`substitute:
  ...`) is told its tag rather than "is a feature", a tag typed without its colon is told the
  colon, and a part after a semicolon that has no colon is told that commas separate descriptors.
  The release carries the kind alone: Cooperative Instinct is on Mike's Human sheet in progress,
  and no shipped cell uses `USE` yet.
- **0.22.0** (2026-11-14): the `GIVE` and `ALTER` tags, the `give` and `alter` kinds and the
  `UNTIL:` and `VALUE:` components, from Mike's question about Patient Assistance and Sure
  Assistance ("Do we have automation grammar that allows for this?"). It did not, because Aid's own
  result was prose on the card; so Aid's result is written first, on Aid's row, and the two Talents
  change it. `GIVE: <value> <type>, chosen | <Constellation>; IF: RESULT(<degree>)` on the
  Maneuver's own row, the first line that holds for a degree its result (ruling 223); the windows
  `giver opportunity`, `recipient opportunity <N>` and `encounter` (224); `ALTER:
  <Maneuver>.<property>; VALUE: <value>` in the shape Mike drafted, six properties read and every
  other refused as not read yet, his `PRESERVE:` dropped because an alteration leaves the rest
  alone (225); given by a button on the card, to a character the giver names, for a Constellation
  named then (226); one pending result of a Maneuver to a recipient, used by the next roll with
  the Constellation and never part of a Threshold (227); the window counted from the press, on the
  result itself (228); the `gives` hook point, the sixth, and the give's three answers as a
  triggered moment (229); the Effects tab's pending results, read-only, the bin the GM's (230).
  `RESULT(...)` is read by `GIVE` as well as `REROLL`. The release carries the kinds alone: Aid's
  row and the two Talents are on Mike's sheets in progress, and no shipped cell uses either tag yet.
- **0.24.0** (2026-11-14): the `PERMIT` tag and the `permit` kind, and `ALTER`'s seventh property,
  `movement`, from Mike's question about Coordinated Footwork ("would you recommend changing the
  effect of this Talent, or programming in the additional automation grammar?"). Neither, until
  Move Together itself was automated; so Move Together is written first, on its own row, and the
  Talent changes it. `PERMIT: move; FOR: allies 0; LIMIT: round` (ruling 239), the ally said with
  the grammar's existing `FOR`; a permitted Move is one drag, in the Opportunity the Maneuver was
  used in, paid by the mover (240); the user pays at the click and their own next drag is that
  Move (241); inside the Maneuver a drag is a Move however short, and `ALTER: <Maneuver>.movement;
  VALUE: step` lets a short one be a Step for both (242); nobody, yourself, a non-ally and a second
  use in the round refuse, the other requirements warn (243); one record on the user, read by the
  other client, no copy and no relay (244). No new hook point: `permit` answers `use`, whose
  answer may now carry warnings and a LIMIT to file. The release carries the kind alone: Move
  Together's row and the Talent are on Mike's sheets in progress.
- **0.25.0** (2026-11-15): the `SUBORDINATE` tag and the `subordinate` kind, the `EFFECT(<name>,
  used)` condition, and `ALTER`'s eighth property, `limit`, from Mike's question about Reciprocal
  Effort's cell. Nothing could be typed there until Pay It Forward itself was automated, so it is
  written first, on its own row. The Subordinate Maneuver rule is his ("any time a maneuver says
  to perform another maneuver as part of it, it is at the original maneuver's listed cost"), and
  so is the tag word (ruling 245); the subordinate's own use is the Maneuver, under the parent's
  name, and nothing is spent until its roll is made (246); named Effects, his Fantasy Grounds
  idea, in two steps by his choice, step one being the Effect a roll leaves when it uses up a
  bonus another creature gave (247); "immediately after that check" read as the rest of that
  Opportunity (248); no trigger and a second use refuse, and the recipient is anyone but you
  (249, both his); `ALTER: <Maneuver>.limit` replaces a limit and never adds a use, for
  `SUBORDINATE` and `PERMIT` alike (250); the row and a button on the card of the roll that used
  the bonus up are two doors to one path (251). No new hook point: `subordinate` answers `use`
  and `card`, whose offers are now drawn on Attack and Defense cards too. The release carries the
  kind alone: Pay It Forward's row, Aid's `GIVE` lines and Reciprocal Effort's cell are Mike's to
  add.
- **0.28.0** (2026-11-15): the block that says when the Maneuvers tab lists a row (its keyword
  is `VISIBLE` since 0.40.0), and its kind, from Mike's
  screenshot of the Maneuvers tab ("Many actions that should unavailable based on the situation
  are there ... if you are not Prone or Supine, you cannot Stand"). The tab lists only what applies
  and a button shows the rest (ruling 281); the conditions are written in the sheets, on the
  Maneuver's own row, his choice, with the five Maneuvers the system runs carrying theirs in code
  (282); a word is true, false or cannot be told, and a row is left out only when the system knows
  (283); also left out, by his choice: the wrong mode (284), a cost that cannot be paid (285) and
  anything but a Reaction outside the Opportunity (286); what the system can see of hands and of
  who is near (287); Favorites on the character, first and never left out (288); nothing is
  refused, the list is a view (289). A feature block, not an effect: no tag, no hook point, no
  switch on the Effects tab. Fixed on the way: a feature keyword wrapped in `[EFFECT ...]` is told
  its own block. The release carries the kind alone: the blocks in section 5 are Mike's to paste.
- **0.29.0** (2026-11-15): three new words for `[VISIBLE ...]`, from Mike's question of how to
  write Strike's cell ("I can foresee many situations in the future where we need some sort of 'if
  you can see an ally' or 'if you can see an enemy'", and "For a ranged weapon, it must also be
  loaded"): `foe in sight` with `ally` and `creature` (ruling 296), `weapon loaded` with `ranged
  weapon loaded`, and `weapon unloaded` (rulings 290 to 293: loading is tracked on the weapon, a
  Strike in an encounter uses a shot, an empty weapon warns and goes on, Reload loads for the
  weapon's own cost). `weapon` with no trait named is a held object and never the Unarmed Strike
  every character now has (294). Reload joins the Maneuvers the system runs, so its block is in
  code and the one printed with 0.28.0 is withdrawn; Strike's cell is printed in section 5 (295).
  No new kind, tag or hook point.
- **0.30.0** (2026-11-15): the `[REACH N]` block and the `reach` kind, the twenty-third, at Mike's
  asking ("where N is the natural reach for the ancestry"): `[REACH 2]` sets Natural Reach on an
  Ancestry's Root and `[REACH +1]` adjusts it on any Talent, his choice of the two forms (ruling
  301); with no block Natural Reach is still the Size's. A feature block with no hook: the
  character reads it off the Talents it owns. Also in this release, and no part of the grammar:
  the workbooks were renamed (`data/actions_maneuvers.xlsx`, `data/talents_ancestries.xlsx` and
  the rest), so the examples here name them as they are now.
- **0.31.0** (2026-11-17): Effects are read by name, from Mike's thought while writing those
  cells (a line "should just look for a string in that Effects list") and his "Plan both
  together" with named Effects, step two. The Effects list (ruling 305): a creature's Conditions,
  and every other active effect on it by its name, with nothing new stored. `[VISIBLE ...]` gains
  `effect <Name>` (the word in front is his choice, so a mistyped bare word is still an error),
  `bind, <state>` (his example) and `with` after a nearness word (306). `EFFECT(<name>)` is read
  after `IF:` for the creature rolling and after `IFT:` for the roll's other party, by the bonus
  lines alone; it is the first condition whose prefix decides its meaning (307). A check read
  against a target's Threshold now has that creature as its other party (308). No new kind, tag
  or hook point. Three older things mended beside it, found by the review: an `INIT` line never
  reached an Initiative rolled with Awareness, which is the default one (since 0.13.0); a straight
  apostrophe inside parentheses opened a quote that never closed, so `CLAIM(when it's raining)`
  and `EFFECT(Hunter's Mark)` were errors; and one Talent's lines split between the attack die
  and the pairing with a defender both counted, where one circumstance counts once. The writing
  half, `APPLY` and `REMOVE` on a Maneuver's own row, is the next release.
- **0.32.0** (2026-11-17): a Maneuver puts Effects on and takes them off, the writing half of
  named Effects, by Mike's three answers when both halves were planned: the tags are `APPLY` and
  `REMOVE`, an Effect on yourself lands at once, and one on another creature is a button on the
  card. The `apply` kind, the twenty-fourth (rulings 311 to 321), on a Maneuver's own row:
  `APPLY: <Effect>[, self | target]` with `UNTIL:` for how long and `IF: RESULT(<degree>)` for
  which result, `REMOVE:` the same with no window. Two additions to the vocabulary beside it:
  the condition `COST(<n>)`, which version of the Maneuver was used (by its listed cost), for rows that
  print a table for each cost (318); and `mine` as the second word of `EFFECT(<name>, mine)`, an
  Effect the creature rolling applied (319). A window after `APPLY` may name its edge (`giver
  opportunity end`, `recipient opportunity start`); a `GIVE` window may not, and reads as it did.
  The seventh hook point, `applies`, calculated, defined with the kind. The build warns when a
  line reads a named Effect no Maneuver applies, and when an `APPLY` sits on a row the system
  runs another way.
- **0.32.1** (2026-11-18): two mends from Mike's question about Stand's cell ("should it say
  `REMOVE: prone` and `REMOVE: supine`?"), with his word that Drop Prone is now two rows, Drop
  Prone and Drop Supine. A `REMOVE` that finds nothing says nothing beside a line that did
  something. And `supine`, which is in the handbook and not yet a Condition of the system, is a
  named Effect until it is: `[EFFECT APPLY: Supine]` puts it on, `[EFFECT REMOVE: Supine]` takes
  it off, and the bare word in `[VISIBLE prone or supine]` reads it (through 0.32.0 that word
  was always "no"). No kind, tag or word is new.
- **0.33.0** (2026-11-18): the Conditions workbook, from Mike's question ("can we build a
  conditions.xlsx that includes every condition, and the automation effects (if any) of it?")
  and his answers: the workbook is the source the system reads and the only authority for a
  Condition's text, a new row makes a new Condition, and a Condition's lines move adversaries'
  numbers too. No kind is new: a Condition's row reads the `bonus` tags (`CHECK`, `ATK`, `DEF`,
  `INIT`) with the attack's own conditions after `IFT:`, and two things were added for it. `N`
  as a value is the Condition's own value, written `-N` (ruling 326), read on a Condition's row
  alone. And a row's **Includes** cell says which Conditions it also counts as (ruling 325), with
  `against X` for one that holds only against the creature that put it on (328). Supine is the
  first Condition a row makes (333). Section 11 is the workbook.

- **0.34.0** (2026-11-19): a Maneuver's check is declared, from Mike's question about Gain
  Control ("wouldn't it make sense if the check was also using automation grammar, as well as the
  success/failure effects?") and his answers: the word is `CHECK` (ruling 337), `or` is the
  choice of whoever it affects (338), the target chooses by buttons on a chat card (339), players
  always roll against adversaries (340), and an adversary has a typed number for each Skill (341).
  One kind, the twenty-fifth: `check`, a feature block on a Maneuver's own row, with no hook.
  The build's guess from prose stays for a row with no block. Gain Control itself stays in code
  until a word says what a result does to a Bind.
- **0.35.0** (2026-11-19): immunity to a trait, and the Conditions sheet's two texts, from
  Mike's revision of `data/conditions.xlsx` ("should we extend it to allow for adding of Traits
  in there?"). No kind is new: `IMMUNE`'s one descriptor has a second form, `TRAIT(<Trait>)`, on a
  Condition's row alone, with no component (rulings 352 and 356), and a Condition after `IMMUNE:`
  stays a bare word. A thing's separate traits are each enough for immunity, and one trait written
  "Auditory or Visual" needs both (357). The system says it and goes on (354). On the sheet, the
  rules text is the **Effect** column and **Description** is one line of flavor, as on every
  other sheet (350).
- **0.35.1** (2026-11-19): `[X]` in a Condition's Effect or Description is the creature the
  Condition is about (rulings 361 to 365; Mike: "since we use brackets for automation, how about
  [X]"). It is text, not grammar: no kind, tag or word is new, and the Automation cell is
  untouched. Section 11 says where it is filled in.
- **0.36.0** (2026-11-19): a bare `CHECK` reaches every roll and Threshold, and `SKILL` is the
  narrow word (rulings 366 to 371; Mike: "Can't CHECK include ALL rolls/thresholds, but ATK and
  DEF just mean attack checks and defense checks respectively?"). One tag is new, `SKILL`, for
  the `bonus` kind; no kind and no hook point is. One Talent or Condition counts once on a roll
  (367). A stored rule keeps the meaning it was read with (369).
- **0.37.0** (2026-11-19): a Condition may raise what a thing costs. The `cost` kind, the
  twenty-sixth (rulings 375 to 384; Mike, of Heedless's "Maneuvers with Concentrate take 1 extra
  action": "how should we automate Heedless?"), with the tag `COST` on a Condition's row:
  `[EFFECT COST: 1; IF: TRAIT(Concentrate)]`. No hook point. On a `COST` line `TRAIT(...)` is the
  trait of the thing being used. The condition `COST(<n>)` is now said to be the version of the
  Maneuver used, never a raised price (380).
- **0.38.0** (2026-11-19): a Condition may take a Defense away. The `cannot` kind, the
  twenty-seventh (rulings 385 to 392; Mike: "Grabbed currently is hard-coded to 'cannot Evade'
  ... I would like to make that an automation grammar to prevent the use of a Defense"), with
  the tag `CANNOT` on a Condition's row: `[EFFECT CANNOT: evade]`. No hook point. It is about
  answering (389). In the Combat window such a Defense cannot be picked while another can (387).
  The code's own rule for Grabbed and Restrained is now a guard for a world whose Conditions
  file cannot be read.
- **0.39.0** (2026-11-19): durations in rounds (rulings 393 to 402). No kind, tag or hook point
  is new: the window after `UNTIL:` learns `<N> rounds`, counted from when the thing goes on
  (Mike: "durations like opportunities and rounds are always counted when it was applied"), and
  on a Condition's own row a modifier line may say `UNTIL: each round -1`, the Condition's value
  dropping as rounds pass (Frightened). A round's start and end are no endings. Everything the
  clock changes is said in chat (396).
- **0.40.0** (2026-12-02): three changes, each Mike's (rulings 403 to 419). **`[RESOLVE <word>]`**,
  the `resolve` kind, the twenty-eighth, a feature block with no hook: "so it is explicit when an
  action uses a built-in/native automation". Sixteen words on a Maneuver's own row and eleven on
  the row of a Talent that gives a Reaction, `posture` among them for the general Posture rule
  (408). The block wins over the row's name, and a row with no block is still run by its name
  until the blocks have shipped (416). **`VISIBLE`** is the word of the block that says when the
  Maneuvers tab lists a row, "since that is what it really is doing, anyway" (409): the kind is
  `visible`, every word after the keyword is unchanged, and the keyword the block had from 0.28.0
  to 0.39.0 is no word of the grammar any more, so it is free to mean something else later. The
  aura's old `VISIBLE` operator left the table of section 9 with it, so the word means one thing.
  **No workbook needs a `_Tree Index`, and none is read** (403): a tab is what its header row
  says it is, and the facts the index held are on the sheets.
- **0.40.1** (2026-12-02): a Zone's own state after `VISIBLE` (rulings 420 to 428). Mike wrote
  `[VISIBLE bind or exposed]` on Recenter and was refused: "Exposed *is* a condition". So
  `exposed` reads, with a Zone after it or none; and `critically hit` reads the same way, the word
  he chose ("change 'critical hit' to 'critically hit'") for the Condition he made that day, which
  takes a Zone as Exposed does. Both read the Zone, never the status that mirrors it, and only
  `VISIBLE` reads them. No kind, tag or hook point is new. Critically Hit is four statuses on the
  token since this release, one row of the Conditions sheet for the four (section 11).

- **0.41.0** (2026-12-03): the Activity words (rulings 429 to 440). Mike wrote `[EFFECT INIT:
  OPTION endure]` on Hustle and was asked for a number: "I want make sure when someone is using
  that exploration activity, it gives them an option to roll initiative with Endure." Two kinds
  are new, the twenty-ninth and thirtieth, both feature blocks with no hook, read on an
  Exploration Activity's own row: **`travel`** (`[TRAVEL SPEED half]`) and **`initiative`**
  (`[INIT OPTION Endure]`). `INIT` is a keyword and a tag now, as `CHECK` is. The `check` block is
  read on an Activity's row too, naming one Constellation or `relevant`, and an Activity's
  `[EFFECT INIT: ...]` line is its gift to the party when the encounter begins (Scout). The
  Constellation an Activity names for Initiative is an offer, chosen at the roll (430). The three
  columns the sheet had (Movement Speed, Check, Initiative) are still read where a row has no
  block (437). A component written after a comma is told the semicolon, on every effect line, and
  is told to write the mended line only when that line reads.

- **0.44.0** (2026-12-03): how often a Maneuver may be used (rulings 470 to 487). Mike wrote
  `[LIMIT: round]` on Pass and was refused, then asked for a grammar "in line with our "don't
  refuse... just notify" philosophy". One kind is new, the thirty-first, a feature block with no
  hook, read on a Maneuver's own row: **`limit`** (`[LIMIT 1 round]`, `[LIMIT 1 encounter per
  target]`; the windows `opportunity`, `round`, `encounter` and `day`). `LIMIT` is a keyword and a
  component now: with a colon, after an effect and a semicolon, it is still that one line's own
  count. A use is counted on its user where it becomes final; a used-up row leaves the Maneuvers
  tab, and a use past the limit goes ahead and is said. The `LIMIT:` on a `PERMIT` or
  `SUBORDINATE` line is read as the row's limit, and **neither kind refuses a second use any
  more** (474): Move Together and Pay It Forward say it and go on. A round is counted from the
  use (472), where Move Together's was the tracker's. `ALTER ... limit` changes the window of
  either way of writing the limit (487). What the review added: a message says "write" only of
  the limit that was typed (`[LIMIT: 1 combat]` was told to write `[LIMIT 1 round]`), the
  component with its colon lost is offered its colon only for `round` and `encounter`, and one
  trailing period, `[LIMIT:round]`, a comma before `per target`, a word left hanging and a
  semicolon after the limit are each read or told what they are.

- **0.45.0** (2026-12-03): what a Condition forbids (rulings 488 to 502). Mike's Conditions
  sheet wrote `[EFFECT CANNOT: move]` on Grabbed and `[EFFECT MUST: escape]` on Restrained, and
  neither read. **`CANNOT` reads kinds of movement** beside a Defense (`move`, `step`, `crawl`,
  `rush`, `leap`, `squeeze`, or `movement` for all six), stored with `moves` and no `defense`.
  One kind is new, the thirty-second, with no hook, read on a Condition's row: **`must`**
  (`[EFFECT MUST: escape]`), the only Maneuvers a creature may use, Pass always among them. A
  forbidden drag is refused; a forbidden use is said and goes on; a creature under a `MUST`
  answers with a basic Defense alone. Prone's and Supine's movement rules, which were the
  code's, become their rows' the first time a built sheet says any movement word (495). And
  **the Conditions build goes on past a line it cannot read** (492): the line is stored as an
  error on its row, shown red in play and listed after the build, while a release still stops.
  The review of the release added, to the grammar: **a message says "write" only of a line
  that reads on the row it was typed on** (a slip whose mended line still does not read is
  told "that is ..., which still does not read", with why); `CANNOT` refuses an excepting
  word (`all but crawl`) where it had dropped it and forbidden the opposite; a near word
  for movement, a semicolon for a comma, two Maneuvers joined by `or`, and `pass` in a
  `MUST` are each told what to write; square brackets inside a block are told they do not
  nest; and the build of the pack sources holds each `MUST` name to the sheets of actions
  as they are now.

- **0.46.0** (2026-12-04): Gain Control from its cell (rulings 503 to 515). Mike drafted
  Gain Control's cell in the grammar, and it did not read for one reason that mattered:
  `APPLY` refused Bound, Controlling and Controlled. **`APPLY` now reads the three on a
  Maneuver's own row and sets the whole Bind**, both sides: a Bind line is written from the
  user's side, names its result and takes no `UNTIL`; `REMOVE` of the three stays unread
  (505). **The name gives way to the cell** (508): a row named Gain Control whose cell
  declares its own `[CHECK ...]` and carries a line that sets the Bind, with no `RESOLVE`
  block, is run by its cell, on its Bind partner whatever is targeted (509). Whoever gains
  the Control writes it and picks the Zone (511). An adversary's number for such a row is
  its Melee number, the bound attack's Threshold when none is typed (504). No kind, tag or
  hook point is new, and a stored rule keeps its shape. Close keeps `[RESOLVE close]` (507).
  The review narrowed 508 (a check alone had been enough, and the row as Mike's last content
  run built it already carried a draft `[CHECK ...]` block with no line that read), made
  every way of writing `bind` after `APPLY` or `REMOVE` an error that says what reads (`bind
  neutral` had been stored as a named Effect in silence), told a lost comma on a Bind line
  what reads, and let two lines for one result stand when they wait on different ranks.

- **0.47.0** (2026-12-04): cover (rulings 516 to 532). Mike drafted Take Cover's cell: "`[EFFECT
  APPLY: Taking Cover; UNTIL: movement or attack]` `[EFFECT COVER: +1 grade]`". Both words are
  read. **A window may end at an event**, after `APPLY` alone: `UNTIL: movement or attack`,
  `movement`, `attack`, counted by no clock and ended where the event is known (any movement of
  the creature's own; a Strike or a Cast once its dice are in; a Maneuver with the Attack trait
  once its use is final). One kind is new, the thirty-third, with no hook, read on a
  Condition's row: **`cover`** (`[EFFECT COVER: +1]`), the cover a creature has made better by
  some grades. And because a grade needs something to step from, **cover itself is read on an
  attack**: found by the system (a creature in the line, a raised tower shield) or set by the
  GM for each defender, with default Zones, a Situation bonus to the Defense that answers a
  Blow or a Blast met with Evade, Total Cover as a field of its own on the result card, and a
  Hit held off the covered Zones on the damage card. Taking Cover is a Condition a row makes
  (524), so the Maneuver's row carries the `APPLY` line and the Condition's row the `COVER`
  line. **The review** (two readers, no high finding): a `COVER` line off a Condition's row is
  told where it is read whatever follows it; a tag with nothing after it is never told to
  write a line that does not read on that row; every kind of a creature's own movement
  (`crawl`, `rush`, `leap`, `squeeze`) is told `movement`; against a Blow cover counts for
  Evade and Guard; and the Conditions build warns of a `COVER` line on a row that takes X and
  of two on one row.

- **0.48.0** (2026-12-04): awareness, who perceives whom (rulings 533 to 560). Mike: "Ideally
  it would be on an Actor by Actor basis --- that is, even allies should not automatically be
  able to see hidden allies", then "Let's do it ALL, and with automation where possible".
  Every pair of creatures has a state, Observed, Concealed, Hidden or Undetected, and no kind is
  new: thirty-three stand. **Four `RESOLVE` words** (539): `seek`, `hide`, `sneak` and `point
  out`, which are plain rows to the payment, the count and the roll, and are then settled by
  the GM's screen against every creature concerned. **One condition**, `IFT: X`, the creature a
  Condition is about, read on a Condition's row whose Takes is X by the lines that have another
  party. **`EFFECT(hidden)`, `EFFECT(concealed)` and `EFFECT(undetected)` are asked of the two
  creatures of the roll** after either prefix, and take no `mine`. **`SEEN` is asked of the
  two creatures.** **`VISIBLE` reads two words**, `concealment` and `cover`, and the three
  state names answer "cannot tell", so the tab never says a Hide worked (538). **The Conditions
  sheet has a column**, `X counts as` (558): what the creature X counts as against whoever has
  the Condition to it, read on the Concealed, Hidden and Undetected rows. **`[SENSES ...]` is
  read** for low-light vision and darkvision. A Sneak is a selected movement that is paid and
  rolled as it is selected (551), and a Move to everything that asks about movement.
- **0.49.0** (2026-12-04): `RESOLVE` on a Condition's row, and Slowed as its row says (rulings
  561 to 570). Mike, deleting the Conditions sheet's System and Notes columns: "I also want to
  get rid of the SYSTEM column, since we have [RESOLVE] grammar for this now", and by question:
  "Also the partly coded" and "No, a marker only"; then of Slowed: "Slowed should do what is in
  the spreadsheet: Your Speed has a -N condition penalty, reducing it by N feet. Reduce the
  penalty by 1 each round." **No kind and no hook point is new.** **`RESOLVE` has a third
  family of words, sixteen Conditions**: the ten the system alone runs (bound, controlled,
  controlling, critically hit, dead, dying, exposed, preparing, spent, wounded) and the six
  that are partly coded (blinded, concealed, hidden, undetected, fatigued, unconscious; 564).
  On a Condition's row the block names that row's own Condition and nothing else, is a marker
  (562), is never required (565), and is lifted out of the row's lines. Exposed and Critically
  Hit take their one block and still carry no lines (569). **`SPEED` is read on a Condition's
  row** (567), with `-N` and `UNTIL: each round -1` and no condition, and there it is the
  creature's Speed itself, in feet, lowered before the Legs' Wounds and never below 0 (566);
  a Talent's `SPEED` line is feet on a Move, as it was. **Slowed is its row** (563, 570): the
  actions the system took each round are gone, with no fallback. **The System column is
  retired** (568): a sheet that still has one builds, with one warning.
- **0.49.1** (2026-12-05): Speed 0 means no movement at all (rulings 572 and 574). No word of
  the grammar changed. Mike, at the 0.49.0 commit: "Speed 0 means no movement at all", and by
  question, of a creature the final Legs Wound has put down: "Yes, still Crawls". So a
  Condition's `SPEED` line that brings a Speed to 0 (Slowed 6 on a Speed of 6) now stops every
  kind of movement the creature makes by its own will, where through 0.49.0 it left a Crawl of
  a foot for each action.
- **0.52.0** (2026-12-06): `SUBORDINATE` performs a Strike or a Move, and several parts in order
  (rulings 596 to 607). No kind, tag, component or hook point is new. Mike, 2026-12-03, of Close:
  "other maneuvers in the future will have subordinate maneuvers.. for example, maybe a future
  maneuver says 'step, then strike, then step again'. I don't want to hard-code all of those",
  and 2026-12-06, asked how the Callings' rows that Strike or Move should be written: "Build the
  word first" (596). **A `SUBORDINATE` line may name one of four acts**, read before any
  Maneuver's name: `Quick Strike`, `Focused Strike`, `Move`, `Step`. **Several `SUBORDINATE`
  lines on one row are its parts, made in the order written** (597), forward only (598). Such a
  row pays its printed cost at the click, and each part is then made by its usual door at no
  cost (599): a Strike of the named kind, the mover's next drag, a Maneuver's own use. A part is
  used up when it is made, but a Strike part whose attack is cancelled before any die comes back
  (600); what is left is lost when the Opportunity ends (601); clicking the row again goes on
  with what is left (602); a Step part is a Step, and a longer drag or a selected movement is an
  ordinary one that leaves the Step to be made (603); one row's parts stand at a time (604); a
  row of three or more is Prepared, where it was refused (605); a row with a `SUBORDINATE` line
  now applies its own `APPLY` and `REMOVE` lines of no degree, where through 0.51.1 it applied
  none (606); and a Maneuver that is one of several parts is its cheapest version to its `IF:
  COST(<n>)` lines (607). A Strike at a target holds the rest of the row until its attack is
  complete, so a row of two Strikes makes two. `Strike` alone, `Committed Strike` and a count
  beside an act are refused, each told what to write. The grammar document's gate holds each of
  the acts to a row of the `subordinate` section's table.
- **0.53.0** (2026-12-06): a Condition's `COST` line reaches everything that costs actions, and
  `Interact` is a fifth act (rulings 608 to 617). No kind, tag, component or hook point is new,
  and no cell's meaning changes but Heedless's reach. Mike, asked why Heedless missed Mark Prey:
  "Heedless' extra action should always apply to all maneuvers with the Concentrate trait"
  (608); of a row and the Maneuvers it performs, "either one, once" (609); of the things that are
  no rows, "build them all now" (610). One function prices every payment (`priced`): a row whose
  line acts when it is used, a row with parts, a Reaction row, a card's button, a Strike and a
  Cast (the attack's record keeps what was paid), Raise a Shield, the visor, Reload, a draw, the
  system's own Gain Control, a drag, and a Reaction or a Posture answered in the Combat window.
  Three or more is Prepared where the thing is chosen before it happens, and paid in full where
  it answers something already happening (611, 612). `[EFFECT SUBORDINATE: Interact]` makes the
  next draw or stow a free part of the row (617; Quick Draw). The build's "does not reach"
  warning is a note now, and names only things that cost no actions.

## 11. The Conditions workbook

`data/conditions.xlsx` is the only source for what a Condition says and does (0.33.0; Mike,
2026-11-18). The system, the web app, the compendium and the Rules Reference journal read it; the
handbook's Conditions table is where it was first filled from, and is no longer what the system
follows. One sheet, `Conditions`, one row for each Condition:

| column | what it is |
|---|---|
| Condition | its name: `Frightened`. The suffix the handbook's table prints (`Frightened N`, `Exposed [Zone]`, `Bound [X]`) reads too, and is put back from Takes wherever a table is printed |
| Takes | blank, `N` (a value: Frightened 2), `Zone` (the system's own only), or `X` (a creature: Wrong-Footed to X) |
| Description | one line of flavor, as on a Talent's sheet (0.35.0). It shows in italics above the Effect in the Rules Reference journal and in the Condition's tooltip on a sheet; it may be blank |
| Effect | the rules text players read: the tooltip on the Condition's row of a sheet and on the token's hover card, and the reference tables. Through 0.34.0 this column was headed Description; the build now requires it under this name. On a row whose Takes is `X`, write `[X]` where the creature's name should appear (0.35.1, below) |
| Includes | other Conditions this one also counts as, comma separated |
| X counts as | optional (0.48.0), on a row whose Takes is `X`: Conditions the creature X counts as against whoever has this Condition to it, comma separated (Hidden: `Wrong-Footed`). Read on the Concealed, Hidden and Undetected rows; below |
| Automation | lines in this grammar, one to a line; `N/A` for a row that needs none. The row of a Condition the system runs may carry its own block, `[RESOLVE dying]` (0.49.0; below) |
| Listed? | `Yes` prints the row in the reference tables; anything else keeps it in the system and out of the tables |
| Icon | optional, a path to an image; blank keeps the system's icon |
| Notes | optional, yours: what the code still does for the row, or does not do yet. The system never reads it |

**There is no System column since 0.49.0** (Mike, 2026-12-04: "since we have [RESOLVE] grammar
for this now"; ruling 568). Which Conditions the system runs is the system's own list, and a
row may say so in its Automation cell (below). A sheet that still has the column builds, with
one warning that it is retired and read by nothing.

**A row's lines act for whoever has the Condition**, a character or an adversary. So a row reads
the five modifier tags (`CHECK`, `SKILL`, `ATK`, `DEF`, `INIT`), `SPEED` (0.49.0),
`IMMUNE: TRAIT(...)` (0.35.0), `COST: <n>; IF: TRAIT(...)` (0.37.0), `CANNOT: <Defense>`
(0.38.0), `CANNOT` with kinds of movement and `MUST: <Maneuver>` (0.45.0), `COVER: +<n>`
(0.47.0), and nothing that asks about an owner:

```
[EFFECT DEF: -2 situation, evade]              Off-Guard
[EFFECT CHECK: -N condition]                   Frightened: every roll and Threshold, at its value
[EFFECT DEF: -N condition]                     Fatigued: all four Defenses
[EFFECT ATK: -N condition]                     ... and every Strike and Cast, but no Skill check
[EFFECT DEF: 2 situation, evade; IFT: RANGED]  Prone: +2 Evade against a ranged Attack
[EFFECT IMMUNE: TRAIT(Visual)]                 Blinded: immune to anything with the Visual trait
[EFFECT COST: 1; IF: TRAIT(Concentrate)]       Heedless: a Concentrate Maneuver takes 1 extra action
[EFFECT CANNOT: evade]                         Grabbed: Evade cannot answer an attack or a check
[EFFECT CANNOT: movement]                      Grabbed: no drag of any kind (0.45.0)
[EFFECT CANNOT: move, step, rush, leap, squeeze]   Prone: a Crawl and nothing else (0.45.0)
[EFFECT MUST: escape]                          Restrained: only Escape, and Pass (0.45.0)
[EFFECT COVER: +1]                             Taking Cover: the cover you have is a grade better (0.47.0)
[EFFECT DEF: 4 situation, evade; IFT: X]       Hidden: +4 Evade against the creature you are Hidden to (0.48.0)
[EFFECT CHECK: -N condition; UNTIL: each round -1]   Frightened, with its value dropping (0.39.0)
[EFFECT SPEED: -N condition; UNTIL: each round -1]   Slowed: Speed lowered by its value, which drops (0.49.0)
[RESOLVE dying]                                Dying: the system's own code runs it (0.49.0)
```

- **`[RESOLVE <the row's own Condition>]`** (0.49.0; rulings 561, 562, 565). The row of a
  Condition the system's own code runs may say so: alone on the ten rows only the system puts
  on and takes off, beside the row's lines on the six that are partly coded (section 4,
  `resolve`, lists the sixteen and what the code does for each). It is a marker: it changes
  nothing in play, is never required, and is no line of the row. On any other row it is
  refused, and told so.
- **`SPEED` on a row is the creature's Speed itself** (0.49.0; rulings 563, 566, 567). `[EFFECT
  SPEED: -N condition]` lowers the Speed of whoever has the Condition by its value, in feet, and
  everything worked out from the Speed follows: a Move, a Step, a Rush, a Leap, a Crawl, the
  ruler, the party's Travel Speed. It is taken off before the Legs' Wounds divide the Speed, and
  the Speed never falls below 0. **At 0 the creature cannot move at all** (0.49.1; ruling 572,
  Mike: "Speed 0 means no movement at all"): no Move, Step, Crawl, Rush, Leap, Squeeze or Sneak
  until the Speed is above 0 again, and a drag at its Opportunity is refused ("Tess has no Speed
  and cannot move."). Through 0.49.0 it still Crawled a foot for each action. At Speed 1 or more
  a Crawl is never less than a foot.
  A whole number reads on any row (`[EFFECT SPEED: 2 condition]` for a Condition that quickens),
  `-N` on a row whose Takes is N, and `UNTIL: each round -1` beside it. The line takes no `IF`,
  `IFT`, `FOR` or `LIMIT`: a Speed is worked out with no roll in hand. An adversary's typed Speed
  is never changed: its sheet shows the number in effect beside it (what its Conditions leave,
  and then what its Legs leave of that). On a Talent the same tag is feet on a Move (section
  3), as it always was, and the two never count for each other; As read says which a line is,
  "penalty to Speed" on a Condition's row and "penalty to the feet of a Move" on a Talent's.
  **Outside an encounter no rounds pass**, so Slowed keeps its value there and goes on lowering
  the Speed, the party's Travel Speed with it, until it is taken off by hand.
- **Slowed does only what its row says** (ruling 570). Through 0.48.0 the system took N actions
  from a Slowed creature at each round's start, whatever the row said; that is gone, with no
  fallback. A sheet whose Slowed row carries no line that reads leaves Slowed doing nothing.

- **`N` is the Condition's own value.** `-N` on Frightened is -2 at Frightened 2 and -3 at
  Frightened 3. It is read only on a row whose Takes is `N`; on a Talent or a Maneuver, or on a
  row that takes no value, it is refused and a whole number is asked for. `N` with no sign is a
  bonus of the value.
- **After `IFT:` a row may ask about the attack it answers**: `BLOW`, `BLAST`, `BLIGHT`,
  `BEGUILEMENT`, `MELEE`, `RANGED`, `TRAIT(<Trait>)`. Such a line is read where the attack is
  known (the Defense roll, the Threshold an attack is read against) and is not in the number on
  the sheet.
- **And, on a row whose Takes is `X`, about that creature: `IFT: X`** (0.48.0). The line counts
  only against the creature the Condition is about: for Concealed, Hidden and Undetected, the
  creature you are in that state to; for any other such row, the creatures it is held against
  (an Includes written `against X`), else whoever put it on with a Maneuver. A Condition
  toggled by hand names nobody. Read on `CHECK`, `SKILL`, `ATK` and `DEF` lines, never on
  `INIT`. Like the Threat conditions it is read where the other party is known, and is not in
  the number on the sheet.
- **Nothing else is read on a row yet**: `IF: RANK(...)`, `FOR:`, `IF: ALLIES(...)`, `IF: SEEN`,
  `LIMIT:`, `IF: CLAIM(...)`, `IFT: MARKED`, `EFFECT(...)`, any other tag (`APPLY`, `REMOVE`)
  and every other feature block are refused by name. `IMMUNE` is read in its `TRAIT(...)` form alone,
  with nothing after it (section 4, `prevent`); `IMMUNE: <Condition>` is not read on a row yet.
  `COST` takes a whole number from 1 to 6 and one `IF: TRAIT(...)` (section 4, `cost`).
  `CANNOT` takes one Defense, or a list of kinds of movement, and nothing after it (section 4,
  `cannot`). `MUST` takes a list of Maneuvers and nothing after it (section 4, `must`).
  `COVER` takes a whole number of grades, 1 to 3, and nothing after it (section 4, `cover`).
  What stops a creature using Reactions alone, or acting at all, has no word yet.
- **A line that cannot be read does not stop the Conditions build** (0.45.0; ruling 492). In
  the Conditions build (`sync_conditions.cmd`) and the content loop such a line is stored on
  its row as an error and listed after the build under `CONDITION LINES NOT READ`. It does
  nothing in play and shows in red under its Condition on a sheet's Effects tab; the lines of
  the row that did read stand. A release still stops on the first such line, and a fault in
  the sheet's structure stops every build (ruling 501).
- **The first movement word switches the whole sheet** (ruling 495; section 4, `cannot`).
  Until a built sheet carries a `CANNOT` with kinds of movement or a `MUST` on some row, the
  code's own Prone and Supine rules stand. Once one does, each Condition stops only the
  movement its own row says, and the build warns if Prone or Supine then stops less.
- **A value that drops as rounds pass** (0.39.0; rulings 395 and 398). `UNTIL: each round -1`
  after one of the five modifier lines, on a row whose Takes is `N`: for each round that passes
  since the Condition went on (section 3, Rounds), its value falls by 1, and at 0 the Condition
  is gone. `each 2 rounds -1` and `each round -2` read too.
  - **N is the Condition's one number**, so it has one clock: every line that reads `-N`
    follows the value down, and a line with a fixed number does not change. Write the `UNTIL`
    on one line. Two lines that disagree stop the build.
  - **A raise starts the count again**, and so does switching the Condition off and on, and
    leaving the tracker and coming back. Lowering it by hand does not.
  - **Only for a fighter in a running encounter.** Outside one no rounds pass and the
    Condition stays until something takes it off.
  - **Counted from the Maneuver's use** when a card's button put it on (ruling 400).
  - **Chat says each drop**, to the table for a token everyone can see.
  - How long a Condition ITSELF lasts (`UNTIL: 2 rounds` on its row) is not read yet, and a
    row with no modifier line (Stunned) has no line to carry a drop: `[EFFECT UNTIL: ...]` on
    its own is told so. Slowed's drop rides on its `SPEED` line (0.49.0).
- **One Condition is one circumstance.** A creature that is Off-Guard three ways (the status,
  Prone, a Torso Wound) takes Off-Guard's -2 once. And since 0.36.0 (ruling 367) a row's own
  lines count once on a roll: where two of them reach it, the strongest penalty and the
  strongest bonus stand. The build says which lines of a row meet, and where.
- **A bare `CHECK` is every roll** (0.36.0). Frightened can be one line, `[EFFECT CHECK: -N
  condition]`. A row that keeps `DEF` or `ATK` lines of the same size beside a `CHECK` (as
  Frightened was first filled) gives the same numbers, and the build tells it the narrower lines
  can go. Fatigued, which spares Skill checks, keeps `DEF` and `ATK`.
- **A Condition's lines have no On / Skip / Off.** The Condition is the switch: take it off and
  its lines go. The Effects tab lists them under the Condition's row, read-only.

**Includes** is how "Prone: Off-Guard, ..." is written. Prone's Includes cell says `Off-Guard`, so
a Prone creature IS Off-Guard to every rule: Off-Guard's own lines reach it, `[VISIBLE
off-guard]` holds for it, and `IFT: EFFECT(off-guard)` holds against it. It goes down the chain
(Restrained includes Grabbed, which includes Off-Guard; Unconscious includes Prone). `REMOVE:
off-guard` does not stand a Prone creature up: Prone is what holds the Off-Guard, and the
Off-Guard goes when Prone does.

- **`<Condition> against X`** in Includes (Wrong-Footed: `Off-Guard against X`) means the
  creature counts as that Condition only against the creature that put the including Condition
  on, and to nobody else. X is whoever applied it with a Maneuver's `APPLY` (a Feint); a
  Wrong-Footed toggled from the token palette names nobody, and counts as nothing more. The row
  needs Takes = `X`. An "against X" Condition is read only where the roll's other party is
  known: the Threshold an attack of X's is read against, and never the number on the sheet.
- **A first Torso Wound, and the Torso's Critical Hit effect, are Off-Guard** through the same
  row (ruling 327), as they were in code: the creature has Off-Guard while either stands.
- **Whose it is.** An included Condition is whose its includer is: an Off-Guard that comes from a
  Prone you applied is yours for `EFFECT(off-guard, mine)` (ruling 331).

**`X counts as`** (0.48.0; ruling 558) is the other half of a Condition that is about a
creature. Includes says what YOU count as; `X counts as` says what the creature X counts as,
against you. Hidden's cell says `Wrong-Footed`: a creature you are Hidden to is Wrong-Footed
to you, and through Wrong-Footed's own Includes it is Off-Guard against you and nobody else.

- **Names of Conditions, comma separated**, by the Condition column, as Includes takes them.
  A name that is no Condition, the row's own name, or a filled cell on a row whose Takes is
  not `X` stops the build.
- **Read on three rows**: Concealed, Hidden and Undetected, the states of one creature to
  another. On any other row the cell is kept, does nothing, and the build says so.
- **Read when a roll is made, for its two creatures**, from what each knows of the other and
  what the light and the fog allow then. It is never a status on X's token, never in the
  number on a sheet, and nothing has to take it off.
- **Concealed, Hidden and Undetected are held one pair at a time.** A status of that name on
  a token (from the token palette) is the state "to everyone", and the GM's Awareness window
  sets it creature by creature. The row's `IFT: X` lines count against each creature the
  state holds for, and the row's text is what a player reads.
- **What a pair gives is modifiers, and nothing else.** A state held to one creature is no
  status and is on no Effects list, and neither is the Wrong-Footed it makes X. So of a pair:
  the three rows' bonus lines count, and X's Off-Guard counts on its Defense; a Talent's
  `IFT: EFFECT(off-guard)` or `IFT: EFFECT(wrong-footed)` does NOT see it (those read the
  creature's own Conditions, as they see a Feint's Wrong-Footed), nor does `[VISIBLE
  off-guard]`; and any other line on one of the three rows (`CANNOT`, `COST`, `IMMUNE`,
  `MUST`, `COVER`) acts only while the Condition is a status on the token. The Conditions
  build says so of such a line. To ask about the pair itself, a line writes
  `IF: EFFECT(hidden)` or `IFT: EFFECT(hidden)`.
- **An adversary's attack reads them for each defender**: an `ATK` line of a Condition's row
  that asks about the attack or about X (`IFT: RANGED`, `IFT: X`) moves the adversary's Attack
  Threshold for the defender it holds against.

**`[X]` in a row's text is the creature the Condition is about** (0.35.1; rulings 361 to 365).
On a row whose Takes is `X`, write `[X]` in the Effect (or the Description) wherever the
creature's name should appear:

```
Controlled    [X] Controls your weapon. You have an Exposed Zone of [X]’s choice ...
Wrong-Footed  Off-Guard against [X] only.
```

- **On a sheet's Effects tab and on the token's hover card** it is filled in: "Tess Controls
  your weapon." For Bound, Controlled and Controlling the creature is the Bind partner; for any
  other row it is whoever put the Condition on with a Maneuver (a Feint's Wrong-Footed).
- **When nobody is named** (the Condition was toggled from the token by hand) it reads "that
  creature", with a capital where it begins a sentence.
- **In the reference tables** (the journal, the web app, the compendium document) there is no
  creature in mind, and `[X]` prints as typed, under the row's printed name: "Controlled [X]".
- **A bare X is a letter**, and is never filled in. The build says so once for a row that takes
  a creature and still writes a bare X with no `[X]` anywhere, the form every such row had
  through 0.35.0, and says so for `[X]` on a row whose Takes is not X, where nothing can fill it.
  Neither stops the build.
- This is text, not grammar: the Automation cell does not read `[X]`, and `against X` in
  Includes is written as it was.

**A new row makes a new Condition** (ruling 323): a status on the token palette, a name every
cell can write (`[EFFECT APPLY: Supine]`, `[VISIBLE supine]`, `IFT: EFFECT(supine)`), the lines
and the Includes of its row. Supine is the first. The build prints `NEW CONDITION: "<Name>"` for
each, every time, so a slip in a name is seen at once. A name may not be a word that already
means something where a Condition is read (`shield`, `weapon ...`, `foe ...`, `effect ...`,
`bind`, `not ...`, `exposed ...`, since 0.40.1 `critically hit ...`, and since 0.35.0 `trait` and
`expose`, the two words `IMMUNE:` reads that are no Condition). A row deleted from the sheet is
gone from the system at the next build, except the Conditions the system itself has, which the
build refuses to go without.

**Two rows describe four statuses each: Exposed, and Critically Hit** (0.40.1; rulings 421 to
426). Each takes a Zone, and the system keeps one status for each Zone: Exposed: Head, Torso,
Arms, Legs, and Critically Hit: Head, Torso, Arms, Legs. A status MIRRORS its Zone. The Zone is
the record, the system puts the status on and takes it off with it, and a status toggled on the
token writes the Zone.

- **The row holds the text and the icon, for all four.** Its Takes is `Zone` and its Automation
  is its one block (`[RESOLVE exposed]`, `[RESOLVE critically hit]`; 0.49.0), `N/A` or nothing.
  Anything else on such a row stops the build: an Exposed Zone is the Zone's
  own, and what a Critical Hit does to each Zone is the system's (Arms, a -2 Situation penalty to
  attack rolls; Legs, Speed halved; Head, no Reactions; Torso, Off-Guard). An Includes on it is
  read by nothing, and the build says so.
- **Critically Hit** goes on the Zone a Critical Hit strikes when it deals damage, and comes off
  at a Recenter or by the burst beside the Zone on a sheet. Its tooltip is the row's text and
  then that Zone's own effect. A Torso Critical Hit whose Off-Guard a Talent prevents leaves no
  status (426).
- **A sheet with no Critically Hit row still builds**, with one warning (424): the sheets that
  ship were written before it was a Condition. The four then show the system's own text. A sheet
  with no Exposed row is refused, as it always was.
- **No cell names one of the eight.** `[VISIBLE exposed]` and `[VISIBLE critically hit]` read the
  Zone (section 4, `visible`); `APPLY`, `REMOVE` and `EFFECT(...)` refuse both names. `IMMUNE`
  refuses a Critically Hit Zone and an Exposed Zone that is named (`exposed legs`); `IMMUNE:
  exposed` alone is its older word for an Expose that does not land.
- **The row's cells are not all read.** Its Automation cell is not read at all: anything but
  `N/A` or a blank stops the build with the one message. Its Takes is printed as Zone whatever
  the cell says, with a warning when the cell says anything else, a blank among them.

**The row is the word** (ruling 329). A row whose Automation cell is blank or `N/A` means the
Condition changes no number, even Off-Guard, Frightened and Fatigued, whose numbers were in the
system's code before the workbook. Those old numbers stand only in a world where the Conditions
could not be read at all: the GM is told, and nothing changes from 0.32.1.

**Two Conditions are two circumstances.** A creature that is both Prone and Supine takes the
lines of both (-2 to attacks twice); Drop Prone and Drop Supine each take the other off, so a
Maneuver never leaves both.

**Adversaries.** A Condition's lines move an adversary's numbers as they move a character's
(ruling 324): its Defense Thresholds, its Attack Thresholds, its own attack die, its Initiative.
Its sheet shows the number the GM typed, which is what the field edits, and the number in effect
beside it while a Condition moves it. An adversary's own Talents are still unread.

**Building it.** `sync_conditions.cmd` (`node assets/build_all.mjs --conditions`) builds this
workbook alone, as `sync_equipment.cmd` builds the equipment one: no other workbook is opened,
so it runs while the talent and action sheets are still being authored. A row that does not
read stops it with nothing written. Then **Sync content** in the open world reads the
Conditions again on the GM's client and on every connected player's.
