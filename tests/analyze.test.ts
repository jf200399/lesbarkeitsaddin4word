import { describe, expect, it } from "vitest";
import { analyzeText } from "../src/analysis";
import { fixtures } from "./fixtures/texts";

describe("analyzeText", () => {
  it.each(fixtures)("$name: Rohwerte", ({ text, expected }) => {
    const result = analyzeText(text);
    expect({
      sentences: result.sentences,
      words: result.words,
      syllables: result.syllables,
      characters: result.characters,
      longWords: result.longWords,
      polysyllables: result.polysyllables,
      monosyllables: result.monosyllables,
      longestSentenceWords: result.longestSentence?.words,
    }).toEqual(expected.raw);
  });

  it.each(fixtures)("$name: Indizes", ({ text, expected }) => {
    const result = analyzeText(text);
    expect(result.fleschAmstad?.value).toBeCloseTo(expected.fleschAmstad, 2);
    expect(result.wstf1?.value).toBeCloseTo(expected.wstf1, 2);
    expect(result.wstf2?.value).toBeCloseTo(expected.wstf2, 2);
    expect(result.wstf3?.value).toBeCloseTo(expected.wstf3, 2);
    expect(result.wstf4?.value).toBeCloseTo(expected.wstf4, 2);
    expect(result.lix?.value).toBeCloseTo(expected.lix, 2);
  });

  it.each(fixtures)("$name: häufigste lange Wörter", ({ text, expected }) => {
    expect(analyzeText(text).frequentLongWords.map((w) => w.word)).toEqual(
      expected.frequentLongWords
    );
  });

  it("liefert den längsten Satz mit Text", () => {
    const result = analyzeText("Kurz. Dieser Satz ist deutlich länger. Mittel lang hier.");
    expect(result.longestSentence).toEqual({ text: "Dieser Satz ist deutlich länger.", words: 5 });
  });

  describe("längste Sätze", () => {
    const text =
      "Eins zwei. Eins zwei drei vier. Eins. Eins zwei drei. Eins zwei drei vier fünf sechs. " +
      "Eins zwei drei vier. Eins zwei drei vier fünf.";

    it("liefert die 5 längsten Sätze absteigend nach Wortzahl", () => {
      expect(analyzeText(text).longestSentences.map((s) => s.words)).toEqual([6, 5, 4, 4, 3]);
    });

    it("behält bei Gleichstand die Textreihenfolge", () => {
      const fours = analyzeText(text).longestSentences.filter((s) => s.words === 4);
      expect(fours.map((s) => s.text)).toEqual(["Eins zwei drei vier.", "Eins zwei drei vier."]);
    });

    it("longestSentence ist der erste Eintrag der Liste", () => {
      const result = analyzeText(text);
      expect(result.longestSentence).toEqual(result.longestSentences[0]);
    });
  });

  describe("häufigste lange Wörter", () => {
    it("zählt Wörter mit ≥ 3 Silben oder > 6 Buchstaben, ohne Groß-/Kleinschreibung", () => {
      // Familie: 3 Silben, 7 Buchstaben; Abenteuer: 4 Silben; Lesbarkeit: 3 Silben
      // Kurze Wörter wie „Haus“, „Ofen“ (2 Silben, 4 Buchstaben) zählen nicht.
      const result = analyzeText(
        "Familie und Abenteuer. Die Familie liest. Lesbarkeit hilft der familie. Haus und Ofen."
      );
      expect(result.frequentLongWords).toEqual([
        { word: "Familie", count: 3, syllables: 3, letters: 7 },
        { word: "Abenteuer", count: 1, syllables: 4, letters: 9 },
        { word: "Lesbarkeit", count: 1, syllables: 3, letters: 10 },
      ]);
    });

    it("zählt Wörter mit 3 Silben, aber höchstens 6 Buchstaben", () => {
      // Museum: 3 Silben, 6 Buchstaben
      expect(analyzeText("Das Museum.").frequentLongWords.map((w) => w.word)).toEqual(["Museum"]);
    });

    it("zählt Wörter mit > 6 Buchstaben, aber weniger als 3 Silben", () => {
      // schläft: 1 Silbe, 7 Buchstaben
      expect(analyzeText("Er schläft.").frequentLongWords.map((w) => w.word)).toEqual(["schläft"]);
    });

    it("begrenzt die Liste auf 10 Einträge", () => {
      const words = Array.from({ length: 12 }, (_, i) => `Lesbarkeit${"x".repeat(i)}`);
      expect(analyzeText(words.join(" ") + ".").frequentLongWords).toHaveLength(10);
    });
  });

  describe("Hinweis bei kurzen Texten", () => {
    it("isShortText unter 100 Wörtern", () => {
      expect(analyzeText("wort ".repeat(99)).isShortText).toBe(true);
      expect(analyzeText("wort ".repeat(100)).isShortText).toBe(false);
    });
  });

  it("liefert für leeren Text Nullwerte und keine Indizes", () => {
    const result = analyzeText("  \r\n ");
    expect(result).toMatchObject({
      sentences: 0,
      words: 0,
      syllables: 0,
      characters: 0,
      avgSentenceLength: 0,
      avgSyllablesPerWord: 0,
      longWordShare: 0,
      longestSentence: null,
      fleschAmstad: null,
      wstf1: null,
      wstf2: null,
      wstf3: null,
      wstf4: null,
      lix: null,
      longestSentences: [],
      frequentLongWords: [],
      isShortText: true,
    });
  });

  it("gibt Anteile in Prozent an", () => {
    // Haus (1 Silbe, 4 Buchstaben), Lesbarkeit (3 Silben, 10 Buchstaben)
    const result = analyzeText("Haus Lesbarkeit.");
    expect(result.longWordShare).toBe(50);
    expect(result.polysyllableShare).toBe(50);
    expect(result.monosyllableShare).toBe(50);
  });
});
