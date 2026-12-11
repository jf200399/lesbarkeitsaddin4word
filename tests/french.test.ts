import { describe, expect, it } from "vitest";
import { analyzeText, computeIndex, countWordSyllables } from "../src/analysis";
import { kandelMoles } from "../src/analysis/formulas";
import { getFormula } from "../src/analysis/languages";
import { fr } from "../src/analysis/languages/fr";
import { hasPassiveHintFr, isParticipleFr } from "../src/analysis/languages/fr-passive";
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
    expect(countWordSyllables("etc.", fr)).toBe(4);
    // geschriebene Silben der vollen Form, stummes End-e nach Konsonant zählt
    expect(countWordSyllables("Mme", fr)).toBe(3);
    expect(countWordSyllables("Mmes", fr)).toBe(3);
    expect(countWordSyllables("Mlle", fr)).toBe(5);
    expect(countWordSyllables("Mlles", fr)).toBe(5);
    expect(countWordSyllables("vol.", fr)).toBe(3);
    expect(countWordSyllables("art.", fr)).toBe(3);
    expect(countWordSyllables("prud'homme", fr)).toBe(3);
    expect(words("Les prud’hommes")).toEqual(["Les", "prud’hommes"]);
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
    for (const w of [
      "question",
      "société",
      "expérience",
      "vacances",
      "nation",
      "rapidement",
      "silence",
      "enfances",
    ]) {
      expect(isNominalization(w, fr.style), w).toBe(false);
    }
  });

  it("Nominalstil -ment: im Plural immer, im Singular nur nach einem Begleiter", () => {
    const nominal = (text: string) =>
      analyzeStyle(tokenize(text, {}, fr.text), fr.style).frequentNominalWords.map((w) => w.word);
    expect(nominal("Le gouvernement agit rapidement.")).toEqual(["gouvernement"]);
    expect(nominal("Il parle du développement et l'engagement.")).toEqual([
      "développement",
      "engagement",
    ]);
    expect(nominal("Les changements arrivent systématiquement.")).toEqual(["changements"]);
    expect(nominal("Gouvernement et parlement décident.")).toEqual([]);
    // Ausnahmen
    expect(nominal("Le moment, un document, les bâtiments.")).toEqual([]);
    expect(isNominalization("gouvernements", fr.style)).toBe(true);
    expect(isNominalization("gouvernement", fr.style, "le")).toBe(true);
    expect(isNominalization("gouvernement", fr.style)).toBe(false);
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
    for (const w of [
      "ici",
      "plus",
      "rue",
      "fatigué",
      "société",
      "Publié",
      "lui",
      "qui",
      "oui",
      "celui",
      "amis",
      "celle-ci",
      "celui-là",
    ]) {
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
    // être-Perfekt mit re-
    expect(hint("Il est retombé.")).toBe(false);
    expect(hint("Elle est ressortie.")).toBe(false);
  });

  it("Passiv-Verdacht: Testsätze aus der Rückmeldung", () => {
    const hint = (s: string) => hasPassiveHintFr(words(s));
    expect(hint("C'est du bon travail.")).toBe(false);
    expect(hint("C'est lui qui a gagné.")).toBe(false);
    expect(hint("Il est arrivé hier.")).toBe(false);
    expect(hint("Elle s'est levée tôt.")).toBe(false);
    expect(hint("La loi a été votée.")).toBe(true);
    expect(hint("Les résultats sont publiés chaque année.")).toBe(true);
    expect(hint("Nous sommes invités.")).toBe(true);
    expect(hint("C'est celle-ci.")).toBe(false);
  });
});
