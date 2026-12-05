/**
 * The Automation grammar (0.9.0; rulings 118 to 120).
 *
 * An Automation cell on a Talent sheet or an action sheet holds blocks in square brackets, in the
 * shape of Fantasy Grounds' PC feature automation (0.16.0, 0.17.0; AUTOMATION_GRAMMAR.md):
 *
 *   # a line beginning with # is a comment, and a blank line is nothing
 *   [TRAIT Human][SIZE Medium][SPEED 6][VIGOR 8]              feature blocks (./features.mjs)
 *   [EFFECT CHECK: 1 condition, aid; IF: RANK(Origin >= trained)]   an effect block (./effects.mjs)
 *   [AURA 15 allies; DEF: 1 situation; IF: SEEN]               a ring carrying its effect (0.18.0):
 *                                                              the ring is the effect's FOR
 *   CHECK: 1 condition, aid                                    a bare effect line: the custom
 *                                                              effects field's form only; refused
 *                                                              in a cell since 0.18.0
 *
 * This module reads the line structure and nothing else: it splits the blocks, names the kind
 * through the registry in ./kinds/index.mjs (a feature keyword, or an effect's tag), hands the
 * kind its arguments, and turns what comes back into rule data. It knows no kind's syntax. The
 * cell is data, not code: nothing here or anywhere generates JavaScript from a cell (ruling 118).
 * The 0.13.0 operator form (`bonus: +1, Condition, Aid, IF(Origin=Trained)`) is refused since
 * 0.17.0 with a message naming the document's map from each operator to its component.
 *
 * It is used in two places, with one parse (ruling 120). `assets/build_foundry.mjs` parses every
 * cell at build time, and a line that does not parse FAILS the build naming the Constellation, the
 * Talent and the line, as a bad Aura cell stops the converter's write; the client parses the same
 * text at runtime when a GM edits a world Item's textarea, where the same failure is an error
 * entry the Item sheet shows in red and the engine skips, never a throw. Both read the one
 * `parseAutomation` below, which is why it returns errors rather than throwing them. The converter
 * (`assets/xlsx_to_trees.py`) copies the cell's text through untouched, so Python and JavaScript
 * never hold two parsers.
 *
 * Messages are plain English for the build's console, not i18n keys: the sheet localizes its
 * labels around them (the "As read" list, the tag, the empty-list line) and prints a message as
 * the build would. A message names what a game designer can act on, in the cell.
 *
 * KEEP THIS MODULE FREE OF FOUNDRY GLOBALS AT MODULE SCOPE. The build imports it from plain Node,
 * as it imports module/config.mjs; a `game.` or `CONFIG.` reference outside a function body breaks
 * the content build. `assets/test_rules.mjs` imports it the same way.
 */

import { KIND_WORD, kindOf } from "./kinds/index.mjs";
import { RuleSyntaxError, isNotApplicable, CONDITION_ROW, CONDITION_ROW_TAGS } from "./syntax.mjs";
// 0.16.0: the two layers of the Fantasy Grounds shape (AUTOMATION_GRAMMAR.md sections 2 and 3).
import { isFeatureLine, readFeatureLine, FEATURE_KEYWORDS, FEATURE_KEYWORD_LIST, KEYWORD_AND_TAG } from "./features.mjs";
import { effectTagOf, readEffectLine, splitComponents, EFFECT_TAGS, COMPONENTS, componentAsBlock } from "./effects.mjs";
import { isBonusShape } from "./check.mjs";
import { noColon, notAnEffect, inBrackets, offRow, LIMIT_SLIP_OPENS } from "./limit.mjs";

/**
 * A line that READS on a Condition's row, for each tag that row alone reads. Asked of another
 * carrier when the tag was typed with nothing after it, so "write `[EFFECT COVER: ...]`" is
 * never said of a row where no such line reads (the review of 0.47.0).
 */
const ROW_ONLY_SAMPLES = Object.freeze({ cost: "1; IF: TRAIT(Concentrate)", cannot: "evade", must: "escape", cover: "+1" });

/**
 * The kind words of the 0.13.0 form (`kind: arg, arg, OP(...)`) that have no tag of their own in
 * the 0.16.0 shape. A line beginning with one, or a `mark:`, `reroll:` or `ignore:` line carrying
 * an operator call (`, IF(...)`, `, SEEN`), is the retired form, refused since 0.17.0 with
 * `LEGACY_REFUSAL`; through 0.16.0 it read with a warning. Only the operators the three surviving
 * tags could carry are looked for, each with its call parentheses or, for the two flag words
 * `SEEN` and `MARKED`, after a comma (0.18.1): the aura's old flag and `DIFFERENT` were never a tag line's
 * operators, and matching them refused a descriptor list that happened to end in such a word.
 */
