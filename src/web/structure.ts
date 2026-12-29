/*
 * Struktur im Textfeld der Webseite: Überschriften und Listenpunkte als Zeichen am Zeilenanfang,
 * wie in Markdown („# Überschrift“, „- Listenpunkt“, „1. Listenpunkt“). So schreibt sie auch die
 * Übernahme aus der Zwischenablage (paste.ts), und so kommt Text aus Obsidian ohnehin an.
 * Rein, ohne DOM – testbar in Node.
 *
 * Vor der Analyse werden die Zeichen entfernt (wie im Add-in, dessen body.text keine
 * Aufzählungszeichen enthält). Die Option „Überschriften und Listen ausschließen“ lässt die
 * Zeilen weg und zählt sie wie im Add-in (filterParagraphs).
 */

import { type ExcludedParagraphs, filterParagraphs } from "../taskpane/paragraphs";

export type LineKind = "heading" | "list" | "normal";

export interface StructuredLine {
  kind: LineKind;
  /** Text der Zeile ohne das Zeichen am Anfang. */
  text: string;
}

/** Überschrift: 1–6 „#“ und Leerraum (Markdown). */
const HEADING_MARK = /^[ \t]*#{1,6}[ \t]+/;

/**
 * Listenpunkt:
 * - Markdown: „-“, „*“, „+“ und Leerraum, auch als Aufgabe („- [ ] “, „- [x] “)
 * - Aufzählungszeichen aus Word als reiner Text: „•“, „·“, „▪“, „◦“, „‣“, „o“, „§“ und Tabulator
 *   („o“ und „§“ nur mit Tabulator, sonst wären es Wörter)
 * - Nummern: „1.“, „1)“, „a)“ und Leerraum (Buchstaben nur mit Klammer)
 * Gedankenstriche („–“, „—“) zählen nicht: Sie leiten in mehreren Sprachen wörtliche Rede ein.
 */
const LIST_MARK =
  /^[ \t]*(?:[-*+•·▪◦‣][ \t]+(?:\[[ xX]\][ \t]+)?|[o§]\t[ \t]*|(?:\d{1,3}[.)]|[a-zA-Z]\))[ \t]+)/;

/** Zitat in Markdown („> “): Zeichen entfernen, die Zeile bleibt normaler Text. */
const QUOTE_MARK = /^[ \t]*(?:>[ \t]?)+/;

/** Zerlegt einen Text in Zeilen mit ihrer Art. Leere Zeilen bleiben als normale Zeilen erhalten. */
export function parseLines(text: string): StructuredLine[] {
  return text.split(/\r\n|[\r\n\v\f\u2028\u2029]/).map((line) => {
    const unquoted = line.replace(QUOTE_MARK, "");
    const heading = HEADING_MARK.exec(unquoted);
    if (heading) return { kind: "heading", text: unquoted.slice(heading[0].length) };
    const list = LIST_MARK.exec(unquoted);
    if (list) return { kind: "list", text: unquoted.slice(list[0].length) };
    return { kind: "normal", text: unquoted };
  });
}

/** Schreibt Zeilen mit Zeichen am Anfang (Gegenstück zu parseLines). */
export function formatLines(lines: readonly StructuredLine[]): string {
  return lines
    .map((line) =>
      line.kind === "heading"
        ? `# ${line.text}`
        : line.kind === "list"
          ? `- ${line.text}`
          : line.text
    )
    .join("\n");
}

export interface PreparedText {
  /** Text für die Analyse, Zeilen getrennt durch \n, ohne Zeichen am Zeilenanfang. */
  text: string;
  /** Ausgeschlossene Zeilen; null, wenn die Option aus ist. */
  excluded: ExcludedParagraphs | null;
}

/** Bereitet den Text des Textfelds (oder die Markierung) für die Analyse vor. */
export function prepareText(text: string, excludeHeadingsAndLists: boolean): PreparedText {
  const lines = parseLines(text);
  if (!excludeHeadingsAndLists) {
    return { text: lines.map((line) => line.text).join("\n"), excluded: null };
  }
  const filtered = filterParagraphs(
    lines.map((line) => ({
      text: line.text,
      styleBuiltIn: line.kind === "heading" ? "Heading1" : "Normal",
      isListItem: line.kind === "list",
    }))
  );
  return { text: filtered.text.replace(/\r/g, "\n"), excluded: filtered.excluded };
}
