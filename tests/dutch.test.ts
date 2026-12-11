import { describe, expect, it } from "vitest";
import { analyzeText, computeIndex, countWordSyllables } from "../src/analysis";
import { brouwer, doumaBand, fleschDouma } from "../src/analysis/formulas";
import { getFormula } from "../src/analysis/languages";
import { en } from "../src/analysis/languages/en";
import { nl } from "../src/analysis/languages/nl";
import { hasPassiveHintNl, isParticipleNl } from "../src/analysis/languages/nl-passive";
import type { TextStatistics } from "../src/analysis/languages/types";
import { analyzeStyle, findFillers, isNominalization, passiveClauses } from "../src/analysis/style";
import { splitSentences, tokenize, tokenizeWords } from "../src/analysis/tokenize";
import { formulaLines } from "../src/taskpane/format";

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

const words = (s: string) => tokenizeWords(s, {}, nl.text);

describe("Niederländische Formeln", () => {
  it("Flesch-Douma = 206,84 − 0,93·ASL − 77·ASW", () => {
    expect(fleschDouma(10, 1.5)).toBeCloseTo(206.84 - 9.3 - 115.5, 10);
  });

  it("Brouwer = 195 − 2·ASL − 67·ASW", () => {
    expect(brouwer(10, 1.5)).toBeCloseTo(195 - 20 - 100.5, 10);
  });

  it("Douma-Skala: eigene Stufen, Grenzen halboffen", () => {
    expect(doumaBand(29.9)).toBe("veryDifficult");
    expect(doumaBand(30)).toBe("difficult");
    expect(doumaBand(44.9)).toBe("difficult");
    expect(doumaBand(45)).toBe("fairlyDifficult");
    expect(doumaBand(60)).toBe("normal");
    expect(doumaBand(70)).toBe("fairlyEasy");
    expect(doumaBand(80)).toBe("easy");
    expect(doumaBand(90)).toBe("veryEasy");
    const level = (v: number) => getFormula(nl, "fleschDouma").level(v);
    expect(level(20).de).toBe("sehr schwer (Universität)");
    expect(level(50).de).toBe("ziemlich schwer");
    expect(level(65).en).toBe("normal");
  });

  it("Flesch-Douma: Begrenzung 0–100, Ampel grün ab 60, rot unter 45", () => {
    const f = getFormula(nl, "fleschDouma");
    // ASW = 1 → F = 129,84 − 0,93·ASL; ASL so wählen, dass der Wert genau passt
    const at = (value: number) =>
      computeIndex(
        f,
        stats({ avgSyllablesPerWord: 1, avgSentenceLength: (129.84 - value) / 0.93 })
      );
    expect(at(60).traffic).toBe("green");
    expect(at(59.9).traffic).toBe("yellow");
    expect(at(45).traffic).toBe("yellow");
    expect(at(44.9).traffic).toBe("red");
    const high = computeIndex(f, stats({ avgSyllablesPerWord: 1, avgSentenceLength: 5 }));
    expect(high.value).toBe(100);
    expect(high.unclampedValue).toBeCloseTo(125.19, 10);
  });

  it("Brouwer: nur Details, ohne Ampel, begrenzt, mit Satz zur Skala", () => {
    const f = getFormula(nl, "brouwer");
    const r = computeIndex(f, stats({ avgSyllablesPerWord: 1, avgSentenceLength: 5 }));
    expect(r.traffic).toBeNull();
    expect(r.value).toBe(100);
    expect(r.unclampedValue).toBe(118);
    const line = formulaLines(analyzeText("Het huis is klein.", {}, nl)).find(
      (l) => l.name === "Leesindex Brouwer"
    )!;
    expect(line.note).toContain("0–100, höher = leichter.");
  });

  it("Karten: Flesch-Douma, Hinweiskarte Schulstufe, LIX; alle Formeln verified", () => {
    expect(nl.cards.map((c) => (c.kind === "formula" ? c.formula : c.id))).toEqual([
      "fleschDouma",
      "schoolGradeNl",
      "lix",
    ]);
    expect(nl.formulas.map((f) => [f.id, f.status, f.ratingStatus])).toEqual([
      ["fleschDouma", "verified", undefined],
      ["lix", "verified", undefined],
      ["brouwer", "verified", undefined],
    ]);
  });
});

describe("Niederländische Textregeln", () => {
  it("Apostroph gehört zum Wort; nach „auto's.“ endet der Satz", () => {
    expect(words("De auto's en foto’s")).toEqual(["De", "auto's", "en", "foto’s"]);
    expect(splitSentences("Ook die over auto's. Is dat zo?", nl.text)).toEqual([
      "Ook die over auto's.",
      "Is dat zo?",
    ]);
  });

  it("Englisch ebenso: „it's.“ ist kein Initial", () => {
    expect(splitSentences("I know it's. Then we go.", en.text)).toHaveLength(2);
  });

  it("IJ am Satzanfang", () => {
    expect(splitSentences("Het is koud. IJsland is mooi.", nl.text)).toHaveLength(2);
  });

  it("Abkürzungen: ein Wort, kein Satzende, feste Silben", () => {
    expect(splitSentences("Volgens dr. De Vries is het goed. Daarna niet.", nl.text)).toHaveLength(
      2
    );
    expect(words("Er zijn o.a. drie, d.w.z. vier")).toEqual([
      "Er",
      "zijn",
      "o.a.",
      "drie",
      "d.w.z.",
      "vier",
    ]);
    expect(countWordSyllables("dr.", nl)).toBe(2);
    expect(countWordSyllables("bijv.", nl)).toBe(3);
    // mehrteilige Kürzel: Silben der gesprochenen Langform
    expect(countWordSyllables("o.a.", nl)).toBe(5);
    expect(countWordSyllables("d.w.z.", nl)).toBe(4);
    expect(countWordSyllables("m.a.w.", nl)).toBe(6);
  });
});

