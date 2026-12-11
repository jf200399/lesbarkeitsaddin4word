import { describe, expect, it } from "vitest";
import { analyzeText, computeIndex, countWordSyllables } from "../src/analysis";
import { fleschOborneva } from "../src/analysis/formulas";
import { getFormula } from "../src/analysis/languages";
import { ru } from "../src/analysis/languages/ru";
import {
  hasPassiveHintRu,
  hasShortParticipleHintRu,
  isParticipleRu,
} from "../src/analysis/languages/ru-passive";
import type { TextStatistics } from "../src/analysis/languages/types";
import { analyzeStyle, findFillers, isNominalization } from "../src/analysis/style";
import { splitSentences, tokenize, tokenizeWords } from "../src/analysis/tokenize";
import { cardViews } from "../src/taskpane/format";

function stats(partial: Partial<TextStatistics>): TextStatistics {
  return {
    sentences: 1,
    words: 1,
    syllables: 1,
    letters: 1,
    longWords: 0,
    polysyllables: 0,
    monosyllables: 0,
    fourPlusSyllableWords: 0,
    wordTypes: 1,
    avgSentenceLength: 0,
    avgSyllablesPerWord: 0,
    longWordShare: 0,
    polysyllableShare: 0,
    monosyllableShare: 0,
    ...partial,
  };
}

const words = (s: string) => tokenizeWords(s, {}, ru.text);

describe("Russische Formeln", () => {
  it("Oborneva = 206,835 − 1,3·ASL − 60,1·ASW", () => {
    expect(fleschOborneva(10, 1.5)).toBeCloseTo(206.835 - 13 - 90.15, 10);
  });

  it("Ampel wie Flesch, Begrenzung 0–100, Stufen wie Flesch", () => {
    const f = getFormula(ru, "fleschOborneva");
    // ASW = 2 → F = 86,635 − 1,3·ASL
    const at = (value: number) =>
      computeIndex(f, stats({ avgSyllablesPerWord: 2, avgSentenceLength: (86.635 - value) / 1.3 }));
    expect(at(60).traffic).toBe("green");
    expect(at(59.9).traffic).toBe("yellow");
    expect(at(50).traffic).toBe("yellow");
    expect(at(49.9).traffic).toBe("red");
    const low = computeIndex(f, stats({ avgSyllablesPerWord: 4, avgSentenceLength: 20 }));
    expect(low.value).toBe(0);
    expect(low.unclampedValue).toBeCloseTo(206.835 - 26 - 240.4, 10);
  });

  it("geprüft: nicht „vorläufig“; Karten Oborneva, Hinweis, LIX", () => {
    expect(ru.formulas.map((f) => [f.id, f.status])).toEqual([
      ["fleschOborneva", "verified"],
      ["lix", "verified"],
    ]);
    expect(ru.cards.map((c) => (c.kind === "formula" ? c.formula : c.id))).toEqual([
      "fleschOborneva",
      "schoolGradeRu",
      "lix",
    ]);
    const [card] = cardViews(analyzeText("Маша живёт в маленьком доме.", {}, ru));
    expect(card.kind === "formula" && card.preliminary).toBe(false);
  });
});

describe("Russische Textregeln", () => {
  it("kyrillische Großbuchstaben beginnen einen Satz", () => {
    expect(splitSentences("Вода холодная. Собака рада!", ru.text)).toHaveLength(2);
  });

  it("wörtliche Rede in «…» mit Gedankenstrich = ein Satz", () => {
    expect(splitSentences("«Нужно писать проще», — считает эксперт.", ru.text)).toHaveLength(1);
    expect(splitSentences("«Нужно писать проще!» — считает эксперт.", ru.text)).toHaveLength(1);
  });

  it("Gedankenstrich vor neuer wörtlicher Rede beginnt einen Satz", () => {
    expect(splitSentences("Он ушёл. — Куда? — спросила она.", ru.text)).toEqual([
      "Он ушёл.",
      "— Куда? — спросила она.",
    ]);
  });

  it("Abkürzungen: vorangestellte beenden nie einen Satz, feste Silben", () => {
    expect(
      splitSentences("По мнению проф. Иванова, это важно. В 2023 г. было иначе.", ru.text)
    ).toHaveLength(2);
    expect(splitSentences("Пришёл г-н Петров. Потом ушёл.", ru.text)).toHaveLength(2);
    expect(countWordSyllables("проф.", ru)).toBe(4);
    expect(countWordSyllables("г.", ru)).toBe(2);
    expect(countWordSyllables("г-н", ru)).toBe(3);
    expect(countWordSyllables("т. д.", ru)).toBe(4);
    expect(words("Яблоки, груши и т. д. дешевле")).toEqual([
      "Яблоки",
      "груши",
      "и",
      "т. д.",
      "дешевле",
    ]);
  });

  it("Initialen beenden keinen Satz, г. vor Großbuchstaben schon", () => {
    expect(splitSentences("А. С. Пушкин родился в Москве.", ru.text)).toHaveLength(1);
    expect(splitSentences("Это было в 2023 г. Потом всё изменилось.", ru.text)).toHaveLength(2);
    expect(splitSentences("В 2020 гг. Потом.", ru.text)).toHaveLength(2);
    expect(splitSentences("Цена 5 тыс. Потом больше.", ru.text)).toHaveLength(2);
    // übrige Abkürzungen beenden nie einen Satz
    expect(splitSentences("Это важно, см. Приложение 1.", ru.text)).toHaveLength(1);
    expect(splitSentences("Пришёл акад. Иванов.", ru.text)).toHaveLength(1);
  });

  it("nachgestellte Abkürzungen (и т. д., и др.) beenden den Satz vor Großbuchstaben", () => {
    expect(
      splitSentences("Мы купили яблоки, груши и т. д. Потом пошли домой.", ru.text)
    ).toHaveLength(2);
    expect(splitSentences("Пришли Иванов, Петров и др. Потом начали.", ru.text)).toHaveLength(2);
    expect(splitSentences("Яблоки, груши и т. д. стоят дёшево.", ru.text)).toHaveLength(1);
  });
});

