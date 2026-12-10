/*
 * Zugriff auf Word über Office.js: Text lesen, Stellen markieren,
 * Ausgangswert in den Dokumenteinstellungen speichern.
 * Die Analyse selbst liegt in src/analysis und kennt Office.js nicht.
 */

/* global Office, Word */

import { t } from "../i18n";
import { type AnalysisScope, type Baseline, parseBaseline } from "../analysis/compare";
import type { HighlightTarget } from "./highlight";
import { type ExcludedParagraphs, type ParagraphInfo, filterParagraphs } from "./paragraphs";

/** Schlüssel der gewählten Analysesprache in Office.context.document.settings. */
const LANGUAGE_SETTING_KEY = "lesbarkeit.analysisLanguage";

/** Schlüssel des Ausgangswerts in Office.context.document.settings. */
const BASELINE_SETTING_KEY = "lesbarkeit.baseline";

export interface ReadOptions {
  /** Überschriften, Titel und Listenpunkte weglassen (liest absatzweise statt über body.text). */
  excludeHeadingsAndLists: boolean;
}

export interface DocumentText {
  text: string;
  /** Tatsächlich analysierter Bereich (nach einem eventuellen Rückfall). */
  scope: AnalysisScope;
  /** true, wenn „Markierung“ gewählt, die Markierung aber leer war. */
  fellBackToDocument: boolean;
  /** Ausgeschlossene Absätze; null, wenn die Option aus ist. */
  excluded: ExcludedParagraphs | null;
}

/** Absatzeigenschaften für den Filter laden (Text, integrierte Formatvorlage, Listenpunkt). */
const PARAGRAPH_PROPERTIES = "text,styleBuiltIn,isListItem";

/**
 * Liest den Text der Markierung oder des ganzen Dokuments.
 * Ist die Markierung leer, wird das gesamte Dokument gelesen.
 * Ohne Ausschluss-Option in einem Rutsch über .text; mit Option absatzweise.
 */
export async function readText(
  requested: AnalysisScope,
  options: ReadOptions
): Promise<DocumentText> {
  return Word.run(async (context) => {
    let scope: AnalysisScope = "document";
    let range: Word.Range | Word.Body = context.document.body;

    if (requested === "selection") {
      const selection = context.document.getSelection();
      selection.load("text");
      await context.sync();
      if (selection.text.trim() !== "") {
        if (!options.excludeHeadingsAndLists) {
          return {
            text: selection.text,
            scope: "selection",
            fellBackToDocument: false,
            excluded: null,
          };
        }
        scope = "selection";
        range = selection;
      }
    }
    const fellBackToDocument = requested === "selection" && scope === "document";

    if (!options.excludeHeadingsAndLists) {
      const body = context.document.body;
      body.load("text");
      await context.sync();
      return { text: body.text, scope, fellBackToDocument, excluded: null };
    }

    const { text, excluded } = filterParagraphs(
      await readParagraphs(context, range, scope === "selection")
    );
    return { text, scope, fellBackToDocument, excluded };
  });
}

/**
 * Liest die Absätze eines Bereichs. Bei einer Markierung wird je Absatz nur der markierte
 * Teil genommen (Schnittmenge mit der Markierung), sonst würden angeschnittene Absätze
 * vollständig mitgezählt.
 */
async function readParagraphs(
  context: Word.RequestContext,
  range: Word.Range | Word.Body,
  onlySelectedPart: boolean
): Promise<ParagraphInfo[]> {
  const paragraphs = range.paragraphs;
  paragraphs.load(PARAGRAPH_PROPERTIES);
  await context.sync();

  if (!onlySelectedPart) {
    return paragraphs.items.map((p) => ({
      text: p.text,
      styleBuiltIn: p.styleBuiltIn,
      isListItem: p.isListItem,
    }));
  }

  const selection = range as Word.Range;
  const parts = paragraphs.items.map((p) => {
    const part = p.getRange("Whole").intersectWithOrNullObject(selection);
    part.load("text");
    return part;
  });
  await context.sync();

  return paragraphs.items.map((p, i) => ({
    text: parts[i].isNullObject ? "" : parts[i].text,
    styleBuiltIn: p.styleBuiltIn,
    isListItem: p.isListItem,
  }));
}

