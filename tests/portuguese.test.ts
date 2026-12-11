import { describe, expect, it } from "vitest";
import { analyzeText, computeIndex, countWordSyllables } from "../src/analysis";
import { fleschMartins } from "../src/analysis/formulas";
import { getFormula } from "../src/analysis/languages";
import { pt } from "../src/analysis/languages/pt";
import {
  hasPassiveHintPt,
  hasSePassiveHintPt,
  isParticiplePt,
} from "../src/analysis/languages/pt-passive";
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

const words = (s: string) => tokenizeWords(s, {}, pt.text);

describe("Portugiesische Formeln", () => {
  it("Martins = 248,835 − 1,015·ASL − 84,6·ASW", () => {
    expect(fleschMartins(10, 1.5)).toBeCloseTo(248.835 - 10.15 - 126.9, 10);
  });

  it("Ampel nach Martins (grün ab 50, gelb ab 25), Begrenzung 0–100", () => {
    const f = getFormula(pt, "fleschMartins");
    // ASW = 2 → F = 79,635 − 1,015·ASL
    const at = (value: number) =>
      computeIndex(
        f,
        stats({ avgSyllablesPerWord: 2, avgSentenceLength: (79.635 - value) / 1.015 })
      );
    expect(at(50).traffic).toBe("green");
    expect(at(49.9).traffic).toBe("yellow");
    expect(at(25).traffic).toBe("yellow");
    expect(at(24.9).traffic).toBe("red");
    const high = computeIndex(f, stats({ avgSyllablesPerWord: 1, avgSentenceLength: 5 }));
    expect(high.value).toBe(100);
    expect(high.unclampedValue).toBeCloseTo(159.16, 10);
  });

  it("Einordnung nach der Skala von Martins et al. (1996)", () => {
    const f = getFormula(pt, "fleschMartins");
    expect(f.level(100).de).toBe("sehr leicht (1.–4. Schuljahr)");
    expect(f.level(75).de).toBe("sehr leicht (1.–4. Schuljahr)");
    expect(f.level(74.9).de).toBe("leicht (5.–8. Schuljahr)");
    expect(f.level(50).de).toBe("leicht (5.–8. Schuljahr)");
    expect(f.level(49.9).de).toBe("ziemlich schwer (Oberstufe und Studium)");
    expect(f.level(25).de).toBe("ziemlich schwer (Oberstufe und Studium)");
    expect(f.level(24.9).de).toBe("sehr schwer (wissenschaftliche Texte)");
    expect(f.level(0).en).toBe("very difficult (academic texts)");
  });

  it("Koeffizienten geprüft: nicht „vorläufig“; Karten Martins, Hinweis, LIX", () => {
    expect(pt.formulas.map((f) => [f.id, f.status, f.ratingStatus])).toEqual([
      ["fleschMartins", "verified", undefined],
      ["lix", "verified", undefined],
    ]);
    const [card] = cardViews(analyzeText("A casa é bonita.", {}, pt));
    expect(card.kind === "formula" && card.preliminary).toBe(false);
    expect(pt.cards.map((c) => (c.kind === "formula" ? c.formula : c.id))).toEqual([
      "fleschMartins",
      "schoolGradePt",
      "lix",
    ]);
  });
});

describe("Portugiesische Textregeln", () => {
  it("Pronomen mit Bindestrich = ein Wort; Zahlen und Prozent keine Wörter", () => {
    expect(words("Recomenda-se, portanto, 30% em 2019")).toEqual([
      "Recomenda-se",
      "portanto",
      "em",
    ]);
  });

  it("Abkürzungen: ein Wort, kein Satzende, feste Silben", () => {
    expect(splitSentences("Segundo a Dra. Souza, é difícil. Depois não.", pt.text)).toHaveLength(2);
    expect(countWordSyllables("Dra.", pt)).toBe(3);
    expect(countWordSyllables("Sra.", pt)).toBe(3);
    expect(countWordSyllables("aprox.", pt)).toBe(7);
    // Silben der ausgeschriebenen Form
    expect(
      ["Dr.", "Sr.", "Srta.", "Prof.", "Profa.", "etc.", "pág.", "art.", "cf.", "Av."].map((a) =>
        countWordSyllables(a, pt)
      )
    ).toEqual([2, 2, 4, 3, 4, 4, 3, 3, 3, 4]);
  });
});

