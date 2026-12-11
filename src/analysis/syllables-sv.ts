/*
 * Silbenzählung für schwedische Wörter (Phase 10).
 * Zählregeln der Fixtures: tests/fixtures/sv/README.md.
 *
 * Verfahren (Vokalbuchstaben zählen):
 * - Jeder Vokalbuchstabe (a e i o u y å ä ö) ist ein Silbenkern, auch nebeneinander
 *   (re-a-lis-tiskt, mu-se-um). Vokale mit Akzent zählen wie der Grundvokal (i-dé-er, ar-mé,
 *   ka-fé, mü-sli): Dafür werden die Akzente vor dem Zählen entfernt.
 * - Buchstabenkürzel, die buchstabiert werden, stehen in der Ausnahmeliste (EU, TV, USA).
 * - io in den Endungen -tion/-sion ist eine Silbe (in-for-ma-tion, na-tio-nell, pen-sio-nen).
 *   Gilt nur mit einem Buchstaben vor t/s, damit „tio“ (ti-o) und „tionde“ zwei bzw. drei Silben
 *   behalten.
 * - au und eu (Lehnwörter) sind eine Silbe (Eu-ro-pa, au-gu-sti, neu-tral, re-stau-rang).
 *   Ausnahmen: „be-“ vor u (be-und-ra) und die Endungen -eum/-eer (mu-se-um, ly-ce-um).
 * - Bindestrich-Wörter: Teile einzeln zählen und summieren.
 * - Wörter ohne Vokal zählen 0 (erlaubt laut README). Ausnahmeliste hat Vorrang.
 */

import { nfc } from "./languages/shared";

/** Bindestrich-Varianten, an denen Komposita aufgeteilt werden. */
const HYPHEN_SPLIT = /[-\u2010\u2011]/;

const APOSTROPHES = /['\u2019\u02BC]/g;

/** Nach dem Entfernen der Akzente (NFD ohne Zeichen \p{M}) bleiben nur Grundvokale. */
const VOWEL = /[aeiouy]/g;

/** io in -tion/-sion (mit einem Buchstaben davor): eine Silbe statt zwei. */
const TION = /\p{L}[ts]io(?=n)/gu;

/** au/eu: eine Silbe statt zwei. */
const DIPHTHONG = /[ae]u/g;

/** au/eu, die doch zwei Silben sind: be-u… (beundra) und -eum/-eer am Wortende (museum). */
const DIPHTHONG_EXCEPTIONS = [/^beu/, /eums?$/, /eum(?:et|en)$/];

/** Wörter mit abweichender Silbenzahl (kleingeschrieben). Vorrang vor der Berechnung. */
export const SYLLABLE_EXCEPTIONS_SV: ReadonlyMap<string, number> = new Map([
  // buchstabierte Kürzel (bestätigt)
  ["eu", 2],
  ["fn", 2],
  ["tv", 2],
  ["svt", 3],
  ["usa", 3],
]);

const cache = new Map<string, number>();

function countPart(part: string): number {
  const exception = SYLLABLE_EXCEPTIONS_SV.get(part);
  if (exception !== undefined) return exception;

  // å → a, ä → a, ö → o, é → e: alles Grundvokale
  const plain = part.normalize("NFD").replace(/\p{M}/gu, "");
  let syllables = (plain.match(VOWEL) ?? []).length;
  syllables -= (part.match(TION) ?? []).length;
  // au/eu nur aus echten a/e, nicht aus ä/é (ä-u getrennt)
  if (!DIPHTHONG_EXCEPTIONS.some((re) => re.test(part))) {
    syllables -= (part.match(DIPHTHONG) ?? []).length;
  }
  return Math.max(0, syllables);
}

/** Zählt die Silben eines schwedischen Wortes. Wörter ohne Vokal ergeben 0. */
export function countSyllablesSv(word: string): number {
  const key = nfc(word.trim()).toLowerCase().replace(APOSTROPHES, "");
  const cached = cache.get(key);
  if (cached !== undefined) return cached;

  const exception = SYLLABLE_EXCEPTIONS_SV.get(key);
  const result =
    exception ??
    key
      .split(HYPHEN_SPLIT)
      .filter((part) => /\p{L}/u.test(part))
      .reduce((sum, part) => sum + countPart(part), 0);

  cache.set(key, result);
  return result;
}
