/*
 * Texte der Seiten auf GitHub Pages in beiden Oberflächensprachen.
 * Formeln, Wortlisten und Abkürzungen kommen aus den Sprachprofilen (pages.ts); hier steht nur,
 * was das Profil nicht als Daten enthält: Fließtext der Startseite, Beschreibung der
 * Silbenzählung und bekannte Grenzen je Sprache. Die Texte sind vertrauenswürdiges HTML.
 * Bei Änderungen an Funktionen oder Installation auch README.md nachziehen.
 */

import type { LanguageCode, LocalizedText, UiLanguage } from "../analysis/languages/types";

export const REPO_URL = "https://github.com/jf200399/lesbarkeitsaddin4word";
export const IMPRESSUM_URL = "https://www.teamworkblog.de/p/impressum.html";

const MS_LEARN = "https://learn.microsoft.com";
const OFFICE_DOCS = "office/dev/add-ins";

/**
 * Offizielle Dokumentation zu Office-Add-ins und Obsidian-Plugins (Abschnitte „Was ist …?“).
 * Geprüft am 11.12.2026; die Obsidian-Hilfe zur Plugin-Sicherheit gibt es auch auf Deutsch.
 */
export function docLinks(ui: UiLanguage) {
  const ms = (path: string) =>
    `${MS_LEARN}/${ui === "de" ? "de-de" : "en-us"}/${OFFICE_DOCS}/${path}`;
  return {
    officeOverview: ms("overview/office-add-ins"),
    officeSecurity: ms("concepts/privacy-and-security"),
    officeRuntimes: ms("testing/runtimes"),
    officePermissions: ms(
      "develop/requesting-permissions-for-api-use-in-content-and-task-pane-add-ins"
    ),
    wordTutorial: ms("tutorials/word-tutorial"),
    wordQuickstart: ms("quickstarts/word-quickstart-yo"),
    obsidianPluginSecurity:
      ui === "de"
        ? "https://obsidian.md/de/help/plugin-security"
        : "https://obsidian.md/help/plugin-security",
    obsidianCommunityPlugins: "https://obsidian.md/help/community-plugins",
    obsidianDevDocs: "https://docs.obsidian.md/Home",
    obsidianTutorial: "https://docs.obsidian.md/Plugins/Getting+started/Build+a+plugin",
  };
}

/** Alle externen Links der Seiten (für den Test: nur diese sind erlaubt). */
export const EXTERNAL_LINKS: readonly string[] = [
  REPO_URL,
  IMPRESSUM_URL,
  ...Object.values(docLinks("de")),
  ...Object.values(docLinks("en")),
];

