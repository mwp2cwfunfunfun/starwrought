#!/usr/bin/env node
/**
 * build_all.mjs: the whole pipeline, in order, plus the handbook drift check.
 *
 * The rule this exists to enforce (Mike, 2026-08-27): when the Player's Handbook moves, the web
 * app, the Foundry system, and the system's FEATURES.md all move with it, with a changelog entry
 * at minimum. That rule is easy to state and easy to forget, so it is checked mechanically here
 * rather than remembered.
 *
 *   node assets/build_all.mjs                 run every step, then check for drift
 *   node assets/build_all.mjs --content       the content loop: spreadsheets to the web app, the viewer
 *                                             and the Foundry pack sources, no compile (0.8.0)
 *   node assets/build_all.mjs --equipment     the equipment workbook alone, to the web app and the
 *                                             Foundry pack sources, no compile (0.30.0)
 *   node assets/build_all.mjs --conditions    the Conditions workbook alone, to the web app and the
 *                                             Foundry system's content, no compile (0.33.0)
 *   node assets/build_all.mjs --check         only check for drift, build nothing
 *   node assets/build_all.mjs --accept-phb    record the current handbook as synced (after the work)
 *   node assets/build_all.mjs --skip-slow     skip the plate renderer, the sheets, and the compendium
 *
 * Exit 1 on any failing step, or on unresolved handbook drift.
 *
 * --content (Mike, 2026-10-03; rulings 115 to 117) is its own mode and takes no other flag. It runs
 * xlsx_to_trees, parse_rules (0.16.0: every Automation cell parsed once, for every consumer),
 * inject, render_constellations --changed (only the plates whose Constellation moved
 * or is new), test_rules (the automation grammar's self-test, 0.9.0), build_foundry --no-compile
 * (the pack sources and packs/_source/index.json, never the LevelDB compendia, which a running
 * Foundry holds open) and check_style; it skips the sheets, the
 * compendium docx and the features docx and says so; and it reports handbook drift as a warning
 * rather than stopping, because adding a Talent to a sheet is not a handbook sync (ruling 115). The
 * open Foundry world then syncs its compendia from the sources in place (Settings > STARWROUGHT >
 * Sync content). sync_content.cmd in the project root runs this mode from a double-click. Exit 1 on
 * a failing step or on disagreeing version stamps; drift alone exits 0 in this mode.
 *
 * --equipment (Mike, 2026-11-15, by question, with his talent and action workbooks still being
 * authored and unable to pass the content loop: "Equipment only") is the content loop for ONE
 * workbook. It runs xlsx_to_trees --equipment (data/equipment.xlsx alone: equipment.json and the
 * roster's four equipment blocks; no other workbook is converted and no other file is written,
 * though the build report at the end still reads every workbook, read-only, for its sheets),
 * inject, test_rules, build_foundry --no-compile and check_style --equipment (of the spreadsheets,
 * the equipment workbook alone), and skips parse_rules, the plates, the sheets and the two docx
 * steps. Drift is a warning, as in --content, and it takes no other flag. sync_equipment.cmd in the
 * project root runs it from a double-click.
 *
 * --conditions (0.33.0; Mike, 2026-11-18: "can we build a conditions.xlsx") is the same loop for the
 * Conditions workbook: xlsx_to_trees --conditions (data/conditions.xlsx alone, staged),
 * parse_rules --conditions (its cells read, assets/conditions.json and the roster's `conditions`
 * block written together, no tree or action cell parsed), inject, test_rules, build_foundry
 * --no-compile (content/conditions.json and the journal's Conditions page) and check_style
 * --conditions. It takes no other flag. sync_conditions.cmd runs it from a double-click.
 */

import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import crypto from "node:crypto";
import { fileURLToPath, pathToFileURL } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..");
const SYNC = path.join(ROOT, "data", "SYNC.json");
const SYSTEM = path.join(ROOT, "foundry", "starwrought");

const args = process.argv.slice(2);
const checkOnly = args.includes("--check");
const accept = args.includes("--accept-phb");
const skipSlow = args.includes("--skip-slow");
const content = args.includes("--content");
const equipmentOnly = args.includes("--equipment");
const conditionsOnly = args.includes("--conditions");
/** The loop for ONE workbook, by the key its steps name their shape under; null in every other mode. */
const single = equipmentOnly ? "equipment" : conditionsOnly ? "conditions" : null;
/** Any of the loops that follow the spreadsheets without a handbook sync (ruling 115). */
const loop = content || !!single;

// Content mode is a different question from the other three flags: --check and --skip-slow shape the
// full pipeline, and --accept-phb stamps a handbook sync, which content work by definition is not
// (ruling 115). Refuse the mix rather than guess which flag wins.
if (content && (checkOnly || skipSlow || accept)) {
  console.error("--content is its own mode: run it alone, not with --check, --skip-slow or --accept-phb.");
  process.exit(1);
}
if (equipmentOnly && (content || checkOnly || skipSlow || accept || conditionsOnly)) {
  console.error("--equipment is its own mode: run it alone, not with --content, --conditions, --check, --skip-slow or --accept-phb.");
  process.exit(1);
}
if (conditionsOnly && (content || checkOnly || skipSlow || accept)) {
  console.error("--conditions is its own mode: run it alone, not with --content, --equipment, --check, --skip-slow or --accept-phb.");
  process.exit(1);
}

