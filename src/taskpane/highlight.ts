/*
 * Planung der Satz-Hervorhebung: welche Sätze sind lang, und mit welchen
 * Suchtexten findet Word sie? Rein, ohne Office.js – testbar in Node.
 */

import { de } from "../analysis/languages/de";
import type { TextRules } from "../analysis/languages/types";
import { tokenize } from "../analysis/tokenize";
import { WORD_SEARCH_MAX_LENGTH, escapeForWordSearch, searchPrefix } from "./search";

/** Voreinstellung: Sätze ab so vielen Wörtern gelten als lang. */
export const DEFAULT_LONG_SENTENCE_WORDS = 25;

export interface HighlightTarget {
  sentence: string;
  words: number;
  /** Suchtext für den Satz bzw. – bei langen Sätzen – für seinen Anfang (maskiert). */
  startSearch: string;
  /** Suchtext für das Satzende, wenn der Satz nicht in einem Stück gesucht werden kann; sonst null. */
  endSearch: string | null;
  /** Wievielter Treffer von startSearch gemeint ist (0 = erster), bei mehrfach vorkommenden Sätzen. */
  occurrence: number;
}

/**
 * Längstes Ende des Textes, das maskiert höchstens `maxLength` Zeichen hat;
 * beginnt nach Möglichkeit an einer Wortgrenze. Liefert den maskierten Suchtext.
 */
export function searchSuffix(text: string, maxLength = WORD_SEARCH_MAX_LENGTH): string {
  const clean = text.trim();
  let start = Math.max(0, clean.length - maxLength);
  while (start < clean.length && escapeForWordSearch(clean.slice(start)).length > maxLength)
    start++;

  let suffix = clean.slice(start);
  if (start > 0) {
    const firstSpace = suffix.search(/\s/);
    if (firstSpace >= 0 && firstSpace < suffix.length / 2) suffix = suffix.slice(firstSpace);
  }
  return escapeForWordSearch(suffix.trimStart());
}

/**
 * Findet alle Sätze mit mindestens `minWords` Wörtern und erzeugt die Suchtexte.
 * Zählt mehrfach vorkommende gleiche Sätze, damit jeder Treffer einzeln markiert wird.
 */
export function planHighlights(
  text: string,
  minWords: number,
  rules: TextRules = de.text
): HighlightTarget[] {
  const seen = new Map<string, number>();
  const targets: HighlightTarget[] = [];

  for (const sentence of tokenize(text, {}, rules)) {
    if (sentence.words.length < minWords) continue;

    const fitsInOneSearch = escapeForWordSearch(sentence.text).length <= WORD_SEARCH_MAX_LENGTH;
    const startSearch = searchPrefix(sentence.text);
    const occurrence = seen.get(startSearch) ?? 0;
    seen.set(startSearch, occurrence + 1);

    targets.push({
      sentence: sentence.text,
      words: sentence.words.length,
      startSearch,
      endSearch: fitsInOneSearch ? null : searchSuffix(sentence.text),
      occurrence,
    });
  }
  return targets;
}
