/*
 * Seiten auf GitHub Pages (src/site): Rücklinks, Sprachumschaltung, Links, keine externen
 * Ressourcen, alle Testtexte stimmen mit den Referenzwerten überein.
 */

import { existsSync, readdirSync } from "fs";
import { resolve, posix } from "path";
import { describe, expect, it } from "vitest";
import { AVAILABLE_LANGUAGES, getProfile } from "../src/analysis/languages";
import type { LanguageCode, UiLanguage } from "../src/analysis/languages/types";
import { docLinks, EXTERNAL_LINKS, IMPRESSUM_URL, UI } from "../src/site/content";
import { readFixtures } from "../src/site/fixtures";
import { esc } from "../src/site/html";
import { messagesFor } from "../src/i18n";
import { readObsidianBundle } from "../src/site/obsidian-release";
import { CHECKER_CSP, CHECKER_FILES } from "../src/site/checker";
import {
  checkerPath,
  obsidianPath,
  renderChecker,
  renderIndex,
  renderLanguage,
  renderObsidian,
  sitePath,
  UI_LANGUAGES,
} from "../src/site/pages";
import { inflateRawSync } from "zlib";

const FIXTURES = resolve(__dirname, "fixtures");

const obsidian = readObsidianBundle(resolve(__dirname, "../obsidian"));
const pages = new Map<string, string>();
for (const ui of UI_LANGUAGES) {
  pages.set(sitePath(ui), renderIndex(ui));
  pages.set(obsidianPath(ui), renderObsidian(ui, obsidian.release));
  pages.set(checkerPath(ui), renderChecker(ui));
  for (const code of AVAILABLE_LANGUAGES) {
    pages.set(sitePath(ui, code), renderLanguage(code, ui, readFixtures(code, FIXTURES)));
  }
}
/** Dateien, die der Build außerdem nach dist/ legt. */
const OTHER_FILES = [
  "manifest.xml",
  "assets/icon-32.png",
  "assets/icon-80.png",
  // Skript und Stylesheet der Seite zum Prüfen im Browser (webpack.config.js)
  CHECKER_FILES.script,
  CHECKER_FILES.style,
  // docs/screenshots/*.png, beim Build nach screenshots/ kopiert (webpack.config.js)
  ...readdirSync(resolve(__dirname, "../docs/screenshots")).map((f) => `screenshots/${f}`),
  // Obsidian-Plugin, einzeln und als ZIP (generate.ts)
  ...obsidian.files.map((f) => f.path),
];

/** Rücklink oben und unten, Umschaltung auf dieselbe Seite in der anderen Sprache. */
function checkBackAndSwitch(ui: UiLanguage, path: string, otherPath: string): void {
  const html = pages.get(path)!;
  const back = posix.relative(posix.dirname(path), sitePath(ui));
  expect(html.split(`href="${back}"`).length - 1).toBeGreaterThanOrEqual(2);
  expect(html).toContain(UI[ui].backToIndex);
  expect(html).toContain(`href="${posix.relative(posix.dirname(path), otherPath)}"`);
  expect(html).toContain(`<html lang="${ui}">`);
}

function links(html: string): string[] {
  return [...html.matchAll(/\b(?:href|src)="([^"]*)"/g)].map((m) => m[1]);
}

