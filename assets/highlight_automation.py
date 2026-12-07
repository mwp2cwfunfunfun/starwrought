#!/usr/bin/env python3
"""highlight_automation.py: paint red every Automation cell the grammar cannot read.

Mike, 2026-11-08: "Any automation fields that I may have mis-typed, or for which there are not yet
Kinds, highlight those cells in red in the data/ spreadsheets."

    python assets/highlight_automation.py            # paint, clear, and write the report
    python assets/highlight_automation.py --dry-run  # the verdicts and the report, no workbook written
    python assets/highlight_automation.py --report <path>   # the report somewhere else

What it does, workbook by workbook (data/*.xlsx, the equipment and languages workbooks aside):

  * Finds every Automation cell the converter would read (tree sheets, action sheets, the
    Backgrounds sheet, the Conditions sheet) and every Effect cell carrying an `@Maneuver[Name]`
    marker, by the converter's own rules: a tab is what xlsx_to_trees.py's `sheet_kind` says it is
    and a column is what its header helpers say (both imported, so the two never disagree about
    which tab is read or which column is which). No workbook needs a `_Tree Index` (0.40.0), so a
    workbook without one is read like any other.
  * Hands the cells to assets/lib/parse_cells.mjs, which parses each with the system's own grammar
    and the build's own resolver over the trees and the Maneuver rows read from these very
    workbooks (ruling 120: Python holds no parser). A cell is red here exactly when
    assets/parse_rules.mjs would refuse it: a line the grammar cannot read, a name nothing in the
    data answers to, a `[MANEUVER X]` whose row is not enabled on an enabled Talent, a marker that
    names no row.
  * Paints each failing cell with a solid red fill and a cell comment giving the grammar's own
    message for each bad line and a one-line reading of WHY (mis-typed, with the nearest name when
    one is close; no kind yet, when the grammar has no word for what the line asks; not yet
    readable, when the cell is right but what it names sits on a tab the converter reads nothing
    from).
  * Clears its own red (fill and comment) from a cell that reads again, so the run is a status, not
    a stain: fix the cell, run it again, the red goes. A fill or comment that is not the tool's is
    left alone.
  * Writes automation-cells-report.md in the project root: every red cell by workbook, sheet, cell
    address and Talent, the cause, and the grammar's message; then the kinds the cells ask for that
    the grammar does not have yet; then the data-shape notes that stop the pipeline reading a cell
    at all (a tab whose header row the converter does not recognise, a workbook whose name says no
    Category, an Ancestry whose Root states no Vigor).

Workbooks are loaded with rich_text=True and saved only when a cell's state changed, so the Effect
cells' bold and italics (which the converter mirrors into the app) survive the round trip. A
workbook open in Excel (a ~$ lock file beside it) is read and reported but not written.
"""

import datetime as _dt
import difflib
import glob
import json
import os
import re
import subprocess
import sys
import tempfile

from openpyxl import load_workbook
from openpyxl.cell.rich_text import CellRichText
from openpyxl.comments import Comment
from openpyxl.styles import PatternFill
from openpyxl.utils import get_column_letter

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
DATA = os.path.join(ROOT, "data")
sys.path.insert(0, HERE)
import xlsx_to_trees as xt  # noqa: E402  (sheet_kind, tree_name_of, action_name_col, workbook_category, plain, header_map, ...)

NODE_HELPER = os.path.join(HERE, "lib", "parse_cells.mjs")
REPORT_DEFAULT = os.path.join(ROOT, "automation-cells-report.md")

# The tool's own mark: this fill and this comment author, and nothing else, are what it clears.
MARK_RGB = "FFFF9999"
MARK_FILL = PatternFill(fill_type="solid", fgColor=MARK_RGB, bgColor=MARK_RGB)
CLEAR_FILL = PatternFill(fill_type=None)
AUTHOR = "STARWROUGHT automation check"
MARKER = re.compile(r"@Maneuver\[([^\]]+)\]")

EQUIPMENT_SHEETS = ("Weapons", "Armor", "Shields")


def text_of(value):
    """A cell's text as the converter reads it: rich text flattened, None blank."""
    if value is None:
        return ""
    if isinstance(value, CellRichText):
        return str(value)
    return str(value)


# ------------------------------------------------------------------------------------------------
#  Reading the workbooks
# ------------------------------------------------------------------------------------------------

class Cell:
    """One cell the grammar judges: where it is, what it carries, and what the pipeline would call it."""

    def __init__(self, wb_name, ws, row, col, text, item_name, constellation, item_type, source, enabled, kind):
        self.wb_name, self.ws, self.row, self.col = wb_name, ws, row, col
        self.text, self.item_name, self.constellation = text, item_name, constellation
        self.item_type, self.source, self.enabled, self.kind = item_type, source, enabled, kind  # kind: "automation" | "effect"
        self.id = f"{wb_name}!{ws.title}!{get_column_letter(col)}{row}"
        self.failures = []   # [(line, text, message)]
        self.rules = []
        self.root = False
        # The cell says only "no automation" (N/A; 0.26.1): it reads, with no rules, and is counted
        # as a row the author has looked at, never as one the grammar cannot read.
        self.not_applicable = False

    @property
    def address(self):
        return f"{get_column_letter(self.col)}{self.row}"


def read_workbooks():
    """Every workbook the converter reads, in its order, with the facts the resolver needs. A tab
    is what the converter's own `sheet_kind` says it is (0.40.0: no workbook is known by an index),
    so the cells judged here are the cells the converter reads, in every workbook."""
    files = [f for f in sorted(glob.glob(os.path.join(DATA, "*.xlsx"))) if not os.path.basename(f).startswith("~$")]
    books = {}            # fname -> workbook (kept open for painting)
    locked = set()
    trees = {}            # tree name -> {parent, category, workbook, sheet, root}
    unread = {}           # fname -> [tab titles the converter reads nothing from]
    actions = {}          # key -> {name, enabled, workbook, sheet}
    notes = []            # data-shape notes for the report
    cells = []
    for path in files:
        fname = os.path.basename(path)
        if os.path.exists(os.path.join(DATA, "~$" + fname)):
            locked.add(fname)
        wb = load_workbook(path, rich_text=True)
        books[fname] = wb
        kinds = {ws.title: xt.sheet_kind(ws) for ws in wb.worksheets}
        is_equipment = xt.is_equipment_workbook(wb.sheetnames, fname)
        is_conditions = xt.is_conditions_workbook(wb.sheetnames, fname)
        read_something = is_equipment or kinds.get("Languages") == "languages"
        if kinds.get("Backgrounds") == "backgrounds":
            read_backgrounds(wb, fname, cells); read_something = True
        # The Conditions workbook (0.33.0): each row's Automation cell, read as a Condition's row.
        if is_conditions:
            read_conditions(wb, fname, cells); read_something = True
        for ws in wb.worksheets:
            if kinds[ws.title] == "actions":
                read_action_sheet(ws, fname, actions, cells); read_something = True
        # A Constellation's Category is its workbook's (the converter's rule). A workbook whose
        # name says none is refused by the converter; its cells are still judged here, so the
        # report is whole while the converter is refusing to write.
        tree_tabs = [ws for ws in wb.worksheets if kinds[ws.title] == "tree"]
        category = xt.workbook_category(fname)
        if tree_tabs and category is None:
            notes.append(f"**{fname}**: holds Constellation sheets ({', '.join(f'`{ws.title}`' for ws in tree_tabs)}) but its name says "
                         f"no Category, so the converter refuses it; name it for what it holds (`talents_skills.xlsx`, "
                         f"`talents_ancestries.xlsx`, ...).")
        for ws in tree_tabs:
            read_tree_sheet(ws, fname, category or "", trees, cells); read_something = True
        stray = [title for title, kind in kinds.items()
                 if kind == "unknown" or (kind == "equipment" and not is_equipment) or (kind == "conditions" and not is_conditions)]
        if stray and read_something:
            unread[fname] = stray
        elif not read_something:
            notes.append(f"**{fname}**: no tab the converter reads, so the workbook is skipped whole.")
    return dict(books=books, locked=locked, trees=trees, unread=unread, actions=actions, cells=cells, notes=notes)


