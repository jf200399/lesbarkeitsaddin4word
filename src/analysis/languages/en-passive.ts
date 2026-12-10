/*
 * Passiv-Verdacht für englische Sätze – bewusst einfache Heuristik.
 *
 * Ein Satz hat Passiv-Verdacht, wenn auf eine Form von „be“ (am, is, are, was, were,
 * be, been, being, auch verneint: isn’t, wasn’t …) innerhalb der nächsten drei Wörter
 * ein mutmaßliches Partizip folgt („was approved“, „is not always checked“,
 * „has been written“, „is being built“).
 *
 * Partizip = kleingeschrieben und
 * - endet auf -ed (mindestens 4 Buchstaben), außer Wörtern wie „need, speed, hundred“,
 * - oder steht in der Liste unregelmäßiger Partizipien (written, built, known …).
 *
 * Grenzen: Adjektive auf -ed („she was tired“, „is interested“) geben Fehltreffer;
 * Passiv mit „get“ („got fired“) und verkürzte Formen („it’s done“) werden nicht erkannt.
 */

const BE_FORMS: ReadonlySet<string> = new Set([
  "am",
  "is",
  "are",
  "was",
  "were",
  "be",
  "been",
  "being",
  "isn't",
  "aren't",
  "wasn't",
  "weren't",
]);

/** Wie viele Wörter zwischen „be“ und Partizip stehen dürfen, plus eins (not, always, being …). */
const WINDOW = 3;

/** Wörter auf -ed, die kein Partizip sind. */
const ED_NON_PARTICIPLES: ReadonlySet<string> = new Set([
  "need",
  "seed",
  "feed",
  "speed",
  "breed",
  "deed",
  "weed",
  "greed",
  "bleed",
  "proceed",
  "succeed",
  "exceed",
  "indeed",
  "hundred",
  "kindred",
  "sacred",
  "naked",
  "wicked",
  "rugged",
  "ragged",
  "shed",
  "bed",
  "red",
  "wed",
]);

/** Unregelmäßige Partizipien (Auswahl häufiger Verben). */
const IRREGULAR_PARTICIPLES: ReadonlySet<string> = new Set([
  "arisen",
  "begun",
  "bent",
  "bitten",
  "blown",
  "born",
  "borne",
  "bought",
  "bound",
  "broken",
  "brought",
  "built",
  "burnt",
  "caught",
  "chosen",
  "cut",
  "dealt",
  "done",
  "drawn",
  "driven",
  "eaten",
  "fallen",
  "fed",
  "felt",
  "forbidden",
  "forgiven",
  "forgotten",
  "fought",
  "found",
  "frozen",
  "given",
  "grown",
  "heard",
  "held",
  "hidden",
  "hit",
  "hung",
  "hurt",
  "kept",
  "known",
  "laid",
  "led",
  "left",
  "lent",
  "lost",
  "made",
  "meant",
  "met",
  "overseen",
  "overtaken",
  "paid",
  "put",
  "read",
  "rewritten",
  "said",
  "seen",
  "sent",
  "set",
  "shaken",
  "shot",
  "shown",
  "shut",
  "sold",
  "sought",
  "spent",
  "split",
  "spoken",
  "spread",
  "stolen",
  "struck",
  "sung",
  "sunk",
  "swept",
  "sworn",
  "taken",
  "taught",
  "thought",
  "thrown",
  "told",
  "torn",
  "understood",
  "undertaken",
  "withdrawn",
  "won",
  "worn",
  "woven",
  "written",
]);

/** Mutmaßliches Partizip (Groß-/Kleinschreibung zählt: Namen wie „Ted“ sind keine). */
export function isParticipleEn(word: string): boolean {
  if (word !== word.toLowerCase()) return false;
  if (IRREGULAR_PARTICIPLES.has(word)) return true;
  return word.length >= 4 && word.endsWith("ed") && !ED_NON_PARTICIPLES.has(word);
}

function normalizeApostrophe(word: string): string {
  return word.replace(/’/g, "'");
}

/** Passiv-Verdacht für einen Satz (Wörter in Textreihenfolge). */
export function hasPassiveHintEn(words: string[]): boolean {
  for (let i = 0; i < words.length; i++) {
    if (!BE_FORMS.has(normalizeApostrophe(words[i]).toLowerCase())) continue;
    for (let j = i + 1; j <= i + WINDOW && j < words.length; j++) {
      if (isParticipleEn(words[j])) return true;
    }
  }
  return false;
}
