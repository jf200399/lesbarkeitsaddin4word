import { describe, expect, it } from "vitest";
import { analyzeText, computeIndex } from "../src/analysis";
import {
  fleschAmstad,
  lix,
  wienerSachtextformel1,
  wienerSachtextformel4,
} from "../src/analysis/formulas";
import {
  ALL_LANGUAGES,
  AVAILABLE_LANGUAGES,
  getFormula,
  getProfile,
  initialLanguage,
  isAvailableLanguage,
  isLanguageCode,
} from "../src/analysis/languages";
import { de } from "../src/analysis/languages/de";
import type { LanguageProfile, TextStatistics } from "../src/analysis/languages/types";
import { splitSentences, tokenizeWords } from "../src/analysis/tokenize";
import { fixtures } from "./fixtures/texts";

/** Rohwerte, bei denen nur die angegebenen Felder zählen. */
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

describe("Register der Analysesprachen", () => {
  it("bietet alle freigeschalteten Sprachen an", () => {
    expect(AVAILABLE_LANGUAGES).toEqual([
      "de",
      "en",
      "es",
      "it",
      "nl",
      "fr",
      "pt",
      "pl",
      "cs",
      "ru",
      "sv",
      "uk",
    ]);
    expect(getProfile("de")).toBe(de);
  });

  it("schaltet alle Sprachen mit Profil frei (Fixtures grün)", () => {
    expect(ALL_LANGUAGES).toEqual([
      "de",
      "en",
      "es",
      "it",
      "nl",
      "fr",
      "pt",
      "pl",
      "cs",
      "ru",
      "sv",
      "uk",
    ]);
    expect(isAvailableLanguage("nl")).toBe(true);
    expect(isAvailableLanguage("en")).toBe(true);
    expect(isAvailableLanguage("de")).toBe(true);
    expect(isAvailableLanguage("pl")).toBe(true);
    expect(isAvailableLanguage("cs")).toBe(true);
    expect(isAvailableLanguage("ru")).toBe(true);
    expect(isAvailableLanguage("sv")).toBe(true);
    expect(isAvailableLanguage("uk")).toBe(true);
    expect(isAvailableLanguage("fi")).toBe(false);
    expect(initialLanguage("en", "de")).toBe("en");
  });

  it("erkennt gültige Sprachcodes", () => {
    expect(isLanguageCode("de")).toBe(true);
    expect(isLanguageCode("pl")).toBe(true);
    expect(isLanguageCode("cs")).toBe(true);
    expect(isLanguageCode("ru")).toBe(true);
    expect(isLanguageCode("sv")).toBe(true);
    expect(isLanguageCode("uk")).toBe(true);
    expect(isLanguageCode("fi")).toBe(false);
    expect(isLanguageCode("toString")).toBe(false);
    expect(isLanguageCode(42)).toBe(false);
  });

  it("meldet eine unbekannte Formel-ID als Fehler", () => {
    expect(() => getFormula(de, "gibtsnicht")).toThrow(/gibtsnicht/);
  });
});

describe.each(ALL_LANGUAGES.map((code) => [code, getProfile(code)] as const))(
  "Profil %s ist vollständig",
  (code, profile: LanguageProfile) => {
    it("hat den passenden Code und Namen in beiden Oberflächensprachen", () => {
      expect(profile.code).toBe(code);
      expect(profile.name.de).not.toBe("");
      expect(profile.name.en).not.toBe("");
    });

    it("hat eindeutige Formel-IDs mit Quelle, Status und gültigen Ampelgrenzen", () => {
      const ids = profile.formulas.map((f) => f.id);
      expect(new Set(ids).size).toBe(ids.length);
      for (const f of profile.formulas) {
        expect(f.source, f.id).not.toBe("");
        expect(["verified", "unverified"]).toContain(f.status);
        if (f.traffic) expect(f.traffic.lower, f.id).toBeLessThan(f.traffic.upper);
        for (const v of [0, 8, 50, 100]) {
          expect(f.level(v).de, f.id).not.toBe("");
          expect(f.level(v).en, f.id).not.toBe("");
        }
      }
    });

    it("verweist in den Karten nur auf vorhandene Formeln", () => {
      expect(profile.cards.length).toBeGreaterThan(0);
      for (const card of profile.cards) {
        if (card.kind === "formula") expect(() => getFormula(profile, card.formula)).not.toThrow();
      }
    });

    it("hat Texte für Legende und Stil-Hinweise in beiden Oberflächensprachen", () => {
      const texts = [
        profile.formulaLegend,
        ...Object.values(profile.style.explanations),
        ...profile.cards.map((c) => (c.kind === "formula" ? c.explanation : c.text)),
      ];
      for (const text of texts) {
        expect(text.de).not.toBe("");
        expect(text.en).not.toBe("");
      }
    });

    it("beschreibt jede Formel mit eingesetzten Werten", () => {
      const result = analyzeText(fixtures[1].text, {}, profile);
      for (const f of profile.formulas) {
        const d = f.describe(result, result.indices![f.id], {
          ui: "de",
          coefficient: String,
          number: (v, decimals) => v.toFixed(decimals),
        });
        expect(d.formula, f.id).not.toBe("");
        expect(d.substituted, f.id).toContain("=");
      }
    });
  }
);

