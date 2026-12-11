import { describe, expect, it } from "vitest";
import { countSyllablesSv } from "../src/analysis/syllables-sv";

// Testtabelle Schwedisch – Erwartungswerte nur nach Rücksprache ändern.
const cases: [string, number][] = [
  // jeder Vokalbuchstabe ein Kern
  ["hus", 1],
  ["sjön", 1],
  ["köket", 2],
  ["ungefär", 3],
  ["myndighetstexter", 5],
  ["lindqvist", 2],
  // zwei Vokale nebeneinander = zwei Silben
  ["realistiskt", 4],
  ["kaos", 2],
  ["idéer", 3],
  // Akzente zählen wie der Grundvokal
  ["idé", 2],
  ["armé", 2],
  ["kafé", 2],
  ["müsli", 2],
  ["crème", 2],
  // io in -tion/-sion = eine Silbe
  ["information", 4],
  ["nationell", 3],
  ["pensionen", 3],
  ["diskussioner", 4],
  // aber „tio“ am Wortanfang: ti-o
  ["tio", 2],
  ["tionde", 3],
  // au/eu in Lehnwörtern = eine Silbe
  ["Europa", 3],
  ["neutral", 2],
  ["augusti", 3],
  ["restaurang", 3],
  // Ausnahmen: be-u…, -eum
  ["beundra", 3],
  ["museum", 3],
  ["museet", 3],
  // Bindestrich-Teile einzeln, Apostroph zählt nicht
  ["e-post", 2],
  // buchstabierte Kürzel (Ausnahmeliste)
  ["EU", 2],
  ["FN", 2],
  ["TV", 2],
  ["SVT", 3],
  ["USA", 3],
  ["EU-länder", 4],
  // ohne Vokal: 0
  ["s", 0],
];

describe("Silbenzählung Schwedisch", () => {
  it.each(cases)("%s → %i", (word, expected) => {
    expect(countSyllablesSv(word)).toBe(expected);
  });
});
