# Automation cells: the grammar's verdict (2026-12-06)

`python assets/highlight_automation.py` --dry-run. 378 Automation cells and 34 Effect cells with `@Maneuver[...]` markers were read across 15 workbooks; **0 cells do not read** and are painted red (FF9999) with a comment giving the grammar's message and the reason. A cell that reads again on a later run is cleared. The kinds the grammar has: alter, apply, aura, bonus, cannot, check, choice, cost, cover, give, grant, ignore, initiative, language, limit, maneuver, mark, must, permit, prevent, reach, reroll, resolve, sense, size, speed, subordinate, substitute, talent, trait, travel, vigor, visible.

**80 of the 378 Automation cells are marked N/A** (no automation needed: `N/A`, `None` or a dash, alone in the cell). They read as no rules and are never painted; 298 cells carry rules that read.

## What the cells ask for that the grammar does not have

Nothing: every failing line is a slip or a name, not a missing kind.

## Data-shape notes (what stops the pipeline reading a cell at all)

None.

## This run

- **talents_ancestries.xlsx**: CLEAR Dwarf!I5 (Hold Your Ground) reads again; CLEAR Elf!I9 (Unclouded Mind) reads again; CLEAR Elf!I10 (Greenblood Elf) reads again; CLEAR Halfling!I3 (Small Opening) reads again; its FFFFFF00 fill restored; CLEAR Halfling!I10 (Riverkin Halfling) reads again; its FFFFFF00 fill restored
