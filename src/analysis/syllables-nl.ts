/*
 * Silbenzählung für niederländische Wörter (ROADMAP-Sprachen.md, Phase 4).
 * Zählregeln der Fixtures: tests/fixtures/nl/README.md.
 *
 * Verfahren (Vokaleinheiten):
 * - Vokale: a, e, i, o, u, y und Vokale mit Akzent oder Trema.
 * - Feste Verbindungen zählen als **eine** Silbe, die längste passende zuerst:
 *   aai, ooi, oei, ieu, eeu (eeuw), aa, ee, oo, uu, ie, oe, eu, ui, ei, ij, ou, au, ai
 *   (moei-te, nieuw, ge-zien, ka-mer, huis, ijs).
 * - Jede andere Vokalfolge ergibt getrennte Silben: re-a-lis-tisch, the-a-ter.
 * - Ein Trema beginnt immer eine neue Silbe (Bel-gi-ë = 3, ru-ï-ne = 3, ge-ïn-te-res-seerd).
 * - „ij“ zählt als Vokal, auch am Wortanfang („IJsland“ = ijs-land = 2).
 * - Apostrophe zählen nicht (auto's = au-to's = 2). Wörter ohne Vokal zählen 0 (keine Mindestsilbe).
 * - Bindestrich-Wörter: Teile einzeln zählen und summieren.
 */

import { nfc } from "./languages/shared";

/** Bindestrich-Varianten, an denen Komposita aufgeteilt werden. */
const HYPHEN_SPLIT = /[-\u2010\u2011]/;

const APOSTROPHES = /['’]/g;

/** Vokale ohne Trema (können Teil einer festen Verbindung sein). */
const PLAIN_VOWELS = "aeiouyáéíóúàèìòùâêîôû";

/** Vokale mit Trema: beginnen immer eine eigene Silbe. */
const DIAERESIS_VOWELS = "äëïöü";

/** Feste Vokalverbindungen (eine Silbe), längste zuerst. */
const VOWEL_UNITS: readonly string[] = [
  "aai",
  "ooi",
  "oei",
  "ieu",
  "eeu",
  "aa",
  "ee",
  "oo",
  "uu",
  "ie",
  "oe",
  "eu",
  "ui",
  "ei",
  "ij",
  "ou",
  "au",
  // nicht in der Roadmap-Liste: „ai“ ohne Trema ist ein Laut (mail, trainen, detail);
  // eine Silbengrenze schreibt das Niederländische mit Trema (maïs)
  "ai",
];

/** Wörter mit abweichender Silbenzahl (kleingeschrieben, ohne Apostroph). Vorrang vor der Berechnung. */
export const SYLLABLE_EXCEPTIONS_NL: ReadonlyMap<string, number> = new Map<string, number>([]);

const cache = new Map<string, number>();

function countPart(part: string): number {
  const exception = SYLLABLE_EXCEPTIONS_NL.get(part);
  if (exception !== undefined) return exception;

  let syllables = 0;
  let i = 0;
  while (i < part.length) {
    const c = part[i];
    if (DIAERESIS_VOWELS.includes(c)) {
      syllables++;
      i++;
      continue;
    }
    if (!PLAIN_VOWELS.includes(c)) {
      i++;
      continue;
    }
    const unit = VOWEL_UNITS.find((u) => part.startsWith(u, i));
    syllables++;
    i += unit ? unit.length : 1;
  }
  return syllables;
}

/** Zählt die Silben eines niederländischen Wortes. Wörter ohne Vokal ergeben 0. */
export function countSyllablesNl(word: string): number {
  const key = nfc(word.trim()).toLowerCase().replace(APOSTROPHES, "");
  const cached = cache.get(key);
  if (cached !== undefined) return cached;

  const exception = SYLLABLE_EXCEPTIONS_NL.get(key);
  const result =
    exception ??
    key
      .split(HYPHEN_SPLIT)
      .filter((part) => /\p{L}/u.test(part))
      .reduce((sum, part) => sum + countPart(part), 0);

  cache.set(key, result);
  return result;
}
