# -*- coding: utf-8 -*-
"""
phb_propose.py: a proposal for the Player's Handbook, written as Word tracked changes into a NEW file.

phb_edit.py writes an edition: the edits applied, a new version number, nothing left to review.
This writes a proposal: the same surgical edits, each left as a revision (w:ins / w:del, author
"Claude") for Mike to accept or reject in Word with Track Changes, in a file named so that
build_all.mjs's drift check never takes it for an edition (`<name>_<proposal>_proposal.docx` does
not match `Starwrought_Players_Handbook_v<n>.docx`). Every other zip entry is copied through byte
for byte, and the source is never written. Accepting the changes and saving as the next numbered
handbook is Mike's step; the sync of data, app and system follows that, by the handbook rule.

Edits, each confined to one paragraph (a table cell's paragraph counts), or, for `row`, to one new
table row:

  replace       (anchor, old, new): `old` must occur once in the visible text of the paragraph
                holding `anchor`, and sit inside one run. That run is split: the text before, the
                old text struck through, the new text inserted in the same formatting, the text
                after. `new` may be "" for a plain deletion. An anchor beginning with "=" must
                equal the paragraph's whole text (a one-word table cell).
  rewrite       (anchor, new): every run of the paragraph struck through and `new` inserted in the
                first run's formatting, for a line Word has split into many runs.
  cell          (row, col, old, new): replace inside one table cell: the row is named by the exact
                text of one of its cells ("=Berserker") or of several that must all sit in it
                (["Berserker", "Rage"]); the cell is the `col`th of that row. For a cell that says
                "3" like a dozen others. `old` None rewrites the cell.
                A cell whose paragraph is empty (no run at all) takes `old` None and is filled:
                the text is inserted in the formatting of the last run of the cell above it.
  row           (row_anchor, position, cells): a new table row "before" or "after" the row named
                the way `cell` names one (["Comfort", "You can sleep in it without waking
                fatigued."]), cut from that row's own XML so it keeps the cell widths, borders,
                shading and margins, the row properties, and each cell's paragraph properties and
                first-run formatting; `cells` gives one text per cell, and each cell becomes one
                paragraph holding one run. The row mark (w:trPr/w:ins), each paragraph mark and
                each run are marked inserted, so Word shows the row as one insertion and Reject
                removes it whole.
  insert        (anchor, before, text): an inserted run and nothing struck, for one letter or a
                few lost words. `before` None puts it at the start of the paragraph, in the first
                run's formatting; otherwise `before` must occur once in the paragraph's visible
                text and begin inside one run, which is split there.
  append        (anchor, addition): an inserted run at the end of the paragraph.
  insert_after  (anchor, text): a new paragraph after the anchor's, in the anchor's style and
                numbering, its paragraph mark and text both marked inserted.

  run:  python assets/phb_propose.py <in.docx> <out.docx> --proposal armor-balance
        python assets/phb_propose.py <in.docx> <out.docx> --proposal armor-balance --proposal vigor
        python assets/phb_propose.py <in.docx> <out.docx> --proposal attended
        python assets/phb_propose.py <in.docx> <out.docx> --proposal on-the-road
        python assets/phb_propose.py <in.docx> <out.docx> --proposal downtime
        python assets/phb_propose.py <edition.docx> --in-place --backup backup/pre-0.26.0 --proposal v4.25-redline
  Several proposals stack into one file, applied in the order given.

--in-place (Mike, 2026-11-15, on the v4.25 sync: "please redline the actual Word doc with
recommended changes"; the v4.24 Preparing proposal, a copy beside the edition, was never merged):
the tracked changes are written into the edition itself, so Mike accepts or rejects in the file he
works in. The untouched edition is first copied to the folder `--backup` names (required; an
existing backup of the same name is never overwritten), the result is written to a temporary
file and parsed as XML before it replaces the edition, and the run is refused while Word holds
the file open (its `~$` lock file, or a write that the system denies). The drift check then sees
the same-numbered file changed, which is true: `build_all.mjs --accept-phb` records it.

The proposals are the PROPOSALS table below, one entry per proposal this script has produced, so
a reviewer can read what is being proposed without opening Word.
"""
import datetime
import os
import re
import sys
import zipfile

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)

AUTHOR = "Claude"
EDITION_PATTERN = re.compile(r"^Starwrought_Players_Handbook_v[\d.]+\.docx$", re.I)

PROPOSALS = {
    # Armor balance (Mike, 2026-10-02): "I don't want to make Plate the optimal choice for combat all
    # the time, but I also want some realism." Load Strain stops coming off Evade and off every
    # Might and Agility check, and becomes a clock: the Wind check stacks Fatigued, Endure relief
    # starts at Trained, and the true costs stay (helm, Rush, Leap, Climb, Swim, noise, donning).
    # Exposed already counts a Zone's Protection as 0 against a Deliberate or Committed Strike, so
    # the gap rule needed no change.
    "armor-balance": {
        "from": "4.10",
        "replace": [
            (
                "Load Strain = The Load of all armor you are wearing",
                "The Load of all armor you are wearing.",
                "the Load of all the armor you are wearing and of a shield you carry, less 1 for a matched"
                " harness and less your Endure relief (both below), to a minimum of 0."
            ),
            # Anchored on its own sentence: the first edit above has already changed the opening.
            (
                "Subtract your Load Strain from your Evade",
                "Subtract your Load Strain from your Evade, and from any Might and Agility-related Skill check.",
                "It never comes off your Evade, and it is no blanket penalty on Might or Agility: a fit"
                " fighter in a fitted harness runs, rolls, and wrestles like anyone else. What it costs is"
                " breath, senses, and the margins of movement, as the three points below say."
            ),
            (
                "What armor costs in a fight.",
                "and it costs a Guard fighter nothing on the roll.",
                "and it costs a fighter nothing on the roll, Guard or Evade."
            ),
            (
                "Wind. At the end of the third round",
                "On a failure they are Fatigued (−1 Evade and Guard) until they catch their breath after the fight.",
                "On a failure they are Fatigued 1, or their Fatigued rises by 1, to a maximum of 3. Fatigued N"
                " is a −N Condition penalty to Evade, Guard, and attack rolls, and it lasts until ten minutes"
                " of rest once the fight is over. A fighter in heavy harness wins the short fight and fades"
                " in the long one."
            ),
            (
                "Speed at the margin.",
                "and Climb and Swim are Athletics checks, so Load Strain already applies to them.",
                "and Climb, Swim, and Stealth checks take your Load Strain as a penalty. Nothing else does:"
                " a grapple, a tumble, and a single Move at full Speed are yours at full strength."
            ),
            (
                "Training in Endure reduces Load Strain",
                "as your Proficiency Rank in it rises.",
                "as your Proficiency Rank in it rises: by 1 at Trained, 2 at Expert, 3 at Master, and 4 at"
                " Legendary. Conditioning is what lets a knight wear his harness all day."
            ),
            (
                "A complete harness of plate with closed helm",
                "Load 7 (8, minus 1 for a matched harness),",
                "Load 8, Load Strain 7 (less 1 for the matched harness, and less your Endure relief: 6 on a"
                " fighter Trained in Endure, 4 at Master),"
            ),
            (
                "Load. An abstraction of the weight",
                "may negatively impact certain Checks and Thresholds (e.g., Swimming or Climbing).",
                "it never makes you easier to hit, but it shortens a Rush and a Leap, weighs on a Climb, a Swim,"
                " and a Stealth check, and it tires you as a fight runs long (see Wind, under Load and Load Strain)."
            ),
            # Word holds this sentence in seven runs; the one word is what sits in one of them.
            (
                "Putting on or taking off a single piece",
                "fatigued",
                "Fatigued 1"
            ),
            # The Endure Training root (its Constellation table): relief from Trained.
            (
                "You are Trained in Endure: add this Constellation",
                "once you reach Expert rank, 2 at Master, and 3 at Legendary.",
                "at Trained, 2 at Expert, 3 at Master, and 4 at Legendary."
            ),
            # The Conditions table's label cell, matched exactly (the word is everywhere else too).
            (
                "=Fatigued",
                "Fatigued",
                "Fatigued N"
            ),
        ],
        "rewrite": [
            # The Conditions table's one-line entry, which Word holds in five runs.
            (
                "-1 to Evade and Guard; can't use Exploration Mode Activities.",
                "−N Condition penalty to Evade, Guard, and attack rolls; can't use Exploration Mode"
                " Activities. Rises by 1 on each failed Wind check, to a maximum of 3; ends after ten"
                " minutes of rest once the fight is over."
            ),
        ],
        "append": [],
        "insert_after": [],
    },
}

