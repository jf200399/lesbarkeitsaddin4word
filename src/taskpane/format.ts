/*
 * Formatierung für die Anzeige im Task Pane. Rein, ohne DOM und Office.js – testbar in Node.
 */

import type { AnalysisResult } from "../analysis";
import type { AnalysisScope, Assessment } from "../analysis/compare";

const MINUS = "−";

/** Zahl im deutschen Format mit fester Anzahl Nachkommastellen. */
export function formatNumber(value: number, decimals: number): string {
  const text = value.toLocaleString("de-DE", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  // Typografisches Minus statt Bindestrich-Minus
  return text.replace(/^-/, MINUS);
}

/** Differenz mit Vorzeichen: „+1,2“, „−0,5“, „±0,0“. */
export function formatDelta(delta: number, decimals: number): string {
  if (delta === 0) return `±${formatNumber(0, decimals)}`;
  return delta > 0 ? `+${formatNumber(delta, decimals)}` : formatNumber(delta, decimals);
}

/** Prozentwert mit einer Nachkommastelle: „44,4 %“. */
export function formatPercent(value: number): string {
  return `${formatNumber(value, 1)} %`;
}

export function scopeLabel(scope: AnalysisScope): string {
  return scope === "selection" ? "Markierung" : "gesamtes Dokument";
}

/** Datum und Uhrzeit: „10.12.2026, 15:30“. */
export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString("de-DE", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function assessmentLabel(assessment: Assessment): string {
  switch (assessment) {
    case "better":
      return "leichter";
    case "worse":
      return "schwerer";
    case "unchanged":
      return "unverändert";
    default:
      return "";
  }
}

/**
 * Farbe für eine Schwierigkeit von 0 (leicht, grün) bis 1 (schwer, rot);
 * null ergibt ein neutrales Grau (keine Stufen festgelegt).
 */
export function difficultyColor(difficulty: number | null): string {
  if (difficulty === null) return "hsl(0, 0%, 60%)";
  const hue = Math.round(130 * (1 - Math.min(1, Math.max(0, difficulty))));
  return `hsl(${hue}, 65%, 42%)`;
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
 * Liefert eine leere Liste, wenn der Text keine Wörter enthält.
 */
export function formulaLines(r: AnalysisResult): FormulaLine[] {
  if (!r.fleschAmstad || !r.wstf1 || !r.wstf2 || !r.wstf3 || !r.wstf4 || !r.lix) return [];

  const n1 = (v: number) => formatNumber(v, 1);
  const n2 = (v: number) => formatNumber(v, 2);
  const asl = n1(r.avgSentenceLength);
  const ms = n1(r.polysyllableShare);
  const iw = n1(r.longWordShare);
  const es = n1(r.monosyllableShare);

  const flesch = r.fleschAmstad;
  return [
    {
      name: "Flesch (Amstad)",
      formula: "180 − ASL − 58,5 × ASW",
      substituted: `180 − ${asl} − 58,5 × ${n2(r.avgSyllablesPerWord)} = ${n1(flesch.unclampedValue)}`,
      note:
        flesch.unclampedValue !== flesch.value
          ? `auf den Bereich 0–100 begrenzt: ${n1(flesch.value)}`
          : undefined,
    },
    {
      name: "Wiener Sachtextformel 1",
      formula: "0,1935 × MS + 0,1672 × SL + 0,1297 × IW − 0,0327 × ES − 0,875",
      substituted: `0,1935 × ${ms} + 0,1672 × ${asl} + 0,1297 × ${iw} − 0,0327 × ${es} − 0,875 = ${n1(r.wstf1.value)}`,
    },
    {
      name: "Wiener Sachtextformel 2",
      formula: "0,2007 × MS + 0,1682 × SL + 0,1373 × IW − 2,779",
      substituted: `0,2007 × ${ms} + 0,1682 × ${asl} + 0,1373 × ${iw} − 2,779 = ${n1(r.wstf2.value)}`,
    },
    {
      name: "Wiener Sachtextformel 3",
      formula: "0,2963 × MS + 0,1905 × SL − 1,1144",
      substituted: `0,2963 × ${ms} + 0,1905 × ${asl} − 1,1144 = ${n1(r.wstf3.value)}`,
    },
    {
      name: "Wiener Sachtextformel 4",
      formula: "0,2744 × MS + 0,2656 × SL − 1,693",
      substituted: `0,2744 × ${ms} + 0,2656 × ${asl} − 1,693 = ${n1(r.wstf4.value)}`,
    },
    {
      name: "LIX",
      formula: "Wörter / Sätze + lange Wörter × 100 / Wörter",
      substituted: `${r.words} / ${r.sentences} + ${r.longWords} × 100 / ${r.words} = ${n1(r.lix.value)}`,
    },
  ];
}
