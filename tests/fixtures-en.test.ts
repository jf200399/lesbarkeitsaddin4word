// Englische Fixtures (tests/fixtures/en/, Zählregeln in README-en.md).
import { en } from "../src/analysis/languages/en";
import { fixtureSuite } from "./fixture-suite";

fixtureSuite(
  en,
  { readability: "readability-expected-en.json", syllables: "syllables-expected-en.json" },
  [
    { id: "fleschReadingEase", key: "fleschReadingEase", rawKey: "fleschReadingEaseRaw" },
    { id: "fleschKincaid", key: "fleschKincaidGrade" },
    { id: "lix", key: "lix" },
    // nur Buchstaben, keine Ziffern
    { id: "colemanLiau", key: "colemanLiau" },
    { id: "ari", key: "ari" },
  ]
);