/**
 * The modules the Python steps import between them. An interpreter that has all four is the one
 * the pipeline was set up with; one that lacks them is a different Python (a venv, the Microsoft
 * Store's placeholder, a second install), and running the steps with it fails on the first import.
 */
const PY_MODULES = ["openpyxl", "matplotlib", "reportlab", "docx"];

/**
 * The project's own Python environment: `.venv` in the project root, gitignored, made by
 * bootstrapVenv() the first time no interpreter on the machine has the modules. It belongs to the
 * folder rather than to an account, which is the point: on Mike's machine the modules were in one
 * account's user site (`pip install --user` lands in AppData\Roaming), and a double-click from the
 * other account found the same C:\Python313 with none of them (2026-10-03).
 */
const VENV = path.join(ROOT, ".venv");
const VENV_PYTHON = process.platform === "win32"
  ? path.join(VENV, "Scripts", "python.exe")
  : path.join(VENV, "bin", "python");

/**
 * Where a Python might be, in the order worth trying: the one named in STARWROUGHT_PYTHON, the
 * project's `.venv` when it exists, the `python` on PATH, the py launcher's default, then every
 * install the launcher knows by its full path (`py -0p`), which reaches past an active venv or the
 * Store placeholder sitting first on PATH.
 * @returns {Array<{cmd: string, args: string[], why: string}>}
 */
function pythonCandidates() {
  const list = [];
  if (process.env.STARWROUGHT_PYTHON) list.push({ cmd: process.env.STARWROUGHT_PYTHON, args: [], why: "STARWROUGHT_PYTHON" });
  if (fs.existsSync(VENV_PYTHON)) list.push({ cmd: VENV_PYTHON, args: [], why: "the project's .venv" });
  if (process.platform === "win32") {
    list.push({ cmd: "python", args: [], why: "python on PATH" });
    list.push({ cmd: "py", args: ["-3"], why: "the py launcher" });
    const listed = spawnSync("py", ["-0p"], { encoding: "utf8", shell: false });
    if (!listed.error && (listed.status === 0)) {
      for (const line of `${listed.stdout}\n${listed.stderr}`.split(/\r?\n/)) {
        const found = line.match(/(\S:\\\S.*python\.exe)\s*$/i)?.[1];
        if (found && !list.some(c => c.cmd.toLowerCase() === found.toLowerCase())) {
          list.push({ cmd: found, args: [], why: "registered with the py launcher" });
        }
      }
    }
  } else {
    list.push({ cmd: "python3", args: [], why: "python3 on PATH" });
    list.push({ cmd: "python", args: [], why: "python on PATH" });
  }
  return list;
}

/** One line on why a candidate was not it: not found, the Store placeholder's advice, or the import that failed. */
function probeSummary(probe) {
  if (probe.error) return probe.error.code === "ENOENT" ? "not found" : probe.error.message;
  const text = `${probe.stderr ?? ""}\n${probe.stdout ?? ""}`.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
  return text.find(s => /Error|not found/i.test(s)) ?? text.at(-1) ?? `exited ${probe.status}`;
}

/**
 * The Python the steps run with: the first candidate that imports every module the steps need
 * (Mike, 2026-10-03: the first double-click of sync_content.cmd resolved a `python` without
 * openpyxl and fell over at xlsx_to_trees' first import, while this shell's `python` had it). The
 * probe prints the interpreter's path so the header can say which one was chosen; none usable is
 * a plain failure that names every candidate tried and the install line.
 * @returns {{cmd: string, args: string[], why: string, path: string}}
 */
function resolvePython() {
  const probe = `import sys, ${PY_MODULES.join(", ")}; print(sys.executable)`;
  const attempt = candidates => {
    const tried = [];
    for (const candidate of candidates) {
      const result = spawnSync(candidate.cmd, [...candidate.args, "-c", probe], { encoding: "utf8", shell: false });
      if (!result.error && (result.status === 0)) {
        return { found: { ...candidate, path: (result.stdout ?? "").trim().split(/\r?\n/).at(-1) || candidate.cmd }, tried };
      }
      tried.push({ candidate, line: `  ${[candidate.cmd, ...candidate.args].join(" ")} (${candidate.why}): ${probeSummary(result)}` });
    }
    return { found: null, tried };
  };

  const first = attempt(pythonCandidates());
  if (first.found) return first.found;

  // Nothing on the machine has the modules: make the project its own environment and try that.
  // Any Python that runs at all can build a venv; the first candidate that answered `--version`
  // is the base (the Store placeholder answers with its advice and a non-zero status, so it is not).
  const base = first.tried.map(t => t.candidate).find(c => {
    const v = spawnSync(c.cmd, [...c.args, "--version"], { encoding: "utf8", shell: false });
    return !v.error && (v.status === 0);
  });
  if (base && bootstrapVenv(base)) {
    const second = attempt([{ cmd: VENV_PYTHON, args: [], why: "the project's .venv, just made" }]);
    if (second.found) return second.found;
    first.tried.push(...second.tried);
  }

  console.error("\nNo Python with the pipeline's modules was found. Tried:");
  for (const t of first.tried) console.error(t.line);
  const pip = PY_MODULES.map(m => (m === "docx" ? "python-docx" : m)).join(" ");
  console.error(`\nMake the project's own environment and install them there (any account on this machine can then use it):`);
  console.error(process.platform === "win32"
    ? `  py -3 -m venv .venv\n  .venv\\Scripts\\python -m pip install ${pip}`
    : `  python3 -m venv .venv\n  .venv/bin/python -m pip install ${pip}`);
  console.error("or point STARWROUGHT_PYTHON at an interpreter that has them.\n");
  process.exit(1);
}

