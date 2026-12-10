/*
 * Option „Überschriften und Listen ausschließen“: Absätze filtern.
 * Rein, ohne Office.js – die Absatzdaten liefert word.ts.
 */

/** Die Absatzeigenschaften, die für den Filter gebraucht werden (aus Word.Paragraph). */
export interface ParagraphInfo {
  text: string;
  /** Integrierte Formatvorlage, z. B. „Heading1“, „Title“, „Normal“; „Other“ bei eigenen Vorlagen. */
  styleBuiltIn: string;
  isListItem: boolean;
}

export interface ExcludedParagraphs {
  /** Überschriften, Titel und Untertitel (auch nummerierte Überschriften). */
  headings: number;
  /** Listenpunkte (Aufzählungen und nummerierte Listen). */
  listItems: number;
}

export interface FilteredText {
  /** Text der übrigen Absätze, getrennt durch Absatzmarken (\r) wie in body.text. */
  text: string;
  excluded: ExcludedParagraphs;
}

/** Integrierte Formatvorlagen für Überschriften und Titel. */
const HEADING_STYLE = /^(Heading[1-9]|Title|Subtitle)$/;

export function isHeading(paragraph: ParagraphInfo): boolean {
  return HEADING_STYLE.test(paragraph.styleBuiltIn);
}

/**
 * Lässt Überschriften, Titel und Listenpunkte weg. Gezählt werden nur ausgeschlossene
 * Absätze mit Text – leere Absätze ändern an der Analyse ohnehin nichts.
 * Ein Absatz, der Überschrift und Listenpunkt zugleich ist (nummerierte Überschrift),
 * zählt als Überschrift.
 */
export function filterParagraphs(paragraphs: ParagraphInfo[]): FilteredText {
  const kept: string[] = [];
  const excluded: ExcludedParagraphs = { headings: 0, listItems: 0 };

  for (const paragraph of paragraphs) {
    const hasText = paragraph.text.trim() !== "";
    if (isHeading(paragraph)) {
      if (hasText) excluded.headings++;
    } else if (paragraph.isListItem) {
      if (hasText) excluded.listItems++;
    } else {
      kept.push(paragraph.text);
    }
  }
  return { text: kept.join("\r"), excluded };
}

export function totalExcluded(excluded: ExcludedParagraphs): number {
  return excluded.headings + excluded.listItems;
}
