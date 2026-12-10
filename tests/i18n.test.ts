// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { analyzeText } from "../src/analysis";
import { compareWithBaseline, createBaseline } from "../src/analysis/compare";
import {
  FORCED_UI_LANGUAGE,
  detectUiLanguage,
  forcedLanguageFromQuery,
  messagesFor,
  setUiLanguage,
  uiLanguageFromTag,
} from "../src/i18n";
import { exportMarkdown } from "../src/taskpane/export";
import { formatDateTime, formatNumber, formatPercent, formulaLines } from "../src/taskpane/format";
import { applyStaticTexts, renderComparison, renderResults } from "../src/taskpane/render";
import { fixtures } from "./fixtures/texts";

const noop = { onSentenceClick: () => {}, onWordClick: () => {} };
const html = readFileSync(resolve(__dirname, "../src/taskpane/taskpane.html"), "utf8");

afterEach(() => setUiLanguage("de"));

describe("Erkennung der Oberflächensprache", () => {
  it.each([
    ["de-DE", "de"],
    ["de-AT", "de"],
    ["DE-ch", "de"],
    ["de", "de"],
    ["en-US", "en"],
    ["en-GB", "en"],
    ["fr-FR", "en"],
    ["pl-PL", "en"],
  ])("%s → %s", (tag, expected) => {
    expect(uiLanguageFromTag(tag)).toBe(expected);
  });

  it("liefert null ohne Sprach-Tag", () => {
    expect(uiLanguageFromTag("")).toBeNull();
    expect(uiLanguageFromTag(undefined)).toBeNull();
  });

  it("Reihenfolge: erzwungen, Office-Anzeigesprache, Browser, sonst Englisch", () => {
    expect(
      detectUiLanguage({ forced: "en", officeDisplayLanguage: "de-DE", navigatorLanguage: "de" })
    ).toBe("en");
    expect(detectUiLanguage({ officeDisplayLanguage: "de-DE", navigatorLanguage: "en-US" })).toBe(
      "de"
    );
    expect(detectUiLanguage({ officeDisplayLanguage: "fr-FR", navigatorLanguage: "de-DE" })).toBe(
      "en"
    );
    expect(detectUiLanguage({ officeDisplayLanguage: null, navigatorLanguage: "de-CH" })).toBe(
      "de"
    );
    expect(detectUiLanguage({})).toBe("en");
  });

  it("liest ?uiLang= aus dem Query-String", () => {
    expect(forcedLanguageFromQuery("?uiLang=en")).toBe("en");
    expect(forcedLanguageFromQuery("?foo=1&uiLang=de")).toBe("de");
    expect(forcedLanguageFromQuery("?uiLang=fr")).toBeNull();
    expect(forcedLanguageFromQuery("")).toBeNull();
  });

  it("erzwingt für die Auslieferung keine Sprache", () => {
    expect(FORCED_UI_LANGUAGE).toBeNull();
  });
});

describe("Sprachdateien", () => {
  /** Alle Blätter als Pfad → Typ; Funktionen werden mit Beispielwerten aufgerufen. */
  function leaves(value: unknown, path = ""): [string, string][] {
    if (typeof value === "string") return [[path, value]];
    if (typeof value === "function") {
      const args = Array.from({ length: value.length }, (_, i) => (i === 0 ? 3 : 2));
      return [[path, String((value as (...a: unknown[]) => unknown)(...args))]];
    }
    return Object.entries(value as Record<string, unknown>).flatMap(([k, v]) =>
      leaves(v, path ? `${path}.${k}` : k)
    );
  }

  it("haben dieselben Schlüssel und keine leeren Texte", () => {
    const de = leaves(messagesFor("de"));
    const en = leaves(messagesFor("en"));
    expect(en.map(([p]) => p)).toEqual(de.map(([p]) => p));
    for (const [path, text] of [...de, ...en]) {
      expect(text.trim(), path).not.toBe("");
    }
  });
});

describe("Feste Texte im HTML", () => {
  function loadHtml(): void {
    document.documentElement.innerHTML = new DOMParser().parseFromString(
      html,
      "text/html"
    ).documentElement.innerHTML;
  }

  it("haben alle einen Schlüssel, und jeder Schlüssel wird verwendet", () => {
    loadHtml();
    const used = [...document.querySelectorAll<HTMLElement>("[data-i18n]")].map(
      (e) => e.dataset.i18n
    );
    expect(applyStaticTexts(document)).toEqual([]);
    expect(new Set(used)).toEqual(new Set(Object.keys(messagesFor("de").html)));
  });

  it("enthalten keinen Text außerhalb von data-i18n-Elementen", () => {
    loadHtml();
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const loose: string[] = [];
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const text = node.textContent!.trim();
      if (text && !node.parentElement!.closest("[data-i18n]")) loose.push(text);
    }
    expect(loose).toEqual([]);
  });

  it("werden auf Englisch gesetzt, samt lang und Titel", () => {
    loadHtml();
    setUiLanguage("en");
    applyStaticTexts(document);
    expect(document.documentElement.lang).toBe("en");
    expect(document.title).toBe("Readability");
    expect(document.querySelector("#analyze")!.textContent).toBe("Analyze");
    // Eingabefeld zwischen den Beschriftungen bleibt erhalten
    expect(document.querySelector(".threshold #highlight-min-words")).not.toBeNull();
    expect(document.querySelector(".threshold")!.textContent).toContain("Sentences with at least");
  });
});

