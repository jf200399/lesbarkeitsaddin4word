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

/** Ebene einer Überschrift (1–6); 0, wenn das Element keine Überschrift ist. */
function headingLevel(element: Element): number {
  const tag = /^H([1-6])$/.exec(element.tagName);
  if (tag) return Number(tag[1]);
  if (element.getAttribute("role") === "heading") {
    const level = Number(element.getAttribute("aria-level"));
    return level >= 1 && level <= 6 ? level : 2;
  }
  const className = element.getAttribute("class") ?? "";
  const mso = /\bMso(Title|Subtitle|Heading(\d)?)\b/i.exec(className);
  if (mso) {
    if (/^title$/i.test(mso[1])) return 1;
    if (/^subtitle$/i.test(mso[1])) return 2;
    return Math.min(Number(mso[2] ?? 1), 6);
  }
  if (/\btitle\b/.test(className)) return 1;
  if (/\bsubtitle\b/.test(className)) return 2;
  return 0;
}

function isListElement(element: Element): boolean {
  if (element.tagName === "LI") return true;
  if (/\bMsoList/i.test(element.getAttribute("class") ?? "")) return true;
  return /mso-list:l\d/.test(styleOf(element));
}

interface BlockType {
  kind: LineKind;
  /** Ebene der Überschrift; 0 bei anderen Absätzen. */
  level: number;
  /** Nummerierter Listenpunkt (in <ol>, Word-Klasse MsoListNumber oder Nummer von Word). */
  ordered: boolean;
}

function isNumbered(element: Element, insideOrderedList: boolean): boolean {
  if (element.tagName === "LI") return element.parentElement?.tagName === "OL";
  if (element.hasAttribute("data-numbered")) return true;
  return insideOrderedList || /\bMsoListNumber/i.test(element.getAttribute("class") ?? "");
}

/** Art eines Absatzes; innere Absätze erben (li > p bleibt Listenpunkt). */
function blockType(element: Element, inherited: BlockType): BlockType {
  if (inherited.kind === "heading") return inherited;
  const level = headingLevel(element);
  if (level > 0) return { kind: "heading", level, ordered: false };
  if (inherited.kind === "list" || isListElement(element)) {
    return { kind: "list", level: 0, ordered: isNumbered(element, inherited.ordered) };
  }
  return { kind: "normal", level: 0, ordered: false };
}

/** Liest HTML und liefert die Absätze mit ihrer Art (ohne leere Absätze). */
export function htmlToLines(html: string, parser: DOMParser): StructuredLine[] {
  const doc = parser.parseFromString(html, "text/html");
  // Aufzählungszeichen und Nummern, die Word als Text vor den Listenpunkt setzt; eine Nummer
  // („1.“, „a)“, „iv.“) kennzeichnet den Absatz als nummerierten Listenpunkt
  for (const element of Array.from(doc.querySelectorAll("[style]"))) {
    if (!styleOf(element).includes("mso-list:ignore")) continue;
    if (/^\s*(?:\d+|[a-zA-Z]{1,4})[.)]/.test(element.textContent ?? "")) {
      element.closest("p, li, h1, h2, h3, h4, h5, h6")?.setAttribute("data-numbered", "");
    }
    element.remove();
  }

  const lines: StructuredLine[] = [];
  const NORMAL: BlockType = { kind: "normal", level: 0, ordered: false };
  let current: BlockType = NORMAL;
  let parts: string[] = [];

  const flush = () => {
    const text = parts
      .join("")
      .replace(/[ \t\r\n\f]+/g, " ")
      .trim();
    if (text !== "") {
      lines.push(
        current.kind === "heading"
          ? { kind: "heading", level: current.level, text }
          : current.kind === "list" && current.ordered
            ? { kind: "list", ordered: true, text }
            : { kind: current.kind, text }
      );
    }
    parts = [];
  };

  const walk = (node: Node, inherited: BlockType): void => {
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
    const own = blockType(element, inherited);
    const outer = current;
    current = own;
    for (const child of Array.from(element.childNodes)) walk(child, own);
    flush();
    current = outer;
  };

  if (doc.body) walk(doc.body, NORMAL);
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
