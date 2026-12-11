/*
 * Passiv-Verdacht für ukrainische Sätze – bewusst einfache Heuristik (Entwurf, Phase 11).
 *
 * 1. Passiv-Verdacht: eine Form von „бути“ (auch verneint) und direkt danach ein mutmaßliches
 *    Passivpartizip in der Langform („був підписаний“, „буде прийнята“, „були затверджені“).
 *    Dazwischen dürfen nur Wörter aus BETWEEN stehen („був уже підписаний“).
 *    Partizip = kleingeschrieben, mindestens drei Buchstaben vor der Endung und
 *    - auf -ан-/-ен-/-єн- + Adjektivendung (підписаний, зроблена, освоєні), oder
 *    - auf -ит-/-ут-/-ят- + Adjektivendung (відкритий, забута, прийняті), oder
 *    - aus der Liste PARTICIPLES (розпочатий …).
 *    -ян- (дерев'яний, скляний) ist meist ein Stoffadjektiv und zählt nicht.
 *    Nur einfaches н vor der Endung (старанний, законний sind Adjektive).
 *    Keine Partizipien: Adjektive mit gleicher Endung (зелений, шалений, вчений, поганий, святий,
 *    п'ятий, простий …) und Zustandsformen (задоволений, впевнений, одружений, втомлений …).
 *
 * 2. Eigene Zeile „Unpersönliche Form auf -но/-то (Verdacht)“ (hasImpersonalHintUk): Wörter ab
 *    6 Buchstaben auf -ано/-ено/-єно/-ито/-уто/-ято („зроблено“, „підписано“, „прийнято“) –
 *    typisch für Amtssprache, verschweigt wie das Passiv, wer handelt. Ausgenommen sind Adverbien
 *    gleicher Form (погано, бажано, впевнено, шалено …) und Substantive (свято). Steht davor
 *    „було“/„буде“ („було підписано“), zählt der Fund nur hier, nicht zusätzlich im Passiv-Verdacht.
 *
 * Grenzen: Das Passiv mit -ся („будинок будується“) wird nicht erkannt (Hinweis in der
 * Oberfläche); Adverbien aus Partizipien („організовано“) können Fehltreffer geben.
 * Alle Listen in NFC; Apostrophe in allen Schreibweisen werden vor dem Vergleich vereinheitlicht.
 */

import { nfc, nfcSet } from "./shared";
import type { WordListDefinition } from "./types";

/** Formen von „бути“ (verneint mit „не“ davor: „не був“ wird über „був“ erkannt). */
const BUTY: ReadonlySet<string> = nfcSet([
  "бути",
  "є",
  "був",
  "була",
  "було",
  "були",
  "буду",
  "будеш",
  "буде",
  "будемо",
  "будете",
  "будуть",
]);

/** Wörter, die zwischen „бути“ und Partizip stehen dürfen. */
const BETWEEN: ReadonlySet<string> = nfcSet([
  "не",
  "б",
  "би",
  "вже",
  "уже",
  "ще",
  "також",
  "теж",
  "щойно",
  "повністю",
  "частково",
  "нарешті",
  "раніше",
  "успішно",
  "офіційно",
  "остаточно",
  "давно",
  "нещодавно",
  "тоді",
  "відразу",
  "одразу",
]);

/** Adjektivendungen (alle Geschlechter, Fälle, Plural). */
const ADJ_ENDINGS = ["ий", "а", "е", "і", "им", "ого", "ому", "ою", "ій", "их", "ими", "у"];

const ADJ = `(?:${ADJ_ENDINGS.join("|")})`;

/**
 * Partizip auf -ан-/-ен-/-єн- bzw. -ит-/-ут-/-ят- mit mindestens drei Buchstaben davor.
 * Nur einfaches н: Adjektive mit -нн- (старанний, законний, щоденний) sind keine Partizipien.
 */
const PARTICIPLE = new RegExp(`^\\p{Ll}{3,}(?:(?<!н)(?:ан|ен|єн)|ит|ут|ят)${ADJ}$`, "u");

function forms(stem: string): string[] {
  return ADJ_ENDINGS.map((e) => stem + e);
}

/** Partizipien, die das Muster nicht trifft. */
const PARTICIPLES: ReadonlySet<string> = nfcSet([...forms("розпочат"), ...forms("почат")]);