describe("Zahlen und Datum in der Oberflächensprache", () => {
  it("de: Komma, Leerzeichen vor %", () => {
    expect(formatNumber(1234.5, 1)).toBe("1.234,5");
    expect(formatPercent(44.44)).toBe("44,4 %");
    expect(formatDateTime(new Date(2026, 11, 10, 15, 30).toISOString())).toBe("10.12.2026, 15:30");
  });

  it("en: Punkt, % ohne Leerzeichen", () => {
    setUiLanguage("en");
    expect(formatNumber(56.94, 1)).toBe("56.9");
    expect(formatNumber(1234.5, 1)).toBe("1,234.5");
    expect(formatNumber(-0.5, 1)).toBe("−0.5");
    expect(formatPercent(44.44)).toBe("44.4%");
    expect(formatDateTime(new Date(2026, 11, 10, 15, 30).toISOString())).toBe(
      "12/10/2026, 03:30 PM"
    );
  });

  it("en: Koeffizienten in den Formeln mit Dezimalpunkt", () => {
    setUiLanguage("en");
    const [flesch, wstf1] = formulaLines(analyzeText(fixtures[1].text));
    expect(flesch.formula).toBe("180 − ASL − 58.5 × ASW");
    expect(wstf1.formula).toContain("0.1935 × MS");
  });
});

describe("Anzeige in beiden Sprachen", () => {
  const result = analyzeText(fixtures[1].text);

  function headingsAndLabels(container: HTMLElement): string[] {
    return [
      ...container.querySelectorAll("h2, h3, th, .card-name, .card-label, .card-traffic"),
    ].map((e) => e.textContent!);
  }

  it("de", () => {
    const container = document.createElement("div");
    renderResults(container, result, noop);
    const texts = headingsAndLabels(container);
    expect(texts).toContain("Rohwerte");
    expect(texts).toContain("schwer");
    expect(texts).toContain("≈ Schulstufe 13");
    expect(texts).toContain("Ampel: schwer");
    expect(container.querySelector(".card-value")!.textContent).toBe("34,5");
  });

  it("en", () => {
    setUiLanguage("en");
    const container = document.createElement("div");
    renderResults(container, result, noop);
    const texts = headingsAndLabels(container);
    expect(texts).toContain("Raw values");
    expect(texts).toContain("Longest sentences");
    expect(texts).toContain("difficult");
    expect(texts).toContain("≈ school grade 13");
    expect(texts).toContain("Rating: hard");
    expect(texts).toContain("Sentences");
    expect(container.querySelector(".card-value")!.textContent).toBe("34.5");
    expect(container.querySelector(".notice")!.textContent).toContain("only 18 words");
    // Keine deutschen Oberflächentexte in Überschriften und Beschriftungen
    for (const text of texts) {
      expect(text).not.toMatch(/Wörter|Sätze|Silben|Rohwerte|Ampel|Schulstufe|schwer/);
    }
  });

  it("en: Vergleich", () => {
    setUiLanguage("en");
    const baseline = createBaseline(result, "selection", fixtures[1].text);
    const container = document.createElement("div");
    renderComparison(
      container,
      baseline,
      compareWithBaseline(baseline, analyzeText(fixtures[0].text), "document"),
      true,
      { onSetBaseline: () => {}, onClearBaseline: () => {} }
    );
    expect(container.querySelector("h2")!.textContent).toBe("Before/after");
    expect(container.textContent).toContain("Baseline from");
    expect(container.textContent).toContain("Note: The baseline refers to the selection");
    expect(container.textContent).toContain("Words");
    expect(container.textContent).toMatch(/easier|harder|unchanged/);
  });

  it("en: Export", () => {
    setUiLanguage("en");
    const md = exportMarkdown({
      result,
      scope: "document",
      fellBackToDocument: false,
      excluded: { headings: 1, listItems: 0 },
      analyzedAt: new Date(2026, 11, 10, 15, 30),
      comparison: null,
    });
    expect(md.startsWith("# Readability analysis\n")).toBe(true);
    expect(md).toContain("| Index | Value | Level | Rating |");
    expect(md).toMatch(/\| Flesch \(Amstad\) \| 34\.5 \| difficult \| hard \|/);
    expect(md).toContain("1 paragraph excluded (1 heading/title)");
  });
});
