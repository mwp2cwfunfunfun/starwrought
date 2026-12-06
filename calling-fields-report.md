# The Callings pass: what was changed (2026-12-06)

You asked me to go through `talents_callings.xlsx`: fill in the missing Descriptions, add
Automation where the grammar can say it, change a Talent where I strongly recommend it, leave no
cell highlighted, set every row to Enabled? Yes, and put the Maneuvers in a new
`actions_calling.xlsx` in the format of `actions_skill.xlsx`. This file lists every cell I
changed, each call that is yours to change, and what each row still does by hand.

Three workbooks were written through Excel while closed. The copies made just before are in
`backup/pre-0.52.1/`: `talents_callings.xlsx` and `actions_skill.xlsx`.

**Released as system 0.52.1** at your "Release it", the same day: built by the full pipeline,
driven in the test world, and committed. Not pushed until you say.

## In short

- `data/talents_callings.xlsx`: 198 cells written on 55 rows. 49 Descriptions,
  13 names, 34 Effects, 52 Automation cells and 50 Enabled? cells. 49 yellow fills are
  cleared and every row is sized to its text. Nothing else moved: 332 other filled cells were
  compared with the backup, in value and in formatting.
- `data/actions_calling.xlsx` is new: nine tabs, 25 rows, every one Enabled? Yes.
- `data/actions_skill.xlsx`: two lines added to Feint and two to Demoralize. Its other 1,013
  filled cells are unchanged.
- `assets/roster.json`: seven Callings' one-line summaries follow the new text.
- `data/README.txt` names the new workbook. `AUTOMATION_GRAMMAR.md` section 5 has two new
  blocks, "The Callings" and "The Callings' Maneuvers"; the Grammar journal's source was rebuilt
  from it.

## Read these first

These are the calls I made that are yours to change.

1. **Nine more Callings ship once this is built.** Every row reads Enabled? Yes, as you asked.
   Today only the Weaponmaster ships. The five magical disciplines ship, so the casters can cast.
   Outside this workbook three things are still off: the Ranged Constellation (a Calling that
   trains "Melee or Ranged" can only pick Melee), Weapon Familiarity (the Weaponmaster's free
   Talent) and Reactive Strike. Those rows are on `talents_martial.xlsx`.
2. **A Talent the book prints as an action is now a plain Talent and a row.** Thirteen Talents
   lost the cost glyph in their name: Sudden Charge, Moment of Clarity, Scar Ward, Finisher,
   Opportune Parry, Extravagant Parry, No Escape, Hunter's Aim, Borrowed Resolve, Spellbound
   Edge, Spellstrike, Call Manifestation and Interposing Form. Twenty-one Talents grant the 25
   rows with a `[MANEUVER X]` block, and each shows its row in its Effect with `@Maneuver[X]`,
   as the Human's do. Six Roots held an action inside their text and now grant it as a row:
   Berserker Calling (Rage, End Rage), Bravo Calling (Panache), Hunter Calling (Mark Prey),
   Death Echo (Death Echo, Release the Echo), Spellbound Edge, and Call Manifestation (Call
   Manifestation, Command, Dismiss Manifestation).
3. **The rules I changed.** Each is in full under "Every cell", below.

   | Talent | Was | Is now | Why |
   |---|---|---|---|
   | Ambusher Calling | "You gain the Sneak Attack Maneuver" | "You gain Sneak Attack" | It is a standing rule, not an action |
   | Opportunist | "Strike", any number of times | A Quick Strike, once per round | A ❶↺ row must not buy a bigger Strike, and each use is a sure Sneak Attack |
   | Bleeding Wound | Silent on stacking | Does not stack with itself | Two bleeds are two effects by the book, so every Sneak Attack added another |
   | Unbalancing Blow | "until the end of the next round" | "for 2 rounds" | Durations count from when they are applied; there is no round's end |
   | Berserker Calling | "−1 Evade" | A −1 Condition penalty to Evade | Every penalty has a type |
   | Blood in the Water | "drops a creature" | "leaves a creature Dying, Unconscious or dead" | Dying no longer knocks a creature out, so "drops" had no meaning |
   | Moment of Clarity | Not Heedless "until the end of this round" | Not Heedless for the rest of this Rage | The system can take Heedless off; it cannot put it back a round later |
   | Blood Price | Your note: NEEDS increases | The bonus damage is 1 higher than the Vigor lost at Expert, 2 at Master, 3 at Legendary | The Root Rule |
   | Scar Ward | Reduce the damage by 3 | Reduce it by 5 | Paying 2 Vigor and an action to stop 3 nets 1 |
   | Opportune Parry | "you take Control" | You Parry: a neutral Bind and a free Gain Control attempt | A Parry no longer gives Control outright |
   | Extravagant Parry | +1, or +2 with a free hand or a Parry weapon | One case: you need a free hand or a Parry weapon, and the bonus is +2 | No line can tell the two cases apart |
   | Elegant Buckler | "Situation bonus" | "Gear bonus" | A raised shield's bonus is Gear |
   | Hunter's Aim | A ❷ action: a Focused Strike with +2 | A standing rule, once per round: +2 on a Focused Strike at your prey | It cost what a Focused Strike costs, so a plain one was never worth making |
   | Hobbling Strike | Prey's Speed reduced by 2 feet until the end of the next round | Your prey becomes Slowed 2 | The same effect, as the Condition you already have |
   | Death Echo | "6 Vigor"; your note: NEEDS increases | 8 Vigor, as the data says; +2 damage, +4 at Expert, +6 at Master, +8 at Legendary | The Root Rule |
   | Grave Pressure | Speed −1 foot until the end of its next Opportunity | The target becomes Slowed 2 | Very little for an Echo |
   | Spellbound Edge | A "Special" line that had lost some words and said "Melee or Ranged"; your note: NEEDS increases | You must be Trained in Melee (the Maneuver is a Melee Strike); +2 damage of the chosen type at Expert, +4 at Master, +6 at Legendary | The Root Rule |
   | Guarded Conduit | While Preparing a Focused or Committed Cast | While you are Preparing anything | Preparing is a Condition the system reads; "a Cast" is not |
   | Spellshaping | No increases | 10 feet or two squares at Expert, 15 or three at Master, 20 or four at Legendary | The Root Rule |
   | Far Reaching | "10 feet rather than 5" | Double the range Spellshaping adds | So it still means something at Expert |
   | Call Manifestation | Your note: NEEDS increases | Its Strike deals 1d6 at Expert, 1d8 at Master, 1d10 at Legendary | The Root Rule |
   | Weaponmaster Calling | "treat your Weapons Proficiency Bonus as 2 higher" | A +2 Condition bonus to attack rolls with that Group; a second Group at Expert, a third at Master, a fourth at Legendary | The same number; there is no Weapons Constellation; the Root Rule |
   | Second Nature | Weapon specialization damage one rank early: +2 while Trained, +3 at Expert, +4 at Master, +5 at Legendary | +1 damage with your chosen Groups, +2 at Expert, +3 at Master, +4 at Legendary | Specialization damage left the game with v4.21. The numbers are 1 lower than yours, since weapon dice now rise with rank; set them back if you want them |

4. **Bravo Calling gained one sentence**: "You gain the Panache Maneuver, which you use when a
   Strike of yours critically succeeds or you succeed at a Feint or a Demoralize." Without it the
   build warned that the Root has nothing that gets rolled, since the Panache text had moved to
   its row.
5. **Feint and Demoralize put Panache on a Bravo** (you said "Yes, add them"). The two lines wait
   on `IF: RANK(Bravo >= trained)`, so nobody else gets it. After a critical Strike, and after a
   miss against Extravagant Parry, the Bravo clicks the Panache row.
6. **Mark Prey keeps your Concentrate trait.** The build warns on each run that Heedless's extra
   action does not reach it. A row whose rule acts when it is used pays in its own code, which a
   Condition's raise does not touch. Well-Read has had the same warning. Leave it, or take the
   trait off.
7. **All 74 Descriptions are mine**: 49 on Talents and 25 on rows, one line each, in the voice
   of your Ambusher tab. Italic, as that tab's are.
8. **The new workbook's look.** Every tab has the teal header row of the first tab of
   `actions_skill.xlsx` (its other tabs have a plain bold one). Every tab has the same column
   widths and is frozen at C2, so the Action name stays on screen.
