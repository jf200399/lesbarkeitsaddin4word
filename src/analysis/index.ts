/*
 * Einstiegspunkt der Analyse: analyzeText(text) berechnet Rohwerte, Indizes
 * und die Listen für die Ursachen-Ansicht.
 * Rein, ohne Office.js – läuft auch in Node.
 */

import { trafficLight } from "./formulas";
import { DEFAULT_LANGUAGE, getProfile } from "./languages";
import type {
  FormulaDefinition,
  IndexResult,
  LanguageCode,
  LanguageProfile,
  TextStatistics,
} from "./languages/types";
import { type StyleResult, analyzeStyle } from "./style";
import {
  type TokenizeOptions,
  abbreviationSyllables,
  countCharacters,
  countLetters,
  tokenize,
} from "./tokenize";

export type {
  FleschBand,
  FleschRating,
  LixBand,
  LixRating,
  Rating,
  SchoolGradeRating,
  TrafficLight,
} from "./formulas";
export type { TokenizeOptions } from "./tokenize";
export type { IndexResult, LanguageCode, LanguageProfile } from "./languages/types";
export type { StyleResult, WordCount } from "./style";

/** Lange Wörter haben mehr als 6 Buchstaben, also mindestens so viele (LIX, WSTF). */
export const LONG_WORD_MIN_LETTERS = 7;

/** Mehrsilbige Wörter haben mindestens so viele Silben (WSTF: MS). */
export const POLYSYLLABLE_MIN_SYLLABLES = 3;

/** Unter dieser Wortzahl sind die Indizes wenig aussagekräftig (Hinweis im UI). */
export const MIN_WORDS_FOR_RELIABLE_INDICES = 100;

/** Anzahl der längsten Sätze in der Ursachen-Ansicht. */
export const LONGEST_SENTENCES_COUNT = 5;

/** Anzahl der häufigsten langen Wörter in der Ursachen-Ansicht. */
export const FREQUENT_LONG_WORDS_COUNT = 10;

export interface SentenceInfo {
  text: string;
  words: number;
}

export interface LongWordInfo {
  /** Schreibweise beim ersten Vorkommen; gezählt wird ohne Groß-/Kleinschreibung. */
  word: string;
  count: number;
  syllables: number;
  letters: number;
}

export interface AnalysisResult extends TextStatistics {
  /** Analysesprache, nach deren Profil gerechnet wurde. */
  language: LanguageCode;

  // Rohwerte
  sentences: number;
  words: number;
  syllables: number;
  /** Zeichen ohne Leerzeichen (wie die Word-Statistik). */
  characters: number;
  /** Wörter mit mehr als 6 Buchstaben. */
  longWords: number;
  /** Wörter mit mindestens 3 Silben. */
  polysyllables: number;
  /** Einsilbige Wörter. */
  monosyllables: number;

  // Abgeleitete Werte
  /** ASL: Wörter / Sätze. */
  avgSentenceLength: number;
  /** ASW: Silben / Wörter. */
  avgSyllablesPerWord: number;
  /** IW: Prozentanteil der Wörter mit > 6 Buchstaben (0–100). */
  longWordShare: number;
  /** MS: Prozentanteil der Wörter mit ≥ 3 Silben (0–100). */
  polysyllableShare: number;
  /** ES: Prozentanteil einsilbiger Wörter (0–100). */
  monosyllableShare: number;
  /** Satz mit den meisten Wörtern; null, wenn der Text keine Sätze hat. */
  longestSentence: SentenceInfo | null;
  /** true, wenn der Text weniger als MIN_WORDS_FOR_RELIABLE_INDICES Wörter hat. */
  isShortText: boolean;

  /**
   * Indizes je Formel-ID des Sprachprofils (de: fleschAmstad, wstf1–4, lix);
   * null, wenn der Text keine Wörter enthält.
   */
  indices: Record<string, IndexResult> | null;

  // Ursachen-Ansicht
  /** Die längsten Sätze, absteigend nach Wortzahl; bei Gleichstand in Textreihenfolge. */
  longestSentences: SentenceInfo[];
  /**
   * Die häufigsten langen Wörter (≥ 3 Silben oder > 6 Buchstaben), absteigend nach
   * Häufigkeit; bei Gleichstand in der Reihenfolge des ersten Vorkommens.
   */
  frequentLongWords: LongWordInfo[];

  /** Stil-Hinweise: Nominalstil, Füllwörter, Passiv (Heuristiken, siehe style.ts). */
  style: StyleResult;
}

/**
 * Berechnet eine Formel des Profils: Wert, Begrenzung, Ampel. Eingeordnet wird – wie in
 * formulas.ts – der auf eine Nachkommastelle gerundete Wert (halboffene Grenzen).
 */
