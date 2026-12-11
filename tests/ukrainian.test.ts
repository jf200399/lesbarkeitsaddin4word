import { describe, expect, it } from "vitest";
import { analyzeText, countWordSyllables } from "../src/analysis";
import { uk } from "../src/analysis/languages/uk";
import {
  hasImpersonalHintUk,
  hasPassiveHintUk,
  isParticipleUk,
} from "../src/analysis/languages/uk-passive";
import { findFillers, isNominalization } from "../src/analysis/style";
import { countLetters, splitSentences, tokenizeWords } from "../src/analysis/tokenize";
import { cardViews } from "../src/taskpane/format";

const words = (s: string) => tokenizeWords(s, {}, uk.text);

describe("Ukrainische Formeln und Karten", () => {
  it("nur LIX; Hinweise statt Flesch und Schulstufe (keine Oborneva-Formel)", () => {
    expect(uk.formulas.map((f) => f.id)).toEqual(["lix"]);
    expect(uk.cards.map((c) => (c.kind === "formula" ? c.formula : c.id))).toEqual([
      "fleschUk",
      "schoolGradeUk",
      "lix",
    ]);
    const views = cardViews(analyzeText("Оксана живе в маленькому будинку.", {}, uk));
    expect(views.map((v) => v.kind)).toEqual(["hint", "hint", "formula"]);
  });
});

describe("Ukrainische Textregeln", () => {
  it("Apostroph in allen Schreibweisen gehört zum Wort, zählt aber nicht als Buchstabe", () => {
    expect(words("сім'я здоров’я пʼять")).toEqual(["сім'я", "здоров’я", "пʼять"]);
    expect(countLetters("здоров’я")).toBe(7);
    expect(countLetters("пʼять")).toBe(4);
    expect(countLetters("сім'я")).toBe(4);
  });

  it("Abkürzungen: ein Wort, kein Satzende, feste Silben", () => {
    expect(countWordSyllables("проф.", uk)).toBe(4);
    expect(countWordSyllables("напр.", uk)).toBe(3);
    expect(countWordSyllables("т. д.", uk)).toBe(3);
    expect(countWordSyllables("т. ін.", uk)).toBe(4);
    expect(countWordSyllables("т.ін.", uk)).toBe(4);
    expect(countWordSyllables("рр.", uk)).toBe(2);
    expect(splitSentences("За словами проф. Коваленка це важливо.", uk.text)).toHaveLength(1);
    expect(splitSentences("У 2023 р. дослідження показало це.", uk.text)).toHaveLength(1);
  });

  it("nachgestellte Abkürzungen (р., т. д.) beenden den Satz vor Großbuchstaben", () => {
    expect(splitSentences("Це сталося у 2023 р. Потім усе змінилося.", uk.text)).toHaveLength(2);
    expect(
      splitSentences("Купили яблука, груші і т. д. Потім пішли додому.", uk.text)
    ).toHaveLength(2);
    expect(splitSentences("Прийшов проф. Коваленко.", uk.text)).toHaveLength(1);
    expect(
      splitSentences("Купили яблука, груші і т. ін. Потім пішли додому.", uk.text)
    ).toHaveLength(2);
    expect(splitSentences("Це було у 2020–2022 рр. Потім усе змінилося.", uk.text)).toHaveLength(2);
    expect(splitSentences("У 2020–2022 рр. ціни зросли.", uk.text)).toHaveLength(1);
  });

  it("Zitat mit Gedankenstrich bleibt ein Satz, wörtliche Rede nach Satzende trennt", () => {
    expect(splitSentences("«Треба писати простіше», — вважає експерт.", uk.text)).toHaveLength(1);
    expect(splitSentences("Він пішов. — Куди?", uk.text)).toHaveLength(2);
  });
});

