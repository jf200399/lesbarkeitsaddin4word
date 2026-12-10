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
 * - Hiatus bei betontem schwachem Vokal ohne Akzentzeichen lässt sich ohne Betonungswissen nicht
 *   erkennen. Dafür gibt es Suffix-Regeln für betontes -ìa/-ìe am Wortende (-logia, -grafia,
 *   -sofia, -nomia, -crazia, -patia, -terapia, -scopia, -fobia und Plural auf -ie:
 *   ter-mi-no-lo-gì-a, de-mo-cra-zì-a, e-co-no-mì-a) und eine Ausnahmeliste für Einzelwörter
 *   (mì-o, ì-o, pa-ù-ra, vì-a, ma-gì-a …). Gegenbeispiele mit Diphthong bleiben unberührt
 *   (sto-ria, gra-zia, I-ta-lia).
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
  ["io", 2], // ì-o (Wörterbuchtrennung)
  ["mio", 2],
  ["mia", 2],
  ["mie", 2],
  ["via", 2],
  ["vie", 2],
  ["paura", 3],
  ["paure", 3],
  ["ciao", 1], // ia-o: „ao“ bildet hier eine Silbe (Roadmap: ciao = 1)
  // betontes -ìa / -ìe ohne passendes Suffix (Wörter mit Suffix: HIATUS_SUFFIXES)
  ["biologia", 5], // bi-o-lo-gì-a: Suffix -logia gibt +1, „io“ hier aber zusätzlich Hiatus
  ["biologie", 5],
  ["energia", 4],
  ["energie", 4],
  ["magia", 3],
  ["farmacia", 4],
  ["farmacie", 4],
  ["polizia", 4],
  ["allegria", 4],
  ["zia", 2],
  ["zio", 2],
]);

/**
 * Endungen mit betontem -ìa/-ìe (Hiatus): Das Verfahren zählt „ia“/„ie“ als eine Silbe,
 * hier sind es zwei – also eine Silbe mehr.
 */
const HIATUS_SUFFIXES: readonly string[] = [
  "logia",
  "logie",
  "grafia",
  "grafie",
  "sofia",
  "sofie",
  "nomia",
  "nomie",
  "crazia",
  "crazie",
  "patia",
  "patie",
  "terapia",
  "terapie",
  "scopia",
  "scopie",
  "fobia",
  "fobie",
];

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

  let syllables = HIATUS_SUFFIXES.some((suffix) => part.endsWith(suffix)) ? 1 : 0;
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
