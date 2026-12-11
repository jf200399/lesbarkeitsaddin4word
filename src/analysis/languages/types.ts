/*
 * Sprachprofil einer Analysesprache (ROADMAP-Sprachen.md, Phase 0b).
 *
 * Ein Profil bündelt alles, was an der Sprache des Textes hängt: Silbenzählung,
 * Regeln der Satzerkennung, Formeln mit Ampelgrenzen, Stil-Listen. Die Kernlogik
 * (tokenize.ts, index.ts, style.ts) ist sprachneutral und liest nur das Profil.
 *
 * Texte, die je Analysesprache verschieden sind (Kartentitel, Erklärungen,
 * Einordnungen), stehen im Profil in beiden Oberflächensprachen (LocalizedText).
 * Allgemeine Oberflächentexte bleiben in src/i18n/.
 */

import type { TrafficLight } from "../formulas";

/** Analysesprachen mit Sprachprofil (angeboten werden nur die freigeschalteten, siehe index.ts). */
export type LanguageCode =
  "de" | "en" | "es" | "it" | "nl" | "fr" | "pt" | "pl" | "cs" | "ru" | "sv" | "uk";

/** Oberflächensprachen; die Texte für die Oberfläche liegen in src/i18n/. */
export type UiLanguage = "de" | "en";

/** Text in allen Oberflächensprachen – TypeScript meldet eine fehlende Sprache. */
export type LocalizedText = Record<UiLanguage, string>;

/** Gezählte Rohwerte, aus denen alle Formeln rechnen. Anteile in Prozent (0–100). */
export interface TextStatistics {
  sentences: number;
  words: number;
  syllables: number;
  /** Buchstaben aller gezählten Wörter (für buchstabenbasierte Formeln). */
  letters: number;
  /** Wörter mit mehr als 6 Buchstaben. */
  longWords: number;
  /** Wörter mit mindestens 3 Silben. */
  polysyllables: number;
  /** Einsilbige Wörter. */
  monosyllables: number;
  /** Wörter mit mindestens 4 Silben (pl: „schwere Wörter“ in FOG-PL). */
  fourPlusSyllableWords: number;
  /** Verschiedene Wörter ohne Groß-/Kleinschreibung (sv: OVIX); Abkürzungen zählen als eigenes Wort. */
  wordTypes: number;
  /** ASL: Wörter / Sätze. */
  avgSentenceLength: number;
  /** ASW: Silben / Wörter. */
  avgSyllablesPerWord: number;
  longWordShare: number;
  polysyllableShare: number;
  monosyllableShare: number;
}

/** Zahlformatierung für die Formelanzeige; stellt die Oberfläche bereit (format.ts). */
export interface FormulaFormatter {
  ui: UiLanguage;
  /** Koeffizient mit seinen eigenen Nachkommastellen („58,5“, „0,1935“). */
  coefficient(value: number): string;
  /** Wert mit fester Anzahl Nachkommastellen. */
  number(value: number, decimals: number): string;
}

/** Formel mit Variablen und mit eingesetzten (gerundeten) Rohwerten, in der Oberflächensprache. */
export interface FormulaDescription {
  formula: string;
  substituted: string;
  note?: string;
}

/**
 * Ampelgrenzen als zwei aufsteigende Werte `lower` < `upper` der Skala. Grenzen sind halboffen:
 * Ein Wert genau auf einer Grenze gehört zur Stufe darüber. Eingeordnet wird der auf eine
 * Nachkommastelle gerundete (angezeigte) Wert.
 * - Höher = leichter (Flesch 50/60): unter 50 rot, 50 bis unter 60 gelb, ab 60 grün.
 * - Niedriger = leichter (LIX 40/50): unter 40 grün, 40 bis unter 50 gelb, ab 50 rot.
 */
export interface TrafficThresholds {
  lower: number;
  upper: number;
}

