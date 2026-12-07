#!/usr/bin/env python3
"""build_report.py: one workbook per build with everything that needs a hand or a decision.

Mike, 2026-11-08: "now that we are doing content additions and automations, please also create an
excel sheet every build, with build issues/errors that I can fix/need to decide something/
inconsistencies/rulesdecisions. include your recommended solution as well."

    python assets/build_report.py build/build-log.json     # what build_all.mjs runs, last, every mode
    python assets/build_report.py                          # no log: the workbook analyses alone

build_all.mjs captures what every step printed (build/build-log.json: the mode, each step's
output and exit, the drift check, the version stamps) and runs this last, on success and on
failure. This reads that log and adds an analysis of its own, so the workbook is complete even
when the converter refused to write:

  * the red cells: every Automation line the grammar cannot read, judged exactly as
    highlight_automation.py judges them (its functions are imported; nothing is painted, no
    markdown written), with the cause and the hint, and the tabs the converter reads nothing
    from (no workbook has an index to be behind since 0.40.0, so the second analysis went);

and one hand-kept list, assets/open_decisions.json: the standing questions only a person can
close (a rule the book leaves open, a row to retype, a redline to accept), each with the
recommendation. A decided row keeps its ruling number for one build, then goes.

Every finding is one row: Severity (Error: the build stopped on it; Fix: a cell or a file to
mend; Decision: Mike's call; Note: the pipeline accepts it and says so), Category, Where, Item,
Finding (the step's own words), Recommendation, Step, First seen, Status. build/report-seen.json
remembers when each finding was first seen, so a new one reads "new" and an old one its date.

Written to build-report.xlsx in the project root (Summary, Issues, Decisions, Red cells); when
Excel holds that file open, to build-report.<date-time>.xlsx instead, and the console says so.
The exit code is 0 unless the workbook could not be written at all; build_all.mjs ignores it
either way, since a report must never fail the build it reports on.
"""
import datetime as _dt
import glob
import json
import os
import re
import sys
import traceback

from openpyxl import Workbook, load_workbook
from openpyxl.styles import Alignment, Font, PatternFill
from openpyxl.utils import get_column_letter

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
DATA = os.path.join(ROOT, "data")
BUILD = os.path.join(ROOT, "build")
OUT = os.path.join(ROOT, "build-report.xlsx")
SEEN = os.path.join(BUILD, "report-seen.json")
DECISIONS = os.path.join(HERE, "open_decisions.json")
sys.path.insert(0, HERE)

SEVERITIES = ("Error", "Fix", "Decision", "Note")
SEV_FILL = {"Error": "FFF4CCCC", "Fix": "FFFCE4D6", "Decision": "FFFFF2CC", "Note": "FFEDEDED"}
TODAY = _dt.date.today().isoformat()


class Finding:
    def __init__(self, severity, category, where, item, finding, recommendation, step):
        self.severity, self.category, self.where, self.item = severity, category, where, item
        self.finding, self.recommendation, self.step = finding, recommendation, step

    @property
    def key(self):
        return f"{self.category}|{self.where}|{self.item}|{re.sub(r'\\s+', ' ', self.finding).strip()[:200]}"


# ------------------------------------------------------------------------------------------------
#  What a step's line means: (pattern over the line, severity, category, recommendation)
#  The recommendation may use the match's groups with {1}, {2}.
# ------------------------------------------------------------------------------------------------

