import { describe, expect, it } from "vitest";
import { countSyllablesEn } from "../src/analysis/syllables-en";

// Testtabelle Englisch (Silben laut Merriam-Webster) – Erwartungswerte nur nach Rücksprache ändern.
const cases: [string, number][] = [
  // einfache Wörter
  ["the", 1],
  ["house", 1],
  ["readability", 5],
  ["university", 5],
  ["communication", 5],
  ["beautiful", 3],
  // stummes End-e
  ["make", 1],
  ["create", 2],
  ["lovely", 2],
  // Konsonant + -le
  ["table", 2],
  ["little", 2],
  ["possible", 3],
  // -ed nur nach t/d eine Silbe
  ["jumped", 1],
  ["played", 1],
  ["wanted", 2],
  ["needed", 2],
  ["studied", 2],
  // -es nach Zischlaut eine Silbe
  ["makes", 1],
  ["boxes", 2],
  ["places", 2],
  ["changes", 2],
  ["tables", 2],
  // y als Konsonant / Vokal
  ["yes", 1],
  ["player", 2],
  ["family", 3],
  // qu, Vokalpaare, Hiatus
  ["queen", 1],
  ["quiet", 2],
  ["radio", 3],
  ["lion", 2],
  ["social", 2],
  ["question", 2],
  ["experience", 4],
  // silbisches m
  ["prism", 2],
  // Ausnahmeliste
  ["idea", 3],
  ["area", 3],
  ["every", 2],
  ["everything", 3],
  ["business", 2],
  ["recipe", 3],
  ["rhythm", 2],
];

describe("countSyllablesEn", () => {
  it.each(cases)("%s hat %i Silben", (word, expected) => {
    expect(countSyllablesEn(word)).toBe(expected);
  });

  it("ignoriert Groß-/Kleinschreibung", () => {
    expect(countSyllablesEn("READABILITY")).toBe(5);
    expect(countSyllablesEn("Idea")).toBe(3);
  });

  it("zählt Bindestrich-Komposita teilweise (e-mail = 1 + 1, well-known = 1 + 1)", () => {
    expect(countSyllablesEn("e-mail")).toBe(2);
    expect(countSyllablesEn("well-known")).toBe(2);
  });

  it("ignoriert Apostrophe (don’t, it's, we've)", () => {
    expect(countSyllablesEn("don’t")).toBe(1);
    expect(countSyllablesEn("it's")).toBe(1);
    expect(countSyllablesEn("we've")).toBe(1);
    expect(countSyllablesEn("horse's")).toBe(2);
  });

  it("liest Trema als neue Silbe (naïve)", () => {
    expect(countSyllablesEn("naïve")).toBe(2);
    expect(countSyllablesEn("naive")).toBe(2);
  });

  it("gibt 0 ohne Buchstaben und mindestens 1 für jedes Wort", () => {
    expect(countSyllablesEn("")).toBe(0);
    expect(countSyllablesEn("-")).toBe(0);
    expect(countSyllablesEn("hmm")).toBe(1);
  });
});