/**
 * Build `.venv` in the project root from `base` and install the four modules into it, printing
 * what is happening since pip takes a minute the first time. False when either step fails (no
 * network, no venv module), in which case the caller's message says what to do by hand. A venv
 * that exists but is broken is rebuilt, since a half-made one is why we are here.
 * @param {{cmd: string, args: string[]}} base  A Python that runs.
 * @returns {boolean}
 */
function bootstrapVenv(base) {
  console.log(`\n  No Python here has the pipeline's modules; making the project's own environment at ${path.relative(ROOT, VENV)}`);
  console.log(`  (${[base.cmd, ...base.args].join(" ")} -m venv, then pip; a minute or two the first time).`);
  fs.rmSync(VENV, { recursive: true, force: true });
  const made = spawnSync(base.cmd, [...base.args, "-m", "venv", VENV], { cwd: ROOT, stdio: "inherit", shell: false });
  if (made.error || (made.status !== 0) || !fs.existsSync(VENV_PYTHON)) {
    console.error("  The venv could not be made.");
    return false;
  }
  const pip = PY_MODULES.map(m => (m === "docx" ? "python-docx" : m));
  const installed = spawnSync(VENV_PYTHON, ["-m", "pip", "install", "--disable-pip-version-check", ...pip], {
    cwd: ROOT, stdio: "inherit", shell: false
  });
  if (installed.error || (installed.status !== 0)) {
    console.error("  pip could not install the modules (no network?).");
    return false;
  }
  return true;
}

/** Resolved once the steps are about to run; --check runs no Python and needs none. */
const PY = checkOnly ? null : resolvePython();

/**
 * Every step, in the order CLAUDE.md prints them. `py` marks a Python step, run with the resolved
 * interpreter; `slow` marks what --skip-slow leaves out. `content` is the step's shape in
 * --content mode: `false` skips it (the sheets, the compendium docx and the features docx belong to
 * a release, not to a content change), an argument list replaces `args` (the plates only where the
 * Constellation moved; the pack sources without a compile), and absent runs the step as it is.
 * `equipment` is the same for --equipment mode (0.30.0), with one difference: a step that does not
 * say is SKIPPED there, since that mode runs only what the equipment workbook can change.
 * `conditions` is the same for --conditions mode (0.33.0).
 */
const STEPS = [
  { name: "xlsx_to_trees", py: true, args: ["assets/xlsx_to_trees.py"],
    equipment: ["assets/xlsx_to_trees.py", "--equipment"],
    conditions: ["assets/xlsx_to_trees.py", "--conditions"] },
  // The one parse of every Automation cell (0.16.0): the system's grammar over the converter's
  // JSON, `rules` written beside each cell, the chassis facts the Roots' feature lines state
  // written onto the roster's records, and the @Maneuver[Name] markers expanded, before anything
  // downstream reads the files. A line the grammar does not know stops the pipeline here, naming
  // the cell, as build_foundry did through 0.15.0. In content mode (2026-11-07, Mike: "let's make
  // a new build anyway") the step is lenient: such a line is stored on its Item as an error, red on
  // the sheet and skipped in play, and printed under an AUTOMATION ERRORS banner; a release fails.
  // In conditions mode (0.33.0) it reads the Conditions workbook's cells alone and writes
  // conditions.json and the roster's `conditions` block; no tree or action cell is parsed.
  { name: "parse_rules", cmd: "node", args: ["assets/parse_rules.mjs"],
    content: ["assets/parse_rules.mjs", "--lenient"],
    // Lenient since 0.45.0 (ruling 492; Mike: "Skip unread lines, list them"): a line of the
    // Conditions sheet that cannot be read is stored on its row as an error and listed.
    conditions: ["assets/parse_rules.mjs", "--conditions", "--lenient"] },
  { name: "inject", py: true, args: ["assets/inject.py"], equipment: ["assets/inject.py"], conditions: ["assets/inject.py"] },
  { name: "render_constellations", py: true, args: ["assets/render_constellations.py"], slow: true,
    content: ["assets/render_constellations.py", "--changed"] },
  { name: "sheet_gen", py: true, args: ["assets/sheet_gen.py"], slow: true, content: false },
  { name: "build_phb", cmd: "node", args: ["assets/build_phb.js"], slow: true, content: false },
  // The automation framework's self-test (0.9.0; ruling 120): the grammar and the registry that
  // build_foundry, next, parses every Automation cell with. It runs in every step-running mode (--check runs none), content mode
  // included, and is never slow, because a grammar that broke would fail every cell in the book at
  // once with a message about the cells rather than about the grammar; this names the grammar.
  { name: "test_rules", cmd: "node", args: ["assets/test_rules.mjs"], equipment: ["assets/test_rules.mjs"], conditions: ["assets/test_rules.mjs"] },
  { name: "build_foundry", cmd: "node", args: ["assets/build_foundry.mjs"],
    content: ["assets/build_foundry.mjs", "--no-compile"],
    equipment: ["assets/build_foundry.mjs", "--no-compile"],
    conditions: ["assets/build_foundry.mjs", "--no-compile"] },
  // FEATURES.md as a Word document, so the printable copy never lags the file the handbook rule moves.
  { name: "build_features_docx", py: true, args: ["assets/build_features_docx.py"], content: false },
  { name: "check_style", py: true, args: ["assets/check_style.py", "--quiet"],
    equipment: ["assets/check_style.py", "--quiet", "--equipment"],
    conditions: ["assets/check_style.py", "--quiet", "--conditions"] }
];

