// Tschechische Fixtures (tests/fixtures/cs/, Zählregeln in README.md).
import { cs } from "../src/analysis/languages/cs";
import { fixtureSuite } from "./fixture-suite";

fixtureSuite(
  cs,
  { readability: "readability-expected-cs.json", syllables: "syllables-expected-cs.json" },
  [
    { id: "fleschBendova", key: "fleschBendova", rawKey: "fleschBendovaRaw" },
    { id: "lix", key: "lix" },
  ]
);
