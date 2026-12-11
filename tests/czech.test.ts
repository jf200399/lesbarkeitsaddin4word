import { describe, expect, it } from "vitest";
import { analyzeText, computeIndex, countWordSyllables } from "../src/analysis";
import { fleschBendova } from "../src/analysis/formulas";
import { getFormula } from "../src/analysis/languages";
import { cs } from "../src/analysis/languages/cs";
import { hasPassiveHintCs, isParticipleCs } from "../src/analysis/languages/cs-passive";
import type { TextStatistics } from "../src/analysis/languages/types";
import { findFillers, isNominalization } from "../src/analysis/style";
import { splitSentences, tokenizeWords } from "../src/analysis/tokenize";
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

const words = (s: string) => tokenizeWords(s, {}, cs.text);

describe("Tschechische Formeln", () => {
  it("Bendová = 206,835 − 1,388·ASL − 65,090·ASW", () => {
    expect(fleschBendova(10, 1.5)).toBeCloseTo(206.835 - 13.88 - 97.635, 10);
  });

  it("Ampel wie Flesch, Begrenzung 0–100, Stufen wie Flesch", () => {
    const f = getFormula(cs, "fleschBendova");
    // ASW = 2 → F = 76,655 − 1,388·ASL
    const at = (value: number) =>
      computeIndex(
        f,
        stats({ avgSyllablesPerWord: 2, avgSentenceLength: (76.655 - value) / 1.388 })
      );
    expect(at(60).traffic).toBe("green");
    expect(at(59.9).traffic).toBe("yellow");
    expect(at(50).traffic).toBe("yellow");
    expect(at(49.9).traffic).toBe("red");
    const high = computeIndex(f, stats({ avgSyllablesPerWord: 1, avgSentenceLength: 5 }));
    expect(high.value).toBe(100);
    expect(high.unclampedValue).toBeCloseTo(206.835 - 6.94 - 65.09, 10);
    expect(f.level(36.4).de).toBe("schwer");
  });

  it("geprüft: nicht „vorläufig“; Karten Bendová, Hinweis, LIX", () => {
    expect(cs.formulas.map((f) => [f.id, f.status])).toEqual([
      ["fleschBendova", "verified"],
      ["lix", "verified"],
    ]);
    expect(cs.cards.map((c) => (c.kind === "formula" ? c.formula : c.id))).toEqual([
      "fleschBendova",
      "schoolGradeCs",
      "lix",
    ]);
    const [card] = cardViews(analyzeText("Jana bydlí v malém domě.", {}, cs));
    expect(card.kind === "formula" && card.preliminary).toBe(false);
  });
});

describe("Tschechische Textregeln", () => {
  it("Abkürzungen: ein Wort, kein Satzende, feste Silben", () => {
    expect(
      splitSentences(
        "Podle tzv. Evropské charty je to právo. Výzkum, např. mezi seniory, proběhl.",
        cs.text
      )
    ).toHaveLength(2);
    expect(countWordSyllables("tzv.", cs)).toBe(4);
    expect(countWordSyllables("např.", cs)).toBe(3);
    expect(countWordSyllables("atd.", cs)).toBe(4);
    expect(countWordSyllables("Kč", cs)).toBe(4);
  });

  it("nachgestellte Abkürzungen (atd., apod., aj.) beenden den Satz, vorangestellte nicht", () => {
    expect(
      splitSentences("Koupili jsme jablka, hrušky atd. Pak jsme šli domů.", cs.text)
    ).toHaveLength(2);
    expect(splitSentences("Prof. Novák přišel.", cs.text)).toHaveLength(1);
    expect(splitSentences("Přišel Ing. Novák. Pak odešel.", cs.text)).toHaveLength(2);
    expect(splitSentences("Ovoce apod. Potom zelenina.", cs.text)).toHaveLength(2);
  });

  it("Zahl + Punkt: Satzende nur vor Großbuchstaben", () => {
    expect(splitSentences("Stalo se to 28. října v Praze.", cs.text)).toHaveLength(1);
    expect(splitSentences("Bylo to v roce 2022. Potom přišla změna.", cs.text)).toHaveLength(2);
  });

  it("Anführungszeichen „…“", () => {
    expect(splitSentences("Řekl: „Jdu domů.“ Potom odešel.", cs.text)).toHaveLength(2);
  });
});

describe("Tschechische Stil-Hinweise", () => {
  it("Nominalstil: Endungen ab 7 Buchstaben in allen Fällen, Ausnahmen", () => {
    for (const w of [
      "srozumitelnost",
      "schválení",
      "projednáním",
      "informace",
      "komunikací",
      "byrokratismus",
    ]) {
      expect(isNominalization(w, cs.style), w).toBe(true);
    }
    for (const w of [
      "starost",
      "budoucnosti",
      "povolání",
      "radost",
      "most",
      "zaměstnáním",
      "vzdělání",
      "umění",
      "místnosti",
      "společností",
      "situace",
      "organizacích",
    ]) {
      expect(isNominalization(w, cs.style), w).toBe(false);
    }
  });

  it("Füllwörter, auch mehrteilig", () => {
    expect(findFillers(words("V podstatě je to prostě jednoduché."), cs.style)).toEqual([
      "V podstatě",
      "prostě",
    ]);
  });

  it("Partizipien (Kurzform)", () => {
    for (const w of ["schválen", "schválena", "zakázáno", "vydány", "přijat", "zabiti"]) {
      expect(isParticipleCs(w), w).toBe(true);
    }
    for (const w of [
      "jeden",
      "týden",
      "plán",
      "spokojen",
      "ženat",
      "otevřený",
      "Schválen",
      "jen",
      "ten",
      "den",
      "sen",
      "onen",
      "nemocna",
      "vinen",
      "svobodni",
      "bohata",
    ]) {
      expect(isParticipleCs(w), w).toBe(false);
    }
  });

  it("Passiv-Verdacht: být direkt vor Partizip, dazwischen nur Liste", () => {
    const hint = (s: string) => hasPassiveHintCs(words(s));
    expect(hint("Zákon byl schválen v roce 2020.")).toBe(true);
    expect(hint("Kouření je zakázáno.")).toBe(true);
    expect(hint("Výsledky budou zveřejněny zítra.")).toBe(true);
    expect(hint("Byl jsem pozván na oslavu.")).toBe(true);
    expect(hint("Návrh nebyl ještě projednán.")).toBe(true);
    expect(hint("Zítra bude pracovat doma.")).toBe(false); // Futur + Infinitiv
    expect(hint("Most byl postaven v roce 1900.")).toBe(true);
    expect(hint("Zákon byl včera schválen.")).toBe(true);
    expect(hint("Je jen málo času.")).toBe(false);
    expect(hint("Je to jen začátek.")).toBe(false);
    expect(hint("Jsem unaven.")).toBe(false);
    expect(hint("Bude pracovat doma.")).toBe(false);
    expect(hint("Jsem spokojen.")).toBe(false);
    expect(hint("Obchod je otevřený.")).toBe(false); // Langform
    expect(hint("Je to jeden z nich.")).toBe(false);
    expect(hint("Staví se nový most.")).toBe(false); // Passiv mit se: Grenze
    expect(cs.style.passiveNote?.de).toBe("Passiv mit se wird nicht erkannt.");
  });
});