export function computeIndex(formula: FormulaDefinition, stats: TextStatistics): IndexResult {
  const unclampedValue = formula.compute(stats);
  const value = formula.clamp
    ? Math.min(formula.clamp.max, Math.max(formula.clamp.min, unclampedValue))
    : unclampedValue;
  let traffic: IndexResult["traffic"] = null;
  if (formula.traffic) {
    const { lower, upper } = formula.traffic;
    traffic =
      formula.easier === "higher"
        ? trafficLight(value, upper, lower, true)
        : trafficLight(value, lower, upper, false);
  }
  return { value, unclampedValue, traffic };
}

/** Prozentanteil; 0, wenn die Gesamtzahl 0 ist. */
function percent(part: number, total: number): number {
  return total === 0 ? 0 : (part * 100) / total;
}

/**
 * Silben eines gezählten Wortes: Abkürzungen mit fester Silbenzahl (en: „e.g.“ = 2)
 * gehen der Silbenzählung des Profils vor.
 */
export function countWordSyllables(word: string, profile: LanguageProfile): number {
  return abbreviationSyllables(word, profile.text) ?? profile.countSyllables(word);
}

/**
 * Analysiert einen Text.
 * Hinweis: Mit countNumbers/countUrls/countEmails gezählte Tokens ohne Buchstaben
 * haben 0 Silben und 0 Buchstaben und senken damit ASW und den Anteil langer Wörter.
 */
export function analyzeText(
  text: string,
  options: TokenizeOptions = {},
  profile: LanguageProfile = getProfile(DEFAULT_LANGUAGE)
): AnalysisResult {
  const sentences = tokenize(text, options, profile.text);

  let words = 0;
  let syllables = 0;
  let letterCount = 0;
  let longWords = 0;
  let polysyllables = 0;
  let monosyllables = 0;
  let fourPlusSyllableWords = 0;
  // verschiedene Wörter ohne Groß-/Kleinschreibung (OVIX)
  const wordTypes = new Set<string>();
  // Map behält die Einfügereihenfolge = Reihenfolge des ersten Vorkommens
  const longWordCounts = new Map<string, LongWordInfo>();

  for (const sentence of sentences) {
    for (const word of sentence.words) {
      const wordSyllables = countWordSyllables(word, profile);
      const letters = countLetters(word);
      letterCount += letters;
      const isLong = letters >= LONG_WORD_MIN_LETTERS;
      const isPolysyllable = wordSyllables >= POLYSYLLABLE_MIN_SYLLABLES;

      words++;
      wordTypes.add(word.toLowerCase());
      syllables += wordSyllables;
      if (isLong) longWords++;
      if (isPolysyllable) polysyllables++;
      if (wordSyllables === 1) monosyllables++;
      if (wordSyllables >= 4) fourPlusSyllableWords++;

      if (isLong || isPolysyllable) {
        const key = word.toLowerCase();
        const entry = longWordCounts.get(key);
        if (entry) entry.count++;
        else longWordCounts.set(key, { word, count: 1, syllables: wordSyllables, letters });
      }
    }
  }

  // Array.prototype.sort ist stabil: Gleichstände behalten die Textreihenfolge.
  const longestSentences = sentences
    .map((s) => ({ text: s.text, words: s.words.length }))
    .sort((a, b) => b.words - a.words)
    .slice(0, LONGEST_SENTENCES_COUNT);

  const frequentLongWords = [...longWordCounts.values()]
    .sort((a, b) => b.count - a.count)
    .slice(0, FREQUENT_LONG_WORDS_COUNT);

  const sentenceCount = sentences.length;
  const avgSentenceLength = sentenceCount === 0 ? 0 : words / sentenceCount;
  const avgSyllablesPerWord = words === 0 ? 0 : syllables / words;
  const longWordShare = percent(longWords, words);
  const polysyllableShare = percent(polysyllables, words);
  const monosyllableShare = percent(monosyllables, words);
  const hasWords = words > 0;

  const stats: TextStatistics = {
    sentences: sentenceCount,
    words,
    syllables,
    letters: letterCount,
    longWords,
    polysyllables,
    monosyllables,
    fourPlusSyllableWords,
    wordTypes: wordTypes.size,
    avgSentenceLength,
    avgSyllablesPerWord,
    longWordShare,
    polysyllableShare,
    monosyllableShare,
  };

  let indices: Record<string, IndexResult> | null = null;
  if (hasWords) {
    indices = {};
    for (const formula of profile.formulas) indices[formula.id] = computeIndex(formula, stats);
  }

  return {
    language: profile.code,
    ...stats,
    sentences: sentenceCount,
    words,
    syllables,
    characters: countCharacters(text),
    longWords,
    polysyllables,
    monosyllables,
    avgSentenceLength,
    avgSyllablesPerWord,
    longWordShare,
    polysyllableShare,
    monosyllableShare,
    longestSentence: longestSentences[0] ?? null,
    isShortText: words < MIN_WORDS_FOR_RELIABLE_INDICES,
    indices,
    longestSentences,
    frequentLongWords,
    style: analyzeStyle(sentences, profile.style),
  };
}
