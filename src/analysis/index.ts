/*
 * Einstiegspunkt der Analyse: analyzeText(text) berechnet Rohwerte, Indizes
 * und die Listen für die Ursachen-Ansicht.
 * Rein, ohne Office.js – läuft auch in Node.
 */

import {
  type FleschRating,
  type LixRating,
  type SchoolGradeRating,
  fleschAmstad,
  lix,
  wienerSachtextformel1,
  wienerSachtextformel2,
  wienerSachtextformel3,
  wienerSachtextformel4,
} from "./formulas";
import { type StyleResult, analyzeStyle } from "./style";
import { countSyllables } from "./syllables";
import { type TokenizeOptions, countCharacters, countLetters, tokenize } from "./tokenize";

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

export interface AnalysisResult {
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

  // Indizes; null, wenn der Text keine Wörter enthält
  fleschAmstad: FleschRating | null;
  wstf1: SchoolGradeRating | null;
  /** WSTF2–4 nur für die Details-Ansicht. */
  wstf2: SchoolGradeRating | null;
  wstf3: SchoolGradeRating | null;
  wstf4: SchoolGradeRating | null;
  lix: LixRating | null;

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

/** Prozentanteil; 0, wenn die Gesamtzahl 0 ist. */
function percent(part: number, total: number): number {
  return total === 0 ? 0 : (part * 100) / total;
}

/**
 * Analysiert einen Text.
 * Hinweis: Mit countNumbers/countUrls/countEmails gezählte Tokens ohne Buchstaben
 * haben 0 Silben und 0 Buchstaben und senken damit ASW und den Anteil langer Wörter.
 */
export function analyzeText(text: string, options: TokenizeOptions = {}): AnalysisResult {
  const sentences = tokenize(text, options);

  let words = 0;
  let syllables = 0;
  let longWords = 0;
  let polysyllables = 0;
  let monosyllables = 0;
  // Map behält die Einfügereihenfolge = Reihenfolge des ersten Vorkommens
  const longWordCounts = new Map<string, LongWordInfo>();

  for (const sentence of sentences) {
    for (const word of sentence.words) {
      const wordSyllables = countSyllables(word);
      const letters = countLetters(word);
      const isLong = letters >= LONG_WORD_MIN_LETTERS;
      const isPolysyllable = wordSyllables >= POLYSYLLABLE_MIN_SYLLABLES;

      words++;
      syllables += wordSyllables;
      if (isLong) longWords++;
      if (isPolysyllable) polysyllables++;
      if (wordSyllables === 1) monosyllables++;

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

  const ms = polysyllableShare;
  const sl = avgSentenceLength;
  const iw = longWordShare;
  const es = monosyllableShare;

  return {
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
    fleschAmstad: hasWords ? fleschAmstad(avgSentenceLength, avgSyllablesPerWord) : null,
    wstf1: hasWords ? wienerSachtextformel1(ms, sl, iw, es) : null,
    wstf2: hasWords ? wienerSachtextformel2(ms, sl, iw) : null,
    wstf3: hasWords ? wienerSachtextformel3(ms, sl) : null,
    wstf4: hasWords ? wienerSachtextformel4(ms, sl) : null,
    lix: hasWords ? lix(avgSentenceLength, longWordShare) : null,
    longestSentences,
    frequentLongWords,
    style: analyzeStyle(sentences),
  };
}
