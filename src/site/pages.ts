/*
 * Seiten auf GitHub Pages: Startseite und je Analysesprache eine Seite mit Formeln, Zählregeln,
 * Abkürzungen, allen Stil-Listen und den Testtexten (Referenzwert und Wert des Add-ins).
 * Rein: bekommt Profile und Fixture-Daten, liefert HTML. Dateien liest und schreibt generate.ts.
 *
 * Adressen (relativ zur Wurzel der Seite):
 *   de: index.html, sprachen/<code>.html – en: en/index.html, en/languages/<code>.html
 */

import { posix } from "path";
import { analyzeText, countWordSyllables } from "../analysis";
import { AVAILABLE_LANGUAGES, getProfile } from "../analysis/languages";
import type {
  FormulaDefinition,
  FormulaFormatter,
  LanguageCode,
  LanguageProfile,
  LocalizedText,
  TextStatistics,
  UiLanguage,
} from "../analysis/languages/types";
import { ovix } from "../analysis/formulas";
import { tokenize } from "../analysis/tokenize";
import { messagesFor } from "../i18n";
import { FIXTURE_FORMULA_KEYS, LANGUAGE_NOTES, UI, type SiteText } from "./content";
import { CHECKER_CSP, checkerBody, checkerHead } from "./checker";
import { esc, page } from "./html";
import { OBSIDIAN_BODY } from "./obsidian";
import { START_BODY } from "./start";

export const UI_LANGUAGES: readonly UiLanguage[] = ["de", "en"];

/** Pfad einer Seite relativ zur Wurzel; ohne `code` die Startseite. */
export function sitePath(ui: UiLanguage, code?: LanguageCode): string {
  if (ui === "de") return code ? `sprachen/${code}.html` : "index.html";
  return code ? `en/languages/${code}.html` : "en/index.html";
}

/** Pfad der Seite zum Obsidian-Plugin relativ zur Wurzel. */
export function obsidianPath(ui: UiLanguage): string {
  return ui === "de" ? "obsidian.html" : "en/obsidian.html";
}

/** Pfad der Seite zum Prüfen im Browser relativ zur Wurzel. */
export function checkerPath(ui: UiLanguage): string {
  return ui === "de" ? "pruefen.html" : "en/check.html";
}

/** Relativer Link von einer Seite zu einer anderen (beide relativ zur Wurzel). */
function link(from: string, to: string): string {
  return posix.relative(posix.dirname(from), to);
}

/** Weg von einer Seite zurück zur Wurzel („“, „../“, „../../“). */
function rootOf(path: string): string {
  return "../".repeat(path.split("/").length - 1);
}

/** Ein Testtext mit seinen Referenzwerten (tests/fixtures/<code>/). */
export interface Fixture {
  name: string;
  text: string;
  expected: Record<string, unknown>;
}

export interface FixtureSet {
  /** Toleranz für Indizes und Durchschnitte (aus _info.toleranz.indizes, sonst 0,05). */
  tolerance: number;
  texts: Fixture[];
  /** Erwartete Silben je Wort (syllables-expected-<code>.json). */
  syllables: Record<string, number>;
}

// ---------------------------------------------------------------------------
// Zahlen

