# The other four Ancestries and the Culture Actions tab: what was changed (2026-12-05)

You asked me to fix three things the Human pass had left alone: the Dwarf, Elf, Gnome and
Halfling tabs (with the Dwarf Lore dash), Rescue Haul on the Culture Actions tab, and the
grammar document's Human examples. This file lists every cell I changed in your workbooks, what
each row still does by hand, and what I found and left alone.

Both workbooks were written through Excel while closed. The copies made just before are in
`backup/pre-0.49.2/`: `talents_ancestries.20261205-2134.xlsx`, `actions_origin.20261205-2137.xlsx`
and `actions_origin.20261205-2211.xlsx`.

## Read these first

These are the calls I made that are yours to change.

1. **Fortunate is a Maneuver row now** (you said "Yes, make the row"). A reroll line on the
   Talent itself could not be limited, so the row carries it: Fortunate, Cost 0, once a day,
   granted by `[MANEUVER Fortunate]` on Halfling Fortune. A failed check card of a Halfling shows
   a "Fortunate: reroll" button. Pressing it counts the day's use; a second press that day still
   rerolls and posts "Past its limit". The button also shows on Wind and Recovery checks and on
   a Defense rolled against an adversary's Maneuver, which the Effect leaves out: the table
   decides. The row's Description is mine, since the Root has none for it: "A slip that should
   have cost you somehow leaves room for one more try." The Root's Effect still says the rule in
   prose.
2. **Quench the Ember and Glimmer are back on Ancestry Actions**, word for word from the actions
   workbook you retired, typed `Talent Maneuver`, **Enabled? = Yes** as they were. Their
   Ancestries are switched off (all 44 Talents on the four tabs read No), so the two Maneuvers
   ship to Foundry with no Talent that grants them yet. I first set them to No; the build then
   warned on every run that a Talent grants a row that is not enabled, so I set them back to Yes.
3. **Glimmer's Description is Shaped Glimmer's.** Your old row had "The small image you hold in
   the air unfolds into a fuller display." for both. I kept it.
4. **Greenblood Elf names Undergrowth alone.** `roots` and `low branches` are not terrain kinds;
   the Undergrowth kind is described as "Brambles, roots and thicket". As with Marsh Walker and
   Riverfoot, a creature that ignores a kind ignores it at any difficulty, on any movement, and
   may Step into it. The Effect's two limits (no Step into it, Greater Difficult Terrain still
   counts) are by hand; the GM can give growth that must not be ignored the kind Other.
5. **Steady Hands is +1 to Skill checks while Frightened**, which is the penalty one lower. It
   also reaches an Initiative rolled with a Skill and Attack-trait checks such as Trip, which
   the Effect leaves out.
6. **Small Opening and Small Ingenuity are claims**: a checkbox in the roll window, ticked by
   the player. No line can test "larger than you" or "a hand-held object".
7. **Rescue Haul now rolls Athletics.** With no block it was guessed as a Cairnward check. The
   roll window opens on 15 and the number can be changed. A Critical Failure puts Prone on you.
   Nothing moves anyone: you drag the tokens, and your own drag is charged as a Step or a Move on
   top of the 2 actions.
8. **Quick Tongue's Cost is `❶↺`** (it was `1` beside the Reaction trait). Nothing a player pays
   changes. Quick Tongue and Oathbound are typed `Talent Maneuver`, as the Human's rows are.
9. **The Dwarf Lore dash is a comma**: "...the world beneath the surface, not simply being
   physically strong enough to dig." The bold names in that cell are bold as before.
10. **Five cells are still filled red.** The red is the red-cell tool's own mark, and the tool
    takes it off the next time it runs, now that the cells read. I did not run it.
11. **24 rows were sized to their text again.** Oathbound's row went from 90 to 75.

## Every cell, old and new

### `data/talents_ancestries.xlsx`

