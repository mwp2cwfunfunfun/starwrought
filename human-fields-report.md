# The Human: what was filled in

Written on 2026-12-05 into `data/talents_ancestries.xlsx` (the Human tab) and `data/actions_origin.xlsx` (the Ancestry Actions tab), through Excel, at your word.
The files as you saved them are in `backup/pre-0.49.2/` (`talents_ancestries.xlsx`, saved 2 December, and `actions_origin.xlsx`, saved 20 November).

| | Human tab | Ancestry Actions |
|---|---|---|
| Rows added | 0 | 18 |
| Automation cells written | 31 | 19 |
| Effect cells changed | 24 | 0 |
| Other cells | 1 (Prerequisites) | 1 (Action Type) |
| Rows already right, left alone | 7 | 0 |

No other tab was touched. Nothing is built. `sync_content.cmd` and then Sync content in Foundry are yours to run.

Your yellow highlight is still on every Human cell I changed, so you can see what to review.

## Read these first

These are the places where I made a call you may want to change.

1. **Cover Their Opening has no button.** The grammar can put a "the Zone stays closed" button on the attack card for a Reaction like this one, and pressing it pays the action and closes the Zone. But it would skip the Aid check and succeed every time, which your Effect does not allow. So the row is listed when an adjacent ally has an Exposed Zone, counts its once a round, and the check and the Zone are yours. If you would rather have the button and roll the check by hand first, the line is `[EFFECT IMMUNE: expose; FOR: allies 0]`.
2. **The Torchbearer rows are listed out to 30 feet, not 15.** Rallying Word, Steady the Line, Rally the Company and Unbroken Courage reach 30 feet with Far Reaching Voice, and no line can say "30 if you have that Talent". With 15, the Talent's owner would lose the rows from the tab while they are usable. With 30, someone without it may see a row listed for an ally 16 to 30 feet away. Listing too much is the safer side: nothing is ever refused by it.
3. **Lead the Charge and Rally the Company perform Rallying Word.** Using either posts Rallying Word's card, marked "As part of Lead the Charge", and pays the 2 actions once. Lead the Charge's own card is not posted. Its Move is a drag like any other, and the drag charges its own action, so the system takes 3 where the row says 2: click a pip to give one back. (Tumble Through has the same gap.)
4. **Shared Demonstration performs the Aid half only.** The 2 actions are paid at the Aid roll. The Maneuver you demonstrate is used from its own row and charges its own action, so again 3 are taken where the row says 2.
5. **Shared Demonstration's Traits cell is blank.** Your draft had a sentence there ("Those of the chosen maneuver and the assistance provided"), which the build would read as one long trait. It is now the last sentence of the Effect: "It has the traits of the chosen Maneuver and of the assistance provided."
6. **Common Purpose and United Effort give one result by button.** They make one Aid check, as written, and the card's Give button hands the result to one ally. The second and third allies get theirs by hand.
7. **Try Another Way's reroll button appears on any failed check of yours.** That includes a check made off your Opportunity and an Attack-trait Maneuver's check, which the Effect excludes. Pressing it pays the action and counts the once an encounter.
8. **We Stand Together takes your own Frightened off, whole, when used.** The allies' Frightened, the Temporary Vigor and the free Stand are by hand. Its once a day is counted even if it is used outside an encounter.
9. **Torchbearer Human's Effect has no `@Maneuver[Rallying Word]` marker.** A marker in a Bloodline Root's Effect is printed raw on the Bloodline's card in character creation (an old defect in the build, which also shows on the Glimmerblood Gnome). The Talent still grants Rallying Word. The other 17 granting Talents have their markers back.
10. **Quick Study's point is handed out in character creation only.** Bought later, the Skill Talent Point is yours to give.
11. **Jack of All Trades is a Condition bonus, as its Effect says.** It also reaches an Initiative rolled with an untrained Skill and an Attack-trait Maneuver's check, which the Effect excludes. No line can leave those out.
12. **Carry the Plan is `N/A`.** Its two uses of one Aid result have no word. Its Duration line now says the same as Patient Assistance, which you changed to "second upcoming Opportunity" after the draft, so that part adds nothing any more.
13. **Two column widths changed on Ancestry Actions, which the plan did not say.** Trigger and Requirements were sized for Move Together, which has neither, so the new rows stood up to 409 points tall and Back on Track's Trigger was cut off. Both columns now have the widths of your Culture Actions tab.
14. **Row heights.** The 32 Human rows I changed were sized to their text again. Seven grew, the ones whose line breaks came back.
15. **The 18 rows are your draft's text of 20 November,** column for column. Range and Target are blank on them: the draft has neither, and puts who the Maneuver is for under Requirements. Move Together, which you wrote yourself, keeps its sentence under Target.


