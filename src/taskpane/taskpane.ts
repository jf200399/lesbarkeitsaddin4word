/*
 * Steuerung des Task Panes: Bedienelemente verbinden, Text aus Word holen,
 * analyzeText aufrufen, Ergebnis und Vorher-Nachher-Vergleich anzeigen.
 */

/* global document, Office, HTMLElement, HTMLButtonElement, HTMLInputElement, HTMLTextAreaElement, navigator, console */

import { type AnalysisResult, analyzeText } from "../analysis";
import {
  type AnalysisScope,
  type Baseline,
  compareWithBaseline,
  createBaseline,
} from "../analysis/compare";
import { type ExportInput, exportMarkdown, exportText } from "./export";
import { formatNumber, scopeLabel } from "./format";
import { DEFAULT_LONG_SENTENCE_WORDS, planHighlights } from "./highlight";
import type { ExcludedParagraphs } from "./paragraphs";
import { renderComparison, renderResults } from "./render";
import { escapeForWordSearch, sentenceSearchCandidates } from "./search";
import {
  highlightSentences,
  loadBaseline,
  readDocumentText,
  readText,
  removeBaseline,
  removeSentenceHighlights,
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
  setStatus("Analysiere …");
  try {
    const { text, scope, fellBackToDocument, excluded } = await readText(selectedScope(), {
      excludeHeadingsAndLists: excludeHeadingsAndLists(),
    });
    const result = analyzeText(text);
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

    setStatus(
      fellBackToDocument
        ? "Die Markierung war leer – analysiert wurde das gesamte Dokument."
        : `Analysiert: ${scopeLabel(scope)}.`
    );
  } catch (error) {
    console.error(error);
    setStatus(`Der Text konnte nicht gelesen werden: ${errorMessage(error)}`, "error");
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
      setStatus(
        "Die Stelle wurde im Dokument nicht gefunden – vielleicht wurde der Text inzwischen geändert. Bitte erneut analysieren.",
        "error"
      );
    }
  } catch (error) {
    console.error(error);
    setStatus(`Die Stelle konnte nicht markiert werden: ${errorMessage(error)}`, "error");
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
    setStatus("Ausgangswert gemerkt. Er bleibt erhalten, wenn Sie das Dokument speichern.");
  } catch (error) {
    // Im Speicher trotzdem merken, damit der Vergleich in dieser Sitzung funktioniert
    baseline = newBaseline;
    console.error(error);
    setStatus(
      `Ausgangswert gemerkt, konnte aber nicht im Dokument abgelegt werden: ${errorMessage(error)}`,
      "error"
    );
  }
  renderComparisonArea();
}

async function clearBaseline(): Promise<void> {
  baseline = null;
  try {
    await removeBaseline();
    setStatus("Ausgangswert verworfen.");
  } catch (error) {
    console.error(error);
    setStatus(
      `Ausgangswert verworfen, aber nicht aus dem Dokument entfernt: ${errorMessage(error)}`,
      "error"
    );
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

/** Anzahl mit Wort: „1 Satz“, „3 Sätze“. */
function sentences(count: number): string {
  return `${formatNumber(count, 0)} ${count === 1 ? "Satz" : "Sätze"}`;
}

async function applyHighlights(): Promise<void> {
  const minWords = highlightMinWords();
  if (minWords === null) {
    setStatus(
      `Bitte eine ganze Zahl von ${MIN_WORDS_LIMITS.min} bis ${MIN_WORDS_LIMITS.max} als Wortgrenze eingeben.`,
      "error"
    );
    return;
  }

  setHighlightButtonsDisabled(true);
  setStatus("Hebe lange Sätze hervor …");
  try {
    const { text } = await readDocumentText({ excludeHeadingsAndLists: excludeHeadingsAndLists() });
    const targets = planHighlights(text, minWords);
    const outcome = await highlightSentences(targets);
    const problems = outcome.notFound + outcome.failed;

    const parts =
      targets.length === 0
        ? [`Keine Sätze mit ${minWords} oder mehr Wörtern gefunden.`]
        : [`${sentences(outcome.highlighted)} mit ${minWords} oder mehr Wörtern hervorgehoben.`];
    if (outcome.skippedExisting > 0) {
      parts.push(
        `${sentences(outcome.skippedExisting)} übersprungen (schon farbig hervorgehoben).`
      );
    }
    if (problems > 0) parts.push(`${sentences(problems)} ließen sich nicht markieren.`);
    setStatus(parts.join(" "), problems > 0 ? "error" : "info");
  } catch (error) {
    console.error(error);
    setStatus(`Die Sätze konnten nicht hervorgehoben werden: ${errorMessage(error)}`, "error");
  } finally {
    setHighlightButtonsDisabled(false);
  }
}

async function clearHighlights(): Promise<void> {
  setHighlightButtonsDisabled(true);
  try {
    const removed = await removeSentenceHighlights();
    setStatus(
      removed === 0
        ? "Es gab keine Hervorhebungen des Add-ins."
        : `Hervorhebung von ${sentences(removed)} entfernt.`
    );
  } catch (error) {
    console.error(error);
    setStatus(`Die Hervorhebungen konnten nicht entfernt werden: ${errorMessage(error)}`, "error");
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
  const label = format === "markdown" ? "Markdown" : "Text";

  const fallback = byId("export-fallback");
  if (await copyToClipboard(output)) {
    fallback.hidden = true;
    setStatus(`Ergebnis als ${label} in die Zwischenablage kopiert.`);
    return;
  }
  const area = byId<HTMLTextAreaElement>("export-output");
  area.value = output;
  fallback.hidden = false;
  area.focus();
  area.select();
  setStatus(
    `Kopieren nicht möglich – der ${label} steht unten zum manuellen Kopieren bereit.`,
    "error"
  );
}

Office.onReady((info) => {
  if (info.host !== Office.HostType.Word) return;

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
