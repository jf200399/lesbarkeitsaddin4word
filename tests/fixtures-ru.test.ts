// Russische Fixtures (tests/fixtures/ru/, Zählregeln in README.md).
import { ru } from "../src/analysis/languages/ru";
import { fixtureSuite } from "./fixture-suite";

fixtureSuite(
  ru,
  { readability: "readability-expected-ru.json", syllables: "syllables-expected-ru.json" },
  [
    { id: "fleschOborneva", key: "fleschOborneva", rawKey: "fleschObornevaRaw" },
    { id: "lix", key: "lix" },
  ]
);
