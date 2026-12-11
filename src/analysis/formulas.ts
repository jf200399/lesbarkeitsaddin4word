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

/*
 * 8. Flesch-Szigriszt (Índice de perspicuidad, Spanisch)
 * Quelle: Szigriszt Pazos, Francisco (1993): Sistemas predictivos de legibilidad del mensaje
 *         escrito: fórmula de perspicuidad. Dissertation, Universidad Complutense de Madrid.
 * IFSZ = 206,835 − 62,3 × ASW − ASL. Höher = leichter; begrenzt wird im Sprachprofil (0–100).
 * Einordnung nach der INFLESZ-Skala: Barrio-Cantalejo, Inés M. u. a. (2008): Validación de la
 * Escala INFLESZ para evaluar la legibilidad de los textos dirigidos a pacientes.
 * Anales del Sistema Sanitario de Navarra 31 (2), S. 135–152.
 * Stufen: unter 40 muy difícil, 40–55 algo difícil, 55–65 normal, 65–80 bastante fácil,
 * ab 80 muy fácil. Ampel (Roadmap): grün ab 55, gelb 40 bis unter 55, rot unter 40.
 */
export function fleschSzigriszt(asl: number, asw: number): number {
  return 206.835 - 62.3 * asw - asl;
}

/** Stufen der INFLESZ-Skala, von schwer nach leicht. */
export type InfleszBand =
  "veryDifficult" | "somewhatDifficult" | "normal" | "fairlyEasy" | "veryEasy";

const INFLESZ_BANDS: Band<InfleszBand>[] = [
  { min: 0, band: "veryDifficult" }, // muy difícil
  { min: 40, band: "somewhatDifficult" }, // algo difícil
  { min: 55, band: "normal" }, // normal
  { min: 65, band: "fairlyEasy" }, // bastante fácil
  { min: 80, band: "veryEasy" }, // muy fácil
];

/** INFLESZ-Stufe eines (begrenzten) Flesch-Szigriszt-Wertes. */
export function infleszBand(value: number): InfleszBand {
  return bandOf(value, INFLESZ_BANDS);
}

/*
 * 9. Crawford (Spanisch)
 * Quelle: Crawford, Alan N. (1984): A Spanish Language Fry-Type Readability Procedure:
 *         Elementary Level. Bilingual Education Paper Series 7 (8). Los Angeles:
 *         California State University, Evaluation, Dissemination and Assessment Center.
 * Schuljahre = −0,205 × OF + 0,049 × SP − 3,407
 * OF = Sätze je 100 Wörter, SP = Silben je 100 Wörter.
 * Kalibriert an Grundschultexten; Werte außerhalb davon nur grob deutbar (keine Ampel).
 */
export function crawford(sentences: number, words: number, syllables: number): number {
  const of = (sentences * 100) / words;
  const sp = (syllables * 100) / words;
  return -0.205 * of + 0.049 * sp - 3.407;
}

/*
 * 10. Flesch-Vacca (Italienisch)
 * Quelle: Franchina, Valerio; Vacca, Roberto (1986): Adaptation of Flesch readability index on a
 *         bilingual text written by the same author both in Italian and English languages.
 *         Linguaggi 3, S. 47–49.
 * F = 206 − 60 × ASW − ASL (Original: 206 − 0,6 × Silben je 100 Wörter − Wörter je Satz).
 * Höher = leichter; begrenzt wird im Sprachprofil (0–100); Stufen wie Flesch.
 * Achtung: Manche Bibliotheken verwenden für Italienisch fälschlich die russischen
 * Oborneva-Koeffizienten – nicht übernehmen (Roadmap).
 */
export function fleschVacca(asl: number, asw: number): number {
  return 206 - 60 * asw - asl;
}

/*
 * 11. Gulpease (Italienisch)
 * Quelle: Lucisano, Pietro; Piemontese, Maria Emanuela (1988): GULPEASE: una formula per la
 *         predizione della difficoltà dei testi in lingua italiana. Scuola e città 39 (3), S. 110–124.
 * G = 89 + (300 × Sätze − 10 × Buchstaben) / Wörter. Braucht keine Silben. Skala 0–100,
 * höher = leichter. Buchstaben = nur Buchstaben (keine Apostrophe, Ziffern).
 * Einordnung nach Schulbildung der Leser (Interpretationsskala, laut Roadmap noch unverified):
 * unter 80 schwer für Leser mit Grundschulbildung, unter 60 für Leser mit Mittelschulbildung,
 * unter 40 für Leser mit höherer Schulbildung.
 */