def read_tree_sheet(ws, fname, category, trees, cells):
    """One Constellation's tab: its Automation cells and marker cells, and what the resolver needs
    of the tree (its Category, the workbook's; its Parent, the Root row's Parent cell)."""
    name = xt.tree_name_of(ws.title)
    if name in trees:  # the first workbook read stands (the converter's rule since 2026-11-07)
        return
    cm = xt.header_map(ws, {"name": "talent", "tier": "tier", "root": "root", "effect": "effect",
                            "automation": "automation", "enabled": "enabled", "parent": "parent"})
    tree = trees[name] = {"parent": "", "category": category, "workbook": fname, "sheet": ws.title, "root": None}
    if "name" not in cm or "effect" not in cm:
        return
    for r in ws.iter_rows(min_row=2):
        cv = lambda k: (r[cm[k]] if k in cm and len(r) > cm[k] else None)
        # The Lore template's "(LORE_NAME)" placeholder leaves the Talent names, as the converter reads them.
        talent = xt.strip_lore(xt.plain(cv("name")))
        if not talent:
            continue
        enabled = xt.enabled_flag(cv("enabled"), "enabled" in cm)
        is_root = xt.plain(cv("root")).lower() in xt.ROOT_WORDS
        if is_root and tree["root"] is None:
            tree["root"] = talent
            tree["parent"] = xt.blank_none(xt.plain(cv("parent")))
        source = f"{name} / {talent}"
        if "automation" in cm:
            c = cv("automation")
            text = xt.strip_lore(text_of(c.value)) if c is not None else ""
            if text.strip():
                cell = Cell(fname, ws, c.row, c.column, text, talent, name, "talent", source, enabled, "automation")
                cell.root = is_root
                cells.append(cell)
        e = cv("effect")
        if e is not None and MARKER.search(text_of(e.value)):
            cells.append(Cell(fname, ws, e.row, e.column, xt.strip_lore(text_of(e.value)), talent, name, "talent", source, enabled, "effect"))
def read_backgrounds(wb, fname, cells):
    ws = wb["Backgrounds"]
    bm = xt.header_map(ws, {"name": "background", "effect": "effect", "enabled": "enabled", "automation": "automation"})
    if "name" not in bm or "effect" not in bm:
        return
    for r in ws.iter_rows(min_row=2):
        cv = lambda k: (r[bm[k]] if k in bm and len(r) > bm[k] else None)
        bname = xt.plain(cv("name"))
        if not bname:
            continue
        enabled = xt.enabled_flag(cv("enabled"), "enabled" in bm)
        source = f"Backgrounds / {bname}"
        if "automation" in bm:
            c = cv("automation")
            text = text_of(c.value) if c is not None else ""
            if text.strip():
                cells.append(Cell(fname, ws, c.row, c.column, text, bname, "Backgrounds", "background", source, enabled, "automation"))
        e = cv("effect")
        if e is not None and MARKER.search(text_of(e.value)):
            cells.append(Cell(fname, ws, e.row, e.column, text_of(e.value), bname, "Backgrounds", "background", source, enabled, "effect"))


def read_conditions(wb, fname, cells):
    """The Conditions sheet's Automation cells (0.33.0), each read as its Condition's row is: the
    tags a Condition may carry, and `-N` only where the row's Takes is N."""
    ws = wb[xt.CONDITIONS_SHEET]
    cm = xt.header_map(ws, xt.CONDITION_COLUMNS)
    if "name" not in cm or "automation" not in cm:
        return
    for r in ws.iter_rows(min_row=2):
        cv = lambda k: (r[cm[k]] if k in cm and len(r) > cm[k] else None)
        written = xt.plain(cv("name"))
        if not written:
            continue
        suffix = xt.CONDITION_SUFFIX.search(written)
        name = xt.CONDITION_SUFFIX.sub("", written).strip() if suffix else written
        takes = xt.plain(cv("takes")).strip().lower() or ((suffix.group(1) or suffix.group(2)).lower() if suffix else "")
        c = cv("automation")
        text = text_of(c.value) if c is not None else ""
        if not text.strip():
            continue
        cell = Cell(fname, ws, c.row, c.column, text, name, "Conditions", "condition",
                    f"data/{fname} / {xt.CONDITIONS_SHEET} / {name}", True, "automation")
        cell.takes = takes
        cells.append(cell)


def read_action_sheet(ws, fname, actions, cells):
    """One sheet of actions, its rows as the converter keeps them: one per bare name, an enabled
    row over a disabled one, else the earlier sheet. The name column is the converter's
    (`action_name_col`: headed Action, Activity or Endeavor, and never "Action Type")."""
    cm = xt.header_map(ws, {"effect": "effect", "automation": "automation", "enabled": "enabled"})
    name_col = xt.action_name_col(ws)
    if name_col is None or "effect" not in cm:
        return
    cm["name"] = name_col
    for r in ws.iter_rows(min_row=2):
        cv = lambda k: (r[cm[k]] if k in cm and len(r) > cm[k] else None)
        raw = xt.strip_lore(xt.plain(cv("name")))
        if not raw:
            continue
        name = xt.action_bare(raw)
        key = name.lower()
        enabled = xt.enabled_flag(cv("enabled"), "enabled" in cm)
        if key in actions:
            if enabled and not actions[key]["enabled"]:
                actions[key] = {"name": name, "enabled": enabled, "workbook": fname, "sheet": ws.title}
        else:
            actions[key] = {"name": name, "enabled": enabled, "workbook": fname, "sheet": ws.title}
        if "automation" in cm:
            c = cv("automation")
            text = text_of(c.value) if c is not None else ""
            if text.strip():
                cells.append(Cell(fname, ws, c.row, c.column, text, name, ws.title, "action",
                                  f"data/{fname} / {ws.title} / {name}", enabled, "automation"))


# ------------------------------------------------------------------------------------------------
#  The grammar's verdict
# ------------------------------------------------------------------------------------------------

def parse_cells(data):
    automation = [c for c in data["cells"] if c.kind == "automation"]
    request = {
        "trees": {name: {"parent": t["parent"], "category": t["category"]} for name, t in data["trees"].items()},
        "sheetActions": [{"name": a["name"], "enabled": a["enabled"]} for a in data["actions"].values()],
        "cells": [{"id": c.id, "text": c.text, "itemName": c.item_name, "constellation": c.constellation,
                   "itemType": c.item_type, "source": c.source,
                   # A Condition's row (0.33.0): what it takes, which says whether `-N` may be written.
                   **({"takes": c.takes} if getattr(c, "takes", None) is not None else {})} for c in automation]
    }
    tmp = tempfile.mkdtemp(prefix="sw-cells-")
    req, rep = os.path.join(tmp, "request.json"), os.path.join(tmp, "reply.json")
    with open(req, "w", encoding="utf-8") as f:
        json.dump(request, f, ensure_ascii=False)
    run = subprocess.run(["node", NODE_HELPER, req, rep], capture_output=True, text=True, encoding="utf-8", cwd=ROOT)
    if run.returncode != 0:
        sys.exit(f"parse_cells.mjs failed:\n{run.stdout}\n{run.stderr}")
    with open(rep, encoding="utf-8") as f:
        reply = json.load(f)
    by_id = {r["id"]: r for r in reply["results"]}
    for c in automation:
        r = by_id[c.id]
        c.rules = r["rules"]
        c.not_applicable = bool(r.get("notApplicable"))
        c.failures = [(e["line"], e["text"], e["message"]) for e in r["errors"]]
        # parse_rules.mjs: a [MANEUVER X] naming a row that is not enabled is an error on an enabled carrier.
        for rule in r["rules"]:
            if rule.get("kind") == "maneuver" and rule.get("enabled") is False and c.enabled:
                c.failures.append((rule.get("line", 0), rule.get("text", ""),
                                   f"[MANEUVER {rule.get('name')}] names a Maneuver whose row is not enabled (Enabled? on its row in "
                                   f"the actions workbooks); Foundry cannot grant it"))
    # The markers: a name that is no Maneuver row is an error naming the cell (parse_rules.mjs).
    for c in data["cells"]:
        if c.kind != "effect":
            continue
        for m in MARKER.finditer(c.text):
            key = xt.action_key(m.group(1))
            if key not in data["actions"]:
                c.failures.append((0, m.group(0), f"@Maneuver[{m.group(1).strip()}] names no row of the actions workbooks (data/actions_*.xlsx)"))
    return reply["vocabulary"]