/** Feste Texte der Seiten (Navigation, Überschriften, Tabellenköpfe). */
export const UI = {
  de: {
    locale: "de-DE",
    title: "Lesbarkeit – Add-in für Microsoft Word",
    subtitle: "Add-in für Microsoft Word",
    description:
      "Add-in für Microsoft Word, das die Lesbarkeit eines Textes mit offengelegten Formeln berechnet. Läuft vollständig lokal.",
    otherLanguage: "English",
    backToIndex: "← Zur Startseite",
    obsidianTitle: "Lesbarkeit für Obsidian",
    obsidianSubtitle: "Plugin für Obsidian (Windows und macOS)",
    obsidianDescription:
      "Plugin für Obsidian, das die Lesbarkeit einer Notiz mit offengelegten Formeln berechnet: Download und Installationsanleitung.",
    languagePageTitle: (name: string) => `Regeln für ${name}`,
    languagePageDescription: (name: string) =>
      `Formeln, Silbenzählung, Abkürzungen, Stil-Listen und Testtexte des Lesbarkeits-Add-ins für ${name}.`,
    languagePageIntro:
      "Diese Seite zeigt, wie das Add-in Texte in dieser Sprache auswertet: Formeln mit Quellen, Zählregeln, Abkürzungen, alle Wortlisten der Stil-Hinweise und die Testtexte mit ihren Referenzwerten. Sie wird beim Build aus dem Programmcode erzeugt und ist damit immer auf dem Stand des Add-ins.",
    contents: "Inhalt",
    sections: {
      formulas: "Kennzahlen und Formeln",
      counting: "Wie gezählt wird",
      abbreviations: "Abkürzungen",
      style: "Stil-Hinweise",
      fixtures: "Testtexte",
    },
    card: "Karte im Ergebnis",
    detailsOnly: "nur in den Details",
    hintCard: "Hinweiskarte (ohne Wert)",
    formula: "Formel",
    source: "Quelle",
    status: "Status",
    verified: "Quelle geprüft",
    unverified: "vorläufig (gegen die Quelle noch nicht geprüft)",
    ratingUnverified: "Quelle der Formel geprüft; Einordnung und Ampel vorläufig",
    levelsUnverified: "Quelle der Formel und Ampel geprüft; Einordnung vorläufig",
    range: "Wertebereich",
    clampText: (min: string, max: string) => `auf ${min}–${max} begrenzt`,
    noClamp: "nicht begrenzt",
    direction: "Richtung",
    higherEasier: "höher = leichter",
    lowerEasier: "niedriger = leichter",
    neutral: "ohne Wertung (im Vorher-Nachher-Vergleich neutral)",
    traffic: "Ampel",
    noTraffic: "keine Ampel",
    trafficHigher: (lo: string, hi: string) =>
      `grün ab ${hi}, gelb ${lo} bis unter ${hi}, rot unter ${lo}`,
    trafficLower: (lo: string, hi: string) =>
      `grün unter ${lo}, gelb ${lo} bis unter ${hi}, rot ab ${hi}`,
    levels: "Einordnung",
    levelExample: (v: string, text: string) => `z. B. Wert ${v}: „${text}“`,
    levelFrom: (v: string) => `ab ${v}`,
    levelBelow: (v: string) => `unter ${v}`,
    levelBetween: (a: string, b: string) => `${a} bis unter ${b}`,
    explanation: "Erklärung im Add-in",
    tooltip: "Hinweis an der Karte",
    legend: "Größen in den Formeln",
    shortText: "Kurze Texte",
    shortTextBase:
      "Unter 100 Wörtern weist das Add-in darauf hin, dass die Indizes wenig aussagekräftig sind.",
    words: "Wörter",
    wordsText:
      "Ein Wort ist eine Folge von Buchstaben. Bindestrich-Wörter zählen als ein Wort; Zahlen, URLs und E-Mail-Adressen zählen nicht. Ein Wort ist lang, wenn es mehr als 6 Buchstaben hat.",
    apostropheJoins: "Ein Apostroph gehört zum Wort.",
    apostropheSplits:
      "Ein Apostroph trennt (Elision): Der Teil bis zum Apostroph ist ein eigenes Wort.",
    sentences: "Sätze",
    sentencesText:
      "Ein Satz endet an . ! ? … vor einem Großbuchstaben oder am Textende, außerdem an Absatz- und Zeilenumbrüchen. Einzelbuchstaben mit Punkt (Initialen) beenden keinen Satz.",
    openingQuotes: "Öffnende Zeichen vor einem Satzanfang",
    closingQuotes: "Schließende Zeichen nach einem Satzende",
    ordinalOn:
      "Eine Zahl mit höchstens drei Ziffern vor einem Punkt ist eine Ordnungszahl und beendet keinen Satz („am 3. Oktober“); Jahreszahlen schon.",
    ordinalOff: "Zahl und Punkt beenden einen Satz nur vor einem Großbuchstaben.",
    dialogueDashOn:
      "Ein Gedankenstrich vor wörtlicher Rede darf zwischen Satzende und nächstem Satz stehen.",
    syllables: "Silben",
    limits: "Bekannte Grenzen",
    abbreviationsIntro:
      "Diese Abkürzungen zählen in genau dieser Schreibweise als ein Wort mit fester Silbenzahl. Nachgestellte Abkürzungen beenden einen Satz, wenn ein Großbuchstabe folgt; alle anderen nie.",
    abbreviation: "Abkürzung",
    syllablesCol: "Silben",
    kind: "Art",
    trailing: "nachgestellt",
    leading: "beendet keinen Satz",
    noAbbreviationWords: "Keine.",
    otherAbbreviations:
      "Weitere Abkürzungen, die keinen Satz beenden (ihre Teile zählen als eigene Wörter)",
    styleIntro:
      "Die Stil-Hinweise sind einfache Heuristiken. Sie zeigen Auffälligkeiten, keine Fehler. Hier stehen alle Listen, mit denen das Add-in arbeitet.",
    nominal: "Nominalstil",
    nominalEndings: "Endungen",
    nominalMinLength: (n: number) => `Mindestlänge: ${n} Buchstaben.`,
    nominalCapitalized: "Nur großgeschriebene Wörter zählen.",
    nominalAnyCase: "Groß- und Kleinschreibung egal.",
    nominalExceptions: "Ausnahmen",
    nominalConditional: "Bedingt (nur im Plural oder direkt nach einem Begleiter)",
    nominalConditionalPlural: "Plural-Endungen",
    nominalConditionalDeterminers: "Begleiter",
    filler: "Füllwörter",
    fillerWords: "Einzelne Wörter",
    fillerPhrases: "Mehrwort-Füller (zählen als ein Füllwort)",
    fillerNotBefore: "Zählt nicht vor",
    fillerNotAfter: "Zählt nicht nach",
    fillerWordsNotAfter: "Einzelnes Füllwort zählt nicht direkt nach",
    fillerPhrasesNotAfter: "Mehrwort-Füller zählt nicht direkt nach",
    fillerPhrasesNotInSentenceWith: "Zählt nicht, wenn im selben Satz eines davon steht",
    fillerNotBeforeNumber: "Zählt nicht, wenn direkt eine Zahl folgt",
    passive: "Passiv-Verdacht",
    passiveClauses: "Geprüft wird je Teilsatz. Teilsätze trennen Komma, Semikolon und",
    passiveWholeSentence: "Geprüft wird der ganze Satz.",
    passiveNote: "Hinweis im Add-in",
    secondary: "Weitere Zeile",
    count: (n: number) => `${n} Einträge`,
    fixturesIntro:
      "Die Testtexte liegen im Projekt unter tests/fixtures. Die Referenzwerte wurden unabhängig vom Add-in von Hand bzw. mit eigenen Skripten gezählt; die automatischen Tests prüfen bei jedem Build, dass das Add-in sie trifft (Zählwerte exakt, Indizes und Durchschnitte auf ±0,05).",
    fixtureText: "Text",
    value: "Wert",
    expected: "Referenz",
    computed: "Add-in",
    match: "passt",
    sentenceWords: "Wörter je Satz",
    ovixBelowMinimum:
      "nachgerechnet: Unter 100 Wörtern zeigt das Add-in keinen OVIX-Wert, die Formel rechnet aber gleich.",
    syllablesPerWord: "Silben je Wort",
    word: "Wort",
    rows: {
      sentences: "Sätze",
      words: "Wörter",
      syllables: "Silben",
      letters: "Buchstaben",
      longWords: "lange Wörter (> 6 Buchstaben)",
      polysyllabicWords: "Wörter mit ≥ 3 Silben",
      monosyllabicWords: "einsilbige Wörter",
      zeroSyllableWords: "Wörter ohne Silbe",
      avgSentenceLength: "Ø Wörter je Satz (ASL)",
      avgSyllablesPerWord: "Ø Silben je Wort (ASW)",
      MS: "MS (% Wörter mit ≥ 3 Silben)",
      IW: "IW (% Wörter mit > 6 Buchstaben)",
      ES: "ES (% einsilbige Wörter)",
      wordsWith4PlusSyllables: "Wörter mit ≥ 4 Silben",
      types: "verschiedene Wörter",
      raw: (name: string) => `${name}, unbegrenzt`,
    },
    languageTable: "Sprache des Textes",
    indicesCol: "Indizes",
    inDetails: "in den Details",
    preliminary: "vorläufig",
    footer: `Ein Test, der zeigen soll, was mit KI geht. Die Software wurde nicht von Menschen geprüft; Einsatz auf eigene Gefahr. Das Add-in ändert keine Texte.<br />Quellcode auf <a href="${REPO_URL}">GitHub</a> · <a href="${IMPRESSUM_URL}">Impressum</a> (Teamworkblog)`,
  },
  en: {
    locale: "en-US",
    title: "Readability – add-in for Microsoft Word",
    subtitle: "Add-in for Microsoft Word",
    description:
      "Add-in for Microsoft Word that computes the readability of a text with disclosed formulas. Runs entirely locally.",
    otherLanguage: "Deutsch",
    backToIndex: "← Back to the start page",
    obsidianTitle: "Lesbarkeit for Obsidian",
    obsidianSubtitle: "Plugin for Obsidian (Windows and macOS)",
    obsidianDescription:
      "Plugin for Obsidian that computes the readability of a note with disclosed formulas: download and installation guide.",
    languagePageTitle: (name: string) => `Rules for ${name}`,
    languagePageDescription: (name: string) =>
      `Formulas, syllable counting, abbreviations, style lists and test texts of the readability add-in for ${name}.`,
    languagePageIntro:
      "This page shows how the add-in evaluates texts in this language: formulas with sources, counting rules, abbreviations, all word lists of the style hints, and the test texts with their reference values. It is generated from the program code at build time, so it always matches the add-in.",
    contents: "Contents",
    sections: {
      formulas: "Indices and formulas",
      counting: "How counting works",
      abbreviations: "Abbreviations",
      style: "Style hints",
      fixtures: "Test texts",
    },
    card: "Card in the results",
    detailsOnly: "details only",
    hintCard: "Note card (no value)",
    formula: "Formula",
    source: "Source",
    status: "Status",
    verified: "source verified",
    unverified: "preliminary (not yet checked against the source)",
    ratingUnverified: "Formula source verified; rating and traffic light preliminary",
    levelsUnverified: "Formula source and traffic light verified; rating preliminary",
    range: "Range",
    clampText: (min: string, max: string) => `limited to ${min}–${max}`,
    noClamp: "not limited",
    direction: "Direction",
    higherEasier: "higher = easier",
    lowerEasier: "lower = easier",
    neutral: "not rated (neutral in the before/after comparison)",
    traffic: "Traffic light",
    noTraffic: "no traffic light",
    trafficHigher: (lo: string, hi: string) =>
      `green from ${hi}, yellow ${lo} to under ${hi}, red under ${lo}`,
    trafficLower: (lo: string, hi: string) =>
      `green under ${lo}, yellow ${lo} to under ${hi}, red from ${hi}`,
    levels: "Rating",
    levelExample: (v: string, text: string) => `e.g. value ${v}: “${text}”`,
    levelFrom: (v: string) => `from ${v}`,
    levelBelow: (v: string) => `under ${v}`,
    levelBetween: (a: string, b: string) => `${a} to under ${b}`,
    explanation: "Explanation in the add-in",
    tooltip: "Note on the card",
    legend: "Variables in the formulas",
    shortText: "Short texts",
    shortTextBase: "Below 100 words the add-in notes that the indices are not very meaningful.",
    words: "Words",
    wordsText:
      "A word is a sequence of letters. Hyphenated words count as one word; numbers, URLs and e-mail addresses do not count. A word is long if it has more than 6 letters.",
    apostropheJoins: "An apostrophe belongs to the word.",
    apostropheSplits:
      "An apostrophe splits (elision): the part up to the apostrophe is a word of its own.",
    sentences: "Sentences",
    sentencesText:
      "A sentence ends at . ! ? … before a capital letter or at the end of the text, and at paragraph and line breaks. Single letters with a period (initials) do not end a sentence.",
    openingQuotes: "Opening characters before a sentence start",
    closingQuotes: "Closing characters after a sentence end",
    ordinalOn:
      "A number with at most three digits before a period is an ordinal and does not end a sentence (“am 3. Oktober”); years do.",
    ordinalOff: "A number and a period end a sentence only before a capital letter.",
    dialogueDashOn:
      "A dash before direct speech may stand between the end of one sentence and the next.",
    syllables: "Syllables",
    limits: "Known limits",
    abbreviationsIntro:
      "These abbreviations count, in exactly this spelling, as one word with a fixed number of syllables. Trailing abbreviations end a sentence if a capital letter follows; all others never do.",
    abbreviation: "Abbreviation",
    syllablesCol: "Syllables",
    kind: "Kind",
    trailing: "trailing",
    leading: "never ends a sentence",
    noAbbreviationWords: "None.",
    otherAbbreviations:
      "Further abbreviations that do not end a sentence (their parts count as separate words)",
    styleIntro:
      "The style hints are simple heuristics. They point out patterns, not errors. This section lists every word list the add-in uses.",
    nominal: "Nominal style",
    nominalEndings: "Endings",
    nominalMinLength: (n: number) => `Minimum length: ${n} letters.`,
    nominalCapitalized: "Only capitalized words count.",
    nominalAnyCase: "Upper or lower case does not matter.",
    nominalExceptions: "Exceptions",
    nominalConditional: "Conditional (only in the plural or directly after a determiner)",
    nominalConditionalPlural: "Plural endings",
    nominalConditionalDeterminers: "Determiners",
    filler: "Filler words",
    fillerWords: "Single words",
    fillerPhrases: "Multi-word fillers (count as one filler)",
    fillerNotBefore: "Does not count before",
    fillerNotAfter: "Does not count after",
    fillerWordsNotAfter: "A single filler does not count directly after",
    fillerPhrasesNotAfter: "A multi-word filler does not count directly after",
    fillerPhrasesNotInSentenceWith: "Does not count if one of these is in the same sentence",
    fillerNotBeforeNumber: "Does not count if a number follows directly",
    passive: "Possible passive",
    passiveClauses: "Checked per clause. Clauses are split at commas, semicolons and",
    passiveWholeSentence: "Checked per sentence.",
    passiveNote: "Note in the add-in",
    secondary: "Additional line",
    count: (n: number) => `${n} entries`,
    fixturesIntro:
      "The test texts are in the project under tests/fixtures. The reference values were counted independently of the add-in, by hand or with separate scripts; the automated tests check on every build that the add-in matches them (counts exactly, indices and averages within ±0.05).",
    fixtureText: "Text",
    value: "Value",
    expected: "Reference",
    computed: "Add-in",
    match: "match",
    sentenceWords: "Words per sentence",
    ovixBelowMinimum:
      "recalculated: below 100 words the add-in shows no OVIX value, but the formula is the same.",
    syllablesPerWord: "Syllables per word",
    word: "Word",
    rows: {
      sentences: "Sentences",
      words: "Words",
      syllables: "Syllables",
      letters: "Letters",
      longWords: "long words (> 6 letters)",
      polysyllabicWords: "words with ≥ 3 syllables",
      monosyllabicWords: "one-syllable words",
      zeroSyllableWords: "words without a syllable",
      avgSentenceLength: "avg. words per sentence (ASL)",
      avgSyllablesPerWord: "avg. syllables per word (ASW)",
      MS: "MS (% words with ≥ 3 syllables)",
      IW: "IW (% words with > 6 letters)",
      ES: "ES (% one-syllable words)",
      wordsWith4PlusSyllables: "words with ≥ 4 syllables",
      types: "different words",
      raw: (name: string) => `${name}, unlimited`,
    },
    languageTable: "Language of the text",
    indicesCol: "Indices",
    inDetails: "in the details",
    preliminary: "preliminary",
    footer: `A test meant to show what is possible with AI. The software has not been reviewed by humans; use at your own risk. The add-in does not change any text.<br />Source code on <a href="${REPO_URL}">GitHub</a> · <a href="${IMPRESSUM_URL}" hreflang="de">Legal notice (Impressum)</a> (Teamworkblog, in German)`,
  },
} as const;

