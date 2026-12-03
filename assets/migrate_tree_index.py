#!/usr/bin/env python3
"""migrate_tree_index.py: the one-time write that takes the `_Tree Index` out of the four older
talent workbooks (system 0.40.0; ruling 404).

Mike, 2026-12-02: "Maintaining _Tree Index is an unnecessary recordkeeping task." Since 0.40.0 no
workbook's index is read: a tab is what its header row says it is, a Constellation's Category is
its workbook's, its Key Attribute is the Root row's Attribute cell and a group's Parent is the Root
row's Parent cell (assets/xlsx_to_trees.py). The workbooks Mike restructured by hand already say
all of that on their sheets. Four did not, because their index was the only place it was written:

    talents_combat_styles.xlsx   talents_defenses.xlsx   talents_magic.xlsx   talents_martial.xlsx

This script moves what their index says onto their sheets, once, and removes the tab:

  * The Key Attribute. Where the Root row's Feeds (or Attribute) cell is blank it takes the index's
    value, which is what a blank cell meant. Where the Root says something else (Armored Fighting:
    the index says Presence, the Root says Might) the Root's cell is KEPT, since the Root is the
    word now, and every blank cell of that sheet is filled with the index's value, which is what
    each of them has meant until today. No Talent's Attribute changes either way.
  * The Parent. A `Parent` column is appended after the last header of every sheet of a workbook
    whose index names parents, and filled on the Root row of each tree whose index row has one
    (Dueling: Melee; Flamecraft: Elementalism).
  * The eleven Reaction cells (`[RESOLVE ...]`, 0.40.0 Part 2): an `Automation` column is appended
    to the Evade and Guard sheets of talents_defenses.xlsx and the Melee sheet of
    talents_martial.xlsx, and the eleven Talents the system runs as Reactions get their block.
    `--no-reactions` leaves these out (for a run against a grammar that has no RESOLVE word yet).
  * The `_Tree Index` tab is removed, and the first sheet is left the active and only selected tab.

The index's Meta note and Flare Triggers blurbs are not moved anywhere: they are dropped (Mike:
"Drop them"; ruling 406), and the backup keeps them.

    python assets/migrate_tree_index.py                  # DRY RUN: print every cell it would write
    python assets/migrate_tree_index.py --write          # back up, write, and check what was written
    python assets/migrate_tree_index.py --data <dir>     # another data folder (a scratch copy)
    python assets/migrate_tree_index.py --no-reactions   # everything but the eleven Reaction cells

It REFUSES, writing nothing to any workbook, when: a workbook is open in Excel (a ~$ lock file); an
index row names a tree with no sheet; a sheet has no constellation Root or more than one; a sheet
has no Feeds or Attribute header; an index row's Attribute is not one of the four; a Root's cell
holds something that is not an Attribute; a Talent that takes a Reaction cell is not on its sheet,
or its Automation cell already says something else; a column it would append is not empty; a
formula names the index; or a workbook carries data validation or conditional formatting (openpyxl
does not round-trip every kind of either, so those are for the author to see first). The backup
goes to backup/pre-0.40.0/ beside the data folder and is never written over a copy that differs.

Workbooks are loaded with rich_text=True, so the Effect cells' bold and italics survive the save.
Each workbook is saved beside itself first and read back: every cell that was not meant to change
must read exactly as it did, with its rich-text runs, and only then does the new file take the
workbook's place. If it does not read back as meant the script says which cells do not, leaves
the workbook as it was, and exits 1.
"""
import argparse
import copy
import filecmp
import os
import shutil
import sys

from openpyxl import load_workbook
from openpyxl.utils import get_column_letter

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
import xlsx_to_trees as xt  # noqa: E402  (plain, norm, workbook_key, ROOT_WORDS, ATTRS)

INDEX = "_Tree Index"
# The four workbooks, by what xlsx_to_trees.workbook_key makes of their names.
WORKBOOKS = ("combat_styles", "defenses", "magic", "martial")

# The eleven Talents the system runs as Reactions, and the block each one's row declares
# (0.40.0 Part 2): (workbook key, sheet, Talent by its plain name, the Automation cell).
REACTION_CELLS = (
    ("defenses", "Evade", "Evade Training", "[RESOLVE give ground]"),
    ("defenses", "Evade", "Sidestep", "[RESOLVE sidestep]"),
    ("defenses", "Evade", "Slip the Line", "[RESOLVE slip the line]"),
    ("defenses", "Evade", "Drop Flat", "[RESOLVE drop flat]"),
    ("defenses", "Guard", "Guard Training", "[RESOLVE set your feet]"),
    ("defenses", "Guard", "Parry", "[RESOLVE parry]"),
    ("defenses", "Guard", "Riposte", "[RESOLVE riposte]"),
    ("defenses", "Guard", "Kneel Behind the Shield", "[RESOLVE kneel behind the shield]"),
    ("defenses", "Guard", "Deflecting Palms", "[RESOLVE deflecting palms]"),
    ("defenses", "Guard", "Catch the Blade", "[RESOLVE posture]"),
    ("martial", "Melee", "Melee Training", "[RESOLVE intercept]"),
)


