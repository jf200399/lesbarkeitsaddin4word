/*
 * Formatierung für die Anzeige im Task Pane. Rein, ohne DOM und Office.js – testbar in Node.
 * Zahlen, Datum und Texte folgen der Oberflächensprache (src/i18n).
 */

import type { AnalysisResult, FleschRating, LixRating, SchoolGradeRating } from "../analysis";
import type { TrafficLight } from "../analysis/formulas";
import type { AnalysisScope, Assessment, MetricKey } from "../analysis/compare";
import { t } from "../i18n";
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

export function metricLabel(key: MetricKey): string {
  return t().metrics[key];
}

export function fleschLabel(rating: FleschRating): string {
  return t().fleschBands[rating.band];
}

export function lixLabel(rating: LixRating): string {
  return t().lixBands[rating.band];
}

export function schoolGradeLabel(rating: SchoolGradeRating): string {
  return t().schoolGrade(rating.grade);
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
  /** Formel mit Variablen. */
  formula: string;
  /** Formel mit eingesetzten (gerundeten) Rohwerten und Ergebnis. */
  substituted: string;
  note?: string;
}

/**
 * Formeln mit eingesetzten Rohwerten für die Details-Ansicht.
 * Koeffizienten und Werte im Zahlenformat der Oberflächensprache.
 * Liefert eine leere Liste, wenn der Text keine Wörter enthält.
 */
export function formulaLines(r: AnalysisResult): FormulaLine[] {
  if (!r.fleschAmstad || !r.wstf1 || !r.wstf2 || !r.wstf3 || !r.wstf4 || !r.lix) return [];

  const m = t();
  /** Koeffizient mit seiner eigenen Zahl an Nachkommastellen. */
  const c = (v: number) => formatNumber(v, (String(v).split(".")[1] ?? "").length);
  const n1 = (v: number) => formatNumber(v, 1);
  const n2 = (v: number) => formatNumber(v, 2);
  const asl = n1(r.avgSentenceLength);
  const ms = n1(r.polysyllableShare);
  const iw = n1(r.longWordShare);
  const es = n1(r.monosyllableShare);

  const flesch = r.fleschAmstad;
  return [
    {
      name: m.metrics.fleschAmstad,
      formula: `${c(180)} − ASL − ${c(58.5)} × ASW`,
      substituted: `${c(180)} − ${asl} − ${c(58.5)} × ${n2(r.avgSyllablesPerWord)} = ${n1(flesch.unclampedValue)}`,
      note:
        flesch.unclampedValue !== flesch.value ? m.formulas.clamped(n1(flesch.value)) : undefined,
    },
    {
      name: m.metrics.wstf1,
      formula: `${c(0.1935)} × MS + ${c(0.1672)} × SL + ${c(0.1297)} × IW − ${c(0.0327)} × ES − ${c(0.875)}`,
      substituted: `${c(0.1935)} × ${ms} + ${c(0.1672)} × ${asl} + ${c(0.1297)} × ${iw} − ${c(0.0327)} × ${es} − ${c(0.875)} = ${n1(r.wstf1.value)}`,
    },
    {
      name: m.metrics.wstf2,
      formula: `${c(0.2007)} × MS + ${c(0.1682)} × SL + ${c(0.1373)} × IW − ${c(2.779)}`,
      substituted: `${c(0.2007)} × ${ms} + ${c(0.1682)} × ${asl} + ${c(0.1373)} × ${iw} − ${c(2.779)} = ${n1(r.wstf2.value)}`,
    },
    {
      name: m.metrics.wstf3,
      formula: `${c(0.2963)} × MS + ${c(0.1905)} × SL − ${c(1.1144)}`,
      substituted: `${c(0.2963)} × ${ms} + ${c(0.1905)} × ${asl} − ${c(1.1144)} = ${n1(r.wstf3.value)}`,
    },
    {
      name: m.metrics.wstf4,
      formula: `${c(0.2744)} × MS + ${c(0.2656)} × SL − ${c(1.693)}`,
      substituted: `${c(0.2744)} × ${ms} + ${c(0.2656)} × ${asl} − ${c(1.693)} = ${n1(r.wstf4.value)}`,
    },
    {
      name: m.metrics.lix,
      formula: m.formulas.lixFormula,
      substituted: `${r.words} / ${r.sentences} + ${r.longWords} × 100 / ${r.words} = ${n1(r.lix.value)}`,
    },
  ];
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
