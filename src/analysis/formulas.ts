/*
 * Lesbarkeitsformeln (Deutsch; Englisch ab Phase 1, siehe Ende der Datei).
 * Alle Funktionen sind rein und arbeiten auf bereits gezählten Rohwerten.
 * Anteile (MS, IW, ES) werden in Prozent (0–100) übergeben.
 */

/** Ampelfarbe: grün = leicht, gelb = mittel, rot = schwer lesbar (nur Satz- und Wortlänge). */
export type TrafficLight = "green" | "yellow" | "red";

/*
 * Einordnungen werden als Schlüssel geliefert, nicht als Text – die Texte stehen
 * in der Oberflächensprache in src/i18n/ (die Analyse kennt keine UI-Sprache).
 */

/** Einordnungsstufen nach Amstad, von schwer nach leicht. */
export type FleschBand =
  | "veryDifficult"
  | "difficult"
  | "fairlyDifficult"
  | "standard"
  | "fairlyEasy"
  | "easy"
  | "veryEasy";

/** Einordnungsstufen des LIX. */
export type LixBand = "easy" | "medium" | "difficult" | "veryDifficult";

/** Einordnung eines Indexwertes. */
export interface Rating {
  /** Berechneter Wert (bei Flesch auf 0–100 begrenzt). */
  value: number;
  /** Ampel für die farbige Darstellung; Grenzwerte siehe CLAUDE.md. */
  traffic: TrafficLight;
}

export interface FleschRating extends Rating {
  /** Wert vor der Begrenzung auf 0–100. */
  unclampedValue: number;
  band: FleschBand;
}

/** Wiener Sachtextformeln: Wert ≈ Schulstufe. */
export interface SchoolGradeRating extends Rating {
  /** Gerundete Schulstufe. */
  grade: number;
}

export interface LixRating extends Rating {
  band: LixBand;
}