# v4.21 (Mike, 2026-11-04, the v4.21 sync): the Chapter 3 Calling table prints a 1st-level Vigor for
# the five caster Callings that disagrees with each root Talent's own text (Spellshaper 8 against 6,
# Blood Mage 10 against 8, Necromancer 10 against 6, Summoner 8 against 6, Spellblade 10 against 8).
# Mike's ruling: "The root texts (6/8/6/6/8); and redline the Word Doc to fix the table." The roster
# and the system carry the root texts' numbers; this proposal brings the table to them.
PROPOSALS["callings-vigor"] = {
    "from": "4.21",
    "cell": [
        # The Calling table (Calling | Free Training | 1st-level Vigor | Special Ability | Key
        # Attribute): each row is found by its name and its free Skill, and the Vigor cell is two to
        # the right.
        (["Spellshaper", "Guile"], 2, "8", "6"),
        (["Blood Mage", "Athletics"], 2, "10", "8"),
        (["Necromancer", "Awareness"], 2, "10", "6"),
        (["Summoner", "Awareness"], 2, "8", "6"),
        (["Spellblade", "Athletics"], 2, "10", "8"),
    ],
}

# v4.21 consistency (the v4.21 sync, 2026-11-04): the slips the sync's readers found that are text
# and nothing else. Every judgement call (the duplicated "spend immediately" paragraph, the
# duplicated Serrovane row, Deflecting Palms' and Spellblade's broken sentences, Master Cut and the
# Glossary naming Counter and Void and the old parents) is in v4.21-sync-report.md for Mike instead.
PROPOSALS["v4.21-consistency"] = {
    "from": "4.21",
    "replace": [
        ("our four Defenses are Constellations", "our four", "Your four"),
        ("Common, Reashspeak", "Reashspeak", "Reachspeak"),
        # "the combination or your resolve" (for "of") is left to Mike: Word holds the words in
        # separate runs, and a whole-paragraph rewrite is more than a typo deserves.
        ("Vigor returns relatively quicky", "quicky", "quickly"),
    ],
    "cell": [
        # The Guard table: Riposte's Requires cell carries Parry's cost glyph, which no other Requires
        # cell does; the Talent is Parry.
        # The formatter put each glyph in a run of its own, so the deletion is two, one per run.
        (["Riposte", "Parry ❶↺"], 2, "❶", ""),
        # After the first deletion the cell reads "Parry ↺" to the row finder.
        (["Riposte", "Parry ↺"], 2, "↺", ""),
    ],
}

PROPOSALS["v4.24-preparing"] = {
    # Preparing (Mike, 2026-11-08, by question, on the v4.24 sync; system 0.20.0, ruling 205). The
    # v4.24 edition changed Chapter 2 ("by spending two actions and reserving the rest") and the
    # Prepared trait ("Spend two actions now and reserve the rest") from one action to two, and
    # left Chapter 4's procedure ("Spend one now and set the rest aside as reserved") and the
    # Preparing condition ("one action spent, the rest reserved") at one. Mike: two, and "redline
    # the PHB to eliminate the inconsistency". The system spends two since 0.20.0 (SW.PREPARE_SPEND).
    # The cover table still reads v4.23 in the v4.24 file, so the edition check reads 4.23 and the
    # first edit brings the cover to the file's own number.
    "from": "4.23",
    "replace": [
        (
            "Preparing a three-action (or greater) Maneuver",
            "Spend one now and set the rest aside as reserved.",
            "Spend two now and set the rest aside as reserved."
        ),
        (
            "Preparing a three-action (or greater) Maneuver",
            "losing the action already spent",
            "losing the actions already spent"
        ),
    ],
    "rewrite": [
        # The cover's edition line: Word holds "v4.23" across runs, so the whole line is rewritten.
        ("PLAYTEST EDITION v4.23", "PLAYTEST EDITION v4.24"),
    ],
    "cell": [
        # The Conditions table: the Preparing row's one-line entry, one to the right of its name.
        (["Preparing"], 1, "one action spent, the rest reserved", "two actions spent, the rest reserved"),
    ],
    "row": [],
    "append": [],
    "insert_after": [],
}

PROPOSALS["v4.24-consistency"] = {
    # The text defects the v4.24 sync found that a machine can fix (v4.24-sync-report.md lists the
    # rest, Mike's): two typos in the Activities table, Defend's doubled clause, the Modifiers
    # paragraph that welded two
    # sentences, and Chapter 4's Downtime Mode still calling the Endeavors "Downtime Activities"
    # and naming Provision, which Chapter 8 dropped.
    "from": "4.23",
    "replace": [
        ("Attempt an Endure check. You can Hustle", "Intiative", "Initiative"),
        ("Attempt an Endure check. You can Hustle", "your can roll", "you can roll"),
        ("Your shield begins Raised.", "When an encounter begins, when an encounter begins,", "When an encounter begins,"),
        ("each character chooses one Downtime Activity", "Downtime Activity", "Endeavor"),
        ("Ordinary rest is not a Downtime Activity", "Downtime Activity", "Endeavor"),
        ("engages in Downtime Activities, such as Retraining or Provisioning",
         "Downtime Activities, such as Retraining or Provisioning", "Endeavors, such as Retraining or Training"),
    ],
    "rewrite": [
        (
            "Modifiers can grant both bonuses and penalties. When calculating Modifiers",
            "Modifiers can grant both bonuses and penalties. Bonuses and penalties from independent circumstances,"
            " conditions, equipment, and abilities stack, even when they share the same type. Add all applicable"
            " modifiers to determine your final check total."
        ),
    ],
    # The Necromancer's root text ("you also gain 6 Vigor", where the table and the data say 8) is
    # left to Mike: the sentence sits in a later paragraph of the Effect cell, in words three Roots
    # share, so neither finder can place it.
    "cell": [],
    "row": [],
    "append": [],
    "insert_after": [],
}

PROPOSALS["vigor"] = {
    # Vigor, A plus B (Mike, 2026-10-02: "Go with A plus B"). The body sets the slope: your
    # Ancestry's Vigor every level. Your first Calling pays an Opening Vigor once, at creation
    # (Berserker 8, Hunter, Bravo and Weaponmaster 5, Ambusher 3), so a level-one dip into the
    # toughest Calling buys a few points once and nothing after. Conditioning is the only other
    # slope: 1 more Vigor a level at Expert rank in Endure, 2 at Master, 3 at Legendary, read live
    # from the rank you hold. Nothing to record from level to level, nothing to retcon.
    "from": "4.10",
    "replace": [
        (
            "At 1st level: 10 + your Ancestry",
            "10 + your Ancestry's Vigor + your Calling's Vigor.",
            "10 + your Ancestry's Vigor + your first Calling's Opening Vigor. The Opening Vigor is paid once,"
            " here: it is the Calling's share of what you start with, not of what you grow."
        ),
        (
            "Each Calling grants Training in 1 Skill",
            "adds a certain amount of Vigor per level,",
            "adds its Opening Vigor to what you start with (once, and only from your first Calling),"
        ),
        (
            "Vigor: Your Vigor at 1st level is",
            "10 + Ancestry Vigor + Calling Vigor",
            "10 + Ancestry Vigor + your first Calling's Opening Vigor"
        ),
        (
            "+Vigor equal to Ancestry Vigor + Calling Vigor",
            "+Vigor equal to Ancestry Vigor + Calling Vigor",
            "+Vigor equal to Ancestry Vigor, plus 1 at Expert rank in Endure, 2 at Master, 3 at Legendary"
        ),
    ],
    "rewrite": [
        (
            "At every level thereafter: add your Ancestry",
            "At every level thereafter: add your Ancestry's Vigor again, plus your conditioning: 1 at Expert"
            " rank in Endure, 2 at Master, 3 at Legendary. Your Calling adds nothing more. Its Opening Vigor"
            " was paid at 1st level, and no Calling you open later adds any."
        ),
    ],
    "cell": [
        # The Callings table: the column is what you start with, not what you grow. Each row is
        # found by the cell that names it, and the Vigor cell is two to the right.
        (["Free Training", "Calling"], 2, None, "Opening Vigor"),
        (["Berserker", "Rage"], 2, "4", "8"),
        (["Ambusher", "Sneak Attack"], 2, "2", "3"),
        (["Hunter", "Mark Prey"], 2, "3", "5"),
        (["Bravo", "Panache"], 2, "3", "5"),
        (["Weaponmaster", "Drilled"], 2, "3", "5"),
    ],
    "append": [
        (
            "You are Trained in Endure: add this Constellation",
            " Your Vigor grows with your conditioning as well: at Expert rank in Endure you gain 1 more Vigor"
            " at every level, 2 at Master, and 3 at Legendary."
        ),
    ],
    "insert_after": [
        (
            "At every level thereafter: add your Ancestry's Vigor again",
            "A Human Berserker therefore starts with 26 Vigor (10 + 8 + 8) and gains 8 a level, 9 a level once"
            " Expert in Endure; a Human Ambusher starts with 21 and grows the same way."
        ),
    ],
}

