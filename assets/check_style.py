# STARWROUGHT style guard: the two absolute rules in CLAUDE.md, checked mechanically.
#
#   1. No em-dashes in game prose, anywhere, ever.
#      Table null-markers and minus signs are fine, and so are code comments.
#   2. IP hygiene: mechanics may echo pf2e (ORC-licensed), but names and prose must be original.
#      No Golarion proper nouns in anything that ships.
#
#   run:  python assets/check_style.py              exit 0 clean, exit 1 on a violation
#         python assets/check_style.py --quiet      only print violations
#         python assets/check_style.py --equipment  of the spreadsheets, scan the equipment workbook
#                                                   alone (0.30.0: the equipment-only build, made while
#                                                   the other workbooks are still being authored and one
#                                                   of them holds a known violation); everything
#                                                   generated is scanned as always
#         python assets/check_style.py --conditions of the spreadsheets, scan the Conditions workbook
#                                                   alone (0.33.0: the Conditions-only build, on the
#                                                   same terms)
#
# Scope is SHIPPING content: the spreadsheets, the injected JSON, the templates, and the two built
# HTML files. Deliberately not scanned: backup/, node_modules/, the sync reports and design notes
# (they discuss retired names on purpose), and assets/phb_v1.1_baseline.md (an archive).
# The handbook itself is scanned too, but only ever as an advisory note: it is Mike's to write.
import io, json, os, re, sys, glob, zipfile

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
QUIET = "--quiet" in sys.argv
EQUIPMENT_ONLY = "--equipment" in sys.argv
CONDITIONS_ONLY = "--conditions" in sys.argv
EM = "—"

errors, notes = [], []


def rel(p):
    return os.path.relpath(p, ROOT).replace("\\", "/")


# ── rule 1: em-dashes in prose ──────────────────────────────────────────────────────────────────
def em_in_prose(s):
    """True if the em-dash sits inside a sentence rather than standing in for an empty value."""
    if EM not in s:
        return False
    if s.strip() == EM:                                    # a bare null-marker cell
        return False
    t = re.sub(r'["\'`]\s*' + EM + r'\s*["\'`]', "", s)    # a quoted fallback: "—"
    t = re.sub(r">\s*" + EM + r"\s*<", "><", t)            # an empty table cell: <td>—</td>
    return EM in t


# ── rule 2: Golarion proper nouns ───────────────────────────────────────────────────────────────
# Word-boundary matched and case-insensitive. "Coldharrow" is Mike's own name and does not match
# \bharrow\b, which is the point of the boundaries.
GOLARION = [
    "Golarion", "Absalom", "Varisia", "Varisian", "Cheliax", "Chelaxian",
    "Kelesh", "Keleshite", "Kelish", "Taldor", "Taldan", "Ustalav", "Andoran", "Osirion", "Qadira",
    "Katapesh", "Numeria", "Thassilon", "Thassilonian", "Sandpoint", "Magnimar", "Korvosa",
    "Riddleport", "Padishah", "Harrow", "Desna", "Sarenrae", "Iomedae", "Asmodeus", "Nethys",
    "Gorum", "Erastil", "Abadar", "Pharasma", "Shelyn", "Torag", "Urgathoa", "Zon-Kuthon",
    "Lamashtu", "Rovagug", "Calistria", "Irori", "Gozreh", "Diabolic",
]
GOL_RE = re.compile(r"\b(" + "|".join(re.escape(w) for w in GOLARION) + r")\b", re.I)

# Publisher and game names are a different thing from setting IP. CLAUDE.md permits mechanics that
# echo pf2e, and an ORC notice has to name it, so these are reported as notes and never fail a run.
TRADEMARKS = ["Pathfinder", "Paizo", "Dungeons & Dragons", "Forgotten Realms", "Wizards of the Coast"]
TM_RE = re.compile(r"\b(" + "|".join(re.escape(w) for w in TRADEMARKS) + r")\b", re.I)

