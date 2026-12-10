/*
 * Silbenzählung für englische Wörter (ROADMAP-Sprachen.md, Phase 1).
 *
 * Gezählt werden die Silben der Aussprache, wie sie Wörterbücher angeben
 * (Merriam-Webster): „jumped“ = 1, „wanted“ = 2, „table“ = 2.
 *
 * Verfahren:
 * 1. Kleinschreiben, Apostrophe entfernen („don’t“ → „dont“), an Bindestrichen aufteilen.
 * 2. Ausnahmeliste hat Vorrang (ganzes Wort, sonst je Trennsegment).
 * 3. Jeden Teil mit den Trennmustern `hyphen/en-us` (TeX) in Segmente trennen.
 * 4. Je Segment die Vokalgruppen zählen:
 *    - Vokale a e i o u (auch mit Akzent), y nur, wenn kein Vokal folgt (yes, player = play|er).
 *    - u nach q ist kein Vokal (queen), u nach g vor Vokal auch nicht (guess, league).
 *    - Benachbarte Vokale bilden eine Gruppe, außer ia, io, iu, ua (radio, lion, giant) –
 *      dort zwei Gruppen, ausgenommen nach c, g, s, t, x (social, region, mansion, nation).
 *    - Ein Vokal mit Trema (naïve) beginnt immer eine neue Gruppe.
 * 5. Regeln je Segment (wenn es mindestens 2 Gruppen hat):
 *    - stummes End-e: Konsonant + e zählt nicht (make, create = cre|ate),
 *      außer Konsonant + -le am Wortende (table, little);
 *    - -ed am Wortende ist nur nach t/d eine eigene Silbe (jumped 1, wanted 2);
 *    - -es am Wortende ist nur nach s, x, z, c, g, ch, sh und Konsonant + l eine eigene Silbe
 *      (makes 1, boxes 2, places 2, tables 2).
 * 6. -sm am Wortende bekommt eine Silbe dazu (prism, chasm = 2).
 * 7. Jedes Segment zählt mindestens 1.
 */

import { hyphenateSync } from "hyphen/en-us";

const SOFT_HYPHEN = "\u00AD";

/** Bindestrich-Varianten, an denen Komposita aufgeteilt werden. */
const HYPHEN_SPLIT = /[-\u2010\u2011]/;

