/*
 * Silbenzählung für russische Wörter (ROADMAP-Sprachen.md, Phase 9).
 * Zählregeln der Fixtures: tests/fixtures/ru/README.md.
 *
 * Verfahren (Roadmap): Jeder Vokalbuchstabe (а е ё и о у ы э ю я) ist eine Silbe. Das stimmt im
 * Russischen ausnahmslos, weil jede Silbe genau einen Vokal hat.
 * - Text wird vorher in NFC gebracht: „й“ und „ё“ aus Grundbuchstabe + Kombinationszeichen
 *   werden so zu einem Buchstaben („й“ ist kein Vokal).
 * - Bindestrich-Wörter: Teile einzeln zählen und summieren (кто-то = 2).
 * - Wörter ohne Vokal zählen 0 (Präpositionen в, с, к – laut Fixtures).
 */

import { nfc } from "./languages/shared";

const VOWELS = /[аеёиоуыэюя]/gu;

/** Wörter mit abweichender Silbenzahl (kleingeschrieben). Vorrang vor der Berechnung. */
export const SYLLABLE_EXCEPTIONS_RU: ReadonlyMap<string, number> = new Map();

/** Zählt die Silben eines russischen Wortes. Wörter ohne Vokal ergeben 0. */
export function countSyllablesRu(word: string): number {
  const key = nfc(word.trim()).toLowerCase();
  const exception = SYLLABLE_EXCEPTIONS_RU.get(key);
  if (exception !== undefined) return exception;
  return key.match(VOWELS)?.length ?? 0;
}
