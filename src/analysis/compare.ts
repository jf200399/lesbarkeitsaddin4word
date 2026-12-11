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
import { DEFAULT_LANGUAGE, getProfile, isLanguageCode } from "./languages";
import type { LanguageCode, LanguageProfile } from "./languages/types";

export type AnalysisScope = "selection" | "document";

export const BASELINE_VERSION = 1;

/** Länge des gespeicherten Textanfangs (Zeichen, ohne „…“). */
export const BASELINE_TEXT_START_LENGTH = 80;

/** Rohwerte und Stil-Kennzahlen, die in jeder Analysesprache gleich sind. */
export type RawMetricKey =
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

/**
 * Schlüssel einer Kennzahl: Formel-ID aus dem Sprachprofil (de: fleschAmstad, wstf1–4, lix)
 * oder ein Rohwert. Die Bezeichnungen liefert die Oberfläche (Profil bzw. src/i18n/).
 */
export type MetricKey = string;

export interface MetricDefinition {
  key: MetricKey;
  /** "index" = Formel aus dem Sprachprofil, "raw" = Rohwert oder Stil-Kennzahl. */
  kind: "index" | "raw";
  /** Nachkommastellen für Anzeige und Bewertung der Differenz. */
  decimals: number;
  /** Welche Richtung als besser gilt; null = Differenz ohne Wertung (Rohwerte). */
  better: "higher" | "lower" | null;
  get: (result: AnalysisResult) => number | null;
}

/*
 * Rohwerte bekommen bewusst keine Wertung (siehe Grundsatz „Ehrliche Einordnung“),
 * Stil-Hinweise ebenfalls nicht (Heuristiken).
 */
const RAW_METRICS: readonly MetricDefinition[] = (
  [
    ["sentences", 0, (r) => r.sentences],
    ["words", 0, (r) => r.words],
    ["syllables", 0, (r) => r.syllables],
    ["characters", 0, (r) => r.characters],
    ["avgSentenceLength", 1, (r) => r.avgSentenceLength],
    ["avgSyllablesPerWord", 2, (r) => r.avgSyllablesPerWord],
    ["longWordShare", 1, (r) => r.longWordShare],
    ["polysyllableShare", 1, (r) => r.polysyllableShare],
    ["monosyllableShare", 1, (r) => r.monosyllableShare],
    ["nominalShare", 1, (r) => r.style.nominalShare],
    ["fillerShare", 1, (r) => r.style.fillerShare],
    ["passiveShare", 1, (r) => r.style.passiveShare],
  ] as [RawMetricKey, number, (r: AnalysisResult) => number][]
).map(([key, decimals, get]) => ({ key, kind: "raw", decimals, better: null, get }));

/**
 * Kennzahlen des Vergleichs für ein Sprachprofil: zuerst alle Formeln des Profils
 * (Bewertung nach Richtung, z. B. Flesch höher = besser, WSTF und LIX niedriger = besser),
 * dann die Rohwerte.
 */
export function metricsFor(profile: LanguageProfile): MetricDefinition[] {
  const indexMetrics = profile.formulas.map((formula): MetricDefinition => ({
    key: formula.id,
    kind: "index",
    decimals: 1,
    better: formula.neutralInComparison ? null : formula.easier,
    // NaN = Formel ohne Wert (sv: OVIX bei kurzen Texten)
    get: (r) => {
      const value = r.indices?.[formula.id]?.value;
      return value === undefined || Number.isNaN(value) ? null : value;
    },
  }));
  return [...indexMetrics, ...RAW_METRICS];
}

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
  /**
   * Analysesprache (Code des Sprachprofils; ältere Ausgangswerte: "de"). Als Zeichenkette,
   * weil ein Dokument einen Code aus einer neueren Version des Add-ins enthalten kann.
   */
  language: string;
  /** Werte je Kennzahl; Formeln unter ihrer ID aus dem Sprachprofil. */
  metrics: Record<MetricKey, number | null>;
}

export type Assessment = "better" | "worse" | "unchanged" | null;

export interface ComparisonRow {
  key: MetricKey;
  kind: "index" | "raw";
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
  /** Analysesprache der aktuellen Analyse; nach ihrem Profil sind die Zeilen gebildet. */
  language: LanguageCode;
  /** true, wenn der aktuelle Analysebereich vom Bereich des Ausgangswerts abweicht. */
  scopeChanged: boolean;
  /** true, wenn die Option „Überschriften und Listen ausschließen“ anders gesetzt ist. */
  exclusionChanged: boolean;
  /** true, wenn der Ausgangswert in einer anderen Analysesprache entstand – dann gibt es keine Zeilen. */
  languageChanged: boolean;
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
  const metrics: Record<MetricKey, number | null> = {};
  for (const metric of metricsFor(getProfile(result.language))) {
    metrics[metric.key] = metric.get(result);
  }
  return {
    version: BASELINE_VERSION,
    createdAt: now.toISOString(),
    scope,
    textStart: textStart(text),
    words: result.words,
    excludesHeadingsAndLists,
    language: result.language,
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
  // Jeder gespeicherte Wert muss eine Zahl oder null sein.
  const metrics: Record<MetricKey, number | null> = {};
  for (const [key, v] of Object.entries(b.metrics as Record<string, unknown>)) {
    if (v === null) metrics[key] = null;
    else if (typeof v === "number") metrics[key] = v;
    else return null;
  }
  // Ausgangswerte ohne Sprachangabe stammen aus der deutschen Analyse.
  const language = (b as { language?: unknown }).language ?? DEFAULT_LANGUAGE;
  if (typeof language !== "string" || language === "") return null;
  // Kennzahlen, die es beim Speichern noch nicht gab, gelten als fehlend (null).
  if (isLanguageCode(language)) {
    for (const metric of metricsFor(getProfile(language))) {
      if (!(metric.key in metrics)) metrics[metric.key] = null;
    }
  }
  const excludes = (b as { excludesHeadingsAndLists?: unknown }).excludesHeadingsAndLists;
  if (excludes !== undefined && typeof excludes !== "boolean") return null;
  return { ...(b as Baseline), excludesHeadingsAndLists: excludes ?? false, language, metrics };
}

export function compareWithBaseline(
  baseline: Baseline,
  current: AnalysisResult,
  currentScope: AnalysisScope,
  currentExcludesHeadingsAndLists = false
): Comparison {
  // Werte aus verschiedenen Analysesprachen sind nicht vergleichbar (andere Formeln, Silbenregeln)
  const languageChanged = baseline.language !== current.language;
  const metrics = languageChanged ? [] : metricsFor(getProfile(current.language));
  const rows = metrics.map((metric): ComparisonRow => {
    const before = baseline.metrics[metric.key] ?? null;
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
      kind: metric.kind,
      decimals: metric.decimals,
      baseline: before,
      current: after,
      delta,
      assessment,
    };
  });

  return {
    baseline,
    language: current.language,
    scopeChanged: baseline.scope !== currentScope,
    exclusionChanged: baseline.excludesHeadingsAndLists !== currentExcludesHeadingsAndLists,
    languageChanged,
    rows,
  };
}
