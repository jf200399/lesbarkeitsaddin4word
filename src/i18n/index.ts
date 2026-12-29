/*
 * Oberflächensprache (UI). Unabhängig von der Analysesprache (siehe ROADMAP-Sprachen.md).
 *
 * Ermittlung: Office-Anzeigesprache (Office.context.displayLanguage), sonst
 * navigator.language. Beginnt der Wert mit „de“ → Deutsch, sonst Englisch.
 * Rein, ohne Office.js – die Quellen übergibt das Task Pane.
 */

/* global URLSearchParams */

import { de, type Messages } from "./de";
import { en } from "./en";

export type { Messages } from "./de";

export type UiLanguage = "de" | "en";

/**
 * Für die Entwicklung: Oberflächensprache erzwingen, z. B. "en". In Word lässt sich
 * die URL des Aufgabenbereichs nicht einfach ändern – dafür ist diese Konstante da.
 * Im Browser geht es auch per Query-Parameter, z. B. taskpane.html?uiLang=en.
 * Für die Auslieferung immer null.
 */
export const FORCED_UI_LANGUAGE: UiLanguage | null = null;

const MESSAGES: Record<UiLanguage, Messages> = { de, en };

let current: UiLanguage = "de";

/**
 * Wo die Oberfläche läuft: im Word-Add-in („addin“) oder auf der Seite zum Prüfen im
 * Browser („web“). Auf der Webseite ersetzen die Texte unter web.overrides die Texte,
 * die vom Dokument sprechen („Stelle im Textfeld“ statt „Stelle im Dokument“).
 */
export type UiSurface = "addin" | "web";

let surface: UiSurface = "addin";

/** Texte mit den Ersetzungen für die Webseite. */
function withWebOverrides(m: Messages): Messages {
  const o = m.web.overrides;
  return {
    ...m,
    scope: { ...m.scope, ...o.scope },
    comparison: { ...m.comparison, ...o.comparison },
    results: { ...m.results, ...o.results },
    style: { ...m.style, ...o.style },
    status: { ...m.status, ...o.status },
  };
}

const WEB_MESSAGES: Record<UiLanguage, Messages> = {
  de: withWebOverrides(de),
  en: withWebOverrides(en),
};

export function setSurface(value: UiSurface): void {
  surface = value;
}

export function getSurface(): UiSurface {
  return surface;
}

/** Sprach-Tag wie "de-AT" oder "en-GB" → UI-Sprache; null bei fehlendem Wert. */
export function uiLanguageFromTag(tag: string | null | undefined): UiLanguage | null {
  if (!tag) return null;
  return tag.trim().toLowerCase().startsWith("de") ? "de" : "en";
}

/** Erzwungene Sprache aus dem Query-String (?uiLang=de|en); null, wenn nicht gesetzt. */
export function forcedLanguageFromQuery(search: string): UiLanguage | null {
  const value = new URLSearchParams(search).get("uiLang");
  return value === "de" || value === "en" ? value : null;
}

export interface LanguageSources {
  /** Erzwungene Sprache (Konstante oder Query-Parameter) – hat Vorrang. */
  forced?: UiLanguage | null;
  /** Office.context.displayLanguage, z. B. "de-DE". */
  officeDisplayLanguage?: string | null;
  /** navigator.language als Rückfall. */
  navigatorLanguage?: string | null;
}

export function detectUiLanguage(sources: LanguageSources): UiLanguage {
  return (
    sources.forced ??
    uiLanguageFromTag(sources.officeDisplayLanguage) ??
    uiLanguageFromTag(sources.navigatorLanguage) ??
    "en"
  );
}

export function setUiLanguage(language: UiLanguage): void {
  current = language;
}

export function getUiLanguage(): UiLanguage {
  return current;
}

/** Texte der aktuellen Oberflächensprache. */
export function t(): Messages {
  return (surface === "web" ? WEB_MESSAGES : MESSAGES)[current];
}

/** Texte einer bestimmten Sprache (für Tests). */
export function messagesFor(language: UiLanguage): Messages {
  return MESSAGES[language];
}