# ------------------------------------------------------------------------------------------------
#  Why a line fails: the one-line reading beside the grammar's message
# ------------------------------------------------------------------------------------------------

NAME_PATTERNS = [
    (re.compile(r'"([^"]+)" names no Constellation or Maneuver'), "name"),
    (re.compile(r'"([^"]+)" names no Constellation'), "constellation"),
    (re.compile(r'"([^"]+)" is not a Constellation'), "constellation"),
    (re.compile(r'"([^"]+)" is not a Maneuver'), "maneuver"),
    (re.compile(r'@Maneuver\[([^\]]+)\] names no row'), "maneuver"),
    (re.compile(r'\[MANEUVER ([^\]]+)\] names a Maneuver whose row is not enabled'), "disabled"),
    (re.compile(r'"([^"]+)" is not a Defense'), "defense"),
    (re.compile(r'"([^"]+)" is not a terrain kind'), "terrain"),
    (re.compile(r'"([^"]+)" is not a Condition or Expose'), "condition"),
    (re.compile(r'"([^"]+)" is not a grant scope'), "scope"),
    (re.compile(r'"([^"]+)" is not a Size'), "size"),
    (re.compile(r'"([^"]+)" is not a bonus type'), "type"),
    (re.compile(r'unknown rule kind "([^"]+)"'), "kind"),
    (re.compile(r'"([^"]+)" is not a condition'), "cond-word"),
    (re.compile(r'"([^"]+)" is not a component'), "component"),
]


def close(word, options, cutoff=0.75):
    opts = {o.lower(): o for o in options if o}
    hits = difflib.get_close_matches(word.lower(), list(opts), n=1, cutoff=cutoff)
    return opts[hits[0]] if hits else None


