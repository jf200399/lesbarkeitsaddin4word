// Schwedische Fixtures (tests/fixtures/sv/, Zählregeln in README.md).
import { readFileSync } from "fs";
import { resolve } from "path";
import { describe, expect, it } from "vitest";
import { analyzeText } from "../src/analysis";
import { ovix } from "../src/analysis/formulas";
import { sv } from "../src/analysis/languages/sv";
import { fixtureSuite } from "./fixture-suite";

fixtureSuite(
  sv,
  { readability: "readability-expected-sv.json", syllables: "syllables-expected-sv.json" },
  [{ id: "lix", key: "lix" }]
);

describe("Fixtures sv: LIX-Ampel und OVIX", () => {
  const dir = resolve(__dirname, "fixtures", "sv");
  const expected = JSON.parse(readFileSync(resolve(dir, "readability-expected-sv.json"), "utf8"));
  const analyze = (name: string) =>
    analyzeText(readFileSync(resolve(dir, expected[name].file), "utf8"), {}, sv);

  it("LIX genau 40 gehört zur Stufe 40–50 (gelb, mittel)", () => {
    const lix = analyze("difficult").indices!.lix;
    expect(lix.traffic).toBe("yellow");
    expect(sv.formulas[0].level(lix.value).de).toBe("mittel (Zeitungstexte)");
  });

  it.each(["simple", "difficult"])("%s: verschiedene Wörter und OVIX-Rechnung", (name) => {
    const e = expected[name];
    const r = analyze(name);
    expect(r.wordTypes).toBe(e.types);
    expect(Math.abs(ovix(r.words, r.wordTypes) - e.ovix)).toBeLessThanOrEqual(0.05);
    // unter 100 Wörtern zeigt das Profil keinen Wert
    expect(r.indices!.ovix.value).toBeNaN();
  });
});