PROPOSALS["wind-exemption"] = {
    # The Wind exemption (Mike, 2026-10-02: "If the character passes a certain threshold something
    # related, I think they should not have to roll to be Winded"). A take-10 rule in the book's
    # own terms: a fighter whose Endure Threshold is at least the Wind Threshold (10 + Load Strain)
    # passes without rolling, so conditioning rather than luck decides who never tires. Endure
    # feeds Might, so the one number already carries both the training and the strength. In the
    # plate example a fighter Trained in Endure rolls against 16, and one at Expert rank (Load
    # Strain 5, Endure Threshold 16 or more) never rolls, nor does a Master. Fatigued never
    # touches Endure, so the test holds through a fight; Frightened does, so fear can take a
    # fighter's wind. Talents that buy the exemption outright, or cap Fatigued at 1, belong to the
    # Armored Fighting Constellation once it has Talents, not here.
    "from": "4.11",
    "replace": [
        (
            "Wind. At the end of the third round",
            "against 10 + Load Strain. ",
            "against 10 + Load Strain. A fighter whose Endure Threshold is at least that number passes"
            " without rolling: conditioning, not luck, decides who never tires. "
        ),
    ],
    "rewrite": [],
    "cell": [],
    "append": [
        (
            "A complete harness of plate with closed helm",
            " Trained in Endure, you roll for Wind against 16 from the third round unless your Might lifts"
            " your Endure Threshold to it; at Expert rank (Load Strain 5, Endure Threshold 16 or more) you"
            " never roll it at all."
        ),
    ],
    "insert_after": [],
}

PROPOSALS["attended"] = {
    # Attended (Mike, 2026-10-02: "Yes to all" on the armor-help design). A piece that fastens
    # behind the shoulder, beyond the wearer's own reach, takes twice as long to put on alone and
    # comes off in the usual time; the Breastplate alone carries it. The judge panel's design:
    # a trait rather than a column, named for what the piece needs rather than what it is, so the
    # armor table stays one word wider and a Cuirass could carry it tomorrow. Display only: the
    # trait is a time tag on the equipment tab and a sentence in the donning rules, and no check,
    # Threshold, Load or Protection reads it. The data and the system carry it from 0.6.2 at
    # Mike's word; the book follows once he accepts this redline (v4.13 sync report, ruling 82).
    "from": "4.13",
    "replace": [
        # The donning paragraph: Word holds the two middle sentences in one plain run.
        (
            "Putting on or taking off a single piece",
            "A full kit takes as long as its pieces. ",
            "A full kit takes as long as its pieces. An Attended piece takes that long only with a second"
            " pair of hands; alone, putting it on takes twice as long, though it comes off in the usual time. "
        ),
    ],
    "rewrite": [],
    "cell": [
        # The armor table: the Breastplate's Traits cell, five to the right of its name.
        (["Breastplate", "Torso"], 5, "Plate, Noisy", "Plate, Noisy, Attended"),
    ],
    "row": [
        # The armor traits table, alphabetical: Attended goes in above Comfort, in Comfort's dress.
        (
            ["Comfort", "You can sleep in it without waking fatigued."],
            "before",
            [
                "Attended",
                "It fastens behind the shoulder, beyond your own reach: alone, putting it on takes twice as"
                " long. Taking it off does not.",
            ],
        ),
    ],
    "append": [],
    "insert_after": [],
}

PROPOSALS["on-the-road"] = {
    # On the road (Mike, 2026-10-02, on 0.7.1: "Mostly good! ... go to phase 3!"). Phase 3 of the
    # Party Sheet puts the Exploration Activities on the party sheet and begins the encounter from
    # them, and it leans on four sentences the book does not have and one name it should not: the
    # plan's handbook needs 4, 5, 6 and 9 and its decision 9 (party-sheet-plan.md; system 0.7.2,
    # rulings 101 to 105). The system runs ahead of the book on all five until Mike accepts or
    # strikes them here; no edition changes, so data/SYNC.json stands.
    #   The Initiative paragraph (P323) gains the rule the party sheet applies: each character rolls
    # once, with Awareness or with the Constellation their own Activity names, so a party doing
    # different things rolls different checks; a Scout's +1 Situation reaches every ally, and two
    # Scouts give no more than one (same type, so one applies); whether an Investigation was related
    # is the GM's call, made before the die (judgement at the edge, never in a formula; ruling 105).
    #   The Travel Speed bullets (P343 to P344) gain a fourth factor: a party moves at its slowest
    # member's Travel Speed after that member's Activity has halved or doubled it, so one companion
    # Searching holds everyone to Half. Display only in the system (ruling 102): the sentence is
    # what the party sheet's speed line reads as, and nothing moves a token.
    #   The Conditions table's Fatigued row said "can't use Exploration Mode Activities", which read
    # literally stops the party moving once a fighter in plate is winded. It now says a Fatigued
    # character can Travel and take no other Activity (ruling 101): the party sheet locks the pick
    # to Travel with the reason while Fatigued is above 0, and the stored pick comes back when the
    # ten minutes' rest ends it.
    #   Table 95 (the Exploration Activities) gains Avoid Notice, beside Search, its mirror (one
    # rolls to notice, the other to go unnoticed), in Scout's dress: P342 names the Activity and the
    # Example of Play rolls it, but the table had no row, so the row the roster ships (ruling 103)
    # is the row offered here. Decision 9 rides along: Downtime's "Earning a Living" is named in
    # P354 and nowhere in Table 96, so the name is struck for "Provisioning" (a Table 96 Activity,
    # and not a cognate of the Retraining beside it) until there is an income rule.
    "from": "4.15",
    "replace": [
        # The Downtime Mode paragraph (P354): the name sits in the first, plain run.
        (
            "such as Retraining or Earning a Living",
            "Earning a Living",
            "Provisioning"
        ),
    ],
    "rewrite": [],
    "cell": [
        # The Conditions table: the Fatigued row's one-line entry, one to the right of its name. Word
        # holds the line in seven runs, and the clause sits whole in one of them.
        (
            ["Fatigued N"],
            1,
            "can't use Exploration Mode Activities",
            "can Travel but take no other Exploration Mode Activity"
        ),
    ],
    "row": [
        # Table 95: Avoid Notice goes in above Scout, in Scout's dress, one text per cell (Maneuver,
        # Traits, Speed, Effect). The row is named by three of its cells; "Scout" alone is a whole
        # paragraph nowhere else in the book, the other two say which table.
        (
            ["Scout", "Exploration", "Half"],
            "before",
            [
                "Avoid Notice",
                "Exploration",
                "Half",
                "You move quietly and keep to cover. Roll Stealth; the GM applies it to the Awareness"
                " Threshold of anyone who might notice you. When an encounter begins, you can roll Stealth.",
            ],
        ),
    ],
    "append": [
        # The Initiative paragraph (P323). Its last run is the full stop, in plain formatting, so the
        # addition is plain too; the Constellation names in it are not tinted, as the formatting pass
        # (phb_format.py) tints them on the next edition.
        (
            "Initiative could be rolled using a different Constellation, like Stealth.",
            " Each character rolls once, with Awareness or with the Constellation their own Activity names,"
            " so a party doing different things rolls different checks. A Scout's +1 Situation bonus"
            " reaches every ally travelling with them, and two Scouts give no more than one. Whether an"
            " Investigation was related to the encounter is the GM's call, made before the die is thrown."
        ),
    ],
    "insert_after": [
        # The Travel Speed bullets (P343 to P344): the new paragraph takes the bullet's style and
        # numbering, so it lands as the fourth factor. The bullet's bold sits on its paragraph mark
        # alone and its run is plain, so the new text is plain, as the three above it are.
        (
            "Travelling through Greater Difficult Terrain cuts it to one-third.",
            "A party that travels together moves at the Travel Speed of its slowest member, after that"
            " member's Activity has halved or doubled it. One companion Searching holds the whole party"
            " to Half."
        ),
    ],
}

