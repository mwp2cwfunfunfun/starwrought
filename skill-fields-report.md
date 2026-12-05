# Skill Actions and Skill Talents: what was filled in

Written on 2026-12-05 into `data/actions_skill.xlsx` and `data/talents_skills.xlsx`, through Excel, at your word.
The files as you saved them (13:53 and 13:52) are in `backup/pre-0.49.0/`.

| | Actions | Talents |
|---|---|---|
| Rows changed | 44 of 45 | 47 of 60 |
| Description | 34 | 1 |
| Automation | 43 | 47 |
| Cost | 11 | 0 |
| Type | 12 | 0 |
| Traits | 3 | 0 |
| Cells in all | 103 | 48 |

Nothing is built. `sync_content.cmd` and then Sync content in Foundry are yours to run.

## Read these first

These are the places where I made a call you may want to change.

1. **Wrong-Footed on yourself cannot be written yet.** Disarm, Shove, Trip and Feint each make *you* Wrong-Footed to the target on a bad result. A line can put Wrong-Footed on you, but it would count against nobody: the system reads "against X" as whoever applied it, and you applied it to yourself. So those results are notes, not lines. The target's Wrong-Footed (Feint's Success and Critical Success) is a line and works. The grammar document printed the self line for Trip, Shove, Disarm and Feint. At your word it was corrected the same day (section 5, Putting Effects on).
2. **Rally gives nothing by itself.** The only word for a bonus handed to an ally would let it land on the wrong roll (a Wind check would use it up) and offers Diplomacy first, not a Defense. Rally rolls, and the +1 is a note, like Bolster's.
3. **Well-Read is no longer raised by Heedless.** Well-Read carries Concentrate, and its cell now performs Recall Knowledge as part of itself. A row that acts that way is not reached by Heedless's extra action, and the build says so in one warning. The other choice is a row that only shows its card. I kept the line.
4. **Grapple now carries the Attack trait** (it had `Reaction`), as Trip, Shove, Disarm and Reposition do. One consequence: a Grapple now ends Taking Cover.
5. **Bull Rush's row pays ❷ and does nothing else.** Shove's own results by cost would misfire if Bull Rush performed it (Bull Rush costs ❷, so Shove's ❷ lines would land where its ❶ lines belong). Until there is a word for that, use Move and Shove from their own rows.
6. **Demoralize has two lines for a cost of ⓿.** They are for No Quarter, which performs Demoralize for free. Without them No Quarter's Demoralize would apply nothing.
7. **Two cells have a note where the plan said `N/A`:** Sure Seat and Convalescent Care. Each has something the system does not do, so a note is the honest mark. Train Animal rolls nothing and stays `N/A`.
8. **Lost in the Dark has one block the plan did not list,** `[VISIBLE concealment or cover]`. Its Trigger ends "and you can Hide", and that block is how a row of another name says so.
9. **Practical Application uses `SKILL`, not `CHECK`.** The Effect says "any check". A bare `CHECK` would also put the tick-box on attacks and Defense rolls, where a foe's attack could use it up. With `SKILL` the box is offered on Skill checks only.
10. **Tool Sense reads "estimate workmanship quality" as Survey Workmanship.** The Effect does not name the Activity.
11. **Coordinated Effort's Critical Failure still reads Critical Failure on the card.** The line removes the penalty, which is what "becomes a Failure" does for Aid. The Flare offer is unchanged.
12. **Battle Cry costs ❶↺.** Your cell said `1` with the Reaction trait, so I kept the 1 and added the glyph. The handbook before v4.25 printed Battle Cry free. Type `⓿↺` if it should be.

## Slips mended

| Tab | Row | Column | Was | Is |
|---|---|---|---|---|
| Acrobatics Actions | Grab an Edge | Cost | 0 | ⓿↺ |
| Acrobatics Actions | Tumbling Retreat | Type | Maneuver | Talent Maneuver |
| Acrobatics Actions | Tumbling Retreat | Traits | (blank) | Motion |
| Acrobatics Actions | Kip Up | Type | Maneuver | Talent Maneuver |
| Acrobatics Actions | Kip Up | Traits | (blank) | Motion |
| Animal Handling Actions | Train Animal | Cost | (blank) | N/A |
| Animal Handling Actions | Sure Seat | Cost | 1 | ❶↺ |
| Animal Handling Actions | Sure Seat | Type | Maneuver | Talent Maneuver |
| Athletics Actions | Grapple | Cost | 0 | 1 to 2 |
| Athletics Actions | Grapple | Traits | Reaction | Attack |
| Athletics Actions | Bull Rush | Type | Maneuver | Talent Maneuver |
| Athletics Actions | Reliable Anchor | Cost | 1 | ❶↺ |
| Athletics Actions | Reliable Anchor | Type | Maneuver | Talent Maneuver |
| Crafting Actions | Survey Workmanship | Cost | (blank) | N/A |
| Diplomacy Actions | Rally | Type | Maneuver | Talent Maneuver |
| Diplomacy Actions | Talk Them Down | Type | Maneuver | Talent Maneuver |
| Diplomacy Actions | Command the Field | Type | Maneuver | Talent Maneuver |
| Guile Actions | Feinting Step | Type | Maneuver | Talent Maneuver |
| Intimidation Actions | Battle Cry | Cost | 1 | ❶↺ |
| Intimidation Actions | Battle Cry | Type | Maneuver | Talent Maneuver |
| Intimidation Actions | No Quarter | Cost | 0 | ⓿↺ |
| Intimidation Actions | No Quarter | Type | Maneuver | Talent Maneuver |
| Medicine Actions | Convalescent Care | Cost | (blank) | N/A |
| Medicine Actions | Treat Wounds | Cost | (blank) | N/A |
| Stealth Actions | Lost in the Dark | Cost | 1 | ❶↺ |
| Stealth Actions | Lost in the Dark | Type | Maneuver | Talent Maneuver |

Why: a Reaction with no ↺ in its Cost is treated as an ordinary Maneuver, usable only at your own Opportunity. A row a Talent grants is reported by every build until it is typed `Talent Maneuver`. Cost `N/A` on an Activity or an Endeavor is how your basic sheet marks them; a blank reads as one action. Grapple's Effect prints Quick Grab ❶ and Tackle ❷.

## Descriptions written

### Actions

| Tab | Row | Description |
|---|---|---|
| Acrobatics Actions | Balance | You cross a beam, a ledge, or a slick stone by keeping your weight exactly where it belongs. |
| Acrobatics Actions | Grab an Edge | As the ground leaves you, a hand finds something that will hold. |
| Acrobatics Actions | Tumble Through | You roll, duck, or weave through the space an opponent thought was theirs to keep. |
| Acrobatics Actions | Tumbling Retreat | You turn a retreat into a controlled roll that keeps a pursuer at a distance. |
| Acrobatics Actions | Kip Up | You rise with enough momentum to carry yourself clear. |
| Animal Handling Actions | Calm Animal | A steady voice and slow hands tell a frightened animal that the danger has passed. |
| Animal Handling Actions | Direct Animal | A word, a whistle, or a touch of the rein tells a trained animal what you need. |
| Animal Handling Actions | Train Animal | Patient days of reward and routine teach an animal one thing it will remember. |
| Athletics Actions | Climb | You haul yourself up a wall, a rope, or a rock face one hold at a time. |
| Athletics Actions | Disarm | You strike at the grip, not the body, to part an opponent from what they hold. |
| Athletics Actions | Grapple | You close the distance and take hold, turning the fight into a contest of leverage. |
| Athletics Actions | Leap | You gather yourself and clear a gap that walking could not cross. |
| Athletics Actions | Reposition | With a firm grip and a shift of your weight, you put an opponent where you want them. |
| Athletics Actions | Shove | You put your shoulder into an opponent and drive them back. |
| Athletics Actions | Swim | You pull yourself through the water, one steady stroke after another. |
| Athletics Actions | Trip | You hook a leg or sweep a foot and let the ground do the rest. |
| Crafting Actions | Brace an Object | A wedge, a spike, or a well-placed timber makes a door or a support far harder to force. |
| Crafting Actions | Field Patch | With wire, pitch, and stubbornness, you make a broken thing work a little longer. |
| Crafting Actions | Survey Workmanship | You study how a thing was made, looking for the joint that will fail first. |
| Guile Actions | Feint | You show a threat you never mean to deliver, and watch where their guard goes. |
| Insight Actions | Anticipate | You watch how an opponent sets their weight and know what is coming before it arrives. |
| Intimidation Actions | Demoralize | A shout, a promise, or a cold word tells your foes what the fight will cost them. |
| Medicine Actions | Convalescent Care | Rest, clean water, and a watchful eye give a sick body its best chance to mend. |
| Medicine Actions | Stabilize | You stop the worst of the bleeding and keep a dying companion from slipping away. |
| Medicine Actions | Treat Persistent Damage | You smother the flames, bind the wound, or wash away the poison before it can do more harm. |
| Medicine Actions | Treat Wounds | An hour of careful work closes what the fight left open. |
| Performance Actions | Bolster | A few bars of a familiar song, or a line delivered well, steadies a companion’s nerve. |
| Performance Actions | Captivate | Your performance draws every eye, and the watchers forget to look anywhere else. |
| Stealth Actions | Hide | You go still behind whatever the ground offers and let attention pass over you. |
| Stealth Actions | Sneak | You move from shadow to shadow, placing each step where it will not be heard. |
| Stealth Actions | Lost in the Dark | The instant after a failed blow gives you room to disappear. |
| Survival Actions | Find Footing | You read the ground ahead and pick out the line that will bear your weight. |
| Thievery Actions | Disable Device | You find the piece a mechanism cannot work without, and quietly take it out of play. |
| Thievery Actions | Pick Lock | With pick and tension bar, you coax a lock into believing it has met its key. |

### Talents

| Tab | Row | Description |
|---|---|---|
| Society | Society Training | You have learned how a community arranges itself, and where a stranger is expected to stand. |

Tumbling Retreat, Kip Up and Lost in the Dark use the Description of the Talent that grants them, as your other Talent Maneuvers do.

## Automation cells

A line that begins `# Not automated:` is a note. The system skips it. It says what is still done by hand.

### Actions

| Tab | Row | Was | Is |
|---|---|---|---|
| Acrobatics Actions | Balance | (blank) | `[CHECK Acrobatics]`<br>`# Not automated: the Move along the surface, the fall, and Off-Guard while you balance.` |
| Acrobatics Actions | Grab an Edge | (blank) | `[CHECK Athletics or Acrobatics vs 15]`<br>`[EFFECT APPLY: off-guard; IF: RESULT(success)]`<br>`# Not automated: taking Off-Guard off when you pull yourself up, no Evade while you hang, and the fall.` |
| Acrobatics Actions | Tumble Through | `[REQUIRES foe adjacent]` | `[VISIBLE foe adjacent]`<br>`[CHECK Acrobatics vs Awareness]`<br>`# Not automated: the Move through the target's space, and Wrong-Footed to it on a Critical Failure.` |
| Acrobatics Actions | Tumbling Retreat | (blank) | `[LIMIT 1 round]`<br>`# Not automated: the Step of your full Speed. Dragging the token is charged as a movement of its own.` |
| Acrobatics Actions | Kip Up | `[REQUIRES prone or supine]` | `[VISIBLE prone or supine]`<br>`[EFFECT REMOVE: prone]`<br>`[EFFECT REMOVE: supine]`<br>`[LIMIT 1 round]` |
| Animal Handling Actions | Calm Animal | `[REQUIRES creature within 15]` | `[VISIBLE creature within 15]`<br>`[CHECK Animal Handling vs Guard]`<br>`# Not automated: the Frightened it suppresses, the facts recalled, and no second try this encounter.` |
| Animal Handling Actions | Direct Animal | `[REQUIRES creature within 30]` | `[VISIBLE creature within 30]`<br>`[CHECK Animal Handling vs Guard]`<br>`# Not automated: the animal's own action, and one cue a round for each animal. A calm animal complies whatever the roll.` |
| Animal Handling Actions | Train Animal | (blank) | `N/A` |
| Animal Handling Actions | Sure Seat | (blank) | `# Not automated: its Trigger, and the dismount into an adjacent space.` |
| Athletics Actions | Climb | (blank) | `[CHECK Athletics]`<br>`# Not automated: the Move along the surface, the fall, and Off-Guard while you climb.` |
| Athletics Actions | Disarm | `[REQUIRES free hand or weapon disarm]`<br>`[REQUIRES creature in reach]` | `[VISIBLE free hand or weapon disarm]`<br>`[VISIBLE creature in reach]`<br>`[CHECK Athletics vs Evade or Guard]`<br>`[EFFECT APPLY: off-guard; UNTIL: giver opportunity; IF: RESULT(critical failure)]`<br>`# Not automated: the item dropped or its grip loosened, and being Wrong-Footed to the target on a Failure at ❸ (no line can yet put Wrong-Footed on you against one creature).` |
| Athletics Actions | Grapple | `[REQUIRES free hand or weapon grapple]`<br>`[REQUIRES creature in reach]` | `[VISIBLE free hand or weapon grapple]`<br>`[VISIBLE creature in reach]`<br>`[CHECK Athletics vs Evade or Guard]`<br>`[EFFECT APPLY: restrained, target; UNTIL: giver opportunity; IF: RESULT(critical success)]`<br>`[EFFECT APPLY: grabbed, target; UNTIL: giver opportunity; IF: RESULT(success)]`<br>`[EFFECT APPLY: prone; IF: RESULT(success); IF: COST(2)]`<br>`[EFFECT APPLY: off-guard; UNTIL: giver opportunity; IF: RESULT(critical failure); IF: COST(1)]`<br>`[EFFECT APPLY: prone; IF: RESULT(critical failure); IF: COST(2)]`<br>`# Not automated: on a Tackle, the target knocked Prone or Supine (your choice).` |
| Athletics Actions | Reposition | `[REQUIRES creature in reach]` | `[VISIBLE creature in reach]`<br>`[CHECK Athletics vs Evade or Guard]`<br>`# Not automated: moving the target, and being moved yourself on a Critical Failure.` |
| Athletics Actions | Shove | `[REQUIRES free hand or weapon shove]`<br>`[REQUIRES creature in reach]` | `[VISIBLE free hand or weapon shove]`<br>`[VISIBLE creature in reach]`<br>`[CHECK Athletics vs Evade or Guard]`<br>`[EFFECT APPLY: off-guard; UNTIL: giver opportunity; IF: RESULT(critical failure)]`<br>`# Not automated: the push and Moving with it, and being Wrong-Footed to the target on a Failure at ❷ (no line can yet put Wrong-Footed on you against one creature).` |
| Athletics Actions | Swim | (blank) | `[CHECK Athletics]`<br>`# Not automated: the Move through the liquid, sinking, and Off-Guard while you swim.` |
| Athletics Actions | Trip | `[REQUIRES free hand or weapon trip]`<br>`[REQUIRES creature in reach]` | `[VISIBLE free hand or weapon trip]`<br>`[VISIBLE creature in reach]`<br>`[CHECK Athletics vs Evade or Guard]`<br>`[EFFECT APPLY: prone, target; IF: RESULT(critical success)]`<br>`[EFFECT APPLY: prone, target; IF: RESULT(success)]`<br>`[EFFECT APPLY: off-guard; UNTIL: giver opportunity; IF: RESULT(critical failure)]`<br>`# Not automated: a Leg Sweep's damage on a Critical Success, the degree raised when the Legs are Exposed, and being Wrong-Footed to the target on a Failure at ❷ (no line can yet put Wrong-Footed on you against one creature).` |
| Athletics Actions | Bull Rush | (blank) | `# Not automated: the Move, the Shove made as part of it, and the feet it adds to the push. Used from this row it pays ❷ and does nothing else; a drag and Shove's own row are each charged again.` |
| Athletics Actions | Reliable Anchor | `[REQUIRES free hand]` | `[VISIBLE free hand]`<br>`[CHECK Athletics vs 15]`<br>`[EFFECT APPLY: off-guard; IF: RESULT(success)]`<br>`[EFFECT APPLY: off-guard, target; IF: RESULT(success)]`<br>`# Not automated: the catch itself, and taking Off-Guard off both of you once the creature is swung clear.` |
| Crafting Actions | Brace an Object | (blank) | `[CHECK Crafting]`<br>`# Not automated: the object's bonus against being forced, and the jam on a Critical Failure.` |
| Crafting Actions | Field Patch | (blank) | `[CHECK Crafting]`<br>`# Not automated: the repair and how long it holds, and one Field Patch to an object.` |
| Crafting Actions | Survey Workmanship | (blank) | `[CHECK Crafting]`<br>`# Not automated: the ten minutes, and the details found.` |
| Diplomacy Actions | Rally | `[REQUIRES ally within 30]` | `[VISIBLE ally within 30]`<br>`[CHECK Diplomacy vs 15]`<br>`# Not automated: the ally's +1 to its next Defense before your next Opportunity, and its Recenter on a Critical Success.` |
| Diplomacy Actions | Talk Them Down | `[REQUIRES creature within 30]` | `[VISIBLE creature within 30]`<br>`[CHECK Diplomacy vs Guard]`<br>`[LIMIT 1 encounter per target]`<br>`# Not automated: the penalty or bonus to its next Attack against you.` |
| Diplomacy Actions | Command the Field | `[REQUIRES ally within 30]` | `[VISIBLE ally within 30]`<br>`[CHECK Diplomacy vs 15]`<br>`[LIMIT 1 round]`<br>`# Not automated: the ally's immediate Move or Step.` |
| Guile Actions | Feint | `[REQUIRES foe in reach]` | `[VISIBLE foe in reach]`<br>`[CHECK Guile vs Awareness]`<br>`[EFFECT APPLY: wrong-footed, target; UNTIL: giver opportunity end; IF: RESULT(critical success)]`<br>`[EFFECT APPLY: wrong-footed, target; UNTIL: giver opportunity; IF: RESULT(success)]`<br>`# Not automated: on a Critical Failure, being Wrong-Footed to that creature (no line can yet put Wrong-Footed on you against one creature).` |
| Guile Actions | Feinting Step | `[REQUIRES foe in reach]` | `[VISIBLE foe in reach]`<br>`[EFFECT SUBORDINATE: Feint]`<br>`# Not automated: the Step after the Feint. Dragging the token is charged as a movement of its own.` |
| Insight Actions | Anticipate | `[REQUIRES creature within 30]` | `[VISIBLE creature within 30]`<br>`[CHECK Insight]`<br>`[LIMIT 1 round per target]`<br>`# Not automated: the Threshold (the target's Guile: type it in), and the bonus or penalty to your next Defense against it.` |
| Intimidation Actions | Demoralize | (blank) | `[CHECK Intimidation vs Guard]`<br>`[EFFECT APPLY: frightened 2, target; IF: RESULT(critical success); IF: COST(1)]`<br>`[EFFECT APPLY: frightened 1, target; IF: RESULT(success); IF: COST(1)]`<br>`[EFFECT APPLY: frightened 2, target; IF: RESULT(critical success); IF: COST(2)]`<br>`[EFFECT APPLY: frightened 1, target; IF: RESULT(success); IF: COST(2)]`<br>`[EFFECT APPLY: frightened 3, target; IF: RESULT(critical success); IF: COST(3)]`<br>`[EFFECT APPLY: heedless, target; UNTIL: giver opportunity; IF: RESULT(critical success); IF: COST(3)]`<br>`[EFFECT APPLY: frightened 2, target; IF: RESULT(success); IF: COST(3)]`<br>`[EFFECT APPLY: frightened 2, target; IF: RESULT(critical success); IF: COST(0)]`<br>`[EFFECT APPLY: frightened 1, target; IF: RESULT(success); IF: COST(0)]`<br>`# COST(0) is No Quarter's free Demoralize.`<br>`# Not automated: Break Them's many targets (one card has one target), and the target's +1 to Attacks against you on a Quick Demoralize's Critical Failure.` |
| Intimidation Actions | Battle Cry | `[REQUIRES foe within 30]` | `[VISIBLE foe within 30]`<br>`[EFFECT SUBORDINATE: Demoralize]`<br>`[LIMIT 1 encounter]`<br>`# Not automated: its Trigger, and Break Them's many targets (one card has one target).` |
| Intimidation Actions | No Quarter | (blank) | `[EFFECT SUBORDINATE: Demoralize]`<br>`[LIMIT 1 round]`<br>`# Not automated: its Trigger.` |
| Lore Actions | Well-Read | (blank) | `[EFFECT SUBORDINATE: Recall Knowledge]`<br>`[LIMIT 1 encounter]`<br>`# Not automated: that the check is on your Lore's subject (the roll window offers every Constellation).` |
| Medicine Actions | Convalescent Care | (blank) | `# Not automated: the check (an Endeavor's check has no word yet), and each patient's bonus to its next Endure check.` |
| Medicine Actions | Stabilize | `[REQUIRES creature adjacent with dying]` | `[VISIBLE creature adjacent with dying]`<br>`[CHECK Medicine]`<br>`# Not automated: the Threshold (10 + the patient's Dying value + its Wounds: type it in), the change to Dying, and the Persistent damage ended on a Critical Success.` |
| Medicine Actions | Treat Persistent Damage | `[REQUIRES creature adjacent]` | `[VISIBLE creature adjacent]`<br>`# Not automated: the patient's bonus to its next Endure check against the damage.` |
| Medicine Actions | Treat Wounds | (blank) | `[CHECK Medicine]`<br>`# Not automated: the hour, the Threshold (10 + the patient's Wounds: type it in), and the Wounds healed.` |
| Performance Actions | Bolster | `[REQUIRES ally within 15]` | `[VISIBLE ally within 15]`<br>`[CHECK Performance vs 15]`<br>`[LIMIT 1 round per target]`<br>`# Not automated: the ally's bonus to its next Defense against a Fear effect.` |
| Performance Actions | Captivate | `[REQUIRES creature within 30]` | `[VISIBLE creature within 30]`<br>`[CHECK Performance vs Awareness]`<br>`[LIMIT 1 encounter per target]`<br>`# Not automated: up to three targets from one roll, their penalty to Awareness, its end when a target is Attacked, and Sustaining it.` |
| Stealth Actions | Hide | (blank) | `[RESOLVE hide]` |
| Stealth Actions | Sneak | (blank) | `[RESOLVE sneak]` |
| Stealth Actions | Lost in the Dark | (blank) | `[VISIBLE concealment or cover]`<br>`[EFFECT SUBORDINATE: Hide]`<br>`# Not automated: its Trigger.` |
| Survival Actions | Find Footing | (blank) | `[CHECK Survival]`<br>`# Not automated: the terrain's Threshold (type it in), and crossing it as if it were not Difficult Terrain.` |
| Thievery Actions | Disable Device | (blank) | `[CHECK Thievery]`<br>`# Not automated: the device's progress, and setting it off on a Critical Failure.` |
| Thievery Actions | Pick Lock | (blank) | `[CHECK Thievery]`<br>`# Not automated: the lock's progress, and the broken toolkit on a Critical Failure.` |

### Talents

| Tab | Row | Was | Is |
|---|---|---|---|
| Acrobatics | Acrobatics Training | (blank) | `N/A` |
| Acrobatics | Slip the Grasp | (blank) | `[EFFECT CHECK: 2 situation, escape]` |
| Acrobatics | Tumble Behind | (blank) | `# Not automated: after a successful Tumble Through, the foe is Wrong-Footed against your next attack.` |
| Acrobatics | Mobility | (blank) | `# Not automated: a Move of half your Speed or less draws no Intercept or other Reaction.` |
| Animal Handling | Animal Handling Training | (blank) | `N/A` |
| Animal Handling | Gentle Hand | (blank) | `[EFFECT CHECK: 2 situation, calm animal]` |
| Animal Handling | Working Team | (blank) | `# Not automated: Direct Animal cues two animals at once.` |
| Animal Handling | Trusted Presence | (blank) | `# Not automated: Calm Animal suppresses more Frightened.` |
| Athletics | Athletics Training | (blank) | `N/A` |
| Athletics | Wrestler’s Grip | (blank) | `# Not automated: -2 Situation to a creature's checks to Escape your hold.` |
| Athletics | Titan Wrestler | (blank) | `# Not automated: Grapple, Shove and Trip against a creature up to two Sizes larger. (The system checks no Size for these today.)` |
| Crafting | Crafting Training | (blank) | `N/A` |
| Crafting | Tool Sense | (blank) | `[EFFECT CHECK: 1 condition, brace an object]`<br>`[EFFECT CHECK: 1 condition, survey workmanship]`<br>`# To estimate workmanship quality is read as Survey Workmanship.` |
| Crafting | Quick Patch | (blank) | `# Not automated: once an encounter, Field Patch costs ❸ instead of ❹.` |
| Crafting | Plan for Strain | (blank) | `# Not automated: after a Survey Workmanship, one ally's +1 Situation bonus to the check you name.` |
| Diplomacy | Diplomacy Training | (blank) | `N/A` |
| Diplomacy | Coordinated Effort | (blank) | `[EFFECT ALTER: Aid.critical-failure; VALUE: nothing]`<br>`# Not automated: your Aid gives +2 instead of +1. The line above only empties the Critical Failure's result: the card still reads Critical Failure.` |
| Guile | Guile Training | (blank) | `N/A` |
| Guile | Sell the Feint | (blank) | `# Not automated: on a Critical Success at a Feint, the target is Off-Guard until the end of your next Opportunity.` |
| Guile | Overextending Feint | (blank) | `# Not automated: the other results you may choose for a Feint.` |
| Guile | Distracting Feint | (blank) | `# Not automated: -2 Situation to the Awareness checks of a creature your Feint left Off-Guard or Wrong-Footed.` |
| Insight | Insight Training | (blank) | `N/A` |
| Insight | Battle Reader | (blank) | `# Not automated: once an encounter, Anticipate costs ⓿ instead of ❶.` |
| Intimidation | Intimidation Training | (blank) | `N/A` |
| Intimidation | Unnerving | (blank) | `# Not automated: -1 Situation to the attacks against you of a creature you Demoralized, until it Recenters.` |
| Intimidation | Brutal Beating | (blank) | `# Not automated: once a round, a Critical Hit of yours that deals damage makes the target Frightened 1.` |
| Lore (LORE_NAME) | Deep Knowledge (LORE_NAME) | (blank) | `N/A` |
| Lore (LORE_NAME) | Practical Application (LORE_NAME) | (blank) | `[EFFECT SKILL: 2 situation; IF: CLAIM(your Lore's field directly applies to this check, and the GM agrees)]`<br>`# Any check is read as a Skill check: the box is not offered on an attack, a Defense roll, or a check rolled with a Defense's Constellation.` |
| Medicine | Medicine Training | (blank) | `N/A` |
| Medicine | Battle Dressing | (blank) | `# Not automated: a higher bonus from Treat Persistent Damage.` |
| Medicine | Field Medic | (blank) | `# Not automated: once an encounter, Stabilize costs ❶ instead of ❷.` |
| Medicine | Triage | (blank) | `# Not automated: Treat Wounds for two patients at once.` |
| Medicine | Practiced Hands | (blank) | `# Not automated: once a day for each patient, a Critical Failure at Stabilize counts as a Failure.` |
| Performance | Performance Training | (blank) | `N/A` |
| Performance | Practiced Act | (blank) | `[EFFECT CHECK: 2 situation, captivate; IF: CLAIM(you had a minute to prepare here, and the act suits this audience)]` |
| Performance | Ensemble Direction | (blank) | `# Not automated: +1 more from your Aid when it is a Performance in a shared presentation.` |
| Performance | Carrying Voice | (blank) | `# Not automated: Bolster reaches 30 feet instead of 15. Bolster's row is listed only for an ally within 15 feet: press Show every Maneuver for one further off.` |
| Performance | Inspiring Refrain | (blank) | `# Not automated: once a round, Bolster reaches two allies with one check.` |
| Society | Society Training | (blank) | `N/A` |
| Stealth | Stealth Training | (blank) | `N/A` |
| Stealth | Knife in the Dark | (blank) | `# Not automated: you choose the Zone struck on a creature that is Off-Guard or Wrong-Footed to you.` |
| Stealth | Killing Stillness | (blank) | `# Not automated: your Attack's degree raised by one while you are Unobserved.` |
| Survival | Survival Training | (blank) | `N/A` |
| Survival | Light Tread | (blank) | `# Not automated: once an encounter, Find Footing costs ⓿ instead of ❶.` |
| Survival | Weather Eye | (blank) | `[EFFECT CHECK: 1 situation, survival; IF: CLAIM(anticipating weather, choosing a shelter or campsite, or navigating around an environmental hazard)]` |
| Survival | Lead the Way | (blank) | `# Not automated: up to two allies share your Find Footing until the end of the round.` |
| Thievery | Thievery Training | (blank) | `N/A` |

The 13 Talents that already say `[MANEUVER ...]` were left as they are.

## What is still by hand

65 notes. On the Talents they group by the word each waits for, which is also a list of what to build next.

### Talents

**A cost made cheaper**

- Quick Patch: once an encounter, Field Patch costs ❸ instead of ❹.
- Battle Reader: once an encounter, Anticipate costs ⓿ instead of ❶.
- Field Medic: once an encounter, Stabilize costs ❶ instead of ❷.
- Light Tread: once an encounter, Find Footing costs ⓿ instead of ❶.

**A Maneuver's result changed**

- Tumble Behind: after a successful Tumble Through, the foe is Wrong-Footed against your next attack.
- Trusted Presence: Calm Animal suppresses more Frightened.
- Sell the Feint: on a Critical Success at a Feint, the target is Off-Guard until the end of your next Opportunity.
- Overextending Feint: the other results you may choose for a Feint.
- Ensemble Direction: +1 more from your Aid when it is a Performance in a shared presentation.
- Battle Dressing: a higher bonus from Treat Persistent Damage.
- Practiced Hands: once a day for each patient, a Critical Failure at Stabilize counts as a Failure.
- Killing Stillness: your Attack's degree raised by one while you are Unobserved.
- Coordinated Effort: your Aid gives +2 instead of +1. The line above only empties the Critical Failure's result: the card still reads Critical Failure.

**More targets, more range or a bigger Size**

- Working Team: Direct Animal cues two animals at once.
- Carrying Voice: Bolster reaches 30 feet instead of 15. Bolster's row is listed only for an ally within 15 feet: press Show every Maneuver for one further off.
- Inspiring Refrain: once a round, Bolster reaches two allies with one check.
- Triage: Treat Wounds for two patients at once.
- Lead the Way: up to two allies share your Find Footing until the end of the round.
- Titan Wrestler: Grapple, Shove and Trip against a creature up to two Sizes larger. (The system checks no Size for these today.)

**A penalty on another creature's roll**

- Wrestler’s Grip: -2 Situation to a creature's checks to Escape your hold.
- Unnerving: -1 Situation to the attacks against you of a creature you Demoralized, until it Recenters.
- Distracting Feint: -2 Situation to the Awareness checks of a creature your Feint left Off-Guard or Wrong-Footed.

**Something set off by a Strike**

- Brutal Beating: once a round, a Critical Hit of yours that deals damage makes the target Frightened 1.
- Knife in the Dark: you choose the Zone struck on a creature that is Off-Guard or Wrong-Footed to you.

**Movement that draws no Reaction**

- Mobility: a Move of half your Speed or less draws no Intercept or other Reaction.

**A bonus handed on after an Activity**

- Plan for Strain: after a Survey Workmanship, one ally's +1 Situation bonus to the check you name.

### Actions

| Tab | Row | Still by hand |
|---|---|---|
| Acrobatics Actions | Balance | the Move along the surface, the fall, and Off-Guard while you balance. |
| Acrobatics Actions | Grab an Edge | taking Off-Guard off when you pull yourself up, no Evade while you hang, and the fall. |
| Acrobatics Actions | Tumble Through | the Move through the target's space, and Wrong-Footed to it on a Critical Failure. |
| Acrobatics Actions | Tumbling Retreat | the Step of your full Speed. Dragging the token is charged as a movement of its own. |
| Animal Handling Actions | Calm Animal | the Frightened it suppresses, the facts recalled, and no second try this encounter. |
| Animal Handling Actions | Direct Animal | the animal's own action, and one cue a round for each animal. A calm animal complies whatever the roll. |
| Animal Handling Actions | Sure Seat | its Trigger, and the dismount into an adjacent space. |
| Athletics Actions | Climb | the Move along the surface, the fall, and Off-Guard while you climb. |
| Athletics Actions | Disarm | the item dropped or its grip loosened, and being Wrong-Footed to the target on a Failure at ❸ (no line can yet put Wrong-Footed on you against one creature). |
| Athletics Actions | Grapple | on a Tackle, the target knocked Prone or Supine (your choice). |
| Athletics Actions | Reposition | moving the target, and being moved yourself on a Critical Failure. |
| Athletics Actions | Shove | the push and Moving with it, and being Wrong-Footed to the target on a Failure at ❷ (no line can yet put Wrong-Footed on you against one creature). |
| Athletics Actions | Swim | the Move through the liquid, sinking, and Off-Guard while you swim. |
| Athletics Actions | Trip | a Leg Sweep's damage on a Critical Success, the degree raised when the Legs are Exposed, and being Wrong-Footed to the target on a Failure at ❷ (no line can yet put Wrong-Footed on you against one creature). |
| Athletics Actions | Bull Rush | the Move, the Shove made as part of it, and the feet it adds to the push. Used from this row it pays ❷ and does nothing else; a drag and Shove's own row are each charged again. |
| Athletics Actions | Reliable Anchor | the catch itself, and taking Off-Guard off both of you once the creature is swung clear. |
| Crafting Actions | Brace an Object | the object's bonus against being forced, and the jam on a Critical Failure. |
| Crafting Actions | Field Patch | the repair and how long it holds, and one Field Patch to an object. |
| Crafting Actions | Survey Workmanship | the ten minutes, and the details found. |
| Diplomacy Actions | Rally | the ally's +1 to its next Defense before your next Opportunity, and its Recenter on a Critical Success. |
| Diplomacy Actions | Talk Them Down | the penalty or bonus to its next Attack against you. |
| Diplomacy Actions | Command the Field | the ally's immediate Move or Step. |
| Guile Actions | Feint | on a Critical Failure, being Wrong-Footed to that creature (no line can yet put Wrong-Footed on you against one creature). |
| Guile Actions | Feinting Step | the Step after the Feint. Dragging the token is charged as a movement of its own. |
| Insight Actions | Anticipate | the Threshold (the target's Guile: type it in), and the bonus or penalty to your next Defense against it. |
| Intimidation Actions | Demoralize | Break Them's many targets (one card has one target), and the target's +1 to Attacks against you on a Quick Demoralize's Critical Failure. |
| Intimidation Actions | Battle Cry | its Trigger, and Break Them's many targets (one card has one target). |
| Intimidation Actions | No Quarter | its Trigger. |
| Lore Actions | Well-Read | that the check is on your Lore's subject (the roll window offers every Constellation). |
| Medicine Actions | Convalescent Care | the check (an Endeavor's check has no word yet), and each patient's bonus to its next Endure check. |
| Medicine Actions | Stabilize | the Threshold (10 + the patient's Dying value + its Wounds: type it in), the change to Dying, and the Persistent damage ended on a Critical Success. |
| Medicine Actions | Treat Persistent Damage | the patient's bonus to its next Endure check against the damage. |
| Medicine Actions | Treat Wounds | the hour, the Threshold (10 + the patient's Wounds: type it in), and the Wounds healed. |
| Performance Actions | Bolster | the ally's bonus to its next Defense against a Fear effect. |
| Performance Actions | Captivate | up to three targets from one roll, their penalty to Awareness, its end when a target is Attacked, and Sustaining it. |
| Stealth Actions | Lost in the Dark | its Trigger. |
| Survival Actions | Find Footing | the terrain's Threshold (type it in), and crossing it as if it were not Difficult Terrain. |
| Thievery Actions | Disable Device | the device's progress, and setting it off on a Critical Failure. |
| Thievery Actions | Pick Lock | the lock's progress, and the broken toolkit on a Critical Failure. |

## Listed, not touched

Effect, Requirements, Trigger and Frequency text is yours. These are the slips I saw in it.

- **Brace an Object is on two tabs.** The Guile tab's row has Constellation `Crafting`. The build drops it and keeps the Crafting tab's row. Delete the Guile one.
- **Sneak's trait is `Move`.** Every other row that moves says `Motion`.
- **Anticipate's Effect cell carries its own Frequency and Requirements lines,** and its Requirements cell is blank. Its Frequency cell says "One per round" for "Once per round".
- **Battle Dressing says "+3 Situation instead of +2".** Treat Persistent Damage gives up to +1 for each action spent, so there is no +2 to replace.
- **Captivate's Effect says "once vs. against each target's Awareness".**
- **Overextending Feint's Effect says "CriticalFailure"** (no space), and its Critical Success says "until then" with nothing before it to say when.
- **A result runs into the line before it** in five Effect cells: Calm Animal ("Focused Calm.Critical Success"), Grapple ("Quick Grab.Critical Success"), Shove ("Push.Critical Success"), Demoralize (twice), and Find Footing ("Difficult Terrain.Success").
- **`data/actions_origin.xlsx` still has three blocks in the old `REQUIRES` keyword** (Move Together, and two on Rescue Haul). It was outside this pass. Nothing reads them.
- **In the Grammar journal, bold around a piece of code showed its asterisks** (87 phrases, since the journal was first built). This one is no longer open: at your word the converter was mended the same day, and the journal's source rebuilt.
- **Four checks are still guessed from the Effect's prose:** Seek, Rescue Haul, Hide and Sneak. Hide and Sneak are settled by their own code. Seek and Rescue Haul are on the other two workbooks.

## How it was checked

- Every cell was drafted in one list, put into a scratch copy of the two workbooks, and built there with the content build. Every Automation cell I wrote reads.
- A second reader compared each drafted cell with its row's Effect. It found two cells that would have done the wrong thing (Rally's bonus, and Wrong-Footed on yourself) and several notes to complete. All are folded in.
- The write went through Excel with both files closed. Each cell was found by tab, row name and column header, and read back after it was written.
- Afterwards every other cell of both workbooks was compared with the backup: no value, format or column width changed. Only the rows I wrote were refitted for height.
- A second scratch build, from the written files, gave the same documents as the tested one. The only difference is that all 35 new Descriptions are in italics, like yours.
- In that build: no red cell in either workbook; no row of these sheets reported as mistyped; 31 rows declare their check, where the build was guessing before.
- Still failing in the content build, and not from these sheets: the long dash in Dwarf Lore B13, five unread lines in `talents_ancestries.xlsx`, and the three old blocks in `actions_origin.xlsx`.