/** Liest den Text des gesamten Dokuments, ggf. ohne Überschriften und Listen. */
export async function readDocumentText(options: ReadOptions): Promise<DocumentText> {
  return readText("document", options);
}

export interface SearchOptions {
  matchCase?: boolean;
  matchWholeWord?: boolean;
}

/**
 * Sucht die Suchtexte nacheinander im Dokument und markiert den ersten Treffer
 * des ersten Suchtextes, der gefunden wird. Liefert false, wenn keiner gefunden wurde.
 * Die Suchtexte müssen bereits für die Word-Suche maskiert sein (siehe search.ts).
 */
export async function selectFirstMatch(
  candidates: string[],
  options: SearchOptions = {}
): Promise<boolean> {
  return Word.run(async (context) => {
    // Alle Suchen in einem Durchgang anstoßen, dann einmal synchronisieren
    const searches = candidates.map((candidate) => {
      const results = context.document.body.search(candidate, {
        matchCase: options.matchCase ?? true,
        matchWholeWord: options.matchWholeWord ?? false,
        matchWildcards: false,
      });
      results.load("items");
      return results;
    });
    await context.sync();

    const hit = searches.find((results) => results.items.length > 0);
    if (!hit) return false;
    hit.items[0].select();
    await context.sync();
    return true;
  });
}

/** Zuletzt für dieses Dokument gewählte Analysesprache (ungeprüft; Prüfung in initialLanguage). */
export function loadAnalysisLanguage(): unknown {
  return Office.context.document.settings.get(LANGUAGE_SETTING_KEY);
}

/** Merkt sich die Analysesprache in den Dokumenteinstellungen. */
export async function saveAnalysisLanguage(code: string): Promise<void> {
  Office.context.document.settings.set(LANGUAGE_SETTING_KEY, code);
  await saveSettings();
}

/** Liest den gespeicherten Ausgangswert; null, wenn keiner da oder er unbrauchbar ist. */
export function loadBaseline(): Baseline | null {
  return parseBaseline(Office.context.document.settings.get(BASELINE_SETTING_KEY));
}

/** Speichert den Ausgangswert in den Dokumenteinstellungen. */
export async function saveBaseline(baseline: Baseline): Promise<void> {
  Office.context.document.settings.set(BASELINE_SETTING_KEY, baseline);
  await saveSettings();
}

export async function removeBaseline(): Promise<void> {
  Office.context.document.settings.remove(BASELINE_SETTING_KEY);
  await saveSettings();
}

/**
 * Überträgt die Einstellungen ins Dokument. Dauerhaft gespeichert sind sie erst,
 * wenn auch das Dokument gespeichert wird.
 */
function saveSettings(): Promise<void> {
  return new Promise((resolve, reject) => {
    Office.context.document.settings.saveAsync((result) => {
      if (result.status === Office.AsyncResultStatus.Succeeded) resolve();
      else reject(result.error);
    });
  });
}

// ---------------------------------------------------------------------------
// Satz-Hervorhebung
// ---------------------------------------------------------------------------

/** Tag der Inhaltssteuerelemente, mit denen das Add-in lange Sätze markiert. */
const HIGHLIGHT_TAG = "lesbarkeit-langer-satz";

/** Hervorhebungsfarbe für lange Sätze. */
const HIGHLIGHT_COLOR = "Yellow";

export interface HighlightOutcome {
  /** Neu hervorgehobene Sätze. */
  highlighted: number;
  /** Übersprungen, weil der Satz schon (ganz oder teilweise) farbig hervorgehoben ist. */
  skippedExisting: number;
  /** Im Dokument nicht wiedergefunden (z. B. Sonderzeichen, Felder). */
  notFound: number;
  /** Gefunden, aber nicht markierbar (z. B. Satz überschneidet ein Steuerelement). */
  failed: number;
}

/** Lage des Satzanfangs relativ zu einem passenden Satzende (Word.LocationRelation). */
const END_AFTER_START: string[] = ["Before", "AdjacentBefore", "OverlapsBefore"];

const SEARCH_OPTIONS = { matchCase: true, matchWholeWord: false, matchWildcards: false };

