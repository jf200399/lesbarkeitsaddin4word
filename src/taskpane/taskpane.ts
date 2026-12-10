/*
 * Steuerung des Task Panes: Bedienelemente verbinden, Text aus Word holen,
 * analyzeText aufrufen, Ergebnis und Vorher-Nachher-Vergleich anzeigen.
 */

/* global document, window, Office, HTMLElement, HTMLButtonElement, HTMLInputElement, HTMLSelectElement, HTMLTextAreaElement, navigator, console */

import { type AnalysisResult, analyzeText } from "../analysis";
import {
  AVAILABLE_LANGUAGES,
  type LanguageCode,
  getProfile,
  initialLanguage,
  isAvailableLanguage,
} from "../analysis/languages";
import {
  type AnalysisScope,
  type Baseline,
  compareWithBaseline,
  createBaseline,
} from "../analysis/compare";
import { type ExportInput, exportMarkdown, exportText } from "./export";
import {
  FORCED_UI_LANGUAGE,
  detectUiLanguage,
  forcedLanguageFromQuery,
  getUiLanguage,
  setUiLanguage,
  t,
} from "../i18n";
import { languageLabel, scopeLabel, sortedLanguageCodes } from "./format";
import { DEFAULT_LONG_SENTENCE_WORDS, planHighlights } from "./highlight";
import type { ExcludedParagraphs } from "./paragraphs";
import { applyStaticTexts, renderComparison, renderResults } from "./render";
import { escapeForWordSearch, sentenceSearchCandidates } from "./search";
import {
  highlightSentences,
  loadAnalysisLanguage,
  loadBaseline,
  readDocumentText,
  readText,
  removeBaseline,
  removeSentenceHighlights,
  saveAnalysisLanguage,
  saveBaseline,
  selectFirstMatch,
} from "./word";

interface LastAnalysis {
  result: AnalysisResult;
  text: string;
  scope: AnalysisScope;
  fellBackToDocument: boolean;
  /** Ausgeschlossene Absätze; null, wenn die Option aus war. */
  excluded: ExcludedParagraphs | null;
  analyzedAt: Date;
}

let lastAnalysis: LastAnalysis | null = null;
let baseline: Baseline | null = null;

function byId<T extends HTMLElement = HTMLElement>(id: string): T {
  return document.getElementById(id) as T;
}

function setStatus(message: string, kind: "info" | "error" = "info"): void {
  const status = byId("status");
  status.textContent = message;
  status.className = `status ${kind}`;
  status.hidden = message === "";
}

/** Fehlertext aus Office.js-Fehlern, Promise-Ablehnungen und Sonstigem. */
function errorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (typeof error === "object" && error !== null && "message" in error) {
    return String((error as { message: unknown }).message);
  }
  return String(error);
}

function selectedScope(): AnalysisScope {
  return byId<HTMLInputElement>("scope-document").checked ? "document" : "selection";
}

/** Gewählte Analysesprache (Auswahlfeld). */
function selectedLanguage(): LanguageCode {
  const value = byId<HTMLSelectElement>("analysis-language").value;
  return isAvailableLanguage(value) ? value : AVAILABLE_LANGUAGES[0];
}

/** Füllt das Auswahlfeld mit den verfügbaren Analysesprachen (Namen in der Oberflächensprache, alphabetisch). */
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

async function changeLanguage(): Promise<void> {
  const code = selectedLanguage();
  try {
    await saveAnalysisLanguage(code);
    setStatus(t().status.languageChanged(languageLabel(code)));
  } catch (error) {
    console.error(error);
    setStatus(t().status.languageSaveError(errorMessage(error)), "error");
  }
}

function excludeHeadingsAndLists(): boolean {
  return byId<HTMLInputElement>("exclude-headings").checked;
}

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

function renderComparisonArea(): void {
  const comparison = currentComparison();
  renderComparison(byId("comparison"), baseline, comparison, lastAnalysis !== null, {
    onSetBaseline: () => void setBaseline(),
    onClearBaseline: () => void clearBaseline(),
  });
}

