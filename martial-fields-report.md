# The martial sheets: every cell, old and new (2026-12-06, system 0.53.0)

You asked: "Review, reformat (to be like the other talent spreadsheets we have recently updates),
and add content/automation for everything in talents_martial.xlsx. Then enable all of them."

This lists what was written in `data/talents_martial.xlsx`, the new `data/actions_martial.xlsx`,
and one cell of `data/actions_skill.xlsx` (Bull Rush). The files as you saved them are in
`backup/pre-0.53.0/`. Every other cell was compared with the backup afterwards and is unchanged.

## Read these first: calls that are yours to change

1. **Master Cut** is "+2 Situation to the attack roll of your Riposte" (your answer). Counter
   left the game with v4.21, so the old text had nothing to act on. It is a checkbox in the
   Riposte's roll window: the system does not know by itself that a Strike is a Riposte's.
2. **Feeling** now says "When you critically fail to Gain Control" where it said "When your Gain
   Control Misses". Since 0.27.0 a plain Failure already leaves the Bind neutral, so as written
   the Talent did nothing.
3. **Read the Steel** says "armor type" where it said "material". Materials left the game with
   v4.21.
4. **Sure Grip**'s second sentence is plain now: "When a Disarm would take a Familiar weapon from
   your grip, you keep hold of it and your grip is loosened instead." The +2 is a checkbox.
5. **Five Talents grant a row** in the new workbook, as the Callings' Talents do: Quick Draw,
   Read the Steel, Reactive Strike, Aim and Loose and Move. Read the Steel and Aim lost the cost
   glyph in their name; the row carries the cost.
6. **Reactive Strike's row** makes an ordinary Quick Strike at no further cost. A true Intercept
   allows the defender a basic Defense only; this Strike lets the defender answer with a
   Reaction. The word for "this Strike is an Intercept" does not exist yet.
7. **Aim** carries the Concentrate trait (your text), so it costs two actions while Heedless.
8. **Aim lasts through the end of your next Opportunity**, as its Effect says. The line is
   `UNTIL: giver opportunity end`.
9. **Loose and Move** is once per round by its `[LIMIT 1 round]` block. Nothing checks that you
   made a ranged Strike first.
10. **Quick Draw's row** costs nothing and makes your next two draws or stows free. That it is
    one item in each hand is not checked.
11. **Bull Rush** (`data/actions_skill.xlsx`) performs a Move and then Shove as its one-action
    version, for the row's two actions. The extra feet of the push are by hand.
12. **Enabling these makes Ranged ship.** A Calling that trains "Melee or Ranged" can now pick
    either.

## Every cell

### Melee

Old columns: Talent, Tier, Root, Requires, Prerequisites, Description, Effect, Feeds, Grants, Choice, Free Talent, Enabled?, Aura, Automation.
New columns: Talent, Tier, Root, Prerequisites, Description, Effect, Attribute, Enabled?, Automation.

**Melee Training**

- Description: was `(empty)`
  now `You know how to stand in a fight with a weapon in your hand, and how to punish anyone who walks into its reach.`

**Weapon Familiarity**

- Description: was `(empty)`
  now `You have trained with one family of weapons until its weight and balance hold no surprises.`
- Attribute: was `(empty)`
  now `Might`
- Enabled?: was `(empty)`
  now `Yes`
- Automation: was `(empty)`
  now `[CHOICE Weapon Group or Technical Weapon]`
- Column dropped, its cell moved into Automation: Choice: Weapon Group or Technical Weapon

**Quick Draw**

- Description: was `(empty)`
  now `Your hand finds the hilt before the thought is finished.`
- Effect: was `Use a Reaction ⓿↺ to draw or stow an item, weapon, or shield in each hand (or in both hands, if it requires two hands).`
  now `You gain the Quick Draw Maneuver. / @Maneuver[Quick Draw]`
- Attribute: was `(empty)`
  now `Might`
- Enabled?: was `(empty)`
  now `Yes`
- Automation: was `(empty)`
  now `[MANEUVER Quick Draw]`

**Turn the Weapon**

