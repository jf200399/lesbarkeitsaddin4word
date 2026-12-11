/*
 * Passiv-Verdacht für russische Sätze – bewusst einfache Heuristik (geprüft).
 *
 * Ein Satz hat Passiv-Verdacht, wenn direkt auf eine Form von „быть“ ein mutmaßliches kurzes
 * Passivpartizip folgt („был построен“, „была принята“, „было решено“, „будут рассмотрены“).
 * Dazwischen dürfen nur Wörter aus BETWEEN stehen („не“, „уже“, „бы“ …).
 *
 * Kurzes Partizip = kleingeschrieben und auf
 * - -ан, -ян, -ен, -ён (построен, решён, написан) oder
 * - -ыт, -ит, -ят, -ут, -ат (закрыт, убит, принят, начат),
 * jeweils ohne Endung oder mit -а, -о, -ы; mindestens zwei Buchstaben vor der Endung.
 * Keine Partizipien: Substantive (план, страна, цена, результат, кандидат …) und
 * Kurzadjektive (должен, нужен, занят, богат, женат …), auch mit „не-“ (недоволен, неуверен).
 *
 * Kurze Partizipien ohne Hilfsverb („Дом построен“) zählen getrennt (hasShortParticipleHintRu,
 * eigene Zeile). Grenze: Passiv mit -ся („строится“) wird nicht erkannt (Hinweis in der Oberfläche).
 * Alle Listen in NFC.
 */

import { nfcSet } from "./shared";
import type { WordListDefinition } from "./types";

/** Formen von „быть“. */
const BYT: ReadonlySet<string> = nfcSet([
  "быть",
  "был",
  "была",
  "было",
  "были",
  "буду",
  "будешь",
  "будет",
  "будем",
  "будете",
  "будут",
  "будь",
  "будьте",
]);

/** Wörter, die zwischen „быть“ und Partizip stehen dürfen (kleingeschrieben). */
const BETWEEN: ReadonlySet<string> = nfcSet([
  "не",
  "бы",
  "же",
  "уже",
  "также",
  "тоже",
  "всегда",
  "никогда",
  "ещё",
  "еще",
  "часто",
  "сегодня",
  "вчера",
  "недавно",
  "давно",
  "официально",
  "полностью",
  "быстро",
  "наконец",
  "впервые",
  "специально",
  "успешно",
]);

/** Alle Formen (-, -а, -о, -ы) zu einer Grundform auf Konsonant. */
function shortForms(words: string[]): string[] {
  return words.flatMap((w) => [w, w + "а", w + "о", w + "ы"]);
}

/** Substantive mit Partizip-Endung (mit Kasusformen), nie Partizip. */
const NOUNS: ReadonlySet<string> = nfcSet([
  // auf -ан/-ат/-ит/-ут/-ен (mit -а, -о, -ы)
  ...shortForms([
    "план",
    "роман",
    "стакан",
    "океан",
    "экран",
    "банан",
    "ресторан",
    "диван",
    "карман",
    "туман",
    "обман",
    "вулкан",
    "орган",
    "чемодан",
    "капитан",
    "фонтан",
    "баран",
    "кабан",
    "таракан",
    "великан",
    "результат",
    "кандидат",
    "депутат",
    "адвокат",
    "аппарат",
    "формат",
    "автомат",
    "салат",
    "брат",
    "солдат",
    "визит",
    "кредит",
    "лимит",
    "аппетит",
    "бандит",
    "транзит",
    "депозит",
    "маршрут",
    "институт",
    "абсолют",
    "член",
    "опыт",
    "атрибут",
    "квадрат",
    "штат",
    "плакат",
    "томат",
  ]),
  "тут",
  // auf -ана/-ена/-ата/-ита/-ута/-ыта/-ята (mit Plural)
  ...[
    "страна",
    "охрана",
    "сцена",
    "стена",
    "цена",
    "арена",
    "смена",
    "замена",
    "измена",
    "зарплата",
    "плата",
    "оплата",
    "доплата",
    "палата",
    "цитата",
    "лопата",
    "граната",
    "защита",
    "орбита",
    "элита",
    "минута",
  ].flatMap((w) => [w, w.slice(0, -1) + "ы"]),
  "колено",
  "копыто",
  "копыта",
  "ребята",
  "котята",
  // Adverb auf -уто
  "круто",
  "дебаты",
]);

