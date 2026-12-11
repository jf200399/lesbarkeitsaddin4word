/*
 * Sprachprofil Portugiesisch (ROADMAP-Sprachen.md, Phase 6).
 * Formeln mit Quellen in formulas.ts; Silbenzählung in syllables-pt.ts;
 * Zählregeln der Fixtures in tests/fixtures/pt/README.md.
 *
 * Ampel:
 * - Flesch (Martins): grün ab 50, gelb 25 bis unter 50, rot unter 25 (Skala nach Martins et al.
 *   1996: grün = verständlich mit Abschluss der 8. Klasse, analog zur Wiener Sachtextformel)
 * - LIX: wie Deutsch
 */

import { type MartinsBand, fleschMartins, martinsBand } from "../formulas";
import { countSyllablesPt } from "../syllables-pt";
import { hasPassiveHintPt, hasSePassiveHintPt, PASSIVE_LISTS_PT } from "./pt-passive";
import { LIX_CARD, LIX_FORMULA, clampedNote } from "./shared";
import type { FormulaDefinition, LanguageProfile, LocalizedText } from "./types";

/**
 * Abkürzungen: zählen in genau dieser Schreibweise als **ein** Wort, ihr Punkt beendet keinen
 * Satz, ihre Silbenzahl ist fest (gesprochene, volle Form). Die README der Fixtures ist die Mindestliste.
 * Nachgestellte Abkürzungen (etc., siehe trailingAbbreviations) beenden den Satz vor einem
 * Großbuchstaben; vorangestellte (Titel, Anreden) nie – auch nicht am echten Satzende (bekannte Grenze).
 */
export const ABBREVIATION_WORDS_PT: ReadonlyMap<string, number> = new Map([
  // Mindestliste aus der README
  ["Dra.", 3], // dou-to-ra
  // weitere Abkürzungen (bestätigt; Silben der ausgeschriebenen Form)
  ["Dr.", 2], // dou-tor
  ["Sr.", 2], // se-nhor
  ["Sra.", 3], // se-nho-ra
  ["Srta.", 4], // se-nho-ri-ta
  ["Prof.", 3], // pro-fes-sor
  ["Profa.", 4], // pro-fes-so-ra
  ["etc.", 4], // et-cé-te-ra
  ["pág.", 3], // pá-gi-na
  ["art.", 3], // ar-ti-go
  ["cf.", 3], // con-fi-ra
  ["aprox.", 7], // a-pro-xi-ma-da-men-te
  ["Av.", 4], // a-ve-ni-da
]);

/** Füllwörter (einzelne Wörter, ohne Groß-/Kleinschreibung) – Entwurf. */
export const FILLER_WORDS_PT: ReadonlySet<string> = new Set([
  "realmente",
  "basicamente",
  "simplesmente",
  "literalmente",
  "praticamente",
  "totalmente",
  "absolutamente",
  "obviamente",
  "evidentemente",
  "certamente",
  "definitivamente",
  "francamente",
]);

/** Mehrwort-Füller – Entwurf. */
const FILLER_PHRASES_PT: readonly (readonly string[])[] = [
  ["na", "verdade"],
  ["de", "fato"],
  ["por", "assim", "dizer"],
  ["digamos", "assim"],
];

/** Häufige Wörter mit Nominal-Endung, die keine Nominalisierung im Sinne von Behördenstil sind. */
const NOMINAL_EXCEPTIONS_PT: ReadonlySet<string> = new Set(
  [
    ["estação", "estações"],
    ["coração", "corações"],
    ["canção", "canções"],
    ["refeição", "refeições"],
    ["televisão", "televisões"],
    ["ocasião", "ocasiões"],
    ["momento", "momentos"],
    ["documento", "documentos"],
    ["elemento", "elementos"],
    ["apartamento", "apartamentos"],
    ["instrumento", "instrumentos"],
    ["universidade", "universidades"],
    ["comunidade", "comunidades"],
    ["atividade", "atividades"],
    ["qualidade", "qualidades"],
    ["verdade", "verdades"],
    ["sociedade", "sociedades"],
    ["experiência", "experiências"],
    ["ciência", "ciências"],
    ["distância", "distâncias"],
  ].flat()
);