async function analyze(): Promise<void> {
  const analyzeButton = byId<HTMLButtonElement>("analyze");
  analyzeButton.disabled = true;
  setStatus(t().status.analyzing);
  try {
    const { text, scope, fellBackToDocument, excluded } = await readText(selectedScope(), {
      excludeHeadingsAndLists: excludeHeadingsAndLists(),
    });
    const result = analyzeText(text, {}, getProfile(selectedLanguage()));
    lastAnalysis = { result, text, scope, fellBackToDocument, excluded, analyzedAt: new Date() };

    renderResults(
      byId("results"),
      result,
      {
        onSentenceClick: (sentence) => void select(sentenceSearchCandidates(sentence), true),
        onWordClick: (word) => void select([escapeForWordSearch(word)], false),
      },
      excluded
    );
    renderComparisonArea();
    byId("export").hidden = false;
    byId("export-fallback").hidden = true;

    setStatus(fellBackToDocument ? t().status.fellBack : t().status.analyzed(scopeLabel(scope)));
  } catch (error) {
    console.error(error);
    setStatus(t().status.readError(errorMessage(error)), "error");
  } finally {
    analyzeButton.disabled = false;
  }
}

/** Markiert die Stelle im Dokument; Sätze mit Groß-/Kleinschreibung, Wörter als ganzes Wort. */
async function select(candidates: string[], isSentence: boolean): Promise<void> {
  try {
    const found = await selectFirstMatch(
      candidates,
      isSentence ? { matchCase: true } : { matchCase: false, matchWholeWord: true }
    );
    if (!found) {
      setStatus(t().status.notFound, "error");
    }
  } catch (error) {
    console.error(error);
    setStatus(t().status.selectError(errorMessage(error)), "error");
  }
}

async function setBaseline(): Promise<void> {
  if (!lastAnalysis) return;
  const newBaseline = createBaseline(
    lastAnalysis.result,
    lastAnalysis.scope,
    lastAnalysis.text,
    new Date(),
    lastAnalysis.excluded !== null
  );
  try {
    await saveBaseline(newBaseline);
    baseline = newBaseline;
    setStatus(t().status.baselineSaved);
  } catch (error) {
    // Im Speicher trotzdem merken, damit der Vergleich in dieser Sitzung funktioniert
    baseline = newBaseline;
    console.error(error);
    setStatus(t().status.baselineSaveError(errorMessage(error)), "error");
  }
  renderComparisonArea();
}

async function clearBaseline(): Promise<void> {
  baseline = null;
  try {
    await removeBaseline();
    setStatus(t().status.baselineCleared);
  } catch (error) {
    console.error(error);
    setStatus(t().status.baselineClearError(errorMessage(error)), "error");
  }
  renderComparisonArea();
}

// ---------------------------------------------------------------------------
// Satz-Hervorhebung
// ---------------------------------------------------------------------------

const MIN_WORDS_LIMITS = { min: 5, max: 100 };

/** Liest die Wortgrenze aus dem Eingabefeld; null bei ungültiger Eingabe. */
function highlightMinWords(): number | null {
  const value = Number(byId<HTMLInputElement>("highlight-min-words").value);
  if (!Number.isInteger(value) || value < MIN_WORDS_LIMITS.min || value > MIN_WORDS_LIMITS.max)
    return null;
  return value;
}

function setHighlightButtonsDisabled(disabled: boolean): void {
  byId<HTMLButtonElement>("highlight-apply").disabled = disabled;
  byId<HTMLButtonElement>("highlight-remove").disabled = disabled;
}

