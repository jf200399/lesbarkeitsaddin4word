import { describe, expect, it } from "vitest";
import { analyzeText, computeIndex, countWordSyllables } from "../src/analysis";
import { fogPl } from "../src/analysis/formulas";
import { getFormula } from "../src/analysis/languages";
import { pl } from "../src/analysis/languages/pl";
import {
  hasImpersonalHintPl,
  hasPassiveHintPl,
  isParticiplePl,
} from "../src/analysis/languages/pl-passive";
import type { TextStatistics } from "../src/analysis/languages/types";
import { analyzeStyle, findFillers, isNominalization } from "../src/analysis/style";
import { splitSentences, tokenize, tokenizeWords } from "../src/analysis/tokenize";
import { cardViews } from "../src/taskpane/format";

function stats(partial: Partial<TextStatistics>): TextStatistics {
  return {
    sentences: 1,
    words: 100,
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

const words = (s: string) => tokenizeWords(s, {}, pl.text);

describe("Polnische Formeln", () => {
  it("FOG-PL = 0,4·(ASL + % Wörter mit ≥ 4 Silben)", () => {
    expect(fogPl(8.5, 34, 14)).toBeCloseTo(0.4 * (8.5 + 1400 / 34), 10);
    expect(fogPl(0, 0, 0)).toBe(0);
  });

  it("Ampel nach polnischer Empfehlung (grün unter 11, gelb bis unter 13), keine Begrenzung", () => {
    const f = getFormula(pl, "fogPl");
    // 100 Wörter, keine schweren: FOG-PL = 0,4·ASL
    const at = (value: number) => computeIndex(f, stats({ avgSentenceLength: value / 0.4 }));
    expect(at(10.9).traffic).toBe("green");
    expect(at(11).traffic).toBe("yellow");
    expect(at(12.9).traffic).toBe("yellow");
    expect(at(13).traffic).toBe("red");
    expect(computeIndex(f, stats({ avgSentenceLength: 100 })).value).toBeCloseTo(40, 10);
  });

  it("Einordnung nach der polnischen FOG-Skala", () => {
    const level = (v: number) => getFormula(pl, "fogPl").level(v).de;
    expect(level(2.5)).toBe("Grundschule");
    expect(level(6.9)).toBe("Grundschule");
    expect(level(7)).toBe("Mittelstufe (früher Gymnasium)");
    expect(level(9.9)).toBe("Mittelstufe (früher Gymnasium)");
    expect(level(10)).toBe("Oberstufe");
    expect(level(12.9)).toBe("Oberstufe");
    expect(level(13)).toBe("Bachelorstudium");
    expect(level(16)).toBe("Masterstudium");
    expect(level(17.9)).toBe("Masterstudium");
    expect(level(18)).toBe("Promotionsstudium");
    expect(level(19.87)).toBe("Promotionsstudium");
    expect(level(21.9)).toBe("Promotionsstudium");
    expect(level(22)).toBe("erfordert Promotion");
  });

  it("geprüft: nicht „vorläufig“; Tooltip zur Abweichung; Karten Hinweis, FOG-PL, LIX", () => {
    expect(pl.formulas.map((f) => [f.id, f.status])).toEqual([
      ["fogPl", "verified"],
      ["lix", "verified"],
    ]);
    expect(pl.cards.map((c) => (c.kind === "formula" ? c.formula : c.id))).toEqual([
      "fleschPl",
      "fogPl",
      "lix",
    ]);
    const views = cardViews(analyzeText("Ola mieszka w domu.", {}, pl));
    expect(views[0].kind).toBe("hint");
    const fog = views[1];
    expect(fog.kind === "formula" && fog.preliminary).toBe(false);
    expect(fog.kind === "formula" && fog.tooltip).toMatch(/^Das Original zählt die Grundformen/);
    expect(views[2].kind === "formula" && views[2].tooltip).toBeNull();
  });
});

describe("Polnische Textregeln", () => {
  it("Abkürzungen: ein Wort, kein Satzende, feste Silben", () => {
    expect(
      splitSentences("Według prof. Nowaka to ważne. W 2021 r. było inaczej, np. w maju.", pl.text)
    ).toHaveLength(2);
    expect(countWordSyllables("prof.", pl)).toBe(4);
    expect(countWordSyllables("r.", pl)).toBe(2);
    expect(countWordSyllables("np.", pl)).toBe(3);
    expect(countWordSyllables("dr", pl)).toBe(2);
    expect(countWordSyllables("m.in.", pl)).toBe(5);
    expect(words("Pisał m.in. dr Kowalski")).toEqual(["Pisał", "m.in.", "dr", "Kowalski"]);
  });

  it("Zahl + Punkt: Satzende nur vor Großbuchstaben", () => {
    expect(splitSentences("To była 5. rocznica ślubu.", pl.text)).toHaveLength(1);
    expect(splitSentences("Urodził się 3. maja w Krakowie.", pl.text)).toHaveLength(1);
    expect(splitSentences("Stało się to w 2021. Potem było lepiej.", pl.text)).toHaveLength(2);
    expect(splitSentences("Było ich 12. Potem przyszło więcej.", pl.text)).toHaveLength(2);
  });

  it("Anführungszeichen „…” und «…»", () => {
    expect(splitSentences("Powiedział: „Idę.” Potem wyszedł.", pl.text)).toHaveLength(2);
  });
});

describe("Polnische Stil-Hinweise", () => {
  it("Nominalstil: Endungen ab 7 Buchstaben in allen Fällen, Ausnahmen", () => {
    for (const w of [
      "zrozumiałość",
      "przeprowadzenie",
      "sformułowania",
      "komunikację",
      "rozwiązań",
      "biurokratyzm",
      "możliwości",
    ]) {
      expect(isNominalization(w, pl.style), w).toBe(true);
    }
    for (const w of ["śniadanie", "mieszkaniu", "wiadomości", "tydzień", "wakacje", "zdanie"]) {
      expect(isNominalization(w, pl.style), w).toBe(false);
    }
  });

  it("Füllwörter, auch mehrteilig", () => {
    expect(findFillers(words("Tak naprawdę to po prostu właściwie proste."), pl.style)).toEqual([
      "Tak naprawdę",
      "po prostu",
      "właściwie",
    ]);
  });

  it("Partizipien", () => {
    for (const w of [
      "przeprowadzony",
      "wydawane",
      "napisana",
      "przyjęty",
      "wybrani",
      "zaproszeni",
    ]) {
      expect(isParticiplePl(w), w).toBe(true);
    }
    for (const w of ["zielony", "drewniana", "święty", "zmęczeni", "ważna", "ona", "Napisany"]) {
      expect(isParticiplePl(w), w).toBe(false);
    }
  });

  it("Passiv-Verdacht: być/zostać direkt vor Partizip, dazwischen nur Liste", () => {
    const hint = (s: string) => hasPassiveHintPl(words(s));
    expect(hint("Badanie zostało przeprowadzone w maju.")).toBe(true);
    expect(hint("Książki są wydawane co roku.")).toBe(true);
    expect(hint("Ustawa nie została jeszcze przyjęta.")).toBe(true);
    expect(hint("Studenci zostali wybrani losowo.")).toBe(true);
    expect(hint("Dom jest zielony.")).toBe(false);
    expect(hint("Ona jest bardzo zmęczona.")).toBe(false);
    expect(hint("Został w domu.")).toBe(false);
    expect(hint("Buduje się nowe domy.")).toBe(false); // Passiv mit się: Grenze
  });

  it("Unpersönliche Form auf -no/-to: eigene Zeile", () => {
    const hint = (s: string) => hasImpersonalHintPl(words(s));
    expect(hint("W 2021 r. przeprowadzono badanie.")).toBe(true);
    expect(hint("Stwierdzono, że to błąd.")).toBe(true);
    expect(hint("Przyjęto nową ustawę.")).toBe(true);
    expect(hint("Rano było zimno.")).toBe(false);
    expect(hint("Miasto jest duże.")).toBe(false);
    expect(hint("Wzięto pod uwagę opinie.")).toBe(true);
    expect(hint("Na dworze jest zielono.")).toBe(false);
    expect(hint("Wczoraj było święto.")).toBe(false);
    expect(hint("Pojechał do Milano.")).toBe(false);

    const style = analyzeStyle(
      tokenize("Przeprowadzono badanie. Badanie zostało przeprowadzone.", {}, pl.text),
      pl.style
    );
    expect(style.passiveSentences).toBe(1);
    expect(style.secondaryPassive).toEqual({
      sentences: 1,
      share: 50,
      examples: ["Przeprowadzono badanie."],
    });
  });
});
