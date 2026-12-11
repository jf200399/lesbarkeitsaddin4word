/*
 * Formatierung für die Anzeige im Task Pane. Rein, ohne DOM und Office.js – testbar in Node.
 * Zahlen, Datum und Texte folgen der Oberflächensprache (src/i18n).
 */

import type { AnalysisResult } from "../analysis";
import type { TrafficLight } from "../analysis/formulas";
import type { AnalysisScope, Assessment, MetricKey, RawMetricKey } from "../analysis/compare";
import { getFormula, getProfile, isLanguageCode } from "../analysis/languages";
import type { FormulaFormatter, LanguageProfile, LocalizedText } from "../analysis/languages/types";
import { getUiLanguage, t } from "../i18n";
import type { ExcludedParagraphs } from "./paragraphs";

const MINUS = "−";

const numberFormats = new Map<string, Intl.NumberFormat>();

/** Zahl in der Oberflächensprache (de: 56,9 – en: 56.9) mit fester Anzahl Nachkommastellen. */
export function formatNumber(value: number, decimals: number): string {
  const locale = t().locale;
  const key = `${locale}|${decimals}`;
  let format = numberFormats.get(key);
  if (!format) {
    format = new Intl.NumberFormat(locale, {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    });
    numberFormats.set(key, format);
  }
  // Typografisches Minus statt Bindestrich-Minus
  return format.format(value).replace(/^-/, MINUS);
}

/** Differenz mit Vorzeichen: „+1,2“, „−0,5“, „±0,0“. */
export function formatDelta(delta: number, decimals: number): string {
  if (delta === 0) return `±${formatNumber(0, decimals)}`;
  return delta > 0 ? `+${formatNumber(delta, decimals)}` : formatNumber(delta, decimals);
}

/** Prozentwert mit einer Nachkommastelle: „44,4 %“ bzw. „44.4%“. */
export function formatPercent(value: number): string {
  return t().percent(formatNumber(value, 1));
}

export function scopeLabel(scope: AnalysisScope): string {
  return t().scope[scope];
}

