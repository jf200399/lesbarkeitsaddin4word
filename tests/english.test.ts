import { describe, expect, it } from "vitest";
import { analyzeText, computeIndex } from "../src/analysis";
import { fleschKincaidGrade, fleschReadingEase } from "../src/analysis/formulas";
import { getFormula } from "../src/analysis/languages";
import { en } from "../src/analysis/languages/en";
import { hasPassiveHintEn, isParticipleEn } from "../src/analysis/languages/en-passive";
import type { TextStatistics } from "../src/analysis/languages/types";
import { analyzeStyle, isFillerWord, isNominalization } from "../src/analysis/style";
import { splitSentences, tokenize, tokenizeWords } from "../src/analysis/tokenize";

function stats(partial: Partial<TextStatistics>): TextStatistics {
  return {
    sentences: 1,
    words: 1,
    syllables: 1,
    letters: 1,
    longWords: 0,
    polysyllables: 0,
    monosyllables: 0,
    avgSentenceLength: 0,
    avgSyllablesPerWord: 0,
    longWordShare: 0,
    polysyllableShare: 0,
    monosyllableShare: 0,
    ...partial,
  };
}

describe("Englische Formeln", () => {
  it("Flesch Reading Ease = 206,835 − 1,015·ASL − 84,6·ASW", () => {
    expect(fleschReadingEase(10, 1.5)).toBeCloseTo(206.835 - 10.15 - 126.9, 10);
    expect(fleschReadingEase(0, 0)).toBeCloseTo(206.835, 10);
  });

  it("Flesch-Kincaid Grade = 0,39·ASL + 11,8·ASW − 15,59", () => {
    expect(fleschKincaidGrade(10, 1.5)).toBeCloseTo(3.9 + 17.7 - 15.59, 10);
  });

  it("FRE: Begrenzung auf 0–100 und Ampel (grün ab 60, rot unter 50)", () => {
    const fre = getFormula(en, "fleschReadingEase");
    // ASW = 0 → FRE = 206,835 − 1,015·ASL
    const at = (value: number) =>
      computeIndex(fre, stats({ avgSentenceLength: (206.835 - value) / 1.015 }));
    expect(at(120).value).toBe(100);
    expect(at(120).unclampedValue).toBeCloseTo(120, 10);
    expect(at(-5).value).toBe(0);
    expect(at(60).traffic).toBe("green");
    expect(at(59.9).traffic).toBe("yellow");
    expect(at(50).traffic).toBe("yellow");
    expect(at(49.9).traffic).toBe("red");
    expect(fre.level(65)).toEqual({ de: "mittel", en: "standard" });
  });

  it("Flesch-Kincaid: Ampel (grün unter 8, rot ab 11), Einordnung als US-Klassenstufe", () => {
    const fk = getFormula(en, "fleschKincaid");
    // ASW = 0 → FK = 0,39·ASL − 15,59
    const at = (value: number) =>
      computeIndex(fk, stats({ avgSentenceLength: (value + 15.59) / 0.39 }));
    expect(at(7.9).traffic).toBe("green");
    expect(at(8).traffic).toBe("yellow");
    expect(at(10.9).traffic).toBe("yellow");
    expect(at(11).traffic).toBe("red");
    expect(fk.level(8.6)).toEqual({ de: "≈ US-Klassenstufe 9", en: "≈ US grade 9" });
  });

  it("alle Formeln sind geprüft (verified)", () => {
    expect(en.formulas.map((f) => [f.id, f.status])).toEqual([
      ["fleschReadingEase", "verified"],
      ["fleschKincaid", "verified"],
      ["lix", "verified"],
    ]);
  });
});

