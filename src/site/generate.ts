/* eslint-disable no-undef -- Node-Skript (process, console) */
/*
 * Erzeugt die Seiten für GitHub Pages (Startseite de/en und je Analysesprache eine Seite).
 * Aufruf beim Build (package.json, „build:site“): node .site-build/generate.js <Ausgabeordner>
 * Liest die Fixtures aus tests/fixtures/<code>/ relativ zum aktuellen Verzeichnis.
 */

import { mkdirSync, writeFileSync } from "fs";
import { dirname, join, resolve } from "path";
import { AVAILABLE_LANGUAGES } from "../analysis/languages";
import { readFixtures } from "./fixtures";
import { renderIndex, renderLanguage, sitePath, UI_LANGUAGES } from "./pages";

function write(outDir: string, path: string, html: string): void {
  const file = join(outDir, path);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, html, "utf8");
}

function main(): void {
  const outDir = resolve(process.argv[2] ?? "dist");
  for (const ui of UI_LANGUAGES) {
    write(outDir, sitePath(ui), renderIndex(ui));
    for (const code of AVAILABLE_LANGUAGES) {
      write(outDir, sitePath(ui, code), renderLanguage(code, ui, readFixtures(code)));
    }
  }
  console.log(`Seiten für GitHub Pages erzeugt in ${outDir}`);
}

main();