describe("Seiten für GitHub Pages", () => {
  it("es gibt je Oberflächensprache eine Startseite und eine Seite je Analysesprache", () => {
    expect(pages.size).toBe(6 + 2 * AVAILABLE_LANGUAGES.length);
    expect(sitePath("de")).toBe("index.html");
    expect(sitePath("en")).toBe("en/index.html");
  });

  it.each([...pages.keys()])("%s: alle Links führen zu vorhandenen Seiten oder Dateien", (path) => {
    for (const link of links(pages.get(path)!)) {
      if (link.startsWith("#") || EXTERNAL_LINKS.includes(link)) continue;
      expect(link, `externer Link ${link}`).not.toMatch(/^[a-z]+:|^\/\//i);
      const target = posix.normalize(posix.join(posix.dirname(path), link.split("#")[0]));
      expect(pages.has(target) || OTHER_FILES.includes(target), `${path} → ${link}`).toBe(true);
    }
  });

  const checkerPages = new Set(UI_LANGUAGES.map(checkerPath));

  it.each([...pages.keys()])("%s: keine Skripte, keine externen Ressourcen", (path) => {
    const html = pages.get(path)!;
    // Einzige Ausnahme: die Seite zum Prüfen im Browser mit ihrem eigenen Skript (unten geprüft)
    if (checkerPages.has(path)) {
      expect(html.match(/<script/gi)).toHaveLength(1);
    } else {
      expect(html).not.toMatch(/<script/i);
    }
    // Externe Adressen nur als Link (GitHub, Impressum), nie als geladene Ressource
    expect(html).not.toMatch(/\bsrc="(?:[a-z]+:)?\/\//i);
    expect(html).not.toMatch(/<link[^>]*href="(?:[a-z]+:)?\/\//i);
    expect(html).toContain(`href="${IMPRESSUM_URL}"`);
  });

  it.each(UI_LANGUAGES.flatMap((ui) => AVAILABLE_LANGUAGES.map((code) => [ui, code] as const)))(
    "%s/%s: Rücklink zur Startseite oben und unten, Umschaltung auf die andere Sprache",
    (ui, code) =>
      checkBackAndSwitch(ui, sitePath(ui, code), sitePath(ui === "de" ? "en" : "de", code))
  );

  it.each(UI_LANGUAGES)(
    "Obsidian-Seite %s: Rücklinks, Umschaltung, Downloads, von der Startseite verlinkt",
    (ui) => {
      checkBackAndSwitch(ui, obsidianPath(ui), obsidianPath(ui === "de" ? "en" : "de"));
      const index = pages.get(sitePath(ui))!;
      expect(index).toContain(
        `href="${posix.relative(posix.dirname(sitePath(ui)), obsidianPath(ui))}"`
      );
      const html = pages.get(obsidianPath(ui))!;
      expect(html).toContain(obsidian.release.version);
      for (const f of obsidian.files) {
        expect(html).toContain(`href="${posix.relative(posix.dirname(obsidianPath(ui)), f.path)}"`);
      }
    }
  );

  it.each(UI_LANGUAGES)(
    "Seite zum Prüfen %s: Rücklinks, Umschaltung, eigenes Skript, CSP ohne Verbindungen nach außen",
    (ui) => {
      const path = checkerPath(ui);
      checkBackAndSwitch(ui, path, checkerPath(ui === "de" ? "en" : "de"));
      const html = pages.get(path)!;
      const root = "../".repeat(path.split("/").length - 1);
      // CSP steht direkt nach charset, also vor allen geladenen Ressourcen
      expect(html).toMatch(
        /<meta charset="utf-8" \/>\s*<meta http-equiv="Content-Security-Policy" content="([^"]+)" \/>/
      );
      expect(html).toContain(`content="${CHECKER_CSP}"`);
      for (const directive of [
        "default-src 'none'",
        "connect-src 'none'",
        "form-action 'none'",
        "script-src 'self'",
      ]) {
        expect(CHECKER_CSP).toContain(directive);
      }
      expect(CHECKER_CSP).not.toMatch(/https?:|\*|unsafe-eval/);
      expect(CHECKER_CSP).not.toMatch(/script-src[^;]*unsafe-inline/);
      expect(html).toContain(`<script defer src="${root}${CHECKER_FILES.script}"></script>`);
      expect(html).toContain(`href="${root}${CHECKER_FILES.style}"`);
      // Bedienelemente, die src/web/checker.ts erwartet
      for (const id of [
        "app",
        "text-input",
        "scope-all",
        "scope-selection",
        "analysis-language",
        "exclude-headings",
        "reading-view",
        "highlight-min-words",
        "show-long",
        "edit-text",
        "comparison",
        "analyze",
        "clear",
        "status",
        "results",
        "export",
        "export-markdown",
        "export-text",
        "export-fallback",
        "export-output",
      ]) {
        expect(html, id).toContain(`id="${id}"`);
      }
      // Pflichthinweise: Experiment, lokal, nur die Sprache wird gespeichert
      const p = messagesFor(ui).web.page;
      for (const text of [p.experiment, p.local, p.disclaimer]) {
        expect(html).toContain(esc(text));
      }
      expect(p.experiment).toMatch(ui === "de" ? /^Ein Experiment/ : /^An experiment/);
      expect(p.local).toMatch(
        ui === "de" ? /nur die gewählte Sprache/ : /Only the chosen language/
      );
      // Von der Startseite verlinkt
      const index = pages.get(sitePath(ui))!;
      expect(index).toContain(`href="${posix.relative(posix.dirname(sitePath(ui)), path)}"`);
    }
  );

  it("Obsidian-ZIP enthält den Ordner lesbarkeit mit den drei Plugin-Dateien", () => {
    const zip = obsidian.files.find((f) => f.path.endsWith(".zip"))!.data;
    const found = new Map<string, Buffer>();
    for (let at = 0; zip.readUInt32LE(at) === 0x04034b50;) {
      const size = zip.readUInt32LE(at + 18);
      const nameLength = zip.readUInt16LE(at + 26);
      const name = zip.toString("utf8", at + 30, at + 30 + nameLength);
      const start = at + 30 + nameLength + zip.readUInt16LE(at + 28);
      found.set(name, inflateRawSync(zip.subarray(start, start + size)));
      at = start + size;
    }
    expect([...found.keys()]).toEqual([
      "lesbarkeit/main.js",
      "lesbarkeit/manifest.json",
      "lesbarkeit/styles.css",
    ]);
    for (const f of obsidian.files.filter((x) => !x.path.endsWith(".zip"))) {
      expect(found.get(f.path.replace("obsidian/", ""))!.equals(f.data)).toBe(true);
    }
  });

  it.each(UI_LANGUAGES)(
    "Startseite %s: verlinkt alle Analysesprachen und die andere Sprache",
    (ui) => {
      const html = pages.get(sitePath(ui))!;
      for (const code of AVAILABLE_LANGUAGES) {
        const href = posix.relative(posix.dirname(sitePath(ui)), sitePath(ui, code));
        expect(html).toContain(`href="${href}">${getProfile(code).name[ui]}</a>`);
      }
      const other: UiLanguage = ui === "de" ? "en" : "de";
      expect(html).toContain(
        `href="${posix.relative(posix.dirname(sitePath(ui)), sitePath(other))}"`
      );
    }
  );

  it.each([...pages.keys()])(
    "%s: alle Testtexte stimmen mit den Referenzwerten überein",
    (path) => {
      const html = pages.get(path)!;
      expect(html).not.toContain(`class="fail"`);
    }
  );

  it("Sprachseiten zeigen Wortlisten vollständig (Beispiel: alle deutschen Füllwörter)", () => {
    const html = pages.get(sitePath("de", "de" as LanguageCode))!;
    for (const word of getProfile("de").style.fillerWords) expect(html).toContain(word);
  });

  it.each(UI_LANGUAGES)("Startseite %s: zeigt alle Screenshots", (ui) => {
    const html = pages.get(sitePath(ui))!;
    const shots = OTHER_FILES.filter(
      (f) => f.startsWith("screenshots/") && !f.includes("obsidian")
    );
    expect(shots).toHaveLength(3);
    for (const f of shots) {
      expect(existsSync(resolve(__dirname, "../docs", f))).toBe(true);
      expect(html).toContain(`src="${posix.relative(posix.dirname(sitePath(ui)), f)}"`);
    }
  });

  it.each(UI_LANGUAGES)(
    "%s: erklärt Add-in und Plugin mit Links zur offiziellen Dokumentation",
    (ui) => {
      const d = docLinks(ui);
      const index = pages.get(sitePath(ui))!;
      for (const href of [d.officeOverview, d.officeSecurity, d.wordTutorial]) {
        expect(index).toContain(`href="${href}"`);
      }
      const plugin = pages.get(obsidianPath(ui))!;
      for (const href of [d.obsidianPluginSecurity, d.obsidianDevDocs, d.obsidianTutorial]) {
        expect(plugin).toContain(`href="${href}"`);
      }
    }
  );

  it("Text wird maskiert", () => {
    expect(esc(`<b class="x">A & B</b>`)).toBe("&lt;b class=&quot;x&quot;&gt;A &amp; B&lt;/b&gt;");
  });
});
