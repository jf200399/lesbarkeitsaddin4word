/*
 * Passiv-Verdacht für tschechische Sätze – bewusst einfache Heuristik (geprüft).
 *
 * Ein Satz hat Passiv-Verdacht, wenn direkt auf eine Form von „být“ (auch verneint: „nebyl“)
 * ein mutmaßliches Passivpartizip in der Kurzform folgt („byl schválen“, „je zakázáno“,
 * „budou vydány“, „byla přijata“). Dazwischen dürfen nur Wörter aus BETWEEN stehen
 * (Hilfsverb-Klitika jsem, jsi …, häufige Adverbien): „byl jsem pozván“, „byl už schválen“.
 *
 * Partizip (Kurzform) = kleingeschrieben und auf -án, -en, -ěn, -at, -yt, -it, -ut mit den
 * Endungen -, -a, -o, -i, -y (schválen, schválena, zakázáno, přijati, vydány).
 * Langformen („je otevřený“) zählen bewusst nicht: Sie sind meist Eigenschaften.
 * Nach dem Futur von „být“ (budu, bude …) folgt oft ein Infinitiv („bude pracovat“, „budou
 * mluvit“): dort zählen die endungslosen Formen auf -at, -yt, -it, -ut nicht, nur -án/-en/-ěn
 * und Formen mit Endung („budou přijaty“).
 * Vor der Endung stehen mindestens zwei Buchstaben („jen“ fällt so heraus).
 * Keine Partizipien: kurze Wörter (jen, ten, den, sen, onen), Substantive (jeden, týden, plán,
 * plat, zlato, šaty …) und Zustandsformen (spokojen, unaven, schopen, ženat, vdána, bohat …).
 *
 * Grenzen: Das Passiv mit „se“ („staví se nový most“) wird nicht erkannt (Hinweis in der
 * Oberfläche); Satzglieder zwischen „být“ und Partizip unterbrechen. Alle Listen in NFC.
 */

import { nfcSet } from "./shared";
import type { WordListDefinition } from "./types";

/** Formen von „být“, auch verneint. */
const BYT: ReadonlySet<string> = nfcSet([
  "být",
  "nebýt",
  "jsem",
  "jsi",
  "je",
  "jsme",
  "jste",
  "jsou",
  "není",
  "nejsem",
  "nejsi",
  "nejsme",
  "nejste",
  "nejsou",
  "byl",
  "byla",
  "bylo",
  "byli",
  "byly",
  "nebyl",
  "nebyla",
  "nebylo",
  "nebyli",
  "nebyly",
  "budu",
  "budeš",
  "bude",
  "budeme",
  "budete",
  "budou",
  "nebudu",
  "nebudeš",
  "nebude",
  "nebudeme",
  "nebudete",
  "nebudou",
  "by",
  "bych",
  "bys",
  "bychom",
  "byste",
  "buď",
  "buďte",
]);

/** Futurformen von „být“: Danach steht oft ein Infinitiv. */
const BYT_FUTURE: ReadonlySet<string> = nfcSet([
  "budu",
  "budeš",
  "bude",
  "budeme",
  "budete",
  "budou",
  "nebudu",
  "nebudeš",
  "nebude",
  "nebudeme",
  "nebudete",
  "nebudou",
]);

/** Endungslose Kurzform auf -t, gleich geschrieben wie viele Infinitive (přijat / dělat). */
const BARE_T_FORM = /(?:at|yt|it|ut)$/u;

/** Wörter, die zwischen „být“ und Partizip stehen dürfen (kleingeschrieben). */
const BETWEEN: ReadonlySet<string> = nfcSet([
  // Klitika des Hilfsverbs („byl jsem pozván“)
  "jsem",
  "jsi",
  "jsme",
  "jste",
  "by",
  "bych",
  "bys",
  "bychom",
  "byste",
  // Adverbien
  "už",
  "již",
  "také",
  "též",
  "vždy",
  "vždycky",
  "nikdy",
  "ještě",
  "často",
  "dnes",
  "včera",
  "právě",
  "nakonec",
  "rychle",
  "zcela",
  "úplně",
  "oficiálně",
  "nedávno",
  "brzy",
  "okamžitě",
]);

/** Alle Kurzformen (-, -a, -o, -i, -y) zu einer Grundform. */
function shortForms(words: string[]): string[] {
  return words.flatMap((w) => [w, w + "a", w + "o", w + "i", w + "y"]);
}

/** Wörter mit Partizip-Endung, die nach „být“ meist kein Passiv sind. */
const NON_PARTICIPLES: ReadonlySet<string> = nfcSet([
  // kurze Wörter („Je to jen začátek“)
  "jen",
  "ten",
  "den",
  "sen",
  "onen",
  // Substantive und Zahlwörter
  "jeden",
  "týden",
  "kámen",
  "pramen",
  "plamen",
  "jelen",
  "plán",
  "román",
  "oceán",
  "orgán",
  "tyran",
  "plat",
  "šat",
  "šaty",
  "zlato",
  "blato",
  "arena",
  "koleno",
  "sešit",
  "kredit",
  "limit",
  "profit",
  "koryto",
  "kopyto",
  // Zustandsformen (Kurzform eines Adjektivs, alle Formen)
  ...shortForms([
    "spokojen",
    "unaven",
    "nadšen",
    "ochoten",
    "povinen",
    "schopen",
    "připraven",
    "hoden",
    "ženat",
    "nemocen",
    "vinen",
    "svoboden",
    "bohat",
  ]),
  "vdána",
  "vdány",
]);

/** Mutmaßliches Passivpartizip in der Kurzform (kleingeschrieben). */
const PARTICIPLE = /^\p{Ll}{2,}(?:án|en|ěn|at|yt|it|ut)[aoiy]?$/u;

export function isParticipleCs(word: string): boolean {
  word = word.normalize("NFC");
  if (word !== word.toLowerCase()) return false;
  if (NON_PARTICIPLES.has(word)) return false;
  return PARTICIPLE.test(word);
}

/** Passiv-Verdacht für einen Satz (Wörter in Textreihenfolge). */
export function hasPassiveHintCs(sentenceWords: string[]): boolean {
  const words = sentenceWords.map((w) => w.normalize("NFC"));
  const lower = words.map((w) => w.toLowerCase());
  for (let i = 0; i < words.length; i++) {
    if (!BYT.has(lower[i])) continue;
    const future = BYT_FUTURE.has(lower[i]);
    for (let j = i + 1; j < words.length; j++) {
      if (isParticipleCs(words[j]) && !(future && BARE_T_FORM.test(lower[j]))) return true;
      if (!BETWEEN.has(lower[j])) break;
    }
  }
  return false;
}

/** Wortlisten der Heuristik für die Sprachseiten (nur Anzeige). */
export const PASSIVE_LISTS_CS: readonly WordListDefinition[] = [
  { title: { de: "Formen von „být“", en: "Forms of “být”" }, words: [...BYT] },
  {
    title: {
      de: "Futurformen von „být“ (danach oft Infinitiv)",
      en: "Future forms of “být” (often followed by an infinitive)",
    },
    words: [...BYT_FUTURE],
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
];