describe("Niederländische Stil-Hinweise", () => {
  it("Nominalstil: Endungen ab 7 Buchstaben, Ausnahmen", () => {
    for (const w of [
      "begrijpelijkheid",
      "organisatie",
      "mogelijkheden",
      "beslissingen",
      "uitvoering",
    ]) {
      expect(isNominalization(w, nl.style), w).toBe(true);
    }
    for (const w of [
      "universiteit",
      "woning",
      "overheid",
      "vakantie",
      "kennis",
      "geschiedenis",
      "regeringen",
      "vergadering",
      "ervaringen",
      "opleiding",
    ]) {
      expect(isNominalization(w, nl.style), w).toBe(false);
    }
  });

  it("Füllwörter, auch mehrteilig", () => {
    expect(findFillers(words("Het is eigenlijk gewoon klaar, in principe."), nl.style)).toEqual([
      "eigenlijk",
      "gewoon",
      "in principe",
    ]);
  });

  it("Füllwörter: nicht nach „een“/„geen“ (Adjektiv), „op zich“ nicht mit „nemen“", () => {
    const fillers = (s: string) => findFillers(words(s), nl.style);
    expect(fillers("Het is een natuurlijk product.")).toEqual([]);
    expect(fillers("Dat is geen absoluut minimum.")).toEqual([]);
    expect(fillers("Het is natuurlijk klaar.")).toEqual(["natuurlijk"]);
    expect(fillers("Hij nam de taak op zich.")).toEqual([]);
    expect(fillers("Ze neemt het werk op zich.")).toEqual([]);
    expect(fillers("Op zich is dat goed.")).toEqual(["Op zich"]);
  });

  it("Partizipien", () => {
    for (const w of [
      "gebouwd",
      "gemaakt",
      "geschreven",
      "aangepast",
      "opgelost",
      "ingevuld",
      "verteld",
      "ontdekt",
      "besproken",
      "begrepen",
      "overwogen",
      "ondernomen",
    ]) {
      expect(isParticipleNl(w), w).toBe(true);
    }
    for (const w of [
      "geven",
      "gebruiken",
      "opgeven",
      "gebied",
      "bekend",
      "verschillend",
      "geleden",
      "gevolgen",
      "gebouwen",
      "gemeenten",
      "gemotiveerd",
      "gespannen",
      "Gebouwd",
    ]) {
      expect(isParticipleNl(w), w).toBe(false);
    }
  });

  it("Passiv-Verdacht: worden oder zijn + Partizip, Grenzen", () => {
    const hint = (s: string) => hasPassiveHintNl(words(s));
    expect(hint("Het formulier wordt door de gemeente aangepast.")).toBe(true);
    expect(hint("De brief werd gisteren verstuurd.")).toBe(true);
    expect(hint("Het huis is gebouwd.")).toBe(true);
    expect(hint("Het probleem is besproken.")).toBe(true);
    // Perfekt mit zijn, Possessivpronomen zijn, keine Partizipien
    expect(hint("Ze is gisteren gekomen.")).toBe(false);
    expect(hint("Zij zijn naar huis gegaan.")).toBe(false);
    expect(hint("Het is gebeurd.")).toBe(false);
    expect(hint("Hij heeft zijn werk gedaan.")).toBe(false);
    expect(hint("Dat is twee jaar geleden.")).toBe(false);
    expect(hint("Hij wordt arts.")).toBe(false);
    expect(hint("Het ministerie wil alle formulieren herschrijven.")).toBe(false);
    // „hebben“ schließt nur die Form „zijn“ aus, nicht is/was/…
    expect(hint("Hij heeft gezien hoe het huis is gebouwd.")).toBe(true);
    expect(hint("Hij heeft zijn huis verkocht.")).toBe(false);
  });

  it("Passiv-Verdacht je Teilsatz (Komma, Semikolon, Konjunktionen)", () => {
    const passive = (s: string) =>
      analyzeStyle(tokenize(s, {}, nl.text), nl.style).passiveSentences;
    expect(passive("Het is duidelijk dat dit veel betekent.")).toBe(0);
    expect(passive("Dit is een probleem dat de gemeente betreft.")).toBe(0);
    expect(passive("Het huis is in 1990 door mijn opa gebouwd.")).toBe(1);
    expect(passive("Ik weet dat het rapport gisteren is opgesteld.")).toBe(1);
    expect(passive("De gevolgen zijn groot.")).toBe(0);
    expect(passive("Het is laat; alles werd gisteren betaald.")).toBe(1);
    const [sentence] = tokenize("Het is duidelijk, dat dit veel betekent.", {}, nl.text);
    expect(passiveClauses(sentence, nl.style)).toEqual([
      ["Het", "is", "duidelijk"],
      ["dit", "veel", "betekent"],
    ]);
  });
});
