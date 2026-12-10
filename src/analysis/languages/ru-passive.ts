/*
 * Passiv-Verdacht für russische Sätze – bewusst einfache Heuristik (Entwurf, noch zu prüfen).
 *
 * Ein Satz hat Passiv-Verdacht, wenn direkt auf eine Form von „быть“ ein mutmaßliches kurzes
 * Passivpartizip folgt („был построен“, „была принята“, „было решено“, „будут рассмотрены“).
 * Dazwischen dürfen nur Wörter aus BETWEEN stehen („не“, „уже“, „бы“ …).
 *
 * Kurzes Partizip = kleingeschrieben und auf
 * - -ан, -ян, -ен, -ён (построен, решён, написан) oder
 * - -ыт, -ит, -ят, -ут, -ат (закрыт, убит, принят, начат),
 * jeweils ohne Endung oder mit -а, -о, -ы; mindestens zwei Buchstaben vor der Endung.
 * Keine Partizipien: Substantive (план, страна, стена, результат, кандидат …) und
 * Kurzadjektive (должен, нужен, согласен, уверен, доволен …).
 *
 * Grenzen: Passiv mit -ся („строится“) und kurze Partizipien ohne Hilfsverb im Präsens
 * („Дом построен в 1900 году“) werden nicht erkannt (Hinweis in der Oberfläche).
 * Alle Listen in NFC.
 */

import { nfcSet } from "./shared";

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

/** Wörter mit Partizip-Endung, die nach „быть“ meist kein Passiv sind. */
const NON_PARTICIPLES: ReadonlySet<string> = nfcSet([
  // Substantive auf -ан/-ат/-ит/-ут (mit Kasusformen auf -а, -ы)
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
  ]),
  "тут",
  // Substantive auf -ана/-ена (mit Plural)
  "страна",
  "страны",
  "охрана",
  "охраны",
  "сцена",
  "сцены",
  "стена",
  "стены",
  "арена",
  "арены",
  "смена",
  "смены",
  "замена",
  "замены",
  "измена",
  "измены",
  "колено",
  // Kurzadjektive (Zustand, Modalität)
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
  ].flat(),
  // Kurzadjektive auf -ен (nur die männliche Form endet wie ein Partizip)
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

/** Mutmaßliches kurzes Passivpartizip (kleingeschrieben). */
const PARTICIPLE = /^\p{Ll}{2,}(?:ан|ян|ен|ён|ыт|ит|ят|ут|ат)[аоы]?$/u;

export function isParticipleRu(word: string): boolean {
  word = word.normalize("NFC");
  if (word !== word.toLowerCase()) return false;
  if (NON_PARTICIPLES.has(word)) return false;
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
