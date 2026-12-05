# STARWROUGHT data pipeline: data/*.xlsx -> assets/trees.json
# Header-driven: column ORDER doesn't matter; column NAMES do (first word wins).
#
# NO WORKBOOK NEEDS A `_Tree Index`, AND NONE IS READ (0.40.0; Mike, 2026-12-02: "Maintaining
# _Tree Index is an unnecessary recordkeeping task"; rulings 403 and 410 to 414). A tab is what its
# header row says it is (sheet_kind, below):
#   a Talent column              a Constellation's sheet: the tab's name is the Constellation's and
#                                the order of the tabs is the order of the Constellations
#   an Action, Activity or       a sheet of actions, one per row
#     Endeavor name column
#   "<Constellation> Lore"       that Constellation's player-facing text (label | text rows)
#   Backgrounds, Languages, Weapons, Armor, Shields, Ammunition, Conditions
#                                the tables they have always been, known by the tab's name
#   About, _Tree Index           ignored (an index tab left in a workbook is never opened)
# What the index used to say is said where it belongs:
#   Category       the workbook's name (talents_skills.xlsx holds Skills; CATEGORY_BY_WORKBOOK)
#   Key Attribute  the Root row's Attribute (or Feeds) cell
#   Parent         a Parent column, filled on the Root row of a group (Dueling: Melee)
#   the chassis    the Root's feature blocks in Automation ([VIGOR 8], [SIZE Medium], [SPEED 6],
#                  [SENSES ...], [TRAIT Human], [LANGUAGE ...], [VIGOR opening 12], [<Skill> trained]),
#                  which assets/parse_rules.mjs reads onto the roster's records. Nothing here does.
#   the blurbs     gone (the index's Meta note and Flare Triggers columns; Mike: "Drop them")
#
# Recognized tree-sheet columns: Talent | Tier | Root | Requires | Prerequisites | Description | Effect |
#                                Attribute (or Feeds) | Parent | Enabled? | Automation | Traits |
#                                Choice | Free Talent (retired 0.16.0; [CHOICE ...] and [TALENT ...] in Automation; read one release, warned) |
#                                Aura (optional since 0.13.0; "aura:" in Automation is the authoring) |
#                                Grants (retired 0.13.0; "grant:" in Automation; read one release, warned)
#   An Ancestry's sheet generates a record of the "ancestries" block of roster.json and a Culture's
#   a record of its "cultures" block (0.15.0), so the sheets own the chassis; the facts on those
#   records (Vigor, Size, Speed, Senses, Traits, Languages) are the Root's blocks, written by
#   assets/parse_rules.mjs, and the blurb is the Lore sheet's Summary row.
#   The Automation cell itself is copied through as TEXT on every talent, action and Background:
#   Python holds no parser of the grammar (ruling 120); assets/parse_rules.mjs parses it once.
#   A "<Tree> Lore" sheet (label | text rows) is the tree's player-facing text: lore on the tree
#   and on its ancestry or culture record (0.13.0). An unknown header is warned about by name.
# A talent sheet with no Requires column (or an empty one) reads Prerequisites as the requirement:
#   the pieces naming a Talent of the same sheet become `requires`, the rest stays prose (0.13.0).
# Rich text in Description/Effect cells (b/i/u/strike/color) becomes HTML and mirrors everywhere.
# Enabled? (Mike, 2026-10-01, ruling 60): "Yes" ships the row to Foundry; see enabled_flag below.
# The converter keeps every row and only flags it; build_foundry.mjs does the filtering.
#
# An ACTIONS sheet (the format Mike's, 2026-09-26) is any tab whose header row has an Action,
# Activity or Endeavor name column ("Action Name" reads; "Action Type" is the Type). It holds one
# action per row and writes assets/actions.json; see parse_action_sheets below for the columns.
# Any number of workbooks may hold such sheets (data/actions_basic.xlsx, actions_origin.xlsx and
# actions_skill.xlsx since 2026-11-20); the same action in two of them is an error. An action
# ships only from a row of a workbook now in data/ (ruling 414): the run names the actions the
# last actions.json held that no sheet carries any more, and writes none of them.
#
# An EQUIPMENT workbook (data/equipment.xlsx, Mike, 2026-10-01, ruling 64) is recognised by its
# Weapons, Armor, Shields and Ammunition sheets, one piece per row. It writes assets/equipment.json
# and regenerates the roster's weaponsMelee, weaponsRanged, armorPieces and shields blocks from
# every row, the way the ancestries block is regenerated; see parse_equipment_workbook below for
# the columns.
import json, os, re, sys, glob
from openpyxl import load_workbook

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
DATA = os.path.join(ROOT, "data")
OUT = os.path.join(HERE, "trees.json")
BGOUT = os.path.join(HERE, "backgrounds.json")
ROSTER = os.path.join(HERE, "roster.json")
AOUT = os.path.join(HERE, "actions.json")
EOUT = os.path.join(HERE, "equipment.json")

def parse_bg_sheet(bws, bgs, warnings, fname):
    # Automation (0.16.0): the same column as on a tree sheet, copied through as text and parsed
    # by assets/parse_rules.mjs (Python holds no parser, ruling 120); a Background's Training is
    # its `[<Skill> trained]` lines, which build_foundry.mjs reads from the rules. The retired
    # Skills, Rarity and Lore columns still read where a sheet has them.
    bm = header_map(bws, {"name": "background", "rarity": "rarity", "desc": "desc", "effect": "effect", "skills": "skills", "lore": "lore",
                          "enabled": "enabled", "automation": "automation"},
                    unknown=warnings, where=f"{fname} / Backgrounds")
    if "name" not in bm or "effect" not in bm:
        warnings.append(f"{fname}: Backgrounds sheet needs Background and Effect columns"); return
    for r in bws.iter_rows(min_row=2):
        gv = lambda k: (r[bm[k]] if k in bm and len(r) > bm[k] else None)
        bname = plain(gv("name"))
        if not bname: continue
        eff = cell_html(gv("effect"))
        skills = [x.strip() for x in re.split(r",|•", plain(gv("skills"))) if x.strip()]
        entry = {"name": bname, "rarity": plain(gv("rarity")) or "Common",
                 "enabled": enabled_flag(gv("enabled"), "enabled" in bm),
                 "desc": cell_html(gv("desc")), "effect": eff}
        if skills: entry["skills"] = skills
        lore = plain(gv("lore"))
        if lore: entry["lore"] = lore
        auto = blank_none(plain(gv("automation")))
        if auto: entry["automation"] = auto
        if not skills:  # legacy fallback: parse grants from effect text
            entry["grants"] = parse_grants(re.sub(r"<[^>]+>", "", eff))
        bgs.append(entry)

def parse_lang_sheet(lws, langs, warnings, fname):
    lm = header_map(lws, {"name": "language", "rarity": "rarity", "desc": "desc"})
    if "name" not in lm:
        warnings.append(f"{fname}: Languages sheet needs a Language column"); return
    for r in lws.iter_rows(min_row=2):
        gv = lambda k: (r[lm[k]] if k in lm and len(r) > lm[k] else None)
        lname = plain(gv("name"))
        if not lname: continue
        langs.append({"name": lname, "rarity": plain(gv("rarity")) or "Common", "desc": cell_html(gv("desc"))})

def parse_grants(plain_effect):
    """'trained in either A or B, and you gain 1 Talent Point...' -> [{options:[A,B], extra:1}, ...]"""
    groups = []
    for sent in re.split(r"[.;]", plain_effect):
        pending = None
        for cl in re.split(r",? and you ", sent):
            m = re.search(r"[Tt]rained in (?:either )?(.+)", cl)
            if m:
                clean = []
                for o in re.split(r", or |, | or ", m.group(1)):
                    o = re.sub(r"^(the|a|an) ", "", o.strip()).strip()
                    if not o: continue
                    lm = re.match(r"(.+?) Lore$", o)
                    clean.append(f"Lore ({lm.group(1)})" if lm else o)
                if clean:
                    pending = {"options": clean, "extra": 0}
                    groups.append(pending)
            else:
                em = re.search(r"gain (\d+) [Tt]alent [Pp]oint", cl)
                if em and pending: pending["extra"] += int(em.group(1))
    return groups

# A Constellation's Category is its workbook's (CATEGORY_BY_WORKBOOK, below; 0.40.0). "Magic" (PHB
# v4.21) is both the five disciplines (Elementalism, Forceweaving, Vitalism, Mindweaving,
# Spiritcraft) and their specialties, which name their discipline in the Parent column as the Combat
# Styles name Melee or Ranged.
IDENTITY = ("Ancestry", "Culture", "Bloodline", "Heritage", "Background")  # roots granted by the chargen choice itself
FALLBACK_NEEDED = ("Skill", "Defense", "Weapon", "Combat Style", "Armor", "Magic")  # tree-level feed required (untrained fallback)
ATTRS = ("Might", "Agility", "Wits", "Presence")

def esc(s):
    return s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")

def run_to_html(text, font):
    h = esc(text)
    if font is not None:
        color = getattr(font, "color", None)
        if color is not None and getattr(color, "rgb", None) and isinstance(color.rgb, str) and len(color.rgb) == 8 and color.rgb != "FF000000":
            h = f'<span style="color:#{color.rgb[2:]}">{h}</span>'
        if getattr(font, "strike", None): h = f"<s>{h}</s>"
        if getattr(font, "u", None): h = f"<u>{h}</u>"
        if getattr(font, "i", None): h = f"<i>{h}</i>"
        if getattr(font, "b", None): h = f"<b>{h}</b>"
    return h

def cell_html(cell):
    if cell is None: return ""
    v = cell.value
    if v is None: return ""
    try:
        from openpyxl.cell.rich_text import CellRichText, TextBlock
        if isinstance(v, CellRichText):
            parts = []
            for block in v:
                parts.append(run_to_html(str(block.text), block.font) if isinstance(block, TextBlock) else esc(str(block)))
            return "".join(parts).strip().replace("\n", "<br>")
    except ImportError:
        pass
    h = esc(str(v).strip())
    f = cell.font
    if f is not None:
        if f.strike: h = f"<s>{h}</s>"
        if f.u: h = f"<u>{h}</u>"
        if f.i: h = f"<i>{h}</i>"
        if f.b: h = f"<b>{h}</b>"
    return h.replace("\n", "<br>")

def plain(cell):
    if cell is None: return ""
    v = cell.value
    if v is None: return ""
    return re.sub(r"<[^>]+>", "", str(v)).strip()

def header_map(ws, wanted, unknown=None, where=""):
    """wanted: {key: first-word-of-header (lowercase), or a tuple of such words} -> {key: col_index0}
    using row 1. With `unknown` (a list) every non-empty header that matches no word is appended
    to it as "<where>: unknown column '<header>' (ignored)", so a renamed column is said rather
    than silently dropped (0.13.0: 'Feeds' to 'Primary Attribute' went unnoticed for a build)."""
    m = {}
    for j in range(1, ws.max_column + 1):
        full = plain(ws.cell(1, j))
        h = full.lower()
        hit = False
        for key, words in wanted.items():
            if any(h.startswith(w) for w in ((words,) if isinstance(words, str) else words)):
                hit = True
                if key not in m: m[key] = j - 1
        if full and not hit and unknown is not None:
            unknown.append(f"{where}: unknown column '{full}' (ignored)")
    return m

def header_containing(ws, word, exclude=()):
    """The 0-based index of the first row-1 header whose text CONTAINS `word` (lower-cased) and
    none of `exclude`, or None. How an actions index headed 'Action Type' or 'Category/Type'
    (Mike, 2026-11-08) is read for its Type and Category columns, which no first-word rule finds."""
    for j in range(1, ws.max_column + 1):
        h = plain(ws.cell(1, j)).lower()
        if word in h and not any(x in h for x in exclude): return j - 1
    return None

# The Lore template's placeholder (0.20.0): skills.xlsx's sheet is "Lore (LORE_NAME)" and its
# Talent names carry the suffix ("Deep Knowledge (LORE_NAME)"), as does the Lore Actions row's
# Constellation cell. The template Constellation is "Lore" and the Talent is "Deep Knowledge"; a
# named Lore gets its field from SwActor#nameLore, never from the data. Stripped wherever it rides.
LORE_PLACEHOLDER = re.compile(r"\s*\(\s*LORE[ _]?NAME\s*\)", re.I)
LORE_TEMPLATE_SHEET = re.compile(r"^Lore\s*\(.*\)\s*$", re.I)
strip_lore = lambda s: LORE_PLACEHOLDER.sub("", s or "")

def header_word(ws, key_col, *words):
    """Which of `words` the header of column key_col (0-based) starts with, lower-cased; None if
    none. How a sheet headed 'Attribute' (strict) is told from one still headed 'Feeds'."""
    h = plain(ws.cell(1, key_col + 1)).lower()
    return next((w for w in words if h.startswith(w)), None)

# ---- What a tab is (0.40.0; rulings 403, 410 and 411) -------------------------------------------
# Mike, 2026-12-02: "remove the _Tree Index requirement ... Maintaining _Tree Index is an
# unnecessary recordkeeping task." Through 0.39.0 a workbook's index said which of its sheets were
# trees, in what order, of what Category, and typed the actions; a workbook with none was skipped
# whole (his three new actions workbooks were, and so their cells were never checked). Now the tab
# says what it is, by its own header row, and this one function is the rule every reader shares:
# the converter, the red-cell tool (highlight_automation.py) and, through that, the build report.
#
#   "ignored"      About, and a _Tree Index left in the workbook (never opened)
#   "tree"         a header that begins Talent: a Constellation's sheet (one that also has an
#                  action's name column and no Tier column is a sheet of actions that names the
#                  granting Talent)
#   "backgrounds", "languages", "equipment", "conditions"   known by the tab's name, as ever
#   "actions"      a name column headed Action, Activity or Endeavor (and not "Action Type")
#   "lore"         "<Constellation> Lore": label | text rows, no header row. Its NAME decides
#                  before its first row does: a Lore sheet has no header, so its first row is a
#                  label and its text, and a label that reads "Talents" or "Activity" must not
#                  make it a sheet that then stops the build for want of columns. Only a first
#                  row that is wholly a header (Talent, Tier and Effect; or a name column and
#                  Effect) makes a tab of that name a Constellation's sheet or a sheet of actions
#   "unknown"      anything else: said by name, never read (and an ERROR when it looks like a
#                  sheet whose header row was moved or renamed: damaged_header, below)
IGNORED_SHEETS = ("_Tree Index", "About")
ACTION_NAME_WORDS = ("action", "activity", "endeavor")