export interface FormulaDefinition {
  /** Stabile ID; dient auch als Schlüssel im gespeicherten Ausgangswert. */
  id: string;
  title: LocalizedText;
  /** verified = Koeffizienten gegen die Quelle geprüft; unverified = in der UI „vorläufig“. */
  status: "verified" | "unverified";
  /**
   * Status von Einordnung und Ampelgrenzen, falls er vom Formelstatus abweicht
   * (it: Gulpease – Formel geprüft, Interpretationsskala nicht). Fehlt = wie die Formel.
   * unverified = unter der Karte „Einordnung und Ampel vorläufig“; die Ampelfarbe bleibt.
   */
  ratingStatus?: "verified" | "unverified";
  /**
   * Status der Ampelgrenzen, falls er von ratingStatus abweicht (sv: LIX – Einordnung vorläufig,
   * Ampel wie bei allen Sprachen). verified = unter der Karte nur „Einordnung vorläufig“.
   */
  trafficStatus?: "verified" | "unverified";
  /** Im Vorher-Nachher-Vergleich ohne Wertung zeigen, wie Rohwerte (sv: OVIX, Wortvielfalt). */
  neutralInComparison?: boolean;
  /** Quellenangabe (Autor, Jahr, Titel). */
  source: string;
  /** Welche Richtung leichter bedeutet (für Ampel und Vorher-Nachher). */
  easier: "higher" | "lower";
  /** Ampelgrenzen; null = keine Ampel (neutral, z. B. bei nur bedingt übertragbaren Skalen). */
  traffic: TrafficThresholds | null;
  /** Wertebereich, auf den begrenzt wird (z. B. Flesch 0–100); null = keine Begrenzung. */
  clamp: { min: number; max: number } | null;
  /**
   * Unbegrenzter Wert aus den Rohwerten. NaN = kein Wert (sv: OVIX unter 100 Wörtern); dann
   * zeigen Details, Vergleich und Export keinen Wert.
   */
  compute(stats: TextStatistics): number;
  /** Einordnung des (begrenzten) Wertes, z. B. „mittelschwer“ oder „≈ Schulstufe 8“. */
  level(value: number): LocalizedText;
  /** Formel und eingesetzte Werte für die Details-Ansicht. */
  describe(
    stats: TextStatistics,
    result: IndexResult,
    format: FormulaFormatter
  ): FormulaDescription;
}

/** Ergebnis einer Formel. */
export interface IndexResult {
  /** Wert nach Begrenzung (clamp). */
  value: number;
  /** Wert vor der Begrenzung. */
  unclampedValue: number;
  /** null, wenn die Formel keine Ampel hat. */
  traffic: TrafficLight | null;
}

/** Karte im Ergebnisbereich: eine Formel oder ein reiner Hinweis (grau, ohne Ampel). */
export type CardDefinition =
  | {
      kind: "formula";
      formula: string;
      /** Kartentitel, falls er vom Formeltitel abweicht. */
      title?: LocalizedText;
      explanation: LocalizedText;
      /** Tooltip an der Karte, z. B. bekannte Abweichung vom Original (pl: FOG-PL). */
      tooltip?: LocalizedText;
    }
  | {
      kind: "hint";
      id: string;
      title: LocalizedText;
      text: LocalizedText;
    };