## Fixes

| Where | Was | Is | Why |
|---|---|---|---|
| Human / Impossible Improvisation / Prerequisites | Resourceful Adjustment; Borrowed Technique | Resourceful Adjustment, Borrowed Technique | the build splits on commas, so the semicolon read as no requirement |
| Ancestry Actions / Move Together / Automation | `[REQUIRES ally adjacent]` and the PERMIT line | `[VISIBLE ally adjacent]` and the PERMIT line | the old keyword stopped reading in 0.40.0 |
| Ancestry Actions / Move Together / Action Type | Maneuver | Talent Maneuver | a row a Talent grants is reported by every build until it is typed so |
| Human / 17 granting Talents / Effect | You gain the X Maneuver. | the same, then `@Maneuver[X]` | the marker prints the Maneuver's text under the Talent, as Move Together's does |
| Human / seven Effect cells | labels run into the text | each label on its own line, as in your draft | "Frequency: Once per round After your Rallying Word ..."; no word changed |
| Human / Reciprocal Effort / Automation | a `# PROPOSED` line with `VALUE: owner round` | `[EFFECT ALTER: Pay It Forward.limit; VALUE: round]` | a limit is always its owner's, so the word is `round` |

## The Maneuver rows on Ancestry Actions

Move Together was there. The other 18 are new, each typed `Talent Maneuver`, with Constellation Human and Enabled? Yes.

| Maneuver | Cost | Granted by | Traits | Frequency | Automation |
|---|---|---|---|---|---|
| Move Together | 1 | Move Together | Auditory or Visual, Motion | Once per round | `[VISIBLE ally adjacent]` `[EFFECT PERMIT: move; FOR: allies 0; LIMIT: round]` |
| Pay It Forward | 0 | Pay It Forward | (none) | Once per encounter | `[EFFECT SUBORDINATE: Aid; IF: EFFECT(Aid, used); LIMIT: encounter]` |
| Common Purpose | 2 | Common Purpose | Auditory, Mental | (none) | `[VISIBLE ally within 15]` `[EFFECT SUBORDINATE: Aid]` |
| Timely Aid | ❶↺ | Timely Aid | Reaction, Auditory, Mental | Once per round | `[VISIBLE ally within 15]` `[EFFECT SUBORDINATE: Aid]` `[LIMIT 1 round]` |
| Shared Demonstration | 2 | Shared Demonstration | (none) | (none) | `[VISIBLE ally in sight]` `[EFFECT SUBORDINATE: Aid]` |
| Cover Their Opening | ❶↺ | Cover Their Opening | Reaction | Once per round | `[VISIBLE melee weapon or shield]` `[VISIBLE ally adjacent with exposed]` `[LIMIT 1 round]` |
| United Effort | 2 | United Effort | Auditory, Mental | (none) | `[VISIBLE ally within 15]` `[EFFECT SUBORDINATE: Aid]` |
| Reform the Line | 2 | Reform the Line | Auditory, Concentrate, Mental | (none) | `N/A` |
| Back on Track | ❶↺ | Back on Track | Reaction, Auditory, Mental | Once per encounter | `[VISIBLE ally within 15]` `[LIMIT 1 encounter]` |
| One for All | 2 | One for All | Auditory, Mental | Once per day | `[VISIBLE encounter]` `[VISIBLE ally within 30]` `[LIMIT 1 day]` |
| Rallying Word | 1 | Torchbearer Human | Auditory, Emotion, Mental | (none) | `[VISIBLE ally within 30]` |
| Steady the Line | ❶↺ | Steady the Line | Reaction, Auditory, Emotion, Mental | Once per round | `[VISIBLE ally within 30]` `[LIMIT 1 round]` |
| Lead the Charge | 2 | Lead the Charge | Motion, Auditory, Emotion, Mental | (none) | `[EFFECT SUBORDINATE: Rallying Word]` |
| Rally the Company | 2 | Rally the Company | Auditory, Emotion, Mental | (none) | `[VISIBLE ally within 30]` `[EFFECT SUBORDINATE: Rallying Word]` |
| Unbroken Courage | 1 | Unbroken Courage | Auditory, Emotion, Mental | Once per encounter | `[VISIBLE ally within 30]` `[LIMIT 1 encounter]` |
| We Stand Together | 2 | We Stand Together | Auditory, Emotion, Mental | Once per day | `[VISIBLE encounter]` `[EFFECT REMOVE: frightened]` `[LIMIT 1 day]` |
| Try Another Way | ❶↺ | Try Another Way | Reaction | Once per encounter | `[EFFECT REROLL: checks; IF: RESULT(failure)]` `[EFFECT REROLL: checks; IF: RESULT(critical failure)]` `[LIMIT 1 encounter]` |
| Resourceful Adjustment | 0 | Resourceful Adjustment | (none) | Once per encounter | `[LIMIT 1 encounter]` |
| Impossible Improvisation | 0 | Impossible Improvisation | (none) | Once per day | `[LIMIT 1 day]` |

