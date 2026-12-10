import { describe, expect, it } from "vitest";
import { countSyllablesPl } from "../src/analysis/syllables-pl";

// Testtabelle Polnisch – Erwartungswerte nur nach Rücksprache ändern.
const cases: [string, number][] = [
  // jeder Vokal ein Silbenkern
  ["dom", 1],
  ["woda", 2],
  ["jezioro", 3],
  ["urzędowych", 4],
  ["sformułowania", 5],
  ["obywatelami", 6],
  ["mąż", 1],
  ["księżyc", 2],
  // i vor Vokal: keine eigene Silbe
  ["nie", 1],
  ["mieszka", 2],
  ["śniadanie", 3],
  ["codziennie", 3],
  ["zrozumiałość", 4],
  ["historia", 3],
  // i vor Konsonant und am Wortende: eigene Silbe
  ["idzie", 2],
  ["stanowi", 3],
  ["i", 1],
  ["wyniki", 3],
  // Hiatus aus zwei Vokalen
  ["nauka", 3],
  ["muzeum", 3],
  // au/eu am Wortanfang = eine Silbe, im Inneren getrennt (Vorsilbe)
  ["auto", 2],
  ["autor", 2],
  ["Europa", 3],
  ["euro", 2],
  ["zaufanie", 4],
  ["nauczyciel", 4],
  // Lehnwörter mit au/eu im Inneren (Stammliste, alle Formen)
  ["pauza", 2],
  ["pauzy", 2],
  ["restauracja", 4],
  ["restauracji", 4],
  ["neutralny", 3],
  ["neutralność", 3],
  ["terapeuta", 4],
  ["terapeutka", 4],
  ["farmaceuta", 4],
  ["reumatyzm", 3],
  // ohne Vokal: 0 Silben
  ["w", 0],
  ["z", 0],
  // Bindestrich-Teile einzeln
  ["polsko-niemiecki", 5],
];

describe("countSyllablesPl", () => {
  it.each(cases)("%s → %i", (word, expected) => {
    expect(countSyllablesPl(word)).toBe(expected);
  });

  it("vorkomponiertes und zerlegtes ą zählen gleich (NFC)", () => {
    expect(countSyllablesPl("mąż")).toBe(1);
  });
});