# ── the bonus types, renamed (Mike, 2026-09-26) ─────────────────────────────────────────────────
# circumstance, status and item became Situation, Condition and Gear. The handbook and the system
# have moved; the spreadsheets are being brought across by hand during the automation pass. Until
# that is done this is a count, not a failure: it is the to-do list, one file at a time.
# Both shapes the book uses: "a +2 circumstance bonus to Evade" and the elided "+2 circumstance to
# Evade", where the signed number in front is what marks the word as a type.
RETIRED_TYPE_RE = re.compile(
    r"\b(?:circumstance|status|item)\s+(?:bonus|bonuses|penalty|penalties)\b"
    r"|[+\-−]\d{1,2}\s+(?:circumstance|status|item)\b",
    re.I,
)
retired = {}


def check(where, text, sink=None):
    sink = errors if sink is None else sink
    s = str(text)
    if em_in_prose(s):
        sink.append(("em-dash", where, s.strip()[:150]))
    for m in set(GOL_RE.findall(s)):
        sink.append(("golarion:" + m, where, s.strip()[:150]))
    for m in set(TM_RE.findall(s)):
        notes.append(("trademark:" + m, where, s.strip()[:150]))
    hits = len(RETIRED_TYPE_RE.findall(s))
    if hits:
        f = where.split("!")[0].split(" line ")[0].split(" ")[0]
        retired[f] = retired.get(f, 0) + hits


def walk_json(path):
    def walk(o, where):
        if isinstance(o, str):
            check("%s %s" % (rel(path), where), o)
        elif isinstance(o, list):
            for i, v in enumerate(o):
                walk(v, "%s[%d]" % (where, i))
        elif isinstance(o, dict):
            for k, v in o.items():
                walk(v, "%s.%s" % (where, k))
    walk(json.load(io.open(path, encoding="utf-8")), "")


# ── the spreadsheets ────────────────────────────────────────────────────────────────────────────
try:
    import openpyxl
    if EQUIPMENT_ONLY or CONDITIONS_ONLY:
        # The converter's own recognition (a Weapons, Armor, Shields or Ammunition sheet; a
        # Conditions sheet), read from the package's sheet names, so no other workbook is scanned.
        sys.path.insert(0, HERE)
        import xlsx_to_trees as _xt
        notes.append(("limited", "data/*.xlsx", "--%s: only the %s workbook was scanned" % (
            ("equipment", "equipment") if EQUIPMENT_ONLY else ("conditions", "Conditions"))))
    for p in sorted(glob.glob(os.path.join(ROOT, "data", "*.xlsx"))):
        if os.path.basename(p).startswith("~$"):
            continue
        if EQUIPMENT_ONLY or CONDITIONS_ONLY:
            _names = _xt.sheet_names(p)
            _mine = _xt.is_equipment_workbook(_names, p) if EQUIPMENT_ONLY else _xt.is_conditions_workbook(_names, p)
            if not _mine:
                continue
        wb = openpyxl.load_workbook(p, data_only=True)
        for ws in wb.worksheets:
            # A _Tree Index left in a workbook is read by nothing since 0.40.0 (no workbook needs
            # one), so nothing in it ships and nothing in it is held to the rules.
            if ws.title == "_Tree Index":
                continue
            for row in ws.iter_rows():
                for c in row:
                    if isinstance(c.value, str):
                        check("%s!%s %s" % (rel(p), ws.title, c.coordinate), c.value)
except ImportError:
    notes.append(("skipped", "data/*.xlsx", "openpyxl not installed"))

# ── the injected JSON ───────────────────────────────────────────────────────────────────────────
for name in ("roster.json", "trees.json", "backgrounds.json", "languages.json", "sheet_spec.json", "actions.json", "conditions.json"):
    p = os.path.join(HERE, name)
    if os.path.exists(p):
        walk_json(p)

# ── the templates, the built HTML and the authoring guide: skip comment lines ───────────────────
# A line carrying the marker `style-ok` is exempt. That exists for exactly one honest case: the
# migration rename maps have to name the retired terms in order to rename them away. Every use
# should be greppable and should say why on the same line. data/README.txt is scanned because its
# examples get copied into the sheets, and the sheets are scanned.
for p in [os.path.join(HERE, "app_template.html"), os.path.join(HERE, "constellation_template.html"),
          os.path.join(ROOT, "Starwrought_App.html"),
          os.path.join(ROOT, "Starwrought_Talent_Constellations.html"),
          os.path.join(ROOT, "data", "README.txt")]:
    if not os.path.exists(p):
        continue
    for i, line in enumerate(io.open(p, encoding="utf-8").read().splitlines(), 1):
        if line.strip().startswith(("//", "*", "#")) or "style-ok" in line:
            continue
        check("%s line %d" % (rel(p), i), re.sub(r"//.*$", "", line))

