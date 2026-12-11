/*
 * Passiv-Verdacht für polnische Sätze – bewusst einfache Heuristik (geprüft).
 *
 * 1. Passiv-Verdacht (hasPassiveHintPl): Form von „być“ oder „zostać“ (auch „zostawać“), direkt
 *    gefolgt von einem mutmaßlichen Passivpartizip („został przeprowadzony“, „są wydawane“,
 *    „zostaną opublikowane“). Dazwischen dürfen nur Wörter aus BETWEEN stehen („nie“, „już“ …).
 *    Partizip = kleingeschrieben und auf
 *    - -any/-ana/-ane, -ony/-ona/-one, -ęty/-ęta/-ęte, -yty/-yta/-yte, -uty/-uta/-ute,
 *      -ity/-ita/-ite, -arty/-arta/-arte (Singular und Plural Nicht-Personalform),
 *    - -ani, -eni, -ęci, -yci, -uci, -arci (Personalform Plural: „zostali wybrani“),
 *    außer Adjektiven wie „zielony“, „drewniany“, „święty“, „zmęczony“ (NON_PARTICIPLES).
 * 2. Unpersönliche Form auf -no/-to (hasImpersonalHintPl, eigene Zeile): „przeprowadzono“,
 *    „stwierdzono“, „przyjęto“ – typisch für Amtssprache, verschweigt wie das Passiv, wer handelt.
 *    Endungen -ano, -ono, -ęto, -yto, -uto, -ito, mindestens 6 Buchstaben; außer Adverbien und
 *    Substantiven wie „zielono“, „święto“, „kopyto“ („rano“, „miasto“ fallen ohnehin heraus).
 *
 * Grenzen: Passiv mit „się“ („buduje się domy“) wird nicht erkannt; Satzglieder zwischen
 * Hilfsverb und Partizip („został przez sąd uznany“) unterbrechen. Alle Listen in NFC.
 */

import { nfcSet } from "./shared";
import type { WordListDefinition } from "./types";

/** Formen von „być“ und „zostać“/„zostawać“. */
const AUXILIARIES: ReadonlySet<string> = nfcSet([
  // być
  "być",
  "jestem",
  "jesteś",
  "jest",
  "jesteśmy",
  "jesteście",
  "są",
  "byłem",
  "byłam",
  "byłeś",
  "byłaś",
  "był",
  "była",
  "było",
  "byliśmy",
  "byłyśmy",
  "byliście",
  "byłyście",
  "byli",
  "były",
  "będę",
  "będziesz",
  "będzie",
  "będziemy",
  "będziecie",
  "będą",
  "byłby",
  "byłaby",
  "byłoby",
  "byliby",
  "byłyby",
  "bądź",
  "bądźcie",
  // zostać
  "zostać",
  "zostałem",
  "zostałam",
  "zostałeś",
  "zostałaś",
  "został",
  "została",
  "zostało",
  "zostaliśmy",
  "zostałyśmy",
  "zostaliście",
  "zostałyście",
  "zostali",
  "zostały",
  "zostanę",
  "zostaniesz",
  "zostanie",
  "zostaniemy",
  "zostaniecie",
  "zostaną",
  "zostałby",
  "zostałaby",
  "zostałoby",
  "zostaliby",
  "zostałyby",
  "zostań",
  // zostawać (wiederholtes Passiv: „zostaje wybrany“)
  "zostawać",
  "zostaję",
  "zostajesz",
  "zostaje",
  "zostajemy",
  "zostajecie",
  "zostają",
  "zostawał",
  "zostawała",
  "zostawało",
  "zostawali",
  "zostawały",
]);

/** Wörter, die zwischen Hilfsverb und Partizip stehen dürfen (kleingeschrieben). */
const BETWEEN: ReadonlySet<string> = nfcSet([
  "nie",
  "już",
  "też",
  "także",
  "również",
  "często",
  "zawsze",
  "nigdy",
  "jeszcze",
  "wtedy",
  "teraz",
  "dziś",
  "właśnie",
  "wreszcie",
  "szybko",
  "całkowicie",
  "oficjalnie",
  "ostatnio",
  "niedawno",
  "wkrótce",
  "natychmiast",
]);

/**
 * Formen eines Adjektivs auf -y: -y, -a, -e und die Personalform Plural
 * (-ony → -eni: zieleni; -ty → -ci: święci, otwarci; sonst -i: drewniani).
 */