describe("Deutsches Profil rechnet wie formulas.ts", () => {
  // Werte in feinen Schritten, auch genau auf den Grenzen und knapp daneben
  const values = Array.from({ length: 1301 }, (_, i) => -10 + i * 0.1);

  it("Flesch: Wert, Begrenzung und Ampel", () => {
    const formula = getFormula(de, "fleschAmstad");
    for (const v of values) {
      const expected = fleschAmstad(180 - v, 0);
      const actual = computeIndex(formula, stats({ avgSentenceLength: 180 - v }));
      expect(actual.value).toBeCloseTo(expected.value, 10);
      expect(actual.unclampedValue).toBeCloseTo(expected.unclampedValue, 10);
      expect(actual.traffic, `Flesch ${v}`).toBe(expected.traffic);
    }
  });

  it("WSTF 1 und 4: Ampel", () => {
    for (const v of values) {
      // MS = 0, ES = 100 → WSTF1 = 0,1672·SL − 4,145; WSTF4 = 0,2656·SL − 1,693
      const sl1 = (v + 4.145) / 0.1672;
      expect(
        computeIndex(
          getFormula(de, "wstf1"),
          stats({ avgSentenceLength: sl1, monosyllableShare: 100 })
        ).traffic,
        `WSTF1 ${v}`
      ).toBe(wienerSachtextformel1(0, sl1, 0, 100).traffic);
      const sl4 = (v + 1.693) / 0.2656;
      expect(
        computeIndex(getFormula(de, "wstf4"), stats({ avgSentenceLength: sl4 })).traffic,
        `WSTF4 ${v}`
      ).toBe(wienerSachtextformel4(0, sl4).traffic);
    }
  });

  it("LIX: Ampel", () => {
    for (const v of values) {
      expect(
        computeIndex(getFormula(de, "lix"), stats({ avgSentenceLength: v })).traffic,
        `LIX ${v}`
      ).toBe(lix(v, 0).traffic);
    }
  });

  it("Einordnungen wie bisher", () => {
    expect(getFormula(de, "fleschAmstad").level(55).de).toBe("mittelschwer");
    expect(getFormula(de, "wstf1").level(12.6).de).toBe("≈ Schulstufe 13");
    expect(getFormula(de, "lix").level(60).de).toBe("sehr schwer (Fachtext)");
    expect(getFormula(de, "lix").level(60).en).toBe("very difficult (technical text)");
  });
});

describe("Textregeln aus dem Profil", () => {
  it("Apostroph: joins hält „geht’s“ zusammen, splits trennt „l’homme“", () => {
    expect(tokenizeWords("Wie geht’s?", {}, de.text)).toEqual(["Wie", "geht’s"]);
    const splits = { ...de.text, apostrophe: "splits" as const };
    expect(tokenizeWords("l’homme et l'acqua", {}, splits)).toEqual([
      "l’",
      "homme",
      "et",
      "l'",
      "acqua",
    ]);
  });

  it("zusätzliche Satzanfangszeichen (¿ ¡)", () => {
    const text = "Hola. ¿Qué tal? ¡Muy bien!";
    expect(splitSentences(text, de.text)).toEqual(["Hola. ¿Qué tal? ¡Muy bien!"]);
    const es = { ...de.text, sentenceStartChars: "¿¡" };
    expect(splitSentences(text, es)).toEqual(["Hola.", "¿Qué tal?", "¡Muy bien!"]);
  });

  it("Ordnungszahl-Regel nur, wenn das Profil sie vorsieht", () => {
    const text = "Sie wurde 3. Dann ging sie.";
    expect(splitSentences(text, de.text)).toEqual([text]);
    const noOrdinal = { ...de.text, ordinalDot: false };
    expect(splitSentences(text, noOrdinal)).toEqual(["Sie wurde 3.", "Dann ging sie."]);
  });

  it("Abkürzungen aus dem Profil", () => {
    const text = "Er kam ca. Montag. Dann ging er.";
    expect(splitSentences(text, de.text)).toEqual(["Er kam ca. Montag.", "Dann ging er."]);
    const noAbbreviations = {
      ...de.text,
      abbreviations: new Set<string>(),
      abbreviationWords: undefined,
    };
    expect(splitSentences(text, noAbbreviations)).toEqual([
      "Er kam ca.",
      "Montag.",
      "Dann ging er.",
    ]);
  });

  it("Anführungszeichen aus dem Profil", () => {
    const text = "Er sagte: «Gut.» Dann ging er.";
    expect(splitSentences(text, de.text)).toEqual(["Er sagte: «Gut.»", "Dann ging er."]);
    const noGuillemets = { ...de.text, closingQuotes: "\"'“”‘’" };
    expect(splitSentences(text, noGuillemets)).toEqual([text]);
  });
});

describe("analyzeText mit Profil", () => {
  it("vermerkt die Analysesprache und rechnet alle Formeln des Profils", () => {
    const result = analyzeText(fixtures[1].text);
    expect(result.language).toBe("de");
    expect(Object.keys(result.indices!)).toEqual(de.formulas.map((f) => f.id));
  });

  it("zählt Buchstaben für buchstabenbasierte Formeln", () => {
    // Der(3) Hund(4) bellt(5)
    expect(analyzeText("Der Hund bellt.").letters).toBe(12);
  });
});