describe("Portugiesische Stil-Hinweise", () => {
  it("Nominalstil: Endungen ab 7 Buchstaben, Ausnahmen", () => {
    for (const w of [
      "informações",
      "compreensão",
      "comprimento",
      "simplicidade",
      "importância",
      "decisões",
    ]) {
      expect(isNominalization(w, pt.style), w).toBe(true);
    }
    for (const w of ["estação", "momento", "documentos", "universidade", "experiência", "nação"]) {
      expect(isNominalization(w, pt.style), w).toBe(false);
    }
  });

  it("Füllwörter, auch mehrteilig", () => {
    expect(findFillers(words("Na verdade, é basicamente simples."), pt.style)).toEqual([
      "Na verdade",
      "basicamente",
    ]);
  });

  it("Partizipien", () => {
    for (const w of ["aprovado", "vendidas", "feito", "escrita", "abertos", "pagas"]) {
      expect(isParticiplePt(w), w).toBe(true);
    }
    for (const w of ["estado", "resultado", "complicado", "obrigada", "vida", "nada", "Aprovado"]) {
      expect(isParticiplePt(w), w).toBe(false);
    }
  });

  it("Passiv-Verdacht: ser direkt vor Partizip, dazwischen nur Liste", () => {
    const hint = (s: string) => hasPassiveHintPt(words(s));
    expect(hint("A lei foi aprovada ontem.")).toBe(true);
    expect(hint("As casas são vendidas.")).toBe(true);
    expect(hint("O projeto tem sido criticado.")).toBe(true);
    expect(hint("O texto não foi ainda publicado.")).toBe(true);
    expect(hint("O livro foi escrito por Ana.")).toBe(true);
    expect(hint("O problema é que ninguém leu.")).toBe(false);
    expect(hint("O tema é complicado.")).toBe(false);
    expect(hint("A era digital chegou.")).toBe(false);
    expect(hint("Recomenda-se simplificar.")).toBe(false); // eigene Zeile „Passiv mit -se“
    expect(pt.style.passiveNote?.de).toBe(
      "Passiv mit se zählt hier nicht, siehe „Passiv mit -se (Verdacht)“."
    );
  });

  it("Passiv mit -se: Treffer, außer vor „de“ und bei reflexiven Verben", () => {
    const hint = (s: string) => hasSePassiveHintPt(words(s));
    expect(hint("Vendem-se casas.")).toBe(true);
    expect(hint("Recomenda-se cautela.")).toBe(true);
    expect(hint("Aprovou-se a lei ontem.")).toBe(true);
    expect(hint("Trata-se de um problema.")).toBe(false);
    expect(hint("Precisa-se de ajuda.")).toBe(false);
    expect(hint("Ele chama-se Pedro.")).toBe(false);
    expect(hint("Ela lembrou-se do nome.")).toBe(false);
    expect(hint("Ele sentiu-se mal.")).toBe(false);
    expect(hint("Deu-se conta do erro.")).toBe(false);
    expect(hint("A situação tornou-se difícil.")).toBe(false);
    expect(hint("Aqui se vendem casas.")).toBe(false); // vorangestelltes se: Grenze
    expect(pt.style.secondaryPassive?.note?.de).toBe(
      "Passiv mit vorangestelltem se wird nicht erkannt."
    );
  });

  it("Passiv mit -se zählt getrennt vom Passiv-Verdacht", () => {
    const text = "Vendem-se casas. A lei foi aprovada. Ele chama-se Pedro. Trata-se de um teste.";
    const style = analyzeStyle(tokenize(text, {}, pt.text), pt.style);
    expect(style.passiveSentences).toBe(1);
    expect(style.secondaryPassive).toEqual({
      sentences: 1,
      share: 25,
      examples: ["Vendem-se casas."],
    });
    // Sprachen ohne diese Regel liefern null
    expect(analyzeText("Der Antrag wird geprüft.").style.secondaryPassive).toBeNull();
  });
});
