import { describe, expect, it } from "vitest";
import { analyzeText, computeIndex, countWordSyllables } from "../src/analysis";
import { fleschVacca, gulpease } from "../src/analysis/formulas";
import { getFormula } from "../src/analysis/languages";
import { it as italian } from "../src/analysis/languages/it";
import { hasPassiveHintIt, isParticipleIt } from "../src/analysis/languages/it-passive";
import type { TextStatistics } from "../src/analysis/languages/types";
import { analyzeStyle, findFillers, isNominalization } from "../src/analysis/style";
import { countLetters, splitSentences, tokenize, tokenizeWords } from "../src/analysis/tokenize";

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

const words = (s: string) => tokenizeWords(s, {}, italian.text);

describe("Italienische Formeln", () => {
  it("Flesch-Vacca = 206 − 60·ASW − ASL (nicht Oborneva)", () => {
    expect(fleschVacca(10, 2)).toBeCloseTo(206 - 120 - 10, 10);
  });

  it("Gulpease = 89 + (300·Sätze − 10·Buchstaben) / Wörter", () => {
    expect(gulpease(5, 100, 500)).toBeCloseTo(89 + (1500 - 5000) / 100, 10);
  });

  it("Flesch-Vacca: Begrenzung 0–100, Ampel wie Flesch (grün ab 60, rot unter 50)", () => {
    const f = getFormula(italian, "fleschVacca");
    const at = (value: number) => computeIndex(f, stats({ avgSentenceLength: 206 - value }));
    expect(at(110).value).toBe(100);
    expect(at(-5).value).toBe(0);
    expect(at(60).traffic).toBe("green");
    expect(at(59.9).traffic).toBe("yellow");
    expect(at(49.9).traffic).toBe("red");
  });

  it("Gulpease: Begrenzung 0–100, Ampel vorläufig (grün ab 60, rot unter 40)", () => {
    const f = getFormula(italian, "gulpease");
    // 1 Satz, 100 Wörter → G = 92 − Buchstaben / 10
    const at = (value: number) =>
      computeIndex(f, stats({ sentences: 1, words: 100, letters: (92 - value) * 10 }));
    expect(at(60).traffic).toBe("green");
    expect(at(59.9).traffic).toBe("yellow");
    expect(at(40).traffic).toBe("yellow");
    expect(at(39.9).traffic).toBe("red");
    expect(computeIndex(f, stats({ sentences: 10, words: 10, letters: 10 })).value).toBe(100);
  });

  it("Gulpease-Einordnung nach Schulbildung, ohne Zusatz; vorläufig über ratingStatus", () => {
    const f = getFormula(italian, "gulpease");
    expect(f.level(85).de).toBe("verständlich mit Grundschulbildung");
    expect(f.level(70).de).toBe("verständlich mit Mittelschulbildung");
    expect(f.level(50).de).toBe("verständlich mit höherer Schulbildung");
    expect(f.level(30).en).toBe("difficult, even with secondary education");
    expect(f.status).toBe("verified");
    expect(f.ratingStatus).toBe("unverified");
    expect(getFormula(italian, "fleschVacca").ratingStatus).toBeUndefined();
  });

  it("Hinweis bei kurzen Texten: Gulpease ab 100 Wörtern", () => {
    expect(italian.shortTextNote?.de).toBe("Gulpease ist für Textproben ab 100 Wörtern gedacht.");
    expect(italian.shortTextNote?.en).toBe(
      "Gulpease is intended for samples of 100 words or more."
    );
  });

  it("alle Formeln geprüft (verified), Karten Flesch-Vacca, Gulpease, LIX", () => {
    expect(italian.formulas.map((f) => [f.id, f.status])).toEqual([
      ["fleschVacca", "verified"],
      ["gulpease", "verified"],
      ["lix", "verified"],
    ]);
    expect(italian.cards.map((c) => (c.kind === "formula" ? c.formula : c.id))).toEqual([
      "fleschVacca",
      "gulpease",
      "lix",
    ]);
  });
});

describe("Italienische Textregeln", () => {
  it("Elision trennt, das Apostroph bleibt am elidierten Wort", () => {
    expect(words("L'acqua dell'amministrazione e un'indagine")).toEqual([
      "L'",
      "acqua",
      "dell'",
      "amministrazione",
      "e",
      "un'",
      "indagine",
    ]);
    expect(words("Quest’anno c’è")).toEqual(["Quest’", "anno", "c’", "è"]);
  });

  it("elidierte Wörter: 0 Silben möglich, Apostroph zählt nicht als Buchstabe", () => {
    const r = analyzeText("L'acqua.", {}, italian);
    expect(r.words).toBe(2);
    expect(r.syllables).toBe(2);
    expect(r.letters).toBe(6);
    expect(countLetters("dell'")).toBe(4);
  });

  it("Abkürzungen dott. und ecc.: ein Wort, kein Satzende, feste Silben", () => {
    const text = "Secondo il dott. Rossi, mele, pere, ecc., sono buone. Poi basta.";
    expect(splitSentences(text, italian.text)).toEqual([
      "Secondo il dott. Rossi, mele, pere, ecc., sono buone.",
      "Poi basta.",
    ]);
    expect(countWordSyllables("dott.", italian)).toBe(3);
    expect(countWordSyllables("ecc.", italian)).toBe(4);
    expect(countWordSyllables("Sig.ra", italian)).toBe(3);
    expect(words("La Sig.ra Bianchi")).toEqual(["La", "Sig.ra", "Bianchi"]);
    expect(words("la dott.ssa Neri e la prof.ssa Conti con la sig.ra Galli")).toEqual([
      "la",
      "dott.ssa",
      "Neri",
      "e",
      "la",
      "prof.ssa",
      "Conti",
      "con",
      "la",
      "sig.ra",
      "Galli",
    ]);
    expect(
      splitSentences("Parla la dott.ssa Neri. Poi la Prof.ssa Conti.", italian.text)
    ).toHaveLength(2);
    expect(countWordSyllables("dott.ssa", italian)).toBe(4);
    expect(countWordSyllables("prof.ssa", italian)).toBe(5);
  });

  it("È am Satzanfang ist ein Großbuchstabe", () => {
    expect(splitSentences("Fa freddo. È inverno.", italian.text)).toHaveLength(2);
  });
});