/**
 * Hebt die geplanten Sätze hervor. Vorherige Hervorhebungen des Add-ins werden zuerst
 * entfernt, damit ein erneuter Aufruf (z. B. mit anderer Wortgrenze) sauber neu markiert.
 */
export async function highlightSentences(targets: HighlightTarget[]): Promise<HighlightOutcome> {
  await removeSentenceHighlights();

  return Word.run(async (context) => {
    const body = context.document.body;
    const outcome: HighlightOutcome = {
      highlighted: 0,
      skippedExisting: 0,
      notFound: 0,
      failed: 0,
    };

    // 1. Satzanfänge (bzw. ganze Sätze) suchen
    const starts = targets.map((t) => {
      const results = body.search(t.startSearch, SEARCH_OPTIONS);
      results.load("items");
      return results;
    });
    await context.sync();

    // 2. Bei langen Sätzen das Satzende im selben Absatz suchen
    const startRanges = targets.map((t, i) => starts[i].items[t.occurrence] ?? null);
    const ends = targets.map((t, i) => {
      const start = startRanges[i];
      if (!start || t.endSearch === null) return null;
      const results = start.paragraphs.getFirst().search(t.endSearch, SEARCH_OPTIONS);
      results.load("items");
      return results;
    });
    await context.sync();

    // 3. Passendes Ende = erster Treffer, der nach dem Satzanfang beginnt. Bei Sätzen mit
    //    256–510 Zeichen überlappen sich Anfangs- und Endtreffer („OverlapsBefore“).
    const comparisons = ends.map((results, i) =>
      results ? results.items.map((end) => startRanges[i]!.compareLocationWith(end)) : null
    );
    await context.sync();

    const ranges: (Word.Range | null)[] = targets.map((t, i) => {
      const start = startRanges[i];
      if (!start) return null;
      if (t.endSearch === null) return start;
      const index = comparisons[i]!.findIndex((c) => END_AFTER_START.includes(c.value));
      return index >= 0 ? start.expandTo(ends[i]!.items[index]) : null;
    });

    // 4. Vorhandene Hervorhebungen prüfen
    for (const range of ranges) range?.font.load("highlightColor");
    await context.sync();

    // 5. Markieren: unsichtbares Inhaltssteuerelement mit Tag + Hervorhebung
    const toMark: { range: Word.Range; target: HighlightTarget }[] = [];
    ranges.forEach((range, i) => {
      if (!range) outcome.notFound++;
      else if (range.font.highlightColor !== null) outcome.skippedExisting++;
      else toMark.push({ range, target: targets[i] });
    });

    const mark = (range: Word.Range, target: HighlightTarget) => {
      const control = range.insertContentControl();
      control.tag = HIGHLIGHT_TAG;
      control.title = t().highlightControlTitle(target.words);
      control.appearance = Word.ContentControlAppearance.hidden;
      control.font.highlightColor = HIGHLIGHT_COLOR;
    };

    try {
      toMark.forEach(({ range, target }) => mark(range, target));
      await context.sync();
      outcome.highlighted = toMark.length;
    } catch {
      // Ein Satz ließ sich nicht markieren – dann einzeln versuchen, um die übrigen zu retten
      for (const { range, target } of toMark) {
        try {
          mark(range, target);
          // eslint-disable-next-line office-addins/no-context-sync-in-loop -- gewollt: Rückfall, einzeln markieren
          await context.sync();
          outcome.highlighted++;
        } catch {
          outcome.failed++;
        }
      }
    }
    return outcome;
  });
}

/** Entfernt alle Hervorhebungen des Add-ins (nur Steuerelemente mit dessen Tag); liefert ihre Anzahl. */
export async function removeSentenceHighlights(): Promise<number> {
  return Word.run(async (context) => {
    const controls = context.document.contentControls.getByTag(HIGHLIGHT_TAG);
    // Nur die Steuerelemente selbst werden gebraucht, keine ihrer Eigenschaften
    // eslint-disable-next-line office-addins/no-navigational-load
    controls.load("items");
    await context.sync();
    let count = 0;
    for (const control of controls.items) {
      control.font.highlightColor = null as unknown as string; // null entfernt die Hervorhebung
      control.delete(true); // Steuerelement löschen, Inhalt behalten
      count++;
    }
    await context.sync();
    return count;
  });
}