class Refusal(Exception):
    """Something the author must see before anything is written."""


def text(value):
    """A cell's text as it reads: rich text flattened, nothing as the empty string."""
    return "" if value is None else str(value)


def headers(ws):
    """{1-based column: header text} for the cells row 1 really has, and the last filled column.
    Only cells that exist are looked at: ws.cell() would create one, and widen the sheet."""
    out = {}
    for (row, col), cell in ws._cells.items():
        if row == 1 and text(cell.value).strip():
            out[col] = text(cell.value).strip()
    return out, (max(out) if out else 0)


def column_of(heads, *words):
    """The first column whose header begins with one of `words` (lower-case), or None."""
    for col in sorted(heads):
        low = heads[col].lower()
        if any(low.startswith(w) for w in words):
            return col
    return None


def value_at(ws, row, col):
    cell = ws._cells.get((row, col))
    return "" if cell is None else text(cell.value).strip()


def talent_rows(ws, name_col):
    """[(row number, Talent name)] for every row with a Talent name, in sheet order."""
    rows = sorted({row for (row, col) in ws._cells if row > 1})
    return [(r, value_at(ws, r, name_col)) for r in rows if value_at(ws, r, name_col)]


class Write:
    """One cell to write: where, what, and why (the line the dry run prints)."""

    def __init__(self, ws, row, col, value, why, header=False):
        self.ws, self.row, self.col, self.value, self.why, self.header = ws, row, col, value, why, header

    @property
    def address(self):
        return f"{self.ws.title}!{get_column_letter(self.col)}{self.row}"


def appended_column(ws, heads, last, title, plans):
    """The column a new header goes in: the one after the last header, which must be empty. A
    second column appended to the same sheet in this run goes after the first."""
    taken = [w.col for w in plans if w.ws is ws and w.header]
    col = max([last] + taken) + 1
    filled = [f"{get_column_letter(c)}{r}" for (r, c), cell in ws._cells.items() if c == col and text(cell.value).strip()]
    if filled:
        raise Refusal(f"{ws.title}: the column after the last header ({get_column_letter(col)}) is not empty "
                      f"({', '.join(sorted(filled)[:5])}); a '{title}' column cannot be appended there")
    plans.append(Write(ws, 1, col, title, f"a new column, headed {title}", header=True))
    return col


