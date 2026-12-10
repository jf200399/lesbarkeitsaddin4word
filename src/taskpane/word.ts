/*
 * Zugriff auf Word über Office.js: Text lesen, Stellen markieren,
 * Ausgangswert in den Dokumenteinstellungen speichern.
 * Die Analyse selbst liegt in src/analysis und kennt Office.js nicht.
 */

/* global Office, Word */

import { type AnalysisScope, type Baseline, parseBaseline } from "../analysis/compare";

/** Schlüssel des Ausgangswerts in Office.context.document.settings. */
const BASELINE_SETTING_KEY = "lesbarkeit.baseline";

export interface DocumentText {
  text: string;
  /** Tatsächlich analysierter Bereich (nach einem eventuellen Rückfall). */
  scope: AnalysisScope;
  /** true, wenn „Markierung“ gewählt, die Markierung aber leer war. */
  fellBackToDocument: boolean;
}

/**
 * Liest den Text der Markierung oder des ganzen Dokuments in einem Rutsch.
 * Ist die Markierung leer, wird das gesamte Dokument gelesen.
 */
export async function readText(requested: AnalysisScope): Promise<DocumentText> {
  return Word.run(async (context) => {
    if (requested === "selection") {
      const selection = context.document.getSelection();
      selection.load("text");
      await context.sync();
      if (selection.text.trim() !== "") {
        return { text: selection.text, scope: "selection", fellBackToDocument: false };
      }
    }

    const body = context.document.body;
    body.load("text");
    await context.sync();
    return { text: body.text, scope: "document", fellBackToDocument: requested === "selection" };
  });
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