def action_name_col(ws):
    """The 0-based index of an actions sheet's name column, or None: the first row-1 header that
    begins Action, Activity or Endeavor and does not contain "type". Mike's sheets head the name
    "Action Name" and the type "Action Type"; through 0.39.0 the first-word rule took both for
    the name, so the Type column was never read (0.40.0)."""
    for j in range(1, ws.max_column + 1):
        h = plain(ws.cell(1, j)).lower()
        if any(h.startswith(w) for w in ACTION_NAME_WORDS) and "type" not in h: return j - 1
    return None

def sheet_kind(ws):
    """What a tab is, by its name where the name has always decided and else by its header row."""
    title = ws.title
    if title in IGNORED_SHEETS: return "ignored"
    heads = [plain(ws.cell(1, j)).lower() for j in range(1, ws.max_column + 1)]
    has = lambda word: any(h.startswith(word) for h in heads)
    if LORE_SHEET.match(title):
        if has("talent") and has("tier") and has("effect"): return "tree"
        if action_name_col(ws) is not None and has("effect"): return "actions"
        return "lore"
    if has("talent") and (has("tier") or action_name_col(ws) is None):
        return "tree"
    if title == "Backgrounds": return "backgrounds"
    if title == "Languages": return "languages"
    if title in EQUIPMENT_SHEETS or title == AMMUNITION_SHEET: return "equipment"
    if title == CONDITIONS_SHEET: return "conditions"
    if action_name_col(ws) is not None: return "actions"
    if LORE_SHEET.match(title): return "lore"
    return "unknown"

def damaged_header(ws):
    """Why a tab the converter reads nothing from looks like a sheet it SHOULD have read, or None
    (0.40.0, the review of the pipeline). While an index named the trees, a Constellation whose
    sheet lost its header row stopped the build. With no index the tab is simply "unknown", and
    the Constellation would leave trees.json behind one warning. So the two shapes that slip
    makes are errors again: a title typed above the headers (the header row is no longer the
    first), and a Talent header renamed on a sheet that still has its Tier column."""
    short = lambda c: 0 < len(c) <= 24
    heads = [plain(ws.cell(1, j)).lower() for j in range(1, ws.max_column + 1)]
    if any(h.startswith("tier") for h in heads) and not any(h.startswith("talent") for h in heads):
        return ("its first row has a Tier column and no Talent column; a Constellation's sheet is known by its Talent "
                "column, so head that column Talent")
    for i in range(2, min(ws.max_row, 6) + 1):
        row = [c for c in (plain(ws.cell(i, j)).lower() for j in range(1, ws.max_column + 1)) if short(c)]
        starts = lambda word: any(c.startswith(word) for c in row)
        if starts("talent") and starts("tier"):
            return f"row {i} reads like the header of a Constellation's sheet; the header row must be the first row"
        if starts("effect") and any(c.startswith(w) and "type" not in c for c in row for w in ACTION_NAME_WORDS):
            return f"row {i} reads like the header of a sheet of actions; the header row must be the first row"
    return None

def tree_name_of(title):
    """The Constellation a tree tab holds: the tab's own name. The Lore template's tab is
    "Lore (LORE_NAME)" and its Constellation is "Lore" (0.20.0, ruling 208)."""
    return "Lore" if LORE_TEMPLATE_SHEET.match(title) else title.strip()

# The Category a Constellation takes from the workbook it sits in (ruling 411; this one fact
# reverses ruling 303's "the names decide nothing"). Moved here from assets/index_sheets.py, which
# went with the index. A workbook reads the same with or without its prefix (the rename of
# 2026-11-15: talents_<what>.xlsx; weapons.xlsx became talents_martial.xlsx).
CATEGORY_BY_WORKBOOK = {
    "ancestries": "Ancestry", "cultures": "Culture", "callings": "Calling", "skills": "Skill",
    "defenses": "Defense", "weapons": "Weapon", "martial": "Weapon", "combat_styles": "Combat Style",
    "magic": "Magic",
}
WORKBOOK_PREFIXES = ("talents_", "actions_")

def workbook_key(fname):
    """'talents_ancestries.xlsx' and 'ancestries.xlsx' -> 'ancestries'."""
    stem = os.path.splitext(os.path.basename(fname))[0].lower()
    for prefix in WORKBOOK_PREFIXES:
        if stem.startswith(prefix): return stem[len(prefix):]
    return stem

def workbook_category(fname):
    """The Category of the Constellations a workbook holds, or None when its name says none."""
    return CATEGORY_BY_WORKBOOK.get(workbook_key(fname))

def named_for_content(fname):
    """True for a workbook whose NAME says it holds Constellations or actions: talents_<what>,
    actions_<what>, or a bare Category name (skills.xlsx). Such a workbook is never the equipment
    workbook or the Conditions workbook, whatever its tabs are called: through 0.39.0 its index
    kept it apart, and with no index a Constellation tab named Weapons, Armor, Shields or
    Conditions would otherwise be read a second time as a table of equipment or of Conditions."""
    stem = os.path.splitext(os.path.basename(fname or ""))[0].lower()
    return stem.startswith(WORKBOOK_PREFIXES) or workbook_category(fname or "") is not None

COPY_SUFFIX = re.compile(r"^(.*?)(?:\s*-\s*copy.*|\s+copy.*|\s*\(\d+\)|[ _-]+(?:backup|bak|old|orig|original|v\d+)\b.*)$", re.I)

def copy_of(fname):
    """'talents_skills - Copy.xlsx' -> 'talents_skills.xlsx' when the name, less a copy's suffix,
    says a Category; else None. For the message of a workbook whose name says no Category."""
    stem, ext = os.path.splitext(os.path.basename(fname))
    m = COPY_SUFFIX.match(stem)
    if not m or not m.group(1).strip(): return None
    base = m.group(1).strip() + ext
    return base if workbook_category(base) is not None else None

# ---- The Enabled? column (Mike, 2026-10-01; ruling 60) ---------------------------------------
# Recognised by its first word like every other header. A cell reading "Yes" (any case, trimmed)
# enables the row; anything else (blank, "No", "TBD") disables it. A sheet WITHOUT the column is
# wholly enabled: its absence means the sheet has not been curated yet, not that it is all off
# (Lore and Languages today). The converter DROPS NOTHING: every talent, background and action
# is written with `enabled`, and a tree carries its Root's flag, because a constellation exists in
# play when its Root does. Foundry is the play surface and ships only the enabled rows (ruling 61);
# the web app, the compendium docx and the plates are the authoring views of the whole book.
def enabled_flag(cell, has_column):
    return plain(cell).lower() == "yes" if has_column else True

# ---- The Aura column (system 0.5.1) -----------------------------------------------------------
# "Within N feet" of the carrier, drawn on the map by the Foundry system as a ring the carrier can
# show or hide. Recognised by its first word like every other header, on the talent sheets and the
# action sheets alike. Accepted values, case blind and whitespace tolerant:
#   "15 ft" or "15 feet"      fifteen feet around the carrier, concerning everyone
#   "15 ft allies"            concerning allies only; "15 ft enemies" likewise
#   "15 ft allies visible"    Visible by default: Pinned for every combatant once an encounter
#                             starts (Mike's rule); without the word it shows only as a preview
#   "none"                    no aura, said out loud (still read: it was how a row told the
#                             converter that its "within N feet" is centred somewhere else)
#   blank                     no aura
# Anything else is an error. The row carries {"range": 15, "affects": "allies", "visible": true}
# only when the cell is set. "Within reach" and "adjacent" get no cell: the reach bands draw those.
# The converter warns when the cell is SET and a tag-stripped Effect says "within N feet" with a
# different N: two things Mike wrote that disagree.
# IT NO LONGER LOOKS FOR A RING NOBODY WROTE (Mike, 2026-12-02: "No need for you to look for
# places where an effect CAN be automated... it just clutters up the build report"). Through
# 0.40.0 a blank cell beside an Effect that said "within N feet" was a warning on every build (17
# rows of his report that day). The rule for the whole pipeline: a build says what is wrong with
# what is written, never what could be written.
AURA_VALUE = re.compile(r"^(\d+)\s*(?:ft\.?|feet|foot)(?:\s+(all|allies|enemies))?(?:\s+(visible))?$", re.I)
AURA_IN_EFFECT = re.compile(r"\bwithin\s+(\d+)\s*(?:feet|ft)\b", re.I)

def parse_aura(text):
    """None for a blank cell, "none" for an explicit none, False for a value that does not parse,
    else the aura dict. "all" is accepted as the spelled-out form of the default audience."""
    s = re.sub(r"\s+", " ", text or "").strip().lower()
    if not s: return None
    if s == "none": return "none"
    m = AURA_VALUE.match(s)
    if not m: return False
    return {"range": int(m.group(1)), "affects": m.group(2) or "all", "visible": bool(m.group(3))}

# Since 0.13.0 the Aura column is OPTIONAL: an aura block in the Automation cell is the authoring
# ("[AURA 15 allies]" since 0.16.0, AUTOMATION_GRAMMAR.md), parsed by parse_rules.mjs like every
# rule, and the column survives for the sheets that still carry it. A row with both is an ERROR, so
# a ring is never said twice. The converter does not parse the line (Python holds no second
# grammar); it only looks for the kind word at the start of a line, which is all the drift check
# needs. The same goes for "grant:" and the retired Grants column, below.
def automation_has(auto, kind):
    """True when a line of the Automation cell starts with `<kind>:` or is the bare word, or (0.16.0)
    a feature line carries a `[<KIND> ...]` block ("[AURA 15 allies visible]"). A keyword scan, not
    a parse: the drift check needs to know the ring is authored, not what it says."""
    return any(re.match(rf"^\s*{kind}\s*(:|$)", ln, re.I) or re.search(rf"\[\s*{kind}\b", ln, re.I)
               for ln in (auto or "").splitlines())

def aura_for(cell, has_column, effect, where, warnings, errors, in_automation=False):
    """A row's Aura cell, read against its Effect. Returns the aura to store or None, appending the
    error for a value that does not parse and the warning for a cell whose range disagrees with
    the Effect's. A blank cell says nothing, whatever the Effect says. `in_automation` says the
    Automation cell carries an [AURA ...] block, which then owns the ring."""
    aura = parse_aura(plain(cell)) if has_column else None
    said = AURA_IN_EFFECT.search(re.sub(r"<[^>]+>", " ", effect or ""))
    if aura is False:
        errors.append(f"{where}: Aura '{plain(cell)}' not understood ('15 ft', '15 feet', '15 ft allies', "
                      f"'15 ft enemies', or 'none'; every ring is preview-only until shown, 0.17.0)")
        return None
    if in_automation:
        if aura is not None:
            errors.append(f"{where}: the Aura cell and an [AURA ...] block in Automation both set the ring; "
                          f"keep the Automation block and clear the cell (AUTOMATION_GRAMMAR.md)")
        return None
    if aura == "none": return None
    if said and aura and int(said.group(1)) != aura["range"]:
        warnings.append(f"{where}: Effect says 'within {said.group(1)} feet' but the Aura cell says {aura['range']} ft")
    return aura or None

# ---- The Lore sheets (0.13.0) -----------------------------------------------------------------
# "<Tree> Lore" beside a tree's own sheet holds the player-facing text of an Ancestry (or any tree)
# as label | text rows, no header row ("Summary", "About", "You Might...", "Names" and so on, in the
# author's order). Through 0.12.0 the converter ignored them by design (they were authoring notes);
# since Mike rewrote the Human Lore sheet for the character-creation wizard and the compendium
# window they are read: lore: [{label, text}] on the tree and on the ancestry's chassis record,
# rich text carried as the Effect column's is. A first row headed "Label"/"Field" is skipped.
LORE_SHEET = re.compile(r"^(.+?)\s+Lore$")

def parse_lore_sheet(ws):
    out = []
    for r in ws.iter_rows(min_row=1, max_col=2):
        label = plain(r[0]) if len(r) > 0 else ""
        text = cell_html(r[1]) if len(r) > 1 else ""
        if not label and not text: continue
        if not out and label.lower() in ("label", "field", "heading") and plain(r[1]).lower() in ("text", "value", "body"):
            continue
        out.append({"label": label, "text": text})
    return out

# The Cultures' languages (0.15.0) were the index's Languages column, or the previous roster row's
# while a workbook had none. Since 0.40.0 the Root's [LANGUAGE ...] block is the only source, read
# by assets/parse_rules.mjs: the converter writes the Culture's record with its languages blank.
# Requires-matching strips the cost glyphs off a name: the v4.10 ⓿❶❷❸❹❺❻ and ↺ (with a bracketed
# Reaction cost such as "Aid ❶ (⓿↺)"), the v3 ◆ and ◇, and the capstone star.
GLYPH_CLASS = "◆◇↺★⓿❶❷❸❹❺❻"
def norm(s):
    s = re.sub(r"\(\s*[" + GLYPH_CLASS + r"\s]*\)", "", s or "")
    return re.sub(r"(?:[" + GLYPH_CLASS + r"]|\s+(?:to|or)\s*(?=[" + GLYPH_CLASS + r"])|\s)+$", "", s).strip()

# ---- Actions ---------------------------------------------------------------------------------
# Recognised action-sheet columns (first word wins, order free):
#   Action | Cost | Traits | Type | Prerequisites | Requirements | Trigger | Description | Effect |
#   Automation | Aura
# Cost accepts the handbook's glyphs or words: "◆", "◆◆", "◆ to ◆◆◆", "◆ or ◆◆◆", "↺", "◇",
# "1", "1 to 3", "reaction", "free". With no Cost column the glyphs in the Action name are read,
# the way talent names are; with neither, the action costs one action and the converter says so.
# A cell reading "None" is blank: the sheet's own way of saying an action has no prerequisite.
COST_WORDS = {"reaction": "reaction", "free": "0", "passive": "passive", "0": "0",
              "1": "1", "2": "2", "3": "3", "4": "4", "5": "5", "6": "6",
              "one": "1", "two": "2", "three": "3", "four": "4", "five": "5", "six": "6"}
