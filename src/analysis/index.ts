/*
 * Einstiegspunkt der Analyse: analyzeText(text) berechnet Rohwerte und Indizes.
 * Rein, ohne Office.js – läuft auch in Node.
 */

import { FleschRating, Rating, fleschAmstad, lix, wienerSachtextformel1 } from "./formulas";
import { countSyllables } from "./syllables";
import { TokenizeOptions, countCharacters, countLetters, tokenize } from "./tokenize";

export type { FleschRating, Rating } from "./formulas";
export type { TokenizeOptions } from "./tokenize";

/** Lange Wörter haben mehr als so viele Buchstaben (LIX, WSTF1). */
export const LONG_WORD_MIN_LETTERS = 7;

export interface LongestSentence {
  text: string;
  words: number;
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
  longestSentence: LongestSentence | null;

  // Indizes; null, wenn der Text keine Wörter enthält
  fleschAmstad: FleschRating | null;
  wstf1: Rating | null;
  lix: Rating | null;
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
  let longestSentence: LongestSentence | null = null;

  for (const sentence of sentences) {
    for (const word of sentence.words) {
      const wordSyllables = countSyllables(word);
      words++;
      syllables += wordSyllables;
      if (countLetters(word) >= LONG_WORD_MIN_LETTERS) longWords++;
      if (wordSyllables >= 3) polysyllables++;
      if (wordSyllables === 1) monosyllables++;
    }
    if (longestSentence === null || sentence.words.length > longestSentence.words) {
      longestSentence = { text: sentence.text, words: sentence.words.length };
    }
  }

  const sentenceCount = sentences.length;
  const avgSentenceLength = sentenceCount === 0 ? 0 : words / sentenceCount;
  const avgSyllablesPerWord = words === 0 ? 0 : syllables / words;
  const longWordShare = percent(longWords, words);
  const polysyllableShare = percent(polysyllables, words);
  const monosyllableShare = percent(monosyllables, words);
  const hasWords = words > 0;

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
    longestSentence,
    fleschAmstad: hasWords ? fleschAmstad(avgSentenceLength, avgSyllablesPerWord) : null,
    wstf1: hasWords
      ? wienerSachtextformel1(
          polysyllableShare,
          avgSentenceLength,
          longWordShare,
          monosyllableShare
        )
      : null,
    lix: hasWords ? lix(avgSentenceLength, longWordShare) : null,
  };
}