RULES = [
    (r"root never improves at Expert/Master/Legendary", "Note", "Data",
     "The Root Rule, part 2: give the Root a clause that improves at Expert, Master and Legendary ('add the Constellation's "
     "proficiency to its checks' is the model), or accept it: the Human bloodline roots and the Culture roots break it on purpose."),
    (r"root has nothing that gets rolled", "Note", "Data",
     "The Root Rule, part 1: give the Root something that is rolled so the Constellation can Flare from it, or accept it for a "
     "Defense or discipline Training root whose Talents roll."),
    # 0.40.0: no workbook has a _Tree Index. A tab is what its header says, a Constellation's
    # Category is its workbook's, its Key Attribute and Parent are on its Root row, and the chassis
    # is the Root's blocks. These rows sit above the older ones so no older pattern takes their lines.
    (r"sheets the converter does not read \(ignored\)", "Fix", "Data",
     "A tab the converter does not recognise is read by nothing. Head a Constellation's sheet Talent, Tier and Effect (with "
     "Attribute); head a sheet of actions with an Action (or Activity, or Endeavor) column; name a sheet of notes 'About'."),
    (r"no sheet the converter reads; file skipped", "Fix", "Data",
     "Nothing in this workbook is read. Head a Constellation's sheet Talent, Tier and Effect; head a sheet of actions with an "
     "Action (or Activity, or Endeavor) column; or move the file out of data/ if it is not content."),
    (r"reads like the header of a (?:Constellation's sheet|sheet of actions); the header row must be the first row", "Error", "Data",
     "Delete the rows above the header so the header is row 1 (a title typed above it hides the whole tab from the converter), "
     "or name the tab About if it is notes."),
    (r"has a Tier column and no Talent column", "Error", "Data",
     "Head the name column Talent: a Constellation's sheet is known by its Talent column, and without it the Constellation "
     "would leave the build. Name the tab About if it is notes."),
    (r"constellations: \d+ Constellations? of the last build", "Decision", "Data",
     "These Constellations were in the last build and no tab is read as one of them now, so they are no longer written and "
     "Sync content takes them and their Talents out of the compendium. If the tab was renamed or removed on purpose there is "
     "nothing to do; if not, look for a tab whose Talent header was renamed, and put it back."),
    (r"the Constellations it held are not compared with the sheets", "Note", "Build",
     "The last trees.json could not be read, so the build cannot say which Constellations left the sheets; the next build can."),
    (r"It reads like a copy of ([\w. -]+?xlsx)", "Error", "Data",
     "Move the copy out of data/ (every workbook there is read): it is a second {1}, and its name says no Category."),
    (r"its name says no Category", "Error", "Data",
     "Rename the workbook for what it holds (talents_skills.xlsx, talents_ancestries.xlsx and so on, as the message lists): "
     "a Constellation's Category is its workbook's, since no index says it any more."),
    (r"the Root's (?:Attribute|Feeds) cell is blank", "Error", "Data",
     "Fill the Attribute cell of the Root row (the row marked x in the Root column) with Might, Agility, Wits or Presence: "
     "it is the Constellation's Key Attribute, which the index's Primary Attribute column used to say."),
    (r"the Root's (?:Attribute|Feeds) '([^']+)' is not an Attribute", "Error", "Data",
     "Write Might, Agility, Wits or Presence in the Root row's Attribute cell ('{1}' is none of them)."),
    (r"the Root's (?:Attribute|Feeds) is 'TBD'", "Fix", "Data",
     "Set the Root row's Attribute cell (Might, Agility, Wits, Presence): until then the Constellation has no Key Attribute."),
    (r"trees need a Key Attribute on the Root row", "Error", "Data",
     "Set the Root row's Attribute cell: a Constellation that is rolled Untrained needs its Key Attribute."),
    (r"sheet needs an Attribute column", "Error", "Data",
     "Add an Attribute column to the sheet and fill at least the Root row's cell: it is the Constellation's Key Attribute."),
    (r"a Parent cell on (.+?) is ignored", "Fix", "Data",
     "Move the Parent to the Root row (the row marked x) or clear the cell: the Parent is the Constellation's, not a Talent's."),
    (r"Parent names no Constellation in the book|has a parent of its own|cannot be its own Parent", "Error", "Data",
     "Mend the Parent cell on the Root row: it names the Constellation this one is a group of (Melee, Ranged, a magical "
     "discipline), spelled as that Constellation's tab is, and that Constellation may have no Parent itself."),
    (r"no Type cell on (.+?); typed '([^']+)' from the sheet", "Fix", "Data",
     "Fill the Type cell of those rows (Maneuver, Talent Maneuver, Activity or Endeavor); they are read as '{2}' meanwhile."),
    (r"of the last build (?:is|are) on no sheet now", "Decision", "Data",
     "These actions were in the last build and no sheet has a row for them now, so they are no longer written and Sync content "
     "takes them out of the compendium. If the row was renamed or removed on purpose there is nothing to do; if not, put it back."),
    (r"no sheet of actions in data/", "Fix", "Build",
     "No workbook in data/ has a sheet of actions (a tab with an Action Name, Activity or Endeavor column), so actions.json "
     "was left as the last build wrote it. Put the actions workbooks back in data/, or head the name column Action Name."),
    (r"the actions it held are not compared with the sheets", "Note", "Build",
     "The last actions.json could not be read, so the build cannot say which actions left the sheets; the next build can."),
    (r"the Root carries no \[VIGOR n\] block", "Error", "Data",
     "Write the Ancestry's Vigor per level in its Root's Automation cell, beside its other chassis blocks ([VIGOR 8]). The "
     "Root's blocks are the only source of an Ancestry's Vigor, Size, Speed, Senses and Traits."),
    (r"the Root carries no \[(SIZE|SPEED)", "Fix", "Data",
     "Write the [{1} ...] block in the Root's Automation cell so the sheet says it ([SIZE Medium], [SPEED 6]); the default "
     "is assumed meanwhile."),
    (r"the Root states no \[LANGUAGE", "Fix", "Data",
     "Write the Culture's languages in its Root's Automation cell, as [LANGUAGE Common, Serrovine]; until then the Culture "
     "grants none."),
    (r"an Ancestry needs its bloodline roots", "Error", "Data",
     "Mark the Ancestry's bloodline Talents 'h' in the Root column; the Ancestry's own Root is the row marked 'x'."),
    (r"also on sheet '([^']+)', which stands", "Fix", "Data",
     "Delete the duplicate row; the row on '{1}' is the one that ships."),
    (r"also on sheet '([^']+)', whose row is not enabled", "Fix", "Data",
     "Two rows for one action: delete the disabled one on '{1}', or decide which should ship."),
    # Filed under "Automation", not "Automation cell" (the review of 0.37.0): a WARNING of the
    # parse_rules or build_foundry step under "Automation cell" is taken out of the report in favour
    # of the Red cells analysis, which lists failures only, so a warning filed there was never shown.
    (r'the cell says "no automation" \(N/A\) and also carries rules', "Fix", "Automation",
     "The cell is marked N/A and has automation as well; the automation is what the build uses. Delete the N/A line, "
     "or delete the rules if the row really needs none."),
    # No row for a ring nobody wrote: the converter stopped looking for one (Mike, 2026-12-02: "No
    # need for you to look for places where an effect CAN be automated"). The report lists what is
    # wrong with what is written, never what could be written.
    (r"Effect says 'within (\d+) feet' but the Aura cell says (\d+) ft", "Fix", "Data",
     "The Aura cell and the Effect name different distances: make the Aura cell {1} ft, or mend the Effect's text."),
    (r"no Range; the book names none, so the table decides", "Note", "Data",
     "A spell with no Range: fill the Range column when the book names one; until then the table decides at the Cast."),
    (r"the (.+?) column(?:s)? (?:is|are) retired \(0\.16\.0\)", "Fix", "Data",
     "Move the cell into the Talent's Automation ([CHOICE Weapon Group or Technical Weapon], [TALENT Weapon Familiarity]) and delete the column."),
    (r"unknown column '([^']+)' \(ignored\)", "Fix", "Data",
     "Rename the column '{1}' to a header the converter knows, or ask Claude to read it (the sheet columns are listed in data/README.txt)."),
    (r"open in Excel; converting the last saved version", "Note", "Build",
     "Save the workbook in Excel before the build if the latest edits should be in it."),
    (r"enabled, but Requires '([^']+)', which is not", "Fix", "Data",
     "Enable '{1}' too, or disable this Talent: a Talent whose requirement never ships can never be bought in Foundry."),
    (r"enabled, but the constellation's root is not", "Fix", "Data",
     "Enable the Root (Enabled? = Yes) or disable the Talent: Foundry has no Root to reach it from."),
    (r"Weapon Familiarity|hands over free", "Fix", "Data",
     "Enable the Talent handed over free, or disable the one that hands it over."),
    (r"\[MANEUVER ([^\]]+)\] names a Maneuver whose row is not enabled", "Fix", "Data",
     "Set Enabled? = Yes on the '{1}' row of the actions workbook, or disable the Talent that grants it."),
    (r"TRAIT\(([^)]+)\): no shipping weapon, Maneuver, attack or Talent carries the trait", "Note", "Data",
     "The rule reads and waits. If {1} is a slip of the pen, mend the cell; otherwise author a weapon, a Maneuver, an adversary attack or a spell Talent carrying the {1} trait, or leave it until one exists."),
    (r"EFFECT\(([^)]+)\): no Maneuver applies an Effect of that name", "Note", "Data",
     "Check the spelling of '{1}' against the row that should apply it, or add [EFFECT APPLY: {1}] to that Maneuver's row; an Effect the GM adds by hand needs nothing."),
    # 0.43.0: a movement row's lines land with the drag. Above the older row for a row the system
    # runs another way.
    (r"this Maneuver is used by moving its token, so the drag applies only its APPLY and REMOVE lines about the mover", "Fix", "Data",
     "Take IF: RESULT (and the word target) off the line, so it lands on the mover whenever the token is dragged as this Maneuver; or move the line to a Maneuver that rolls its check from its own row."),
    (r"this Maneuver is run by the system another way .* so its APPLY and REMOVE lines apply nothing", "Fix", "Data",
     "Move the APPLY or REMOVE line to a Maneuver that is used from its own row, or ask for the built-in to apply the Effect itself; the line reads and does nothing where it is."),
    (r"this Maneuver rolls no check, so its APPLY and REMOVE lines that wait on a result", "Fix", "Data",
     "Declare the check on the row with a block, as in [CHECK Athletics vs Evade or Guard] (0.34.0), or remove IF: RESULT from the line so it stands whenever the Maneuver is used."),
    # 0.46.0: a row that sets the Bind (`[EFFECT APPLY: controlling; IF: RESULT(success)]`). The
    # build's own findings first (Data), then the failures of a cell ("Automation cell", which
    # the Red cells analysis fills), each keyed on a message's own words.
    (r"two lines set the Bind on a", "Error", "Data",
     "Keep one line that sets the Bind for each result: a Bind has one state at a time. Two lines for different versions of "
     "the Maneuver each take IF: COST(<n>)."),
    # A name that reads as an Effect of its own where a Bind's state may have been meant (a
    # warning of the parse, so never "Automation cell"). Above the older row for a name that
    # begins with a Condition's, whose words differ.
    (r"is read as a named Effect of its own and sets no Bind", "Fix", "Automation",
     "If the line was meant to set the Bind, name the state by its Condition (bound, controlling or controlled) with its result, "
     "as in [EFFECT APPLY: controlling; IF: RESULT(success)]; if a named Effect was meant, nothing needs changing."),
    (r"REMOVE does not take a Bind's state off|REMOVE does not take (Bound|Controlling|Controlled) off|REMOVE does not end a Bind", "Fix", "Automation cell",
     "Take the REMOVE line off: a Bind has one state at a time, so the line that APPLIES the new state replaces the old one. "
     "A row that ends a Bind is not read yet."),
    (r"after APPLY a Bind's state is named by its Condition, `(\w+)`", "Fix", "Automation cell",
     "Name the state by its Condition, with the result it follows, as in [EFFECT APPLY: {1}; IF: RESULT(success)]. "
     "After APPLY the Bind's state is the Condition's name (bound, controlling, controlled)."),
    (r"after APPLY a Bind's state is named by its Condition: ", "Fix", "Automation cell",
     "Say which state the Bind takes: bound, controlling or controlled, with the result it follows, as in "
     "[EFFECT APPLY: controlling; IF: RESULT(success)]. A row that forms a Bind where there is none is not read yet."),
    (r"a line that sets the Bind is written from the side of the creature using the Maneuver", "Fix", "Automation cell",
     "Write the line from the user's side, with no target: the message names the Condition that says the same thing from there."),
    (r"APPLY takes no UNTIL beside (Bound|Controlling|Controlled)", "Fix", "Automation cell",
     "Take the UNTIL off the line: a Bind lasts until something ends it or changes its state."),
    (r"sets the Bind from the card of the Maneuver's check, so it names the result", "Fix", "Automation cell",
     "Add the result to the line, as in [EFFECT APPLY: controlling; IF: RESULT(success)]."),
    # 0.44.0: how often a Maneuver may be used, the [LIMIT ...] block. The build's own findings
    # first (Data), then the failures of a cell ("Automation cell", which the Red cells analysis
    # fills), each keyed on a message's own opening words.
    (r"a LIMIT block is written on (an Activity's|an Endeavor's) row", "Error", "Data",
     "Take the [LIMIT ...] block off this row: only a Maneuver's uses are counted against a limit."),
    (r"the row has (\d+) LIMIT blocks; a row has one limit", "Error", "Data",
     "Keep one [LIMIT ...] block on the row."),
    (r"a LIMIT block is written on a row the system's own code runs \(([^)]*)\)", "Fix", "Data",
     "Take the [LIMIT ...] block off the {1} row: the uses of a Maneuver the system runs itself are not counted yet, Pass's excepted, "
     "so nothing reads it. If {1} should be counted, say so and it is built next."),
    (r"the row carries a LIMIT block and a LIMIT on its ([A-Z]+) line", "Fix", "Data",
     "Take the LIMIT off the {1} line: the block is the row's limit and the one counted, and the line's says the same thing the older way."),
    (r"the LIMIT block says \"([^\"]*)\" and the row's Frequency cell \(\"([^\"]*)\"\) reads as \"([^\"]*)\"", "Fix", "Data",
     "The block is the one counted ('{1}'). If the Frequency cell is right ('{2}'), change the block; if the block is right, reword the Frequency cell."),
    (r"how often a Maneuver's own row may be used is a block", "Fix", "Automation cell",
     "A row's limit is a block of its own, with no colon and no EFFECT: [LIMIT 1 round], [LIMIT 2 encounter], [LIMIT 1 encounter per target]. "
     "With a colon, LIMIT follows an effect and a semicolon and limits that one line: [EFFECT PERMIT: move; FOR: allies 0; LIMIT: round]."),
    (r"with a colon LIMIT is a component: it follows an effect and a semicolon", "Fix", "Automation cell",
     "How often a row may be used, [LIMIT 1 round], is read on a Maneuver's own row alone. On this row LIMIT can only follow an effect "
     "and a semicolon, where it limits that one line; otherwise take it out."),
    # The component's own shape. Not the comma message that ends with it, which has its row below.
    (r"(?<!which still does not read: )LIMIT is written `LIMIT: round` or `LIMIT: encounter`", "Fix", "Automation cell",
     "After an effect and a semicolon LIMIT takes one word: LIMIT: round or LIMIT: encounter. A Maneuver's own limit, with a number, "
     "another window or per target, is a block on a line of its own: [LIMIT 1 round]."),
    (r"a Condition's row has no limit to count|a Condition's row takes no LIMIT", "Fix", "Automation cell",
     "Take the LIMIT off the Condition's row: a Condition is not used, so there are no uses to count. A Maneuver's own limit is "
     "[LIMIT 1 round], on that Maneuver's row of an actions workbook."),
    (r"a LIMIT block is written on a Maneuver's own row", "Fix", "Automation cell",
     "Move the [LIMIT ...] block to the Maneuver's own row in an actions workbook; it is read nowhere else. A limit on one effect of a "
     "Talent is written after that effect: [EFFECT IMMUNE: prone; LIMIT: encounter]."),
    (r"LIMIT reads one number, the uses in one window", "Fix", "Automation cell",
     "A limit over more than one round (or encounter, or day) is not read yet. Write the uses in one window, as in [LIMIT 1 round], "
     "or mark the cell N/A and say what the row needs."),
    (r"LIMIT says how often the row may be used|LIMIT takes one limit, since a row has one|in LIMIT the number comes first"
     r"|LIMIT names one window|LIMIT names its window|LIMIT's number is 1 to|is not a window LIMIT reads"
     r"|a limit counted for each creature ends `per target`|is not read after LIMIT yet|a LIMIT block is the limit alone",
     "Fix", "Automation cell",
     "Write [LIMIT <n> <window>]: the number of uses (1 when left out), then opportunity, round, encounter or day, "
     "and `per target` last when each creature targeted is counted apart, as in [LIMIT 1 encounter per target]."),
    # 0.41.0: the Activity words (TRAVEL SPEED, INIT OPTION, CHECK on an Activity, an Activity's
    # INIT line). Above the 0.34.0 rows, whose patterns the CHECK messages here would otherwise meet.
    (r"a TRAVEL SPEED block is written on (a Maneuver's|an Endeavor's) row", "Error", "Data",
     "Take the [TRAVEL SPEED ...] block off this row, or set the row's Type cell to Activity if it is an Exploration Activity: only an Activity has a Travel Speed."),
    (r"an INIT OPTION block is written on (a Maneuver's|an Endeavor's) row", "Error", "Data",
     "Take the [INIT OPTION ...] block off this row, or set the row's Type cell to Activity if it is an Exploration Activity. A bonus to Initiative on a Maneuver or a Talent is [EFFECT INIT: 1 situation]."),
    (r"a CHECK block is written on an Endeavor's row", "Error", "Data",
     "Take the [CHECK ...] block off this Endeavor's row: an Endeavor rolls nothing through the system."),
    (r"the row has (\d+) TRAVEL SPEED blocks; an Activity has one Travel Speed", "Error", "Data",
     "Keep one [TRAVEL SPEED ...] block on the row."),
    (r"the row has (\d+) INIT OPTION blocks; an Activity offers one Constellation", "Error", "Data",
     "Keep one [INIT OPTION ...] block on the row: an Activity offers one Constellation, and the member's usual one is always the other choice."),
    (r"the row has (\d+) CHECK blocks; an Activity rolls one check", "Error", "Data",
     "Keep one [CHECK ...] block on the Activity's row."),
    (r"an Activity's CHECK block names what is rolled and nothing after it", "Error", "Data",
     "Write the block with the Constellation alone, as in [CHECK Endure]: on an Activity the GM applies the roll, so nothing follows `vs`."),
    (r"an Activity's CHECK block names one Constellation", "Error", "Data",
     "Name one Constellation in the Activity's block, as in [CHECK Endure], or write [CHECK relevant] for the member's own pick."),
    (r"an Activity's INIT line is read once, when the encounter begins", "Error", "Data",
     "Write the line with its value, its type and its FOR alone, as in [EFFECT INIT: 1 situation; FOR: allies]: FOR: allies is the other party members, FOR: self+allies everyone, and no FOR the member alone."),
    (r"this line is read on a character who owns the row, and no Talent grants this Activity", "Fix", "Data",
     "Nothing reads the line where it is. Take it off the Activity's row, or have a Talent grant the Activity with [MANEUVER <name>] if a character is meant to own it; what an Activity gives at the start of an encounter is written [EFFECT INIT: 1 situation; FOR: allies]."),
    (r"the TRAVEL SPEED block says \"([^\"]*)\" and the row's Movement Speed column says \"([^\"]*)\"", "Fix", "Data",
     "The block is the one read ('{1}'). If the column is right ('{2}'), change the block; if the block is right, mend the column or delete it."),
    (r"the Activity's CHECK block says \"([^\"]*)\" and the row's (?:Check column says|Constellation column and Effect read as) \"([^\"]*)\"", "Fix", "Data",
     "The block is the one read ('{1}'). If the row's column is right ('{2}'), change the block; if the block is right, mend the column or reword the Effect so they agree."),
    (r"the INIT OPTION block says \"([^\"]*)\" and the row's Initiative column says \"([^\"]*)\"", "Fix", "Data",
     "The block is the one read ('{1}'). If the column is right ('{2}'), change the block; if the block is right, mend the column or delete it."),
    # The same words as failures of a cell ("Automation cell", which the Red cells analysis fills).
    # The carrier refusal FIRST: the INIT OPTION one ends with a sentence about a bonus to
    # Initiative, and each row below is keyed on a message's own opening words, never on a sentence
    # another message carries too (the review of 0.41.0).
    (r"(TRAVEL SPEED|INIT OPTION) is written on an Exploration Activity's own row", "Fix", "Automation cell",
     "Move the [{1} ...] block to the Exploration Activity's own row in the actions workbook; it is read nowhere else."),
    (r"TRAVEL is written `\[TRAVEL SPEED|TRAVEL has SPEED after it|TRAVEL has no colon|TRAVEL SPEED takes one word|is not a Travel Speed|TRAVEL is a block of its own",
     "Fix", "Automation cell", "Write [TRAVEL SPEED full], [TRAVEL SPEED double] or [TRAVEL SPEED half]: one block, one word, no colon."),
    (r"INIT is written `\[INIT OPTION|INIT has OPTION after it|INIT OPTION names one Constellation|INIT is a block of its own, not an effect"
     r"|what an Activity offers for Initiative is a block of its own, with no EFFECT and no colon: write"
     r"|what an Activity offers for Initiative has no colon: write|a bonus to Initiative is an effect: write"
     r"|INIT OPTION names the Constellation a member may roll|has no rank of its own; offer "
     r"|so no row can name one: write `\[INIT OPTION relevant\]`|name the one the member may roll for Initiative"
     r"|names no Constellation: INIT OPTION names",
     "Fix", "Automation cell",
     "What an Activity offers for Initiative is a block of its own, [INIT OPTION Endure] (or [INIT OPTION relevant] for the member's own pick): "
     "one Constellation with a rank of its own, never a Maneuver, a group, a Lore or the Origin. "
     "A bonus to Initiative is an effect line, [EFFECT INIT: 1 situation]."),
    (r"is a component, and a component follows a semicolon", "Fix", "Automation cell",
     "Put a semicolon, not a comma, before IF, IFT, FOR, LIMIT, UNTIL or VALUE. The message prints the line with its semicolons, "
     "and says so when something else on the line still does not read. (A Maneuver's own limit is a block, [LIMIT 1 round], with no colon.)"),
    # 0.34.0: a Maneuver's check, declared.
    (r"the CHECK block says \"([^\"]*)\" and the row's Constellation column and Effect read as \"([^\"]*)\"", "Fix", "Data",
     "The block is the one read ('{1}'). If the row's column and Effect are right ('{2}'), change the block; if the block is right, mend the Constellation column or reword the Effect so they agree."),
    (r"the system runs this Maneuver itself .* so its CHECK block is read by nothing", "Fix", "Data",
     "Take the [CHECK ...] block off this row: the system runs the Maneuver itself (its own button or method) and never reads the row's check. "
     "Gain Control is the one exception: its own cell takes over from the system's code once it carries, beside the block, a line that "
     "sets the Bind and reads, as in [EFFECT APPLY: controlling; IF: RESULT(success)]."),
    (r"a ([A-Z]+) line takes the whole use of this Maneuver, so the check its CHECK block declares is never rolled", "Fix", "Data",
     "A row with a {1} line is used through that line and rolls nothing. Take the [CHECK ...] block off, or move the check to a Maneuver of its own."),
    (r"the row has (\d+) CHECK blocks; a Maneuver rolls one check", "Error", "Data",
     "Keep one [CHECK ...] block on the row. A choice is written inside it with 'or', as in [CHECK Athletics or Acrobatics vs Evade or Guard]."),
    (r"checks: \d+ rows? declare the check with a CHECK block; (\d+) still read from the Effect's prose", "Note", "Data",
     "{1} rows still have their check guessed from prose. AUTOMATION_GRAMMAR.md section 5, 'Declaring a check', prints the block for each; paste them when you reach those rows."),
    # 0.49.0: RESOLVE on a Condition's row. ABOVE the older RESOLVE rows, whose opening words these
    # messages share: on a Condition's row every refusal ends by saying the one block that reads
    # there, or that the row takes none, and the advice is that ending. The census line of the
    # Conditions build is a count and no finding, so it is skipped (it carries the words "RESOLVE
    # block", which `is_finding` takes for a finding).
    (r"^conditions: \d+ of \d+ Conditions the system runs say so with a RESOLVE block", None, None, None),
    (r"On this row the block is `\[RESOLVE ([^\]]+)\]`", "Fix", "Automation cell",
     "On a Condition's row the block names that row's own Condition and nothing else: there it is [RESOLVE {1}], beside any lines "
     "the row carries. The block is a marker (the system runs the Condition with or without it), so the cell may also simply lose it."),
    (r"so this row takes no RESOLVE block", "Fix", "Automation cell",
     "Take the [RESOLVE ...] block off this row: the system's own code runs nothing for this Condition that its row does not say. "
     "AUTOMATION_GRAMMAR.md section 4, `resolve`, lists the sixteen Conditions that take the block."),
    (r"RESOLVE has no colon(?!: that is)", "Fix", "Automation cell",
     "Take the colon out: the block is the keyword, a space and the word, as the message shows it."),
    # An effect tag written as a block of its own, or with its colon lost (0.36.0; on a Condition's
    # row since the review of 0.49.0: `[SPEED -N condition]`). Only the form that says "write": one
    # whose mended line still does not read reaches the row for that reason.
    (r"(?:is an effect tag, and an effect goes in an EFFECT block with a colon after the tag|begins an effect line, and an effect goes in an EFFECT block|is an effect tag and takes a colon): write ",
     "Fix", "Automation cell",
     "Write the line the message shows: an effect is [EFFECT <tag>: ...], with EFFECT in front of the tag and a colon after it."),
    (r"the row has (\d+) RESOLVE blocks; the block says one thing", "Error", "Data",
     "Keep one [RESOLVE ...] block on the Condition's row: it says one thing, that the system's own code runs the Condition."),
    # 0.40.0: RESOLVE, the row the system's own code runs. The first three are failures of a cell
    # (so "Automation cell", which the Red cells analysis fills); the rest are the build's.
    (r"is not something the system runs by a word", "Fix", "Automation cell",
     "RESOLVE names one of the words the system's own code runs (AUTOMATION_GRAMMAR.md section 4, `resolve`, lists them). Take the "
     "word the message offers, or take the block out: a row the table resolves by hand needs none."),
    # The last two carry the guard `RESOLVE has no colon` has above (the review of 0.49.0): when
    # the mended block still does not read, the row for THAT reason is the one reached. The
    # advice names no example word, since `[RESOLVE strike]` reads on a Maneuver's row alone.
    (r"RESOLVE takes one word|RESOLVE names what the system's own code runs|RESOLVE is a block of its own, not an effect(?!: that is)|RESOLVE is a feature and is written in brackets(?!: that is)",
     "Fix", "Automation cell",
     "Write one block: the keyword, a space and one word, in square brackets, with no EFFECT in front and no colon. Where the message "
     "shows the block, that is the one to write. A row is run by one thing."),
    (r"is a Maneuver the system runs, so `\[RESOLVE|is a Reaction, so `\[RESOLVE|is a Condition the system runs, so `\[RESOLVE"
     r"|RESOLVE is written on a Maneuver's own row, (?:or )?on the row of the Talent that gives a Reaction",
     "Fix", "Automation cell",
     "Move the block: a Maneuver's word (strike, move, recenter) goes on that Maneuver's own row, a Reaction's word (parry, give "
     "ground, posture) on the row of the Talent that gives it, a Condition's word (dying, fatigued) on that Condition's own row of "
     "data/conditions.xlsx, and nowhere else. Where the message offers a word of this row's own, that is most likely what was meant."),
    (r"the row has (\d+) RESOLVE blocks; a row is run by one thing", "Error", "Data",
     "Keep one [RESOLVE ...] block on the row."),
    (r"a RESOLVE block is written on a Maneuver's row, or on the row of the Talent that gives a Reaction\. An (Activity|Endeavor)", "Error", "Data",
     "Take the [RESOLVE ...] block off this {1}'s row. What the system runs for an Activity or an Endeavor has no word yet; say when you want one."),
    (r"is named for (.+?) and its block says (\[RESOLVE [^\]]+\]); the block is the one read", "Fix", "Data",
     "The block wins, so the row is run as {2} says. Rename it so its name does not promise {1}, or change the block."),
    (r"the system runs this row as (.+?), so its ([A-Z]+) line is read by nothing", "Fix", "Data",
     "Take the {2} line off, or move it to a Maneuver of its own: the system's own code runs this row and never reads the line."),
    (r"\[RESOLVE ([^\]]+)\]: (\d+) Basic rows are run as", "Fix", "Data",
     "Keep [RESOLVE {1}] on one Basic row. A character who owns none of them is given the first, so the others are never "
     "reached from a door with no row in hand (the Macro, a card's button)."),
    (r"\[RESOLVE posture\] is the general Posture rule, for a Talent of Evade or Guard", "Fix", "Data",
     "Move the Talent to the Evade or Guard sheet, or take the block off: the general Posture stands on the Defense its Talent is filed under."),
    (r"resolve: (\d+) of (\d+) rows the system runs declare it with a RESOLVE block; (\d+) are still run by their name", "Note", "Data",
     "{3} rows are still run by their name. AUTOMATION_GRAMMAR.md section 5 prints the [RESOLVE ...] block for each; a row keeps "
     "working without it until you say to end that."),
    (r"resolve: no shipping row is run as:", "Note", "Data",
     "Nothing to do unless one of these is a row you meant to ship: no enabled row declares the word or carries its name."),
    (r"is read as a named Effect of its own, not the Condition", "Fix", "Data",
     "Write the Condition's own name, with a whole number after one that carries a value (frightened 2); if a named Effect was meant, give it a name that does not begin with a Condition's."),
    (r"granted by a Talent, so not basic though typed \"Maneuver\"", "Fix", "Data",
     "Retype the row 'Talent Maneuver' on its sheet; the build reads it as granted meanwhile, so nothing ships wrong."),
    (r"also defined in ([\w.]+xlsx), which stands", "Note", "Data",
     "The same name in two workbooks: the first read stands. Delete the other once the move is done."),
    (r"needs a Group, the Weapon Group it feeds", "Error", "Data",
     "Fill the Group cell of the Ammunition row with the Weapon Group it feeds, as the Weapons sheet spells it (Bows, Crossbows, Slings)."),
    (r"a stack is 1 or more", "Error", "Data",
     "The number in brackets after an ammunition's name is how many make a stack: write 1 or more, as in Arrows (10), or drop the brackets."),
    (r"its Group '([^']+)' is the Weapon Group of no weapon", "Fix", "Data",
     "Make the Ammunition row's Group read as a Weapon Group on the Weapons sheet does (Bows, Crossbows, Slings), or no Reload will find it."),
    (r"Ammunition: no row feeds the Weapon Group '([^']+)'", "Fix", "Data",
     "Add an Ammunition row whose Group is {1}; until then those weapons Reload with nothing to take, and say so each time."),
    (r"ship to Foundry, but no weapon that takes them is enabled", "Note", "Data",
     "Nothing is wrong: the ammunition ships and waits. Set Enabled? = Yes on a bow, crossbow or sling on the Weapons sheet when it should be usable in Foundry."),
    # The Conditions workbook (0.33.0): data/conditions.xlsx is the only source for a Condition.
    (r'NEW CONDITION: "([^"]+)" is made by its row', "Note", "Data",
     "Nothing is wrong if {1} is meant to be a new Condition: it gets its own status on the token palette. If it is a slip "
     "for another row's name, mend the Condition cell in data/conditions.xlsx and build again."),
    # 0.40.1: Critically Hit is a Condition (four statuses that mirror the Zones' Critical Hit
    # effects), and the one family a sheet may leave without a row. A warning: the sheet builds.
    (r"no row for Critically Hit\. The system puts its four statuses on by itself", "Fix", "Data",
     "Add a row named Critically Hit to data/conditions.xlsx, with Takes Zone and [RESOLVE critically hit] (or N/A) in Automation: "
     "one row describes the four statuses (Critically Hit: Head, Torso, Arms, Legs). Until then they show the system's own text."),
    (r"row describes the four Zones' statuses together, and its Includes is read by nothing", "Fix", "Data",
     "Empty the row's Includes cell: the row describes four statuses that mirror the Zones, and nothing reads an Includes on it."),
    (r"takes a Zone: the system keeps one status for each Zone whatever the cell says", "Fix", "Data",
     "Set the row's Takes cell to Zone: the row describes one status for each Zone."),
    (r"no row for (.+?)\. Every Condition the system has needs its row", "Error", "Data",
     "Add a row to data/conditions.xlsx for {1}, or restore the one that was deleted: the system puts these on and takes "
     "them off itself, and the workbook is the only place their text is kept."),
    (r'Includes says "against X", and this Condition\'s Takes is not X', "Error", "Data",
     "Set the row's Takes to X, or take 'against X' out of its Includes cell: X is the creature that put the Condition on."),
    (r'includes "([^"]+)", which is no Condition', "Error", "Data",
     "The Includes cell names {1}, which is no row of the Conditions sheet: fix the spelling, or add the row."),
    (r"includes itself", "Error", "Data", "Take the Condition's own name out of its Includes cell."),
    (r"two rows describe the Condition|would be read as the Condition|/ Conditions / [^:]+: also defined", "Error", "Data",
     "Two rows carry one name (a suffix such as N or [X] does not make a new one): keep one row."),
    (r"Takes is blank, N, Zone or X|Takes says '.*' and the name ends", "Error", "Data",
     "Set the row's Takes cell to blank, N, Zone or X, and keep it the same as any suffix in the name."),
    (r"Takes is N, and the system keeps no value for", "Error", "Data",
     "This Condition carries no value in the system, so -N would always count 1: clear the Takes cell and write whole numbers, "
     "or ask Claude to give the Condition a value."),
    # 0.39.0: durations in rounds, and a Condition's own value dropping. Two findings of the
    # Conditions build first ("Automation", never "Automation cell"), then the cells' own messages.
    (r"two lines say different things of how the value drops", "Error", "Automation",
     "A Condition has one value, so it has one clock: keep `UNTIL: each round -1` on ONE line of the row in data/conditions.xlsx "
     "and take it off the other. Every line that reads -N follows the value as it drops."),
    (r"lines carry the same UNTIL: each", "Note", "Automation",
     "The Condition has one value, so `UNTIL: each round -1` on one line is enough; the others can lose it. Nothing is wrong."),
    (r"a round is counted from when the effect goes on, never from the round's start or end", "Fix", "Automation cell",
     "Mike's rule (2026-11-19): durations are counted from when they are applied. Write how many rounds it lasts, `UNTIL: 1 round` "
     "or `UNTIL: 2 rounds`; on a Condition's own row, `UNTIL: each round -1` for a value that drops."),
    (r"`each round -1` lowers a Condition's own value as rounds pass, and is written on that Condition's row", "Fix", "Automation cell",
     "`each round -1` is how a Condition's own number drops, and belongs on that Condition's row of data/conditions.xlsx. "
     "On a Maneuver's APPLY or GIVE line write how long the thing lasts instead: `UNTIL: 2 rounds`."),
    (r"the system alone puts .+? on and takes it off, and its value is told to drop as rounds pass", "Decision", "Automation",
     "The system puts this Condition on and takes it off by its own rules (Dying, Wounded). A value that drops each round "
     "would end it at 0 behind those rules. If that is meant, nothing to do; otherwise take the UNTIL off the line."),
    (r"UNTIL is a component, not a line of its own|is a component, not a line of its own|is a component and takes a colon", "Fix", "Automation cell",
     "IF, IFT, FOR, LIMIT, UNTIL and VALUE follow an effect after a semicolon and take a colon: "
     "[EFFECT CHECK: -N condition; UNTIL: each round -1]. (LIMIT is also a block of its own on a Maneuver's row, [LIMIT 1 round], "
     "with no colon.) A Condition's row with no modifier line (Stunned) cannot say "
     "how its value drops yet: tell Claude and the word comes with it; mark the cell N/A meanwhile. (Slowed's line is "
     "[EFFECT SPEED: -N condition; UNTIL: each round -1].)"),
    (r"on a Condition's row UNTIL says how its value drops as rounds pass|on a Condition's row write `each round -1`", "Fix", "Automation cell",
     "On a Condition's own row the one thing UNTIL reads is the value dropping: `UNTIL: each round -1` (or `each 2 rounds -1`), "
     "counted from when the Condition went on. There is no round's start or end to count to."),
    (r"a custom effect lasts as its Duration says", "Fix", "Automation cell",
     "A custom effect typed on the Effects tab takes its Duration from the row's own Duration choice; a count of rounds is "
     "not read there yet. Take the UNTIL off the line."),
    (r"on a Condition's row reads `UNTIL: each round -1`", "Fix", "Automation cell",
     "A Condition's row reads only how its own value drops (`UNTIL: each round -1`). How long a Condition itself lasts is not "
     "read on its row yet: say which Condition wants it and Claude will plan the word; meanwhile leave the UNTIL off."),
    (r"`UNTIL: each round -1` lowers a Condition's own value, and this Condition takes none", "Fix", "Automation cell",
     "Only a Condition with a value can drop: put N in the row's Takes cell, or take the UNTIL off the line."),
    (r"does not take UNTIL: a bonus lasts as long as the thing that carries it", "Fix", "Automation cell",
     "A bonus line has no duration of its own. If a Maneuver should put on something that lasts, write it as an Effect: "
     "[EFFECT APPLY: <Name>; UNTIL: 2 rounds]. If this is a Condition's value dropping, the line belongs on its row of "
     "data/conditions.xlsx with `UNTIL: each round -1`."),
    (r"is not a count of rounds|a value that drops is written `each round -1`|does not say how much it drops|the drop is a minus and a whole number|does not say how many: write `1 round`|a duration in rounds is written",
     "Fix", "Automation cell",
     "A duration in rounds is `UNTIL: <N> rounds` (1 to 99), counted from when the thing goes on. A Condition's value that drops "
     "is `UNTIL: each round -1` (or `each 2 rounds -1`) on that Condition's own row."),
    # 0.38.0: a Defense a Condition takes away. ABOVE the row below and the immunity rows: the
    # table is case blind and the first match wins, and those rows hold the word "cannot" and the
    # words "is read on a Condition's row for now".
    # Two warnings of the Conditions build, so "Automation" and never "Automation cell" (a warning
    # of that step filed there is taken out of the report in favour of the Red cells analysis).
    # 0.48.0: awareness. `IFT: X`, the creature a Condition is about, and the Conditions sheet's
    # "X counts as" column. ABOVE the older rows of a Condition's row ("on a Condition's row does
    # not take"), and each keyed on a message's own words.
    # The review of 0.48.0: a recommendation says "write" only of what reads where the line
    # stands. `IFT: X` reads on one kind of row, so the slips below are told the slip alone.
    (r"`-?N` is the value of a Condition that takes N, and `IFT: X`", "Fix", "Automation cell",
     "A row of data/conditions.xlsx takes N (its own value) or X (the creature it is about), never both, so one line cannot be "
     "scaled by N and be about X. On a row that takes X put a whole number in place of N; on a row that takes N take the IFT: X off."),
    (r"could never hold together", "Fix", "Automation cell",
     "A creature is Concealed, Hidden or Undetected to another, never two of them at once, so a line that asks for two never "
     "counts. Give each state a line of its own on the same Talent: they count once on a roll, the stronger."),
    (r"does not read IF: EFFECT\([^)]*\) beside IF: CLAIM", "Fix", "Automation cell",
     "On an attack line, whether you are Hidden to a defender is asked when each defender is known, and a claim is asked at the "
     "die, before that. Take one of the two off the line."),
    (r"EFFECT\(observed\) is not read", "Fix", "Automation cell",
     "Observed is no Condition: it is what a creature is when it is none of Concealed, Hidden and Undetected, and a bonus line "
     "cannot ask for none of them yet. Take the condition off, or say which state the line waits for."),
    (r"X takes nothing in parentheses", "Fix", "Automation cell",
     "Take the parentheses off: X is a bare word. It is read after IFT: on a row of data/conditions.xlsx whose Takes is X, where "
     "it is the creature the Condition is about."),
    (r"X is the roll's other party", "Fix", "Automation cell",
     "X is asked about after IFT:, never after IF:, and only on a row of data/conditions.xlsx whose Takes is X."),
    (r"IFT: X is given twice", "Fix", "Automation cell",
     "Keep one IFT: X on the line."),
    (r"reads IFT: X on the row of a Condition whose Takes is X", "Fix", "Automation cell",
     "IFT: X is read on a row of data/conditions.xlsx whose Takes is X, and nowhere else. Where the message offers it, ask what "
     "the other creature has instead with IFT: EFFECT(<name>); beside a FOR that reaches others, an aura's ring or a claim that "
     "is not read either, and the IFT: X simply goes."),
    (r"so IFT: X could never hold", "Fix", "Automation cell",
     "This tag's roll has no other creature in it (an Initiative, a Speed), so a line about the creature X can never count. "
     "Take the IFT: X off, or move the bonus to a tag that is rolled against a creature (DEF, ATK, CHECK)."),
    (r"this Condition is about nobody: put X in the row's Takes cell", "Fix", "Automation cell",
     "IFT: X needs a creature for X to be. Put X in the row's Takes cell (as Hidden, Concealed and Undetected have), or take the "
     "IFT: X off the line."),
    (r"mine\) is not read: ", "Fix", "Automation cell",
     "Hidden, Undetected and Concealed are one creature's state to another, so there is nobody for `mine` to be. Take the "
     "`, mine` off; what is left is asked of the roll's two creatures wherever the line already reads EFFECT(...)."),
    # A warning of the parse (the review of 0.48.0), so "Automation" and never "Automation cell".
    (r"VISIBLE cannot tell who is", "Fix", "Automation",
     "The Maneuvers tab cannot tell who is Concealed, Hidden or Undetected to whom, so a VISIBLE block that names one of them "
     "always lists its row. If the row should be listed only when there is something to hide behind, write "
     "[VISIBLE concealment or cover]; otherwise take the word out of the block."),
    # The Conditions build's own (never "Automation cell": the report drops that step's
    # "Automation cell" findings in favour of the Red cells analysis).
    (r"acts? only while \w+ is a status on the token", "Decision", "Data",
     "A creature is usually Concealed, Hidden or Undetected to one creature (a Hide, a Sneak, the light), and then only the "
     "row's bonus lines are read. A CANNOT, COST, IMMUNE, MUST or COVER line on one of those three rows acts only while the "
     "Condition is a status on the token, which means to everyone. Leave it if that is meant; if it should hold against the "
     "one creature too, say so and Claude will plan it."),
    (r"X counts as says \"[^\"]*\", and this Condition's Takes is not X", "Error", "Data",
     "The X counts as cell says what the creature X counts as, so the row needs a creature: put X in its Takes cell, or empty "
     "the X counts as cell."),
    (r"X counts as \"[^\"]*\", which is no Condition", "Error", "Data",
     "The X counts as cell names Conditions, by the names in the Condition column, separated by commas (Hidden: Wrong-Footed). "
     "Mend the name, or add that Condition's row."),
    (r"X cannot count as .* itself", "Error", "Data",
     "A Condition cannot make X count as that same Condition. Name another one in the X counts as cell, or empty it."),
    (r"X counts as is not read on this row yet", "Decision", "Data",
     "The X counts as column is read on the Concealed, Hidden and Undetected rows, where X is the creature that does not see you. "
     "On another row the cell is kept and does nothing. If this Condition should make X count as something (Grabbed and Grabbing), "
     "say so and Claude will plan it; otherwise empty the cell."),
    (r"and its X counts as is read by nothing", "Fix", "Data",
     "A row that describes the four Zones' statuses (Exposed, Critically Hit) carries no lines and no X counts as. Empty the cell."),
    # 0.47.0: cover. ABOVE the immunity rows, which hold the words "is read on a Condition's row
    # for now", and each keyed on a message's opening words.
    (r"write `UNTIL: movement( or attack)?`|write `UNTIL: attack`", "Fix", "Automation cell",
     "A window that ends when the creature moves or attacks is written UNTIL: movement or attack (or movement, or attack, alone) "
     "after APPLY, as in [EFFECT APPLY: taking cover; UNTIL: movement or attack]. Movement is any movement of the creature's "
     "own, a Step, a Crawl and a Rush included; an attack is any attack it makes."),
    (r"a window that ends when the creature moves or attacks is read after APPLY alone", "Fix", "Automation cell",
     "UNTIL: movement or attack is read after APPLY alone, on a Maneuver's own row: a result a Maneuver gives and an ALTER's "
     "duration are counted in Opportunities or rounds. Write this window in Opportunities or rounds; on a Maneuver's row an "
     "Effect that ends at an event is put on with [EFFECT APPLY: <Name>; UNTIL: movement or attack]."),
    (r"`COVER:` makes the cover a creature has better and is read on a Condition's row for now", "Fix", "Automation cell",
     "COVER is read on a row of data/conditions.xlsx alone for now (Taking Cover: [EFFECT COVER: +1]). On a Maneuver's row "
     "write the line that puts the Condition on: [EFFECT APPLY: taking cover; UNTIL: movement or attack]. If a Talent should "
     "make cover better, say which; mark the cell N/A meanwhile."),
    (r"COVER is written `COVER: \+<n>`|COVER takes one number|COVER: a comma with nothing beside it|COVER takes a number of grades|cover made better by 0 grades"
     r"|cover made worse is not read yet|COVER makes cover better by 1 to|COVER takes nothing after a semicolon|COVER does not take",
     "Fix", "Automation cell",
     "On a Condition's row the line is [EFFECT COVER: +1]: a whole number of grades, 1 to 3, by which the cover the creature has "
     "is better, with nothing after it. What cover a creature has against an attacker is found or set on the attack, never "
     "written in a cell."),
    # The list of windows (older than 0.47.0, which lengthened it for APPLY; it met no row).
    (r"a window is written `giver opportunity`", "Fix", "Automation cell",
     "Write the window as one of the shapes the message lists: giver opportunity, recipient opportunity <N>, <N> rounds or "
     "encounter; after APPLY also an edge (giver opportunity end) or an event (movement or attack)."),
    # Two warnings of the Conditions build (the review of 0.47.0), so "Automation".
    (r"a COVER line on a Condition that takes X makes cover better against every attacker", "Decision", "Automation",
     "The line is read for whoever has the Condition, against every attacker. If the cover should be better only against the "
     "creature X, say so and Claude will plan the word; otherwise nothing to do."),
    (r"COVER lines on one row: the largest alone counts", "Fix", "Automation",
     "Keep one COVER line on the row: a Condition makes cover better once, by its largest line."),
    # 0.45.0: what a Condition forbids. ABOVE the 0.38.0 rows, whose patterns hold "CANNOT".
    # The first is a warning of the Conditions build, so "Automation" and never "Automation cell".
    (r"the sheet says what a Condition forbids, so its rows alone decide what stops movement", "Fix", "Automation",
     "The Conditions sheet now says what stops movement, so Prone and Supine stop only what their own rows say. Write the cell "
     "the message names in that row's Automation cell of data/conditions.xlsx (Prone: [EFFECT CANNOT: move, step, rush, leap, "
     "squeeze]; Supine: [EFFECT CANNOT: movement]), then run sync_conditions.cmd and Sync content. If the Condition should stop "
     "less than it did, tell Claude and this reminder goes."),
    # The banner of the lines a lenient Conditions build skipped, and its second line, which
    # holds the word "error": each line listed under it is its own finding.
    (r"CONDITION LINES NOT READ|Each is stored on its Condition as an error|Condition on a sheet's Effects tab\. The rest of the row stands|stops on the first of them until the cell is mended", None, None, None),
    # The parts census of build_foundry.mjs (0.52.0; assets/lib/parts_build.mjs): warnings of the
    # build, so "Automation", never "Automation cell" (the report drops those that are no failure).
    (r"SUBORDINATE names .*, (whose row is not enabled|and no sheet of actions has a row of that name now)", "Fix", "Automation",
     "A row's SUBORDINATE line names a Maneuver that no enabled row carries, so using the row performs nothing and says so. "
     "Set the named row's Enabled? cell to Yes, or mend the name to the row's name as its sheet prints it."),
    (r"SUBORDINATE names .*, which (the system runs itself|is paid for another way)", "Decision", "Automation",
     "A row the system runs itself (Recenter, Raise a Shield, Reload, Gain Control, Pass, a selected Rush or Leap) or pays for "
     "another way is not performed as part of another Maneuver yet, so using this row is refused and spends nothing. A Strike, a "
     "Move and a Step are written as [EFFECT SUBORDINATE: Quick Strike], [EFFECT SUBORDINATE: Focused Strike], [EFFECT "
     "SUBORDINATE: Move] and [EFFECT SUBORDINATE: Step]. For any other, tell Claude and the word is planned; mark the cell N/A meanwhile."),
    (r"SUBORDINATE names .*, which performs a part of its own", "Decision", "Automation",
     "A part within a part is not read yet: the Maneuver named is refused when this row is used. Write the inner Maneuver's own "
     "parts on this row, one line each, or tell Claude and nesting is planned."),
    # SUBORDINATE (0.25.0), and its parts (0.52.0): what a Maneuver's row performs as part of itself.
    # None of these messages had a row before 0.52.0. Each is keyed on its own opening words.
    (r"names no kind of Strike|the two-action Strike is the Focused Strike", "Fix", "Automation cell",
     "Say which Strike the row makes as a part: [EFFECT SUBORDINATE: Quick Strike] for the one-action Strike, or "
     "[EFFECT SUBORDINATE: Focused Strike] for the two-action one."),
    (r"a Committed Strike is Prepared, and is not performed as part of another Maneuver yet", "Fix", "Automation cell",
     "A part is a Quick Strike or a Focused Strike for now: name one of the two. If the row should make a Committed Strike as a "
     "part, tell Claude and the word is planned; mark the cell N/A meanwhile."),
    # 0.53.0: drawing and stowing as a part of a row (Quick Draw).
    (r"is an Interact: write `SUBORDINATE: Interact`", "Fix", "Automation cell",
     "A draw or a stow made as part of a row is written as the act: [EFFECT SUBORDINATE: Interact], once for each item "
     "drawn or stowed (Quick Draw writes it twice, one for each hand)."),
    (r"one part to a line: a row that performs", "Fix", "Automation cell",
     "Write the line once for each part, in the order the parts are made: two lines of [EFFECT SUBORDINATE: Move] for \"Move twice\"."),
    (r"names no Maneuver: SUBORDINATE names the Maneuver performed", "Fix", "Automation cell",
     "SUBORDINATE names a Maneuver by the name its row prints on a sheet of actions, or one of Quick Strike, Focused Strike, "
     "Move, Step or Interact. Mend the name, or add the row."),
    (r"a subordinate Maneuver is written `SUBORDINATE: <Maneuver>`|is a Constellation: SUBORDINATE names|cannot be its own subordinate"
     r"|SUBORDINATE is written on the Maneuver's own row|SUBORDINATE does not take|SUBORDINATE acts when the Maneuver is used"
     r"|a subordinate Maneuver is performed when its Maneuver is used|a subordinate Maneuver is an effect",
     "Fix", "Automation cell",
     "Write one part to a line on the Maneuver's own row, as [EFFECT SUBORDINATE: Aid] or [EFFECT SUBORDINATE: Quick Strike]: "
     "one name, then only IF: EFFECT(<name>, used), IF: RANK(...) or LIMIT: after a semicolon. A row that performs several "
     "parts writes one line for each, in order."),
    # The MUST census of build_foundry.mjs: a warning of the build, so "Automation".
    (r"MUST names \".*\", and (no sheet of actions has a row of that name now|that row is)", "Fix", "Automation",
     "A Condition's MUST line names a Maneuver that no enabled Maneuver row carries, so a creature with the Condition could use "
     "nothing but Pass. Mend the name in the Condition's Automation cell of data/conditions.xlsx to the row's name as its sheet "
     "prints it, or set the row's Enabled? cell to Yes, then run sync_conditions.cmd and Sync content."),
    (r"`MUST:` names the only Maneuvers a creature may use and is read on a Condition's row for now", "Fix", "Automation cell",
     "The only Maneuvers a creature may use are read on a row of data/conditions.xlsx alone for now (Restrained: [EFFECT MUST: "
     "escape]). If a Talent or a Maneuver should hold a creature to a few Maneuvers, say which; mark the cell N/A meanwhile."),
    (r"MUST is written `MUST: <Maneuver>|names no Maneuver: MUST names|is a Constellation: MUST names|MUST names the Maneuvers a creature may still use|MUST takes no value and no type|MUST: a comma with nothing beside it|MUST does not take"
     r"|MUST takes a comma between Maneuvers|Pass is always allowed under a MUST|MUST takes nothing after a semicolon",
     "Fix", "Automation cell",
     "Write the line as [EFFECT MUST: escape]: the Maneuvers the creature may still use, by the name each row prints, with "
     "commas between and nothing after. Pass is always allowed and is not written. A Reaction or a Posture cannot be named."),
    (r"no CANNOT line takes Evade away while", "Fix", "Automation",
     "Put [EFFECT CANNOT: evade] in the Grabbed row's Automation cell of data/conditions.xlsx (in place of N/A), then run "
     "sync_conditions.cmd and Sync content. Through 0.37.0 the system made Evade unusable while Grabbed or Restrained in its own "
     "code; since 0.38.0 the row says it, and until the line is there neither Condition takes a Defense away. Restrained needs "
     "no line of its own: it counts as Grabbed. If Grabbed should NOT take Evade away, tell Claude and this reminder goes."),
    (r"a CANNOT line on a Condition that takes X takes the Defense away against everyone", "Decision", "Automation",
     "The line is read for whoever has the Condition, against every attacker. If it should hold only against the creature X, "
     "say so and Claude will plan the word; otherwise nothing to do."),
    (r"`CANNOT:` says what a creature cannot use and is read on a Condition's row for now", "Fix", "Automation cell",
     "What a creature cannot use is read on a row of data/conditions.xlsx alone for now (Grabbed: [EFFECT CANNOT: evade]). "
     "If a Talent or a Maneuver should take a Defense away, say which, and the word comes with it; mark the cell N/A meanwhile."),
    (r"CANNOT is written `CANNOT: <Defense>`|CANNOT names one Defense to a line|CANNOT names a Defense|CANNOT: a comma with nothing beside it|CANNOT takes no value and no type|CANNOT takes one Defense and nothing beside it|CANNOT does not take"
     r"|a Defense and a kind of movement are separate lines|is not a kind of movement CANNOT reads|`movement` is every kind already"
     r"|CANNOT has no word for \"all but\"|CANNOT takes nothing after a semicolon",
     "Fix", "Automation cell",
     "CANNOT takes one Defense, as [EFFECT CANNOT: evade] (Evade, Guard, Endure or Awareness), or kinds of movement, as [EFFECT "
     "CANNOT: move, step] (move, step, crawl, rush, leap, squeeze, or movement for all six). Each goes on a line of its own, with "
     "nothing after it. \"May use only Escape\" is [EFFECT MUST: escape]. What stops a creature using Reactions alone, or acting "
     "at all, has no word yet: say what is wanted and Claude will propose it."),
    (r"cannot name a Condition|the name reads as a named Effect|would read the name as something else|the name cannot be written in a cell|cannot read the name",
     "Error", "Data", "Rename the Condition: the name already means something else where a cell is read (a VISIBLE word, a weapon or a "
     "creature phrase, Exposed, Critically Hit), so nothing could ever ask for it."),
    # 0.49.0: the System column is retired (Mike, 2026-12-04: "we have [RESOLVE] grammar for this
    # now"). A sheet that still has one builds, and is told once.
    (r"the System column is retired and read by nothing", "Fix", "Data",
     "Delete the System column from the Conditions sheet of data/conditions.xlsx: nothing reads it. Which Conditions the system "
     "runs is the system's own list, and a row may say so in its Automation cell with its own block, as [RESOLVE dying] on the Dying row."),
    # ("Error", "Data"), not "Automation cell" (the review of 0.40.1): the report puts the Red
    # cells analysis in the place of parse_rules' "Automation cell" findings that are no Error,
    # and such a line parses on a Condition's row, so the cell is not red and the one message that
    # stopped the build was on no sheet.
    (r"the Exposed row describes the four Zones' statuses together and carries no lines", "Error", "Data",
     "Set the Exposed row's Automation cell to [RESOLVE exposed] (or N/A) and nothing else: an Exposed Zone is read off the Zone, "
     "and the row only holds the text."),
    (r"the Critically Hit row describes the four Zones' statuses together and carries no lines", "Error", "Data",
     "Set the Critically Hit row's Automation cell to [RESOLVE critically hit] (or N/A) and nothing else: what a Critical Hit "
     "does to each Zone is the system's own, and the row only holds the text."),
    (r"only the system's own Conditions take a Zone", "Error", "Data",
     "Only Exposed and Critically Hit take a Zone. If this row is meant to be one of them, name it exactly Exposed or "
     "Critically Hit; otherwise set its Takes cell to blank, N or X."),
    # 0.36.0: one Condition counts once on a roll; a bare CHECK reaches every roll.
    # Both are warnings, so "Automation" (see the N/A row above for why).
    (r"A Condition counts once on a roll", "Fix", "Automation",
     "Two lines of this row reach the same roll, and only the stronger counts there. Where one of them is a bare CHECK, which reaches "
     "every roll and Threshold, a DEF, ATK or INIT line of the same size beside it can be deleted (Frightened is one line: "
     "[EFFECT CHECK: -N condition]). Otherwise leave both: each still counts on the rolls the other does not reach (a SKILL line "
     "does not reach the default Initiative, so an INIT line beside it is not covered)."),
    (r"is not read on a Defense yet", "Fix", "Automation",
     "A line that asks about the roll's own rank (IF: RANK(roll ...)) never reaches a Defense's number. If the bonus is for checks, "
     "write SKILL in place of CHECK; if it should reach Defenses too, say so and Claude will plan it."),
    # 0.35.0: the sheet's two texts. Effect is the rules text; Description is the flavor line.
    (r"no Effect; players will read nothing for this Condition", "Fix", "Data",
     "Write the Effect cell: it is the tooltip on the Condition's row and on the token's hover card, and the reference tables' text. "
     "(The Description cell is the one line of flavor, and may be blank.)"),
    (r"sheet needs Condition and Effect columns", "Error", "Data",
     "Head the rules-text column of data/conditions.xlsx 'Effect'. Since 0.35.0 'Description' is the flavor line; a sheet with only "
     "Description is the older shape, and the build will not guess which text it holds."),
    (r"the roster's conditions block and assets/conditions\.json disagree", "Fix", "Build",
     "Run node assets/build_all.mjs --conditions (sync_conditions.cmd): the two are written together, and one of them is from an older build."),
    # 0.35.1: `[X]` in a Condition's text is the creature it is about.
    (r"the text writes a bare X and no \[X\]", "Fix", "Data",
     "In that row's Effect cell of data/conditions.xlsx write [X] wherever the creature's name should appear "
     "(\"[X] Controls your weapon\"). The sheet's tooltip and the token's hover card then print the name; the "
     "reference tables print [X] as typed."),
    (r"the text writes \[X\], and this Condition's Takes is not X", "Fix", "Data",
     "Either set the row's Takes cell to X (the Condition is about one other creature) or take the [X] out of its text: "
     "with no creature to name, it prints as typed everywhere."),
    # 0.37.0: a cost raised by a Condition. Before the immunity rows, whose patterns would also
    # match a COST line's message about a trait's name.
    (r"`COST:` raises what a thing costs and is read on a Condition's row for now", "Fix", "Automation cell",
     "A cost raised by a trait is read on a row of data/conditions.xlsx alone for now (Heedless: [EFFECT COST: 1; IF: TRAIT(Concentrate)]). "
     "If a Talent or a Maneuver should change a cost, say which, and the word comes with it; mark the cell N/A meanwhile."),
    (r"COST names the trait of what costs more|COST names one trait to a line|COST takes one condition|COST takes one number|COST: a comma with nothing beside it|COST is written `COST: <n>|a cost made cheaper is not read yet|a cost raised by 0 does nothing|COST raises a cost by 1 to|is not a trait's name: .*EFFECT COST|COST does not take (?!IF: COST)", "Fix", "Automation cell",
     "Write the line as [EFFECT COST: 1; IF: TRAIT(Concentrate)]: a whole number of extra actions, then the one trait of what costs "
     "more, named by one word. A second trait is a second line. A cost made cheaper, a cost raised for everything and a Maneuver named "
     "as the target have no word yet: say what is wanted and Claude will propose it."),
    (r"after a semicolon the cost is a condition", "Fix", "Automation cell",
     "On an APPLY or REMOVE line the cost is a condition: write IF: COST(2), the version of the Maneuver that was used. "
     "COST: at the start of a line is a different thing (a Condition raising what a thing costs)."),
    # A warning of the build, so "Automation" (see the N/A row above for why).
    (r"COST with TRAIT\(.+\): (?:no shipping Maneuver carries the trait|only Maneuvers that cost no actions carry the trait)", "Fix", "Automation",
     "No shipping Maneuver that costs actions carries that trait written alone, so the line raises nothing. Check the spelling "
     "against the Traits column of the Maneuvers (Concentrate), or leave it: it holds once such a Maneuver ships."),
    (r"COST with TRAIT\(.+\) does not reach", "Note", "Automation",
     "Since 0.53.0 a raise reaches whatever is paid in actions, wherever it is paid. The things named cost none: a Pass, a Close "
     "(priced as the Step it is), or a Talent with no cost of its own. Nothing to do, unless one of them was meant to cost actions."),
    (r"the traits kept for when its row cannot be read", "Fix", "Build",
     "Claude: bring the `traits` of that word's entry in RESOLVERS (foundry/starwrought/module/documents/maneuvers.mjs) level with the row's Traits cell. "
     "Nothing for Mike to do: the row is what the system reads, and the kept list only stands in when the row cannot be read."),
    # 0.35.0: immunity to a trait.
    (r"`IMMUNE: TRAIT\(\.\.\.\)` is read on a Condition's row for now", "Fix", "Automation cell",
     "Immunity to a trait is read on a row of data/conditions.xlsx alone for now (Blinded: [EFFECT IMMUNE: TRAIT(Visual)]). "
     "If a Talent should grant it, say which, and it comes with that Talent; mark the cell N/A meanwhile."),
    (r"IMMUNE names one trait to a line|TRAIT\(\.\.\.\) names a trait|is not a trait's name", "Fix", "Automation cell",
     "Write one trait to a line, as [EFFECT IMMUNE: TRAIT(Visual)], and a second line for a second trait. A trait is named by one "
     "word, its first word as the Traits column writes it (Reach, not Reach 5)."),
    (r"takes nothing after it on a Condition's row yet", "Fix", "Automation cell",
     "Write the line alone, as [EFFECT IMMUNE: TRAIT(Visual)]: it acts for whoever has the Condition. If the immunity should be "
     "limited or conditional, say how and Claude will propose the word."),
    # 0.49.0: SPEED on a Condition's row is the Speed itself. Above the general row, whose pattern
    # ("a Condition's row takes") this message would match.
    (r"SPEED on a Condition's row takes no IF, IFT, FOR or LIMIT", "Fix", "Automation cell",
     "Take the IF, IFT, FOR or LIMIT off the line: a creature's Speed is worked out with no roll and no attack in hand, so nothing "
     "can be asked there. The line stands alone, with a whole number or, on a row whose Takes is N, -N and UNTIL: each round -1 "
     "(Slowed: [EFFECT SPEED: -N condition; UNTIL: each round -1])."),
    (r"is not read on a Condition's row yet|on a Condition's row does not take|on a Condition's row yet|a Condition's row takes", "Fix", "Automation cell",
     "A Condition's row reads CHECK, SKILL, ATK, DEF, INIT and SPEED lines, its own [RESOLVE ...] block where the system runs the Condition, IMMUNE: TRAIT(...) written alone, COST: <n>; IF: TRAIT(...), CANNOT (a Defense, or kinds of movement), MUST: <Maneuver> and COVER: +<n>, all of which act for whoever has "
     "the Condition; a modifier line may ask about the attack it answers (IFT: RANGED, MELEE, BLOW, BLAST, BLIGHT, BEGUILEMENT, TRAIT(...)) and, on a row whose Takes is X, about that creature (IFT: X). "
     "What this line asks for has no word there yet: say what the Condition should do and Claude will propose it, and "
     "mark the cell N/A meanwhile."),
    (r"is a Condition's own value|this Condition takes none", "Fix", "Automation cell",
     "-N is the Condition's own value: write it only on a row of data/conditions.xlsx whose Takes is N; anywhere else write a whole number."),
    (r"assets/conditions\.json could not be registered|no Conditions workbook in data/", "Fix", "Build",
     "Run node assets/build_all.mjs --conditions (sync_conditions.cmd) to rebuild assets/conditions.json from data/conditions.xlsx."),
    (r"CONDITION ERRORS", None, None, None),      # a banner, skipped
    (r"also defined in ([\w.]+xlsx)$|also defined in ([\w.]+xlsx)\b(?!, which)", "Error", "Data",
     "The same action in two workbooks is an error: keep one row."),
    (r"no Cost column on (.+?); an action with no glyph", "Fix", "Data",
     "Add a Cost column to {1} (or glyphs in the names); until then every costless row is ❶."),
    (r"a Lore sheet for '([^']+)', which is not a Constellation's sheet", "Fix", "Data",
     "Name the sheet '<Constellation> Lore' for a Constellation whose own sheet is in the same workbook ('{1}' is none), or delete it."),
    (r"the Lore sheet is empty", "Note", "Data", "Fill the Lore sheet (label | text rows) or leave it; the chassis ships with no blurb."),
    (r"Attribute 'TBD'", "Fix", "Data", "Set the Attribute cell (Might, Agility, Wits, Presence)."),
    (r"blank Attribute cell", "Error", "Data", "Fill the Attribute cell: no Attribute cell may be blank (Might, Agility, Wits, Presence)."),
    (r"tier must be T/E/M/L", "Error", "Data", "Set the Tier cell to T, E, M or L."),
    (r"empty Effect", "Error", "Data", "Write the Effect, or delete the row."),
    (r"needs exactly 1 root", "Error", "Data", "Mark exactly one row 'x' in the Root column (an Ancestry's bloodlines 'h')."),
    (r"Cost '([^']+)' not understood", "Error", "Data", "Write the Cost as ❶, ❷ to ❸, ⓿↺, '1 or 3', reaction or free."),
    (r"requires unknown '([^']+)'", "Error", "Data", "The Requires/Prerequisites cell names '{1}', which is no Talent of the sheet: fix the spelling or move the text to Prerequisites prose."),
    (r"the roster's callings row reads (\d+) Opening Vigor but the Root's \[VIGOR opening\] says (\d+)", "Fix", "Data",
     "Make the roster's callings row and the Root's [VIGOR opening {2}] agree (the Root's block is the authoring)."),
    (r"names no row of the actions workbooks?", "Fix", "Automation cell",
     "The @Maneuver[...] marker names no row of the actions workbooks (data/actions_*.xlsx): fix the name or add the row."),
    (r"did not read\.|AUTOMATION ERRORS", None, None, None),      # banners, skipped
    (r"HANDBOOK DRIFT", "Decision", "Handbook", "A newer handbook is on the shelf: plan and run the sync, then node assets/build_all.mjs --accept-phb."),
    (r"VERSION STAMPS DISAGREE", "Fix", "Build", "Bump the stamp named to the system.json version."),
    (r"re-export|not re-export", "Fix", "Build", "Add the export to module/config.mjs's barrel line for that file."),
    (r"exported by the barrel|will not import", "Fix", "Build", "Fix the module named; node assets/build_all.mjs --check runs the barrel check alone."),
    (r"AUTOMATION_GRAMMAR\.md", "Fix", "Build", "Document the kind or operator in AUTOMATION_GRAMMAR.md (standing rule)."),
    (r"em-dash", "Fix", "Style", "Replace the em-dash with a comma, semicolon, colon or period (the absolute style rule)."),
    (r"golarion|proper noun", "Fix", "Style", "Rename the borrowed proper noun (IP hygiene: names and prose original)."),
    (r"(circumstance|status|item) bonus", "Note", "Style", "The retired bonus-type word: write Situation, Condition or Gear."),
    (r"exited (\d+)$", "Error", "Build", "The step stopped; the first Error above it in this sheet is the cause."),
    (r"could not run", "Error", "Build", "The interpreter or node could not start; see the console."),
]
COMPILED = [(re.compile(p, re.I), sev, cat, rec) for p, sev, cat, rec in RULES]