/**
 * Skala nach Martins et al. (1996), entwickelt für brasilianisches Portugiesisch
 * (für europäisches Portugiesisch gibt es keine eigene). „fairly difficult“ = ziemlich schwer.
 */
const MARTINS_LEVELS: Record<MartinsBand, LocalizedText> = {
  veryDifficult: {
    de: "sehr schwer (wissenschaftliche Texte)",
    en: "very difficult (academic texts)",
  },
  fairlyDifficult: {
    de: "ziemlich schwer (Oberstufe und Studium)",
    en: "fairly difficult (upper secondary and university)",
  },
  easy: { de: "leicht (5.–8. Schuljahr)", en: "easy (grades 5–8)" },
  veryEasy: { de: "sehr leicht (1.–4. Schuljahr)", en: "very easy (grades 1–4)" },
};

const FORMULAS: FormulaDefinition[] = [
  {
    id: "fleschMartins",
    title: { de: "Flesch (Martins)", en: "Flesch (Martins)" },
    // Gegen die Originalarbeit geprüft: englische Flesch-Formel + 42 Punkte
    status: "verified",
    source:
      "Martins, Teresa B. F.; Ghiraldelo, Claudete M.; Nunes, Maria das Graças V.; Oliveira Jr., " +
      "Osvaldo N. (1996): Readability Formulas Applied to Textbooks in Brazilian Portuguese. " +
      "Notas do ICMSC Nr. 28, Universidade de São Paulo, São Carlos.",
    easier: "higher",
    // Ampel: grün ab 50, gelb 25 bis unter 50, rot unter 25 (Skala nach Martins)
    traffic: { lower: 25, upper: 50 },
    clamp: { min: 0, max: 100 },
    compute: (s) => fleschMartins(s.avgSentenceLength, s.avgSyllablesPerWord),
    level: (value) => MARTINS_LEVELS[martinsBand(value)],
    describe: (s, r, f) => {
      const c = f.coefficient;
      return {
        formula: `${c(248.835)} − ${c(1.015)} × ASL − ${c(84.6)} × ASW`,
        substituted: `${c(248.835)} − ${c(1.015)} × ${f.number(s.avgSentenceLength, 1)} − ${c(84.6)} × ${f.number(s.avgSyllablesPerWord, 2)} = ${f.number(r.unclampedValue, 1)}`,
        note: r.unclampedValue !== r.value ? clampedNote(f.ui, f.number(r.value, 1)) : undefined,
      };
    },
  },
  LIX_FORMULA,
];