/** Regeln der Satz- und Worterkennung. */
export interface TextRules {
  /** Abkürzungen ohne Schlusspunkt, kleingeschrieben, mehrteilige ohne Leerzeichen („z.b“). */
  abbreviations: ReadonlySet<string>;
  /**
   * Abkürzungen, die als ein Wort zählen, mit fester Silbenzahl (gesprochene Form).
   * Schlüssel = genaue Schreibweise mit Punkten, Groß-/Kleinschreibung zählt („e.g.“, „U.S.“, „Dr.“).
   * Fehlt das Feld, gilt jeder Buchstabenteil als eigenes Wort (de: „z. B.“ = 2 Wörter).
   */
  abbreviationWords?: ReadonlyMap<string, number>;
  /**
   * Nachgestellte Abkürzungen (Aufzählungsende, genaue Schreibweise mit Punkt: „usw.“, „etc.“,
   * „atd.“): Sie beenden einen Satz, wenn danach Leerraum und ein Großbuchstabe folgen.
   * Alle anderen Abkürzungen (vorangestellte Titel und Anreden wie „Dr.“, „Prof.“) beenden nie
   * einen Satz. Als Wort und für die Silben zählen sie weiter wie die übrigen Abkürzungen.
   * Mehrteilige Schreibweisen mit Leerzeichen sind erlaubt (ru: „т. д.“).
   */
  trailingAbbreviations?: ReadonlySet<string>;
  /** "joins": Apostroph gehört zum Wort (geht’s); "splits": Elision trennt (l’homme = 2 Wörter). */
  apostrophe: "joins" | "splits";
  /** Zeichen, mit denen ein Satz zusätzlich zu Großbuchstaben beginnen kann (es: ¿ ¡). */
  sentenceStartChars: string;
  /** Öffnende Anführungszeichen (vor einem Satzanfang erlaubt). */
  openingQuotes: string;
  /** Schließende Anführungszeichen (nach einem Satzende erlaubt). */
  closingQuotes: string;
  /** Zahl mit höchstens 3 Ziffern vor einem Punkt ist eine Ordnungszahl, kein Satzende (de: „am 3. Oktober“). */
  ordinalDot: boolean;
  /**
   * Gedankenstrich vor wörtlicher Rede (ru: „Он ушёл. — Куда?“): Nach einem Satzende darf
   * „—“ oder „–“ mit Leerzeichen vor dem Großbuchstaben des nächsten Satzes stehen.
   */
  dialogueDash?: boolean;
}

/** Benannte Wortliste (Anzeige auf den Sprachseiten, z. B. Hilfsverbformen der Passiv-Heuristik). */
export interface WordListDefinition {
  title: LocalizedText;
  words: readonly string[];
}

