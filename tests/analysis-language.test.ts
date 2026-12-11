// @vitest-environment jsdom
/*
 * Analysesprache (ROADMAP-Sprachen.md, Phase 0d): Vorbelegung, Ausgangswert mit Sprache,
 * kein Vergleich über Sprachgrenzen, Hervorhebung mit den Textregeln der Sprache.
 */
import { afterEach, describe, expect, it } from "vitest";
import { analyzeText } from "../src/analysis";
import {
  type Baseline,
  compareWithBaseline,
  createBaseline,
  parseBaseline,
} from "../src/analysis/compare";
import { AVAILABLE_LANGUAGES, initialLanguage } from "../src/analysis/languages";
import { de } from "../src/analysis/languages/de";
import { setUiLanguage } from "../src/i18n";
import { exportMarkdown } from "../src/taskpane/export";
import { languageLabel, sortedLanguageCodes } from "../src/taskpane/format";
import { planHighlights } from "../src/taskpane/highlight";
import { renderComparison } from "../src/taskpane/render";
import { fixtures } from "./fixtures/texts";

afterEach(() => setUiLanguage("de"));

const result = analyzeText(fixtures[1].text);
const handlers = { onSetBaseline: () => {}, onClearBaseline: () => {} };

/** Ausgangswert, der angeblich in einer anderen Analysesprache entstand. */
function foreignBaseline(language: string): Baseline {
  return { ...createBaseline(result, "document", fixtures[1].text), language };
}

describe("Vorbelegung der Analysesprache", () => {
  it("nimmt die für das Dokument gespeicherte Sprache", () => {
    expect(initialLanguage("de", "en")).toBe("de");
  });

  it("sonst die Oberflächensprache, wenn sie als Analysesprache verfügbar ist", () => {
    expect(initialLanguage(null, "de")).toBe("de");
  });

  it("englische Oberfläche → Englisch, wenn nichts gespeichert ist", () => {
    expect(initialLanguage(undefined, "en")).toBe("en");
    expect(initialLanguage("xx", "en")).toBe("en");
    expect(initialLanguage(42, "en")).toBe("en");
  });

  it("sonst Deutsch", () => {
    expect(initialLanguage(undefined, "fi")).toBe("de");
  });
});

describe("Ausgangswert mit Analysesprache", () => {
  it("merkt sich die Sprache der Analyse", () => {
    expect(createBaseline(result, "document", fixtures[1].text).language).toBe("de");
  });

  it("ältere Ausgangswerte ohne Sprache gelten als Deutsch", () => {
    const { language: _, ...old } = createBaseline(result, "document", fixtures[1].text);
    expect(parseBaseline(JSON.parse(JSON.stringify(old)))?.language).toBe("de");
  });

  it("behält einen unbekannten Sprachcode (neuere Version) und lehnt Unsinn ab", () => {
    expect(parseBaseline(foreignBaseline("xx"))?.language).toBe("xx");
    expect(parseBaseline({ ...foreignBaseline("de"), language: 3 })).toBeNull();
    expect(parseBaseline({ ...foreignBaseline("de"), language: "" })).toBeNull();
  });

  it("vergleicht nicht über Sprachgrenzen", () => {
    const same = compareWithBaseline(foreignBaseline("de"), result, "document");
    expect(same.languageChanged).toBe(false);
    expect(same.rows.length).toBeGreaterThan(0);

    const other = compareWithBaseline(foreignBaseline("en"), result, "document");
    expect(other.languageChanged).toBe(true);
    expect(other.rows).toEqual([]);
  });
});