function adjectiveForms(words: string[]): string[] {
  return words.flatMap((w) => {
    const stem = w.slice(0, -1);
    const personal = stem.endsWith("on")
      ? stem.slice(0, -2) + "eni"
      : stem.endsWith("t")
        ? stem.slice(0, -1) + "ci"
        : stem + "i";
    return [w, stem + "a", stem + "e", personal];
  });
}

/** Adjektive mit Partizip-Endung (alle Formen) – nach „być“ meist Eigenschaft, kein Passiv. */
const NON_PARTICIPLES: ReadonlySet<string> = nfcSet(
  adjectiveForms([
    // Farben und Eigenschaften auf -ony
    "zielony",
    "czerwony",
    "słony",
    "szalony",
    "uczony",
    "zmęczony",
    "zadowolony",
    "zdziwiony",
    "przekonany",
    "zakochany",
    "pijany",
    "ograniczony",
    // Stoffadjektive auf -any
    "drewniany",
    "szklany",
    "słomiany",
    "skórzany",
    "gliniany",
    "lniany",
    // -ęty, -yty, -arty
    "święty",
    "zawzięty",
    "skryty",
    "znakomity",
    "obfity",
    "uparty",
    "otwarty",
  ])
);

/** Mutmaßliches Passivpartizip (kleingeschrieben). */
const PARTICIPLE = /^\p{Ll}{2,}(?:(?:an|on|ęt|yt|ut|it|art)[yae]|ani|eni|ęci|yci|uci|arci)$/u;

export function isParticiplePl(word: string): boolean {
  word = word.normalize("NFC");
  if (word !== word.toLowerCase()) return false;
  if (NON_PARTICIPLES.has(word)) return false;
  return PARTICIPLE.test(word);
}

/** Passiv-Verdacht für einen Satz (Wörter in Textreihenfolge). */
export function hasPassiveHintPl(sentenceWords: string[]): boolean {
  const words = sentenceWords.map((w) => w.normalize("NFC"));
  const lower = words.map((w) => w.toLowerCase());
  for (let i = 0; i < words.length; i++) {
    if (!AUXILIARIES.has(lower[i])) continue;
    for (let j = i + 1; j < words.length; j++) {
      if (isParticiplePl(words[j])) return true;
      if (!BETWEEN.has(lower[j])) break;
    }
  }
  return false;
}

// ---------------------------------------------------------------------------
// Unpersönliche Form auf -no/-to (eigene Zeile, nicht im Passiv-Verdacht)
// ---------------------------------------------------------------------------

const IMPERSONAL = /^\p{Ll}{3,}(?:an|on|ęt|yt|ut|it)o$/u;

/** Wörter mit dieser Endung, die keine unpersönliche Verbform sind (kleingeschrieben). */
const NON_IMPERSONAL: ReadonlySet<string> = nfcSet([
  "zielono",
  "czerwono",
  "szalono",
  "święto",
  "koryto",
  "kopyto",
]);

/**
 * Unpersönliche Form auf -no/-to im Satz (mindestens 6 Buchstaben); am Satzanfang darf sie
 * großgeschrieben sein.
 */
export function hasImpersonalHintPl(sentenceWords: string[]): boolean {
  return sentenceWords.some((w, i) => {
    const word = w.normalize("NFC");
    const lower = word.toLowerCase();
    if (i > 0 && word !== lower) return false;
    return IMPERSONAL.test(lower) && !NON_IMPERSONAL.has(lower);
  });
}

/** Wortlisten der Heuristik für die Sprachseiten (nur Anzeige). */
export const PASSIVE_LISTS_PL: readonly WordListDefinition[] = [
  {
    title: {
      de: "Formen von „być“, „zostać“, „zostawać“",
      en: "Forms of “być”, “zostać”, “zostawać”",
    },
    words: [...AUXILIARIES],
  },
  {
    title: {
      de: "Erlaubt zwischen Hilfsverb und Partizip",
      en: "Allowed between auxiliary and participle",
    },
    words: [...BETWEEN],
  },
  {
    title: {
      de: "Keine Partizipien (gleich aussehende Wörter)",
      en: "Not participles (look-alike words)",
    },
    words: [...NON_PARTICIPLES],
  },
  {
    title: { de: "Keine unpersönlichen Formen auf -no/-to", en: "Not impersonal forms in -no/-to" },
    words: [...NON_IMPERSONAL],
  },
];