def why(message, text, data, vocab, item_name=""):
    """(category, hint). Categories: mis-typed | no kind yet | names nothing | not yet readable | wrong shape."""
    tree_names = list(data["trees"])
    action_names = [a["name"] for a in data["actions"].values()]
    # `[EFFECT: ...]`, `[SPEED: ...]`: a keyword with a colon after it. The colon is the slip; what is
    # inside decides whether anything would read once it is gone.
    m = re.search(r'"([^"]+)" is not a feature keyword', message)
    if m:
        word = m.group(1).strip()
        bare = word.rstrip(":").strip()
        keywords = vocab.get("keywords", [])
        key = next((k for k in keywords if k.lower() == bare.lower()), None)
        inner = re.sub(r"^\[\s*" + re.escape(word) + r"\s*", "", text.strip(), flags=re.I).rstrip("]").strip()
        if key == "EFFECT":
            head = re.split(r"[;\]]", inner, maxsplit=1)[0]
            tag_word = re.split(r"[\s:,]+", head.strip(), maxsplit=1)[0] if head.strip() else ""
            if tag_word.upper() in vocab.get("tags", []):
                return "mis-typed", f"no colon after EFFECT: write `[EFFECT {inner}]`"
            near = close(tag_word, vocab.get("tags", [])) if tag_word else None
            if near:
                return "mis-typed", f"no colon after EFFECT, and did you mean the {near} tag?"
            return "no kind yet", f"no colon after EFFECT; and \"{head.strip()}\" begins with no tag the grammar knows, so a kind would have to be written for it"
        if key:
            return "no kind yet", f"no colon after {key}; and `[{key} {inner}]` is not a shape {key} reads, so a kind would have to be written for it"
        near = close(bare, keywords)
        if near:
            return "mis-typed", f"did you mean \"{near}\"?"
        return "no kind yet", f"the grammar has no keyword \"{bare}\""
    # `[SKILL 1 situation]`, `[EFFECT SKILL 1 situation]`: an effect tag with its EFFECT or its colon
    # lost (0.36.0). The message already says what to write.
    m = re.search(r"(?:is an effect tag(?:, and an effect goes in an EFFECT block with a colon after the tag| and takes a colon)|begins an effect line, and an effect goes in an EFFECT block): (write `[^`]+`)", message)
    if m:
        return "mis-typed", m.group(1)
    # The tag alone in a block, `[MUST]` (0.45.0): there is nothing to offer but the shape.
    if "is an effect tag, and an effect goes in an effect block with a colon after the tag, as in" in message.lower():
        return "wrong shape", "the tag stands alone: say what it does after a colon, inside an EFFECT block"
    # A slip whose mended form still does not read (0.45.0: "...: that is `[EFFECT ...]`, which
    # still does not read: <why>"): the cell is filed by that reason, which is the thing to mend.
    if "which still does not read: " in message:
        return why(message.split("which still does not read: ", 1)[1], text, data, vocab, item_name)
    if message.lower().startswith("square brackets do not nest"):
        return "wrong shape", "a block holds no brackets of its own: take the inner [ ] out of the block"
    # A row that sets the Bind (0.46.0): APPLY takes Bound, Controlling and Controlled on a
    # Maneuver's own row. Before the name patterns: each message is keyed on its own words.
    low = message.lower()
    if "remove does not take a bind's state off" in low or "remove does not end a bind" in low or ("remove does not take" in low and "a bind has one state at a time" in low):
        return "wrong shape", "take the REMOVE line off: the line that APPLIES the new state replaces the old one, as in `[EFFECT APPLY: bound; IF: RESULT(failure)]`"
    if "after apply a bind's state is named by its condition" in low:
        # One state named: the line is shown with a result, since a Bind line needs one to read.
        named = re.search(r"named by its Condition, `(\w+)`", message)
        if named:
            return "mis-typed", f"after APPLY the Bind's state is the Condition's name: `[EFFECT APPLY: {named.group(1)}; IF: RESULT(success)]`, with the result the line follows"
        return "mis-typed", "say which state the Bind takes: `bound`, `controlling` or `controlled`, as in `[EFFECT APPLY: controlling; IF: RESULT(success)]`"
    if "a line that sets the bind is written from the side of the creature using the maneuver" in low:
        mirror = re.search(r"this is `(\w+)`", message)
        return "wrong shape", (f"name it `{mirror.group(1)}` and take `target` off: " if mirror else "") + "a line that sets the Bind is written from the user's side"
    # Keyed on the Bind's three names: "APPLY takes no UNTIL beside a Condition with a value"
    # is an older message with a reason of its own (the review of 0.46.0).
    if re.search(r"apply takes no until beside (bound|controlling|controlled)\b", low):
        return "wrong shape", "take the UNTIL off: a Bind lasts until something ends it or changes its state"
    if "sets the bind from the card of the maneuver's check" in low:
        return "wrong shape", "add the result: `[EFFECT APPLY: controlling; IF: RESULT(success)]`"
    # SUBORDINATE's parts (0.52.0): a Strike, a Move or a Step as a part, one part to a line. Each
    # hint is keyed on its message's own words, and shows a line that reads on a Maneuver's row.
    if "names no kind of strike" in low:
        return "mis-typed", "say which Strike: `[EFFECT SUBORDINATE: Quick Strike]` or `[EFFECT SUBORDINATE: Focused Strike]`"
    if "the two-action strike is the focused strike" in low:
        return "mis-typed", "write `[EFFECT SUBORDINATE: Focused Strike]`"
    if "a committed strike is prepared, and is not performed as part of another maneuver yet" in low:
        return "not yet readable", "a Committed Strike is not read as a part yet: a part is a Quick Strike or a Focused Strike"
    if "is an interact: write `subordinate: interact`" in low:
        return "wrong shape", "a draw or a stow as a part is the act: write `[EFFECT SUBORDINATE: Interact]`, once for each item"
    if "one part to a line: a row that performs" in low:
        part = re.search(r"writes `SUBORDINATE: ([^`]+)` on a line of its own", message)
        return "wrong shape", (f"write `[EFFECT SUBORDINATE: {part.group(1)}]` once for each, on lines of their own" if part
                               else "write the line once for each part, on lines of their own")
    if "names no maneuver: subordinate names the maneuver performed" in low:
        quoted = re.match(r'"([^"]+)" names no Maneuver', message)
        near = close(quoted.group(1).strip(), action_names + ["Quick Strike", "Focused Strike", "Move", "Step"]) if quoted else None
        if near:
            return "mis-typed", f"did you mean \"{near}\"?"
        return "names nothing", "no row of a sheet of actions has that name; SUBORDINATE names a Maneuver by the name its row prints, or one of `Quick Strike`, `Focused Strike`, `Move`, `Step` or `Interact`"
    if "a row that performs two writes two lines, one part to a line" in low:
        return "wrong shape", "one part to a line: write `[EFFECT SUBORDINATE: ...]` once for each part, in the order they are made"
    for pattern, what in NAME_PATTERNS:
        m = pattern.search(message)
        if not m:
            continue
        name = m.group(1).strip()
        if what == "disabled":
            return "not yet readable", f"the Maneuver row \"{name}\" exists but its Enabled? cell is not Yes; set it to Yes or disable this Talent"
        # The name is right but the pipeline cannot see it yet: an exact match on a tab the
        # converter reads nothing from (its header row says neither a Constellation nor actions).
        if what in ("name", "constellation", "maneuver"):
            for fname, sheets in data["unread"].items():
                hit = next((s for s in sheets if s.lower() == name.lower()), None)
                if hit:
                    return "not yet readable", (f"\"{hit}\" is a tab of {fname} the converter reads nothing from: head it Talent, Tier and "
                                                f"Effect for a Constellation's sheet, and this reads")
            # A [MANEUVER X] or @Maneuver[X] on a Talent whose own name IS a row: the row was renamed, or the cell was.
            if what == "maneuver" and item_name and xt.action_key(item_name) in data["actions"] and xt.action_key(item_name) != xt.action_key(name):
                return "mis-typed", f"did you mean \"{data['actions'][xt.action_key(item_name)]['name']}\", this Talent's own name, which is a row?"
        pool = {"name": tree_names + action_names + ["Origin"], "constellation": tree_names + ["Origin"], "maneuver": action_names,
                "defense": vocab.get("defenses", []), "terrain": vocab.get("terrainKinds", []), "scope": vocab.get("grantScopes", []),
                "size": vocab.get("sizes", []), "type": ["Situation", "Condition", "Gear"], "kind": vocab.get("tags", []) + vocab.get("keywords", []),
                "cond-word": vocab.get("conditions", []), "component": vocab.get("components", []), "condition": []}.get(what, [])
        near = close(name, pool)
        if near and near.lower() != name.lower():
            return "mis-typed", f"did you mean \"{near}\"?"
        if what in ("name", "constellation", "maneuver"):
            return "names nothing", f"nothing in the data is called \"{name}\" (no Constellation" + (", Maneuver" if what != "constellation" else "") + ")"
        if what == "terrain":
            return "no kind yet", f"\"{name}\" is not a row of the roster's terrainKinds block (assets/roster.json); a row there, no code, adds it"
        if what == "kind":
            return "no kind yet", f"the grammar has no tag or keyword \"{name}\""
        if what == "cond-word":
            return "no kind yet", f"the grammar has no condition \"{name}\" (known: {', '.join(vocab.get('conditions', []))})"
        return "mis-typed", f"\"{name}\" is not one of the words the grammar knows here"
    low = message.lower()
    if "0.13.0 form" in low or "retired" in low:
        return "wrong shape", "the retired operator form; AUTOMATION_GRAMMAR.md section 9 maps it"
    if "no tag" in low or "wraps an effect line" in low or "after the ring" in low:
        inner = re.sub(r"^\[EFFECT\s*:?\s*", "", text.strip(), flags=re.I).rstrip("]")
        word = re.split(r"[\s:;,]+", inner.strip(), maxsplit=1)[0] if inner.strip() else ""
        near = close(word, vocab.get("tags", []) + vocab.get("keywords", [])) if word else None
        if near:
            return "mis-typed", f"did you mean \"{near}\"?"
        return "no kind yet", "this asks for something no tag or keyword of the grammar does; a kind would have to be written for it"
    if "is not a trait word" in low:
        return "mis-typed", "a trait is letters, digits, spaces, apostrophes and hyphens"
    # The Activity words (0.41.0): `[TRAVEL SPEED half]` and `[INIT OPTION Endure]`, blocks of an
    # Exploration Activity's own row, and the slips that write one as an effect line. Each message
    # says what to write, so the hint is the message's own offer where it makes one.
    offer = re.search(r"write (`[^`]+`)", message)
    # Keyed on a message's OPENING words: the tag's own shape message ends with the same sentence
    # about the block, and is no offer written as a bonus (the review of 0.41.0).
    # How often a Maneuver may be used (0.44.0): LIMIT is a block on a Maneuver's own row and a
    # component after an effect.
    if low.startswith("how often a maneuver's own row may be used is a block"):
        return "mis-typed", (f"write {offer.group(1)}: " if offer else "") + "a row's limit is a block of its own, with no colon and no EFFECT; `; LIMIT: round` after an effect limits that one line"
    if low.startswith("with a colon limit is a component"):
        return "wrong shape", "a row's limit, `[LIMIT 1 round]`, is read on a Maneuver's own row alone; on this row LIMIT can only follow an effect and a semicolon"
    if low.startswith("a condition's row has no limit to count"):
        return "wrong shape", "a Condition is not used, so it has no uses to count; a Maneuver's own limit, `[LIMIT 1 round]`, goes on that Maneuver's row"
    if low.startswith("a limit block is written on a maneuver's own row"):
        return "wrong shape", "this block belongs on a Maneuver's own row of an actions workbook, and nowhere else; after an effect and a semicolon, `LIMIT: round` limits that one line"
    if low.startswith("limit reads one number"):
        return "not yet readable", "a limit is the uses in ONE opportunity, round, encounter or day; a limit over several of them has no word yet"
    if "is not read after limit yet" in low:
        return "wrong shape", "a limit is `[LIMIT <n> <window>]`: a whole number of uses, then opportunity, round, encounter or day, with `per target` last"
    if low.startswith("a limit block is the limit alone"):
        return "wrong shape", "nothing follows the limit inside its block: write `[LIMIT 1 round]`, and take the semicolon and what follows it out"
    if low.startswith("a condition's row takes no limit"):
        return "wrong shape", "take the LIMIT off the line: a Condition's lines act for whoever has it, every time"
    if low.startswith("after an effect limit is written"):
        return "wrong shape", "after an effect and a semicolon write `LIMIT: round` or `LIMIT: encounter`; a Maneuver's own limit, with a number or another window, is the block `[LIMIT 1 round]` on a line of its own"
    if "is not a window limit reads" in low:
        return "mis-typed", (f"the window is {offer.group(1)}" if offer else "the window is opportunity, round, encounter or day")
    if (low.startswith("limit says how often") or low.startswith("limit takes one limit") or low.startswith("in limit the number comes first")
            or low.startswith("limit names one window") or low.startswith("limit names its window") or low.startswith("limit's number is")
            or low.startswith("a limit counted for each creature ends")):
        return "wrong shape", "write `[LIMIT <n> <window>]`, as in `[LIMIT 1 round]` or `[LIMIT 1 encounter per target]`: a number of uses, then opportunity, round, encounter or day"
    if low.startswith("what an activity offers for initiative"):
        return "wrong shape", (f"write {offer.group(1)}: " if offer else "") + "what an Activity offers is a block of its own, with no EFFECT and no colon; `[EFFECT INIT: ...]` is a bonus to Initiative"
    if low.startswith("travel has no colon"):
        speeds = re.findall(r"`\[TRAVEL SPEED [^`]+\]`", message)
        return "mis-typed", "no colon after TRAVEL: write " + (speeds[0] if len(speeds) == 1 else "`[TRAVEL SPEED full]`, `[TRAVEL SPEED double]` or `[TRAVEL SPEED half]`")
    if "is a component, and a component follows a semicolon" in low:
        # The message offers the mended line only when that line reads; else it says what is left.
        if "which still does not read" in low:
            return "mis-typed", "a comma where a semicolon goes, and something more: the message prints the line with its semicolons and says what else is wrong"
        return "mis-typed", (f"a comma where a semicolon goes: write {offer.group(1)}" if offer else "a component (IF, IFT, FOR, LIMIT, UNTIL, VALUE) follows a semicolon, not a comma; a Maneuver's own limit is the block `[LIMIT 1 round]`")
    if low.startswith("a bonus to initiative is an effect"):
        return "wrong shape", "a bonus is `[EFFECT INIT: 1 situation]`; what an Activity offers for Initiative is `[INIT OPTION Endure]`"
    if low.startswith("init has option after it") or low.startswith("travel has speed after it"):
        return "mis-typed", (f"write {offer.group(1)}" if offer else "a word is missing after the keyword")
    if "is not a travel speed" in low or low.startswith("travel speed takes one word") or low.startswith("travel is written"):
        return "wrong shape", "write `[TRAVEL SPEED full]`, `[TRAVEL SPEED double]` or `[TRAVEL SPEED half]`"
    # The BLOCK's shape alone: the bonus tag's own shape message opens "INIT is written `INIT: ...".
    if low.startswith("init is written `[init option") or low.startswith("init option names one constellation"):
        return "wrong shape", "write `[INIT OPTION Endure]`: one Constellation the member may roll for Initiative, or `relevant` for their own pick"
    if (low.startswith("travel speed is written on an exploration activity's own row")
            or low.startswith("init option is written on an exploration activity's own row")):
        return "wrong shape", "this block belongs on an Exploration Activity's own row of an actions workbook, and nowhere else"
    # Durations in rounds (0.39.0). First, since several of these messages share words with the
    # hints below ("on a Condition's row", "does not take").
    if "is a component, not a line of its own" in low or "is a component and takes a colon" in low:
        return "wrong shape", "a component (IF, IFT, FOR, LIMIT, UNTIL, VALUE) follows an effect after a semicolon and takes a colon: `[EFFECT CHECK: -N condition; UNTIL: each round -1]`; a Maneuver's own limit is the block `[LIMIT 1 round]`"
    if "on a condition's row until says how its value drops as rounds pass" in low or "on a condition's row write `each round -1`" in low:
        return "wrong shape", "on a Condition's own row write `UNTIL: each round -1` (or `each 2 rounds -1`): its value drops for each round that passes since it went on"
    if "a custom effect lasts as its duration says" in low:
        return "wrong shape", "a custom effect takes its Duration from the row's own choice; take the UNTIL off the line"
    if "a round is counted from when the effect goes on" in low:
        return "wrong shape", "a duration is counted from when it is applied, never to a round's start or end: write `UNTIL: 1 round` (on a Condition's own row, `UNTIL: each round -1`)"
    if "`each round -1` lowers a condition's own value as rounds pass" in low:
        return "wrong shape", "`each round -1` belongs on a Condition's row of data/conditions.xlsx; here write how long it lasts, `UNTIL: 2 rounds`"
    if "on a condition's row reads `until: each round -1`" in low:
        return "not yet readable", "a Condition's row reads only how its value drops (`UNTIL: each round -1`); how long the Condition lasts has no word on its row yet"
    if "lowers a condition's own value, and this condition takes none" in low:
        return "wrong shape", "only a Condition with a value can drop: put N in the row's Takes cell"
    if "does not take until: a bonus lasts as long as the thing that carries it" in low:
        return "wrong shape", "a bonus has no duration of its own: put the duration on an APPLY line (`APPLY: <Name>; UNTIL: 2 rounds`), or on the Condition's row"
    if ("is not a count of rounds" in low or "a value that drops is written" in low or "does not say how much it drops" in low
            or "the drop is a minus and a whole number" in low or "does not say how many: write `1 round`" in low
            or "a duration in rounds is written" in low):
        return "mis-typed", "on a Condition's own row write `UNTIL: each round -1`; after APPLY or GIVE write `UNTIL: 2 rounds`"
    # RESOLVE on a Condition's row (0.49.0). Every refusal there ends with the one block that reads
    # on that row, or says the row takes none, and the hint is that ending. First, since these
    # messages open with the words the older RESOLVE hints below are keyed on.
    here = re.search(r"On this row the block is (`\[RESOLVE [^`]+\]`)", message)
    if here:
        return "wrong shape", f"on this Condition's row the block is {here.group(1)}: it names the row's own Condition and nothing else"
    if "so this row takes no resolve block" in low:
        return "wrong shape", "take the block off: the system's own code runs nothing for this Condition that its row does not say"
    if low.startswith("resolve has no colon"):
        offer = re.search(r"write (`\[RESOLVE [^`]+\]`)", message)
        return "mis-typed", (f"no colon after RESOLVE: write {offer.group(1)}" if offer
                             else "no colon after RESOLVE: the block is the keyword, a space and the word")
    # SPEED on a Condition's row (0.49.0) is the Speed itself, worked out with no roll in hand.
    if low.startswith("speed on a condition's row takes no if, ift, for or limit"):
        return "wrong shape", "take the IF, IFT, FOR or LIMIT off the line: a creature's Speed is worked out with no roll in hand, so nothing can be asked there"
    # What the system's own code runs (0.40.0). The message names the nearest word of either row
    # and says where it is written, so the hint is the message's own offer.
    if "is not something the system runs by a word" in low:
        offer = re.search(r"did you mean (`\[RESOLVE [^`]+\]`)\?( That is [^.]+\.)?", message)
        if offer:
            return "mis-typed", f"did you mean {offer.group(1)}?{offer.group(2) or ''}"
        return "names nothing", "the system's own code runs nothing by that word; a row the table resolves by hand takes no RESOLVE block"
    if "so `[resolve" in low or low.startswith("resolve is written on a maneuver's own row"):
        # A Condition's word on a Maneuver's or a Talent's row (0.49.0) is most often a slip for a
        # word of that row's own, which the message then offers (`hidden` on Hide's row).
        offer = re.search(r"did you mean (`\[RESOLVE [^`]+\]`)\?", message)
        if offer:
            return "mis-typed", f"did you mean {offer.group(1)}? The word typed is a Condition's, written on that Condition's own row of data/conditions.xlsx"
        return "wrong shape", ("a Maneuver's word goes on that Maneuver's own row, a Reaction's on the row of the Talent that gives it, "
                               "and a Condition's on that Condition's own row of data/conditions.xlsx")
    if low.startswith("resolve takes one word") or low.startswith("resolve names what") or low.startswith("resolve is a block of its own") or low.startswith("resolve is a feature"):
        # The block the message itself shows is the one that reads on this row (the review of
        # 0.49.0: the hint named `[RESOLVE strike]` on a Condition's and on a Talent's row).
        shown = re.search(r"(?:write |brackets: )(`\[RESOLVE [^`]+\]`)", message)
        if shown:
            return "mis-typed", f"write {shown.group(1)}"
        return "wrong shape", "write one block: the keyword, a space and one word, in square brackets, with no EFFECT in front and no colon"
    # A Defense a Condition takes away (0.38.0), read on a row of data/conditions.xlsx alone. Before
    # the immunity hints, whose wording ("is read on a Condition's row for now") this one shares.
    # What a Condition forbids (0.45.0): the movement lines of CANNOT, and MUST. Before the
    # Defense hints below, whose opening words ("cannot names a defense") a movement slip shares.
    # Awareness (0.48.0): `IFT: X`, the creature a Condition is about, read on a row of
    # data/conditions.xlsx whose Takes is X; and one creature's state to another, which has no `mine`.
    # The review of 0.48.0: a hint says "write" only of what reads where the line stands, so the
    # slips of X are told the slip alone, and the other form is offered only where the message does.
    if "is the value of a condition that takes n, and `ift: x`" in low:
        return "wrong shape", "a row takes N or X, never both: on a row that takes X put a whole number in place of N; on a row that takes N take the `IFT: X` off"
    if "could never hold together" in low:
        return "wrong shape", "a creature is in one of Concealed, Hidden and Undetected to another, never two: give each state a line of its own"
    if "beside if: claim" in low and "does not read if: effect(" in low:
        return "wrong shape", "on an attack line take the claim or the awareness condition off: the claim is asked at the die, before the defender is known"
    if low.startswith("effect(observed) is not read"):
        return "not yet readable", "Observed is no Condition: take the condition off, or say which of Concealed, Hidden and Undetected the line waits for"
    if low.startswith("x takes nothing in parentheses"):
        return "mis-typed", "take the parentheses off: X is a bare word, read after IFT: on a row of data/conditions.xlsx whose Takes is X"
    if low.startswith("x is the roll's other party"):
        return "mis-typed", "X is asked about after IFT:, never IF:, and only on a row of data/conditions.xlsx whose Takes is X"
    if low.startswith("ift: x is given twice"):
        return "mis-typed", "keep one `IFT: X` on the line"
    if "reads ift: x on the row of a condition whose takes is x" in low:
        if "write `ift: effect(<name>)`" in low:
            return "wrong shape", "`IFT: X` is read on a row of data/conditions.xlsx whose Takes is X; here ask what the other creature has: `IFT: EFFECT(<name>)`"
        return "wrong shape", "`IFT: X` is read on a row of data/conditions.xlsx whose Takes is X: take it off this line"
    if "so ift: x could never hold" in low:
        return "wrong shape", "this tag's roll has no other creature in it: take the `IFT: X` off, or move the bonus to DEF, ATK or CHECK"
    if "this condition is about nobody: put x in the row's takes cell" in low:
        return "wrong shape", "put X in the row's Takes cell, or take the `IFT: X` off the line"
    if "mine) is not read: " in low:
        return "mis-typed", "take the `, mine` off: one creature's state to another has none"
    # Cover (0.47.0): the COVER line, read on a row of data/conditions.xlsx alone, and the window
    # that ends when the creature moves or attacks. Before the immunity hints, whose wording ("is
    # read on a Condition's row for now") the first shares.
    if low.startswith("`cover:` makes the cover a creature has better"):
        if "a maneuver puts that condition on" in low:
            return "wrong shape", "COVER goes on the Condition's row of data/conditions.xlsx (Taking Cover: `[EFFECT COVER: +1]`); on this row write `[EFFECT APPLY: taking cover; UNTIL: movement or attack]`"
        return "not yet readable", "cover made better is read on a row of data/conditions.xlsx alone for now; mark this cell N/A until a Talent's is built"
    if (low.startswith("cover is written `cover: +<n>`") or low.startswith("cover takes one number") or low.startswith("cover: a comma")
            or "cover takes a number of grades" in low or low.startswith("cover made better by 0 grades") or low.startswith("cover made worse is not read yet")
            or low.startswith("cover makes cover better by 1 to") or low.startswith("cover takes nothing after a semicolon") or low.startswith("cover does not take")):
        # These are a Condition's row's own slips: off that row the line is refused first.
        return "wrong shape", "on a Condition's row the line is `[EFFECT COVER: +1]`: a whole number of grades, 1 to 3, and nothing after it"
    if "write `until: movement" in low or "write `until: attack`" in low:
        offer = re.search(r"write (`UNTIL: [^`]+`)", message)
        return "mis-typed", (f"write {offer.group(1)}" if offer else "write `UNTIL: movement or attack`")
    if "a window that ends when the creature moves or attacks is read after apply alone" in low:
        return "wrong shape", "`UNTIL: movement or attack` is read after APPLY alone, on a Maneuver's own row; here the window is counted in Opportunities or rounds"
    if low.startswith("`must:` names the only maneuvers"):
        return "not yet readable", "the only Maneuvers a creature may use are read on a row of data/conditions.xlsx alone for now; mark this cell N/A until a Talent's is built"
    if "names no maneuver: must names" in low:
        # A Maneuver's name misspelt (`escap`) is a slip (the review of 0.45.0).
        quoted = re.match(r'"([^"]+)" names no Maneuver', message)
        near = close(quoted.group(1).strip(), action_names) if quoted else None
        if near:
            return "mis-typed", f"did you mean \"{near}\"?"
        return "names nothing", "no row of a sheet of actions has that name; MUST names Maneuvers by the name each row prints, as in `[EFFECT MUST: escape]`"
    if (low.startswith("must is written `must: <maneuver>") or low.startswith("must names the maneuvers") or low.startswith("must takes no value")
            or low.startswith("must: a comma") or low.startswith("must does not take") or "is a constellation: must names" in low
            or low.startswith("must takes a comma between maneuvers") or low.startswith("pass is always allowed under a must")
            or low.startswith("must takes nothing after a semicolon")):
        return "wrong shape", "write `[EFFECT MUST: escape]`: the Maneuvers the creature may still use, with commas between and nothing after; Pass is always allowed and is not written"
    if "cannot has no word for \"all but\"" in low:
        return "wrong shape", "list each kind the creature cannot make; every kind but a Crawl is `[EFFECT CANNOT: move, step, rush, leap, squeeze]`"
    if "is not a kind of movement cannot reads: every kind at once is" in low:
        # A near word for movement (`all moves`, `moving`): the word is `movement`, not a kind.
        return "mis-typed", "every kind at once is `[EFFECT CANNOT: movement]`; single kinds are listed, as in `[EFFECT CANNOT: move, step]`"
    if "is not a kind of movement cannot reads" in low:
        # A kind misspelt beside good ones (`move, stp`) is a slip (the review of 0.45.0).
        quoted = re.match(r'"([^"]+)" is not a kind of movement', message)
        near = close(quoted.group(1).strip(), ["move", "step", "crawl", "rush", "leap", "squeeze", "movement"], cutoff=0.6) if quoted else None
        if near:
            return "mis-typed", f"did you mean \"{near}\"?"
    if (low.startswith("a defense and a kind of movement are separate lines") or "is not a kind of movement cannot reads" in low
            or low.startswith("`movement` is every kind already") or low.startswith("cannot takes nothing after a semicolon")):
        return "wrong shape", "one Defense, or kinds of movement, to a line: `[EFFECT CANNOT: evade]`, `[EFFECT CANNOT: move, step]`, `[EFFECT CANNOT: movement]` for all six"
    if low.startswith("`cannot:` says what a creature cannot use"):
        return "not yet readable", "what a creature cannot use is read on a row of data/conditions.xlsx alone for now; mark this cell N/A until a Talent's is built"
    if low.startswith("cannot names a defense") and not low.startswith("cannot names one defense"):
        # A Defense misspelt (`evad`, `gaurd`) is a slip, not a wish for a new word (the review of
        # 0.38.0: it was reported as "no kind yet", a Decision to author a kind).
        quoted = re.search(r': "([^"]+)" is not read yet', message)
        # A kind of movement misspelt is a slip too (0.45.0): `mvoe`, `sqeeze`, `movment`.
        known = ["Evade", "Guard", "Endure", "Awareness", "move", "step", "crawl", "rush", "leap", "squeeze", "movement"]
        near = close(quoted.group(1).strip(), known, cutoff=0.7) if quoted else None
        if near:
            return "mis-typed", f"did you mean \"{near}\"? Write `[EFFECT CANNOT: {near.lower()}]`"
        # Several words, each a near miss (`mvoe, stpe`; the review of 0.45.0): a slip, not a new word.
        parts = [p for p in re.split(r"[\s,/&+]+", quoted.group(1).strip()) if p and p.lower() not in ("or", "and")] if quoted else []
        nears = [close(p, known, cutoff=0.6) for p in parts]
        if len(parts) > 1 and all(nears):
            return "mis-typed", "did you mean \"" + ", ".join(n.lower() for n in nears) + "\"?"
        return "no kind yet", "CANNOT reads a Defense (Evade, Guard, Endure or Awareness) or kinds of movement (move, step, crawl, rush, leap, squeeze, movement); what else a creature cannot do has no word yet"
    if (low.startswith("cannot is written `cannot: <defense>") or low.startswith("cannot names one defense")
            or low.startswith("cannot: a comma") or low.startswith("cannot does not take")
            or low.startswith("cannot takes no value") or low.startswith("cannot takes one defense")):
        return "wrong shape", "write one Defense, as `[EFFECT CANNOT: evade]`, or kinds of movement, as `[EFFECT CANNOT: move, step]`, and nothing after it; a second Defense is a second line"
    # A cost raised by a Condition (0.37.0), read on a row of data/conditions.xlsx alone. Before the
    # immunity hints, whose wording a COST line's messages share.
    if low.startswith("`cost:` raises what a thing costs"):
        return "not yet readable", "a cost raised by a trait is read on a row of data/conditions.xlsx alone for now; mark this cell N/A until a Talent's is built"
    if "after a semicolon the cost is a condition" in low:
        return "mis-typed", "the cost after a semicolon is a condition: write `IF: COST(2)`"
    # The TAG's own messages, each by its opening words: `COST(<n>)` after IF: is an older word with
    # messages of its own ("COST is written `COST(<n>)`", "COST is given twice"), which a test for
    # "cost " alone took for the tag's (the review of 0.37.0).
    cost_tag = (low.startswith("cost is written `cost: <n>") or low.startswith("cost takes one") or low.startswith("cost: a comma")
                or low.startswith("cost names") or low.startswith("cost raises a cost") or low.startswith("cost does not take")
                or low.startswith("a cost made cheaper") or low.startswith("a cost raised by 0")
                or ("is not a trait's name" in low and "effect cost" in low))
    if cost_tag:
        return "wrong shape", "write `[EFFECT COST: 1; IF: TRAIT(Concentrate)]`: a whole number of extra actions, then one trait named by one word"
    # Immunity to a trait (0.35.0), read on a row of data/conditions.xlsx alone.
    if "is read on a condition's row for now" in low:
        return "not yet readable", "immunity to a trait is read on a row of data/conditions.xlsx alone for now; mark this cell N/A until a Talent's is built"
    if "names one trait to a line" in low:
        return "wrong shape", "one trait to a line: write `[EFFECT IMMUNE: TRAIT(Visual)]` and a second line for a second trait"
    if "is not a trait's name" in low or "trait(...) names a trait" in low:
        return "mis-typed", "a trait is named by one word, as in `[EFFECT IMMUNE: TRAIT(Visual)]` (Reach, not Reach 5)"
    if "takes nothing after it on a condition's row" in low:
        return "wrong shape", "write the line alone, as `[EFFECT IMMUNE: TRAIT(Visual)]`: it acts for whoever has the Condition"
    if "is written" in low or "takes" in low or "needs" in low or "does nothing" in low or "drop the" in low or "write " in low:
        return "wrong shape", "the grammar's message gives the shape"
    return "wrong shape", "the grammar's message says what is wrong"