describe("Italienische Stil-Hinweise", () => {
  it("Nominalstil: Endungen ab 7 Buchstaben, Ausnahmen", () => {
    for (const w of [
      "amministrazione",
      "comunicazioni",
      "leggibilità",
      "cambiamento",
      "lunghezza",
      "partecipazione",
    ]) {
      expect(isNominalization(w, italian.style), w).toBe(true);
    }
    for (const w of [
      "stazione",
      "documenti",
      "università",
      "esperienze",
      "momento",
      "televisione",
      "occasioni",
      "nazione",
      "pensioni",
      "pavimento",
      "monumenti",
    ]) {
      expect(isNominalization(w, italian.style), w).toBe(false);
    }
  });

  it("Füllwörter, auch mehrteilig", () => {
    const fillers = (s: string) => findFillers(words(s), italian.style);
    expect(fillers("È praticamente fatto, in pratica finito.")).toEqual([
      "praticamente",
      "in pratica",
    ]);
    expect(fillers("Per così dire, è pronto.")).toEqual(["Per così dire"]);
  });

  it("Partizipien", () => {
    for (const w of [
      "approvato",
      "controllate",
      "venduti",
      "fatto",
      "scritta",
      "presi",
      "risolte",
    ]) {
      expect(isParticipleIt(w), w).toBe(true);
    }
    for (const w of ["stato", "mercato", "complicato", "sposata", "casa", "Approvato"]) {
      expect(isParticipleIt(w), w).toBe(false);
    }
  });

  it("Passiv-Verdacht: essere/venire direkt vor Partizip, dazwischen nur Liste", () => {
    expect(hasPassiveHintIt(words("La legge è approvata."))).toBe(true);
    expect(hasPassiveHintIt(words("Le domande vengono controllate ogni giorno."))).toBe(true);
    expect(hasPassiveHintIt(words("Il libro è stato scritto da Anna."))).toBe(true);
    expect(hasPassiveHintIt(words("Non è mai stato approvato."))).toBe(true);
    expect(hasPassiveHintIt(words("È stato bello."))).toBe(false);
    expect(hasPassiveHintIt(words("Il problema è che abbiamo finito."))).toBe(false);
    expect(hasPassiveHintIt(words("Il tema è complicato."))).toBe(false);
    expect(hasPassiveHintIt(words("Si vendono case."))).toBe(false); // Passiv mit si: Grenze
  });

  it("essere als Perfekt-Hilfsverb: intransitive und reflexive Verben sind kein Passiv", () => {
    const hint = (s: string) => hasPassiveHintIt(words(s));
    expect(hint("Marco è arrivato ieri.")).toBe(false);
    expect(hint("Lei si è svegliata presto.")).toBe(false);
    expect(hint("La legge è stata approvata.")).toBe(true);
    expect(hint("Il documento viene firmato.")).toBe(true);
    // intransitive Liste nur nach essere, nicht nach venire; nach „stato“ ist es Passiv
    expect(hint("I prezzi sono aumentati.")).toBe(false);
    expect(hint("Le regole vengono cambiate spesso.")).toBe(true);
    expect(hint("Il sistema è stato migliorato.")).toBe(true);
    expect(hint("Non è mai tornato.")).toBe(false);
    // Reflexivpronomen, auch elidiert
    expect(hint("Mi sono vestito.")).toBe(false);
    expect(hint("Lei s'è svegliata tardi.")).toBe(false);
  });

  it("analyzeStyle mit italienischen Regeln, Hinweis zum Passiv mit si", () => {
    const style = analyzeStyle(
      tokenize(
        "La proposta è stata approvata. Praticamente è la migliore soluzione.",
        {},
        italian.text
      ),
      italian.style
    );
    expect(style.passiveSentences).toBe(1);
    expect(style.fillerWords).toBe(1);
    expect(style.nominalWords).toBe(1); // „soluzione“: 9 Buchstaben, Endung -zione
    expect(italian.style.passiveNote?.de).toBe("Passiv mit si wird nicht erkannt.");
  });
});
