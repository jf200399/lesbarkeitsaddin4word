/*
 * Gemeinsamer Test für die Fixtures einer Analysesprache (tests/fixtures/<code>/).
 * Zählwerte exakt, Indizes und Durchschnitte ±0,05 (Toleranz aus der JSON-Datei).
 * Erwartungswerte nur nach Rücksprache ändern.
 */

import { readFileSync } from "fs";
import { resolve } from "path";
import { describe, expect, it } from "vitest";
import { analyzeText, countWordSyllables } from "../src/analysis";
import type { LanguageProfile } from "../src/analysis/languages/types";
import { tokenize } from "../src/analysis/tokenize";

/** Ein Index, der gegen die Fixtures geprüft wird. */
export interface IndexCheck {
  /** Formel-ID im Sprachprofil. */
  id: string;
  /** Feld des begrenzten (oder einzigen) Wertes in der JSON-Datei. */
  key: string;
  /** Feld des ungekürzten Wertes (Skalen 0–100), falls vorhanden. */
  rawKey?: string;
}

interface Expected {
  file: string;
  sentences: number;
  words: number;
  syllables: number;
  letters: number;
  longWords: number;
  polysyllabicWords: number;
  monosyllabicWords: number;
  zeroSyllableWords?: number;
  avgSentenceLength: number;
  avgSyllablesPerWord: number;
  sentenceWordCounts: number[];
  [index: string]: unknown;
}

export interface FixtureFiles {
  readability: string;
  syllables: string;
}

/** Apostroph-Varianten vereinheitlichen, damit „dell’“ und „dell'“ denselben Sollwert finden. */
function key(word: string): string {
  return word.normalize("NFC").replace(/’/g, "'");
}

export function fixtureSuite(
  profile: LanguageProfile,
  files: FixtureFiles,
  indices: readonly IndexCheck[]
): void {
  const dir = resolve(__dirname, "fixtures", profile.code);
  const readJson = (name: string) => JSON.parse(readFileSync(resolve(dir, name), "utf8"));
  const { _info: info, ...expectedByText } = readJson(files.readability) as Record<
    string,
    Expected
  >;
  const tolerance =
    ((info as unknown as { toleranz?: { indizes?: number } })?.toleranz?.indizes as number) ?? 0.05;
  const expectedSyllables = readJson(files.syllables) as Record<string, number>;
  const readText = (e: Expected) => readFileSync(resolve(dir, e.file), "utf8");
  const words = (text: string) => tokenize(text, {}, profile.text).flatMap((s) => s.words);

  /** Liste mit vereinheitlichtem Apostroph („dell’“ und „dell'“ finden denselben Sollwert). */
  const byKey = new Map(Object.entries(expectedSyllables).map(([w, n]) => [key(w), n]));

  /** Sollwert: Abkürzungen in Originalschreibweise, sonst kleingeschrieben. */
  const expectedFor = (word: string) => byKey.get(key(word)) ?? byKey.get(key(word).toLowerCase());

  const expectClose = (actual: number, expected: number, label: string) =>
    expect(
      Math.abs(actual - expected),
      `${label}: ${actual} statt ${expected}`
    ).toBeLessThanOrEqual(tolerance);

  describe.each(Object.entries(expectedByText))(`Fixture ${profile.code}/%s`, (_name, e) => {
    const text = readText(e);
    const r = analyzeText(text, {}, profile);
    const count = (share: number) => Math.round((share * r.words) / 100);

    it("Zählwerte exakt", () => {
      expect(r.language).toBe(profile.code);
      expect(r.sentences).toBe(e.sentences);
      expect(r.words).toBe(e.words);
      expect(r.syllables).toBe(e.syllables);
      expect(r.letters).toBe(e.letters);
      expect(count(r.longWordShare)).toBe(e.longWords);
      expect(count(r.polysyllableShare)).toBe(e.polysyllabicWords);
      expect(count(r.monosyllableShare)).toBe(e.monosyllabicWords);
      if (e.zeroSyllableWords !== undefined) {
        const zero = words(text).filter((w) => countWordSyllables(w, profile) === 0);
        expect(zero).toHaveLength(e.zeroSyllableWords);
      }
    });

    it("Wörter je Satz", () => {
      expect(tokenize(text, {}, profile.text).map((s) => s.words.length)).toEqual(
        e.sentenceWordCounts
      );
    });

    it("Durchschnitte", () => {
      expectClose(r.avgSentenceLength, e.avgSentenceLength, "ASL");
      expectClose(r.avgSyllablesPerWord, e.avgSyllablesPerWord, "ASW");
    });

    it.each(indices.map((c) => [c.id, c] as const))("Index %s (roh und begrenzt)", (_id, c) => {
      const index = r.indices![c.id];
      expectClose(index.value, e[c.key] as number, c.key);
      if (c.rawKey) expectClose(index.unclampedValue, e[c.rawKey] as number, c.rawKey);
    });
  });

  describe(`Silben aller Fixture-Wörter (${files.syllables})`, () => {
    const all = Object.values(expectedByText).flatMap((e) => words(readText(e)));

    it("jedes gezählte Wort steht in der Liste und hat die erwartete Silbenzahl", () => {
      const wrong = all
        .map((w) => [w, countWordSyllables(w, profile), expectedFor(w)] as const)
        .filter(([, actual, expected]) => actual !== expected);
      expect(wrong).toEqual([]);
    });

    it("jedes Wort der Liste kommt in den Texten vor", () => {
      const seen = new Set(all.flatMap((w) => [key(w), key(w).toLowerCase()]));
      expect(Object.keys(expectedSyllables).filter((w) => !seen.has(key(w)))).toEqual([]);
    });
  });
}