# ------------------------------------------------------------------------------------------------
#  Painting
# ------------------------------------------------------------------------------------------------

def is_marked(cell):
    fill = cell.fill
    try:
        rgb = fill.fgColor.rgb if fill is not None and fill.fill_type == "solid" else None
    except AttributeError:
        rgb = None
    return isinstance(rgb, str) and rgb.upper() == MARK_RGB


def has_other_fill(cell):
    fill = cell.fill
    if fill is None or fill.fill_type in (None, "none"):
        return False
    return not is_marked(cell)


PREVIOUS_FILL = re.compile(r"^Previous fill: ([0-9A-Fa-f]{8})$", re.M)


def previous_fill_of(cell):
    """The fill the tool painted over, as its comment recorded it; None when there was none."""
    if cell.comment is None or cell.comment.author != AUTHOR:
        return None
    m = PREVIOUS_FILL.search(cell.comment.text or "")
    return m.group(1).upper() if m else None


def comment_text(cell, data, vocab, today, previous):
    lines = [f"Automation check ({today}): this cell does not read; the pipeline skips it (red on the Item sheet, a release build fails)."]
    for line, text, message in cell.failures:
        where = f"line {line}" if line else "marker"
        category, hint = why(message, text, data, vocab, cell.item_name)
        lines.append(f"{where} \"{text}\": {message}")
        lines.append(f"  Why: {category}. {hint}")
    if previous:
        # Mike marks his own unsure cells yellow; the mark covers it and the clear puts it back.
        lines.append(f"Previous fill: {previous}")
    return "\n".join(lines)