/** Adjektive und Zustandsformen mit Partizip-Endung (alle Formen). */
const NOT_PARTICIPLES: ReadonlySet<string> = nfcSet(
  [
    // Adjektive
    "зелен",
    "шален",
    "учен",
    "вчен",
    "скажен",
    "навіжен",
    "студен",
    "поган",
    "кохан",
    "жадан",
    "бажан",
    "свят",
    "п'ят",
    "крут",
    "сит",
    "сердит",
    "знаменит",
    "зайнят",
    // Zustandsformen (wie en „tired“, „interested“)
    "задоволен",
    "впевнен",
    "упевнен",
    "одружен",
    "втомлен",
    "стомлен",
    "зацікавлен",
    "здивован",
    "стурбован",
    "переконан",
    "схвильован",
    "розчарован",
  ].flatMap(forms)
);

/** Unpersönliche Formen auf -но/-то. */
const IMPERSONAL = /^\p{L}{3,}(?:ано|ено|єно|ито|уто|ято)$/u;

/** Adverbien und Substantive mit derselben Endung. */
const NOT_IMPERSONAL: ReadonlySet<string> = nfcSet([
  "погано",
  "бажано",
  "небажано",
  "скажено",
  "шалено",
  "зелено",
  "впевнено",
  "упевнено",
  "напружено",
  "схвильовано",
  "стомлено",
  "втомлено",
  "задоволено",
  "здивовано",
  "зацікавлено",
  "стурбовано",
  "переконано",
  "сердито",
  "відкрито",
  "свято",
]);

/** NFC und Apostroph-Varianten (', ’, ʼ) vereinheitlichen. */
function key(word: string): string {
  return nfc(word).replace(/[’\u02BC]/g, "'");
}

/** Mutmaßliches Passivpartizip (Langform, kleingeschrieben). */
export function isParticipleUk(word: string): boolean {
  const w = key(word);
  if (w !== w.toLowerCase() || NOT_PARTICIPLES.has(w)) return false;
  return PARTICIPLES.has(w) || PARTICIPLE.test(w);
}

export function hasPassiveHintUk(words: string[]): boolean {
  for (let i = 0; i < words.length; i++) {
    const w = key(words[i]).toLowerCase();
    if (!BUTY.has(w)) continue;
    for (let j = i + 1; j < words.length; j++) {
      // „було підписано“: zählt nur in der Zeile -но/-то, nicht doppelt
      if (isImpersonalUk(words[j], j)) break;
      if (isParticipleUk(words[j])) return true;
      if (!BETWEEN.has(key(words[j]).toLowerCase())) break;
    }
  }
  return false;
}

/** Unpersönliche Form auf -но/-то an Position i; am Satzanfang auch großgeschrieben. */
function isImpersonalUk(word: string, i: number): boolean {
  const w = key(word);
  const lower = w.toLowerCase();
  if (w !== lower && i > 0) return false;
  return lower.length >= 6 && IMPERSONAL.test(lower) && !NOT_IMPERSONAL.has(lower);
}

/** Satz mit unpersönlicher Form auf -но/-то („Наказ підписано“, „Прийнято рішення“). */
export function hasImpersonalHintUk(words: string[]): boolean {
  return words.some((word, i) => isImpersonalUk(word, i));
}

/** Wortlisten der Heuristik für die Sprachseiten (nur Anzeige). */
export const PASSIVE_LISTS_UK: readonly WordListDefinition[] = [
  { title: { de: "Formen von „бути“", en: "Forms of “бути”" }, words: [...BUTY] },
  {
    title: {
      de: "Erlaubt zwischen Hilfsverb und Partizip",
      en: "Allowed between auxiliary and participle",
    },
    words: [...BETWEEN],
  },
  {
    title: { de: "Adjektivendungen der Partizipien", en: "Adjective endings of participles" },
    words: [...ADJ_ENDINGS],
  },
  {
    title: { de: "Unregelmäßige Partizipien", en: "Irregular participles" },
    words: [...PARTICIPLES],
  },
  {
    title: {
      de: "Adjektive und Zustandsformen (zählen nicht)",
      en: "Adjectives and state forms (not counted)",
    },
    words: [...NOT_PARTICIPLES],
  },
  {
    title: { de: "Keine unpersönlichen Formen auf -но/-то", en: "Not impersonal forms in -но/-то" },
    words: [...NOT_IMPERSONAL],
  },
];
