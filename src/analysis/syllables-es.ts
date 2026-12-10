/*
 * Silbenzählung für spanische Wörter (ROADMAP-Sprachen.md, Phase 2).
 * Zählregeln der Fixtures: tests/fixtures/es/README.md.
 *
 * Verfahren (Vokalgruppen, Diphthong oder Hiatus über den Akzent):
 * - Starke Vokale: a, e, o sowie alle Vokale mit Akzent (á, é, í, ó, ú).
 *   Schwache Vokale: i, u, ü und y, wenn kein Vokal folgt (y, hoy, muy, Uruguay).
 * - Benachbarte Vokale bilden eine Silbe (Diphthong, Triphthong: pue-blo, ciu-dad, buey),
 *   außer zwei starke Vokale nebeneinander (Hiatus: le-er, dí-a, rí-o, ma-íz).
 * - u nach q ist stumm (que, qui), ebenso u nach g vor e/i (gue, gui); ü wird gesprochen (pin-güi-no).
 * - h ist ein Konsonant und trennt Vokalgruppen (a-hí, pro-hí-be); bei einem Diphthong über
 *   ein h hinweg („ahu-ma-do“) zählt das Verfahren deshalb eine Silbe zu viel.
 * - Bindestrich-Wörter: Teile einzeln zählen und summieren.
 * - Wörter ohne Vokal zählen 0 Silben (laut Fixtures erlaubt, keine Mindestsilbe).
 */

/** Bindestrich-Varianten, an denen Komposita aufgeteilt werden. */
const HYPHEN_SPLIT = /[-\u2010\u2011]/;

const STRONG = "aeoáéíóú";
const WEAK = "iuü";

/**
 * Wörter, bei denen das Verfahren falsch zählt (kleingeschrieben). Vorrang vor der Berechnung.
 * Vorerst leer: alle Fixture-Wörter zählt das Verfahren richtig.
 */
export const SYLLABLE_EXCEPTIONS_ES: ReadonlyMap<string, number> = new Map();

const cache = new Map<string, number>();

/** Art des Zeichens an Position i: starker Vokal, schwacher Vokal oder kein Vokal. */
function vowelKind(w: string, i: number): "strong" | "weak" | null {
  const c = w[i];
  if (STRONG.includes(c)) return "strong";
  if (c === "u") {
    const prev = w[i - 1];
    const next = w[i + 1] ?? "";
    // stummes u: que, qui, gue, gui (auch mit Akzent: guí, qué)
    if (prev === "q" || (prev === "g" && "eiéí".includes(next) && next !== "")) return null;
  }
  if (WEAK.includes(c)) return "weak";
  // y ist Vokal, wenn kein Vokal folgt (y, hoy, muy) – sonst Konsonant (yo, mayo)
  if (c === "y") {
    const next = w[i + 1] ?? "";
    return next !== "" && (STRONG.includes(next) || WEAK.includes(next)) ? null : "weak";
  }
  return null;
}

function countPart(part: string): number {
  const exception = SYLLABLE_EXCEPTIONS_ES.get(part);
  if (exception !== undefined) return exception;

  let syllables = 0;
  let prev: "strong" | "weak" | null = null;
  for (let i = 0; i < part.length; i++) {
    const kind = vowelKind(part, i);
    if (kind === null) {
      prev = null;
      continue;
    }
    // neue Silbe am Beginn einer Vokalgruppe oder bei Hiatus (zwei starke Vokale)
    if (prev === null || (prev === "strong" && kind === "strong")) syllables++;
    prev = kind;
  }
  return syllables;
}

/**
 * Zählt die Silben eines spanischen Wortes. Wörter ohne Vokal ergeben 0.
 */
export function countSyllablesEs(word: string): number {
  const key = word.trim().normalize("NFC").toLowerCase();
  const cached = cache.get(key);
  if (cached !== undefined) return cached;

  const exception = SYLLABLE_EXCEPTIONS_ES.get(key);
  const result =
    exception ??
    key
      .split(HYPHEN_SPLIT)
      .filter((part) => /\p{L}/u.test(part))
      .reduce((sum, part) => sum + countPart(part), 0);

  cache.set(key, result);
  return result;
}
