// Niederländische Fixtures (tests/fixtures/nl/, Zählregeln in README.md).
import { nl } from "../src/analysis/languages/nl";
import { fixtureSuite } from "./fixture-suite";

fixtureSuite(
  nl,
  { readability: "readability-expected-nl.json", syllables: "syllables-expected-nl.json" },
  [
    { id: "fleschDouma", key: "fleschDouma", rawKey: "fleschDoumaRaw" },
    // nur Details-Ansicht, ohne Ampel
    { id: "brouwer", key: "brouwer", rawKey: "brouwerRaw" },
    { id: "lix", key: "lix" },
  ]
);
