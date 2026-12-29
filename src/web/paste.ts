/*
 * Einfügen aus der Zwischenablage: HTML (Word, Google Docs, Obsidian-Leseansicht, Webseiten)
 * in Zeilen mit Überschriften und Listenpunkten übersetzen (structure.ts).
 *
 * Sicherheit: Fremdes HTML wird nur mit DOMParser gelesen (führt keine Skripte aus, lädt nichts)
 * und nie in die Seite eingefügt. Übernommen wird nur Text; Fett, Kursiv, Links usw. entfallen.
 *
 * Erkannt werden (Proben in tests/fixtures/paste/):
 * - Überschriften: h1–h6, role="heading" (Word im Web), Word-Klassen MsoTitle, MsoSubtitle,
 *   MsoHeading…, Google-Docs-Klassen title/subtitle
 * - Listenpunkte: li, Word-Absätze mit Klasse MsoList… oder mso-list im Stil
 *   (Word hat keine echten Listen; das Aufzählungszeichen steht in einem Span mit
 *   „mso-list:Ignore“ und wird entfernt). Nummerierte Überschriften bleiben Überschriften.
 */

/* global DOMParser, Element, Node */

import { type LineKind, type StructuredLine, formatLines } from "./structure";

/** Elemente, die einen eigenen Absatz bilden. */
const BLOCK_TAGS = new Set([
  "ADDRESS",
  "ARTICLE",
  "ASIDE",
  "BLOCKQUOTE",
  "CAPTION",
  "DD",
  "DIV",
  "DL",
  "DT",
  "FIGCAPTION",
  "FIGURE",
  "FOOTER",
  "H1",
  "H2",
  "H3",
  "H4",
  "H5",
  "H6",
  "HEADER",
  "HR",
  "LI",
  "MAIN",
  "NAV",
  "OL",
  "P",
  "PRE",
  "SECTION",
  "TABLE",
  "TBODY",
  "TD",
  "TFOOT",
  "TH",
  "THEAD",
  "TR",
  "UL",
]);

/** Elemente ohne lesbaren Text. */
const SKIP_TAGS = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "TEMPLATE", "HEAD", "TITLE", "META"]);

/** Stil-Angabe ohne Leerraum, kleingeschrieben („mso-list: Ignore“ → „mso-list:ignore“). */
function styleOf(element: Element): string {
  return (element.getAttribute("style") ?? "").replace(/\s+/g, "").toLowerCase();
}

function isHeadingElement(element: Element): boolean {
  if (/^H[1-6]$/.test(element.tagName)) return true;
  if (element.getAttribute("role") === "heading") return true;
  const className = element.getAttribute("class") ?? "";
  return (
    /\bMso(?:Title|Subtitle|Heading\d?)\b/i.test(className) ||
    /\b(?:title|subtitle)\b/.test(className)
  );
}

function isListElement(element: Element): boolean {
  if (element.tagName === "LI") return true;
  if (/\bMsoList/i.test(element.getAttribute("class") ?? "")) return true;
  return /mso-list:l\d/.test(styleOf(element));
}

/** Art eines Absatzes; innere Absätze erben (li > p bleibt Listenpunkt). */
function blockKind(element: Element, inherited: LineKind): LineKind {
  if (inherited === "heading" || isHeadingElement(element)) return "heading";
  if (inherited === "list" || isListElement(element)) return "list";
  return "normal";
}

/** Liest HTML und liefert die Absätze mit ihrer Art (ohne leere Absätze). */
export function htmlToLines(html: string, parser: DOMParser): StructuredLine[] {
  const doc = parser.parseFromString(html, "text/html");
  // Aufzählungszeichen und Nummern, die Word als Text vor den Listenpunkt setzt
  for (const element of Array.from(doc.querySelectorAll("[style]"))) {
    if (styleOf(element).includes("mso-list:ignore")) element.remove();
  }

  const lines: StructuredLine[] = [];
  let kind: LineKind = "normal";
  let parts: string[] = [];

  const flush = () => {
    const text = parts
      .join("")
      .replace(/[ \t\r\n\f]+/g, " ")
      .trim();
    if (text !== "") lines.push({ kind, text });
    parts = [];
  };

  const walk = (node: Node, inherited: LineKind): void => {
    if (node.nodeType === 3) {
      parts.push(node.nodeValue ?? "");
      return;
    }
    if (node.nodeType !== 1) return; // Kommentare, auch Words <![if !supportLists]>
    const element = node as Element;
    if (SKIP_TAGS.has(element.tagName)) return;
    if (element.tagName === "BR") {
      flush();
      return;
    }
    if (!BLOCK_TAGS.has(element.tagName)) {
      for (const child of Array.from(element.childNodes)) walk(child, inherited);
      return;
    }
    flush();
    const own = blockKind(element, inherited);
    const outer = kind;
    kind = own;
    for (const child of Array.from(element.childNodes)) walk(child, own);
    flush();
    kind = outer;
  };

  if (doc.body) walk(doc.body, "normal");
  flush();
  return lines;
}

/**
 * Text, der statt des normalen Einfügens ins Textfeld kommt; null, wenn das HTML keine
 * Überschriften oder Listen enthält – dann fügt der Browser den reinen Text ein.
 */
export function pastedText(html: string, parser: DOMParser): string | null {
  if (html.trim() === "") return null;
  const lines = htmlToLines(html, parser);
  if (!lines.some((line) => line.kind !== "normal")) return null;
  return formatLines(lines);
}