export function gulpease(sentences: number, words: number, letters: number): number {
  return 89 + (300 * sentences - 10 * letters) / words;
}

/** Stufen der Gulpease-Interpretationsskala, von schwer nach leicht. */
export type GulpeaseBand =
  "hardForHighSchool" | "easyForHighSchool" | "easyForMiddleSchool" | "easyForElementary";

const GULPEASE_BANDS: Band<GulpeaseBand>[] = [
  { min: 0, band: "hardForHighSchool" }, // unter 40: schwer auch mit höherer Schulbildung
  { min: 40, band: "easyForHighSchool" }, // 40–60: verständlich mit höherer Schulbildung
  { min: 60, band: "easyForMiddleSchool" }, // 60–80: verständlich mit Mittelschulbildung
  { min: 80, band: "easyForElementary" }, // ab 80: verständlich mit Grundschulbildung
];

/** Gulpease-Stufe eines (begrenzten) Wertes. */
export function gulpeaseBand(value: number): GulpeaseBand {
  return bandOf(value, GULPEASE_BANDS);
}

/*
 * 12. Flesch-Douma (Niederländisch)
 * Quelle: Douma, W. H. (1960): De leesbaarheid van landbouwbladen. Een onderzoek naar en een
 *         toepassing van leesbaarheidsformules. Bulletin 17, Afdeling Sociologie en Sociografie,
 *         Landbouwhogeschool Wageningen.
 * F = 206,84 − 0,93 × ASL − 77 × ASW. Höher = leichter; begrenzt wird im Sprachprofil (0–100).
 * Die Konstante wird auch als 206,83 zitiert; beides rundet Fleschs 206,835 (Unterschied
 * innerhalb der Testtoleranz) – 206,84 wie in Roadmap und Fixtures.
 * Interpretationsskala nach Douma (Onze Taal 1977, via DBNL): eigene Stufen, nicht die von Amstad.
 */
export function fleschDouma(asl: number, asw: number): number {
  return 206.84 - 0.93 * asl - 77 * asw;
}

/** Stufen der Douma-Skala, von schwer nach leicht. */
export type DoumaBand =
  "veryDifficult" | "difficult" | "fairlyDifficult" | "normal" | "fairlyEasy" | "easy" | "veryEasy";

const DOUMA_BANDS: Band<DoumaBand>[] = [
  { min: 0, band: "veryDifficult" }, // unter 30: sehr schwer (Universität)
  { min: 30, band: "difficult" }, // 30 bis unter 45
  { min: 45, band: "fairlyDifficult" }, // 45 bis unter 60
  { min: 60, band: "normal" }, // 60 bis unter 70
  { min: 70, band: "fairlyEasy" }, // 70 bis unter 80
  { min: 80, band: "easy" }, // 80 bis unter 90
  { min: 90, band: "veryEasy" }, // ab 90
];

/** Douma-Stufe eines (begrenzten) Wertes. */
export function doumaBand(value: number): DoumaBand {
  return bandOf(value, DOUMA_BANDS);
}

/*
 * 13. Leesindex A nach Brouwer (Niederländisch)
 * Quelle: Brouwer, R. H. M. (1963): Onderzoek naar de leesmoeilijkheden van Nederlands proza.
 *         Pedagogische Studiën 40, S. 454–464.
 * L = 195 − 2 × ASL − 67 × ASW. Höher = leichter; begrenzt wird im Sprachprofil (0–100).
 * Belegt sind nur die Ränder der Interpretationsskala (sehr leicht 80–100, sehr schwer 0–25),
 * deshalb keine Einordnungstexte und keine Ampel (nur Details-Ansicht).
 */
export function brouwer(asl: number, asw: number): number {
  return 195 - 2 * asl - 67 * asw;
}

/*
 * 14. Flesch nach Kandel & Moles (Französisch) – Koeffizienten UNVERIFIED (Roadmap)
 * Quelle: Kandel, Liliane; Moles, Abraham (1958): Application de l'indice de Flesch à la langue
 *         française. Cahiers d'études de radio-télévision 19, S. 253–274.
 * F = 207 − 1,015 × ASL − 73,6 × ASW. Höher = leichter; begrenzt wird im Sprachprofil (0–100);
 * Stufen wie Flesch. Silben hier nach der Konvention der Fixtures (geschriebene Silben inkl.
 * stummem End-e) – zählt die Originalarbeit gesprochene Silben, fallen unsere Werte etwas niedriger aus.
 */
