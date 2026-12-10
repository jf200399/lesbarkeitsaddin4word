/*
 * Lesbarkeitsformeln für deutsche Texte.
 * Alle Funktionen sind rein und arbeiten auf bereits gezählten Rohwerten.
 * Anteile (MS, IW, ES) werden in Prozent (0–100) übergeben.
 */

/** Ampelfarbe: grün = leicht, gelb = mittel, rot = schwer lesbar (nur Satz- und Wortlänge). */
export type TrafficLight = "green" | "yellow" | "red";

/** Einordnung eines Indexwertes. */
export interface Rating {
  /** Berechneter Wert (bei Flesch auf 0–100 begrenzt). */
  value: number;
  /** Einordnung als Text, z. B. „mittelschwer“. */
  label: string;
  /** Ampel für die farbige Darstellung; Grenzwerte siehe CLAUDE.md. */
  traffic: TrafficLight;
}

export interface FleschRating extends Rating {
  /** Wert vor der Begrenzung auf 0–100. */
  unclampedValue: number;
}

interface Band {
  /** Untergrenze (einschließlich). */
  min: number;
  label: string;
}

/**
 * Eingeordnet wird der auf eine Nachkommastelle gerundete Wert – also genau der
 * angezeigte. Sonst könnte z. B. 7,96 als „8,0“ angezeigt, aber noch grün eingeordnet werden.
 */
function displayed(value: number): number {
  return Math.round(value * 10) / 10;
}

/**
 * Ordnet einen Wert in Stufen ein. Grenzen sind halboffen: ein Wert genau auf
 * einer Grenze gehört zur Stufe, die dort beginnt. `bands` aufsteigend nach `min` sortiert.
 */
function bandLabel(value: number, bands: Band[]): string {
  let label = bands[0].label;
  for (const band of bands) {
    if (displayed(value) >= band.min) label = band.label;
  }
  return label;
}

/**
 * Ampel aus zwei Grenzwerten (jeweils halboffen, Grenzwert gehört zur Stufe, die dort beginnt).
 * `higherIsEasier`: bei Flesch true (höher = leichter), bei WSTF und LIX false.
 */
function trafficLight(
  value: number,
  yellowFrom: number,
  redFrom: number,
  higherIsEasier: boolean
): TrafficLight {
  const v = displayed(value);
  if (higherIsEasier) {
    // z. B. Flesch: grün ab 60, gelb 50 bis unter 60, rot unter 50
    if (v >= yellowFrom) return "green";
    if (v >= redFrom) return "yellow";
    return "red";
  }
  // z. B. LIX: grün unter 40, gelb 40 bis unter 50, rot ab 50
  if (v < yellowFrom) return "green";
  if (v < redFrom) return "yellow";
  return "red";
}

/*
 * 1. Flesch-Lesbarkeitsindex, deutsche Fassung
 * Quelle: Amstad, Toni (1978): Wie verständlich sind unsere Zeitungen?
 *         Dissertation, Universität Zürich.
 * FRE_de = 180 − ASL − 58,5 × ASW, begrenzt auf 0–100. Höher = leichter.
 * Ampel (Festlegung im Projekt): grün ab 60, gelb 50 bis unter 60, rot unter 50.
 */
const FLESCH_BANDS: Band[] = [
  { min: 0, label: "sehr schwer (wissenschaftlich)" },
  { min: 30, label: "schwer" },
  { min: 50, label: "mittelschwer" },
  { min: 60, label: "mittel" },
  { min: 70, label: "mittelleicht" },
  { min: 80, label: "leicht" },
  { min: 90, label: "sehr leicht" },
];

/**
 * @param asl durchschnittliche Satzlänge (Wörter / Sätze)
 * @param asw durchschnittliche Silben pro Wort (Silben / Wörter)
 */
export function fleschAmstad(asl: number, asw: number): FleschRating {
  const unclampedValue = 180 - asl - 58.5 * asw;
  const value = Math.min(100, Math.max(0, unclampedValue));
  return {
    value,
    unclampedValue,
    label: bandLabel(value, FLESCH_BANDS),
    traffic: trafficLight(value, 60, 50, true),
  };
}