PROPOSALS["downtime"] = {
    # Downtime (Mike, 2026-10-02: "go ahead with phase 4 too"). Phase 4 of the Party Sheet, the last
    # the plan has (party-sheet-plan.md, part 10; system 0.7.5, rulings 112 to 114), prints the
    # Downtime Activities on the party sheet and gives each member a Train control that lights a
    # Constellation through the shared Flare picker. It leans on one clause the book leaves open:
    # Table 96's Train row says "You may benefit from Train only once between Milestones", and a
    # Milestone is awarded to the party together (decision 2; ruling 91), so the sentence can be read
    # as one Train for the whole party between Milestones, or one for each character. The system
    # reads it for each character: Train records the member's level and Milestone count on the
    # character (`flags.starwrought.trainedAt`), and while that still equals the live count the
    # control warns "Train already used since the last Milestone" and refuses nothing (decision 14:
    # the system prevents nothing anywhere else, and a GM may rule an exception; ruling 113). The
    # next Milestone award makes the record stale by comparison, so "between Milestones" is counted
    # from the character's own Milestones and never from a calendar or the GM's Days. The redline is
    # the plan's handbook need 11, in the table's own cell, so the book says what the warning
    # measures. No edition changes, so data/SYNC.json stands.
    "from": "4.15",
    "replace": [],
    "rewrite": [],
    "cell": [
        # Table 96 (the Downtime Activities): the Train row's Effect, three to the right of its name.
        # Word holds the whole cell in one run, so the clause lands as one strike and one insertion
        # in the cell's own formatting. The row is named by three of its cells: "Train" alone is a
        # whole paragraph nowhere else in the book, and the other two say which table.
        (
            ["Train", "Downtime", "7 days"],
            3,
            "only once between Milestones.",
            "only once between one Milestone and the next, counted for each character.",
        ),
    ],
    "row": [],
    "append": [],
    "insert_after": [],
}

PROPOSALS["thresholds"] = {
    # Thresholds (Mike, 2026-11-05, with the 0.13.0 automation work): "Should the Player's Handbook
    # (and the FoundryVTT module) clearly state that any bonus or penalty to a check also applies to
    # its respective Threshold?" The system has always done so: a Defense's Threshold is 10 + the
    # same modifier stack its roll uses, and every Skill Threshold shown is 10 + the check's own
    # modifier, so a Talent's bonus to Guard moves the Guard Threshold with the Guard roll. The book
    # says it once, in Checks and Thresholds ("A Threshold equals 10 + the total modifier of the
    # check it replaces, including any bonuses and penalties that apply"), and its Key Terms entry
    # for Threshold does not repeat the clause, which is where a reader looks a word up. One
    # sentence appended to that entry, in its own run formatting; no edition changes, so
    # data/SYNC.json stands. FEATURES.md says the same under Character mechanics.
    "from": "4.21",
    "replace": [],
    "rewrite": [],
    "cell": [],
    "row": [],
    "append": [
        (
            "Threshold. The number a check is measured against.",
            " Any bonus or penalty to a check applies equally to the Threshold that check presents, since the"
            " Threshold is that check with a 10 in place of the die."
        ),
    ],
    "insert_after": [],
}

PROPOSALS["v4.25-redline"] = {
    # The v4.25 redline (Mike, 2026-11-15, on the v4.25 sync's plan; system 0.26.0): "also for the
    # next release, redline the PHB with the Subordinate Maneuvers rule", in Chapter 8's Maneuvers
    # paragraph by his choice; and, of the defects the sync found, "please redline the actual Word
    # doc with recommended changes". Written with --in-place, into the edition itself. Every edit
    # is a recommendation: the Subordinate rule is his own (system 0.25.0, standing); Preparing's
    # two actions is the v4.24 proposal he never merged (Chapter 2 and the Prepared trait already
    # say two; the system spends two since 0.20.0); Supine's Effects cell is a placeholder for him
    # to rewrite, and the system implements nothing of it until he settles what Supine does
    # (ruling 213). The cover still reads v4.23 in the v4.25 file, hence "from".
    "from": "4.23",
    "replace": [
        # The cover's edition line: "v4.2" and "3" are two runs, so only the digit moves.
        ("PLAYTEST EDITION v4.23", "3", "5"),
        # Chapter 4's procedure, two places in one paragraph.
        ("Preparing a three-action (or greater) Maneuver", "Spend one now", "Spend two now"),
        ("Preparing a three-action (or greater) Maneuver", "losing the action already spent",
         "losing the actions already spent"),
        # The Glossary's Prepared entry.
        ("A Maneuver of three or more actions: one action now", "one action now", "two actions now"),
        # Area Attacks: the run reads "Attack  threshold", two spaces and a small t.
        ("Unless the Talent specifies otherwise, make one roll per creature", "Attack  threshold", "Attack Threshold"),
        # Chapter 3: a Golarion people. Serrovane is the book's own Culture. The plural first, so
        # the singular is then the one "Varisian" left in the paragraph's visible text.
        ("Culture is deliberately separate from Ancestry", "Varisians", "Serrovanians"),
        ("Culture is deliberately separate from Ancestry", "Varisian", "Serrovanian"),
        # Counter left the book in v4.21, and the sentences either side already say this.
        ("Reactions cannot trigger other Reactions.", " You cannot Counter a Counter or an Intercept.", ""),
        # Chapter 5's Flares: Train is an Endeavor since v4.24.
        ("Downtime training: work with a teacher, rival, or manual", "Train Activity", "Train Endeavor"),
    ],
    "rewrite": [],
    "cell": [
        (["Preparing"], 1, "one action spent", "two actions spent"),
        # The Exploration trait says half Speed; the Activities give Full, Half or Double.
        (["Exploration"], 1, "you can Move up to half your Speed.",
         "you travel at the Speed the Activity lists: Full, Half, or Double your Travel Speed."),
        # The Supine row's Effects cell is empty. Mike's own rules for it (2026-11-15, sent while
        # the sync was being built: "here are some potential Supine rules; review them and include
        # them in the redline with any suggested changes"), written in the table's one-cell style,
        # each piece in the formatting of the run of the Prone row above that it matches (0 a
        # condition's name, 1 plain, 2 a trait, 4 a Defense, 8 an action glyph). Two insertions,
        # so the second can be rejected alone: his rules (with Roll Over, the Maneuver he asked
        # for, named as the way to Prone), then one sentence of Claude's, so that a rule naming
        # Prone is not read to mean Supine. Filled BEFORE the Prone row below is touched, whose
        # runs it borrows.
        (["Supine"], 1, None, [
            [
                ("Lying on your back. ", 1), ("Off-Guard", 0), ("; -2 Situation to ", 1), ("Attacks", 2),
                (", except melee ", 1), ("Attacks", 2),
                (" against adjacent creatures (Grapples included); +2 Situation to ", 1), ("Evade", 4),
                (" vs. ranged ", 1), ("Attacks", 2),
                (". You cannot Move, Step, Rush, Leap, or Crawl; forced movement affects you normally. Stand ", 1),
                ("❶", 8), (" to clear (you can stand directly from your back), or Roll Over ", 1), ("❶", 8),
                (" to become ", 1), ("Prone", 0), (".", 1),
            ],
            [
                (" ", 1), ("Supine", 0), (" is not ", 1), ("Prone", 0),
                (": a rule that names one does not mean the other.", 1),
            ],
        ]),
        # Prone's own -2 is untyped beside Supine's; the table types every other number.
        (["Prone"], 1, ", -2 to ", ", -2 Situation to "),
    ],
    "row": [],
    "insert": [
        # The Modifiers paragraph lost its opening words between v4.24 and v4.25.
        ("count each underlying circumstance or effect only once", None, "When calculating Modifiers, "),
        # "Ordinary rest is not a Endeavor": the "a" is a run of its own.
        ("Ordinary rest is not a", " Endeavor. While a night", "n"),
    ],
    "append": [
        (
            "A Maneuver has a listed action cost and may have Traits, Requirements, and a Trigger",
            " When a Maneuver has you perform another Maneuver as part of it, that second Maneuver is"
            " subordinate: you pay only the listed cost of the Maneuver you are performing, and the"
            " subordinate Maneuver costs no additional actions unless stated otherwise. It keeps its own"
            " Requirements, checks, and effects."
        ),
    ],
    "insert_after": [],
}

