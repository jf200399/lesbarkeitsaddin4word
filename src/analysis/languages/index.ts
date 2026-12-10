/*
 * Register der Analysesprachen. Angeboten werden nur Sprachen, die vollständig
 * umgesetzt und getestet sind (ROADMAP-Sprachen.md).
 */

import { de } from "./de";
import type { FormulaDefinition, LanguageCode, LanguageProfile } from "./types";

export type * from "./types";

const PROFILES: Record<LanguageCode, LanguageProfile> = { de };

/** Standardsprache der Analyse, solange keine andere gewählt ist. */
export const DEFAULT_LANGUAGE: LanguageCode = "de";

/** Alle verfügbaren Analysesprachen in Anzeigereihenfolge. */
export const AVAILABLE_LANGUAGES: readonly LanguageCode[] = Object.keys(PROFILES) as LanguageCode[];

export function getProfile(code: LanguageCode): LanguageProfile {
  return PROFILES[code];
}

export function isLanguageCode(value: unknown): value is LanguageCode {
  return typeof value === "string" && Object.prototype.hasOwnProperty.call(PROFILES, value);
}

/**
 * Vorbelegung der Analysesprache: zuletzt für das Dokument gewählte Sprache,
 * sonst die Oberflächensprache (falls als Analysesprache verfügbar), sonst Deutsch.
 */
export function initialLanguage(saved: unknown, uiLanguage: string): LanguageCode {
  if (isLanguageCode(saved)) return saved;
  if (isLanguageCode(uiLanguage)) return uiLanguage;
  return DEFAULT_LANGUAGE;
}

/** Formel eines Profils nach ID; wirft bei unbekannter ID (Programmierfehler im Profil). */
export function getFormula(profile: LanguageProfile, id: string): FormulaDefinition {
  const formula = profile.formulas.find((f) => f.id === id);
  if (!formula) throw new Error(`Formel „${id}“ fehlt im Sprachprofil „${profile.code}“.`);
  return formula;
}
