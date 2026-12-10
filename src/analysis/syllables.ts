/*
 * Silbenzählung für deutsche Wörter.
 *
 * Verfahren (siehe CLAUDE.md, Abschnitt „Silbenzählung (Deutsch)“):
 * 1. Bindestrich-Komposita an den Bindestrichen aufteilen, Teile einzeln zählen.
 * 2. Jeden Teil mit Silbentrennmustern (Paket `hyphen`, reformierte Rechtschreibung
 *    `de-1996`, TeX-Muster) in Segmente trennen.
 * 3. Pro Segment die Vokalgruppen zählen, mindestens 1 pro Segment.
 * 4. Ausnahmeliste hat Vorrang.
 *
 * Trennmuster finden Wortfugen zuverlässig, trennen aber keine Einzelbuchstaben
 * am Wortrand ab („Abend“, „Ofen“) – das gleicht die Vokalgruppen-Zählung aus.
 */

import { hyphenateSync } from "hyphen/de-1996";

/** Weicher Trennstrich, den `hyphen` an den Trennstellen einfügt. */
const SOFT_HYPHEN = "\u00AD";

/** Bindestrich-Varianten, an denen Komposita aufgeteilt werden: Bindestrich-Minus, U+2010, U+2011. */
const HYPHEN_SPLIT = /[-\u2010\u2011]/;

const VOWELS = new Set(["a", "e", "i", "o", "u", "ä", "ö", "ü", "y"]);

/** Diphthonge und Dehnungen, die als eine Vokalgruppe zählen. */
const VOWEL_PAIRS = new Set(["ei", "ai", "au", "eu", "äu", "ie", "aa", "ee", "oo"]);

/**
 * Wörter, bei denen das Verfahren falsch zählt (kleingeschrieben).
 * Hat Vorrang vor der Berechnung.
 */
export const SYLLABLE_EXCEPTIONS: ReadonlyMap<string, number> = new Map([
  // „I-dee“: Trennmuster trennen nicht, „ee“ ist hier zweisilbig (I-de-e).
  ["idee", 3],
]);

const cache = new Map<string, number>();

/**
 * Zählt die Vokalgruppen in einem Trennsegment (mindestens 1).
 * Die Paare aus VOWEL_PAIRS zählen als eine Gruppe, jeder andere Vokal einzeln.
 */
function countVowelGroups(segment: string): number {
  let groups = 0;
  let i = 0;
  while (i < segment.length) {
    if (VOWELS.has(segment[i])) {
      groups++;
      i += VOWEL_PAIRS.has(segment.slice(i, i + 2)) ? 2 : 1;
    } else {
      i++;
    }
  }
  return Math.max(groups, 1);
}

/** Zählt die Silben eines Wortteils ohne Bindestrich (bereits kleingeschrieben). */
function countPart(part: string): number {
  const exception = SYLLABLE_EXCEPTIONS.get(part);
  if (exception !== undefined) return exception;

  const segments = hyphenateSync(part, { hyphenChar: SOFT_HYPHEN, minWordLength: 1 }).split(
    SOFT_HYPHEN
  );
  return segments.reduce((sum, segment) => sum + countVowelGroups(segment), 0);
}

/**
 * Zählt die Silben eines deutschen Wortes.
 * Gibt 0 zurück, wenn das Wort keine Buchstaben enthält.
 */
export function countSyllables(word: string): number {
  const key = word.trim().normalize("NFC").toLowerCase();
  const cached = cache.get(key);
  if (cached !== undefined) return cached;

  let result: number;
  const exception = SYLLABLE_EXCEPTIONS.get(key);
  if (exception !== undefined) {
    result = exception;
  } else {
    result = key
      .split(HYPHEN_SPLIT)
      .filter((part) => /\p{L}/u.test(part))
      .reduce((sum, part) => sum + countPart(part), 0);
  }

  cache.set(key, result);
  return result;
}

/**
 * Liefert die Trennung durch `hyphen` mit „|“ als Trennzeichen –
 * zur Fehlersuche und für die Anzeige der Rohwerte.
 */
export function hyphenateForDebug(word: string): string {
  return hyphenateSync(word.toLowerCase(), { hyphenChar: "|", minWordLength: 1 });
}