async function applyHighlights(): Promise<void> {
  const minWords = highlightMinWords();
  if (minWords === null) {
    setStatus(t().status.invalidMinWords(MIN_WORDS_LIMITS.min, MIN_WORDS_LIMITS.max), "error");
    return;
  }

  setHighlightButtonsDisabled(true);
  setStatus(t().status.highlighting);
  try {
    const { text } = await readDocumentText({ excludeHeadingsAndLists: excludeHeadingsAndLists() });
    const targets = planHighlights(text, minWords, getProfile(selectedLanguage()).text);
    const outcome = await highlightSentences(targets);
    const problems = outcome.notFound + outcome.failed;

    const m = t().status;
    const parts =
      targets.length === 0
        ? [m.noLongSentences(minWords)]
        : [m.highlighted(outcome.highlighted, minWords)];
    if (outcome.skippedExisting > 0) parts.push(m.skippedExisting(outcome.skippedExisting));
    if (problems > 0) parts.push(m.highlightProblems(problems));
    setStatus(parts.join(" "), problems > 0 ? "error" : "info");
  } catch (error) {
    console.error(error);
    setStatus(t().status.highlightError(errorMessage(error)), "error");
  } finally {
    setHighlightButtonsDisabled(false);
  }
}

async function clearHighlights(): Promise<void> {
  setHighlightButtonsDisabled(true);
  try {
    const removed = await removeSentenceHighlights();
    setStatus(
      removed === 0 ? t().status.noHighlightsToRemove : t().status.highlightsRemoved(removed)
    );
  } catch (error) {
    console.error(error);
    setStatus(t().status.removeError(errorMessage(error)), "error");
  } finally {
    setHighlightButtonsDisabled(false);
  }
}

// ---------------------------------------------------------------------------
// Export
// ---------------------------------------------------------------------------

/** Kopiert über die Clipboard-API, sonst über execCommand; false, wenn beides scheitert. */
async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // In manchen Word-Versionen ist die Clipboard-API gesperrt – weiter mit execCommand
  }
  const area = document.createElement("textarea");
  area.value = text;
  area.setAttribute("readonly", "");
  area.style.position = "fixed";
  area.style.opacity = "0";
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

// ---------------------------------------------------------------------------
// Oberflächensprache
// ---------------------------------------------------------------------------

/** Ermittelt die UI-Sprache und setzt die festen Texte; officeDisplayLanguage erst nach onReady. */
function initUiLanguage(officeDisplayLanguage: string | null): void {
  setUiLanguage(
    detectUiLanguage({
      forced: FORCED_UI_LANGUAGE ?? forcedLanguageFromQuery(window.location.search),
      officeDisplayLanguage,
      navigatorLanguage: navigator.language,
    })
  );
  const unknown = applyStaticTexts(document);
  if (unknown.length > 0) console.error("Unbekannte data-i18n-Schlüssel:", unknown);
}

// Sofort mit der Browsersprache, damit auch der Hinweis außerhalb von Word passt
initUiLanguage(null);

Office.onReady((info) => {
  if (info.host !== Office.HostType.Word) return;

  initUiLanguage(Office.context.displayLanguage ?? null);

  let savedLanguage: unknown = null;
  try {
    savedLanguage = loadAnalysisLanguage();
  } catch (error) {
    console.error(error);
  }
  fillLanguageSelect(initialLanguage(savedLanguage, getUiLanguage()));
  byId("analysis-language").addEventListener("change", () => void changeLanguage());

  byId("sideload-msg").hidden = true;
  byId("app-body").hidden = false;
  byId("analyze").addEventListener("click", () => void analyze());

  byId("export-markdown").addEventListener("click", () => void exportResults("markdown"));
  byId("export-text").addEventListener("click", () => void exportResults("text"));

  byId<HTMLInputElement>("highlight-min-words").value = String(DEFAULT_LONG_SENTENCE_WORDS);
  byId("highlight-apply").addEventListener("click", () => void applyHighlights());
  byId("highlight-remove").addEventListener("click", () => void clearHighlights());

  try {
    baseline = loadBaseline();
  } catch (error) {
    console.error(error);
    baseline = null;
  }
  renderComparisonArea();
});
