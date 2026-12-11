/*
 * Register der Analysesprachen. Angeboten werden nur Sprachen, die vollständig
 * umgesetzt und mit Fixtures getestet sind (ROADMAP-Sprachen.md); weitere Profile
 * sind bekannt (Ausgangswerte, Sprachnamen), aber nicht im Auswahlfeld.
 */

import { de } from "./de";
import { en } from "./en";
import { es } from "./es";
import { it } from "./it";
import { nl } from "./nl";
import { fr } from "./fr";
import { pt } from "./pt";
import { pl } from "./pl";
import { cs } from "./cs";
import { ru } from "./ru";
import { sv } from "./sv";
import { uk } from "./uk";
import type { FormulaDefinition, LanguageCode, LanguageProfile } from "./types";

export type * from "./types";

const PROFILES: Record<LanguageCode, LanguageProfile> = {
  de,
  en,
  es,
  it,
  nl,
  fr,
  pt,
  pl,
  cs,
  ru,
  sv,
  uk,
};

/** Standardsprache der Analyse, solange keine andere gewählt ist. */
export const DEFAULT_LANGUAGE: LanguageCode = "de";

/** Alle Sprachen mit Profil (auch noch nicht freigeschaltete). */
export const ALL_LANGUAGES: readonly LanguageCode[] = Object.keys(PROFILES) as LanguageCode[];

/**
 * Freigeschaltete Analysesprachen in Anzeigereihenfolge (Auswahlfeld). Eine Sprache kommt
 * erst dazu, wenn ihre Fixtures mit Referenzwerten (tests/fixtures/<code>/) grün sind.
 */
export const AVAILABLE_LANGUAGES: readonly LanguageCode[] = [
  "de",
  "en",
  "es",
  "it",
  "nl",
  "fr",
  "pt",
  "pl",
  "cs",
  "ru",
  "sv",
  "uk",
];

export function getProfile(code: LanguageCode): LanguageProfile {
  return PROFILES[code];
}

/** Sprache mit Profil (auch noch nicht freigeschaltet). */
export function isLanguageCode(value: unknown): value is LanguageCode {
  return typeof value === "string" && Object.prototype.hasOwnProperty.call(PROFILES, value);
}

/** Freigeschaltete Analysesprache (im Auswahlfeld angeboten). */
export function isAvailableLanguage(value: unknown): value is LanguageCode {
  return isLanguageCode(value) && AVAILABLE_LANGUAGES.includes(value);
}

/**
 * Vorbelegung der Analysesprache: zuletzt für das Dokument gewählte Sprache,
 * sonst die Oberflächensprache (falls als Analysesprache verfügbar), sonst Deutsch.
 */
export function initialLanguage(saved: unknown, uiLanguage: string): LanguageCode {
  if (isAvailableLanguage(saved)) return saved;
  if (isAvailableLanguage(uiLanguage)) return uiLanguage;
  return DEFAULT_LANGUAGE;
}

/** Formel eines Profils nach ID; wirft bei unbekannter ID (Programmierfehler im Profil). */
export function getFormula(profile: LanguageProfile, id: string): FormulaDefinition {
  const formula = profile.formulas.find((f) => f.id === id);
  if (!formula) throw new Error(`Formel „${id}“ fehlt im Sprachprofil „${profile.code}“.`);
  return formula;
}