/*
 * 2. Erste Wiener Sachtextformel
 * Quelle: Bamberger, Richard; Vanecek, Erich (1984): Lesen – Verstehen – Lernen – Schreiben.
 *         Die Schwierigkeitsstufen von Texten in deutscher Sprache. Wien: Jugend und Volk.
 * WSTF1 = 0,1935 × MS + 0,1672 × SL + 0,1297 × IW − 0,0327 × ES − 0,875
 * Ergebnis ≈ Schulstufe (4 = sehr leicht, 15 = sehr schwer). Höher = schwerer.
 * Ampel (Festlegung im Projekt): grün unter 8, gelb 8 bis unter 11, rot ab 11.
 */

/**
 * @param ms Prozentanteil der Wörter mit ≥ 3 Silben
 * @param sl mittlere Satzlänge in Wörtern
 * @param iw Prozentanteil der Wörter mit > 6 Buchstaben
 * @param es Prozentanteil einsilbiger Wörter
 */
export function wienerSachtextformel1(ms: number, sl: number, iw: number, es: number): Rating {
  return schoolGrade(0.1935 * ms + 0.1672 * sl + 0.1297 * iw - 0.0327 * es - 0.875);
}

/*
 * Zweite bis vierte Wiener Sachtextformel (gleiche Quelle wie WSTF1).
 * Nur für die Details-Ansicht; WSTF1 ist die Hauptformel.
 * WSTF2 = 0,2007 × MS + 0,1682 × SL + 0,1373 × IW − 2,779
 * WSTF3 = 0,2963 × MS + 0,1905 × SL − 1,1144
 * WSTF4 = 0,2744 × MS + 0,2656 × SL − 1,693
 */

/** @see wienerSachtextformel1 für die Parameter */
export function wienerSachtextformel2(ms: number, sl: number, iw: number): Rating {
  return schoolGrade(0.2007 * ms + 0.1682 * sl + 0.1373 * iw - 2.779);
}

/** @see wienerSachtextformel1 für die Parameter */
export function wienerSachtextformel3(ms: number, sl: number): Rating {
  return schoolGrade(0.2963 * ms + 0.1905 * sl - 1.1144);
}

/** @see wienerSachtextformel1 für die Parameter */
export function wienerSachtextformel4(ms: number, sl: number): Rating {
  return schoolGrade(0.2744 * ms + 0.2656 * sl - 1.693);
}

/**
 * Einordnung der Wiener Sachtextformeln als ungefähre Schulstufe.
 * Die Ampel gilt für alle vier Formeln gleich, angezeigt wird sie nur bei WSTF1.
 */
function schoolGrade(value: number): Rating {
  return {
    value,
    label: `≈ Schulstufe ${Math.round(value)}`,
    traffic: trafficLight(value, 8, 11, false),
  };
}

/*
 * 3. LIX (Lesbarkeitsindex)
 * Quelle: Björnsson, Carl-Hugo (1968): Läsbarhet. Stockholm: Liber.
 * LIX = (Wörter / Sätze) + (lange Wörter × 100 / Wörter), lange Wörter = mehr als 6 Buchstaben.
 * Höher = schwerer.
 * Ampel (Festlegung im Projekt): grün unter 40, gelb 40 bis unter 50, rot ab 50.
 */
const LIX_BANDS: Band[] = [
  { min: -Infinity, label: "leicht" },
  { min: 40, label: "mittel" },
  { min: 50, label: "schwer" },
  { min: 60, label: "sehr schwer (Fachtext)" },
];

/**
 * @param asl durchschnittliche Satzlänge (Wörter / Sätze)
 * @param longWordShare Prozentanteil der Wörter mit > 6 Buchstaben
 */
export function lix(asl: number, longWordShare: number): Rating {
  const value = asl + longWordShare;
  return { value, label: bandLabel(value, LIX_BANDS), traffic: trafficLight(value, 40, 50, false) };
}