/** Apostrophe werden vor der Zählung entfernt. */
const APOSTROPHES = /['’]/g;

const VOWELS = "aeiouàáâãåèéêìíîòóôõùúû";
/** Vokale mit Trema beginnen immer eine eigene Silbe (naïve, Zoë). */
const DIAERESIS = "äëïöüÿ";

/** Vokalpaare, die meist zwei Silben sind (radio, lion, giant, actual). */
const HIATUS = new Set(["ia", "io", "iu", "ua"]);
/** Vor diesen Konsonanten ist i + Vokal eine Silbe (social, region, mansion, nation, anxious). */
const PALATAL_BEFORE_I = "cgstx";

/**
 * Wörter, bei denen das Verfahren falsch zählt (kleingeschrieben, ohne Apostroph).
 * Gilt für ganze Wörter und für Trennsegmente („every|thing“). Werte nach Merriam-Webster.
 */
export const SYLLABLE_EXCEPTIONS_EN: ReadonlyMap<string, number> = new Map([
  // ea/ee/eo ohne Trennung als zwei Silben gesprochen
  ["idea", 3],
  ["ideas", 3],
  ["area", 3],
  ["areas", 3],
  ["video", 3],
  ["videos", 3],
  // e wird nicht gesprochen
  ["every", 2],
  ["business", 2],
  ["businesses", 3],
  // End-e wird gesprochen
  ["recipe", 3],
  ["recipes", 3],
  ["cafe", 2],
  ["cafes", 2],
  ["karate", 3],
  ["coyote", 3],
  ["coyotes", 3],
  ["naive", 2],
  // silbisches m ohne Vokal
  ["rhythm", 2],
  ["rhythms", 2],
]);

const cache = new Map<string, number>();

function isVowelAt(s: string, i: number): boolean {
  const c = s[i];
  if (c === undefined) return false;
  if (DIAERESIS.includes(c)) return true;
  // y vor einem Vokal ist Konsonant (yes, beyond, player → play|er)
  if (c === "y") return !isPlainVowel(s[i + 1]);
  // qu, gu + Vokal: u ist kein Vokal (queen, quiet, guess, league)
  if (c === "u") {
    const prev = s[i - 1];
    if (prev === "q") return false;
    if (prev === "g" && (isPlainVowel(s[i + 1]) || s[i + 1] === "y")) return false;
  }
  return VOWELS.includes(c);
}

function isPlainVowel(c: string | undefined): boolean {
  return c !== undefined && (VOWELS.includes(c) || DIAERESIS.includes(c));
}

/** Zählt die Vokalgruppen eines Segments (ohne Mindestwert). */
function countVowelGroups(seg: string): number {
  let groups = 0;
  for (let i = 0; i < seg.length; i++) {
    if (!isVowelAt(seg, i)) continue;
    if (i > 0 && isVowelAt(seg, i - 1) && !DIAERESIS.includes(seg[i])) {
      const pair = seg[i - 1] + seg[i];
      const hiatus =
        HIATUS.has(pair) &&
        !(pair[0] === "i" && PALATAL_BEFORE_I.includes(seg[i - 2] ?? "")) &&
        !(pair === "ua" && seg[i - 2] === "q");
      if (!hiatus) continue; // gleiche Gruppe
    }
    groups++;
  }
  return groups;
}

/** Zählt die Silben eines Trennsegments. `isLast`: Segment steht am Wortende. */
function countSegment(seg: string, isLast: boolean): number {
  const exception = SYLLABLE_EXCEPTIONS_EN.get(seg);
  if (exception !== undefined) return exception;

  let n = countVowelGroups(seg);
  const len = seg.length;
  const consonantAt = (i: number) => i >= 0 && !isVowelAt(seg, i);

  if (n >= 2) {
    if (seg.endsWith("e") && consonantAt(len - 2)) {
      // stummes End-e – außer Konsonant + -le am Wortende (table, little)
      const consonantLe = isLast && seg[len - 2] === "l" && consonantAt(len - 3);
      if (!consonantLe) n--;
    } else if (isLast && seg.endsWith("ed") && consonantAt(len - 3)) {
      // -ed nur nach t/d eine eigene Silbe (wanted, needed – aber jumped, played)
      if (!"td".includes(seg[len - 3])) n--;
    } else if (isLast && seg.endsWith("es") && consonantAt(len - 3)) {
      // -es nach Zischlaut (boxes, places, changes, wishes) und nach Konsonant + l (tables)
      const sibilant = "sxzcg".includes(seg[len - 3]) || /(ch|sh)es$/.test(seg);
      const consonantLes = seg[len - 3] === "l" && consonantAt(len - 4);
      if (!sibilant && !consonantLes) n--;
    }
  }
  // silbisches m: prism, chasm, sarcasm
  if (isLast && seg.endsWith("sm")) n++;
  return Math.max(n, 1);
}

/** Zählt die Silben eines Wortteils ohne Bindestrich (kleingeschrieben, ohne Apostroph). */
function countPart(part: string): number {
  const exception = SYLLABLE_EXCEPTIONS_EN.get(part);
  if (exception !== undefined) return exception;

  const segments = hyphenateSync(part, { hyphenChar: SOFT_HYPHEN, minWordLength: 1 }).split(
    SOFT_HYPHEN
  );
  return segments.reduce((sum, seg, i) => sum + countSegment(seg, i === segments.length - 1), 0);
}

/**
 * Zählt die Silben eines englischen Wortes.
 * Gibt 0 zurück, wenn das Wort keine Buchstaben enthält.
 */
export function countSyllablesEn(word: string): number {
  const key = word.trim().normalize("NFC").toLowerCase().replace(APOSTROPHES, "");
  const cached = cache.get(key);
  if (cached !== undefined) return cached;

  const result = key
    .split(HYPHEN_SPLIT)
    .filter((part) => /\p{L}/u.test(part))
    .reduce((sum, part) => sum + countPart(part), 0);

  cache.set(key, result);
  return result;
}

/** Trennung durch `hyphen/en-us` mit „|“ – zur Fehlersuche. */
export function hyphenateEnForDebug(word: string): string {
  return hyphenateSync(word.toLowerCase(), { hyphenChar: "|", minWordLength: 1 });
}