- Description: was `(empty)`
  now `Every weapon has a blunt end, and you know how to use it.`
- Attribute: was `(empty)`
  now `Might`
- Enabled?: was `(empty)`
  now `Yes`
- Automation: was `(empty)`
  now `N/A`

**Sure Grip**

- Description: was `(empty)`
  now `Your weapon stays in your hand when a lesser grip would have lost it.`
- Effect: was `+2 Situation bonus to your Guard against Disarm regarding a Familiar weapon. When a Disarm against you would succeed, you keep hold of the weapon and suffer only the loosened grip.`
  now `You gain a +2 Situation bonus to your Guard against a Disarm of a weapon you are Familiar with. When a Disarm would take a Familiar weapon from your grip, you keep hold of it and your grip is loosened instead.`
- Attribute: was `(empty)`
  now `Might`
- Enabled?: was `(empty)`
  now `Yes`
- Automation: was `(empty)`
  now `[EFFECT DEF: 2 situation, guard; IF: CLAIM(against a Disarm of a weapon you are Familiar with)]`

**Read the Steel** (was "Read the Steel ❶")

- Description: was `(empty)`
  now `You read an opponent's armor the way a smith would, plate by plate, looking for where it gives.`
- Effect: was `Study one creature you can see. Until the end of the encounter you know the Protection and the material of each of its Zones, and your Strikes against it ignore 1 Protection.`
  now `You gain the Read the Steel Maneuver. / @Maneuver[Read the Steel]`
- Attribute: was `(empty)`
  now `Might`
- Enabled?: was `(empty)`
  now `Yes`
- Automation: was `(empty)`
  now `[MANEUVER Read the Steel]`

**Reactive Strike**

- Description: was `(empty)`
  now `A reaching hand or a turned back within your reach is an invitation you accept.`
- Effect: was `Your Intercept ❶↺ also triggers when an Observed creature within your Reach begins a Manipulate Maneuver, or a Motion Maneuver that would carry it out of your Reach. You may only use this with weapons in which you are at least Expert. On a Critical Hit, the triggering Maneuver is disrupted: it fails, and any actions still to come in it are lost.`
  now `Your Intercept ❶↺ also triggers when an Observed creature within your Reach begins a Manipulate Maneuver, or a Motion Maneuver that would carry it out of your Reach. You gain the Reactive Strike Maneuver for those triggers. / @Maneuver[Reactive Strike]`
- Attribute: was `(empty)`
  now `Might`
- Enabled?: was `(empty)`
  now `Yes`
- Automation: was `(empty)`
  now `[MANEUVER Reactive Strike]`

**Feeling**

- Description: was `(empty)`
  now `You read the pressure in the bind before you commit to it.`
- Effect: was `You read the pressure in the bind before you commit to it. When your Gain Control Misses, the target does not take Control of your weapon; the Bind is simply neutral.`
  now `When you critically fail to Gain Control, the target does not take Control of your weapon; the Bind is simply neutral.`
- Attribute: was `(empty)`
  now `Might`
- Enabled?: was `(empty)`
  now `Yes`
- Automation: was `(empty)`
  now `N/A`

**Winding**

- Description: was `(empty)`
  now `You cut from the bind without leaving it.`
- Effect: was `While you Control a foe's weapon, your Committed Strike ❸ against that foe is not Weighted, and your Strikes against that foe do not end the Bind. You cut from the bind without leaving it.`
  now `While you Control a foe's weapon, your Committed Strike ❸ against that foe is not Weighted, and your Strikes against that foe do not end the Bind.`
- Attribute: was `(empty)`
  now `Might`
- Enabled?: was `(empty)`
  now `Yes`
- Automation: was `(empty)`
  now `N/A`

**Master Cut**

- Description: was `(empty)`
  now `Your parry and your cut are one motion.`
- Effect: was `When you Counter, you gain a +2 Situation bonus to the Defense you roll against the triggering attack. Your parry and your cut are one motion.`
  now `When you Riposte, that Quick Strike gains a +2 Situation bonus to its attack roll.`
