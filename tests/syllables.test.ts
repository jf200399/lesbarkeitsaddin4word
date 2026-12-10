import { describe, expect, it } from "vitest";
import { countSyllables } from "../src/analysis/syllables";

// Testtabelle aus der CLAUDE.md – Erwartungswerte nur nach Rücksprache ändern.
const cases: [string, number][] = [
  ["Haus", 1],
  ["Schreibtisch", 2],
  ["Lesbarkeit", 3],
  ["Abend", 2],
  ["Bierflasche", 3],
  ["Verständlichkeitsindex", 6],
  ["Museum", 3],
  ["Idee", 3],
  ["Ozean", 3],
  ["Eule", 2],
  ["Häuser", 2],
  ["Zeitungsartikel", 5],
  ["Ofen", 2],
  ["Ufer", 2],
  ["Abenteuer", 4],
  ["Kindergarten", 4],
  ["Bundesverfassungsgericht", 7],
  ["Theater", 3],
  ["Poesie", 3],
  ["Familie", 3],
  ["Linie", 2],
];

describe("countSyllables", () => {
  it.each(cases)("%s hat %i Silben", (word, expected) => {
    expect(countSyllables(word)).toBe(expected);
  });

  it("ignoriert Groß-/Kleinschreibung", () => {
    expect(countSyllables("HAUS")).toBe(1);
    expect(countSyllables("idee")).toBe(3);
  });

  it("zählt die Teile von Bindestrich-Komposita einzeln und summiert (E-Mail-Adresse = 1 + 1 + 3)", () => {
    expect(countSyllables("E-Mail-Adresse")).toBe(5);
  });

  it("wendet die Ausnahmeliste auch auf Teile von Bindestrich-Komposita an", () => {
    expect(countSyllables("Idee-Haus")).toBe(4);
  });

  it("zählt Wörter ohne Vokal als eine Silbe", () => {
    expect(countSyllables("Kfz")).toBe(1);
  });

  it("gibt 0 für leere Eingaben oder Eingaben ohne Buchstaben zurück", () => {
    expect(countSyllables("")).toBe(0);
    expect(countSyllables("-")).toBe(0);
  });

  it("liefert bei wiederholtem Aufruf dasselbe Ergebnis (Cache)", () => {
    expect(countSyllables("Lesbarkeit")).toBe(countSyllables("Lesbarkeit"));
  });
});
