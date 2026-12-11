/*
 * Passiv-Verdacht für englische Sätze – bewusst einfache Heuristik.
 * Angezeigt wird ein Verdacht („Passiv-Verdacht“), kein sicherer Befund.
 *
 * Ein Satz hat Passiv-Verdacht, wenn direkt auf eine Form von „be“ (am, is, are, was, were,
 * be, been, being, auch verneint: isn’t, wasn’t …) ein mutmaßliches Partizip folgt.
 * Dazwischen dürfen nur Wörter aus BETWEEN stehen (Verneinung, häufige Adverbien, being/been):
 * „was approved“, „is not always checked“, „has been written“, „is being built“,
 * „was quickly approved“. Jedes andere Wort unterbricht die Prüfung – so gibt
 * „The problem is that we needed more time“ keinen Treffer.
 *
 * Partizip = kleingeschrieben und
 * - steht in der Liste unregelmäßiger Partizipien (written, built, known …),
 * - oder endet auf -ed (mindestens 4 Buchstaben), außer Wörtern wie „need, speed, hundred“
 *   und Adjektiven, die nach „be“ fast immer einen Zustand beschreiben („tired, interested“).
 *
 * Grenzen (hingenommen): Passiv mit „get“ („got fired“) und Kurzformen („it’s done“,
 * „they’re paid“) werden nicht erkannt; Formen, die auch Grundform oder Präteritum sind
 * (cut, put, set, read, left), können Fehltreffer geben.
 */

import type { WordListDefinition } from "./types";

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

/** Wörter, die zwischen der Form von „be“ und dem Partizip stehen dürfen (kleingeschrieben). */
const BETWEEN: ReadonlySet<string> = new Set([
  "not",
  "n't",
  "never",
  "always",
  "also",
  "often",
  "usually",
  "already",
  "still",
  "just",
  "really",
  "rarely",
  "generally",
  "typically",
  "being",
  "been",
  "then",
  "now",
  "sometimes",
  "frequently",
  "quickly",
  "carefully",
  "recently",
  "currently",
  "fully",
  "widely",
  "clearly",
]);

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
  "bed",
  "red",
  "wed",
]);

/** Adjektive auf -ed, die nach „be“ fast immer einen Zustand beschreiben, kein Passiv. */
const STATE_ADJECTIVES: ReadonlySet<string> = new Set([
  "tired",
  "interested",
  "bored",
  "excited",
  "worried",
  "pleased",
  "satisfied",
  "surprised",
  "concerned",
  "married",
  "retired",
  "experienced",
  "qualified",
  "ashamed",
  "crowded",
  "detailed",
  "advanced",
  "sophisticated",
  "complicated",
  "supposed",
]);

/** Unregelmäßige Partizipien (Auswahl häufiger Verben). */
const IRREGULAR_PARTICIPLES: ReadonlySet<string> = new Set([
  "arisen",
  "beaten",
  "begun",
  "bent",
  "bitten",
  "blown",
  "born",
  "borne",
  "bought",
  "bound",
  "bred",
  "broken",
  "brought",
  "built",
  "burnt",
  "cast",
  "caught",
  "chosen",
  "cost",
  "cut",
  "dealt",
  "done",
  "drawn",
  "driven",
  "eaten",
  "fallen",
  "fed",
  "felt",
  "fled",
  "flown",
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
  "lit",
  "lost",
  "made",
  "meant",
  "met",
  "mistaken",
  "misunderstood",
  "overcome",
  "overheard",
  "overseen",
  "overtaken",
  "overthrown",
  "paid",
  "proven",
  "put",
  "read",
  "rebuilt",
  "redone",
  "retold",
  "rewritten",
  "said",
  "seen",
  "sent",
  "set",
  "shaken",
  "shed",
  "shot",
  "shown",
  "shut",
  "sold",
  "sought",
  "sped",
  "spent",
  "split",
  "spoken",
  "spread",
  "spun",
  "stolen",
  "struck",
  "stuck",
  "sung",
  "sunk",
  "swept",
  "sworn",
  "taken",
  "taught",
  "thought",
  "thrown",
  "thrust",
  "told",
  "torn",
  "understood",
  "undertaken",
  "undone",
  "upset",
  "withdrawn",
  "won",
  "worn",
  "wound",
  "woven",
  "written",
]);

/** Mutmaßliches Partizip (Groß-/Kleinschreibung zählt: Namen wie „Ted“ sind keine). */
export function isParticipleEn(word: string): boolean {
  if (word !== word.toLowerCase()) return false;
  if (IRREGULAR_PARTICIPLES.has(word)) return true;
  if (ED_NON_PARTICIPLES.has(word) || STATE_ADJECTIVES.has(word)) return false;
  return word.length >= 4 && word.endsWith("ed");
}

function normalize(word: string): string {
  return word.replace(/’/g, "'").toLowerCase();
}

/** Passiv-Verdacht für einen Satz (Wörter in Textreihenfolge). */
export function hasPassiveHintEn(words: string[]): boolean {
  for (let i = 0; i < words.length; i++) {
    if (!BE_FORMS.has(normalize(words[i]))) continue;
    for (let j = i + 1; j < words.length; j++) {
      if (isParticipleEn(words[j])) return true;
      if (!BETWEEN.has(normalize(words[j]))) break;
    }
  }
  return false;
}

/** Wortlisten der Heuristik für die Sprachseiten (nur Anzeige). */
export const PASSIVE_LISTS_EN: readonly WordListDefinition[] = [
  { title: { de: "Formen von „be“", en: "Forms of “be”" }, words: [...BE_FORMS] },
  {
    title: {
      de: "Erlaubt zwischen Hilfsverb und Partizip",
      en: "Allowed between auxiliary and participle",
    },
    words: [...BETWEEN],
  },
  {
    title: { de: "Unregelmäßige Partizipien", en: "Irregular participles" },
    words: [...IRREGULAR_PARTICIPLES],
  },
  {
    title: {
      de: "Wörter auf -ed, die keine Partizipien sind",
      en: "Words in -ed that are not participles",
    },
    words: [...ED_NON_PARTICIPLES],
  },
  {
    title: { de: "Zustandsadjektive (zählen nicht)", en: "State adjectives (not counted)" },
    words: [...STATE_ADJECTIVES],
  },
];
