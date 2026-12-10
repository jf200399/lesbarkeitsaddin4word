// Französische Fixtures (tests/fixtures/fr/, Zählregeln in README.md).
import { fr } from "../src/analysis/languages/fr";
import { fixtureSuite } from "./fixture-suite";

fixtureSuite(
  fr,
  { readability: "readability-expected-fr.json", syllables: "syllables-expected-fr.json" },
  [
    // Koeffizienten unverified
    { id: "kandelMoles", key: "kandelMoles", rawKey: "kandelMolesRaw" },
    { id: "lix", key: "lix" },
  ]
);
