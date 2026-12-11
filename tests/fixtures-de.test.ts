// Deutsche Fixtures (tests/fixtures/de/, Zählregeln in README.md).
import { describe, expect, it } from "vitest";
import { countWordSyllables } from "../src/analysis";
import { splitSentences, tokenizeWords } from "../src/analysis/tokenize";
import { de } from "../src/analysis/languages/de";
import { fixtureSuite } from "./fixture-suite";

fixtureSuite(
  de,
  { readability: "readability-expected-de.json", syllables: "syllables-expected-de.json" },
  [
    { id: "fleschAmstad", key: "fleschAmstad", rawKey: "fleschAmstadRaw" },
    { id: "wstf1", key: "wstf1" },
    { id: "wstf2", key: "wstf2" },
    { id: "wstf3", key: "wstf3" },
    { id: "wstf4", key: "wstf4" },
    { id: "lix", key: "lix" },
  ]
);

describe("Deutsch: Abkürzungen als ein Wort", () => {
  it("mit und ohne Leerzeichen, feste Silben", () => {
    expect(tokenizeWords("Obst, z.B. Äpfel, d.h. Kerne.", {}, de.text)).toEqual([
      "Obst",
      "z.B.",
      "Äpfel",
      "d.h.",
      "Kerne",
    ]);
    expect(countWordSyllables("z.B.", de)).toBe(3);
    expect(countWordSyllables("d. h.", de)).toBe(2);
    expect(countWordSyllables("usw.", de)).toBe(4);
  });

  it("Ordnungszahl vor Großbuchstabe ist kein Satzende, Jahreszahl schon", () => {
    expect(splitSentences("Am 3. Oktober kam er.", de.text)).toHaveLength(1);
    expect(splitSentences("Er wurde im 19. Jahrhundert geboren.", de.text)).toHaveLength(1);
    expect(splitSentences("Das war im Jahr 2024. Danach kam er.", de.text)).toHaveLength(2);
  });

  it("“ (U+201C) schließt ein Zitat", () => {
    expect(splitSentences("Sie sagte: „Ich bin so hungrig.“ Es reichte.", de.text)).toHaveLength(2);
  });
});