describe("Anzeige", () => {
  it("nennt die Sprache beim Ausgangswert", () => {
    const baseline = foreignBaseline("de");
    const container = document.createElement("div");
    renderComparison(
      container,
      baseline,
      compareWithBaseline(baseline, result, "document"),
      true,
      handlers
    );
    expect(container.querySelector(".baseline-info")!.textContent).toContain("· Deutsch ·");
    expect(container.querySelector("table")).not.toBeNull();
  });

  it("zeigt bei anderer Sprache einen Hinweis statt der Tabelle", () => {
    const baseline = foreignBaseline("xx");
    const container = document.createElement("div");
    renderComparison(
      container,
      baseline,
      compareWithBaseline(baseline, result, "document"),
      true,
      handlers
    );
    expect(container.querySelector("table")).toBeNull();
    const notice = container.querySelector(".notice")!.textContent!;
    expect(notice).toContain("„xx“");
    expect(notice).toContain("„Deutsch“");
    expect(notice).toContain("nicht vergleichen");
  });

  it("Sprachnamen in der Oberflächensprache", () => {
    expect(languageLabel("de")).toBe("Deutsch");
    setUiLanguage("en");
    expect(languageLabel("de")).toBe("German");
    expect(languageLabel("xx")).toBe("xx");
  });
});

describe("Export", () => {
  const base = {
    result,
    scope: "document" as const,
    fellBackToDocument: false,
    excluded: null,
    analyzedAt: new Date(2026, 11, 10, 15, 30),
  };

  it("nennt die Sprache des Textes", () => {
    const md = exportMarkdown({ ...base, comparison: null });
    expect(md).toContain("gesamtes Dokument, Sprache des Textes: Deutsch.");
  });

  it("bei anderer Sprache: Hinweis statt Vergleichstabelle", () => {
    const baseline = foreignBaseline("xx");
    const md = exportMarkdown({
      ...base,
      comparison: compareWithBaseline(baseline, result, "document"),
    });
    expect(md).toContain("## Vorher-Nachher");
    expect(md).toContain("Sprache des Textes: xx");
    expect(md).toContain("nicht vergleichen");
    expect(md).not.toContain("| Kennzahl | vorher | jetzt | Differenz |");
    expect(md).toContain("messen nur Satz- und Wortlänge");
  });
});

describe("Reihenfolge im Auswahlfeld", () => {
  afterEach(() => setUiLanguage("de"));

  it("sortiert alphabetisch nach dem Namen in der Oberflächensprache", () => {
    setUiLanguage("de");
    expect(sortedLanguageCodes(AVAILABLE_LANGUAGES).map(languageLabel)).toEqual([
      "Deutsch",
      "Englisch",
      "Französisch",
      "Italienisch",
      "Niederländisch",
      "Polnisch",
      "Portugiesisch",
      "Russisch",
      "Schwedisch",
      "Spanisch",
      "Tschechisch",
      "Ukrainisch",
    ]);
    setUiLanguage("en");
    expect(sortedLanguageCodes(AVAILABLE_LANGUAGES).map(languageLabel)).toEqual([
      "Czech",
      "Dutch",
      "English",
      "French",
      "German",
      "Italian",
      "Polish",
      "Portuguese",
      "Russian",
      "Spanish",
      "Swedish",
      "Ukrainian",
    ]);
  });

  it("ändert die Liste selbst nicht", () => {
    const codes = [...AVAILABLE_LANGUAGES];
    sortedLanguageCodes(AVAILABLE_LANGUAGES);
    expect([...AVAILABLE_LANGUAGES]).toEqual(codes);
  });
});

describe("Hervorhebung mit den Textregeln der Analysesprache", () => {
  it("nutzt die übergebenen Regeln für die Satzgrenzen", () => {
    const text =
      "Das Treffen findet ca. Mitte des Monats im großen Saal des Rathauses mit allen Beteiligten statt.";
    // Deutsch: „ca.“ ist eine Abkürzung → ein Satz mit 16 Wörtern
    expect(planHighlights(text, 13, de.text)).toHaveLength(1);
    // Ohne Abkürzungsliste endet der Satz nach „ca.“ → Teile mit 4 und 12 Wörtern
    const noAbbreviations = {
      ...de.text,
      abbreviations: new Set<string>(),
      abbreviationWords: undefined,
    };
    expect(planHighlights(text, 13, noAbbreviations)).toHaveLength(0);
  });
});
