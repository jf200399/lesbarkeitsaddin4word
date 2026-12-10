import { describe, expect, it } from "vitest";
import { countSyllablesFr } from "../src/analysis/syllables-fr";

// Testtabelle Französisch (geschriebene Silben) – Erwartungswerte nur nach Rücksprache ändern.
const cases: [string, number][] = [
  // stummes End-e nach Konsonant zählt, nach Vokal nicht
  ["une", 2],
  ["phrase", 2],
  ["petite", 3],
  ["Marie", 2],
  ["respectée", 3],
  ["constitue", 3],
  // stumme Verbendung -ent zählt
  ["rentrent", 2],
  ["rencontrent", 3],
  // Vokalverbindungen = eine Gruppe
  ["eau", 1],
  ["oiseau", 2],
  ["maison", 2],
  ["enjeu", 2],
  ["aujourd'hui", 3],
  ["spécialistes", 4],
  ["millions", 2],
  ["lumière", 3],
  ["société", 3],
  // u nach q stumm
  ["qu'", 0],
  ["juridique", 4],
  ["systématiquement", 6],
  // y vor Vokal ist Konsonant
  ["payer", 2],
  ["yeux", 1],
  ["système", 3],
  // Hiatus an é und vor é/è, Trema
  ["réalité", 4],
  ["théâtre", 3],
  ["créer", 2],
  ["aéroport", 4],
  ["poète", 3],
  ["réunion", 3],
  ["géographie", 4],
  ["créées", 2],
  ["Noël", 2],
  ["naïf", 2],
  ["maïs", 2],
  // Elision, Bindestrich
  ["l'", 0],
  ["d'", 0],
  ["Faut-il", 2],
];

describe("countSyllablesFr", () => {
  it.each(cases)("%s → %i", (word, expected) => {
    expect(countSyllablesFr(word)).toBe(expected);
  });

  it("vorkomponiertes und zerlegtes é zählen gleich (NFC)", () => {
    expect(countSyllablesFr("réalité")).toBe(4);
  });
});