interface Band<K extends string> {
  /** Untergrenze (einschließlich). */
  min: number;
  band: K;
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
function bandOf<K extends string>(value: number, bands: Band<K>[]): K {
  let result = bands[0].band;
  for (const band of bands) {
    if (displayed(value) >= band.min) result = band.band;
  }
  return result;
}

/**
 * Ampel aus zwei Grenzwerten (jeweils halboffen, Grenzwert gehört zur Stufe, die dort beginnt).
 * `higherIsEasier`: bei Flesch true (höher = leichter), bei WSTF und LIX false.
 */
export function trafficLight(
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
const FLESCH_BANDS: Band<FleschBand>[] = [
  { min: 0, band: "veryDifficult" }, // sehr schwer (wissenschaftlich)
  { min: 30, band: "difficult" }, // schwer
  { min: 50, band: "fairlyDifficult" }, // mittelschwer
  { min: 60, band: "standard" }, // mittel
  { min: 70, band: "fairlyEasy" }, // mittelleicht
  { min: 80, band: "easy" }, // leicht
  { min: 90, band: "veryEasy" }, // sehr leicht
];

/** Einordnungsstufe nach Amstad für einen (begrenzten) Flesch-Wert. */
export function fleschBand(value: number): FleschBand {
  return bandOf(value, FLESCH_BANDS);
}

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
    band: fleschBand(value),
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
export function wienerSachtextformel1(
  ms: number,
  sl: number,
  iw: number,
  es: number
): SchoolGradeRating {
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
export function wienerSachtextformel2(ms: number, sl: number, iw: number): SchoolGradeRating {
  return schoolGrade(0.2007 * ms + 0.1682 * sl + 0.1373 * iw - 2.779);
}

/** @see wienerSachtextformel1 für die Parameter */
export function wienerSachtextformel3(ms: number, sl: number): SchoolGradeRating {
  return schoolGrade(0.2963 * ms + 0.1905 * sl - 1.1144);
}

/** @see wienerSachtextformel1 für die Parameter */
export function wienerSachtextformel4(ms: number, sl: number): SchoolGradeRating {
  return schoolGrade(0.2744 * ms + 0.2656 * sl - 1.693);
}

/**
 * Einordnung der Wiener Sachtextformeln als ungefähre Schulstufe.
 * Die Ampel gilt für alle vier Formeln gleich, angezeigt wird sie nur bei WSTF1.
 */
function schoolGrade(value: number): SchoolGradeRating {
  return {
    value,
    grade: Math.round(value),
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
const LIX_BANDS: Band<LixBand>[] = [
  { min: -Infinity, band: "easy" }, // leicht
  { min: 40, band: "medium" }, // mittel
  { min: 50, band: "difficult" }, // schwer
  { min: 60, band: "veryDifficult" }, // sehr schwer (Fachtext)
];

/** Einordnungsstufe des LIX. */
export function lixBand(value: number): LixBand {
  return bandOf(value, LIX_BANDS);
}

/**
 * @param asl durchschnittliche Satzlänge (Wörter / Sätze)
 * @param longWordShare Prozentanteil der Wörter mit > 6 Buchstaben
 */
export function lix(asl: number, longWordShare: number): LixRating {
  const value = asl + longWordShare;
  return { value, band: lixBand(value), traffic: trafficLight(value, 40, 50, false) };
}

/*
 * 4. Flesch Reading Ease (Englisch, Originalformel)
 * Quelle: Flesch, Rudolf (1948): A new readability yardstick.
 *         Journal of Applied Psychology 32 (3), S. 221–233.
 * FRE = 206,835 − 1,015 × ASL − 84,6 × ASW. Höher = leichter; begrenzt wird im Sprachprofil (0–100).
 * Einordnungsstufen wie bei Amstad (Amstad hat Fleschs Skala übernommen).
 */
export function fleschReadingEase(asl: number, asw: number): number {
  return 206.835 - 1.015 * asl - 84.6 * asw;
}

/*
 * 5. Flesch-Kincaid Grade Level (Englisch)
 * Quelle: Kincaid, J. Peter; Fishburne, Robert P.; Rogers, Richard L.; Chissom, Brad S. (1975):
 *         Derivation of New Readability Formulas (Automated Readability Index, Fog Count and
 *         Flesch Reading Ease Formula) for Navy Enlisted Personnel. Research Branch Report 8-75,
 *         Naval Technical Training Command, Millington (Tennessee).
 * FKGL = 0,39 × ASL + 11,8 × ASW − 15,59. Ergebnis ≈ US-Klassenstufe. Niedriger = leichter.
 */
export function fleschKincaidGrade(asl: number, asw: number): number {
  return 0.39 * asl + 11.8 * asw - 15.59;
}

/*
 * 6. Coleman-Liau-Index (Englisch, nur Details-Ansicht)
 * Quelle: Coleman, Meri; Liau, T. L. (1975): A computer readability formula designed for
 *         machine scoring. Journal of Applied Psychology 60 (2), S. 283–284.
 * CLI = 0,0588 × L − 0,296 × S − 15,8
 * L = Buchstaben je 100 Wörter, S = Sätze je 100 Wörter. Ergebnis ≈ US-Klassenstufe.
 * Buchstaben = nur Buchstaben der gezählten Wörter (keine Ziffern, Punkte, Apostrophe).
 */
export function colemanLiau(letters: number, words: number, sentences: number): number {
  const l = (letters * 100) / words;
  const s = (sentences * 100) / words;
  return 0.0588 * l - 0.296 * s - 15.8;
}

/*
 * 7. Automated Readability Index (ARI, Englisch, nur Details-Ansicht)
 * Quelle: Senter, R. J.; Smith, E. A. (1967): Automated Readability Index.
 *         AMRL-TR-66-220, Aerospace Medical Research Laboratories, Wright-Patterson AFB (Ohio).
 * ARI = 4,71 × Zeichen / Wörter + 0,5 × Wörter / Sätze − 21,43. Ergebnis ≈ US-Klassenstufe.
 * Abweichung vom Original (bewusst): Das Original-ARI zählt Zeichen einschließlich Ziffern
 * (Anschläge der Schreibmaschine). Wir zählen nur Buchstaben – wie bei Coleman-Liau und in den
 * Fixtures (tests/fixtures/en/README-en.md), weil Zahlen bei uns keine Wörter sind.
 */
export function automatedReadabilityIndex(letters: number, words: number, asl: number): number {
  return (4.71 * letters) / words + 0.5 * asl - 21.43;
}
