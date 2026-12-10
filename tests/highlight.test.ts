import { describe, expect, it } from "vitest";
import {
  DEFAULT_LONG_SENTENCE_WORDS,
  planHighlights,
  searchSuffix,
} from "../src/taskpane/highlight";
import { WORD_SEARCH_MAX_LENGTH } from "../src/taskpane/search";

/** Satz mit genau n Wörtern. */
const sentenceOf = (n: number, word = "Wort") => `${Array(n).fill(word).join(" ")}.`;

describe("planHighlights", () => {
  it("wählt Sätze ab der Wortgrenze (einschließlich)", () => {
    const text = [sentenceOf(24), sentenceOf(25), sentenceOf(30)].join(" ");
    expect(planHighlights(text, 25).map((t) => t.words)).toEqual([25, 30]);
  });

  it("verwendet 25 Wörter als Voreinstellung", () => {
    expect(DEFAULT_LONG_SENTENCE_WORDS).toBe(25);
  });

  it("sucht kurze Sätze in einem Stück", () => {
    const [target] = planHighlights(sentenceOf(5), 5);
    expect(target.startSearch).toBe(sentenceOf(5));
    expect(target.endSearch).toBeNull();
  });

  it("sucht Sätze über 255 Zeichen über Anfang und Ende", () => {
    const sentence = sentenceOf(80, "Verwaltung"); // ca. 880 Zeichen
    const [target] = planHighlights(sentence, 25);
    expect(target.startSearch.length).toBeLessThanOrEqual(WORD_SEARCH_MAX_LENGTH);
    expect(target.endSearch).not.toBeNull();
    expect(target.endSearch!.length).toBeLessThanOrEqual(WORD_SEARCH_MAX_LENGTH);
    expect(sentence.startsWith(target.startSearch)).toBe(true);
    expect(sentence.endsWith(target.endSearch!)).toBe(true);
  });

  it("zählt gleiche Sätze durch, damit jeder Treffer einzeln markiert wird", () => {
    const text = [sentenceOf(25), sentenceOf(5), sentenceOf(25)].join("\n");
    expect(planHighlights(text, 25).map((t) => t.occurrence)).toEqual([0, 1]);
  });

  it("liefert für Text ohne lange Sätze eine leere Liste", () => {
    expect(planHighlights("Kurz. Auch kurz.", 25)).toEqual([]);
  });
});

describe("searchSuffix", () => {
  it("lässt kurze Texte vollständig", () => {
    expect(searchSuffix(" Ende des Satzes. ")).toBe("Ende des Satzes.");
  });

  it("beginnt bei Kürzung an einer Wortgrenze", () => {
    expect(searchSuffix("eins zwei drei vier", 12)).toBe("drei vier");
  });

  it("berücksichtigt die Verlängerung durch Maskierung", () => {
    const suffix = searchSuffix("a" + "^".repeat(200));
    expect(suffix.length).toBeLessThanOrEqual(WORD_SEARCH_MAX_LENGTH);
    expect(suffix).toBe("^^".repeat(127));
  });
});
