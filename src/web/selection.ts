/*
 * Textfeld der Webseite: welcher Text analysiert wird und wo eine Fundstelle steht.
 * Rein, ohne DOM – testbar in Node. Gegenstück zu search.ts und word.ts im Add-in.
 */

import type { AnalysisScope } from "../analysis/compare";

/** Bereich im Textfeld (Zeichenpositionen wie bei setSelectionRange). */
export interface TextRange {
  start: number;
  end: number;
}

export interface TextToAnalyze {
  text: string;
  scope: AnalysisScope;
  /** Markierung gewünscht, aber nichts (oder nur Leerraum) markiert. */
  fellBackToDocument: boolean;
}

/**
 * Text für die Analyse: bei `wantSelection` die Markierung im Textfeld, sonst der ganze Text.
 * Ist nichts markiert, gilt wie im Add-in der ganze Text (mit Hinweis).
 */
export function textToAnalyze(
  value: string,
  selection: TextRange,
  wantSelection: boolean
): TextToAnalyze {
  if (!wantSelection) return { text: value, scope: "document", fellBackToDocument: false };
  const start = Math.min(selection.start, selection.end);
  const end = Math.max(selection.start, selection.end);
  const selected = value.slice(start, end);
  if (selected.trim() === "") return { text: value, scope: "document", fellBackToDocument: true };
  return { text: selected, scope: "selection", fellBackToDocument: false };
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Muster für einen Satz: Leerraum beliebiger Art und Länge, nach jedem Zeichen ein
 * möglicher weicher Trennstrich (die Analyse entfernt ihn, im Textfeld kann er stehen).
 */
function sentencePattern(sentence: string): RegExp {
  const parts = sentence
    .trim()
    .split(/\s+/)
    .map((word) => Array.from(word, (ch) => `${escapeRegExp(ch)}\\u00AD?`).join(""));
  return new RegExp(parts.join("\\s+"), "u");
}

/**
 * Erste Stelle eines Satzes aus der Analyse im Text; null, wenn er nicht (mehr) vorkommt.
 * Die Analyse arbeitet mit NFC; ein Text in anderer Form wird nur wörtlich gefunden.
 */
export function findSentence(text: string, sentence: string): TextRange | null {
  const needle = sentence.trim();
  if (needle === "") return null;
  const exact = text.indexOf(needle);
  if (exact >= 0) return { start: exact, end: exact + needle.length };
  const match = sentencePattern(needle).exec(text);
  return match ? { start: match.index, end: match.index + match[0].length } : null;
}

/**
 * Erste Stelle eines Wortes als ganzes Wort, ohne Groß-/Kleinschreibung. Teil eines
 * Bindestrich-Wortes zählt nicht („Adresse“ nicht in „E-Mail-Adresse“).
 */
export function findWord(text: string, word: string): TextRange | null {
  const needle = word.trim();
  if (needle === "") return null;
  const pattern = new RegExp(
    `(?<![\\p{L}\\p{M}\\p{N}-])${escapeRegExp(needle)}(?![\\p{L}\\p{M}\\p{N}]|-\\p{L})`,
    "iu"
  );
  const match = pattern.exec(text);
  return match ? { start: match.index, end: match.index + match[0].length } : null;
}