export const pt: LanguageProfile = {
  code: "pt",
  name: { de: "Portugiesisch", en: "Portuguese" },
  countSyllables: countSyllablesPt,

  text: {
    // Alle Abkürzungen stehen in abbreviationWords (ein Wort, kein Satzende, feste Silben).
    abbreviations: new Set(),
    // Nachgestellt (Aufzählungsende): beenden den Satz vor einem Großbuchstaben
    trailingAbbreviations: new Set(["etc."]),
    abbreviationWords: ABBREVIATION_WORDS_PT,
    // Apostroph selten (d'água); gehört zum Wort. Pronomen mit Bindestrich (recomenda-se) = 1 Wort.
    apostrophe: "joins",
    sentenceStartChars: "",
    openingQuotes: '"«“‘',
    closingQuotes: '"»”’',
    ordinalDot: false,
  },

  formulas: FORMULAS,

  cards: [
    {
      kind: "formula",
      formula: "fleschMartins",
      explanation: {
        de: "0–100, höher = leichter lesbar. Brasilianische Anpassung von Flesch, aus Satzlänge und Silben pro Wort.",
        en: "0–100, higher = easier to read. Brazilian adaptation of Flesch, based on sentence length and syllables per word.",
      },
    },
    {
      kind: "hint",
      id: "schoolGradePt",
      title: { de: "Schulstufe", en: "School grade" },
      text: {
        de:
          "Für Portugiesisch gibt es keine einfache, anerkannte Formel, die eine Schulstufe angibt. " +
          "Deshalb gibt es hier keinen Wert.",
        en:
          "There is no simple, established formula giving a school grade for Portuguese. " +
          "So there is no value here.",
      },
    },
    LIX_CARD,
  ],

  formulaLegend: {
    de:
      "ASL = Ø Wörter pro Satz, ASW = Ø Silben pro Wort. Wörter mit Bindestrich („recomenda-se“) " +
      "zählen als ein Wort. Buchstaben ohne Ziffern. Eingesetzte Werte sind gerundet.",
    en:
      "ASL = avg. words per sentence, ASW = avg. syllables per word. Hyphenated words (“recomenda-se”) " +
      "count as one word. Letters exclude digits. Inserted values are rounded.",
  },

  style: {
    fillerWords: FILLER_WORDS_PT,
    fillerPhrases: FILLER_PHRASES_PT,
    nominalEndings: [
      "ção",
      "ções",
      "são",
      "sões",
      "mento",
      "mentos",
      "dade",
      "dades",
      "ência",
      "ências",
      "ância",
      "âncias",
      "ismo",
      "ismos",
    ],
    nominalExceptions: NOMINAL_EXCEPTIONS_PT,
    nominalMinLength: 7,
    nominalCapitalizedOnly: false,
    passiveLists: PASSIVE_LISTS_PT,
    hasPassiveHint: hasPassiveHintPt,
    explanations: {
      nominal: {
        de:
          "Wörter ab 7 Buchstaben auf -ção, -são, -mento, -dade, -ência, -ância, -ismo (auch im Plural), " +
          "ohne häufige Alltagswörter wie „estação“, „momento“, „universidade“. Viele davon machen Texte oft " +
          "abstrakt – manchmal ist ein Verb anschaulicher.",
        en:
          "Words of 7+ letters ending in -ção, -são, -mento, -dade, -ência, -ância, -ismo (also plural), " +
          "except common words such as “estação”, “momento”, “universidade”. Many of them often make a text " +
          "abstract – sometimes a verb is clearer.",
      },
      filler: {
        de:
          "Wörter wie „realmente“, „basicamente“, „na verdade“ (Liste im portugiesischen Sprachprofil). " +
          "Oft verzichtbar, manchmal aber bewusst gesetzt.",
        en:
          "Words such as “realmente”, “basicamente”, “na verdade” (list in the Portuguese language profile). " +
          "Often dispensable, but sometimes used on purpose.",
      },
      passive: {
        de:
          "Sätze mit einer Form von „ser“ und direkt danach einem mutmaßlichen Partizip " +
          "(„foi aprovado“, „são vendidas“). Passiv ist nicht falsch – es verschweigt nur oft, wer handelt.",
        en:
          "Sentences with a form of “ser” directly followed by a likely past participle " +
          "(“foi aprovado”, “são vendidas”). The passive is not wrong – it just often hides who acts.",
      },
    },
    // Passiv mit „se“ ist im Portugiesischen häufig; die nachgestellte Form zählt in einer eigenen Zeile.
    passiveNote: {
      de: "Passiv mit se zählt hier nicht, siehe „Passiv mit -se (Verdacht)“.",
      en: "Passive with se is not counted here, see “Passive with -se (suspected)”.",
    },
    secondaryPassive: {
      title: { de: "Passiv mit -se (Verdacht)", en: "Passive with -se (suspected)" },
      explanation: {
        de:
          "Sätze mit einem Verb mit nachgestelltem -se („vendem-se casas“, „recomenda-se“). " +
          "Nicht gezählt werden „-se de“ („trata-se de“) und typisch reflexive Verben („chama-se“). " +
          "Getrennt vom Passiv-Verdacht gezählt.",
        en:
          "Sentences with a verb with attached -se (“vendem-se casas”, “recomenda-se”). " +
          "Not counted: “-se de” (“trata-se de”) and typically reflexive verbs (“chama-se”). " +
          "Counted separately from the suspected passive.",
      },
      note: {
        de: "Passiv mit vorangestelltem se wird nicht erkannt.",
        en: "Passive with se placed before the verb is not detected.",
      },
      hasHint: hasSePassiveHintPt,
    },
  },
};