SKIP = re.compile(r"^\s*(PASS|wrote |written |rendered|compiled |sheets written|=== |STARWROUGHT|  system:|  python:|  handbook on|  repository synced|"
                  r"  \w+\s+\d+ documents|  index\.json|  \d+ documents written|  enabled for Foundry|  equipment:|  automation:|  grammar journal|"
                  r"  \d+ of \d+ action|  actions not shipped|rules framework|rules: |Sources and index|\(the GM is also|the compendia on disk|Done\.|"
                  r"Content rebuilt|sync the open world|All steps clean|style clean|automation cells:|  \w+\.xlsx: \d+ actions|"
                  r"Each is stored|in play; the full|=+$|Pipeline stopped|Bump SYSTEM_VERSION|CLAUDE\.md:|STYLE VIOLATIONS|NOTES \(advisory|"
                  r"staged |  conditions\.json |  \w+\.xlsx: \d+ Conditions|Conditions rebuilt|in Foundry, sync|Conditions on every|"
                  r"assets/conditions\.json and the roster's conditions block are left)")

WHERE_RE = re.compile(r"^(?:WARNING:\s*)?(?P<where>[^:]+?(?: / [^:/]+?)*?):\s(?P<msg>.+)$")


def classify(line):
    """(severity, category, recommendation) for a finding line, or (None, None, None) to skip."""
    for rx, sev, cat, rec in COMPILED:
        m = rx.search(line)
        if m:
            if sev is None:
                return None, None, None
            text = rec
            for i, g in enumerate(m.groups(), 1):
                text = text.replace("{%d}" % i, g or "")
            return sev, cat, text
    return "Fix", "Build", "No recommendation yet for this message: read it against the cell or file it names, and tell Claude if it should carry one."


