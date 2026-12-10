/*
 * Deutsche Oberflächentexte. Aus diesem Objekt wird der Typ `Messages` abgeleitet;
 * en.ts muss genau dieselben Schlüssel haben (TypeScript meldet Abweichungen).
 *
 * Ganze Zahlen formatiert jede Sprachdatei selbst (für Einzahl/Mehrzahl);
 * Dezimalwerte kommen bereits formatiert als Zeichenkette an.
 */

import type { MetricKey } from "../analysis/compare";

const n = (value: number) => new Intl.NumberFormat("de-DE").format(value);
const plural = (count: number, one: string, other: string) =>
  `${n(count)} ${count === 1 ? one : other}`;

const metrics: Record<MetricKey, string> = {
  fleschAmstad: "Flesch (Amstad)",
  wstf1: "Wiener Sachtextformel 1",
  wstf2: "Wiener Sachtextformel 2",
  wstf3: "Wiener Sachtextformel 3",
  wstf4: "Wiener Sachtextformel 4",
  lix: "LIX",
  sentences: "Sätze",
  words: "Wörter",
  syllables: "Silben",
  characters: "Zeichen",
  avgSentenceLength: "Ø Wörter pro Satz",
  avgSyllablesPerWord: "Ø Silben pro Wort",
  longWordShare: "Anteil langer Wörter (%)",
  polysyllableShare: "Anteil Wörter ≥ 3 Silben (%)",
  monosyllableShare: "Anteil einsilbiger Wörter (%)",
  nominalShare: "Nominalstil (% der Wörter)",
  fillerShare: "Füllwörter (% der Wörter)",
  passiveShare: "Passiv-Verdacht (% der Sätze)",
};