## The Human tab, cell by cell

### Automation

In the Was column, ` / ` is a line break.

| Talent | Was | Is |
|---|---|---|
| Pay It Forward | (blank) | `[MANEUVER Pay It Forward]` |
| Common Purpose | (blank) | `[MANEUVER Common Purpose]` |
| Timely Aid | (blank) | `[MANEUVER Timely Aid]` |
| Shared Demonstration | (blank) | `[MANEUVER Shared Demonstration]` |
| Cover Their Opening | (blank) | `[MANEUVER Cover Their Opening]` |
| United Effort | (blank) | `[MANEUVER United Effort]` |
| Reform the Line | (blank) | `[MANEUVER Reform the Line]` |
| Back on Track | (blank) | `[MANEUVER Back on Track]` |
| One for All | (blank) | `[MANEUVER One for All]` |
| Torchbearer Human | (blank) | `[MANEUVER Rallying Word]` |
| Steady the Line | (blank) | `[MANEUVER Steady the Line]` |
| Lead the Charge | (blank) | `[MANEUVER Lead the Charge]` |
| Rally the Company | (blank) | `[MANEUVER Rally the Company]` |
| Unbroken Courage | (blank) | `[MANEUVER Unbroken Courage]` |
| We Stand Together | (blank) | `[MANEUVER We Stand Together]` |
| Try Another Way | (blank) | `[MANEUVER Try Another Way]` |
| Resourceful Adjustment | (blank) | `[MANEUVER Resourceful Adjustment]` |
| Impossible Improvisation | (blank) | `[MANEUVER Impossible Improvisation]` |
| Reciprocal Effort | # PROPOSED H1 - requires parser/engine extension [EFFECT ALTER: Pay It Forward.limit; VALUE: owner round] | `[EFFECT ALTER: Pay It Forward.limit; VALUE: round]` |
| Quick Study | # PROPOSED H1 - requires parser/engine extension [POINT Skill; WHEN: acquire; ONCE: actor] | `[POINT Skill]` |
| Jack of All Trades | # PROPOSED H1 - requires parser/engine extension [EFFECT CHECK: 1 condition; IF: RANK(roll = untrained); IF: KIND(skill\|lore); IF: ROLE(check); IF: NONATTACK; IF: PROFICIENCY(roll = 0); IF: UNSUBSTITUTED] | `[EFFECT SKILL: 1 condition; IF: RANK(roll = untrained)]` |
| Carry the Plan | # PROPOSED H1 - requires parser/engine extension [EFFECT ALTER: Aid.beneficial-uses; VALUE: 2] [EFFECT ALTER: Aid.beneficial-duration; VALUE: earliest(recipient-opportunity-end(2), encounter-end)] | `N/A` |
| Lead by Example | # PROPOSED H1 - requires parser/engine extension [EFFECT CONDITION: frightened, reduce, 1; TARGET: self; WHEN: benefit-applied(Rallying Word); IF: RECIPIENT(other); LIMIT: owner round; KEY: lead-by-example; OPTIONAL: yes] | `N/A` |
| Heartening Words | # PROPOSED H1 - requires parser/engine extension [EFFECT ALTER: Rallying Word.options-per-recipient; VALUE: 2] | `N/A` |
| Far Reaching Voice | # PROPOSED H1 - requires parser/engine extension [EFFECT ALTER: Torchbearer.range; VALUE: 30] | `N/A` |
| Shared Resolve | # PROPOSED H1 - requires parser/engine extension [EFFECT CONDITION: fatigued, reduce, 1; TARGET: selected; WHEN: use(Rallying Word); OPTION: persevere; LIMIT: recipient day shared; KEY: rallying-word-persevere] | `N/A` |
| Working Knowledge | # PROPOSED H1 - requires parser/engine extension [EFFECT PREPARE: working-knowledge; SELECT: skill\|lore; RANK: untrained; SLOTS: 1; TIME: 10min; REQUIRE: trained-instructor-or-manual; PROFICIENCY: 3; PERMIT: ordinary-trained-nonattack; EXCLUDE: attack, defense, initiative, recovery; UNTIL: full-rest; ON-ROOT: clear-selection; OWNERSHIP: none] | `N/A` |
| Fast Learner | # PROPOSED H1 - requires parser/engine extension [EFFECT ALTER: Train.duration; VALUE: 1day; PRESERVE: requirements, flare, frequency] | `N/A` |
| Borrowed Technique | # PROPOSED H1 - requires parser/engine extension [EFFECT PREPARE: borrowed-technique; SELECT: maneuver; CATEGORY: skill\|lore; TIER: trained; ROOT: no; ATTACK: no; DAMAGE: no; SPELL: no; GRANTS: no; OWNED: no; SLOTS: 1; TIME: 10min; REQUIRE: permanent-prerequisites, knowing-instructor-or-manual; UNTIL: full-rest; OWNERSHIP: maneuver-only; PRESERVE: costs, requirements, limits] | `N/A` |
| Seasoned Generalist | # PROPOSED H1 - requires parser/engine extension [EFFECT ALTER: Working Knowledge.proficiency; VALUE: 6] | `N/A` |
| Practical Repertoire | # PROPOSED H1 - requires parser/engine extension [EFFECT ALTER: Borrowed Technique.slots; VALUE: 2] [EFFECT ALTER: Borrowed Technique.allowed-tiers; VALUE: trained\|expert] [EFFECT ALTER: Borrowed Technique.expert-slots; VALUE: 1] | `N/A` |