ACTION_GLYPHS = re.compile(r"[◆◇↺★⓿❶❷❸❹❺❻]")

def action_bare(s):
    """Glyphs out (a bracketed Reaction cost such as "(⓿↺)" with them), the trailing cost joiner
    (to/or) out, any run of whitespace to one space. The same normalisation build_foundry.mjs
    applies (actionName), so the two agree on every name."""
    s = re.sub(r"\(\s*[◆◇↺★⓿❶❷❸❹❺❻\s]*\)", "", s or "")
    s = re.sub(r"\s+(to|or)\s*$", "", ACTION_GLYPHS.sub("", s))
    return re.sub(r"\s+", " ", s).strip()

action_key = lambda s: action_bare(s).lower()

def blank_none(s):
    """'None', 'N/A', a dash, or nothing at all is an empty cell. Anything else is kept as written.
    On an Automation cell these are among the words the grammar reads as "no automation"
    (`isNotApplicable` in foundry/starwrought/module/rules/syntax.mjs, 0.26.1), which also takes
    the other spellings a hand types (NA, N.A., [N/A], N/A beside a comment line): a cell this
    leaves as written for want of an exact match is skipped by the grammar all the same, so the
    two never disagree about what such a cell means."""
    s = (s or "").strip()
    # "---" is how PHB v4.21's armor table prints a piece with no Traits.
    return "" if s.lower() in ("", "none", "n/a", "-", "—", "---") else s

COST_TOKEN = re.compile(r"[⓿❶❷❸❹❺❻]|◆+|◇")
def _token_value(tok):
    if tok in ("⓿", "◇"): return 0
    if tok[0] == "◆": return min(6, len(tok))
    return "❶❷❸❹❺❻".index(tok) + 1

def parse_cost(text):
    """'❶ to ❸', '❶ or ❸', '⓿↺', '❶ (⓿↺)', '1 or 3', 'reaction' -> {cost, costMax, costMode,
    reaction, reactionCost}; None when it does not parse. Costs are 0..6 as strings, "passive" for
    a Talent with no cost at all; ↺ is the Reaction trait riding beside a cost (a bare ↺, the v3
    form, is a free Reaction). The v3 ◆ (one action per diamond) and ◇ (free) still read."""
    t = (text or "").strip()
    if not t: return None
    reaction = "↺" in t
    reaction_cost = ""
    m = re.search(r"\(([^)]*)\)", t)
    if m and COST_TOKEN.search(m.group(1)):
        inner = COST_TOKEN.findall(m.group(1))
        if inner: reaction_cost = str(_token_value(inner[0]))
        t = t.replace(m.group(0), " ")
    tokens = COST_TOKEN.findall(t)
    if tokens:
        lo, hi = str(_token_value(tokens[0])), str(_token_value(tokens[-1]))
        # Only an "or" between two glyphs is a cost joiner; one in the name ("Hold or Release
        # ❶ to ❸") is not.
        mode = "or" if re.search(r"(?:[⓿❶❷❸❹❺❻◇]|◆+)\s*or\s*(?:[⓿❶❷❸❹❺❻◇]|◆+)", t, re.I) else "to"
        return {"cost": lo, "costMax": hi if (len(tokens) > 1 and hi != lo) else "", "costMode": mode,
                "reaction": reaction, "reactionCost": reaction_cost}
    words = re.sub(r"\s*\bactions?\b", "", t.lower()).replace("↺", "").strip()
    if not words and reaction:
        return {"cost": "0", "costMax": "", "costMode": "to", "reaction": True, "reactionCost": ""}
    parts = re.split(r"\s+(to|or)\s+", words)
    if len(parts) == 1:
        c = COST_WORDS.get(parts[0])
        if c == "reaction": return {"cost": "0", "costMax": "", "costMode": "to", "reaction": True, "reactionCost": ""}
        return {"cost": c, "costMax": "", "costMode": "to", "reaction": reaction, "reactionCost": ""} if c else None
    if len(parts) == 3:
        lo, join, hi = COST_WORDS.get(parts[0]), parts[1], COST_WORDS.get(parts[2])
        if lo is None or hi is None or "reaction" in (lo, hi): return None
        return {"cost": lo, "costMax": hi if hi != lo else "", "costMode": join, "reaction": reaction, "reactionCost": ""}
    return None

def guess_action_type(name_header, title):
    """The Type of a row with no Type cell (0.40.0): read off the name column's header, then the
    tab's title. Through 0.39.0 the workbook's index typed such a row; every row of Mike's sheets
    carries its own Type, so this is a fallback that is always said."""
    for text in (name_header, title):
        low = (text or "").lower()
        if "activit" in low: return "Activity"
        if "endeavor" in low: return "Endeavor"
    if "talent" in (title or "").lower(): return "Talent Maneuver"
    return "Maneuver"

def parse_action_sheets(sheets, fname, actions, warnings, errors, defined):
    """One action per row of every actions sheet of one workbook, typed by the row's own Type cell,
    else by a guess from the sheet, which is said. Appends to `actions`; errors block the write
    like any other. `defined` is shared across workbooks (bare lower-case name -> file), so the
    same action in two files is an error, as the same tree in two files is."""
    seen, no_cost = {}, []
    for ws in sheets:
        # The name column is headed Action, Activity or Endeavor ("Action Name" in Mike's sheets of
        # 2026-11-20). The Type column is any header that CONTAINS "type" and is not a Category
        # header ("Action Type"; "Category/Type" is the Category). The columns Mike added on
        # 2026-11-08 are read and carried: Constellation (the check the row rolls, read rather than
        # inferred from the sheet), Frequency, Range, Target, Duration (an Endeavor's), Movement
        # Speed (an Activity's Travel Speed word), Category (a book group), and Check and Initiative
        # (an Activity's Constellation for the check it rolls now and for Initiative; a
        # Constellation, a Defense, `choice`, or blank). A header none of these match is warned
        # about by name.
        cm = header_map(ws, {"name": ACTION_NAME_WORDS, "cost": "cost", "traits": "trait",
                             "type": "type", "prereq": "prereq", "req": "requirement", "trigger": "trigger",
                             "desc": "desc", "effect": "effect", "automation": "automation",
                             "aura": "aura", "enabled": "enabled", "constellation": "constellation",
                             "frequency": "frequen", "range": "range", "target": "target",
                             "duration": "duration", "speed": ("movement", "speed"), "category": "categ",
                             "check": "check", "initiative": "initiative"},
                        unknown=warnings, where=f"{fname} / {ws.title}")
        cm["name"] = action_name_col(ws)
        tcol = header_containing(ws, "type", exclude=("categ",))
        if tcol is not None: cm["type"] = tcol
        else: cm.pop("type", None)
        name_header = plain(ws.cell(1, cm["name"] + 1))
        if "effect" not in cm:
            errors.append(f"{fname} / {ws.title}: an action sheet needs Action and Effect columns"); continue
        untyped, guessed_type = [], guess_action_type(name_header, ws.title)
        # A sheet with no Cost column is named below only if a row on it actually defaulted to ❶
        # (an Activities or Endeavors sheet has none and needs none).
        for r in ws.iter_rows(min_row=2):
            cellv = lambda k: (r[cm[k]] if k in cm and len(r) > cm[k] else None)
            # Every plain read blanks "None", so the rule holds in every column, not just four.
            pv = lambda k: blank_none(plain(cellv(k)))
            raw = strip_lore(plain(cellv("name")))
            if not raw: continue
            # Glyphs may ride in the name, as they do in talent names; the name itself is bare.
            name = action_bare(raw)
            key = name.lower()
            row_enabled = enabled_flag(cellv("enabled"), "enabled" in cm)
            if key in seen:
                # The same action on two sheets of one workbook (2026-11-07: Mike's per-Skill sheets
                # repeat rows the Chapter 2 sheets still hold; "there are some duplicates ... but
                # let's make a new build anyway"): a WARNING, not an error, and one row wins. A row
                # that ships (Enabled? Yes) beats one that does not; between two that do or two that
                # do not, the earlier sheet in the workbook's order stands. The loser is dropped
                # here, so the pack sources, the app and the docx print the action once under its
                # one document id. An action in two WORKBOOKS stays an error below.
                first_sheet, first_enabled, first_at = seen[key]
                if row_enabled and not first_enabled:
                    warnings.append(f"{fname} / {ws.title} / {name}: also on sheet '{first_sheet}', whose row is not "
                                    f"enabled; this enabled row stands and that one is dropped")
                    actions[first_at] = None
                else:
                    warnings.append(f"{fname} / {ws.title} / {name}: also on sheet '{first_sheet}', which stands "
                                    f"(read first{'' if row_enabled == first_enabled else ', and enabled'}); this row is dropped")
                    continue
            elif key in defined:
                errors.append(f"{fname} / {ws.title} / {name}: also defined in {defined[key]}"); continue
            seen[key] = (ws.title, row_enabled, len(actions)); defined[key] = fname
            # Type: the row's own cell (the authoring since 2026-11-08; every row of Mike's sheets
            # has one), else the guess from the sheet, said once per sheet below.
            atype = pv("type")
            if not atype:
                atype = guessed_type
                untyped.append(name)
            is_mode_action = atype.lower() in ("activity", "endeavor")
            cost_text = pv("cost") if "cost" in cm else ""
            if cost_text:
                cost = parse_cost(cost_text)
                if cost is None:
                    errors.append(f"{fname} / {ws.title} / {name}: Cost '{cost_text}' not understood "
                                  f"(❶, ❷, ❸, ⓿, ↺, '❶ to ❸', '1 or 3', reaction, free; the v3 ◆ and ◇ also read)"); continue
            else:
                cost = parse_cost(raw) if ACTION_GLYPHS.search(raw) else None
            defaulted = cost is None
            if defaulted and is_mode_action:
                # An Activity or an Endeavor spends no actions: it takes a Travel Speed or a
                # Duration instead (PHB v4.24, Chapter 8), as the roster rows it replaces did.
                cost, defaulted = {"cost": "passive", "costMax": "", "costMode": "to", "reaction": False, "reactionCost": ""}, False
            if defaulted:
                cost = {"cost": "1", "costMax": "", "costMode": "to", "reaction": False, "reactionCost": ""}
                if "cost" not in cm and ws.title not in no_cost: no_cost.append(ws.title)
            # The rich-text cells are read through their plain text first, so an Effect of "None"
            # is an empty Effect and a Description of "None" ships blank.
            effect = cell_html(cellv("effect")) if pv("effect") else ""
            if not effect:
                errors.append(f"{fname} / {ws.title} / {name}: empty Effect"); continue
            traits = [t for t in (blank_none(x) for x in re.split(r",(?![^(]*\))", pv("traits"))) if t]
            # `workbook` says which file wrote the row, so the Foundry build can label the Item's
            # source. `sheet` keeps the group the row sits in; `category` is the row's Category
            # cell when the sheet has one (a book group), else blank, and the builders fall back
            # to the sheet.
            actions.append({"name": name, "type": atype, **cost,
                            "enabled": row_enabled,
                            "traits": traits,
                            "prerequisites": pv("prereq"), "requirements": pv("req"),
                            "trigger": pv("trigger"), "description": cell_html(cellv("desc")) if pv("desc") else "",
                            # `pv` blanks "N/A", "None" and a dash in every column, the Automation
                            # cell included: the author's mark that the row needs none is an
                            # empty cell here, as on a tree sheet and the Backgrounds sheet.
                            "effect": effect, "automation": pv("automation"),
                            "constellation": strip_lore(pv("constellation")),
                            "frequency": pv("frequency"), "range": pv("range"), "target": pv("target"),
                            "duration": pv("duration"), "speed": pv("speed"),
                            "category": pv("category"),
                            "check": pv("check"), "initiative": pv("initiative"),
                            "costDefaulted": defaulted,
                            "sheet": ws.title, "workbook": fname})
            # The aura (0.5.1), carried only when the cell is set, as on the talent sheets.
            aura = aura_for(cellv("aura"), "aura" in cm, effect, f"{fname} / {ws.title} / {name}", warnings, errors,
                            in_automation=automation_has(pv("automation"), "aura"))
            if aura: actions[-1]["aura"] = aura
        if untyped:
            warnings.append(f"{fname} / {ws.title}: no Type cell on {', '.join(untyped)}; typed '{guessed_type}' from the sheet "
                            f"(fill the row's Type cell: Maneuver, Talent Maneuver, Activity or Endeavor)")
    # The rows a duplicate displaced (None above) leave the list here, in one pass.
    actions[:] = [a for a in actions if a is not None]
    if no_cost:
        warnings.append(f"{fname}: no Cost column on {', '.join(no_cost)}; an action with no glyph in its "
                        f"name costs one action ❶ until the column exists")

def actions_gone(defined, warnings):
    """Which actions of the last actions.json no sheet carries now (0.40.0; ruling 414). Through
    0.39.0 an action of a workbook missing from data/ was carried over from the last build "as
    found", a rule written for a workbook that was never committed; it would have brought back the
    rows Mike removed when he restructured the actions workbooks (Glimmer, Quench the Ember,
    Steady the Line). An action now ships only from a row of a workbook in data/, and the run says
    which names went, so a row lost by accident is seen on the day it is lost."""
    if not os.path.exists(AOUT): return
    try:
        old = json.load(open(AOUT, encoding="utf-8"))
    except (OSError, ValueError) as e:
        warnings.append(f"{os.path.basename(AOUT)} could not be read ({e}); the actions it held are not compared with the sheets"); return
    gone = [a["name"] for a in old.get("actions", []) if isinstance(a, dict) and a.get("name") and action_key(a["name"]) not in defined]
    if gone:
        warnings.append(f"actions: {len(gone)} action{'s' if len(gone) != 1 else ''} of the last build "
                        f"{'are' if len(gone) != 1 else 'is'} on no sheet now and {'are' if len(gone) != 1 else 'is'} no longer written: "
                        f"{', '.join(gone)}. An action ships only from a row of a workbook in data/; a renamed row is a new action")

