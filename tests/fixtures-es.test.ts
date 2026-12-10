/*
 * Spanische Fixtures mit Referenzwerten (tests/fixtures/es/, Zählregeln in README.md).
 * Zählwerte exakt, Indizes und Durchschnitte ±0,05. Erwartungswerte nur nach Rücksprache ändern.
 */

import { readFileSync } from "fs";
import { resolve } from "path";
import { describe, expect, it } from "vitest";
import { analyzeText, countWordSyllables } from "../src/analysis";
import { es } from "../src/analysis/languages/es";
import { tokenize } from "../src/analysis/tokenize";

interface Expected {
  file: string;
  sentences: number;
  words: number;
  syllables: number;
  letters: number;
  longWords: number;
  polysyllabicWords: number;
  monosyllabicWords: number;
  zeroSyllableWords: number;
  avgSentenceLength: number;
  avgSyllablesPerWord: number;
  fleschSzigrisztRaw: number;
  fleschSzigriszt: number;
  crawford: number;
  lix: number;
  sentenceWordCounts: number[];
}

const dir = resolve(__dirname, "fixtures/es");
const readJson = (name: string) => JSON.parse(readFileSync(resolve(dir, name), "utf8"));
const { _info: _, ...expectedByText } = readJson("readability-expected-es.json") as Record<
  string,
  Expected
>;
const expectedSyllables = readJson("syllables-expected-es.json") as Record<string, number>;
const readText = (e: Expected) => readFileSync(resolve(dir, e.file), "utf8");

/** Toleranz für Indizes und Durchschnitte laut README. */
const TOLERANCE = 0.05;

function expectClose(actual: number, expected: number, label: string): void {
  expect(Math.abs(actual - expected), `${label}: ${actual} statt ${expected}`).toBeLessThanOrEqual(
    TOLERANCE
  );
}

/** Silben-Sollwert: Abkürzungen stehen in Originalschreibweise, alle anderen Wörter kleingeschrieben. */
function expectedFor(word: string): number | undefined {
  return expectedSyllables[word] ?? expectedSyllables[word.toLowerCase()];
}

describe.each(Object.entries(expectedByText))("Fixture es/%s", (_name, e) => {
  const text = readText(e);
  const r = analyzeText(text, {}, es);
  const words = tokenize(text, {}, es.text).flatMap((s) => s.words);
  const count = (share: number) => Math.round((share * r.words) / 100);

  it("Zählwerte exakt", () => {
    expect(r.language).toBe("es");
    expect(r.sentences).toBe(e.sentences);
    expect(r.words).toBe(e.words);
    expect(r.syllables).toBe(e.syllables);
    expect(r.letters).toBe(e.letters);
    expect(count(r.longWordShare)).toBe(e.longWords);
    expect(count(r.polysyllableShare)).toBe(e.polysyllabicWords);
    expect(count(r.monosyllableShare)).toBe(e.monosyllabicWords);
    expect(words.filter((w) => countWordSyllables(w, es) === 0)).toHaveLength(e.zeroSyllableWords);
  });

  it("Wörter je Satz", () => {
    expect(tokenize(text, {}, es.text).map((s) => s.words.length)).toEqual(e.sentenceWordCounts);
  });

  it("Durchschnitte ±0,05", () => {
    expectClose(r.avgSentenceLength, e.avgSentenceLength, "ASL");
    expectClose(r.avgSyllablesPerWord, e.avgSyllablesPerWord, "ASW");
  });

  it("Flesch-Szigriszt roh und begrenzt", () => {
    const fs = r.indices!.fleschSzigriszt;
    expectClose(fs.unclampedValue, e.fleschSzigrisztRaw, "Flesch-Szigriszt roh");
    expectClose(fs.value, e.fleschSzigriszt, "Flesch-Szigriszt begrenzt");
  });

  it("Crawford (ohne Ampel) und LIX", () => {
    expectClose(r.indices!.crawford.value, e.crawford, "Crawford");
    expect(r.indices!.crawford.traffic).toBeNull();
    expectClose(r.indices!.lix.value, e.lix, "LIX");
  });
});

describe("Silben aller Fixture-Wörter (syllables-expected-es.json)", () => {
  const words = Object.values(expectedByText).flatMap((e) =>
    tokenize(readText(e), {}, es.text).flatMap((s) => s.words)
  );

  it("jedes gezählte Wort steht in der Liste und hat die erwartete Silbenzahl", () => {
    const wrong = words
      .map((w) => [w, countWordSyllables(w, es), expectedFor(w)] as const)
      .filter(([, actual, expected]) => actual !== expected);
    expect(wrong).toEqual([]);
  });

  it("jedes Wort der Liste kommt in den Texten vor", () => {
    const seen = new Set(words.flatMap((w) => [w, w.toLowerCase()]));
    expect(Object.keys(expectedSyllables).filter((w) => !seen.has(w))).toEqual([]);
  });
});
