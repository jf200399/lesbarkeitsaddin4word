/*
 * Vorher-Nachher-Vergleich: Ausgangswert anlegen, einlesen und mit einer
 * aktuellen Analyse vergleichen. Rein, ohne Office.js – das Speichern in
 * Office.context.document.settings übernimmt das Task Pane.
 *
 * Annahme (CLAUDE.md): Wer erneut prüft, kennt weder die früheren Werte noch
 * den früheren Text. Der Ausgangswert trägt deshalb Datum, Bereich, Wortzahl
 * und Textanfang mit, und der Vergleich liefert immer vorher, nachher und Differenz.
 */

import type { AnalysisResult } from "./index";

export type AnalysisScope = "selection" | "document";

export const BASELINE_VERSION = 1;

/** Länge des gespeicherten Textanfangs (Zeichen, ohne „…“). */
export const BASELINE_TEXT_START_LENGTH = 80;

export type MetricKey =
  | "fleschAmstad"
  | "wstf1"
  | "wstf2"
  | "wstf3"
  | "wstf4"
  | "lix"
  | "sentences"
  | "words"
  | "syllables"
  | "characters"
  | "avgSentenceLength"
  | "avgSyllablesPerWord"
  | "longWordShare"
  | "polysyllableShare"
  | "monosyllableShare"
  | "nominalShare"
  | "fillerShare"
  | "passiveShare";

interface MetricDefinition {
  key: MetricKey;
  label: string;
  /** Nachkommastellen für Anzeige und Bewertung der Differenz. */
  decimals: number;
  /** Welche Richtung als besser gilt; null = Differenz ohne Wertung (Rohwerte). */
  better: "higher" | "lower" | null;
  get: (result: AnalysisResult) => number | null;
}

/*
 * Bewertung nur bei den Indizes: FRE höher = besser, WSTF und LIX niedriger = besser.
 * Rohwerte bekommen bewusst keine Wertung (siehe Grundsatz „Ehrliche Einordnung“).
 */
export const METRICS: readonly MetricDefinition[] = [
  {
    key: "fleschAmstad",
    label: "Flesch (Amstad)",
    decimals: 1,
    better: "higher",
    get: (r) => r.fleschAmstad?.value ?? null,
  },
  {
    key: "wstf1",
    label: "Wiener Sachtextformel 1",
    decimals: 1,
    better: "lower",
    get: (r) => r.wstf1?.value ?? null,
  },
  {
    key: "wstf2",
    label: "Wiener Sachtextformel 2",
    decimals: 1,
    better: "lower",
    get: (r) => r.wstf2?.value ?? null,
  },
  {
    key: "wstf3",
    label: "Wiener Sachtextformel 3",
    decimals: 1,
    better: "lower",
    get: (r) => r.wstf3?.value ?? null,
  },
  {
    key: "wstf4",
    label: "Wiener Sachtextformel 4",
    decimals: 1,
    better: "lower",
    get: (r) => r.wstf4?.value ?? null,
  },
  { key: "lix", label: "LIX", decimals: 1, better: "lower", get: (r) => r.lix?.value ?? null },
  { key: "sentences", label: "Sätze", decimals: 0, better: null, get: (r) => r.sentences },
  { key: "words", label: "Wörter", decimals: 0, better: null, get: (r) => r.words },
  { key: "syllables", label: "Silben", decimals: 0, better: null, get: (r) => r.syllables },
  { key: "characters", label: "Zeichen", decimals: 0, better: null, get: (r) => r.characters },
  {
    key: "avgSentenceLength",
    label: "Ø Wörter pro Satz",
    decimals: 1,
    better: null,
    get: (r) => r.avgSentenceLength,
  },
  {
    key: "avgSyllablesPerWord",
    label: "Ø Silben pro Wort",
    decimals: 2,
    better: null,
    get: (r) => r.avgSyllablesPerWord,
  },
  {
    key: "longWordShare",
    label: "Anteil langer Wörter (%)",
    decimals: 1,
    better: null,
    get: (r) => r.longWordShare,
  },
  {
    key: "polysyllableShare",
    label: "Anteil Wörter ≥ 3 Silben (%)",
    decimals: 1,
    better: null,
    get: (r) => r.polysyllableShare,
  },
  {
    key: "monosyllableShare",
    label: "Anteil einsilbiger Wörter (%)",
    decimals: 1,
    better: null,
    get: (r) => r.monosyllableShare,
  },
  // Stil-Hinweise: ebenfalls ohne Wertung (Heuristiken)
  {
    key: "nominalShare",
    label: "Nominalstil (% der Wörter)",
    decimals: 1,
    better: null,
    get: (r) => r.style.nominalShare,
  },
  {
    key: "fillerShare",
    label: "Füllwörter (% der Wörter)",
    decimals: 1,
    better: null,
    get: (r) => r.style.fillerShare,
  },
  {
    key: "passiveShare",
    label: "Passiv-Verdacht (% der Sätze)",
    decimals: 1,
    better: null,
    get: (r) => r.style.passiveShare,
  },
];