def last_trees(warnings):
    """The trees.json of the last build, or {} when there is none or it cannot be read."""
    if not os.path.exists(OUT): return {}
    try:
        old = json.load(open(OUT, encoding="utf-8"))
    except (OSError, ValueError) as e:
        warnings.append(f"{os.path.basename(OUT)} could not be read ({e}); the Constellations it held are not compared with the sheets")
        return {}
    return old if isinstance(old, dict) else {}

def trees_gone(old, tabs, warnings):
    """Which Constellations of the last trees.json no tab carries now (0.40.0, the review of the
    pipeline; the twin of actions_gone). While an index named the trees, a Constellation with no
    sheet stopped the build. Now a deleted tab, a renamed one and one whose Talent header was
    renamed all look the same to the converter, a tab that is not there, so the run names every
    Constellation that went, and one lost by accident is seen on the day it is lost. `tabs` is
    every Constellation a tab was read as this run, whether or not its sheet then had errors."""
    gone = [name for name in old if name not in tabs]
    if gone:
        many = len(gone) != 1
        warnings.append(f"constellations: {len(gone)} Constellation{'s' if many else ''} of the last build "
                        f"{'are' if many else 'is'} on no sheet now and {'are' if many else 'is'} no longer written: "
                        f"{', '.join(gone)}. A Constellation is a tab whose first row has a Talent column; a renamed tab is a "
                        f"new Constellation, and a tab whose Talent header was renamed is not read")

# ---- Equipment (Mike, 2026-10-01; ruling 64) -------------------------------------------------
# data/equipment.xlsx is authoritative for weapons, armor and shields. It is recognised the way
# the backgrounds and languages workbooks are, by its sheet names; any other sheet in it (About)
# is ignored. Columns (first word wins, order free):
#   Weapons: Weapon | Kind | Handling | Group | Damage | Reach | Range | Traits | Price | Notes | Enabled?
#   Armor:   Piece | Zone | Protection | Load | Price | Traits | Material | Enabled?
#   Shields: Shield | Bonus | Hardness | Load | Price | Note | Enabled?
# Reach is the melee column ("Adjacent" or "N ft") and Range the ranged one ("N ft"): a Melee row
# needs the first and a Ranged row the second, and a thrown melee weapon's range is a trait
# ("Thrown 10 ft"), as the book prints it. Material is one of the five the roster's materials table
# names; blank, it is the first Trait, which is how the book prints a piece ("Padded, Comfort" is
# Padded). Every row is written with its Enabled? flag (ruling 60) and every row goes into the
# roster blocks, because the web app and the compendium docx are the authoring views (ruling 61);
# build_foundry.mjs does the filtering from equipment.json.
EQUIPMENT_SHEETS = ("Weapons", "Armor", "Shields")
# The Ammunition sheet (0.30.0; Mike added the tab on 2026-11-15, with the system counting what a
# Reload uses): Ammunition | Group | Price | Enabled?, one kind of ammunition per row. The name
# column may be headed Ammunition, Item or Weapon (his first sheet reused "Weapon"). A trailing
# "(10)" in the name is the stack: "Arrows (10)" is the item Arrows, ten to a stack, at the row's
# Price. Group is the Weapon Group it feeds ("Bows"), which is how a Reload finds it.
AMMUNITION_SHEET = "Ammunition"
BUNDLE = re.compile(r"^(.*?)\s*\((\d+)\)\s*$")
KINDS = ("Melee", "Ranged")
HANDLING = ("Intuitive", "Practiced", "Technical")
ZONES = ("Head", "Torso", "Arms", "Legs")
# The armor Types of PHB v4.21's table (Scale left the book there; it still reads, for an old sheet).
MATERIALS = ("Padded", "Leather", "Mail", "Lamellar", "Brigandine", "Splint", "Plate", "Scale")
DAMAGE = re.compile(r"\d+d\d+ [BPS]")      # "1d8 S": dice, a space, B, P or S
DISTANCE = re.compile(r"\d+ ft")           # the grid is 1 foot (v0.40), so a distance is feet

def whole(cell):
    """A whole number (0 or more) from a cell Excel may hold as an int, a float or text; None
    otherwise. Protection, Load, Bonus and Hardness are all read through this."""
    v = None if cell is None else cell.value
    if isinstance(v, bool): return None
    if isinstance(v, int): return v if v >= 0 else None
    if isinstance(v, float): return int(v) if v.is_integer() and v >= 0 else None
    s = blank_none(plain(cell))
    return int(s) if re.fullmatch(r"\d+", s) else None

def split_traits(text):
    """'Agile, Close, Thrown 10 ft' -> ['Agile', 'Close', 'Thrown 10 ft']. A comma inside brackets
    does not split, as in the actions parser; a blank cell, or 'None', is no traits at all."""
    return [t for t in (blank_none(x) for x in re.split(r",(?![^(]*\))", text or "")) if t]

# The sheets, the columns each is read by, and the columns a sheet cannot do without. The rest
# (Reach, Range, Traits, Price, Notes, Material, Enabled?) are optional at the header level; a row
# that needs one of them says so.
EQUIPMENT_COLUMNS = {
    "weapons": ({"name": "weapon", "kind": "kind", "handling": "handling", "group": "group", "damage": "damage",
                 "reach": "reach", "range": "range", "traits": "trait", "price": "price", "notes": "note",
                 "enabled": "enabled"},
                ("name", "kind", "handling", "group", "damage"), "Weapon, Kind, Handling, Group and Damage"),
    # The v4.21 Armor sheet says Type where the older one said Material, and adds a Description.
    "armor":   ({"name": "piece", "zone": "zone", "protection": "protection", "load": "load", "price": "price",
                 "traits": "trait", "material": "material", "type": "type", "description": "desc", "enabled": "enabled"},
                ("name", "zone", "protection", "load"), "Piece, Zone, Protection and Load"),
    "shields": ({"name": "shield", "bonus": "bonus", "hardness": "hardness", "load": "load", "price": "price",
                 "note": "note", "enabled": "enabled"},
                ("name", "bonus", "hardness", "load"), "Shield, Bonus, Hardness and Load"),
    "ammunition": ({"name": ("ammunition", "item", "weapon"), "group": ("group", "weapon group"), "price": "price",
                    "description": "desc", "enabled": "enabled"},
                   ("name", "group"), "a name column (Ammunition, Item or Weapon) and Group"),
}

def new_equipment():
    """The equipment a run collects: one list per sheet, in the order equipment.json writes them."""
    return {"weapons": [], "armor": [], "shields": [], "ammunition": []}

def is_equipment_workbook(sheetnames, fname=None):
    """A workbook with a Weapons, Armor, Shields or Ammunition sheet (ruling 64), unless its name
    says it holds Constellations or actions (named_for_content; 0.40.0)."""
    if fname and named_for_content(fname): return False
    return any(s in sheetnames for s in EQUIPMENT_SHEETS + (AMMUNITION_SHEET,))

def parse_equipment_workbook(wb, fname, equipment, warnings, errors, defined):
    """One piece per row on the Weapons, Armor and Shields sheets, appended to equipment["weapons"],
    ["armor"] and ["shields"] with the sheet's fields in camelCase and the Enabled? flag. Errors
    block the write like any other. `defined` is shared across workbooks ((sheet, bare lower-case
    name) -> file), so the same piece in two files is an error, as the same tree in two files is.
    Returns this workbook's counts per sheet, for the per-file line."""
    counts = {"weapons": 0, "armor": 0, "shields": 0, "ammunition": 0}
    for title, kind in zip(EQUIPMENT_SHEETS + (AMMUNITION_SHEET,), ("weapons", "armor", "shields", "ammunition")):
        if title not in wb.sheetnames: continue
        ws = wb[title]
        wanted, required, label = EQUIPMENT_COLUMNS[kind]
        cm = header_map(ws, wanted)
        if kind == "ammunition":
            # A column headed "Weapon Group" is the Group, never the name: the name column may be
            # headed Weapon (Mike's first sheet), so the first-word rule alone would take both.
            heads = [plain(ws.cell(1, j)).lower() for j in range(1, ws.max_column + 1)]
            group_col = next((j for j, h in enumerate(heads) if h.startswith("group") or h.startswith("weapon group")), None)
            name_col = next((j for j, h in enumerate(heads)
                             if j != group_col and any(h.startswith(w) for w in ("ammunition", "item", "weapon"))), None)
            if group_col is not None: cm["group"] = group_col
            if name_col is not None: cm["name"] = name_col
            elif cm.get("name") == group_col: cm.pop("name", None)
        if any(k not in cm for k in required):
            errors.append(f"{fname} / {title}: sheet needs {label} columns"); continue
        for r in ws.iter_rows(min_row=2):
            cellv = lambda k: (r[cm[k]] if k in cm and len(r) > cm[k] else None)
            # Every plain read blanks "None" and the dash, as in the actions parser.
            pv = lambda k: blank_none(plain(cellv(k)))
            name = plain(cellv("name"))
            if not name: continue
            # "Arrows (10)" is the item Arrows, ten to a stack: the duplicate check and every message
            # go by the item's own name.
            bundle = 1
            if kind == "ammunition":
                stacked = BUNDLE.match(name)
                if stacked: name, bundle = stacked.group(1).strip(), int(stacked.group(2))
                if not name: continue
            where = f"{fname} / {title} / {name}"
            key = (kind, name.lower())
            if key in defined:
                errors.append(f"{where}: also defined {'on this sheet' if defined[key] == fname else 'in ' + defined[key]}"); continue
            defined[key] = fname
            row = {"name": name}
            if kind == "weapons":
                wkind, handling, damage = pv("kind"), pv("handling"), pv("damage")
                reach, rng = pv("reach"), pv("range")
                if wkind not in KINDS:
                    errors.append(f"{where}: Kind must be Melee or Ranged (got '{wkind}')"); continue
                if handling not in HANDLING:
                    errors.append(f"{where}: Handling must be {', '.join(HANDLING[:-1])} or {HANDLING[-1]} (got '{handling}')"); continue
                if not DAMAGE.fullmatch(damage):
                    errors.append(f"{where}: Damage '{damage}' is not of the form '1d8 S' (dice, a space, B, P or S)"); continue
                if wkind == "Melee" and not reach:
                    errors.append(f"{where}: a Melee weapon needs a Reach ('Adjacent' or 'N ft')"); continue
                if wkind == "Ranged" and not rng:
                    errors.append(f"{where}: a Ranged weapon needs a Range ('N ft')"); continue
                # The roster's melee table has no Range and its ranged table no Reach, so a value in
                # the wrong column reaches equipment.json and nothing else. Said, not dropped silently.
                if wkind == "Melee" and rng:
                    warnings.append(f"{where}: a Melee weapon with a Range '{rng}'; a thrown weapon's range is a trait ('Thrown 10 ft')")
                if wkind == "Ranged" and reach:
                    warnings.append(f"{where}: a Ranged weapon with a Reach '{reach}'; the ranged table has no Reach column")
                if reach and reach != "Adjacent" and not DISTANCE.fullmatch(reach):
                    warnings.append(f"{where}: Reach '{reach}' is neither 'Adjacent' nor 'N ft'")
                if rng and not DISTANCE.fullmatch(rng):
                    warnings.append(f"{where}: Range '{rng}' is not 'N ft'")
                row.update({"kind": wkind, "handling": handling, "group": pv("group"), "damage": damage,
                            "reach": reach, "range": rng, "traits": split_traits(pv("traits")),
                            "price": pv("price"), "notes": pv("notes")})
            elif kind == "armor":
                zone, traits, material = pv("zone"), split_traits(pv("traits")), (pv("material") or pv("type"))
                protection, load = whole(cellv("protection")), whole(cellv("load"))
                if zone not in ZONES:
                    errors.append(f"{where}: Zone must be {', '.join(ZONES[:-1])} or {ZONES[-1]} (got '{zone}')"); continue
                if protection is None:
                    errors.append(f"{where}: Protection must be a whole number (got '{pv('protection')}')"); continue
                if load is None:
                    errors.append(f"{where}: Load must be a whole number (got '{pv('load')}')"); continue
                # Material: the cell when it has one, else the first Trait (how the book prints a piece).
                if not material:
                    material = traits[0] if traits else ""
                    if material not in MATERIALS:
                        errors.append(f"{where}: no Material, and the first Trait '{material}' is not one "
                                      f"({', '.join(MATERIALS)})"); continue
                elif material not in MATERIALS:
                    errors.append(f"{where}: Material must be one of {', '.join(MATERIALS)} (got '{material}')"); continue
                elif traits and traits[0] in MATERIALS and traits[0] != material:
                    warnings.append(f"{where}: Material '{material}' but the first Trait is '{traits[0]}'; the book prints the material first")
                row.update({"zone": zone, "protection": protection, "load": load, "price": pv("price"),
                            "traits": traits, "material": material})
                description = pv("description")
                if description: row["description"] = description
            elif kind == "ammunition":
                group = pv("group")
                if not group:
                    errors.append(f"{where}: needs a Group, the Weapon Group it feeds (Bows, Crossbows, Slings)"); continue
                if bundle < 1:
                    errors.append(f"{where}: a stack is 1 or more (got ({bundle}))"); continue
                row.update({"bundle": bundle, "group": group, "price": pv("price")})
                description = pv("description")
                if description: row["description"] = description
            else:
                bonus, hardness, load = whole(cellv("bonus")), whole(cellv("hardness")), whole(cellv("load"))
                if bonus is None:
                    errors.append(f"{where}: Bonus must be a whole number, 0 for no Gear bonus (got '{pv('bonus')}')"); continue
                if hardness is None:
                    errors.append(f"{where}: Hardness must be a whole number (got '{pv('hardness')}')"); continue
                if load is None:
                    errors.append(f"{where}: Load must be a whole number (got '{pv('load')}')"); continue
                row.update({"bonus": bonus, "hardness": hardness, "load": load, "price": pv("price"), "note": pv("note")})
            row["enabled"] = enabled_flag(cellv("enabled"), "enabled" in cm)
            equipment[kind].append(row); counts[kind] += 1
    return counts