export const LEGACY_WORDS = Object.freeze(["bonus", "grant", "aura", "prevent"]);
const LEGACY_OPERATOR = /(?:^|,)\s*(?:IF|FOR|WHILE|AGAINST|FIRST|ONCE|CLAIM)\s*\(|,\s*(?:SEEN|MARKED)\s*(?:,|$)/i;
export const LEGACY_REFUSAL = 'the 0.13.0 form ("bonus: +1, Condition, Aid, IF(...)") is retired since 0.17.0; AUTOMATION_GRAMMAR.md section 9 maps each operator to its component';

/** Does a tag line carry the 0.13.0 operators (`, IF(...)`, `, SEEN`) rather than components? */
function looksLegacy(args) {
  return !String(args ?? "").includes(";") && LEGACY_OPERATOR.test(String(args ?? ""));
}

/** The carrier whose Automation is typed bare, FG's Character Effects field: a custom effect row. */
const BARE_CARRIER = "effect";

// The registry's vocabulary, re-exported so a module that needs the grammar and the words needs
// one import. `registerKind` stays in the index: that is where a kind is registered. The error
// class and the two argument helpers live in ./syntax.mjs (0.10.1; the class alone since 0.10.0),
// which imports nothing, so a kind file imports them from there and closes no circle with this
// module; they are re-exported here for every other reader.
export { KIND_WORD, kindOf, knownKinds } from "./kinds/index.mjs";
export { RuleSyntaxError, splitArgs, keyValues, isNotApplicable, isNotApplicableCell } from "./syntax.mjs";

/** What the pipeline is told when a cell says "N/A" and carries rules as well (0.26.1). */
export const NOT_APPLICABLE_WITH_RULES = 'the cell says "no automation" (N/A) and also carries rules; the rules stand, so delete the N/A line, or the rules if the row needs none';

/**
 * The words a parsed rule reserves for the framework. A kind's `parse` returns its own data and
 * the grammar writes these over it, so a kind cannot rename a rule's kind or move it to another
 * line; `error` marks an entry that did not parse, so no kind's data may carry it either.
 */
export const RESERVED_WORDS = Object.freeze(["kind", "line", "text", "error"]);


/* -------------------------------------------- */

/**
 * Parse an Automation cell.
 *
 * Lines are split on `\r?\n` (Excel saves either) and trimmed; a blank line and a line beginning
 * with `#` are skipped and are never an error. So is a line that says only "no automation" (0.26.1;
 * `N/A`, `None`, a dash; `isNotApplicable` in ./syntax.mjs): the author's mark that the row was
 * looked at and needs none, never a rule and never a kind word nobody knows. A cell that carries
 * such a line AND rules is warned about once (`NOT_APPLICABLE_WITH_RULES`), and the rules stand.
 * On every other line the kind word is everything up
 * to the first `:` or whitespace, lower-cased, and the arguments are the rest with one optional
 * colon and the surrounding space removed. Line numbers count every line of the cell from 1,
 * blanks and comments included, so "line 3" is the third line the designer sees.
 *
 * A rule is `{ ...data, kind, line, text }`: whatever the kind's `parse` returned, then the
 * reserved words, which win. An error is `{ line, text, message }`; a warning (0.17.0) the same
 * shape for a line that reads but is on its way out (a bare effect line in a cell, an `[AURA ...]`
 * with the retired `visible`), which the pipeline and the build print and the client ignores. The
 * lists come back separately so the build can fail on `errors.length` and the client can store the
 * rules and the errors (through `ruleEntries`) and show them. Nothing in here throws for a cell's
 * sake: an unknown word, a kind that throws, a kind that returns something that is not an object,
 * all become error lines. A kind warns through `context.warn(message)`.
 *
 * @param {string} text                      The cell's text.
 * @param {object} [context]                 For messages and for the kind: `itemName`,
 *                                           `constellation`, `itemType`, `source`, as the caller has
 *                                           them. The grammar adds `line`, `text`, `kind` and `warn`.
 * @returns {{rules: object[], errors: Array<{line: number, text: string, message: string}>, warnings: Array<{line: number, text: string, message: string}>}}
 */
export function parseAutomation(text, context = {}) {
  const rules = [];
  const errors = [];
  const warnings = [];
  const lines = String(text ?? "").split(/\r?\n/);
  const bareIsTheForm = context?.itemType === BARE_CARRIER;
  // A LIMIT slip (`[LIMIT: round]`, `[EFFECT LIMIT: round]`, `limit: round`; 0.44.0) is told the
  // block only where the block reads, a Maneuver's own row. Any other carrier that names itself
  // is told where LIMIT goes there; a parse with no carrier named is taken for a Maneuver's row.
  const offManeuver = !!context?.itemType && (context.itemType !== "action");
  const limitSlip = message => (offManeuver && String(message).startsWith(LIMIT_SLIP_OPENS)) ? offRow(context.itemType) : message;
  const onConditionRow = context?.itemType === CONDITION_ROW;
  // The first line that says "no automation" (0.26.1), for the one warning below.
  let notApplicable = null;

  lines.forEach((raw, index) => {
    const line = index + 1;
    const trimmed = raw.trim();
    if (!trimmed || trimmed.startsWith("#")) return;
    // "N/A": the row needs no automation. Skipped as a comment is, before anything reads the line
    // as a kind word, an effect tag or a block.
    if (isNotApplicable(trimmed)) {
      notApplicable ??= { line, text: trimmed };
      return;
    }
    const warn = (message, text = trimmed) => warnings.push({ line, text, message });

    // An effect, from a block's inside or a bare line: the tag's kind reads it (./effects.mjs).
    // Inside an `[AURA ...; ...]` block (0.18.0) the ring is the FOR: `ring` is the parsed aura,
    // and the effect's recipients are whom the ring is about, within its range.
    // Why an effect line still does not read, or null when it does: the reader, the Condition's
    // row, an AURA block's ring and the tag's kind, storing nothing and warning of nothing. Asked
    // by the effect reader of a line it has mended (a comma before a component), so "write ..."
    // is said only of a line that reads (the review of 0.41.0).
    const whyNot = (effectText, ring = null) => {
      let kind = null;
      try {
        const effect = readEffectLine(effectText, { context, mended: true });
        if (onConditionRow && !CONDITION_ROW_TAGS.includes(effect.tag)) return `${effect.tag.toUpperCase()} is not read on a Condition's row yet`;
        if (ring) {
          if (effect.ops.for) return "the ring is the FOR: an effect inside [AURA ...] reaches whom the ring is about, within its range; drop the FOR";
          effect.ops.for = { who: ring.affects, range: ring.range };
        }
        kind = kindOf(effect.kind);
        kind.parse(splitLine(effectText).args, { ...context, line, text: effectText, kind: kind.id, form: "effect", effect, warn: () => {} });
        return null;
      } catch (error) {
        return kindFailure(kind, error);
      }
    };

    // "WRITE ..." IS SAID ONLY OF A LINE THAT READS (the reviews of 0.41.0 and 0.45.0). A slip
    // that is told its mended form (a lost colon, a lost EFFECT, lost brackets) has that form
    // read first, on this carrier: when it still does not read, the message shows it and says
    // why (`[EFFECT SPEED -N situation]` on a Condition's row, `must escape` on a Talent).
    const offer = (lead, cell, effectText, tail = "") => {
      const why = effectText ? whyNot(effectText) : null;
      return why ? `${lead}: that is ${cell}, which still does not read: ${why}` : `${lead}: write ${cell}${tail}`;
    };
    // A TAG WITH NOTHING AFTER IT (`[EFFECT COVER]`) has no line to read first, and was told to
    // write `[EFFECT COVER: ...]` on a row where no COVER line reads (the review of 0.47.0). For
    // the tags a Condition's row alone reads, a line of the tag that does read there is asked
    // of this carrier in its place, so a Maneuver's or a Talent's row is told why not.
    const sampleOf = tag => {
      const key = String(tag ?? "").toLowerCase();
      return (!onConditionRow && Object.hasOwn(ROW_ONLY_SAMPLES, key)) ? `${key.toUpperCase()}: ${ROW_ONLY_SAMPLES[key]}` : null;
    };
    // A BLOCK that is offered is read first too, on this carrier (`[RESOLVE dying]` reads on the
    // Dying row alone; 0.49.0): said to be written only when it reads, else shown with why not.
    const offerBlock = (lead, cell, verb = "write ") => {
      let failed = null;
      try {
        failed = parseAutomation(cell, context).errors[0]?.message ?? null;
      } catch {
        failed = null;
      }
      return failed ? `${lead}: that is \`${cell}\`, which still does not read: ${failed}` : `${lead}: ${verb}\`${cell}\``;
    };
    // A feature keyword wrapped in EFFECT is told its own block, read first as any offered line is.
    const asBlock = (keyword, args) => {
      const data = String(args ?? "").replace(/^:\s*/, "").trim();
      const lead = `${keyword} is a block of its own, not an effect`;
      // RESOLVE with nothing after it (the review of 0.49.0): the empty block is asked of this
      // carrier, whose refusal says which words read here (on a Condition's row, that row's own).
      if (!data) return (keyword === "RESOLVE") ? offerBlock(lead, "[RESOLVE]") : `${lead}: write \`[${keyword} ...]\``;
      return offerBlock(lead, `[${keyword} ${data}]`);
    };

    const parseEffect = (effectText, blockText, extra = {}, ring = null) => {
      let effect;
      try {
        effect = readEffectLine(effectText, { context, written: blockText, stillWrong: mendedLine => whyNot(mendedLine, ring) });
        // A Condition's row (0.33.0): the tags `CONDITION_ROW_TAGS` lists and no other yet
        // (bonuses and penalties; since then IMMUNE, COST and CANNOT). Each other word comes
        // with the release that gives it a meaning there.
        if (onConditionRow && !CONDITION_ROW_TAGS.includes(effect.tag)) {
          throw new RuleSyntaxError(`${effect.tag.toUpperCase()} is not read on a Condition's row yet: a Condition's lines are ${CONDITION_ROW_TAGS.map(t => t.toUpperCase()).join(", ")}`);
        }
        if (ring) {
          if (effect.ops.for) throw new RuleSyntaxError("the ring is the FOR: an effect inside [AURA ...] reaches whom the ring is about, within its range; drop the FOR");
          effect.ops.for = { who: ring.affects, range: ring.range };
        }
      } catch (error) {
        errors.push({ line, text: blockText, message: kindFailure(null, error) });
        return;
      }
      const kind = kindOf(effect.kind);
      let data;
      try {
        data = kind.parse(splitLine(effectText).args, { ...context, line, text: blockText, kind: kind.id, form: "effect", effect, warn });
      } catch (error) {
        errors.push({ line, text: blockText, message: kindFailure(kind, error) });
        return;
      }
      store(kind, data, blockText, extra);
    };

    // One parsed block or line into the lists: the kind's data checked, the reserved words written.
    const store = (kind, data, text, extra = {}) => {
      if (data == null) data = {};
      if ((typeof data !== "object") || Array.isArray(data)) {
        errors.push({
          line, text,
          message: `the "${kind.id}" kind returned ${Array.isArray(data) ? "an array" : `a ${typeof data}`} for this line, not an object (a bug in the kind, not in the cell)`
        });
        return;
      }
      // The rule is stored on the Item and travels through the pack sources, Sync content and the
      // database as JSON, so it must BE plain data: a kind that returns NaN, a function, a Date or
      // a cycle has a bug, and it is reported here rather than failing later in a write (0.10.1).
      const stored = plainData(data);
      if (stored.problem) {
        errors.push({
          line, text,
          message: `the "${kind.id}" kind returned data that cannot be stored (${stored.problem}) (a bug in the kind, not in the cell)`
        });
        return;
      }
      // The reserved words are the framework's: a kind's data cannot rename the rule's kind, move
      // it to another line or, by carrying `error`, have a parsed rule filed as one that did not parse.
      const own = stored.value;
      for (const word of RESERVED_WORDS) delete own[word];
      rules.push({ ...own, ...extra, kind: kind.id, line, text });
    };

    // A bracketed line (0.16.0): blocks, each its own rule under the block's text; an `[EFFECT ...]`
    // block (0.17.0) is an effect line in FG's own wrapper.
    if (isFeatureLine(trimmed)) {
      let blocks;
      try {
        blocks = readFeatureLine(trimmed);
      } catch (error) {
        // An effect written as a block of its own carries the line it would be (./features.mjs,
        // `effectSlip`): read here, on this carrier, before the author is told to write it.
        const slip = (error instanceof RuleSyntaxError) ? error.offer : null;
        // A block written with a stray colon carries the block it would be (`[RESOLVE: dying]`, 0.49.0).
        const asked = (error instanceof RuleSyntaxError) ? error.block : null;
        errors.push({
          line, text: trimmed,
          message: slip ? offer(slip.lead, slip.cell, slip.effect, slip.tail) : asked ? offerBlock(asked.lead, asked.cell) : limitSlip(kindFailure(null, error))
        });
        return;
      }
      for (const block of blocks) {
        if (block.effect) {
          if (!effectTagOf(block.data)) {
            // A feature keyword wrapped in EFFECT (`[EFFECT VISIBLE: prone]`, 0.28.0) is told its
            // own block rather than the list of tags, none of which it is.
            const inner = splitLine(block.data);
            const keyword = FEATURE_KEYWORD_LIST.find(k => (k !== "EFFECT") && (k.toLowerCase() === inner.word));
            // CHECK is both a block and a tag (0.34.0): `[EFFECT CHECK 1 condition, aid]` is the
            // bonus with its colon lost, and is told the colon, not the block.
            // INIT is both too since 0.41.0 (`[INIT OPTION Endure]` and the bonus to Initiative).
            // SPEED is both as well (`[SPEED 6]` and the bonus to Speed): any keyword that is also
            // a tag is told the colon when what follows is a bonus (the review of 0.45.0:
            // `[EFFECT SPEED -N situation]` was told to write a `[SPEED ...]` block that reads nowhere).
            const bonus = !!keyword && Object.hasOwn(EFFECT_TAGS, keyword.toLowerCase()) && isBonusShape(inner.args);
            // Any other tag with its colon lost (`[EFFECT SKILL 1 situation]`, `[EFFECT IMMUNE
            // prone]`; the review of 0.36.0) is told the colon too, not the list of tags.
            const tagWord = (!keyword && Object.hasOwn(EFFECT_TAGS, inner.word)) ? inner.word.toUpperCase() : null;
            // A COMPONENT written as a line of its own (`[EFFECT UNTIL: each round -1]`, the
            // review of 0.39.0): told where it goes, not the list of tags.
            const component = (!keyword && !tagWord && COMPONENTS.includes(inner.word.toUpperCase())) ? inner.word.toUpperCase() : null;
            errors.push({
              line, text: block.text,
              // `[EFFECT LIMIT: round]` (0.44.0): LIMIT is a block and a component both. Wrapped in
              // EFFECT with no effect to follow, it is the row's own limit, and is told the block:
              // of the colon when one was typed, else as any keyword wrapped in EFFECT is told.
              message: component ? componentAsBlock(component) : (keyword === "LIMIT") ? limitSlip(/^\s*limit\s*:/i.test(block.data) ? noColon(inner.args) : notAnEffect(inner.args)) : bonus
                ? offer(`${keyword} is an effect tag and takes a colon`, `\`[EFFECT ${keyword}: ${inner.args}]\``, `${keyword}: ${inner.args}`)
                : keyword
                  ? asBlock(keyword, inner.args)
                  : tagWord
                    ? offer(`${tagWord} is an effect tag and takes a colon`, `\`[EFFECT ${tagWord}: ${inner.args || "..."}]\``, inner.args ? `${tagWord}: ${inner.args}` : sampleOf(tagWord))
                    : `EFFECT wraps an effect line, \`[EFFECT <tag>: ...]\`: ${tagList()}`
            });
          } else if (looksLegacy(splitLine(block.data).args)) {
            errors.push({ line, text: block.text, message: LEGACY_REFUSAL });
          } else {
            parseEffect(block.data, block.text);
          }
          continue;
        }
        const kind = kindOf(block.kind);
        if (!kind) {
          errors.push({ line, text: block.text, message: `the "${block.kind}" kind is not registered (a bug in the kinds, not in the cell)` });
          continue;
        }
        // A Condition's row carries effect lines alone (0.33.0): a feature block says what owning
        // a Talent makes a character, and a Condition is owned by nobody. THE ONE BLOCK IT READS
        // IS `[RESOLVE ...]` (0.49.0; ruling 561), on the row of a Condition the system's own code
        // runs: the kind holds the word to the row's own Condition (./kinds/resolve.mjs).
        if (onConditionRow && (kind.id !== "resolve")) {
          // A TAG THIS ROW READS that is a feature keyword too (`[SPEED -N condition]`, `[CHECK -N
          // condition]`; the review of 0.49.0): the line that lost its EFFECT and its colon is told
          // them, as `[DEF -N condition]` is, and is read on this row before it is offered.
          const word = String(block.keyword ?? "").toLowerCase();
          const lost = CONDITION_ROW_TAGS.includes(word) && Object.hasOwn(EFFECT_TAGS, word) && isBonusShape(block.data);
          const data = String(block.data ?? "").replace(/^:\s*/, "");
          errors.push({
            line, text: block.text,
            message: lost
              ? offer(`"${word.toUpperCase()}" is an effect tag, and an effect goes in an EFFECT block with a colon after the tag`, `\`[EFFECT ${word.toUpperCase()}: ${data}]\``, `${word.toUpperCase()}: ${data}`)
              : `a Condition's row takes \`[EFFECT ...]\` lines (${CONDITION_ROW_TAGS.map(t => t.toUpperCase()).join(", ")}) and, for a Condition the system runs, its own \`[RESOLVE ...]\` block; this block is not read on a Condition's row yet`
          });
          continue;
        }
        // An aura block may carry its effect after a semicolon (0.18.0; Mike: "the Effects should
        // be within the AURA's brackets"): `[AURA 15 allies; DEF: 1 situation; IF: SEEN]`. The ring
        // is parsed first; the rest is an effect line whose FOR is the ring.
        let blockData = block.data;
        let effectText = null;
        if ((kind.id === "aura") && block.data.includes(";")) {
          let parts;
          try {
            parts = splitComponents(block.data);
          } catch (error) {
            errors.push({ line, text: block.text, message: kindFailure(null, error) });
            continue;
          }
          blockData = parts[0] ?? "";
          effectText = parts.slice(1).join("; ");
        }
        let data;
        try {
          data = kind.parse(blockData, { ...context, line, text: block.text, kind: kind.id, form: "feature", block, warn: message => warn(message, block.text) });
        } catch (error) {
          errors.push({ line, text: block.text, message: kindFailure(kind, error) });
          continue;
        }
        store(kind, data, block.text);
        if (effectText !== null) {
          if (!effectTagOf(effectText)) {
            errors.push({ line, text: block.text, message: `after the ring, an AURA block carries one effect, \`[AURA <N> <who>; <tag>: ...]\`: ${tagList()}` });
          } else {
            parseEffect(effectText, block.text, {}, data);
          }
        }
      }
      return;
    }

    // A bare effect line is the custom effects field's form (FG's Character Effects string); in a
    // cell it is refused since 0.18.0 (it read with a warning through 0.17.0). A tag line carrying
    // the 0.13.0 operators is the retired form.
    const { word, args } = splitLine(trimmed);
    const tag = effectTagOf(trimmed);
    if (tag && looksLegacy(args)) {
      errors.push({ line, text: trimmed, message: LEGACY_REFUSAL });
      return;
    }
    if (tag) {
      if (bareIsTheForm) parseEffect(trimmed, trimmed);
      else errors.push({ line, text: trimmed, message: offer("an effect line in a cell is written in brackets", `"[EFFECT ${trimmed}]"`, trimmed) });
      return;
    }

    // Nothing answers to the line: the retired form, or a word nobody knows.
    if (!word) {
      errors.push({ line, text: trimmed, message: "this line has no tag: an effect is written `[EFFECT TAG: value type, descriptors; IF: ...]` and a feature `[KEYWORD data]`" });
      return;
    }
    if (LEGACY_WORDS.includes(word)) {
      errors.push({ line, text: trimmed, message: LEGACY_REFUSAL });
      return;
    }
    // A feature keyword typed as a line (`trait: Human`): never the 0.13.0 form, just unbracketed.
    // (`check 1 condition, aid` is the bonus's tag with its colon lost, not the CHECK block: 0.34.0.)
    // (`init 1 situation` likewise, since 0.41.0 made INIT a block as well as a tag.)
    const keyword = FEATURE_KEYWORD_LIST.find(k => (k.toLowerCase() === word) && !(KEYWORD_AND_TAG.includes(k.toLowerCase()) && isBonusShape(args)));
    // An effect kind's own id typed as a line (`substitute: Presence, Origin, aid`; 0.21.0): the
    // kind is read through its tag, so the message names the tag and not a block that does not
    // exist. `bonus` and `prevent` never reach here (the retired form, above), and `mark`, `reroll`
    // and `ignore` are their own tags, so they are told the same thing in their own word.
    // A tag typed without its colon (`use Presence, Origin, aid`) is told about the colon.
    const named = keyword ? null : kindOf(word);
    const tagWord = (!keyword && Object.hasOwn(EFFECT_TAGS, word)) ? word : null;
    const tagOfKind = tagWord ?? (named ? Object.keys(EFFECT_TAGS).find(t => EFFECT_TAGS[t] === named.id) : null);
    if (tagOfKind) {
      const TAG = tagOfKind.toUpperCase();
      const written = bareIsTheForm ? `\`${TAG}: ${args || "..."}\`` : `\`[EFFECT ${TAG}: ${args || "..."}]\``;
      errors.push({
        line, text: trimmed,
        message: offer(tagWord ? `${TAG} is an effect tag and takes a colon` : `"${word}" is the kind's name, and its tag is ${TAG}`,
          written, args ? `${TAG}: ${args}` : sampleOf(TAG))
      });
      return;
    }
    if (keyword || named) {
      // A feature kind's own id typed as a line (`initiative: OPTION Endure`; the review of
      // 0.41.0): the block is written with the kind's KEYWORD, which is not always its id.
      const ofKind = named ? Object.keys(FEATURE_KEYWORDS).find(k => FEATURE_KEYWORDS[k] === named.id) : null;
      const shown = keyword ?? (ofKind ?? word).toUpperCase();
      // INIT and CHECK are tags as well: a bonus written under the kind's name is told the tag.
      if (!keyword && ofKind && KEYWORD_AND_TAG.includes(ofKind) && isBonusShape(args)) {
        const data = args.replace(/^:\s*/, "");
        errors.push({ line, text: trimmed, message: offer(`${shown} is an effect tag and takes a colon`, bareIsTheForm ? `\`${shown}: ${data}\`` : `\`[EFFECT ${shown}: ${data}]\``, data ? `${shown}: ${data}` : null) });
        return;
      }
      // `limit: round` with no brackets (0.44.0): told the block that reads, never `[LIMIT : round]`.
      if (shown === "LIMIT") {
        errors.push({ line, text: trimmed, message: limitSlip(inBrackets(args)) });
        return;
      }
      // `resolve: dying` (0.49.0): the block reads on one row alone (a Maneuver's, a Talent's, a
      // Condition's own), so it is read here first and shown with why not when it does not.
      // With nothing after the word (the review) the empty block is asked of this carrier, whose
      // refusal names the words that read here.
      if (shown === "RESOLVE") {
        errors.push({ line, text: trimmed, message: offerBlock("RESOLVE is a feature and is written in brackets", args ? `[RESOLVE ${args}]` : "[RESOLVE]", "") });
        return;
      }
      errors.push({ line, text: trimmed, message: `${shown} is a feature and is written in brackets: \`[${shown} ${args || "..."}]\`` });
      return;
    }
    errors.push({ line, text: trimmed, message: unknownKindMessage(word) });
  });

  // A cell cannot both need no automation and carry some: the likeliest slip is an N/A left behind
  // when the rules were written. The rules stand; the pipeline says so once.
  // On a Condition's row the `[RESOLVE ...]` block is a marker and no rule (0.49.0, the review):
  // `N/A` beside it says the row carries no LINES, which is what the ten the system alone runs do.
  const marker = rule => (context?.itemType === CONDITION_ROW) && (rule?.kind === "resolve");
  if (notApplicable && rules.some(rule => !marker(rule))) {
    warnings.push({ line: notApplicable.line, text: notApplicable.text, message: NOT_APPLICABLE_WITH_RULES });
  }

  return { rules, errors, warnings };
}

/** The effect tags, upper-cased and joined, for messages. */
function tagList() {
  return Object.keys(EFFECT_TAGS).map(t => t.toUpperCase()).join(", ");
}

/**
 * The kind word and the arguments of one trimmed, non-blank, non-comment line. A line that begins
 * with a colon or has nothing before its first colon has no word.
 * @param {string} trimmed
 * @returns {{word: string, args: string}}
 */
function splitLine(trimmed) {
  const match = trimmed.match(/^([^:\s]+)\s*:?\s*([\s\S]*)$/);
  if (!match) return { word: "", args: trimmed.replace(/^:\s*/, "") };
  return { word: match[1].toLowerCase(), args: match[2].trim() };
}

/**
 * The message for a word no kind answers to. With the registry empty it says so, since "known
 * kinds:" followed by nothing would read as a bug; a word that is not even shaped like a kind word
 * gets the shape too, because `15 ft allies` on a line of its own is the likeliest slip.
 * @param {string} word
 * @returns {string}
 */
function unknownKindMessage(word) {
  const keywords = FEATURE_KEYWORD_LIST.join(", ");
  let message = `unknown rule kind "${word}" (an effect begins with a tag: ${tagList()}, in brackets as [EFFECT ...]; a feature is a bracketed block: ${keywords}, or [<Constellation> trained])`;
  if (!KIND_WORD.test(word) && !/^[A-Za-z]+$/.test(word)) message += "; a line begins with its tag or kind word, letters only, then a colon";
  return message;
}

/**
 * A kind's throw as an error message. A RuleSyntaxError is the designer's: its message stands as
 * written. Anything else is the kind's own failure and is labelled as such, so the line in the
 * build log points at the file to fix rather than at the cell. With no kind (the line readers
 * threw before a kind was named) a non-syntax error is the grammar's own.
 * @param {import("./kinds/index.mjs").RuleKind|null} kind
 * @param {unknown} error
 * @returns {string}
 */
function kindFailure(kind, error) {
  if ((error instanceof RuleSyntaxError) || (error?.name === "RuleSyntaxError")) return String(error.message);
  const detail = (error && (typeof error === "object") && ("message" in error)) ? error.message : String(error);
  return kind
    ? `the "${kind.id}" kind could not read this line: ${detail} (a bug in the kind, not in the cell)`
    : `the grammar could not read this line: ${detail} (a bug in the grammar, not in the cell)`;
}

/* -------------------------------------------- */

/**
 * The entries an Item stores in `system.rules`, from a parse: the parsed rules as they are and
 * each error as `{ error, line, text }`, the whole in line order. The build never stores an error
 * (it fails instead); the client does, when a GM edits a world Item's textarea, so the text always
 * saves, the sheet shows what is wrong and the engine skips it (ruling 118).
 * @param {{rules: object[], errors: Array<{line: number, text: string, message: string}>}} parsed
 * @returns {object[]}
 */
export function ruleEntries(parsed) {
  const entries = [
    ...(parsed?.rules ?? []),
    ...(parsed?.errors ?? []).map(e => ({ error: e.message, line: e.line, text: e.text }))
  ];
  return entries.sort((a, b) => (a.line ?? 0) - (b.line ?? 0));
}

/**
 * One short line for the Item sheet: the kind's `summary` of a parsed rule, the message of an
 * error entry, or "unknown rule kind" for a rule whose kind is no longer registered (a world Item
 * built against a kind since renamed). A kind's `summary` that throws falls back to the rule's
 * text, so a sheet never fails to render over a summary.
 * @param {object} rule  An entry of `system.rules`.
 * @returns {string}
 */
export function summarize(rule) {
  if (!rule || (typeof rule !== "object")) return "";
  if (rule.error) return String(rule.error);
  const kind = kindOf(rule.kind);
  if (!kind) return rule.kind ? `unknown rule kind "${rule.kind}"` : "unknown rule kind";
  try {
    const summary = kind.summary(rule);
    return (summary == null) ? String(rule.text ?? "") : String(summary);
  } catch {
    return String(rule.text ?? rule.kind);
  }
}

/* -------------------------------------------- */
/*  Plain data                                  */
/* -------------------------------------------- */

/**
 * The plain-data copy of what a kind's `parse` returned, or the first reason it is not plain data.
 * Plain data is what JSON carries: null, booleans, finite numbers, strings, arrays of plain data,
 * and objects with no prototype but Object's whose values are plain data. A property whose value
 * is `undefined` is left out, as JSON leaves it out (`{ when: cond ? x : undefined }` is a fair
 * idiom in a kind); NaN and Infinity, a function, a symbol, a bigint, a Date, a Map, a Set, a
 * class instance, or a cycle is a problem, named with its path. The copy is what the grammar
 * stores, so a stored rule always equals its own JSON image.
 * @param {object} data
 * @returns {{value: object, problem: null} | {value: null, problem: string}}
 */
function plainData(data) {
  const seen = new Set();
  const walk = (value, path) => {
    if (value === null) return { value: null };
    const type = typeof value;
    if (type === "string" || type === "boolean") return { value };
    if (type === "number") {
      return Number.isFinite(value) ? { value } : { problem: `${path} is ${String(value)}` };
    }
    if (type === "undefined") return { skip: true };
    if (type !== "object") return { problem: `${path} is a ${type}` };
    if (seen.has(value)) return { problem: `${path} refers back to itself` };
    seen.add(value);
    try {
      if (Array.isArray(value)) {
        const out = [];
        for (let i = 0; i < value.length; i++) {
          const item = walk(value[i], `${path}[${i}]`);
          if (item.problem) return item;
          out.push(item.skip ? null : item.value);
        }
        return { value: out };
      }
      const proto = Object.getPrototypeOf(value);
      if ((proto !== Object.prototype) && (proto !== null)) {
        return { problem: `${path} is a ${value.constructor?.name ?? "non-plain object"}, not a plain object` };
      }
      const out = {};
      for (const [key, inner] of Object.entries(value)) {
        const item = walk(inner, path === "data" ? key : `${path}.${key}`);
        if (item.problem) return item;
        if (!item.skip) out[key] = item.value;
      }
      return { value: out };
    } finally {
      seen.delete(value);
    }
  };
  const result = walk(data, "data");
  return result.problem ? { value: null, problem: result.problem } : { value: result.value, problem: null };
}