| Tab | Talent | Column | Was | Is now |
|---|---|---|---|---|
| Dwarf | Hold Your Ground | Automation | `[EFFECT Reduce forced movement by up to 3 feet; IF: CLAIM(would forcibly move); LIMIT: encounter]` | `N/A` |
| Dwarf | Dwarven Resolve | Automation | empty | `N/A` |
| Dwarf | Forge-Blood Dwarf | Automation | empty | `N/A` |
| Dwarf | Quench the Ember | Automation | empty | `[MANEUVER Quench the Ember]` |
| Dwarf | Quench the Ember | Effect | "You gain the Quench the Ember Maneuver." and two empty lines | the same sentence, then `@Maneuver[Quench the Ember]` |
| Dwarf | Stone Listener | Automation | empty | `N/A` |
| Dwarf | Delver's Frame | Automation | empty | `N/A` |
| Dwarf Lore | Bloodlines | text | "...beneath the surface" then a long dash then "not simply..." | "...beneath the surface, not simply..." |
| Elf | Light Recovery | Automation | empty | `N/A` |
| Elf | Watchful Reverie | Automation | empty | `N/A` |
| Elf | Unclouded Mind | Automation | `NEED AUTOMATION GRAMMAR FOR REDUCING DEGREE OF SUCCESS FROM CRITICAL SUCCESS TO SUCCESS.` | `N/A` |
| Elf | Greenblood Elf | Automation | `[EFFECT IGNORE: terrain, undergrowth, roots, low branches]` | `[EFFECT IGNORE: terrain, undergrowth]` |
| Gnome | Small Ingenuity | Automation | empty | `[EFFECT CHECK: 1 condition, crafting; IF: CLAIM(when repairing a hand-held object or a small mechanical component)]` |
| Gnome | Glimmerblood Gnome | Automation | empty | `[MANEUVER Glimmer]` |
| Gnome | Shaped Glimmer | Automation | empty | `N/A` |
| Gnome | Glimmer Dance | Automation | empty | `N/A` |
| Gnome | Tunnel Runner | Automation | empty | `N/A` |
| Halfling | Halfling Fortune | Automation | the five chassis blocks | the same, and `[MANEUVER Fortunate]` |
| Halfling | Small Opening | Automation | `[EFFECT CHECK: 1 condition, escape; IFT: SIZE: Larger]` | `[EFFECT CHECK: 1 condition, escape; IF: CLAIM(when escaping a creature larger than you)]` |
| Halfling | Hearty Appetite | Automation | empty | `N/A` |
| Halfling | Shared Fortune | Automation | empty | `N/A` |
| Halfling | Find Your Courage | Automation | empty | `N/A` |
| Halfling | Steady Hands | Automation | empty | `[EFFECT SKILL: 1 condition; IF: EFFECT(frightened)]` |
| Halfling | Riverkin Halfling | Automation | `[SPEED: Swim [HALF]]` | `N/A` |

24 cells. The other 20 Automation cells on the four tabs already read and were left as they are.

### `data/actions_origin.xlsx`

| Tab | Row | Column | Was | Is now |
|---|---|---|---|---|
| Culture Actions | Rescue Haul | Automation | `[REQUIRES free hand]` and `[REQUIRES creature adjacent]` | `[VISIBLE free hand]`, `[VISIBLE creature adjacent]`, `[CHECK Athletics vs 15]`, `[EFFECT APPLY: prone; IF: RESULT(critical failure)]` |
| Culture Actions | Quick Tongue | Cost | `1` | `❶↺` |
| Culture Actions | Quick Tongue | Action Type | `Maneuver` | `Talent Maneuver` |
| Culture Actions | Oathbound | Action Type | `Maneuver` | `Talent Maneuver` |

Three rows added below Impossible Improvisation on Ancestry Actions:

| Maneuver | Constellation | Cost | Traits | Granted by | Frequency | Automation | Enabled? |
|---|---|---|---|---|---|---|---|
| Quench the Ember | Dwarf | 1 | Concentrate | Quench the Ember | Once per encounter | `[LIMIT 1 encounter]` | Yes |
| Glimmer | Gnome | 2 | Concentrate, Magical, Visual | Glimmerblood Gnome | none | `N/A` | Yes |
| Fortunate | Halfling | 0 | none | Halfling Fortune | Once per day | `[EFFECT REROLL: checks; IF: RESULT(failure)]`, `[EFFECT REROLL: checks; IF: RESULT(critical failure)]`, `[LIMIT 1 day]` | Yes |