PROPOSALS["bind"] = {
    # The Bind redline (Mike, 2026-11-15, "Plan it", on what the system automates around a Bind;
    # system 0.27.0, rulings 269 to 280). Written with --in-place, into the v4.25 edition he had
    # accepted the day's first redline into. Four places where his rulings change or restore what
    # the book says; every one a tracked change for him to accept or reject:
    #  - ruling 272: "A Quick Strike that is Stopped forms at most a neutral Bind" was the book's
    #    through v4.15 and was lost in the v4.21 reorganisation; without it "Miss. The defender
    #    gains Control" would Expose a Quick striker, against the Glossary's "a Quick Strike never";
    #  - rulings 270 and 273: the shield exception (Chapter 5 already says "a shield that Controls
    #    a foe's weapon opens a Zone for the sword in your other hand", which Ending a Bind denied)
    #    and "a Cast is an attack";
    #  - the Conditions table's Bound and Controlled rows, which disagreed with Ending a Bind (the
    #    Bound row ended only on "a Strike between you", the Controlled row forgot a Move).
    # Rulings 269, 271 and 274 to 280 change no sentence of the book: the book says "Moves or
    # Steps" already, and Gain Control, Close and Parry are Maneuver and Talent text, which lives
    # in data/*.xlsx since v4.25.
    "from": "4.25",
    "replace": [],
    "rewrite": [],
    "cell": [
        (["Bound [X]"], 1, ", or when a Strike between you resolves", ", or when either of you attacks"),
        (["Controlled [X]"], 1, " or Step to end it.", ", Move, or Step to end it."),
    ],
    "row": [],
    "insert": [],
    "append": [
        (
            "Miss. The defender gains Control of the attacking implement",
            " A Quick Strike that is Stopped forms at most a neutral Bind."
        ),
        (
            "If a participant attacks with an unbound weapon or limb, the Bind ends before the attack roll",
            " A Cast is such an attack. A shield that holds the Control is the exception: its bearer's"
            " Strike with another weapon against that foe resolves before the Bind ends, as a Strike with"
            " the bound implement does."
        ),
    ],
    "insert_after": [],
}

PROPOSALS["exposed-wound"] = {
    # Any Critical Hit Wounds an Exposed Zone (Mike, 2026-12-06: "any critical hit"; system 0.51.0,
    # ruling 589). His Key Terms line already says so ("Any damage ignores its Protection, and
    # Wounds it on a Critical Hit"); two sentences of Chapter 4 still kept it to a Focused or
    # Committed Strike. Written with --in-place into the v4.25 edition, each a tracked deletion
    # for him to accept or reject. A general rule: nothing here names a Talent or a Maneuver.
    "from": "4.25",
    # Word holds each styled term in a run of its own, and a replace must sit inside one run, so
    # each sentence is struck piece by piece: the words between the terms, then each term.
    "replace": [
        ("If the Zone was already Exposed when struck", " with a ", ""),
        ("If the Zone was already Exposed when struck", "Focused Strike", ""),
        ("If the Zone was already Exposed when struck", " or ", ""),
        ("If the Zone was already Exposed when struck", "Committed Strike", ""),
        ("The attacker found the gap and drove through it", " with a ", ""),
        ("The attacker found the gap and drove through it", "Focused", ""),
        ("The attacker found the gap and drove through it", " or Committed Strike", ""),
        ("The attacker found the gap and drove through it", "; a Quick Strike is a probe and cannot Wound this way", ""),
    ],
    "rewrite": [],
    "cell": [],
    "row": [],
    "insert": [],
    "append": [],
    "insert_after": [],
}

# No "reload" proposal (system 0.29.0): the Reload [N] row of Chapter 5's Weapon Traits table looks
# empty to a reader of the cell's own paragraphs (python-docx's `cell.text`), but the cell nests a
# one-cell table that says "After firing, you must spend N Interact actions before the weapon can
# fire again." That is the reading the system tracks, so the book needed no change. A row that
# nests a table is refused by `one_row` in any case: such a cell is edited by hand.

PARA_RE =re.compile(r"<w:p\b[^>]*/>|<w:p\b[^>]*>.*?</w:p>", re.S)
ROW_START_RE = re.compile(r"<w:tr\b[^>]*>")
CELL_RE = re.compile(r"<w:tc\b[^>]*>.*?</w:tc>", re.S)
# A row's and a cell's property blocks, and the rare table-property exceptions a row may open with.
TRPR_RE = re.compile(r"<w:trPr\b[^>]*/>|<w:trPr\b[^>]*>.*?</w:trPr>", re.S)
TCPR_RE = re.compile(r"<w:tcPr\b[^>]*/>|<w:tcPr\b[^>]*>.*?</w:tcPr>", re.S)
TBLPREX_RE = re.compile(r"<w:tblPrEx\b[^>]*/>|<w:tblPrEx\b[^>]*>.*?</w:tblPrEx>", re.S)
RUN_RE = re.compile(r"<w:r\b[^>]*>.*?</w:r>", re.S)
RPR_RE = re.compile(r"<w:rPr\b.*?</w:rPr>", re.S)
PPR_RE = re.compile(r"<w:pPr\b.*?</w:pPr>", re.S)
TEXT_RE = re.compile(r"(<w:t\b[^>]*>)(.*?)(</w:t>)", re.S)
# What a run may hold besides its formatting and its one text: the page-break marker Word leaves.
HARMLESS_RE = re.compile(r"<w:lastRenderedPageBreak\s*/>")


def escape(text):
    return text.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")


def unescape(text):
    return text.replace("&lt;", "<").replace("&gt;", ">").replace("&quot;", '"').replace("&apos;", "'").replace("&amp;", "&")


def visible(paragraph):
    """The text a reader sees, with the markup stripped (deleted text excluded)."""
    cleaned = re.sub(r"<w:del\b.*?</w:del>", "", paragraph, flags=re.S)
    return unescape(re.sub(r"<[^>]+>", "", re.sub(r"<w:delText\b.*?</w:delText>", "", cleaned, flags=re.S)))


def one_paragraph(xml, anchor):
    """
    The one paragraph whose visible text contains `anchor`. An anchor beginning with "=" must equal
    the whole visible text instead, for a table cell that says one word the book says everywhere.
    """
    if anchor.startswith("="):
        wanted = anchor[1:]
        hits = [m for m in PARA_RE.finditer(xml) if visible(m.group(0)).strip() == wanted]
    else:
        hits = [m for m in PARA_RE.finditer(xml) if anchor in visible(m.group(0))]
    if len(hits) != 1:
        raise SystemExit("anchor matched %d paragraphs, wanted exactly 1: %r" % (len(hits), anchor[:60]))
    return hits[0]


