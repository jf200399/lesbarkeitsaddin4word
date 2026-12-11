import { describe, expect, it } from "vitest";
import { countSyllablesUk } from "../src/analysis/syllables-uk";

// Testtabelle Ukrainisch – Erwartungswerte nur nach Rücksprache ändern.
const cases: [string, number][] = [
  // jeder Vokalbuchstabe eine Silbe
  ["дім", 1],
  ["вода", 2],
  ["Україна", 4],
  ["їжак", 2],
  ["єдність", 2],
  ["зрозумілість", 4],
  ["термінологію", 6],
  // Apostroph in allen Schreibweisen zählt nicht
  ["сім'я", 2],
  ["здоров’я", 3],
  ["пʼять", 1],
  // й ist ein Konsonant: и + Breve (NFC) zählt nicht wie „и“
  ["\u0438\u0306", 0],
  // ї aus і + Trema (NFC)
  ["\u0456\u0308\u0436\u0430", 2],
  // Bindestrich-Wörter als Ganzes
  ["науково-технічний", 7],
  // ohne Vokal: 0
  ["в", 0],
  ["з", 0],
];

describe("Silbenzählung Ukrainisch", () => {
  it.each(cases)("%s → %i", (word, expected) => {
    expect(countSyllablesUk(word)).toBe(expected);
  });
});