/** Kurzadjektive (Zustand, Modalität) in allen Formen – kein Passiv. */
const SHORT_ADJECTIVES: ReadonlySet<string> = nfcSet([
  ...[
    ["должен", "должна", "должно", "должны"],
    ["нужен", "нужна", "нужно", "нужны"],
    ["согласен", "согласна", "согласно", "согласны"],
    ["уверен", "уверена", "уверено", "уверены"],
    ["доволен", "довольна", "довольно", "довольны"],
    ["способен", "способна", "способно", "способны"],
    ["свободен", "свободна", "свободно", "свободны"],
    ["влюблён", "влюблена", "влюблено", "влюблены"],
    ["пьян", "пьяна", "пьяно", "пьяны"],
    ["занят", "занята", "занято", "заняты"],
    ["богат", "богата", "богато", "богаты"],
    ["женат", "женаты"],
    ["виноват", "виновата", "виновато", "виноваты"],
    ["силён", "сильна", "сильно", "сильны"],
    ["умён", "умна", "умно", "умны"],
    ["голоден", "голодна", "голодно", "голодны"],
    ["склонен", "склонна", "склонно", "склонны"],
    ["равен", "равна", "равно", "равны"],
    ["верен", "верна", "верно", "верны"],
    ["благодарен", "благодарна", "благодарно", "благодарны"],
    ["ответствен", "ответственна", "ответственно", "ответственны"],
  ].flat(),
  // auf -ен (nur die männliche Form endet wie ein Partizip)
  "интересен",
  "полезен",
  "бесполезен",
  "опасен",
  "важен",
  "известен",
  "болен",
  "вреден",
  "честен",
  "прекрасен",
  "ужасен",
  "беден",
  "бледен",
]);

/** Kurzadjektiv, auch verneint mit „не-“ (недоволен, неуверен, несогласен, неизвестен). */
function isShortAdjective(word: string): boolean {
  return (
    SHORT_ADJECTIVES.has(word) || (word.startsWith("не") && SHORT_ADJECTIVES.has(word.slice(2)))
  );
}

/** Mutmaßliches kurzes Passivpartizip (kleingeschrieben). */
const PARTICIPLE = /^\p{Ll}{2,}(?:ан|ян|ен|ён|ыт|ит|ят|ут|ат)[аоы]?$/u;

export function isParticipleRu(word: string): boolean {
  word = word.normalize("NFC");
  if (word !== word.toLowerCase()) return false;
  if (NOUNS.has(word) || isShortAdjective(word)) return false;
  return PARTICIPLE.test(word);
}

/** Passiv-Verdacht für einen Satz (Wörter in Textreihenfolge). */
export function hasPassiveHintRu(sentenceWords: string[]): boolean {
  const words = sentenceWords.map((w) => w.normalize("NFC"));
  const lower = words.map((w) => w.toLowerCase());
  for (let i = 0; i < words.length; i++) {
    if (!BYT.has(lower[i])) continue;
    for (let j = i + 1; j < words.length; j++) {
      if (isParticipleRu(words[j])) return true;
      if (!BETWEEN.has(lower[j])) break;
    }
  }
  return false;
}

// ---------------------------------------------------------------------------
// Kurzes Partizip ohne Hilfsverb (eigene Zeile, nicht im Passiv-Verdacht)
// ---------------------------------------------------------------------------