class Revisions:
    """Numbered, dated revision marks. Ids start high, clear of Word's own bookmarks and comments."""

    def __init__(self):
        self.next_id = 100000
        self.date = datetime.date.today().isoformat() + "T00:00:00Z"
        self.count = 0

    def attrs(self):
        self.next_id += 1
        self.count += 1
        return 'w:id="%d" w:author="%s" w:date="%s"' % (self.next_id, AUTHOR, self.date)

    def ins(self, inner):
        return "<w:ins %s>%s</w:ins>" % (self.attrs(), inner)

    def dele(self, inner):
        return "<w:del %s>%s</w:del>" % (self.attrs(), inner)

    def mark(self):
        return "<w:ins %s/>" % self.attrs()


def run_of(rpr, text, deleted=False):
    tag = "w:delText" if deleted else "w:t"
    return '<w:r>%s<%s xml:space="preserve">%s</%s></w:r>' % (rpr, tag, escape(text), tag)


def replace_tracked(xml, anchor, old, new, rev):
    """Strike `old` through and insert `new` after it, inside the one run that holds it."""
    match = one_paragraph(xml, anchor)
    return replace_at(xml, match.start(), match.end(), old, new, rev, anchor)


def replace_at(xml, start, end, old, new, rev, label=""):
    """replace_tracked's work on the paragraph that spans xml[start:end]."""
    paragraph = xml[start:end]
    anchor = label or visible(paragraph)[:40]
    if visible(paragraph).count(old) != 1:
        raise SystemExit("%r appears %d times in the paragraph for %r, wanted 1"
                         % (old[:50], visible(paragraph).count(old), anchor[:40]))
    for rm in RUN_RE.finditer(paragraph):
        run = rm.group(0)
        tokens = list(TEXT_RE.finditer(run))
        if len(tokens) != 1:
            continue
        text = unescape(tokens[0].group(2))
        if old not in text:
            continue
        rpr = RPR_RE.search(run)
        rpr = rpr.group(0) if rpr else ""
        # The run must be formatting plus that one text and nothing else, or splitting it would
        # drop a tab or a break on the floor.
        rest = run[run.find(">") + 1: run.rfind("</w:r>")]
        rest = rest.replace(rpr, "", 1)
        rest = rest[: tokens[0].start() - (run.find(">") + 1) - len(rpr)] + rest[tokens[0].end() - (run.find(">") + 1) - len(rpr):] \
            if False else HARMLESS_RE.sub("", TEXT_RE.sub("", rest))
        if rest.strip():
            raise SystemExit("the run holding %r carries more than text (%r); edit it by hand" % (old[:40], rest[:80]))
        pre, post = text.split(old, 1)
        pieces = []
        if pre:
            pieces.append(run_of(rpr, pre))
        pieces.append(rev.dele(run_of(rpr, old, deleted=True)))
        if new:
            pieces.append(rev.ins(run_of(rpr, new)))
        if post:
            pieces.append(run_of(rpr, post))
        edited = paragraph[: rm.start()] + "".join(pieces) + paragraph[rm.end():]
        return xml[:start] + edited + xml[end:]
    raise SystemExit("%r is split across runs in the paragraph for %r; shorten it to one run's worth"
                     % (old[:50], anchor[:40]))


def one_row(xml, row_anchor):
    """
    The one table row `row_anchor` names, as (names, start, row_xml). A row is named by one of its
    cells ("=Label", the row's own first cell, matched exactly), or by several exact cell texts
    that must all sit in it (["Berserker", "Rage"]) when the first alone is a cell somewhere else
    too. Tables are never numbered, so a table nested in a text box or a cell elsewhere in the
    book cannot shift the count; a row that nests a table of its own is refused.
    """
    names = list(row_anchor) if isinstance(row_anchor, (list, tuple)) else [row_anchor]
    first = names[0] if names[0].startswith("=") else "=" + names[0]
    candidates = []
    for pm in PARA_RE.finditer(xml):
        if visible(pm.group(0)).strip() != first[1:]:
            continue
        starts = [m.start() for m in ROW_START_RE.finditer(xml, 0, pm.start())]
        row_end = xml.find("</w:tr>", pm.end())
        if not starts or (row_end < 0):
            continue
        row_start = starts[-1]
        row = xml[row_start: row_end + len("</w:tr>")]
        cell_texts = [visible(c.group(0)).strip() for c in CELL_RE.finditer(row)]
        if all(n.lstrip("=") in cell_texts for n in names):
            candidates.append((row_start, row))
    if len(candidates) != 1:
        raise SystemExit("row %r matched %d table rows, wanted exactly 1" % (names, len(candidates)))
    row_start, row = candidates[0]
    if "<w:tbl>" in row:
        raise SystemExit("the row holding %r nests a table; edit it by hand" % names)
    return names, row_start, row


def cell_replace_tracked(xml, row_anchor, col, old, new, rev):
    """
    replace_tracked on the first paragraph of one table cell: the row is the one `row_anchor`
    names (see one_row), and the cell is the `col`th of that row. For a cell that says "3", which
    no anchor could tell from the other cells saying "3".
    """
    names, row_start, row = one_row(xml, row_anchor)
    cells = list(CELL_RE.finditer(row))
    if col >= len(cells):
        raise SystemExit("the row holding %r has %d cells, no cell %d" % (names, len(cells), col))
    cm = PARA_RE.search(cells[col].group(0))
    if not cm:
        raise SystemExit("cell %d of the row holding %r has no paragraph" % (col, names))
    start = row_start + cells[col].start() + cm.start()
    end = start + len(cm.group(0))
    label = "%s, cell %d" % ("/".join(n.lstrip("=") for n in names), col)
    # `old` None: the whole cell is rewritten, for a header Word has split into runs; or, when the
    # cell's paragraph holds no run at all, filled, in the formatting of the cell above it.
    if old is None:
        if not RUN_RE.search(cm.group(0)):
            return fill_at(xml, start, end, new, rev, above_rprs(xml, row_start, col), label)
        return rewrite_at(xml, start, end, new, rev, label)
    return replace_at(xml, start, end, old, new, rev, label)


def above_rprs(xml, row_start, col):
    """The formatting of each run in the `col`th cell of the row before the one at row_start."""
    starts = [m.start() for m in ROW_START_RE.finditer(xml, 0, row_start)]
    if not starts:
        return []
    row_end = xml.find("</w:tr>", starts[-1])
    if (row_end < 0) or (row_end > row_start):
        return []
    cells = list(CELL_RE.finditer(xml[starts[-1]: row_end]))
    if col >= len(cells):
        return []
    out = []
    for run in RUN_RE.findall(cells[col].group(0)):
        rpr = RPR_RE.search(run)
        out.append(rpr.group(0) if rpr else "")
    return out


def fill_at(xml, start, end, text, rev, rprs=(), label=""):
    """
    Inserted text in the empty paragraph that spans xml[start:end]. `text` is a string, set in the
    formatting of the last run of the cell above (`rprs`, one per run of that cell); or a list of
    groups, each a list of (text, k) pieces where k names the run of the cell above whose
    formatting the piece takes (a condition's name in the condition's style, a glyph in the
    glyph's), and each group is one insertion, so a reviewer can accept one and reject another.
    """
    paragraph = xml[start:end]
    if RUN_RE.search(paragraph):
        raise SystemExit("the paragraph for %r is not empty; replace or rewrite it" % (label or "?")[:40])
    rprs = list(rprs)
    plain = rprs[-1] if rprs else ""
    if isinstance(text, str):
        groups = [[(text, None)]]
    else:
        groups = text
    inserted = ""
    for group in groups:
        runs = ""
        for piece, k in group:
            if (k is not None) and not (0 <= k < len(rprs)):
                raise SystemExit("the cell above %r has %d runs, no run %r to take formatting from" % ((label or "?")[:40], len(rprs), k))
            runs += run_of(plain if k is None else rprs[k], piece)
        inserted += rev.ins(runs)
    if paragraph.endswith("/>"):
        edited = paragraph[:-2] + ">" + inserted + "</w:p>"
    else:
        edited = paragraph[: paragraph.rfind("</w:p>")] + inserted + "</w:p>"
    return xml[:start] + edited + xml[end:]


