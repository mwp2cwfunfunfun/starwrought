# Automation cells: the grammar's verdict (2026-12-06)

`python assets/highlight_automation.py` --dry-run. 466 Automation cells and 63 Effect cells with `@Maneuver[...]` markers were read across 17 workbooks; **0 cells do not read** and are painted red (FF9999) with a comment giving the grammar's message and the reason. A cell that reads again on a later run is cleared. The kinds the grammar has: alter, apply, aura, bonus, cannot, check, choice, cost, cover, give, grant, ignore, initiative, language, limit, maneuver, mark, must, permit, prevent, reach, reroll, resolve, sense, size, speed, subordinate, substitute, talent, trait, travel, vigor, visible.

**112 of the 466 Automation cells are marked N/A** (no automation needed: `N/A`, `None` or a dash, alone in the cell). They read as no rules and are never painted; 354 cells carry rules that read.

## What the cells ask for that the grammar does not have

Nothing: every failing line is a slip or a name, not a missing kind.

## Data-shape notes (what stops the pipeline reading a cell at all)

None.

## This run

