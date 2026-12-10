import { describe, expect, it } from "vitest";
import { countSyllablesPt } from "../src/analysis/syllables-pt";

// Testtabelle Portugiesisch – Erwartungswerte nur nach Rücksprache ändern.
const cases: [string, number][] = [
  // Diphthonge und Nasalvokale = eine Silbe
  ["depois", 2],
  ["mostrou", 2],
  ["não", 1],
  ["cidadãos", 3],
  ["informações", 4],
  ["mães", 1],
  ["põe", 1],
  ["nacional", 3],
  ["oficiais", 3],
  ["pais", 1],
  // Hiatus aus zwei starken Vokalen
  ["compreensão", 4],
  ["poesia", 4],
  ["teatro", 3],
  ["boa", 2],
  ["vídeo", 3],
  // betontes í/ú, i vor nh
  ["saída", 3],
  ["saúde", 3],
  ["país", 2],
  ["rainha", 3],
  ["moinho", 3],
  ["minha", 2],
  // i/u vor Vokal am Wortende
  ["rio", 2],
  ["dias", 2],
  ["desafio", 4],
  ["continua", 4],
  ["continuam", 4],
  ["terminologia", 6],
  ["série", 3],
  // u nach g/q
  ["água", 2],
  ["língua", 2],
  ["quando", 2],
  ["quatro", 2],
  ["que", 1],
  ["pesquisa", 3],
  ["guerra", 2],
  // Ausnahmen, Bindestrich
  ["ao", 1],
  ["aos", 1],
  ["recomenda-se", 5],
];

describe("countSyllablesPt", () => {
  it.each(cases)("%s → %i", (word, expected) => {
    expect(countSyllablesPt(word)).toBe(expected);
  });

  it("vorkomponiertes und zerlegtes ã zählen gleich (NFC)", () => {
    expect(countSyllablesPt("não")).toBe(1);
  });
});