### Effect

Seventeen cells got their marker back. Seven got their line breaks back and no other change; in the Is column ` ¶ ` is a blank line, and only the start of each is shown.

| Talent | Was | Is |
|---|---|---|
| Pay It Forward | You gain the Pay It Forward Maneuver. | You gain the Pay It Forward Maneuver. ¶ @Maneuver[Pay It Forward] |
| Common Purpose | You gain the Common Purpose Maneuver. | You gain the Common Purpose Maneuver. ¶ @Maneuver[Common Purpose] |
| Timely Aid | You gain the Timely Aid Maneuver. | You gain the Timely Aid Maneuver. ¶ @Maneuver[Timely Aid] |
| Shared Demonstration | You gain the Shared Demonstration Maneuver. | You gain the Shared Demonstration Maneuver. ¶ @Maneuver[Shared Demonstration] |
| Cover Their Opening | You gain the Cover Their Opening Maneuver. | You gain the Cover Their Opening Maneuver. ¶ @Maneuver[Cover Their Opening] |
| United Effort | You gain the United Effort Maneuver. | You gain the United Effort Maneuver. ¶ @Maneuver[United Effort] |
| Reform the Line | You gain the Reform the Line Maneuver. | You gain the Reform the Line Maneuver. ¶ @Maneuver[Reform the Line] |
| Back on Track | You gain the Back on Track Maneuver. | You gain the Back on Track Maneuver. ¶ @Maneuver[Back on Track] |
| One for All | You gain the One for All Maneuver. | You gain the One for All Maneuver. ¶ @Maneuver[One for All] |
| Torchbearer Human | Eligibility: Torchbearer Human Bloodline chosen at character creation. You belong to the Torchbearer Human Blo ... | Eligibility: Torchbearer Human Bloodline chosen at character creation. ¶ You belong to the Torchbearer Human Bloodline and gain the Rallying Word Mane ... |
| Steady the Line | You gain the Steady the Line Maneuver. | You gain the Steady the Line Maneuver. ¶ @Maneuver[Steady the Line] |
| Lead the Charge | You gain the Lead the Charge Maneuver. | You gain the Lead the Charge Maneuver. ¶ @Maneuver[Lead the Charge] |
| Rally the Company | You gain the Rally the Company Maneuver. | You gain the Rally the Company Maneuver. ¶ @Maneuver[Rally the Company] |
| Unbroken Courage | You gain the Unbroken Courage Maneuver. | You gain the Unbroken Courage Maneuver. ¶ @Maneuver[Unbroken Courage] |
| We Stand Together | You gain the We Stand Together Maneuver. | You gain the We Stand Together Maneuver. ¶ @Maneuver[We Stand Together] |
| Try Another Way | You gain the Try Another Way Maneuver. | You gain the Try Another Way Maneuver. ¶ @Maneuver[Try Another Way] |
| Resourceful Adjustment | You gain the Resourceful Adjustment Maneuver. | You gain the Resourceful Adjustment Maneuver. ¶ @Maneuver[Resourceful Adjustment] |
| Impossible Improvisation | You gain the Impossible Improvisation Maneuver. | You gain the Impossible Improvisation Maneuver. ¶ @Maneuver[Impossible Improvisation] |
| Carry the Plan | Duration: Through the end of the recipient's second upcoming Opportunity, or encounter end, whichever happens  ... | Duration: Through the end of the recipient's second upcoming Opportunity, or encounter end, whichever happens first ¶ A beneficial Aid result from you ... |
| Lead by Example | Frequency: Once per round After your Rallying Word provides at least one of its benefits to another ally, you  ... | Frequency: Once per round ¶ After your Rallying Word provides at least one of its benefits to another ally, you may also reduce your own Frightened va ... |
| Shared Resolve | Frequency: Once per day per recipient, across all uses of this option from any source Add Persevere to your Ra ... | Frequency: Once per day per recipient, across all uses of this option from any source ¶ Add Persevere to your Rallying Word options: reduce the recipi ... |
| Versatile Human | Eligibility: Versatile Human Bloodline chosen at character creation. You belong to the Versatile Human Bloodli ... | Eligibility: Versatile Human Bloodline chosen at character creation. ¶ You belong to the Versatile Human Bloodline and gain 1 Opening Talent Point, sp ... |
| Working Knowledge | Traits: Concentrate Requirements: Ten minutes of instruction from a willing creature Trained in the chosen Ski ... | Traits: Concentrate ¶ Requirements: Ten minutes of instruction from a willing creature Trained in the chosen Skill or Lore, or ten minutes studying a  ... |
| Borrowed Technique | Traits: Concentrate Requirements: Ten minutes of instruction from a willing creature that knows the chosen man ... | Traits: Concentrate ¶ Requirements: Ten minutes of instruction from a willing creature that knows the chosen maneuver, or ten minutes studying an inst ... |