- Attribute: was `(empty)`
  now `Might`
- Enabled?: was `(empty)`
  now `Yes`
- Automation: was `(empty)`
  now `[EFFECT ATK: 2 situation; IF: CLAIM(on a Riposte)]`

### Ranged

Old columns: Talent, Tier, Root, Requires, Prerequisites, Description, Effect, Feeds, Grants, Choice, Free Talent, Enabled?, Aura.
New columns: Talent, Tier, Root, Prerequisites, Description, Effect, Attribute, Enabled?, Automation.

**Ranged Training**

- Description: was `(empty)`
  now `You can put an arrow, a bolt, a stone or a thrown blade where you mean it to go.`
- Enabled?: was `(empty)`
  now `Yes`
- Automation: was `(empty)`
  now `N/A`

**Aim** (was "Aim ❶")

- Description: was `(empty)`
  now `You take a breath, settle the weapon, and let the target come to the point of it.`
- Effect: was `Concentrate Choose one creature you can Observe within your weapon's range. Your next ranged Strike against it before the end of your next Opportunity gains a +1 Situation bonus, and on a Hit you may choose the Zone it strikes.`
  now `You gain the Aim Maneuver. / @Maneuver[Aim]`
- Attribute: was `(empty)`
  now `Agility`
- Enabled?: was `(empty)`
  now `Yes`
- Automation: was `(empty)`
  now `[MANEUVER Aim] / [EFFECT ATK: 1 situation; IF: EFFECT(Aiming); IF: CLAIM(on your next ranged Strike at the creature you Aimed at)]`

**Loose and Move**

- Description: was `(empty)`
  now `You are already moving as the string comes back to rest.`
- Effect: was `After making a ranged Strike, you may Step ⓿ once per round.`
  now `You gain the Loose and Move Maneuver. / @Maneuver[Loose and Move]`
- Attribute: was `(empty)`
  now `Agility`
- Enabled?: was `(empty)`
  now `Yes`
- Automation: was `(empty)`
  now `[MANEUVER Loose and Move]`

**Steady Release**

- Description: was `(empty)`
  now `Patience finds the gap.`
- Effect: was `Your ranged Strikes ignore a target's Lesser Cover (the +1 it grants, and the Zone rule) if you have not Moved this round. Patience finds the gap.`
  now `Your ranged Strikes ignore a target's Lesser Cover (the +1 it grants, and the Zone rule) if you have not Moved this round.`
- Attribute: was `(empty)`
  now `Agility`
- Enabled?: was `(empty)`
  now `Yes`
- Automation: was `(empty)`
  now `N/A`

### The new rows (`data/actions_martial.xlsx`)

Tab `Melee Actions`:

**Quick Draw**

- Constellation: `Melee`
- Action: `Quick Draw`
- Cost: `⓿↺`
- Traits: `Reaction, Manipulate`
- Type: `Talent Maneuver`
- Prerequisites: `Quick Draw`
- Description: `Steel is in your hand, or out of it, before anyone has marked the motion.`
- Effect: `Draw or stow an item, weapon or shield in each hand, or one that needs both hands.`
- Automation: `[EFFECT SUBORDINATE: Interact] / [EFFECT SUBORDINATE: Interact]`
- Enabled?: `Yes`

**Read the Steel**

- Constellation: `Melee`
- Action: `Read the Steel`
- Cost: `1`
- Type: `Talent Maneuver`
- Prerequisites: `Read the Steel`
- Description: `You study how the armor sits and where it gaps.`
- Effect: `Study one creature you can see. Until the end of the encounter you know the Protection and the armor type of each of its Zones, and your Strikes against it ignore 1 Protection.`
- Automation: `[VISIBLE creature in sight] / [EFFECT MARK: all]`
- Enabled?: `Yes`

**Reactive Strike**

