/*
 * Stil-Hinweise („Blabla“-Indikatoren): Nominalstil, Füllwörter, Passiv.
 * Eigene, bewusst einfache Heuristiken – sie zeigen Auffälligkeiten, keine Fehler,
 * und können sich irren. Regeln siehe CLAUDE.md, Abschnitt „Stil-Hinweise“.
 * Sprachneutral: Listen und Regeln kommen aus dem Sprachprofil (Standard: Deutsch).
 * Rein, ohne Office.js.
 */

import { de } from "./languages/de";
import type { StyleRules } from "./languages/types";
import type { Sentence } from "./tokenize";

// Deutsche Passiv-Heuristik, hier weiter exportiert (bisheriger Ort, Tests)
export { hasPassiveHint, isParticiple } from "./languages/de-passive";

/** Anzahl der Einträge in den Listen der Stil-Hinweise. */
export const STYLE_LIST_COUNT = 10;

export interface WordCount {
  /** Schreibweise beim ersten Vorkommen; gezählt wird ohne Groß-/Kleinschreibung. */
  word: string;
  count: number;
}

export interface StyleResult {
  /** Wörter mit typischer Nominalisierungs-Endung (-ung, -heit, -keit, …). */
  nominalWords: number;
  /** Anteil an allen Wörtern in Prozent (0–100). */
  nominalShare: number;
  /** Häufigste Nominalisierungen (max. STYLE_LIST_COUNT). */
  frequentNominalWords: WordCount[];

  /** Füllwörter laut Liste in fillerWords.ts. */
  fillerWords: number;
  /** Anteil an allen Wörtern in Prozent (0–100). */
  fillerShare: number;
  /** Gefundene Füllwörter, häufigste zuerst (max. STYLE_LIST_COUNT). */
  frequentFillerWords: WordCount[];

  /** Sätze mit Passiv-Verdacht (Form von „werden“ + mutmaßliches Partizip II). */
  passiveSentences: number;
  /** Anteil an allen Sätzen in Prozent (0–100). */
  passiveShare: number;
  /** Erste Sätze mit Passiv-Verdacht in Textreihenfolge (max. STYLE_LIST_COUNT). */
  passiveExamples: string[];
}

// ---------------------------------------------------------------------------
// Nominalstil
// ---------------------------------------------------------------------------

/**
 * Nominalisierung laut Sprachprofil: Endung aus der Liste (Groß-/Kleinschreibung egal),
 * Mindestlänge, ggf. nur großgeschriebene Wörter. Bei Bindestrich-Komposita zählt der
 * letzte Teil („Online-Bestellung“).
 */
export function isNominalization(word: string, rules: StyleRules = de.style): boolean {
  const last = word.split(/[-\u2010\u2011]/).pop() ?? "";
  if (last.length < rules.nominalMinLength) return false;
  if (rules.nominalCapitalizedOnly && !/^\p{Lu}/u.test(word)) return false;
  const lower = last.toLowerCase();
  return rules.nominalEndings.some((ending) => lower.endsWith(ending));
}

export function isFillerWord(word: string, rules: StyleRules = de.style): boolean {
  return rules.fillerWords.has(word.toLowerCase());
}

// ---------------------------------------------------------------------------
// Auswertung
// ---------------------------------------------------------------------------

function percent(part: number, total: number): number {
  return total === 0 ? 0 : (part * 100) / total;
}

/** Zählt Wörter ohne Groß-/Kleinschreibung; Reihenfolge des ersten Vorkommens bleibt erhalten. */
function countWords(words: string[]): WordCount[] {
  const counts = new Map<string, WordCount>();
  for (const word of words) {
    const key = word.toLowerCase();
    const entry = counts.get(key);
    if (entry) entry.count++;
    else counts.set(key, { word, count: 1 });
  }
  // stabile Sortierung: bei Gleichstand Reihenfolge des ersten Vorkommens
  return [...counts.values()].sort((a, b) => b.count - a.count).slice(0, STYLE_LIST_COUNT);
}

export function analyzeStyle(sentences: Sentence[], rules: StyleRules = de.style): StyleResult {
  const allWords = sentences.flatMap((s) => s.words);
  const nominal = allWords.filter((w) => isNominalization(w, rules));
  const fillers = allWords.filter((w) => isFillerWord(w, rules));
  const passive = sentences.filter((s) => rules.hasPassiveHint(s.words));

  return {
    nominalWords: nominal.length,
    nominalShare: percent(nominal.length, allWords.length),
    frequentNominalWords: countWords(nominal),
    fillerWords: fillers.length,
    fillerShare: percent(fillers.length, allWords.length),
    frequentFillerWords: countWords(fillers),
    passiveSentences: passive.length,
    passiveShare: percent(passive.length, sentences.length),
    passiveExamples: passive.slice(0, STYLE_LIST_COUNT).map((s) => s.text),
  };
}
