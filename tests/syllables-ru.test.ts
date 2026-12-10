import { describe, expect, it } from "vitest";
import { countSyllablesRu } from "../src/analysis/syllables-ru";

// Testtabelle Russisch – Erwartungswerte nur nach Rücksprache ändern.
const cases: [string, number][] = [
  // jeder Vokalbuchstabe eine Silbe
  ["дом", 1],
  ["вода", 2],
  ["собака", 3],
  ["исследование", 6],
  ["терминологию", 6],
  ["юридическую", 6],
  ["официальных", 5],
  // ё, ю, я, э, ы
  ["живёт", 2],
  ["остаётся", 4],
  ["эксперт", 2],
  ["язык", 2],
  ["мы", 1],
  // й, ь, ъ sind keine Vokale
  ["край", 1],
  ["серьёзной", 3],
  ["объект", 2],
  ["мой", 1],
  // ohne Vokal: 0
  ["в", 0],
  ["с", 0],
  ["к", 0],
  // Großbuchstaben, Bindestrich
  ["Маша", 2],
  ["кто-то", 2],
  ["северо-западный", 6],
];

describe("countSyllablesRu", () => {
  it.each(cases)("%s → %i", (word, expected) => {
    expect(countSyllablesRu(word)).toBe(expected);
  });

  it("й und ё aus Grundbuchstabe + Kombinationszeichen zählen richtig (NFC)", () => {
    // и + U+0306 = й (kein Vokal), е + U+0308 = ё
    expect(countSyllablesRu("край")).toBe(1);
    expect(countSyllablesRu("живёт")).toBe(2);
  });
});