export const de = {
  /** Locale für Intl.NumberFormat und Intl.DateTimeFormat. */
  locale: "de-DE",
  /** Wert des lang-Attributs am <html>-Element. */
  htmlLang: "de",

  /** Feste Texte im HTML (Attribut data-i18n). */
  html: {
    title: "Lesbarkeit",
    sideload:
      "Dieses Add-in läuft nur in Microsoft Word. Bitte über Word öffnen (z. B. mit npm start).",
    scopeLegend: "Analysieren",
    scopeSelection: "Markierung",
    scopeDocument: "Gesamtes Dokument",
    excludeHeadings: "Überschriften und Listen ausschließen",
    analyze: "Analysieren",
    exportHeading: "Ergebnis exportieren",
    exportMarkdown: "Als Markdown kopieren",
    exportText: "Als Text kopieren",
    exportHint:
      "Kopiert die letzte Analyse in die Zwischenablage, mit Vorher-Nachher-Vergleich, wenn ein Ausgangswert gemerkt ist.",
    exportFallback:
      "Die Zwischenablage ist hier nicht erreichbar. Bitte den Text markieren (Strg+A) und kopieren (Strg+C):",
    highlightHeading: "Lange Sätze hervorheben",
    highlightBefore: "Sätze ab",
    highlightAfter: "Wörtern",
    highlightApply: "Im Dokument hervorheben",
    highlightRemove: "Hervorhebungen entfernen",
    highlightHint:
      "Gilt für das gesamte Dokument (gelb), bei aktiver Option ohne Überschriften und Listen. " +
      "Sätze, die schon farbig hervorgehoben sind, werden übersprungen. „Entfernen“ nimmt nur die " +
      "Hervorhebungen dieses Add-ins zurück.",
    footer:
      "Die Indizes messen nur Satz- und Wortlänge. Sie zeigen, wo Sätze oder Wörter auffällig lang " +
      "sind – ein besserer Wert bedeutet nicht automatisch einen besseren Text. Die Analyse läuft " +
      "vollständig lokal; kein Text verlässt das Gerät.",
  },

  percent: (value: string) => `${value} %`,
  /** Anführungszeichen um zitierten Dokumenttext. */
  quote: (text: string) => `„${text}“`,
  scope: { selection: "Markierung", document: "gesamtes Dokument" },
  assessment: { better: "leichter", worse: "schwerer", unchanged: "unverändert" },
  /** Ampel als Wort – die Farbe ist nie das einzige Signal. */
  traffic: { green: "leicht", yellow: "mittel", red: "schwer" },
  trafficLabel: "Ampel",
  fleschBands: {
    veryDifficult: "sehr schwer (wissenschaftlich)",
    difficult: "schwer",
    fairlyDifficult: "mittelschwer",
    standard: "mittel",
    fairlyEasy: "mittelleicht",
    easy: "leicht",
    veryEasy: "sehr leicht",
  },
  lixBands: {
    easy: "leicht",
    medium: "mittel",
    difficult: "schwer",
    veryDifficult: "sehr schwer (Fachtext)",
  },
  schoolGrade: (grade: number) => `≈ Schulstufe ${n(grade)}`,
  metrics,

  cards: {
    flesch: {
      name: "Flesch (Amstad)",
      explanation: "0–100, höher = leichter lesbar. Aus Satzlänge und Silben pro Wort.",
    },
    wstf: {
      name: "Wiener Sachtextformel",
      explanation:
        "Ungefähre Schulstufe, für die der Text geeignet ist (4 = sehr leicht, 15 = sehr schwer).",
    },
    lix: {
      name: "LIX",
      explanation: "Ø Satzlänge + Anteil Wörter mit > 6 Buchstaben. Niedriger = leichter.",
    },
  },

  formulas: {
    lixFormula: "Wörter / Sätze + lange Wörter × 100 / Wörter",
    clamped: (value: string) => `auf den Bereich 0–100 begrenzt: ${value}`,
    detailsSummary: "Details: Formeln und WSTF 2–4",
    legend:
      "MS = Anteil Wörter mit ≥ 3 Silben, SL = ASL = Ø Wörter pro Satz, IW = Anteil Wörter mit > 6 Buchstaben, " +
      "ES = Anteil einsilbiger Wörter (jeweils in Prozent). Eingesetzte Werte sind gerundet. " +
      "WSTF 2–4 sind Varianten der Wiener Sachtextformel mit weniger Größen; maßgeblich ist WSTF 1.",
  },

  raw: {
    heading: "Rohwerte",
    sentences: "Sätze",
    words: "Wörter",
    syllables: "Silben",
    characters: "Zeichen (ohne Leerzeichen)",
    asl: "Ø Wörter pro Satz (ASL)",
    asw: "Ø Silben pro Wort (ASW)",
    longWords: "Wörter mit > 6 Buchstaben (IW)",
    polysyllables: "Wörter mit ≥ 3 Silben (MS)",
    monosyllables: "Einsilbige Wörter (ES)",
    longestSentence: "Längster Satz",
  },

  words: (count: number) => plural(count, "Wort", "Wörter"),
  sentences: (count: number) => plural(count, "Satz", "Sätze"),
  times: (count: number) => `${n(count)}×`,
  /** Titel des Inhaltssteuerelements um einen hervorgehobenen Satz (in Word sichtbar). */
  highlightControlTitle: (words: number) => `Langer Satz (${plural(words, "Wort", "Wörter")})`,

  excluded: {
    none: "Ohne Überschriften und Listen: Es gab keine solchen Absätze.",
    summary: (total: number, headings: number, listItems: number) => {
      const parts: string[] = [];
      if (headings > 0) parts.push(plural(headings, "Überschrift/Titel", "Überschriften/Titel"));
      if (listItems > 0) parts.push(plural(listItems, "Listenpunkt", "Listenpunkte"));
      return `Ohne Überschriften und Listen: ${plural(total, "Absatz", "Absätze")} ausgeschlossen (${parts.join(", ")}).`;
    },
  },

  results: {
    noWords: "Der Text enthält keine Wörter, die sich auswerten lassen.",
    shortText: (words: number, minimum: number) =>
      `Der Text hat nur ${plural(words, "Wort", "Wörter")}. Unter ${n(minimum)} Wörtern ` +
      "sind die Indizes wenig aussagekräftig – ein einzelner Satz verschiebt sie stark.",
    causesHeading: "Wo fällt etwas auf?",
    causesHint: "Ein Klick markiert die Stelle im Dokument (erster Treffer).",
    longestSentences: "Längste Sätze",
    frequentLongWords: "Häufigste lange Wörter",
    noLongWords: "Keine Wörter mit ≥ 3 Silben oder > 6 Buchstaben.",
    markSentence: "Satz im Dokument markieren",
    markWord: "Wort im Dokument markieren",
    longWordInfo: (count: number, syllables: number, letters: number) =>
      `${n(count)}× · ${plural(syllables, "Silbe", "Silben")} · ${plural(letters, "Buchstabe", "Buchstaben")}`,
  },

  style: {
    heading: "Stil-Hinweise",
    hint: "Einfache Heuristiken – sie zeigen Auffälligkeiten, keine Fehler, und können sich irren.",
    clickHint: "Ein Klick auf einen Eintrag markiert die Stelle im Dokument.",
    noMatches: "Keine Fundstellen.",
    nominal: {
      title: "Nominalstil",
      explanation:
        "Substantive auf -ung, -heit, -keit, -ität, -ion, -ismus, -nis (auch im Plural). " +
        "Viele davon machen Texte oft abstrakt – manchmal ist ein Verb anschaulicher.",
    },
    filler: {
      title: "Füllwörter",
      explanation:
        "Wörter wie „eigentlich“, „quasi“, „sozusagen“ (Liste in fillerWords.ts). " +
        "Oft verzichtbar, manchmal aber bewusst gesetzt.",
    },
    passive: {
      title: "Passiv-Verdacht",
      explanation:
        "Sätze mit einer Form von „werden“ und einem mutmaßlichen Partizip II („wird geprüft“). " +
        "Passiv ist nicht falsch – es verschweigt nur oft, wer handelt.",
    },
    wordShare: (share: string, count: number) => `${share} · ${plural(count, "Wort", "Wörter")}`,
    sentenceShare: (count: number, total: number, share: string) =>
      `${n(count)} von ${plural(total, "Satz", "Sätzen")} · ${share}`,
  },

  comparison: {
    heading: "Vorher-Nachher",
    intro:
      "Merken Sie die aktuelle Analyse als Ausgangswert, überarbeiten Sie den Text und analysieren Sie erneut. " +
      "Der Ausgangswert wird mit dem Dokument gespeichert.",
    baselineInfo: (date: string, scope: string, excludesHeadingsAndLists: boolean, words: number) =>
      `Ausgangswert vom ${date} · ${scope}` +
      (excludesHeadingsAndLists ? " ohne Überschriften und Listen" : "") +
      ` · ${plural(words, "Wort", "Wörter")}`,
    exclusionChanged: (baselineExcluded: boolean) =>
      "Achtung: Beim Ausgangswert waren Überschriften und Listen " +
      (baselineExcluded ? "ausgeschlossen" : "eingeschlossen") +
      ", bei der aktuellen Analyse " +
      (baselineExcluded ? "eingeschlossen" : "ausgeschlossen") +
      ". Der Vergleich ist nur bedingt aussagekräftig.",
    scopeChanged: (baselineScope: string) =>
      `Achtung: Der Ausgangswert bezieht sich auf ${baselineScope}, ` +
      "die aktuelle Analyse auf einen anderen Bereich. Der Vergleich ist nur bedingt aussagekräftig.",
    metric: "Kennzahl",
    before: "vorher",
    now: "jetzt",
    delta: "Differenz",
    deltaHint:
      "„leichter“/„schwerer“ bezieht sich nur auf Satz- und Wortlänge. Rohwerte werden nicht bewertet.",
    analyzeAgain: "Analysieren Sie erneut, um mit dem Ausgangswert zu vergleichen.",
    setBaseline: "Als Ausgangswert merken",
    setNewBaseline: "Aktuelle Analyse als neuen Ausgangswert merken",
    clearBaseline: "Ausgangswert verwerfen",
  },

  status: {
    analyzing: "Analysiere …",
    fellBack: "Die Markierung war leer – analysiert wurde das gesamte Dokument.",
    analyzed: (scope: string) => `Analysiert: ${scope}.`,
    readError: (message: string) => `Der Text konnte nicht gelesen werden: ${message}`,
    notFound:
      "Die Stelle wurde im Dokument nicht gefunden – vielleicht wurde der Text inzwischen geändert. Bitte erneut analysieren.",
    selectError: (message: string) => `Die Stelle konnte nicht markiert werden: ${message}`,
    baselineSaved: "Ausgangswert gemerkt. Er bleibt erhalten, wenn Sie das Dokument speichern.",
    baselineSaveError: (message: string) =>
      `Ausgangswert gemerkt, konnte aber nicht im Dokument abgelegt werden: ${message}`,
    baselineCleared: "Ausgangswert verworfen.",
    baselineClearError: (message: string) =>
      `Ausgangswert verworfen, aber nicht aus dem Dokument entfernt: ${message}`,
    invalidMinWords: (min: number, max: number) =>
      `Bitte eine ganze Zahl von ${n(min)} bis ${n(max)} als Wortgrenze eingeben.`,
    highlighting: "Hebe lange Sätze hervor …",
    noLongSentences: (minWords: number) =>
      `Keine Sätze mit ${n(minWords)} oder mehr Wörtern gefunden.`,
    highlighted: (count: number, minWords: number) =>
      `${plural(count, "Satz", "Sätze")} mit ${n(minWords)} oder mehr Wörtern hervorgehoben.`,
    skippedExisting: (count: number) =>
      `${plural(count, "Satz", "Sätze")} übersprungen (schon farbig hervorgehoben).`,
    highlightProblems: (count: number) =>
      `${plural(count, "Satz ließ", "Sätze ließen")} sich nicht markieren.`,
    highlightError: (message: string) => `Die Sätze konnten nicht hervorgehoben werden: ${message}`,
    noHighlightsToRemove: "Es gab keine Hervorhebungen des Add-ins.",
    highlightsRemoved: (count: number) =>
      `Hervorhebung von ${plural(count, "Satz", "Sätzen")} entfernt.`,
    removeError: (message: string) =>
      `Die Hervorhebungen konnten nicht entfernt werden: ${message}`,
    copied: (format: "markdown" | "text") =>
      `Ergebnis als ${format === "markdown" ? "Markdown" : "Text"} in die Zwischenablage kopiert.`,
    copyFailed: "Kopieren nicht möglich – das Ergebnis steht unten zum manuellen Kopieren bereit.",
  },

  export: {
    title: "Lesbarkeitsanalyse",
    analyzedAt: (date: string, scope: string) => `Analysiert am ${date}: ${scope}.`,
    selectionWasEmpty: "(Die Markierung war leer.)",
    shortText: (words: number) =>
      `Hinweis: Der Text hat nur ${plural(words, "Wort", "Wörter")} – die Indizes sind wenig aussagekräftig.`,
    indices: "Indizes",
    index: "Index",
    value: "Wert",
    rating: "Einordnung",
    formulas: "Formeln mit eingesetzten Werten",
    none: "Keine.",
    longWordInfo: (count: number, syllables: number, letters: number) =>
      `(${n(count)}×, ${plural(syllables, "Silbe", "Silben")}, ${plural(letters, "Buchstabe", "Buchstaben")})`,
    hint: "Hinweis",
    share: "Anteil",
    topMatches: "Häufigste Fundstellen",
    shareOfWords: (share: string, count: number) => `${share} der Wörter (${n(count)})`,
    shareOfSentences: (share: string, count: number, total: number) =>
      `${share} der Sätze (${n(count)} von ${n(total)})`,
    baseline: (
      date: string,
      scope: string,
      excludesHeadingsAndLists: boolean,
      words: number,
      start: string
    ) =>
      `Ausgangswert vom ${date}: ${scope}` +
      (excludesHeadingsAndLists ? " ohne Überschriften und Listen" : "") +
      `, ${plural(words, "Wort", "Wörter")}, Textanfang „${start}“.`,
    baselineMismatch:
      "Achtung: Ausgangswert und aktuelle Analyse beziehen sich auf unterschiedliche Textbereiche oder Einstellungen.",
    disclaimer:
      "Die Indizes messen nur Satz- und Wortlänge. Sie zeigen, wo Sätze oder Wörter auffällig lang sind – " +
      "ein besserer Wert bedeutet nicht automatisch einen besseren Text.",
  },
};

export type Messages = typeof de;