9. **Hold Fast's button shows wherever its owner would be Exposed**, not only on their own
   Stopped Strike. Against a GM's creature the GM presses it.

## Every cell, old and new

### `data/talents_callings.xlsx`

A Talent with no line below it but "Description", "Automation" and "Enabled?" kept its name and
its Effect as you wrote them.

### Ambusher

**Ambusher Calling**

- Effect, was:

  > You become Trained in this Calling. Use this Constellation’s Proficiency Bonus for its checks. Each Talent in this Constellation contributes to this Constellation’s Proficiency Rank.
  >
  > You become Trained in Stealth.
  >
  > You gain the Sneak Attack Maneuver:
  > +1d6 precision damage vs. Off-Guard foes. Rises to +2d6 at Expert rank, +3d6 at Master, +4d6 at Legendary.
  >
  > If this is your first Calling, you also gain 8 Vigor and Training in Melee or Ranged.

- Effect, is now:

  > You become Trained in this Calling. Use this Constellation’s Proficiency Bonus for its checks. Each Talent in this Constellation contributes to this Constellation’s Proficiency Rank.
  >
  > You become Trained in Stealth.
  >
  > You gain Sneak Attack:
  > +1d6 precision damage vs. Off-Guard foes. Rises to +2d6 at Expert rank, +3d6 at Master, +4d6 at Legendary.
  >
  > If this is your first Calling, you also gain 8 Vigor and Training in Melee or Ranged.

- Enabled?, was No; is now Yes

**Surprise Attacker**

- Automation, was empty; is now `N/A`
- Enabled?, was No; is now Yes

**Opportunist**

- Effect, was:

  > Opportunist ❶↺
  >
  > Trigger An ally Hits a creature within your reach.
  > Effect Strike that creature. It is Off-Guard to this Strike.

- Effect, is now:

  > You gain the Opportunist Maneuver.
  >
  > @Maneuver[Opportunist]

- Automation, was empty; is now `[MANEUVER Opportunist]`
- Enabled?, was No; is now Yes

**Twist the Blade**

- Automation, was empty; is now `N/A`
- Enabled?, was No; is now Yes

**Bleeding Wound**

- Effect, was:

  > When your Sneak Attack damage applies, the target also takes 1d4 persistent bleed damage. This rises to 1d6 at Expert rank, 1d8 at Master, and 1d10 at Legendary.

- Effect, is now:

  > When your Sneak Attack damage applies, the target also takes 1d4 persistent bleed damage. This rises to 1d6 at Expert rank, 1d8 at Master, and 1d10 at Legendary. This bleed does not stack with itself: a target already bleeding from it keeps the larger of the two.

- Automation, was empty; is now `N/A`
- Enabled?, was No; is now Yes

**Unbalancing Blow**

- Effect, was:

  > Whenever your Strike is a critical hit and deals damage, the target is Wrong-Footed against your attacks until the end of the next round.

- Effect, is now:

  > Whenever your Strike is a critical hit and deals damage, the target is Wrong-Footed against your attacks for 2 rounds.

- Automation, was empty; is now `N/A`
- Enabled?, was No; is now Yes

### Berserker

**Berserker Calling**

- Description, was empty; is now: *You fight from the heart of your fury, trading caution for a strength that carries you through blows that would stop anyone else.*
- Effect, was:

  > You become Trained in Athletics.
  >
  > You gain the Rage action:
  > Rage ❶
  > Duration 10 rounds
  > You gain Temporary Vigor = level + Might, +2 melee damage, −1 Evade. While raging, you are Heedless.
  > Afterward, increase your Fatigued by 1 until you spend three actions to catch your breath.
  > You may end your Rage as a free action, increasing your Fatigued by 1 as though it had run its course.
  >
  > Damage bonus rises to +4 melee damage at Expert rank, +6 at Master, +8 at Legendary.
  >
  > If this is your first Calling, you also gain 12 Vigor and Training in Melee or Ranged.

- Effect, is now:

  > You become Trained in Athletics.
  >
  > You gain the Rage and End Rage Maneuvers.
  >
  > @Maneuver[Rage]
  >
  > @Maneuver[End Rage]
  >
  > The damage bonus of your Rage rises to +4 melee damage at Expert rank, +6 at Master, +8 at Legendary.
  >
  > If this is your first Calling, you also gain 12 Vigor and Training in Melee or Ranged.

- Automation, was:

  ```
  [Athletics trained]
  [VIGOR opening 12]
  ```

- Automation, is now:

  ```
  [Athletics trained]
  [VIGOR opening 12]
  [MANEUVER Rage]
  [MANEUVER End Rage]
  [EFFECT DEF: -1 condition, evade; IF: EFFECT(Raging)]
  ```

- Enabled?, was No; is now Yes

**Sudden Charge** (was "Sudden Charge ❷")

- Description, was empty; is now: *You cross the ground between you and your enemy before they have finished deciding what to do about you.*
- Effect, was:

  > You gain Sudden Charge:
  > Sudden Charge ❷
  > Move twice, then Quick Strike. Your Moves may provoke Intercepts as normal.

- Effect, is now:

  > You gain the Sudden Charge Maneuver.
  >
  > @Maneuver[Sudden Charge]

- Automation, was empty; is now `[MANEUVER Sudden Charge]`
- Enabled?, was No; is now Yes

**Thick Hide**

- Description, was empty; is now: *In the grip of your Rage, blows that should bite deep seem to land on something harder than flesh.*
- Automation, was empty; is now `N/A`
- Enabled?, was No; is now Yes

**Blood in the Water**

- Description, was empty; is now: *Each enemy that falls feeds the fire, and your fury finds its second wind.*
- Effect, was:

  > When your Strike drops a creature while you are Raging, your Rage's remaining duration resets to 10 rounds.

- Effect, is now:

  > You gain the Blood in the Water Maneuver.
  >
  > @Maneuver[Blood in the Water]

- Automation, was empty; is now `[MANEUVER Blood in the Water]`
- Enabled?, was No; is now Yes

**Deaf to Pain**

- Description, was empty; is now: *Exhaustion and hurt are things you will deal with later, when the fight is done.*
- Automation, was empty; is now `N/A`
- Enabled?, was No; is now Yes

**Moment of Clarity** (was "Moment of Clarity ⓿")

- Description, was empty; is now: *For a breath you hold the storm at arm's length and see the fight as it really is.*
- Effect, was:

  > Frequency once per encounter
  > You push back your rage for a moment in order to think clearly. Until the end of this round, you lose your Heedless condition.

- Effect, is now:

  > You gain the Moment of Clarity Maneuver.
  >
  > @Maneuver[Moment of Clarity]

- Automation, was empty; is now `[MANEUVER Moment of Clarity]`
- Enabled?, was No; is now Yes

### Blood Mage

**Blood Price**

- Description, was empty; is now: *You have learned that power answers fastest when it is paid for in something that matters.*
- Effect, was:

  > You become Trained in Athletics. Once per round when declaring a damaging Cast from a magical parent in which you are Trained, you may lose Vigor equal to 1 + that parent’s Damage Dice. You must have enough Vigor to remain at 1 or more after paying. This loss cannot be prevented, redirected to Temporary Vigor, or reduced by Protection or Resistance. If the Cast Hits, add the same amount as bonus damage to ONE creature Hit. Pay before the roll; a Graze or Miss does not refund it. This is Vigor loss, not an Attack or a Wound.
  >
  > If this is your first Calling, you also gain 8 Vigor and Training in Elementalism, or Forceweaving, Vitalism, Mindweaving, or Spiritcraft.
  >
  > NEEDS Expert/Master/Legendary increases.

- Effect, is now:

  > You become Trained in Athletics. Once per round when declaring a damaging Cast from a magical parent in which you are Trained, you may lose Vigor equal to 1 + that parent’s Damage Dice. You must have enough Vigor to remain at 1 or more after paying. This loss cannot be prevented, redirected to Temporary Vigor, or reduced by Protection or Resistance. If the Cast Hits, add the same amount as bonus damage to ONE creature Hit. Pay before the roll; a Graze or Miss does not refund it. This is Vigor loss, not an Attack or a Wound.
  >
  > The bonus damage is 1 higher than the Vigor lost at Expert rank, 2 higher at Master, and 3 higher at Legendary.
  >
  > If this is your first Calling, you also gain 8 Vigor and Training in Elementalism, Forceweaving, Vitalism, Mindweaving, or Spiritcraft.

