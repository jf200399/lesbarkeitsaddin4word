import { describe, expect, it } from "vitest";
import { countSyllablesCs } from "../src/analysis/syllables-cs";

// Testtabelle Tschechisch – Erwartungswerte nur nach Rücksprache ändern.
const cases: [string, number][] = [
  // Vokale, auch nebeneinander
  ["dům", 1],
  ["voda", 2],
  ["studená", 3],
  ["seniory", 4],
  ["nejsrozumitelnější", 7],
  ["šťastný", 2],
  // Diphthonge ou, au, eu
  ["jsou", 1],
  ["pouze", 2],
  ["auto", 2],
  ["neutrální", 3],
  // silbisches r/l zwischen Konsonanten
  ["vlk", 1],
  ["krk", 1],
  ["Brno", 2],
  ["Brně", 2],
  ["srdce", 2],
  ["prst", 1],
  ["čtvrt", 1],
  ["slza", 2],
  // r/l vor Vokal: kein Kern
  ["podle", 2],
  ["srozumitelnost", 5],
  // am Wortende nach Konsonant: r ja, l nein (Vergangenheitsform)
  ["vítr", 2],
  ["metr", 2],
  ["proběhl", 2],
  ["řekl", 1],
  ["mohl", 1],
  // ohne Silbenkern: 0
  ["v", 0],
  ["k", 0],
  ["s", 0],
  // Bindestrich-Teile einzeln
  ["česko-německý", 5],
];

describe("countSyllablesCs", () => {
  it.each(cases)("%s → %i", (word, expected) => {
    expect(countSyllablesCs(word)).toBe(expected);
  });

  it("vorkomponiertes und zerlegtes ě zählen gleich (NFC)", () => {
    expect(countSyllablesCs("vodě")).toBe(2);
  });
});