def plan_workbook(wb, fname, key, reactions):
    """Every cell to write in one workbook, and whether its index tab goes. Raises Refusal."""
    plans, notes = [], []
    for ws in wb.worksheets:
        if ws.data_validations is not None and ws.data_validations.dataValidation:
            raise Refusal(f"{fname} / {ws.title}: the sheet carries data validation ({len(ws.data_validations.dataValidation)} rule(s)); "
                          f"say whether it may be rewritten")
        if len(ws.conditional_formatting):
            raise Refusal(f"{fname} / {ws.title}: the sheet carries conditional formatting; say whether it may be rewritten")
        for (row, col), cell in ws._cells.items():
            if isinstance(cell.value, str) and cell.value.startswith("=") and INDEX in cell.value:
                raise Refusal(f"{fname} / {ws.title}!{get_column_letter(col)}{row}: a formula names the index ({cell.value[:60]})")

    has_index = INDEX in wb.sheetnames
    if has_index:
        idx = wb[INDEX]
        ih, _ = headers(idx)
        tree_col, feeds_col, parent_col = column_of(ih, "tree"), column_of(ih, "feeds", "primary"), column_of(ih, "parent")
        if tree_col is None or feeds_col is None:
            raise Refusal(f"{fname}: its {INDEX} has no Tree or no Feeds (Primary Attribute) column; this is not the index the script moves")
        rows = [(r, value_at(idx, r, tree_col)) for r in sorted({r for (r, c) in idx._cells if r > 1}) if value_at(idx, r, tree_col)]
        parents = {name: value_at(idx, r, parent_col) for r, name in rows} if parent_col else {}
        any_parent = any(parents.values())
        for r, name in rows:
            if name not in wb.sheetnames:
                raise Refusal(f"{fname}: the index names '{name}' (row {r}) and the workbook has no sheet of that name; "
                              f"write the sheet or delete the row, then run this again")
        # Every tree sheet gets the Parent column when the workbook's index names any parent, so the
        # sheets of one workbook stay alike; a sheet the index does not name is left as it is.
        for r, name in rows:
            ws = wb[name]
            heads, last = headers(ws)
            name_col, root_col, attr_col = column_of(heads, "talent"), column_of(heads, "root"), column_of(heads, "feeds", "attribute")
            if name_col is None or root_col is None:
                raise Refusal(f"{fname} / {name}: the sheet has no Talent or no Root column")
            if attr_col is None:
                raise Refusal(f"{fname} / {name}: the sheet has no Feeds or Attribute header, so there is no cell for its Key Attribute")
            talents = talent_rows(ws, name_col)
            roots = [(row, t) for row, t in talents if value_at(ws, row, root_col).lower() in xt.ROOT_WORDS]
            if len(roots) != 1:
                raise Refusal(f"{fname} / {name}: the sheet has {len(roots)} constellation Roots (rows marked x); it needs exactly one")
            root_row, root_name = roots[0]
            index_attr = value_at(idx, r, feeds_col)
            if index_attr not in xt.ATTRS:
                raise Refusal(f"{fname} / {name}: the index's Attribute reads '{index_attr}', which is not one of {', '.join(xt.ATTRS)}")
            attr_head = heads[attr_col].split("(")[0].strip()
            root_attr = value_at(ws, root_row, attr_col)
            if not root_attr:
                plans.append(Write(ws, root_row, attr_col, index_attr,
                                   f"{attr_head} of the Root ({root_name}): blank, takes the index's {index_attr}"))
            elif root_attr not in xt.ATTRS:
                raise Refusal(f"{fname} / {name}: the Root's {attr_head} cell reads '{root_attr}', which is not an Attribute")
            elif root_attr != index_attr:
                # The Root is the word now and the index was until today: the Root's cell stands as the
                # Key Attribute, and each blank cell is given what it has meant, so no Talent moves.
                blanks = [(row, t) for row, t in talents if row != root_row and not value_at(ws, row, attr_col)]
                notes.append(f"{name}: the Root ({root_name}) says {root_attr} and the index says {index_attr}. The Root's cell is kept, "
                             f"so the Constellation's Key Attribute becomes {root_attr}; {len(blanks)} blank cell(s) take the index's "
                             f"{index_attr}, which is what each has meant, so no Talent's Attribute changes")
                for row, t in blanks:
                    plans.append(Write(ws, row, attr_col, index_attr,
                                       f"{attr_head} of {t}: blank, has meant the index's {index_attr}, which the Root ({root_attr}) no longer says"))
            if any_parent:
                # A sheet that already has a Parent column keeps it (a second run, or a column
                # added by hand): the cell is written there and no second column is appended.
                col = column_of(heads, "parent") or appended_column(ws, heads, last, "Parent", plans)
                if parents.get(name):
                    plans.append(Write(ws, root_row, col, parents[name], f"Parent, on the Root's row ({root_name}): the index's {parents[name]}"))
        named = {name for _, name in rows}
        strays = [ws.title for ws in wb.worksheets if ws.title != INDEX and ws.title not in named and xt.sheet_kind(ws) == "tree"]
        if strays:
            notes.append(f"sheets the index does not name, left as they are: {', '.join(strays)} (each needs its Root's Attribute filled by hand)")
    else:
        notes.append(f"no {INDEX} tab: the index part is already done")

    if reactions:
        for wkey, sheet, talent, block in REACTION_CELLS:
            if wkey != key:
                continue
            if sheet not in wb.sheetnames:
                raise Refusal(f"{fname}: no '{sheet}' sheet, where {talent} takes {block}")
            ws = wb[sheet]
            heads, last = headers(ws)
            name_col = column_of(heads, "talent")
            if name_col is None:
                raise Refusal(f"{fname} / {sheet}: the sheet has no Talent column")
            auto_col = column_of(heads, "automation")
            planned = next((w.col for w in plans if w.ws is ws and w.header and w.value == "Automation"), None)
            if auto_col is None and planned is None:
                planned = appended_column(ws, heads, last, "Automation", plans)
            col = auto_col if auto_col is not None else planned
            hits = [row for row, t in talent_rows(ws, name_col) if xt.norm(t).lower() == talent.lower()]
            if len(hits) != 1:
                raise Refusal(f"{fname} / {sheet}: {len(hits)} rows are named '{talent}' (glyphs aside); it takes {block} and must be there once")
            row = hits[0]
            current = value_at(ws, row, col) if auto_col is not None else ""
            if block in [line.strip() for line in current.splitlines()]:
                continue
            if current and current.lower() not in ("n/a", "none", "-"):
                raise Refusal(f"{fname} / {sheet} / {talent}: its Automation cell already reads '{current[:60]}'; add {block} to it by hand")
            plans.append(Write(ws, row, col, block, f"Automation of {talent}"))
    return plans, notes, has_index