- Enabled?, was No; is now Yes

**Crimson Focus**

- Description, was empty; is now: *Pain that would break another caster's working only sharpens your hold on it.*
- Automation, was empty; is now `N/A`
- Enabled?, was No; is now Yes

**Scar Ward** (was "Scar Ward ❶↺")

- Description, was empty; is now: *You meet hostile magic with an offering of your own blood, and the worst of it washes past you.*
- Effect, was:

  > Trigger: You take damage from a Blast or Blight that you can perceive. Lose 2 Vigor (remaining at 1 or more); reduce that instance of incoming damage by 3 after other mitigation. Once per round. Vigor paid for this Talent is not reduced by its effect.

- Effect, is now:

  > You gain the Scar Ward Maneuver.
  >
  > @Maneuver[Scar Ward]

- Automation, was empty; is now `[MANEUVER Scar Ward]`
- Enabled?, was No; is now Yes

**Sanguine Reach**

- Description, was empty; is now: *What you give up in force, your working gains in distance.*
- Automation, was empty; is now `N/A`
- Enabled?, was No; is now Yes

**Deeper Offering**

- Description, was empty; is now: *When the moment demands more, you open the vein a little wider.*
- Automation, was empty; is now `N/A`
- Enabled?, was No; is now Yes

### Bravo

**Bravo Calling**

- Description, was empty; is now: *You fight as though the whole room were watching, and the better the show, the harder you are to touch.*
- Effect, was:

  > You become Trained in Acrobatics.
  >
  > You gain Panache whenever you critically succeed on a Strike, or when you successfully Feint or Demoralize.
  >
  > You can hold one Panache at a time and you keep it until you spend it or the encounter ends (whichever happens first).
  >
  > While you have Panache you gain a +1 Situation bonus to Evade and a +1-foot Situation bonus to your Speeds. At Expert rank, Speed bonus increases to 2 feet. At Master rank, your Evade bonus increases to +2. At Legendary rank, your Speed bonus increases to 3 feet.
  >
  > If this is your first Calling, you also gain 10 Vigor and Training in Melee or Ranged.

- Effect, is now:

  > You become Trained in Acrobatics.
  >
  > You gain the Panache Maneuver, which you use when a Strike of yours critically succeeds or you succeed at a Feint or a Demoralize.
  >
  > @Maneuver[Panache]
  >
  > While you have Panache you gain a +1 Situation bonus to Evade and a +1-foot Situation bonus to your Speeds. At Expert rank, the Speed bonus increases to 2 feet. At Master rank, the Evade bonus increases to +2. At Legendary rank, the Speed bonus increases to 3 feet.
  >
  > If this is your first Calling, you also gain 10 Vigor and Training in Melee or Ranged.

- Automation, was `[Acrobatics trained][VIGOR opening 10]`; is now:

  ```
  [Acrobatics trained]
  [VIGOR opening 10]
  [MANEUVER Panache]
  [EFFECT DEF: 1 situation, evade; IF: EFFECT(Panache)]
  [EFFECT DEF: 2 situation, evade; IF: EFFECT(Panache); IF: RANK(Bravo >= master)]
  [EFFECT SPEED: 1 situation; IF: EFFECT(Panache)]
  [EFFECT SPEED: 2 situation; IF: EFFECT(Panache); IF: RANK(Bravo >= expert)]
  [EFFECT SPEED: 3 situation; IF: EFFECT(Panache); IF: RANK(Bravo >= legendary)]
  ```

- Enabled?, was No; is now Yes

**Finisher** (was "Finisher ❶")

- Description, was empty; is now: *You spend the moment you have been building toward on one decisive stroke.*
- Effect, was:

  > Spend your Panache and Strike, with the following effects:
  > Hit add 2d6 precision damage.
  > Graze add 1d6 precision damage.
  > You lose the Panache either way.

- Effect, is now:

  > You gain the Finisher Maneuver.
  >
  > @Maneuver[Finisher]

- Automation, was empty; is now `[MANEUVER Finisher]`
- Enabled?, was No; is now Yes

**Opportune Parry** (was "Opportune Parry ⓿↺")

- Description, was empty; is now: *Riding high, you turn an enemy's failed attack into a hold on their weapon without breaking stride.*
- Effect, was:

  > Trigger A creature's Strike against you is Stopped (a Graze or a Miss) while you have Panache.
  > Effect You take Control of the attacking weapon as though you had Parried, without spending an action.

- Effect, is now:

  > You gain the Opportune Parry Maneuver.
  >
  > @Maneuver[Opportune Parry]

- Automation, was empty; is now `[MANEUVER Opportune Parry]`
- Enabled?, was No; is now Yes

**Nimble Recovery**

- Description, was empty; is now: *While your confidence holds, you settle back into your stance as easily as breathing.*
- Automation, was empty; is now `N/A`
- Enabled?, was No; is now Yes

**Bravo's Entrance**

- Description, was empty; is now: *You arrive in a fight already carrying yourself like its winner.*
- Automation, was empty; is now `N/A`
- Enabled?, was No; is now Yes

**Elegant Buckler**

- Description, was empty; is now: *In your hand a small shield is as much a flourish as a defense.*
- Effect, was:

  > When you Raise a Shield ❶ to gain a Situation bonus to Guard from a buckler, increase the bonus from +1 to +2.
  > While you have a buckler raised, if a creature critically misses you with a Strike, you gain panache.

- Effect, is now:

  > When you Raise a Shield ❶ to gain a Gear bonus to Guard from a buckler, increase the bonus from +1 to +2.
  > While you have a buckler raised, if a creature critically misses you with a Strike, you gain Panache.

- Automation, was empty; is now `N/A`
- Enabled?, was No; is now Yes

**Extravagant Parry** (was "Extravagant Parry ❶")

- Description, was empty; is now: *You turn your defense into a display, daring your enemies to try you and miss.*
- Effect, was:

  > Requirements You're wielding one or more one-handed weapons
  > You gain a +1 Situation bonus to Guard until your next Opportunity, or a +2 Situation bonus if you have a free hand or are wielding a weapon with the parry trait. You lose this Situation bonus if you no longer meet this feat's requirement. If a creature misses you with a Strike while you have this bonus, you gain panache.

- Effect, is now:

  > You gain the Extravagant Parry Maneuver.
  >
  > @Maneuver[Extravagant Parry]

- Automation, was empty; is now:

  ```
  [MANEUVER Extravagant Parry]
  [EFFECT DEF: 2 situation, guard; IF: EFFECT(Extravagant Parry)]
  ```

- Enabled?, was No; is now Yes

### Hunter

**Hunter Calling**

- Description, was empty; is now: *You choose one quarry from the press of a fight and let nothing pull your attention from it.*
- Effect, was:

  > You become Trained in Awareness.
  >
  > (Concentrate) Choose one creature you can see. It is your prey until you Mark another or the encounter ends.
  >
  > The first time each round that you Hit your prey, add 1d8 precision damage. You also always know roughly where your prey is while it is within 60 feet, even while it is Hidden or Undetected. The extra precision damage rises to 2d8 at Expert rank, 3d8 at Master, and 4d8 at Legendary.
  >
  > If this is your first Calling, you also gain 10 Vigor and Training in Melee or Ranged.

- Effect, is now:

  > You become Trained in Awareness.
  >
  > You gain the Mark Prey Maneuver.
  >
  > @Maneuver[Mark Prey]
  >
  > The first time each round that you Hit your prey, add 1d8 precision damage. You also always know roughly where your prey is while it is within 60 feet, even while it is Hidden or Undetected. The extra precision damage rises to 2d8 at Expert rank, 3d8 at Master, and 4d8 at Legendary.
  >
  > If this is your first Calling, you also gain 10 Vigor and Training in Melee or Ranged.

- Automation, was `[Awareness trained][VIGOR opening 10]`; is now:

  ```
  [Awareness trained]
  [VIGOR opening 10]
  [MANEUVER Mark Prey]
  ```