def insert_tracked(xml, anchor, before, text, rev):
    """
    An inserted run and nothing struck. `before` None: at the start of the paragraph, in the first
    run's formatting. Otherwise `before` must occur once in the paragraph's visible text and begin
    inside one run, which is split there; the insertion takes that run's formatting.
    """
    match = one_paragraph(xml, anchor)
    paragraph = match.group(0)
    runs = list(RUN_RE.finditer(paragraph))
    if not runs:
        raise SystemExit("no runs in the paragraph for anchor %r" % anchor[:60])
    if before is None:
        rpr = RPR_RE.search(runs[0].group(0))
        rpr = rpr.group(0) if rpr else ""
        at = runs[0].start()
        edited = paragraph[:at] + rev.ins(run_of(rpr, text)) + paragraph[at:]
        return xml[: match.start()] + edited + xml[match.end():]
    if visible(paragraph).count(before) != 1:
        raise SystemExit("%r appears %d times in the paragraph for %r, wanted 1"
                         % (before[:50], visible(paragraph).count(before), anchor[:40]))
    # Where `before` begins in the paragraph's text, run by run. A struck run holds w:delText, which
    # TEXT_RE does not read, so the running text is what a reader sees.
    texts = ["".join(unescape(t.group(2)) for t in TEXT_RE.finditer(rm.group(0))) for rm in runs]
    at = "".join(texts).find(before)
    if at < 0:
        raise SystemExit("%r was not found run by run in the paragraph for %r" % (before[:50], anchor[:40]))
    seen = 0
    for rm, run_text in zip(runs, texts):
        if not (seen <= at < seen + len(run_text)):
            seen += len(run_text)
            continue
        offset = at - seen
        run = rm.group(0)
        if len(list(TEXT_RE.finditer(run))) != 1:
            raise SystemExit("the run where %r begins holds more than one text; edit it by hand" % before[:40])
        rpr = RPR_RE.search(run)
        rpr = rpr.group(0) if rpr else ""
        rest = HARMLESS_RE.sub("", TEXT_RE.sub("", run[run.find(">") + 1: run.rfind("</w:r>")].replace(rpr, "", 1)))
        if rest.strip():
            raise SystemExit("the run holding %r carries more than text (%r); edit it by hand" % (before[:40], rest[:80]))
        pre, post = run_text[:offset], run_text[offset:]
        pieces = []
        if pre:
            pieces.append(run_of(rpr, pre))
        pieces.append(rev.ins(run_of(rpr, text)))
        pieces.append(run_of(rpr, post))
        edited = paragraph[: rm.start()] + "".join(pieces) + paragraph[rm.end():]
        return xml[: match.start()] + edited + xml[match.end():]
    raise SystemExit("%r begins in no single run of the paragraph for %r" % (before[:50], anchor[:40]))


def rewrite_tracked(xml, anchor, new, rev):
    """
    Strike every run of the paragraph through and insert `new` in the first run's formatting: for
    a line Word has split into many runs, where a one-run replace cannot land.
    """
    match = one_paragraph(xml, anchor)
    return rewrite_at(xml, match.start(), match.end(), new, rev, anchor)


def rewrite_at(xml, start, end, new, rev, label=""):
    """rewrite_tracked's work on the paragraph that spans xml[start:end]."""
    paragraph = xml[start:end]
    anchor = label or visible(paragraph)[:40]
    runs = list(RUN_RE.finditer(paragraph))
    if not runs:
        raise SystemExit("no runs in the paragraph for anchor %r" % anchor[:60])
    first_rpr = RPR_RE.search(runs[0].group(0))
    first_rpr = first_rpr.group(0) if first_rpr else ""
    edited = paragraph
    # Right to left, so earlier offsets stay valid; each run keeps its own formatting in the strike.
    for rm in reversed(runs):
        run = rm.group(0)
        tokens = list(TEXT_RE.finditer(run))
        rpr = RPR_RE.search(run)
        rpr = rpr.group(0) if rpr else ""
        text = "".join(unescape(t.group(2)) for t in tokens)
        struck = rev.dele(run_of(rpr, text, deleted=True)) if text else ""
        edited = edited[: rm.start()] + struck + edited[rm.end():]
    edited = edited[: edited.rfind("</w:p>")] + rev.ins(run_of(first_rpr, new)) + "</w:p>"
    return xml[:start] + edited + xml[end:]


def append_tracked(xml, anchor, addition, rev):
    match = one_paragraph(xml, anchor)
    paragraph = match.group(0)
    runs = RUN_RE.findall(paragraph)
    if not runs:
        raise SystemExit("no runs in the paragraph for anchor %r" % anchor[:60])
    rpr = RPR_RE.search(runs[-1])
    rpr = rpr.group(0) if rpr else ""
    edited = paragraph[: paragraph.rfind("</w:p>")] + rev.ins(run_of(rpr, addition)) + "</w:p>"
    return xml[: match.start()] + edited + xml[match.end():]


def inserted_ppr(ppr, rev):
    """
    A paragraph's properties with its paragraph mark recorded as inserted: the w:ins goes first
    inside w:pPr/w:rPr (the schema's order), which is created when the properties have none.
    """
    mark = rev.mark()
    opening = re.search(r"<w:rPr\b[^>]*/>|<w:rPr\b[^>]*>", ppr)
    if opening is None:
        return ppr[: ppr.rfind("</w:pPr>")] + "<w:rPr>%s</w:rPr></w:pPr>" % mark
    if opening.group(0).endswith("/>"):
        return ppr[: opening.start()] + "<w:rPr>%s</w:rPr>" % mark + ppr[opening.end():]
    return ppr[: opening.end()] + mark + ppr[opening.end():]


def insert_after_tracked(xml, anchor, text, rev):
    """A new paragraph after the anchor's, in its style, with its mark and its text both inserted."""
    match = one_paragraph(xml, anchor)
    paragraph = match.group(0)
    ppr = PPR_RE.search(paragraph)
    ppr = inserted_ppr(ppr.group(0) if ppr else "<w:pPr></w:pPr>", rev)
    runs = RUN_RE.findall(paragraph)
    rpr = RPR_RE.search(runs[0]) if runs else None
    rpr = rpr.group(0) if rpr else ""
    new_paragraph = "<w:p>%s%s</w:p>" % (ppr, rev.ins(run_of(rpr, text)))
    return xml[: match.end()] + new_paragraph + xml[match.end():]