export function kandelMoles(asl: number, asw: number): number {
  return 207 - 1.015 * asl - 73.6 * asw;
}

/*
 * 15. Flesch nach Martins (Portugiesisch, Brasilien) – geprüft (verified)
 * Quelle: Martins, Teresa B. F.; Ghiraldelo, Claudete M.; Nunes, Maria das Graças V.;
 *         Oliveira Jr., Osvaldo N. (1996): Readability Formulas Applied to Textbooks in
 *         Brazilian Portuguese. Notas do ICMSC Nr. 28, Universidade de São Paulo, São Carlos.
 * Die Arbeit verwendet die englische Flesch-Formel (206,835 − 1,015 × ASL − 84,6 × ASW) und
 * addiert 42 Punkte: F = 248,835 − 1,015 × ASL − 84,6 × ASW.
 * Höher = leichter; begrenzt wird im Sprachprofil (0–100).
 * Skala aus derselben Arbeit: 75–100 sehr leicht (1.–4. Schuljahr), 50–75 leicht (5.–8. Schuljahr),
 * 25–50 ziemlich schwer („fairly difficult“: Oberstufe und Studium), 0–25 sehr schwer
 * (wissenschaftliche Texte). Formel und Skala wurden für brasilianisches Portugiesisch entwickelt;
 * für europäisches Portugiesisch gibt es keine eigene.
 */
export function fleschMartins(asl: number, asw: number): number {
  return 248.835 - 1.015 * asl - 84.6 * asw;
}

export type MartinsBand = "veryDifficult" | "fairlyDifficult" | "easy" | "veryEasy";

const MARTINS_BANDS: Band<MartinsBand>[] = [
  { min: 0, band: "veryDifficult" }, // unter 25: sehr schwer (wissenschaftliche Texte)
  { min: 25, band: "fairlyDifficult" }, // 25 bis unter 50: ziemlich schwer (Oberstufe, Studium)
  { min: 50, band: "easy" }, // 50 bis unter 75: leicht (5.–8. Schuljahr)
  { min: 75, band: "veryEasy" }, // ab 75: sehr leicht (1.–4. Schuljahr)
];

/** Martins-Stufe eines (begrenzten) Wertes. */
export function martinsBand(value: number): MartinsBand {
  return bandOf(value, MARTINS_BANDS);
}

/*
 * 16. FOG-PL (Polnisch) – geprüft (verified)
 * Polnische Adaptation des Gunning-Fog-Index: „schwere Wörter“ = mindestens 4 Silben (statt 3
 * wie im Englischen, weil polnische Wörter im Schnitt länger sind).
 * Quelle: polnische Fog-Adaptation der Pracownia Prostej Polszczyzny, Universität Wrocław
 *         (logios.pl, Jasnopis). Grundlage: Gunning, Robert (1952): The Technique of Clear
 *         Writing. New York: McGraw-Hill.
 * FOG-PL = 0,4 × (ASL + 100 × Wörter mit ≥ 4 Silben / Wörter). Niedriger = leichter.
 * Bekannte Abweichung: Das Original zählt die Silben der Grundformen (Nominativ bzw. Infinitiv)
 * und lässt Eigennamen und Konjunktionen weg. Wir zählen die gebeugten Formen, wie sie im Text
 * stehen (ohne Lemmatisierung); unsere Werte liegen daher eher etwas höher.
 * Skala (Bildungsstufe): 1–6 Grundschule, 7–9 Mittelstufe, 10–12 Oberstufe, 13–15 Bachelor,
 * 16–17 Master, 18–21 Promotionsstudium, ab 22 erfordert Promotion.
 */
export function fogPl(asl: number, words: number, fourPlusSyllableWords: number): number {
  return 0.4 * (asl + (words === 0 ? 0 : (100 * fourPlusSyllableWords) / words));
}

export type FogPlBand =
  | "primary"
  | "lowerSecondary"
  | "upperSecondary"
  | "bachelor"
  | "master"
  | "doctoralStudies"
  | "doctorate";

const FOG_PL_BANDS: Band<FogPlBand>[] = [
  { min: -Infinity, band: "primary" }, // unter 7: Grundschule (Skala ab 1)
  { min: 7, band: "lowerSecondary" }, // 7 bis unter 10: Mittelstufe (früher Gymnasium)
  { min: 10, band: "upperSecondary" }, // 10 bis unter 13: Oberstufe
  { min: 13, band: "bachelor" }, // 13 bis unter 16: Bachelorstudium
  { min: 16, band: "master" }, // 16 bis unter 18: Masterstudium
  { min: 18, band: "doctoralStudies" }, // 18 bis unter 22: Promotionsstudium
  { min: 22, band: "doctorate" }, // ab 22: erfordert Promotion
];

