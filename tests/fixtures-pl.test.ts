// Polnische Fixtures (tests/fixtures/pl/, Zählregeln in README.md).
import { describe, expect, it } from "vitest";
import { readFileSync } from "fs";
import { resolve } from "path";
import { analyzeText } from "../src/analysis";
import { pl } from "../src/analysis/languages/pl";
import { fixtureSuite } from "./fixture-suite";

fixtureSuite(
  pl,
  { readability: "readability-expected-pl.json", syllables: "syllables-expected-pl.json" },
  [
    // Schwelle „4 Silben“ unverified
    { id: "fogPl", key: "fogPL" },
    { id: "lix", key: "lix" },
  ]
);

describe("Fixtures pl: Wörter mit mindestens 4 Silben (FOG-PL)", () => {
  const dir = resolve(__dirname, "fixtures", "pl");
  const expected = JSON.parse(readFileSync(resolve(dir, "readability-expected-pl.json"), "utf8"));
  it.each(["simple", "difficult"])("%s", (name) => {
    const e = expected[name];
    const r = analyzeText(readFileSync(resolve(dir, e.file), "utf8"), {}, pl);
    expect(r.fourPlusSyllableWords).toBe(e.wordsWith4PlusSyllables);
  });
});