def split_where(line):
    """('actions_skill.xlsx / Guile Actions', 'Brace an Object', 'also on sheet ...') from a converter line."""
    text = re.sub(r"^\s*(WARNING:|ERROR:|-\s)\s*", "", line.strip())
    m = WHERE_RE.match(text)
    if not m:
        return "", "", text
    where, msg = m.group("where").strip(), m.group("msg").strip()
    parts = [p.strip() for p in where.split(" / ")]
    if len(parts) >= 2:
        return " / ".join(parts[:-1]), parts[-1], msg
    return where, "", msg


def findings_from_step(step):
    """Every finding line of one step's output, classified."""
    out = []
    banner = None
    lines = (step.get("output") or "").splitlines()
    i = 0
    while i < len(lines):
        raw = lines[i].rstrip()
        i += 1
        s = raw.strip()
        if not s:
            continue
        if "RULE ERRORS" in s:
            banner = "rule"; continue
        if "AUTOMATION ERRORS" in s:
            banner = "automation"; continue
        # 0.45.0: the lines a lenient Conditions build skipped are warnings, as those are.
        if "CONDITION LINES NOT READ" in s:
            banner = "automation"; continue
        if s.startswith("STYLE VIOLATIONS"):
            banner = "style"; continue
        if s.startswith("NOTES (advisory"):
            banner = "notes"; continue
        if banner in ("style", "notes") and re.match(r"^\s{2}\S", raw) and not raw.startswith("    "):
            m = re.match(r"^\s{2}(\S+)\s{2,}(.+)$", raw)
            if m:
                kind, where = m.group(1), m.group(2).strip()
                text = lines[i].strip() if i < len(lines) else ""
                i += 1
                sev, cat, rec = classify(kind + " " + text)
                out.append(Finding("Fix" if banner == "style" else "Note", "Style", where, "", f"{kind}: {text}", rec, step["name"]))
                continue
        if SKIP.match(raw) or SKIP.match(s):
            continue
        is_finding = (s.startswith("WARNING") or s.startswith("- ") or "exited" in s or banner in ("rule", "automation")
                      or s.startswith("granted by a Talent") or "error" in s.lower()
                      # 0.34.0: build_foundry's two CHECK failures and its checks summary carry no prefix.
                      or "CHECK block" in s or s.startswith("checks: ")
                      # 0.40.0: its two RESOLVE failures and its two summary lines carry none either.
                      or "RESOLVE block" in s or s.startswith("resolve: ")
                      # 0.41.0: the Activity words' failures carry none (the CHECK ones are caught above).
                      or "TRAVEL SPEED block" in s or "INIT OPTION block" in s or "Activity's INIT line" in s
                      # 0.44.0: build_foundry's two LIMIT failures carry none either.
                      or "LIMIT block" in s
                      # 0.46.0: nor does its failure for two Bind lines on one result.
                      or "set the Bind on a" in s)
        if not is_finding:
            continue
        if s.startswith("granted by a Talent"):
            names = [n.strip() for n in s.split(":", 1)[1].split(",") if n.strip()]
            sev, cat, rec = classify(s)
            for n in names:
                out.append(Finding(sev, cat, "the actions workbooks", n, "typed \"Maneuver\" though a Talent grants it (read as a Talent Maneuver)", rec, step["name"]))
            continue
        if s.startswith("- automation:") or s.startswith("automation:"):
            # "automation: <source>, line n: <message> ("text")" from parse_rules or build_foundry.
            m = re.match(r"^-?\s*automation:\s*(.+?), line (\d+):\s*(.+?)\s*\(\"(.*)\"\)\s*$", s)
            if m:
                src, line_no, message, text = m.groups()
                parts = [p.strip() for p in src.split(" / ")]
                where, item = (" / ".join(parts[:-1]), parts[-1]) if len(parts) > 1 else (src, "")
                sev = "Error" if banner == "rule" else "Fix"
                # A message with a row of its own in RULES carries that row's recommendation (the
                # review of 0.35.0: every automation line took the generic one, so the rows written
                # for the grammar's messages were never reached). Asked of the message alone, never
                # of the source's path, and only a row filed under the Automation cell is taken.
                _, row_cat, row_rec = classify(message)
                rec = (f"{row_rec} In release mode this stops the build." if row_cat == "Automation cell"
                       else "Mend the line (the Red cells sheet gives the cause and the hint); in release mode this stops the build.")
                out.append(Finding(sev, "Automation cell", where, item, f"line {line_no}: {message} [{text}]", rec, step["name"]))
                continue
        where, item, msg = split_where(s)
        sev, cat, rec = classify(s)
        if sev is None:
            continue
        if banner == "rule":
            sev = "Error"
        out.append(Finding(sev, cat, where, item, msg, rec, step["name"]))
    return out


