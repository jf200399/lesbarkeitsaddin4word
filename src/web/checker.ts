/*
 * Steuerung der Seite „Lesbarkeit im Browser prüfen“ (pruefen.html, en/check.html).
 * Gegenstück zu taskpane.ts ohne Office.js: Text kommt aus dem Textfeld, Fundstellen werden
 * dort markiert. Das HTML erzeugt der Seitengenerator (src/site/checker.ts); die Oberflächensprache
 * steht im lang-Attribut der Seite. Gespeichert wird nur die Sprache des Textes (localStorage),
 * nie der Text. Der Ausgangswert für den Vorher-Nachher-Vergleich liegt nur im Speicher der Seite.
 */

/* global document, window, navigator, console, DOMParser, ClipboardEvent, HTMLElement, HTMLInputElement, HTMLSelectElement, HTMLTextAreaElement */

import { type AnalysisResult, analyzeText } from "../analysis";
import {
  type AnalysisScope,
  type Baseline,
  compareWithBaseline,
  createBaseline,
} from "../analysis/compare";
import {
  AVAILABLE_LANGUAGES,
  type LanguageCode,
  getProfile,
  initialLanguage,
  isAvailableLanguage,
} from "../analysis/languages";
import { getUiLanguage, setSurface, setUiLanguage, t, uiLanguageFromTag } from "../i18n";
import { type ExportInput, exportMarkdown, exportText } from "../taskpane/export";
import { languageLabel, scopeLabel, sortedLanguageCodes } from "../taskpane/format";
import type { ExcludedParagraphs } from "../taskpane/paragraphs";
import { DEFAULT_LONG_SENTENCE_WORDS } from "../taskpane/highlight";
import { renderComparison, renderResults } from "../taskpane/render";
import { pastedText } from "./paste";
import { type ReadingBlock, readingView } from "./reading";
import { type TextRange, findSentence, findWord, textToAnalyze } from "./selection";
import { parseLines, prepareText } from "./structure";

/** Schlüssel der gewählten Analysesprache im localStorage. */
export const LANGUAGE_STORAGE_KEY = "lesbarkeit.analysisLanguage";

interface LastAnalysis {
  result: AnalysisResult;
  text: string;
  scope: AnalysisScope;
  fellBackToDocument: boolean;
  /** Ausgeschlossene Zeilen; null, wenn die Option aus war. */
  excluded: ExcludedParagraphs | null;
  analyzedAt: Date;
}

let lastAnalysis: LastAnalysis | null = null;
/** Ausgangswert; nur im Speicher, bis die Seite geschlossen oder neu geladen wird. */
let baseline: Baseline | null = null;

/** Grenzen der Wortzahl für lange Sätze (wie im Add-in). */
const MIN_WORDS_LIMITS = { min: 5, max: 100 };

function byId<T extends HTMLElement = HTMLElement>(id: string): T {
  return document.getElementById(id) as T;
}

function textField(): HTMLTextAreaElement {
  return byId<HTMLTextAreaElement>("text-input");
}

function setStatus(message: string, kind: "info" | "error" = "info"): void {
  const status = byId("status");
  status.textContent = message;
  status.className = `status ${kind}`;
  status.hidden = message === "";
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function selectedLanguage(): LanguageCode {
  const value = byId<HTMLSelectElement>("analysis-language").value;
  return isAvailableLanguage(value) ? value : AVAILABLE_LANGUAGES[0];
}

function fillLanguageSelect(selected: LanguageCode): void {
  const select = byId<HTMLSelectElement>("analysis-language");
  select.replaceChildren(
    ...sortedLanguageCodes(AVAILABLE_LANGUAGES).map((code) => {
      const option = document.createElement("option");
      option.value = code;
      option.textContent = languageLabel(code);
      return option;
    })
  );
  select.value = selected;
}

/** Gespeicherte Sprache des Textes; null, wenn keine oder localStorage gesperrt ist. */
function loadLanguage(): unknown {
  try {
    return window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
  } catch {
    return null;
  }
}

function changeLanguage(): void {
  const code = selectedLanguage();
  try {
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, code);
  } catch {
    // Ohne localStorage gilt die Wahl nur bis zum Neuladen
  }
  setStatus(lastAnalysis ? t().status.languageChanged(languageLabel(code)) : "");
}

/** Markiert einen Bereich im Textfeld und holt ihn ins Bild. */
function selectRange(range: TextRange): void {
  const field = textField();
  field.focus();
  // Erst den Cursor an den Anfang setzen: Browser scrollen das Textfeld dann dorthin
  field.setSelectionRange(range.start, range.start);
  field.blur();
  field.focus();
  field.setSelectionRange(range.start, range.end);
  field.scrollIntoView({ block: "nearest" });
}

function select(range: TextRange | null): void {
  if (range) {
    showEditor();
    selectRange(range);
    setStatus("");
  } else {
    setStatus(t().status.notFound, "error");
  }
}

