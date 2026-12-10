/*
 * Formatierung für die Anzeige im Task Pane. Rein, ohne DOM und Office.js – testbar in Node.
 */

import type { AnalysisResult } from "../analysis";
import type { TrafficLight } from "../analysis/formulas";
import type { ExcludedParagraphs } from "./paragraphs";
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

/** Ampelfarben (gut unterscheidbar, auch auf weißem Grund). */
const TRAFFIC_COLORS: Record<TrafficLight, string> = {
  green: "#107c10",
  yellow: "#e8b100",
  red: "#c50f1f",
};

export function trafficColor(traffic: TrafficLight): string {
  return TRAFFIC_COLORS[traffic];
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

/** Anzahl mit Einzahl/Mehrzahl: „1 Absatz“, „3 Absätze“. */
export function countLabel(count: number, singular: string, plural: string): string {
  return `${formatNumber(count, 0)} ${count === 1 ? singular : plural}`;
}

/**
 * Hinweis zur Option „Überschriften und Listen ausschließen“, z. B.
 * „Ohne Überschriften und Listen: 7 Absätze ausgeschlossen (5 Überschriften/Titel, 2 Listenpunkte).“
 */
export function excludedSummary(excluded: ExcludedParagraphs): string {
  const total = excluded.headings + excluded.listItems;
  if (total === 0) return "Ohne Überschriften und Listen: Es gab keine solchen Absätze.";
  const parts: string[] = [];
  if (excluded.headings > 0)
    parts.push(countLabel(excluded.headings, "Überschrift/Titel", "Überschriften/Titel"));
  if (excluded.listItems > 0)
    parts.push(countLabel(excluded.listItems, "Listenpunkt", "Listenpunkte"));
  return `Ohne Überschriften und Listen: ${countLabel(total, "Absatz", "Absätze")} ausgeschlossen (${parts.join(", ")}).`;
}

/** Zeilen der Rohwert-Tabelle (Bezeichnung, Wert) – gemeinsam für Anzeige und Export. */
export function rawValueRows(r: AnalysisResult): [string, string][] {
  return [
    ["Sätze", formatNumber(r.sentences, 0)],
    ["Wörter", formatNumber(r.words, 0)],
    ["Silben", formatNumber(r.syllables, 0)],
    ["Zeichen (ohne Leerzeichen)", formatNumber(r.characters, 0)],
    ["Ø Wörter pro Satz (ASL)", formatNumber(r.avgSentenceLength, 1)],
    ["Ø Silben pro Wort (ASW)", formatNumber(r.avgSyllablesPerWord, 2)],
    [
      "Wörter mit > 6 Buchstaben (IW)",
      `${formatNumber(r.longWords, 0)} · ${formatPercent(r.longWordShare)}`,
    ],
    [
      "Wörter mit ≥ 3 Silben (MS)",
      `${formatNumber(r.polysyllables, 0)} · ${formatPercent(r.polysyllableShare)}`,
    ],
    [
      "Einsilbige Wörter (ES)",
      `${formatNumber(r.monosyllables, 0)} · ${formatPercent(r.monosyllableShare)}`,
    ],
    [
      "Längster Satz",
      r.longestSentence ? `${formatNumber(r.longestSentence.words, 0)} Wörter` : "–",
    ],
  ];
}

const TRAFFIC_LABELS: Record<TrafficLight, string> = { green: "grün", yellow: "gelb", red: "rot" };

export function trafficLabel(traffic: TrafficLight): string {
  return TRAFFIC_LABELS[traffic];
}