def takes_ammunition(weapon):
    """Does this weapon take ammunition? The system's own rule (weapon-traits.mjs, `ammunitionOf`):
    a ranged weapon with a Reload N or a Capacity N above 0. Bolas, with neither, takes none."""
    if weapon["kind"] != "Ranged": return False
    for trait in weapon["traits"]:
        m = re.match(r"\s*(reload|capacity)\s+(\d+)", trait, re.I)
        if m and int(m.group(2)) > 0: return True
    return False

def check_ammunition(equipment, warnings):
    """Ammunition and the weapons it feeds are matched by Weapon Group, so a Group that matches
    nothing is said: an ammunition row whose Group no weapon carries, and (once the sheet has any
    row) a ranged weapon with the Reload trait whose Group has no ammunition. Warnings only: a
    weapon with no ammunition still loads, and says so in play (0.30.0, ruling 299)."""
    ammunition = equipment.get("ammunition") or []
    if not ammunition: return
    low = lambda s: (s or "").strip().lower()
    weapon_groups = {low(w["group"]) for w in equipment["weapons"]}
    fed = {low(a["group"]) for a in ammunition}
    for a in ammunition:
        if low(a["group"]) not in weapon_groups:
            warnings.append(f"Ammunition / {a['name']}: its Group '{a['group']}' is the Weapon Group of no weapon on the Weapons sheet, so no Reload will find it")
    unfed = {}
    for w in equipment["weapons"]:
        if takes_ammunition(w) and low(w["group"]) not in fed:
            unfed.setdefault(w["group"], []).append(w["name"])
    for group, names in sorted(unfed.items()):
        warnings.append(f"Ammunition: no row feeds the Weapon Group '{group}' ({', '.join(names)}); those weapons will Reload with no ammunition to take")
    # What ships: an enabled kind of ammunition with no enabled weapon to load it into.
    shipping = {low(w["group"]) for w in equipment["weapons"] if w["enabled"] and takes_ammunition(w)}
    idle = [a["name"] for a in ammunition if a["enabled"] and low(a["group"]) in weapon_groups and low(a["group"]) not in shipping]
    if idle:
        warnings.append(f"Ammunition: {', '.join(idle)} ship to Foundry, but no weapon that takes them is enabled (Enabled? on the Weapons sheet)")

def sheet_names(path):
    """A workbook's sheet names, read from its package without loading the workbook: the
    equipment-only run tells the equipment workbook from the others this way, so a workbook that
    is still being authored is never opened by it."""
    import zipfile
    from html import unescape
    try:
        with zipfile.ZipFile(path) as z:
            xml = z.read("xl/workbook.xml").decode("utf-8", errors="replace")
    except (OSError, KeyError, zipfile.BadZipFile):
        return []
    # The element may carry a namespace prefix (<x:sheet ...>) in a workbook another tool wrote.
    return [unescape(n) for n in re.findall(r'<(?:\w+:)?sheet\b[^>]*?\bname="([^"]*)"', xml)]

def write_equipment(equipment, equipment_files):
    """equipment.json and the roster's four generated equipment blocks, from the equipment
    workbooks read this run (ruling 64). Shared by the full run and the equipment-only one."""
    json.dump({"source": equipment_files, **equipment}, open(EOUT, "w", encoding="utf-8"), indent=1, ensure_ascii=False)
    print(f"wrote {EOUT}: {len(equipment['weapons'])} weapons "
          f"({sum(1 for w in equipment['weapons'] if w['kind'] == 'Melee')} melee, "
          f"{sum(1 for w in equipment['weapons'] if w['kind'] == 'Ranged')} ranged), "
          f"{len(equipment['armor'])} armor, {len(equipment['shields'])} shields, "
          f"{len(equipment['ammunition'])} ammunition from {', '.join(equipment_files)}")
    # The roster's weaponsMelee, weaponsRanged, armorPieces and shields blocks are generated from the
    # equipment workbook (ruling 64), as the ancestries block is from the ancestries workbook: EVERY
    # row, enabled or not, in the positional shapes the web app, the compendium docx and
    # build_foundry.mjs already read, so those consumers are unchanged and Foundry does its Enabled?
    # filtering from equipment.json (ruling 61). Hand edits to these blocks are pointless: the next
    # run overwrites them. Ammunition is in equipment.json alone: the web app and the docx do not
    # list it.
    if not os.path.exists(ROSTER): return
    melee = [w for w in equipment["weapons"] if w["kind"] == "Melee"]
    ranged = [w for w in equipment["weapons"] if w["kind"] == "Ranged"]
    # Shapes: melee [name, handling, group, damage, reach, traits, price] with the table's null
    # marker for a blank price (Unarmed Strike); ranged [name, handling, group, damage, range,
    # traits]; armor [name, zone, protection, load, price, traits, material]; shields [name,
    # bonus, hardness, load, price, note].
    blocks = {
        "weaponsMelee": [[w["name"], w["handling"], w["group"], w["damage"], w["reach"], ", ".join(w["traits"]), w["price"] or "—"] for w in melee],
        "weaponsRanged": [[w["name"], w["handling"], w["group"], w["damage"], w["range"], ", ".join(w["traits"])] for w in ranged],
        "armorPieces": [[a["name"], a["zone"], a["protection"], a["load"], a["price"], ", ".join(a["traits"]), a["material"]] for a in equipment["armor"]],
        "shields": [[s["name"], s["bonus"], s["hardness"], s["load"], s["price"], s["note"]] for s in equipment["shields"]],
    }
    roster = json.load(open(ROSTER, encoding="utf-8"))
    for key, rows in blocks.items():
        before = len(roster.get(key, []))
        if len(rows) < before:
            print(f"WARNING: roster.json had {before} {key} rows, the sheet defines {len(rows)}; "
                  f"the sheet wins, so confirm nothing was dropped by accident")
        roster[key] = rows   # an existing key keeps its position in the file
    json.dump(roster, open(ROSTER, "w", encoding="utf-8"), indent=1, ensure_ascii=False)
    print(f"wrote {ROSTER}: " + ", ".join(f"{k} ({len(v)})" for k, v in blocks.items())
          + f" regenerated from {', '.join(equipment_files)}; those blocks are generated, so hand edits to them are overwritten")

def equipment_only():
    """--equipment (0.30.0; Mike, by question, with his other workbooks still being authored:
    "Equipment only"). Reads the equipment workbook ALONE and writes equipment.json and the roster's
    four equipment blocks; trees.json, actions.json, backgrounds.json, languages.json and the rest
    of the roster are not touched, and no other workbook is converted (each is told apart by the
    sheet names in its package, without loading it). Errors block the write, as in the full run.
    The build report that follows any build still reads every workbook, read-only, for its red
    cells."""
    for s in (sys.stdout, sys.stderr):
        if hasattr(s, "reconfigure"): s.reconfigure(encoding="utf-8", errors="replace")
    files = [f for f in sorted(glob.glob(os.path.join(DATA, "*.xlsx"))) if not os.path.basename(f).startswith("~$")]
    equipment, equipment_files, defined, warnings, errors = new_equipment(), [], {}, [], []
    for path in files:
        names = sheet_names(path)
        if not is_equipment_workbook(names, path): continue
        fname = os.path.basename(path)
        if os.path.exists(os.path.join(DATA, "~$" + fname)):
            warnings.append(f"{fname}: open in Excel; converting the last saved version")
        counts = parse_equipment_workbook(load_workbook(path, rich_text=True), fname, equipment, warnings, errors, defined)
        equipment_files.append(fname)
        print(f"  {fname}: {counts['weapons']} weapons, {counts['armor']} armor, {counts['shields']} shields, "
              f"{counts['ammunition']} ammunition")
    if not equipment_files: sys.exit(f"no equipment workbook found in {DATA} (a workbook with a Weapons, Armor, Shields or Ammunition sheet)")
    check_ammunition(equipment, warnings)
    print("enabled for Foundry: " + ", ".join(f"{sum(1 for e in equipment[k] if e['enabled'])} of {len(equipment[k])} {k}" for k in equipment))
    for w in warnings: print("WARNING:", w)
    if errors:
        print("VALIDATION ERRORS:"); [print("  -", e) for e in errors]; sys.exit(1)
    write_equipment(equipment, equipment_files)

# ---- The Conditions workbook (0.33.0; rulings 322 and 323) -------------------------------------
# Mike, 2026-11-18: "can we build a conditions.xlsx that includes every condition, and the
# automation effects (if any) of it?" and, by question: the workbook is the source the system
# reads, and the ONLY authority for what a Condition says and does. A workbook with a
# `Conditions` sheet, one row for each Condition:
#
#   Condition    its name ("Frightened"; the table's suffix, "Frightened N", is read off)
#   Takes        blank, N (a value), Zone, or X (a creature)
#   Description  one line of flavor, as on a Talent's sheet (0.35.0); optional
#   Effect       the rules text players read (0.35.0; the column was "Description" through 0.34.0)
#   Includes     other Conditions this one also counts as, comma separated ("Off-Guard"; or
#                "Off-Guard against X": only against the creature that put this Condition on)
#   X counts as  (0.48.0; optional) on a row whose Takes is X: the Conditions the creature X counts
#                as against whoever has this one to it ("Hidden to X": X is Wrong-Footed)
#   Automation   lines in the grammar, as on a Talent; N/A for a row that needs none. The row of a
#                Condition the system's own code runs may say so here with its own block
#                (0.49.0: [RESOLVE dying] on the Dying row)
#   Listed?      Yes to print the row in the reference tables (web app, compendium, journal)
#   Icon, Notes  optional; Notes is for the author and is carried, never read
#   (System      RETIRED in 0.49.0. Mike, 2026-12-04: "I also want to get rid of the SYSTEM column,
#                since we have [RESOLVE] grammar for this now." Which Conditions the system runs is
#                the system's own list; a sheet that still has the column builds, with one warning.)
#
# The converter reads the cells and knows nothing of the grammar or of which Conditions the system
# has: it STAGES the rows (build/conditions.staged.json) and assets/parse_rules.mjs parses every
# Automation cell, lays the rows over the system's own Conditions, refuses a workbook that leaves
# one of them without a row, and only then writes assets/conditions.json and the roster's
# `conditions` block together. So a workbook with a slip in it never leaves a half-written file.
CONDITIONS_SHEET = "Conditions"
# 0.35.0 (Mike, 2026-11-19: "to bring it in line with other spreadsheets"): Effect is the rules
# text and Description the flavor line. Through 0.34.0 the one column, Description, was the rules.
CONDITION_COLUMNS = {"name": "condition", "takes": "takes", "description": "desc", "effect": "effect", "includes": "include",
                     "automation": "automation", "system": "system", "listed": "listed", "icon": "icon", "notes": "note",
                     # 0.48.0: "X counts as", on a row whose Takes is X: what the creature X counts as
                     # against whoever has this Condition to it (Hidden: Wrong-Footed).
                     "counts": "x counts"}
CONDITION_TAKES = {"": "", "n": "N", "zone": "Zone", "x": "X"}
CONDITION_SUFFIX = re.compile(r"\s*(?:\[\s*(zone|x)\s*\]|\s((?-i:N)))\s*$", re.I)
CSTAGED = os.path.join(ROOT, "build", "conditions.staged.json")

def is_conditions_workbook(sheetnames, fname=None):
    """A workbook with a Conditions sheet, unless its name says it holds Constellations or
    actions (named_for_content; 0.40.0)."""
    if fname and named_for_content(fname): return False
    return CONDITIONS_SHEET in sheetnames

def parse_conditions_workbook(wb, fname, conditions, warnings, errors, defined):
    """One Condition per row of the Conditions sheet, appended to `conditions` as the staged rows
    assets/parse_rules.mjs reads: name (the table's suffix off), takes, effect (the rules text),
    description (the flavor line), includes (a list, as written), automation (the cell's text),
    listed, icon, notes, and `row`, the
    sheet row, for a message. `defined` is shared across workbooks (bare lower-case name -> file).
    Returns how many rows this workbook gave."""
    ws = wb[CONDITIONS_SHEET]
    where_sheet = f"{fname} / {CONDITIONS_SHEET}"
    cm = header_map(ws, CONDITION_COLUMNS, unknown=warnings, where=where_sheet)
    # THE SYSTEM COLUMN IS RETIRED (0.49.0): still known by its header, so that it is said to be
    # retired rather than called an unknown column, and read by nothing.
    if "system" in cm:
        warnings.append(f"{where_sheet}: the System column is retired and read by nothing. Which Conditions the system runs "
                        f"is the system's own list, and a row may say so in its Automation cell with its own block "
                        f"(as [RESOLVE dying] on the Dying row). Delete the column")
    # An Effect column is required and never guessed at: a sheet with only "Description" is the
    # shape of 0.34.0, where that column was the rules text, and reading it as flavor (or as rules,
    # under a header that now means flavor) would ship the wrong text in silence.
    if "name" not in cm or "effect" not in cm:
        errors.append(f"{where_sheet}: sheet needs Condition and Effect columns. Since 0.35.0 Effect is the rules "
                      f"text a Condition's row carries and Description is its one line of flavor: head the rules column Effect"); return 0
    n = 0
    for i, r in enumerate(ws.iter_rows(min_row=2), start=2):
        cellv = lambda k: (r[cm[k]] if k in cm and len(r) > cm[k] else None)
        raw = lambda k: plain(cellv(k))
        written = raw("name")
        if not written: continue
        # "Frightened N", "Exposed [Zone]", "Wrong-Footed [X]": the handbook's table prints what a
        # Condition takes after its name. The Takes column is the authoring; the suffix reads too.
        suffix = CONDITION_SUFFIX.search(written)
        name = CONDITION_SUFFIX.sub("", written).strip() if suffix else written
        where = f"{where_sheet} / {name}"
        if not name:
            errors.append(f"{where_sheet} / row {i}: '{written}' leaves no name"); continue
        key = name.lower()
        if key in defined:
            errors.append(f"{where}: also defined {'on this sheet' if defined[key] == fname else 'in ' + defined[key]}"); continue
        defined[key] = fname
        takes_cell = raw("takes").strip().lower()
        from_suffix = (suffix.group(1) or suffix.group(2)).lower() if suffix else ""
        if takes_cell not in CONDITION_TAKES:
            errors.append(f"{where}: Takes is blank, N, Zone or X (got '{raw('takes')}')"); continue
        if takes_cell and from_suffix and takes_cell != from_suffix:
            errors.append(f"{where}: Takes says '{raw('takes')}' and the name ends '{written[len(name):].strip()}'; keep one"); continue
        takes = CONDITION_TAKES[takes_cell or from_suffix]
        effect = raw("effect")
        if not effect:
            warnings.append(f"{where}: no Effect; players will read nothing for this Condition")
        # The flavor line: optional, as on a Talent's sheet.
        description = raw("description")
        # Includes: comma separated, a comma inside brackets never splitting, as a Traits cell is.
        includes = [t for t in (blank_none(x) for x in re.split(r",(?![^(]*\))", raw("includes"))) if t]
        # Automation: the cell as written, line breaks kept. "N/A" (and a blank) is no automation,
        # which the grammar reads for itself; the text is carried so the report can tell the two apart.
        v = cellv("automation")
        automation = "" if v is None or v.value is None else re.sub(r"\r\n?", "\n", str(v.value)).strip()
        # Listed?: a sheet without the column lists every row; with it, only a Yes.
        listed = enabled_flag(cellv("listed"), "listed" in cm)
        staged = {"name": name, "takes": takes, "description": description, "effect": effect, "includes": includes,
                  "automation": automation, "listed": listed,
                  "icon": raw("icon"), "notes": raw("notes"), "row": i, "workbook": fname}
        # "X counts as" (0.48.0): comma separated names, carried only when the cell says something.
        counts = [t for t in (blank_none(x) for x in raw("counts").split(",")) if t]
        if counts: staged["xCountsAs"] = counts
        conditions.append(staged)
        n += 1
    return n