export interface Baseline {
  version: typeof BASELINE_VERSION;
  /** Zeitpunkt als ISO-8601-Zeichenkette. */
  createdAt: string;
  scope: AnalysisScope;
  /** Anfang des analysierten Textes, damit erkennbar ist, worauf sich der Vergleich bezieht. */
  textStart: string;
  words: number;
  /** Ob Überschriften, Titel und Listenpunkte ausgeschlossen waren (ältere Ausgangswerte: false). */
  excludesHeadingsAndLists: boolean;
  metrics: Record<MetricKey, number | null>;
}

export type Assessment = "better" | "worse" | "unchanged" | null;

export interface ComparisonRow {
  key: MetricKey;
  label: string;
  decimals: number;
  baseline: number | null;
  current: number | null;
  /** current − baseline, auf `decimals` gerundet; null, wenn ein Wert fehlt. */
  delta: number | null;
  /** null bei Rohwerten (keine Wertung) oder fehlenden Werten. */
  assessment: Assessment;
}

export interface Comparison {
  baseline: Baseline;
  /** true, wenn der aktuelle Analysebereich vom Bereich des Ausgangswerts abweicht. */
  scopeChanged: boolean;
  /** true, wenn die Option „Überschriften und Listen ausschließen“ anders gesetzt ist. */
  exclusionChanged: boolean;
  rows: ComparisonRow[];
}

function round(value: number, decimals: number): number {
  const factor = 10 ** decimals;
  // + 0 macht aus −0 eine 0
  return Math.round(value * factor) / factor + 0;
}

/** Textanfang: Leerraum zusammengefasst, an einer Wortgrenze gekürzt, mit „…“ bei Kürzung. */
export function textStart(text: string, maxLength = BASELINE_TEXT_START_LENGTH): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= maxLength) return clean;
  const cut = clean.slice(0, maxLength);
  const lastSpace = cut.lastIndexOf(" ");
  return (lastSpace > maxLength / 2 ? cut.slice(0, lastSpace) : cut) + " …";
}

export function createBaseline(
  result: AnalysisResult,
  scope: AnalysisScope,
  text: string,
  now: Date = new Date(),
  excludesHeadingsAndLists = false
): Baseline {
  const metrics = {} as Record<MetricKey, number | null>;
  for (const metric of METRICS) metrics[metric.key] = metric.get(result);
  return {
    version: BASELINE_VERSION,
    createdAt: now.toISOString(),
    scope,
    textStart: textStart(text),
    words: result.words,
    excludesHeadingsAndLists,
    metrics,
  };
}

/**
 * Prüft einen eingelesenen Wert (z. B. aus den Dokumenteinstellungen).
 * Gibt null zurück, wenn er fehlt, beschädigt ist oder eine andere Formatversion hat.
 */
export function parseBaseline(value: unknown): Baseline | null {
  if (typeof value !== "object" || value === null) return null;
  const b = value as Partial<Baseline>;
  if (b.version !== BASELINE_VERSION) return null;
  if (typeof b.createdAt !== "string" || Number.isNaN(Date.parse(b.createdAt))) return null;
  if (b.scope !== "selection" && b.scope !== "document") return null;
  if (typeof b.textStart !== "string" || typeof b.words !== "number") return null;
  if (typeof b.metrics !== "object" || b.metrics === null) return null;
  // Kennzahlen, die es beim Speichern noch nicht gab, gelten als fehlend (null)
  const metrics = {} as Record<MetricKey, number | null>;
  for (const metric of METRICS) {
    const v = (b.metrics as Record<string, unknown>)[metric.key];
    if (v === undefined || v === null) metrics[metric.key] = null;
    else if (typeof v === "number") metrics[metric.key] = v;
    else return null;
  }
  const excludes = (b as { excludesHeadingsAndLists?: unknown }).excludesHeadingsAndLists;
  if (excludes !== undefined && typeof excludes !== "boolean") return null;
  return { ...(b as Baseline), excludesHeadingsAndLists: excludes ?? false, metrics };
}

export function compareWithBaseline(
  baseline: Baseline,
  current: AnalysisResult,
  currentScope: AnalysisScope,
  currentExcludesHeadingsAndLists = false
): Comparison {
  const rows = METRICS.map((metric): ComparisonRow => {
    const before = baseline.metrics[metric.key];
    const after = metric.get(current);
    const delta = before === null || after === null ? null : round(after - before, metric.decimals);

    let assessment: Assessment = null;
    if (delta !== null && metric.better !== null) {
      if (delta === 0) assessment = "unchanged";
      else if (delta > 0 === (metric.better === "higher")) assessment = "better";
      else assessment = "worse";
    }

    return {
      key: metric.key,
      label: metric.label,
      decimals: metric.decimals,
      baseline: before,
      current: after,
      delta,
      assessment,
    };
  });

  return {
    baseline,
    scopeChanged: baseline.scope !== currentScope,
    exclusionChanged: baseline.excludesHeadingsAndLists !== currentExcludesHeadingsAndLists,
    rows,
  };
}