def paint(data, vocab, dry_run):
    today = _dt.date.today().isoformat()
    changed = {}   # fname -> [events]
    for c in data["cells"]:
        xl = c.ws.cell(c.row, c.col)
        events = changed.setdefault(c.wb_name, [])
        if c.failures:
            previous = previous_fill_of(xl)
            if previous is None and has_other_fill(xl):
                rgb = xl.fill.fgColor.rgb
                previous = rgb.upper() if isinstance(rgb, str) else None
                events.append(f"NOTE {c.ws.title}!{c.address} had a fill of its own ({previous or 'theme colour'}); the mark covers it and a clear restores it")
            text = comment_text(c, data, vocab, today, previous)
            already = is_marked(xl) and xl.comment is not None and xl.comment.author == AUTHOR \
                and re.sub(r"^Automation check \(\d{4}-\d{2}-\d{2}\)", "", xl.comment.text or "") == re.sub(r"^Automation check \(\d{4}-\d{2}-\d{2}\)", "", text)
            if already:
                continue
            if not dry_run:
                xl.fill = MARK_FILL
                comment = Comment(text, AUTHOR)
                comment.width, comment.height = 520, 160 + 60 * len(c.failures)
                xl.comment = comment
            events.append(f"RED  {c.ws.title}!{c.address} ({c.item_name})")
        elif is_marked(xl):
            previous = previous_fill_of(xl)
            if not dry_run:
                xl.fill = PatternFill(fill_type="solid", fgColor=previous, bgColor=previous) if previous else CLEAR_FILL
                if xl.comment is not None and xl.comment.author == AUTHOR:
                    xl.comment = None
            events.append(f"CLEAR {c.ws.title}!{c.address} ({c.item_name}) reads again" + (f"; its {previous} fill restored" if previous else ""))
    return changed


