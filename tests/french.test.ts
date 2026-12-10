import { describe, expect, it } from "vitest";
import { analyzeText, computeIndex, countWordSyllables } from "../src/analysis";
import { kandelMoles } from "../src/analysis/formulas";
import { getFormula } from "../src/analysis/languages";
import { fr } from "../src/analysis/languages/fr";
import { hasPassiveHintFr, isParticipleFr } from "../src/analysis/languages/fr-passive";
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
    avgSentenceLength: 0,
    avgSyllablesPerWord: 0,
    longWordShare: 0,
    polysyllableShare: 0,
    monosyllableShare: 0,
    ...partial,
  };
}

const words = (s: string) => tokenizeWords(s, {}, fr.text);

describe("Französische Formeln", () => {
  it("Kandel & Moles = 207 − 1,015·ASL − 73,6·ASW", () => {
    expect(kandelMoles(10, 1.5)).toBeCloseTo(207 - 10.15 - 110.4, 10);
  });

  it("Ampel wie Flesch, Begrenzung 0–100, Stufen wie Flesch", () => {
    const f = getFormula(fr, "kandelMoles");
    // ASW = 1 → F = 133,4 − 1,015·ASL
    const at = (value: number) =>
      computeIndex(
        f,
        stats({ avgSyllablesPerWord: 1, avgSentenceLength: (133.4 - value) / 1.015 })
      );
    expect(at(60).traffic).toBe("green");
    expect(at(59.9).traffic).toBe("yellow");
    expect(at(50).traffic).toBe("yellow");
    expect(at(49.9).traffic).toBe("red");
    expect(computeIndex(f, stats({ avgSyllablesPerWord: 1, avgSentenceLength: 5 })).value).toBe(
      100
    );
    expect(f.level(55).de).toBe("mittelschwer");
  });

  it("Koeffizienten unverified: Karte „vorläufig“; Karten Kandel & Moles, Hinweis, LIX", () => {
    expect(fr.formulas.map((f) => [f.id, f.status])).toEqual([
      ["kandelMoles", "unverified"],
      ["lix", "verified"],
    ]);
    const [card] = cardViews(analyzeText("La loi est claire.", {}, fr));
    expect(card.kind === "formula" && card.preliminary).toBe(true);
    expect(fr.cards.map((c) => (c.kind === "formula" ? c.formula : c.id))).toEqual([
      "kandelMoles",
      "schoolGradeFr",
      "lix",
    ]);
  });
});

describe("Französische Textregeln", () => {
  it("Elision trennt, aujourd'hui und quelqu'un bleiben ein Wort", () => {
    expect(words("L'eau qu'environ d'adultes")).toEqual([
      "L'",
      "eau",
      "qu'",
      "environ",
      "d'",
      "adultes",
    ]);
    expect(words("Aujourd’hui, quelqu'un arrive aujourd'hui")).toEqual([
      "Aujourd’hui",
      "quelqu'un",
      "arrive",
      "aujourd'hui",
    ]);
    expect(countWordSyllables("aujourd'hui", fr)).toBe(3);
  });

  it("Satzende mit schmalem geschütztem Leerzeichen, Doppelpunkt trennt nicht", () => {
    expect(splitSentences("Faut-il simplifier ? Les gens le disent : « Oui. »", fr.text)).toEqual([
      "Faut-il simplifier ?",
      "Les gens le disent : « Oui. »",
    ]);
  });

  it("Abkürzungen: ein Wort, kein Satzende, feste Silben", () => {
    expect(
      splitSentences("Selon M. Dupont, c'est clair. Mme Durand dit non.", fr.text)
    ).toHaveLength(2);
    expect(words("Mme Durand, etc.")).toEqual(["Mme", "Durand", "etc."]);
    expect(countWordSyllables("M.", fr)).toBe(2);
    expect(countWordSyllables("Mme", fr)).toBe(2);
    expect(countWordSyllables("etc.", fr)).toBe(4);
  });
});

describe("Französische Stil-Hinweise", () => {
  it("Nominalstil: Endungen ab 7 Buchstaben, Ausnahmen", () => {
    for (const w of [
      "simplification",
      "lisibilité",
      "administration",
      "conséquences",
      "libéralisme",
    ]) {
      expect(isNominalization(w, fr.style), w).toBe(true);
    }
    for (const w of ["question", "société", "expérience", "vacances", "nation", "rapidement"]) {
      expect(isNominalization(w, fr.style), w).toBe(false);
    }
  });

  it("Füllwörter, auch mehrteilig", () => {
    expect(findFillers(words("C'est vraiment simple, en fait."), fr.style)).toEqual([
      "vraiment",
      "en fait",
    ]);
  });

  it("Partizipien", () => {
    for (const w of [
      "publié",
      "vendues",
      "construits",
      "fait",
      "écrite",
      "pris",
      "ouverts",
      "choisi",
      "vendu",
    ]) {
      expect(isParticipleFr(w), w).toBe(true);
    }
    for (const w of ["ici", "plus", "rue", "fatigué", "société", "Publié"]) {
      expect(isParticipleFr(w), w).toBe(false);
    }
  });

  it("Passiv-Verdacht: être/été direkt vor Partizip; être-Perfekt und Reflexiv ausgenommen", () => {
    const hint = (s: string) => hasPassiveHintFr(words(s));
    expect(hint("La loi est publiée.")).toBe(true);
    expect(hint("Les maisons sont vendues.")).toBe(true);
    expect(hint("Le pont a été construit en 1990.")).toBe(true);
    expect(hint("Il n'est pas encore publié.")).toBe(true);
    expect(hint("Nous sommes invités.")).toBe(true);
    // être-Perfekt, aber nach „été“ Passiv
    expect(hint("Il est arrivé hier.")).toBe(false);
    expect(hint("Elle est partie.")).toBe(false);
    expect(hint("Le colis a été retourné.")).toBe(true);
    // Reflexiv
    expect(hint("Elle s'est levée tôt.")).toBe(false);
    expect(hint("Nous nous sommes levés.")).toBe(false);
    // keine Partizipien
    expect(hint("Il est ici.")).toBe(false);
    expect(hint("Il est plus grand.")).toBe(false);
    expect(hint("Elle est fatiguée.")).toBe(false);
    expect(hint("Ce livre se vend bien.")).toBe(false); // Passiv mit se: Grenze
  });
});
