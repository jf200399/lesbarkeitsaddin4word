// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { analyzeText } from "../src/analysis";
import { compareWithBaseline, createBaseline, parseBaseline } from "../src/analysis/compare";
import { excludedSummary } from "../src/taskpane/format";
import { type ParagraphInfo, filterParagraphs, isHeading } from "../src/taskpane/paragraphs";
import { renderComparison, renderResults } from "../src/taskpane/render";

const p = (text: string, styleBuiltIn = "Normal", isListItem = false): ParagraphInfo => ({
  text,
  styleBuiltIn,
  isListItem,
});

describe("isHeading", () => {
  it.each(["Heading1", "Heading2", "Heading9", "Title", "Subtitle"])(
    "%s ist eine Überschrift",
    (style) => {
      expect(isHeading(p("x", style))).toBe(true);
    }
  );

  it.each(["Normal", "Quote", "ListParagraph", "Other", "Heading10"])(
    "%s ist keine Überschrift",
    (style) => {
      expect(isHeading(p("x", style))).toBe(false);
    }
  );
});

describe("filterParagraphs", () => {
  const paragraphs = [
    p("Partnerinterview", "Title"),
    p("Nachfragen", "Heading1"),
    p("Was genau ist passiert?", "ListParagraph", true),
    p("Wie bist du vorgegangen?", "ListParagraph", true),
    p("Hast du schon einmal etwas ausprobiert?"),
    p(""),
    p("1. Ausprobieren", "Heading2", true), // nummerierte Überschrift
    p("Beispiele: beim Kochen abschmecken."),
    p("   ", "Heading1"), // leere Überschrift
  ];

  it("lässt Überschriften, Titel und Listenpunkte weg und behält den Rest mit Absatzmarken", () => {
    expect(filterParagraphs(paragraphs).text).toBe(
      "Hast du schon einmal etwas ausprobiert?\r\rBeispiele: beim Kochen abschmecken."
    );
  });

  it("zählt ausgeschlossene Absätze mit Text; nummerierte Überschriften als Überschrift", () => {
    expect(filterParagraphs(paragraphs).excluded).toEqual({ headings: 3, listItems: 2 });
  });

  it("verändert die Analyse entsprechend", () => {
    const { text } = filterParagraphs(paragraphs);
    expect(analyzeText(text).sentences).toBe(2);
  });

  it("liefert für eine leere Liste leeren Text", () => {
    expect(filterParagraphs([])).toEqual({ text: "", excluded: { headings: 0, listItems: 0 } });
  });
});

describe("excludedSummary", () => {
  it("nennt Gesamtzahl und Aufteilung", () => {
    expect(excludedSummary({ headings: 5, listItems: 2 })).toBe(
      "Ohne Überschriften und Listen: 7 Absätze ausgeschlossen (5 Überschriften/Titel, 2 Listenpunkte)."
    );
  });

  it("verwendet die Einzahl", () => {
    expect(excludedSummary({ headings: 1, listItems: 0 })).toBe(
      "Ohne Überschriften und Listen: 1 Absatz ausgeschlossen (1 Überschrift/Titel)."
    );
  });

  it("meldet, wenn es keine solchen Absätze gab", () => {
    expect(excludedSummary({ headings: 0, listItems: 0 })).toBe(
      "Ohne Überschriften und Listen: Es gab keine solchen Absätze."
    );
  });
});

describe("Anzeige", () => {
  const noop = { onSentenceClick: () => {}, onWordClick: () => {} };

  it("zeigt im Ergebnis, wie viele Absätze ausgeschlossen wurden", () => {
    const container = document.createElement("div");
    renderResults(container, analyzeText("Ein Satz."), noop, { headings: 2, listItems: 3 });
    expect(container.querySelector(".info")!.textContent).toBe(
      "Ohne Überschriften und Listen: 5 Absätze ausgeschlossen (2 Überschriften/Titel, 3 Listenpunkte)."
    );
  });

  it("zeigt ohne Option keinen Hinweis", () => {
    const container = document.createElement("div");
    renderResults(container, analyzeText("Ein Satz."), noop);
    expect(container.querySelector(".info")).toBeNull();
  });
});

describe("Ausgangswert und Option", () => {
  const result = analyzeText("Ein Satz mit einigen Wörtern.");
  const date = new Date("2026-12-10T14:30:00Z");

  it("merkt sich die Option", () => {
    expect(createBaseline(result, "document", "x", date, true).excludesHeadingsAndLists).toBe(true);
    expect(createBaseline(result, "document", "x", date).excludesHeadingsAndLists).toBe(false);
  });

  it("liest ältere Ausgangswerte ohne Option als „nicht ausgeschlossen“", () => {
    const { excludesHeadingsAndLists, ...old } = createBaseline(
      result,
      "document",
      "x",
      date,
      true
    );
    expect(excludesHeadingsAndLists).toBe(true);
    expect(parseBaseline(old)!.excludesHeadingsAndLists).toBe(false);
  });

  it("lehnt einen ungültigen Wert ab", () => {
    const baseline = createBaseline(result, "document", "x", date);
    expect(parseBaseline({ ...baseline, excludesHeadingsAndLists: "ja" })).toBeNull();
  });

  it("meldet eine abweichende Option im Vergleich und zeigt sie an", () => {
    const baseline = createBaseline(result, "document", "x", date, false);
    const comparison = compareWithBaseline(baseline, result, "document", true);
    expect(comparison.exclusionChanged).toBe(true);
    expect(compareWithBaseline(baseline, result, "document", false).exclusionChanged).toBe(false);

    const container = document.createElement("div");
    const handlers = { onSetBaseline: () => {}, onClearBaseline: () => {} };
    renderComparison(container, baseline, comparison, true, handlers);
    expect(container.textContent).toContain(
      "Beim Ausgangswert waren Überschriften und Listen eingeschlossen, bei der aktuellen Analyse ausgeschlossen."
    );
  });
});