### Left as they were

Humanity, Cooperative Instinct, Patient Assistance, Sure Assistance, Move Together, Coordinated Footwork and Versatile Human already read, and say what their Effects say. The Human Lore tab needed nothing.

## Still by hand, and what each would need

Nothing here is a mistake in your text. Each line names a thing the grammar has no word for yet.

| Talent or Maneuver | What the table does | What the grammar would need |
|---|---|---|
| Rallying Word | Steady (an ally's Frightened down by 1) and Bolster (Temporary Vigor) | a Condition's value lowered on a target with no check; Temporary Vigor as something the system tracks; a choice of options at use |
| Steady the Line | lowers an incoming Frightened on an ally by 1 | a Reaction that answers a Condition landing on an ally (only an Expose has one), and a value lowered, not stopped |
| Unbroken Courage | ends an ally's Frightened and keeps it off for a time | `REMOVE` on a target with no check; an immunity given to another creature for a time |
| Lead by Example | your own Frightened down by 1 after Rallying Word helps an ally | a Talent's line that acts when a named Maneuver is used |
| Heartening Words | two options for each recipient | options on Rallying Word |
| Far Reaching Voice | 30 feet in place of 15 | an `ALTER` of a Maneuver's range (no row carries a range the system reads) |
| Shared Resolve | Persevere (an ally's Fatigued down by 1), once a day for each recipient | options; a limit counted on the recipient |
| Rally the Company | up to five allies | one Maneuver performed for several targets |
| Lead the Charge | the Move inside the cost | movement paid by the row |
| We Stand Together | the allies' Frightened, Temporary Vigor, the free Stand | effects on several creatures with no check |
| One for All | the free Steps, a Critical Success Aid result for each ally with no roll | a `PERMIT` for a Step and for several creatures; a `GIVE` with no check |
| Common Purpose, United Effort | the second and third allies' results | one result given to several recipients |
| Shared Demonstration | the demonstrated Maneuver | a subordinate chosen at use, and two on one row |
| Cover Their Opening | the Aid check, and closing the Zone | a check on a Reaction that prevents |
| Reform the Line | everything: you and up to three allies Recenter | a Maneuver the system runs (Recenter) performed inside another, and for several creatures |
| Back on Track | the ally's reroll | a `REROLL` that reaches another creature's card |
| Timely Aid | that the Aid comes before the ally's roll | nothing: the timing is the table's |
| Carry the Plan | the second use of an Aid result | a pending result with more than one use |
| Working Knowledge, Seasoned Generalist | the prepared Skill and its +3 or +6 | a prepared selection; a flat Proficiency Bonus |
| Borrowed Technique, Practical Repertoire, Resourceful Adjustment, Impossible Improvisation | the borrowed Maneuver | a Maneuver granted for a time |
| Fast Learner | Train in one day | nothing: no part of the system counts Downtime days |

## Found beside it, and not touched

- **Rescue Haul** (Culture Actions tab) still carries `[REQUIRES free hand]` and `[REQUIRES creature adjacent]`. Neither reads since 0.40.0. `[VISIBLE free hand]` and `[VISIBLE creature adjacent]` do.
- **Dwarf Lore B13** still holds the long dash that stops the style check at the end of every content build.
- **Five other Automation lines** on the Dwarf, Elf and Halfling tabs do not read (Hold Your Ground, Unclouded Mind, Greenblood Elf, Small Opening, Riverkin Halfling). The content build lists them.
- **The grammar document's Human examples** (section 5) still show the Human from before your redesign: Driven, Stubborn Footing, Close Ranks, the old Steady the Line.
- **The Root Rule** is warned about for Humanity (nothing improves at Expert, Master or Legendary) and for both Bloodline Roots, as before.
- **Your draft's Rules tab** says an ally holds one pending Aid result from each helper. The system holds one Aid result on a character at a time, whoever gave it: a new one replaces it.

## How it was checked

- All 50 Automation cells written were read by the system's own grammar, and the Maneuver rows by the build's row check, before and after writing. Every one reads.
- A second reader compared each cell with its Effect and with the code. That is where the Cover Their Opening button, the Torchbearer marker and the Shared Demonstration trait came from.
- Both workbooks were compared with their backups cell by cell: 1,086 cells are unchanged, 58 single cells changed as planned, and the 18 new rows equal the rows I prepared. The only other differences are the two column widths and the row heights named above.
- The content build was run in a scratch copy of the project. It made all 19 Human Maneuvers (129 of 129 actions in all), every granting Talent's Effect shows its Maneuver's text, and no raw marker is printed anywhere. The unread lines went from 8 on 7 cells to 7 on 6: Move Together's is mended. The build still ends at the style check, on Dwarf Lore B13.
- Not tried in Foundry.
