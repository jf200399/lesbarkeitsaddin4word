/*
 * Seiten auf GitHub Pages (src/site): Rücklinks, Sprachumschaltung, Links, keine externen
 * Ressourcen, alle Testtexte stimmen mit den Referenzwerten überein.
 */

import { existsSync, readdirSync } from "fs";
import { resolve, posix } from "path";
import { describe, expect, it } from "vitest";
import { AVAILABLE_LANGUAGES, getProfile } from "../src/analysis/languages";
import type { LanguageCode, UiLanguage } from "../src/analysis/languages/types";
import { IMPRESSUM_URL, REPO_URL, UI } from "../src/site/content";
import { readFixtures } from "../src/site/fixtures";
import { esc } from "../src/site/html";
import { renderIndex, renderLanguage, sitePath, UI_LANGUAGES } from "../src/site/pages";

const FIXTURES = resolve(__dirname, "fixtures");

const pages = new Map<string, string>();
for (const ui of UI_LANGUAGES) {
  pages.set(sitePath(ui), renderIndex(ui));
  for (const code of AVAILABLE_LANGUAGES) {
    pages.set(sitePath(ui, code), renderLanguage(code, ui, readFixtures(code, FIXTURES)));
  }
}
/** Dateien, die der Build außerdem nach dist/ legt. */
const OTHER_FILES = [
  "manifest.xml",
  "assets/icon-32.png",
  "assets/icon-80.png",
  // docs/screenshots/*.png, beim Build nach screenshots/ kopiert (webpack.config.js)
  ...readdirSync(resolve(__dirname, "../docs/screenshots")).map((f) => `screenshots/${f}`),
];

function links(html: string): string[] {
  return [...html.matchAll(/\b(?:href|src)="([^"]*)"/g)].map((m) => m[1]);
}

describe("Seiten für GitHub Pages", () => {
  it("es gibt je Oberflächensprache eine Startseite und eine Seite je Analysesprache", () => {
    expect(pages.size).toBe(2 + 2 * AVAILABLE_LANGUAGES.length);
    expect(sitePath("de")).toBe("index.html");
    expect(sitePath("en")).toBe("en/index.html");
  });

  it.each([...pages.keys()])("%s: alle Links führen zu vorhandenen Seiten oder Dateien", (path) => {
    for (const link of links(pages.get(path)!)) {
      if (link.startsWith("#") || link === REPO_URL || link === IMPRESSUM_URL) continue;
      expect(link, `externer Link ${link}`).not.toMatch(/^[a-z]+:|^\/\//i);
      const target = posix.normalize(posix.join(posix.dirname(path), link.split("#")[0]));
      expect(pages.has(target) || OTHER_FILES.includes(target), `${path} → ${link}`).toBe(true);
    }
  });

  it.each([...pages.keys()])("%s: keine Skripte, keine externen Ressourcen", (path) => {
    const html = pages.get(path)!;
    expect(html).not.toMatch(/<script/i);
    // Externe Adressen nur als Link (GitHub, Impressum), nie als geladene Ressource
    expect(html).not.toMatch(/\bsrc="(?:[a-z]+:)?\/\//i);
    expect(html).not.toMatch(/<link[^>]*href="(?:[a-z]+:)?\/\//i);
    expect(html).toContain(`href="${IMPRESSUM_URL}"`);
  });

  it.each(UI_LANGUAGES.flatMap((ui) => AVAILABLE_LANGUAGES.map((code) => [ui, code] as const)))(
    "%s/%s: Rücklink zur Startseite oben und unten, Umschaltung auf die andere Sprache",
    (ui, code) => {
      const path = sitePath(ui, code);
      const html = pages.get(path)!;
      const back = posix.relative(posix.dirname(path), sitePath(ui));
      expect(html.split(`href="${back}"`).length - 1).toBeGreaterThanOrEqual(2);
      expect(html).toContain(UI[ui].backToIndex);
      const other: UiLanguage = ui === "de" ? "en" : "de";
      expect(html).toContain(
        `href="${posix.relative(posix.dirname(path), sitePath(other, code))}"`
      );
      expect(html).toContain(`<html lang="${ui}">`);
    }
  );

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
    const shots = OTHER_FILES.filter((f) => f.startsWith("screenshots/"));
    expect(shots).toHaveLength(3);
    for (const f of shots) {
      expect(existsSync(resolve(__dirname, "../docs", f))).toBe(true);
      expect(html).toContain(`src="${posix.relative(posix.dirname(sitePath(ui)), f)}"`);
    }
  });

  it("Text wird maskiert", () => {
    expect(esc(`<b class="x">A & B</b>`)).toBe("&lt;b class=&quot;x&quot;&gt;A &amp; B&lt;/b&gt;");
  });
});
