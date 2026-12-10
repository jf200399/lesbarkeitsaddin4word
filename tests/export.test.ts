import { describe, expect, it } from "vitest";
import { analyzeText } from "../src/analysis";
import { it as italian } from "../src/analysis/languages/it";
import { pt } from "../src/analysis/languages/pt";
import { compareWithBaseline, createBaseline } from "../src/analysis/compare";
import {
  escapeMarkdown,
  type ExportInput,
  exportMarkdown,
  exportText,
} from "../src/taskpane/export";
import { fixtures } from "./fixtures/texts";

const analyzedAt = new Date(2026, 11, 10, 15, 30);
const sample = fixtures[1].text;

function input(overrides: Partial<ExportInput> = {}): ExportInput {
  return {
    result: analyzeText(sample),
    scope: "document",
    fellBackToDocument: false,
    excluded: null,
    analyzedAt,
    comparison: null,
    ...overrides,
  };
}

describe("escapeMarkdown", () => {
  it("maskiert Zeichen mit Markdown-Bedeutung", () => {
    expect(escapeMarkdown("a*b_c [x] <y> #1 | `z` \\")).toBe(
      "a\\*b\\_c \\[x\\] \\<y\\> \\#1 \\| \\`z\\` \\\\"
    );
  });

  it("ersetzt Zeilenumbrüche durch Leerzeichen", () => {
    expect(escapeMarkdown("Zeile 1\r\nZeile 2\rZeile 3")).toBe("Zeile 1 Zeile 2 Zeile 3");
  });
});

describe("Export Portugiesisch", () => {
  it("enthält die Zeile „Passiv mit -se (Verdacht)“ nur bei Profilen mit dieser Regel", () => {
    const result = analyzeText("Vendem-se casas. A lei foi aprovada.", {}, pt);
    const text = exportText(input({ result }));
    expect(text).toContain("Passiv mit -se (Verdacht)");
    expect(text).toContain("Vendem-se casas.");
    expect(exportText(input())).not.toContain("Passiv mit -se");
  });
});

describe("exportMarkdown", () => {
  const md = exportMarkdown(input());

  it("enthält Titel, Zeitpunkt und Bereich", () => {
    expect(md.startsWith("# Lesbarkeitsanalyse\n")).toBe(true);
    expect(md).toContain("10.12.2026, 15:30");
    expect(md).toContain("gesamtes Dokument");
  });

  it("enthält Index-Tabelle mit Ampel", () => {
    expect(md).toContain("| Index | Wert | Einordnung | Ampel |");
    expect(md).toContain("| --- | --- | --- | --- |");
    expect(md).toMatch(/\| Flesch \(Amstad\) \| [\d,]+ \| .+ \| (leicht|mittel|schwer) \|/);
    expect(md).toMatch(/\| LIX \| [\d,]+ \|/);
  });

  it("enthält Rohwerte, Formeln, Ursachen, Stil-Hinweise und Einordnung", () => {
    for (const part of [
      "## Rohwerte",
      "| Sätze |",
      "## Formeln mit eingesetzten Werten",
      "Wiener Sachtextformel 4:",
      "## Längste Sätze",
      "## Häufigste lange Wörter",
      "## Stil-Hinweise",
      "Passiv-Verdacht",
      "messen nur Satz- und Wortlänge",
    ]) {
      expect(md).toContain(part);
    }
    expect(md).not.toContain("## Vorher-Nachher");
  });

  it("maskiert Dokumenttext in Sätzen", () => {
    const md2 = exportMarkdown(input({ result: analyzeText("Das ist *wichtig* und [x] klar.") }));
    expect(md2).toContain("„Das ist \\*wichtig\\* und \\[x\\] klar.“");
  });

  it("nennt Rückfall auf das Dokument, ausgeschlossene Absätze und kurze Texte", () => {
    const md2 = exportMarkdown(
      input({
        result: analyzeText("Kurzer Text. Noch einer."),
        fellBackToDocument: true,
        excluded: { headings: 2, listItems: 1 },
      })
    );
    expect(md2).toContain("Die Markierung war leer.");
    expect(md2).toContain("3 Absätze ausgeschlossen");
    expect(md2).toContain("wenig aussagekräftig");
  });

  it("Italienisch: Gulpease-Einordnung als vorläufig, Kurztext-Hinweis nennt Gulpease", () => {
    const md2 = exportMarkdown(
      input({ result: analyzeText("La legge è stata approvata ieri.", {}, italian) })
    );
    expect(md2).toContain("(Einordnung und Ampel vorläufig)");
    expect(md2.match(/Einordnung und Ampel vorläufig/g)).toHaveLength(1);
    expect(md2).toContain("Gulpease ist für Textproben ab 100 Wörtern gedacht.");
  });

  it("meldet Texte ohne Wörter ohne Tabellen", () => {
    const md2 = exportMarkdown(input({ result: analyzeText("123 ***") }));
    expect(md2).toContain("keine Wörter");
    expect(md2).not.toContain("## Indizes");
  });

  it("enthält den Vorher-Nachher-Vergleich mit Ausgangswert-Angaben", () => {
    const before = analyzeText(fixtures[0].text);
    const baseline = createBaseline(before, "selection", fixtures[0].text, analyzedAt);
    const comparison = compareWithBaseline(baseline, input().result, "document");
    const md2 = exportMarkdown(input({ comparison }));
    expect(md2).toContain("## Vorher-Nachher");
    expect(md2).toContain("Ausgangswert vom 10.12.2026, 15:30: Markierung");
    expect(md2).toContain("Textanfang „Der Hund bellt.");
    expect(md2).toContain("Achtung:");
    expect(md2).toContain("| Kennzahl | vorher | jetzt | Differenz |");
    expect(md2).toMatch(/\| Wörter \| \d+ \| \d+ \| [+−±]\d+ \|/);
    expect(md2).toMatch(/(leichter|schwerer|unverändert) \|/);
  });
});

describe("exportText", () => {
  const text = exportText(input());

  it("enthält dieselben Abschnitte ohne Markdown-Syntax", () => {
    expect(text.startsWith("Lesbarkeitsanalyse\n==================\n")).toBe(true);
    expect(text).toContain("Rohwerte\n--------");
    expect(text).toMatch(/^Sätze: \d+$/m);
    expect(text).toMatch(
      /^Flesch \(Amstad\): Wert [\d,]+ · Einordnung .+ · Ampel (leicht|mittel|schwer)$/m
    );
    expect(text).not.toContain("|");
    expect(text).not.toContain("##");
  });

  it("gibt Dokumenttext unmaskiert aus", () => {
    const t = exportText(input({ result: analyzeText("Das ist *wichtig* und klar.") }));
    expect(t).toContain("„Das ist *wichtig* und klar.“");
  });
});