# ── the Foundry system: its language file, its templates, and its compendium sources ────────────
# The system ships game prose too, so it is held to the same two rules. Only the parts a player
# reads are scanned: module/*.mjs is code, and its comments are exempt like any other comment.
FOUNDRY = os.path.join(ROOT, "foundry", "starwrought")
if os.path.isdir(FOUNDRY):
    lang = os.path.join(FOUNDRY, "lang", "en.json")
    if os.path.exists(lang):
        walk_json(lang)
    for p in sorted(glob.glob(os.path.join(FOUNDRY, "templates", "**", "*.hbs"), recursive=True)):
        for i, line in enumerate(io.open(p, encoding="utf-8").read().splitlines(), 1):
            if line.strip().startswith(("//", "*", "#", "{{!")) or "style-ok" in line:
                continue
            check("%s line %d" % (rel(p), i), line)
    for p in sorted(glob.glob(os.path.join(FOUNDRY, "packs", "_source", "**", "*.json"), recursive=True)):
        walk_json(p)
    # The Conditions as the client loads them (0.33.0): the text players read on a sheet and a token.
    conditions = os.path.join(FOUNDRY, "content", "conditions.json")
    if os.path.exists(conditions):
        walk_json(conditions)

# ── the handbook, advisory only ─────────────────────────────────────────────────────────────────
# The newest EDITION, by its number (build_all.mjs's pattern and order): a plain sort of the folder
# would read "..._v4.25_redline_proposal.docx" as newer than "..._v4.25.docx", and "v4.9" as newer
# than "v4.10" (0.26.0).
EDITION_RE = re.compile(r"^Starwrought_Players_Handbook_v([\d.]+)\.docx$", re.I)
books = []
for p in glob.glob(os.path.join(ROOT, "Starwrought_Players_Handbook_v*.docx")):
    m = EDITION_RE.match(os.path.basename(p))
    if m:
        books.append((tuple(int(n) for n in m.group(1).split(".") if n.isdigit()), p))
books = [p for _, p in sorted(books)]
if books:
    book = books[-1]
    try:
        xml = zipfile.ZipFile(book).read("word/document.xml").decode("utf-8", "replace")
        # Word splits runs mid-word ("status b" + "onus"), so join each paragraph's text runs with
        # nothing between them and paragraphs with a space. Turning every tag into a space would
        # read that as two words and miss it.
        paras = re.findall(r"<w:p\b[^>]*>.*?</w:p>", xml, re.S)
        text = " ".join("".join(re.findall(r"<w:t\b[^>]*>(.*?)</w:t>", p, re.S)) for p in paras)
        for m in sorted(set(GOL_RE.findall(text))):
            notes.append(("golarion:" + m, rel(book), "still present in the handbook"))
        for m in sorted(set(TM_RE.findall(text))):
            notes.append(("trademark:" + m, rel(book), "named in the handbook; fine if comparative, check the ORC notice"))
        hits = len(RETIRED_TYPE_RE.findall(text))
        if hits:
            retired[rel(book)] = hits
    except Exception as e:
        notes.append(("unreadable", rel(book), str(e)))

for f, n in sorted(retired.items()):
    notes.append(("retired-type", f, "%d bonus/penalty type word(s) still circumstance/status/item; now Situation/Condition/Gear" % n))

# ── report ──────────────────────────────────────────────────────────────────────────────────────
if notes and not QUIET:
    print("NOTES (advisory, not failures):")
    for kind, where, txt in notes:
        print("  %-18s %s\n      %s" % (kind, where, txt))
    print()

if errors:
    print("STYLE VIOLATIONS: %d" % len(errors))
    for kind, where, txt in errors:
        print("  %-18s %s\n      %s" % (kind, where, txt))
    print("\nCLAUDE.md: no em-dashes in game prose, ever (null markers and minus signs are fine).")
    print("CLAUDE.md: names and prose must be original. No Golarion proper nouns in anything shipping.")
    sys.exit(1)

if not QUIET:
    print("style clean: no em-dashes in game prose, no Golarion proper nouns in shipping content")