def snapshot(wb, skip=()):
    """{(sheet, row, col): text} for every cell with text, the index aside."""
    out = {}
    for ws in wb.worksheets:
        if ws.title in skip:
            continue
        for (row, col), cell in ws._cells.items():
            if text(cell.value) != "":
                out[(ws.title, row, col)] = text(cell.value)
    return out


def runs_of(wb, skip=()):
    """{(sheet, row, col): number of rich-text runs} for the rich-text cells, the index aside."""
    from openpyxl.cell.rich_text import CellRichText
    out = {}
    for ws in wb.worksheets:
        if ws.title in skip:
            continue
        for (row, col), cell in ws._cells.items():
            if isinstance(cell.value, CellRichText):
                out[(ws.title, row, col)] = len(cell.value)
    return out


def apply(wb, plans, has_index):
    """The planned cells written into the loaded workbook, the index tab removed, the first sheet
    left active and the only selected tab."""
    for w in plans:
        cell = w.ws.cell(w.row, w.col)
        cell.value = w.value
        # A new cell takes the look of its left-hand neighbour (the header's fill and border, a
        # body cell's wrap and alignment), so an appended column reads as part of the sheet.
        neighbour = w.ws._cells.get((w.row, w.col - 1))
        if not cell.has_style and neighbour is not None and neighbour.has_style:
            cell._style = copy.copy(neighbour._style)
        if w.header:
            letter = get_column_letter(w.col)
            if letter not in w.ws.column_dimensions:
                w.ws.column_dimensions[letter].width = 44 if w.value == "Automation" else 16
    if has_index:
        del wb[INDEX]
    wb.active = 0
    for i, ws in enumerate(wb.worksheets):
        ws.sheet_view.tabSelected = (i == 0)