function analyze(): void {
  const field = textField();
  if (field.value.trim() === "") {
    setStatus(t().web.status.emptyText, "error");
    field.focus();
    return;
  }
  const wantSelection = byId<HTMLInputElement>("scope-selection").checked;
  const {
    text: raw,
    scope,
    fellBackToDocument,
  } = textToAnalyze(
    field.value,
    { start: field.selectionStart, end: field.selectionEnd },
    wantSelection
  );
  const exclude = byId<HTMLInputElement>("exclude-headings").checked;
  try {
    // Zeichen für Überschriften und Listen entfernen, auf Wunsch die Zeilen weglassen
    const { text, excluded } = prepareText(raw, exclude);
    const result = analyzeText(text, {}, getProfile(selectedLanguage()));
    lastAnalysis = { result, text, scope, fellBackToDocument, excluded, analyzedAt: new Date() };
    renderResults(
      byId("results"),
      result,
      {
        onSentenceClick: (sentence) => select(findSentence(textField().value, sentence)),
        onWordClick: (word) => select(findWord(textField().value, word)),
      },
      excluded
    );
    byId("export").hidden = false;
    byId("export-fallback").hidden = true;
    renderComparisonArea();
    setStatus(fellBackToDocument ? t().status.fellBack : t().status.analyzed(scopeLabel(scope)));
  } catch (error) {
    console.error(error);
    setStatus(t().status.readError(errorMessage(error)), "error");
  }
}

function clearText(): void {
  showEditor();
  textField().value = "";
  lastAnalysis = null;
  byId("results").replaceChildren();
  byId("export").hidden = true;
  renderComparisonArea();
  setStatus(t().web.status.cleared);
  textField().focus();
}

// ---------------------------------------------------------------------------
// Vorher-Nachher-Vergleich
// ---------------------------------------------------------------------------

function currentComparison() {
  return baseline && lastAnalysis
    ? compareWithBaseline(
        baseline,
        lastAnalysis.result,
        lastAnalysis.scope,
        lastAnalysis.excluded !== null
      )
    : null;
}

/** Vergleichsbereich: erst nach der ersten Analyse oder mit Ausgangswert sichtbar. */
function renderComparisonArea(): void {
  const area = byId("comparison");
  area.hidden = !baseline && !lastAnalysis;
  renderComparison(area, baseline, currentComparison(), lastAnalysis !== null, {
    onSetBaseline: setBaseline,
    onClearBaseline: clearBaseline,
  });
}

function setBaseline(): void {
  if (!lastAnalysis) return;
  baseline = createBaseline(
    lastAnalysis.result,
    lastAnalysis.scope,
    lastAnalysis.text,
    new Date(),
    lastAnalysis.excluded !== null
  );
  setStatus(t().status.baselineSaved);
  renderComparisonArea();
}

function clearBaseline(): void {
  baseline = null;
  setStatus(t().status.baselineCleared);
  renderComparisonArea();
}

// ---------------------------------------------------------------------------
// Leseansicht mit langen Sätzen
// ---------------------------------------------------------------------------

/** Wortgrenze aus dem Eingabefeld; null bei ungültiger Eingabe. */
function highlightMinWords(): number | null {
  const value = Number(byId<HTMLInputElement>("highlight-min-words").value);
  if (!Number.isInteger(value) || value < MIN_WORDS_LIMITS.min || value > MIN_WORDS_LIMITS.max)
    return null;
  return value;
}

function showEditor(): void {
  const view = byId("reading-view");
  if (view.hidden) return;
  view.hidden = true;
  view.replaceChildren();
  textField().hidden = false;
  byId("show-long").hidden = false;
  byId("edit-text").hidden = true;
}

/** Baut die Elemente eines Blocks; Text nur über textContent, lange Sätze als <mark>. */
function blockElement(block: ReadingBlock): HTMLElement {
  const element = document.createElement(
    block.kind === "bullet" || block.kind === "numbered" ? "li" : "p"
  );
  if (block.kind === "heading") element.className = `rv-heading rv-h${Math.min(block.level, 3)}`;
  for (const segment of block.segments) {
    if (!segment.long) {
      element.append(document.createTextNode(segment.text));
      continue;
    }
    const mark = document.createElement("mark");
    mark.textContent = segment.text;
    element.append(mark);
  }
  return element;
}

/** Elemente der Leseansicht; aufeinanderfolgende Listenpunkte derselben Art in einer Liste. */
function readingElements(blocks: ReadingBlock[]): HTMLElement[] {
  const elements: HTMLElement[] = [];
  let list: HTMLElement | null = null;
  let listKind: ReadingBlock["kind"] | null = null;
  for (const block of blocks) {
    if (block.kind === "bullet" || block.kind === "numbered") {
      if (!list || listKind !== block.kind) {
        list = document.createElement(block.kind === "bullet" ? "ul" : "ol");
        listKind = block.kind;
        elements.push(list);
      }
      list.append(blockElement(block));
    } else {
      list = null;
      listKind = null;
      elements.push(blockElement(block));
    }
  }
  return elements;
}

/**
 * Zeigt den Text als Leseansicht: Überschriften und Listen formatiert, lange Sätze gelb.
 * `pastedMessage`: Meldung zum Einfügen, wenn die Ansicht nach dem Einfügen erscheint.
 */
