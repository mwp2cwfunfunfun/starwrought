# STARWROUGHT for Foundry VTT: what it actually does

Rules content built from **Player's Handbook v4.25** (Mike's edition as he saved it on 20 November
2026, synced a second time with system 0.50.0; `v4.25-sync-report.md` in the project root has the
rulings of both syncs, 252 to 268 and 578 to 587; `v4.24-sync-report.md` has 205 to 214;
`v4.21-sync-report.md` has 125 to 158, the 0.12.0 changelog entry 159 to 163, the
entries between carry 164 to 204, the 0.21.0 entry has 215 to 222, the 0.22.0 entry 223 to 230 and
the 0.23.0 entry 231 to 238, the 0.24.0 entry 239 to 244, the 0.25.0 entry 245 to 251, the 0.27.0
entry 269 to 280, the 0.28.0 entry 281 to 289, the 0.29.0 entry 290 to 296, the 0.30.0 entry
297 to 304, the 0.31.0 entry 305 to 310, the 0.32.0 entry 311 to 321, the 0.33.0 entry 322
to 336, the 0.34.0 entry 337 to 349, the 0.35.0 entry 350 to 360, the 0.35.1 entry 361 to
365, the 0.36.0 entry 366 to 374, the 0.37.0 entry 375 to 384, the 0.38.0 entry 385 to
392, the 0.39.0 entry 393 to 402, the 0.40.0 entry 403 to 419, the 0.40.1 entry 420 to
428, the 0.41.0 entry 429 to 440, the 0.42.0 entry 441 to 452, the 0.43.0 entry 453 to
469, the 0.44.0 entry 470 to 487, the 0.45.0 entry 488 to 502, the 0.46.0 entry 503 to
515, the 0.47.0 entry 516 to 532, the 0.48.0 entry 533 to 560, the 0.49.0 entry 561 to
573, the 0.49.1 entry 572 and 574 to 577, the 0.52.0 entry 596 to 607, and the 0.53.0 entry
608 to 617). Since
v4.25 the handbook no longer prints what each Talent and each Maneuver says, and since
2026-11-15 it no longer prints the armor, shield and weapon tables either: `data/*.xlsx` is
their only source. Since 2026-11-18 `data/conditions.xlsx` is the only source for a Condition
too (section 5). System version **0.53.0**.
Developed against **Foundry VTT v14**, which is the manifest's verified version.

This file is about behaviour, not content. What is *in* the compendia is listed in
[README.md](README.md); what changed and when is in [CHANGELOG.md](CHANGELOG.md).

> **Standing rule.** When the handbook moves, this file moves with it. `node assets/build_all.mjs`
> refuses to pass while the handbook on the shelf is newer than `data/SYNC.json`, and refuses to
> stamp a new version until this file and the changelog both name it. Since 0.8.0 the content
> loop, `node assets/build_all.mjs --content`, reports that drift as a warning and goes on, because
> adding a Talent to a sheet is not a handbook sync (ruling 115; section 8).

---

## 1. Character creation

**A step-by-step wizard** (the wand icon on a character sheet, or the banner on an unbuilt one).

Creation in STARWROUGHT is a sequence rather than a form: your Ancestry decides which Bloodlines
exist, your Background decides which Skills its points are allowed to buy, and a Talent you take on
one step can hand you another point to spend on that same step. So the wizard walks it in order and
will not let you past a step that still has a choice unmade or a point unspent.

| Step | What it does |
|---|---|
| Ancestry | Sets Vigor per level, Size, Speed (feet per Move), Senses and Traits; grants the Ancestry Root. Under the cards, a Lore panel (0.13.0) prints the `<Ancestry> Lore` sheet's sections (Summary, About, You Might..., Names, ...) for the card under the pointer, the chosen one otherwise; since 0.14.0 it fills whatever height the window leaves below the cards and scrolls inside itself |
| Bloodline | Offers only the Bloodlines inside your Ancestry's Constellation; grants that Root. A step with nothing enabled says so and lets you continue |
| Culture | Grants the Culture Root and adds its languages |
| Background | Three directed points: Trained in two named Skills, and in a Lore of its own |
| Calling | Sets your Opening Vigor, paid once at 1st level if it is your first Calling (Berserker 12, Ambusher 8, Hunter, Bravo and Weaponmaster 10; Spellshaper 6, Blood Mage 8, Necromancer 6, Summoner 6, Spellblade 8, per their root texts); one Calling point buys the signature technique, one free Training goes to the Calling's Skill |
| Combat Training | What your first Calling grants with its Vigor (PHB v4.21): Melee Training or Ranged Training for a martial Calling, one of the five magical disciplines for a caster, read from the Calling's own root text. Each card names its Key Attribute, its Root, and the groups within it (the Combat Styles, the specialties) whose points will count toward it. Only a Training whose Root is enabled in the spreadsheets is offered |
| Defenses | Two points, on two different Defenses, with the threat-coverage panel open beside them |
| Comets | Three points, anywhere you qualify for |
| Review | Name it and finish. The review prints the Vigor formula with your numbers in it, the Attribute rule (points ÷ 4), the rank rule (Trained +3), and your Talent count against the 14-point floor (the book's thirteen plus the Skill Training every Calling's root grants), or against the floor reachable with what is enabled when that is lower |

What the wizard enforces, all of it read from the compendium rather than hard-coded:

- **Root first.** Nothing in a Constellation can be bought before its Root Talent.
- **Requires is an OR.** A Talent listing two prerequisites needs either one.
- **Tier gates** measured against the rank you will have *after* the point lands.
- **Capstones** need a Master Talent in the same Constellation.
- **Identity Roots are never bought.** Ancestry, Bloodline and Culture Roots come from the choice.
  A Comet cannot buy one.
- **Two Defenses, not one, and not the same one twice.** The two Defense Talent Points must open
  two different Defenses. A Defense your Calling already Trained is still a legal home for one of
  them: the point buys a deeper Talent there instead of being wasted.
- **The threat-coverage panel.** Each of the four threats (Blow, Blast, Blight, Beguilement) is
  answered by two Defenses. The Defenses step lists all four threats, marks which of their two
  Defenses you have Trained so far, and names the gap. Two Trained Defenses cover three threats, so
  the choice is which threat you can live without an answer to. Every Defense chip's tooltip says
  which threats it answers.
- **A group's chips say whose rank they wear.** A Combat Style is a group within Melee or Ranged
  and a magical specialty a group within its discipline (PHB v4.21): it has no rank of its own, a
  point in Dueling raises Melee's rank, the chip says so, and nothing in a group can be bought
  before the parent's Root (ruling 127).
- **Become Trained in X.** If X is not open the point buys its Root, and that purchase is what
  makes you Trained. If X is already open (your Calling and your Background both wanting Athletics,
  say) the point buys a deeper Talent there instead of being wasted.
- **A point with one legal home is spent for you.** Choosing a Background settles all three of its
  Trainings at once; choosing a Calling buys its signature technique. Automatic spends are marked
  and locked, because there is nothing to take them back to. Where a real choice exists the wizard
  still asks, which is exactly the already-open case above.
- **A Lore is named the moment it is Trained** (0.18.0; ruling 198; Mike: "immediately when
  getting Trained in Lore... I should be forced to create the Lore"). A Lore point is never spent
  into the unnamed template: the wizard asks for the field ("Circus", "Warfare") when the point's
  one legal purchase is the Lore Root, opens Lore (Circus) with Deep Knowledge under it on an
  answer, and on Cancel leaves the point outstanding with Next blocked until it is named; a
  Background written "Lore (Circus)" asks nothing. Outside the wizard a Lore Talent or the Lore
  Constellation dropped on a character asks the same question, and Cancel removes it; a template
  left from before reads "Lore (unnamed)" (renamed once by the 0.18.1 migration, with a notice)
  and shows **Name this Lore** on its Constellations row.
- **Granted points.** A Talent with a `[POINT ...]` block in its Automation (the Grants column
  through 0.12.0, a `grant:` line through 0.15.0; `[POINT Calling]`, `[POINT Opening]`, `[POINT 2
  Skill different]`) pushes its point onto the step where you took the Talent, and blocks Next
  until it is spent. Opening points offer only Roots of Constellations you have not started;
  `different` is honoured. **A Trained Root** (0.16.0; ruling 186) is the directed form:
  `[Acrobatics trained]` on a Background or a Calling Root is the one-point slot that settles
  itself as above, and `[Lore trained]` the Lore slot you name; the Backgrounds' Skills column and
  the Callings' index column that said the same are retired.
- **Free Talents.** A Talent with a `[TALENT X]` block (the Free Talent column through 0.15.0)
  hands that Talent over outright, with no point spent, wherever in the book it lives.
  Weaponmaster's Drilled gives you Weapon Familiarity this way, and the free Talent then asks its
  own question.
- **Talent Maneuvers** (0.16.0; ruling 184). A Talent with a `[MANEUVER X]` block puts the
  Maneuver on the character as the Talent lands, and Back takes it away with the Talent; its card
  prints the Maneuver's own block where the Effect carries `@Maneuver[X]`.
- **Build-time choices.** A Talent with a `[CHOICE ...]` block (the Choice column through 0.15.0) asks as it lands and records the answer on
  the Talent. Weapon Familiarity offers every Weapon Group plus every Technical weapon; Drilled
  offers the Groups. This is load-bearing rather than flavour: your Familiarity is derived from
  these answers, so a Practiced battleaxe rolls at your full Melee Proficiency once you are
  Familiar with Axes and at Untrained until you are. When a Talent grants another that asks the
  same question, you are asked once and the answer carries across: Drilled's group must be one you
  are Familiar with, and the Familiarity it hands you is the only one you have.
- **Every Lore is its own Constellation.** Taking Lore (Warfare) creates a Lore (Warfare)
  Constellation with its own rank, copied from the one authored Lore template. A Comet spent on
  Lore asks which field.

**Choices are written to the character as you make them**, so the sheet fills in behind you and the
wizard's side rail shows Attributes, Vigor and Defenses updating live. The rail also shows, for a
parent Constellation, how many of its points its Combat Styles are holding for it.

**A blocked step says what is blocking it.** The footer names the unspent point beside the disabled
Next button, and clicking that name jumps to it and flashes it, so a requirement below the fold is
never something you have to go looking for.

**Every option is shown, and nothing is pre-chosen.** Where a point could go to several
Constellations, they are all chips, grouped by category, each carrying its Attribute glyph and how
many Talents it has open to you. Nothing is selected until you click, so a Defense point reads as
four Defenses rather than as Awareness already decided. Clicking a chip swaps the Talent list
beneath it without redrawing the step.

**Back unwinds.** Every write is recorded against the step that made it. Back deletes the Talents
that step added, restores the fields it set, and forgets the points it spent. Clicking an earlier
step in the trail unwinds every step between. Changing a choice inside a step does the same before
applying the new one, so the character never keeps the residue of a decision you walked away from.
Picking another Combat Training card takes the first Root off again the same way. State lives on
the Actor, so closing the wizard or reloading Foundry does not lose your place.

Two things the first playtest taught the wizard. **The whole Talent card is the button**: anywhere
on it buys, it lights gold on hover like the Constellation chips, and Enter or Space buys from the
keyboard; a target one line high was being missed. And **it says when the thing blocking Next is
below the fold**: a bobbing "A point is still to spend below" badge sticks to the bottom edge of the
pane while an unspent point is out of sight (click it to jump there), the footer reads "Next needs:
Trained in Acrobatics" with an arrow that appears when that is below, and Next's own tooltip names
it. A greyed button on its own was being read as a broken one.

A finished 1st-level character comes out at the handbook's stated floor of **14 Talents**: one
granted Training, the three Origin Roots that come with the identity choices, and ten placed
points (3 Skill, 1 Lore, 1 Calling, 2 Defense, 3 Comets). Talents that grant points push the total
higher; the review step counts what you have against the floor and says if you are short.

**Not included:** equipment. Buy that on the sheet.

---

### What ships, and what waits

The spreadsheets decide what is visible in Foundry. Every talent sheet but Lore's, the Backgrounds
sheet and the action sheets carry an **`Enabled?`** column; a row reading Yes ships, anything else
is authored but not visible, and a sheet without the column is wholly enabled because its absence
means the sheet has not been curated yet (Lore, Languages today). A Constellation ships when its Root does. Disabled rows get no
compendium document, no chargen card, no picker entry and no Basic Action, while the web app and
the Constellation Compendium keep showing the whole book. Document ids never change, so enabling a
row later restores the same UUID, and a character who already owns a Talent of a now-disabled
Constellation keeps it: `content/constellations.json` carries every Constellation with its flag so
names, categories, attributes and parents still resolve. `game.starwrought.rules` reports the
enabled counts beside the authored ones. Aid is the one Maneuver row enabled: Mike moved it into
`data/actions_maneuvers.xlsx` with `Enabled? = Yes` on 2026-10-03 (it had been the single row of his
untracked `data/actions.xlsx`, not enabled, so nothing shipped for it through 0.9.0), and because
the sheet is authoritative for any action it names, the roster's Aid row stays retired and the
sheet's Aid ships under its document id. Since 0.6.1 the **Endure Constellation
ships with its Root alone** (Mike enabled Endure Training on the Endure sheet of
`data/talents_defenses.xlsx`; the other four Endure Talents stay blank; sync report ruling 77), so Endure
relief is reachable in play, and since 0.6.2 **Awareness ships the
same way** (Mike enabled Awareness Training on the Awareness sheet; its other four rows stay blank;
ruling 83), so every one of the four Defenses is one the wizard's Defenses step can Train; the
enabled counts are 13 of 31 Constellations and 39 of 177 Talents. Weapons, armor and shields follow the same
rule from `data/equipment.xlsx` (Weapons, Armor and Shields tabs, built from the handbook's Chapter 5
tables): the Equipment compendium holds the enabled rows under the same document ids as before, and
the web app and the Constellation Compendium keep the whole tables.

## 2. What the system works out for you

Nothing in this section is typed by a player. It is all derived, and it all recomputes the moment
anything it depends on changes.

### Character mechanics

- **One formula for every check.** d20 + Attribute Bonus + Proficiency Bonus + Situation, Condition
  and Gear bonuses and penalties. A Threshold is 10 + the same modifier, so **any bonus or penalty
  to a check applies equally to the Threshold that check presents**: a Talent's +1 to Guard moves
  the Guard Threshold on the sheet, in the prompt and on the card with the Guard roll (PHB v4.21,
  Checks and Thresholds; the Key Terms sentence is proposed in
  `Starwrought_Players_Handbook_v4.21_thresholds_proposal.docx`). A bonus that depends on where the
  tokens stand, on the Threat answered or on the round is read where those are known (the roll,
  the Combat Prompt's preview, the attack card) and not on the sheet, whose Threshold tooltip says
  so (0.13.0). **There is no level term anywhere.** Level opens the door to higher ranks and pays out Talent Points; it never touches the
  die. Every check, Defense Threshold, Attack Threshold and Initiative roll in the system dropped
  its level term in 0.4.0. An adversary's Thresholds are typed by the GM and were never derived.
- **Attribute Points** counted per Talent owned, each flowing to that Talent's own feed and falling
  back to its Constellation's Key Attribute. Talents that override their feed are honoured, which
  is how Armored Fighting spreads across four Attributes.
- **Attribute Bonus** = points ÷ 4, rounded down, with no minimum +1 and, since PHB v4.21, no
  maximum: 0 to 3 points is +0, 4 to 7 is +1, 8 to 11 is +2. The sheet shows how many points to the
  next step.
- **Proficiency Rank** from points in the Constellation and character level: Trained +3 (1 point,
  level 1), Expert +6 (4 points, level 5), Master +9 (9 points, level 10), Legendary +12 (16
  points, level 15). Untrained is +0. (PHB v4.25's table counts "Talents in Constellation"; every
  Talent costs one point, so the two counts are the same number.) The next rank's remaining cost, in points and in levels, is
  shown beside each Constellation.
- **The Origin is pooled.** Ancestry, Bloodline and Culture are authored as separate skies but
  progress as one Constellation, so their points share a rank. Since 0.11.0 the Origin is a
  Constellation the engine can name (`origin`): `proficiency("origin")` answers the shared rank,
  and an Automation line may test it (`IF(Origin=Expert)`, Humanity's cell).
- **Groups wear their parent's rank** (PHB v4.21, Constellations and shared ranks). Every Combat
  Style is a group within Melee or Ranged (Two-Weapon, Shield, Brawling, Dueling, Great Weapon,
  Spear & Polearm and Armored Fighting under Melee; Archery, Crossbow Fighting and Missile
  Skirmishing under Ranged), and every magical specialty a group within its discipline (Flamecraft
  and Stormcraft under Elementalism, Kinetics and Barriers under Forceweaving, Restoration and
  Decay under Vitalism, Illusion and Emotions under Mindweaving, Oaths and Exorcism under
  Spiritcraft). A group has no rank of its own: its row wears the parent's rank, bonus and pool,
  dimmed, with a hint saying whose. Its Talents count toward the parent's rank **once the parent's
  own Root is owned** (ruling 127): without Melee Training the Melee rank is Untrained whatever the
  Combat Styles hold, and so is every group under it; with it every group point counts. The
  parent's own Talents must still be bought for their effects, and an Attribute Point is counted
  once, at the Talent's own feed. The sheet shows a parent's pool and how much of it comes from its
  groups, and a group carries an "a group within" line. A Flare lit on a group records that
  particular training (ruling 128).
- **Vigor** = 10 + your first Calling's Opening Vigor + Ancestry Vigor × level (PHB v4.21). The
  Opening Vigor is paid once, at 1st level, and only by the first Calling; the Ancestry's number is
  paid again at every level. The Endure Bonus of v4.11 to v4.15 is gone (ruling 151): Endure
  Training grants Load Strain relief and nothing to Vigor. A 1st-level Human Weaponmaster has 28
  (10 + 10 + 8 × 1); at 5th, 50. The sheet carries the per-level figure and the Opening figure
  separately, each tooltip says where its number comes from, and the Adjustments field still adds
  on top.
- **Two rests** (PHB v4.21). **A night's rest** restores all your Vigor, clears Temporary Vigor and
  Fatigued, gives no Hero Point (the GM awards those), and touches no Wound. **Ten minutes' rest**
  (the Overview's second rest button, and the Fatigued card's) restores level × Presence Vigor when
  Presence is positive and nothing otherwise (ruling 144), and lowers Fatigued by 1 (0.36.0, ruling
  372: the Fatigued row of the Conditions workbook says "Reduce by 1 after every ten minutes of
  uninterrupted rest"; through 0.35.1 it ended Fatigued whole). One press is one stretch of ten
  minutes, so thirty minutes are three presses (ruling 374); it is the table's word that the ten
  minutes passed, uninterrupted, since the system keeps no clock.
- **Weapon dice by rank** (PHB v4.21): a Focused or Committed Strike rolls one weapon die at
  Trained, two at Expert, three at Master, four at Legendary, in the Melee or Ranged rank the
  Strike rolled (Handling's reduction included); a Quick Strike and a Graze roll one. There is no
  specialization damage (ruling 153: "do not add them a second time as weapon specialization"); the
  Overview's Strikes panel prints the dice for each, "1 / 1" at 1st level.

### The four Defenses

Each is a Constellation, so each is Attribute Bonus + Proficiency Bonus, with a Threshold of ten
plus that (plus Size, for Evade and Guard). Folded in automatically:

- creature Size on Evade and Guard, outside the stack, and since PHB v4.21 a penalty only: Tiny −2
  and Small −1 to Guard, Large −1 and Huge or Gargantuan −2 to Evade (ruling 139);
- Off-Guard (−2 Situation to Evade and Guard), Frightened N (−N Condition to all four) and
  Fatigued N (−N Condition to all four Defenses since v4.21, and to attack rolls). Load Strain is
  not in the list: armor never makes you easier to hit, and Strain comes off nothing on the
  Defense grid;
- the first Torso Wound as Off-Guard, and the first Arms Wound as −2 Situation to Guard;
- a Parry weapon in hand (+1 Gear to Guard) and a raised shield (its Gear bonus to Guard), two
  pieces of gear that both count (ruling 125). A tower shield gives Cover instead of a number and
  is left out of the sum (since 0.47.0 the attack flow counts that Cover while it is raised:
  Cover on an attack, below);
- a lowered visor (−1 Gear) on Awareness and on Initiative, read off the Visored trait of the Head
  piece worn (PHB v4.21; the helm penalties by name of v4.10 to v4.15 are gone).

**Stacking is PHB v4.21's**: every bonus and penalty adds, whatever its type, and a circumstance
is counted once. The engine tags the circumstances it can see: Off-Guard and the first Torso Wound
(Off-Guard made lasting) are one, so a Wounded fighter who is also Off-Guard is −2, not −4; one
Talent's `bonus` lines on one target are one, so a Talent that scales by rank gives the higher
line and never two. Frightened and Fatigued are two things and add. The three types stay as the
book's labels for where a number comes from, printed on every card. An Untrained Defense is +0
Proficiency and is marked Untrained on the grid.

**Two Defenses at creation**, not four. **The four threats**: a Blow is answered by Evade or Guard,
a Blast by Evade or Endure, a Blight by Endure or Awareness, a Beguilement by Awareness or Guard.
A Strike is a Blow, so the stance (below) is a choice between Evade and Guard; Awareness and Endure
are rolled from the Defense grid, or when a rule names one. The rule that Guard answers a ranged
Blow only with a shield Raised is in the Threat hint and is the table's to apply.

**A Defense a Condition takes away** (0.38.0; rulings 385 to 392). A Condition's row may say a
creature cannot use a Defense: `[EFFECT CANNOT: evade]` on Grabbed, which Restrained counts as.
The Defense's name is struck through on the sheet, with the reason on its mark, and it cannot
be the answer to an attack or to a Maneuver's check (below). It is about answering: a Defense
rolled from this grid for its own sake is not refused. Through 0.37.0 the system's own code
made Evade unusable while Grabbed or Restrained, and only showed it. Guard's own exceptions in
the book (unaware of the attack, or nothing to ward with) are not things the sheet can see, so
they stay with the table.

**Durations in rounds, and a value that drops** (0.39.0; rulings 393 to 402). A duration is
counted from when the thing goes on, never to a round's start or end (Mike: "durations like
opportunities and rounds are always counted when it was applied"). A round has passed when the
fighter whose Opportunity it was, when the thing went on, begins their first Opportunity of
the next round; if that fighter is out of the fight, the next one in the order stands in.

- **A Condition's value may drop by itself.** Its row says so on one of its lines: `[EFFECT
  CHECK: -N condition; UNTIL: each round -1]` on Frightened. Each round that passes lowers the
  value by 1, and at 0 the Condition is gone. A raise starts the count again, and so does
  switching the Condition off and on; lowering it by hand does not. Only a fighter in a running
  encounter is counted.
- **An Effect or a result may last a count of rounds**: `UNTIL: 2 rounds` after `APPLY` or
  `GIVE` on a Maneuver's row. It is counted from the Maneuver's use, however late its card's
  button is pressed. The Effects tab says the round it ends in.
- **Chat says every change the clock makes**, in one "As time passes" card for each creature:
  a value dropping, an Effect or Condition running out of time (in rounds or in
  Opportunities), a given result that was never used, a Gain Control's Off-Guard, a Posture's
  Exposed Zone closing with the round, and whatever ends with the encounter. A card goes to
  whoever saw the thing go on: the table for a Condition on a token everyone can see, the
  audience of the card that put it on (so a blind roll gives nothing away), the GM alone for a
  hidden token.

### Attacks and Defense rolls: the Exchange

- **Player-facing.** Every attack at a target is played as declare, commit, reveal, roll and
  resolve (see **The attack flow** below): the defender commits how it is met before the die is
  thrown, and a player always rolls. **No Defense is ever chosen by the system** (0.12.0, ruling
  159): there is no standing stance, no default and no switch that turns the flow off (ruling
  160); the one choice the system makes for nobody is the defender's, or the GM's for an absent
  player, every time. With no target there is no defender, and a Strike or a Cast rolls against the
  Threshold typed in the dialog. The roll is measured against the committed Defense's Threshold,
  and a Defense roll runs the same comparison from the other side, so beating an Attack Threshold
  by 10 is a Miss and missing it by 10 is a Critical Hit.
- **Melee or Ranged.** A weapon in hand rolls your Melee Proficiency; a weapon that leaves it rolls
  Ranged. A Thrown weapon is thrown when its target is beyond your Total Reach with it (or when the
  caller says so), and then rolls Ranged. **Weapon Handling** still applies on top: Intuitive uses
  the full rank, Practiced drops a rank without Familiarity, Technical drops you to Untrained.
  Familiarity is derived from what your Talents recorded plus the sheet's own list.
- **The Strike Attribute** (PHB v4.21, The Attack: "Melee: Might, or Agility if the weapon has the
  Finesse trait. Ranged: Agility, or Might if the weapon has the Thrown trait"). The weapon's own:
  Might, or Agility for a Finesse weapon and for a ranged weapon; a throw is Might, a Finesse dagger
  thrown included, the book's words taken literally (ruling 129; the weapon row's tooltip says so
  when it would differ). "A Strike made as part of another Maneuver ... If that Maneuver's Key
  Attribute has a higher bonus than the Strike's normal Attribute, you may use it instead": the
  roll dialog offers **As part of a Maneuver**, the Talents and Maneuvers you own whose Key
  Attribute beats the weapon's, none by default, the Maneuver's Requirements the table's; the
  chosen one rebuilds the roll around its Attribute and the card says "via <Maneuver>". The Combat
  Style substitution of v4.14 is gone with the weapon's Combat Style field (a Style is a group with
  no Attribute of its own to lend), and so is the Composite trait. Damage still adds Might where the
  Strike allows it.
- **The three Strikes.** Every weapon row has three buttons, ❶ Quick, ❷ Focused, ❸ Committed,
  and the roll dialog shows the kind and lets it be changed (it is locked when the Strike is already
  paid for: a finished preparation, a riposte, an Intercept).
  - **Quick ❶**: one weapon die plus precision, nothing else. It cannot Critically Hit unless the
    weapon is Agile: a natural 20 that would have been a critical is a Hit, the card says so, and
    the Flare button is still offered because the die was a 20. It lands on the Torso and meets
    that Zone's Protection in full, Exposed or not. Stopped, it costs nothing beyond the action (a
    Miss Exposes nothing, PHB v4.21's Table 9) and can be Bound but never Controlled.
  - **Focused ❷**: the default. Your rank's dice and Might. It may be placed on an
    Exposed Zone, and a Critical Hit lets you Expose a plausible Zone. A Miss Exposes you in a
    Zone of the defender's choice; a Parry that Stops it takes Control.
  - **Committed ❸**: **Prepared**. In an encounter, choosing it spends one action, reserves two,
    marks you Preparing and posts a card; nothing is rolled until you Finish at your next
    Opportunity (or Abandon: the reserve returns, the action is lost). Outside an encounter it
    rolls at once. All your dice; on any Hit you may Expose a plausible Zone. **Weighted**: Stopped
    at all, Graze or Miss, you are Exposed.
- **The Result bands**, from the attacker's side: Critical Hit (beat the Threshold by 10 or more),
  Hit, Graze (miss it by less than 10), Miss (by 10 or more). A natural 20 steps the result up one
  band and a natural 1 steps it down. **Stopped** means Graze or Miss. The card offers Critical /
  Hit / Graze damage buttons, minus Critical for a Quick Strike that cannot crit.
- **Out of reach is said, not refused.** A melee Strike at a target farther away than Natural Reach
  plus the weapon's reach, or a ranged or thrown Strike beyond the weapon's range, still rolls, and
  the card carries a note with the distance and the reach so the GM can adjudicate (Mike,
  2026-10-01). No target, no note.
- **Position, on the card.** Once the Result is read, the attack card grows a Position block. Every
  button is an offer to the side the rule favours, shown only to that actor's owner (the GM sees
  them all), never an automatic write, because "a plausible Zone" and "if they Guarded with a
  rigid weapon" are the table's to confirm.
  - **Expose the attacker**: a Zone picker for the defender on a Focused or Committed Miss, and
    on a Graze when the Strike was Committed.
  - **Form Bind / Take Control**: when the defender Guarded with a rigid implement in hand (a
    shield, or a weapon that is neither Flexible nor a bare hand) and the attack itself can be
    bound: a melee weapon or natural attack that is neither Flexible nor Unparryable, and not an
    arrow or a throw. When it cannot, the card says what offered nothing to bind. A Miss against a
    Focused or Committed Strike takes Control; anything else forms a neutral Bind (a Quick
    Strike that is Stopped forms at most a neutral one, ruling 272). Taking Control also asks
    which Zone of the partner's to Expose. After a **Parry** (0.27.0, ruling 271; through 0.26.1 a
    Parry that Stopped a Focused or Committed Strike took Control outright, on a Graze too)
    the neutral Bind comes with **Gain Control ⓿**, the Talent's "you may immediately attempt to
    Gain Control" at no further cost, and the **riposte** button appears beside either: a Quick
    Strike ⓿ back. The card records both weapons,
    the defender's implement and the weapon that was Stopped, so the Bind knows which weapon is
    Controlled.
  - **Give ground 3 ft / Step**: when the defender Evaded. A Graze gives 3 feet directly away from
    the attacker (the token is moved along that line, rounded to whole squares, and not charged as
    a Move). A Miss, or a Sidestep that Stopped the attack, offers a Step instead; a Slip the Line
    that Stopped it offers a Move to any space adjacent to the attacker: the card says so, and the
    player moves the token.
  - **Expose the defender**: a Zone picker for the attacker on a Committed Hit, or a Focused
    Critical Hit.
- **Reactions are Talents** (PHB v4.21, Answering an Attack; the Defense Constellations). The ones
  the system implements are a table keyed by the Talent's plain name (`SW.REACTIONS`), and a
  character owns one by owning the Talent, or the Training root that grants it in its own text;
  an adversary owns them all, the GM's to declare. Void and Counter are gone from the book.
  - **Give Ground ⓿↺** (Evade Training) and **Set Your Feet ⓿↺** (Guard Training): +2 Situation
    to the Defense, a Zone of your choice Exposed until the end of the round, win or lose.
  - **Sidestep ❶↺** (Evade): +2 Situation; Stopped, you may Step. **Slip the Line ❶↺** (Evade,
    against melee): +2 Situation; Stopped, a Move to any space adjacent to the attacker. **Drop
    Flat ⓿↺** (Evade): you drop Prone, +4 Situation, no Zone Exposed.
  - **Parry ❶↺** (Guard, against melee, a rigid implement in hand): +2 Situation; Stopping a
    Focused or Committed Strike takes Control, and offers the **Riposte** (a Quick Strike back
    instead of Control) when that Talent is owned too. **Kneel Behind the Shield ⓿↺** (Guard, the
    shield Raised): +4 Situation, your Arms Exposed, your Speed 0 until you rise (the card's note).
    **Deflecting Palms ❶↺** (Guard, against melee, a hand free): +2 Situation; its damage reduction
    is the table's. **Cover the Angle ❶↺** (Guard): an adjacent ally's melee Blow measured against
    your Guard; the Combat Prompt offers no answer for another's Blow yet, so it is the table's.
  - **One answer per attack** (ruling 133): a Reaction ❶↺ or a Posture ⓿↺, never both. A melee-only
    Reaction is not offered against an arrow. A ⓿↺ Reaction Talent in Evade or Guard that the table
    does not name is still a Posture by the general rule (+2 and a Zone).
  - **A Reaction never triggers a Reaction.** A Strike made as a Reaction (Intercept, the Riposte)
    meets the target's basic Defense only: nothing is charged to them. The same holds when a
    player answers an adversary's Intercept: the Defense dialog offers no Reaction, and the card
    says why.
  - The bonus is folded into the Threshold through the Defense's own modifiers, where v4.21's
    stacking adds it. The ❶ is charged to the defender when the roll resolves, from the same six
    actions. When the attacker's client does not own the defender, the card carries a **Charge**
    button for whoever does. A Reaction the character does not own falls back to the basic Defense
    with a note; a Head Wound blocks every Reaction and Posture (the basic Defense still rolls, and
    the card says why); Parry with nothing rigid in hand is noted, not blocked.
  - **A Defense rolled against an Attack Threshold** (a player answering an adversary's attack)
    offers the Reaction Talents the roller owns on that Defense in the dialog (an adversary is
    offered them all), adds the bonus, swaps the Defense to the Reaction's own, and charges the ❶.
- **Intercept ❶↺** (Melee Training, in its own text) is offered by a card when a foe Moves into
  your Total Reach. See the six-action round.
- **Support.** +1 Situation to a melee attack for each other conscious ally whose Total Reach
  includes the target, to a maximum of +4 (PHB v4.21). Allies are tokens of the attacker's
  disposition on the scene; a hidden, Dying, unconscious or dead one grants nothing.
- **Controlled.** An attack with a weapon a foe Controls takes −2 Situation. **Every attack ends
  its attacker's Bind** (0.27.0; PHB v4.25, Ending a Bind; rulings 270, 273, 276): with the bound
  implement the Strike resolves first, with another weapon or a Cast the Bind ends first, and a
  Controller attacked by a third party loses the line. The same for a character's Strike, an
  adversary's attack, a Cast and a Reaction Strike, decided once for the whole attack before its
  first result card. Through 0.26.1 only a character's weapon Strike did any of this. The shield
  exception: while your shield holds the Control, your Strike at that foe with another weapon
  resolves first too. See "The Bind, kept honest", below.
- **There is no Multiple Attack Penalty.** Nothing counts attacks per turn. Tempo is paid in
  actions.
- **The Unwieldy penalty is applied, not just drawn.** A Strike with an Unwieldy N weapon against a
  target within N feet takes the −2 Situation penalty automatically, measured edge to edge with the
  same arithmetic as the reach band (and body to body since 0.42.0, where the two stand at
  different elevations), and the modifier line on the card says why. The Grabbed clause,
  which forbids the attack outright, is announced rather than enforced: a warning to the attacker,
  a card in chat, and the roll posts.
- **Relevant Check.** The handbook's term for a roll whose Constellation is the actor's to choose,
  subject to their justification and the GM's approval. The Constellations tab has a button for it
  (and the Macros pack a macro): a picker lists every Constellation at this character's rank,
  Trained first by modifier and Untrained after, with a line for why it applies and an optional
  Threshold. The roll is an ordinary check in that Constellation, so it can Flare, and the card is
  labelled "Relevant Check" with the Constellation and the reason as its subtitle. Adversaries do
  not roll them; they carry Thresholds.

### Spells and the four Threats

Since PHB v4.21 the book has five magical Constellations (Elementalism, Forceweaving, Vitalism,
Mindweaving, Spiritcraft) with two specialties each, authored in `data/talents_magic.xlsx` with structured
spell columns beside the Talent's text (Threat, Delivery, Range, Die, Damage, Targets, Quick,
Focused, Committed, Defenses; `data/README.txt`). A Talent with a Threat is a **spell**, and its row
on the Constellations tab and its Item sheet carry the **Cast ❷ ❸ ❹** (Quick, Focused, Committed;
using the Talent casts it Focused).

- **The roll** (PHB v4.21, Spellwork: "Roll the named magical parent's proficiency with the spell's
  Key Attribute against the Defenses permitted by its Threat"): the discipline's Proficiency (the
  Talent's Constellation, or the discipline when the Talent is a specialty's) with the discipline's
  Key Attribute, as an attack that is no Strike. The Threat names two Defenses (a Blow Evade or
  Guard, a Blast Evade or Endure, a Blight Endure or Awareness, a Beguilement Awareness or Guard;
  the sheet may override them): the roll meets the **higher** of the two on the target, the choice
  a defender would make, and the card names it. The card's outcome rows are the spell's three Cast
  texts, and its damage buttons roll the spell's dice.
- **The dice**: one die at Trained, two at Expert, three at Master, four at Legendary in the
  discipline's rank, one for a Quick Cast; the die and the first damage type are the sheet's; no
  Might, no specialization, no sheet damage bonus (ruling 136). A Quick Cast's Graze deals nothing
  (no button); a Focused or Committed Cast's Graze deals one die. A Quick Cast may Critically Hit
  (ruling 135). `force` and `psychic` are damage types since 0.11.0 (ruling 134).
- **Delivery** (PHB v4.21, Damage Delivery): a Zoned spell lands on the Torso or a Zone the caster
  picks, as a Focused Strike does, and meets that Zone's Protection once; a Pervasive spell
  ignores ordinary Protection, and the applied card says so.
- **The actions**: Quick ❷ is immediate; Focused ❸ and Committed ❹ are Prepared under the
  three-action rule in an encounter (two now, the rest reserved, resolved at the next Opportunity
  through the same Finish button a Committed Strike uses) and immediate outside one.
- **In the attack flow** since 0.12.0: a Cast at a target declares, every defender commits one of
  the two Defenses the Threat permits, all reveal at once, and the caster rolls for each defender.
- **What it does not yet do.** Areas, pushes,
  conditions on a Hit, summons, Temporary Vigor pools, healing and a second damage type are the
  Talent's text on the card, the table's to apply. Spells on an adversary are the GM's to narrate:
  the players roll everything, so a character's Defense answers one from the sheet.

### Damage

**Per-Strike formulas.** A Focused or Committed Hit rolls your rank's weapon dice, plus Might
(unless the weapon is Mechanical), plus flat bonuses, plus precision. A Quick Hit rolls one weapon
die plus precision. A Graze rolls one weapon die and nothing else. A Critical Hit doubles what is
left after Protection; a Deadly die is a critical effect of the weapon and lands after the
doubling, not inside it.

**The order of operations** (PHB v4.21, Damage Resolution), followed literally: Immunity, the
total, Resistance (all of it), Weakness (all of it, only if damage remains), the Zone's Protection
once for a Zoned Attack, the critical doubling, the Deadly die, Temporary Vigor, Vigor. Damage
beyond what it took to empty your Vigor is lost; nothing goes below 0. Through 0.10.1 Weakness
came before Resistance and the doubling before Protection.

- **Protection can never take a blow below 1.** Resistance can take it to 0. Immunity overrides both.
- **Per-Zone Protection** worked down the handbook's list: an Exposed Zone counts as 0 **against
  any damage**, and stops there (0.50.0; the book as edited: "Any damage ignores its Protection").
  That includes a Quick Strike on an Exposed Torso and Zoned damage that is not a Strike at all;
  through 0.49.2 only a Deliberate or Committed Strike ignored it. Otherwise
  the piece worn there (one less while a Visored piece's visor is raised), plus Zone bonuses, minus
  anything the attacker ignores (Armor-Piercing, on piercing).
- **Pervasive damage meets no Protection.** A Pervasive spell, and Persistent Damage, which since
  0.11.0 goes through the pipeline from its end-of-round card (Immunity, Resistance and Weakness
  counted, the Vigor taken, Spent and the Wounds of a Spent body as for any damage) where through
  0.10.1 the card named the amount and left the applying to the sheet.
- **Armor types are a word, not a weakness.** Padded, leather, mail, lamellar, brigandine, splint
  and plate (PHB v4.21's Type column; Scale reads as Lamellar) name what a piece is and turn nothing
  poorly: the material-weakness step of v4.10 to v4.15 went with its table (ruling 149).
- **Where it lands.** A Quick Strike lands on the Torso and the picker is locked. A Focused or
  Committed Hit lands on the Torso or on an Exposed Zone of the attacker's choice. A Graze goes
  where the defender says. A Critical Hit goes where the attacker chooses, and the picker opens on
  an Exposed Zone, because that is where it Wounds (0.51.0: whatever the Strike; through 0.50.0
  only when the Strike was Focused or Committed).
- **Zone critical effects, tracked until a Recenter** (0.26.0; rulings 258 to 260; Mike: "why not?
  let's do it!"). A Critical Hit that does damage sets the struck Zone's Critical Hit effect, a
  mark on the Zone (`system.zones.<zone>.critical`), and the system holds it from there: the
  **Arms'** −2 Situation is on every attack roll (and on an adversary's Attack Threshold and flat
  roll), beside an Arms Wound's own −2, so −4 with both; the **Legs'** halved Speed is the Speed
  (a third with a Legs Wound, by the book's Multipliers and Divisors); the **Head's** lost
  Reactions are gone from the Combat window, as with a Head Wound (the window says which it is);
  the **Torso's** is Off-Guard, the condition, as it always was. **Recenter ends all four** and
  its card names the Zones. The Off-Guard that goes is the Critical Hit's own: one already on the
  body when the blow landed (the GM's, from the token palette) stays, and so does a Torso Wound's;
  a Talent that prevents Off-Guard prevents the Torso's effect with it. Each Zone on both sheets
  has a small burst beside the Exposed toggle, amber while the effect runs, which sets or ends it
  by hand, said in chat when a player presses it: the book says an area Attack does not
  automatically gain these effects, and the system cannot yet tell an area Attack from another,
  so that switch is the GM's remedy. Through 0.25.0 only the Torso's Off-Guard was set,
  nothing ended it, and the other three were a line on the applied card for the table to hold.
  **Since 0.40.1 the effect is also a Condition on the token**, Critically Hit, one status for
  each Zone (Critically Hit on the token, below), and the applied card's line begins
  "Critically Hit:".
- **Wounds and Spent**, after the Vigor is spent: the blow that empties your Vigor makes you
  **Spent** (a token status), not Dying. Then, each trigger firing on its own: any Hit that lands
  while you were already Spent Wounds the Zone struck (two Wounds from a Critical Hit); any
  Critical Hit on a Zone that was already Exposed Wounds it (0.51.0, ruling 589; through 0.50.0
  only a Focused or Committed Strike's, so the one new case is an Agile weapon's Quick Strike);
  an attack with the Massive trait Wounds on any Critical Hit. A Graze never Wounds. Nonlethal
  damage that would Wound a Spent creature knocks it unconscious instead. Damage while Dying
  raises Dying by 1 (2 from a Critical Hit), **and the Wound lands too** (0.51.0, ruling 588;
  through 0.50.0 a Dying creature took no further Wound): Dying rises first, and a hit that brings
  it to 5 kills and records no Wound; a Wound that fills the Torso or the Head of a creature
  already Dying does not raise Dying a second time; the Head's last Wound knocks it out. A Hit
  on a Zone that is already full (the Torso of a creature Dying from its Torso) lands nothing:
  Dying rises, no Wound card is posted, and nothing Prepared is abandoned. Damage that is no
  Strike (a fall, Persistent Damage) never Wounds through an Exposed Zone, as before.
- **Healing** restores Vigor, clears Spent the moment there is Vigor again, and ends Dying at once
  if any was restored: conscious, with that Vigor, Wounds untouched.

### Vigor, Spent, Wounds and Dying

**Vigor** is the header bar: current over maximum, with Temporary Vigor drawn on top as a second
pool that is spent first. At 0 Vigor you are **Spent**: still on your feet, badge on the bar, status
on the token, and every Hit now Wounds.

**Wounds are per Zone.** Each of the four Zones carries a count against a **capacity by Size**:
Medium or smaller 2, Large 3, Huge 4, Gargantuan 5, plus whatever an adversary's template adds
(`woundBonus`). The Zone's first Wound has the first effect, every Wound short of the last repeats
it, and the Wound that fills the capacity has the final effect. The effects that are numbers are
applied to the numbers; the rest are printed on the Zone and on the Wound card.

| Zone | First Wound | Final Wound |
|---|---|---|
| Arms | −2 Situation to attacks and to Guard | The arm is useless (announced) |
| Legs | Speed halved; a second Wound halves what is left | Prone (set) and Speed 0 |
| Torso | Off-Guard, and 1d4 persistent bleed per Wound, reminded at the end of every round | Dying |
| Head | No Reactions (the basic Defense still rolls) | Dying, and unconscious |

A further Wound to a useless Arm or Leg goes to the Torso. A Torso or Head already at capacity that
takes another Wound while the creature is not Dying begins Dying again. Taking any Wound abandons a
Prepared Maneuver. One `wounded` token status marks that a Wound exists; the counts are on the sheet,
each Zone with a plus and a minus that a player or the GM may press (0.5.3; Mike: "player and GM
should be able to change Wounds, and log to chat"): plus takes the Wound through the same path a
blow does, so its card says it was marked by hand and everything a Wound does still happens; minus
is bookkeeping with no check behind it, said in its own card, and leaves Dying or Prone from that
Wound for the table to tidy.

**Dying** begins when the Torso or the Head takes its final Wound: Dying 1, or 2 if the blow was a
Critical Hit. **Dying does not knock a creature out** (0.50.0; the book as edited): the Head's final
Wound is "Dying, and unconscious", the Torso's is Dying alone, and a Dying creature that is
conscious takes its Opportunities, gives Support and cover, and rolls its Wind check like anyone
else. Damage while Dying adds 1, or 2 from a Critical Hit. Dying 5
is dead. **Recovery** is checked at the start of each round while Dying: a card goes to the owner
and the GM with the Threshold (10 + Dying + Wounds carried) and a roll button, and the check costs no
action. Critical success ends Dying; success drops Dying by 1, and at 0 it ends; when Dying ends a
creature that was unconscious wakes, and its Vigor is not touched, so it stays Spent at 0 (0.50.0;
through 0.49.2 a Critical success gave 1 Vigor and a success left the creature unconscious and
stable). Failure raises it by 1; critical failure by 2. An adjacent ally's ❶ of
help is the +2 Situation typed into the dialog. Any Vigor restored ends Dying at once, a rest's
included (0.50.0: either rest that gives a Dying creature Vigor back ends its Dying and says so).
Damage on a Dying creature raises its Dying value, and the Hit still Wounds the Zone it lands on
(0.51.0). World setting
`autoRecovery` turns the cards off; the Recovery button on the sheet and the macro remain.

**Treating a Wound** is the Treat link beside a Wounded Zone: ten minutes and an Endure check by the
healer (a selected token you own that is not the patient, otherwise the patient) against 10 + the
Wounds the patient carries. On a success the Wound comes off the Zone and the card says its effect
has ended. The GM has plus and minus adjusters on every Zone; on an adversary the plus runs the
whole Wound rule (redirection, bleed, Dying), while the minus is plain bookkeeping.

**Refusing Death** is a button that spends every Hero Point and cannot fail: Dying 0, unconscious
and stable at 0 Vigor (so Spent), Wounds intact. A Maneuver the creature was Preparing is abandoned,
as it is when the creature dies (0.50.0: a Dying creature may be conscious, and so Preparing).

### The six-action round

Every combatant receives **six actions at the start of each round** (an adversary receives its own
number, `actionsPerRound`, 1 to 12 on its sheet; a character receives six plus the **Actions a
round** adjustment on the Overview's Adjustments panel, 0.10.1, which is what a haste-like effect
targets through an Active Effect and may be negative; through 0.48.0 Slowed N lost N of them at
the start of each round, and since 0.49.0 Slowed lowers Speed, as its row says, and takes no
action), and unspent actions expire at the end of the round. Twelve is the system's ceiling
(`ACTIONS_MAX`): the data model's fields, the adversary's field and the pips stop there, and the
pips have glyphs to ⓬. The sheet shows them as six pips in three states: gold while free, violet while reserved
for a Prepared Maneuver, dim once spent, with the counts of all three in the tooltip ("2
available, 2 reserved, 2 spent"). The pips appear only while an encounter is running, because outside
Encounter Mode nothing is counted, and they can always be clicked to correct the count by hand.

**Opportunities.** Initiative order is fixed and play cycles through it; each visit is an
Opportunity for one Maneuver you can afford, or a Pass. In Foundry a turn is an Opportunity, so the
turn order **wraps within the round** instead of ending it: only a full circuit of Passes, or the
GM's own Next Round, begins a new round. **Pass** is a button on the pips and on the combatant's
tracker row, live only at your own Opportunity; it posts a card and moves play on. **End
Opportunity** moves play on after a Maneuver without Passing. The tracker header counts the pass
streak ("2 of 5"); only an explicit Pass counts, or a combatant who cannot act at all (Defeated,
Unconscious, Dying) and so Passes by necessity. A GM who clicks Next Turn for a monster that swung
has not Passed for it, and any Maneuver paid at your own Opportunity resets the streak. A lone
combatant's Pass is a whole circuit and ends the round; its Next Turn or End Opportunity after a
Maneuver is simply its next Opportunity in the same round, so its six actions and any Prepared
Maneuver survive. With no GM connected the streak is kept in memory by one elected client.
**A fighter with no action left and nothing reserved is passed over** (0.19.0, ruling 199; Mike:
"an actor with 0 actions remaining should automatically be skipped"): Next Turn, End Opportunity
and Pass walk past it, its tracker row dims with the reason in the readout's tooltip, the streak
counts only the combatants who can still take an Opportunity, and when nobody can the round ends
(PHB v4.24: "When nobody has any actions left ... the round ends"). A Preparing fighter keeps its
Opportunity whatever its free count, since the book makes it Finish or Abandon there; a fighter at
0 loses the chance to Drop Prone ⓿ or Release ⓿ on its own Opportunity, which the GM's Previous
Turn gives back. Under
each tracker row: the actions free to spend now as a large gold number over the round's count
("5/6", red at zero) with a pip per action in the sheet's three states, gold free, violet
reserved, hollow spent (0.5.3 for the pips, which were one small circled glyph; 0.10.1 for the
reserved state, which the tracker showed as spent until then), then the reserved count and an
hourglass while Preparing. The big number is what you can act on; the pips and the tooltip's
legend carry the reserve.

**Prepared Maneuvers.** A Maneuver of three or more actions is Prepared: two actions now (PHB
v4.24, Chapter 2 and the Prepared trait; one through v4.21 and system 0.19.0; ruling 205, with a
redline bringing Chapter 4's procedure and the Preparing condition to two), the rest reserved, and
you are Preparing (a token status) until your next Opportunity. The Committed Strike
is the one the system runs end to end: a card with **Abandon** posts at once, and a card with
**Finish** and Abandon when your next Opportunity begins (publicly, since preparation is
telegraphed by design). Finish belongs to that next Opportunity and nowhere earlier (0.19.0,
ruling 200; Mike: "it should not let you Finish/Abandon it right away in the chat window"): the
Combat marks the preparation ready as the Opportunity begins, the sheet's Finish is disabled until
then with the reason as its tooltip, and an early Finish is refused with a notice; the GM's click
on the sheet forces it. Abandon is the book's "at any time" and never waits. Finish spends the
reserve and rolls the Strike, already paid; Abandon returns the reserve and the actions spent are
lost. Taking a Wound abandons it, so does going down, and a new preparation replaces an old one.
You cannot Pass while Preparing; the Pass button says so and refuses. A preparation that never
reaches its Opportunity expires with the round, with a card.

**Reactions are paid from the same six.** There is no reaction slot. A ❶↺ Reaction Talent
(Sidestep, Slip the Line, Parry, Deflecting Palms) is charged when the attack it answers resolves,
a ⓿↺ Posture never; Intercept is charged when its Quick Strike is made; the Riposte after a Parry
is ⓿. Using a Maneuver Item that carries the Reaction trait from the
sheet spends its cost (its own Reaction cost when the sheet gives the Reaction half one, otherwise
the cost printed; no shipped Maneuver carries a separate Reaction cost yet).

**What is spent automatically**: a Strike by its kind, a Cast, a Reaction, Raise a Shield, Recenter,
drawing or stowing a weapon, movement, the first two actions of a preparation, and, since 0.23.0
(rulings 231 to 236; Mike: "Aid's ❶ is not spent by the system ... why not?"), **a Maneuver used
from the Maneuvers tab**. Through 0.22.0 using one spent nothing and the pips were the table's to
click; now, in an encounter, clicking a Maneuver's name pays the cost its row prints:

- **One or two actions, with a roll** (Aid ❶): the roll dialog opens as before and the cost is paid
  when the roll is made, with its own spend card, as a Strike's is. A dialog that is closed charges
  nothing, and so does the Relevant Check picker when it is cancelled. Off-turn, the permit the GM
  gave is spent at that same moment and not at the click, so a closed dialog keeps it.
- **One or two actions, no roll** (Stand ❶, Take Cover ❶): paid at once, and the Maneuver's own
  card carries the spend line, so the table reads one card.
- **A range of costs** (Trip ❶ to ❷, Demoralize ❶ to ❸; thirteen rows): a small
  window asks first, one button per number the row may be paid at, and the system picks none, a
  Shift-click included. Closing it does nothing at all: nothing is paid, and nothing is asked of the
  GM when it is not your Opportunity.
- **Reload ⓿ to ❻ pays the weapon's own cost** (0.29.0, ruling 292): the row's range is the span
  of the book's weapons, and the number is the Reload of the weapon being loaded (a bow ❶, a Light
  Crossbow ❷, a Heavy Crossbow ❸), never a pick. See "Loaded, and Reload" under Where your
  equipment is.
- **Strike ❶ to ❸ is run from its own row** (0.29.0, ruling 295): its three buttons ask what to
  Strike with, and the Strike pays as it does from a weapon's row (section 3).
- **Three or more actions** (Brace an Object ❸, Field Patch ❹, a pick of ❸ or more) is **Prepared**,
  by the book: two actions now, the rest reserved, the Preparing condition, and the Prepared card
  with Abandon. At the next Opportunity Finish uses the Maneuver again, already paid, and that is
  when its check is rolled or its card posted. A roll dialog closed at Finish loses nothing: the
  Maneuver is still Prepared and Finish can be pressed again.
- **⓿**, and a row with no cost (an Activity, an Endeavor), pay nothing.
- **A row the system pays for another way** pays nothing and its card says who does: Cast (the
  spell's own Cast), Move, Step and Crawl (moving the token, as the drag is read), and a Maneuver
  whose rule pays from a button on a card (Quick Tongue's reroll; a prevention carried by a
  Reaction). Such a row asks nothing of the GM off-turn either, since it performs nothing: the
  Strike, the Cast and the drag ask for themselves.
- **Rush, Leap and Squeeze select** (0.43.0; rulings 453 to 469; below, Movement is charged from
  the drag). In an encounter a click on the row's name selects that Maneuver for the next drag
  in this Opportunity, free and with nothing said in chat; the drag pays. A second click cancels.
  Outside an encounter the row shows its card.
- **A Maneuver that carries a Move of its own** (0.24.0; Move Together ❶, section 7): the cost is
  paid at the click, and your next drag in that Opportunity is that Move, already paid. The ally
  it names then drags off-turn with no request to the GM and pays its own ❶.

The speech bubble beside the name shows the card and pays nothing. A Maneuver you own (copied down,
or granted by a Talent) follows the same rule. One use at a time: a second click on a Maneuver
while its pick or its roll dialog is still open is ignored, so a double-click is one Maneuver.
Outside an encounter nothing is asked, paid or Prepared. A Reaction keeps its own rule, above: paid
the moment it is used; a Maneuver the sheet gives a Trigger but no ↺ is not a Reaction to the
system and pays as any other. Not paid for by the
row, and said here so nobody is surprised: Interact's row pays ❶ and drawing or stowing from the
Equipment tab pays its own Interact, so clicking both pays twice. Gain Control's row rolls and pays
since 0.27.0 (through 0.26.1 it paid ❶ and the contest was the table's); the sheet's Take Control
button stays free, for a contest settled at the table. Close's row pays nothing: the Step you drag
toward the foe is the Close. (The Pass row, which only showed its card
through 0.23.0, Passes since 0.23.1; section 3.)

**Every spend is said in public chat.** When a player-controlled actor (a character, or any actor a
player owns) spends actions in an encounter, a card names what it was in the book's glyph, how many
actions it took, and how many are left this round (and how many are reserved while Preparing):
"❷ Focused Strike: Battleaxe. Hrolda spends 2 actions. 4 of 6 actions left this round." A Move,
Raise a Shield, Recenter, a Prepared Maneuver and an Abandon carry the same line on the card they
already post, so nothing is said twice. The GM's adversaries stay quiet unless they overspend.

**An overspend is never prevented.** If a Strike happens with no actions left it still happens, and
a card goes to chat saying it went over the budget, by how much, and that none are left. Putting
armor on mid-fight, which the handbook prices in minutes, gets the same treatment: the system says
how long it would take and gets out of the way. World setting `trackActions` turns off the spending
the system infers: movement, and since 0.23.0 a Maneuver used from the Maneuvers tab (no window
asks for a cost, nothing is paid, nothing is Prepared). A Strike, a Cast, a Reaction, Raise a
Shield, Recenter and drawing or stowing a weapon are paid either way; through 0.22.0 this
paragraph and the setting's own hint said the setting turned all of it off, which the code never
did. The Intercept offer below is a rules prompt, not a spend, and does not depend on it.

**A Maneuver outside your Opportunity waits for the GM** (0.19.0, ruling 202; Mike: "any actions a
player attempts to make when it is not their turn should not be able to be carried out unless the
GM approves it in the chat window"). In an encounter, a player-controlled combatant that tries a
Maneuver when the order is not on it (a Strike that is not Intercept or a Riposte, a Cast, a
Talent or Maneuver used from its row, Recenter, Raise a Shield, the visor, drawing or stowing, a
drag of its token on the combat's scene) does nothing, and one card goes to the table: who wants
what, with **Approve** and **Refuse** for the GM alone. Approve grants one Maneuver this round; the
player performs it again and it goes through, charged as it would be at the Opportunity. Refuse
says so. A second attempt while a request is pending only gets the notice, and with no GM
connected the card waits. Never gated: Reactions and Postures (the book's own out-of-turn
Maneuvers), Defense rolls, rerolls, Finish, Abandon, Pass, the pips, and every Maneuver of the GM's
own creatures.

**Movement is charged from the drag**, on the client that made it, before the token lands, and only
at your own Opportunity on the combat's scene (a GM repositioning a token, forced movement, undo and
paste cost nothing). Speed is feet per Move, and the one-foot grid makes the arithmetic mean
something:

**With nothing selected, a drag is a Crawl, a Step or a Move** (0.43.0; Mike, 2026-12-03: "If a
movement-changing maneuver hasn't been selected ... then dragging will assume crawl if (prone or
supine); step if (not prone) AND (not supine) AND <=50% speed; or else move"; rulings 453 and 454):

- a drag the mover's **Condition forbids** is refused, with the reason ("Tess is Grabbed and
  cannot Move."), whatever the cap setting says, and before the GM is asked for leave. Since
  0.45.0 the Condition's own row says what it forbids (`[EFFECT CANNOT: movement]`; section 5;
  rulings 488 to 490): Supine and Grabbed every kind, Restrained every kind through its `MUST`.
  Through 0.44.0 it was a Supine mover's alone, by name, and that stands until a built sheet
  says a movement word. Forced movement still works: a GM's drag outside the
  creature's Opportunity is free as it always was, and at its own Opportunity a GM with Foundry's
  Unconstrained Movement switched on may drag it, free and unread;
- **Speed 0 means no movement at all** (0.49.1; ruling 572, Mike's words). A mover with no
  Speed and no Crawl to fall back on (Slowed down to 0, an adversary typed at 0, a Legs Wound
  short of the last that leaves no Speed) is refused every drag at its Opportunity: "Tess has
  no Speed and cannot move." Through 0.49.0 it Crawled a foot for each action;
- a mover that can **neither Move nor Step** but may Crawl (a **Prone** one, or one that counts
  as Prone, as an Unconscious creature does), and a mover **the final Legs Wound has put down**,
  which keeps a Crawl on the Speed it had (ruling 574), makes a **Crawl ❶** for each half
  Speed, never less than a foot, which never provokes (ruling 496). A mover that cannot Move
  but may Step still Steps on a short drag;
- a drag within half your Speed that crosses no difficult terrain is a **Step ❶**, which never
  provokes;
- anything else is one **Move ❶** per Speed's worth of feet, rounded up. Two Moves is two
  Opportunities' worth, so a drag that would take a second Move is refused before the token lands
  (0.5.3; Mike: "we should not be able to Move more than our Speed at one time, in combat"), with a
  notice saying how far one Move carries you and to select Rush ❷ for a long straight line. The
  same holds for a second Crawl. The world setting **One Maneuver per Opportunity on the map**
  switches the refusal off, and the move's card then counts the Moves for the table, as 0.5.2 did.

A long straight drag is no longer a Rush by itself (through 0.42.0 it was). The Speed read is
what the Legs allow (`moveSpeed`), so an adversary's Legs Wounds reach the charge and the ruler
while its stored Speed stays the creature's own.

**Rush, Leap and Squeeze happen only when selected first** (ruling 455): click the Maneuver's
name on the Maneuvers tab, or one of the three buttons the Token HUD shows on a fighter's token
while its Opportunity is running (which is how an adversary selects). The selection holds for
the next drag in that Opportunity, and ends with the drag, a second click, or the Opportunity.
The selected row is marked on the tab and its HUD button is lit.

| Selected | The next drag must be | Costs |
|---|---|---|
| Rush | one straight line, up to 3 times Speed less Load Strain | ❷ |
| Leap, Quick Jump | straight, up to half Speed less Load Strain | ❶ |
| Leap, Standing Long Jump | straight, up to Speed less Load Strain | ❷ |
| Leap, Running Long Jump | straight, a run-up longer than half Speed, then up to 1.5 times Speed less Load Strain | ❸, Prepared |
| Squeeze | up to half Speed | ❶ |

- **Selecting is free and silent** (ruling 460): the drag pays, and its card names the Maneuver.
  Leap asks which version in the window a row with a range of costs already uses.
- **A selected drag that breaks its limits is refused** (bent, too long, too short for the
  run-up) while "One Maneuver per Opportunity on the map" is on, with the reason, and the
  selection stays for another try (ruling 462). With the setting off the drag is charged as
  selected and its card says what it broke.
- **A short drag with Rush selected is still a Rush ❷** (ruling 463).
- **A Leap is measured in plain feet** (ruling 459): Difficult terrain under it is not counted,
  and one that climbs is measured with its climb. A Rush and a Squeeze count terrain, as a Move
  does.
- **The Running Long Jump is Prepared** (ruling 458). Selecting it pays two actions and reserves
  one, with a Prepared card that offers Abandon and no Finish. Once your next Opportunity has
  begun, your drag is the jump (ruling 468): one straight line, the run-up and then the jump,
  already paid, and it ends the preparation. Until then a drag is an ordinary one. It follows
  every preparation's life: a Wound abandons it, and one not jumped by the round's end expires.
  Met Prone, the drag is a Crawl and the Leap stays Prepared. With "Track the six-action round"
  off nothing is Prepared and the selection is live at once.
- **A kind of movement your Condition forbids cannot be selected** (ruling 461; by the
  Condition's own row since 0.45.0): a notice says why ("Tess is Prone and cannot Rush."). A
  selection made before the Condition went on is dropped with a notice, and the drag is read
  with nothing selected: a Crawl for a Prone mover, a refusal for a Grabbed one. A creature with
  no Speed left (the final Legs Wound) can select nothing, whether or not it carries Prone, and
  one with no Speed and no Crawl (0.49.1) can select nothing either, a Sneak included: "Tess
  has no Speed and cannot move."
- **One selection at a time.** A second click while the Leap's window is open opens no second
  window, and an answer given after the Opportunity has moved on selects nothing and says so.
- **A selection is made only where its drag would be read** (ruling 466): at the creature's own
  Opportunity, or with the GM's leave for one Maneuver outside it. A player outside it gets the
  usual request card, and the drag then spends the leave.
- **A Move made as part of a Maneuver wins over a selection** (ruling 465; Move Together).

**The drag is the use of the row it is read as** (ruling 456; Mike: "I will add that as an
Automation row"). When a drag lands, that row's `APPLY` and `REMOVE` lines about the mover that
wait on no result are applied, once the cost is paid and before an Intercept is offered, and
their words are on the move's card. That holds for Rush, Leap and Squeeze and for Move, Step and
Crawl. Rush's "Off-Guard until your next Opportunity" is the line `[EFFECT APPLY: off-guard;
UNTIL: giver opportunity]` on the Rush row; until the row carries a line, a Rush's card keeps
its reminder sentence and puts nothing on (ruling 469).

A straight line is a path whose grid cost equals its direct measure, so exact diagonals are straight.
A drag with waypoints placed by hand is one bent path.
Every charge posts a card saying which it was and why, public for a player's character and the GM's
for an adversary, because terrain and forced movement are the GM's to adjust.

**Intercept cards.** When a Move, a Rush, a Leap or a Squeeze (never a Step or a Crawl; the last
two since 0.43.0, ruling 464) carries a token from outside a hostile
token's Total Reach to inside it, sampled along the whole path so a line that crosses a reach and
leaves it again still counts, a card goes to that foe's owners and the GM: "Intercept ❶↺: a Quick
Strike at the moment they enter". It is offered only to a foe whose Talents grant Intercept (Melee
Training; an adversary always has it unless a Head Wound forbids) and who is not unconscious, Dying
or dead, and once per foe per move. A character's button makes the Quick Strike with the weapon that
sets their reach and pays the ❶↺. An adversary's button pays its ❶ and posts a second card to the
mover with a Defense roll against the attack's Threshold, because the players roll everything; that
roll names the interceptor as the attacker, so its Position offers act on the right foe whatever the
player has targeted. A Rush is Off-Guard to the Intercept and the card says so (and since 0.43.0
the Rush row's own line has put the Off-Guard on before the Intercept is offered). The move is never
blocked or delayed.

**Raised shields lower** at the start of the owner's next Opportunity, quietly. Since 0.43.0
that holds for a lone fighter a player steps too: late in a round the last fighter with actions
cycles to itself with no turn change written, and through 0.42.0 its next Opportunity was begun
only on the client that pressed End Turn, which with a GM connected could not write it, so the
shield stayed up and a Prepared Maneuver was never made ready.

**At the end of a round**: a Zone Exposed by a Posture closes; every actor with Persistent Damage
(from the Torso bleed, or a `persistentDamage` value on the actor or in its flags) gets a reminder
card with a roll button; and every actor with Load Strain 1 or more whose Endure Threshold is
below the **Wind Threshold** (10 + Load Strain), and who is not yet Fatigued 3, unconscious or
Dying, gets a **Wind** card: Endure against that Threshold, at the end of round 1 and of every
round after (PHB v4.13, Wind: "If your Load Strain is at least 1 and your Endure Threshold is less
than 10 + your Load Strain, then at the end of every round while in an encounter, you must roll
Endure against 10 + Load Strain"; sync report rulings 79 and 80; through v4.12 and system 0.6.1
the first check came at the end of the third round). A fighter whose Endure Threshold meets the
Wind Threshold is exempt and gets no card (ruling 74), and so is anyone carrying no Load Strain,
whatever Frightened has done to their Endure Threshold; both halves of the gate are the book's
sentence now. The exemption is read live from the Threshold the Defense grid shows, so Frightened
can take it away for a round; the Load Strain field's tooltip gives both numbers. A failure raises
Fatigued by 1 (Fatigued 1 the first time), to a maximum of 3, and the card names the new value;
Fatigued N is −N Condition to every Defense and to attack rolls. Fatigued drops by 1 after
every ten minutes of uninterrupted rest (0.36.0, ruling 372), and the system has no clock for that
rest, so the Fatigued card carries a **Ten minutes' rest** button for the actor's owner or the GM:
it takes the actor's ten minutes' rest (Fatigued lowered by 1, level × Presence Vigor back, one
card saying both) and can be pressed again for the next ten minutes; an adversary's rest card goes
to the GM alone. A night's rest ends it whole (ruling 373). Nothing clears it at the Combat's
end: a fighter who leaves one fight Fatigued carries it into the next scene until someone rests
(ruling 81; through 0.6.1 the Combat's deletion cleared it).
**At the start of a round**:
every actor's actions reset, the pass streak clears, and every Dying actor's Recovery card posts.

### Where your equipment is

Everything you carry is **held**, **worn**, or **packed**. Held is in your hands: a weapon you can
Strike with, a shield you can Raise. Worn is on your body: armor covering a Zone, or a sheathed
blade. Packed is in a bag, which is where armor goes when it comes off.

The Equipment tab is laid out that way rather than by item type: what is in hand, then armor by
Zone (with each Zone's Wounds beside its Protection), then everything else together. A Zone with
nothing on it offers whatever you have packed for it, so putting a helm back on is one click.
Drawing or stowing costs an Interact, and armor names its own donning time, which is a minute for
each point of Protection; an **Attended** piece (the Breastplate, since 0.6.2) names two, "4 min,
8 alone", because it fastens behind the shoulder and alone takes twice as long to put on, though it
comes off in the usual time (see Armor and load). Putting away an implement that is in a Bind ends
the Bind.

**Every character has an Unarmed Strike** (0.29.0, ruling 294; Mike: "Give every character one
now"). It is the Equipment compendium's (1d4 bludgeoning; Agile, Close, Finesse, Nonlethal), and a
copy of the character's own to edit. Existing characters were given it once, the first time the GM
opened the world on 0.29.0; a new character is made with it; a character that already has a
natural weapon gets no second. It is **always in hand** and takes no hand: its row sits under In
hand with the three Strike buttons and no control to put it away, and the tab says "Nothing in
hand" when the fist is all there is. It cannot be given to the party's loot, and the glance a
stranger sees leaves it out. **The fist never stands in front of a weapon**: wherever the system
asks which weapon is in hand (Total Reach, a Riposte, an Intercept), a real weapon is taken first
and the fist only when there is no other. One thing follows that is new: a character holding only
a bow has its own Natural Reach (2 ft) where the sheet read 0, so that character counts for an
ally's Support, draws a reach ring, and is offered an Intercept (an unarmed Quick Strike) when a
foe passes.

**Loaded, and Reload** (0.29.0, rulings 290 to 293; Mike: "For a ranged weapon, it must also be
loaded"). A ranged weapon with the Reload trait takes ammunition: every bow, crossbow and sling
in the book. Bolas has no Reload and never needs loading. It holds its Capacity, or one shot.

- **The chip.** On the Equipment tab the weapon's row says **Loaded** or **Empty**, and a weapon
  with Capacity "3 of 5". A weapon starts loaded, and every weapon made before 0.29.0 reads as
  loaded.
- **A Strike in an encounter uses one shot**, when the Strike is certain: as it is declared, or as
  it is rolled when nobody is targeted. A throw uses none. An attack the GM cancels before any die
  gives the shot back with the actions, and the card says so. "In an encounter" is being a
  fighter in a running Combat, whichever Combat anybody is looking at. A declared Strike's shot
  is written by the one client that holds the attack's record (the GM's, when one is connected),
  taken and returned in order, so a second click or a replaced declaration costs one shot.
- **An empty weapon warns and goes on** (ruling 291; Mike's choice). The Strike still happens: you
  get a notice, and one "Not loaded" card tells the table. Whether it stands is the table's call.
- **Reload loads it.** The Reload Maneuver loads the weapon in hand that needs it, and asks which
  when two do. Its cost is that weapon's own Reload: ❶ for a bow or a sling, ❷ for a Light or Hand
  Crossbow, ❸ for a Heavy or a Repeating Crossbow, which is Prepared as any three-action Maneuver
  is (two actions now, the rest reserved, and Finish at your next Opportunity loads it; Abandon
  loads nothing). A Capacity weapon is filled whole. With nothing in hand to reload, it says so
  and does nothing. The Maneuvers tab lists Reload only while something in hand can be loaded,
  and since 0.42.0 only while you carry ammunition for it and can pay for it (below, and the
  Maneuvers tab in section 3).
- **Outside an encounter nothing is counted**, as with actions: a Strike uses no shot, and Reload
  loads for nothing. With "Track the six-action round" off, shots are still counted in an
  encounter and Reload is free.
- **By hand.** A click on the chip corrects the count: an empty weapon is made full, anything else
  gives up one shot. The weapon's own sheet has the number. Neither costs anything. A player's
  correction is said in the Adjusted card ("loaded 4 to 3 of 5").
- **Ammunition is counted** (0.30.0, rulings 298 to 300; Mike: "Count ammunition too"). Arrows,
  Bolts and Bullets are items in the Equipment compendium, ten to a stack, each naming the Weapon
  Group it feeds (Bows, Crossbows, Slings).
  - **A Reload takes one piece for each shot it loads**, from the ammunition the character
    carries for that weapon's Group, wherever it is carried. A Repeating Crossbow at 2 of 5 takes
    three Bolts. The Reload's card says so: "Arrows: 1 used, 9 left."
  - **Which stack.** One that is In hand first, then by name, as the tab lists them. So with
    Arrows and Silver Arrows both carried, take the Silver ones in hand to shoot them.
  - **With none left the weapon is still loaded** (Mike's choice: warn and go on). The card says
    what was missing ("No Arrows left for Shortbow. Loaded anyway; whether it stands is the
    table's call.") and you get a notice.
  - **With none carried the Maneuvers tab stops listing Reload** (0.42.0, rulings 448 and 450;
    Mike: "the check ignores whether you carry ammunition or can pay Reload. can we code this
    in?"). Under Show every Maneuver the row is dimmed and says "Needs: a weapon in hand to
    reload, with ammunition for it". Used from there it still loads the weapon and warns, as
    above: only the list changed. Ammunition counts wherever it is carried, in hand, worn or
    packed, which is where a Reload takes it from. An empty stack is none. A weapon with no
    Weapon Group is asked for none, since nothing is counted for it.
  - **Only a Reload takes ammunition.** A Strike does not (the weapon was loaded), nor the chip's
    correction, nor the shot a cancelled attack returns. A weapon starts loaded, so a new bow's
    first shot costs no arrow. A weapon with no Weapon Group is fed by nothing and counts nothing.
  - **The count, by hand.** An ammunition row on this tab shows its count ("x9") with a minus and
    a plus beside it: one piece each, at no cost. That is how arrows recovered after a fight are
    put back; nothing counts what was shot. A player's change is said in the Adjusted card. The
    weapon's Loaded chip says on hover how much is carried for it.
  - **Making ammunition.** Any gear Item is ammunition once its sheet's "Ammunition for (Weapon
    Group)" field names a group; the field suggests the book's.

### Armor and load

Load Strain is the Load of every piece worn and a shield carried, less 1 for a **Fitted Harness**,
less your Endure relief, to a minimum of 0 (PHB v4.21). Endure relieves it from Trained (1 at
Trained, 2 at Expert, 3 at Master, 4 at Legendary; Untrained relieves nothing). The Fitted Harness
is the book's Fitted trait: "If you wear armor with the Fitted trait in at least three Zones, and
they have all been adjusted to you, reduce total Load Strain by 1." A Fitted piece carries an
**adjusted** tick (on its Item sheet, and a ruler control on the Equipment tab's row), the player's
word that it was fitted to them; three adjusted Fitted pieces worn make the harness, and the
Equipment tab counts them toward it. The matched harness of v4.10 to v4.15 (four pieces of one
material, +1 Torso Protection) went with its tables. Clatter counts mail, lamellar, brigandine,
splint and plate, a Muffled piece never (ruling 142).

**Load Strain never touches Evade**, and it is no blanket penalty on Might or Agility. What it
costs is breath, senses and the margins of movement: it comes off your Rush and Leap distances in
feet; a Stealth or Acrobatics check takes it as a Condition penalty automatically, labelled Load
Strain on the card (PHB v4.21: "Apply your Load Strain as a Condition penalty to Stealth,
Acrobatics, Climb, and Swim checks"); and because the system cannot tell a Climb or a Swim from a
grapple, the roll dialog for an Athletics check offers an unticked **Load Strain (Climb or Swim)**
modifier whenever your Strain is 1 or more, for the player to tick when the check is one of those.
No other check takes it. The Wind check above is the clock: at the end of every round, from the
first, a fighter with Load Strain 1 or more rolls Endure against 10 + Load Strain, a failure
deepening Fatigued by one and a critical failure by two, to Fatigued 3 (PHB v4.21; the Endure
Threshold exemption of v4.12 to v4.15 is gone from the book and the system follows it, ruling
150). The Load Strain field's tooltip gives the Wind Threshold and your Endure Threshold, to the GM
and the player alike. Fatigued, once it has set in, outlasts the fight: every ten minutes of rest
lowers it by 1 (the sheet's button or the button on the Fatigued card, once for each ten minutes;
0.36.0) and a night's rest ends it, never the Combat's end.

**Visored** (PHB v4.21): a Head piece with the trait has a visor, up or down. Lowered, it is −1
Gear to Awareness checks, the Awareness Threshold and Initiative; raised, the piece Protects 1 less.
Raising or lowering it is a single action: the mask control on the Equipment tab's row (or the
Maneuvers Lower the Visor and Raise the Visor, once their rows exist) pays it and says so, and the
Overview notes which way it stands. The helm penalties by name of v4.10 to v4.15 (Closed −2, Open
−1) are gone.

**Attended** (0.6.2; sync report ruling 82; Mike: "Yes to all") is an armor trait on the
Breastplate alone, and it is display only: "It fastens behind the shoulder, beyond your own reach:
alone, putting it on takes twice as long. Taking it off does not." The armor Item derives
`attended` from its traits and `donTimeAlone` (twice the donning time when Attended, else the
same), the Equipment tab's time tag reads "4 min, 8 alone" on the piece and its hint says why, and
the Rules Reference journal's armor traits table defines it. No Load, Protection, Strain or check
reads it. Mike accepted the wording into PHB v4.14 (the trait row, the Breastplate's "Plate,
Noisy, Attended" cell and the donning sentence), so the book, the data and the system agree, and
the Constellation Compendium and the web app print the same row. The Comfort row beside it reads,
since v4.14, "You can sleep in it without increasing your Fatigued value by 1."; the roster's
hand-kept `armorTraits` block carries that sentence, and nothing in the system acts on it (see
section 9).

**Shields.** Raise a Shield ❶ flips the shield's raised flag and pays the action; its Gear bonus to
Guard is derived from the flag, and the tracker lowers it when your next Opportunity begins. A held
shield, raised or not, is a rigid implement: it satisfies Parry's requirement and can form a Bind.

### Flares

Any critical, in either direction, puts a Flare button on the chat card. It asks which Constellation
the roll belonged to, because the die knows it was a critical and only the table knows what it was
related to. A Quick Strike's natural 20 that was denied its Critical Hit was still a critical on the
die, so it offers the button too.

**The list shows what you have Opened** (0.6.3; Mike: "the drop-down list should only show Opened
Constellations. There should be a toggle, though, to instead show non-Opened Constellations to
Flare"; sync report ruling 85). A Constellation is Opened for a character when they hold its
Constellation Item or any Talent in it; one drawn only because it is already Flared is listed too.
The dialog lists those alone, with the Constellation that was rolled preselected, and a checkbox,
**Show Constellations you have not opened**, rebuilds the list with every shipping Constellation
added and each unopened one marked "(not opened)"; when the rolled Constellation is one you have not
opened, the checkbox starts ticked so the preselection is in view. A Constellation you have never
opened can still be Flared, then, and it shows on the sheet at 0 points so the Milestone point has
somewhere to go.

**The sheet's Constellations tab** lists your Opened and Flared Constellations as before, and its
toolbar carries **Show every Constellation**, a toggle that adds every shipping Constellation you
have not opened as a slim, dimmed row in its own category, trailing the opened ones: name, Key
Attribute glyph, Untrained, a "not opened" mark, the Flare control and the roll link, with no Talent
list and no caret (the Lore template is left out, since a Lore you open is always Lore (X)). So an
unopened Constellation can be rolled or Flared from the sheet as well as from a card; the button
reads **Opened only** while the rows are shown. The toggle is a client setting
(`showUnopenedConstellations`, off by default, with no entry in Configure Settings; the button is
the switch), so it holds across sheets and sessions for that user, and every character sheet the
client has open redraws when it changes.

**A Flare is said in chat from every entry point** (0.6.3; Mike: "Flaring a Constellation by
clicking on the Flare button on the charsheet in Foundry doesn't send that to chat, like changing
other things does"; ruling 86). Lighting a Constellation, from a card or from the sheet, posts the
Flare card ("{name} is Flared. A Milestone Talent Point may be spent there, and it stays Flared
until you do."), spoken by the actor and public; putting one out posts a one-line card saying it is
no longer Flared. `toggleFlare` posts the card itself, so a Flare from a card is said once and no
entry point is left silent; putting out a Flare that was never lit writes nothing and says nothing.
The Adjusted card for hand edits has never covered Flares, and the Flare card is the announcement.

**The picker is shared, and the GM can award a Flare with a reason** (0.7.0). The dialog the
critical's card opens lives in `module/apps/flare-picker.mjs` as `pickFlare` (the Opened list, the
"Show Constellations you have not opened" checkbox, the preselection), and `flareFromCard` calls it
and then `toggleFlare` as before, so nothing on the chat path changed. The party sheet's roster
opens the same picker from its GM-only Flare plus, with an optional one-line reason, and
`toggleFlare(slug, state, { reason })` prints the reason on the lit card as its own line ("awarded
by the GM: <reason>"), so a Flare the GM grants for something the dice never saw is said with its
cause. While the character holds a Comet the lit card also carries "You hold a Comet: a Talent
Point for any Constellation, this one included." (rulings 94 and 145; see The party, under Sheets). The put-out
card, and the silence on a Flare that was never lit, are unchanged. Since 0.7.5 the party sheet's
Train opens the same picker with no reason field and lights the pick with
`toggleFlare(slug, true, { trained: true })`, whose card says "Flared by seven days' training." in
place of the award line (a reason and the training line both print when both are given; see The
party, Downtime, under Sheets).

### Initiative

Awareness by default, with no level term and a lowered visor's penalty inside it, or whatever you were
actually doing: the "Roll Initiative by Activity" macro lets a player nominate the Constellation,
and the roll swaps Awareness's two terms for the chosen Constellation's and keeps the rest. Since
0.7.2 the party sheet's Begin the encounter writes the same thing for the whole party at once (see
The party, under Sheets; ruling 105): every member Combatant carries two flags,
`initiativeConstellation`, the Constellation the member's Exploration Activity names (Awareness
when it names none; Stealth for Avoid Notice, Endure for Hustle (PHB v4.24; Athletics through
v4.21), Guile for Look Harmless,
Investigate's own pick), and `initiativeModifiers`, a list of typed modifiers with one +1
Situation entry per Scout among the other members with a token on the scene ("Scout (Hrolda)"; a
member the card names as having no token neither gives nor gets one), and every roll in the system
reads both: the tracker's roll through `SwCombatant._getInitiativeFormula`, which since 0.7.2 asks
the check engine for the very total the dialog would show (the flagged Constellation's terms, the
sheet's Initiative adjustment, the visor, and the modifiers, which since PHB v4.21 add, so two
Scouts are +2, ruling 126); the "Roll Initiative by Activity" macro, which replaces the Constellation with the
one the player nominates and writes it back to the flag, the Scouts' modifiers still applying since
it passes none of its own; `rollInitiativeWithCheck`, whose
Constellation and modifiers default to the flags and whose card names the Constellation in its
subtitle; the character sheet's Roll Initiative, which passed Awareness through 0.7.1 and would
have overridden the flag; and the Skills grid's Initiative cell. A Combatant that has already
rolled is never rewritten by a second Begin. Since 0.7.3 a roll the member already made on the
road may be kept as the Initiative roll instead of rolled again (see The party, Keeping a road
roll as Initiative; ruling 109): the kept Initiative is the roll's total plus the Initiative-only
terms a check does not carry, which the check engine computes as the difference between its
Initiative assembly for that Constellation (`SwCheck.previewTotal` with `kind: "initiative"`,
static and pure, so nothing is rolled and nothing is written to work it out) added to the natural
die the check threw, with the Combatant's modifiers and the typed extras the check itself carried
(the dialog's situational entry, kept on the record) resolved in one pass, so a +2 Situation for
cover and a Scout's +1 Situation add as every check's modifiers do since v4.21. Since 0.7.4 an
Initiative rolled with a Constellation carries every modifier that Constellation's check does
(ruling 111; Mike: "ALL active modifiers for any roll should be applied even if that roll is used
for initiative"): the check adjustment, and Load Strain on a Stealth roll, which through 0.7.3 an
Initiative never took. So against the check's own total the only difference is Initiative's own
terms: the visor's penalty where the check did not already carry it (an Awareness check does, so a
Search's Awareness never carries the visor twice), the sheet's Initiative adjustment, and the
Scouts' +1 each. A Stealth 17 rolled with the visor down at −1 with a Scout present is kept as
17 + 0, whatever their Load Strain; the card names the terms whenever the difference is not zero
("..., +1 for Initiative's own terms (the visor, the Scouts' bonus, the sheet's Initiative
adjustment): 18.").
The value is written with
`combat.setInitiative` onto every unrolled Combatant of the member, so the tracker, the party row
and the grid's cell read it as any rolled Initiative, and the Combatant has rolled as far as a
second Begin is concerned. Adversaries do not roll; they carry an Initiative Threshold and the GM
writes the order down.

**Since 0.41.0 the Activity's Constellation is an offer, chosen at the roll** (rulings 429 to 440;
Mike, of Hustle: "I want make sure when someone is using that exploration activity, it gives them
an option to roll initiative with Endure"). Through 0.40.1 Begin the encounter fixed the
Constellation: a member who was Hustling always rolled Endure. Now it writes what the Activity
offers on the Combatant (`initiativeOptions`) and leaves `initiativeConstellation` empty until one
is picked or rolled.

- **Roll Initiative from the character sheet or the party's grid** opens a short window first:
  one button for each Constellation, the member's usual one (Awareness) and the Activity's, each
  with the total its roll opens on, the higher first, and the Activity's first on a tie
  ("Endure +1", "Awareness +1"). The pick opens the usual roll window, and the card names what
  was rolled. Closing the first window rolls nothing. Shift-click asks nothing and rolls the
  higher.
- **The tracker's die and Roll All** open no window, so they take the higher total, the
  Activity's on a tie (ruling 435), and write which it was on the Combatant before the die is
  thrown.
- **The member is asked on every roll from the sheet or the grid**, a second roll too: what is
  written on the Combatant is only what was last rolled.
- **Every Activity's Initiative Constellation is an offer** (ruling 434), the ones built before
  the words existed included: Avoid Notice offers Stealth where it always rolled it, and Look
  Harmless offers Guile.
- **A Constellation that is the member's usual one offers nothing**, and so does one nobody can
  roll (a Lore deleted since it was picked).
- **A kept road roll writes the Constellation it used**, so the Combatant names that one and not
  the higher total.
- **A Combat started by hand offers nothing**, as before: the offer is made by Begin the
  encounter.
- **A cleared Initiative reopens the choice.** The tracker's Clear Initiative and Reset
  Initiative take the recorded Constellation off a member whose Activity offers one, so the
  next roll asks again and the tracker's die takes the higher as the totals stand then.
- **What the Activities give** (a Scout's +1) is counted in both totals of the window, with one
  member's Activity counted once and two members' adding.
- **A lowered visor counts on both totals**: -1 Gear on an Initiative rolled with any
  Constellation. Through 0.40.1 an Initiative rolled with Endure, Evade or Guard took none, an
  older fault that the review of 0.41.0 found: with the two totals now compared, it would have
  tipped the choice.
- **The party grid's Initiative number**, while the choice is open, is the higher of the two as
  the roll will count them, a result pending on the member (an ally's Aid) included.

### The grid, and Total Reach

One foot per square with **exact diagonals**, both set by the system manifest, so a diagonal step
costs about 1.4 feet rather than the same as a straight one. Token footprints follow creature Size,
so a Medium creature is 3x3 and a Large one is 5x5. **Speed is feet per Move**: a Human's is 6, so a
Step is 3 feet and a Rush is 18 feet less Load Strain. The sheet prints Speed, Step, Rush and Leap.
Every distance the system charges is measured with Foundry's own grid, so the number on a Move card
is the number the ruler shows.

**Measure is edge to edge.** Reach is measured from the edge of your space to the edge of your
target's, so adjacent is a gap of zero feet and one intervening square is one foot. That makes reach
a question about squares rather than a radius, and the drawing follows: whole cells are lit and
every outline runs along a grid line. Diagonals are exact, so the shape comes out as a stepped
octagon rather than a stepped square. It shows on the token you control or hover over.

**And body to body (0.42.0; Mike, 2026-12-03; rulings 441 to 447).** Through 0.41.0 the measure
was flat: elevation was read nowhere, so a foe 30 feet overhead was adjacent when its token sat
beside yours. Now a space has a height, **twice its width**: a Tiny creature stands 2 feet, a
Small one 4, a Medium one 6, a Large one 10, a Huge one 20 and a Gargantuan one 30. Where two
creatures stand at different elevations the vertical part of the gap runs **between the
bodies**, from the top of the lower one to the feet of the higher one, and joins the flat part
as one straight line. Bodies whose heights touch or overlap have no vertical gap. Two Medium
creatures:

| Where the foe is | The gap |
|---|---|
| Beside you, on a 3 ft crate | 0 ft: the bodies overlap in height |
| Beside you, on a 10 ft wall | 4 ft: your head to its feet |
| Beside you, in a 10 ft pit | 4 ft: its head to your feet |
| 10 ft away, flying 20 ft up | 17 ft: 10 across and 14 up, as one diagonal |
| Flying directly over you, 8 ft up | 2 ft |

Two creatures on one elevation measure exactly as they always did.

- **Everything that asks how far follows**: whether a Strike is in reach and its out-of-reach
  and out-of-range notes, the thrown reading, the Unwieldy penalty, Support, the Intercept
  offer (a descent into a reach is an entry; a pass 20 feet overhead is not), the targeting
  arrow's number and its gold, the Maneuvers tab's `foe in reach`, `adjacent` and
  `within <feet>`, a rule's `FOR: allies 15`, an aura's effect and the `ALLIES(...)` and
  `ENEMIES(...)` counts, Move Together's range warning, and a Close in a Bind (a Step up toward
  a partner overhead ends nearer).
- **The height is the Size's, read each time a gap is measured.** Nothing is written to a
  token, so there was nothing to migrate, and a creature whose Size changes is measured at its
  new height at once. The Overview prints it beside the space ("3 × 3 ft, 6 ft tall") and an
  adversary's Size says it on hover.
- **A token's own Z size stands in its place.** Foundry's token window has a Z box beside the
  token's X and Y size. Left at Foundry's default of 1 the Size decides; changed to anything
  else, that many grid spaces is the height (a long, low serpent: Z 2). A token with no
  creature behind it is as tall as its Z size. The Z size is read as it was set: Foundry
  animates a change of it through every value on the way, and none of those is a height.
- **The drawing stays on the ground.** The reach bands and the aura rings are flat, so a
  creature above a band can be inside the drawing and outside the reach. The sight line is flat
  too (Foundry's walls have no height: a flier above a wall is not seen over it), and so are
  Give Ground's push and the Bind's chain as it is drawn.
- **Foundry's own regions and templates still see a token as its Z size**, one foot unless you
  set it. That shows only for a region you give an elevation range.
- **Scene levels are not read**: two creatures are measured by their elevations, whichever
  level each is on.
- **A token still gliding is measured where it is on screen.** While Foundry animates a
  move, a distance to that token is to where it is on its way, as it always was. A browser
  tab left in the background gets no animation frames, so there a token stays on its way
  until the tab is looked at again.
- **Not built**: falling, flying and climbing with their speeds and costs, a Prone or Supine
  creature lying lower than it stands (it keeps its height), high ground as a bonus, cover by
  elevation, and a spell's area in three dimensions.

Three bands, from the inside out:

| Band | Colour | What it is |
|---|---|---|
| Unwieldy | red | The inner dead zone of a long weapon. Unwieldy N is a −2 Situation penalty against a target within N feet, so it is drawn as a warning rather than as reach. Absent unless the weapon in hand has the trait |
| Natural Reach | faint blue | What your body reaches: your Size's (Medium 2 ft), unless your Ancestry's Root sets it with `[REACH N]`; a Talent's `[REACH +1]` adjusts it (0.30.0, ruling 301; section 7) |
| Total Reach | gold | Natural Reach plus the longest melee weapon in hand. The one that matters |

A cell is filled in the innermost band it belongs to, so the colours do not stack into mud, but
every band outlines its own edge whether or not anything was filled inside it. A longspear is
Unwieldy 7 against a Natural Reach of 2, so without that the faint ring would vanish at exactly
the moment the map is busiest.

A Medium character with a battleaxe shows 4 feet; the same character with a longspear shows 16,
with the red band at 7. Stow the weapon and it falls back to Natural Reach. A ranged weapon
contributes nothing, since its reach is not a melee one. Client setting `showReach`.

**"Within N feet" is read as a gap of N or less**, the same way reach itself is read: a target at
exactly your reach is in reach, so a target at exactly N feet is within N. The handbook does not
define the word, so this is a ruling, recorded in the changelog. It has a visible consequence on a
one-foot grid with exact diagonals: for a small N the band comes out square rather than round. A
Spear is Unwieldy 3, and the corner cell two squares across and two up sits at 2.83 feet, which is
within 3; only the cells at three across and one up (3.16 feet) fall outside. Larger values cut
their corners the way you would expect: a Halberd's 4 and a Longspear's 7 both read as stepped
octagons. The shape is the arithmetic, not a drawing choice.

The same arithmetic decides the Unwieldy penalty, the Support count, and whether a Move entered a
foe's Total Reach, so the modifier line and the Intercept card never disagree about a distance,
and on one elevation the reach band agrees with both. Since 0.42.0 the arithmetic is
three-dimensional and the band is not: a foe overhead can stand over the band and out of reach.

### Targeting, made visible

Foundry's own targeting indicator is four small corner brackets that only the targeting player can
see, and a pip for everyone else. At a table where the players roll everything, "who is that thing
going for" comes up every round, and a pip does not answer it.

- **Arrows on the map.** From the token doing the targeting to whatever it targets, in the targeting
  player's colour. The GM sees every arrow; a player sees only the arrows their own user set
  (0.5.3; Mike: "players should not be able to see any targeting arrows other than their own"), so
  who the adversaries are going for stays the GM's to reveal. They start at the edge of one space
  and end at the edge of the other with an arrowhead, over a dark underlay so they read on a light
  map as well as a dark one. At short range, where the distance pill would cover the shaft it
  describes, the pill steps off the line to the upper side and the arrow stays in view (0.5.3;
  Mike: "short distances have non-ideal targeting and bind arrows"); the Bind chain's label keeps
  the lower side, so the two never trade places. **Each carries the distance**, measured the way the handbook measures
  everything: edge to edge, in whole squares, diagonals exact, so adjacent reads 0 ft and a square
  two across and one up reads 2.2 ft; and body to body since 0.42.0, so a foe beside you on a
  10 ft wall reads 4 ft. The number is gold when the target is within the source's
  Total Reach and plain when it is not. Client setting `showTargetArrows`.
- **In the Combat Tracker.** A line under each combatant names its targets, and the rows of whoever
  the active combatant has in its sights are tinted red down the left edge.
- **Remembered on the token.** Foundry targets belong to a *user* and vanish on reload. Here, as a
  user acquires targets, they are written onto the token they are acting through, as
  `flags.starwrought.targets`. That is the token they have selected; failing that, a player's own
  character on the scene (or the one token they own there, if there is exactly one), and for a GM
  with nothing selected, the combatant whose Opportunity it is, provided no player owns it. So
  targets belong to the creature, the way they do at a physical table, survive a refresh, and are
  readable by every client.
- **What clears them.** Clearing your Foundry targets clears the record on any token you have
  selected, or that you wrote yourself. A player who retargets with no token to carry it drops
  their old record. A GM's records are not swept that way, because a GM with nothing selected is
  usually inspecting a Threshold, and the monsters they set up one by one must keep theirs. Ending
  the combat clears every remembered target on the scene. Nothing else does: a target set mid-fight
  stays until one of those happens, which is what you want of a monster that has picked its prey.
- **What reads them.** The arrows and the tracker. A Strike uses your live Foundry target first,
  and falls back to the one remembered target on your token when you have none, so a reload costs
  you neither the arrow nor the Threshold.
- A hidden token's arrows and tracker line are the GM's alone.

While a token is being dragged, its arrows and their distances follow the drag rather than the
token left behind, whichever end of the arrow is moving, on the screen of the user doing the
dragging. The number is the one the move would produce, so a player can stop exactly where a
target comes into reach, or exactly where they leave it, before the move is paid for. Everyone
else's arrows stay on the token's last committed square and catch up when the drop lands, because
the drag clone exists only on the dragging client; they see Foundry's own drag ruler meanwhile.

### The defender answers

"The defender chooses one of the two Defenses that answer it, and decides whether to spend an
action on a Reaction." Since 0.12.0 that sentence is the whole design (Mike, 2026-11-05: "no
applying a default, ever"; rulings 159 and 160). The two Defenses are the ones the Threat permits
(Evade or Guard for a Blow; a spell's pair by its Threat); the Reactions are Talents since PHB
v4.21 (Sidestep, Slip the Line, Parry, Deflecting Palms ❶↺; the Postures Give Ground, Set Your
Feet, Drop Flat, Kneel Behind the Shield ⓿↺), cost their ❶ from the six when an attack lands on
you, are only yours when you own the Talent or the Training root that grants one, and are chosen
blow by blow in the Combat Prompt. Nothing stands ready to be read instead: the **standing stance**
of 0.4.2 to 0.11.0 (the header's two chips, the Token HUD's button, the stance card whispered to
the GM, the `attackFlow` setting's roll-at-once path) is gone, and the 0.12.0 migration deletes
the field. Awareness and Endure answer a Blast, a Blight or a Beguilement by name.

- **On the Token HUD**, in an encounter, the **action counter** (0.10.1): the actions free to
  spend now over the round's count ("4/6") with the sheet's three-state pips beneath, gold free,
  violet reserved, hollow spent, the legend in its tooltip, re-drawn as the actor spends while the
  HUD is open. A readout, not a button, and the same computation as the sheet's and the tracker's
  pips.
- **On the Token HUD, Rush, Leap and Squeeze** (0.43.0; ruling 455): three buttons on a fighter's
  token while its Opportunity is running, each selecting that Maneuver for the next drag as a
  click on its row does, and lit while selected. This is how an adversary selects, and the
  buttons work whatever the Maneuvers tab lists. An unlinked token selects for itself, on its
  own actor, so two tokens of one adversary never share a selection.
- **In the attack dialog, the answer is hidden.** The attacker sees only that the defender's
  committed Defense meets the roll and a note that it is revealed on the card: no dropdown,
  because the choice is not theirs, and no Defense or Threshold, because knowing which would be
  playing the character sheet rather than the character. The card then names the Defense, the
  Reaction behind it and the Threshold, and says why if the defender was answered with something
  other than the Defense they named (a Condition took it away after it was committed; 0.38.0
  prints the note, which was stored and shown nowhere before). Nothing forces a Defense from code any
  more: `rollAttack`'s `defense` option went with the stance, since a Defense the attacker picks is
  exactly what the rule forbids.
- **A Reaction is spent when it is used.** The ❶ comes off the defender's six as the attack
  resolves.
- **A Defense the defender cannot use is disabled** (0.38.0; ruling 387, Mike: "Disable it"). A
  Grabbed defender's Evade radio in the prompt is greyed out and cannot be picked, with the
  reason on hover, for a player, for the GM's row for an adversary and for the GM's row for an
  absent player; the coordinator refuses such a commitment by name whatever the window sent.
  No Reaction and no Posture is offered on it. When no Defense the attack allows can be used,
  every one stays pickable, marked, and answers basic and alone (ruling 390). The window
  follows the Condition: Escape frees the defender and Evade is back at once; Grabbed arrives
  and a draft on Evade is cleared with its answer and its Zone.
- **A Restrained defender answers with a basic Defense only** (0.45.0; ruling 491, Mike: "No, a
  basic Defense only"). A Condition whose row carries a `MUST` takes the creature's Reactions
  and Postures away, as a Head Wound does: the window leaves them out and says why
  ("Restrained: a basic Defense only."), a Defense rolled from the sheet offers none, and the
  creature is offered no Intercept and no Riposte.
- **An answer is judged when the answers are revealed, and stands from then on** (ruling 391).
  A Defense that became unusable after it was committed (another defender was still choosing)
  is answered at the reveal with the other one, basic, and the attack card says "Evade cannot
  be used while Grabbed; answered with Guard, with no Reaction or Posture." After the reveal a
  new Condition, or a Head Wound, takes nothing away from the answer, and a reroll meets the
  Defense and the answer the first die met. Guard's own exceptions are not things the sheet
  can see, so they stay with the table.

Postures, the ⓿↺ answers (PHB v4.21, the Posture trait), are offered by the prompt from the
Reactions table: the Posture each Defense's Training root grants in its own text, **Give Ground
⓿↺** with Evade Training and **Set Your Feet ⓿↺** with Guard Training (0.5.3; Mike: "Where can I
choose my Posture, like Give Ground or Set Your Feet?"; they ride on the root Talent, since they
are no Talent of their own), **Drop Flat ⓿↺** and **Kneel Behind the Shield ⓿↺** when owned, and
any other ⓿↺ Reaction Talent you own in the Defense's Constellation by the general rule. A Zone is
asked only of a Posture that Exposes one of your choice: Kneel names your Arms, Drop Flat none and
drops you Prone at the reveal. The Exposed toggle on the sheet marks a Posture's Zone so Recenter
leaves it alone and the round's end clears it.

### The attack flow

**Declare → commit → reveal → roll → resolve.** An attack at one or more targeted tokens, from
the weapon row's ❶ ❷ ❸, from an adversary's attack row, from a spell's Cast ❷ ❸ ❹ (0.12.0,
ruling 163) or as a Reaction Strike (Intercept, the Riposte; 0.12.0, ruling 161), does not roll
at once. It declares: the Maneuver (what the attack is, read by the coordinator from the
attacker's own Items in `attack-source.mjs`: a weapon and its Strike kind, an attack row, or a
spell Talent with its Cast, its Threat and the two Defenses that answer it) and the targets lock,
and one **attack card** appears in chat. A Committed Strike, and a Focused or Committed Cast, in
an encounter still Prepare first and declare when Finished. With no target there is no defender,
and the Strike or Cast rolls at once against a Threshold typed in the dialog. **The declaration
is the Maneuver** (0.5.3;
Mike: "I used a deliberate strike, but I don't think it reduced my actions by 2"): a character's
Strike pays its actions when it declares, as an adversary's always did, and the roll step pays
nothing; a Blow the GM cancels before any die was thrown returns them, with a card. **One Blow at
a time** (Mike: "my partner clicked attack twice, and it popped up two defense boxes"): a second
declaration by the same attacker replaces a Blow nobody has answered yet, so a double click is one
attack and one prompt, and is refused once a defender has committed or a die is in flight, with a
notice naming the Blow in play. A Reaction Strike is never counted here, in either direction: it
answers a Blow already in play and neither replaces the attacker's own live Blow nor is replaced
by it.

**Commit.** Every defender's controller gets the **Combat Prompt**: a small window, bottom-right,
that never blocks Foundry. For a defender it offers the two Defenses the Threat permits (Evade or
Guard for a Blow; a spell's pair, with a line naming the Threat), **nothing pre-selected and
Commit disabled until one is picked** (0.12.0, ruling 159), then the answers legal for that
Defense right now (nothing; the ❶↺ Reaction Talents owned on that Defense, Sidestep and Slip the
Line on Evade, Parry with a rigid implement and Deflecting Palms on Guard, the melee-only ones left
out against an arrow or a spell with a line saying so; the ⓿↺ Postures, with the Zone one will
Expose where it is your choice; against a Reaction Strike the basic Defense alone, since a Reaction
never triggers a Reaction), a preview of the resulting Threshold for a character, and Commit.
Changing the Defense re-lists the answers, and an answer the new Defense does not allow falls back
to nothing. The choice is sent as choices, never as a number, and the coordinator revalidates it
against the rules (a Defense outside the Threat's pair, an answer under a Reaction Strike and a
melee Reaction against an arrow are each refused by name). An adversary's answer is the GM's to
declare: the GM gets one prompt row per adversary target. **An absent player** is answered for the
same way: the GM's prompt lists every uncommitted player character whose player has not answered,
last, under an "Absent players" heading, each with the same controls and the Threshold shown, and
a later commit from the player is refused as stale. Until every defender has committed, the card
shows only "Committed" or "Waiting" per target; no one, the attacker included, sees a choice. The
commitments live only with the coordinator.

**Reveal.** When the last defender commits, every choice reveals at once on the card, a Posture's
Zone is Exposed, and the roll step begins.

**Roll.** The player rolls. A player-controlled attacker (a character, or anyone a player owns)
rolls Attack **once for each defender** (0.26.0; ruling 252; PHB v4.25, Area Attacks: "the PC
rolls once per target", and Mike's ruling that any attack at several targets, a spell, a sweep or
a bomb, is read the same way): one Roll row per defender in the Combat window and one Roll Attack
button on each row of the card, each opening the usual roll dialog with the Strike locked and the
defender named in its title, each die read against that defender's Threshold alone. Through
0.25.0 one die was read against every defender. The dice of one roller are thrown **one at a
time**: a second dialog opens only once the first die has been handed in, so a bonus that applies
once (a once-a-round line, a result an ally gave, an armed claim) is used by the first die and is
gone for the next (ruling 254); a second click on a die already being thrown joins it. A
Shift-click rolls with no dialog, as on the sheet. The Strike or Cast is still paid once, when it
is declared. A player-controlled defender of an adversary's Blow rolls Defense against the
adversary's Attack Threshold, which the player never sees. Player against player is not an opposed
roll: the attacking player rolls, the defending player's committed Threshold answers. Adversary
against adversary is the GM rolling the attacker flat against each defender's Threshold, one die
each. With no player present for the attacker, the GM rolls from the card's rows. The prompt
carries the Roll buttons; the card carries them too, for recovery.

**What three dice change.** Support and Unwieldy are read for each die's own defender (through
0.25.0 the first target's stood for all). Three targets are three chances of a Critical Hit, and
three Flare offers, from one Maneuver. A weapon Controlled in a Bind and swept at the Bind partner
and another takes its −2 by the order the dice are thrown, since striking the partner ends the
Bind: the table's to order. Outside an encounter a once-a-round bonus has no round to count, so
every die gets it, as two separate rolls always have. A card left mid-attack by 0.25.0 still
resolves with its one die.

**Resolve.** Each pairing gets the same resolution card an attack produces today: the Defense and
answer, the outcome, Position offers (Expose, Bind, give ground, Step, the Riposte; none for a
spell), the damage buttons for the attacker (a weapon's dice, or the spell's), and the Reaction's
❶ charged or offered. A spell's card carries its three Cast texts as the outcome rows, the one
rolled lit, and a reroll of it keeps it a spell card. The attack card records
every outcome and completes. Follow-up choices stay on the resolution cards; the prompt framework
can carry such choices later. One resolution card serves every viewer, so it prints a character's
Threshold only when `attackShowPcThresholds` is on; the attack card is where that player and the
GM read it.

**Who may do what.** The coordinator is the GM's client when a GM is connected, otherwise the
attacker's. Every request (declare, commit, roll, GM controls) goes to it over the system's socket
with the workflow's revision. A request made against a revision older than the start of the
current phase, or than a reset, is refused and the prompt says the attack has moved on; a sibling
defender's commit or roll in the meantime does not make yours stale, since your choice still
applies. Only an actor's owner may commit for it or roll for it, and the prompt and the card each
show a viewer only their own buttons (the GM sees them all); only the GM (or, with no GM
connected, the coordinating attacker) may Cancel, Reset defenses (everyone chooses again, nothing
is revealed) or Resend prompts. Reset is offered only while the
defenders are choosing: once a die has been paid for (a Strike's actions, a Reaction's ❶ charged
before a Defense roll) only Cancel remains, and a reset closes again any Zone a revealed Posture
had Exposed. Cancel gives the Strike's actions back when no die has been thrown, and says so in a
card (0.5.3; this paragraph said the opposite through 0.22.0). A closed prompt loses nothing: the
card's button reopens it, and a reload rebuilds live attacks from the cards, the coordinator's
private commitments from its own browser.

**An unfinished attack ends with its encounter or its card** (0.23.0, rulings 237 and 238; Mike:
"the Exchange window sometimes shows old attacks/defenses in it ... it is always there. like if i
load my world now, they will still be there"). Through 0.22.0 a reload brought back every attack
whose card was not finished, however old and whatever Combat it had belonged to, and nothing ended
one when its Combat or its card was deleted, so the Combat Prompt (the window titled Combat) filled with attacks nobody could
finish. Now an attack records the Combat it was declared in, and:

- **At load** an unfinished attack is resumed only when it was declared in a Combat that still
  exists. Any other is closed: its card reads Cancelled, with the reason in its log, and no window
  lists it. Nothing is refunded, since the round it was paid in is gone. The one exception keeps a
  live attack alive: an attack made outside an encounter is kept while the client coordinating it
  is still connected, so a player who reloads in the middle of it does not drop it, and neither
  does a GM who logs in while a player's client holds a Blow waiting for one. Such an attack does
  not survive a reload of the client coordinating it. The first load on 0.23.0 closes the cards
  earlier versions left behind, which name no Combat.
- **Deleting a Combat** cancels its unfinished attacks, with no refund.
- **Deleting an attack's card** (the one card, or Clear Chat Log) takes the attack out of every
  window, and the card is not written back.
- **Attacks in progress.** Under the GM's tasks the Combat Prompt lists every unfinished attack in
  one line each (who, at whom, where it stands) with **Cancel**, which is the card's Cancel: the
  Strike's actions come back when no die was thrown. It is the way out of an attack stuck where the
  GM has no task of their own (a player who never rolled, a defender whose token is gone). The list
  never opens the window; it keeps an open one open while an attack is unfinished. With no GM
  connected the coordinating attacker sees it instead.
- **After Reset defenses** a defender's prompt opens with nothing selected. Through 0.22.0 the
  Defense picked before the reset came back already ticked, against the rule that nothing is ever
  chosen for a defender.

Requests and replies travel the
system's socket addressed to one user, so the server delivers them to that client alone, and the
coordinator reads who is asking from the server's own stamp on the message, never from the
payload; a state broadcast is only a wake-up, and every client takes the state itself from the
card's flags, which only their author or a GM can write. The same socket carries, since 0.5.3, a
player's damage Apply on a creature they cannot write, a die read again against a hidden Threshold
and an Expose on a body the chooser cannot write (`damage:*`, `reroll:*` and `expose:*`, handled
in `chat.mjs` by `onChatSocket`; see Chat) and, since 0.7.1, a party Take or Give (`party:*`,
`onPartySocket` in `party-socket.mjs`; see The party, under Sheets), each addressed to the active
GM's client, which reads the asker from the server's stamp and answers the asker alone; the router
in `starwrought.mjs` sorts the three by the prefix of the message type; since 0.12.0 the attack
flow's own wire is `attack-socket.mjs` (delivery to one user, the reply's correlation, the timeout),
and the coordinator keeps the election, the revisions and the ownership checks. With no GM
connected the attacker's client coordinates and holds the GM controls, and **an adversary target
waits for a GM** (0.12.0, ruling 162): nobody connected can choose for it and nothing chooses in
its place, so the Blow stays at "Waiting for defenses" with the card naming who waits, and the
prompt reaches the GM the moment one connects. At such a table the attacker's own client is the
one holding the defenders' commitments until the reveal, which asks the players to trust one
another; the GM is the arbiter the design assumes. A card the GM authored cannot be written by a
player, so such an attack waits, refusing requests, until a GM returns and adopts it; an adoption
before the reveal resets the defense phase, because the private commitments went with the lost
coordinator.

**What players see.** Inside the flow an adversary's Thresholds are never printed for players, on
the card or in its data; the card shows the outcome. A character's Threshold is shown to that
player and the GM, and to the attacker only when the world setting `attackShowPcThresholds` is on.
The card prints "vs 14" only beside a defender the attacker rolls against; where the defender
rolls, the number their die meets is the adversary's Attack Threshold, withheld, and the Defense
dialog says so in place of its Threshold box. Nothing with a defender rolls outside the flow since
0.12.0: a Reaction Strike and a Cast declare like a Strike, so an adversary's Threshold is hidden
from players on those too, where 0.11.0 printed it. An adversary's attack row always declares,
since adversaries do not roll; an adversary casts no spell through the system (its magic is the
GM's narration).

### The drag ruler, coloured by Moves

A Move carries you up to your Speed for one action, so dragging a token across the map is not one
decision but up to six. Foundry measures the path and highlights the squares it crosses; the system
colours those squares by which action pays for them, so you can see where an action runs out and
stop on that square instead of finding out after the token has landed.

| Colour | Meaning |
|---|---|
| Pale mint | Within a Step: half your Speed, one action, and nothing provoked |
| Gold, then green, blue, purple, teal, magenta | Your first Move, then your second, up to your sixth |
| Orange | The whole line of a selected Rush ❷ |
| Teal | The whole line of a selected Leap |
| Pale mint | The whole line of a selected Squeeze, which carries as far as a Step |
| Red | Past what you have left to spend, or a drop that would be refused: more than one Move, a selected Maneuver past its own limits, a mover whose Condition forbids the drag |

The ruler line matches the squares, and the waypoint label prints the cost in actions beside the
cost in feet: `3 ft ❶ Step`, `12 ft ❶×2 · past one Move`, `18 ft ❷ Rush`, `3 ft ❶ Leap: Quick
Jump`, and for a mover whose Condition forbids the drag "Grabbed: cannot Move" (0.45.0). A selected Maneuver's broken limit is on the
label before the drop ("· past 3 ft"), and a Leap's label prints its plain distance. The ruler
reads the selection through the helper the charge reads (`selectionOf` in
`module/documents/movement.mjs`), so the label says what the drop will do (0.43.0; through 0.42.0
the label printed a Rush as ❸, its cost before v4.21, and offered one for any long straight
drag). **A path already dropped is painted as what it was charged as**: the ruler stays up
while the token glides and draws the trail afterwards, by which time the selection is used, so a
Rush's line stays orange and "❷ Rush" and is never red. The trail of an earlier Opportunity's Moves (core's
movement history, drawn behind a new drag) is cleared as a combatant's Opportunity begins, by the
client responsible for it (0.5.3; Mike: "My past Move trails should disappear when it is my
opportunity to go again"), which covers the two cases core leaves: a table with no GM connected,
and a lone combatant whose next Opportunity writes no Combat update.

The count runs **from where the drag began, against the actions you have left at your own
Opportunity**, not from the start of the round against a full six. Movement already made has already
been charged, so counting it twice would be wrong: walk 6 feet, then start a fresh drag, and the
next 6 are gold again. Outside an encounter, at someone else's Opportunity, or with action tracking
off, the full six (or the creature's own count) is assumed and the bands simply show what a round of
movement looks like.

One thing is prevented (0.5.3): at your own Opportunity, a drag that would take a second Move or a
second Crawl is refused when the token is dropped, since an Opportunity holds one Maneuver; those
squares are red on the way and the label reads "❶×2 · past one Move", so the refusal is never a
surprise. Everything else stays a warning: the red squares past your remaining actions, the drop
still lands, and the overspend is announced in chat. Client setting `showMoveBands`; a client
that still carries the old `showStrideBands` value has it read once, at registration, to seed the
new setting's default. A Crawl is labelled as such; its squares are the Move colours by count.

**A Maneuver's own Move** (0.24.0; rulings 240 to 242; section 7). While Move Together's
permission is live for a token, the ruler prices its drag as the charge will: a Move however
short (a Step within half Speed only with Coordinated Footwork), never a Rush; for the one who
used the Maneuver the first Move is already paid, so it is not painted red when no action is left
and the label ends "· paid"; for the ally the one-Move cap is shown though it is not the ally's
Opportunity. The ruler and the charge read one helper (`maneuverMoveOf` in
`module/documents/movement.mjs`), so they cannot disagree; the ruler's side of it was proven
through that helper and not seen on screen.

The ruler extends whatever ruler class is configured rather than a fixed one, so it composes with a
module that has already replaced it instead of quietly discarding that module's work.

### Terrain on the map

**Difficult terrain is a region** (0.15.0; ruling 178; Mike: "Let's build Difficult terrain INTO the
maps! using a region or some sort of method! so this can be automated. and players can toggle
layers to see what is difficult etc."). The GM draws a Region with Foundry's own tools (any shape
the Regions tool draws: a rectangle, an ellipse, a polygon, several at once; not only squares) and
adds the system's **Difficult terrain** behavior to it, naming what the ground is made of and what
a foot of it costs (2 by default, the book's difficult terrain; picking a kind brings its roster
row's cost, 0.18.1, and a number the GM types stands). **The kinds are yours** (0.18.0;
ruling 197): the hand-kept `terrainKinds` block of `assets/roster.json`, a name, a one-line
description, a default cost and an overlay colour per row (Mud, Shallow Water, Decking, Loose
Stone, Rubble, Undergrowth, Snow, Ice, Sand and Other today), is what the behavior's Kind dropdown,
a Talent's `[EFFECT IGNORE: terrain, <kind>]`, the ruler's label and the overlay read; a row added
to the block is in the game after the content loop and a Sync, with no code change, and a cell
naming a kind the block lacks fails the build. Foundry then charges the cost along every
token's path, splits the ruler at the region's edge and slows the token's animation inside it; the
drag ruler's label names the kinds crossed ("12 ft ❶×2 · difficult: mud"), a Step cannot enter it
and a Move pays for the cost, as the movement tracker has always read terrain. **Overlapping
regions combine as the book's Multipliers and Divisors do** (0.26.0; rulings 255 and 256; PHB
v4.25, Chapter 8): each region is one effect, 1 plus every region's increase, so two regions at
×2 cost ×3 (×4 through 0.25.0, when they multiplied), whatever their kinds. **A Talent that ignores a kind** (`[EFFECT IGNORE: terrain, mud, ...]`; Riverfoot) makes the region
answer nothing for that token: not split, not charged, not slowed, not labelled, and a Step into
it is a Step. **Every player has an overlay**: the token controls' toggle (and the client setting
"Show difficult terrain on the map") fills every Difficult terrain region on the scene in its
kind's colour with the kind and the cost named, on this client only. A region the GM hides carries
no terrain for anyone in Foundry, so a terrain region is never hidden to keep it secret; the
overlay is the players' to switch off.

### Target what is inside a template

**A template you draw targets what stands inside it** (0.26.0; ruling 263; Mike: "is there
functionality to place/move Area templates around, to automatically include targets?"). Foundry
v14 folded measured templates into Regions: in the Regions controls anyone may draw a circle, a
cone, a line, a ring, an emanation or a rectangle in template mode (a player's controls open in
that mode), then move it and turn it. The system adds the one step core leaves out. When you draw
a template, or move, turn or reshape one of yours, **your targets become the tokens inside it**,
so your next Strike or Cast declares at every one of them and rolls once for each. The Regions
controls' **Target what is inside** button does the same by hand, for the selected Region (any
Region: the GM may aim with a hand-drawn one) or, with none selected, your newest template; a
macro may call `game.starwrought.targetInside(region)`. "Inside" is Foundry's own test for a token
in a Region. A token with no actor behind it and a party's token are left out. **A player never
targets what they cannot see**: a token the GM has hidden, or one their vision does not reach, so
a template drawn over a closed room names nobody in it. For the GM the automatic step leaves a
hidden token out (the next attack would put its name on a public card), and the button and the
macro, pressed on purpose, take it. Your own token is not left out, since a blast centred on you
catches you, and one press of T lets a target go. A Region that carries a behavior (Difficult terrain, a teleport) is never
treated as a template. The client setting "Target what is inside a template you draw or move"
turns the automatic step off. **This is aiming, not an area Attack's rules**: a spell's own shape
and size are still its Talent's words, no Cast places a template or removes one, and deleting the
template afterwards is yours (section 9).

### Reach while dragging

**The reach bands follow a token while it is being dragged**, before the move is committed, so you can
see what you would threaten from a square and stop on it rather than spend a second action fixing
the position afterwards. They snap back if the drag is cancelled.

That is affordable because the shape does not depend on where the token is: it is built once in the
token's own cell coordinates and cached, and a drag only moves the container. A drag frame at the
longest reach in the book (a longspear, 1516 drawing commands) costs 0.037 ms, against 4.16 ms to
rebuild the shape, so following the drag is about a fifth of one percent of a 60fps frame budget.
The shape is rebuilt only when something that determines it actually changes: the reach numbers,
the token's footprint, or the scene grid.

### Auras: every range on the map

**Every range a creature carries is one kind of thing** (Mike, 2026-10-01; sync report ruling 66):
Natural Reach, Total Reach, an Unwieldy weapon's dead zone, a Torchbearer's fifteen feet of allies,
a Hunter's sixty feet of prey, and any ring the table draws by hand. They live in one list on the
actor, and one renderer draws them all: whole grid cells, outlined along grid lines, measured from
the edge of the token's space with exact diagonals, exactly as the book measures "within N feet".
A ring lies on the ground: what a range reaches is its distance body to body (0.42.0), so a
creature overhead can stand over a ring and outside the range.
Foundry 14's own token-attached Regions were considered and rejected: on an exact-diagonal grid
Foundry's circle is an eight-point octagon, which leaves out cells the rules put inside (48 of
them at 15 feet), so a Region would show an ally standing outside a bonus the book gives them.

**Two ways a ring shows.** A *preview* appears on your own screen while you hover, select or drag
a token: every range the token has, labelled, following the drag clone. Reach always worked this
way, and still does. A *pinned* ring stands on everyone's map: while an encounter is running, each
combatant's **Visible** ranges are drawn for the whole table, follow the token and survive a
reload; a combatant added mid-fight lights its Visible rings as it joins; when the encounter ends
they go. Out of an encounter nothing is pinned.

**The Visible mark** is the one decision, and it belongs to whoever owns the creature. Toggle it
from the **Token HUD** (a ring button under the stance button, badged with the count of Visible
ranges, opening a palette with one row per range and a Custom row for a ring of your own: feet, who
it concerns, a label, a colour, and for the GM a GM-only switch; right-click the ring button to
switch every mark off) or from the **sheet** (a ring icon on every Talent and Maneuver row that
carries a range, and on the Overview's Ranges line for Natural Reach, Total Reach and Unwieldy).
Marks are stored on the actor, so new tokens inherit them. Every ring is a preview until its owner
shows it (0.17.0; Mike: "ALL auras should be preview-only by default"): the Torchbearer's fifteen
feet, Reach and a custom ring alike draw on hover, on selection and while dragging, and the Auras
window's toggle is the one way a ring is shown to everyone. Colour follows who the effect concerns: allies
green, enemies red, everyone violet; a custom ring takes the colour you pick. Fills are faint up to
30 feet and outline-only beyond; several rings on one token stack as bands, largest first.

**Who sees what.** Everyone sees every pinned ring on a token they can see. A hidden token shows
nothing to players and a dashed ring to the GM; a GM-only custom ring never reaches a player. The
GM has two Token-layer controls: **Suppress auras** (a scene flag; players see no pinned ring until
it is released, the GM's dim, no mark is touched, so an encounter can be set up and revealed on
round one) and **Clear aura marks** (every combatant back to the data defaults, after a confirm). A
client setting mutes the pinned drawing locally.

**Where the ranges come from.** A new **Aura** column on the talent and Maneuver sheets
(`15 ft allies visible`, `30 ft allies`, `60 ft`, `15 ft enemies`, or `none` when the circle is
centred somewhere other than the carrier, as a thrown weapon's rebound is). The converter errors on
anything else and warns when an Effect says "within N feet" and a filled cell disagrees. A blank
cell is never questioned (2026-12-02: the build does not look for rings nobody wrote; an
`[AURA ...]` block in the Automation cell is how a ring is authored since 0.13.0). "Within reach" and "adjacent" get no cell: the reach
bands are those. The Item carries the range, who it concerns and the default mark, editable by the
GM on its Details tab. An owned Talent from before the column received its compendium copy's aura
in the 0.5.1 migration. The same geometry that draws a ring answers who is inside it
(`aurasOver`), which is the hook for automating the effects later without Regions.

### The Bind on the map

A Bind is drawn between the two bound tokens for everyone who can see both (Mike, 2026-10-01): two
gold rails with rungs for a neutral Bind, labelled at the midpoint with both implements ("Spear /
Shortsword"); a Controlled Bind runs from the Controller with an arrowhead at the Controlled end and
a small Control pill. It follows a drag clone, is dashed while either token is hidden (GM only),
and goes when the Bind ends. **The Control's Zone is part of the Bind** (0.19.0, ruling 203;
`system.bind.zone`, the same on both sides): the Controlled fighter's own side of the record opens
it, on whichever client writes that side, and closes it when the Control ends or moves, unless a
Posture holds it open (PHB v4.24: "Exposure caused specifically by Control ends when that Control
ends"); through 0.18.1 the card opened it once and End Bind left it open. An adversary's attack
with the Controlled implement reads −2 on its Threshold, as a character's Strike has since 0.5.1.
The chain is drawn light and beneath the targeting arrows (0.5.2;
Mike: the line was overpowering the distance arrow): thin rails, dim rungs, a small label that
stands off the midpoint far enough to clear the arrow's distance pill at any zoom, so a Bind and a
target between the same two tokens read as an arrow with a chain under it, not the other way
round. The Bound, Controlling and Controlled effects now say what they are
("Bound: Neutral Bind with Evader"), carry the partner as their origin and the implements in their
description, and there is exactly one of them per Bind: condition effects are created under the
static ids the token palette uses, so a rules-set Bound shows lit in the palette and a click there
toggles it rather than laying a twin beside it. A Bind formed from a card by a player whose partner
they do not own is picked up by the partner's owning client (the GM when connected), so both sides
are written. Since 0.27.0 the same pickup carries a change within a Bind that already stands (a
new Zone, a Critical Success's token), which through 0.26.1 never reached a partner the writer
did not own.

### The Bind, kept honest (0.27.0; rulings 269 to 280)

Once a Bind exists the system keeps it for every kind of attacker and every kind of movement.
Every decision is in one pure module, `module/combat/bind-rules.mjs`, which the self-test drives.

**What ends a Bind, by itself:**

| The book's reason | The system |
|---|---|
| A participant uses the bound implement to Strike | Ends with the attack, before its first result card. The −2 and the Zone a Control held open ride on that card. |
| A participant attacks with an unbound weapon or limb, or Casts | Ends before the result. The shield exception: your Strike at the foe your shield Controls resolves first. |
| A third party attacks the fighter who has Control | Ends. An ally attacking the Controlled creature breaks nothing. |
| Either participant Moves or Steps | Ends for a drag the system counts as that fighter's own Move, Step, Rush or Crawl in an encounter. A Close and the larger of two fighters two or more Sizes apart keep it. |
| Either Recenters | Ends. |
| The implement is dropped or put away | Ends, from the Equipment tab. A Disarm is by hand. |

Giving ground, a Shove, a GM's off-turn repositioning and any move outside an encounter end
nothing: the table presses End Bind. Each automatic end names the Bind it decided about, so one
that lands late cannot clear a Bind formed a moment later, and its card says why.

**A Strike that resolves first keeps the Zone** (ruling 276). The attack card says "X's Legs was
held Exposed by the Control this attack ended", the damage card offers that Zone, and the Apply
reads its Protection as 0 and Wounds it on a Critical Hit, on this client or through the GM's
relay. An adversary's Strike has no damage card, so for it the line is the GM's to apply.

**Close ❶** (ruling 277) needs no click: the Controller's Step that ends nearer the foe is the
Close. The move's card is titled Close, the Bind holds, and one ❶ is spent. The Close row says so
and pays nothing.

**Gain Control ❶** (rulings 274, 275, 280): from the Maneuvers tab or the Bind line. The partner
is the Bind partner, so nothing is targeted. A character rolls Melee against the partner's Guard
Threshold (an adversary's number withheld, as for any such check), with no −2 for a Controlled
implement; the gate is passed and the ❶ paid when the roll is made. Under the check card: what the
degree means, and one button for the side it favours, shown to whoever may write that side and to
the GM. A Success opens the Zone picker at once for the roller; a Critical Success also leaves the
partner Off-Guard until their next Opportunity (the Gain Control's own Off-Guard, taken off as
that Opportunity begins; another Off-Guard is left alone); a Failure makes the Bind neutral even
if the foe held Control; a Critical Failure hands the partner's side a Take Control button. An
adversary rolls nothing: it pays, and a request card has its partner roll Guard against its
Attack Threshold (never printed, whoever rolls), read from the other side. A fighter who already
Controls cannot use it. A result is written once: the Bind card its write posts names the check
card, and the button is offered only while nothing has been written from that card and the Bind
is still as it stood at the roll, so an old card cannot hand out a second Control. One Gain
Control at a time for a fighter. Outside an encounter the Off-Guard is not put on, since there is
no Opportunity to end it at; a blind roll's result waits for the GM's button.

**Gain Control from its cell** (0.46.0; rulings 503 to 515; Mike drafted the cell in the
grammar). Everything above is the system's own code, which still runs the compendium's row,
any row with `[RESOLVE gain control]`, and any row named Gain Control whose cell has no
`[CHECK ...]` block or no line that sets the Bind. A row named Gain Control whose cell both
declares its own check and carries a line that sets the Bind, with no `RESOLVE` block, is
run by its cell instead:

```
[VISIBLE bind, neutral or bind, controlled]
[CHECK Melee vs Guard]
[EFFECT APPLY: controlling; IF: RESULT(critical success)]
[EFFECT APPLY: off-guard, target; UNTIL: recipient opportunity start; IF: RESULT(critical success)]
[EFFECT APPLY: controlling; IF: RESULT(success)]
[EFFECT APPLY: bound; IF: RESULT(failure)]
[EFFECT APPLY: controlled; IF: RESULT(critical failure)]
```

- **`APPLY` sets the Bind.** `controlling`: you Control the other fighter's weapon. `bound`:
  the Bind becomes neutral. `controlled`: the other fighter Controls yours. Each such line is
  written from the user's side, names its result, and takes no `UNTIL`. `REMOVE` of the three
  is not read (Mike: "I will just get rid of my REMOVE bind lines").
- **The same roll for a character**: Melee against the Bind partner's Guard, with nothing
  targeted (the row is used on the Bind partner whatever is targeted), ❶ paid when the roll is
  made. A Success opens the Zone picker at once; a Failure makes the Bind neutral at once; a
  Critical Failure leaves a "Take Control for Bandit" button for the other side. A result is
  written once, and only while the Bind is as the roll found it.
- **The Off-Guard is a button** (Mike: "A button, like every row"): on a Critical Success the
  card offers "Apply to Bandit: Off-Guard until Bandit's next Opportunity", as Trip's card
  offers Prone. It is offered whether or not the Control was taken.
- **An adversary's attempt against a player's character** is the 0.34.0 road: the adversary
  pays, the player rolls Guard, and the adversary's own result card follows, so there are two
  cards where the system's own Gain Control has one. The number the player's roll meets is
  the adversary's Melee number, or the Threshold of the attack that holds the Bind when no
  Melee number is typed (Mike: "Melee number, attack if blank"). When the result gives the
  player's character the Control, the player takes it from a button on the result card and
  picks the Zone on their own screen. The player's roll is refused once the Bind has ended.
- **Adversary against adversary** is rolled by the GM, where the system's own Gain Control
  leaves that contest to the table.
- **The Bind line's button and Parry's free attempt use the row**, at no cost and with no
  Opportunity gate for Parry's.
- **It is a plain row now.** A `[LIMIT ...]` block counts it, Parry's free attempt included. A
  Condition's `COST` line reaches it, and raised to three it is Prepared. Used while its user
  already Controls (from Show every Maneuver) it rolls, and a Failure there loses the Control,
  where the system's own code refuses that use. With no Bind it is a warning and nothing is
  spent. The warning for a partner more than one Size larger is a notice.
- **A Bind line changes the Bind you are in and never forms one**, and a row that sets the
  Bind needs its own `[VISIBLE ...]` block: the system's own conditions for Gain Control go
  with the code.
- **A cell that is half written keeps the system's code.** A `[CHECK ...]` block alone, or
  lines that do not read yet, do not take the row over, so a row never rolls and then changes
  no Bind. The cell takes over with the first line that sets the Bind and reads.
- **The Item window says which way a row is run** under its As read list (in amber while a
  cell has begun and has not taken over), and the build lists the rows run by their own
  cell. Two Bind lines for one result stop the build, unless each waits on a different rank.
- **A result is written for the Bind it was rolled in, and for no other.** A card whose
  partner is not the Bind's own offers nothing; a Bind that ends or changes while the Zone
  is being picked is left alone, with a notice; and a roll that waited on the other
  fighter's answer is refused, before anything is paid, once the Bind has gone.

Not built: `REMOVE` of a Bind Condition and a row that ends a Bind (Disarm); a row that forms
a Bind; a Bind line with no result; Close in the grammar, which keeps `[RESOLVE close]`; the
Talents that bend Gain Control (Feeling, Winding).

**Parry** (ruling 271): a Miss hands Control to any Guard with a rigid implement. Where a Parry's
Stop leaves a neutral Bind (a Graze, or a Quick Strike's Miss) the card adds **Gain Control ⓿**:
it forms the neutral Bind if the button beside it has not, then rolls at no cost and with no
Opportunity gate, once for a card. Riposte, when owned, stands beside either. A Quick Strike that
is Stopped forms at most a neutral Bind (ruling 272).

**Size** (ruling 278): two or more Sizes apart, the smaller fighter's Control is momentary. Both
sheets' Bind lines say so, and it falls back to a neutral Bind when the Controller's next
Opportunity ends. "After its first benefit is used" is the table's, with Make neutral.

**Form a Bind** (ruling 279): on both sheets, in an encounter, while in no Bind. Target the one
token, press, and name both implements; the dialog suggests what each fighter has in hand.

### Cover on an attack (0.47.0; rulings 516 to 532)

Through 0.46.0 the cover grades were a table nothing read, and a cover bonus was typed by hand
into the roll window. Since 0.47.0 every defender of a Blow or a Blast has its cover against
that attack, shown as one line on the attack card, in the defender's Combat window and, for the
GM, under Attacks in progress: "Lesser Cover (+1): Legs covered", with the reason on hover.

- **Found by the system** (Mike: "The GM, except in cases where it can be automated"): a
  creature standing in the straight line between attacker and defender, middle to middle with
  heights counted, gives Lesser Cover; a raised tower shield gives Cover. The stronger stands,
  and they do not add. A creature that is hidden, Hidden, Undetected, Unconscious, Dying or
  Dead gives none, and neither does one that shares a space with either of the two. A line
  that only touches a corner is not blocked.
- **Set by the GM**: buttons for None, Lesser, Cover, Greater and Total, an Auto button to go
  back to what the system found, and four toggles for which Zones are covered. Lesser covers
  the Legs by default, Cover the Legs and Torso, Greater the Legs, Torso and Arms. The GM alone
  sets it, from the declaration until that defender's die is rolled, and for each attack:
  nothing is remembered from one attack to the next, though a second click that replaces an
  unanswered attack keeps what was set. With no GM connected only what the system finds applies.
- **Taking Cover** makes the cover a defender has one grade better (Mike: Greater "Becomes
  Total"). With no cover against that attacker it gives nothing.
- **The bonus** is +1, +2 or +4 Situation: on Evade and Guard against a Blow, and on Evade
  against a Blast. A Blast answered with Endure, a Blight and a Beguilement get none. The
  defender sees it in the Combat window's numbers before committing. Where the attacker rolls
  it is added to the Threshold the die meets, and a reroll meets the same cover; where the
  defender rolls it is one line of the roll, "Cover +2".
- **Total Cover**: the attack resolves as rolled, read with Greater's +4, and the card says
  the defender cannot be targeted. No damage is offered and the defender is not Exposed. The
  attacker's own side stands: it pays, uses its shot, and may Expose itself on a Miss. Nothing
  is refused.
- **Where a Hit lands**: covered Zones are not offered on the damage card. If the Zone a Hit
  would land on is covered, it lands on the Arms, or on the Head if the Arms are covered too
  (the Torso, else the Legs, when a GM has covered both below Total). A Critical Hit chooses
  freely and a Graze is the defender's to place. Applying holds to the rule on both paths. An
  adversary's attack has no damage card: its result card says which Zones are covered and
  where a Hit lands.
- **A wall gives cover the system finds** since 0.48.0 (Mike: "Graded by how much is
  blocked"): nine points of the defender's space are asked from the middle of the attacker's,
  and one or two hidden behind a sight-blocking wall is Lesser Cover, three to five Cover, six
  to eight Greater, all nine Total. A window gives none. It is read on a screen that shows the
  scene, and the same finder says what a creature may Hide behind.
- **Not read**: terrain, cover on a Maneuver's own check (Trip, Shove) and on a Strike at no
  target, and the Talents that name cover. The roll window's hand-typed Situational modifier
  still works, so cover typed there as well would count twice.

**Take Cover** is written in the grammar (Mike's draft; rulings 516 and 524). The Maneuver's
row puts a Condition on, `[EFFECT APPLY: taking cover; UNTIL: movement or attack]`, and the
Condition's own row in `data/conditions.xlsx` carries `[EFFECT COVER: +1]`. Used in an
encounter, Taking Cover goes on and shows on the token, and ends, said in chat, when the
creature moves by its own drag (Move, Step, Crawl, Rush, Leap, Squeeze) or attacks: a Strike or
a Cast once its dice are in, a Reaction Strike included, or a Maneuver with the Attack trait
when it is used. A push, a GM's repositioning, a cancelled Strike and a Prepared one that is
not yet Finished do not end it. It ends with the encounter; outside one Take Cover puts
nothing on, and says so. Until the two cells are built and synced, Take Cover puts on the named
Effect it always did, which nothing reads.

### Awareness: who perceives whom (0.48.0; rulings 533 to 560)

Through 0.47.0 Hidden and Undetected were one status on a creature, hidden from everyone at
once, and Seek, Hide, Sneak and Point Out only rolled. Since 0.48.0 (Mike: "Ideally it would be
on an Actor by Actor basis --- that is, even allies should not automatically be able to see
hidden allies") every pair of creatures on a scene has a state of its own: **Observed**,
**Concealed**, **Hidden** or **Undetected**.

**Two things make the state, and only the first is stored.**

- **What the observer knows**: a record on the subject's token, one for each observer, written
  by the GM's screen alone. With no record the token's own statuses stand: a Hidden, Undetected
  or Concealed status means that state "to everyone".
- **What the light and the fog allow**, worked out when asked: dim light makes a creature
  Concealed and darkness Hidden to an observer without low-light vision or darkvision; a
  darkness source is magical darkness, Hidden to everyone; a Concealment region on the line
  between the two makes each Concealed to the other; a Blinded observer finds nothing better
  than Hidden. The state is the worse of the two.

**What each player sees.** Every screen is drawn from what its user's own creatures know, the
best view among them.

| State | The token | Else |
|---|---|---|
| Observed | drawn | |
| Concealed | drawn, with a badge among its status icons | |
| Hidden | not drawn | a marker where the user's creature last knew it to be; its tracker row |
| Undetected | not drawn | no marker, no tracker row; named "an unseen creature" on the attack flow's cards |

- An ally Hidden to your character leaves your screen too, and cannot be targeted.
- A creature you cannot see is out of the reach bands, aura rings, Bind chains and targeting
  arrows, its chat bubbles are not shown, and a target is released when its creature leaves view.
- The GM sees every token, with a badge on one that some creature does not have Observed.
- **It is drawn, not secured.** A token a player cannot see is still in the scene's data on
  that player's client, as a token the GM has hidden is.

**The GM's tools.**

- **The Awareness window**, from a button on the Token HUD whose badge counts the creatures
  that do not have this one Observed. It lists every other creature with what it knows, what
  the light and the fog allow, and the state that stands; buttons set a state by hand, an
  eraser takes a record away, and the window flips between "Who perceives it" and "What it
  perceives". "Everyone Observed" clears the scene's records.
- **The token palette's Hidden, Undetected and Concealed** still work, as "to everyone".
- **A Concealment region behavior** (fog, smoke, brush), in the Regions controls.
- **The setting "Light decides who is seen"** (section 6).

**The numbers.** They are the Conditions sheet's (section 5): Concealed's and Hidden's `IFT: X`
lines give +2 and +4 to Evade and Guard against the one creature, and the `X counts as` cell
makes that creature Wrong-Footed to what it cannot see. They are read when a roll is made, for
its two creatures, and are never in the number on a sheet. Until the sheet carries those cells
they give nothing; everything else here works regardless.

**The four Maneuvers.** Each is used from its own row, so it is paid, raised by a Condition's
`COST`, counted by a `[LIMIT ...]` block and rolled as any row is. The GM's screen then settles
it against every creature concerned, from that one roll.

- **Seek** rolls Awareness against the Stealth of each creature within 30 feet that the seeker
  does not have Observed. A Success moves that creature one state toward Observed, a Critical
  Success two. A creature brought from Undetected to Hidden is found: the seeker's screen
  marks where it stands. The seeker's players and the GM are told what was found; a Critical
  Failure is a note to the GM alone. It reads what is known and does not search through the
  dark.
- **Hide** rolls Stealth against the Awareness of each creature that can locate the hider and
  that it has concealment or at least Lesser Cover from (a shield it carries does not count).
  A Success makes it Hidden to that creature; a Critical Failure leaves it Wrong-Footed to that
  creature until its next Opportunity (in an encounter). The row is listed while the map
  says there is concealment or cover from some creature the character knows of, whatever that
  creature makes of the character, so the row stays where it is after a Hide and the tab
  never says whether the Hide worked. The GM alone is told the results.
- **Sneak** is selected: using the row, or the Token HUD's fourth movement button, asks Quick
  Sneak ❶ or Creep ❷, pays, and rolls Stealth. The next drag in that Opportunity is the Sneak,
  already paid, by any route within half Speed. When the token has moved the roll is read
  against each creature the mover was Hidden or Undetected to. Using Sneak again before the
  drag abandons it with the actions spent. A Condition that forbids a Move forbids a Sneak.
  Outside an encounter the row is a plain row. On a drag that Move Together also permits, the
  paid Sneak goes first. A Sneak's die thrown again after its move was judged changes
  nothing, and the GM is told.
- **Point Out** has no roll: the creature targeted, or the one in a square clicked on the map,
  becomes Hidden rather than Undetected, or Concealed rather than Hidden, to each ally that
  can hear or see the pointer (the row's traits say which senses carry it). A row that also
  declares a check rolls first, and the pointing is settled unless the roll is known to have
  failed.
- **An adversary's Seek, Hide or Sneak throws no die** (Mike: "The players roll"), nor does
  that of a companion a player runs. One card goes to the players with a Roll button for each
  of their creatures concerned, read the other way round; the roll shows no Threshold.
  Creatures no player runs are named to the GM, who sets them by hand. Where such a Sneak
  ends in the open to a creature, that creature detects it at once and nobody is asked.
- **A die thrown again** replaces the first: what the first changed is put back.
- **With no GM connected** none of the four can be settled. The Maneuver says so and spends
  nothing.

**What changes it without a Maneuver.** In an encounter, for a fighter's own movement, judged
where the move ends: with no concealment and no cover from a creature the mover is Observed by
it; a mover that was Hidden or Undetected and did not Sneak is detected (Mike: "Detected, like a
failed Sneak"), seen with a line of sight to that place, Hidden there within 30 feet with none,
and unchanged further off. An attack, in or out of an encounter, tells each defender that could
not see the attacker where it came from, and with no concealment and no cover the attacker is
Observed (Mike: "Revealed unless covered").

**A Maneuver read against a creature's Defense reveals its user too** (0.51.0, ruling 590; Mike:
"it should reveal the user"). For who perceives whom it is an attack on that creature: Trip,
Shove, Disarm, Grapple, Reposition, Feint, Demoralize, Goad, Talk Them Down, Tumble Through, and
any row whose cell says `[CHECK ... vs <a Defense>]` when it is used on a target; an adversary's
Maneuver used on a character too, where the player rolls. As the die is thrown, a target that
did not know where the user was learns it, and the user is Observed by it unless it still has
concealment or cover from it, in which case it stays Hidden with its place known. Only that
creature learns anything, the GM alone is told, and only when something changed. A closed roll
window reveals nothing and a reroll nothing more. **Not revealing**: a row read against a fixed
or a typed number (Anticipate, Read Resolve, Stabilize), Aid, and Seek, Hide, Sneak and Point
Out, which have rules of their own. **Not changed**: a Maneuver can still be aimed at a creature
its user cannot see, and the card that asks the target to pick a Defense names the user before
the roll. With no GM connected nothing is written.

**Attacks.**

- **A defender that cannot see its attacker answers with a basic Defense alone** (Mike). No
  Reaction and no Posture are offered, the attack card's row says why to the defender's owner
  and the GM, and the coordinator refuses one.
- **A player cannot aim at what their creature cannot see**: the target is dropped, the player
  is told, nothing is spent. The GM's own attack goes on, with a notice. A Prepared Strike or
  Cast finished with only unseen creatures targeted goes on at nobody (a Strike then asks
  about a square), and is not lost.
- **An attack line that asks who is Hidden to whom** (`IF: EFFECT(hidden)` on an `ATK` line)
  is read for each defender, as the attack resolves against that one.
- **Strike at a square**: with nothing targeted and something hidden nearby the Strike asks
  whether to strike at a square, and a click picks it. Right, and the attack is declared
  against the creature that stands there and names it; wrong, and the Strike is spent on
  nothing. A guess finds what is Hidden to the attacker, never what is Undetected to it.
- **No Intercept is offered to a foe that cannot see the mover.**

**As an encounter begins and ends.** Begin the encounter reads a member's roll from the road:
on Avoid Notice the Stealth roll is read against each enemy's Awareness, and the member starts
Undetected to each enemy it beats and has concealment or cover from; on Search the Awareness
roll is a free Seek. When an encounter ends nothing is revealed by itself: the GM gets a card
that lists who is still Hidden or Undetected, with a Reveal all button.

**Where it is read.** The light, a Concealment region and the walls are read on a screen that
shows the scene. With the GM on another scene only what is known counts, and the GM's card says
what was not judged.

**When a screen is drawn again.** When a record, a status or a place changes, and when a
moving token has arrived. The light's own changes, which Foundry reports on every frame of a
moving token, are left to settle first, and a screen draws only when what it would show has
changed.

**Names on cards.** A creature Undetected to the viewer is "an unseen creature" on the cards
that are about it (the attack card, the result and damage cards, an adversary's request), and
on no other card: a second creature of the same name, in plain view, keeps its name. The name is
masked in the card's text and in its tooltips, whichever attribute a tooltip is written under;
since 0.49.2 the mask also knows a name as it stands escaped inside a tooltip that is HTML (a
name with an apostrophe, an `&` or a `<` in it).

### Exposed on the token

Exposed is a token status per Zone: Exposed: Head, Torso, Arms, Legs, kept in step with the Zones
by the sheet toggle, the card buttons, the Posture reveal, Recenter and the end of the round, and
toggleable from the token's palette in the other direction. Since 0.40.1 the switch on a sheet's
Effects tab is one more door: switching "Exposed: Legs" off there closes the Zone and takes the
status away (through 0.40.0 it left a switched-off row on the sheet and the Zone open). The Bind and Exposed chat cards, the
sheet's Bind line and EXPOSED badge, and the Bound row on the Effects tab open the rules page for
the Bind or for Exposed in the STARWROUGHT Reference journal.

### Critically Hit on the token

Critically Hit is a token status for each Zone since 0.40.1 (Mike: "I have just made a condition
called "critically hit"", and it takes a Zone; rulings 421 to 426): Critically Hit: Head, Torso,
Arms, Legs. Each is kept in step with that Zone's Critical Hit effect, as Exposed is with an
Exposed Zone.

- **A Critical Hit that deals damage puts it on**, on the Zone it struck, and the applied card
  says "Critically Hit:" and that Zone's effect. What the effect does is unchanged: the Arms' -2
  to attack rolls, the Legs' halved Speed, the Head's lost Reactions, the Torso's Off-Guard.
- **Recenter takes it off**, and its card says which Zones are no longer Critically Hit. So does
  the burst beside the Zone on either sheet. A Recenter clears every Critically Hit status that
  is on, even one that had strayed from its Zone.
- **By hand it works as Exposed does**: the status on the token's palette and the burst on the
  sheet each move the other, for a character and an adversary, and so does the status's switch on
  the sheet's Effects tab (off ends the Zone's effect and takes the status away). A player's
  change by any of the three is an Adjusted line in chat.
- **It shows wherever a Condition shows**: on the token, on the sheet's Effects tab and on the
  hover card. Its tooltip is the text of the Critically Hit row of the Conditions sheet and then
  that Zone's own effect.
- **The Zone is the record, and the status mirrors it.** A rule or a `[VISIBLE ...]` block reads
  the Zone, never the status.
- **A Torso Critical Hit whose Off-Guard a Talent prevents leaves nothing**: no mark, no status,
  and since 0.40.1 no line on the applied card (through 0.40.0 the card printed an effect that
  had been prevented). A status toggled on by hand is put back off in that case. A Torso that is
  already Critically Hit asks for no second Off-Guard when it is struck again.
- **A world that already had a marked Zone gets its status once**, at the first load on 0.40.1.
- **Nothing new ends it.** As before, only a Recenter or the burst does, so the effect outlasts
  the encounter and a night's rest; the status now shows that it does.

### The glance

Rest the mouse on any token you can see and, after a quarter second, a card beside it shows **what
anyone standing near could see** (0.19.0, ruling 204; Mike: "allows players to see certain things
about other actors --- for example, what weapons and armor are Equipped… what Zones are Exposed or
Wounded, etc."): the name, what it holds (a raised shield marked), the armor worn on each Zone by
piece name, the Zones Exposed or Wounded with the Wound count, and the conditions the token shows.
The sheet's numbers stay the sheet's: Protection and Vigor show to the owner and the GM alone,
Thresholds and Load Strain never. The card is drawn into the page rather than the canvas layer, so
the zoom never shrinks it; it follows the actor's changes while shown, goes as the mouse leaves or
the canvas pans, and is switched off by the client setting `showGlance`. The same panel is a
**LIMITED user's whole sheet** (both actor sheets): a user the GM gave LIMITED permission opens the
glance and nothing else, where through 0.18.1 they saw every tab read-only. An Observer keeps the
full read-only sheet. Since 0.31.0 the card also lists the creature's **named Effects**, what is
on it that is no Condition (section 7), to its owner and the GM: one made by hand is not shown to
anyone else, since a GM may keep a private note as an effect on an adversary; one a Maneuver
applies (0.32.0) shows to everyone as a Condition does (rulings 309 and 320). The card
now follows a Condition or an Effect going on or off while it is shown, which it did not before.

### The Token HUD at any zoom

Core scales the whole HUD layer with the canvas zoom, so a token's controls shrank as the map
zoomed out (Mike: "the options surrounding the token are VERY small"). Since 0.19.0 the HUD's
columns are scaled back by the inverse, outward from the token, so they never read smaller than at
100% zoom; the factor is capped at 4, and at 100% and above nothing changes.

---

## 3. Sheets

**Character sheet.** Seven tabs (Overview, Constellations, Equipment, Maneuvers, Effects,
Biography and, since 0.17.0, Notes). The header carries the **Vigor bar** (current, maximum and
Temporary, with a Spent badge at 0), the **six action pips** with the
reserved marker, the Pass, End Opportunity and reset controls and, while Preparing, a line naming the
Maneuver with Finish and Abandon buttons (the pips only show in an encounter), then Hero Points, the
Wounds carried and Dying, and, when you are in one, the **Bind line**: neutral, Controlling or
Controlled, both implements named and the Zone the Control Exposes, with an End Bind button and,
while this side does not hold the line, **Take Control** (0.19.0, ruling 203): the Zone picker,
then the record, the partner's Zone opened by the partner's own side of the Bind and closed when
the Control ends. Since 0.27.0 the line also carries **Gain Control** (the roll for the line; an
adversary's asks its partner for a Guard roll), **Make neutral** for the Controller (the Control
ends and the Bind stays), and a note while a Control is a momentary one; and with no Bind, in an
encounter, the line is one quiet button, **Form a Bind** (the token you have targeted, both
implements named in a small dialog). The adversary sheet's line is the same.

Overview carries the four Attributes with their point counts and how far to the next bonus, the
four Defenses (click to roll; Untrained ones marked), the four Zones with their Protection, an
Exposed toggle (a Posture's Exposure is labelled), and each Zone's **Wound pips**
against its capacity with the effect in force, a **Treat** link, and plus and minus adjusters for
the GM. A **Strikes panel** shows Melee and Ranged with rank and Proficiency, the weapon dice each
rank rolls, and the three Strike kinds with their glyphs. The body block has the Ancestry's
Vigor per level and the Calling's Opening Vigor, Speed with Step, Rush ❷, the three Leaps and (when
you cannot Stand) Crawl beside it, or "Cannot move" at Speed 0 with no Crawl (0.49.1), Natural
and Total Reach, Space (with its height since 0.42.0: "3 × 3 ft, 6 ft tall"), Load Strain (its tooltip, for the GM and the player alike, gives the Wind
Threshold and says whether your Endure Threshold meets it), Initiative and Familiarity. A row of
table buttons: Recovery check, Refuse Death, a night's rest (showing what it would restore).
Constellations groups your skies by category,
shows rank, Proficiency, points and what the next rank is waiting on, and folds open to the Talents
you own with a Flare toggle on each Constellation; a parent shows its pool and how much is inherited,
and a Combat Style says which parent it is a child of. Its toolbar's **Show every Constellation**
toggle (0.6.3) adds the shipping Constellations you have not opened as dimmed rows with a Flare
control and nothing else, and remembers the choice per client (see Flares); its **filter box**
(0.19.0; Mike: "a search box on the Constellations tab") keeps the Constellations and Talents
whose names contain the text and hides the rest, every matching Constellation unfolded while a
filter is set, Escape clearing it. Equipment lays armor out by Zone with the
Zone's Wounds beside its Protection; a party's Item dragged onto the sheet moves from the party's
loot rather than copying, the whole stack (0.7.1; ruling 98; see The party): the player's drag is
a Take over the relay to the GM's client, the GM's the same move made locally. Also Maneuvers;
Effects (since 0.17.0 the Character Effects panel, section 7, above Foundry's Active Effects);
Biography, with **Edicts** and **Anathema** editors beside the biography (0.17.0); and **Notes**, a
tab of its own since 0.17.0. On the Constellations tab a Talent's **name** opens its window and
shows its Effect on hover (0.17.0; through 0.16.0 only the small image opened it).

**A chassis window** (an Ancestry, Bloodline, Culture, Background or Calling in the compendium;
0.13.0, ruling 169). An Ancestry's Description tab prints its **Lore** under the Description: the
`<Ancestry> Lore` sheet's sections in the author's order (Summary, About, If you want..., You
Might..., Others Probably..., Physical Description, Society, Beliefs, Popular Edicts, Popular
Anathemas, Names for the Human), shown and not edited, since the sheet is the author and the
content loop refreshes it. An Ancestry has no Special Ability panel (its effects are its Talents');
a Bloodline, Culture, Background and Calling keep theirs. Languages show on a Culture's Details tab
alone, since nothing else grants a language.

**Weapon rows.** Each held weapon shows the Strike Attribute that won (glyph and attack modifier,
with the standing attack modifiers such as an Arms Wound's −2 folded in so it agrees with the roll
dialog, and a tooltip saying whether it came from the weapon or a Combat Style; the weapon's Combat
Style field is where the book's "write it on your sheet" lives), Melee or Ranged and the
rank that applies after Handling, its damage (the Quick Strike's in the tooltip) and its reach, and
three Strike buttons: ❶ Quick, ❷ Focused, ❸ Committed. Clicking the name uses the default Strike.
Shift-click skips the dialog. The buttons read at full strength since 0.29.0; through 0.28.0 they
were dim until the row was hovered, against the stylesheet's own intent. A ranged weapon that takes
ammunition also carries its Loaded chip (section 2, Where your equipment is). One Strike at a
time with a weapon (0.29.0): a second click while the first is still declaring, or while its roll
dialog is open, is ignored, so a double-click is one Strike.

**Strike from the Maneuvers tab** (0.29.0, ruling 295; Mike: "There should be 1/2/3 action buttons
on the Strike row on the Maneuvers tab... when you click on it, you can choose what you want to
Strike with (eg unarmed, the weapon in your left hand, the weapon in your right hand, etc.)"). The
Strike row carries the same three buttons. A click asks **Strike with what?**: one button for each
weapon in hand, the real ones first and the Unarmed Strike last, each reading what the Equipment
row says of it ("Shortsword: +5, 2d6+2 Slashing, reach 4 ft"; a Quick Strike shows its one die;
an empty ranged weapon adds "not loaded" and may still be chosen). With one thing to Strike with
nothing is asked. Then the Strike runs exactly as it does from that weapon's row: the same
declaration, cost, Opportunity gate, attack flow and cards. Clicking the row's name is a
Focused Strike; the speech bubble still only shows the card; a Shift-click skips the roll
dialog; closing the chooser does nothing at all. The system does not know a left hand from a
right: two weapons in hand are two named choices. A weapon that is worn or packed is not offered
(draw it first). An adversary has attack rows and no weapons, so for one the Strike row is still
its card.

**The Maneuvers tab lists what applies now** (0.28.0; rulings 281 to 289; Mike, with a screenshot of
the tab: "Many actions that should unavailable based on the situation are there. I would like to
only show Maneuvers that the system detects are applicable, but still allow the player to click a
button to see all Maneuvers"). By default a Maneuver that does not apply right now is left out, and
the top of the tab says how many are ("18 Maneuvers do not apply right now and are hidden.").
**Show every Maneuver** beside that lists them all, the rest dimmed, each saying why on its row,
with every reason on hover; **Applicable only** goes back. The choice is yours on that device, on
every sheet. A dimmed row still answers a click: the tab is a view and refuses nothing.

- **Six things leave a Maneuver out.** Since 0.45.0, a Condition of yours that forbids it, said
  first, in or out of an encounter: a kind of movement its row's `CANNOT` names ("Grabbed: cannot
  Move"), or every row its `MUST` does not name ("Restrained: only Escape"; Pass is always
  allowed; section 5). Its own conditions (below). Since 0.44.0, a limit that
  is used up ("Used: once a round"; a row's `[LIMIT ...]` block, section 7), in or out of an
  encounter. In an encounter, an Exploration
  Activity or a Downtime Endeavor. In an encounter with the six-action round tracked, a cheapest
  cost above the actions you have left ("Costs ❷, 1 action left"). **Reload is judged by the
  weapon's own Reload cost** and not by the range its row prints (0.42.0, ruling 449): with a
  Light Crossbow to load and 1 action left it is left out, and with two weapons to load the
  cheaper one you carry ammunition for decides. A Heavy Crossbow with 2 actions left is left out
  too, as any three-action row is. In an encounter outside your
  Opportunity, with no approval of the GM's standing, anything but a Reaction ("Not your
  Opportunity"), so off-turn the tab is Reactions and Favorites.
- **Its own conditions** are `[VISIBLE ...]` blocks in the Automation cell of the Maneuver's row
  (section 7; `VISIBLE` is the keyword since 0.40.0): `[VISIBLE prone or supine]` on Stand,
  `[VISIBLE free hand or weapon grapple][VISIBLE creature in reach]` on Grapple. Seven Maneuvers the
  system itself runs carry theirs in code until their row has a block of its own: Cast is left out
  with no spell, Close with no Control, Gain Control with no Bind or one you already Control, Raise
  a Shield with no shield in hand, Pass outside an encounter, since 0.29.0 Reload with nothing
  in hand to load, or since 0.42.0 with no ammunition carried for it, and since 0.43.0 Crawl
  while not Prone. (Move, Step, Rush, Leap and Squeeze asked "not prone" and "not supine" here
  through 0.44.0; since 0.45.0 the Conditions' own rows say it, as the first reason above.) Since 0.29.0 a block can
  also ask whether you can see somebody (`foe in sight`, `ally in sight`, `creature in sight`)
  and whether a weapon in hand is loaded (`ranged weapon loaded`) or could be (`weapon unloaded`,
  which since 0.42.0 also asks that ammunition for it is carried). Since 0.40.1 a block can ask about your own Zones:
  `exposed` (any Zone is Exposed) and `critically hit` (any Zone carries a Critical Hit effect),
  each with a Zone after it for that Zone alone (`exposed legs`, `critically hit arms`), and each
  after `with` for a creature near you (`foe in reach with exposed`). Recenter's cell is
  `[VISIBLE bind or exposed or critically hit]`, the three things a Recenter ends.
  **A row with no block is always listed**; the cells for the rows the system runs are in the
  0.40.0 changelog entry and in section 5 of the grammar document.
- **Only when the system knows.** A condition is met, not met, or cannot be told (your token is
  not on the map, a hand the system is unsure of, you are Blinded). Only "not met" leaves a row
  out. Who is near is every other token on the scene your character can see, edge to edge and,
  where the two stand at different elevations, body to body (0.42.0): a foe
  hidden from the players, a party token and a dead body are not counted, so a hidden foe never
  makes Grapple appear. "In reach" is the longer of your own reach and the reach of what is in
  your hands. The GM's copy of your sheet lists what yours does.
- **Favorites.** The bookmark at the left of every row. Favorites are listed first, in a panel of
  their own, in the order you marked them, and are never left out: one that does not apply is
  dimmed and says why. A Favorite is listed there and not again in its group. They are saved on the
  character, so they follow it to every device and the GM sees them.
- **It keeps itself current.** The list is worked out again when your Conditions, gear, Bind or
  actions change, when the Opportunity moves, when a token on the scene moves, appears or is
  hidden, when another creature's Conditions change (a foe beside you dies, or goes Hidden), and
  when a wall or a door changes; the tab redraws only when the list changed. So a row can leave
  while you are looking at it (a foe steps out of reach). A Favorite never does. A token's
  elevation and its Z size count as moving it (0.42.0), and so does another creature's Size
  changing, since its height is its Size's. **It looks again when a moving token has
  arrived** (0.42.0): while Foundry animates a move the token reports where it is on the way, so
  through 0.41.0 the one look taken as a move began could leave the tab a step behind until
  something else stirred it. A sheet opened while a token is on its way does the same.
- **A Maneuver is listed once.** Where the character owns a copy of a Basic Maneuver (copied down,
  or granted by a Talent), the copy is listed and the Basic row of the same name is not.
- **A selected Rush, Leap or Squeeze is marked** (0.43.0): "Selected" beside its name, with a
  tooltip that says to drag the token, and "Prepared" for a Running Long Jump that waits for its
  Opportunity. A selected row is always listed, whatever its cost and conditions, since the row
  is where the selection is seen and cancelled.

**Every cost is a drawn pip** (0.28.0; Mike: "Some of the action pips are different sizes"). The
cost glyphs are font characters, and ⓿ comes from another font than ❶ to ❻, at another size; the
"to" of "⓿ to ❻" was drawn as large as the glyphs. Each number is now a gold disc the stylesheet
draws, all one size, with "to", "or" and brackets as small text and the Reaction mark an icon:
on this tab, on the six action pips in the header, on the Pass and Recenter buttons, on the Strike
and Cast buttons, on a Talent's row, in the Item window, on the adversary sheet's abilities and in
the title of a Maneuver's card. The names on the tab line up in one column. Chat lines that say
what was spent ("❶ Step") keep the font glyph, a card already in the log is not redrawn, and a
cost printed inside a small caption (the Overview's "❶ Speed", the Strike kinds) is still the
font's: those are ❶ to ❹, which were never uneven.

**The Maneuvers tab** (the tab keeps its id `actions` in code). It opens with the **Basic
Maneuvers**: what every character can do, grouped by category in the book's order and foldable,
read straight from the Maneuvers compendium rather than copied onto the sheet, so a rewrite in
`data/actions_maneuvers.xlsx` (the workbook that authors them, with its own `Enabled?` column; only a row
Mike enables ships, and Aid is the one so far, since 2026-10-03, so the panel carries Aid under
Watching, Deceiving & Helping and says so when nothing is enabled) reaches every character on the
next build. Clicking a name uses it as that
character: the card goes to chat with the character speaking, or, for a Maneuver that rolls a check,
the roll dialog opens; in an encounter that also pays its cost (0.23.0; section 2, "What is spent
automatically"). Shift-click skips the roll dialog. Each row can also be sent to chat, opened, or
copied down onto the sheet to become the character's own to edit. Below that is the list the
character has picked up: dragged from the compendium, made on the tab, or copied down. The
Reactions are Talents since PHB v4.21 and live on the Constellations tab; Intercept appears here as
the book's Defense & Recovery Maneuvers do once its row is enabled. Using a Maneuver in an encounter pays its
printed cost since 0.23.0 (through 0.22.0 only one with the Reaction trait did); and a few the
system implements outright (0.10.1): a Maneuver named **Recenter** does what the Overview's Recenter
button does (the action spent, every Exposed Zone but a Posture's closed, the Bind ended, the
card), one named **Raise a Shield** raises the shield in hand, or says there is none, and since
0.23.1 one named **Pass** Passes: at your own Opportunity it is the Pass of the sheet's button and
the tracker's (the Pass card, the turn moving on, the round ending on a full circuit of Passes),
and when a Pass is not possible (it is not your Opportunity, there is no encounter, you are
Preparing) it says why and does nothing. Through 0.23.0 the Pass row only put its card in chat,
which read as a Pass and was not one; the speech bubble beside the name is the door that shows
the card. The Action is the entry point and the compendium's Recenter Macro uses it; the rows
wait on their `Enabled?` cells like every other.

A Maneuver Item carries a **Description** (the flavour line), an **Effect** (the rules),
Prerequisites, Requirements, a Trigger, its cost range, the Reaction trait with its own cost, and
its **Automation** cell, which since 0.9.0 is one rule per line in the framework's grammar rather
than notes (section 7): the Item sheet shows the text and, under it, what the system read from
each line. Since 0.10.0 one kind acts, `bonus`, and a Maneuver is also what a `bonus ... to Aid`
is matched against: a roll made from the Maneuver's Item carries the bonus, and a check made
without it is offered the bonus unticked (ruling 122). A Maneuver whose check is enabled with no
Constellation named is a Relevant Check and opens the picker carrying the Maneuver (ruling 123).
Since 0.34.0 the check itself is a block in that cell, `[CHECK Athletics vs Evade or Guard]`
(section 7): the window shows it in words above the three check fields and locks them while
the block stands.

**Adversary sheet.** Written Threshold-first, because the players roll everything. The header has
Vigor (current, maximum and Temporary, typed directly), Spent, actions per round, Speed in feet per
Move, the Initiative Threshold, the two stance chips, the pips in an encounter, Wounds and Dying,
and the Bind line. The stat block has the four Defense Thresholds, **one Attack Threshold per
attack** (there is no penalty ladder any more), the four Zones with Protection typed directly
(the material column went with the material-weakness step in PHB v4.21), Wound pips with Treat and
adjusters, and an Exposed toggle, and a **Reactions** panel listing the creature's own abilities
that carry the Reaction trait, skipped entirely when it has none. Since 0.34.0 it also has a
**Checks** block, a typed number for each Skill and for Melee and Ranged (blank reads as 10;
the number in effect under its Conditions beside it), which a player's roll is read against
when the adversary uses a Maneuver on their character, and each of its own Maneuvers has a
**Use** control (section 7). Every Reaction of the table is
the GM's to declare for any adversary, so they live in the Combat Prompt and the Intercept card
rather than in the profile.

**Item sheet.** One sheet for all eight Item types, branching on type. Since 0.17.0 a Talent's, a
Constellation's and a Maneuver's window has two tabs, Description and Details (the Active Effects
tab, always empty on them, is gone; the physical Items keep it for a GM's hand-made effect), the
Description tab reads Traits, Description, Effect (or a chassis's Special Ability and Lore), Source,
and each text box fits its lines. Talents and Maneuvers carry a
cost from passive and ⓿ to ❻, an optional upper end with "to" or "or" between, so Strike reads
"❶ to ❸" and Disarm "❶ or ❸", a **Reaction ↺** checkbox, and the Reaction's own cost when it
differs, printed as "❶ (⓿↺)" for a ❶ Maneuver whose Reaction half is free; no shipped Maneuver
carries one yet. A Constellation names its parent (Melee or Ranged; anything but
itself is allowed, so a third parent needs no code change). A chassis carries its Vigor (per level
for an Ancestry, Opening Vigor for a Calling, and the sheet labels it so), Size and Speed in feet
per Move. A weapon carries its Style, which is load-bearing for the Strike
Attribute (the field's hint states the rule, the composite bow included), and the sheet calls out
the traits that decide what it can do in a Bind. A Talent or
Maneuver carries its **Aura** (range in feet, who it concerns, Visible by default), editable by the
GM on the Details tab. A Talent, Maneuver or Constellation carries its **Automation** panel
(0.9.0; section 7): the cell's text, editable by the GM, and an As read list of what the framework
made of each line, a `bonus` line summarised in words ("+1 Condition bonus to Aid while Human is
Trained") and an empty cell reading "No rules." A Maneuver's "Rolls a check" panel says that a
check with no Constellation chosen is a Relevant Check (0.10.0).

**What a player may change** (Mike, 2026-10-01). The sheet is the character's record, and some of
it is the GM's to write. For a player, Ancestry, Bloodline, Culture, Background, Calling, Ancestry
Vigor, the Calling's Opening Vigor and Ancestry Speed are text, not fields, and each explains itself on hover
(0.5.2): a name shows the chassis's description followed by its effect, with its Root Talent's
description and effect in place of the summary when the character owns that Talent (Human: the
ancestry's line, then Humanity; Soldier: the story, then what it trains), and a number says where
it comes from and what it feeds. The sheet reads the chassis from the compendium, and behind it
from `content/chassis.json`, which `build_foundry.mjs` writes for every authored chassis whether
or not Enabled? let it into the pack, so a Background or Calling switched off after a character
chose it still has its text. Beside those five names a **Traits** field (0.14.0; the `_Tree
Index`'s Traits column, Mike's) prints the creature traits the Ancestry, Bloodline and Culture
confer ("Human") as chips, read off those chassis by name at render and never stored on the
character, so a change to the sheet reaches every character through Sync content and the GM edits
the chassis, not the sheet (ruling 173); it is read-only for everyone and absent when no chassis
carries a trait. Level is a badge with three star pips
beneath it for the Milestones reached (the fourth is the level) and, since 0.7.0, a **Comets**
badge beside them while the character holds a Comet (PHB v4.21's name for the Deferred Talent
Point of 0.7.0), with a **Spent** control for the owner or the GM that lowers the count by one and
posts a one-line card (rulings 94 and 145; see The party, below); Hero Points show a count and a
**Spend** button that posts "Hrolda spends a Hero Point (2 left)" to everyone, with no way to add
one (the GM awards them from the party sheet); Refuse Death is disabled unless the character is
Dying and holds a Hero Point; and a Talent,
Constellation or Chassis opens read-only (a lock badge in the header, the plain name, no Effect
controls), while a weapon or a piece of gear stays theirs to rename. The GM keeps every field. A
night's rest no longer hands out a Hero Point. Names print plain beside their one gold cost glyph
(the data keeps "Bull Rush ❷", the sheet shows "Bull Rush" and ❷ once), and a Talent's image opens
it rather than sending it to chat, which the chat control already does. The header's **Standing
stance** chips of 0.5.1 to 0.11.0 are gone (0.12.0): the Defense that answers an attack is chosen
in the Combat Prompt, never stood ready. The Biography and Notes editors lay out and save again
(their edit button was hidden and their box collapsed to nothing).

**Adjustments are said aloud.** Whatever a player changes by hand on their character goes to
everyone's chat as one "Adjusted" card per edit: actions left, Temporary Vigor, Dying, Hero Points,
Size, Senses, Languages, Familiarity, every Adjustments field, Resistances, Weaknesses and
Immunities, coin, a Zone Exposed or closed by hand, and gear added, dropped, drawn or stowed. What
the system does for them (a Strike's spend, a Reaction charged, Recenter, damage applied, a
Recovery roll, the round's reset) already posts its own card and is not said twice; the GM's edits
are silent.

### The party

**A `party` Actor type with one sheet** (0.7.0; `party-sheet-plan.md`, phase 1; rulings 91 to
95), GM-owned and Observer by default so every player can open it. The sheet is the GM's console
and the players' window at once: one template set that branches on who is looking and on which
members they own, as the character sheet's header does. The party stores only its own bookkeeping
(the members, the session, the last Milestone award for Take back, the GM's notes, since 0.7.1
the purse and the loot Items, and since 0.7.2 the terrain the party is crossing) and reads
everything about its members live at render, never copying a number off a character. It never does
a member's arithmetic: every rule effect it offers (a Flare, a Hero Point, a rest, a Milestone, a
check, an Initiative) runs on the member's own Actor through a method that already exists and
already posts its card, so the party adds buttons and a handful of cards, not a second rules
engine. Its data model extends `TypeDataModel` directly, never `SwActorData`, so it has no Zones,
Wounds, Vigor, stance or actions; a party is never a combatant, and nothing draws or counts its
token (section 9). Phase 1 (0.7.0) is the party, the session, the awards and the Skills grid;
phase 2 (0.7.1; rulings 96 to 100) is the loot, the purse and Ask everyone; phase 3 (0.7.2;
rulings 101 to 107) is the road: each member's Exploration Activity, the party's Travel Speed, the
Fatigued gate, Say the plan, and Begin the encounter with Initiative by Activity, and its second
cut (0.7.3; rulings 108 to 110) remembers each member's road roll on their row and lets Begin the
encounter keep it as the Initiative roll; phase 4 (0.7.5; rulings 112 to 114) is Downtime, the
plan's last: the days the GM gives, the Downtime Activities printed from the pack (the Endeavors
since PHB v4.24: Retrain and Train), Train through the shared Flare picker, and the Retrain line
(Provision's went with its row in v4.24). The plan is built.

**The roster and status board.** Always open above the tabs, one row per member, every number on
it the member's own derived data, read and never recomputed: portrait (click opens the sheet),
name, the level badge with the three Milestone pips and the Comet badge while the character
holds a Comet, Hero Points with the GM's award controls, the Vigor bar with
Temporary Vigor and the Spent badge, Wounds with the Zones on hover, Dying N, Fatigued N, Load
Strain with the Wind tooltip the character sheet builds, Speed, the owning players' colour dots
(dim when not connected), the Flared Constellations as chips, a GM-only Flare plus, and Remove
with a confirm. Members join by drag (a linked token resolves to its Actor; an unlinked token, an
adversary, a party or a compendium Actor is refused with a notice) or by the toolbar button that
adds every player's assigned character once, in insertion order, which is the order. A member
whose Actor has been deleted prints as a missing row with Remove alone, and the roster is the GM's
list rather than the user list, so a character reassigned to another player stays until removed.
Membership posts nothing: the roster is the record.

**Session start and Hero Points.** Begin session, after a confirm, raises the session number and
sets every member's Hero Points to exactly 1 (ruling 93): PHB P73 and P434 say each session starts
with 1 and the GM awards more, and Refusing Death's "until the next session" reads the same way, so
a GM who wants a player to keep a point adds it back in public. On each row the GM has a plus that
asks for an optional one-line reason and writes +1, refused with a notice at the maximum of 3
before anything is written, and a minus as a correction. **The party rests** runs
`restForTheNight()` on every member in turn, each posting its own rest card exactly as the sheet's
Rest button does, then one party line; the confirm names the members whose worn Torso piece lacks
Comfort, and the armor rule itself stays the table's (section 9).

**The Milestone award, the Comet and Take back.** Award a Milestone opens a dialog
listing every member ticked, with a preview line each: who reaches Milestone 2 of 3 and may spend
a Milestone Talent Point now in a Flared Constellation (named); who reaches it with no
Constellation Flared, so the point becomes a Comet; who reaches the 4th and so the level, with
Vigor before and after and the level's Comet (PHB v4.21, Milestone 4: "You also gain a Comet"). A Milestone belongs to the table (ruling 91): untick a character who
has left or sat the arc out. Confirm disables the button while it runs and writes each ticked
member: `milestone + 1`, or for a member at 3 `level + 1` and `milestone 0`, then reads the
recomputed maximum and raises current Vigor by the same rise (ruling 92; P62 says "Vigor rises",
and a character would otherwise come out of a level at 20 of 36), and `deferred + 1` for a member
with no Flare receiving a point (ruling 94). The before-state of every member written is kept on
the party; **Take back** reverses exactly those numbers on exactly those members, refuses with a
notice when any of them has since been edited by hand, posts a card and forgets the award. No other
undo: a Talent already spent is the player's to move. Rank unlocks need no write; the card says
when 5th, 10th or 15th opens one. The system still does not police the spend: this part announces
and remembers.

**Comets** (rulings 94 and 145) are the book's own exception to "never banked": since PHB v4.21 "a
Comet is a Talent Point that can be spent in any Constellation, whether or not it is Flared or
already open", one comes with every level (Milestone 4: "You also gain a Comet") and a Milestone
Talent Point "becomes a Comet" when no Talent is eligible through any Flare. The character carries
a count, `system.comets` (the `deferred` of 0.7.0 to 0.10.1, migrated), raised by the fourth
Milestone and by an award that finds no Flare, lowered by **Spent**, a control on the Comet badge
(beside the Milestone pips on the character sheet, and on the roster) for the owner or the GM,
which posts a one-line card spoken by the character ("{name} spends a Comet."). The lit Flare card
carries a reminder line while the count is above 0. It is a reminder with a number on it, not a
budget: nothing stops a Talent drag, and the count is not decremented when one lands.

**The Skills grid.** A tab with Constellations as rows and members as columns, because the
question at the table is "who has Stealth". The four Defenses first, each cell showing the
Threshold (what a Sneak, a Feint or a Lie is measured against) with the modifier and rank on hover;
then Initiative, live only while a Combat holds the member; the seven Skill Constellations; Melee
and Ranged, rank and Proficiency with the inherited pool on hover; and one row per Lore any member
has opened, blank for the rest. A Skill cell shows the rank letter and the signed modifier from the
same preview the roll dialog uses (`SwCheck.previewTotal`), so Stealth carries Load Strain, a
lowered visor reaches Awareness and Initiative, and a Frightened member's whole column moves within
the debounce; Untrained is dimmed at +0, the Threshold is in the tooltip, and the best in each row
is marked gold, ties all marked. Clicking a cell rolls that check as that member, through the
member's own `rollCheck`, `rollDefense` or the Combat's Initiative roll, so the card speaks as the
member and can Flare; Shift-click skips the dialog as the sheet does.

**Ask everyone** (0.7.1; plan, part 7; ruling 100). Each row header of the grid carries, for the
GM, an Ask everyone control: a small dialog with an optional Threshold and a checkbox, "players see
the Threshold", then one public card spoken by the party ("Everyone roll Awareness.") with a row
per member and a Roll button on each. The button is live for that member's owner and for the GM,
and for nobody else (the same render pass that hides other owners' buttons on every card hides
these); it calls the member's own `rollCheck` for a Skill or a Lore and `rollDefense` for a
Defense, so the card speaks as the member and can Flare, with the Threshold prefilled only when
the card carries one. A Threshold the GM kept hidden is never in the DOM and never in a flag a
player can read. Search and Investigate say the GM applies the roll to the Thresholds, so a blank
Threshold is the normal case and the GM reads the totals off the cards.

**The loot** (0.7.1; plan, part 6; rulings 96 to 98). A party holds embedded Items of the four
physical types alone, weapon, armor, shield and gear; a Talent, a Constellation, a chassis or a
Maneuver dropped on it is refused at creation with a notice. The Loot tab lists them one to a row:
image, name, quantity, the price string the Item carries, a type tag, and the controls that belong
to whoever is looking. Items arrive by drop from the Equipment compendium, the Items sidebar or a
character sheet (the GM's drop from a character copies, as Foundry does). For the GM the quantity
is an input, **Give to** opens a member picker and moves the Item onto that member, and **Delete**
removes it; the GM's own drops, edits and deletes post nothing. A player who owns a member sees
the same rows with **Take** on each, which asks which member when they own two and how many when
the stack is above one; an empty tab says so. Carry state means nothing on a party, so it is
ignored there, and an Item that reaches a character through Take or Give arrives carried, so
drawing it is an Interact as the book prices it. The row prints the price the Item carries and
nothing computes with it (section 9): the book has no shared loot and no party purse, so the tab
moves Items and values nothing.

**Take and Give, over the relay** (ruling 97; the plan's risks 5 and 6). A Take is two writes a
player cannot make alone, a create on their character and a decrement on a party they only
Observe, so the whole move runs on the active GM's client, asked over the system socket as a
player's damage Apply, a reroll against a hidden Threshold and an Expose on another's body are
(see The attack flow, Who may do what). The asking client emits `party:take` or `party:give` with
the party's uuid, the Item's id, the character's uuid and the count, addressed to the active GM
alone, and says it was sent; the GM's own Take or Give runs the same code locally with no socket.
The GM's client ignores a message not addressed to it, acts only for a sender the server stamped,
re-reads the party, the Item and the character from their ids and trusts the payload for nothing
but those ids and the count; checks that the asker owns the destination character for a Take or
the source character for a Give, that the character is a member of that party, that the Item is
physical and the count is in stock; creates on the destination first and decrements or deletes the
source second, so a failure between the two leaves a duplicate and never a loss; posts the card;
and answers done or refused (gone, not enough, not yours, no member, not physical) to the asker
alone, as a notice. Requests are served in arrival order on the GM's client, so two players taking
the last potion resolve as one Take and one refusal. With no GM connected the controls say so and
write nothing (section 9). The drops go the same way (ruling 98): a party Item dragged onto a
character sheet is a Take of the whole stack rather than Foundry's silent copy, whoever drags it,
one of a player's own Items dragged onto the party sheet is a Give of the whole stack, and the Loot
tab's Take button is where a count is asked; a player's drop from the compendium or the sidebar
onto the party is the GM's alone and is refused with a notice.

**The purse** (ruling 99). `system.currency` on the party, gp, sp and cp in the character's own
shape: inputs for the GM, read-only numbers for a player. **Split among the party** opens a dialog
listing every member ticked, then turns the coin to copper, divides it equally among the ticked
members in one batch write (announced, so no Adjusted card doubles it), writes the remainder back
to the purse and posts one card spoken by the party listing each share and what stayed. There is
no Contribute: the GM types coin in, and who gets what beyond an equal share is the table's.

**On the road** (0.7.2; plan, part 8; rulings 101, 102, 106 and 107). A third tab, after Skills
and before Loot, open to players. Each member has an Exploration Activity, and the pick is the
character's (ruling 106): `system.exploration { activity, constellation }` on the character, the
compendium id of an Activity in the Actions pack's Exploration Mode folder ("" is Travel, the
default) and, for Investigate, the slug of the Lore or Skill chosen. It is written directly by the
member's owner or the GM (an owner may write their own Actor, so unlike a Take it needs no relay
and no GM connected), announced with `swAnnounced` so the Adjusted card never doubles it, and said
in one line spoken by the member ("Wren's Activity is now Search (Half)."; "Toric Investigates
with Lore (Warfare)."). The Activity Items themselves carry what each Activity does, written by the
pipeline from the rows of `data/actions_activities.xlsx` (0.20.0, PHB v4.24's Activities table; the
roster's hand-kept `explorationActions` rows through 0.19.0; rulings 103, 104 and 209): a row's
Type `Activity` makes it an Exploration Mode Item wherever it sits (Treat Wounds on the Medicine
sheet too), its Movement Speed, Check and Initiative columns become
`system.exploration { travel, check, initiative, effect }`, the Travel word, the Constellation the
Activity rolls now (Search: Awareness; Hustle: Endure; Look Harmless: Guile; Avoid Notice: Stealth;
Investigate: the member's own pick; a blank Check column falls back to the row's Constellation
when the Effect rolls it), the Constellation it rolls for Initiative (Awareness unless the row says
otherwise: Hustle Endure, Look Harmless Guile, Avoid Notice Stealth, Investigate the pick), and an
effect tag for the two Activities that do something at the start of an encounter rather than roll
(scout, defend, by name), so the panel reads the Item and holds no table of its own, and a row
Mike adds needs no code unless it does something new. **Since 0.41.0 the Activity's own Automation
cell says these** (`[TRAVEL SPEED half]`, `[CHECK Endure]`, `[INIT OPTION Endure]`, and Scout's
`[EFFECT INIT: 1 situation; FOR: allies]`; section 7, An Activity says what it is on the road),
and the Constellation it names for Initiative is one the member MAY roll: the row's tag reads
"Initiative: Awareness or Endure". The stored fields are read only where the Item's cell has no
block for the same thing, so the Activities built before the words existed work as they did. The eight rows are the book's eight (Travel,
Hustle, Search, Avoid Notice, Scout, Defend, Look Harmless, Investigate) under the document ids
the roster rows had. One row per member: portrait, name, the Activity select (the folder's Items in folder
order, cached per session as the Basic Maneuvers are; a world action Item of the same name and
category replaces the printed one), the Travel word, the Initiative Constellation the pick implies,
the Constellation select for Investigate (the member's opened Constellations plus their Lores), the
warnings in small amber type, the Roll button when the Activity rolls now, since 0.7.3 the
member's remembered road roll as a chip ("Stealth 17"; below), and the member's
Combatant state while a Combat holds them (the number once rolled; "ready: Stealth" when flagged
and not yet rolled). **The warnings** are read from live data and never enforced (ruling 107):
Look Harmless with a held weapon whose reach is above 0, named, or worn armor whose Load totals
more than 1, with the total (the Activity's Requirements); Investigate with no Constellation chosen;
a Constellation left to the member's pick for Initiative with no pick made, which falls back to
Awareness. **The Roll button** (the member's owner or the GM) rolls the check-now Constellation as
the member with no Threshold through the path Ask everyone uses, a Defense as the Defense check and
a Skill as a check, so Search posts the ordinary card and the GM applies the total; Investigate
opens the Relevant Check picker on the chosen Constellation (`rollRelevantCheck` takes a `slug` to
preselect since 0.7.2). A player's own rows are live and the others read-only; every control a
player may use is an anchor rather than a form element, since DocumentSheetV2 disables form
elements for an Observer. The GM gets working selects on every member.

**The remembered roll** (0.7.3; rulings 108 and 110). When a member rolls the Constellation their
Activity rolls now, from the row's Roll, an Ask everyone card, a Skills grid cell or their own
sheet, the result is remembered on the character as `system.exploration.roll { slug, total,
natural, time }` and shown on their row as a chip after the Initiative tag: a die, the
Constellation and the total ("Stealth 17"), with the natural die and when it was rolled on hover
("Wren rolled Stealth 17 (d20 12) 3 minutes ago; it stands as the Initiative roll when the
encounter begins, unless the GM unticks it"; the time is "just now" under a minute, then "a minute
ago" or "{n} minutes ago", "an hour ago" or "{n} hours ago", and "a day ago" or "{n} days ago").
The record is made on the roller's own client from the `starwrought.check` hook
(`rememberActivityRoll` in `helpers/party.mjs`, registered once at ready by `registerRoadHooks`),
and only for a public check: the result's kind must be "check", its Constellation the one the
Activity rolls now (`activityCheckSlug`: the Activity Item's check slug, or the member's own pick
for Investigate), the roller a character the user owns, the total a number, and the card public (a
blind or whispered roll is not remembered, since the chip is). An Initiative or an Attack roll is
never remembered, nor a Defense rolled in answer to an Attack (the engine's kind "defense"), nor a
check in another Constellation (Stealth while Searching gets no chip, because Search rolls
Awareness); a Defense rolled for its own sake arrives as a check from every entry point, which is
how a Search's Awareness is remembered from the sheet's Defenses block or the grid as well as from
the row; and the attack flow's blind roller never reaches the hook. The write
is announced, so no Adjusted card, and posts nothing of its own: the card the roll posted is the
record of the die and the chip is a pointer to it (ruling 110), read by every client that can read
the character, as the pick is. It stands until a newer roll in the same Constellation replaces it
or the pick changes: `setActivity` clears it in the same update, because a Search is not an Avoid
Notice, and a roll whose Constellation is no longer the Activity's is stale and shown as nothing.
The chip takes the Initiative tag's colour while the roll's Constellation is the one the Activity
rolls for Initiative, which is when Begin the encounter can keep it (Keeping a road roll as
Initiative, below), and is dimmed otherwise, with "Initiative rolls Awareness instead" on hover;
with the eight shipping rows every Activity that rolls now rolls the same Constellation for
Initiative, so the dim chip waits on a row whose two columns differ. Say the plan prints the roll
at the end of the member's line (" Rolled Stealth 17 on the road."). Nothing computes with the
record except a kept Initiative.

**The party's Travel Speed** (ruling 102), the tab's top line, display only: each member's Speed
(`system.moveSpeed`, so a Speed adjustment counts) under their Activity's pace (Full, Half,
Double) and the terrain (Difficult halves, Greater Difficult cuts to a third; PHB v4.25,
Exploration Mode), the two **combined as the book's Multipliers and Divisors are** (0.26.0;
rulings 255 and 257): a half-pace Activity over Difficult Terrain is a third of the Speed, over
Greater Difficult a quarter, and Hustle over Difficult Terrain is the plain Speed, where through
0.25.0 the terrain multiplied the slowest figure in sequence (a quarter, a sixth). The lowest
member's figure is the party's, through the book's three formulae (`SW.TRAVEL`: feet a minute ×
40; miles an hour ÷ 2; miles a day × 4), each rounded down ("Round down the final result"; feet a
minute and miles a day were rounded to the nearest through 0.25.0). "120 feet
a minute · 1 mile an hour · 12 miles a day", then "Wren sets the pace (Search, Half)" naming the
pacesetter (the lowest Speed under the terrain, which the terrain can change; the first on ties), the ten-minutes-per-location note while
anyone Searches (P346), and the terrain, a select for the GM (`system.travel.terrain`, the party's
one field for this phase) and a word for a player. Nothing moves a token at any pace (section 9),
and a party with no members prints blanks and zeros.

**The Fatigued gate** (ruling 101). The book's Fatigued row says "can't use Exploration Mode
Activities", which read literally stops the party once a fighter in plate is winded, so a Fatigued
member Travels and does nothing else: while their Fatigued is above 0 their select is locked to
Travel with the reason as its tooltip ("Hrolda is Fatigued 2 and can only Travel"), the speed line
and the cards read them as Travelling, a pick of anything else is refused with a notice before it
is written, and the stored pick is left as it was, so it comes back the moment the Fatigue ends
(ten minutes' rest for each point of it, by the sheet's button or the Fatigued card's, or a
night's rest; rulings 81, 372 and 373). The proposal's
sentence says so in the book.

**Say the plan** (GM only; the plan's risk 12). One public card spoken by the party: a line per
member ("Wren: Search (Half); Initiative: Awareness"; "Toric: Investigate (Half), with Lore
(Warfare); Initiative: Lore (Warfare)") with that member's warnings dim beneath, then the speed
line ("The party moves at 120 feet a minute, 1 mile an hour, 12 miles a day over Difficult
terrain: Wren sets the pace (Search, Half).") and the ten-minutes line while anyone Searches. Since
0.7.3 a member's line ends " Rolled Stealth 17 on the road." while a roll is remembered, and says
nothing more when that roll is usable for Initiative, since the Begin dialog is where that is
asked. No confirm. A pick posts one line and Say the plan is the record; should the one line prove
too many, the pick goes quiet and this card stands alone.

**Begin the encounter** (0.7.2; plan, part 9; ruling 105). GM only, with a scene viewed (the button
is dimmed with a tooltip otherwise). It finds an unstarted Combat on that scene or creates an
active one, adds every member's tokens on the scene as Combatants (one per token, as the tracker
does; a Combatant already there is reused; a member with no token is named in the card and
skipped), and writes two flags on each member Combatant: `initiativeConstellation`, the
Constellation the member's Activity names for Initiative (Awareness when it names none;
Investigate's pick, or Awareness with a note when none is chosen), and `initiativeModifiers`, one
+1 Situation entry per Scout among the other members present ("Scout (Hrolda)"; two Scouts give
each other one and everyone else two, which add since PHB v4.21, ruling 126; a member with no token on the scene neither gives nor gets one, and an absent Defender's
shield stays as it was). A Combatant that has already rolled is left alone, its flags not rewritten, and named. A
Defender's held shield begins Raised: written with no action spent and no card of its own (the
Raise a Shield card would print a cost), and lowered at the Defender's next Opportunity as any
raised shield is. Then one public card spoken by the party: "The encounter begins.", a line per
member ("Wren (Avoid Notice) rolls Stealth for Initiative, +1 Situation from Hrolda."), "Hrolda
may Step ⓿ on rolling Initiative." for a Scout, for Look Harmless the GM's comparison line with the
Activity's four degrees printed from the Item, to be applied by hand against each enemy's Awareness
Threshold (adversary Thresholds never reach a player), and, in the card's notes, for an
Investigator "Toric rolls for Investigate only if the encounter is related to it: the GM's call,
before the die." Nothing rolls here: players roll their own Initiative from
the tracker or the sheet, the GM rolls for the absent, and every roll reads the flags (see
Initiative, under What the system works out for you); since 0.7.3 a roll already made on the road
may be kept instead (next).

**Since 0.41.0** (rulings 430, 431, 434, 438 and 439) Begin the encounter writes a third flag,
`initiativeOptions`, the Constellation the member's Activity offers, and leaves
`initiativeConstellation` empty where there is an offer, so the member chooses at the roll
(Initiative, section 2). The card says "Tess (Hustle) rolls Awareness or Endure for Initiative,
+1 from Scout (Wren)." All three flags are written on every run for every Combatant that has not
rolled, so a second Begin on an unstarted Combat leaves no stale pick and doubles nothing. **What
the Activities give** is read from each present member's Activity: its `[EFFECT INIT: <value>
<type>; FOR: allies]` lines go to the other members present, `FOR: self+allies` to all of them
and no `FOR` to the member alone, each entry labelled "Scout (Wren)" and carrying that member as
its source, so one member's Activity counts once on a roll (the stronger of its lines) and two
Scouts add. A Scout with no line, as in a compendium built before 0.41.0, still gives its +1 by
its name; a Scout whose line is written and cannot be read as a gift (a `LIMIT` on it, a
distance) gives nothing, as its Item window says. Look Harmless's line now begins "if Tess rolls Guile for Initiative, compare that roll
by hand", since Guile is a choice, and an Investigator's note reads "Toric may roll the
Constellation chosen for Investigate at the GM's discretion: the GM's call, before the die." (his
reworded Effect, ruling 432). The keep box of the next paragraph is offered when the road roll
used a Constellation on offer (ruling 440).

**Keeping a road roll as Initiative** (0.7.3; ruling 109). The book says that when an encounter
begins a character "can roll" their Activity's Constellation; a roll already made in that
Constellation on the road is that roll, so Begin the encounter offers to keep it rather than have
the die thrown twice. Before anything is written it gathers the present members (a token on the
viewed scene) whose remembered roll is in the Constellation their Activity rolls for Initiative and
whose Combatant on the scene's unstarted Combat, if there is one, has not rolled (`keepableRolls`;
no Combat or no Combatant counts as not rolled); with none, Begin runs with no dialog, as before.
Otherwise a dialog with an intro line and one checkbox per such member, ticked by default ("Keep
Wren's Stealth 17 as Initiative"), and Begin and Cancel; Cancel writes nothing. The Combat, the
Combatants and the two flags are then written exactly as before, and each kept member's unrolled
Combatants have their Initiative set (`combat.setInitiative`) to the roll's total plus Initiative's
own terms, the arithmetic under Initiative (section 2); the card's line for them replaces "rolls
Stealth for Initiative" with "Wren keeps the Stealth 17 rolled on the road as Initiative." or,
when the terms move it, "Wren keeps the Stealth 17 rolled on the road as Initiative, +1 for
Initiative's own terms (the visor, the Scouts' bonus, the sheet's Initiative adjustment): 18.",
the Scout's Step and
the Defender's shield lines following as they do. An unticked member rolls fresh from the tracker
or the sheet as before; a kept member has rolled, so a second Begin names them and leaves them
alone; the remembered roll stays on the character and its chip on the row. The GM decides per
member, every time: the record is a convenience, and the box is the whole of the enforcement.

**Downtime** (0.7.5; plan, part 10; rulings 112 to 114). The foot of the On the road tab, under
its own heading, open to players as the rest of the tab is. Downtime is a panel, not a mode: the
book's Downtime is days the GM gives ("you have ten days") and its Endeavors (Retrain and Train
since PHB v4.24; three Activities with Provision through v4.21), and the panel prints both and
runs nothing. **The days** are `system.downtime.days` on the party, an
integer the GM types in the party form's own field and a player reads as a number, with the P348
hint beside it (the GM typically tells you how many you have before the world begins to move
quickly again); nothing counts them down, spends them or refuses anything for want of them
(section 9), and nothing is derived from them. **The Endeavors** (PHB v4.24's word for a Downtime
Mode action; Downtime Activities through v4.21) print from the Actions pack's Downtime Mode folder
(`downtimeActivities` in `helpers/party.mjs`, the category read off the Item; cached per session as
the Exploration Activities are and forgotten with them when a world action Item changes; a world
Item of the same name and category replaces the printed one), one row each with the Duration tag
from the Item's `duration` (the Duration column of `data/actions_endeavors.xlsx`; the Requirements field
through 0.19.0) and the Effect: Retrain (1 month), Train (7 days). Provision left the book's table
in v4.24 and the panel with it (ruling 211). The panel holds no table of its own, so a row Mike
adds to `data/actions_endeavors.xlsx`, or a row typed `Endeavor` on any action sheet (Train Animal,
Convalescent Care), appears with no code change, and an empty folder says so. **Train** is the
one control: under the Activities, one entry per member (portrait, name, Train), live for the
member's owner and for the GM and offered to nobody else. It opens the shared Flare picker with no
reason field (the reason is the training), and a pick lights that Constellation through the
member's own `toggleFlare`, so the Flare card is posted as every Flare is, spoken by the member and
public, its second line "Flared by seven days' training." in place of the GM's award line, the
Comet reminder following while the member holds a Comet; Cancel writes nothing. The
character then records `flags.starwrought.trainedAt { level, milestone, time }`, and while that
equals the member's level and Milestone count exactly the Train control is amber with "Train
already used since the last Milestone" on hover, and the card says so too when a second Train is
taken anyway; it refuses nothing (decision 14: the system prevents nothing anywhere else, and a GM
may rule an exception). The next Milestone award makes the record stale by comparison and nothing
clears it; a flag never written reads as never trained. A Constellation already lit is not lit
again (the write is skipped), but the training line is still said, with "<name> was already Flared;
nothing on the sheet changes." beneath it, so a Train is never silent; that line reaches the
critical card's Flare button and the roster's GM award too when they pick a Flared Constellation,
where 0.7.4 posted a plain Flared card. The flag write is an
`updateActor` on the member and the road part redraws on it, so the amber mark appears as the card
lands. **Retrain** carries one line saying it is done by hand: its Talent Point is moved by
dragging as today, with the restrictions the player's and the GM's to honour. The system adds no
control for it (ruling 114; Provision's line went with the row, ruling 211). The book says Train may be used "only
once between Milestones"; the system counts that for each character, which is what the downtime
proposal asks the book to say (the plan's handbook item 11; see the 0.7.5 changelog entry).

**What the player sees, and what the GM sees.** The GM sees everything and holds every party
write: membership, Begin session, the awards and corrections, the night, the Milestone and Take
back, the Flare plus, Remove, the Notes tab, the loot's quantities, Give to and Delete, the purse
and Split, Ask everyone, since 0.7.2 the terrain, any member's Activity, Say the plan and Begin
the encounter, and since 0.7.5 the Downtime days and Train on any member. A player sees the same
roster, the same grid, the same loot and the same road,
Thresholds included (ruling 95; a world setting is one line if the table objects, and adversaries'
Thresholds never appear on the party sheet), read-only but for a few live things: portrait clicks
on any member, the Flare chips on a character they own (a click puts one out through
`toggleFlare`, which posts its card), the Spent control on their own Comet badge, Take on a
loot row when they own a member, a drag of their own gear onto the party, the Roll button
with their member's name on an Ask everyone card, and on the On the road tab the Activity and
Investigate Constellation of a member they own and that member's Activity Roll (ruling 106; the
remembered-roll chip on every row is read by all and pressed by nobody, since 0.7.3), and since
0.7.5 Train on a member they own, the Downtime days a number to them; grid
cells roll only for members they own, and a click on another member's cell does nothing. A player
who owns no member sees the board and an empty-state line. Every action handler re-checks
permission before writing (the GM for party writes; the actor's owner for a put-out Flare, a
Spent, an Activity pick or a Train; and the relay checks a Take or Give again on the GM's client), since ApplicationV2 actions
fire regardless of editability, and every write to a character
goes through the same `swAnnounced` path the rest card uses, so the Adjusted card never doubles a
party card. Observer ownership means every player can read the document, the Notes tab, the loot
and the purse included,
from the console: it is a convenience, not a vault, and nothing secret belongs on the party.

**The cards.** Spoken by the party: Begin session ("Session 12 begins. Every character starts with
1 Hero Point.", with a line per member whose count changed, "Wren: 3 to 1"); the Milestone award,
one line per member ("Hrolda reaches Milestone 2 of 3: a Milestone Talent Point, to be spent now
in a Flared Constellation: Melee, Athletics."; "Wren reaches Milestone 3 of 3: no Constellation is
Flared, so the point becomes a Comet (Comets held: 1)."; "Kessa reaches the 4th Milestone: level
3. Vigor 36 to 45. A Comet: a Talent Point for any Constellation, Flared or not."); Take back; the party's line after the night; the Split card listing the shares
and the remainder (0.7.1); the Ask everyone card ("Everyone roll Awareness.") with its Roll
buttons; and, since 0.7.2, Say the plan (a line per member, with the remembered road roll since
0.7.3, the warnings, the speed line) and
Begin the encounter ("The encounter begins.", who rolls what for Initiative and from whom the +1
comes, since 0.7.3 who keeps a road roll instead ("Wren keeps the Stealth 17 rolled on the road
as Initiative.", with Initiative's own terms named when they move it), the Scout's Step, Look
Harmless's degrees for the GM, Investigate's "if related", and who
had no token or had already rolled). Spoken by the member: a Hero
Point awarded ("The GM awards Hrolda a Hero Point: carrying Toric out of the fire (2 of 3).") or
corrected ("Hrolda's Hero Points corrected to 1."); a Comet Spent; each member's own rest
card; the Flare card `toggleFlare` already posts, with "awarded by the GM" and the reason when
the GM lit it from the roster, or, since 0.7.5, "Flared by seven days' training." when Train lit
it, with the warning line when Train was already used since the last Milestone; since 0.7.1,
under a title naming the direction ("From the
party's loot", "To the party's loot"), a Take ("Hrolda takes Longsword."; "Wren takes 6 × Arrows
(14 left)."), a Give ("Hrolda gives 3 × Torch.", the Item's name as it is) and the GM's Give to
("Toric is given a Dagger."); and, since 0.7.2, an Activity pick ("Wren's Activity is now Search
(Half)."; "Toric Investigates with Lore (Warfare).") and the ordinary check card an Activity's
Roll posts, with no Threshold. Membership, a Remove, the GM's notes, the terrain, a Defender's
shield raised by Begin the encounter, the remembered road roll (since 0.7.3; the check's own card
is its record), and the GM's
own drops, edits and deletes on the loot post nothing.

**What re-renders it.** The sheet registers the member hooks once when it opens and lets them go
when it closes: `updateActor`; an Item created, changed or deleted on a member (a Talent, a
Constellation, a helm donned); an Active Effect created, changed or deleted on a member (Fatigued
and Frightened are effects). It re-renders on a timer of about 150 ms, never a
requestAnimationFrame latch, and only when the changed document is a member or belongs to one, so
six members and the attack flow running do not redraw the board on every pip. Since 0.7.1 the
party's own Item hooks and its own `updateActor` (a Take served on the GM's client, a Give, the
purse edited or Split) redraw the loot part on the same timer, and since 0.7.2 the road part
redraws on the member hooks (a pick is an `updateActor` on the member; Fatigued is an effect), on
the party's own update (the terrain) and on the Combat hooks (a Combat or a Combatant created,
changed or deleted), so a member's Initiative appears on their row as it is rolled (since 0.7.3
the remembered roll is one such `updateActor` on the member, so the chip appears as the roll's
card lands, and since 0.7.5 a Train's `trainedAt` flag is another, so the amber mark appears as the
Flare card lands). Nothing
member-dependent is computed in the party's own `prepareDerivedData`; it is all computed at render
from the resolved members, because one Actor's derived data must not depend on another's prepare
order.

---

**User Configuration.** Foundry's own window (the player's name, avatar, colour and character) is
left as core draws it except for one row: the Pronouns field is removed on render, since the table
does not use it (Mike, 2026-10-01). The stored value is untouched.

## 4. Chat

**Check cards** show the roll, every modifier by name, the Threshold and where it came from, and
the outcome band. An attack card names the Strike kind in its subtitle, the Defense and Reaction the
defender answered with (and a Charge button when the attacker's client could not spend the
defender's ❶), a note when a Quick Strike's 20 was denied its Critical Hit, the Critical / Hit /
Graze damage buttons, and the **Position block**: Expose the attacker or the defender (a Zone
picker), Form Bind or Take Control, the Riposte, Give ground 3 ft or Step, each shown only to the
side it belongs to. An Expose is one side's choice on the other
side's body, so when the chooser cannot write that actor (a player's Committed Hit on another
player, or on an adversary) the GM's client marks the Zone, asked over the system socket with the
card's id, the Zone and the two sides; it checks that the asker owns the choosing side and that
both sides are the card's, and answers with the Zone (0.5.3; Mike: "he could not expose my zone
because my character is not owned by him"). The Zone a Controller opens on a Bound partner goes the
same way. A Strike at a target the weapon cannot
reach says so on the card and is never refused; since 0.5.3 the cards the attack flow resolves say
it too (they had the note switched off, so a partner Striking from outside his own reach went
unremarked).

**Reroll** (0.5.3; Mike: "Players (and the GM) should have a 'reroll' option on the Attack, for
special cases", "and for Defense rolls, too"). Every Attack and Defense card offers Reroll to the
roller's owner and to the GM. A small dialog takes the reason, for the record, and offers to spend
a Hero Point when the roller is a character holding one. The d20 is thrown again with the first
die's formula; everything else stays as it was (the weapon or attack row, the Strike, the
defender's Defense, Reaction and Posture, the Proficiency rolled, the modifiers, the Threshold
where it was shown), and nothing is paid again: the Reaction was charged when the first die
landed and the Strike's actions were spent before it. The new card says it is a reroll and why;
the old card stays in the record, dimmed, with its total struck through and every control
disabled. When the card hid its Threshold (an adversary's, inside the attack flow) the die is
thrown on the roller's client and read on the active GM's client over the socket, which checks
that the die is a Roll of the first card's own formula and that the asker owns the roller, reads
the Threshold again from actor data, and answers with the outcome; with no GM connected the player
is told so. **A reroll is one pairing's** (0.26.0; ruling 253): every die fills its own pairing,
so the card that is rerolled is the only one thrown again (through 0.25.0 a player attacker's one
die had filled every pairing, and rerolling one card rerolled them all). The attack card that
carried the pairing's outcome follows the new card, its row's total too, with a line in its log. Rerolling a card that was itself rerolled rerolls the newest; a superseded card refuses.
The reroll is of the die, not of what the table did with it: damage already applied, a Zone
Exposed, a Bind formed or a Constellation Flared from the first result all stand, and the GM
unwinds them by hand; the new card offers its Position again. An adversary's Threshold is read
from its sheet as it stands when the die is read again, and a Reaction the first card never
charged is charged now. The Hero Point is spent only once the reroll has gone through, so a
refused or stale request costs nothing.

**Damage cards** show the formula broken into its parts, the Deadly die, a Zone selector (locked to
the Torso for a Quick Strike, offering the Exposed Zones for a Focused or Committed Hit, open for
a Graze or a Critical Hit) with a note saying whose choice it is, and Apply / half / heal. Apply
lands on the creature the card was rolled against (0.5.3). Your own client spends it when you may
write that actor; otherwise the active GM's client does, asked over the system socket with the
card's id, the Zone and the multiplier. It reads who was hit and how hard from the card itself and
who is asking from the server's stamp on the event, allows only the card's author or the
attacker's owner, holds a Quick Strike to the Torso, and answers you with "Applied to {name}" or
the reason it refused; the applied card still goes to the GM alone for an adversary, and with no
GM connected you are told so. Shift-click spends the card on your selected tokens instead (the
GM's redirect, or a player taking an adversary's blow on themselves), and a card rolled with no
target falls back to the selection, then your targets. Until 0.5.3 the selection came first, so a
player's own Strike landed on their own selected token.

**Applied cards** show the whole pipeline: what was rolled, what Weakness and Resistance did, the
doubling, the Protection, the Vigor before and after, then what the body did about it: the Zone's
critical effect, "Spent" when the blow emptied the Vigor or "already Spent" when it was, knocked out
by nonlethal damage, the Wounds that landed with their counts, Dying raised, or Dying ended by
healing.

**Wound cards** say why a Wound landed (Spent, an Exposed Zone, Massive), which Zone took it and how
full that Zone now is, the effect in force, the bleed a Torso Wound adds, a redirection from a
useless limb to the Torso, the total carried, and the Dying value if the Wound was the last the
Torso or Head could hold.

**Prepared cards**: when a preparation begins (Abandon alone, and a line saying Finish comes at
the next Opportunity; 0.19.0), again at the owner's next Opportunity (public, Finish and Abandon),
and when it is finished, abandoned, replaced or expires with the round.

**The request card** (0.19.0, ruling 202): a player-controlled combatant tried a Maneuver outside
its Opportunity; who wants what, public for the table, with Approve and Refuse for the GM alone,
settled in place with the decision.

**Round cards**, whispered to the actor's owners and the GM: the Recovery check at the start of a
round while Dying, with a roll button; and Persistent Damage at the end of every round. **The Wind
card is public** for a player's fighter (0.19.0, ruling 201; Mike: "The Wind roll for having too
much Load Strain should be public") and the GM's for an adversary: at the end of every round, for a
fighter with Load Strain 1 or more, with an Endure button whose roll's visibility is fixed to
match (the dialog's select is disabled and says why) and, on a failure, a card naming the
new Fatigued value (1 the first time, one more each time after, to 3) and carrying the **Ten
minutes' rest** button that ends the condition, for the owner or the GM, with a one-line card when
it does; Persistent Damage at the end of every round,
with a roll button, and after the roll an Endure button to end it (except the Torso bleed, which
only treating the Wound closes) and a note that the amount is applied on the sheet.

**Intercept cards**, whispered to the foe's owners and the GM, with a Quick Strike button for a
character or an attack button for an adversary; the adversary's answer card goes to the mover with
a Defense roll button against the attack's Threshold.

Also: Move, Step, Crawl, Rush, Leap and Squeeze cards saying what a drag cost and why; the Pass card; Bind formed, Control
taken and Bind ended; Exposed; Give ground; Step; Recenter; Treat Wound; a night's rest; Refuse
Death; a Hero Point spent; the **Flare** card, lit or put out, from a critical's card or from the
sheet (0.6.3), with the GM's reason when it was awarded from the party sheet (0.7.0) or "Flared by
seven days' training." when the party sheet's Train lit it (0.7.5); the
**party's cards** (0.7.0: Begin session, a Hero Point awarded or corrected, the Milestone award
and Take back, the party's night, a Comet Spent (the Deferred point of 0.7.0, renamed by PHB
v4.21); 0.7.1: a Take from the loot, a
Give to the party, the GM's Give to, the Split, and Ask everyone with a Roll button per member;
see The party, under Sheets); the
**Adjusted** card for a player's hand edits (0.5.1); and the overspend card,
whenever something happened without the actions to pay for it. The Bind and Exposed card titles
open their rules pages.

---

## 5. Conditions

**The Conditions are a workbook since 0.33.0** (rulings 322 to 336; Mike, 2026-11-18: "can we
build a conditions.xlsx that includes every condition, and the automation effects (if any) of
it?"). `data/conditions.xlsx` is the only source for what a Condition says and does: one row for
each, with its Effect (the rules text players read), its Description (one line of flavor, a
column of its own since 0.35.0), the Conditions it also counts as (Includes), and its
Automation, the lines that say what it does to whoever has it. The system reads the sheet at startup and after
Sync content; the web app, the compendium and the Rules Reference journal print the same rows.

33 are registered as toggleable token statuses: Off-Guard, Wrong-Footed, Frightened N, Prone,
**Supine** (the first Condition a row of the sheet made), Grabbed, Restrained, Heedless, Stunned
N, Slowed N, Fatigued N, Blinded, Deafened, Concealed, Hidden, Undetected, Unconscious, Dying N,
Wounded, Spent, Bound, Controlled, Controlling, Preparing, Dead, Exposed: Head, Torso, Arms and
Legs, and since 0.40.1 Critically Hit: Head, Torso, Arms and Legs. A new row in the sheet is a
new Condition on the palette at the next build. Two rows describe four statuses each: the one
Exposed row and the one Critically Hit row (Takes Zone, and no automation lines: the cell holds
the row's own block, `[RESOLVE exposed]` or `[RESOLVE critically hit]`, `N/A` or nothing). A sheet
with no Critically Hit row still builds, with one warning, and the four statuses then show the
system's own text.

What the sheet's rows do today, for a character and for an adversary alike:

| Condition | What it does |
|---|---|
| Off-Guard | -2 Situation to Evade and Guard. A first Torso Wound and the Torso's Critical Hit effect count as Off-Guard |
| Frightened N | -N Condition to every roll and Threshold: all four Defenses, every check (an Initiative among them) and attacks. Since 0.36.0 it can be one line, `[EFFECT CHECK: -N condition]`; the three lines the sheet was filled with (`DEF`, `CHECK`, `ATK`) give the same numbers |
| Fatigued N | -N Condition to all four Defenses and to attacks |
| Prone, Supine | Off-Guard; -2 Situation to attacks; +2 Situation to Evade against a ranged Attack |
| Grabbed | Off-Guard |
| Blinded | Off-Guard; immune to anything with the Visual trait (0.35.0, below) |
| Restrained | counts as Grabbed, and so as Off-Guard |
| Unconscious | counts as Prone, and so as Off-Guard |
| Wrong-Footed [X] | Off-Guard against the creature that put it on, and nobody else |
| Slowed N | once its row carries `[EFFECT SPEED: -N condition; UNTIL: each round -1]` (0.49.0): Speed lowered by N feet, and N drops by 1 for each round that passes. As shipped the row carries no line, so Slowed does nothing; Mike's sheet as saved on 2026-12-04 carries it and waits for the Conditions build |

- **Slowed is its row** (0.49.0; rulings 563, 566, 567, 570; Mike: "Slowed should do what is in
  the spreadsheet: Your Speed has a -N condition penalty, reducing it by N feet. Reduce the
  penalty by 1 each round."). On a Condition's row `SPEED` is the creature's Speed itself, in
  feet. It is taken off the Speed before the Legs' Wounds divide it, never below 0, and
  everything worked out from the Speed follows: a Move, a Step (half), a Rush, a Leap, a Crawl,
  the ruler's colours and its cap, the party's Travel Speed. **At Speed 0 the creature cannot
  move at all** (0.49.1; ruling 572, Mike: "Speed 0 means no movement at all"): every drag at
  its Opportunity is refused, the ruler says "Speed 0: cannot move", the Maneuvers tab leaves
  Move, Step, Crawl, Rush, Leap, Squeeze and Sneak out, and the Overview reads "Cannot move"
  where a Crawl would be. Through 0.49.0 it Crawled a foot for each action. An adversary typed
  at 0 reads "Cannot move" beside its Speed box. A Speed box that is cleared goes back to 6: a
  Speed of 0 is typed as 0. The Overview's
  Speed is underlined
  while a Condition moves it, with the line on hover ("Changed by a Condition: Slowed -2"); an
  adversary's sheet keeps the typed Speed in its field and shows "4 in effect" beside it, as
  for its Defenses, and the typed number is never written over. The number shown there is the
  one the adversary moves at, so with a Legs Wound or a Legs Critical Hit effect as well it is
  what the Legs leave of the slowed Speed, and its tooltip says both ("Its Legs (a Wound or a
  Critical Hit effect there) leave 2 ft of 4."). The value drops as
  Frightened's does, with the "As time passes" card. **No action is lost**: the N actions the
  system took at each round's start through 0.48.0 are gone, with no fallback, so a sheet whose
  Slowed row carries no line that reads leaves Slowed doing nothing. A whole number reads on
  any Condition's row, as a bonus too (`[EFFECT SPEED: 2 condition]`), so a Condition that
  quickens needs no code. A Talent's `SPEED` line is feet on a Move, as it always was, and the
  two never count for each other.
- **A Condition the system runs says so** (0.49.0; rulings 561, 562, 564, 565, 569; Mike, taking
  the System column out of the sheet: "since we have [RESOLVE] grammar for this now"). The row
  of a Condition the system's own code runs may carry a block that names it, `[RESOLVE dying]`
  on the Dying row. Sixteen rows take one. Ten are the system's alone (Bound, Controlled,
  Controlling, Critically Hit, Dead, Dying, Exposed, Preparing, Spent, Wounded): only its code
  puts them on and takes them off. Six are partly coded (Blinded, Concealed, Hidden,
  Undetected, Fatigued, Unconscious): the row carries lines, and the code also does something
  for the Condition that no line says, so the block sits beside the lines. **It is a marker.**
  It changes nothing in play, is never required (a row without it is run exactly as before,
  and no build complains), names the row's own Condition and nothing else, and is lifted out
  of the row's lines when the sheet is read, so nothing that reads a Condition's lines meets
  it. On any other row it is refused, and the message ends with the one block that reads on
  that row, or says the row takes none. **What it adds on screen** is one line at the end of
  such a Condition's tooltip, on the Effects tab and on the token's hover card, saying what the
  system's code does ("The system's own code: raised by a failed Wind check, to a maximum of
  3; lowered by ten minutes' rest and ended by a night's; a Fatigued creature is held to
  Travel on the road."). That line is the system's and shows whether or not the row carries
  the block. The sheet's System column is retired: a sheet that still has one builds, with one
  warning, and nothing reads it.

- **Counts as.** A Condition that includes another IS that Condition to every rule, once: a
  Prone creature takes Off-Guard's -2 once however many ways it came to be Off-Guard, `[VISIBLE
  off-guard]` holds for it, and a Talent's `IFT: EFFECT(off-guard)` holds against it.
- **Its value.** A line written `-N` counts the Condition's own value: Frightened 2 is -2.
- **One creature at a time** (0.48.0; rulings 543 and 558). Concealed, Hidden and Undetected are
  held for each pair of creatures (section 2, Awareness); the status on a token means "to
  everyone". On a row whose Takes is X a line may end `IFT: X`, and then counts only against
  the creature the Condition is about: `[EFFECT DEF: 4 situation, evade; IFT: X]` on Hidden.
  The sheet's new column **X counts as** says what that creature counts as, against whoever
  has the Condition to it: `Wrong-Footed` on Hidden and Undetected. Both are read when a roll
  is made, for its two creatures. The rows as shipped carry neither yet.
- **Against one creature.** A Feint's Wrong-Footed makes its target Off-Guard when the creature
  that Feinted attacks it, and at no other time; the number on the target's sheet does not move.
  Toggled from the token palette, Wrong-Footed names nobody and does nothing more.
- **Adversaries.** A Condition moves an adversary's numbers as it moves a character's: its
  Defense Thresholds, its Attack Thresholds, its own attack die and its Initiative. Its sheet
  keeps the number the GM typed in the field and shows the number in effect beside it ("11 in
  effect"), with what moved it on hover. An adversary's own Talents are still unread.
- **On the sheets.** A Condition's row on the Effects tab carries a tooltip: its Description,
  the flavor line, in italics, and then its Effect (0.35.0, ruling 351). Under the row,
  read-only, is what the Condition is doing: its lines at its value, then what it counts as.
  The token's hover card carries the Effect alone. A Condition's lines have no On / Skip / Off:
  the Condition is the switch.
- **The creature a Condition is about** (0.35.1; rulings 361 to 365). On a row whose Takes is X
  the text writes `[X]`, and the tooltip and the hover card print the creature's name in its
  place: "Tess Controls your weapon. You have an Exposed Zone of Tess’s choice ...". For Bound,
  Controlled and Controlling that is the Bind partner; for any other row (Wrong-Footed) it is
  whoever put the Condition on with a Maneuver. One toggled from the token by hand names nobody
  and reads "that creature". The reference tables print `[X]` as typed. A bare X is a letter.
- **A reroll meets the number the first die met**, though the creature's Conditions have moved
  since: the card keeps the attack answered and what the adversary's Conditions were worth.
- **Drop Flat** gives its +4 against the attack that triggered it and nothing of Prone's; Prone
  goes on once that attack has resolved, and counts from the next (ruling 330).
- **The row is the word.** A row whose Automation cell is `N/A` means the Condition changes no
  number, Off-Guard, Frightened and Fatigued included.
- **If the sheet cannot be read** the GM is told in a notice that stays (and so is a player
  whose client could not read it), and Off-Guard, Frightened and Fatigued keep the numbers the
  system always had; a Condition a row made does not exist in that world.
- **Everyone is on the same Conditions.** Sync content reads them again on every connected
  client, and when the Conditions are all that moved the GM's next load does the same with no
  question asked.

**What a Condition forbids** (0.45.0; rulings 488 to 502; Mike asked how Escape should be
automated, and the Conditions it ends did not bite). A Condition's row may say what whoever has
it cannot do:

| Row | Cell | What it does |
|---|---|---|
| Grabbed | `[EFFECT CANNOT: movement]` | no Move, Step, Crawl, Rush, Leap or Squeeze |
| Prone | `[EFFECT CANNOT: move, step, rush, leap, squeeze]` | the only movement is a Crawl |
| Supine | `[EFFECT CANNOT: movement]` | no movement at all |
| Restrained | `[EFFECT MUST: escape]` | may use only Escape (and Pass) |

- **`CANNOT` takes kinds of movement** (`move`, `step`, `crawl`, `rush`, `leap`, `squeeze`, or
  `movement` for all six) as well as a Defense, each on a line of its own. **`MUST`** names the
  only Maneuvers the creature may use, with commas between; Pass is always allowed.
- **A forbidden drag is refused** (Mike: "Refuse moves, say the rest"): "Tess is Grabbed and
  cannot Move." The ruler says it before the drop, and Rush, Leap and Squeeze cannot be
  selected. Forced movement, the GM's Unconstrained Movement, a drag outside an encounter and
  the GM's drag of a creature outside its Opportunity all still work. A `MUST` forbids every
  kind of movement it does not name, so a Restrained creature's drag is refused too. Move
  Together's card warns when the ally, or you, cannot Move ("Wren is Grabbed and cannot
  Move."), and the Maneuver still happens.
- **A forbidden use is said and goes on.** A Maneuver's row, a Strike, a Cast, Recenter, Gain
  Control, Reload, Raise a Shield, the visor and drawing or stowing all go ahead. The user gets
  a notice and one small "Not while Restrained" card goes to the table (to the GM alone for an
  adversary): "Tess is Restrained and may only Escape. Seek goes on; whether it stands is the
  table's call." It is said once, when the act is committed: where it pays, or where it is
  Prepared, and then not again at its Finish. A closed dialog says nothing.
- **The Maneuvers tab** leaves a forbidden row out, and under Show every Maneuver dims it with
  the reason (section 3). A Rush, Leap or Squeeze that was already selected when a Condition
  came to forbid it stays listed, since its row is where the selection is cancelled, and says
  why ("Grabbed: cannot Rush"). **Attacked**, a creature under a `MUST` answers with a basic
  Defense only (section 2).
- **Until a built sheet says one of these words, nothing changes.** The sheet that ships says
  none, so the system's own Prone and Supine rules stand: a Prone mover Crawls and a Supine
  mover's drag is refused. The first built sheet that carries a movement `CANNOT` or a `MUST`
  on any row takes over for every Condition, and Prone and Supine then stop only what their own
  rows say; the Conditions build warns when that is less than before.
- **A line the build cannot read no longer stops it** (Mike: "Skip unread lines, list them").
  `sync_conditions.cmd` and the content loop go on past it: the line does nothing in play,
  shows red under its Condition on the Effects tab ("Not read: ...", with the reason on hover)
  and is listed after the build. The row's other lines still act. A fault in the sheet's
  structure still stops the build, and a release still stops on the first unread line.

**Immunity to a trait** (0.35.0; rulings 350 to 360; Mike, 2026-11-19: "I want to add an
automation to make the person immune to attacks/spells/effects/etc. with the Visual trait"). A
Condition's row may carry `[EFFECT IMMUNE: TRAIT(Visual)]`: whoever has the Condition, a
character or an adversary, is immune to anything that carries the trait. Blinded carries it for
Visual. Deafened's row waits for `[EFFECT IMMUNE: TRAIT(Auditory)]`.

- **The system says it and goes on** (ruling 354). Nothing is refused: the Maneuver is used and
  paid for, the attack is declared and rolled. What changes is that nothing lands on the immune
  creature.
- **A Maneuver.** The roll window carries a line before the roll ("Bandit is immune to Visual
  effects (Blinded). Nothing this does lands on Bandit."). The check card carries it, and so
  does a request card that asks the target to pick a Defense or to roll. "Apply to Bandit"
  applies nothing and posts a small card saying why, after which the button gives way. A result
  given to an immune ally is refused with the reason. What the roll puts on the roller still
  lands.
- **An attack.** The defender still commits a Defense and the dice are rolled. The result card
  says the defender is immune, has no damage buttons and offers no Expose of the defender's
  Zone. The attacker's own side stands as rolled (ruling 355): a Miss still Exposes the
  attacker, and a Guard still forms its Bind.
- **Which traits count** (ruling 357). A thing's separate traits are alternatives: Calm Animal
  is Auditory and Visual, so a creature immune to either is immune to it. One trait written
  with "or" needs every part: Captivate is "Auditory or Visual", so a Blinded creature that can
  hear is still Captivated. A Maneuver performed as part of another carries its parent's traits
  as well.
- **When it is judged** (ruling 358). When a thing would land. Each card asks as it is posted,
  a reroll's card among them, and the write asks again, so a creature Blinded after the roll and
  before the button is immune, and one cured in between is not. A request card that is still
  waiting is drawn again when a Condition comes to its target or goes.
- **No override.** While the creature has the Condition, Apply applies nothing however often it
  is pressed. If the table rules that the creature is affected after all, take the Condition
  off, press Apply, and put it back. If it was cured after the small "immune" card was posted,
  delete that card and the Apply button returns.
- **Where the line is read** (ruling 356). On a Condition's row, one trait to a line, named by
  one word (`TRAIT(Reach)`, never `TRAIT(Reach 5)`), with nothing after it. On a Talent, a
  Maneuver or a custom effect it is refused for now.

Beyond the sheet's lines the system still runs these itself (a failed Wind check raises
Fatigued one step at a time to its maximum of 3; every ten minutes of rest lower it by 1, as the
row says since 2026-11-19, and the table says when those have passed: the Ten minutes' rest
button lowers it, a night's rest ends it, and the Combat's end does neither). (Evade being
unusable while Grabbed or Restrained left this list in 0.38.0: Grabbed's row says it, `[EFFECT
CANNOT: evade]`. Slowed's lost actions left it in 0.49.0: Slowed is its row, which lowers Speed.)
The system keeps
Dying, Wounded, Spent, Bound, Controlled, Controlling, Preparing and the four Exposed in step
between the sheet and the token, sets Prone from a final Legs Wound, Unconscious from Dying and
Dead at Dying 5, and clears Spent when Vigor returns. Every condition effect sits under a static
id, the one the token palette looks for, so a status the rules set shows lit there and a click
toggles it instead of laying a twin beside it (0.5.1, with a migration that brought old worlds'
effects under those ids). Persistent Damage is an end-of-round card rather than a status. The rest
are markers for the table.

---

## 6. Settings

| Setting | Default | What it does |
|---|---|---|
| Open Constellations automatically | on | When a Talent arrives on a character with no Constellation Item for it, fetch it so the sky is drawn |
| Offer a Flare on a critical | on | Put the Flare button on critical chat cards |
| One Maneuver per Opportunity on the map | on | At a combatant's own Opportunity a drag may be one Step, one Move, one Crawl, or the Rush, Leap or Squeeze that was selected, within its own limits; a second Move's worth, or a selected drag that breaks its limits, is refused before the token lands. Off, the move lands and its card counts the Moves or says what it broke |
| Track the six-action round | on | Spend actions automatically for movement (a Step, one action per Move, a Crawl, or a selected Rush, Leap or Squeeze) and for a Maneuver used from the Maneuvers tab (0.23.0). Off, those two are paid on the pips; Strikes, Casts, Reactions, Raise a Shield, Recenter and drawing or stowing a weapon are paid either way. Encounters only; the pips can always be corrected by hand |
| Remind about Recovery checks | on | Post a Recovery card to the owner at the start of each round while a character is Dying, which is when the check is made |
| Show Total Reach on the map | on | Draw the reach bands around the token you control or hover over. Per client |
| Colour the drag ruler by Moves | on | Colour the squares a drag crosses by which action pays for them: a Step, each Move, a selected Rush, Leap or Squeeze, or past what you have left. Per client |
| Draw targeting arrows on the map | on | An arrow from each token to what it targets, in the targeting player's colour: every arrow for the GM, only their own for a player. Per client |
| Show a character's Threshold to the attacker | off | After the reveal, print the defending character's Threshold on the attack card and the resolution card for the attacking player. Inside the flow an adversary's Thresholds are never printed for players |
| Show pinned auras | on | Draw every combatant's Visible ranges on the map while an encounter runs. Off, only the hover preview draws. Per client |
| Range ring contrast | Normal | How boldly the reach and aura rings are drawn. Every ring has a dark halo under its outline so it reads on a pale floor; Strong thickens the lines and deepens the fills. Per client |
| Show every Constellation | off | On the sheet's Constellations tab, list every shipping Constellation the character has not opened as a dimmed row with a Flare control, so one can be Flared from the sheet. Per client; the tab's toolbar button is the switch, and the setting has no entry in Configure Settings |
| Target what is inside a template you draw or move | on | When you draw a template in the Regions controls, or move or turn one of yours, the tokens inside it become your targets (0.26.0). Off, the Regions controls' Target what is inside button still does it by hand. Per client |
| Light decides who is seen | on | On a scene with Token Vision, a creature in dim light is Concealed to every creature without low-light vision or darkvision, one in darkness is Hidden to every creature without darkvision, and one inside a darkness source is Hidden to everyone (0.48.0). Read from the scene's own lights, on a screen that shows the scene. Off, every place reads as bright light. A scene with Token Vision on, no global light and no lights is dark |
| Show a glance card beside a hovered token | on | Rest the mouse on any token you can see and a card shows what anyone standing near could see: what it holds, the armor on each Zone, the Zones Exposed or Wounded, its conditions; Protection and Vigor for its owner and the GM alone (0.19.0). Per client; the LIMITED sheet shows the same panel whatever this says |

The `trackMap` setting is gone with the Multiple Attack Penalty; a world that still stores a value
for it is ignored.

**Sync content** (0.8.0) is a menu under the system's settings rather than a setting: GM only, it
opens the tool section 8 describes. Behind it two hidden world settings, `contentBuild` and
`contentStamp`, hold the build hash and the build time the world last synced to; they have no
entry in Configure Settings, and the offer at load compares the first with the index on disk.

**A stale-copy warning.** At load the system compares the server's version with a stamp carried in
its own code and one in each of its stylesheets (twelve: one per window since 0.10.1, and the
Awareness window's since 0.48.0: the sheets' shared chrome, the character, the Item, the wizard,
the tracker and HUD, the auras, awareness, the chat cards and roll dialogs, the attack flow, the
party, Sync content, and the foundation they build on; the map is `styles/README.md`). If any disagrees, the browser is running a cached copy of an older
release (a caching proxy such as Cloudflare in its default configuration will do this after every
update), and a persistent warning names what is stale, the file included, and says to hard-reload.
Without it, a stale stylesheet looks exactly like a bug in the new one.

---

## 7. Automation: the framework, the grammar in Fantasy Grounds' shape, and the thirty-three kinds

**What it is, and what it is not** (0.9.0 to 0.16.0, 0.21.0 for the seventeenth kind, 0.22.0 for
the eighteenth and nineteenth, 0.24.0 for the twentieth, 0.25.0 for the twenty-first, 0.28.0
for the twenty-second, 0.30.0 for the twenty-third, 0.32.0 for the twenty-fourth, 0.34.0 for
the twenty-fifth, 0.37.0 for the twenty-sixth, 0.38.0 for the twenty-seventh, 0.40.0 for the
twenty-eighth, 0.41.0 for the twenty-ninth and thirtieth, 0.44.0 for the thirty-first, 0.45.0
for the thirty-second and 0.47.0 for the thirty-third;
rulings 118
to 124, 164 to 188, 215 to 230, 239 to 251, 281 to 289, 301, 311 to 321, 337 to 349, 375 to 392,
403 to 419, 429 to 440, 470 to 532). Since
0.9.0 every
Talent sheet in `data/*.xlsx` may carry an
**Automation** column, as the action sheets already did, and the system has a framework for
reading it: the column is parsed, stored on the Item, indexed on the Actor and shown on the Item
sheet. Thirty-three kinds read it: fifteen effect kinds that act in play (`bonus`, `prevent`, `mark`,
`reroll`, `ignore`, `substitute`, `give`, `alter`, `permit`, `subordinate`, `apply`, `cost`, `cannot`, `must`, `cover`), two creation kinds
(`grant`, `aura`), ten feature kinds
(`trait`, `size`, `speed`, `reach`, `vigor`, `sense`, `language`, `maneuver`, `talent`, `choice`) that say
what owning the Talent does to the character, and `visible` (0.28.0; its keyword is `VISIBLE`
since 0.40.0), a block on a Maneuver's own row that says when the Maneuvers tab lists it:
`[VISIBLE prone or supine]`, `[VISIBLE free hand or weapon grapple][VISIBLE creature in reach]`.
Every block on the row must
hold, `or` inside one gives alternatives, `not` turns a word round; the words are a Condition's
name, `supine`, `bind`, `spell`, `shield`, `shield raised`, `rigid`, `free hand`, `holding`,
`weapon` (with `melee`, `ranged` or a trait), `foe`, `ally` or `creature` with `adjacent`, `in
reach` or `within <feet>`, and `encounter`; and since 0.31.0 `effect <Name>` (a named Effect),
`bind, neutral` (the Bind in one state) and `with` after a nearness word (`creature adjacent with
dying`); and since 0.40.1 a Zone's own state, `exposed` and `critically hit`, each with a Zone
after it or none, read off the Zone itself and after `VISIBLE` alone (`EFFECT(exposed)`,
`[EFFECT APPLY: critically hit]` and `[EFFECT IMMUNE: critically hit]` are refused and told what
reads them; a name that only begins with one of the words, `Exposed Nerve`, is still a named
Effect). The words are read as words, so `ex posed` is an error. It acts at no roll and
refuses nothing: the character
sheet's Maneuvers tab reads it and lists the row only while it holds (section 3), and the Item
window's As read line says `listed while: Prone or Supine`. And `check` (0.34.0), a block on a
Maneuver's own row that says what the Maneuver rolls and against what: `[CHECK Athletics vs
Evade or Guard]` (its own part, below). And `resolve` (0.40.0), a block that says the system's
own code runs the row: `[RESOLVE strike]` on a Maneuver's row, `[RESOLVE parry]` on the row of the
Talent that gives the Reaction (its own part, next). And `travel` and `initiative` (0.41.0), two
blocks on an Exploration Activity's own row: `[TRAVEL SPEED half]` and `[INIT OPTION Endure]`
(their own part, after that one). And `limit` (0.44.0), a block on a Maneuver's own row that
says how often it may be used: `[LIMIT 1 round]` (its own part, after those). Nothing else reads a rule: no Strike's commitment,
no damage step, because no kind for them exists, and Mike's instruction stands ("we will build
automation syntax hooks one at a time").

**A row says when the system's own code runs it** (0.40.0; rulings 407, 408 and 416 to 419; Mike:
"so it is explicit when an action uses a built-in/native automation"). Some rows are run by code
that the Automation cell could never fully say: the Strike row's buttons, Recenter, Pass, Gain
Control, Reload, Raise a Shield, the visor, a Parry in the Combat window. Through 0.39.0 the
system knew them by name alone, so a renamed row quietly became a plain one. Now the cell says it:
`[RESOLVE strike]` on a Maneuver's own row, `[RESOLVE parry]` on the row of the Talent that gives
the Reaction.

- **Sixteen words for Maneuvers** (strike, cast, move, step, crawl, rush, leap, squeeze, close,
  recenter, pass, gain control, reload, raise a shield, lower the visor, raise the visor) **and
  eleven for Reactions** (give ground, set your feet, sidestep, slip the line, drop flat, parry,
  riposte, kneel behind the shield, deflecting palms, intercept, posture). A word the list does
  not hold is refused, with the nearest one offered.
- **The block wins over the name.** A Maneuver called "Attack" with `[RESOLVE strike]` Strikes. A
  Talent renamed "Turn Aside" with `[RESOLVE parry]` is offered as Parry in the Combat window.
- **`posture` is the general Posture rule**: a free answer worth +2 on the Defense the Talent is
  filed under (Evade or Guard), with a Zone of your choice Exposed. Catch the Blade is the one
  Talent that uses it today.
- **Nothing changes on the day.** A row with no block is still run by its name, as it always was.
  The Item window says so under As read ("The system's own code runs this as Strike, because of
  its name"), with the block to write, and the build lists every such row. Ending that waits for
  Mike's word, once the sheets carry the blocks and a content build has shipped them.
- **Where a character has two rows for one word**, the system uses the one that carries the block
  (for Recenter's cost, Gain Control, Reload and the Recenter Macro).
- **One Reaction to a Talent.** A Training Root that declares a word gives that Reaction and no
  longer its Training's own as well, so one Talent never carries two Postures.
- **What a block says that nothing then does is said.** A second `RESOLVE` block on a row does
  nothing (the first is read): the Item window marks it in amber and the build stops on it. A
  `posture` Talent filed under no Defense is offered nowhere: the window and the build say so. A
  block on an Activity's or an Endeavor's row stops the build.
- **A misspelt word is offered the nearest one of either list**, with which row it belongs on:
  `[RESOLVE pary]` on a Maneuver's row is told Parry is a Reaction, written on its Talent's row.
- **Not built**: a word for an Exploration Activity or an Endeavor (ruling 407); Cover the Angle,
  which has no code to name (ruling 418); a Cast chooser on the Cast row.

**An Activity says what it is on the road** (0.41.0; rulings 429 to 440; Mike, of
`[EFFECT INIT: OPTION endure]` on Hustle: "I want make sure when someone is using that exploration
activity, it gives them an option to roll initiative with Endure"). The system has always known
three things about an Exploration Activity: its Travel Speed, the check it rolls on the road and
the Constellation its Initiative is rolled with. Three columns of the sheet said them. Now the
Activity's own Automation cell does:

| The cell | It means |
|---|---|
| `[TRAVEL SPEED full]` (or `double`, `half`) | the Travel Speed while on this Activity |
| `[CHECK Endure]`, `[CHECK relevant]` | the check the Activity rolls on the road (the row's Roll button) |
| `[INIT OPTION Endure]` | the member may roll Endure for Initiative, in place of their usual Constellation |
| `[INIT OPTION relevant]` | the member may roll the Constellation they picked for this Activity |
| `[EFFECT INIT: 1 situation; FOR: allies]` | when the encounter begins, every other party member there gets it on their Initiative |

- **`INIT OPTION` is a block of its own.** `[EFFECT INIT: ...]` stays a bonus to Initiative, as
  `[EFFECT CHECK: ...]` is a bonus beside the `[CHECK ...]` block. Each form written the other
  way is refused and told what to write: `[EFFECT INIT: OPTION endure]`, `[INIT: OPTION Endure]`,
  `[INIT 1 situation]`, `[EFFECT INIT 1 situation]`, and `[TRAVEL: SPEED half]` with its stray
  colon. A component after a comma is told the semicolon, with the whole block printed with its
  semicolons; it is told to write that block only when the block reads, and otherwise what else
  on the line is wrong.
- **After `OPTION`** comes one Constellation by the name the trees print, most often a Skill or a
  Defense, or `relevant`. A Maneuver, a Lore, the Origin and a group are refused.
- **`CHECK` on an Activity's row** names one Constellation or `relevant`, with no `vs` and no
  `or`: the roll has no Threshold and the GM applies it.
- **It is an offer** (ruling 434): the member chooses at the roll, and a roll with no window
  takes the higher total (Initiative, section 2).
- **The `INIT` line is the Activity's gift**, read once, when Begin the encounter is pressed:
  `FOR: allies` is the other party members on the scene, `FOR: self+allies` all of them, no
  `FOR` the member alone. It reads its value, its type and its `FOR`; a distance, `FOR: enemies`,
  a `LIMIT` or an `IF` on it stops the build, and in the Item window such a line is marked in
  amber with why it gives nothing. One Activity counts once on a roll; two members' add.
- **A copy of an Activity on a character's sheet adds nothing**: the line is never filed as that
  character's bonus, so it acts once.
- **The cell wins.** A row that still has a Movement Speed, Check or Initiative column is read
  from the column where it has no block; a block and a column that differ are a build warning
  and the block is the one read. One of each to a row.
- **The words are read on an Activity's row alone.** `TRAVEL SPEED` or `INIT OPTION` on a
  Maneuver's or an Endeavor's row stops the build, and the Item window of such a world Item says
  nothing reads the block.
- **The Item window** reads them back under As read: "travels at half Speed on this Activity",
  "rolls Endure", "offers Endure for Initiative (the member's usual Constellation is the other
  choice)", and under the list what the Activity's gift is.
- **The compendium's Activities need no rebuild**: one with no blocks is read from its stored
  fields, and the choice at the roll reaches it at once.

**Effects are read by name** (0.31.0; rulings 305 to 310; Mike, 2026-11-17: "assuming each Actor
has an Effects list of whatever effects they have, conditions, etc.", a line "should just look
for a string in that Effects list"). A creature's Effects are its Conditions (the Bind's three
states, Preparing, Spent, Wounded and Dying among them, as they always were) and every other
active effect on it by its name; nothing new is stored. So a **named Effect** is anything on a
creature that is no Condition: the GM, or a player on their own sheet, presses the plus beside
Active Effects on the Effects tab and names it ("Blessed"), and the tag beside it says how a line
reads it, `EFFECT(Blessed)`; a character's custom effect row counts by its label; one switched
off counts for nothing. Three lines read the list.

- **`[VISIBLE effect Blessed]`** on a Maneuver's row lists the row only while the character has
  it; `[VISIBLE bind, neutral]` only in a neutral Bind; `[VISIBLE creature adjacent with dying]`
  only beside a Dying creature. A bare word is still a Condition or a known word, so a mistyped
  one is an error and its cell shows red.
- **`IF: EFFECT(Blessed)`** on a bonus line (CHECK, ATK, DEF, INIT, SPEED) holds while the
  creature rolling has it. Such a bonus is in the sheet's own Threshold for as long as the Effect
  is on: with `[EFFECT DEF: 2 situation, guard; IF: EFFECT(Blessed)]` on a Talent, Guard reads two
  higher the moment Blessed goes on and two lower the moment it is switched off.
- **`IFT: EFFECT(prone)`** holds while the roll's other party has it, an adversary included. It
  is read where there is another party: the Combat window's preview and the card for a Defense
  (`[EFFECT DEF: 1 situation, evade; IFT: EFFECT(prone)]` is +1 Evade against a Prone attacker),
  each defender's own result of a Strike (never the blind attack die, which knows nobody), and a
  check read against one creature's Threshold. That last needed a mend (ruling 308): such a check
  knew its target's token and not the creature, so nothing about the creature could be asked.

A Condition's name is reserved: `EFFECT(prone)` is the Condition, and an effect merely called
"Prone" is read by nothing, which its tag says. So does the tag of an effect named with anything
but letters, digits, spaces, hyphens and apostrophes ("Blessed!"): no line could write that name,
so it is on no list. A rule reads a named Effect off any creature; the hover card shows a
hand-made one to its owner and the GM only (ruling 309). A player who adds, removes, renames or
switches one by hand is said in chat with an Adjusted card, since that now changes what the
rules see; a Condition toggled on a token is as silent as it was. A named Effect is put on by a
hand or, since 0.32.0, by a Maneuver.

**A row says how often it may be used** (0.44.0; rulings 470 to 487; the `limit` kind, the
thirty-first; Mike, 2026-12-03: "What automation grammar should we use to specify how often
maneuvers can be used? Or, keeping in line with our "don't refuse... just notify" philosophy,
maybe we should have it under visible"). Through 0.43.0 a row's Frequency ("Once per round") was
printed and counted by nothing. Now a block on a Maneuver's own row says it:

```
[LIMIT 1 round]                   once a round
[LIMIT 2 encounter]               twice an encounter
[LIMIT 1 opportunity]             once in each Opportunity of yours
[LIMIT 1 day]                     once a day
[LIMIT 1 encounter per target]    once an encounter for each creature targeted
```

- **Nothing is refused.** A row that is used up leaves the Maneuvers tab; under Show every
  Maneuver it is dimmed and says "Used: once a round"; a Favorite and a selected movement row
  stay listed, dimmed. Used anyway, the use goes ahead: the user gets a notice and one small
  "Past its limit" card goes to the table (to the GM alone for an adversary), which says which
  use this is and that whether it stands is the table's call.
- **A use is counted when it becomes final**: when its cost is paid, or, for a Prepared Maneuver,
  when it is finished. A closed roll dialog and an abandoned Prepared Maneuver count nothing. A
  free Maneuver counts, and so does one used with "Track the six-action round" off. A Reaction is
  counted at the click, where it pays, and once.
- **Free again**: `opportunity` when the actor's next Opportunity begins; `round` a round after
  the use, when the Opportunity it was used in comes round in a later round (the clock that
  counts every duration; the tracker's round turning does nothing by itself); `encounter` when
  the Combat ends, for a fighter who has left the tracker too; `day` after a night's rest.
  Outside an encounter only `day` is counted.
- **`per target`** counts each creature targeted at the use apart. Such a row never leaves the
  tab, since the tab cannot tell whom you will name; the card is said when the creature targeted
  has had its share, and a use with nobody targeted is counted and not said.
- **What is counted**: every Maneuver used from its own row (plain, rolled, a Reaction, Prepared,
  one with a use rule, one performed as part of another, an adversary's), Pass from all three of
  its doors, and a row paid from a card's button. Not yet: the other Maneuvers the system runs
  itself (Strike, Cast, Recenter, Gain Control, Reload, Raise a Shield, the visor, the six made by
  dragging); a block on one of those rows is said to be unread by the build and by the Item
  window.
- **The count is on the creature in the fight**, found by the Combat it is a fighter in and not
  by the Combat on screen. An unlinked token is its own actor, so two tokens of one adversary are
  counted apart; used from the adversary's sidebar sheet, a row is counted on the token whose
  Opportunity is running, and on none when no token of it has the Opportunity. A Basic row and a
  character's own copy of it share one count, by name.
- **Move Together and Pay It Forward** carry their limit as `LIMIT:` on their `PERMIT` and
  `SUBORDINATE` lines. That is read as the row's limit, so both are counted and said like every
  other row, and neither refuses a second use any more (below). A block on the row stands over
  the line. `ALTER: <Maneuver>.limit` still changes the window.
- **`LIMIT:` after an effect is unchanged**: `[EFFECT IMMUNE: prone; LIMIT: encounter]` limits
  that one line, and its round is still the tracker's.
- **The Item window** says "may be used once a round" under As read, and says when a block is
  read by nothing (a row the system runs, a second block) or stands over a line's `LIMIT:`.
- **The build** stops on a LIMIT block on an Activity's or an Endeavor's row and on two blocks
  on one row; it warns of a block on a row the system runs, of a block beside a line's
  `LIMIT:`, and of a Frequency cell that reads as a known phrase and differs from the block. It
  never asks for a block on a row that has a Frequency and none.

**A Maneuver puts Effects on, and takes them off** (0.32.0; rulings 311 to 321; the `apply` kind,
the twenty-fourth; Mike, 2026-11-15: "using a Maneuver can grant a custom Effect on a target
(with a specific duration)", and by question on 2026-11-17: the tags are APPLY and REMOVE, an
Effect on yourself lands at once, one on another creature is a button on the card). Two tags on
a Maneuver's own row:

```
[EFFECT APPLY: <Effect>[, self | target]; UNTIL: <window>; IF: RESULT(<degree>); IF: COST(<n>)]
[EFFECT REMOVE: <Effect>[, self | target]; IF: RESULT(<degree>); IF: COST(<n>)]
```

The Effect is a Condition (`prone`, `off-guard`, `frightened 2`) or a name of your own, which
becomes a named Effect. What a player and a GM see:

- **A Maneuver with no check** (Stand's `[EFFECT REMOVE: prone]`, Drop Prone's `[EFFECT APPLY:
  prone]`, Take Cover's `[EFFECT APPLY: taking cover; UNTIL: movement or attack]`) applies as it is used, once its cost is
  paid, and its own card says so: "Tess is no longer Prone." Your own act is never prevented:
  Dropping Prone by choice is not stopped by an `IMMUNE` line and does not use it up.
- **A Maneuver with a check** applies by the degree rolled. What lands on the roller lands at
  once, as the card is posted: "Tess is Off-Guard until their next Opportunity." What lands on
  the creature targeted is a **button on the card**, for the roller's owner and the GM: "Apply
  to Bandit: Prone". The GM's client writes it (the creature's owner's, with no GM connected),
  whoever pressed; a small card records it, and the button gives way to the record's words on
  every screen, so a result is applied once. With nobody targeted at the roll the button reads
  "Apply to your target" and takes the presser's one target then.
- **Never from a blind roll**: nothing lands by itself, the player sees no widget, and the GM's
  card has the button for the roller's own lines as well (the only card that does). A private
  roll's record is seen by whoever saw the roll, the roller included. A card that names its
  target puts the result on that creature and no other.
- **By the cost paid.** `IF: COST(2)` is the version of the Maneuver paid for with two actions
  (Trip, Grapple, Disarm and Demoralize print a table for each cost). Outside an encounter a row
  whose lines wait on the cost asks which version this use is. A Prepared Maneuver applies at
  Finish, with the cost it was Prepared at.
- **How long.** `UNTIL: giver opportunity` is until the user's next Opportunity begins, `giver
  opportunity end` through its end, `recipient opportunity` through the end of the next
  Opportunity of the creature the Effect is on, `recipient opportunity start` until it begins,
  `encounter` until the encounter ends; with none the Effect stays until something takes it off.
  Since 0.47.0 a window may end at an EVENT: `UNTIL: movement or attack` (or `movement`, or
  `attack`, alone) ends the Effect when the creature it is on moves by its own drag or attacks.
  No clock counts such a window; chat says when it ends ("Tess is no longer Taking Cover: ended
  by their own movement.").
  The count rides on the Effect and closes on the turn change it names, with no card. A window
  is counted in an encounter the user or the recipient is fighting in, whatever Combat or scene
  the GM has on screen, so outside one such a line is not applied and the card says why. Every
  window ends with the encounter.
- **What is already there.** A Condition the GM's hand, a Critical Hit or a Bind put on is left
  alone: the APPLY adds nothing, its window takes nothing off, and the card says "already ... by
  other means". A Condition whose effect was switched off on the Effects tab is not on: an APPLY
  switches it on again and it becomes the line's. `frightened 2` on a creature already
  Frightened 3 changes nothing, and a value is only ever raised. An `IMMUNE`
  line stops a Condition by degree as it stops one from the token palette, with its own card.
- **A reroll** takes back what the first die put on the roller before the new result lands.
- **A `REMOVE` that finds nothing says nothing** beside a line that did something (0.32.1): Stand
  carries one for Prone and one for Supine, and its card says only what it took off.
- **Supine is a Condition since 0.33.0**, made by its row of the Conditions workbook: Drop
  Supine's `[EFFECT APPLY: Supine]` puts it on, Stand's `[EFFECT REMOVE: Supine]` takes it off,
  `[VISIBLE prone or supine]` lists Stand for a creature on its back, and the token palette
  toggles it. The cells written while it was only a named Effect (0.32.1) mean the Condition
  with no rewrite.
- **"Applied by me".** `[EFFECT ATK: 1 situation; IFT: EFFECT(wrong-footed, mine)]` on a Talent
  holds only against a creature the roller Wrong-Footed. That is how "Wrong-Footed to you" is
  written.
- **On the Effects tab** an applied Effect wears an **Applied** tag whose tooltip says who put it
  there, with which Maneuver, and until when. The hover card lists an applied named Effect for
  everyone (ruling 320).

The Conditions the system itself runs (the Bind's three, Wounded, Dying, Dead, Spent, Preparing,
an Exposed Zone) are refused. A Maneuver the system runs another way applies nothing (a Strike, a
Cast, Recenter, Raise a Shield, Reload: ruling 321), and the build warns
about such a line. **A movement row is used by its drag** (0.43.0; ruling 456): the lines of the
Move, Step, Crawl, Rush, Leap or Squeeze row about the mover that wait on no result land with the
drag that is read as that row, and the build warns only about a line there that waits on a result
or names a target. The build also warns when a line reads a named Effect that no Maneuver applies, when
a line waits on a result on a row that rolls no check, and when a name begins with a Condition's
name and so reads as a named Effect of its own. A comma left out before `target` is an error.

Three older things were mended beside it. **An `INIT` line now reaches the default Initiative**:
a bonus to Initiative never applied to one rolled with Awareness, since 0.13.0. **An apostrophe
inside parentheses is no longer an opening quote**, so `CLAIM(when it's raining)` reads. And
**one Talent's lines on the attack die and at the pairing count once**: `ATK: 1` with `ATK: 2;
IFT: EFFECT(prone)` is +2 against a Prone defender through the Combat window, as on any roll,
where the two were resolved apart and gave +3 (the same held for `MARKED` since 0.15.0).

**A Maneuver's check is declared** (0.34.0; rulings 337 to 349; the `check` kind, the
twenty-fifth; Mike, 2026-11-19: "when I add new talents I don't want to hard-code what the check
is. So wouldn't it make sense if the check was also using automation grammar, as well as the
success/failure effects?", and by question: the word is CHECK; "'or' should always mean the
actor being affected by the choice chooses"; the target chooses by buttons on a chat card;
"players ALWAYS roll vs. NPCs"; an adversary has a typed number for each Skill). Through 0.33.0
the build guessed a Maneuver's check from the row's Constellation column and the Effect's prose,
which read "vs. Evade or Guard" as Evade alone, rolled nothing for a cell naming two
Constellations and could not say a fixed Threshold. It is one block on the Maneuver's own row
now:

| You write | It means |
|---|---|
| `[CHECK Athletics]` | Roll Athletics. The Threshold is typed when it is rolled |
| `[CHECK Athletics vs Guard]` | Roll Athletics against the target's Guard |
| `[CHECK Athletics or Acrobatics vs Guard]` | The one using the Maneuver picks Athletics or Acrobatics |
| `[CHECK Athletics vs Evade or Guard]` | The target picks Evade or Guard |
| `[CHECK relevant]` | Any Constellation, picked when it is rolled (Aid) |
| `[CHECK relevant vs Guard]` | The same, against the target's Guard |
| `[CHECK Crafting vs 15]` | Against a Threshold of 15, which the roll window can still change |

Left of `vs`: `relevant`, or Constellations (a Skill, a Defense, Melee, Ranged, a Combat Style;
never a Lore or the Origin). Right of `vs`: Defenses, or one number. One block a row. A bonus to
checks is still `[EFFECT CHECK: 1 condition, aid]`, and each form written the other way is told
the right one. A row with no block rolls what it rolled before (the build's guess), and the
build lists those rows once. What a player and a GM see:

- **One Constellation and one Defense**: as before.
- **`Athletics or Acrobatics`**: a short window lists only those, each with its total; then the
  roll.
- **`vs Evade or Guard`, with one token targeted**: a card, "Tess uses Trip (Athletics) on the
  Bandit", with an Evade button and a Guard button. Only the target's player may press one; the
  GM presses for an adversary or an absent player. An answer card follows ("The Bandit answers
  with Guard") with a Roll button for Tess's player. The roll is the normal check card, with its
  APPLY buttons and rerolls. The user picks first and the target answers knowing the pick, the
  order of an attack: declare, then defend.
- **Nobody is asked when only one of the Defenses named can be used** (Evade cannot be used
  while Grabbed, by its row's `CANNOT` line): that one is read.
- **A row that names one Defense reads that Defense even when the target cannot use it**, and
  the card and the roll window say so. Through 0.33.0 such a check was read against another
  Defense with nothing said, the one place the system chose a Defense by itself.
- **Nothing is paid until the roll.** A request nobody answers costs nothing; the user's player
  or the GM can Withdraw it before an answer; it lapses when the Combat its user was fighting
  in ends, whatever Combat the GM had on screen; it gives one roll (a roll made after a
  Withdraw, or a second roll made in the same moment from another window, is refused or counts
  for nothing, and says so); and it stands after the user's Opportunity has ended. A Maneuver
  Prepared at three actions stays Preparing until that roll is made, and its Finish posts one
  request at a time: pressed again while the first waits, it says so.
- **A request counts only from its user's side**: the GM, or an owner of the creature using the
  Maneuver. A card with a request's flags from anybody else is no request, so nothing answers
  it, rolls for it or posts a result from it.
- **With no token targeted** the Threshold is typed, as before. One target at a time.
- **An adversary uses a Maneuver on a player's character** from the Use control on its own
  Maneuver (new: it could only be shown before). The adversary pays, and a card, "The Bandit
  uses Trip (Athletics) on Tess", has a Roll Evade and a Roll Guard button for Tess's player
  (one button when the row names one Defense). Tess rolls that Defense against the Bandit's
  Athletics number, which stays the GM's to know. A second card follows, spoken by the Bandit:
  its Trip read from Tess's roll (her Failure is its Success), the Maneuver's result row marked,
  and the APPLY buttons for the GM. With no GM connected when she rolls, a button on her card
  posts the result once one is. A reroll of her card posts a new result, which replaces the old.
- **An adversary against an adversary, or with nobody targeted**: the GM rolls for it, in one
  window that also asks the target's Defense when the row names two (it opens on nothing, and
  asks again until one is chosen). The die's bonus is the adversary's typed number less 10, and
  the public card never prints the other adversary's Threshold. The window answers only for a
  creature no player owns: a target a player owns that is no character (a companion), or an
  adversary used by a player who owns it, goes by the request card, as a character's does.
- **The adversary sheet has a Checks block**: a typed number for each Skill, and for Melee and
  Ranged, and for any other Constellation one of its own Maneuvers rolls (a Combat Style).
  Blank reads as 10. Its Conditions move the number, and the sheet shows the one in effect
  beside the typed one. A Defense on the left of `vs` reads the adversary's typed Defense
  Threshold. An adversary uses only Maneuvers it owns: drag Trip from the compendium
  onto the Bandit to let it Trip.
- **The Maneuver's window** shows the declared check in words, and locks the three check fields
  while a block declares it.

The build warns when `CHECK` sits on a row the system runs itself (Strike, Recenter, Reload,
Pass, Raise a Shield, and Gain Control where the row carries `[RESOLVE gain control]`; since
0.46.0 a Gain Control row whose cell has its own block and a line that sets the Bind, with no `RESOLVE`, is run by its cell) or beside a line that takes the whole use (`MARK`,
`PERMIT`, `SUBORDINATE`), and when the block names a Constellation or a Defense other than the
one the row's Constellation column and Effect read as; it refuses the block on an Activity or
an Endeavor, whose own columns stay the source, and refuses two blocks on one row. A row the
system only pays for another way (Move, whose cost is the drag's) is still used from its row
and does roll a declared check; Rush, Leap and Squeeze select since 0.43.0, so a block on one of
them is rolled by nothing and the build says so. A Maneuver performed as part of another whose
check needs the target to choose is refused when it is used, with the reason.

**The shape is Fantasy Grounds'** (0.16.0; ruling 182; Mike: "I REALLY, REALLY like the
FantasyGrounds effects automation ... can we use syntax substantially similar to this"). Two
layers, as FG has: **feature lines**, blocks in square brackets for what owning the Talent does
(`[TRAIT Human][SIZE Medium][SPEED 6][VIGOR 8]`, `[LANGUAGE Common, Serrovine]`, `[Acrobatics
trained]`, `[POINT Skill]`, `[MANEUVER Steady the Line]`, `[TALENT Weapon Familiarity]`, `[CHOICE
Weapon Group]`, `[AURA 15 allies]`, `[VIGOR opening 12]`, `[SENSES Low-light vision]`), and
**effect blocks**, `[EFFECT ...]`, FG's own wrapper (0.17.0; Mike: "shouldn't ALL of those be
enclosed in Brackets?"), a tag then components separated by semicolons (`[EFFECT CHECK: 1
condition, aid; IF: RANK(Origin >= trained)]`; `[EFFECT DEF: 1 situation, guard; IFT: BLOW; FOR:
self+allies 0; IF: ALLIES(>=1, 0)]`; `[EFFECT IMMUNE: prone; LIMIT: encounter]`; `[EFFECT MARK:
enemies]`; `[EFFECT REROLL: diplomacy; IF: RESULT(critical failure)]`; `[EFFECT IGNORE: terrain,
mud, decking]`; since 0.21.0 `[EFFECT USE: Presence, Origin, aid]`; and since 0.22.0 `[EFFECT
GIVE: 1 situation, chosen; IF: RESULT(success)]` on a Maneuver's row and `[EFFECT ALTER:
Aid.critical-failure; VALUE: nothing]` on a Talent, with the components `UNTIL:` after `GIVE` and
`VALUE:` after `ALTER`). `CHECK`, `ATK`, `DEF`,
`INIT`, `SPEED` and `GIVE` take a signed value and the bonus type (situation, condition, gear) and at most
one descriptor; `USE` takes no value and exactly three descriptors, `ALTER` exactly one; `IF:` is about
the owner or the roll (`RANK(...)`, `SEEN`, `ALLIES(>=1, 0)`, `CLAIM(...)`, `RESULT(...)`), `IFT:`
about the other party or the attack (`TRAIT(Fear)`, `MARKED`, `BLOW`, `MELEE`, `CHECK(intimidation)`),
`FOR:` the recipients and `LIMIT:` the once-a-round or once-an-encounter. The stored rules are the
ones the kinds have had since 0.13.0, so the engine's four hook points are untouched (a fifth,
`substitutions`, came with the `substitute` kind in 0.21.0, and a sixth, `gives`, with the `give`
kind in 0.22.0). **An aura
carries its effect** (0.18.0; ruling 195; Mike: "the Effects should be within the AURA's
brackets"): `[AURA 15 allies; DEF: 1 situation; IF: SEEN; IFT: TRAIT(Fear); LIMIT: round]` is the
ring and what it does in one block, the ring being the effect's `FOR`, so "15 feet, allies" is said
once; a `FOR:` inside the block is refused. A bare effect line in a cell (no `[EFFECT ...]`) and the
`visible` word of `[AURA ...]` are refused since 0.18.0 (both warned in 0.17.0); the 0.13.0 operator
form is refused since 0.17.0, the message naming the document's map from each old operator
(section 9). `AUTOMATION_GRAMMAR.md` is the reference, and **it is in the game**
(0.17.0): the build turns it into the **STARWROUGHT Automation Grammar** journal of the Rules
compendium, one page per section with "At a glance" first (every block and tag with one example),
opened by the **Grammar** button beside any Item's Automation panel and the Effects tab's custom
effects.

**The two Cultures** (0.15.0; rulings 174 to 181). Mike rewrote the eight Culture Talents and asked
how a roleplay-only bonus should be automated; the cells, as `AUTOMATION_GRAMMAR.md` section 5
prints them:

```
Serrovanian        [LANGUAGE Common, Serrovine]
                   [EFFECT CHECK: 1 condition, diplomacy; IF: CLAIM(toward someone who shares your Culture)]
Oathbound          [MANEUVER Oathbound]              (the row: [EFFECT MARK: enemies] / [EFFECT ATK: 1 condition; IFT: MARKED] / [EFFECT DEF: 1 condition; IFT: MARKED])
Contract Literate  [EFFECT SKILL: 2 condition; IF: CLAIM(noticing hidden clauses, traps or altered terms in an agreement)]
Iron Etiquette     [EFFECT DEF: 1 condition; IFT: CHECK(intimidation)]
                   [EFFECT DEF: 1 condition; IF: CLAIM(against a social manipulation other than Intimidation)]
Reacher            [LANGUAGE Common, Reachspeak]
                   [EFFECT CHECK: 1 condition, diplomacy; IF: CLAIM(toward someone who shares your Culture)]
Quick Tongue       [MANEUVER Quick Tongue]           (the row: [EFFECT REROLL: diplomacy; IF: RESULT(critical failure)])
Riverfoot          [EFFECT IGNORE: terrain, mud, decking, loose stone, shallow water]
                   [EFFECT SPEED: 1 situation; LIMIT: encounter]
Broker's Eye       [EFFECT CHECK: 2 situation, diplomacy; IF: CLAIM(when trading)]
                   [EFFECT CHECK: 2 situation, guile; IF: CLAIM(when trading)]
Acrobat            [Acrobatics trained][Athletics trained][Lore trained]
Weaponmaster       [Athletics trained][CHOICE Weapon Group][TALENT Weapon Familiarity][VIGOR opening 10]
```

**A Trained Root** (0.16.0; ruling 186). `[Acrobatics trained]`, FG's own form for a proficiency, is
one Talent Point directed at that Constellation: the wizard shows it as the slot the Background
grants have always been, auto-buys the Root when the Constellation is unopened and offers a deeper
Talent when it is open; `[Lore trained]` is a Lore slot the player names. A Skill point may buy a
Lore.

**Character Effects** (0.16.0; ruling 187; Mike: FG's "Character Effects field ... automated and
shown on the Tracker, or on the Character sheet"). The **Effects** tab (0.17.0; the Overview's
panel through 0.16.0, moved at Mike's word with the tab that had only held Foundry's Active
Effects) lists every effect line the character carries, from Talents, Maneuvers and the custom
effects, each with its As read summary. A line the system applies by itself has FG's three-state
switch **On / Skip / Off**: Skip lets the next application pass and returns to On (spent at the
roll, the Condition write or the Expose that would have used it, never by a card being redrawn,
and on another player's Talent through the GM's client; 0.18.1), Off silences the
line until it is turned back on. A line the system cannot apply by itself, one with `IF:
CLAIM(...)` (the Reacher's Diplomacy toward another Reacher), has instead **Apply to next roll**
(0.17.0; Mike: such a line "should not have an on/off toggle"): pressed, it arms the claim the
Talent row's pin arms, the box comes ticked in the next roll dialog or the bonus joins the next
Threshold read, and the button goes out. **Custom effects** are lines the owner or the GM type in
the grammar on the sheet, bare as FG's field takes them ("ATK: 2 situation; LIMIT: round", "DEF: 1
situation, guard; IF: CLAIM(behind the cart)"), parsed as they are typed (an error shows red and
is skipped, never refused) and acting exactly as a Talent's lines do, with a duration: until
removed, the next roll, or the end of the encounter. The **Grammar** button on the panel opens the
Automation Grammar journal. The combat tracker shows a badge with the count of a combatant's
active effects and their summaries on hover.

- **A claim** (`CLAIM(<text>)`; ruling 174; Mike: "both") is a checkbox in the roll dialog, unticked,
  with the Talent's hint ("Serrovanian: +1 Condition bonus toward someone who shares your Culture.
  Tick it if this roll is one."), on any roll that shows a dialog; ticked, it joins the roll and the
  card names the Talent. The Talent's row on the Constellations tab has a **pin**: armed, the box
  comes ticked in the next roll's dialog, or the bonus is applied to the next Threshold read against
  you (a player attacking you, a Demoralize against your Guard), and the pin goes out when either
  resolves. Nothing is applied unasked and nothing is remembered past one roll. The sheet's
  Threshold tooltip lists the claims and every other rule the position-blind number leaves out.
  Since 0.21.0 a roll the dialog rebuilds (a swap ticked or unticked, a Strike made as part of a
  Maneuver, a Reaction that changes the Defense rolled) keeps the marks of the boxes left ticked;
  through 0.20.1 the rebuild dropped them, so an armed claim was not spent and a custom effect
  lasting one roll was not removed.
- **A mark** (`mark`, `MARKED`; rulings 175 and 176). Oathbound's row has a **Use** control: with
  one enemy targeted it names that creature (said on the Talent's card, "Tess marks Bandit:
  Oathbound"), refused with a notice otherwise, and pays the Talent's cost in an encounter. The mark
  holds while that encounter runs (made outside one, until the next starts). Oathbound's two
  `MARKED` lines then raise the owner's Attack against that creature and the owner's Defenses
  against it: on a Defense roll and the Threshold read the attacker is known; on a Strike the one
  blind die is rolled for every target, so the +1 is added as each pairing resolves, on that
  pairing's card ("Oathbound +1"), and a reroll of the card keeps it.
- **A reroll** (`reroll`, `IF(Outcome=...)`; ruling 177). Quick Tongue's card is any Diplomacy check
  of the owner's that came up a Critical Failure: it carries a button ("Quick Tongue: reroll") for
  the owner and the GM, which pays the Talent's cost in an encounter, throws the same die again with
  the same modifiers, supersedes the first card and posts the new one saying what rerolled it and
  that its Requirements (a settlement, once a month) are the table's. Attack and Defense cards keep
  their own Reroll button.
- **A check against a Threshold** (`AGAINST(<Constellation>)`; ruling 179). Iron Etiquette's first
  line reads when the check read against the owner's Defense is an Intimidation check: a Maneuver
  whose check names a Defense (Demoralize against Guard), used with one target, now reads that
  target's live Threshold (the number printed for a character target or a GM roller, withheld for an
  adversary as the attack flow withholds it) instead of asking the player to type it, and the
  target's `AGAINST`, `MARKED` and armed claims fold in. Demoralize, Feint and Talk Them Down are
  rows Mike has not enabled, so a world Item exercises it today.
- **Terrain** (`ignore: Terrain`, `Speed`; rulings 178 and 181): section 2, Terrain on the map.
  Riverfoot's first Move each encounter reaches 7 feet on a Speed of 6, said on the move's card.

**The Culture step and the cards** (0.15.0). Every wizard card that stands on a Root Talent
(Bloodline, Culture, Calling, Combat Training) prints that Talent's **Description** in italics
above its Effect ("Others take heart from your presence, drawing courage from you and the example
you set." over the Rally Aura), and the Culture step has the Lore panel the Ancestry step got in
0.13.0, from the `Serrovane Lore` and `Kestrel Reach Lore` sheets, its cards chipped with the
Culture's languages and Key Attribute. The Culture chassis Item carries the Lore on its Description
tab, its languages, its traits and the root Talent's Effect as its Special Ability (ruling 180). Kinds are added one at a time with Mike, each with its engine hook, its test, its section
in `AUTOMATION_GRAMMAR.md` and its docs. A Talent's Effect is prose the sheet displays (section 9)
until a kind reads it. The design record is `automation-plan.md` in the project root; **the
grammar's reference is `AUTOMATION_GRAMMAR.md`**, written for the person typing in the cell and kept
current with every change to the code (the build fails when a kind or an operator it knows is not
named there).

**The cell** (ruling 164). One rule per line: `<kind>: <arg>, <arg>, ... [, <OPERATOR>(...)]`, the
kind's positional arguments comma-separated, then any operators in capitals with their contents in
parentheses; blank lines ignored, a `#` line a comment, case never mattering, one trailing period
tolerated. The operators mean the same thing in every kind, and a kind refuses one it has no use
for by name: `IF(<Constellation>=<Rank>)` (the owner's rank; `>=` and `<=` read too; `Origin` the
pooled rank; `IF(Rank=Untrained)` the roll's own rank, Handling included), `FOR(<Who>[, <N>ft])`
(who receives it: `self`, `allies`, `enemies`, `all`, `self+allies`, within a range of the owner),
`WHILE(<Who><op><N>[, <N>ft])` (how many stand around the owner), `AGAINST(<Threat>)` (only when
answering a Blow, Blast, Blight or Beguilement, or a `Melee` / `Ranged` Blow), `FIRST(round)`,
`ONCE(encounter)`, `DIFFERENT`, `VISIBLE`, and since 0.14.0 `SEEN` (only for a recipient who can
see you: line of sight between the token centres against sight-blocking walls, the seer not
Blinded, your token not hidden nor you Hidden or Undetected; ruling 170; since 0.48.0 asked of
the two creatures, so you are seen by one and not by another) and `IF(Trait=<Trait>)`
(the attack answered carries that trait, a weapon's, an adversary attack's or a spell Talent's,
matched on its first word; no closed list, and the build warns on a trait nothing shipping carries,
ruling 171). The level-1 Human, written in it:

```
Humanity            [TRAIT Human][SIZE Medium][SPEED 6][VIGOR 8]
                    [EFFECT CHECK: 1 condition, aid; IF: RANK(Origin >= trained)]
Driven              [POINT Calling]
Quick Study         [POINT Skill]
Stubborn Footing    [EFFECT IMMUNE: prone; LIMIT: encounter]
Close Ranks         [EFFECT DEF: 1 situation, guard; IFT: BLOW; FOR: self+allies 0; IF: ALLIES(>=1, 0)]
Versatile Human     [POINT Opening]
Jack of All Trades  [EFFECT SKILL: 1 situation; IF: RANK(roll = untrained)]
Torchbearer Human   [AURA 15 allies; DEF: 1 situation; IF: SEEN; IFT: TRAIT(Fear); LIMIT: round]
Steady the Line     [MANEUVER Steady the Line]         (its Effect: @Maneuver[Steady the Line])
```

**The chassis is written on the Root** (0.16.0; ruling 183). Humanity's `[TRAIT Human][SIZE
Medium][SPEED 6][VIGOR 8]` and the Serrovanian's `[LANGUAGE Common, Serrovine]` are where the
Ancestry's and the Culture's facts live now; a Calling's `[VIGOR opening N]` is its Opening Vigor
and `[Athletics trained]` its free Training. **Since 0.40.0 the Root's blocks are the only
source** (Mike: "Maintaining _Tree Index is an unnecessary recordkeeping task"; ruling 403): no
workbook has a `_Tree Index`, so the columns that once carried these facts are read by nothing,
an Ancestry's Root with no `[VIGOR n]` stops the build, and a missing `[SIZE ...]`, `[SPEED n]`
or `[LANGUAGE ...]` is a warning. The tree sheets' Choice and Free Talent columns are retired:
read with a warning, and a disagreement with the Root's block fails the build. The pipeline's
step `assets/parse_rules.mjs` parses
every cell once and carries the Root's blocks into the records the web app, the compendium docx
and this system's chassis Items read, so every consumer sees one source and the converter still
holds no grammar. On the character, any owned Talent's feature lines are read live: a `[SPEED +1]`
lengthens the Move, a `[TRAIT X]` joins the header's chips, `[LANGUAGE X]` and `[SENSES X]` join
the lists, so a Talent that adds a trait or a language works without the wizard.

**Talent Maneuvers** (0.16.0; rulings 184 and 185; Mike: the Talent "only adding the Maneuver").
A Talent that says "You gain the X Maneuver" carries `[MANEUVER X]`, and X is a row of the new
"Talent Maneuvers" sheet of `data/actions_maneuvers.xlsx` with its own Cost and Automation (Steady the Line
❶↺ `IMMUNE: expose; FOR: allies 0`; Oathbound ❶ `MARK: enemies` with its two `IFT: MARKED` lines;
Quick Tongue ❶↺ `REROLL: diplomacy; IF: RESULT(critical failure)`). When the Talent lands on a
character (dragged onto the sheet, picked in the wizard, or refreshed by Sync content, after which
the GM's client grants at the next load) the Maneuver is copied from the Actions compendium onto
the character, flagged with the Talent, and listed on the Actions tab under **From your Talents**,
used from there with its own cost; it leaves with the Talent. The Talent's Effect carries
`@Maneuver[X]`, which every reader (the web app, the docx, the Talent Item, the wizard's card)
replaces with the Maneuver's block: name and cost, Trigger, Requirements, Effect. The Expose widget
now offers Steady the Line from the Maneuver, which the passive Talent of 0.15.0 never reached.

Torchbearer Human's one block is the Rally Aura of Mike's 2026-11-05 text ("The first time each
round an ally within 15 feet who can see you defends against an Attack with the Fear trait, they
gain a +1 Situation bonus to that Defense check"): the ring, and every Defense of an ally within it who can
see the Torchbearer, against an attack carrying Fear, once a round per ally, on the Defense roll
the ally makes against an adversary and on the Threshold a player attacker rolls against alike.
Nothing in the data carries Fear yet, so it fires when the first Fear spell or attack is authored.

**The `bonus` kind** (0.10.0; rulings 121 and 164). `bonus: <±N>, <Type>, <Target>`: the value
signed (`0` refused), the Type Situation, Condition or Gear (the retired words and untyped refused
by name), the Target a Constellation or a Maneuver as the book prints it, or one of the words
`Defenses` (all four), `Checks` (every check that is not an attack or a Defense, an Initiative
rolled with a Constellation among them), `Attacks`, `Initiative`; a Lore is refused. The 0.10.0
form (`+1 Condition to Aid if Human is Expert`) is retired and refused with the new shape; an
owned copy still carrying a 0.10.0 rule is read as it was. Stacking is v4.21's: one Talent is one
circumstance (`source`), two Talents' add.

**A bare `CHECK` is every roll, and `SKILL` is the narrow word** (0.36.0; rulings 366 to 371;
Mike: "Can't CHECK include ALL rolls/thresholds, but ATK and DEF just mean attack checks and
defense checks respectively?"). `[EFFECT CHECK: -N condition]` with no target reaches every roll
and Threshold: Skill checks, Initiative, attacks, Defense rolls and Defense Thresholds, for a
character and for an adversary. `[EFFECT SKILL: 1 situation]` reaches what a bare `CHECK` reached
through 0.35.1: the checks that are no attack and no Defense, and an Initiative rolled with a
Skill. It never reaches a check or an Initiative rolled with a Defense's Constellation, so not
the default Initiative (which rolls Awareness) and not an adversary's. `ATK` and `DEF` are
attacks and Defenses. `CHECK` with a target is unchanged. Contract Literate's and Jack of All
Trades' cells are printed in this file with `SKILL`, as they are to be written from this
release; the workbooks say `CHECK` until Mike changes them, and the shipped copies keep the
narrow meaning meanwhile.

- **One Talent or Condition counts once on a roll** (ruling 367): of its lines that reach the
  roll, the strongest bonus and the strongest penalty. `CHECK: -1` beside `DEF: -2` gives
  Defenses -2 and everything else -1. Through 0.35.1 two lines to different targets that
  reached one roll both counted. An attack's card lists the lines that counted. A line that is
  set aside still uses up what it carries: its `LIMIT` counts as used, and a ticked claim weaker
  than a standing line of the same Talent is spent for nothing.
- **A line keeps the meaning it was read with** (ruling 369) until its cell is parsed again: a
  content build (a Talent's or a Maneuver's cell), the Conditions build (a Condition's row), a
  change to the text in a world Item's Automation box (saving another field of the Item does
  not), or a change to a custom effect row's text or label. **Sync content never parses a cell**:
  it writes the rules the build parsed (through 0.35.1 the client parsed the text again for
  every Item the sync wrote, which under a changed grammar would have changed one character's
  copy and not the next). A line read before 0.36.0 says "to Skill checks" on its sheet, which is
  what it does.
- **A Condition may raise what a thing costs** (0.37.0; rulings 375 to 384; Mike, of the Heedless
  row: "how should we automate Heedless?"). The `cost` kind, on a Condition's row alone:
  `[EFFECT COST: 1; IF: TRAIT(Concentrate)]`. While a creature has the Condition, a Maneuver that
  carries the trait costs that many more actions: ⓿ becomes ❶, ❶ becomes ❷, and a cost that
  reaches three is Prepared, by the book (Mike's choices). Recenter, which carries Concentrate,
  costs ❷ from its button, its row and the Macro. A row with a range asks which version, each
  button saying the version and its price ("❶ for ❷"); a row's results by cost (`IF: COST(n)`)
  read the version, never the raised price. The spend says why ("Seek ❷ (Heedless +1)"), as do
  a Maneuver's own card, the Prepared card and Recenter's; an adversary's spending is never
  announced, so its reason is on its Maneuver's card, or beside the cost on its check's card.
  On the Maneuvers tab and on an
  adversary's sheet a raised row wears "+1" beside its cost, with the reason and the price on
  hover, and a row that can no longer be paid for is left out or dimmed; both sheets' Recenter
  buttons show the raised cost. One Condition counts once; two add. Nothing is paid outside an
  encounter; with the tracking setting off the tab's rows pay nothing and wear no mark, and
  Recenter still pays its raise.
- **It reaches everything that costs actions** (0.53.0; rulings 608 to 615; Mike: "Heedless'
  extra action should always apply to all maneuvers with the Concentrate trait", and of the
  things that are no rows, "build them all now"). While Heedless:
  - a row whose line acts when it is used costs one more (Mark Prey ❶ becomes ❷);
  - a row that performs other Maneuvers or parts costs one more **once**, whether the row, what
    it performs, or both carry the trait (Well-Read ⓿ becomes ❶; Mike: "either one, once");
  - a Reaction row, and a row paid from a card's button, cost one more;
  - a Strike with a weapon that carries the trait costs one more: a Quick Strike ❷, and a
    Focused Strike three, so it is Prepared and Finished at the next Opportunity;
  - a Cast of a spell that carries the trait: a Quick Cast three, so it is Prepared;
  - a Reaction or a Posture in the Combat window whose Talent carries the trait: a ❶↺ Reaction
    ❷, and a ⓿↺ Posture ❶;
  - a drag whose row carries the trait: one more for each Move, Step or Crawl charged, and once
    for a selected Rush, Leap or Squeeze, which is Prepared when it is selected if its price
    reaches three;
  - Raise a Shield, the visor, Reload, a draw or a stow and Gain Control, by their rows' traits.
  The raised cost is shown before it is paid: the "+1" beside a row, beside a weapon's Strike
  pills and a spell's Cast buttons, "costs ❷" on the roll window's Strike kinds, beside each
  answer in the Combat window, and "+1" on the ruler. The spend's card says why. An attack keeps
  the kind's own glyph ("Quick Strike ❶ (Shortsword; Heedless +1)"), and an attack cancelled
  before any die gives back what was paid. Never raised: Pass, a Riposte, a part of a row at its
  own door, an adversary's Reactions. Outside an encounter nothing is paid, so nothing is raised.
  With "Track the six-action round" off, rows paid from the tab, drags, a selected Rush, Leap or
  Squeeze, Reload and Gain Control pay nothing and wear no mark; a Strike, a Cast, a Reaction, a
  raised shield, the visor and Recenter pay either way. **At the table today this changes Mark
  Prey, Well-Read and the new Aim**: nothing else that ships carries Concentrate outside the
  plain rows.
- **A Condition may take a Defense away** (0.38.0; rulings 385 to 392; Mike: "Grabbed currently
  is hard-coded to 'cannot Evade' ... I would like to make that an automation grammar to prevent
  the use of a Defense"). The `cannot` kind, on a Condition's row alone: `[EFFECT CANNOT:
  evade]`, one Defense to a line, nothing after it. Whoever has the Condition cannot answer an
  attack, or a Maneuver's check, with that Defense: the Combat window disables it, the
  coordinator refuses it, no Reaction or Posture is offered on it, a request card's button for
  it is disabled, and both sheets strike its name through. A Condition that counts as another
  inherits its line (Restrained counts as Grabbed), and the Condition named is the one the
  creature has. THE ROW IS THE WORD: with no line Grabbed takes no Defense away, and the build
  warns of a sheet in which nothing takes Evade away while Grabbed or Restrained. The code's
  old rule stands only for a Condition no row describes.
- **A Condition may forbid movement, or hold a creature to a few Maneuvers** (0.45.0; rulings
  488 to 502). On a Condition's row alone: `[EFFECT CANNOT: move, step, rush]` (kinds of
  movement; `movement` is all six; a Defense stays on a line of its own) and `[EFFECT MUST:
  escape]` (the `must` kind, the thirty-second, with no hook: the only Maneuvers the creature may
  use, Pass always allowed). As read: "cannot Move, Step or Rush", "may use only Escape (and
  Pass)". A forbidden drag is refused; a forbidden use is said and goes on; a `MUST` also takes
  Reactions and Postures away (section 5). A Defense and a kind of movement on one line, a word
  that is no kind, a name that is no Maneuver and a Constellation are each told what to write.
- **A Condition may make cover better** (0.47.0; rulings 516 and 524). On a Condition's row
  alone: `[EFFECT COVER: +1]` (the `cover` kind, the thirty-third, with no hook), a whole
  number of grades, 1 to 3, with nothing after it. As read: "the cover the creature has is 1
  grade better". It raises cover the creature has against an attacker and makes none (section
  2, Cover on an attack). On a Maneuver's row the line is told where it is read, and the line
  that puts the Condition on; a grade by its name, a step of 0, a step downward and a
  component after it are each told what to write.
- **Who perceives whom, in the grammar** (0.48.0; rulings 539, 543, 544 and 558). No kind is
  new. Four `RESOLVE` words on a Maneuver's own row, `seek`, `hide`, `sneak` and `point out`:
  the row stays a plain row to the payment, the count and the roll, and is then settled against
  every creature concerned. One condition on a Condition's row whose Takes is X, `IFT: X`, the
  creature the Condition is about. `IF: EFFECT(hidden)` and `IFT: EFFECT(hidden)` (and
  `concealed`, `undetected`) are asked of the two creatures of the roll, and take no `mine`.
  `[VISIBLE concealment or cover]` reads the map; the words `hidden`, `undetected` and
  `concealed` after `VISIBLE`, bare or after `with`, always answer "cannot tell", so the tab
  never says a Hide worked, and the build warns that such a block never takes its row off
  the tab. `[SENSES low-light vision]` and `[SENSES darkvision]` are read by the light (a
  list is parted at a comma, a semicolon, a slash, `&` and `and`). And the Conditions sheet
  has a column, `X counts as`. `IFT: X` on a Talent, with parentheses, after `IF:` or on an
  `INIT` line, `mine` beside a state, two of the three states for one side of a line,
  `EFFECT(observed)`, and `-N` beside `IFT: X` are each refused, and a message offers a line
  only where that line reads. What a pair gives is modifiers and nothing else: a `CANNOT` or
  `COST` line on one of the three rows acts only while the Condition is a status on the
  token, and the Conditions build says so.
- **Each roll takes an every-roll line once.** It is folded into each Defense's number on the
  sheet, so a Defense roll, a Defense rolled as a check (the Wind roll, a Recovery) and an
  Initiative rolled with Awareness carry it through that number and never again. This settles
  the open question of whether a bonus to every check reaches a Defense rolled as a check.
- **A claim on a bare `CHECK`** is offered in every roll window, attacks and Defense rolls
  included, and an armed one is spent by the next roll or Threshold read (ruling 371).
- **The weapon row's number** counts a Talent's standing line that reaches attacks, as the die
  does; **an adversary's "in effect" hints** list what counted, one line for a Condition.
- **Ten minutes' rest lowers Fatigued by 1** (rulings 372 to 374; Mike, of his reworded Fatigued
  row: "Yes, plan it", folded into this release). A night's rest still ends it. One press is one
  stretch of ten minutes. So Wind checks start again after one rest from Fatigued 3, and the
  party's Travel lock takes thirty minutes to lift from there.

**Where the number shows.** A bonus to a Constellation is applied wherever that Constellation's
modifier is assembled: the roll dialog's terms and total, the card's modifier lines (labelled with
the Talent's name, "Humanity +1", and with the owner's when it is another token's Talent,
"Torchbearer Human (Tess)"), the Skills grid, the Relevant Check picker, an Initiative rolled with
it (ruling 111). A bonus to a Defense is folded into the Defense at prepare when it depends on
nothing but the character, so the sheet's Threshold, the grid, the Defense roll and an Awareness
Initiative move together, once; a bonus that depends on **where the tokens stand, on the Threat
answered or on the round** (`FOR` reaching others, `WHILE`, `AGAINST`, `FIRST`, `ONCE`) is read
where those are known and nowhere else (ruling 167): the roll, the Combat Prompt's preview, the
coordinator's reveal and resolution, so Close Ranks' +1 Guard against a Blow with an ally adjacent
and Torchbearer's +1 on an ally's first Defense of the round land on the prompt and the card and
not on the sheet, whose Threshold tooltip says so. `FIRST(round)` and `ONCE(encounter)` are
remembered on the recipient (`flags.starwrought.rules`) by the client that resolved the roll, never
by a preview; outside an encounter they apply every time. Allies and enemies are by token
disposition as Support counts them; ranges edge to edge and, since 0.42.0, body to body (an ally
10 ft overhead is 4 ft away, not adjacent), `0ft` adjacency. A bonus to a Maneuver is
applied when the roll is made from that Maneuver's Item and otherwise **offered** unticked in the
roll dialog ("Humanity: Aid"; ruling 122), never on an attack, a Defense or an Initiative. Since
0.21.0 (ruling 222) it is applied as well when that Maneuver's check is rolled with a Defense
Constellation from the Maneuver's Item: an Aid made with Awareness carries Humanity's +1, which was
lost through 0.20.1, because a Defense rolled as a check rolls what the sheet folded into the
Defense, and the sheet could never have folded in a bonus that belongs to a Maneuver. Nothing else
moves on that roll: a bonus to the Defense itself is counted once as before, a bonus to Skill checks
(`SKILL`) stays out of it (a claimed `SKILL` line is still offered in that roll's window, the one
thing that is), and no other offer is drawn there. Since 0.36.0 a bonus to every roll (a bare
`CHECK`) does reach a Defense rolled as a check (Wind, Recovery, a Search), once, through the
Defense's own number. Adversaries roll flat, and of a Talent's lines nothing reaches them.

**The `grant` kind** (0.13.0; ruling 168). `grant: <N>, <Scope> [, DIFFERENT]`: Talent Points at
creation, the Scope Opening (a Root of a Constellation not yet opened), Calling, Skill, Lore,
Defense, Combat Style or Comet (anywhere you qualify), `DIFFERENT` putting several in different
Constellations. The wizard reads it as it read the Grants column (section 1, Granted points); the
column is retired, read one release with a warning.

**The `aura` kind** (0.13.0; ruling 168). `aura: <N>ft, <Who> [, VISIBLE]`: the ring on the map
the Aura column drew (section 2, Auras), about allies, enemies or all, pinned by default with
`VISIBLE`. A drawing and nothing more: what happens inside it is the Talent's other lines. The
column is retired; a sheet that still has it keeps working, and a row with both is a converter
error.

**The `prevent` kind** (0.13.0; ruling 165). `prevent: <Effect>`: a Condition by name, or `Expose`,
does not land, on you by default and on others with `FOR`. A Talent without ↺ acts by itself: when
a Condition would be set on the body (a Posture's Prone at the reveal, the final Legs Wound, the
token palette, the Effects tab) the system skips the write and posts one card naming the Talent
("Stubborn Footing: Tess is not Prone"), once an encounter for Stubborn Footing. A Talent with ↺ is
offered as that Reaction where the effect would land: the Exchange card's Expose widget lists every
Reaction Talent on the scene that reaches the body a Stop would Expose ("Steady the Line ❶↺
(Wren)"), the Talent's owner presses it, pays its cost from their six, and the card says "It
Exposes nothing" and offers the Expose no more. Pressed **after** the defender picked the Zone (the
order at most tables; Mike, 2026-11-05), it closes the Zone this card Exposed and the card says so
("The Arms Zone is closed again"; 0.14.0, ruling 172): the card remembers which Zone it Exposed on whom
(the GM's client writes that on the relay path, the card's author otherwise), the body's owner
closes it or asks the GM's client to, and with no GM connected the Exposed stands, said in a
notice. A Zone Exposed by anything but that card is never touched; the widget shows "Exposed in
the Arms" in place of the select once a Zone is picked, with the Reaction buttons still there.
Since 0.35.0 the kind reads a third form on a Condition's row, `[EFFECT IMMUNE: TRAIT(Visual)]`
(section 5, Immunity to a trait); a Condition after `IMMUNE:` is still a bare word.

**The Relevant Check Maneuver** (0.10.0; ruling 123). A Maneuver whose check is enabled with no
Constellation chosen is a Relevant Check: using it opens the Relevant Check picker with the
Maneuver's name as the roll's label and the Maneuver itself behind the roll, so Aid's roll is Aid's
and a `bonus ... to Aid` is applied to it rather than offered. The build sets this on a sheet
action whose Effect says "Relevant Check" and names no check, and Aid ships with it set since Mike
enabled its row in `data/actions_maneuvers.xlsx` on 2026-10-03, so an Aid used from the Maneuvers tab opens
the picker and the roll's card reads "Aid". The Item sheet's "Rolls a check" panel says so under
its fields.

**The `substitute` kind** (0.21.0; rulings 215 to 222; Mike, 2026-11-10: "Replacing the
Constellation AND the Attribute bonus for a check with something else"). `[EFFECT USE: <Attribute>,
<Constellation>, <Maneuver>]`, exactly three descriptors (ruling 215): the Attribute the check is
made with (`might`, `agility`, `wits` or `presence`), the Constellation whose Proficiency Bonus is
borrowed (the Origin, a Skill, a Defense), and the Maneuver whose check is swapped, by the name the
action sheets print. `same` in the first or the second place keeps "the term this check would use
without this line", so `USE: same, Origin, aid` borrows the Proficiency alone and `USE: Presence,
same, aid` the Attribute alone; `same, same` is refused. The components are `IF: RANK(...)` and
`LIMIT:`. The example is Cooperative Instinct: "When you Aid, you may use Presence + Origin
proficiency in place of the Attribute and proficiency normally used for that Aid check", written
`[EFFECT USE: Presence, Origin, aid]`, which the Item sheet reads back as "may use Presence + Origin
proficiency on checks to Aid". That Talent is on the Human sheet Mike is still writing by hand, not
a shipped one: 0.21.0 carries the kind alone, no shipped cell uses it, and the pack content did not
move.

A substitution replaces the roll's two base terms, the Attribute Bonus and the Proficiency Bonus,
and nothing else (ruling 216): the roll stays a check in its own Constellation, so the Flare
preselection, Load Strain on Stealth, bonuses to that Constellation, rerolls and the road-roll
memory are untouched. The rank the roll records, and that every other rule's `IF: RANK(roll ...)`
reads, is the rank rolled, so the borrowed Constellation's when a swap stands (ruling 217): Jack of
All Trades' +1 on an Untrained roll does not join an Aid made at a Trained Origin, as Mike's prose
for it says (its +1 "does not apply to ... a check receiving a substituted proficiency bonus"). On
the `USE` line itself `RANK(roll ...)` is the check's own rank, before any swap. Aid's "master with
the check you attempted" is read at the rank rolled, which the card prints.

**What the player sees** (ruling 218; Mike, 2026-11-10: "I like you recommendation of offering it,
ticking it by default when it is a better pair"). On a check rolled from the Maneuver's own Item
the roll dialog has a row for the swap, a checkbox above the other offers: "Cooperative Instinct:
Presence and Origin (Trained) in place of Wits and Crafting (Untrained)", with the signed
difference it makes to the total beside it. The box comes ticked when the swapped total is strictly
higher; a tie or a loss is offered unticked. "Better" is judged on the whole assembled total, not
on the two base numbers, because another rule may read the rank. The terms and the total above
follow the box as it is ticked and unticked, and one swap stands on a roll: where two are offered,
ticking one unticks the other. The other offers follow it too: a claim that reads the roll's rank
(`IF: RANK(roll = untrained); IF: CLAIM(...)`) is shown under the terms it is offered on and
hidden under a swap that borrows a Trained rank, and a ticked row counts only when the roll is
made the way that offers it. With no dialog (Shift-click) the default applies, and Skip or Off on
the Effects tab is how to decline there. The card's rows read the terms rolled ("Presence +2",
"Origin (Trained) +3") and a note says what was replaced: "Cooperative Instinct: Presence and
Origin (Trained) in place of Wits and Crafting (Untrained)." The card's flags keep the record
(`flags.starwrought.substituted`: the swap's key, the Talent's name, the Attribute, the
Constellation borrowed with its name and rank, and `from`, the Attribute and the Constellation with
its rank that the check would have used), the Attribute rolled (`flags.starwrought.attribute`) and
the rank rolled (`flags.starwrought.rank`), and a reroll of the card keeps the note. In the
Relevant Check picker a row whose number includes a swap is marked with an asterisk, and one hint
line under the list names the Talent. On the Effects tab a `USE` line is listed with On / Skip /
Off like any effect line. A `LIMIT`, and the removal of a custom effect lasting one roll, are spent
only when that swap is the one rolled.

**What it never touches** (rulings 219 and 220). A swap is offered only from the Maneuver's own
Item (Mike, 2026-11-10: "Only from Aid"): a check made without that Item is offered nothing, where
a `bonus` to a Maneuver would be offered unticked. The check a `USE` names is a Maneuver; a
Constellation, a Defense, a scope word (`Checks`, `Defenses`) and a Lore are refused in the cell,
each with its own message. Checks only, characters only: never a Strike, a Cast, a Defense roll, a
Threshold read or an Initiative, and an adversary rolls flat. What is not built is listed in
section 9. Fixed on the way, with no ruling: a line that begins with the kind's own name
(`substitute: Presence, Origin, aid`) is told that the word is the kind's name and that its tag is
`USE`, with the line to write, rather than that it "is a feature"; and a tag typed without its
colon (`use Presence, Origin, aid`) is told about the colon.

**The `give` and `alter` kinds** (0.22.0; rulings 223 to 230). Mike, 2026-11-14, of two Human
Talents that change Aid: "Do we have automation grammar that allows for this?" It did not, because
Aid's own result was prose on the card. So a Maneuver's row now says what each result of its check
**gives another character**, and a Talent changes one property of that. On Aid's row, five lines:
`[EFFECT GIVE: 1 situation, chosen; IF: RESULT(success)]`, `[EFFECT GIVE: -1 situation, chosen;
IF: RESULT(critical failure)]`, and three for a Critical Success, +2, +3 "if you're a master with
the check you attempted" and +4 if legendary, told apart by `IF: RANK(roll ...)`, the rank rolled.
`chosen` means the Constellation is named when the result is given; a Constellation by name fixes
it. On a Talent: `[EFFECT ALTER: Aid.beneficial-duration; VALUE: recipient opportunity 2]` (Patient
Assistance: "the Situation bonus provided by your Aid lasts until the end of the recipient's second
upcoming Opportunity") and `[EFFECT ALTER: Aid.critical-failure; VALUE: nothing]` (Sure
Assistance: "A critical failure on your Aid check grants no penalty to your ally"). The Item sheet
reads them back as "gives a +1 Situation bonus to the next roll with the Constellation chosen, on a
Success, until the giver's next Opportunity", "Aid's results that give a bonus last through the
recipient's second upcoming Opportunity" and "Aid's Critical Failure gives nothing". Those cells are
on sheets Mike is still writing by hand: 0.22.0 carries the kinds alone, no shipped cell uses
either tag, and the pack content did not move.

**What the player sees** (rulings 226 and 227; Mike: "A button on the card", "Named separately").
The aider may target the ally, then uses Aid as before; the picker and the roll dialog are
unchanged. The card posts with its degree, and for the aider's owner and the GM it carries **Give
Wren +1 to Crafting** when one character was targeted, with **Other...** beside it, or **Give the
result...** when nobody was. Other and Give the result open a small dialog: who gets it, and which
of that character's Constellations it is for, opening on the one the aider rolled (a Lore of the
recipient's own is in the list). Nothing is given until the button is pressed. Pressing it puts one
line on the ally's Effects tab, under **Pending results**: "Aid from Tess: +1 Situation bonus to
the next Crafting roll, until Tess's next Opportunity", and posts a card, spoken by the aider:
"Tess gives Wren a +1 Situation bonus to the next Crafting roll, until Tess's next Opportunity."
On the check's card the button gives way to "Given to Wren: +1 Situation to Crafting", on every
client. The ally's next roll with that Constellation lists "Aid from Tess +1" among its modifiers,
and the line is gone: a check, a Maneuver's check, an attack, a Defense roll, an Initiative. A new
Aid result replaces one still pending, whoever gave it (Mike's sheet: one pending per recipient),
and the give card says so. With Patient Assistance the bonus reads "through Wren's second upcoming
Opportunity" and the card adds "Changed by Patient Assistance". With Sure Assistance a Critical
Failure's card has no button and says "Sure Assistance: a Critical Failure gives nothing"; it is
still a Critical Failure, and still offers a Flare. A check rolled against no Threshold has no
degree, and its card says there is nothing to give. A reroll offers the result of its own degree.

**What it never touches, and when it ends** (rulings 224, 227 and 228). A pending result is used
by a ROLL. It is never part of a Threshold on the sheet, in the Combat Prompt or on the attack
card, and a Threshold read neither carries it nor uses it up: a pending bonus to Guard helps the
ally's Guard roll against an adversary and does not change the number another player's attack is
read against. Unused, it goes when its window closes: as the aider's next Opportunity begins, or
with Patient Assistance as the second of the ally's upcoming Opportunities ends (an Opportunity
already running when the button is pressed is not one of the two), and always with the encounter.
The window is counted from the press, so press the button when the Aid is made. Outside an
encounter a result lasts until it is used, replaced or removed, and a result given in one
encounter is not applied in another. Recipients are characters, never the aider; an adversary
holds no such line. Removing a pending result by hand is the GM's, from the bin on its line of the
Effects tab. One client writes a give, the GM's when a GM is connected, else the recipient's own
player's, so two presses of one card are served in turn and the second is told it was already
given; with neither connected nothing is given and the presser is told. A roll its roller may not
read (a blind roll) shows that roller no button. The tracker's own Initiative die does not read a
pending result: roll Initiative from the sheet or the party's grid to use one. A lone fighter's
step to itself, when nobody else has an action left, counts as an Opportunity ending and the next
beginning. A `GIVE` line on a copy of a
Maneuver the character owns and an `ALTER` line on a Talent have On / Skip / Off on the Effects
tab, and a Skip is spent only by a roll whose degree the line changes; a reroll that lands on
that degree spends it then. Where two Talents change one Maneuver, the more particular property
stands (`beneficial-duration` over `duration`), and of two changes to one property the later
line. What is not built is listed in section 9.

**The `permit` kind, and a Maneuver's own Move** (0.24.0; rulings 239 to 244). Mike, 2026-11-14,
of the Human's Coordinated Footwork: "would you recommend changing the effect of this Talent, or
programming in the additional automation grammar?" Neither, until Move Together itself was
automated: nothing of it was, and the one thing that bit in play was that the ally's drag on your
Opportunity is off-turn and waited for the GM. His reply: "Plan it." So a Maneuver's own row may
say that using it lets another creature Move, and a Talent may change how that Move is read:

```
Move Together ❶        [EFFECT PERMIT: move; FOR: allies 0; LIMIT: round]
Coordinated Footwork   [EFFECT ALTER: Move Together.movement; VALUE: step]
```

- **Using it.** Target the ally and use Move Together from "From your Talents". Nobody targeted,
  yourself and a target who is not an ally are refused with a notice and nothing is paid. A
  second use in the round was refused through 0.43.0; since 0.44.0 it goes on, pays and permits
  again, and is said on a "Past its limit" card, as every limit is (Mike: "Say it and go on").
  Its round is counted from the use. One use stands at a time: used again in the same
  Opportunity while a Move of the first use is still to be made (the first ally's, or your
  own), the second takes the first's place, that Move is lost, and the card says so. An ally who is not adjacent, has no action left, is unconscious or is not
  in the encounter is warned about on the card, and it still happens (Mike: "Warn and go on").
- **You pay at the click** (Mike: "Pay at the click"), on the Maneuver's own card. Your own next
  drag in that Opportunity is the Maneuver's Move: free, up to one Move; a longer drag pays for
  the rest. The move's card reads "1 Move(s), 0 action(s)" and says it was paid for.
- **The ally drags with no request to the GM** and pays ❶ of its own. If the GM drags the ally's
  token, it counts the same. It is one drag: a second drag, a Strike, any other Maneuver off-turn
  still asks the GM, and an approval the ally already holds for something else is not used up.
  If the ally never moves, it pays nothing.
- **A Move, however short** (Mike: "A Move, unless the Talent"). A drag made as part of the
  Maneuver is never read as a Step, so it can draw an Intercept, and never as a Rush. With
  Coordinated Footwork a drag within half Speed is a Step for either of you: ❶ as before, nothing
  provoked, no difficult terrain; a longer drag is still a Move.
- **Where the ally ends.** When the ally ends farther from you than the Maneuver asks ("It must
  finish adjacent to you"), its move's card says so. Said, not enforced.
- **It lasts that Opportunity.** One record on the user names both tokens; the other client reads
  it, so nothing is written on the ally but "I have moved for this one", and nothing is relayed.
  The record is taken off when that Opportunity ends: the turn moves on (forwards, or back by the
  GM's Previous Turn), the last fighter with actions steps to itself, or the encounter ends. So a
  Move you did not make is not waiting for you later in the round. Two fighters may permit the
  same ally in one Opportunity, and it moves once for each.
- **You must be in the fight.** With a Combat on screen that your character is no part of,
  nothing is paid, recorded or limited. An ally who is not a fighter in it is warned about, and
  its drag is free and unpriced, as any drag of a token outside the tracker.
- **Skip on Coordinated Footwork's line** (the Effects tab) makes the drags plain Moves that
  once, and is spent by the use; Off leaves them Moves until it is switched back.
- **The ruler agrees**: it prices the drag through the same helper as the charge, so a short drag
  reads as a Move, the Move already paid is not painted red when you have no action left and is
  labelled "paid", and the one-Move cap is shown for the ally's drag too.

Mended on the way: a bent drag (a Ctrl-click waypoint, or a path a region splits) arrives as
several pieces, and the "already charged" test ran after the Opportunity gate; so the second
piece of a drag the GM had approved off-turn found the approval spent, asked the GM again and was
refused, leaving the token at its first waypoint, already charged for the whole path. The test
runs first now. The GM's approval of an off-turn drag is spent when the drag stands, so a drop the
one-Move cap refuses, or a twitch under half a foot, no longer uses it up. And a Talent or
Maneuver with a use rule (Oathbound) says its spend on its own card, in place of a second card,
passes the Opportunity gate after its rules have had their say (a refused use spends no
approval), and honours "Track the six-action round".

**The `subordinate` kind, the Subordinate Maneuver rule and the first named Effect** (0.25.0;
rulings 245 to 251). Mike, 2026-11-14, of the Human's Reciprocal Effort ("You may use Pay It
Forward once per round instead of once per encounter"), asked what to type in its cell. Nothing
could be typed: Pay It Forward itself had no automation. His reply: "Plan it." Two decisions of
his shaped it. The first is a general rule, in his words: "any time a maneuver says to perform
another maneuver as part of it, it is at the original maneuver's listed cost (i.e. costs 0
additional actions) unless otherwise specified." The second is named Effects, his Fantasy Grounds
idea, built in two steps. So a Maneuver's own row may say that using it performs another Maneuver,
and a Talent may replace its limit:

```
Pay It Forward ⓿       [EFFECT SUBORDINATE: Aid; IF: EFFECT(Aid, used); LIMIT: encounter]
Reciprocal Effort      [EFFECT ALTER: Pay It Forward.limit; VALUE: round]
```

- **The trigger is a named Effect the system leaves.** Wren Aids Tess and gives the result. When
  a roll of Tess's uses that bonus up at her own Opportunity (a check, a Strike, a Cast), she
  holds **Aid from Wren (used)**, listed on her Effects tab under Pending results until her
  Opportunity ends. A bonus she still carries, a penalty a roll swallowed, a roll made on someone
  else's Opportunity and an Initiative leave nothing. `IF: EFFECT(Aid, used)` reads it.
- **Two doors, one path.** The card of that roll shows a button for Tess's player and the GM,
  "Pay It Forward ⓿: Aid"; the row in "From your Talents" does the same thing. Only the card of
  the roll that used that bonus shows it, and it goes when the Maneuver is used or the Opportunity
  ends. With no such Effect held the use is refused with a notice (Mike: "Refuse"); off-turn
  the refusal comes before any request to the GM. A use past the row's limit was refused
  through 0.43.0; since 0.44.0 the card's button is withheld once the row is used up, and a use
  made from the row anyway goes on and is said on a "Past its limit" card.
- **What opens is Aid's own roll**: the Relevant Check picker, the roll dialog with whatever
  Tess's Talents put on an Aid, and Aid's card, which says "As part of Pay It Forward ⓿" and
  offers Give as any Aid does. Pay It Forward posts no card of its own. Tess cannot pick herself;
  she may pick Wren (Mike: "Anyone but you").
- **The cost is the row's and never Aid's.** Aid's ❶ is not charged. A row that printed ❷ would
  pay ❷ once, when the subordinate's roll is made.
- **Nothing is spent until that roll is made.** A roll dialog that is closed has paid nothing,
  has not used the once-per-encounter limit and has left the used Effect where it was. Once
  rolled, the use is counted and the used Effect goes: one bonus used, one Pay It Forward.
- **With Reciprocal Effort** the limit is counted by the round in place of the encounter. It
  replaces the limit and never adds a use. On Skip the row's own limit stands that once; Off, it
  stands until switched back. The same property alters Move Together's once a round.
- **"Immediately after that check"** is read as the rest of that Opportunity: the system cannot
  tell what else was done in between.
- **Outside an encounter** the row performs Aid and nothing is asked or counted, and no button is
  offered.

Not performed, each told so with nothing spent: a subordinate that is a built-in (Recenter,
Raise a Shield, Reload, Gain Control, Pass) or the Cast row, and a subordinate that names a part
of its own. (Through 0.51.1 a Strike, a movement row, a parent of three or more and a second
`SUBORDINATE` line were refused too: see the next paragraph. Step two of named Effects came with
0.31.0 and 0.32.0.)

**A draw or a stow as a part** (0.53.0; ruling 617). `[EFFECT SUBORDINATE: Interact]` is a fifth
act: while a row's pending part is an Interact, the next draw or stow on the Equipment tab is that
part, free, with no request to the GM outside the Opportunity, and a small card says what came to
hand. Quick Draw ⓿↺ is two such lines. That it is one item in each hand is not checked.

**The martial Talents ship** (0.53.0): Melee and Ranged, fourteen Talents, all enabled, with five
Maneuvers they grant in the new `data/actions_martial.xlsx` (Quick Draw, Read the Steel, Reactive
Strike, Aim, Loose and Move). Ranged ships, so a Calling that trains "Melee or Ranged" can pick
either. Sure Grip, Master Cut and Aim are checkboxes in the roll window; what stays by hand is in
`martial-fields-report.md`. Bull Rush performs a Move and then Shove.

**A row performs a Strike or a Move, and several parts in order** (0.52.0; rulings 596 to 607).
Mike, 2026-12-03, of Close: "maybe a future maneuver says 'step, then strike, then step again'. I
don't want to hard-code all of those"; and 2026-12-06, when the Callings' Maneuvers needed it:
"Build the word first." A `SUBORDINATE` line may now name one of four acts in place of a
Maneuver, and a row may carry several such lines, its parts in the order written:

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
```

- **The row's printed cost is the only one paid, at the click.** Using Sudden Charge spends ❷
  and posts its card, which lists the parts: "Its parts, in order: Move, Move, Quick Strike."
- **A Move or a Step part is your next drag, already paid.** The move's card says "Move, as part
  of Sudden Charge: paid for when Sudden Charge was used." One drag of two Moves' length makes
  both Move parts; two drags do as well. A Move part is a Move however short, so it can provoke
  an Intercept.
- **A Step part is a Step, and nothing else is.** A drag that is longer than a Step, or crosses
  Difficult terrain, is an ordinary drag: it pays for itself, the ruler says "not its Maneuver's
  Step, which is still to make" before you let go, the move's card says so, and the Step stays to
  be made. A movement you selected (a Rush, a Leap, a Squeeze, a Sneak) goes before a Step part
  too.
- **A Strike part opens the weapon chooser as soon as the parts before it are made.** The Strike
  is of the kind the row names, costs nothing and is otherwise an ordinary Strike through the
  attack flow. The attack card and the Combat window read "Quick Strike ❶ (Shortsword), as part
  of Sudden Charge". A Strike of that kind made from the weapon's own row while the part waits is
  that part too.
- **One part's Strike at a time.** A Strike at a target waits for its defenders, and the next
  part starts by itself when that attack is complete. A row of two Strikes makes two. A second
  part's Strike tried while the first is still being answered is refused, with "a Strike made as
  part of Flurry is still being answered. The next part waits for it."
- **A Strike part whose attack is cancelled before any die is thrown comes back.** The GM's
  Cancel posts "Part given back", and using the row again makes the Strike, at no cost.
- **A Maneuver part is used at no cost** once the parts before it are made: for Bull Rush, the
  drag and then Shove's roll, or the request card when the target chooses its Defense. It is the
  Maneuver's cheapest version to its lines that wait on the cost (Shove ❶, Demoralize ❶).
- **In order, and never backwards.** A later part may be made first; the parts passed over are
  then gone.
- **Clicking the row again while parts remain goes on with them** and pays nothing. What is left
  when the Opportunity ends is lost. Using another row with parts gives up what was left of the
  first, and says so. Once every part is made, clicking the row is a new use.
- **A Reaction row** pays at the click, and its Strike or drag is then made outside your
  Opportunity with no request to the GM.
- **A row of three or more is Prepared**, and its parts are made at Finish.
- **The row's own `APPLY` and `REMOVE` lines run when it is used**, so Finisher spends Panache
  and then Strikes.
- **Outside an encounter** nothing is paid or tracked: the chooser opens, and drags are free.

Not built: what a part changes ("it is Off-Guard to this Strike", "does not provoke"); a
Committed Strike, a Cast, a Rush, a Leap, a Crawl or a Sneak as a part; a part at a higher rank
only; a choice between parts; a part made by another creature; an adversary's Strike part, which
is made by hand from its attack row.

**The hook points** (0.10.0, 0.13.0 and 0.21.0; rulings 124, 165 and 221). A kind that affects a
roll names `modifiers` in its `hooks`: the engine asks every registered kind at the check assembly,
the Defense pass (the static rules), the Defense roll and the attack flow's Threshold reads (the
rules that need the map, the Threat or the round, and since 0.21.0 the one static rule the Defense
pass could never have folded in: a bonus to a Maneuver, on a check rolled with a Defense
Constellation from that Maneuver's Item, ruling 222), through one dispatcher (`ruleModifiers` in
`module/rules/engine.mjs`), handing each kind its own rules and the other tokens' rules whose `FOR`
reaches the actor, with the roll's kind, Constellation, Item, rank, Threat (with the attack's
traits since 0.14.0), scene (with a sight test since 0.14.0) and encounter;
a kind answers with modifiers, applied or offered, and the marks to remember. A kind that stops an
effect names `prevent`: asked by `setCondition` and the token palette's path and by the Expose
offer (`rulePreventers`). A kind that throws is logged and contributes nothing, so a roll never
dies over a rule. A second kind that wants either moment adds no engine code; a new moment is
defined with the first kind that needs it, as both were. The fifth hook point, `substitutions`
(0.21.0; ruling 221; the third and fourth, `use` and `card`, came with `mark` and `reroll` in
0.15.0), was defined with the `substitute` kind and, like `modifiers`, only answers: as a
character's check is assembled the engine asks every registered kind which of the roller's own
rules would swap its two base terms (`ruleSubstitutions`, answering `{ candidates, marks }`),
handing each kind the roll's kind, Constellation, Item, the check's own rank and the encounter. A
kind answers with candidates; it prices nothing, chooses nothing and writes nothing: the check
engine assembles the roll once with no swap and once with each candidate, and the swap whose total
is strictly the highest stands unless the player says otherwise. A candidate's `LIMIT` mark and a
one-roll custom effect's removal ride on the candidate and are filed only when that swap is the
one rolled. The sixth, `gives` (0.22.0; ruling 229), was defined with the `give` kind and only
answers too: once a character's check made from a Maneuver's Item has rolled, the engine asks every
registered kind what each degree would give another character (`ruleGives`, answering `{ table,
notes, marks }`), handing each kind the rules on the Item behind the roll, owned or not, and the
roller's own. `give` answers with the Maneuver's lines and `alter` with the roller's changes; the
whole table goes into the card's flags, so the button, a reroll and a reload read one record. The
give itself is a triggered moment with its own three answers: one client writes it, the GM's when
one is connected, else the recipient's player's, and the presser's own only when it is that one;
the event is the check card's id, and the give card that names it is the record; a give that
cannot be written writes nothing and tells the presser.

**The build** (ruling 118; the pipeline step since 0.16.0, ruling 183). `assets/parse_rules.mjs`
parses every Talent's, Maneuver's and Background's cell with the system's own grammar module
(`module/rules/grammar.mjs`, pure enough for Node to import, so the pipeline and the client read a
cell identically; ruling 120), handing it a resolver of Constellation and Maneuver names so a
target is checked against the book at build time, writes the rules into the JSON the web app and
the docx read, carries the Root's chassis blocks into the roster records and expands
`@Maneuver[...]`; `build_foundry.mjs` reads those rules onto the documents. A line nobody knows
fails the build with `automation: <Constellation> / <Talent>, line <n>: <message> ("<text>")`, so
`sync_content.cmd` stops naming the cell before the sources are written, exactly as a bad Aura
cell stops the converter; a cell still in the 0.13.0 form builds with a warning naming it. A clean cell writes `system.automation` (the text)
and `system.rules` (the parsed rules) on the document; the run's summary counts them ("automation:
13 rules on 9 documents (4 kinds in use)"). An `aura` rule fills `system.aura` and a `grant` rule
`system.grant`, the fields the canvas and the wizard always read, and the Talent model derives both
again from the rules at prepare, so a GM's edit of a world Item's textarea takes effect at once.
The content hash covers the rules, so a changed cell reaches
an open world through Sync content as any field does, and the copies refresh overwrites an owned
copy's rules from the source, since the cell is the author (ruling 120).

**The Item sheet.** The Automation panel on a Talent, a Maneuver and a Constellation shows the
textarea and, under it, **As read**: one row per rule with its kind word in a tag and the kind's
one-line summary ("+1 Condition bonus to Aid, while Origin is Trained"; "Expose does not land, for
allies within 0 ft"), or a red row with the
message for a line that did not parse or a kind the system does not know. With nothing stored it
says "No rules." **`N/A` is "no automation", not a rule** (0.26.1; Mike: "For Maneuvers, Talents,
etc. that do not require automation, I am going to put N/A in the Automation field. Make sure the
engine doesn't confuse that with automation grammar."): a line that says only `N/A` (or `n/a`,
`NA`, `None`, a lone dash, bracketed or not) is skipped as a comment is, so it is never a red row
and never an "unknown rule kind"; a sheet cell that says nothing else reaches Foundry as an empty
Automation box; and the red-cell tool counts such cells apart, as rows that have been looked at.
A GM who edits the textarea on a world Item or an owned copy sees the text save
and the list mark each line: the Item parses on update, resolving a `bonus` target against the
Constellations and the Maneuvers the world knows, and stores the error entries beside the rules,
and never refuses the edit (ruling 118). The text is the GM's to type; what the system makes of it
is shown, and since 0.10.0 a `bonus` line is also acted on.

**The Actor.** At prepare, a character or adversary collects every owned Talent's, Maneuver's and
Constellation's rules into `system.rules { all, byKind, unknown }`, and `actor.rulesOfKind("bonus")`
answers from the index without walking the Items. A line of an unknown kind lands in `unknown` and
nothing reads it; the `bonus` entries are what the hook point reads.

**Kinds are plug-ins** (ruling 119). A kind is one file in `module/rules/kinds/` with one contract:
its word, its aliases, `parse` (its argument syntax and validation, with a message a game designer
can act on), `summary` (its line for the sheet) and `hooks` (the engine points it speaks at,
defined with the kind and not before), registered in `module/rules/kinds/index.mjs`, which
registers the thirty-three. `module/rules/README.md` is the
recipe for adding one, and `assets/test_rules.mjs` is the framework's self-test, run by every
step-running mode (`--check` builds nothing) of `build_all.mjs` before the Foundry build; it asserts
the list of shipped kinds, so a kind cannot ship unannounced.

---

## 8. Keeping the content in step: the content loop

**The workbooks, by name** (since 2026-11-15). A talent workbook is `data/talents_<what>.xlsx`
(ancestries, cultures, callings, skills, defenses, combat_styles, magic, and martial for what was
`weapons.xlsx`) and an actions workbook `data/actions_<what>.xlsx` (maneuvers, activities,
endeavors); `backgrounds.xlsx`, `languages.xlsx` and `equipment.xlsx` kept their names. The
converter tells a workbook by what is in it, so the names decide nothing.

**The equipment build** (0.30.0, ruling 302; Mike, with the talent and action sheets still being
written and unable to pass the loop below: "Equipment only"). A double-click on
`sync_equipment.cmd`, or `node assets/build_all.mjs --equipment`, converts `data/equipment.xlsx`
ALONE: weapons, armor, shields and ammunition into `assets/equipment.json` and the roster's four
equipment blocks, then the web app, the pack sources and the style check on that one workbook. No
other workbook is converted and no tree, action, background or language file is written (the
build report at the end still reads every workbook, read-only). Then Sync content, as below.
`data/equipment.xlsx` is the ONLY source for a weapon, a piece of armor, a shield and ammunition
since the handbook dropped its Chapter 5 tables (ruling 297); a piece of armor's Description
reaches its Item since 0.30.0.

**Sync content refuses sources newer than the running system** (0.30.0, ruling 304). After a
system update, restart Foundry before syncing: a world still running the older code would write
the new content through a data model that does not know its new fields, and lose them. The sync
says so and writes nothing.

**One command, two outputs, no restart** (0.8.0; rulings 115 to 117). The spreadsheets in
`data/*.xlsx` are the content, and the web app and the Foundry compendia are two readers of it.
Through 0.7.5 getting a new row into Foundry meant stopping the server, running the pipeline,
starting it again and relaunching the world, because the LevelDB compile fails while Foundry holds
the packs open. Since 0.8.0 the loop is: edit a sheet, run one command, reload the web app, and in
the open world take the sync.

**The command.** `node assets/build_all.mjs --content` from the project root, or a double-click on
`sync_content.cmd` beside it (the same command in a window that pauses so it can be read). It
converts the spreadsheets, parses every Automation cell once (`assets/parse_rules.mjs`, 0.16.0:
the rules written into the JSON, the Root's chassis blocks onto the roster records, every
`@Maneuver[...]` expanded, a line nobody knows failing the run naming the cell and a cell in the
0.13.0 form warned), rebuilds the web app and the Constellation viewer, renders only the
plates whose Constellation changed or is new (a sidecar of tree hashes beside the plates says
which), writes the Foundry pack sources under `packs/_source/` with a content hash on every
document and an index of them all, and runs the style check. It skips the character sheets, the
Constellation Compendium docx and the features docx, which are release outputs, and it never
compiles the compendia. The handbook drift check still runs, as a warning: adding a Talent to a
sheet is not a handbook sync, so the run says the handbook on the shelf is newer and exits 0 all
the same, where the full pipeline exits 1 (ruling 115). A failing step still fails the run.

**The hash and the index.** Every document the build writes carries
`flags.starwrought.contentHash`, a short SHA-1 of its canonical content (name, type, image, system
data, folder and sort for an Item; name, type, parent, sorting, sort and colour for a Folder; keys
sorted, so the hash is the same however the build assembled the fields). `packs/_source/index.json`
lists every pack's documents and folders with their id, name, type, source file and hash, carries
the time of the build as `stamp`, and carries a `build` hash over every document hash in id order,
which changes only when content does. Document ids are what they always were, a hash of the pack
and the key, so a document keeps its UUID on every sheet across every rebuild. Foundry serves the
index and the sources as static files under `systems/starwrought/`.

**Sync content.** In the open world the GM opens it from Settings > STARWROUGHT > Sync content (or
`game.starwrought.syncContent()` in a macro), and is offered it at load whenever the index on disk
was built from a different `build` than the one the world last synced: "The content on disk was
rebuilt {when} and differs from this world's compendia: {n} to create, {m} to update, {k} to
delete. Open Sync content?" No does nothing and asks again next time; a world whose compendia
already match the sources (a fresh install, say) is recorded silently and never asked. The tool
reads the index, diffs it against the compendia by document id and content hash, and shows **the
plan** before it touches anything (ruling 116): per pack, what would be created (an id the pack
lacks), updated (an id whose stored hash differs from the index's, or has none: a pack compiled
before 0.8.0 carries no hashes, so the first plan after upgrading lists every document as an
update, and applying it writes the current source over each and stamps the hash) and deleted (an
id the sources no longer carry), every
entry by name, in three collapsible lists, with folders handled the same way and a pack the world
lacks listed as skipped. The header gives the build's time, the time the world last synced and the
build's short hash; an empty plan says "Nothing to sync: the compendia match the sources built
{when}." Sync applies it: each pack is unlocked for the moment of the write and locked again
(inside a try/finally, so a pack is never left open), folders are created and updated first and
deleted last, created documents keep the ids the sources chose, updates replace the stored
document rather than merging into it so a key the source dropped does not linger, the world
records the build and stamp it synced, the Constellation registry, the chassis index, the Basic
Maneuvers and the party's Activity lists are reloaded without a reload of the page, every open
sheet re-renders, and one GM-whispered card carries the counts so there is a record. A document
the GM wrote into one of the system's packs by hand is stale by this rule and will be listed for
deletion; a GM's own content belongs in the world, and the plan says so.

**Refreshing the characters' copies** (ruling 117). A Talent on a sheet is a copy of its
compendium document, made when it was dragged, and a sync of the pack does not reach it. The plan
offers to, with a checkbox ("N copies on M characters would be refreshed"; ticked by default once
the world has synced before, unticked on its very first sync, when no copy carries a hash and every
one counts; disabled when there are none): for every world Actor, character, adversary and party
alike, every owned Item whose source resolves (by the compendium source the copy recorded when it
was dragged, else by type and name in the index) and whose stored content hash is not the index's,
or has none, takes the source's name, image and system data, except what is the character's own:
`quantity`, the carry `state`, a shield's `raised`, a Talent's `choice.value`, a weapon's Combat
Style (`style`), `twoHands` and `versatileActive`, an action's adversary `attack` block, a
consumable's `uses`, and a Lore instance's placement (the Constellation a Lore Talent was cloned
into, the slug and name of a Lore (X) Constellation Item). Anything else edited by hand on the copy
is lost to the refresh, which is why the box is the GM's. The copies line can stand on an otherwise
empty plan, since level compendia say nothing about the copies. The copy keeps its `_id`, so
nothing on the sheet re-links, the write raises no Adjusted card, unlinked token actors are
skipped, and the result counts per Actor and names them. A copy whose source cannot be found, or
whose recorded source is another compendium's, is left alone.

**What the compiled packs are now.** The LevelDB databases under `packs/<pack>/` are a release
artifact (ruling 115): what a fresh install reads before its first sync, compiled from
`packs/_source/` by the full `node assets/build_all.mjs` with Foundry closed and by the release
workflow on a fresh checkout. The content loop never compiles them; Sync content brings the running
world's compendia up to the sources instead, through Foundry's own document API, so what is on
disk after a sync is what Foundry wrote, as it is after any session. They are not in git, as
before; the sources and the index are.

---

## 9. What it deliberately does not do

- **Prerequisites outside the wizard are not enforced.** Drag a Talent onto a sheet by hand and
  nothing stops you. The wizard enforces them; the sheet trusts you.
- **Talent Point types are not a budget after creation.** Milestone, Comet and the rest are
  documented in the Rules compendium, and the no-banking rule is not policed. Since 0.7.0 the
  Milestone award writes the Milestone and says where the point may go, and that is all it does.
- **Comets are counted, not enforced** (0.7.0; rulings 94 and 145). `system.comets` on the
  character is a reminder with a number on it: the fourth Milestone and a Milestone award that
  finds no Flared Constellation raise it, the Spent control on the badge lowers it, and the Flare
  card reminds you while it is above 0. Nothing stops a Talent drag, the count does not fall when
  one lands, and whether the point was spent where the book says is the table's to see.
- **A spell's effects beyond the die are the table's** (0.11.0; the Cast is in the attack flow
  since 0.12.0). Areas, pushes, conditions on a Hit, summons, Temporary Vigor pools, healing and a
  second damage type are the Talent's text on the card; a spell's range is the Talent's text too
  (no range note on the card). An adversary casts no spell through the system: its magic is the
  GM's narration, and a character's Defense answers it from the sheet.
- **An area is aimed, not ruled** (0.26.0; rulings 252, 260 and 263). A template you draw targets
  what is inside it and the attack then rolls once for each target, but a spell's own shape and
  size are its Talent's words (no Cast places a template or removes one), no Talent can yet
  "specify otherwise" and ask for one roll for all its targets, and the system cannot tell an area
  Attack from another: the book's "an area Attack does not automatically gain these
  location-specific effects" is the GM's to apply, with the Critical Hit switch on the Zone.
- **One Reaction at a time is the table's** (0.26.0; ruling 262; PHB v4.25; Mike's choice). The
  attack flow takes one answer per attack, which is the one Trigger the system can identify.
  Elsewhere it cannot tell which Trigger a Reaction answers (an Intercept, a Reaction row used from
  the sheet), so a second Reaction to one Trigger is neither refused nor remarked on.
- **What the Conditions workbook leaves to the table** (0.33.0): what a Condition FORBIDS beyond
  a Defense (0.38.0, `CANNOT`), movement and all but a few Maneuvers (0.45.0, `CANNOT` and
  `MUST`, which act once Mike's rows are built), and how it FADES, have no word yet, so Supine's
  -2 to attacks has no exception for melee Attacks against adjacent creatures (Frightened
  drops by its row since 0.39.0, `UNTIL: each round -1`, and Slowed by its `SPEED` line since
  0.49.0, each once Mike's row carries the line), Stunned takes no actions, and Blinded and Deafened stop no perception
  beyond what the system already read. (Heedless has its word since 0.37.0, `COST`; its row
  carries the line once Mike pastes it.) Roll
  Over has no row yet, and a rule that names Prone still means Prone and not Supine. Wrong-Footed
  is to one creature at a time, the one that last applied it, by its own identity (a Feint
  rolled from an adversary's sheet in the sidebar and not from its token names another body). A
  creature that is both Prone and Supine takes the lines of both. `IFT: RANGED` is a ranged
  Blow, so Prone's +2 Evade does not reach a Blast thrown from range. "Blind" and "Deaf" are
  names of Blinded and Deafened now, so a hand-made effect merely called either is read by
  nothing. A reroll of an adversary's Gain Control reads its Conditions as they then stand. A
  Condition's row reads CHECK, SKILL, ATK, DEF, INIT, IMMUNE for a trait, COST, CANNOT and MUST, and
  nothing that asks about an owner. An
  adversary's own Talents stay unread. Fatigued's maximum of 3 is kept only where the system
  raises it.
- **What `CANNOT` leaves to the table** (0.38.0): it is about answering, so a Defense rolled for
  its own sake (the Wind check's Endure, Initiative with Awareness, a Search, a Recovery, a roll
  from the sheet's grid) is not refused, and the Reactions offered in that roll's own window
  are not held back; Reactions alone, and acting at all, have no word yet (movement and "only
  Escape" have theirs since 0.45.0, below); a Condition held only against one creature takes no Defense
  away; a `CANNOT` line on a Condition that takes X reaches everyone, and the build says so;
  a card from before 0.38.0 of a defender who had committed a Defense it could not use is
  rerolled against the Defense the card names, since the card did not record what its die met.
- **What the movement words and `MUST` leave to the table** (0.45.0; rulings 488 to 502):
  Mike's Conditions sheet as saved on 2026-12-03 carries the four cells (Grabbed, Restrained,
  Prone, Supine) and they read; they act once he builds the sheet and syncs, and until a
  built sheet carries one the system's own Prone and Supine rules stand. Outside an encounter a
  drag is never refused. A forbidden use is never refused: it is said. The Combat window leaves
  Reactions and Postures out and does not list them greyed. An adversary's sheet does not
  filter its Maneuvers, and the Token HUD's Rush, Leap and Squeeze buttons are not greyed out:
  the card and the click say it. A Condition held only against one creature forbids nothing. A
  `MUST` cannot name a Reaction Talent or a Posture, which are no rows of a sheet of actions (a
  row that carries the Reaction trait, such as Quick Tongue, can be named and is then allowed);
  the build of the pack sources warns when a `MUST` names a row that is gone, switched off, or
  an Activity or an Endeavor, since the creature could then use nothing but Pass. `CANNOT` has
  no word for "all but": the kinds are listed. Not built: `CANNOT` for Reactions alone or for acting at all;
  Grabbing ending when the two move out of reach; the grabber found without targeting; Escape's
  free Step; Crawl listed for a creature that is down for another reason than Prone. Fifteen
  lines on nine rows of Mike's sheet use words that are still not built (`ACTIONS`, `DROP`,
  `IFT: X`, `APPLY` and `REMOVE` on a Condition's row, a `SPEED` that drops): each is skipped
  and listed.
- **What `COST` leaves to the table** (0.37.0; since 0.53.0 it reaches everything that costs
  actions): a Strike that is a part of a row is not raised for the weapon picked afterwards; a
  row whose line acts when it is used is paid in full, never Prepared; the price is settled when
  the thing is used or declared, so a Maneuver already Prepared, or waiting on its
  target's answer, is not charged again when the Condition comes on, and nothing is returned
  when it goes; getting Heedless onto a creature is by hand, except where
  a Maneuver's row applies it (Rage is a Talent, and a Talent cannot apply an Effect yet); a
  cost made cheaper and a `COST` line on a Talent have no word yet.
- **What an every-roll `CHECK` leaves to the table** (0.36.0): a line that asks about the roll's
  own rank (`IF: RANK(roll = untrained)`) reaches no Defense's number when written with a bare
  `CHECK` or a `DEF`: not a Defense roll, a Defense rolled as a check (the Wind roll), or the
  default Initiative. It reads, and the build warns. `SKILL` keeps the old meaning's quirk: it does not reach a check rolled with a
  Defense's Constellation (a Search with Awareness, the default Initiative), though a claimed
  `SKILL` line is still offered there. The `REROLL` tag's own "any check", the sheet's "Check
  bonus" field and the Initiative number shown outside an encounter are as they were. Ticking
  both offered boxes of one Talent on one roll gives the stronger, not the sum. A GM's world
  Item with lines to two targets counts once on a roll from this release.
- **What `[X]` leaves to the table** (0.35.1): only `[X]` is filled in; a Condition's value (N)
  and a Zone stay as prose. The name is the one the sheet already shows for that creature
  beside it (the Bind line, the "Applied" tag), printed as it stands with no "the" in front.
  The description inside a Bind's effect in Foundry's own effect window keeps its built-in
  text. Until the four rows of the sheet write `[X]`, their tooltips read as before.
- **What immunity to a trait leaves to the table** (0.35.0): it is mostly the note today, since
  no Visual or Auditory Maneuver on the sheets carries an `APPLY`, `REMOVE` or `GIVE` line and
  no weapon, attack or spell carries either trait. Deafened is immune to nothing until its row
  carries its line. A Maneuver whose whole use is a `MARK`, a `PERMIT` or a `SUBORDINATE` line
  still reaches an immune creature (Command the Field lets a Deafened ally Move). Another
  creature's aura or bonus is not stopped, nor is damage applied by hand from a damage card. An
  immune defender still commits a Defense and pays for the Reaction it answers with. The card's
  note is the creature as it stood when the card was posted; the write asks again. The note
  names the one token targeted when the Maneuver was used, whether or not the Maneuver is aimed
  at it (Rally, rolled with a Deafened foe still targeted, would say that foe is immune). A
  Talent, a Maneuver and a custom effect cannot carry the line yet, and nothing is read after
  it.
- **Nothing answers for a defender but a commitment** (0.12.0, rulings 159 and 162). With no GM
  connected an adversary's Blow waits for one; an absent player's character waits for the GM's
  explicit answer; a Strike or Cast with no target rolls against a typed Threshold because there is
  no defender, not because one was chosen.
- **Some Reactions are the table's** (0.11.0). Cover the Angle (an ally's Blow against your Guard)
  is offered nowhere; Kneel Behind the Shield's rooted Speed, the "no more than one size larger"
  clauses of Parry and Deflecting Palms, and Deflecting Palms' damage reduction are the card's
  notes; a Reaction Talent under a name the table does not know is offered only as a ⓿↺ Posture by
  the general rule; an adversary is offered no Riposte, since it has no weapon Item to strike back
  with. Sleeping in armor without Comfort (Fatigued equal to Load Strain, maximum 3) is not
  applied; the party's rest dialog names who did.
- **A party is never a combatant** (0.7.0; the plan's risk 1). The `party` Actor has no Zones,
  Wounds, Vigor or actions, and Support's ally count (`supportFor`), `actorsIn`, `canAct`,
  the Combat Tracker's readout and the check engine skip or refuse it by type. A party token
  dropped into a Combat survives a round with no card
  addressed to it, no readout under its row and no Support line for it on a member's Strike;
  nothing draws or counts its token, and no party token is meant to stand on any map.
- **Loot values nothing** (0.7.1; ruling 96). The party's Loot tab and purse move Items and coin
  and claim no rule authority: the book has no shared loot and no party purse (coin is per
  character, and the book's one price rule, Provision's half price, left with Provision in v4.24). A
  row prints the price string the
  Item carries and nothing computes with it; there is no selling, no shop and no Contribute, and
  Split divides copper equally and leaves the remainder in the purse. Who may take what, beyond
  owning a member and the stock being there, is the table's.
- **A party Take needs a GM connected** (0.7.1; ruling 97). A player's Take from the loot and Give
  to the party run on the active GM's client, as damage, rerolls and Expose do, because an Observer
  cannot write the party; with no GM connected the controls say so and nothing is written, and a
  party Item dragged onto a player's sheet is refused rather than copied. The GM's own moves never
  touch the socket. An Activity pick (0.7.2) needs none: it is a write to the member's own Actor.
- **The road is a line and a card, not movement** (0.7.2; rulings 101, 102, 105 and 107). The
  party's Travel Speed is display only and the terrain is a select and a word; nothing moves a
  token at any pace. The Fatigued gate locks a member's Activity to Travel and refuses a pick of
  anything else, and that is the whole of what the book's Fatigued row does here. Look Harmless's
  Requirements (a held weapon with Reach, worn Load above 1) are a warning, never a refusal, and
  its degrees are printed for the GM to compare by hand against each enemy's Awareness Threshold,
  since "each enemy you are Observed to" is a judgement about a line between two tokens; whether an
  Investigation was related to the encounter is the GM's call, made before the die; the Scout's
  Step ⓿ is announced, not taken. Begin the encounter rolls nothing: players roll their own
  Initiative, the GM rolls for the absent, and no adversary Threshold reaches a player. The book's
  sentences for all of this (the party's Travel Speed, the Fatigued row, Initiative when Activities
  differ, the Avoid Notice row) are a proposal for Mike to accept, not yet an edition.
- **What the Activity words leave** (0.41.0). The offer is made by Begin the encounter, so a
  Combat started by hand offers nothing. "At the GM's discretion" is the table's: Investigate's
  Constellation is offered and nothing is refused. The choice is made at the roll, never ahead of
  time on the road tab. An Activity's check has no Threshold and no choice of two Constellations.
  An Activity's line reaches party members and nobody else, reads no distance and waits on no
  rank. Hustle's hours and its Fatigued, and Look Harmless's results against each enemy's
  Awareness, are by hand. Three things still run by the row's name: Defend's raised shield, Look
  Harmless's warnings, and the line that announces the Scout's Step. The GM's keep box for a road
  roll is as it was, though no Activity's text grants it any longer (ruling 440). No cell of the
  shipped Activities carries a block until Mike's sheet is built.
- **Downtime is a panel, not a mode** (0.7.5; rulings 112 to 114). The party's days are an integer
  the GM types, and nothing counts them down, spends them or refuses anything for want of them: no
  clock, no calendar, no per-member day counters. The Endeavors (Retrain and Train since PHB
  v4.24) are printed from the pack with their Duration and Effect. Train lights a Flare through the shared picker and warns, in
  amber, in the tooltip and on the card, when it was already used since the last Milestone, and
  refuses nothing (decision 14: a GM may rule an exception); there is no "already Flared this
  session" warning, which would need a history the system does not keep. Retrain moves no Talent
  (the drag is the move, and the restrictions are the player's and the GM's) and says so in a line;
  Provision, which bought and sold nothing here, left the book's Endeavors in v4.24 and the panel
  with it. The book's "only once between Milestones" is counted for each character, which the
  downtime proposal asks the book to say and no edition yet does.
- **The content loop compiles nothing and polices nothing** (0.8.0; rulings 115 to 117).
  `--content` writes the pack sources and the index and leaves the LevelDB packs on disk as the
  last full pipeline run left them; Sync content writes the open world's system compendia from the
  sources and nothing else: it never touches a world compendium of the GM's own, a stale system
  document is deleted by name only after the plan has shown it, and a GM's content belongs in the
  world. The copies refresh is a checkbox, and a copy whose source cannot be found is left alone.
  Since 0.9.0 the loop parses the Automation column and stops on a line it does not know; since
  0.10.0 a parsed `bonus` rule reaches the open world through the same sync and acts there, and
  nothing acts on a Talent's Effect itself (section 7).
- **The automation framework does one thing in play** (0.9.0 and 0.10.0; rulings 118 to 124). It
  parses the Automation column, stores the rules on the Item, indexes them on the Actor, shows them
  on the Item sheet, and since 0.10.0 puts a `bonus` rule's number on a roll, a Defense Threshold
  or a roll dialog's offer (section 7). No Strike's commitment, damage step, condition, movement or
  aura reads a rule, because no kind for them exists: kinds are added one at a time with Mike by his
  instruction ("do NOT survey the talents yet or build ANY of the automation hooks. just build the
  framework. we will build automation syntax hooks one at a time"), each with its hook, its test,
  its README line and its docs, and the next is the aura, for Torchbearer. A rule line of a kind
  the registry lacks stops the build by name; the same line on a world Item saves and is marked,
  never refused. A Maneuver-targeted bonus is offered, never applied, on a check made without the
  Maneuver (ruling 122), and nothing of the framework reaches an adversary. Nothing generates code
  from a cell: the cell is data, and the engine is the only code.
- **A substitution is offered from one place, and some of it is not built** (0.21.0; rulings 219
  and 220; section 7). A `USE` line swaps a check's Attribute Bonus and Proficiency Bonus only on a
  check a character rolls from the named Maneuver's own Item; a check made without that Item is
  offered nothing, and no Strike, Cast, Defense roll, Threshold read or Initiative is ever swapped.
  Not built: a Constellation as the check a `USE` names (it brings the Initiative question of
  ruling 111 with the first Talent that wants it); offers on plain checks; `IF: UNSUBSTITUTED`; a
  flat Proficiency Bonus (Working Knowledge's "+3 instead of +0"); `FOR` and auras; `CLAIM`. No
  shipped Talent carries a `USE` line: Cooperative Instinct is on a sheet Mike is still writing,
  and 0.21.0 builds no data.
- **A Maneuver's result is given by hand, once, and some of it is not built** (0.22.0; rulings 226
  to 228; section 7). Nothing is given by the roll: the aider or the GM presses the button on the
  card, and the ally's next roll with the Constellation uses the result. It never moves a
  Threshold. Not built: two uses of one result (Carry the Plan); a second character using a
  pending result (Pay It Forward); a Condition given by a result; a result from a Maneuver that
  rolls no check; an adversary as the recipient; the `ALTER` properties beyond the six (a
  Maneuver's movement, range, limit, uses, slots), each refused as not read yet; and the Threshold
  Aid opens on ("typically 15"), which is still typed. Aid's ❶ is spent by the system since 0.23.0,
  when the roll is made. With no GM connected and the ally's player offline nobody can write the
  result; with no GM connected the turn step that ends a round by Passes may be counted as an
  Opportunity, and two presses of one card for two recipients owned by different players can both
  land; a GM stepping the turn back and forward counts one twice; and the tracker's own Initiative
  die does not read a pending result. No shipped cell
  carries a `GIVE` or an `ALTER` line: Aid's row and the two Talents are on sheets Mike is still
  writing, and 0.22.0 builds no data.
- **A Maneuver's cost is paid, never checked, and some rows are not the system's to pay** (0.23.0;
  rulings 231 to 236; section 2). The system pays the number the row prints, or the one picked, and
  reads nothing of the Maneuver's Requirements, its Trigger, its range or whether it could happen
  at all; an overspend is said and never refused. A Leap and a Squeeze are charged at their own
  cost since 0.43.0, when they are selected before the drag (through 0.42.0 the drag charged them
  as the Move it measured). Interact's row and the Equipment tab's draw or
  stow are two doors with one price between them: the system does not know which you used. The Pass row Passes since 0.23.1.
  A row's Frequency is counted since 0.44.0 where its cell carries a `[LIMIT ...]` block (or a
  `LIMIT:` on its own `PERMIT` or `SUBORDINATE` line), and a use past it is said and never
  refused; a Frequency with no block is the book's and is counted by nothing. A Maneuver Prepared
  from its row rolls its check at Finish with whatever is targeted then. With "Track the six-action
  round" off none of this happens. An adversary's sheet shows its abilities' cards and pays nothing.
  A row printed with a cost and a Reaction half of its own ("❶ (⓿↺)", which no shipped row is)
  pays the half and never the cost.
- **A permitted Move is a drag, and the rest of Move Together is the table's** (0.24.0; rulings
  239 to 244; section 7). The system lets the ally drag, charges both Moves, calls them Moves and
  says where the ally ends. It does not read that both routes are declared before either moves,
  that you move first, that the ally can perceive your cue or that the ally is willing. A
  mistaken use cannot be taken back: the once-a-round mark stays for the round. A short Move
  forced by the Maneuver uses up a once-a-round Speed bonus as any Move does. A GM who repositions
  the ally's token in that Opportunity uses the permission and charges the ally. Each arrow-key
  nudge is its own movement, so the first nudge is the Maneuver's Move. With the `PERMIT`
  line switched Off on the Effects tab the click still pays and nothing is permitted. The ruler's
  label and colours for such a drag were proven through the helper it shares with the charge, and
  not seen on screen. No shipped cell carries a `PERMIT` line: Move Together's row and Coordinated
  Footwork are on sheets Mike is still writing, and 0.24.0 builds no data.
- **A subordinate Maneuver is performed, and the rest of it is the table's** (0.25.0; rulings 245
  to 251; section 7). The system opens the subordinate's own roll at the parent's cost, counts the
  limit and reads the trigger. It does not read that the ally is willing or that the subordinate's
  own requirements are met, and "immediately after that check" is the rest of the Opportunity.
  Not performed, and told so with nothing spent: a built-in or the Cast row as the subordinate,
  and a subordinate with one of its own. (Since 0.52.0 a Strike, a Move and a Step are parts a
  row may name, a row may name several, and a row of three or more is Prepared: section 7.) Not
  built: what a part changes about the Strike or the Move it makes; a subordinate chosen when the Maneuver is used
  (Shared Demonstration), one Aid check for several allies (Common Purpose, United Effort), Aid
  before an ally's roll (Timely Aid), Back on Track, and a row that charges extra for its
  subordinate ("unless otherwise specified" has no word yet). **Named Effects are at step one**:
  the system leaves "Aid from Wren (used)" and `IF: EFFECT(Aid, used)` reads it; a Maneuver that
  puts a named Effect on its target, the plain `EFFECT(<name>)`, `IFT: EFFECT(...)` and bonus
  lines reading either are step two. A used Effect whose holder has no client connected when its
  Opportunity ends stays listed, dimmed and held for nothing, until the encounter ends. No shipped
  cell carries a `SUBORDINATE` line: Pay It Forward has no row yet, Aid's row has no `GIVE` lines
  yet, and 0.25.0 builds no data.
- **An attack that outlives its encounter is closed, not resumed** (0.23.0; rulings 237 and 238;
  section 2). An attack made outside an encounter does not survive a reload of the client
  coordinating it; an expired attack and one whose Combat was deleted refund nothing; deleting an
  attack's card refunds nothing either, since the GM's Cancel is the control that does. A defender
  whose token is deleted in the middle of an attack still leaves a row nobody can answer, and
  Cancel is the way out. A roll dialog left open over a cancelled attack still charges a Reaction
  if it is then rolled. Whether another client holds an attack is asked by user and not by
  session, so one user in two tabs can close, and then reopen, an attack made outside an encounter.
- **"Expose a plausible Zone" is a picker, not a rule the engine resolves.** GM judgement inside a
  formula cannot be automated, so the card offers the attacker a Zone picker on the Results the
  book names and the GM can veto on the card.
- **A Bind's other side needs its owner, or the GM, connected.** Form Bind, Take Control, the Zone
  a Controller opens and every automatic end are written on both actors when one client owns both;
  otherwise the GM's client, or the partner's owner's, writes the other side as the change reaches
  it (since 0.5.1; this line said "the owner's click" through 0.26.1, which was never so). With
  neither connected that side waits, and an attack that should end such a Bind names it in the
  attack card's log.
- **What the Bind's automation leaves to the table** (0.27.0): giving ground, a Shove and a GM's
  repositioning end no Bind; a fighter holds one Bind, where the book allows one for each
  implement; a held shield is always the implement that Binds from a card; a Close is any Step by
  the Controller that ends nearer the foe; a Disarm, "after its first benefit is used" and two
  adversaries contesting a Bind are by hand; an undo of a move does not bring a Bind back (Form a
  Bind does); and a Cast was not driven live, since no spell ships enabled.
- **What a declared check leaves to the table** (0.34.0): one target at a time (several
  targets from one use are several uses); the pick is public (a Defense chosen in secret is
  the attack flow's alone); a Constellation that is no Defense on the right of `vs` cannot be
  said (Seek against Stealth, Anticipate against Guile), so those rows keep a typed
  Threshold; a Talent cannot carry `CHECK` itself (it grants a Maneuver row that does); no
  Talent changes a Maneuver's check (`ALTER` reads no such property); a Maneuver performed as
  part of another cannot wait on a target's answer; nothing fills an adversary's numbers, and
  an adversary's own Talents and bonuses stay unread, so its number is the typed one moved by
  its Conditions alone; an adversary uses only Maneuvers it owns; an adversary's Maneuver
  against a player's character is two cards (the player's roll, then its result), and the
  result waits for a GM's client; with no GM connected a request to an adversary waits for
  one; a request made outside an encounter never lapses (Withdraw closes it, or nobody
  rolls); Strike, Recenter, Reload and the other Maneuvers the system runs itself
  stay code, and a `CHECK` block on one is read by nothing (Gain Control may be written in its
  own cell since 0.46.0); a Reaction pays at the click, as it
  always has, so one whose check waits on its target has paid before the request and a
  Withdraw returns nothing; the degree on a player's own roll card is taken as the card says
  it, as a player's own roll always is; an adversary's result card cannot be thrown again (the
  roll to reroll is the player's); and a table with no GM, a player-owned adversary or
  companion, and a rule's reroll button on a requested roll were not driven live.
- **What durations leave to the table** (0.39.0; rulings 397 to 402 are Claude's readings): a
  round is counted only in an encounter, and only for a fighter in it, so a Frightened creature
  outside one keeps its value until a hand lowers it; "1 round" is not a fixed amount of play
  (put on late in a round by the first fighter in the order, it ends as the next round opens);
  when the fighter it is counted by was last in the order and is gone, the first fighter stands
  in, up to a circuit early; Stunned has no line to carry a drop (Slowed's rides on its `SPEED`
  line since 0.49.0); how long a
  Condition itself lasts is not read on its row, nor a count of rounds on a custom effect row;
  a raised shield coming down and the "(used)" marker of an Aid lapsing are still not said in
  chat, nor is a Condition toggled by hand on a token or a death (the next release); an Effect
  put on by an adversary's result card is counted from the request, and one applied outside a
  started Combat is not counted at all. Not driven live: a table with no GM, a lone fighter, a
  rewind or a jump of rounds, a defeated and skipped anchor, a reroll.
- **What applying Effects leaves to the table** (0.32.0): (the Wrong-Footed Condition's own effect,
  Off-Guard against that creature only, is built since 0.33.0); "Wrong-Footed TO a creature"
  on yourself cannot be said (the Condition goes on you; whom it is to is remembered); an Effect
  on you cannot end with ANOTHER creature's Opportunity; ends that are events ("until you Move,
  Step or Attack", "until they Interact", Sustained, minutes) are by hand (a count of rounds is
  read since 0.39.0, `UNTIL: 2 rounds`); "it takes -2 to its
  next Attack against you" from a Basic Maneuver's row needs an Effect that carries its own
  lines, which is not built; a result for each of several creatures (Hide, Sneak, Break Them) is
  one card with one target; damage, pushes and movement are prose; (since 0.34.0 a row's
  `[CHECK ... vs Evade or Guard]` asks the target, and an adversary's row applies by degree
  from the result card of the roll a player made for it); a reroll does not take back what the first die put on another
  creature; with no GM and no owner of the creature connected the button writes nothing and says
  so; and a table with no GM was not driven live.
- **What reading Effects leaves to the table** (0.31.0): a
  Condition's value is not compared (`EFFECT(frightened)` is any value); an Effect is not read inside an aura or
  beside a `FOR` that reaches others; no kind but a bonus reads one (an `IMMUNE`, a `REROLL` and
  the rest refuse the condition by name); an adversary's own rolls are still flat, though its
  Effects are read; a pending result ("Aid from Wren") is not an Effect a line can name; (since
  0.33.0 the Off-Guard a first Torso Wound makes lasting IS the Condition to every rule, so
  `EFFECT(off-guard)` sees it); a player who adds or renames a custom effect row is
  not said in chat, though its label counts as a named Effect (the row is the player's own, as
  its lines are); the Maneuvers tab does not look again when ANOTHER character's custom effect
  row changes; an effect an Item carries counts however the Item is carried; where a pairing's
  line and the die's are one circumstance the card lists both and the total counts the stronger;
  and a full Strike through the Combat window against a Prone defender was read through the
  function the window calls, not clicked through.
- **What ammunition and `[REACH N]` leave to the table** (0.30.0): a Strike takes no ammunition
  and a weapon starts loaded, so only a Reload costs a piece; running out is said and never
  refused; two stacks of one kind are two rows and nothing merges them; recovery after a fight is
  by hand; each minus or plus by a player is one Adjusted card; the web app and the compendium
  document list neither ammunition nor a ranged weapon's price. (When 0.30.0 was built the saved
  sheet enabled ammunition and no weapon that takes it; as saved since, and built with 0.31.0,
  every row is enabled, the eight ranged weapons among them.) A set `[REACH N]` stands over
  Size, so it does not move when a character's Size is changed by hand; an adversary's reach is
  its Size's; no workbook that was built holds a `[REACH N]` yet.
- **What loading leaves to the table** (0.29.0; ammunition is counted since 0.30.0): an empty weapon is never refused, only said; a weapon does not reload
  itself when an encounter ends; outside an encounter and with the six-action round untracked
  Reload costs nothing; the Crossbow Fighting Talents that bend reloading (Practiced Loader, Crank
  and Move, Snap Shot, Covered Reload) are not enabled and not built; an adversary's attack rows
  have no ammunition. `in sight` is line of sight and two statuses, as every sight reading
  is: light and sight range are not read, and a Blinded character's rows stay listed. Cast has no
  chooser of its own yet. Since the equipment sheet built with 0.31.0, the eight ranged weapons
  ship (two bows, four crossbows, the Sling and the Bolas), so loading and ammunition act on
  shipped content; through 0.30.0 none was enabled.
- **What the Maneuvers tab leaves to the table** (0.28.0): it lists and it never refuses, so a
  Maneuver used when it does not apply is the table's. A row with no `[VISIBLE ...]` block is
  always listed, and the blocks are Mike's to paste. Not read: Size limits ("no more than one
  Size larger"), tools and supplies, mounts and animals, "can hear you",
  "willing", whether a Reaction's Trigger has happened, anything about the creature targeted
  rather than who is near, a hand lost to an Arms Wound, and Supine, which the word accepts and
  nothing sets. Of a Zone, Exposed and Critically Hit are read (0.40.1) and nothing else: not its
  Wounds, and not whether a Posture or a Control opened it, so `exposed` lists Recenter for a Zone
  a Posture Exposed, which a Recenter does not close. A free hand is an estimate. A row with a Trigger and no ↺ in its Cost cell is kept
  on the list off-turn, though the engine still gates it as a plain Maneuver. A Move that Move
  Together permits is not known to the tab: the ally's Move row still says "Not your Opportunity",
  though the drag is allowed. The adversary sheet's abilities are not filtered, and the Reaction
  Talents offered in the Combat window are not rows of the tab.
- **What `RESOLVE` leaves to Mike** (0.40.0): the cells. No shipped row carries a block yet, so
  every row the system runs is still run by its name, and a hand-made copy or a world Item never
  gains a block by itself. Ending the name fallback is a later step with its own plan. A block
  names the code and writes none of it: a Reaction's cost, Defense and bonus stay the system's
  for that word, whatever the Talent's own cells say.
- **A limit is counted, said and never enforced** (0.44.0; rulings 470 to 487; section 7). Not
  counted yet: the Maneuvers the system runs itself other than Pass, an adversary's attack rows,
  and a Talent's own row (a Reaction Talent, a Talent with a cost). A counted use is never given
  back. There is no window in minutes or sessions, no "once every two rounds", no limit shared by
  several rows, and no reset button: a wrong count only dims a row and posts a card. `ALTER`
  changes a limit's window to `round` or `encounter` and never its number. With `[LIMIT 1
  round]` on Pass, holding your actions (a Pass at every Opportunity) posts a card each time. An
  effect line's `LIMIT: round` still follows the tracker's round, so a row with both a block and
  such a line counts two different rounds.
- **Selected movement leaves these to the table** (0.43.0): Squeeze's own Off-Guard, "cannot
  Evade" and Close weapons only while in the space; where the run-up of a Running Long Jump ends
  and the jump begins (one line, one length); a check on a Leap (a `CHECK` block on its row is
  rolled by nothing); a row that moves you as part of its own cost (Tumble Through, Sneak), where
  the row pays and the drag still pays; a selection kept across Opportunities or made ahead of
  time. Since 0.45.0 a Condition's row says what it forbids of movement (section 5); Prone and
  Supine are read in code only until a built sheet says such a word.
- **Persistent Damage is rolled and applied from its card, and nothing puts it on a creature.** The
  end-of-round card rolls each effect and applies it through the damage pipeline as Pervasive
  damage (0.11.0). Two effects of one type are two effects (0.26.0; ruling 261; PHB v4.25): a
  Torso Wound's bleed and another bleed each get their own card. But there is no sheet field or
  control for a Persistent Damage effect beyond the Torso Wound's: a flag or a macro puts one on,
  and the Endure check to end one is the table's to act on.
- **A treated Wound is removed rather than bound.** The book keeps a bound Wound on the count for a
  week; the system takes it off the Zone on a successful Treat and says so on the card.
- **Ten minutes of rest is a button, not a clock.** Fatigued N drops by 1 "after every ten minutes
  of uninterrupted rest" (the Conditions workbook's row since 2026-11-19; the book's table still
  says it ends). The system has no clock for the rest and no longer guesses at one (through 0.6.1
  it cleared Fatigued when the Combat was deleted), so the Fatigued card and the Overview offer the
  owner or the GM a Ten minutes' rest button, one press for each ten minutes; a night's rest ends
  it; and whether ten minutes passed uninterrupted between one scene and the next is the table's
  to say. "Unless otherwise specified" is the table's too: Rage's "until you spend three actions to
  catch your breath" is not built.
- **Sleeping in armor without Comfort does not set Fatigued.** The book (PHB v4.21, Donning and
  Doffing): sleeping in armor without the Comfort trait leaves you Fatigued equal to your Load
  Strain, to a maximum of 3. The rest card restores Vigor, clears Fatigued and does nothing else;
  that rule is the table's to apply, and the party's rest confirm names who slept in such a piece.
- **"Climb or Swim" is asked, not detected.** Load Strain lands on an Athletics check only when the
  player ticks the dialog's toggle, because the system cannot tell a Climb from a grapple.
- **Zone critical effects other than the Torso's are announced, not tracked.** A Critical Hit on the
  Torso sets Off-Guard; the Arms, Legs and Head effects until Recenter are printed for the table.
  The Wound versions of the same effects are applied to the numbers.
- **Guard's unavailability, and the shield rule for ranged Blows, are the table's.** The sheet
  cannot see whether you were aware of the attack or had a hand free.
- **Support counts tokens, not fiction.** An ally is a token of your disposition within its Total
  Reach of the target; whether it is actually threatening is the GM's to say.
- **The Intercept card fires when the drag lands**, not before the movement, and never blocks it.
  Whether the Quick Strike lands before the last step is the table's call.
- **What awareness leaves to the table** (0.48.0; section 2, Awareness). An area attack
  against creatures the caster cannot see: the GM adds the target. Hearing, scent and touch as
  senses of their own (Stone Listener, Sensitive Hearing). The Talents that bend it (Killing
  Stillness, Knife in the Dark, Blindsight, Hunter's Aim) and Look Harmless's results. Hidden
  objects and traps: Seek keeps the Threshold the GM types. The light a hidden creature
  carries still shows. Scenes with several Levels. A patch of fog thinner than half a grid
  space between two distant creatures can be missed. Chat cards other than the attack flow's
  still name a creature. Targeted Maneuvers (Trip, Grapple, Feint) do not drop a target their
  user cannot see and do not reveal their user: only Strikes and Casts do. A Prepared
  Strike's remembered targets are attacked whether or not they have hidden since. With two
  GMs connected, Reveal all pressed on the second GM's screen does not list what it revealed.
  Cover (section 2, Cover on an attack) is found from a creature in the line, a raised tower
  shield and, since 0.48.0, a wall; terrain is the GM's buttons.
- **What RESOLVE on a Condition's row and Slowed leave to the table** (0.49.0; section 5;
  rulings 564 to 570 are Claude's readings). The block is a marker and changes nothing in
  play: it does not rename a Condition, lend one Condition another's code, or make a build ask
  for a missing one. Stunned still does nothing (its row needs a word for lost actions, the
  next step), and so do Dead's and Unconscious's lost actions and dropped items. Slowed does
  nothing until its row carries the line, and outside an encounter it keeps its value, since
  no rounds pass there: it goes on lowering the Speed, and the party's Travel Speed with it,
  until it is taken off by hand (ruling 573). A Slowed creature at Speed 0 cannot move at all
  since 0.49.1 (ruling 572), but only where a drag is read: outside an encounter, for the GM's
  drag outside the creature's Opportunity and for the GM's Unconstrained Movement the token
  still goes where it is put, and a row that moves its user as part of its own effect (Tumble
  Through, Climb, Swim, Balance) is still listed, its drag being what is refused. Give Ground
  still moves it three feet when its owner presses the button on a Graze's card, as it does a
  Grabbed or a Supine creature. A
  Talent's `SPEED` line cannot lower the Speed itself, and a Condition's cannot be feet on a
  Move alone. The party's Travel Speed follows a Slowed member only while the Condition
  stands on that character.
- **Levelling is manual.** Change the level field; everything recomputes. There is no level-up
  wizard yet.
- **Talent effects are prose the sheet displays**, not rules the system acts on, except where a
  Talent's Automation cell says otherwise in a kind the framework knows: one kind in 0.10.0,
  `bonus` (section 7), and no cell in the book uses it until Mike pastes Humanity's. The rules are
  authored in the spreadsheets' Automation column, one kind at a time with Mike, never as code
  written per Talent; a Talent with no cell, which is every Talent today, is prose still.
- **No equipment shopping**, in the wizard or out of it.
- **No magic**, because the playtest has none.