The first two rows' Description, Requirements, Range, Duration and Effect are your old rows'
text. Fortunate's Trigger and Effect are the Root's own sentence, split in two.
Glimmerblood Gnome is a Bloodline's Root, so its Effect carries no `@Maneuver[Glimmer]` marker
(a marker there prints as typed on the Bloodline's card).

## Still by hand, and what each would need

| Row | What stays with the table | The word it would need |
|---|---|---|
| Hold Your Ground | one forced movement shortened by up to 3 feet, once an encounter | a word for forced movement; the system moves nobody by a push today |
| Dwarven Resolve, Find Your Courage | Frightened drops by 1 more, once an encounter | a word that changes how a Condition's value drops |
| Forge-Blood Dwarf | Resistance 2, 4, 6, 8 to fire by Origin rank | a word that gives a Talent's owner Resistance |
| Quench the Ember (the row) | ending the persistent fire, and its Requirement | persistent damage other than a Torso bleed is not tracked |
| Stone Listener | Seek by vibration within 10 feet | a sense beyond low-light vision and darkvision |
| Delver's Frame, Tunnel Runner | a Squeeze at full Speed | a property of Squeeze that a Talent can change |
| Light Recovery | a free 1-foot Step when you Stand, once an encounter | a Step handed out by another Maneuver's use |
| Watchful Reverie | a night's rest in four hours | time is not tracked; the rest buttons work as they are |
| Unclouded Mind | a Critical Hit read as a Hit, once an encounter | a word that lowers a result by one degree (your own note in the cell said so) |
| Glimmer, Shaped Glimmer, Glimmer Dance | the image and the light | nothing to automate; Sustain has no word |
| Fortunate (the row) | "not an Attack, a Defense or Initiative" | a reroll that can tell a Skill check from the other check cards |
| Shared Fortune | Fortunate used on an ally's check | a reroll offered on another creature's card |
| Hearty Appetite | extra Vigor after a ten-minute rest with a meal, once a day | a word for Vigor gained on a rest |
| Steady Hands | "does not stack with another reduction" | by hand |
| Riverkin Halfling | a Swim Speed of half Speed | a second kind of Speed (your `[SPEED: Swim [HALF]]`) |
| Rescue Haul | the movement, Size, willingness and carrying capacity | a row that moves its user as part of its result |

## Found beside it, and not touched

- **Dwarven Resolve and Find Your Courage say "at the end of a round"** and "the normal
  end-of-round reduction". Frightened now drops for each round that passes since it went on, so
  there is no end of the round to hang this on. The wording is yours.
- **Delver's Frame and Tunnel Runner say "instead of the normal 3 feet".** The Squeeze row says
  "Move up to half your Speed", which is 2 feet for a Dwarf or a Gnome at Speed 5.
- **No Talent grants Rescue Haul.** Its Prerequisites cell names a Talent "Rescue Haul", and the
  Cairnward tab of `data/talents_cultures.xlsx` has none, so every character has the Maneuver as
  a basic one. That workbook was not in your ask.
- **Four Culture Talents have empty Automation cells** in `data/talents_cultures.xlsx`: Shared
  Burden, Shelterwise, A Face for the Occasion and Crowdwise.
- **The Bloodline cards** of Glimmerblood Gnome and Torchbearer Human say "You gain the ...
  Maneuver." without the Maneuver's text, because a marker cannot be used there yet.
- **Root Rule warnings** on these tabs' Roots are as they were.

## How it was checked

- Every new cell was read by the system's own grammar before it was written.
- A second reader checked each cell that carries a line against its Effect and the code. It
  found the Halfling Fortune problem and the two claim wordings, which I changed before writing.
- The write was run on scratch copies of both workbooks first.
- After the write, every cell of both workbooks was compared with the copies made just before:
  1,405 cells unchanged, 27 single cells changed as listed, 32 cells in the two new rows equal
  to the rows prepared, and the bold text in the two cells that mix bold and plain is where it
  was. Then the two Enabled? cells alone were changed (416 cells compared, 2 differences), and
  last the Fortunate row and Halfling Fortune's cell were written (1,463 cells unchanged).
- The content build was run in a scratch copy of the working tree. It runs to its end for the
  first time since the Dwarf Lore dash: 132 of 132 actions built, no line left unread in any
  workbook (there were 7, on 6 cells), and no warning that names one of these rows. The
  self-test passes (422 checks).
- Nothing was built in the repository, nothing is committed, and nothing was driven in Foundry.
