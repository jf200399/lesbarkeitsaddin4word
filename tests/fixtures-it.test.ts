// Italienische Fixtures (tests/fixtures/it/, Zählregeln in README.md).
import { it as italian } from "../src/analysis/languages/it";
import { fixtureSuite } from "./fixture-suite";

fixtureSuite(
  italian,
  { readability: "readability-expected-it.json", syllables: "syllables-expected-it.json" },
  [
    { id: "fleschVacca", key: "fleschVacca", rawKey: "fleschVaccaRaw" },
    // Buchstaben ohne Apostrophe
    { id: "gulpease", key: "gulpease", rawKey: "gulpeaseRaw" },
    { id: "lix", key: "lix" },
  ]
);