def write_conditions_staged(conditions, condition_files):
    """The staged rows, for assets/parse_rules.mjs (which writes conditions.json and the roster's
    block once every cell reads). Never the roster, never conditions.json: those are that step's."""
    os.makedirs(os.path.dirname(CSTAGED), exist_ok=True)
    json.dump({"source": condition_files, "conditions": conditions}, open(CSTAGED, "w", encoding="utf-8"), indent=1, ensure_ascii=False)
    print(f"staged {os.path.relpath(CSTAGED, ROOT)}: {len(conditions)} Conditions from {', '.join(condition_files)} "
          f"({sum(1 for c in conditions if c['listed'])} listed); "
          f"assets/parse_rules.mjs reads the cells and writes assets/conditions.json")

def conditions_only():
    """--conditions (0.33.0): the Conditions workbook ALONE, as --equipment is the equipment
    workbook alone. No other workbook is loaded (each is told apart by the sheet names in its
    package), so it runs while the talent and action workbooks are still being authored. Errors
    block the staging, as in the full run."""
    for s in (sys.stdout, sys.stderr):
        if hasattr(s, "reconfigure"): s.reconfigure(encoding="utf-8", errors="replace")
    files = [f for f in sorted(glob.glob(os.path.join(DATA, "*.xlsx"))) if not os.path.basename(f).startswith("~$")]
    conditions, condition_files, defined, warnings, errors = [], [], {}, [], []
    for path in files:
        names = sheet_names(path)
        if not is_conditions_workbook(names, path): continue
        fname = os.path.basename(path)
        if os.path.exists(os.path.join(DATA, "~$" + fname)):
            warnings.append(f"{fname}: open in Excel; converting the last saved version")
        n = parse_conditions_workbook(load_workbook(path, rich_text=True), fname, conditions, warnings, errors, defined)
        condition_files.append(fname)
        print(f"  {fname}: {n} Conditions")
    if not condition_files: sys.exit(f"no Conditions workbook found in {DATA} (a workbook with a Conditions sheet)")
    for w in warnings: print("WARNING:", w)
    if errors:
        print("VALIDATION ERRORS:"); [print("  -", e) for e in errors]; sys.exit(1)
    write_conditions_staged(conditions, condition_files)

# ---- The spell columns (PHB v4.21; the magic workbook) -----------------------------------------
# A spell is authored as structure beside its Effect prose, the Aura column's precedent, so the Cast
# Maneuver in Foundry, the web app and the compendium docx all read one shape and no consumer parses
# prose. Columns (first word wins, order free): Threat (Blow | Blast | Blight | Beguilement; a row
# with one is a spell), Delivery (Zoned | Pervasive; blank for an Attack that deals no damage), Range
# ("adjacent" or "N ft"; blank where the book names none), Die ("d6"), Damage (the types, comma
# separated; blank for no damage), Targets ("one", "area", or the book's words), Quick / Focused /
# Committed (what each cast does, blank where the spell has no such cast), Defenses (an override of
# the Threat's two, "Awareness or Guard"). The vocabulary is checked; the prose is not.
SPELL_HEADERS = {"threat": "threat", "delivery": "delivery", "range": "range", "die": "die", "dmg": "damage",
                 "targets": "target", "quick": "quick", "focused": "focused", "committed": "committed",
                 "defenses": "defense"}
SPELL_THREATS = ("Blow", "Blast", "Blight", "Beguilement")
SPELL_DELIVERIES = ("Zoned", "Pervasive")
SPELL_DEFENSES = ("Evade", "Guard", "Endure", "Awareness")
SPELL_DIE = re.compile(r"^d(\d+)$")

def spell_for(cellv, cm, where, warnings, errors):
    """The row's spell block, or None when the sheet has no Threat column or the cell is blank."""
    if "threat" not in cm: return None
    pv = lambda k: blank_none(plain(cellv(k))) if k in cm else ""
    threat = pv("threat")
    if not threat: return None
    if threat not in SPELL_THREATS:
        errors.append(f"{where}: Threat must be {', '.join(SPELL_THREATS[:-1])} or {SPELL_THREATS[-1]} (got '{threat}')"); return None
    delivery = pv("delivery")
    if delivery and delivery not in SPELL_DELIVERIES:
        errors.append(f"{where}: Delivery must be Zoned or Pervasive (got '{delivery}')"); return None
    rng = pv("range")
    if rng and rng.lower() != "adjacent" and not DISTANCE.fullmatch(rng):
        errors.append(f"{where}: Range must be 'adjacent' or 'N ft' (got '{rng}')"); return None
    die_text = pv("die")
    die = None
    if die_text:
        m = SPELL_DIE.match(die_text.lower())
        if not m:
            errors.append(f"{where}: Die must be 'dN' (got '{die_text}')"); return None
        die = int(m.group(1))
    types = [t.strip().lower() for t in pv("dmg").split(",") if t.strip()]
    if die and not types:
        warnings.append(f"{where}: a Die with no Damage type; the roll will be untyped")
    if types and not delivery:
        warnings.append(f"{where}: damage with no Delivery; Zoned is assumed by the reader")
    if not rng:
        warnings.append(f"{where}: no Range; the book names none, so the table decides")
    defenses = [d.strip() for d in re.split(r",| or ", pv("defenses")) if d.strip()]
    for d in defenses:
        if d not in SPELL_DEFENSES:
            errors.append(f"{where}: Defenses must name {', '.join(SPELL_DEFENSES)} (got '{d}')"); return None
    effects = {k: pv(k) for k in ("quick", "focused", "committed")}
    if not any(effects.values()):
        warnings.append(f"{where}: a spell with no Quick, Focused or Committed text")
    spell = {"threat": threat.lower(), "delivery": delivery.lower(), "range": rng, "die": die, "types": types,
             "targets": pv("targets"), "effects": effects, "defenses": [d.lower() for d in defenses]}
    return spell

# ---- Mike's root rule (v0.38) ----------------------------------------------------------------
# Every root (constellation root and heritage root alike) must (1) hang on something that gets
# ROLLED, so the constellation can Flare from the one talent every member owns, and (2) IMPROVE at
# Expert/Master/Legendary. Warnings, not errors: authoring in progress shouldn't block a sync.
# The words that mark the constellation's Root in the Root column ("x" is the sheets' own).
ROOT_WORDS = ("x", "root", "yes", "true", "1")
ROLLY = re.compile(r"\b(checks?|saves?|attack rolls?|Strikes?|damage|criticals?|crit|hits?|"
                   r"Aid|Escape|Recall Knowledge|Awareness|Seek|Seeking|AC)\b", re.I)
# Naming a rank is the explicit way to scale; adding "the constellation's proficiency/rank" to
# something is the implicit way, and it scales T->E->M->L by definition. Both count.
SCALES = re.compile(r"\b(Expert|Master|Legendary)\b|"
                    r"(constellation'?s?|this)\s+(proficiency|rank)|(proficiency|rank)\s+to\b", re.I)

# A heading welded to the label that should follow it on its own line: a lowercase letter, a cost
# glyph or a closing bracket running straight into a capitalised rules label.
WELD = re.compile(r"[a-z⓿❶❷❸❹❺❻↺)](Requirements|Trigger|Duration|Frequency|Auditory|Stance)\b")

def root_rule_gripes(tree, nname, effect):
    """Both halves of the root rule, checked against the Effect prose."""
    txt = re.sub(r"<[^>]+>", "", effect)
    out = []
    if not ROLLY.search(txt):
        out.append(f"{tree} / {nname}: root has nothing that gets rolled, so the constellation "
                   f"cannot Flare from its root (root rule, part 1)")
    if not SCALES.search(txt):
        out.append(f"{tree} / {nname}: root never improves at Expert/Master/Legendary "
                   f"(root rule, part 2)")
    return out

