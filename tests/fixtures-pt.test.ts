// Portugiesische Fixtures (tests/fixtures/pt/, Zählregeln in README.md).
import { pt } from "../src/analysis/languages/pt";
import { fixtureSuite } from "./fixture-suite";

fixtureSuite(
  pt,
  { readability: "readability-expected-pt.json", syllables: "syllables-expected-pt.json" },
  [
    // Koeffizienten unverified
    { id: "fleschMartins", key: "fleschMartins", rawKey: "fleschMartinsRaw" },
    { id: "lix", key: "lix" },
  ]
);