# ------------------------------------------------------------------------------------------------
#  The analysis of the workbooks themselves
# ------------------------------------------------------------------------------------------------

# What red_cells() says of a tab the converter reads nothing from; main() drops it when the
# converter's own step already said it in this build.
UNREAD_SHEETS = "sheets the converter does not read (ignored)"

def red_cells():
    """[(Finding, row)] for every Automation line the grammar cannot read, as highlight_automation judges it."""
    import highlight_automation as ha
    data = ha.read_workbooks()
    vocab = ha.parse_cells(data)
    findings, rows = [], []
    for c in data["cells"]:
        for line_no, text, message in c.failures:
            cause, hint = ha.why(message, text, data, vocab, c.item_name)
            if cause == "no kind yet":
                sev, rec = "Decision", ("No kind of the grammar reads this. Author a kind with Claude (ruling 119: one at a time, with "
                                        "you, from the Talent that wants it), or rewrite the cell as prose until then. " + hint)
            elif cause == "not yet readable":
                sev, rec = "Fix", "The cell is right but the pipeline does not read what it names yet. " + hint
            elif cause == "names nothing":
                sev, rec = "Fix", "Nothing in the data has this name: fix the name, or add the row or sheet. " + hint
            else:
                sev, rec = "Fix", "A slip in the cell: " + hint
            where = f"{c.wb_name} / {c.ws.title} / {c.address}"
            findings.append(Finding(sev, "Automation cell", where, c.item_name, f"{message} [{text}]", rec, "red cells"))
            rows.append([c.wb_name, c.ws.title, c.address, c.item_name, c.constellation, text, message, cause, hint,
                         "yes" if c.enabled else "no"])
    for fname, sheets in data.get("unread", {}).items():
        findings.append(Finding("Fix", "Data", fname, ", ".join(sheets), UNREAD_SHEETS,
                                "A tab the converter does not recognise is read by nothing, its Automation cells included. Head a "
                                "Constellation's sheet Talent, Tier and Effect; head a sheet of actions with an Action (or Activity, "
                                "or Endeavor) column; name a sheet of notes 'About'.", "red cells"))
    return findings, rows, len(data["cells"])



