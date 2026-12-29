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
  /** Ebene der Überschrift (1–6, Zahl der „#“); nur bei Überschriften. */
  level?: number;
  /** Nummerierter Listenpunkt („1. “); nur bei Listenpunkten, sonst nicht gesetzt. */
  ordered?: boolean;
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
    if (heading) {
      const level = (/#+/.exec(heading[0])?.[0] ?? "#").length;
      return { kind: "heading", level, text: unquoted.slice(heading[0].length) };
    }
    const list = LIST_MARK.exec(unquoted);
    if (list) {
      const text = unquoted.slice(list[0].length);
      return /\d|[a-zA-Z]\)/.test(list[0])
        ? { kind: "list", ordered: true, text }
        : { kind: "list", text };
    }
    return { kind: "normal", text: unquoted };
  });
}

/** Schreibt Zeilen mit Zeichen am Anfang (Gegenstück zu parseLines). */
export function formatLines(lines: readonly StructuredLine[]): string {
  let number = 0;
  return lines
    .map((line) => {
      // Nummerierte Listenpunkte fortlaufend zählen, jede neue Liste beginnt bei 1
      number = line.kind === "list" && line.ordered ? number + 1 : 0;
      if (line.kind === "heading") {
        return `${"#".repeat(Math.min(Math.max(line.level ?? 1, 1), 6))} ${line.text}`;
      }
      if (line.kind === "list") return line.ordered ? `${number}. ${line.text}` : `- ${line.text}`;
      return line.text;
    })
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