function numberFormat(ui: UiLanguage, decimals: number): (v: number) => string {
  const f = new Intl.NumberFormat(UI[ui].locale, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  return (v) => f.format(v).replace(/^-/, "−");
}

function decimalsOf(v: number): number {
  return (String(v).split(".")[1] ?? "").length;
}

function formatter(ui: UiLanguage): FormulaFormatter {
  return {
    ui,
    coefficient: (v) => numberFormat(ui, decimalsOf(v))(v),
    number: (v, d) => numberFormat(ui, d)(v),
  };
}

/** Wert mit so vielen Nachkommastellen wie nötig, höchstens einer (Grenzen der Einordnung). */
function bound(ui: UiLanguage, v: number): string {
  return numberFormat(ui, Number.isInteger(Math.round(v * 10) / 10) ? 0 : 1)(v);
}

function collator(code: string): Intl.Collator {
  return new Intl.Collator(code);
}

function sorted(words: Iterable<string>, code: string): string[] {
  return [...new Set(words)].sort(collator(code).compare);
}

// ---------------------------------------------------------------------------
// Bausteine

function nav(ui: UiLanguage, path: string, otherPath: string, back: boolean): string {
  const t = UI[ui];
  const other: UiLanguage = ui === "de" ? "en" : "de";
  const left = back
    ? `<a href="${link(path, sitePath(ui))}">${t.backToIndex}</a>`
    : "<span></span>";
  return `<nav class="top">${left}<a href="${link(path, otherPath)}" hreflang="${other}" lang="${other}">${t.otherLanguage}</a></nav>`;
}

function header(root: string, title: string, subtitle: string): string {
  return `<header><img src="${root}assets/icon-80.png" alt="" /><div><h1>${esc(title)}</h1><p class="subtitle">${esc(subtitle)}</p></div></header>`;
}

function footer(ui: UiLanguage, path: string, back: boolean): string {
  const t = UI[ui];
  const backLink = back ? `<p><a href="${link(path, sitePath(ui))}">${t.backToIndex}</a></p>` : "";
  return `${backLink}<footer><p>${t.footer}</p></footer>`;
}

/** Wortliste als Fließtext; lange Listen aufklappbar. */
function wordList(title: string, words: readonly string[], code: string, t: SiteText): string {
  const list = sorted(words, code);
  const body = `<p class="words" lang="${code}">${list.map(esc).join(", ")}</p>`;
  if (list.length <= 40) return `<h4>${esc(title)}</h4>${body}`;
  return `<details><summary>${esc(title)} <span class="muted">(${t.count(list.length)})</span></summary>${body}</details>`;
}

function mapList(
  title: string,
  map: ReadonlyMap<string, ReadonlySet<string>>,
  code: string
): string {
  const items = sorted(map.keys(), code).map(
    (k) =>
      `<li><span lang="${code}">${esc(k)}</span>: <span lang="${code}">${sorted(map.get(k)!, code).map(esc).join(", ")}</span></li>`
  );
  return `<h4>${esc(title)}</h4><ul>${items.join("")}</ul>`;
}

function ok(match: boolean): string {
  return match ? `<span class="ok">✓</span>` : `<span class="fail">✗</span>`;
}

// ---------------------------------------------------------------------------
// Formeln

const ZERO_STATS: TextStatistics = {
  sentences: 0,
  words: 0,
  syllables: 0,
  letters: 0,
  longWords: 0,
  polysyllables: 0,
  monosyllables: 0,
  fourPlusSyllableWords: 0,
  wordTypes: 0,
  avgSentenceLength: 0,
  avgSyllablesPerWord: 0,
  longWordShare: 0,
  polysyllableShare: 0,
  monosyllableShare: 0,
};

/**
 * Stufen der Einordnung, abgetastet in Schritten von 0,1 (wie der angezeigte Wert).
 * Mehr als 8 Stufen (z. B. „≈ Schulstufe N“) zeigen ein Beispiel statt einer Liste.
 */
function levelBands(f: FormulaDefinition, ui: UiLanguage): string {
  const t = UI[ui];
  const min = f.clamp?.min ?? 0;
  const max = f.clamp?.max ?? 100;
  const bands: { from: number; text: string }[] = [];
  for (let i = Math.round(min * 10); i <= Math.round(max * 10); i++) {
    const v = i / 10;
    const text = f.level(v)[ui];
    if (bands.length === 0 || bands[bands.length - 1].text !== text) bands.push({ from: v, text });
  }
  if (bands.length > 8) {
    return [6, 12].map((v) => esc(t.levelExample(bound(ui, v), f.level(v)[ui]))).join("; ");
  }
  if (bands.length === 1) return esc(bands[0].text);
  const items = bands.map((b, i) => {
    const next = bands[i + 1];
    const range =
      i === 0
        ? t.levelBelow(bound(ui, next.from))
        : next
          ? t.levelBetween(bound(ui, b.from), bound(ui, next.from))
          : t.levelFrom(bound(ui, b.from));
    return `<li>${esc(range)}: ${esc(b.text)}</li>`;
  });
  return `<ul>${items.join("")}</ul>`;
}

function statusText(f: FormulaDefinition, t: SiteText): string {
  if (f.status === "unverified") return t.unverified;
  if (f.ratingStatus === "unverified") {
    return f.trafficStatus === "verified" ? t.levelsUnverified : t.ratingUnverified;
  }
  return t.verified;
}

function formulaCard(
  f: FormulaDefinition,
  ui: UiLanguage,
  kind: string,
  extra: { explanation?: LocalizedText; tooltip?: LocalizedText; title?: LocalizedText }
): string {
  const t = UI[ui];
  const fmt = formatter(ui);
  const formula = f.describe(
    ZERO_STATS,
    { value: 0, unclampedValue: 0, traffic: null },
    fmt
  ).formula;
  const clamp = f.clamp
    ? t.clampText(fmt.number(f.clamp.min, 0), fmt.number(f.clamp.max, 0))
    : t.noClamp;
  const direction = f.neutralInComparison
    ? t.neutral
    : f.easier === "higher"
      ? t.higherEasier
      : t.lowerEasier;
  const traffic = f.traffic
    ? (f.easier === "higher" ? t.trafficHigher : t.trafficLower)(
        bound(ui, f.traffic.lower),
        bound(ui, f.traffic.upper)
      )
    : t.noTraffic;
  const rows: [string, string][] = [
    [t.formula, `<span class="formula">${esc(formula)}</span>`],
    [t.source, esc(f.source)],
    [t.status, esc(statusText(f, t))],
    [t.range, esc(clamp)],
    [t.direction, esc(direction)],
    [t.traffic, esc(traffic)],
    [t.levels, levelBands(f, ui)],
  ];
  if (extra.explanation) rows.push([t.explanation, esc(extra.explanation[ui])]);
  if (extra.tooltip) rows.push([t.tooltip, esc(extra.tooltip[ui])]);
  const title = (extra.title ?? f.title)[ui];
  return `<div class="card" id="formula-${esc(f.id)}"><h3>${esc(title)}</h3><p class="muted">${esc(kind)}</p><dl>${rows
    .map(([k, v]) => `<dt>${esc(k)}</dt><dd>${v}</dd>`)
    .join("")}</dl></div>`;
}

function formulasSection(p: LanguageProfile, ui: UiLanguage): string {
  const t = UI[ui];
  const shown = new Set<string>();
  const parts = p.cards.map((card) => {
    if (card.kind === "hint") {
      return `<div class="card"><h3>${esc(card.title[ui])}</h3><p class="muted">${esc(t.hintCard)}</p><p>${esc(card.text[ui])}</p></div>`;
    }
    shown.add(card.formula);
    const f = p.formulas.find((x) => x.id === card.formula)!;
    return formulaCard(f, ui, t.card, card);
  });
  for (const f of p.formulas) {
    if (!shown.has(f.id)) parts.push(formulaCard(f, ui, t.detailsOnly, {}));
  }
  const short = p.shortTextNote ? `${t.shortTextBase} ${p.shortTextNote[ui]}` : t.shortTextBase;
  return `<h2 id="formulas">${esc(t.sections.formulas)}</h2>${parts.join("")}
<h3>${esc(t.legend)}</h3><p>${esc(p.formulaLegend[ui])}</p>
<h3>${esc(t.shortText)}</h3><p>${esc(short)}</p>`;
}

// ---------------------------------------------------------------------------
// Zählregeln und Abkürzungen

function chars(s: string): string {
  return [...s].map((c) => `<code>${esc(c)}</code>`).join(" ");
}

function countingSection(p: LanguageProfile, ui: UiLanguage): string {
  const t = UI[ui];
  const r = p.text;
  const notes = LANGUAGE_NOTES[p.code];
  const sentence = [
    t.sentencesText,
    r.ordinalDot ? t.ordinalOn : t.ordinalOff,
    r.dialogueDash ? t.dialogueDashOn : "",
  ]
    .filter(Boolean)
    .map(esc)
    .join(" ");
  const opening = r.sentenceStartChars + r.openingQuotes;
  return `<h2 id="counting">${esc(t.sections.counting)}</h2>
<h3>${esc(t.words)}</h3><p>${esc(t.wordsText)} ${esc(r.apostrophe === "joins" ? t.apostropheJoins : t.apostropheSplits)}</p>
<h3>${esc(t.sentences)}</h3><p>${sentence}</p>
<ul><li>${esc(t.openingQuotes)}: ${chars(opening)}</li><li>${esc(t.closingQuotes)}: ${chars(r.closingQuotes)}</li></ul>
<h3>${esc(t.syllables)}</h3><p>${notes.syllables[ui]}</p>
<h3>${esc(t.limits)}</h3><ul>${notes.limits.map((l) => `<li>${l[ui]}</li>`).join("")}</ul>`;
}

/** Schreibweise im Abkürzungsset: kleingeschrieben, ohne Leerzeichen und Schlusspunkt. */
function abbreviationKey(spelling: string): string {
  return spelling.toLowerCase().replace(/\s+/g, "").replace(/\.$/, "");
}

function abbreviationsSection(p: LanguageProfile, ui: UiLanguage): string {
  const t = UI[ui];
  const words = p.text.abbreviationWords ?? new Map<string, number>();
  const trailing = p.text.trailingAbbreviations ?? new Set<string>();
  const rows = [...words].map(
    ([spelling, syllables]) =>
      `<tr><td lang="${p.code}">${esc(spelling)}</td><td class="num">${syllables}</td><td>${esc(trailing.has(spelling) ? t.trailing : t.leading)}</td></tr>`
  );
  const table = rows.length
    ? `<table><thead><tr><th scope="col">${esc(t.abbreviation)}</th><th scope="col">${esc(t.syllablesCol)}</th><th scope="col">${esc(t.kind)}</th></tr></thead><tbody>${rows.join("")}</tbody></table>`
    : `<p>${esc(t.noAbbreviationWords)}</p>`;
  const known = new Set([...words.keys()].map(abbreviationKey));
  const others = [...p.text.abbreviations].filter((a) => !known.has(a)).map((a) => `${a}.`);
  const otherList = others.length ? wordList(t.otherAbbreviations, others, p.code, t) : "";
  return `<h2 id="abbreviations">${esc(t.sections.abbreviations)}</h2><p>${esc(t.abbreviationsIntro)}</p>${table}${otherList}`;
}

// ---------------------------------------------------------------------------
// Stil-Hinweise

function styleSection(p: LanguageProfile, ui: UiLanguage): string {
  const t = UI[ui];
  const s = p.style;
  const c = p.code;
  const out: string[] = [`<h2 id="style">${esc(t.sections.style)}</h2><p>${esc(t.styleIntro)}</p>`];

  out.push(`<h3>${esc(t.nominal)}</h3><p>${esc(s.explanations.nominal[ui])}</p>`);
  out.push(
    `<p>${esc(t.nominalMinLength(s.nominalMinLength))} ${esc(s.nominalCapitalizedOnly ? t.nominalCapitalized : t.nominalAnyCase)}</p>`
  );
  out.push(
    `<h4>${esc(t.nominalEndings)}</h4><p class="words" lang="${c}">${s.nominalEndings.map((e) => esc(`-${e}`)).join(", ")}</p>`
  );
  if (s.nominalConditional) {
    const n = s.nominalConditional;
    out.push(
      `<h4>${esc(t.nominalConditional)}</h4><ul><li>${esc(t.nominalEndings)}: <span lang="${c}">${n.endings.map((e) => esc(`-${e}`)).join(", ")}</span></li><li>${esc(t.nominalConditionalPlural)}: <span lang="${c}">${n.pluralEndings.map((e) => esc(`-${e}`)).join(", ")}</span></li><li>${esc(t.nominalConditionalDeterminers)}: <span lang="${c}">${sorted(n.determiners, c).map(esc).join(", ")}</span></li></ul>`
    );
  }
  if (s.nominalExceptions?.size)
    out.push(wordList(t.nominalExceptions, [...s.nominalExceptions], c, t));

  out.push(`<h3>${esc(t.filler)}</h3><p>${esc(s.explanations.filler[ui])}</p>`);
  out.push(wordList(t.fillerWords, [...s.fillerWords], c, t));
  if (s.fillerPhrases?.length) {
    out.push(
      wordList(
        t.fillerPhrases,
        s.fillerPhrases.map((ph) => ph.join(" ")),
        c,
        t
      )
    );
  }
  if (s.fillerNotBefore?.size) out.push(mapList(t.fillerNotBefore, s.fillerNotBefore, c));
  if (s.fillerNotAfter?.size) out.push(mapList(t.fillerNotAfter, s.fillerNotAfter, c));
  if (s.fillerWordsNotAfter?.size)
    out.push(wordList(t.fillerWordsNotAfter, [...s.fillerWordsNotAfter], c, t));
  if (s.fillerPhrasesNotAfter?.size)
    out.push(wordList(t.fillerPhrasesNotAfter, [...s.fillerPhrasesNotAfter], c, t));
  if (s.fillerPhrasesNotBefore?.size)
    out.push(mapList(t.fillerNotBefore, s.fillerPhrasesNotBefore, c));
  if (s.fillerPhrasesNotInSentenceWith?.size) {
    out.push(mapList(t.fillerPhrasesNotInSentenceWith, s.fillerPhrasesNotInSentenceWith, c));
  }
  if (s.fillerNotBeforeNumber?.size)
    out.push(wordList(t.fillerNotBeforeNumber, [...s.fillerNotBeforeNumber], c, t));

  out.push(`<h3>${esc(t.passive)}</h3><p>${esc(s.explanations.passive[ui])}</p>`);
  out.push(
    s.passiveClauseConjunctions
      ? `<p>${esc(t.passiveClauses)} <span lang="${c}">${sorted(s.passiveClauseConjunctions, c).map(esc).join(", ")}</span>.</p>`
      : `<p>${esc(t.passiveWholeSentence)}</p>`
  );
  for (const list of s.passiveLists ?? []) out.push(wordList(list.title[ui], list.words, c, t));
  if (s.passiveNote)
    out.push(`<div class="note"><p>${esc(t.passiveNote)}: ${esc(s.passiveNote[ui])}</p></div>`);

  if (s.secondaryPassive) {
    const sp = s.secondaryPassive;
    out.push(
      `<h3>${esc(sp.title[ui])}</h3><p class="muted">${esc(t.secondary)}</p><p>${esc(sp.explanation[ui])}</p>`
    );
    if (sp.note)
      out.push(`<div class="note"><p>${esc(t.passiveNote)}: ${esc(sp.note[ui])}</p></div>`);
  }
  return out.join("\n");
}

// ---------------------------------------------------------------------------
// Testtexte

/** Apostroph-Varianten vereinheitlichen (wie tests/fixture-suite.ts). */
function syllableKey(word: string): string {
  return word.normalize("NFC").replace(/’/g, "'");
}

interface ValueRow {
  label: string;
  expected: number;
  actual: number;
  exact: boolean;
  /** Hinweis zur Zeile, z. B. Wert nur nachgerechnet. */
  note?: string;
}

/** Vergleichszeilen eines Testtextes; wirft bei unbekannten Feldern (Programmierfehler). */
export function fixtureRows(p: LanguageProfile, fixture: Fixture, ui: UiLanguage): ValueRow[] {
  const t = UI[ui];
  const r = analyzeText(fixture.text, {}, p);
  const words = tokenize(fixture.text, {}, p.text).flatMap((s) => s.words);
  const counts: Record<string, number> = {
    sentences: r.sentences,
    words: r.words,
    syllables: r.syllables,
    letters: r.letters,
    longWords: r.longWords,
    polysyllabicWords: r.polysyllables,
    monosyllabicWords: r.monosyllables,
    zeroSyllableWords: words.filter((w) => countWordSyllables(w, p) === 0).length,
    wordsWith4PlusSyllables: r.fourPlusSyllableWords,
    types: r.wordTypes,
  };
  const averages: Record<string, number> = {
    avgSentenceLength: r.avgSentenceLength,
    avgSyllablesPerWord: r.avgSyllablesPerWord,
    MS: r.polysyllableShare,
    IW: r.longWordShare,
    ES: r.monosyllableShare,
  };
  const rows: ValueRow[] = [];
  for (const [key, value] of Object.entries(fixture.expected)) {
    if (key === "file" || key === "sentenceWordCounts") continue;
    const expected = value as number;
    const label = (t.rows as Record<string, unknown>)[key];
    if (key in counts) {
      rows.push({ label: label as string, expected, actual: counts[key], exact: true });
    } else if (key in averages) {
      rows.push({ label: label as string, expected, actual: averages[key], exact: false });
    } else {
      const raw = key.endsWith("Raw");
      const base = raw ? key.slice(0, -3) : key;
      const id = FIXTURE_FORMULA_KEYS[base] ?? base;
      const formula = p.formulas.find((f) => f.id === id);
      if (!formula || !r.indices) throw new Error(`Unbekanntes Fixture-Feld „${key}“ (${p.code}).`);
      const index = r.indices[id];
      let actual = raw ? index.unclampedValue : index.value;
      let note: string | undefined;
      // OVIX: Das Add-in zeigt unter 100 Wörtern keinen Wert; geprüft wird die Rechnung (wie im Test).
      if (Number.isNaN(actual) && id === "ovix") {
        actual = ovix(r.words, r.wordTypes);
        note = t.ovixBelowMinimum;
      }
      rows.push({
        label: raw ? t.rows.raw(formula.title[ui]) : formula.title[ui],
        expected,
        actual,
        exact: false,
        note,
      });
    }
  }
  return rows;
}

function fixtureSection(p: LanguageProfile, ui: UiLanguage, set: FixtureSet): string {
  const t = UI[ui];
  const byKey = new Map(Object.entries(set.syllables).map(([w, n]) => [syllableKey(w), n]));
  const expectedSyllables = (w: string) =>
    byKey.get(syllableKey(w)) ?? byKey.get(syllableKey(w).toLowerCase());
  const nav = set.texts.map((f) => `<a href="#text-${esc(f.name)}">${esc(f.name)}</a>`).join(" ");
  const parts = set.texts.map((fixture) => {
    const rows = fixtureRows(p, fixture, ui).map((row) => {
      const d = row.exact ? 0 : Math.max(decimalsOf(row.expected), 2);
      const match = row.exact
        ? row.actual === row.expected
        : Math.abs(row.actual - row.expected) <= set.tolerance + 1e-9;
      const label = row.note
        ? `${esc(row.label)}<br /><span class="muted">${esc(row.note)}</span>`
        : esc(row.label);
      return `<tr><td>${label}</td><td class="num">${numberFormat(ui, d)(row.expected)}</td><td class="num">${numberFormat(ui, d)(row.actual)}</td><td>${ok(match)}</td></tr>`;
    });
    const sentences = tokenize(fixture.text, {}, p.text);
    const actualCounts = sentences.map((s) => s.words.length);
    const expectedCounts = (fixture.expected.sentenceWordCounts as number[] | undefined) ?? [];
    const countsMatch = actualCounts.join() === expectedCounts.join();
    const seen = new Set<string>();
    const syllableRows: string[] = [];
    for (const w of sentences.flatMap((s) => s.words)) {
      const k = syllableKey(w);
      if (seen.has(k)) continue;
      seen.add(k);
      const actual = countWordSyllables(w, p);
      const expected = expectedSyllables(w);
      syllableRows.push(
        `<tr><td lang="${p.code}">${esc(w)}</td><td class="num">${expected ?? "–"}</td><td class="num">${actual}</td><td>${ok(actual === expected)}</td></tr>`
      );
    }
    const text = fixture.text
      .split(/\r?\n/)
      .filter((l) => l.trim())
      .map((l) => `<p>${esc(l)}</p>`)
      .join("");
    const head = (first: string) =>
      `<thead><tr><th scope="col">${esc(first)}</th><th scope="col">${esc(t.expected)}</th><th scope="col">${esc(t.computed)}</th><th scope="col">${esc(t.match)}</th></tr></thead>`;
    return `<h3 id="text-${esc(fixture.name)}">${esc(fixture.name)}</h3>
<blockquote lang="${p.code}">${text}</blockquote>
<table>${head(t.value)}<tbody>${rows.join("")}</tbody></table>
<p>${esc(t.sentenceWords)}: ${actualCounts.join(", ")} ${ok(countsMatch)}</p>
<details><summary>${esc(t.syllablesPerWord)} <span class="muted">(${t.count(syllableRows.length)})</span></summary><table>${head(t.word)}<tbody>${syllableRows.join("")}</tbody></table></details>`;
  });
  return `<h2 id="fixtures">${esc(t.sections.fixtures)}</h2><p>${esc(t.fixturesIntro)}</p><nav class="pills">${nav}</nav>${parts.join("\n")}`;
}

// ---------------------------------------------------------------------------
// Seiten

export function renderLanguage(code: LanguageCode, ui: UiLanguage, fixtures: FixtureSet): string {
  const t = UI[ui];
  const p = getProfile(code);
  const path = sitePath(ui, code);
  const root = rootOf(path);
  const name = p.name[ui];
  const toc = (Object.keys(t.sections) as (keyof SiteText["sections"])[])
    .map((k) => `<a href="#${k}">${esc(t.sections[k])}</a>`)
    .join(" ");
  const body = [
    nav(ui, path, sitePath(ui === "de" ? "en" : "de", code), true),
    header(root, t.languagePageTitle(name), t.subtitle),
    `<p>${esc(t.languagePageIntro)}</p>`,
    `<nav class="pills" aria-label="${esc(t.contents)}">${toc}</nav>`,
    formulasSection(p, ui),
    countingSection(p, ui),
    abbreviationsSection(p, ui),
    styleSection(p, ui),
    fixtureSection(p, ui, fixtures),
    footer(ui, path, true),
  ].join("\n");
  return page({
    ui,
    title: `${t.languagePageTitle(name)} – ${t.title}`,
    description: t.languagePageDescription(name),
    root,
    body,
  });
}

/** Indizes einer Sprache für die Tabelle der Startseite. */
function indicesSummary(p: LanguageProfile, ui: UiLanguage): string {
  const t = UI[ui];
  const title = (f: FormulaDefinition) =>
    f.status === "unverified" ? `${f.title[ui]} (${t.preliminary})` : f.title[ui];
  const onCards = new Set(p.cards.flatMap((c) => (c.kind === "formula" ? [c.formula] : [])));
  const main = p.formulas.filter((f) => onCards.has(f.id)).map(title);
  const details = p.formulas.filter((f) => !onCards.has(f.id)).map(title);
  return esc(main.join(", ") + (details.length ? `; ${t.inDetails}: ${details.join(", ")}` : ""));
}

export function renderIndex(ui: UiLanguage): string {
  const t = UI[ui];
  const path = sitePath(ui);
  const root = rootOf(path);
  const codes = [...AVAILABLE_LANGUAGES].sort((a, b) =>
    collator(t.locale).compare(getProfile(a).name[ui], getProfile(b).name[ui])
  );
  const rows = codes.map((code) => {
    const p = getProfile(code);
    const href = link(path, sitePath(ui, code));
    return `<tr><td><a href="${href}">${esc(p.name[ui])}</a></td><td>${indicesSummary(p, ui)}</td></tr>`;
  });
  const languageTable = `<table><thead><tr><th scope="col">${esc(t.languageTable)}</th><th scope="col">${esc(t.indicesCol)}</th></tr></thead><tbody>${rows.join("")}</tbody></table>`;
  const body = [
    nav(ui, path, sitePath(ui === "de" ? "en" : "de"), false),
    header(root, ui === "de" ? "Lesbarkeit" : "Readability", t.subtitle),
    START_BODY[ui]({
      root,
      languageTable,
      obsidianHref: link(path, obsidianPath(ui)),
      checkerHref: link(path, checkerPath(ui)),
    }),
    footer(ui, path, false),
  ].join("\n");
  return page({ ui, title: t.title, description: t.description, root, body });
}

/** Angaben aus obsidian/manifest.json für die Seite zum Plugin. */
export interface ObsidianRelease {
  version: string;
  minAppVersion: string;
  zipName: string;
}

export function renderObsidian(ui: UiLanguage, release: ObsidianRelease): string {
  const t = UI[ui];
  const path = obsidianPath(ui);
  const root = rootOf(path);
  const languagesHref = `${link(path, sitePath(ui))}#${ui === "de" ? "sprachen" : "languages"}`;
  const body = [
    nav(ui, path, obsidianPath(ui === "de" ? "en" : "de"), true),
    header(root, t.obsidianTitle, t.obsidianSubtitle),
    OBSIDIAN_BODY[ui]({ root, languagesHref, ...release }),
    footer(ui, path, true),
  ].join("\n");
  return page({
    ui,
    title: `${t.obsidianTitle} – ${t.obsidianSubtitle}`,
    description: t.obsidianDescription,
    root,
    body,
  });
}

export function renderChecker(ui: UiLanguage): string {
  const p = messagesFor(ui).web.page;
  const path = checkerPath(ui);
  const root = rootOf(path);
  const body = [
    nav(ui, path, checkerPath(ui === "de" ? "en" : "de"), true),
    header(root, p.title, p.subtitle),
    checkerBody(ui, {
      indexHref: link(path, sitePath(ui)),
      obsidianHref: link(path, obsidianPath(ui)),
    }),
    footer(ui, path, true),
  ].join("\n");
  return page({
    ui,
    title: p.title,
    description: p.description,
    root,
    body,
    csp: CHECKER_CSP,
    head: checkerHead(root),
    wide: true,
  });
}