# ------------------------------------------------------------------------------------------------
#  The report
# ------------------------------------------------------------------------------------------------

def chassis_notes(data):
    """What assets/parse_rules.mjs will say of an Ancestry's chassis (0.40.0): the Root's blocks are
    the only source of its Vigor, so a Root that states none stops the build."""
    out = []
    roots = {}
    for c in data["cells"]:   # the Root's Automation cell of each tree, where it has one
        if c.kind == "automation" and c.root and c.constellation not in roots:
            roots[c.constellation] = c
    for name, tree in data["trees"].items():
        if tree["category"] != "Ancestry" or not tree["root"]:
            continue
        root = roots.get(name)
        if root is not None and root.failures:
            continue   # the cell is red already, with its own message
        rules = root.rules if root is not None else []
        if not any(r.get("kind") == "vigor" and r.get("scope") == "level" for r in rules):
            out.append(f"{tree['workbook']} / {name}: the Root ({tree['root']}) carries no `[VIGOR n]` block, so the Ancestry has no "
                       f"Vigor per level and the build stops on it; write it in the Root's Automation cell, as `[VIGOR 8]`")
    return out
def write_report(path, data, vocab, changed, dry_run):
    today = _dt.date.today().isoformat()
    red = [c for c in data["cells"] if c.failures]
    by_book = {}
    for c in red:
        by_book.setdefault(c.wb_name, []).append(c)
    lines = [f"# Automation cells: the grammar's verdict ({today})", ""]
    lines.append(f"`python assets/highlight_automation.py`{' --dry-run' if dry_run else ''}. "
                 f"{len([c for c in data['cells'] if c.kind == 'automation'])} Automation cells and "
                 f"{len([c for c in data['cells'] if c.kind == 'effect'])} Effect cells with `@Maneuver[...]` markers were read across "
                 f"{len(data['books'])} workbooks; **{len(red)} cells do not read** and are painted red "
                 f"({MARK_RGB[2:]}) with a comment giving the grammar's message and the reason. A cell that reads again on a later "
                 f"run is cleared. The kinds the grammar has: {', '.join(vocab.get('kinds', []))}.")
    lines.append("")
    # "N/A" (0.26.1): the author's mark that a row needs no automation. Never red; counted here.
    marked = [c for c in data["cells"] if c.kind == "automation" and c.not_applicable]
    automation = [c for c in data["cells"] if c.kind == "automation"]
    lines.append(f"**{len(marked)} of the {len(automation)} Automation cells {'is' if len(marked) == 1 else 'are'} marked N/A** (no automation needed: `N/A`, `None` "
                 f"or a dash, alone in the cell). They read as no rules and are never painted; "
                 f"{len([c for c in automation if c.rules and not c.failures])} cells carry rules that read.")
    lines.append("")
    counts = {}
    for c in red:
        for _, text, message in c.failures:
            category = why(message, text, data, vocab, c.item_name)[0]
            counts[category] = counts.get(category, 0) + 1
    if counts:
        lines.append("| why | lines |")
        lines.append("|---|---|")
        for k, v in sorted(counts.items(), key=lambda kv: -kv[1]):
            lines.append(f"| {k} | {v} |")
        lines.append("")
    for fname, cs in by_book.items():
        lines.append(f"## {fname}" + (" (open in Excel: not written)" if fname in data["locked"] else ""))
        lines.append("")
        lines.append("| sheet!cell | Talent / row | line | the grammar says | why |")
        lines.append("|---|---|---|---|---|")
        for c in cs:
            for line, text, message in c.failures:
                category, hint = why(message, text, data, vocab, c.item_name)
                esc = lambda s: str(s).replace("|", "\\|").replace("\n", " ")
                lines.append(f"| `{c.ws.title}!{c.address}` | {esc(c.item_name)} | `{esc(text)}` | {esc(message)} | **{category}**: {esc(hint)} |")
        lines.append("")
    wanted = {}
    for c in red:
        for _, text, message in c.failures:
            category, hint = why(message, text, data, vocab, c.item_name)
            if category == "no kind yet":
                wanted.setdefault(text, []).append(f"{c.constellation} / {c.item_name}")
    lines.append("## What the cells ask for that the grammar does not have")
    lines.append("")
    if wanted:
        lines.append("Each is a kind, a condition or a vocabulary row to add, one at a time (ruling 119), by the recipe in "
                     "`foundry/starwrought/module/rules/README.md`; the line is quoted as written.")
        lines.append("")
        for text, who in wanted.items():
            lines.append(f"- `{text}` ({'; '.join(who)})")
    else:
        lines.append("Nothing: every failing line is a slip or a name, not a missing kind.")
    lines.append("")
    lines.append("## Data-shape notes (what stops the pipeline reading a cell at all)")
    lines.append("")
    notes = list(data["notes"])
    for fname, sheets in data["unread"].items():
        notes.append(f"**{fname}**: tabs the converter reads nothing from (no Talent column, and no Action, Activity or Endeavor "
                     f"column), so no cell on them is checked and no cell can name them: " + ", ".join(f"`{s}`" for s in sheets))
    notes.extend(f"**chassis**: {n}" for n in chassis_notes(data))
    if notes:
        lines.extend(f"- {n}" for n in notes)
    else:
        lines.append("None.")
    lines.append("")
    if changed:
        lines.append("## This run")
        lines.append("")
        for fname, events in changed.items():
            if events:
                lines.append(f"- **{fname}**: " + "; ".join(events))
        lines.append("")
    with open(path, "w", encoding="utf-8") as f:
        f.write("\n".join(lines))