describe("Englische Textregeln", () => {
  it("Abkürzungen Mr., Mrs., Dr., e.g., i.e., etc., U.S. beenden keinen Satz", () => {
    const text =
      "Mr. Smith met Mrs. Jones and Dr. Brown. They like fruit, e.g. Apples. " +
      "Some fruit, i.e. Pears, is sweet. Bring cups, plates, etc. Then eat. He moved to the U.S. Last year.";
    expect(splitSentences(text, en.text)).toEqual([
      "Mr. Smith met Mrs. Jones and Dr. Brown.",
      "They like fruit, e.g. Apples.",
      "Some fruit, i.e. Pears, is sweet.",
      "Bring cups, plates, etc. Then eat.",
      "He moved to the U.S. Last year.",
    ]);
  });

  it("Zahl vor dem Punkt beendet den Satz (keine Ordnungszahl-Regel)", () => {
    expect(splitSentences("See chapter 3. Then read on.", en.text)).toEqual([
      "See chapter 3.",
      "Then read on.",
    ]);
  });

  it("Apostroph gehört zum Wort, Anführungszeichen nach dem Satzende", () => {
    expect(tokenizeWords("Don’t stop, it's fine.", {}, en.text)).toEqual([
      "Don’t",
      "stop",
      "it's",
      "fine",
    ]);
    expect(splitSentences("He said “Stop.” Then he left.", en.text)).toEqual([
      "He said “Stop.”",
      "Then he left.",
    ]);
  });
});

describe("analyzeText mit englischem Profil", () => {
  const text = "The cat sat on the mat. Readability formulas count syllables.";
  const result = analyzeText(text, {}, en);

  it("zählt mit englischen Silbenregeln", () => {
    // The(1) cat(1) sat(1) on(1) the(1) mat(1) Readability(5) formulas(3) count(1) syllables(3)
    expect(result.language).toBe("en");
    expect(result.words).toBe(10);
    expect(result.sentences).toBe(2);
    expect(result.syllables).toBe(18);
  });

  it("rechnet die Formeln des Profils", () => {
    expect(Object.keys(result.indices!)).toEqual(["fleschReadingEase", "fleschKincaid", "lix"]);
    expect(result.indices!.fleschKincaid.value).toBeCloseTo(fleschKincaidGrade(5, 1.8), 10);
  });

  it("Satzzerlegung nutzt das Profil", () => {
    expect(tokenize("Dr. Who left. He came back.", {}, en.text)).toHaveLength(2);
  });
});

describe("Englische Stil-Hinweise", () => {
  it("Nominalstil: Endungen ab 7 Buchstaben, auch kleingeschrieben", () => {
    expect(isNominalization("information", en.style)).toBe(true);
    expect(isNominalization("decisions", en.style)).toBe(true);
    expect(isNominalization("management", en.style)).toBe(true);
    expect(isNominalization("darkness", en.style)).toBe(true);
    expect(isNominalization("possibility", en.style)).toBe(true);
    expect(isNominalization("performance", en.style)).toBe(true);
    expect(isNominalization("moment", en.style)).toBe(false); // zu kurz
    expect(isNominalization("decide", en.style)).toBe(false);
  });

  it("Füllwörter", () => {
    expect(isFillerWord("Basically", en.style)).toBe(true);
    expect(isFillerWord("very", en.style)).toBe(true);
    expect(isFillerWord("just", en.style)).toBe(false);
  });

  it("Partizipien", () => {
    for (const w of ["approved", "checked", "written", "built", "known", "made"]) {
      expect(isParticipleEn(w), w).toBe(true);
    }
    for (const w of ["need", "speed", "hundred", "Ted", "house", "run"]) {
      expect(isParticipleEn(w), w).toBe(false);
    }
  });

  it("Passiv-Verdacht: Form von „be“ + Partizip in den nächsten drei Wörtern", () => {
    const words = (s: string) => tokenizeWords(s, {}, en.text);
    expect(hasPassiveHintEn(words("The plan was approved."))).toBe(true);
    expect(hasPassiveHintEn(words("The report has been written by Anna."))).toBe(true);
    expect(hasPassiveHintEn(words("The bridge is being built."))).toBe(true);
    expect(hasPassiveHintEn(words("It is not always checked."))).toBe(true);
    expect(hasPassiveHintEn(words("It wasn’t made here."))).toBe(true);
    expect(hasPassiveHintEn(words("Anna approved the plan."))).toBe(false);
    expect(hasPassiveHintEn(words("She is a doctor and she worked hard."))).toBe(false);
  });

  it("analyzeStyle mit englischen Regeln", () => {
    const sentences = tokenize(
      "The decision was approved. We basically agree. The information is clear.",
      {},
      en.text
    );
    const style = analyzeStyle(sentences, en.style);
    expect(style.passiveSentences).toBe(1);
    expect(style.fillerWords).toBe(1);
    expect(style.nominalWords).toBe(2);
  });
});
