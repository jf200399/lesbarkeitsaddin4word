// Ukrainische Fixtures (tests/fixtures/uk/, Zählregeln in README.md).
import { uk } from "../src/analysis/languages/uk";
import { fixtureSuite } from "./fixture-suite";

fixtureSuite(
  uk,
  { readability: "readability-expected-uk.json", syllables: "syllables-expected-uk.json" },
  [{ id: "lix", key: "lix" }]
);