/** Listen und Regeln für die Stil-Hinweise. */
export interface StyleRules {
  fillerWords: ReadonlySet<string>;
  /**
   * Füllwort zählt nicht, wenn eines dieser Wörter direkt folgt (en: „rather“ vor „than“).
   * Schlüssel und Werte kleingeschrieben.
   */
  fillerNotBefore?: ReadonlyMap<string, ReadonlySet<string>>;
  /** Füllwörter aus mehreren Wörtern (kleingeschrieben, en: „kind of“); zählen als ein Füllwort. */
  fillerPhrases?: readonly (readonly string[])[];
  /** Mehrwort-Füller zählt nicht nach diesen Wörtern (en: Artikel – „a kind of tree“). */
  fillerPhrasesNotAfter?: ReadonlySet<string>;
  /**
   * Einzelnes Füllwort zählt nicht direkt nach diesen Wörtern (nl: „een“, „geen“ –
   * „een natuurlijk product“ ist ein Adjektiv). Kleingeschrieben.
   */
  fillerWordsNotAfter?: ReadonlySet<string>;
  /**
   * Füllwort zählt nicht, wenn im Text direkt eine Zahl folgt (sv: „totalt 1,5 miljoner“ =
   * insgesamt). Kleingeschrieben.
   */
  fillerNotBeforeNumber?: ReadonlySet<string>;
  /**
   * Bestimmtes Füllwort zählt nicht direkt nach diesen Wörtern (ru: „просто“ nach „это“ –
   * „это просто“ = „das ist einfach“). Schlüssel und Werte kleingeschrieben.
   */
  fillerNotAfter?: ReadonlyMap<string, ReadonlySet<string>>;
  /**
   * Mehrwort-Füller zählt nicht, wenn eines dieser Wörter direkt folgt (ru: „как бы“ vor „ни“ –
   * „как бы ни старался“). Schlüssel = Füller mit Leerzeichen, alles kleingeschrieben.
   */
  fillerPhrasesNotBefore?: ReadonlyMap<string, ReadonlySet<string>>;
  /**
   * Mehrwort-Füller zählt nicht, wenn eines dieser Wörter im selben Satz steht
   * (nl: „op zich“ nicht mit „nemen“ – „hij nam de taak op zich“). Schlüssel = Füller mit
   * Leerzeichen, alles kleingeschrieben.
   */
  fillerPhrasesNotInSentenceWith?: ReadonlyMap<string, ReadonlySet<string>>;
  /** Endungen von Nominalisierungen (kleingeschrieben, inkl. Plural). */
  nominalEndings: readonly string[];
  /** Wörter mit passender Endung, die nicht zählen (kleingeschrieben, inkl. Plural; en: „question“). */
  nominalExceptions?: ReadonlySet<string>;
  /**
   * Endungen, die nur unter einer Bedingung als Nominalisierung zählen (fr: -ment, weil auch
   * Adverbien so enden): mit Plural-Endung (`pluralEndings`, „gouvernements“) immer, sonst nur
   * direkt nach einem Begleiter (`determiners`, „le gouvernement“, „du développement“).
   * Ausnahmen, Mindestlänge und Großschreibung gelten wie bei nominalEndings. Kleingeschrieben.
   */
  nominalConditional?: {
    endings: readonly string[];
    pluralEndings: readonly string[];
    determiners: ReadonlySet<string>;
  };
  /** Mindestlänge des (letzten) Wortteils in Buchstaben. */
  nominalMinLength: number;
  /** Nur großgeschriebene Wörter zählen (de: Substantive). */
  nominalCapitalizedOnly: boolean;
  /**
   * Passiv-Verdacht für einen Satz oder Teilsatz (Wörter in Textreihenfolge, NFC-normalisiert).
   * Mit passiveClauseConjunctions bekommt die Funktion einzelne Teilsätze.
   */
  hasPassiveHint(words: string[]): boolean;
  /**
   * Passiv je Teilsatz prüfen (de, nl): Der Satz wird an Komma, Semikolon und diesen
   * Konjunktionen geteilt; Hilfsverb und Partizip müssen im selben Teilsatz stehen
   * („Es wird klar, dass das viel bedeutet“ = kein Treffer). Kleingeschrieben.
   * Fehlt das Feld, gilt der ganze Satz.
   */
  passiveClauseConjunctions?: ReadonlySet<string>;
  /** Wortlisten der Passiv-Heuristik, nur für die Sprachseiten (GitHub Pages). */
  passiveLists?: readonly WordListDefinition[];
  /** Zusätzlicher, sichtbarer Hinweis beim Passiv-Verdacht (es: „Passiv mit se wird nicht erkannt.“). */
  passiveNote?: LocalizedText;
  /**
   * Weitere Passiv-Form, getrennt gezählt und als eigene Zeile unter dem Passiv-Verdacht
   * angezeigt (pt: Passiv mit nachgestelltem -se, „vendem-se casas“). Nicht im Passiv-Verdacht
   * enthalten und nicht im Vorher-Nachher-Vergleich.
   */
  secondaryPassive?: {
    title: LocalizedText;
    explanation: LocalizedText;
    /** Sichtbarer Hinweis zu den Grenzen der Heuristik. */
    note?: LocalizedText;
    /** Treffer für einen Satz (Wörter in Textreihenfolge, NFC-normalisiert). */
    hasHint(words: string[]): boolean;
  };
  explanations: {
    nominal: LocalizedText;
    filler: LocalizedText;
    passive: LocalizedText;
  };
}

export interface LanguageProfile {
  code: LanguageCode;
  /** Name der Sprache in beiden Oberflächensprachen. */
  name: LocalizedText;
  countSyllables(word: string): number;
  text: TextRules;
  /** Alle Formeln dieser Sprache (Details-Ansicht, Vorher-Nachher), in Anzeigereihenfolge. */
  formulas: readonly FormulaDefinition[];
  /** Karten im Ergebnisbereich, in Anzeigereihenfolge. */
  cards: readonly CardDefinition[];
  /** Legende zu den Formelgrößen in der Details-Ansicht. */
  formulaLegend: LocalizedText;
  /** Zusatz zum Hinweis bei kurzen Texten (it: Gulpease ist für Textproben ab 100 Wörtern gedacht). */
  shortTextNote?: LocalizedText;
  style: StyleRules;
}
