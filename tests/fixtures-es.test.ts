// Spanische Fixtures (tests/fixtures/es/, Zählregeln in README.md).
import { describe, expect, it } from "vitest";
import { getFormula } from "../src/analysis/languages";
import { es } from "../src/analysis/languages/es";
import { fixtureSuite } from "./fixture-suite";

fixtureSuite(
  es,
  { readability: "readability-expected-es.json", syllables: "syllables-expected-es.json" },
  [
    { id: "fleschSzigriszt", key: "fleschSzigriszt", rawKey: "fleschSzigrisztRaw" },
    { id: "crawford", key: "crawford" },
    { id: "lix", key: "lix" },
  ]
);

describe("Crawford", () => {
  it("hat keine Ampel (kalibriert an Grundschultexten)", () => {
    expect(getFormula(es, "crawford").traffic).toBeNull();
  });
});