def decisions():
    if not os.path.exists(DECISIONS):
        return []
    with open(DECISIONS, encoding="utf-8") as f:
        return json.load(f)


# ------------------------------------------------------------------------------------------------
#  The workbook
# ------------------------------------------------------------------------------------------------

HEAD_FILL = PatternFill("solid", fgColor="FF2F3E5C")
HEAD_FONT = Font(bold=True, color="FFFFFFFF")
WRAP = Alignment(wrap_text=True, vertical="top")


def sheet(wb, title, headers, rows, widths, fills=None, first=False):
    ws = wb.active if first else wb.create_sheet()
    ws.title = title
    ws.append(headers)
    for c in ws[1]:
        c.fill, c.font, c.alignment = HEAD_FILL, HEAD_FONT, WRAP
    for r in rows:
        ws.append([("" if v is None else v) for v in r])
    for row in ws.iter_rows(min_row=2):
        for c in row:
            c.alignment = WRAP
    if fills:
        for idx, row in enumerate(ws.iter_rows(min_row=2), start=0):
            colour = fills(rows[idx]) if idx < len(rows) else None
            if colour:
                row[0].fill = PatternFill("solid", fgColor=colour)
    for i, w in enumerate(widths, 1):
        ws.column_dimensions[get_column_letter(i)].width = w
    ws.freeze_panes = "A2"
    if rows:
        ws.auto_filter.ref = f"A1:{get_column_letter(len(headers))}{len(rows) + 1}"
    return ws