def main():
    for s in (sys.stdout, sys.stderr):
        if hasattr(s, "reconfigure"):
            s.reconfigure(encoding="utf-8", errors="replace")
    ap = argparse.ArgumentParser(description="Move the _Tree Index of the four older talent workbooks onto their sheets, once.")
    ap.add_argument("--data", default=os.path.join(ROOT, "data"), help="the data folder (default: the repository's data/)")
    ap.add_argument("--write", action="store_true", help="back up and write (default: a dry run that prints every cell)")
    ap.add_argument("--no-reactions", action="store_true", help="leave the eleven [RESOLVE ...] cells out")
    ap.add_argument("--backup", default=None, help="the backup folder (default: backup/pre-0.40.0 beside the data folder)")
    args = ap.parse_args()
    data = os.path.abspath(args.data)
    backup = os.path.abspath(args.backup) if args.backup else os.path.join(os.path.dirname(data), "backup", "pre-0.40.0")
    reactions = not args.no_reactions

    print(f"migrate_tree_index: {'WRITE' if args.write else 'DRY RUN (nothing is written)'}; data folder {data}"
          + ("" if reactions else "; the Reaction cells left out (--no-reactions)"))
    files = sorted(f for f in os.listdir(data) if f.lower().endswith(".xlsx") and not f.startswith("~$")
                   and xt.workbook_key(f) in WORKBOOKS)
    missing = [k for k in WORKBOOKS if k not in {xt.workbook_key(f) for f in files}]
    if missing:
        print(f"  not in the data folder, so not touched: {', '.join('talents_' + k + '.xlsx' for k in missing)}")

    # 1. Read and plan every workbook before any is written: a refusal on one writes none.
    work, refusals = [], []
    for fname in files:
        path = os.path.join(data, fname)
        if os.path.exists(os.path.join(data, "~$" + fname)):
            refusals.append(f"{fname}: open in Excel (a ~$ lock file is beside it); close it and run this again")
            continue
        wb = load_workbook(path, rich_text=True)
        try:
            plans, notes, has_index = plan_workbook(wb, fname, xt.workbook_key(fname), reactions)
        except Refusal as e:
            refusals.append(str(e))
            continue
        work.append((fname, path, wb, plans, notes, has_index))

    totals = {"attribute": 0, "parent": 0, "headers": 0, "reaction": 0, "tabs": 0}
    for fname, path, wb, plans, notes, has_index in work:
        print(f"\n{fname}")
        if not plans and not has_index:
            print("  nothing to do")
        for w in plans:
            print(f"  {w.address:<34} <- {w.value!r:<42} {w.why}")
            if w.header:
                totals["headers"] += 1
            elif w.why.startswith("Parent"):
                totals["parent"] += 1
            elif w.why.startswith("Automation"):
                totals["reaction"] += 1
            else:
                totals["attribute"] += 1
        if has_index:
            idx = wb[INDEX]
            ih, _ = headers(idx)
            rows = len({r for (r, c) in idx._cells if r > 1 and value_at(idx, r, column_of(ih, "tree") or 1)})
            dropped = [ih[c] for c in sorted(ih) if not any(ih[c].lower().startswith(w) for w in ("tree", "categ", "feeds", "primary", "parent"))]
            print(f"  {INDEX}: the tab is removed ({rows} rows; columns {', '.join(ih[c] for c in sorted(ih))})"
                  + (f"; not moved anywhere, dropped: {', '.join(dropped)}" if dropped else ""))
            print(f"  the first sheet, {next(ws.title for ws in wb.worksheets if ws.title != INDEX)}, is left the active and only selected tab")
            totals["tabs"] += 1
        for n in notes:
            print(f"  NOTE: {n}")

    print(f"\ntotals: {totals['attribute']} Attribute cells, {totals['parent']} Parent cells, {totals['headers']} new column headers, "
          f"{totals['reaction']} Reaction cells, {totals['tabs']} index tabs removed, in {len(work)} workbook(s)")
    if refusals:
        print("\nREFUSED (nothing written to any workbook):")
        for r in refusals:
            print(f"  - {r}")
        return 2
    if not args.write:
        print("\nDry run: nothing was written. Run with --write to back up and write.")
        return 0

    # 2. Back up, write, read back.
    os.makedirs(backup, exist_ok=True)
    for fname, path, wb, plans, notes, has_index in work:
        if not plans and not has_index:
            continue
        kept = os.path.join(backup, fname)
        if os.path.exists(kept) and not filecmp.cmp(path, kept, shallow=False):
            print(f"\nREFUSED: {kept} is already there and differs from {fname}; a backup is never written over. Move that copy aside, "
                  f"or name another folder with --backup. Nothing is written.")
            return 2
    failed = False
    for fname, path, wb, plans, notes, has_index in work:
        if not plans and not has_index:
            continue
        kept = os.path.join(backup, fname)
        if not os.path.exists(kept):
            shutil.copy2(path, kept)
        before, runs_before = snapshot(wb, skip=(INDEX,)), runs_of(wb, skip=(INDEX,))
        apply(wb, plans, has_index)
        # Saved beside the workbook and read back before it takes the workbook's place: the planned
        # cells hold what was planned, and nothing else moved.
        fresh = path + ".migrating"
        try:
            wb.save(fresh)
            with open(fresh, "rb") as handle:  # by handle: openpyxl refuses a NAME that does not end .xlsx
                again = load_workbook(handle, rich_text=True)
        except Exception as e:
            if os.path.exists(fresh):
                os.remove(fresh)
            failed = True
            print(f"\n{fname}: NOT WRITTEN, the new file could not be saved and read back ({type(e).__name__}: {e}). The workbook is as it was.")
            continue
        after, runs_after = snapshot(again), runs_of(again)
        wanted = dict(before)
        for w in plans:
            wanted[(w.ws.title, w.row, w.col)] = w.value
        wrong = [k for k in set(wanted) | set(after) if wanted.get(k, "") != after.get(k, "")]
        lost_runs = [k for k, n in runs_before.items() if runs_after.get(k) != n]
        problems = []
        if INDEX in again.sheetnames:
            problems.append(f"the {INDEX} tab is still there")
        if wrong:
            problems.append(f"{len(wrong)} cell(s) do not read as meant: " + ", ".join(f"{s}!{get_column_letter(c)}{r}" for s, r, c in sorted(wrong)[:8]))
        if lost_runs:
            problems.append(f"{len(lost_runs)} rich-text cell(s) changed their runs: " + ", ".join(f"{s}!{get_column_letter(c)}{r}" for s, r, c in sorted(lost_runs)[:8]))
        if problems:
            failed = True
            os.remove(fresh)
            print(f"\n{fname}: NOT WRITTEN, the new file did not read back as meant: {'; '.join(problems)}. The workbook is as it was.")
        else:
            os.replace(fresh, path)
            print(f"\n{fname}: written; {len(before)} cells read exactly as before, {len(runs_before)} of them rich text with their runs kept, "
                  f"{len(plans)} written, the first tab is {again.worksheets[0].title}. Backup: {kept}")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
