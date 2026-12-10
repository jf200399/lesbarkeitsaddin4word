/*
 * Silbenzählung für polnische Wörter (ROADMAP-Sprachen.md, Phase 7).
 * Zählregeln der Fixtures: tests/fixtures/pl/README.md.
 *
 * Verfahren (Vokale zählen, Roadmap):
 * - Jeder Vokal (a ą e ę i o ó u y) ist ein Silbenkern; benachbarte Vokale gehören zu
 *   verschiedenen Silben (na-u-ka, mu-ze-um).
 * - i vor einem Vokal ist kein eigener Silbenkern, sondern zeigt die Erweichung an
 *   (nie = 1, mie-szka, śnia-da-nie, co-dzien-nie, zro-zu-mia-łość).
 * - au und eu am Wortanfang bilden eine Silbe (au-to, au-tor, Eu-ro-pa, eu-ro); im Wortinneren
 *   bleiben sie getrennt, weil dort meist eine Vorsilbe davorsteht (na-u-ka, za-u-fa-nie,
 *   na-u-czy-ciel). Ausnahme: Lehnwörter mit au/eu im Inneren (INNER_DIPHTHONG_STEMS:
 *   pau-za, re-stau-ra-cja, neu-tral-ny, te-ra-peu-ta, far-ma-ceu-ta, reu-ma-tyzm), alle Formen.
 * - Bindestrich-Wörter: Teile einzeln zählen und summieren.
 * - Wörter ohne Vokal zählen 0 (Präpositionen w, z – laut Fixtures). Ausnahmeliste hat Vorrang.
 */

import { nfc } from "./languages/shared";

/** Bindestrich-Varianten, an denen Komposita aufgeteilt werden. */
const HYPHEN_SPLIT = /[-\u2010\u2011]/;

const APOSTROPHES = /['’]/g;

const VOWELS = "aąeęioóuy";

/** au/eu am Wortanfang: eine Silbe (Lehnwörter: auto, Europa). */
const INITIAL_DIPHTHONG = /^[ae]u/;

/**
 * Wortanfänge von Lehnwörtern mit au/eu im Wortinneren als einer Silbe (alle gebeugten Formen
 * und Ableitungen: pauzy, restauracji, neutralność, terapeutka, reumatyczny).
 */
const INNER_DIPHTHONG_STEMS: readonly string[] = [
  "pauz",
  "restaurac",
  "neutral",
  "terapeut",
  "farmaceut",
  "reumat",
];

/** Wörter mit abweichender Silbenzahl (kleingeschrieben). Vorrang vor der Berechnung. */
export const SYLLABLE_EXCEPTIONS_PL: ReadonlyMap<string, number> = new Map();

const cache = new Map<string, number>();

function countPart(part: string): number {
  const exception = SYLLABLE_EXCEPTIONS_PL.get(part);
  if (exception !== undefined) return exception;

  let syllables = 0;
  for (let i = 0; i < part.length; i++) {
    if (!VOWELS.includes(part[i])) continue;
    // i vor Vokal: Erweichung, kein Silbenkern
    const next = part[i + 1];
    if (part[i] === "i" && next !== undefined && VOWELS.includes(next)) continue;
    syllables++;
  }
  if (INITIAL_DIPHTHONG.test(part)) syllables--;
  if (INNER_DIPHTHONG_STEMS.some((stem) => part.startsWith(stem))) syllables--;
  return syllables;
}

/** Zählt die Silben eines polnischen Wortes. Wörter ohne Vokal ergeben 0. */
export function countSyllablesPl(word: string): number {
  const key = nfc(word.trim()).toLowerCase().replace(APOSTROPHES, "");
  const cached = cache.get(key);
  if (cached !== undefined) return cached;

  const exception = SYLLABLE_EXCEPTIONS_PL.get(key);
  const result =
    exception ??
    key
      .split(HYPHEN_SPLIT)
      .filter((part) => /\p{L}/u.test(part))
      .reduce((sum, part) => sum + countPart(part), 0);

  cache.set(key, result);
  return result;
}
