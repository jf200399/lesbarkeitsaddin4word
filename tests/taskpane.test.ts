import { describe, expect, it } from "vitest";
import { analyzeText } from "../src/analysis";
import {
  difficultyColor,
  formatDelta,
  formatNumber,
  formatPercent,
  formulaLines,
} from "../src/taskpane/format";
import {
  WORD_SEARCH_MAX_LENGTH,
  escapeForWordSearch,
  searchPrefix,
  sentenceSearchCandidates,
} from "../src/taskpane/search";
import { fixtures } from "./fixtures/texts";

describe("format", () => {
  it("formatiert Zahlen deutsch mit fester Nachkommazahl", () => {
    expect(formatNumber(34.5, 1)).toBe("34,5");
    expect(formatNumber(2.333333, 2)).toBe("2,33");
    expect(formatNumber(1234, 0)).toBe("1.234");
  });

  it("verwendet das typografische Minus", () => {
    expect(formatNumber(-1.22, 1)).toBe("−1,2");
  });

  it("formatiert Differenzen mit Vorzeichen", () => {
    expect(formatDelta(1.25, 1)).toBe("+1,3");
    expect(formatDelta(-0.5, 1)).toBe("−0,5");
    expect(formatDelta(0, 1)).toBe("±0,0");
    expect(formatDelta(3, 0)).toBe("+3");
  });

  it("formatiert Prozentwerte", () => {
    expect(formatPercent(44.4444)).toBe("44,4 %");
  });

  it("färbt leicht grün, schwer rot und ohne Stufen grau", () => {
    expect(difficultyColor(0)).toBe("hsl(130, 65%, 42%)");
    expect(difficultyColor(1)).toBe("hsl(0, 65%, 42%)");
    expect(difficultyColor(null)).toBe("hsl(0, 0%, 60%)");
  });

  describe("formulaLines", () => {
    it("setzt die Rohwerte in die Formeln ein", () => {
      const lines = formulaLines(analyzeText(fixtures[1].text));
      expect(lines.map((l) => l.name)).toEqual([
        "Flesch (Amstad)",
        "Wiener Sachtextformel 1",
        "Wiener Sachtextformel 2",
        "Wiener Sachtextformel 3",
        "Wiener Sachtextformel 4",
        "LIX",
      ]);
      expect(lines[0].substituted).toBe("180 − 9,0 − 58,5 × 2,33 = 34,5");
      expect(lines[0].note).toBeUndefined();
      expect(lines[5].substituted).toBe("18 / 2 + 8 × 100 / 18 = 53,4");
    });

    it("weist auf die Begrenzung von Flesch hin", () => {
      const [flesch] = formulaLines(analyzeText(fixtures[0].text));
      expect(flesch.substituted).toBe("180 − 4,5 − 58,5 × 1,22 = 104,0");
      expect(flesch.note).toBe("auf den Bereich 0–100 begrenzt: 100,0");
    });

    it("liefert keine Formeln für Text ohne Wörter", () => {
      expect(formulaLines(analyzeText(""))).toEqual([]);
    });
  });
});

describe("search", () => {
  it("maskiert ^ und Tabulatoren für die Word-Suche", () => {
    expect(escapeForWordSearch("a^b\tc")).toBe("a^^b^tc");
  });

  it("lässt kurze Sätze vollständig", () => {
    expect(searchPrefix("  Ein kurzer Satz.  ")).toBe("Ein kurzer Satz.");
  });

  it("kürzt lange Sätze an einer Wortgrenze auf höchstens 255 Zeichen", () => {
    const sentence = "Wort ".repeat(100).trim() + ".";
    const prefix = searchPrefix(sentence);
    expect(prefix.length).toBeLessThanOrEqual(WORD_SEARCH_MAX_LENGTH);
    expect(prefix.endsWith("Wort")).toBe(true);
    expect(sentence.startsWith(prefix)).toBe(true);
  });

  it("berücksichtigt die Verlängerung durch Maskierung", () => {
    const prefix = searchPrefix("^".repeat(200));
    expect(prefix.length).toBeLessThanOrEqual(WORD_SEARCH_MAX_LENGTH);
    expect(prefix).toBe("^^".repeat(127));
  });

  it("liefert für lange Sätze einen langen und einen kurzen Suchtext", () => {
    const sentence = "Die Verständlichkeit amtlicher Bekanntmachungen wird beeinträchtigt.";
    expect(sentenceSearchCandidates(sentence)).toEqual([
      sentence,
      "Die Verständlichkeit amtlicher",
    ]);
  });

  it("liefert für kurze Sätze nur einen Suchtext", () => {
    expect(sentenceSearchCandidates("Kurz.")).toEqual(["Kurz."]);
  });
});