/*
 * Treffer: kurzes Partizip ohne Form von „быть“ davor („Решение принято.“, „Документ утверждён
 * приказом.“) – im Präsens die übliche Passivform der Amtssprache.
 * - Neutrum auf -ано, -яно, -ено, -ёно, -ато, -ято, -ыто, -ито, -уто (Vokal vor н/т): Adverbien wie
 *   „важно“, „можно“, „конечно“, „понятно“ fallen so heraus. Am Satzanfang auch großgeschrieben
 *   („Принято решение …“).
 * - Übrige Formen (-ан, -ян, -ен, -ён, -ыт mit -, -а, -ы; -ит, -ят, -ут, -ат mit -а, -ы) mit denselben
 *   Ausschlusslisten wie beim Passiv-Verdacht. Endungslos auf -ит, -ят, -ут, -ат zählen nur Wörter
 *   aus BARE_T_PARTICIPLES, weil so auch Verbformen enden (говорит, говорят, идут, держат).
 * - Kein Treffer, wenn davor (ggf. über BETWEEN) eine Form von „быть“ steht: Das zählt der
 *   Passiv-Verdacht.
 */

const NEUTER = /^\p{Ll}{2,}(?:ан|ян|ен|ён|ат|ят|ыт|ит|ут)о$/u;
const BARE_VERB_LIKE = /(?:ит|ят|ут|ат)$/u;

/** Endungslose Partizipien auf -ит, -ят, -ут, -ат (sonst meist Verbformen). */
const BARE_T_PARTICIPLES: ReadonlySet<string> = nfcSet([
  "принят",
  "взят",
  "снят",
  "понят",
  "отнят",
  "поднят",
  "обнят",
  "нанят",
  "изъят",
  "начат",
  "сжат",
  "смят",
  "распят",
  "убит",
  "разбит",
  "забит",
  "пробит",
  "сбит",
  "сшит",
  "налит",
  "вылит",
  "прожит",
  "обут",
  "раздут",
  "надут",
  "согнут",
]);

function isParticipleWithoutAuxiliary(word: string, first: boolean): boolean {
  const lower = word.toLowerCase();
  if (NEUTER.test(lower)) {
    if (word !== lower && !first) return false;
    return !NOUNS.has(lower) && !isShortAdjective(lower);
  }
  if (!isParticipleRu(word)) return false;
  if (BARE_VERB_LIKE.test(lower)) return BARE_T_PARTICIPLES.has(lower);
  return true;
}

/** Steht vor Position i (ggf. über BETWEEN-Wörter) eine Form von „быть“? */
function afterByt(lower: string[], i: number): boolean {
  for (let j = i - 1; j >= 0; j--) {
    if (BYT.has(lower[j])) return true;
    if (!BETWEEN.has(lower[j])) return false;
  }
  return false;
}

/** Kurzes Partizip ohne Hilfsverb im Satz (Wörter in Textreihenfolge). */
export function hasShortParticipleHintRu(sentenceWords: string[]): boolean {
  const words = sentenceWords.map((w) => w.normalize("NFC"));
  const lower = words.map((w) => w.toLowerCase());
  return words.some(
    (word, i) => isParticipleWithoutAuxiliary(word, i === 0) && !afterByt(lower, i)
  );
}

/** Wortlisten der Heuristik für die Sprachseiten (nur Anzeige). */
export const PASSIVE_LISTS_RU: readonly WordListDefinition[] = [
  { title: { de: "Formen von „быть“", en: "Forms of “быть”" }, words: [...BYT] },
  {
    title: {
      de: "Erlaubt zwischen Hilfsverb und Partizip",
      en: "Allowed between auxiliary and participle",
    },
    words: [...BETWEEN],
  },
  {
    title: { de: "Substantive (keine Partizipien)", en: "Nouns (not participles)" },
    words: [...NOUNS],
  },
  {
    title: { de: "Kurzadjektive (keine Partizipien)", en: "Short adjectives (not participles)" },
    words: [...SHORT_ADJECTIVES],
  },
  {
    title: { de: "Endungslose Partizipien auf -т", en: "Participles in -т without ending" },
    words: [...BARE_T_PARTICIPLES],
  },
];