export type SiteText = (typeof UI)[UiLanguage];

/** Silbenzählung und bekannte Grenzen je Analysesprache (HTML). */
export const LANGUAGE_NOTES: Record<
  LanguageCode,
  { syllables: LocalizedText; limits: LocalizedText[] }
> = {
  de: {
    syllables: {
      de: "Bindestrich-Wörter werden an den Bindestrichen geteilt. Jeder Teil wird mit den Silbentrennmustern der reformierten Rechtschreibung getrennt (Paket <code>hyphen</code>, <code>de-1996</code>). In jedem Segment zählen die Vokalgruppen (a e i o u ä ö ü y); die Paare ei, ai, au, eu, äu, ie, aa, ee, oo zählen als eine Gruppe, jeder andere Vokal einzeln. Jedes Segment zählt mindestens eine Silbe. Eine Ausnahmeliste hat Vorrang (z. B. „Idee“ = 3).",
      en: "Hyphenated words are split at the hyphens. Each part is hyphenated with the patterns of the reformed German spelling (package <code>hyphen</code>, <code>de-1996</code>). In each segment the vowel groups count (a e i o u ä ö ü y); the pairs ei, ai, au, eu, äu, ie, aa, ee, oo count as one group, every other vowel separately. Each segment counts at least one syllable. An exception list takes precedence (e.g. “Idee” = 3).",
    },
    limits: [
      {
        de: "Steht eine vorangestellte Abkürzung (z. B. „Dr.“) am echten Satzende, wird der Satz mit dem nächsten zusammengezogen.",
        en: "If a leading abbreviation (e.g. “Dr.”) stands at the real end of a sentence, the sentence is merged with the next one.",
      },
      {
        de: "„S.“ (Seite) fehlt bewusst in der Liste, weil es mit Initialen kollidiert („Herr S. Müller“).",
        en: "“S.” (page) is deliberately not in the list because it collides with initials (“Herr S. Müller”).",
      },
      {
        de: "Passiv: Partizipien wie „vergessen“, „erhalten“, „empfangen“ werden nicht erkannt (gleich dem Infinitiv); finite Formen wie „erzählt“ können Fehltreffer geben. Zustandspassiv („ist gebaut“) zählt nicht.",
        en: "Passive: participles like “vergessen”, “erhalten”, “empfangen” are not detected (same as the infinitive); finite forms like “erzählt” can cause false hits. The statal passive (“ist gebaut”) does not count.",
      },
    ],
  },
  en: {
    syllables: {
      de: "Gezählt werden gesprochene Silben wie im Wörterbuch. Bindestrich-Teile einzeln; Trennmuster <code>en-us</code>, je Segment Vokalgruppen. y ist Vokal, außer vor einem Vokal; u nach q bzw. nach g vor Vokal zählt nicht. ia, io, iu, ua zählen doppelt (radio), außer i nach c, g, s, t, x (nation). Stummes End-e zählt nicht, außer -le nach Konsonant (table). -ed nur nach t/d eine Silbe (wanted), -es nur nach Zischlauten oder Konsonant + l (boxes, tables). Eine Ausnahmeliste hat Vorrang.",
      en: "Spoken syllables are counted, as in the dictionary. Hyphenated parts separately; hyphenation patterns <code>en-us</code>, vowel groups per segment. y is a vowel except before a vowel; u after q, or after g before a vowel, does not count. ia, io, iu, ua count twice (radio), except i after c, g, s, t, x (nation). A silent final e does not count, except -le after a consonant (table). -ed is a syllable only after t/d (wanted), -es only after sibilants or consonant + l (boxes, tables). An exception list takes precedence.",
    },
    limits: [
      {
        de: "Steht eine vorangestellte Abkürzung am Satzende („… on Main St. The next day …“), wird der Satz nicht getrennt.",
        en: "If a leading abbreviation stands at the end of a sentence (“… on Main St. The next day …”), the sentence is not split.",
      },
      {
        de: "Passiv: get-Passiv und Kurzformen („it's done“) werden nicht erkannt; Grundformen wie cut, put, set, read können Fehltreffer geben.",
        en: "Passive: get-passives and contractions (“it's done”) are not detected; base forms like cut, put, set, read can cause false hits.",
      },
    ],
  },
  es: {
    syllables: {
      de: "Vokalgruppen. Starke Vokale a, e, o und alle mit Akzent; schwache i, u, ü und y, wenn kein Vokal folgt. Benachbarte Vokale bilden eine Silbe (Diphthong, Triphthong), außer zwei starke nebeneinander (Hiatus: le-er, dí-a). u nach q und in gue/gui ist stumm. h trennt Vokalgruppen. Wörter ohne Vokal zählen 0 Silben.",
      en: "Vowel groups. Strong vowels a, e, o and all accented vowels; weak i, u, ü, and y when no vowel follows. Adjacent vowels form one syllable (diphthong, triphthong), except two strong vowels side by side (hiatus: le-er, dí-a). u after q and in gue/gui is silent. h separates vowel groups. Words without a vowel count 0 syllables.",
    },
    limits: [
      {
        de: "„ahumado“ zählt eine Silbe zu viel (h trennt immer).",
        en: "“ahumado” counts one syllable too many (h always separates).",
      },
      {
        de: "Passiv mit „se“ und „estar“ + Partizip zählen nicht.",
        en: "Passives with “se” and “estar” + participle do not count.",
      },
    ],
  },
  it: {
    syllables: {
      de: "Vokalgruppen. Starke Vokale a, e, o und alle mit Akzent; schwache i, u. Benachbarte Vokale bilden eine Silbe, sobald ein schwacher beteiligt ist; zwei starke = Hiatus. i nach c/g vor Vokal ist stumm (gior-no). Betontes -ìa/-ìe am Wortende über Endungen (-logia, -grafia, -sofia, -nomia, -crazia, -patia, -terapia, -scopia, -fobia) und eine Ausnahmeliste (z. B. polizia, energia, biologia). Apostrophe zählen nicht; elidierte Formen haben so viele Silben wie Vokalgruppen (l' = 0).",
      en: "Vowel groups. Strong vowels a, e, o and all accented vowels; weak i, u. Adjacent vowels form one syllable as soon as a weak one is involved; two strong ones = hiatus. i after c/g before a vowel is silent (gior-no). Stressed final -ìa/-ìe via endings (-logia, -grafia, -sofia, -nomia, -crazia, -patia, -terapia, -scopia, -fobia) and an exception list (e.g. polizia, energia, biologia). Apostrophes do not count; elided forms have as many syllables as vowel groups (l' = 0).",
    },
    limits: [
      {
        de: "Passiv mit „si“ und „andare“ zählen nicht.",
        en: "Passives with “si” and “andare” do not count.",
      },
    ],
  },
  nl: {
    syllables: {
      de: "Vokaleinheiten, die längste zuerst: aai, ooi, oei, ieu, eeu, aa, ee, oo, uu, ie, oe, eu, ui, ei, ij, ou, au, ai zählen je als eine Silbe, jede andere Vokalfolge getrennt (re-a-lis-tisch). Ein Trema beginnt eine neue Silbe (Bel-gi-ë). Apostrophe zählen nicht.",
      en: "Vowel units, longest first: aai, ooi, oei, ieu, eeu, aa, ee, oo, uu, ie, oe, eu, ui, ei, ij, ou, au, ai each count as one syllable, any other vowel sequence separately (re-a-lis-tisch). A diaeresis starts a new syllable (Bel-gi-ë). Apostrophes do not count.",
    },
    limits: [
      {
        de: "Passiv: Zustandsformen („De winkel is gesloten“) zählen mit.",
        en: "Passive: statal forms (“De winkel is gesloten”) are counted too.",
      },
    ],
  },
  fr: {
    syllables: {
      de: "Gezählt werden geschriebene Silben. Benachbarte Vokale bilden eine Gruppe (eau, ai, oi, ou, eu, ui, ie, ia, io). Stummes End-e nach Konsonant zählt (une = 2), nach Vokal nicht (Marie = 2); -ent zählt. u nach q ist stumm, y vor Vokal ist Konsonant, ein Trema trennt (No-ël). Nach é beginnt jeder Vokal eine neue Silbe außer End-e/-es/-ent; vor é/è/ê trennen a, o, e (po-è-te). Apostrophe zählen nicht.",
      en: "Written syllables are counted. Adjacent vowels form one group (eau, ai, oi, ou, eu, ui, ie, ia, io). A silent final e after a consonant counts (une = 2), after a vowel not (Marie = 2); -ent counts. u after q is silent, y before a vowel is a consonant, a diaeresis separates (No-ël). After é every vowel starts a new syllable except final -e/-es/-ent; before é/è/ê, a, o, e separate (po-è-te). Apostrophes do not count.",
    },
    limits: [
      {
        de: "Passiv mit „se“ und Sätze mit „on“ werden nicht erkannt.",
        en: "Passives with “se” and sentences with “on” are not detected.",
      },
    ],
  },
  pt: {
    syllables: {
      de: "Vokalgruppen. Starke Vokale a, e, o und alle mit Akzent außer í, ú; schwache i, u. Benachbarte Vokale bilden eine Silbe (de-pois, não). Hiatus: zwei starke Vokale (po-e-si-a) außer ão, ãe, õe; betontes í/ú nach Vokal (sa-ú-de); i vor nh (ra-i-nha); i/u vor a, e, o am Wortende (ri-o, di-as), außer u nach g/q (á-gua). u in que/qui/gue/gui ist stumm. Bindestrich-Teile einzeln.",
      en: "Vowel groups. Strong vowels a, e, o and all accented vowels except í, ú; weak i, u. Adjacent vowels form one syllable (de-pois, não). Hiatus: two strong vowels (po-e-si-a) except ão, ãe, õe; stressed í/ú after a vowel (sa-ú-de); i before nh (ra-i-nha); i/u before final a, e, o (ri-o, di-as), except u after g/q (á-gua). u in que/qui/gue/gui is silent. Hyphenated parts separately.",
    },
    limits: [
      {
        de: "Die Skala nach Martins wurde für brasilianisches Portugiesisch entwickelt; für europäisches gibt es keine eigene.",
        en: "The Martins scale was developed for Brazilian Portuguese; there is none of its own for European Portuguese.",
      },
      {
        de: "Passiv: „estar“/„ficar“ + Partizip zählen nicht; vorangestelltes „se“ („Aqui se vendem casas“) wird nicht erkannt.",
        en: "Passive: “estar”/“ficar” + participle do not count; a preceding “se” (“Aqui se vendem casas”) is not detected.",
      },
    ],
  },
  pl: {
    syllables: {
      de: "Jeder Vokal (a ą e ę i o ó u y) ist ein Silbenkern, auch nebeneinander (na-u-ka); i vor Vokal ist kein Silbenkern (nie = 1). au/eu am Wortanfang = eine Silbe (Eu-ro-pa), im Inneren getrennt, außer bei Lehnwörtern einer Stammliste (pau-za). Wörter ohne Vokal (w, z) zählen 0 Silben.",
      en: "Every vowel (a ą e ę i o ó u y) is a syllable nucleus, even side by side (na-u-ka); i before a vowel is not (nie = 1). au/eu at the start of a word = one syllable (Eu-ro-pa), inside a word separate, except loanwords from a stem list (pau-za). Words without a vowel (w, z) count 0 syllables.",
    },
    limits: [
      {
        de: "FOG-PL: Das Original zählt Grundformen und lässt Eigennamen und Konjunktionen weg; das Add-in zählt gebeugte Formen, die Werte liegen eher etwas höher.",
        en: "FOG-PL: the original counts base forms and leaves out proper names and conjunctions; the add-in counts inflected forms, so values tend to be slightly higher.",
      },
      {
        de: "Passiv mit „się“ wird nicht erkannt.",
        en: "Passives with “się” are not detected.",
      },
    ],
  },
  cs: {
    syllables: {
      de: "Vokale (a á e é ě i í o ó u ú ů y ý) sind Silbenkerne, auch nebeneinander; ou, au, eu = ein Kern. Silbisches r/l zwischen Konsonanten (vlk = 1, Br-no = 2); am Wortende nach Konsonant nur r (ví-tr = 2), l nicht (řekl = 1). Wörter ohne Vokal (v, k, s, z) zählen 0 Silben.",
      en: "Vowels (a á e é ě i í o ó u ú ů y ý) are syllable nuclei, even side by side; ou, au, eu = one nucleus. Syllabic r/l between consonants (vlk = 1, Br-no = 2); at the end of a word after a consonant only r (ví-tr = 2), not l (řekl = 1). Words without a vowel (v, k, s, z) count 0 syllables.",
    },
    limits: [
      {
        de: "Eine Vorsilbe vor u wird als Diphthong gezählt (po-u-čit).",
        en: "A prefix before u is counted as a diphthong (po-u-čit).",
      },
      {
        de: "Passiv mit „se“ und Langformen („je otevřený“) zählen nicht.",
        en: "Passives with “se” and long forms (“je otevřený”) do not count.",
      },
    ],
  },
  ru: {
    syllables: {
      de: "Jeder Vokalbuchstabe (а е ё и о у ы э ю я) ist eine Silbe. Bindestrich-Wörter zählen als Ganzes; Wörter ohne Vokal (в, с, к) zählen 0 Silben.",
      en: "Every vowel letter (а е ё и о у ы э ю я) is one syllable. Hyphenated words count as a whole; words without a vowel (в, с, к) count 0 syllables.",
    },
    limits: [
      {
        de: "Passiv mit -ся wird nicht erkannt.",
        en: "Passives with -ся are not detected.",
      },
    ],
  },
  sv: {
    syllables: {
      de: "Jeder Vokalbuchstabe (a e i o u y å ä ö) ist eine Silbe; Vokale mit Akzent zählen wie der Grundvokal (i-dé-er). io in -tion/-sion = eine Silbe (in-for-ma-tion); au/eu = eine Silbe (Eu-ro-pa), außer be-u… und -eum (mu-se-um). Buchstabierte Kürzel über eine Ausnahmeliste (EU 2, USA 3). Bindestrich-Teile einzeln.",
      en: "Every vowel letter (a e i o u y å ä ö) is one syllable; accented vowels count like the base vowel (i-dé-er). io in -tion/-sion = one syllable (in-for-ma-tion); au/eu = one syllable (Eu-ro-pa), except be-u… and -eum (mu-se-um). Spelled-out acronyms via an exception list (EU 2, USA 3). Hyphenated parts separately.",
    },
    limits: [
      {
        de: "Andere Buchstabenkürzel zählen nach ihren Vokalen.",
        en: "Other acronyms count by their vowels.",
      },
      {
        de: "Das s-Passiv im Präsens wird nur bei häufigen Verben erkannt.",
        en: "The present-tense s-passive is only detected for common verbs.",
      },
    ],
  },
  uk: {
    syllables: {
      de: "Jeder Vokalbuchstabe (а е є и і ї о у ю я) ist eine Silbe. Bindestrich-Wörter zählen als Ganzes; Wörter ohne Vokal (в, з) zählen 0 Silben. Der Apostroph (', ’, ʼ) gehört zum Wort und zählt nie als Buchstabe.",
      en: "Every vowel letter (а е є и і ї о у ю я) is one syllable. Hyphenated words count as a whole; words without a vowel (в, з) count 0 syllables. The apostrophe (', ’, ʼ) belongs to the word and never counts as a letter.",
    },
    limits: [
      {
        de: "Adverbien wie „організовано“ können als unpersönliche Form mitgezählt werden.",
        en: "Adverbs like “організовано” may be counted as an impersonal form.",
      },
      {
        de: "Passiv mit -ся wird nicht erkannt.",
        en: "Passives with -ся are not detected.",
      },
    ],
  },
};

/**
 * Fixture-Feld → Formel-ID, wo die Namen abweichen. Felder auf „Raw“ sind ungekürzte Werte
 * der Formel ohne „Raw“.
 */
export const FIXTURE_FORMULA_KEYS: Readonly<Record<string, string>> = {
  fleschKincaidGrade: "fleschKincaid",
  fogPL: "fogPl",
};
