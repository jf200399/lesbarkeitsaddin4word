import { describe, expect, it } from "vitest";
import { countSyllablesNl } from "../src/analysis/syllables-nl";

// Testtabelle Niederländisch – Erwartungswerte nur nach Rücksprache ändern.
const cases: [string, number][] = [
  // einfache Wörter und Digraphen
  ["huis", 1],
  ["zee", 1],
  ["kamer", 2],
  ["keuken", 2],
  ["fietsen", 2],
  ["geloof", 2],
  ["bijvoorbeeld", 3],
  ["duidelijk", 3],
  ["vriendelijk", 3],
  ["politie", 3],
  ["ministerie", 4],
  ["ingewikkeld", 4],
  // Dreierverbindungen
  ["nieuw", 1],
  ["mooi", 1],
  ["haai", 1],
  ["leeuw", 1],
  ["moeite", 2],
  ["boeiend", 2],
  // ij, auch am Wortanfang
  ["ijs", 1],
  ["IJsland", 2],
  // Vokalfolge ohne feste Verbindung = getrennte Silben
  ["realistisch", 4],
  ["theater", 3],
  // Trema trennt
  ["België", 3],
  ["ruïne", 3],
  ["geïnteresseerd", 5],
  // Akzent, y, Apostroph, Bindestrich
  ["café", 2],
  ["baby", 2],
  ["auto's", 2],
  ["foto’s", 2],
  ["e-mailadres", 4],
  // ai als ein Laut, mit Trema getrennt
  ["trainen", 2],
  ["maïs", 2],
];

describe("countSyllablesNl", () => {
  it.each(cases)("%s → %i", (word, expected) => {
    expect(countSyllablesNl(word)).toBe(expected);
  });

  it("Wörter ohne Vokal zählen 0", () => {
    expect(countSyllablesNl("s")).toBe(0);
  });

  it("vorkomponiertes und zerlegtes Trema zählen gleich (NFC)", () => {
    expect(countSyllablesNl("België")).toBe(3);
  });
});