# ------------------------------------------------------------------------------------------------

def main():
    for s in (sys.stdout, sys.stderr):
        if hasattr(s, "reconfigure"):
            s.reconfigure(encoding="utf-8", errors="replace")
    args = sys.argv[1:]
    dry_run = "--dry-run" in args
    report = REPORT_DEFAULT
    if "--report" in args:
        report = os.path.abspath(args[args.index("--report") + 1])
    data = read_workbooks()
    vocab = parse_cells(data)
    changed = paint(data, vocab, dry_run)
    written = []
    if not dry_run:
        for fname, events in changed.items():
            if not events:
                continue
            if fname in data["locked"]:
                print(f"  {fname}: open in Excel, not written ({len(events)} changes pending)")
                continue
            data["books"][fname].save(os.path.join(DATA, fname))
            written.append(fname)
    write_report(report, data, vocab, changed, dry_run)
    red = [c for c in data["cells"] if c.failures]
    for fname, events in changed.items():
        for e in events:
            print(f"  {fname}: {e}")
    marked = len([c for c in data["cells"] if c.kind == "automation" and c.not_applicable])
    print(f"automation cells: {len(red)} of {len(data['cells'])} do not read"
          + (f"; {marked} marked N/A" if marked else "")
          + (f"; {len(written)} workbook{'s' if len(written) != 1 else ''} written" if written else "; nothing written")
          + f"; report at {os.path.relpath(report, ROOT)}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
