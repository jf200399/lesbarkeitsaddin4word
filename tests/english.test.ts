import { describe, expect, it } from "vitest";
import { analyzeText, computeIndex, countWordSyllables } from "../src/analysis";
import {
  automatedReadabilityIndex,
  colemanLiau,
  fleschKincaidGrade,
  fleschReadingEase,
} from "../src/analysis/formulas";
import { getFormula } from "../src/analysis/languages";
import { en } from "../src/analysis/languages/en";
import { hasPassiveHintEn, isParticipleEn } from "../src/analysis/languages/en-passive";
import type { TextStatistics } from "../src/analysis/languages/types";
import { analyzeStyle, findFillers, isFillerWord, isNominalization } from "../src/analysis/style";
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
      ["colemanLiau", "verified"],
      ["ari", "verified"],
    ]);
  });

  it("Coleman-Liau und ARI nur in den Details: keine Karte, keine Ampel", () => {
    const cardFormulas = en.cards.flatMap((c) => (c.kind === "formula" ? [c.formula] : []));
    expect(cardFormulas).toEqual(["fleschReadingEase", "fleschKincaid", "lix"]);
    for (const id of ["colemanLiau", "ari"]) {
      expect(getFormula(en, id).traffic, id).toBeNull();
      expect(
        computeIndex(getFormula(en, id), stats({ words: 10, letters: 50 })).traffic
      ).toBeNull();
    }
  });

  it("Coleman-Liau = 0,0588·L − 0,296·S − 15,8; ARI = 4,71·Buchstaben/Wörter + 0,5·ASL − 21,43", () => {
    // 100 Wörter, 500 Buchstaben, 5 Sätze → L = 500, S = 5, ASL = 20
    expect(colemanLiau(500, 100, 5)).toBeCloseTo(0.0588 * 500 - 0.296 * 5 - 15.8, 10);
    expect(automatedReadabilityIndex(500, 100, 20)).toBeCloseTo(4.71 * 5 + 10 - 21.43, 10);
  });
});