describe("Ukrainische Stil-Hinweise", () => {
  it("Nominalstil: Endungen ab 7 Buchstaben in allen Fällen, Ausnahmen", () => {
    for (const w of [
      "дослідження",
      "розумінням",
      "зрозумілість",
      "відповідальності",
      "інформація",
      "інформацією",
      "бюрократизм",
    ]) {
      expect(isNominalization(w, uk.style), w).toBe(true);
    }
    for (const w of [
      "завдання",
      "питанням",
      "радість",
      "молодості",
      "організація",
      "ситуації",
      "вересень",
    ]) {
      expect(isNominalization(w, uk.style), w).toBe(false);
    }
  });

  it("Füllwörter, auch mehrteilig; „просто“ nicht nach „це“", () => {
    expect(findFillers(words("Це, власне, по суті просто зрозуміло."), uk.style)).toEqual([
      "власне",
      "по суті",
      "просто",
    ]);
    expect(findFillers(words("Це просто рішення."), uk.style)).toEqual([]);
  });

  it("Partizipien (Langform)", () => {
    for (const w of [
      "підписаний",
      "зроблена",
      "затверджені",
      "відкритий",
      "забута",
      "прийнятого",
    ]) {
      expect(isParticipleUk(w), w).toBe(true);
    }
    for (const w of [
      "зелений",
      "поганий",
      "святий",
      "п’ятий",
      "простий",
      "дерев'яний",
      "задоволений",
      "впевнена",
      "Підписаний",
    ]) {
      expect(isParticipleUk(w), w).toBe(false);
    }
  });

  it("Passiv-Verdacht", () => {
    for (const s of [
      "Документ був підписаний учора.",
      "Закон буде прийнятий наступного року.",
      "Рішення було вже затверджене.",
      "Двері не були відкриті.",
    ]) {
      expect(hasPassiveHintUk(words(s)), s).toBe(true);
    }
    for (const s of [
      "Оксана живе в маленькому будинку.",
      "Він був задоволений результатом.",
      "Будинок будується швидко.",
      "Це був зелений дім.",
      "Документ був на столі підписаний.",
    ]) {
      expect(hasPassiveHintUk(words(s)), s).toBe(false);
    }
  });

  it("Unpersönliche Form auf -но/-то", () => {
    for (const s of ["Документ підписано вчора.", "Прийнято рішення.", "Роботу зроблено."]) {
      expect(hasImpersonalHintUk(words(s)), s).toBe(true);
    }
    for (const s of [
      "Мені погано.",
      "Він говорив впевнено.",
      "Це велике свято.",
      "Вода холодна.",
    ]) {
      expect(hasImpersonalHintUk(words(s)), s).toBe(false);
    }
  });
});

describe("Ukrainisch: Rückmeldung", () => {
  it("Nominalstil: -азм zählt nicht, weitere Ausnahmen", () => {
    for (const w of [
      "сарказм",
      "ентузіазму",
      "навчання",
      "запитанням",
      "кількість",
      "власності",
      "організм",
      "організмами",
    ]) {
      expect(isNominalization(w, uk.style), w).toBe(false);
    }
    expect(isNominalization("туризму", uk.style)).toBe(true);
  });

  it("Mehrwort-Füller hat Vorrang: „загалом кажучи“ zählt einmal", () => {
    expect(findFillers(words("Загалом кажучи, це добре."), uk.style)).toEqual(["Загалом кажучи"]);
  });

  it("Passiv-Verdacht: Testsätze", () => {
    for (const s of ["Закон був прийнятий у 2020 році.", "Документ буде підписаний."]) {
      expect(hasPassiveHintUk(words(s)), s).toBe(true);
    }
    for (const s of [
      "Він був зайнятий.",
      "Учень був старанний.",
      "Є питання.",
      "Він був вчений.",
    ]) {
      expect(hasPassiveHintUk(words(s)), s).toBe(false);
    }
    for (const w of ["старанний", "законна", "щоденні"]) {
      expect(isParticipleUk(w), w).toBe(false);
    }
  });

  it("-но/-то: Testsätze und Ausnahmen", () => {
    for (const s of ["Наказ підписано вчора.", "Прийнято рішення."]) {
      expect(hasImpersonalHintUk(words(s)), s).toBe(true);
    }
    for (const s of [
      "Бажано прийти раніше.",
      "Це погано.",
      "Це небажано.",
      "Він кричав скажено.",
    ]) {
      expect(hasImpersonalHintUk(words(s)), s).toBe(false);
    }
  });

  it("„було/буде“ + -но/-то zählt nur in der Zeile -но/-то, nicht doppelt", () => {
    const r = analyzeText("Документ було підписано вчора. Рішення буде прийнято.", {}, uk);
    expect(r.style.passiveSentences).toBe(0);
    expect(r.style.secondaryPassive!.sentences).toBe(2);
  });
});
