/*
 * Silbenzählung für tschechische Wörter (ROADMAP-Sprachen.md, Phase 8).
 * Zählregeln der Fixtures: tests/fixtures/cs/README.md.
 *
 * Verfahren (Silbenkerne zählen, Roadmap):
 * - Vokale a á e é ě i í o ó u ú ů y ý sind Silbenkerne, auch nebeneinander (se-ni-o-ry).
 * - Diphthonge ou, au, eu zählen als ein Kern (jsou = 1, au-to = 2). Grenze: Vorsilbe vor u
 *   (po-u-čit) zählt eine Silbe zu wenig.
 * - Silbisches r/l: r oder l zwischen zwei Konsonanten (vlk = 1, krk = 1, Br-no = 2, srd-ce = 2).
 *   Am Wortende nach einem Konsonanten ist nur r ein Kern (ví-tr, me-tr = 2); l dort nicht,
 *   weil es meist die Vergangenheitsform ist (pro-běhl = 2, řekl = 1, laut Fixtures).
 * - Bindestrich-Wörter: Teile einzeln zählen und summieren.
 * - Wörter ohne Kern zählen 0 (Präpositionen v, k, s, z – laut Fixtures). Ausnahmeliste hat Vorrang.
 */

import { nfc } from "./languages/shared";

/** Bindestrich-Varianten, an denen Komposita aufgeteilt werden. */
const HYPHEN_SPLIT = /[-\u2010\u2011]/;

const APOSTROPHES = /['’]/g;

const VOWELS = "aáeéěiíoóuúůyý";

/** Erste Buchstaben der Diphthonge ou, au, eu. */
const DIPHTHONG_FIRST = "oae";

/** Wörter mit abweichender Silbenzahl (kleingeschrieben). Vorrang vor der Berechnung. */
export const SYLLABLE_EXCEPTIONS_CS: ReadonlyMap<string, number> = new Map();

const cache = new Map<string, number>();

function isConsonant(c: string | undefined): boolean {
  return c !== undefined && /\p{L}/u.test(c) && !VOWELS.includes(c);
}

function countPart(part: string): number {
  const exception = SYLLABLE_EXCEPTIONS_CS.get(part);
  if (exception !== undefined) return exception;

  let syllables = 0;
  for (let i = 0; i < part.length; i++) {
    const c = part[i];
    if (VOWELS.includes(c)) {
      syllables++;
      // Diphthong ou/au/eu: das u gehört zum selben Kern
      if (DIPHTHONG_FIRST.includes(c) && part[i + 1] === "u") i++;
      continue;
    }
    if ((c === "r" || c === "l") && isConsonant(part[i - 1])) {
      const next = part[i + 1];
      // zwischen Konsonanten; am Wortende nur r
      if (isConsonant(next) || (next === undefined && c === "r")) syllables++;
    }
  }
  return syllables;
}

/** Zählt die Silben eines tschechischen Wortes. Wörter ohne Silbenkern ergeben 0. */
export function countSyllablesCs(word: string): number {
  const key = nfc(word.trim()).toLowerCase().replace(APOSTROPHES, "");
  const cached = cache.get(key);
  if (cached !== undefined) return cached;

  const exception = SYLLABLE_EXCEPTIONS_CS.get(key);
  const result =
    exception ??
    key
      .split(HYPHEN_SPLIT)
      .filter((part) => /\p{L}/u.test(part))
      .reduce((sum, part) => sum + countPart(part), 0);

  cache.set(key, result);
  return result;
}