function showReadingView(pastedMessage?: string): void {
  const field = textField();
  if (field.value.trim() === "") {
    setStatus(t().web.status.emptyText, "error");
    field.focus();
    return;
  }
  const minWords = highlightMinWords();
  if (minWords === null) {
    setStatus(t().status.invalidMinWords(MIN_WORDS_LIMITS.min, MIN_WORDS_LIMITS.max), "error");
    return;
  }
  const { blocks, longSentences } = readingView(
    field.value,
    minWords,
    getProfile(selectedLanguage()).text,
    byId<HTMLInputElement>("exclude-headings").checked
  );
  const view = byId("reading-view");
  view.replaceChildren(...readingElements(blocks));
  // Gleiche Höhe wie das Textfeld, damit die Seite nicht springt
  view.style.height = `${field.offsetHeight}px`;
  field.hidden = true;
  view.hidden = false;
  byId("show-long").hidden = true;
  byId("edit-text").hidden = false;
  view.scrollTop = 0;
  const message = t().web.status.readingView(longSentences, minWords);
  setStatus(pastedMessage ? `${pastedMessage} ${message}` : message);
}

/** Fügt Text an der Markierung ein; über execCommand, damit Rückgängig (Strg+Z) funktioniert. */
function insertText(field: HTMLTextAreaElement, text: string): void {
  field.focus();
  let inserted = false;
  try {
    inserted = document.execCommand("insertText", false, text);
  } catch {
    inserted = false;
  }
  if (!inserted) {
    field.setRangeText(text, field.selectionStart, field.selectionEnd, "end");
  }
}

/**
 * Einfügen mit Überschriften und Listen: Enthält die Zwischenablage HTML mit solchen Absätzen,
 * kommt der Text mit „# “ und „- “ am Zeilenanfang ins Textfeld. Sonst fügt der Browser
 * wie gewohnt den reinen Text ein.
 */
function handlePaste(event: ClipboardEvent): void {
  const html = event.clipboardData?.getData("text/html") ?? "";
  let text: string | null = null;
  try {
    text = pastedText(html, new DOMParser());
  } catch (error) {
    console.error(error);
  }
  if (text === null) return;
  event.preventDefault();
  // Überschriften und Listenpunkte brauchen eine eigene Zeile
  const field = textField();
  const before = field.value.slice(0, field.selectionStart);
  const after = field.value.slice(field.selectionEnd);
  const lead = before === "" || /\n$/.test(before) ? "" : "\n";
  const trail = after === "" || /^\r?\n/.test(after) ? "" : "\n";
  insertText(field, lead + text + trail);
  const lines = parseLines(text);
  const message = t().web.status.pasted(
    lines.filter((line) => line.kind === "heading").length,
    lines.filter((line) => line.kind === "list").length
  );
  // Formatiert anzeigen; bearbeitet wird nach „Zurück zum Bearbeiten“ im Textfeld
  showReadingView(message);
}

/** Kopiert über die Clipboard-API, sonst über execCommand; false, wenn beides scheitert. */
async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // weiter mit execCommand
  }
  const area = document.createElement("textarea");
  area.value = text;
  area.setAttribute("readonly", "");
  area.className = "offscreen";
  document.body.appendChild(area);
  area.select();
  try {
    return document.execCommand("copy");
  } catch {
    return false;
  } finally {
    area.remove();
  }
}

async function exportResults(format: "markdown" | "text"): Promise<void> {
  if (!lastAnalysis) return;
  const input: ExportInput = { ...lastAnalysis, comparison: currentComparison() };
  const output = format === "markdown" ? exportMarkdown(input) : exportText(input);

  const fallback = byId("export-fallback");
  if (await copyToClipboard(output)) {
    fallback.hidden = true;
    setStatus(t().status.copied(format));
    return;
  }
  const area = byId<HTMLTextAreaElement>("export-output");
  area.value = output;
  fallback.hidden = false;
  area.focus();
  area.select();
  setStatus(t().status.copyFailed, "error");
}

/** Startet die Seite: Sprache aus dem lang-Attribut, Bedienelemente verbinden. */
export function startChecker(): void {
  lastAnalysis = null;
  baseline = null;
  setSurface("web");
  setUiLanguage(uiLanguageFromTag(document.documentElement.lang) ?? "en");

  fillLanguageSelect(initialLanguage(loadLanguage(), getUiLanguage()));
  byId("analysis-language").addEventListener("change", changeLanguage);
  byId("analyze").addEventListener("click", analyze);
  byId("clear").addEventListener("click", clearText);
  byId("export-markdown").addEventListener("click", () => void exportResults("markdown"));
  byId("export-text").addEventListener("click", () => void exportResults("text"));
  textField().addEventListener("paste", handlePaste);
  byId<HTMLInputElement>("highlight-min-words").value = String(DEFAULT_LONG_SENTENCE_WORDS);
  byId("show-long").addEventListener("click", () => showReadingView());
  byId("edit-text").addEventListener("click", () => {
    showEditor();
    textField().focus();
  });
  // Strg+Enter im Textfeld analysiert
  textField().addEventListener("keydown", (event) => {
    if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      analyze();
    }
  });
  byId("app").hidden = false;
}