- Constellation: `Melee`
- Action: `Reactive Strike`
- Cost: `❶↺`
- Traits: `Reaction`
- Type: `Talent Maneuver`
- Prerequisites: `Reactive Strike`
- Description: `The opening lasts a heartbeat. That is long enough.`
- Trigger: `An Observed creature within your Reach begins a Manipulate Maneuver, or a Motion Maneuver that would carry it out of your Reach.`
- Requirements: `You are wielding a melee weapon in which you are at least Expert.`
- Effect: `Make a Quick Strike against the triggering creature, as an Intercept. On a Critical Hit, the triggering Maneuver is disrupted: it fails, and any actions still to come in it are lost.`
- Automation: `[VISIBLE melee weapon] / [VISIBLE foe in reach] / [EFFECT SUBORDINATE: Quick Strike]`
- Enabled?: `Yes`

Tab `Ranged Actions`:

**Aim**

- Constellation: `Ranged`
- Action: `Aim`
- Cost: `1`
- Traits: `Concentrate`
- Type: `Talent Maneuver`
- Prerequisites: `Aim`
- Description: `You hold the shot until the target fills your eye.`
- Requirements: `You are wielding a ranged weapon.`
- Effect: `Choose one creature you can Observe within your weapon's range. Your next ranged Strike against it before the end of your next Opportunity gains a +1 Situation bonus, and on a Hit you may choose the Zone it strikes.`
- Automation: `[VISIBLE ranged weapon] / [VISIBLE foe in sight] / [EFFECT APPLY: Aiming; UNTIL: giver opportunity end]`
- Enabled?: `Yes`

**Loose and Move**

- Constellation: `Ranged`
- Action: `Loose and Move`
- Cost: `0`
- Type: `Talent Maneuver`
- Prerequisites: `Loose and Move`
- Description: `The shot is away and you are no longer where you stood.`
- Frequency: `Once per round`
- Requirements: `You have just made a ranged Strike.`
- Effect: `Step.`
- Automation: `[VISIBLE ranged weapon] / [EFFECT SUBORDINATE: Step] / [LIMIT 1 round]`
- Enabled?: `Yes`

## Bull Rush (`data/actions_skill.xlsx`, Athletics Actions)

- Automation: was `N/A`
  now `[EFFECT SUBORDINATE: Move] / [EFFECT SUBORDINATE: Shove]`

## What stays by hand, and the word each would need

| Talent or row | By hand | The word it would need |
|---|---|---|
| Turn the Weapon | the damage type and the smaller die | a word that changes a Strike's damage |
| Sure Grip | keeping the weapon in hand; ticking the box | a word that changes a Maneuver's result against you |
| Read the Steel | what the GM tells you; the 1 Protection ignored | a word for Protection, read by a mark |
| Reactive Strike | clicking the row at its Trigger; the disrupted Maneuver | a trigger that offers a Reaction row; a word that makes a part's Strike an Intercept |
| Feeling | on a Critical Failure, press Make neutral on the Bind line | a Talent that changes Gain Control's result |
| Winding | forming the Bind again after your Strike ends it | a word that keeps a Bind through a Strike |
| Master Cut | ticking the box on a Riposte | a condition for "this Strike is a Riposte" |
| Aim | ticking the box on the Strike it applies to; choosing the Zone on a Hit | a mark read by a bonus on another row; a word for the Zone a Hit lands on |
| Loose and Move | that a ranged Strike came first | a trigger on your own Strike |
| Steady Release | the GM lowers the cover in the Combat window | a word that lowers a target's cover |
| Quick Draw | one item in each hand | nothing: the table's |
| Bull Rush | the extra feet of the Shove | a word for forced movement |

## How it was checked

- Every kept cell of `talents_martial.xlsx` compared with the backup: 61 unchanged cells equal,
  53 written as meant, 12 Attribute cells filled, and the one dropped cell is Weapon
  Familiarity's Choice, which is in its Automation cell now.
- `actions_skill.xlsx`: one cell changed, 1,014 other filled cells unchanged.
- Every line read by the system's own grammar with no error and no warning.
- The content loop in a scratch copy: 57 of 65 Constellations, 269 of 335 Talents and 162 of 162
  actions, 67 Maneuver markers expanded and none printed raw. The smoke test on that build is
  clean, and so is the style check.
