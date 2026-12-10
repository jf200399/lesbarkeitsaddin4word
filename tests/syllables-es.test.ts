import { describe, expect, it } from "vitest";
import { countSyllablesEs } from "../src/analysis/syllables-es";

// Testtabelle Spanisch (Silbentrennung nach RAE) – Erwartungswerte nur nach Rücksprache ändern.
const cases: [string, number][] = [
  // einfache Wörter
  ["casa", 2],
  ["sol", 1],
  ["mesa", 2],
  ["chocolate", 4],
  ["perro", 2],
  // Diphthonge (schwach + stark, stark + schwach, schwach + schwach)
  ["pueblo", 2],
  ["tierra", 2],
  ["aire", 2],
  ["ciudad", 2],
  ["diario", 2], // dia-rio (Roadmap: dia = 1)
  ["cuidado", 3],
  // Hiatus durch zwei starke Vokale
  ["leer", 2],
  ["teatro", 3],
  ["poeta", 3],
  // Hiatus durch Akzent auf dem schwachen Vokal
  ["día", 2],
  ["río", 2],
  ["país", 2],
  ["baúl", 2],
  ["oír", 2],
  ["García", 3],
  // Triphthong
  ["buey", 1],
  ["Uruguay", 3],
  ["estudiáis", 3],
  // stummes u (que, qui, gue, gui), gesprochenes ü
  ["queso", 2],
  ["guitarra", 3],
  ["guerra", 2],
  ["pingüino", 3],
  ["agua", 2],
  // y als Vokal oder Konsonant
  ["y", 1],
  ["muy", 1],
  ["hoy", 1],
  ["yo", 1],
  ["mayo", 2],
  // -ción, -sión
  ["investigación", 5],
  ["conclusiones", 4],
];

describe("countSyllablesEs", () => {
  it.each(cases)("%s hat %i Silben", (word, expected) => {
    expect(countSyllablesEs(word)).toBe(expected);
  });

  it("ignoriert Groß-/Kleinschreibung", () => {
    expect(countSyllablesEs("DÍA")).toBe(2);
  });

  it("zählt Bindestrich-Wörter teilweise", () => {
    expect(countSyllablesEs("franco-alemán")).toBe(5);
  });

  it("Wörter ohne Vokal zählen 0 Silben (keine Mindestsilbe)", () => {
    expect(countSyllablesEs("pst")).toBe(0);
    expect(countSyllablesEs("")).toBe(0);
  });
});