- Enabled?, was No; is now Yes

**Running Mark**

- Description, was empty; is now: *You pick out your next quarry without slowing your stride.*
- Automation, was empty; is now `N/A`
- Enabled?, was No; is now Yes

**Read the Quarry**

- Description, was empty; is now: *The first time your prey comes at you, the way it moves tells you how it prefers to defend itself.*
- Automation, was empty; is now `N/A`
- Enabled?, was No; is now Yes

**Hobbling Strike**

- Description, was empty; is now: *You strike low and true, and your prey finds its legs slow to answer.*
- Effect, was:

  > When you Hit your prey with the first Strike of the round, its Speed is reduced by 2 feet until the end of the next round.

- Effect, is now:

  > When you Hit your prey with the first Strike of the round, it becomes Slowed 2.

- Automation, was empty; is now `N/A`
- Enabled?, was No; is now Yes

**No Escape** (was "No Escape ❶↺")

- Description, was empty; is now: *When your prey breaks away, you are already moving after it.*
- Effect, was:

  > Trigger Your prey Moves away from you.
  > Effect Move up to your Speed toward it. This does not provoke Reactions from your prey.

- Effect, is now:

  > You gain the No Escape Maneuver.
  >
  > @Maneuver[No Escape]

- Automation, was empty; is now `[MANEUVER No Escape]`
- Enabled?, was No; is now Yes

**Hunter's Aim** (was "Hunter's Aim ❷")

- Description, was empty; is now: *You take the extra moment to line up the blow, and your prey's cover counts for less than it hoped.*
- Effect, was:

  > Make a Focused weapon Strike ❷ against your Marked Prey. On this Strike, you gain a +2 Situation bonus to the attack roll and ignore your prey's concealed condition and any lesser cover.

- Effect, is now:

  > Once per round, when you make a Focused weapon Strike ❷ against your prey, you gain a +2 Situation bonus to the attack roll and ignore your prey's Concealed condition and any Lesser Cover.

- Automation, was empty; is now `[EFFECT ATK: 2 situation; IF: CLAIM(when you make a Focused Strike at your prey); LIMIT: round]`
- Enabled?, was No; is now Yes

### Necromancer

**Death Echo**

- Description, was empty; is now: *You feel the moment a life is shaken loose, and you have learned to catch what it leaves behind.*
- Effect, was:

  > You become Trained in Awareness. Once per round, when a living creature you can perceive within 15 feet takes a Wound or becomes Spent, you may capture a Death Echo (maximum one held; it fades at encounter end). Before rolling one of your own Strikes or damaging Casts, you may expend the Echo: if that Attack Hits, add +2 damage to one creature Hit. This cannot trigger from summoned manifestations or from your own voluntary Vigor loss.
  >
  > If this is your first Calling, you also gain 6 Vigor and Training in Elementalism, or Forceweaving, Vitalism, Mindweaving, or Spiritcraft.
  >
  > NEEDS Expert/Master/Legendary increases.

- Effect, is now:

  > You become Trained in Awareness.
  >
  > You gain the Death Echo and Release the Echo Maneuvers.
  >
  > @Maneuver[Death Echo]
  >
  > @Maneuver[Release the Echo]
  >
  > You can hold only one Death Echo, and it fades when the encounter ends. An Echo cannot be captured from summoned manifestations or from your own voluntary Vigor loss. The bonus damage of a released Echo rises to +4 at Expert rank, +6 at Master, and +8 at Legendary.
  >
  > If this is your first Calling, you also gain 8 Vigor and Training in Elementalism, Forceweaving, Vitalism, Mindweaving, or Spiritcraft.

- Automation, was `[Awareness trained][VIGOR opening 8]`; is now:

  ```
  [Awareness trained]
  [VIGOR opening 8]
  [MANEUVER Death Echo]
  [MANEUVER Release the Echo]
  ```

- Enabled?, was No; is now Yes

**Read the Veil**

- Description, was empty; is now: *A close look tells you how near a creature stands to death's door.*
- Effect, was:

  > As ❶, examine a creature you can Observe within 6 feet. Learn whether it is Spent, visibly Wounded, or dead; supernatural disguises may require a separate Awareness check at GM discretion. This reveals neither hidden exact Vigor nor unobserved causes of death.

- Effect, is now:

  > You gain the Read the Veil Maneuver.
  >
  > @Maneuver[Read the Veil]

- Automation, was empty; is now `[MANEUVER Read the Veil]`
- Enabled?, was No; is now Yes

**Grave Pressure**

- Description, was empty; is now: *You let the cold of the grave settle into your enemy's limbs in place of a deeper wound.*
- Effect, was:

  > When you expend a Death Echo and Hit, you may instead reduce one affected target’s Speed by 1 foot until the end of its next Opportunity. No bonus damage is added by Death Echo when you choose this effect.

- Effect, is now:

  > When you expend a Death Echo and Hit, you may instead make one affected target Slowed 2. No bonus damage is added by Death Echo when you choose this effect.

- Automation, was empty; is now `N/A`
- Enabled?, was No; is now Yes

**Borrowed Resolve** (was "Borrowed Resolve ❶↺")

- Description, was empty; is now: *You spend what you took from the dying to keep a friend on their feet.*
- Effect, was:

  > Trigger: An ally within 6 feet suffers damage that would reduce them to 0 Vigor. Expend your Death Echo to reduce that instance of damage by 2, possibly preventing them from becoming Spent. The ally must be able to perceive you; once per round.

- Effect, is now:

  > You gain the Borrowed Resolve Maneuver.
  >
  > @Maneuver[Borrowed Resolve]

- Automation, was empty; is now `[MANEUVER Borrowed Resolve]`
- Enabled?, was No; is now Yes

**Harvest the Fallen**

- Description, was empty; is now: *The newly dead still have something to give, if you know how to ask.*
- Effect, was:

  > Once per encounter, as ❶, capture a Death Echo from a corpse within 3 feet that died within the past minute. No creature may supply more than one Echo in this way. This does not animate or control the corpse.

- Effect, is now:

  > You gain the Harvest the Fallen Maneuver.
  >
  > @Maneuver[Harvest the Fallen]

- Automation, was empty; is now `[MANEUVER Harvest the Fallen]`
- Enabled?, was No; is now Yes

### Spellblade

**Spellbound Edge** (was "Spellbound Edge ❶")