def main():
    for s in (sys.stdout, sys.stderr):
        if hasattr(s, "reconfigure"):
            s.reconfigure(encoding="utf-8", errors="replace")
    log_path = next((a for a in sys.argv[1:] if not a.startswith("--")), None)
    log = {}
    if log_path and os.path.exists(log_path):
        with open(log_path, encoding="utf-8") as f:
            log = json.load(f)
    findings = []
    notes = []

    # 1. The build's own findings.
    failed = log.get("failedStep")
    if failed:
        findings.append(Finding("Error", "Build", failed, "", f"the build stopped at {failed}",
                                "The first Error row below is what stopped it; mend it and run the build again.", "build_all"))
    for step in log.get("steps", []):
        findings.extend(findings_from_step(step))
    drift = log.get("drift") or {}
    if drift and not drift.get("ok", True):
        book = (drift.get("book") or {}).get("file", "")
        findings.append(Finding("Decision", "Handbook", book, "",
                                f"the repository is synced to v{drift.get('recorded')} and {book} is on the shelf"
                                + (" (same number, different bytes)" if drift.get("changed") else ""),
                                "Plan and run the handbook sync (data, app, system, FEATURES, CHANGELOG, a sync report), then "
                                "node assets/build_all.mjs --accept-phb.", "build_all"))
    for line in log.get("stamps") or []:
        findings.append(Finding("Fix", "Build", "", "", line, "Bring the stamp or the barrel named into agreement; --check runs this alone.", "build_all"))

    # 2. The workbook analyses.
    red_rows, cells_read = [], 0
    try:
        red, red_rows, cells_read = red_cells()
        # The parse_rules lines say the same thing with less; keep the judged rows.
        findings = [f for f in findings if not (f.category == "Automation cell" and f.step in ("parse_rules", "build_foundry") and f.severity != "Error")]
        # When the full converter ran it already named the tabs it reads nothing from, in its own
        # words; the one-workbook runs (equipment, Conditions) read no other workbook and say none.
        converter_said = (log.get("mode") not in ("equipment", "conditions")) and any(
            s.get("name") == "xlsx_to_trees" and (s.get("status") == 0 or UNREAD_SHEETS in (s.get("output") or ""))
            for s in log.get("steps", []))
        findings.extend(f for f in red if not (converter_said and f.finding == UNREAD_SHEETS))
    except Exception as e:  # the report never dies over an analysis
        notes.append(f"red cells not analysed: {e}")
        traceback.print_exc()

    # 3. Dedupe, first-seen, sort.
    seen = {}
    if os.path.exists(SEEN):
        with open(SEEN, encoding="utf-8") as f:
            seen = json.load(f)
    unique, keys = [], set()
    for f in findings:
        if f.key in keys:
            continue
        keys.add(f.key)
        unique.append(f)
    for f in unique:
        seen.setdefault(f.key, TODAY)
    order = {s: i for i, s in enumerate(SEVERITIES)}
    unique.sort(key=lambda f: (order.get(f.severity, 9), f.category, f.where, f.item))
    os.makedirs(BUILD, exist_ok=True)
    live = {k: v for k, v in seen.items() if k in keys}
    with open(SEEN, "w", encoding="utf-8") as f:
        json.dump(live, f, indent=1, ensure_ascii=False, sort_keys=True)

    open_dec = decisions()
    counts = {s: sum(1 for f in unique if f.severity == s) for s in SEVERITIES}
    by_cat = {}
    for f in unique:
        by_cat[f.category] = by_cat.get(f.category, 0) + 1

    # 4. Write.
    wb = Workbook()
    first_todo = next((f for f in unique if f.severity in ("Error", "Fix")), None)
    summary = [
        ["Build", log.get("startedAt", TODAY)],
        ["Mode", log.get("mode", "report only")],
        ["Outcome", log.get("outcome", "n/a") + (f" (stopped at {failed})" if failed else "")],
        ["Python", log.get("python", "")],
        ["Handbook on the shelf", (drift.get("book") or {}).get("file", "") if drift else ""],
        ["Repository synced to", f"v{drift.get('recorded')}" if drift else ""],
        ["Automation cells read", cells_read],
        ["Red cells (lines that do not read)", len(red_rows)],
        ["", ""],
        ["Errors (the build stopped on these)", counts["Error"]],
        ["Fixes (a cell or a file to mend)", counts["Fix"]],
        ["Decisions (your call)", counts["Decision"] + sum(1 for d in open_dec if d.get("status", "open") == "open")],
        ["Notes (accepted, said each run)", counts["Note"]],
        ["", ""],
        ["Do this first", f"{first_todo.where} {first_todo.item}: {first_todo.recommendation}" if first_todo else "Nothing to fix: only decisions and notes."],
        ["", ""],
        ["By category", ""],
    ] + [[k, v] for k, v in sorted(by_cat.items())] + [["", ""]] + [["Report notes", n] for n in notes] + [
        ["", ""],
        ["How to read it", "Issues: every finding of this build, filterable; Decisions: the open questions only you can close, "
                           "with Claude's recommendation; Red cells: every Automation line the grammar cannot read. "
                           "A row's First seen is the date it first appeared in a report; 'new' means this build."],
    ]
    sheet(wb, "Summary", ["", ""], summary, [38, 120], first=True)
    sheet(wb, "Issues",
          ["Severity", "Category", "Where", "Item", "Finding", "Recommendation", "Step", "First seen", "Status"],
          [[f.severity, f.category, f.where, f.item, f.finding, f.recommendation, f.step, seen.get(f.key, TODAY),
            "new" if seen.get(f.key, TODAY) == TODAY else "open since " + seen.get(f.key, TODAY)] for f in unique],
          [10, 15, 34, 24, 60, 70, 14, 12, 18], fills=lambda r: SEV_FILL.get(r[0]))
    dec_rows = [[d.get("status", "open"), d.get("id", ""), d.get("category", ""), d.get("where", ""), d.get("question", ""),
                 d.get("recommendation", ""), d.get("since", ""), d.get("decidedBy", "")] for d in open_dec]
    dec_rows += [["open", "", f.category, f"{f.where} {f.item}".strip(), f.finding, f.recommendation, seen.get(f.key, TODAY), ""]
                 for f in unique if f.severity == "Decision"]
    sheet(wb, "Decisions", ["Status", "Id", "Category", "Where", "Question", "Recommendation", "Since", "Decided by"],
          dec_rows, [10, 16, 16, 30, 70, 70, 12, 14], fills=lambda r: "FFFFF2CC" if r[0] == "open" else "FFE2EFDA")
    sheet(wb, "Red cells", ["Workbook", "Sheet", "Cell", "Talent / row", "Constellation", "Line", "The grammar says", "Why", "Hint", "Enabled"],
          red_rows, [16, 18, 8, 22, 16, 50, 60, 14, 60, 8])

    out = OUT
    try:
        wb.save(out)
    except PermissionError:
        out = os.path.join(ROOT, f"build-report.{_dt.datetime.now().strftime('%Y%m%d-%H%M')}.xlsx")
        wb.save(out)
        print(f"  build-report.xlsx is open in Excel; written to {os.path.basename(out)} instead")
    print(f"build report: {counts['Error']} error(s), {counts['Fix']} fix(es), "
          f"{counts['Decision'] + sum(1 for d in open_dec if d.get('status', 'open') == 'open')} decision(s), {counts['Note']} note(s) -> {os.path.relpath(out, ROOT)}")
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except Exception:
        traceback.print_exc()
        print("build report: NOT written (the report never fails the build; see the traceback)")
        sys.exit(1)
