/*
 * Silbenzählung für ukrainische Wörter (Phase 11).
 * Zählregeln der Fixtures: tests/fixtures/uk/README.md.
 *
 * Jeder Vokalbuchstabe (а е є и і ї о у ю я) ist eine Silbe. Vorher NFC, damit й und ї aus
 * Kombinationszeichen als ein Buchstabe gelten. Apostrophe (', ’, ʼ) zählen nicht.
 * Bindestrich-Wörter werden als Ganzes gezählt. Wörter ohne Vokal zählen 0 (в, з – laut
 * Fixtures). Ausnahmeliste hat Vorrang.
 */

import { nfc } from "./languages/shared";

const VOWEL = /[аеєиіїоуюя]/g;

/** Wörter mit abweichender Silbenzahl (kleingeschrieben). Vorrang vor der Berechnung. */
export const SYLLABLE_EXCEPTIONS_UK: ReadonlyMap<string, number> = new Map();

const cache = new Map<string, number>();

/** Zählt die Silben eines ukrainischen Wortes. Wörter ohne Vokal ergeben 0. */
export function countSyllablesUk(word: string): number {
  const key = nfc(word.trim()).toLowerCase();
  const cached = cache.get(key);
  if (cached !== undefined) return cached;

  const result = SYLLABLE_EXCEPTIONS_UK.get(key) ?? (key.match(VOWEL) ?? []).length;
  cache.set(key, result);
  return result;
}