- Description, was empty; is now: *You draw a thread of your magic along the blade, and steel takes on the nature of the spell.*
- Effect, was:

  > You become Trained in Athletics. Requirements: Trained in Melee and one magical parent, and you know a damaging spell from that parent. Choose one damage type dealt by that spell. Your next Focused Melee Strike begun before the end of your next Opportunity may deal the chosen type instead of its usual type. It remains a Zoned Blow, uses Melee proficiency and weapon dice, and gains no spell Damage Dice or other spell effects.
  >
  > If this is your first Calling, you also gain 8 Vigor and Training in Elementalism, or Forceweaving, Vitalism, Mindweaving, or Spiritcraft.
  >
  > Special You must already be Trained in either Melee or Ranged (or, if you take this at character creation, you must use one become Trained in Melee or Ranged before the end of the character creation process.
  >
  > NEEDS Expert/Master/Legendary increases.

- Effect, is now:

  > You become Trained in Athletics.
  >
  > You gain the Spellbound Edge Maneuver.
  >
  > @Maneuver[Spellbound Edge]
  >
  > A Strike enhanced by Spellbound Edge deals +2 damage of the chosen type at Expert rank, +4 at Master, and +6 at Legendary.
  >
  > If this is your first Calling, you also gain 8 Vigor and Training in Elementalism, Forceweaving, Vitalism, Mindweaving, or Spiritcraft.
  >
  > Special You must be Trained in Melee to take this Talent. If you take it at character creation, you must become Trained in Melee before character creation ends.

- Automation, was `[Athletics trained][VIGOR opening 8]`; is now:

  ```
  [Athletics trained]
  [VIGOR opening 8]
  [MANEUVER Spellbound Edge]
  ```

- Enabled?, was No; is now Yes

**Guarded Conduit**

- Description, was empty; is now: *Your weapon keeps your enemies honest while your other hand shapes the working.*
- Effect, was:

  > While preparing a Focused or Committed Cast and wielding a melee weapon, gain +1 Situation to Guard against Blows. This does not permit Guard against Blasts and ends when preparation ends.

- Effect, is now:

  > While you are Preparing a Maneuver and wielding a melee weapon, you gain a +1 Situation bonus to Guard against Blows. This does not permit Guard against Blasts and ends when the preparation ends.

- Automation, was empty; is now `[EFFECT DEF: 1 situation, guard; IF: EFFECT(preparing); IFT: BLOW]`
- Enabled?, was No; is now Yes

**Flicker Step**

- Description, was empty; is now: *The spell's release carries you a half-step clear before your enemy can answer.*
- Automation, was empty; is now `N/A`
- Enabled?, was No; is now Yes

**Attuned Edge**

- Description, was empty; is now: *You hold the enchantment steady through a slower, heavier swing.*
- Automation, was empty; is now `N/A`
- Enabled?, was No; is now Yes

**Spellstrike** (was "Spellstrike ❹")

- Description, was empty; is now: *You bind blade and spell into a single prepared blow that lands as one.*
- Effect, was:

  > Requirements: Trained in Melee and one magical parent; know a damaging Cast from that parent. Declare a Prepared melee Attack against one target in Reach and choose one known damaging spell. On a Hit, deal normal Focused Melee Strike damage plus ONE base damage die from the spell, with both parts treated as a single Zoned Blow against the same Zone (Protection applies once). On a Graze, use Focused Strike Graze damage with no spell die. On a Critical Hit, double the weapon damage after Protection as for Focused Strike, then add one undoubled spell die. No other effects of the spell apply. Roll using Melee, not magical proficiency.

- Effect, is now:

  > You gain the Spellstrike Maneuver.
  >
  > @Maneuver[Spellstrike]

- Automation, was empty; is now `[MANEUVER Spellstrike]`
- Enabled?, was No; is now Yes

### Spellshaper

**Spellshaping**

- Description, was empty; is now: *You treat a spell's pattern as a draft, adjusting its lines as you cast.*
- Effect, was:

  > You become Trained in Guile. Once per round, when declaring a Cast you know, you may add ❶ to its action cost to apply one alteration: extend the spell’s range by 5 feet; or, for an area spell, move one affected 1-foot square to an adjacent square outside the area, keeping the final affected space contiguous and the number of affected squares unchanged. Declare the alteration and any Prepared area before the first action is spent. Spell damage, Damage Dice, Threat, and Delivery do not change.
  >
  > If this is your first Calling, you also gain 6 Vigor and Training in Elementalism, Forceweaving, Vitalism, Mindweaving, or Spiritcraft.

- Effect, is now:

  > You become Trained in Guile. Once per round, when declaring a Cast you know, you may add ❶ to its action cost to apply one alteration: extend the spell’s range by 5 feet; or, for an area spell, move one affected 1-foot square to an adjacent square outside the area, keeping the final affected space contiguous and the number of affected squares unchanged. Declare the alteration and any Prepared area before the first action is spent. Spell damage, Damage Dice, Threat, and Delivery do not change.
  >
  > At Expert rank the alteration extends the range by 10 feet or moves two squares; at Master rank, 15 feet or three squares; at Legendary rank, 20 feet or four squares.
  >
  > If this is your first Calling, you also gain 6 Vigor and Training in Elementalism, Forceweaving, Vitalism, Mindweaving, or Spiritcraft.

- Enabled?, was No; is now Yes

**Selective Pattern**

- Description, was empty; is now: *You leave a gap in the working exactly the shape of a friend.*
- Automation, was empty; is now `N/A`
- Enabled?, was No; is now Yes

**Far Reaching**

- Description, was empty; is now: *You stretch the pattern further than its makers intended.*
- Effect, was:

  > When Spellshaping increases range, increase it by 10 feet rather than 5 feet. This does not increase the radius or number of targets of an area spell.

- Effect, is now:

  > When Spellshaping increases range, double the range it adds. This does not increase the radius or number of targets of an area spell.

- Automation, was empty; is now `N/A`
- Enabled?, was No; is now Yes

**Hidden Pattern**

- Description, was empty; is now: *Your gestures give away the casting, but not where it is meant to fall.*
- Automation, was empty; is now `N/A`
- Enabled?, was No; is now Yes

**Lingering Form**

- Description, was empty; is now: *You tie off the pattern so that it holds a little longer than it should.*
- Automation, was empty; is now `N/A`
- Enabled?, was No; is now Yes

### Summoner

**Call Manifestation** (was "Call Manifestation ❷")

- Description, was empty; is now: *You give a sliver of your magic a shape of its own and send it out to act for you.*
- Effect, was:

  > You become Trained in Awareness. Create one 1-foot manifestation in an unoccupied square within 6 feet; it lasts until encounter end, you are Unconscious, or it is dismissed. You may have only one. It has Speed 6 feet and no independent actions. Command ❶ on your Opportunity to make it either Move up to its Speed or Strike an adjacent creature (Zoned Blow, 1d4 damage, using the chosen parent’s attack bonus). It uses your Evade or Guard when attacked and vanishes on a Hit; Graze does not dismiss it. It cannot use Reactions, Bind, Intercept, provide Support, or inflict Wounds. It never rolls Damage Dice for its Strike. Its form is cosmetic unless a Talent specifies otherwise.
  >
  > If this is your first Calling, you also gain 6 Vigor and Training in Elementalism, or Forceweaving, Vitalism, Mindweaving, or Spiritcraft.
  >
  > NEEDS Expert/Master/Legendary increases.

- Effect, is now:

  > You become Trained in Awareness.
  >
  > You gain the Call Manifestation, Command and Dismiss Manifestation Maneuvers.
  >
  > @Maneuver[Call Manifestation]
  >
  > @Maneuver[Command]
  >
  > @Maneuver[Dismiss Manifestation]
  >
  > Your manifestation has Speed 6 feet and no independent actions. It uses your Evade or Guard when attacked and vanishes on a Hit; a Graze does not dismiss it. It cannot use Reactions, Bind, Intercept, provide Support, or inflict Wounds, and it never rolls Damage Dice for its Strike. Its form is cosmetic unless a Talent specifies otherwise. Its Strike deals 1d6 damage at Expert rank, 1d8 at Master, and 1d10 at Legendary.
  >
  > If this is your first Calling, you also gain 6 Vigor and Training in Elementalism, Forceweaving, Vitalism, Mindweaving, or Spiritcraft.

- Automation, was `[Awareness trained][VIGOR opening 6]`; is now:

  ```
  [Awareness trained]
  [VIGOR opening 6]
  [MANEUVER Call Manifestation]
  [MANEUVER Command]
  [MANEUVER Dismiss Manifestation]
  ```

- Enabled?, was No; is now Yes

**Long Leash**

- Description, was empty; is now: *Your manifestation answers you from farther away than most could manage.*
- Automation, was empty; is now `N/A`
- Enabled?, was No; is now Yes

**Fighting Together**

- Description, was empty; is now: *When your manifestation lands its blow, you use the opening it makes.*
- Automation, was empty; is now `N/A`
- Enabled?, was No; is now Yes

**Interposing Form** (was "Interposing Form ❶↺")

- Description, was empty; is now: *You throw your manifestation into the path of a blow meant for flesh.*
- Effect, was:

  > Trigger: You or an ally within 3 feet of your manifestation would take damage from a Zoned Attack. Dismiss the manifestation and reduce that instance of damage by 2 after Protection. This is physical interception, not Resistance. Once per round.

- Effect, is now:

  > You gain the Interposing Form Maneuver.
  >
  > @Maneuver[Interposing Form]

- Automation, was empty; is now `[MANEUVER Interposing Form]`
- Enabled?, was No; is now Yes

**Hardened Manifestation**

- Description, was empty; is now: *Your manifestation is made of sterner stuff, and takes one blow that should have unmade it.*
- Automation, was empty; is now `N/A`
- Enabled?, was No; is now Yes

### Weaponmaster

**Weaponmaster Calling**

- Description, was empty; is now: *You have given your years to the weapons you favor, and they answer you like old friends.*
- Effect, was:

  > You become Trained in Athletics.
  >
  > You gain the Weapon Familiarity Talent for free.
  >
  > Choose one Weapon Group in which you are Familiar. When making attacks with weapons of that Group, treat your Weapons Proficiency Bonus as 2 higher. This does not actually increase your Proficiency Rank and does not satisfy Expert, Master, or Legendary prerequisites.
  >
  > You may take the Reactive Strike Talent, even if you are not Expert in Melee. However, you may still only use Reactive Strike with weapons in which you are at least Expert Proficiency Rank.
  >
  > If this is your first Calling, you also gain 10 Vigor and Training in Melee or Ranged.

- Effect, is now:

  > You become Trained in Athletics.
  >
  > You gain the Weapon Familiarity Talent for free.
  >
  > Choose one Weapon Group in which you are Familiar. When making attacks with weapons of that Group, you gain a +2 Condition bonus to the attack roll. This does not increase your Proficiency Rank and does not satisfy Expert, Master, or Legendary prerequisites. At Expert rank choose a second Weapon Group in which you are Familiar, a third at Master rank, and a fourth at Legendary.
  >
  > You may take the Reactive Strike Talent, even if you are not Expert in Melee. However, you may still only use Reactive Strike with weapons in which you are at least Expert Proficiency Rank.
  >
  > If this is your first Calling, you also gain 10 Vigor and Training in Melee or Ranged.

- Automation, was:

  ```
  [Athletics trained]
  [CHOICE Weapon Group]
  [TALENT Weapon Familiarity]
  [VIGOR opening 10]
  ```

- Automation, is now:

  ```
  [Athletics trained]
  [CHOICE Weapon Group]
  [TALENT Weapon Familiarity]
  [VIGOR opening 10]
  [EFFECT ATK: 2 condition; IF: CLAIM(with a weapon of one of your chosen Weapon Groups)]
  ```

**Hold the Line**

- Description, was empty; is now: *Nothing moves within your reach without your leave.*
- Automation, was empty; is now `N/A`

**Punishing Blow**

- Description, was empty; is now: *You know exactly where to strike to stop an enemy in the middle of what it was doing.*
- Automation, was empty; is now `N/A`

**Second Nature**

- Description, was empty; is now: *With your chosen weapons, every stroke lands a little harder than it has any right to.*
- Effect, was:

  > Your weapon specialization damage arrives one rank early with your Drilled group: +2 while Trained, +3 at Expert, +4 at Master, +5 at Legendary.

- Effect, is now:

  > You deal +1 damage with weapons of your chosen Weapon Groups. This rises to +2 at Expert rank, +3 at Master, and +4 at Legendary.

- Automation, was empty; is now `N/A`

**Hold Fast**

- Description, was empty; is now: *You swallow the cost of a failed attack by sheer effort rather than give your enemy the opening.*
- Effect, was:

  > When one of your Strikes is Stopped and would Expose you, you may take 1 Vigor damage per level and Expose nothing instead.

- Effect, is now:

  > You gain the Hold Fast Maneuver.
  >
  > @Maneuver[Hold Fast]

- Automation, was empty; is now `[MANEUVER Hold Fast]`

### `data/actions_calling.xlsx` (new)

Every row is typed `Talent Maneuver`, names its Calling under Constellation, and reads Enabled?
Yes. Bold labels inside an Effect (Hit, Graze) are bold in the cell.

#### Ambusher Actions

**Opportunist**: Cost `❶↺`, traits Reaction, granted by Opportunist

- Description: *An ally's blow lands, and you are already striking at the opening it made.*
- Frequency: Once per round
- Trigger: An ally Hits a creature within your reach.
- Effect:

  > Make a Quick Strike against that creature. It is Off-Guard to this Strike.

- Automation:

  ```
  [VISIBLE foe in reach]
  [EFFECT SUBORDINATE: Quick Strike]
  [LIMIT 1 round]
  ```

#### Berserker Actions

**Rage**: Cost `1`, granted by Berserker Calling

- Description: *You let your fury off its chain.*
- Requirements: You are not Raging.
- Duration: 10 rounds
- Effect:

  > You are Raging for 10 rounds. While Raging you gain Temporary Vigor equal to your level + Might, +2 melee damage and a −1 Condition penalty to Evade, and you are Heedless.
  > When your Rage ends, increase your Fatigued by 1 until you spend three actions to catch your breath.

- Automation:

  ```
  [VISIBLE not effect Raging]
  [EFFECT APPLY: Raging; UNTIL: 10 rounds]
  [EFFECT APPLY: heedless; UNTIL: 10 rounds]
  ```

**End Rage**: Cost `0`, granted by Berserker Calling

- Description: *You force the fury back down before it has burned itself out.*
- Requirements: You are Raging.
- Effect:

  > Your Rage ends, increasing your Fatigued by 1 as though it had run its course.

- Automation:

  ```
  [VISIBLE effect Raging]
  [EFFECT REMOVE: Raging]
  [EFFECT REMOVE: heedless]
  ```

**Sudden Charge**: Cost `2`, traits Motion, granted by Sudden Charge

- Description: *You close the distance in a rush and strike as you arrive.*
- Effect:

  > Move twice, then make a Quick Strike. Your Moves may provoke Intercepts as normal.

- Automation:

  ```
  [EFFECT SUBORDINATE: Move]
  [EFFECT SUBORDINATE: Move]
  [EFFECT SUBORDINATE: Quick Strike]
  ```

**Blood in the Water**: Cost `⓿↺`, traits Reaction, granted by Blood in the Water

- Description: *An enemy falls to your blow, and your fury burns the brighter for it.*
- Trigger: Your Strike leaves a creature Dying, Unconscious or dead while you are Raging.
- Requirements: You are Raging.
- Effect:

  > Your Rage's remaining duration resets to 10 rounds.

- Automation:

  ```
  [VISIBLE effect Raging]
  [EFFECT APPLY: Raging; UNTIL: 10 rounds]
  [EFFECT APPLY: heedless; UNTIL: 10 rounds]
  ```

**Moment of Clarity**: Cost `0`, granted by Moment of Clarity

- Description: *You push the red haze back long enough to think.*
- Frequency: Once per encounter
- Requirements: You are Heedless.
- Effect:

  > You push back your rage for a moment in order to think clearly. You lose your Heedless condition for the rest of this Rage.

- Automation:

  ```
  [VISIBLE heedless]
  [EFFECT REMOVE: heedless]
  [LIMIT 1 encounter]
  ```

#### Blood Mage Actions

**Scar Ward**: Cost `❶↺`, traits Reaction, granted by Scar Ward

- Description: *You pay in blood to blunt the magic that reaches you.*
- Frequency: Once per round
- Trigger: You take damage from a Blast or Blight that you can perceive.
- Effect:

  > Lose 2 Vigor (remaining at 1 or more) and reduce that instance of incoming damage by 5 after other mitigation. Vigor paid for this Maneuver is not reduced by its effect.

- Automation:

  ```
  [LIMIT 1 round]
  ```

#### Bravo Actions

**Panache**: Cost `⓿↺`, traits Reaction, granted by Bravo Calling

- Description: *A fine stroke or a well-turned word leaves you riding high.*
- Trigger: You critically succeed on a Strike, or you succeed at a Feint or a Demoralize.
- Requirements: You do not have Panache.
- Effect:

  > You gain Panache. You can hold one Panache at a time, and you keep it until you spend it or the encounter ends.

- Automation:

  ```
  [VISIBLE not effect Panache]
  [EFFECT APPLY: Panache; UNTIL: encounter]
  ```

**Finisher**: Cost `1`, granted by Finisher

- Description: *You spend your Panache on a single telling stroke.*
- Requirements: You have Panache.
- Effect:

  > Spend your Panache and make a Quick Strike, with the following effects:
  > Hit Add 2d6 precision damage.
  > Graze Add 1d6 precision damage.
  > You lose the Panache either way.

- Automation:

  ```
  [VISIBLE effect Panache]
  [EFFECT REMOVE: Panache]
  [EFFECT SUBORDINATE: Quick Strike]
  ```

**Opportune Parry**: Cost `⓿↺`, traits Reaction, granted by Opportune Parry

- Description: *An enemy's failed attack becomes your hold on its weapon.*
- Trigger: A creature's Strike against you is Stopped (a Graze or a Miss) while you have Panache.
- Requirements: You have Panache.
- Effect:

  > You Parry that Strike without spending an action: your weapon and the attacking weapon are in a neutral Bind, and you may attempt to Gain Control at once, at no cost.

- Automation:

  ```
  [VISIBLE effect Panache]
  ```

**Extravagant Parry**: Cost `1`, granted by Extravagant Parry

- Description: *You make a show of your guard, and dare them to test it.*
- Requirements: You are wielding a one-handed weapon, and you have a free hand or that weapon has the Parry trait.
- Effect:

  > You gain a +2 Situation bonus to Guard until your next Opportunity. You lose this bonus if you no longer meet this Maneuver's requirement. If a creature misses you with a Strike while you have this bonus, you gain Panache.

- Automation:

  ```
  [VISIBLE free hand or weapon parry]
  [EFFECT APPLY: Extravagant Parry; UNTIL: giver opportunity]
  ```

#### Hunter Actions

**Mark Prey**: Cost `1`, traits Concentrate, granted by Hunter Calling

- Description: *You fix your attention on one creature and do not let it go.*
- Effect:

  > Choose one creature you can see. It is your prey until you Mark another or the encounter ends.

- Automation:

  ```
  [VISIBLE foe in sight]
  [EFFECT MARK: enemies]
  ```

**No Escape**: Cost `❶↺`, traits Motion, Reaction, granted by No Escape

- Description: *Your prey runs, and you are right behind it.*
- Trigger: Your prey Moves away from you.
- Effect:

  > Move up to your Speed toward it. This does not provoke Reactions from your prey.

- Automation:

  ```
  [VISIBLE foe in sight]
  [EFFECT SUBORDINATE: Move]
  ```

#### Necromancer Actions

**Death Echo**: Cost `⓿↺`, traits Reaction, granted by Death Echo

- Description: *You catch the echo a faltering life leaves behind.*
- Frequency: Once per round
- Trigger: A living creature you can perceive within 15 feet takes a Wound or becomes Spent.
- Requirements: You hold no Death Echo.
- Range: 15 feet
- Effect:

  > You capture a Death Echo. You can hold only one, and it fades when the encounter ends.

- Automation:

  ```
  [VISIBLE not effect Death Echo]
  [EFFECT APPLY: Death Echo; UNTIL: encounter]
  [LIMIT 1 round]
  ```

**Release the Echo**: Cost `0`, granted by Death Echo

- Description: *You loose the echo you hold into your next attack.*
- Requirements: You hold a Death Echo.
- Effect:

  > Expend your Death Echo before one of your own Strikes or damaging Casts. If that Attack Hits, add +2 damage to one creature Hit.

- Automation:

  ```
  [VISIBLE effect Death Echo]
  [EFFECT REMOVE: Death Echo]
  ```

**Read the Veil**: Cost `1`, granted by Read the Veil

- Description: *You look for the signs that tell how close a creature is to death.*
- Range: 6 feet
- Effect:

  > Examine a creature you can Observe within 6 feet. Learn whether it is Spent, visibly Wounded, or dead; supernatural disguises may require a separate Awareness check at GM discretion. This reveals neither hidden exact Vigor nor unobserved causes of death.

- Automation:

  ```
  [VISIBLE creature within 6]
  ```

**Borrowed Resolve**: Cost `❶↺`, traits Reaction, granted by Borrowed Resolve

- Description: *You spend your echo to keep an ally standing.*
- Frequency: Once per round
- Trigger: An ally within 6 feet suffers damage that would reduce them to 0 Vigor.
- Requirements: You hold a Death Echo. The ally must be able to perceive you.
- Range: 6 feet
- Effect:

  > Expend your Death Echo to reduce that instance of damage by 2, possibly preventing them from becoming Spent.

- Automation:

  ```
  [VISIBLE effect Death Echo]
  [VISIBLE ally within 6]
  [EFFECT REMOVE: Death Echo]
  [LIMIT 1 round]
  ```

**Harvest the Fallen**: Cost `1`, granted by Harvest the Fallen

- Description: *You draw an echo from a body not yet cold.*
- Frequency: Once per encounter
- Requirements: You hold no Death Echo.
- Range: 3 feet
- Effect:

  > Capture a Death Echo from a corpse within 3 feet that died within the past minute. No creature may supply more than one Echo in this way. This does not animate or control the corpse.

- Automation:

  ```
  [VISIBLE not effect Death Echo]
  [EFFECT APPLY: Death Echo; UNTIL: encounter]
  [LIMIT 1 encounter]
  ```

#### Spellblade Actions

**Spellbound Edge**: Cost `1`, granted by Spellbound Edge

- Description: *You lay the nature of a spell along your blade.*
- Requirements: You are Trained in Melee and one magical parent, and you know a damaging spell from that parent.
- Effect:

  > Choose one damage type dealt by that spell. Your next Focused Melee Strike begun before the end of your next Opportunity may deal the chosen type instead of its usual type. It remains a Zoned Blow, uses Melee proficiency and weapon dice, and gains no spell Damage Dice or other spell effects.

- Automation:

  ```
  [EFFECT APPLY: Spellbound Edge; UNTIL: giver opportunity end]
  ```

**Spellstrike**: Cost `4`, traits Prepared, granted by Spellstrike

- Description: *You prepare a single blow that carries both steel and spell.*
- Requirements: You are Trained in Melee and one magical parent, and you know a damaging Cast from that parent.
- Effect:

  > Declare a Prepared melee Attack against one target in Reach and choose one known damaging spell, then make a Focused Strike. On a Hit, deal normal Focused Melee Strike damage plus ONE base damage die from the spell, with both parts treated as a single Zoned Blow against the same Zone (Protection applies once). On a Graze, use Focused Strike Graze damage with no spell die. On a Critical Hit, double the weapon damage after Protection as for Focused Strike, then add one undoubled spell die. No other effects of the spell apply. Roll using Melee, not magical proficiency.

- Automation:

  ```
  [VISIBLE foe in reach]
  [EFFECT SUBORDINATE: Focused Strike]
  ```

#### Summoner Actions

**Call Manifestation**: Cost `2`, granted by Call Manifestation

- Description: *You give your magic a small shape of its own.*
- Requirements: You have no manifestation.
- Range: 6 feet
- Duration: Until the encounter ends, you are Unconscious, or it is dismissed
- Effect:

  > Create one 1-foot manifestation in an unoccupied square within 6 feet. You may have only one.

- Automation:

  ```
  [VISIBLE not effect Manifestation]
  [EFFECT APPLY: Manifestation; UNTIL: encounter]
  ```

**Command**: Cost `1`, granted by Call Manifestation

- Description: *You direct your manifestation to move or to strike.*
- Requirements: You have a manifestation, and it is your Opportunity.
- Effect:

  > Your manifestation either Moves up to its Speed or Strikes an adjacent creature (Zoned Blow, 1d4 damage, using the chosen parent’s attack bonus).

- Automation:

  ```
  [VISIBLE effect Manifestation]
  ```

**Dismiss Manifestation**: Cost `0`, granted by Call Manifestation

- Description: *You let your manifestation come apart.*
- Requirements: You have a manifestation.
- Effect:

  > Your manifestation vanishes.

- Automation:

  ```
  [VISIBLE effect Manifestation]
  [EFFECT REMOVE: Manifestation]
  ```

**Interposing Form**: Cost `❶↺`, traits Reaction, granted by Interposing Form

- Description: *Your manifestation takes the blow in someone's place.*
- Frequency: Once per round
- Trigger: You or an ally within 3 feet of your manifestation would take damage from a Zoned Attack.
- Requirements: You have a manifestation.
- Effect:

  > Dismiss the manifestation and reduce that instance of damage by 2 after Protection. This is physical interception, not Resistance.

- Automation:

  ```
  [VISIBLE effect Manifestation]
  [EFFECT REMOVE: Manifestation]
  [LIMIT 1 round]
  ```

#### Weaponmaster Actions

**Hold Fast**: Cost `⓿↺`, traits Reaction, granted by Hold Fast

- Description: *You take the strain of a failed attack on yourself rather than leave an opening.*
- Trigger: One of your Strikes is Stopped and would Expose you.
- Effect:

  > Take 1 Vigor damage per level and Expose nothing instead.

- Automation:

  ```
  [EFFECT IMMUNE: expose]
  ```

### `data/actions_skill.xlsx`

**Feint** (Guile Actions), Automation: the lines it had are kept, and two are added below them:

  ```
  [EFFECT APPLY: Panache; UNTIL: encounter; IF: RESULT(success); IF: RANK(Bravo >= trained)]
  [EFFECT APPLY: Panache; UNTIL: encounter; IF: RESULT(critical success); IF: RANK(Bravo >= trained)]
  ```

**Demoralize** (Intimidation Actions), Automation: the lines it had are kept, and two are added below them:

  ```
  [EFFECT APPLY: Panache; UNTIL: encounter; IF: RESULT(success); IF: RANK(Bravo >= trained)]
  [EFFECT APPLY: Panache; UNTIL: encounter; IF: RESULT(critical success); IF: RANK(Bravo >= trained)]
  ```

### `assets/roster.json`, the `callings` block

| Calling | What changed in its one-line summary |
|---|---|
| Berserker | "for 10 rounds", and "−1 Evade" is "a −1 Condition penalty to Evade" |
| Weaponmaster | "Drilled:" is gone; the +2 is a Condition bonus to attack rolls; the further Groups by rank |
| Spellshaper | The increases by rank |
| Blood Mage | The increases by rank |
| Necromancer | "release it", and the increases by rank |
| Summoner | The Strike's die by rank |
| Spellblade | The increases by rank |

Ambusher, Bravo and Hunter are unchanged.

## Still by hand, and what each would need

The grammar has no word for damage, Vigor or Protection. That is most of this list.

| Row or Talent | By hand | The word it would need |
|---|---|---|
| Sneak Attack, Bleeding Wound, Rage's +2, Finisher's dice, the Hunter's precision damage, Blood Price, Deeper Offering, a released Death Echo, Spellbound Edge's type and bonus, Spellstrike's spell die, Second Nature, the manifestation's Strike | The damage | A damage word: dice or a bonus on a Hit, with its type |
| Rage's Temporary Vigor, Blood Price's cost, Scar Ward's 2, Crimson Focus, Hold Fast's 1 per level | The Vigor | A word that gives, takes or lends Vigor |
| Scar Ward, Borrowed Resolve, Interposing Form | The damage reduced | A word that reduces one instance of damage |
| Thick Hide | The +1 Protection | A Protection word |
| Every Reaction row | Clicking the row when its Trigger happens | A trigger the system watches for, so the row is offered |
| Opportunist | "It is Off-Guard to this Strike" | What a part changes |
| No Escape | "toward it", and no Reactions from the prey | What a part changes |
| Flicker Step, Fighting Together | The free Step after a Hit | A part that follows a Hit |
| Surprise Attacker, Twist the Blade, Unbalancing Blow, Hobbling Strike, Grave Pressure | Putting the Condition on | `APPLY` on a Talent's own row, with a trigger |
| The Hunter's rows and Talents | Which creature is the prey, for any line | A mark read from another row (Mark Prey names it; nothing reads it) |
| Hunter's Aim, the Weaponmaster's +2 | Ticking the box | A test for the kind of Strike, and for a weapon's Group |
| Hunter's Aim | Ignoring your prey's Concealed condition and Lesser Cover | A line that sets cover or concealment aside for one Strike |
| Guarded Conduit | "wielding a melee weapon" is not tested | A test for what is in hand on a bonus line |
| Running Mark | Marking as part of a Move | A row performed as part of a movement |
| Read the Quarry | What you learn | Nothing: it is the GM's answer |
| Rage, End Rage | Fatigued when the Rage ends; Deaf to Pain | A line that lands when a window closes |
| Bravo Calling | The Speed bonus on a Step, a Rush or a Leap (the line reaches a Move) | `SPEED` on a Talent reaching every movement |
| Bravo's Entrance | Panache as the encounter begins | A line that lands at the encounter's start |
| Nimble Recovery | The free Recenter | Recenter as a part, or a cost made cheaper |
| Elegant Buckler | The +2 from a buckler | A line that changes a Gear bonus |
| Opportune Parry | Forming the Bind (Form a Bind on the sheet), then Gain Control, which the sheet charges for | A row that forms a Bind |
| Extravagant Parry | Losing the bonus when you no longer meet the requirement; "one-handed" is not tested; Panache on a miss | An ending that is an event of its own |
| Spellbound Edge | The damage type chosen; the Effect stays until its window ends, used or not | A choice kept on an Effect |
| Spellstrike | Everything about the damage. The row is Prepared and its Focused Strike is free | A damage word |
| The Spellshaper's five Talents, Sanguine Reach | All of it | Words for a Cast's range, area and duration |
| Command, Long Leash, Hardened Manifestation | The manifestation is not a creature the system knows: place a token and move it yourself | A summoned creature |
| Hold the Line, Punishing Blow | When an Intercept is offered, and what it disrupts | Words for Intercept's triggers |
| Read the Veil | What you learn | Nothing: it is the GM's answer |

Three more things to know at the table:

- **A held thing is tracked in an encounter alone.** Raging, Panache, a Death Echo, a
  Manifestation, Spellbound Edge and Extravagant Parry each go on with a window, and a line with
  a window puts nothing on outside an encounter. The row's card says so.
- **Heedless is one Condition.** Moment of Clarity and End Rage take it off whoever put it on.
- **Blood in the Water puts Heedless back** on a Berserker who had used Moment of Clarity in the
  same Rage, because its line renews Heedless along with the Rage. Take it off from the token.
  Found in the live drive. Without that line Heedless would end before a renewed Rage did.
- **Opportunist's `[VISIBLE foe in reach]`, and the like, only say when a row is listed.** Nothing
  is refused: Show every Maneuver lists the rest.

## Found beside it, and not touched

- **Bull Rush** (`actions_skill.xlsx`) could now carry `[EFFECT SUBORDINATE: Move]` and `[EFFECT
  SUBORDINATE: Shove]`. Since 0.52.0 a Maneuver that is one of several parts lands its cheapest
  version's lines, which was the obstacle. Your word was the Callings, so I left it.
- **Guile Actions, row 2** has two yellow cells of yours (Description and Automation). Left.
- **`talents_ancestries.xlsx`** is your own save of this morning. Not touched.
- **The handbook.** No redline is proposed: the book carries no specific Talent until you say.

## How it was checked

- **Every cell against the backups.** 332 untouched filled cells of `talents_callings.xlsx` and
  1,013 of `actions_skill.xlsx` are the same in value, in bold and italic runs and in style. The
  198 written cells and the 25 new rows equal what was meant, bold labels included. No fill is
  left, and all 55 rows read Yes.
- **Every line read by the system's own grammar**: 82 cells, no error and no warning, before
  anything was written.
- **The content loop in a scratch copy** of the committed tree with these workbooks ran to its
  end: 157 of 157 actions, 56 of 65 Constellations, 256 of 335 Talents, 62 Maneuver markers
  expanded and none printed raw. I read every warning. One names these rows (Mark Prey, item 6
  above). The red-cell tool's dry run there: 0 of 506 cells unread, 108 marked `N/A`.
- **The built Talents and rows** were read in the scratch pack sources: 55 Talents, each with a
  Description and no unread line; 25 rows with the right cost, Reaction flag, traits and rules,
  none basic; Feint and Demoralize with their two new lines.
- **In the project**: the self-test (432 checks), the style check and `build_all.mjs --check`
  pass. That check rewrote `build-report.xlsx`.
- **Driven in Foundry for the release** (0.52.1), as the GM, with a temporary character given
  fifteen of the Talents: the grants, the Maneuvers tab, Rage with Moment of Clarity, Blood in
  the Water and End Rage, Panache with Extravagant Parry, Finisher and Feint, Mark Prey, Death
  Echo, the Manifestation rows, Hold Fast's button, Sudden Charge, Guarded Conduit and Hunter's
  Aim. The 0.52.1 changelog entry has the numbers. Not driven: Opportunist, No Escape and
  Spellstrike from their shipped rows (their shapes were driven with test rows for 0.52.0),
  the rows that are only listed and paid for, a Rage running out, a player's client, and the
  character wizard with a new Calling.