describe("Russische Stil-Hinweise", () => {
  it("Nominalstil: Endungen ab 7 Buchstaben in allen Fällen, Ausnahmen", () => {
    for (const w of ["исследование", "понятность", "информации", "бюрократизм", "решением"]) {
      expect(isNominalization(w, ru.style), w).toBe(true);
    }
    for (const w of [
      "здание",
      "новости",
      "станция",
      "внимания",
      "мнению",
      "мнение",
      "растения",
      "образованием",
      "собрании",
      "настроение",
      "лекции",
      "секцию",
      "порция",
      "организацией",
      "редакции",
    ]) {
      expect(isNominalization(w, ru.style), w).toBe(false);
    }
  });

  it("Füllwörter, auch mehrteilig", () => {
    expect(findFillers(words("На самом деле он вообще просто ушёл."), ru.style)).toEqual([
      "На самом деле",
      "вообще",
      "просто",
    ]);
  });

  it("„просто“ nicht nach это, было, не, очень …; „как бы“ nicht vor „ни“", () => {
    expect(findFillers(words("Это просто."), ru.style)).toEqual([]);
    expect(findFillers(words("Было совсем просто."), ru.style)).toEqual([]);
    expect(findFillers(words("Это не просто."), ru.style)).toEqual([]);
    expect(findFillers(words("Он просто ушёл."), ru.style)).toEqual(["просто"]);
    expect(findFillers(words("Как бы ни старался, не вышло."), ru.style)).toEqual([]);
    expect(findFillers(words("Он как бы согласился."), ru.style)).toEqual(["как бы"]);
  });

  it("kurze Partizipien", () => {
    for (const w of ["построен", "принята", "решено", "рассмотрены", "закрыт", "сказано"]) {
      expect(isParticipleRu(w), w).toBe(true);
    }
    for (const w of [
      "план",
      "страна",
      "результат",
      "должен",
      "нужно",
      "интересен",
      "тут",
      "Построен",
      "занят",
      "богата",
      "женат",
      "виноваты",
      "силён",
      "умна",
      "голоден",
      "склонна",
      "равен",
      "верны",
      "благодарен",
      "ответственна",
      "недоволен",
      "неуверена",
      "несогласны",
      "неизвестен",
      "цена",
      "цены",
    ]) {
      expect(isParticipleRu(w), w).toBe(false);
    }
  });

  it("Passiv-Verdacht: быть direkt vor Partizip, dazwischen nur Liste", () => {
    const hint = (s: string) => hasPassiveHintRu(words(s));
    expect(hint("Мост был построен в 1900 году.")).toBe(true);
    expect(hint("Решение было уже принято.")).toBe(true);
    expect(hint("Документы будут рассмотрены завтра.")).toBe(true);
    expect(hint("Закон не был бы принят.")).toBe(true);
    expect(hint("Завтра он будет работать дома.")).toBe(false);
    expect(hint("Он был должен уйти.")).toBe(false);
    expect(hint("Это было интересно.")).toBe(false);
    expect(hint("Он был студент.")).toBe(false);
    expect(hint("Дом строится быстро.")).toBe(false); // Passiv mit -ся: Grenze
    expect(hint("Дом построен в 1900 году.")).toBe(false); // ohne Hilfsverb: eigene Zeile
    expect(hint("Он был занят.")).toBe(false);
    expect(hint("Он был недоволен.")).toBe(false);
    expect(ru.style.passiveNote?.de).toBe("Passiv mit -ся wird nicht erkannt.");
  });

  it("Kurzes Partizip ohne Hilfsverb: eigene Zeile", () => {
    const hint = (s: string) => hasShortParticipleHintRu(words(s));
    expect(hint("Решение принято.")).toBe(true);
    expect(hint("Документ утверждён приказом.")).toBe(true);
    expect(hint("Принято решение о закрытии.")).toBe(true);
    expect(hint("Дом построен в 1900 году.")).toBe(true);
    expect(hint("Это очень важно.")).toBe(false);
    expect(hint("Возможно, он прав.")).toBe(false);
    expect(hint("Конечно, это понятно.")).toBe(false);
    expect(hint("Он был занят.")).toBe(false);
    expect(hint("Мост был построен.")).toBe(false); // zählt der Passiv-Verdacht
    expect(hint("Закон не был бы принят.")).toBe(false);
    expect(hint("Они говорят и идут домой.")).toBe(false); // Verbformen
    expect(hint("У него большой опыт.")).toBe(false);
    expect(hint("Иван пришёл рано.")).toBe(false);

    const style = analyzeStyle(
      tokenize("Решение принято. Мост был построен. Это важно.", {}, ru.text),
      ru.style
    );
    expect(style.passiveSentences).toBe(1);
    expect(style.secondaryPassive).toEqual({
      sentences: 1,
      share: (1 * 100) / 3,
      examples: ["Решение принято."],
    });
  });
});