def read_tree_sheet(wb, ws, fname, category, out, sources, chassis, cultures, warnings, errors):
    """One Constellation from its own tab (0.40.0). The tab's name is the Constellation's, the
    Category is the workbook's (`category`), the Key Attribute is the Root row's Attribute cell and
    a group's Parent is the Root row's Parent cell: everything the _Tree Index used to say, read
    where it is authored. Appends the tree to `out`, an Ancestry's record to `chassis` and a
    Culture's to `cultures`; returns the title of the Lore sheet it read, or None."""
    name = tree_name_of(ws.title)
    # The Lore template (0.20.0; ruling 208): skills.xlsx's sheet "Lore (LORE_NAME)", whose Talent
    # names carry the same placeholder; the tree is "Lore" and the names lose the suffix
    # (strip_lore), so the template the system copies for each named Lore (SwActor#nameLore) is
    # the one the book prints.
    lore_template = bool(LORE_TEMPLATE_SHEET.match(ws.title))
    if name in out:
        # The same Constellation in two workbooks (2026-11-07: Lore in lore.xlsx and in
        # skills.xlsx): the first read stands and this sheet is skipped with a WARNING, not an
        # error, so a tree being moved between workbooks does not stop the build mid-move.
        warnings.append(f"{fname} / {name}: also defined in {sources[name]}, which stands (read first); this workbook's sheet is ignored")
        return None
    # "Attribute" (0.13.0) is the talent-level Feeds under its current name: on a sheet headed
    # so, a blank cell is an ERROR (Mike: "no Attribute cell should ever be blank"); on a sheet
    # still headed "Feeds" a blank cell takes the Root's (0.40.0; the index's through 0.39.0).
    # Parent (0.40.0): filled on the Root row of a group, the Constellation it is a group of.
    # Traits (0.14.0): an optional column on a tree sheet, comma separated as the action
    # sheets' is, so a spell Talent can carry a trait an Automation rule names
    # (`IFT: TRAIT(Fear)`); written as `traits` on the node and `system.traits` on the Talent.
    cm = header_map(ws, {"name": "talent", "tier": "tier", "root": "root", "req": "requires",
                         "prereq": "prereq", "desc": "desc", "effect": "effect", "feeds": ("feeds", "attribute"),
                         "grants": "grants", "choice": "choice", "freetalent": "free", "aura": "aura",
                         "automation": "automation", "enabled": "enabled", "traits": "trait",
                         "parent": "parent", **SPELL_HEADERS},
                    unknown=warnings, where=f"{fname} / {name}")
    if "name" not in cm or "tier" not in cm or "effect" not in cm:
        errors.append(f"{fname} / {name}: sheet needs Talent, Tier and Effect columns"); return None
    sources[name] = fname
    strict_attr = "feeds" in cm and header_word(ws, cm["feeds"], "attribute") is not None
    attr_word = "Attribute" if strict_attr else "Feeds"
    rows = list(ws.iter_rows(min_row=2))
    at = lambda r, k: (r[cm[k]] if k in cm and len(r) > cm[k] else None)
    # The Root row, found before the rows are read, because every other row's Attribute is told
    # against the Root's (ruling 412). A sheet with no Root, or two, is the error it always was,
    # raised below; it then has no Key Attribute and every row keeps its own cell.
    root_rows = [r for r in rows if plain(at(r, "name")) and plain(at(r, "root")).lower() in ROOT_WORDS]
    one_root = len(root_rows) == 1
    feeds = ""
    if "feeds" not in cm:
        errors.append(f"{fname} / {name}: sheet needs an Attribute column; the Root row's cell is the Constellation's Key Attribute")
    elif one_root:
        feeds = plain(at(root_rows[0], "feeds"))
        if not feeds:
            errors.append(f"{fname} / {name}: the Root's {attr_word} cell is blank; it is the Constellation's Key Attribute "
                          f"(one of {', '.join(ATTRS)})")
        elif feeds.upper() == "TBD":
            feeds = ""
            warnings.append(f"{fname} / {name}: the Root's {attr_word} is 'TBD'; the Constellation has no Key Attribute until it is set")
            if category in FALLBACK_NEEDED:
                errors.append(f"{fname} / {name}: {category} trees need a Key Attribute on the Root row (the untrained fallback)")
        elif feeds not in ATTRS:
            errors.append(f"{fname} / {name}: the Root's {attr_word} '{feeds}' is not an Attribute (one of {', '.join(ATTRS)})")
            feeds = ""
    # Requires (0.13.0): a sheet with no Requires column, or one whose cells are all blank
    # (Mike emptied the Human sheet's: "the Prerequisites column is the one that should have
    # been used in the first place"), reads Prerequisites as the requirement. Each comma- or
    # "or"-separated piece that names a Talent of the same sheet becomes `requires`; the rest
    # stays `prereqs` prose, so "Expert in Melee" on another sheet still prints. Resolved
    # after the rows are read, when the sheet's names are known.
    req_from_prereqs = "req" not in cm or not any(plain(r[cm["req"]]) for r in rows if len(r) > cm["req"])
    if "grants" in cm and any(plain(r[cm["grants"]]) for r in rows if len(r) > cm["grants"]):
        warnings.append(f"{fname} / {name}: the Grants column is retired (0.13.0); write the point as an "
                        f"Automation line instead ('grant: 1, Calling'; 'grant: 2, Skill, DIFFERENT'; "
                        f"AUTOMATION_GRAMMAR.md). Its cells are read this release and must agree with the line")
    # Choice and Free Talent are retired the same way (0.16.0): [CHOICE Weapon Group] and
    # [TALENT Weapon Familiarity] in Automation are the authoring; a filled cell is read this
    # release, warned once per sheet, and must agree with the line (build_foundry.mjs checks).
    retired_cols = [plain(ws.cell(1, cm[k] + 1)) for k in ("choice", "freetalent")
                    if k in cm and any(plain(r[cm[k]]) for r in rows if len(r) > cm[k])]
    if retired_cols:
        warnings.append(f"{fname} / {name}: the {' and '.join(retired_cols)} column{'s are' if len(retired_cols) > 1 else ' is'} "
                        f"retired (0.16.0); write [CHOICE Weapon Group] and [TALENT Weapon Familiarity] in Automation "
                        f"(AUTOMATION_GRAMMAR.md). The cells are read this release and must agree with the line")
    nodes, root_count, parent, stray_parents = [], 0, "", []
    for r in rows:
        cellv = lambda k: (r[cm[k]] if k in cm and len(r) > cm[k] else None)
        # On the Lore template sheet every read loses the "(LORE_NAME)" placeholder.
        pv = (lambda k: strip_lore(plain(cellv(k)))) if lore_template else (lambda k: plain(cellv(k)))
        html = (lambda k: strip_lore(cell_html(cellv(k)))) if lore_template else (lambda k: cell_html(cellv(k)))
        nname = pv("name")
        if not nname: continue
        tier = pv("tier").upper()[:1]
        if tier not in "TEML":
            errors.append(f"{name} / {nname}: tier must be T/E/M/L"); continue
        rootcell = pv("root").lower()
        is_root = rootcell in ROOT_WORDS
        is_hroot = rootcell in ("h", "heritage")
        requires = [s.strip() for s in re.split(r",| or ", pv("req")) if s.strip()]
        prereqs = pv("prereq")
        desc = html("desc")
        effect = html("effect")
        feeds_o = pv("feeds")
        if not effect:
            errors.append(f"{name} / {nname}: empty Effect"); continue
        # Excel drops a rich-text run whose whole text is a line break when the file that
        # wrote it did not mark the run xml:space="preserve", and the bold heading before it
        # is welded to the label after it ("PressRequirements"). Caught here so the sheet is
        # mended rather than the weld shipped (review 0.4.1).
        weld = WELD.search(re.sub(r"<[^>]+>", "", re.sub(r"<br\s*/?>", "\n", effect)))
        if weld:
            warnings.append(f"{name} / {nname}: Effect reads '{weld.group(0)}'; the line break before "
                            f"'{weld.group(1)}' was lost when the workbook was saved. Mend the cell.")
        # Enabled? (ruling 60): the row's own flag, always written; a sheet without the
        # column is wholly enabled. The tree's flag is its Root's, set once the rows are read.
        node = {"name": nname, "tier": tier, "cost": 1,
                "enabled": enabled_flag(cellv("enabled"), "enabled" in cm), "effect": effect}
        gr = pv("grants")
        if gr:
            m2 = re.match(r"^(\d+) in (one|any|different) (Skill|Calling|Combat Style|Armor|Save|Weapon|opened|anywhere)$", gr)
            m3 = re.match(r"^(\d+) open (non-Skill|anywhere)$", gr)
            if m2: node["grant"] = {"n": int(m2.group(1)), "mode": m2.group(2), "scope": m2.group(3)}
            elif m3: node["grant"] = {"n": int(m3.group(1)), "mode": "open", "scope": m3.group(2)}
            else: warnings.append(f"{name} / {nname}: unparsed Grants '{gr}'")
        # A build-time choice the talent's effect demands ("Choose a Weapon Group"). The
        # cell holds what is being chosen; consumers turn that into a list of options.
        ch = pv("choice")
        if ch: node["choice"] = ch
        # A talent handed over free by this one, with no talent point spent. Drilled is
        # the only one in the book so far: it gives you Weapon Familiarity outright.
        ft = pv("freetalent")
        if ft: node["freeTalent"] = ft
        node_traits = split_traits(pv("traits"))
        if node_traits: node["traits"] = node_traits
        # The Automation cell (0.9.0; rulings 118 and 120): one rule per line in the grammar
        # the Foundry system owns (module/rules/grammar.mjs; AUTOMATION_GRAMMAR.md for the
        # author). It is copied through as text, exactly as the action sheets' column is, and
        # never parsed here: assets/parse_rules.mjs parses it with that grammar and stops on a
        # line it does not know, naming the cell, and the client parses it again with the same
        # module. Python holds no second parser, so the two can never disagree. Line breaks
        # inside the cell are the rule boundaries, and plain() keeps them. A cell reading
        # "None" or a dash is an empty cell, as the action parser reads it.
        auto = blank_none(pv("automation"))
        if auto: node["automation"] = auto
        # "Within N feet" of the carrier, drawn on the map (0.5.1). Since 0.13.0 the ring is
        # authored as an [AURA ...] block in Automation; the cell still reads where a sheet has
        # it, both is an error, and the Effect is checked against whichever is set, so a new
        # tier cannot ship without its ring; see aura_for.
        aura = aura_for(cellv("aura"), "aura" in cm, effect, f"{name} / {nname}", warnings, errors,
                        in_automation=automation_has(auto, "aura"))
        if aura: node["aura"] = aura
        # The spell columns (PHB v4.21, the magic workbook): a row with a Threat is a spell,
        # and the structure the Cast Maneuver needs rides beside the Effect prose; see spell_for.
        spell = spell_for(cellv, cm, f"{name} / {nname}", warnings, errors)
        if spell: node["spell"] = spell
        if requires: node["requires"] = requires
        if desc and desc.upper() != "TBD": node["desc"] = desc
        if prereqs and norm(prereqs) != norm(nname): node["prereqs"] = prereqs
        # The row's own Attribute, kept on the node only where it differs from the Root's. The
        # one Root's own cell IS the tree's and was read, and judged, above.
        if not (is_root and one_root):
            if feeds_o and feeds_o.upper() != "TBD":
                if feeds_o not in ATTRS: errors.append(f"{name} / {nname}: bad {attr_word} '{feeds_o}'")
                elif feeds_o != feeds: node["feeds"] = feeds_o
            elif feeds_o.upper() == "TBD":
                warnings.append(f"{name} / {nname}: {attr_word} 'TBD'; the point feeds no attribute until set")
            elif strict_attr:
                errors.append(f"{name} / {nname}: blank Attribute cell (no Attribute cell should ever be blank; "
                              f"one of {', '.join(ATTRS)})")
        # A Parent (v4.10; a group since v4.21) is the Constellation's, so it is read off the
        # Root row; a cell on any other row is said and ignored.
        par = blank_none(pv("parent"))
        if par and is_root: parent = par
        elif par: stray_parents.append(nname)
        if is_root:
            node["root"] = True; root_count += 1
        elif is_hroot:
            node["hroot"] = True
            if category != "Ancestry":
                warnings.append(f"{name} / {nname}: bloodline root ('h') outside an Ancestry tree")
        if is_root or is_hroot:
            warnings.extend(root_rule_gripes(name, nname, effect))
        if "★" in nname and tier != "L":
            errors.append(f"{name} / {nname}: capstones (★) must be tier L")
        nodes.append(node)
    if stray_parents:
        warnings.append(f"{fname} / {name}: a Parent cell on {', '.join(stray_parents)} is ignored; the Parent is the "
                        f"Constellation's and is read off the Root row")
    # requires naming the root are KEPT (they drive the star-map's root edges);
    # the engine enforces root-first regardless of whether a talent lists it.
    if root_count != 1:
        errors.append(f"{name}: needs exactly 1 root (has {root_count})"
                      + (" (identity-tree roots are granted by the chargen choice, but still mark one)" if category in IDENTITY else ""))
    # A constellation exists in play when its Root does (ruling 60), so the tree's flag is
    # the root's. An enabled talent under a disabled root is still written, and warned
    # about: Foundry would ship a Talent with no Root to reach it from.
    tree_enabled = any(n["enabled"] for n in nodes if n.get("root"))
    if not tree_enabled:
        warnings.extend(f"{name} / {n['name']}: enabled, but the constellation's root is not; "
                        f"Foundry has no Root to reach it from" for n in nodes if n["enabled"])
    by_norm = {norm(n["name"]): n for n in nodes}
    if req_from_prereqs:
        for n in nodes:
            pieces = [s.strip() for s in re.split(r",| or ", n.get("prereqs", "")) if s.strip()]
            named = [p for p in pieces if norm(p) in by_norm]
            if named:
                n["requires"] = named
                # Every piece a Talent of the sheet: the prose said nothing else, so it is
                # not kept as prose; otherwise the whole text still prints as written.
                if len(named) == len(pieces): n.pop("prereqs", None)
    for n in nodes:
        for rq in n.get("requires", []):
            if norm(rq) not in by_norm: errors.append(f"{name} / {n['name']}: requires unknown '{rq}'")
            # An enabled talent that Requires a disabled one can never be bought in Foundry (ruling 60).
            elif n["enabled"] and not by_norm[norm(rq)]["enabled"]:
                warnings.append(f"{name} / {n['name']}: enabled, but Requires '{rq}', which is not")
    label = category + (" constellation" if category in ("Skill", "Defense", "Armor", "Ancestry", "Culture", "Bloodline", "Background") else "")
    # The tree's Lore sheet (0.13.0), "<Tree> Lore", read when it exists; see parse_lore_sheet.
    lore_title = f"{name} Lore" if f"{name} Lore" in wb.sheetnames else None
    lore = parse_lore_sheet(wb[lore_title]) if lore_title else []
    if lore_title and not lore: warnings.append(f"{fname} / {lore_title}: the Lore sheet is empty")
    # The blurb (0.14.0): the Lore sheet's Summary row, plain (Mike, 2026-11-05: "all the Summary
    # column was, was a copy of Summary row in the Ancestry's Lore tab. So just use that instead").
    lore_summary = next((re.sub(r"<[^>]+>", " ", s["text"].replace("<br>", " ")).strip()
                         for s in lore if s["label"].strip().lower() == "summary"), "")
    blurb = re.sub(r"\s+", " ", lore_summary)
    # An Ancestry's record (the roster's ancestries block is generated from here, every Ancestry
    # with its flag). The chassis facts on it are the Root's feature blocks and nothing else since
    # 0.40.0 (ruling 413): assets/parse_rules.mjs writes Vigor, Size, Speed, Senses, Traits and
    # Reach onto this record, so what is written here is only the place they go, with the Size
    # and Speed a Root that states none is read as having. `hp` mirrors `vigor` for readers not
    # yet moved, as it has since v4.10. `enabled` is the tree's (ruling 60), so chargen offers
    # only the shipped ancestries.
    if category == "Ancestry":
        hers = [[n["name"], n["effect"]] for n in nodes if n.get("hroot")]
        if not hers:
            errors.append(f"{fname} / {name}: an Ancestry needs its bloodline roots (rows marked 'h' in the Root column)")
        else:
            chassis.append({"name": name, "enabled": tree_enabled, "vigor": None, "hp": None, "size": "Medium",
                            "speed": "6 ft", "senses": "—",
                            "tree": name, "blurb": blurb, "bloodlines": hers, "traits": [],
                            **({"lore": lore} if lore else {})})
    # A Culture's record (0.15.0): the roster's cultures block is generated from here, as the
    # ancestries block is. Its languages and traits are the Root's [LANGUAGE ...] and [TRAIT ...]
    # blocks, written by assets/parse_rules.mjs (0.40.0; the index's Languages column through 0.39.0).
    if category == "Culture":
        cultures.append({"name": name, "enabled": tree_enabled, "attribute": feeds, "languages": "",
                         "blurb": blurb, "lore": lore, "traits": [], "tree": name})
    # A parent Constellation (v4.10): every Talent bought here also counts toward the
    # parent's rank. Melee and Ranged are the parents; the Combat Styles name one of them.
    # Since PHB v4.21 a tree with a Parent is a GROUP of that parent's Talents (a fighting style
    # within Melee or Ranged, a specialty within a magical discipline): it has no rank of its
    # own, and every Talent in it counts once toward the parent's. `group` says so to every
    # reader; `parent` names the Constellation it belongs to.
    # `meta` is the display line (the Category and the Key Attribute; an Ancestry's chassis line
    # is added to it by assets/parse_rules.mjs, from the Root's blocks). `sparks` was the index's
    # Flare Triggers blurb, dropped with the index (Mike: "Drop them"; ruling 406): the key stays,
    # empty, for the readers that print it when it is filled.
    out[name] = {"category": category, "enabled": tree_enabled, "feeds": feeds,
                 **({"parent": parent, "group": True} if parent else {}),
                 **({"lore": lore} if lore else {}),
                 "meta": f"{label} • {feeds or '—'}",
                 "sparks": "", "nodes": nodes}
    return lore_title

