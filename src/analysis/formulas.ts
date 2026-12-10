/*
 * Lesbarkeitsformeln für deutsche Texte.
 * Alle Funktionen sind rein und arbeiten auf bereits gezählten Rohwerten.
 * Anteile (MS, IW, ES) werden in Prozent (0–100) übergeben.
 */

/** Einordnung eines Indexwertes. */
export interface Rating {
  /** Berechneter Wert (bei Flesch auf 0–100 begrenzt). */
  value: number;
  /** Einordnung als Text, z. B. „mittelschwer“. */
  label: string;
  /**
   * Schwierigkeit 0 (leichteste Stufe) bis 1 (schwerste Stufe), für die farbige Darstellung.
   * Ergibt sich aus der Position der Stufe in der jeweiligen Tabelle.
   * null, wenn für den Index keine Stufen festgelegt sind.
   */
  difficulty: number | null;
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
 * Ordnet einen Wert in Stufen ein. Grenzen sind halboffen: ein Wert genau auf
 * einer Grenze gehört zur Stufe, die dort beginnt.
 * `bands` aufsteigend nach `min` sortiert; `easiestFirst` gibt an, ob die erste Stufe die leichteste ist.
 */
function classify(
  value: number,
  bands: Band[],
  easiestFirst: boolean
): { label: string; difficulty: number } {
  let index = 0;
  for (let i = 0; i < bands.length; i++) {
    if (value >= bands[i].min) index = i;
  }
  const position = index / (bands.length - 1);
  return { label: bands[index].label, difficulty: easiestFirst ? position : 1 - position };
}

/*
 * 1. Flesch-Lesbarkeitsindex, deutsche Fassung
 * Quelle: Amstad, Toni (1978): Wie verständlich sind unsere Zeitungen?
 *         Dissertation, Universität Zürich.
 * FRE_de = 180 − ASL − 58,5 × ASW, begrenzt auf 0–100. Höher = leichter.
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
  return { value, unclampedValue, ...classify(value, FLESCH_BANDS, false) };
}

/*
 * 2. Erste Wiener Sachtextformel
 * Quelle: Bamberger, Richard; Vanecek, Erich (1984): Lesen – Verstehen – Lernen – Schreiben.
 *         Die Schwierigkeitsstufen von Texten in deutscher Sprache. Wien: Jugend und Volk.
 * WSTF1 = 0,1935 × MS + 0,1672 × SL + 0,1297 × IW − 0,0327 × ES − 0,875
 * Ergebnis ≈ Schulstufe (4 = sehr leicht, 15 = sehr schwer). Höher = schwerer.
 *
 * Farbige Stufen sind noch nicht festgelegt (difficulty = null) – offen, siehe CLAUDE.md.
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

/** Einordnung der Wiener Sachtextformeln als ungefähre Schulstufe, ohne farbige Stufe. */
function schoolGrade(value: number): Rating {
  return { value, label: `≈ Schulstufe ${Math.round(value)}`, difficulty: null };
}

/*
 * 3. LIX (Lesbarkeitsindex)
 * Quelle: Björnsson, Carl-Hugo (1968): Läsbarhet. Stockholm: Liber.
 * LIX = (Wörter / Sätze) + (lange Wörter × 100 / Wörter), lange Wörter = mehr als 6 Buchstaben.
 * Höher = schwerer.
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
  return { value, ...classify(value, LIX_BANDS, true) };
}