describe("Englische Textregeln", () => {
  it("Abkürzungen Mr., Mrs., Dr., e.g., i.e., U.S. beenden keinen Satz, etc. vor Großbuchstaben schon", () => {
    const text =
      "Mr. Smith met Mrs. Jones and Dr. Brown. They like fruit, e.g. Apples. " +
      "Some fruit, i.e. Pears, is sweet. Bring cups, plates, etc. Then eat. He moved to the U.S. Last year.";
    expect(splitSentences(text, en.text)).toEqual([
      "Mr. Smith met Mrs. Jones and Dr. Brown.",
      "They like fruit, e.g. Apples.",
      "Some fruit, i.e. Pears, is sweet.",
      "Bring cups, plates, etc.",
      "Then eat.",
      "He moved to the U.S. Last year.",
    ]);
  });

  it("Initialen beenden keinen Satz", () => {
    expect(splitSentences("J. K. Rowling wrote it.", en.text)).toHaveLength(1);
  });

  it("We bought apples, pears, etc. Then we left. = 2 Sätze", () => {
    expect(splitSentences("We bought apples, pears, etc. Then we left.", en.text)).toHaveLength(2);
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

describe("Abkürzungen als ein Wort (README-en.md)", () => {
  const words = (s: string) => tokenizeWords(s, {}, en.text);

  it("e.g., i.e., U.S., p.m., Dr., Mr. sind je ein Wort", () => {
    expect(words("Dr. Jones and Mr. Brown, e.g. in the U.S. at 5 p.m., i.e. late.")).toEqual([
      "Dr.",
      "Jones",
      "and",
      "Mr.",
      "Brown",
      "e.g.",
      "in",
      "the",
      "U.S.",
      "at",
      "p.m.",
      "i.e.",
      "late",
    ]);
  });

  it("Groß-/Kleinschreibung zählt: „us.“ und „DR.“ sind keine Abkürzungen aus der Liste", () => {
    expect(words("Tell us. Then go.")).toEqual(["Tell", "us", "Then", "go"]);
    expect(words("DR. NO")).toEqual(["DR", "NO"]);
  });

  it("nicht innerhalb von Wörtern, URLs oder E-Mail-Adressen", () => {
    expect(words("See www.e.g.example.com or ted@e.g.com today.")).toEqual(["See", "or", "today"]);
    expect(words("Mr.Smith")).toEqual(["Mr", "Smith"]);
  });

  it("feste Silbenzahl und nur Buchstaben als Zeichen", () => {
    const r = analyzeText("Dr. Smith lives in the U.S. now.", {}, en);
    // Dr.(2) Smith(1) lives(1) in(1) the(1) U.S.(2) now(1)
    expect(r.words).toBe(7);
    expect(r.syllables).toBe(9);
    expect(r.sentences).toBe(1);
    expect(countWordSyllables("etc.", en)).toBe(4);
    expect(countWordSyllables("Ms.", en)).toBe(1);
  });

  it("alle Abkürzungen der Liste einheitlich: ein Wort, kein Satzende, feste Silben", () => {
    const text = "Prof. Smith met Jr. staff at 9 a.m. vs. the usual time, cf. fig. 2.";
    expect(splitSentences(text, en.text)).toEqual([text]);
    // Zahlen „9“ und „2“ sind keine Wörter
    expect(words(text)).toEqual([
      "Prof.",
      "Smith",
      "met",
      "Jr.",
      "staff",
      "at",
      "a.m.",
      "vs.",
      "the",
      "usual",
      "time",
      "cf.",
      "fig.",
    ]);
    const r = analyzeText(text, {}, en);
    // Silben: Prof.(3) Smith(1) met(1) Jr.(3) staff(1) at(1) a.m.(2) vs.(2) the(1)
    //         usual(3) time(1) cf.(2) fig.(2) = 23
    // Buchstaben: 4 + 5 + 3 + 2 + 5 + 2 + 2 + 2 + 3 + 5 + 4 + 2 + 3 = 42
    expect(r.sentences).toBe(1);
    expect(r.words).toBe(13);
    expect(r.syllables).toBe(23);
    expect(r.letters).toBe(42);
    // ≥ 3 Silben: Prof., Jr., usual; einsilbig: Smith, met, staff, at, the, time; > 6 Buchstaben: keins
    expect(Math.round((r.polysyllableShare * 13) / 100)).toBe(3);
    expect(Math.round((r.monosyllableShare * 13) / 100)).toBe(6);
    expect(r.longWordShare).toBe(0);
  });

  it("bekannter, hingenommener Fehler: Abkürzung am Satzende trennt den Satz nicht", () => {
    const text = "We met on Main St. The next day we left.";
    expect(splitSentences(text, en.text)).toEqual([text]);
  });

  it("Deutsch bleibt unverändert: „z. B.“ sind zwei Wörter", () => {
    expect(tokenizeWords("Obst, z. B. Äpfel.")).toEqual(["Obst", "z", "B", "Äpfel"]);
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
    expect(Object.keys(result.indices!)).toEqual([
      "fleschReadingEase",
      "fleschKincaid",
      "lix",
      "colemanLiau",
      "ari",
    ]);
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

  it("Nominalstil: Ausnahmeliste häufiger Wörter, auch im Plural", () => {
    for (const w of [
      "question",
      "Questions",
      "department",
      "experiences",
      "business",
      "businesses",
      "university",
      "activities",
      "Long-distance",
    ]) {
      expect(isNominalization(w, en.style), w).toBe(false);
    }
    // ähnliche Wörter ohne Ausnahme zählen weiter
    expect(isNominalization("questionnaire", en.style)).toBe(false); // Endung passt nicht
    expect(isNominalization("implementation", en.style)).toBe(true);
    expect(isNominalization("requirements", en.style)).toBe(true);
  });

  it("Füllwörter", () => {
    expect(isFillerWord("Basically", en.style)).toBe(true);
    expect(isFillerWord("very", en.style)).toBe(true);
    expect(isFillerWord("just", en.style)).toBe(false);
  });

  it("Füllwörter im Satzzusammenhang: „rather than“ zählt nicht", () => {
    const fillers = (s: string) => findFillers(tokenizeWords(s, {}, en.text), en.style);
    expect(fillers("It is rather cold.")).toEqual(["rather"]);
    expect(fillers("We walked rather than drove.")).toEqual([]);
    expect(fillers("Rather Than waiting, we left.")).toEqual([]);
  });

  it("„kind of“ und „sort of“ zählen als ein Füllwort, nicht nach Artikel oder Begleiter", () => {
    const fillers = (s: string) => findFillers(tokenizeWords(s, {}, en.text), en.style);
    expect(fillers("I kind of like it.")).toEqual(["kind of"]);
    expect(fillers("It was sort of strange and very odd.")).toEqual(["sort of", "very"]);
    expect(fillers("Kind of strange.")).toEqual(["Kind of"]);
    expect(fillers("It is a kind of tree.")).toEqual([]);
    expect(fillers("What sort of person does that?")).toEqual([]);
    expect(fillers("This kind of problem is common.")).toEqual([]);
    expect(fillers("He is kind.")).toEqual([]);
  });

  it("Mehrwort-Füller im Anteil: ein Fund je Vorkommen", () => {
    const style = analyzeStyle(
      tokenize("I kind of agree. It is a kind of tree.", {}, en.text),
      en.style
    );
    expect(style.fillerWords).toBe(1);
    expect(style.frequentFillerWords).toEqual([{ word: "kind of", count: 1 }]);
  });

  it("Partizipien", () => {
    for (const w of ["approved", "checked", "written", "built", "known", "made"]) {
      expect(isParticipleEn(w), w).toBe(true);
    }
    for (const w of ["need", "speed", "hundred", "Ted", "house", "run"]) {
      expect(isParticipleEn(w), w).toBe(false);
    }
  });

  it("Zustandsadjektive auf -ed sind kein Partizip, ergänzte unregelmäßige schon", () => {
    for (const w of ["tired", "interested", "married", "supposed", "complicated"]) {
      expect(isParticipleEn(w), w).toBe(false);
    }
    for (const w of ["shed", "beaten", "flown", "upset", "overcome", "undone", "misunderstood"]) {
      expect(isParticipleEn(w), w).toBe(true);
    }
  });

  it("Passiv-Verdacht: zwischen „be“ und Partizip nur Verneinung, Adverbien aus der Liste, being/been", () => {
    const words = (s: string) => tokenizeWords(s, {}, en.text);
    expect(hasPassiveHintEn(words("The problem is that we needed more time."))).toBe(false);
    expect(hasPassiveHintEn(words("The form was quickly approved."))).toBe(true);
    expect(hasPassiveHintEn(words("It was never really finished."))).toBe(true);
    expect(hasPassiveHintEn(words("It has already been decided."))).toBe(true);
    expect(hasPassiveHintEn(words("She was very tired."))).toBe(false);
    expect(hasPassiveHintEn(words("She was tired."))).toBe(false);
    expect(hasPassiveHintEn(words("The house is old and painted red."))).toBe(false);
    expect(hasPassiveHintEn(words("The shed was shed."))).toBe(true);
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