def main():
    # The diagnostics carry the action glyphs, and a piped stdout on Windows is cp1252, which cannot
    # encode them: the run would die on its first warning. Reconfigure the streams before printing.
    for s in (sys.stdout, sys.stderr):
        if hasattr(s, "reconfigure"): s.reconfigure(encoding="utf-8", errors="replace")
    files = [f for f in sorted(glob.glob(os.path.join(DATA, "*.xlsx"))) if not os.path.basename(f).startswith("~$")]
    if not files: sys.exit(f"no .xlsx files found in {DATA}")
    out, errors, warnings, sources, bgs, langs, chassis, cultures = {}, [], [], {}, [], [], [], []
    actions, action_files, defined_actions = [], [], {}
    equipment, equipment_files, defined_equipment = new_equipment(), [], {}
    conditions, condition_files, defined_conditions = [], [], {}
    tree_tabs_seen = set()
    for path in files:
        fname = os.path.basename(path)
        # A workbook open in Excel used to be skipped, which silently wrote a trees.json without
        # its trees. Excel saves atomically, so the file on disk is always the last saved version:
        # read it, and say so.
        if os.path.exists(os.path.join(DATA, "~$" + fname)):
            warnings.append(f"{fname}: open in Excel; converting the last saved version")
        wb = load_workbook(path, rich_text=True)
        # Every tab is what its header row says it is (sheet_kind; 0.40.0). No workbook is told
        # from another by an index, and one workbook may hold tabs of several kinds.
        kinds = {ws.title: sheet_kind(ws) for ws in wb.worksheets}
        of_kind = lambda kind: [ws for ws in wb.worksheets if kinds[ws.title] == kind]
        read_something = False
        for ws in of_kind("backgrounds"):
            parse_bg_sheet(ws, bgs, warnings, fname); read_something = True
        for ws in of_kind("languages"):
            parse_lang_sheet(ws, langs, warnings, fname); read_something = True
        # A workbook with a Weapons, Armor, Shields or Ammunition sheet is the equipment workbook
        # (ruling 64), unless its name says it holds Constellations or actions. Its per-file line
        # counts what this file defined.
        is_equipment = is_equipment_workbook(wb.sheetnames, fname)
        is_conditions = is_conditions_workbook(wb.sheetnames, fname)
        if is_equipment:
            counts = parse_equipment_workbook(wb, fname, equipment, warnings, errors, defined_equipment)
            equipment_files.append(fname); read_something = True
            print(f"  {fname}: {counts['weapons']} weapons, {counts['armor']} armor, {counts['shields']} shields, "
                  f"{counts['ammunition']} ammunition")
        # A workbook with a Conditions sheet is the Conditions workbook (0.33.0).
        if is_conditions:
            n = parse_conditions_workbook(wb, fname, conditions, warnings, errors, defined_conditions)
            condition_files.append(fname); read_something = True
            print(f"  {fname}: {n} Conditions")
        # The sheets of actions, one action per row, in whichever workbook they sit.
        action_tabs = of_kind("actions")
        if action_tabs:
            n_before = len(actions)
            parse_action_sheets(action_tabs, fname, actions, warnings, errors, defined_actions)
            action_files.append(fname); read_something = True
            print(f"  {fname}: {len(actions) - n_before} actions")
        # The Constellations, one per tab, in the order of the tabs. Their Category is the
        # workbook's, by its name (ruling 411): a name that says none is an error that lists the
        # names, because a Constellation with no Category can be filed nowhere.
        tree_tabs = of_kind("tree")
        tree_names = {tree_name_of(ws.title) for ws in tree_tabs}
        tree_tabs_seen |= tree_names
        if tree_tabs:
            read_something = True
            category = workbook_category(fname)
            if category is None:
                original = copy_of(fname)
                errors.append(f"{fname}: holds Constellation sheets ({', '.join(ws.title for ws in tree_tabs)}) but its name says "
                              f"no Category. "
                              + (f"It reads like a copy of {original}: move it out of data/, where every workbook is read. "
                                 if original else "")
                              + f"A talent workbook is named for what it holds: "
                              + ", ".join(f"talents_{k}.xlsx ({v})" for k, v in CATEGORY_BY_WORKBOOK.items() if k != "weapons"))
            else:
                n_before = len(out)
                for ws in tree_tabs:
                    read_tree_sheet(wb, ws, fname, category, out, sources, chassis, cultures, warnings, errors)
                print(f"  {fname}: {len(out) - n_before} trees")
        # A Lore sheet belongs to the Constellation it is named for; one named for no tree tab of
        # this workbook is said, and read by nothing.
        for ws in of_kind("lore"):
            tree = LORE_SHEET.match(ws.title).group(1)
            if tree not in tree_names:
                warnings.append(f"{fname} / {ws.title}: a Lore sheet for '{tree}', which is not a Constellation's sheet in this "
                                f"workbook (ignored)")
        # A tab nothing reads. One that looks like a sheet whose header row was moved or renamed
        # stops the build (damaged_header): the rest are said by name. A tab named for the
        # equipment or the Conditions sheets in a workbook that is neither is among them.
        strays = [ws for ws in wb.worksheets
                  if kinds[ws.title] == "unknown"
                  or (kinds[ws.title] == "equipment" and not is_equipment)
                  or (kinds[ws.title] == "conditions" and not is_conditions)]
        for ws in strays:
            why = damaged_header(ws)
            if why:
                errors.append(f"{fname} / {ws.title}: {why}. Nothing is read from this tab as it stands; a tab of notes is "
                              f"left alone when it is named About")
        unread = [ws.title for ws in strays]
        if unread and read_something:
            warnings.append(f"{fname}: sheets the converter does not read (ignored): {', '.join(unread)}. A Constellation's sheet "
                            f"has Talent, Tier and Effect columns; a sheet of actions has an Action (or Activity, or Endeavor) column")
        elif not read_something:
            warnings.append(f"{fname}: no sheet the converter reads; file skipped. A Constellation's sheet has Talent, Tier and "
                            f"Effect columns; a sheet of actions has an Action (or Activity, or Endeavor) column")
    # A Free Talent may live in another constellation (Drilled hands over Weapon Familiarity, which
    # is authored in Weapons), so it can only be checked once every sheet has been read.
    everywhere = {norm(n["name"]): n for tr in out.values() for n in tr["nodes"]}
    for tname, tree in out.items():
        for n in tree["nodes"]:
            ft = n.get("freeTalent")
            if ft and norm(ft) not in everywhere:
                errors.append(f"{tname} / {n['name']}: Free Talent names no talent in the book: '{ft}'")
            # A disabled Free Talent is one Foundry cannot hand over (ruling 60).
            elif ft and n["enabled"] and not everywhere[norm(ft)]["enabled"]:
                warnings.append(f"{tname} / {n['name']}: enabled, but its Free Talent '{ft}' is not; Foundry cannot hand it over")
        # A Parent must be a tree in the book, and a parent has no parent of its own.
        par = tree.get("parent")
        if par:
            if par == tname:
                errors.append(f"{tname}: a Constellation cannot be its own Parent")
            elif par not in out:
                errors.append(f"{tname}: Parent names no Constellation in the book: '{par}'")
            elif out[par].get("parent"):
                errors.append(f"{tname}: Parent '{par}' has a parent of its own; only one level of inheritance")
    # An enabled Background whose Skills name a constellation with no enabled Root hands out a
    # Training point with nowhere to land in Foundry (ruling 60). A Skill that is not a
    # constellation in the book (a Lore) is not checked, as before.
    for bg in bgs:
        for s in (bg.get("skills", []) if bg["enabled"] else []):
            if s in out and not out[s]["enabled"]:
                warnings.append(f"Backgrounds / {bg['name']}: enabled, but its Skill '{s}' is a constellation whose root is not")
    check_ammunition(equipment, warnings)
    # The actions the last build held that no sheet carries now are named, never carried (ruling 414).
    if action_files: actions_gone(defined_actions, warnings)
    # And the Constellations, on the same terms: a tab that went, was renamed, or lost its Talent
    # header is said by the name it had.
    previous = last_trees(warnings)
    if tree_tabs_seen: trees_gone(previous, tree_tabs_seen, warnings)
    # An Ancestry's display line ends in its chassis facts, in brackets, which only
    # assets/parse_rules.mjs can write (they are the Root's blocks). Until it has, the line keeps
    # the brackets the last parse gave it, as the roster's record keeps its facts (below): a parse
    # that stops on a cell then leaves a trees.json that still says "(Medium, Vigor 8, 6 ft)", and
    # an equipment or Conditions build made before the cell is mended ships the whole line.
    for tname, tree in out.items():
        held = previous.get(tname)
        if tree["category"] != "Ancestry" or not isinstance(held, dict) or held.get("category") != "Ancestry": continue
        tail = re.search(r"\([^()]*\)\s*$", str(held.get("meta") or ""))
        if tail: tree["meta"] = f"{tree['meta']} {tail.group(0).strip()}"
    # What Foundry will ship (ruling 61), on one line beside the per-file counts. Every row is
    # still written; this counts the rows flagged Yes.
    print("enabled for Foundry: "
          f"{sum(1 for t in out.values() if t['enabled'])} of {len(out)} constellations, "
          f"{sum(1 for t in out.values() for n in t['nodes'] if n['enabled'])} of {sum(len(t['nodes']) for t in out.values())} talents, "
          f"{sum(1 for b in bgs if b['enabled'])} of {len(bgs)} backgrounds, "
          f"{sum(1 for a in actions if a['enabled'])} of {len(actions)} actions, "
          + ", ".join(f"{sum(1 for e in equipment[k] if e['enabled'])} of {len(equipment[k])} {k}" for k in equipment))
    for w in warnings: print("WARNING:", w)
    if errors:
        print("VALIDATION ERRORS:"); [print("  -", e) for e in errors]; sys.exit(1)
    if not out: sys.exit("no trees found")
    # encoding is explicit everywhere: talent names carry ◆ ↺ ◇ ★, and a Windows default of cp1252
    # would crash the write half way through and leave a truncated trees.json behind.
    json.dump(out, open(OUT, "w", encoding="utf-8"), indent=1, ensure_ascii=False)
    print(f"wrote {OUT}: {len(out)} trees, {sum(len(t['nodes']) for t in out.values())} talents")
    if bgs:
        json.dump(bgs, open(BGOUT, "w", encoding="utf-8"), indent=1, ensure_ascii=False)
        print(f"wrote {BGOUT}: {len(bgs)} backgrounds")
    if langs:
        json.dump(langs, open(os.path.join(HERE, "languages.json"), "w", encoding="utf-8"), indent=1, ensure_ascii=False)
        print(f"wrote languages.json: {len(langs)} languages")
    # Written only when a sheet of actions was read, so a checkout without one keeps the file it
    # has. `source` names every workbook with actions in the file. An action is in the file only
    # because a row of a workbook now in data/ defines it (0.40.0; ruling 414).
    if action_files:
        json.dump({"source": action_files, "actions": actions},
                  open(AOUT, "w", encoding="utf-8"), indent=1, ensure_ascii=False)
        defaulted = [a["name"] for a in actions if a.get("costDefaulted")]
        print(f"wrote {AOUT}: {len(actions)} actions from {', '.join(action_files)}"
              + (f" ({len(defaulted)} with no Cost given, costed at one action: {', '.join(defaulted)})" if defaulted else ""))
    elif os.path.exists(AOUT):
        # Printed directly: the warnings list was flushed above, so appending to it here would say nothing.
        print(f"WARNING: no sheet of actions in data/; {AOUT} left as found. It is generated from the actions "
              f"workbooks (data/actions_*.xlsx today), not hand-kept.")
    # Written only when an equipment workbook was read, for the same reason (ruling 64): the file
    # and the roster's four equipment blocks, by the helper the equipment-only run shares.
    if equipment_files:
        write_equipment(equipment, equipment_files)
    elif os.path.exists(EOUT):
        print(f"WARNING: no equipment workbook in data/; {EOUT} left as found. It is generated from data/equipment.xlsx, not hand-kept.")
    # The Conditions workbook's rows are STAGED for assets/parse_rules.mjs, which reads their cells
    # and writes conditions.json and the roster's `conditions` block (0.33.0).
    if condition_files:
        write_conditions_staged(conditions, condition_files)
    elif os.path.exists(os.path.join(HERE, "conditions.json")):
        print("WARNING: no Conditions workbook in data/; assets/conditions.json left as found. It is generated from data/conditions.xlsx, not hand-kept.")
    # Patch ONLY the generated blocks of roster.json: ancestries and cultures (0.15.0) here, the four
    # equipment blocks above (the `conditions` block is assets/parse_rules.mjs's, from the Conditions
    # workbook, 0.33.0). Materials, handling, callings and the trait tables stay
    # hand-kept. Guarded: an empty parse (no Ancestry or no Culture read, or no such workbook in
    # data/ at all) leaves that block alone rather than blanking chargen.
    # THE CHASSIS FACTS ARE NOT THIS STEP'S (0.40.0): an Ancestry's Vigor, Size, Speed, Senses,
    # Traits and Reach and a Culture's languages and traits are the Root's blocks, which only
    # assets/parse_rules.mjs, the next step, can read, and it writes every one of them on every
    # run. Until it has, a record keeps the facts the roster's record of the same name held (the
    # last ones parsed), so a parse that stops on a cell leaves a roster that still says Vigor 8
    # and never a null that an equipment or Conditions build would then ship. A record with no
    # record of its name before it (a new Ancestry) holds the placeholders until the parse.
    PARSED_FACTS = {"ancestries": ("vigor", "hp", "size", "speed", "senses", "traits", "reach", "languages"),
                    "cultures": ("languages", "traits")}
    if (chassis or cultures) and os.path.exists(ROSTER):
        roster = json.load(open(ROSTER, encoding="utf-8"))
        for key, block, label in (("ancestries", chassis, "ancestry records"), ("cultures", cultures, "culture records")):
            if not block: continue
            held = {r.get("name"): r for r in roster.get(key, []) if isinstance(r, dict)}
            for record in block:
                for fact in PARSED_FACTS[key]:
                    last = held.get(record["name"], {}).get(fact)
                    if last is not None: record[fact] = last
            before = len(roster.get(key, []))
            if len(block) < before:
                print(f"WARNING: roster.json had {before} {key}, the sheets define {len(block)}; "
                      f"the sheets win, so confirm nothing was dropped by accident")
            roster[key] = block   # key keeps its original position in the file
            print(f"wrote {ROSTER}: {len(block)} {label} from the sheets")
        json.dump(roster, open(ROSTER, "w", encoding="utf-8"), indent=1, ensure_ascii=False)
if __name__ == "__main__":
    # --equipment (0.30.0): the equipment workbook alone, for a build made while the other
    # workbooks are still being authored. Anything else is the full conversion.
    if "--equipment" in sys.argv[1:]:
        equipment_only()
    # --conditions (0.33.0): the Conditions workbook alone, on the same terms.
    elif "--conditions" in sys.argv[1:]:
        conditions_only()
    else:
        main()