/** FOG-PL-Stufe eines Wertes. */
export function fogPlBand(value: number): FogPlBand {
  return bandOf(value, FOG_PL_BANDS);
}

/*
 * 17. Flesch nach Bendová (Tschechisch) – verified (Roadmap)
 * Quelle: Bendová, Klára; Cinková, Silvie (2021): Adaptation of Classic Readability Metrics to
 *         Czech. In: Text, Speech, and Dialogue (TSD 2021), Lecture Notes in Computer Science 12848,
 *         Springer, S. 159–171.
 * F = 206,835 − 1,388 × ASL − 65,090 × ASW. Höher = leichter; begrenzt wird im Sprachprofil
 * (0–100); Stufen wie Flesch.
 */
export function fleschBendova(asl: number, asw: number): number {
  return 206.835 - 1.388 * asl - 65.09 * asw;
}

/*
 * 18. Flesch nach Oborneva (Russisch) – verified (Roadmap)
 * Quelle: Оборнева, И. В. (Oborneva, I. V.) (2006): Автоматизированная оценка сложности учебных
 *         текстов на основе статистических параметров [Automatisierte Bewertung der Schwierigkeit
 *         von Lehrtexten anhand statistischer Parameter]. Dissertation, Moskau.
 * F = 206,835 − 1,3 × ASL − 60,1 × ASW. Höher = leichter; begrenzt wird im Sprachprofil (0–100);
 * Stufen wie Flesch. Achtung: Diese Koeffizienten gelten nur für Russisch (nicht für Italienisch).
 * Formel und Herleitung belegt über Bendová (2021), Journal of Linguistics 72(2), S. 477–487; russisches Original (Oborneva 2006) nicht eingesehen.
 */
export function fleschOborneva(asl: number, asw: number): number {
  return 206.835 - 1.3 * asl - 60.1 * asw;
}

/*
 * 19. LIX-Einordnung für Schwedisch – Einordnung vorläufig (Vorgabe für Phase 10)
 * Quelle: Björnsson, Carl-Hugo (1968): Läsbarhet. Stockholm: Liber. Die Grenzen werden in der
 * Literatur leicht unterschiedlich angegeben; daher im Profil ratingStatus "unverified".
 * Stufen: unter 30 sehr leicht (Kinderbücher), 30–40 leicht (Belletristik), 40–50 mittel
 * (Zeitungstexte), 50–60 schwer (Sach- und Behördentexte), ab 60 sehr schwer (Fachtexte).
 * Die Ampel bleibt wie bei allen Sprachen (grün unter 40, gelb 40 bis unter 50, rot ab 50).
 */
export type LixSvBand = "veryEasy" | "easy" | "medium" | "difficult" | "veryDifficult";

const LIX_SV_BANDS: Band<LixSvBand>[] = [
  { min: -Infinity, band: "veryEasy" },
  { min: 30, band: "easy" },
  { min: 40, band: "medium" },
  { min: 50, band: "difficult" },
  { min: 60, band: "veryDifficult" },
];

/** Schwedische LIX-Stufe eines Wertes. */
export function lixSvBand(value: number): LixSvBand {
  return bandOf(value, LIX_SV_BANDS);
}

/*
 * 20. OVIX (Ordvariationsindex, Schwedisch) – unverified (Formel nicht gegen das Original geprüft)
 * Quelle: Hultman, Tor G.; Westman, Margareta (1977): Gymnasistsvenska. Lund: Liber Läromedel.
 * OVIX = ln(Wörter) / ln(2 − ln(verschiedene Wörter) / ln(Wörter)).
 * Misst die Wortvielfalt, nicht die Satz- oder Wortlänge; höher = vielfältigerer Wortschatz.
 * Rechnerisch nicht definiert, wenn alle Wörter verschieden sind (Nenner ln(1) = 0) oder der
 * Text nur ein Wort hat; dann NaN. Die Mindestlänge für die Anzeige prüft das Sprachprofil.
 */
export function ovix(words: number, wordTypes: number): number {
  if (words < 2 || wordTypes >= words) return NaN;
  return Math.log(words) / Math.log(2 - Math.log(wordTypes) / Math.log(words));
}
