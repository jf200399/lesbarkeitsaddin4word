/* eslint-disable no-undef -- Node-Skript (process, console) */
/*
 * Erzeugt die Seiten für GitHub Pages (Startseite de/en und je Analysesprache eine Seite).
 * Aufruf beim Build (package.json, „build:site“): node .site-build/generate.js <Ausgabeordner>
 * Liest die Fixtures aus tests/fixtures/<code>/ und das Obsidian-Plugin aus obsidian/, beides
 * relativ zum aktuellen Verzeichnis.
 */

import { mkdirSync, writeFileSync } from "fs";
import { dirname, join, resolve } from "path";
import { AVAILABLE_LANGUAGES } from "../analysis/languages";
import { readFixtures } from "./fixtures";
import { readObsidianBundle } from "./obsidian-release";
import {
  checkerPath,
  obsidianPath,
  renderChecker,
  renderIndex,
  renderLanguage,
  renderObsidian,
  sitePath,
  UI_LANGUAGES,
} from "./pages";

/**
 * Escape-Sequenzen wie „\xFC“ oder „\u00FC“ im Seitentext deuten darauf hin, dass Text aus
 * einem vom Build umgeschriebenen Regex-Literal (`.source`) stammt. Dann bricht der Build ab.
 */
const ESCAPE_SEQUENCE = /\\(?:x[0-9A-Fa-f]{2}|u[0-9A-Fa-f]{4}|u\{[0-9A-Fa-f]+\})/;

function write(outDir: string, path: string, html: string | Buffer): void {
  if (typeof html === "string") {
    const match = ESCAPE_SEQUENCE.exec(html);
    if (match) {
      const context = html.slice(Math.max(0, match.index - 40), match.index + 20);
      throw new Error(`Escape-Sequenz „${match[0]}“ in ${path}: …${context}…`);
    }
  }
  const file = join(outDir, path);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, html);
}

function main(): void {
  const outDir = resolve(process.argv[2] ?? "dist");
  // Obsidian-Plugin: Dateien einzeln und als ZIP unter obsidian/
  const obsidian = readObsidianBundle();
  for (const f of obsidian.files) write(outDir, f.path, f.data);
  for (const ui of UI_LANGUAGES) {
    write(outDir, sitePath(ui), renderIndex(ui));
    write(outDir, obsidianPath(ui), renderObsidian(ui, obsidian.release));
    write(outDir, checkerPath(ui), renderChecker(ui));
    for (const code of AVAILABLE_LANGUAGES) {
      write(outDir, sitePath(ui, code), renderLanguage(code, ui, readFixtures(code)));
    }
  }
  console.log(`Seiten für GitHub Pages erzeugt in ${outDir}`);
}

main();