def row_insert_tracked(xml, row_anchor, position, cells, rev):
    """
    A new table row "before" or "after" the one `row_anchor` names (see one_row), cut from that
    row's own XML: it keeps each cell's properties (width, borders, shading, margins), the row's
    properties (cantSplit, a fixed height), the paragraph properties of each cell's first
    paragraph and the run properties of its first run. Each cell becomes one paragraph holding
    one run of its text from `cells`, which gives one text per cell of the anchor row. Word sees
    an inserted row: the row mark (w:trPr/w:ins, created when the row has no w:trPr), each
    paragraph mark (w:pPr/w:rPr/w:ins) and each run (w:ins) are all revisions by AUTHOR, so the
    row shows as one insertion and Reject removes it whole. The copy carries none of the
    anchor's paragraph or revision ids, which Word wants unique.
    """
    if position not in ("before", "after"):
        raise SystemExit("row position must be 'before' or 'after', not %r" % (position,))
    names, row_start, row = one_row(xml, row_anchor)
    tcs = list(CELL_RE.finditer(row))
    if not tcs:
        raise SystemExit("the row holding %r has no cells" % (names,))
    if len(cells) != len(tcs):
        raise SystemExit("the row holding %r has %d cells; %d texts were given" % (names, len(tcs), len(cells)))
    # Row properties: the anchor's, gaining the insertion mark. In w:trPr the mark sits after the
    # row's own properties and before any w:del or w:trPrChange, as the schema orders them.
    head = row[: tcs[0].start()]
    mark = rev.mark()
    trpr = TRPR_RE.search(head)
    if trpr is None or trpr.group(0).endswith("/>"):
        trpr_xml = "<w:trPr>%s</w:trPr>" % mark
    else:
        block = trpr.group(0)
        later = re.search(r"<w:del\b|<w:trPrChange\b", block)
        at = later.start() if later else block.rfind("</w:trPr>")
        trpr_xml = block[:at] + mark + block[at:]
    tblprex = TBLPREX_RE.search(head)
    parts = ["<w:tr>", tblprex.group(0) if tblprex else "", trpr_xml]
    for tc, text in zip(tcs, cells):
        cell = tc.group(0)
        tcpr = TCPR_RE.search(cell)
        pm = PARA_RE.search(cell)
        if not pm:
            raise SystemExit("a cell of the row holding %r has no paragraph; edit it by hand" % (names,))
        paragraph = pm.group(0)
        ppr = PPR_RE.search(paragraph)
        ppr = inserted_ppr(ppr.group(0) if ppr else "<w:pPr></w:pPr>", rev)
        runs = RUN_RE.findall(paragraph)
        rpr = RPR_RE.search(runs[0]) if runs else None
        rpr = rpr.group(0) if rpr else ""
        parts.append("<w:tc>%s<w:p>%s%s</w:p></w:tc>" % (tcpr.group(0) if tcpr else "", ppr, rev.ins(run_of(rpr, text))))
    parts.append("</w:tr>")
    new_row = "".join(parts)
    at = row_start if position == "before" else row_start + len(row)
    return xml[:at] + new_row + xml[at:]


def main():
    argv = sys.argv[1:]
    # Several proposals may stack into one file (--proposal armor-balance --proposal vigor), applied
    # in the order given, so Mike reviews one document.
    names = []
    while "--proposal" in argv:
        i = argv.index("--proposal")
        if i + 1 >= len(argv):
            raise SystemExit(__doc__ + "\n--proposal needs a name")
        names.extend(n for n in argv[i + 1].split(",") if n)
        del argv[i: i + 2]
    for a in list(argv):
        if a.startswith("--proposal="):
            names.extend(n for n in a.split("=", 1)[1].split(",") if n)
            argv.remove(a)
    force = "--force" in argv
    in_place = "--in-place" in argv
    backup = None
    if "--backup" in argv:
        i = argv.index("--backup")
        if i + 1 >= len(argv):
            raise SystemExit(__doc__ + "\n--backup needs a folder")
        backup = argv[i + 1]
        del argv[i: i + 2]
    args = [a for a in argv if not a.startswith("--")]
    src = args[0] if len(args) > 0 else None
    dest = src if in_place else (args[1] if len(args) > 1 else None)
    unknown = [n for n in names if n not in PROPOSALS]
    if not src or not dest or not names or unknown:
        raise SystemExit(__doc__ + "\nknown proposals: " + ", ".join(sorted(PROPOSALS)))

    if in_place:
        # The edition itself (see the docstring): backed up first, never written while Word has it.
        if not backup:
            raise SystemExit("--in-place needs --backup <folder>: the untouched edition is copied there first")
        folder, base = os.path.split(os.path.abspath(src))
        if os.path.exists(os.path.join(folder, "~$" + base[2:])):
            raise SystemExit("%s is open in Word (its ~$ lock file is there); close it and run again" % base)
        try:
            with open(src, "r+b"):
                pass
        except OSError as err:
            raise SystemExit("%s cannot be opened for writing (%s); close it and run again" % (base, err))
        kept = os.path.join(backup, base)
        # The backup is another file than the edition: a --backup that names the edition's own
        # folder would compare the edition with itself, pass, and leave no copy at all.
        if os.path.abspath(kept) == os.path.abspath(src):
            raise SystemExit("--backup names the edition's own folder; give another one (backup/pre-<version>)")
        # A backup is never overwritten. One that already holds this very file (the edition was
        # put back from it, to redline again) is simply the backup.
        if os.path.exists(kept):
            with open(kept, "rb") as a, open(src, "rb") as b:
                if a.read() != b.read():
                    raise SystemExit("%s already exists and differs from %s; a backup is never overwritten" % (kept, base))
    else:
        if os.path.abspath(src) == os.path.abspath(dest):
            raise SystemExit("source and destination are the same file; a proposal is a new file (or pass --in-place)")
        if EDITION_PATTERN.match(os.path.basename(dest)):
            raise SystemExit("%s would be taken for an edition by build_all.mjs; name a proposal <name>_proposal.docx" % dest)
        if os.path.exists(dest) and not force:
            raise SystemExit("%s already exists; pass --force to replace it" % dest)

    with zipfile.ZipFile(src) as z:
        entries = [(i, z.read(i.filename)) for i in z.infolist()]
    xml = next((data.decode("utf-8") for info, data in entries if info.filename == "word/document.xml"), None)
    if xml is None:
        raise SystemExit("no word/document.xml in %s" % src)
    before = len(xml)

    rev = Revisions()
    for name in names:
        proposal = PROPOSALS[name]
        edition_line = "PLAYTEST EDITION v%s" % proposal["from"]
        if not any(edition_line in visible(m.group(0)) for m in PARA_RE.finditer(xml)):
            raise SystemExit("this is not a v%s handbook: no %r line" % (proposal["from"], edition_line))
        print("proposal %s:" % name)
        for anchor, old, new in proposal.get("replace", []):
            xml = replace_tracked(xml, anchor, old, new, rev)
            print("  replaced in:    %s..." % anchor.strip()[:56])
        for anchor, new in proposal.get("rewrite", []):
            xml = rewrite_tracked(xml, anchor, new, rev)
            print("  rewrote:        %s..." % anchor.strip()[:56])
        for row_anchor, col, old, new in proposal.get("cell", []):
            xml = cell_replace_tracked(xml, row_anchor, col, old, new, rev)
            shown = "/".join(row_anchor) if isinstance(row_anchor, (list, tuple)) else row_anchor
            print("  cell:           row %s, cell %d: %r -> %r" % (shown, col, old, new))
        for row_anchor, position, cells in proposal.get("row", []):
            xml = row_insert_tracked(xml, row_anchor, position, cells, rev)
            shown = "/".join(row_anchor) if isinstance(row_anchor, (list, tuple)) else row_anchor
            print("  row:            %s row %s: %r" % (position, shown[:56], cells))
        for anchor, before_text, text in proposal.get("insert", []):
            xml = insert_tracked(xml, anchor, before_text, text, rev)
            print("  inserted in:    %s...: %r" % (anchor.strip()[:44], text))
        for anchor, addition in proposal.get("append", []):
            xml = append_tracked(xml, anchor, addition, rev)
            print("  appended to:    %s..." % anchor.strip()[:56])
        for anchor, text in proposal.get("insert_after", []):
            xml = insert_after_tracked(xml, anchor, text, rev)
            print("  inserted after: %s..." % anchor.strip()[:56])
    print("  %d revision marks; document.xml %d -> %d bytes" % (rev.count, before, len(xml)))

    tmp = dest + ".tmp"
    with zipfile.ZipFile(tmp, "w", zipfile.ZIP_DEFLATED) as out:
        for info, data in entries:
            if info.filename == "word/document.xml":
                data = xml.encode("utf-8")
            out.writestr(info, data)
    if in_place:
        # The result must still be XML before it takes the edition's place, and the untouched
        # edition must be safe in the backup folder first.
        import shutil
        from xml.dom import minidom
        try:
            with zipfile.ZipFile(tmp) as z:
                minidom.parseString(z.read("word/document.xml"))
        except Exception as err:
            os.remove(tmp)
            raise SystemExit("the redlined document.xml does not parse (%s); the edition is untouched" % err)
        os.makedirs(backup, exist_ok=True)
        if not os.path.exists(kept):
            shutil.copy2(src, kept)
            print("backed up %s" % kept)
        else:
            print("backup already holds this file: %s" % kept)
    os.replace(tmp, dest)
    print("wrote %s" % dest)


if __name__ == "__main__":
    main()
