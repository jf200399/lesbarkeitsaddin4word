import { describe, expect, it } from "vitest";
import { countSyllablesIt } from "../src/analysis/syllables-it";

// Testtabelle Italienisch (Silbentrennung nach Wörterbuch) – Erwartungswerte nur nach Rücksprache ändern.
const cases: [string, number][] = [
  // einfache Wörter
  ["casa", 2],
  ["sole", 2],
  ["finestra", 3],
  ["cioccolato", 4],
  ["università", 5],
  // Diphthonge
  ["piede", 2],
  ["uomo", 2],
  ["fiore", 2],
  ["guerra", 2],
  ["lui", 1],
  ["poi", 1],
  ["auto", 2],
  ["necessario", 4],
  // Triphthong
  ["miei", 1],
  ["tuoi", 1],
  // Hiatus aus zwei starken Vokalen
  ["poeta", 3],
  ["teatro", 3],
  ["erroneamente", 6],
  // stummes i nach c/g vor Vokal
  ["giorno", 2],
  ["cielo", 2],
  ["spiaggia", 2],
  ["mangiare", 3],
  // Hiatus am betonten Vokal (Ausnahmeliste)
  ["mio", 2],
  ["paura", 3],
  ["via", 2],
  ["terminologia", 6],
  ["ciao", 1],
  // Akzent am Wortende
  ["città", 2],
  ["perché", 2],
  ["più", 1],
  ["è", 1],
  // Elision: Silben wie Vokalgruppen, auch 0
  ["l'", 0],
  ["un'", 1],
  ["dell'", 1],
  ["quest’", 1],
];

describe("countSyllablesIt", () => {
  it.each(cases)("%s hat %i Silben", (word, expected) => {
    expect(countSyllablesIt(word)).toBe(expected);
  });

  it("ignoriert Groß-/Kleinschreibung", () => {
    expect(countSyllablesIt("Città")).toBe(2);
    expect(countSyllablesIt("L'")).toBe(0);
  });

  it("zählt Bindestrich-Wörter teilweise", () => {
    expect(countSyllablesIt("italo-americano")).toBe(8);
  });

  it("Unicode-NFC: zerlegtes „à“ wie vorkomponiertes", () => {
    expect(countSyllablesIt("città")).toBe(2);
  });
});
