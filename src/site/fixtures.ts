/*
 * Liest die Testtexte einer Sprache mit Referenzwerten (tests/fixtures/<code>/) für die Sprachseiten.
 */

import { readFileSync, readdirSync } from "fs";
import { join, resolve } from "path";
import type { LanguageCode } from "../analysis/languages/types";
import type { FixtureSet } from "./pages";

/** Fixtures einer Sprache; `base` ist der Fixture-Ordner (Standard: relativ zum aktuellen Verzeichnis). */
export function readFixtures(code: LanguageCode, base = "tests/fixtures"): FixtureSet {
  const dir = resolve(base, code);
  const files = readdirSync(dir);
  const json = (prefix: string) => {
    const name = files.find((f) => f.startsWith(prefix) && f.endsWith(".json"));
    if (!name) throw new Error(`${prefix}*.json fehlt in ${dir}`);
    return JSON.parse(readFileSync(join(dir, name), "utf8"));
  };
  const { _info: info, ...texts } = json("readability-expected") as Record<
    string,
    Record<string, unknown>
  >;
  const tolerance = (info as { toleranz?: { indizes?: number } })?.toleranz?.indizes ?? 0.05;
  return {
    tolerance,
    syllables: json("syllables-expected"),
    texts: Object.entries(texts).map(([name, expected]) => ({
      name,
      expected,
      text: readFileSync(join(dir, expected.file as string), "utf8"),
    })),
  };
}