/** Datum und Uhrzeit: „10.12.2026, 15:30“ bzw. „12/10/2026, 03:30 PM“. */
export function formatDateTime(iso: string): string {
  return new Intl.DateTimeFormat(t().locale, {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

export function assessmentLabel(assessment: Assessment): string {
  return assessment === null ? "" : t().assessment[assessment];
}

/** Text aus einem Sprachprofil in der aktuellen Oberflächensprache. */
export function localized(text: LocalizedText): string {
  return text[getUiLanguage()];
}

/** Name einer Analysesprache in der Oberflächensprache; unbekannte Codes (z. B. aus einer neueren Version) unverändert. */
export function languageLabel(code: string): string {
  return isLanguageCode(code) ? localized(getProfile(code).name) : code;
}

/** Sprachcodes alphabetisch nach ihrem Namen in der Oberflächensprache (für das Auswahlfeld). */
export function sortedLanguageCodes<T extends string>(codes: readonly T[]): T[] {
  const collator = new Intl.Collator(t().locale);
  return [...codes].sort((a, b) => collator.compare(languageLabel(a), languageLabel(b)));
}

/** Sprachprofil, nach dem ein Ergebnis berechnet wurde. */
export function profileOf(r: AnalysisResult): LanguageProfile {
  return getProfile(r.language);
}

/** Bezeichnung einer Kennzahl: Formeltitel aus dem Profil oder Rohwert aus src/i18n/. */
export function metricLabel(key: MetricKey, profile: LanguageProfile): string {
  const formula = profile.formulas.find((f) => f.id === key);
  return formula ? localized(formula.title) : t().metrics[key as RawMetricKey];
}

/** Kennzeichnung ungeprüfter Formeln, z. B. „Flesch (…) (vorläufig)“. */
export function withStatus(title: string, status: "verified" | "unverified"): string {
  return status === "unverified" ? `${title} (${t().preliminary})` : title;
}

/** Ampelfarben (gut unterscheidbar, auch auf weißem Grund). */
const TRAFFIC_COLORS: Record<TrafficLight, string> = {
  green: "#107c10",
  yellow: "#e8b100",
  red: "#c50f1f",
};

export function trafficColor(traffic: TrafficLight): string {
  return TRAFFIC_COLORS[traffic];
}

/** Ampel als Wort (leicht/mittel/schwer) – die Farbe ist nie das einzige Signal. */
export function trafficLabel(traffic: TrafficLight): string {
  return t().traffic[traffic];
}

export interface FormulaLine {
  name: string;
  /** true bei Formeln mit Status „unverified“ (Anzeige „vorläufig“). */
  preliminary: boolean;
  /** Formel mit Variablen. */
  formula: string;
  /** Formel mit eingesetzten (gerundeten) Rohwerten und Ergebnis. */
  substituted: string;
  note?: string;
}

/** Zahlformatierung für die Formelanzeige in der Oberflächensprache. */
function formulaFormatter(): FormulaFormatter {
  return {
    ui: getUiLanguage(),
    // Koeffizient mit seiner eigenen Zahl an Nachkommastellen
    coefficient: (v) => formatNumber(v, (String(v).split(".")[1] ?? "").length),
    number: formatNumber,
  };
}

/**
 * Formeln des Sprachprofils mit eingesetzten Rohwerten für die Details-Ansicht.
 * Liefert eine leere Liste, wenn der Text keine Wörter enthält.
 */
export function formulaLines(r: AnalysisResult): FormulaLine[] {
  const indices = r.indices;
  if (!indices) return [];
  const format = formulaFormatter();
  return profileOf(r).formulas.map((formula) => ({
    name: localized(formula.title),
    preliminary: formula.status === "unverified",
    ...formula.describe(r, indices[formula.id], format),
  }));
}

/** Karte im Ergebnisbereich, fertig für Anzeige und Export. */
export type CardView =
  | {
      kind: "formula";
      id: string;
      title: string;
      preliminary: boolean;
      /** Einordnung und Ampel vorläufig (Formel geprüft, Grenzwerte nicht). */
      ratingPreliminary: boolean;
      /** Nur die Einordnung ist vorläufig, die Ampel nicht (sv: LIX). */
      levelsOnlyPreliminary: boolean;
      value: number;
      level: string;
      /** null = Formel ohne Ampel (neutral). */
      traffic: TrafficLight | null;
      explanation: string;
      /** Tooltip an der Karte; null = keiner. */
      tooltip: string | null;
    }
  | { kind: "hint"; id: string; title: string; text: string };

/** Karten laut Sprachprofil; leer, wenn der Text keine Wörter enthält. */
export function cardViews(r: AnalysisResult): CardView[] {
  const indices = r.indices;
  if (!indices) return [];
  const profile = profileOf(r);
  return profile.cards.map((card): CardView => {
    if (card.kind === "hint") {
      return {
        kind: "hint",
        id: card.id,
        title: localized(card.title),
        text: localized(card.text),
      };
    }
    const formula = getFormula(profile, card.formula);
    const index = indices[formula.id];
    return {
      kind: "formula",
      id: formula.id,
      title: localized(card.title ?? formula.title),
      preliminary: formula.status === "unverified",
      ratingPreliminary: formula.status === "verified" && formula.ratingStatus === "unverified",
      levelsOnlyPreliminary: formula.trafficStatus === "verified",
      value: index.value,
      level: localized(formula.level(index.value)),
      traffic: index.traffic,
      explanation: localized(card.explanation),
      tooltip: card.tooltip ? localized(card.tooltip) : null,
    };
  });
}

/** Hinweis bei kurzen Texten, ggf. mit dem Zusatz des Sprachprofils. */
export function shortTextNotice(base: string, r: AnalysisResult): string {
  const note = profileOf(r).shortTextNote;
  return note ? `${base} ${localized(note)}` : base;
}

/**
 * Hinweis zur Option „Überschriften und Listen ausschließen“, z. B.
 * „Ohne Überschriften und Listen: 7 Absätze ausgeschlossen (5 Überschriften/Titel, 2 Listenpunkte).“
 */
export function excludedSummary(excluded: ExcludedParagraphs): string {
  const total = excluded.headings + excluded.listItems;
  if (total === 0) return t().excluded.none;
  return t().excluded.summary(total, excluded.headings, excluded.listItems);
}

/** Zeilen der Rohwert-Tabelle (Bezeichnung, Wert) – gemeinsam für Anzeige und Export. */
export function rawValueRows(r: AnalysisResult): [string, string][] {
  const raw = t().raw;
  return [
    [raw.sentences, formatNumber(r.sentences, 0)],
    [raw.words, formatNumber(r.words, 0)],
    [raw.syllables, formatNumber(r.syllables, 0)],
    [raw.characters, formatNumber(r.characters, 0)],
    [raw.asl, formatNumber(r.avgSentenceLength, 1)],
    [raw.asw, formatNumber(r.avgSyllablesPerWord, 2)],
    [raw.longWords, `${formatNumber(r.longWords, 0)} · ${formatPercent(r.longWordShare)}`],
    [
      raw.polysyllables,
      `${formatNumber(r.polysyllables, 0)} · ${formatPercent(r.polysyllableShare)}`,
    ],
    [
      raw.monosyllables,
      `${formatNumber(r.monosyllables, 0)} · ${formatPercent(r.monosyllableShare)}`,
    ],
    [raw.longestSentence, r.longestSentence ? t().words(r.longestSentence.words) : "–"],
  ];
}