/* -------------------------------------------- */

/** The highest-numbered handbook in the project root, which is the authoritative one. */
function currentHandbook() {
  const files = fs.readdirSync(ROOT)
    .filter(f => /^Starwrought_Players_Handbook_v[\d.]+\.docx$/.test(f))
    .map(f => ({ file: f, version: f.match(/v([\d.]+)\.docx$/)[1] }))
    .sort((a, b) => compareVersions(a.version, b.version));
  return files.at(-1) ?? null;
}

/** "3.10" is newer than "3.9". */
function compareVersions(a, b) {
  const pa = String(a).split(".").map(Number);
  const pb = String(b).split(".").map(Number);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (d) return d;
  }
  return 0;
}

function readSync() {
  if (!fs.existsSync(SYNC)) return { phb: null };
  return JSON.parse(fs.readFileSync(SYNC, "utf8"));
}

/**
 * The SHA-256 of the handbook file, recorded in SYNC.json at --accept-phb. Mike edits the current
 * edition in place as well as accepting redlines (2026-10-02: v4.12 gained a new Wind sentence
 * under its own number), and a version-number comparison cannot see that, so the hash is what
 * tells a same-numbered handbook that moved from one that did not.
 */
function handbookHash(book) {
  return crypto.createHash("sha256").update(fs.readFileSync(path.join(ROOT, book.file))).digest("hex");
}

/* -------------------------------------------- */

/**
 * THE BUILD REPORT (Mike, 2026-11-08: "create an excel sheet every build, with build
 * issues/errors that I can fix/need to decide something/inconsistencies/rulesdecisions. include
 * your recommended solution as well"). Every step's output is kept here as well as printed, and
 * `finish()` writes build/build-log.json and runs assets/build_report.py last, on every path out
 * of this script (a clean run, a failed step, disagreeing stamps, drift, the stamp, --check), so
 * build-report.xlsx in the project root always describes the build that just ran. The report's
 * own exit code never changes the build's: a report that cannot be written is a printed warning.
 */
const LOG = {
  mode: content ? "content" : single ? single : checkOnly ? "check" : accept ? "accept-phb" : skipSlow ? "skip-slow" : "full",
  startedAt: new Date().toISOString().replace("T", " ").slice(0, 16),
  python: "",
  outcome: "running",
  failedStep: null,
  steps: [],
  drift: null,
  stamps: []
};
const BUILD_DIR = path.join(ROOT, "build");
const BUILD_LOG = path.join(BUILD_DIR, "build-log.json");

