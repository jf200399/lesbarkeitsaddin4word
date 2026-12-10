/*
 * Englische Fixtures mit Referenzwerten (tests/fixtures/en/, Zählregeln in README-en.md).
 * Zählwerte exakt, Indizes und Durchschnitte ±0,05. Erwartungswerte nur nach Rücksprache ändern.
 */

import { readFileSync } from "fs";
import { resolve } from "path";
import { describe, expect, it } from "vitest";
import { analyzeText, countWordSyllables } from "../src/analysis";
import { en } from "../src/analysis/languages/en";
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
  avgSentenceLength: number;
  avgSyllablesPerWord: number;
  fleschReadingEaseRaw: number;
  fleschReadingEase: number;
  fleschKincaidGrade: number;
  lix: number;
  colemanLiau: number;
  ari: number;
  sentenceWordCounts: number[];
}

const dir = resolve(__dirname, "fixtures/en");
const readJson = (name: string) => JSON.parse(readFileSync(resolve(dir, name), "utf8"));
const { _info: _, ...expectedByText } = readJson("readability-expected-en.json") as Record<
  string,
  Expected
>;
const expectedSyllables = readJson("syllables-expected-en.json") as Record<string, number>;
const readText = (e: Expected) => readFileSync(resolve(dir, e.file), "utf8");

/** Toleranz für Indizes und Durchschnitte laut README. */
const TOLERANCE = 0.05;

function expectClose(actual: number, expected: number, label: string): void {
  expect(Math.abs(actual - expected), `${label}: ${actual} statt ${expected}`).toBeLessThanOrEqual(
    TOLERANCE
  );
}

describe.each(Object.entries(expectedByText))("Fixture en/%s", (_name, e) => {
  const text = readText(e);
  const r = analyzeText(text, {}, en);
  const count = (share: number) => Math.round((share * r.words) / 100);

  it("Zählwerte exakt", () => {
    expect(r.language).toBe("en");
    expect(r.sentences).toBe(e.sentences);
    expect(r.words).toBe(e.words);
    expect(r.syllables).toBe(e.syllables);
    expect(r.letters).toBe(e.letters);
    expect(count(r.longWordShare)).toBe(e.longWords);
    expect(count(r.polysyllableShare)).toBe(e.polysyllabicWords);
    expect(count(r.monosyllableShare)).toBe(e.monosyllabicWords);
  });

  it("Wörter je Satz", () => {
    expect(tokenize(text, {}, en.text).map((s) => s.words.length)).toEqual(e.sentenceWordCounts);
  });

  it("Durchschnitte ±0,05", () => {
    expectClose(r.avgSentenceLength, e.avgSentenceLength, "ASL");
    expectClose(r.avgSyllablesPerWord, e.avgSyllablesPerWord, "ASW");
  });

  it("Flesch Reading Ease roh und begrenzt", () => {
    const fre = r.indices!.fleschReadingEase;
    expectClose(fre.unclampedValue, e.fleschReadingEaseRaw, "FRE roh");
    expectClose(fre.value, e.fleschReadingEase, "FRE begrenzt");
  });

  it("Flesch-Kincaid und LIX", () => {
    expectClose(r.indices!.fleschKincaid.value, e.fleschKincaidGrade, "Flesch-Kincaid");
    expectClose(r.indices!.lix.value, e.lix, "LIX");
  });

  it("Coleman-Liau und ARI (nur Buchstaben, keine Ziffern)", () => {
    expectClose(r.indices!.colemanLiau.value, e.colemanLiau, "Coleman-Liau");
    expectClose(r.indices!.ari.value, e.ari, "ARI");
  });
});

describe("Silben aller Fixture-Wörter (syllables-expected-en.json)", () => {
  const words = Object.values(expectedByText).flatMap((e) =>
    tokenize(readText(e), {}, en.text).flatMap((s) => s.words)
  );

  it("jedes gezählte Wort steht in der Liste und hat die erwartete Silbenzahl", () => {
    const wrong = words
      .map((w) => [w, countWordSyllables(w, en), expectedSyllables[w.toLowerCase()]] as const)
      .filter(([, actual, expected]) => actual !== expected);
    expect(wrong).toEqual([]);
  });

  it("jedes Wort der Liste kommt in den Texten vor", () => {
    const seen = new Set(words.map((w) => w.toLowerCase()));
    expect(Object.keys(expectedSyllables).filter((w) => !seen.has(w))).toEqual([]);
  });
});
