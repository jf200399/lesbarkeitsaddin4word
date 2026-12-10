/*
 * Silbenzählung für italienische Wörter (ROADMAP-Sprachen.md, Phase 3).
 * Zählregeln der Fixtures: tests/fixtures/it/README.md.
 *
 * Verfahren (Vokalgruppen):
 * - Starke Vokale: a, e, o und alle Vokale mit Akzent (à è é ì í ò ó ù ú).
 *   Schwache Vokale: i, u (und y).
 * - Benachbarte Vokale bilden eine Silbe, sobald ein schwacher beteiligt ist
 *   (Diphthonge ia, ie, io, iu, ua, ue, uo, ai, ei, oi, au, eu, ui: piat-to, lui, poi, dei, uo-mo;
 *   Triphthonge: miei, tuoi). Zwei starke Vokale nebeneinander sind ein Hiatus (er-ro-ne-a-men-te).
 * - „i“ nach c oder g vor einem Vokal ist stumm (cia, gio: spiag-gia, gior-no).
 * - Hiatus bei betontem schwachem Vokal ohne Akzentzeichen (mi-o, pa-u-ra, vi-a,
 *   ter-mi-no-lo-gi-a) lässt sich ohne Betonungswissen nicht erkennen: Ausnahmeliste.
 * - Apostrophe zählen nicht; elidierte Formen haben so viele Silben wie Vokalgruppen
 *   („l'“ = 0, „un'“ = 1, „dell'“ = 1). Wörter ohne Vokal zählen 0 (keine Mindestsilbe).
 * - Bindestrich-Wörter: Teile einzeln zählen und summieren.
 */

/** Bindestrich-Varianten, an denen Komposita aufgeteilt werden. */
const HYPHEN_SPLIT = /[-\u2010\u2011]/;

const APOSTROPHES = /['’]/g;

const STRONG = "aeoàèéìíòóùú";
const WEAK = "iuy";

/**
 * Wörter mit Hiatus am betonten Vokal oder anderer Abweichung (kleingeschrieben, ohne Apostroph).
 * Vorrang vor der Berechnung.
 */
export const SYLLABLE_EXCEPTIONS_IT: ReadonlyMap<string, number> = new Map([
  // Roadmap
  ["mio", 2],
  ["mia", 2],
  ["mie", 2],
  ["via", 2],
  ["vie", 2],
  ["paura", 3],
  ["paure", 3],
  ["ciao", 1], // ia-o: „ao“ bildet hier eine Silbe (Roadmap: ciao = 1)
  // betontes -ìa / -ìe (Fixtures: ter-mi-no-lo-gì-a)
  ["terminologia", 6],
  ["terminologie", 6],
  ["tecnologia", 5],
  ["tecnologie", 5],
  ["biologia", 5],
  ["energia", 4],
  ["energie", 4],
  ["magia", 3],
  ["farmacia", 4],
  ["farmacie", 4],
  ["polizia", 4],
  ["allegria", 4],
  ["geografia", 5],
  ["filosofia", 5],
  ["fotografia", 5],
  ["fotografie", 5],
  ["zia", 2],
  ["zio", 2],
]);

const cache = new Map<string, number>();

function vowelKind(w: string, i: number): "strong" | "weak" | null {
  const c = w[i];
  if (STRONG.includes(c)) return "strong";
  if (!WEAK.includes(c)) return null;
  // stummes i: ci, gi vor Vokal (cia, gio; nach Konsonant, beginnt also keine eigene Silbe)
  if (c === "i") {
    const prev = w[i - 1] ?? "";
    const next = w[i + 1] ?? "";
    if ((prev === "c" || prev === "g") && next !== "" && (STRONG + WEAK).includes(next)) {
      return null;
    }
  }
  return "weak";
}

function countPart(part: string): number {
  const exception = SYLLABLE_EXCEPTIONS_IT.get(part);
  if (exception !== undefined) return exception;

  let syllables = 0;
  let prev: "strong" | "weak" | null = null;
  for (let i = 0; i < part.length; i++) {
    const kind = vowelKind(part, i);
    if (kind === null) {
      prev = null;
      continue;
    }
    if (prev === null || (prev === "strong" && kind === "strong")) syllables++;
    prev = kind;
  }
  return syllables;
}

/** Zählt die Silben eines italienischen Wortes. Wörter ohne Vokal (auch „l'“) ergeben 0. */
export function countSyllablesIt(word: string): number {
  const key = word.trim().normalize("NFC").toLowerCase().replace(APOSTROPHES, "");
  const cached = cache.get(key);
  if (cached !== undefined) return cached;

  const exception = SYLLABLE_EXCEPTIONS_IT.get(key);
  const result =
    exception ??
    key
      .split(HYPHEN_SPLIT)
      .filter((part) => /\p{L}/u.test(part))
      .reduce((sum, part) => sum + countPart(part), 0);

  cache.set(key, result);
  return result;
}
