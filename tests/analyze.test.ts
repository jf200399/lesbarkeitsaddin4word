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
    expect(result.lix?.value).toBeCloseTo(expected.lix, 2);
  });

  it("liefert den längsten Satz mit Text", () => {
    const result = analyzeText("Kurz. Dieser Satz ist deutlich länger. Mittel lang hier.");
    expect(result.longestSentence).toEqual({ text: "Dieser Satz ist deutlich länger.", words: 5 });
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
      lix: null,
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