function finish(code, outcome) {
  LOG.outcome = outcome;
  try {
    const py = PY ?? resolvePython();
    LOG.python ||= py?.path ?? "";
    fs.mkdirSync(BUILD_DIR, { recursive: true });
    fs.writeFileSync(BUILD_LOG, JSON.stringify(LOG, null, 1), "utf8");
    const result = spawnSync(py.cmd, [...py.args, "assets/build_report.py", path.relative(ROOT, BUILD_LOG)],
      { cwd: ROOT, stdio: "pipe", shell: false, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
    const text = `${result.stdout ?? ""}${result.stderr ?? ""}`.trim();
    const last = text.split(/\r?\n/).filter(Boolean).at(-1) ?? "";
    console.log(`\n${last.startsWith("build report") ? last : `build report: not written (${last || result.error?.message || "no output"})`}`);
  } catch (error) {
    console.log(`\nbuild report: not written (${error.message})`);
  }
  process.exit(code);
}

/** Run one step; `args` and `label` are the content-mode overrides, else the step's own. */
function run(step, { args: stepArgs = step.args, label = step.name } = {}) {
  process.stdout.write(`\n=== ${label} ===\n`);
  // A Python step runs with the interpreter resolvePython() chose, launcher arguments included.
  const cmd = step.py ? PY.cmd : step.cmd;
  const argv = step.py ? [...PY.args, ...stepArgs] : stepArgs;
  // Piped rather than inherited (0.20.1): the output is printed as before AND kept for the report.
  const result = spawnSync(cmd, argv, { cwd: ROOT, stdio: "pipe", shell: false, encoding: "utf8", maxBuffer: 256 * 1024 * 1024 });
  const output = `${result.stdout ?? ""}${result.stderr ?? ""}`;
  process.stdout.write(output);
  const entry = { name: step.name, label, status: result.status, output };
  LOG.steps.push(entry);
  if (result.error) {
    console.error(`  could not run ${cmd}: ${result.error.message}`);
    entry.output += `\n  could not run ${cmd}: ${result.error.message}\n`;
    entry.status = -1;
    return false;
  }
  if (result.status !== 0) {
    console.error(`  ${step.name} exited ${result.status}`);
    entry.output += `\n  ${step.name} exited ${result.status}\n`;
    return false;
  }
  return true;
}

/* -------------------------------------------- */

/**
 * Has the handbook moved without the rest of the repository following it? A new number on the
 * shelf is drift; so is the same number with different bytes, once a hash has been recorded.
 * @returns {{ok: boolean, book: object, recorded: string|null, missing: string[], changed: boolean, syncedOn: string|null}}
 */
function driftCheck() {
  const book = currentHandbook();
  const sync = readSync();
  const recorded = sync.phb;
  if (!book) return { ok: true, book: null, recorded, missing: [], changed: false, syncedOn: null };

  const drifted = compareVersions(book.version, recorded ?? "0") !== 0;
  if (!drifted) {
    // Same edition number: the bytes decide. No recorded hash (a SYNC.json from before 0.6.2) is
    // taken as in step; the next --accept-phb records one.
    const changed = !!sync.phbSha256 && (handbookHash(book) !== sync.phbSha256);
    return { ok: !changed, book, recorded, missing: [], changed, syncedOn: sync.syncedOn ?? null };
  }

  // The two documents that must name the new version before it counts as synced.
  const missing = [];
  for (const rel of ["CHANGELOG.md", "FEATURES.md"]) {
    const file = path.join(SYSTEM, rel);
    const text = fs.existsSync(file) ? fs.readFileSync(file, "utf8") : "";
    if (!text.includes(`v${book.version}`)) missing.push(`foundry/starwrought/${rel}`);
  }
  return { ok: false, book, recorded, missing, changed: false, syncedOn: null };
}

/**
 * Say what drifted and what has to catch up. In content mode (`warning`) the same report is printed
 * under a banner that says it is a warning, and the run goes on: the handbook rule is about a
 * handbook sync, and the content loop is not one (ruling 115). The full pipeline still stops here.
 */
function reportDrift(drift, { warning = false } = {}) {
  const head = warning ? `HANDBOOK DRIFT (a warning in ${single ?? "content"} mode)` : "HANDBOOK DRIFT";
  console.log("\n" + "=".repeat(72));
  if (drift.changed) {
    console.log(`${head}: ${drift.book.file} has changed since it was synced`
      + `${drift.syncedOn ? ` on ${drift.syncedOn}` : ""}, under the same edition number.`);
  } else {
    console.log(`${head}: the repository is synced to v${drift.recorded ?? "nothing"},`
      + ` but ${drift.book.file} is on the shelf.`);
  }
  console.log("=".repeat(72));
  console.log("\nA handbook change is not finished until all of these have caught up:");
  console.log("  1. data/*.xlsx          the rules text the spreadsheets carry");
  console.log("  2. Starwrought_App.html the web app (regenerated by inject.py)");
  console.log("  3. foundry/starwrought/ the Foundry system, code and compendia");
  console.log("  4. FEATURES.md          if a feature changed or was added");
  console.log("  5. CHANGELOG.md         always, even if only to say what moved");
  if (drift.missing.length) {
    console.log(`\nStill not naming v${drift.book.version}:`);
    for (const m of drift.missing) console.log(`  - ${m}`);
  }
  if (warning) {
    console.log(`\n${single ? single[0].toUpperCase() + single.slice(1) : "Content"} mode does not stop for this: a content change is not a handbook sync (ruling 115).`);
    console.log("The full pipeline will, until the work above is done and recorded:  node assets/build_all.mjs --accept-phb\n");
  } else {
    console.log(`\nWhen the work is done:  node assets/build_all.mjs --accept-phb\n`);
  }
}

/* -------------------------------------------- */

/**
 * Every place the system's version lives has to agree: system.json, which the server reads, and
 * the stamps the client compares it with at load (`SYSTEM_VERSION` in module/config.mjs and
 * `--sw-css-version-<name>` in each stylesheet system.json lists) to catch a browser holding a
 * cached release. `assets/package_system.mjs` made this check at packaging time; 0.5.2 shipped
 * from this pipeline with both stamps still on 0.5.1, so every client saw the warning the stamps
 * exist to raise. Checked here too, after every run, so a release cannot leave the repository with
 * the stamps disagreeing (0.5.3).
 *
 * Since 0.10.1 the stylesheet is eleven files, one per window (styles/README.md), and two more
 * things are held here with the stamps, because each would fail silently otherwise: every .css
 * file in styles/ is listed in system.json (a file left off the list loads nowhere), and no
 * selector list is declared twice across the files, :root excepted since that is where the stamps
 * live (two declarations of one selector make the load order decide which reads; merge them, or
 * make the later one more specific).
 * @returns {string[]}  One line per problem; empty when everything agrees.
 */
function stampCheck() {
  const manifest = JSON.parse(fs.readFileSync(path.join(SYSTEM, "system.json"), "utf8"));
  const problems = [];
  const stamp = (rel, pattern) => {
    const file = path.join(SYSTEM, rel);
    if (!fs.existsSync(file)) {
      problems.push(`system.json lists foundry/starwrought/${rel}, which does not exist.`);
      return null;
    }
    const text = fs.readFileSync(file, "utf8");
    const found = text.match(pattern)?.[1] ?? null;
    if (found !== manifest.version) {
      problems.push(`foundry/starwrought/${rel} is stamped ${found ?? "with nothing"}; system.json says ${manifest.version}.`);
    }
    return text;
  };
  stamp("module/config/system.mjs", /export const SYSTEM_VERSION = "([^"]+)"/);

  const listed = (manifest.styles ?? []).map(s => (typeof s === "string" ? s : s.src));
  for (const name of fs.readdirSync(path.join(SYSTEM, "styles")).filter(f => f.endsWith(".css"))) {
    if (!listed.includes(`styles/${name}`)) {
      problems.push(`foundry/starwrought/styles/${name} is not in system.json's styles list, so it loads nowhere.`);
    }
  }
  const declared = new Map();
  for (const rel of listed) {
    const stem = path.basename(rel, ".css");
    const text = stamp(rel, new RegExp(`--sw-css-version-${stem}:\\s*"([^"]+)"`));
    if (text === null) continue;
    for (const selector of topLevelSelectors(text)) {
      if (selector === ":root") continue;
      const first = declared.get(selector);
      if (first === undefined) declared.set(selector, rel);
      else if (first === rel) problems.push(`"${selector}" is declared twice in foundry/starwrought/${rel}; merge the two.`);
      else problems.push(`"${selector}" is declared in both foundry/starwrought/${first} and ${rel}; merge them, or make the later one more specific, so the load order never decides.`);
    }
  }
  return problems;
}

/**
 * The rules constants are one file per concept under module/config/ and `module/config.mjs` is a
 * barrel of explicit named re-exports (0.10.1), so `import * as SW` names the whole vocabulary.
 * A constant added to a concept's file and not to the barrel is `SW.X === undefined` at the first
 * use and nowhere before; a name in the barrel that no file exports is a load error. Both are
 * caught here, by importing the barrel and every file under module/config/ in this process (they
 * are pure, which is why the build can import them at all) and comparing the export sets.
 * @returns {Promise<string[]>}  One line per problem; empty when the barrel is complete and exact.
 */
async function configBarrelCheck() {
  const problems = [];
  const dir = path.join(SYSTEM, "module", "config");
  let barrel;
  try {
    barrel = new Set(Object.keys(await import(pathToFileURL(path.join(SYSTEM, "module", "config.mjs")).href)));
  } catch (error) {
    return [`module/config.mjs does not import: ${error.message}`];
  }
  const fromFiles = new Map();
  for (const name of fs.readdirSync(dir).filter(f => f.endsWith(".mjs")).sort()) {
    let mod;
    try {
      mod = await import(pathToFileURL(path.join(dir, name)).href);
    } catch (error) {
      problems.push(`module/config/${name} does not import in plain Node (is a Foundry global used at module scope?): ${error.message}`);
      continue;
    }
    for (const key of Object.keys(mod)) {
      const first = fromFiles.get(key);
      if (first) problems.push(`"${key}" is exported by both module/config/${first} and module/config/${name}.`);
      else fromFiles.set(key, name);
      if (!barrel.has(key)) problems.push(`module/config/${name} exports "${key}", which module/config.mjs does not re-export: add it to that file's line in the barrel.`);
    }
  }
  for (const key of barrel) {
    if (!fromFiles.has(key)) problems.push(`module/config.mjs exports "${key}", which no file under module/config/ provides.`);
  }
  return problems;
}

/**
 * The selector list of every top-level rule in a stylesheet, whitespace collapsed, comments
 * stripped, at-rules (`@keyframes`, `@supports`) skipped whole.
 * @param {string} css
 * @returns {string[]}
 */
function topLevelSelectors(css) {
  const text = css.replace(/\/\*[\s\S]*?\*\//g, "");
  const out = [];
  let i = 0;
  while (i < text.length) {
    const open = text.indexOf("{", i);
    if (open < 0) break;
    let depth = 0;
    let close = open;
    for (; close < text.length; close++) {
      if (text[close] === "{") depth++;
      else if (text[close] === "}" && --depth === 0) break;
    }
    const head = text.slice(i, open).replace(/\s+/g, " ").trim();
    if (head && !head.startsWith("@")) out.push(head);
    i = close + 1;
  }
  return out;
}

/* -------------------------------------------- */

console.log(content ? "STARWROUGHT content loop" : (single ? `STARWROUGHT ${single} build` : "STARWROUGHT full pipeline"));
const book = currentHandbook();
const recorded = readSync().phb;
console.log(`  handbook on the shelf: ${book ? book.file : "none"}`);
console.log(`  repository synced to:  v${recorded ?? "nothing"}`);
if (PY) console.log(`  python:                ${PY.path} (${PY.why})`);

if (!checkOnly) {
  for (const step of STEPS) {
    if (content && step.content === false) {
      console.log(`\n=== ${step.name} (skipped in content mode) ===`);
      continue;
    }
    if (skipSlow && step.slow) {
      console.log(`\n=== ${step.name} (skipped) ===`);
      continue;
    }
    // A one-workbook mode (equipment, conditions) runs only the steps that name their shape for it.
    if (single && !Array.isArray(step[single])) {
      console.log(`\n=== ${step.name} (skipped in ${single} mode) ===`);
      continue;
    }
    // In content mode a step with its own argument list runs with it, and the heading shows the
    // flags that differ from the full pipeline's, so the log says which shape ran. Equipment mode
    // the same, from its own list.
    const contentArgs = single ? step[single] : (content && Array.isArray(step.content) ? step.content : null);
    const ok = contentArgs
      ? run(step, { args: contentArgs, label: `${step.name} ${contentArgs.filter(a => !step.args.includes(a)).join(" ")}`.trim() })
      : run(step);
    if (!ok) {
      console.error("\nPipeline stopped. Nothing further was run.");
      LOG.failedStep = step.name;
      finish(1, "failed");
    }
  }
}
if (PY) LOG.python = PY.path;

/**
 * The grammar document names every kind and operator the system knows (0.13.0; Mike: "create a
 * Human-readable Automation Grammar/Syntax document; make sure to update it with any automation
 * code changes"). The cheapest honest check: AUTOMATION_GRAMMAR.md must contain a heading for each
 * registered kind (`### \`<kind>\``) and the name of each operator in operators.mjs. A kind or an
 * operator added without its paragraph fails the build here, before any step runs. Since 0.40.0
 * the same holds for every word a `[RESOLVE ...]` block may name (module/rules/native.mjs), and
 * since 0.52.0 for every act a `SUBORDINATE` line may name (module/rules/parts.mjs).
 * @returns {Promise<string[]>}  One line per problem.
 */
async function grammarDocCheck() {
  const problems = [];
  const docPath = path.join(ROOT, "AUTOMATION_GRAMMAR.md");
  if (!fs.existsSync(docPath)) return ["AUTOMATION_GRAMMAR.md is missing from the project root."];
  const doc = fs.readFileSync(docPath, "utf8");
  try {
    const { knownKinds } = await import(pathToFileURL(path.join(SYSTEM, "module", "rules", "kinds", "index.mjs")).href);
    for (const kind of knownKinds()) {
      if (!doc.includes(`### \`${kind}\``)) problems.push(`AUTOMATION_GRAMMAR.md has no section for the "${kind}" kind (a heading \`### \\\`${kind}\\\`\` under 3. The kinds).`);
    }
    // 0.16.0: the tags, components and conditions of an effect line and the keywords of a feature
    // line must each head a row of a table (`| \`WORD`); the 0.13.0 operators keep their rows in
    // the legacy map (section 9) while the form still reads.
    const effects = await import(pathToFileURL(path.join(SYSTEM, "module", "rules", "effects.mjs")).href);
    const features = await import(pathToFileURL(path.join(SYSTEM, "module", "rules", "features.mjs")).href);
    const rows = [
      ...Object.keys(effects.EFFECT_TAGS).map(t => [t.toUpperCase(), "effect tag", "3. Effect lines"]),
      ...effects.COMPONENTS.map(c => [c, "component", "3. Effect lines"]),
      ...effects.CONDITIONS.map(c => [c, "condition", "3. Effect lines"]),
      ...features.FEATURE_KEYWORD_LIST.map(k => [k, "feature keyword", "2. Feature lines"]),
    ];
    for (const [word, what, section] of rows) {
      if (!new RegExp(`\\| \`(\\[)?${word}\\b`).test(doc)) problems.push(`AUTOMATION_GRAMMAR.md does not list the ${word} ${what} in its table (${section}).`);
    }
    const { OPERATORS } = await import(pathToFileURL(path.join(SYSTEM, "module", "rules", "operators.mjs")).href);
    for (const op of OPERATORS) {
      if (!new RegExp(`\\| \`${op}\\b`).test(doc)) problems.push(`AUTOMATION_GRAMMAR.md does not list the ${op} operator in its legacy table (section 9).`);
    }
    // 0.40.0: every word a `[RESOLVE ...]` block may name is in a row of the table of the
    // `resolve` section, written as a cell writes it (`[RESOLVE gain control]`). A word the code
    // learns without its row fails here, as a kind without its section does.
    const native = await import(pathToFileURL(path.join(SYSTEM, "module", "rules", "native.mjs")).href);
    for (const word of native.nativeWords()) {
      const written = native.writtenWord(word);
      if (!new RegExp(`^\\|.*\`\\[RESOLVE ${written}\\]\``, "m").test(doc)) {
        problems.push(`AUTOMATION_GRAMMAR.md does not list \`[RESOLVE ${written}]\` in a table row of its \`resolve\` section (4. The kinds).`);
      }
    }
    // 0.52.0: every act a SUBORDINATE line may name beside a Maneuver (module/rules/parts.mjs)
    // is in a row of the table of the `subordinate` section, written as a cell writes it.
    const parts = await import(pathToFileURL(path.join(SYSTEM, "module", "rules", "parts.mjs")).href);
    for (const act of Object.values(parts.ACTS)) {
      if (!new RegExp(`^\\|.*\`\\[EFFECT SUBORDINATE: ${act.name}\\]\``, "m").test(doc)) {
        problems.push(`AUTOMATION_GRAMMAR.md does not list \`[EFFECT SUBORDINATE: ${act.name}]\` in a table row of its \`subordinate\` section (4. The kinds).`);
      }
    }
  } catch (error) {
    problems.push(`the rules modules do not import in plain Node: ${error.message}`);
  }
  return problems;
}

const stamps = [...stampCheck(), ...await configBarrelCheck(), ...await grammarDocCheck()];
LOG.stamps = stamps;
if (stamps.length) {
  console.log("\n" + "=".repeat(72));
  console.log("VERSION STAMPS DISAGREE: the client would warn every user of a stale copy.");
  console.log("=".repeat(72));
  for (const line of stamps) console.log(`  - ${line}`);
  console.log("\nBump SYSTEM_VERSION in module/config/system.mjs and --sw-css-version-<name> in every stylesheet system.json lists to match system.json.\n");
  finish(1, "stamps disagree");
}

/**
 * Said after either loop (0.30.0; the review). Content is synced through the code the world is
 * running: when the system itself was updated since Foundry started, the running code is the
 * older one, and it would write documents without the fields it does not know (a gear Item's
 * `ammunition`) and record them level. From 0.30.0 the sync refuses such a write; a world still
 * on 0.29.0 or earlier has no such guard, so the build says it too.
 */
const RESTART_FIRST = "If the SYSTEM was updated since Foundry was started, restart Foundry before you sync.";

const drift = driftCheck();
LOG.drift = { ok: drift.ok, recorded: drift.recorded, book: drift.book, missing: drift.missing, changed: drift.changed };

if (accept) {
  if (drift.missing.length) {
    reportDrift(drift);
    console.error("Refusing to stamp: the changelog and the features file have to say what changed.");
    finish(1, "stamp refused");
  }
  const data = readSync();
  data.phb = drift.book?.version ?? data.phb;
  data.syncedOn = new Date().toISOString().slice(0, 10);
  // The bytes of the edition as synced, so an in-place edit under the same number reads as drift.
  if (drift.book) {
    data.phbFile = drift.book.file;
    data.phbSha256 = handbookHash(drift.book);
  }
  fs.writeFileSync(SYNC, `${JSON.stringify(data, null, 2)}\n`, "utf8");
  console.log(`\nStamped data/SYNC.json: synced to v${data.phb}${data.phbSha256 ? ` (${data.phbSha256.slice(0, 12)})` : ""}.`);
  LOG.drift.ok = true;
  LOG.drift.recorded = data.phb;
  finish(0, "stamped");
}

if (!drift.ok) {
  reportDrift(drift, { warning: loop });
  if (!loop) finish(1, "handbook drift");
}

if (content) {
  console.log("\nContent rebuilt: the web app and the viewer are current (reload the browser tab); in Foundry,");
  console.log("sync the open world from Settings > STARWROUGHT > Sync content.");
  console.log(RESTART_FIRST);
} else if (equipmentOnly) {
  console.log("\nEquipment rebuilt from data/equipment.xlsx alone: the web app is current (reload the browser tab);");
  console.log("in Foundry, sync the open world from Settings > STARWROUGHT > Sync content.");
  console.log(RESTART_FIRST);
} else if (conditionsOnly) {
  console.log("\nConditions rebuilt from data/conditions.xlsx alone: the web app is current (reload the browser tab);");
  console.log("in Foundry, sync the open world from Settings > STARWROUGHT > Sync content, which reloads the");
  console.log("Conditions on every connected client.");
  console.log(RESTART_FIRST);
} else {
  console.log(`\nAll steps clean, and the repository is synced to PHB v${drift.recorded}.`);
}
finish(0, drift.ok ? "clean" : `clean (handbook drift, a warning in ${single ?? "content"} mode)`);
