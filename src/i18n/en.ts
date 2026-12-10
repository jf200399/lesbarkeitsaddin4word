/*
 * Englische Oberflächentexte. Typ `Messages` aus de.ts: TypeScript meldet
 * fehlende oder überzählige Schlüssel als Fehler.
 *
 * Formelnamen (Flesch (Amstad), Wiener Sachtextformel, LIX) bleiben Eigennamen;
 * die Abkürzungen der Formelgrößen (ASL, ASW, MS, SL, IW, ES) stammen aus der
 * deutschen Quelle und werden in der Legende erklärt.
 */

import type { MetricKey } from "../analysis/compare";
import type { Messages } from "./de";

const n = (value: number) => new Intl.NumberFormat("en-US").format(value);
const plural = (count: number, one: string, other: string) =>
  `${n(count)} ${count === 1 ? one : other}`;

const metrics: Record<MetricKey, string> = {
  fleschAmstad: "Flesch (Amstad)",
  wstf1: "Wiener Sachtextformel 1",
  wstf2: "Wiener Sachtextformel 2",
  wstf3: "Wiener Sachtextformel 3",
  wstf4: "Wiener Sachtextformel 4",
  lix: "LIX",
  sentences: "Sentences",
  words: "Words",
  syllables: "Syllables",
  characters: "Characters",
  avgSentenceLength: "Avg. words per sentence",
  avgSyllablesPerWord: "Avg. syllables per word",
  longWordShare: "Share of long words (%)",
  polysyllableShare: "Share of words with ≥ 3 syllables (%)",
  monosyllableShare: "Share of one-syllable words (%)",
  nominalShare: "Nominal style (% of words)",
  fillerShare: "Filler words (% of words)",
  passiveShare: "Possible passive (% of sentences)",
};

export const en: Messages = {
  locale: "en-US",
  htmlLang: "en",

  html: {
    title: "Readability",
    sideload:
      "This add-in only runs in Microsoft Word. Please open it from Word (e.g. with npm start).",
    scopeLegend: "Analyze",
    scopeSelection: "Selection",
    scopeDocument: "Entire document",
    excludeHeadings: "Exclude headings and lists",
    analyze: "Analyze",
    exportHeading: "Export results",
    exportMarkdown: "Copy as Markdown",
    exportText: "Copy as text",
    exportHint:
      "Copies the last analysis to the clipboard, including the before/after comparison if a baseline is set.",
    exportFallback:
      "The clipboard is not available here. Please select the text (Ctrl+A) and copy it (Ctrl+C):",
    highlightHeading: "Highlight long sentences",
    highlightBefore: "Sentences with at least",
    highlightAfter: "words",
    highlightApply: "Highlight in document",
    highlightRemove: "Remove highlights",
    highlightHint:
      "Applies to the entire document (yellow); without headings and lists if that option is on. " +
      "Sentences that already have a highlight color are skipped. “Remove” only removes the " +
      "highlights added by this add-in.",
    footer:
      "The indices only measure sentence and word length. They show where sentences or words are " +
      "notably long – a better score does not automatically mean a better text. The analysis runs " +
      "entirely on your device; no text leaves it.",
  },

  percent: (value: string) => `${value}%`,
  quote: (text: string) => `“${text}”`,
  scope: { selection: "selection", document: "entire document" },
  assessment: { better: "easier", worse: "harder", unchanged: "unchanged" },
  traffic: { green: "easy", yellow: "medium", red: "hard" },
  trafficLabel: "Rating",
  fleschBands: {
    veryDifficult: "very difficult (academic)",
    difficult: "difficult",
    fairlyDifficult: "fairly difficult",
    standard: "standard",
    fairlyEasy: "fairly easy",
    easy: "easy",
    veryEasy: "very easy",
  },
  lixBands: {
    easy: "easy",
    medium: "medium",
    difficult: "difficult",
    veryDifficult: "very difficult (technical text)",
  },
  schoolGrade: (grade: number) => `≈ school grade ${n(grade)}`,
  metrics,

  cards: {
    flesch: {
      name: "Flesch (Amstad)",
      explanation:
        "0–100, higher = easier to read. German adaptation of Flesch Reading Ease, based on sentence length and syllables per word.",
    },
    wstf: {
      name: "Wiener Sachtextformel",
      explanation:
        "Approximate school grade the text suits (4 = very easy, 15 = very difficult). German formula.",
    },
    lix: {
      name: "LIX",
      explanation: "Avg. sentence length + share of words with > 6 letters. Lower = easier.",
    },
  },

  formulas: {
    lixFormula: "words / sentences + long words × 100 / words",
    clamped: (value: string) => `limited to the range 0–100: ${value}`,
    detailsSummary: "Details: formulas and WSTF 2–4",
    legend:
      "ASL = avg. words per sentence, ASW = avg. syllables per word, MS = share of words with ≥ 3 syllables, " +
      "SL = ASL, IW = share of words with > 6 letters, ES = share of one-syllable words (shares in percent). " +
      "Inserted values are rounded. WSTF 2–4 are variants of the Wiener Sachtextformel with fewer inputs; WSTF 1 is the main one.",
  },

  raw: {
    heading: "Raw values",
    sentences: "Sentences",
    words: "Words",
    syllables: "Syllables",
    characters: "Characters (without spaces)",
    asl: "Avg. words per sentence (ASL)",
    asw: "Avg. syllables per word (ASW)",
    longWords: "Words with > 6 letters (IW)",
    polysyllables: "Words with ≥ 3 syllables (MS)",
    monosyllables: "One-syllable words (ES)",
    longestSentence: "Longest sentence",
  },

  words: (count: number) => plural(count, "word", "words"),
  sentences: (count: number) => plural(count, "sentence", "sentences"),
  times: (count: number) => `${n(count)}×`,
  highlightControlTitle: (words: number) => `Long sentence (${plural(words, "word", "words")})`,

  excluded: {
    none: "Without headings and lists: there were no such paragraphs.",
    summary: (total: number, headings: number, listItems: number) => {
      const parts: string[] = [];
      if (headings > 0) parts.push(plural(headings, "heading/title", "headings/titles"));
      if (listItems > 0) parts.push(plural(listItems, "list item", "list items"));
      return `Without headings and lists: ${plural(total, "paragraph", "paragraphs")} excluded (${parts.join(", ")}).`;
    },
  },

  results: {
    noWords: "The text contains no words that can be analyzed.",
    shortText: (words: number, minimum: number) =>
      `The text has only ${plural(words, "word", "words")}. Below ${n(minimum)} words ` +
      "the indices are not very meaningful – a single sentence shifts them a lot.",
    causesHeading: "What stands out?",
    causesHint: "Click an entry to select it in the document (first match).",
    longestSentences: "Longest sentences",
    frequentLongWords: "Most frequent long words",
    noLongWords: "No words with ≥ 3 syllables or > 6 letters.",
    markSentence: "Select sentence in document",
    markWord: "Select word in document",
    longWordInfo: (count: number, syllables: number, letters: number) =>
      `${n(count)}× · ${plural(syllables, "syllable", "syllables")} · ${plural(letters, "letter", "letters")}`,
  },

  style: {
    heading: "Style hints",
    hint: "Simple heuristics – they point out patterns, not errors, and can be wrong.",
    clickHint: "Click an entry to select it in the document.",
    noMatches: "No matches.",
    nominal: {
      title: "Nominal style",
      explanation:
        "Nouns ending in -ung, -heit, -keit, -ität, -ion, -ismus, -nis (also plural). " +
        "Many of them often make a text abstract – sometimes a verb is clearer.",
    },
    filler: {
      title: "Filler words",
      explanation:
        "Words such as “eigentlich”, “quasi”, “sozusagen” (list in fillerWords.ts). " +
        "Often dispensable, but sometimes used on purpose.",
    },
    passive: {
      title: "Possible passive",
      explanation:
        "Sentences with a form of “werden” and a likely past participle (“wird geprüft”). " +
        "The passive is not wrong – it just often hides who acts.",
    },
    wordShare: (share: string, count: number) => `${share} · ${plural(count, "word", "words")}`,
    sentenceShare: (count: number, total: number, share: string) =>
      `${n(count)} of ${plural(total, "sentence", "sentences")} · ${share}`,
  },

  comparison: {
    heading: "Before/after",
    intro:
      "Set the current analysis as a baseline, revise the text and analyze again. " +
      "The baseline is saved with the document.",
    baselineInfo: (date: string, scope: string, excludesHeadingsAndLists: boolean, words: number) =>
      `Baseline from ${date} · ${scope}` +
      (excludesHeadingsAndLists ? " without headings and lists" : "") +
      ` · ${plural(words, "word", "words")}`,
    exclusionChanged: (baselineExcluded: boolean) =>
      "Note: Headings and lists were " +
      (baselineExcluded ? "excluded" : "included") +
      " in the baseline but are " +
      (baselineExcluded ? "included" : "excluded") +
      " in the current analysis. The comparison is of limited value.",
    scopeChanged: (baselineScope: string) =>
      `Note: The baseline refers to the ${baselineScope}, ` +
      "the current analysis to a different range. The comparison is of limited value.",
    metric: "Metric",
    before: "before",
    now: "now",
    delta: "Difference",
    deltaHint:
      "“easier”/“harder” refers only to sentence and word length. Raw values are not rated.",
    analyzeAgain: "Analyze again to compare with the baseline.",
    setBaseline: "Set as baseline",
    setNewBaseline: "Set current analysis as new baseline",
    clearBaseline: "Discard baseline",
  },

  status: {
    analyzing: "Analyzing …",
    fellBack: "The selection was empty – the entire document was analyzed.",
    analyzed: (scope: string) => `Analyzed: ${scope}.`,
    readError: (message: string) => `The text could not be read: ${message}`,
    notFound:
      "The passage was not found in the document – the text may have changed. Please analyze again.",
    selectError: (message: string) => `The passage could not be selected: ${message}`,
    baselineSaved: "Baseline set. It is kept when you save the document.",
    baselineSaveError: (message: string) =>
      `Baseline set, but it could not be stored in the document: ${message}`,
    baselineCleared: "Baseline discarded.",
    baselineClearError: (message: string) =>
      `Baseline discarded, but it could not be removed from the document: ${message}`,
    invalidMinWords: (min: number, max: number) =>
      `Please enter a whole number from ${n(min)} to ${n(max)} as the word limit.`,
    highlighting: "Highlighting long sentences …",
    noLongSentences: (minWords: number) => `No sentences with ${n(minWords)} or more words found.`,
    highlighted: (count: number, minWords: number) =>
      `Highlighted ${plural(count, "sentence", "sentences")} with ${n(minWords)} or more words.`,
    skippedExisting: (count: number) =>
      `Skipped ${plural(count, "sentence", "sentences")} (already highlighted).`,
    highlightProblems: (count: number) =>
      `${plural(count, "sentence", "sentences")} could not be highlighted.`,
    highlightError: (message: string) => `The sentences could not be highlighted: ${message}`,
    noHighlightsToRemove: "There were no highlights from this add-in.",
    highlightsRemoved: (count: number) =>
      `Removed the highlight from ${plural(count, "sentence", "sentences")}.`,
    removeError: (message: string) => `The highlights could not be removed: ${message}`,
    copied: (format: "markdown" | "text") =>
      `Results copied to the clipboard as ${format === "markdown" ? "Markdown" : "text"}.`,
    copyFailed: "Copying is not possible – the results are shown below for copying by hand.",
  },

  export: {
    title: "Readability analysis",
    analyzedAt: (date: string, scope: string) => `Analyzed on ${date}: ${scope}.`,
    selectionWasEmpty: "(The selection was empty.)",
    shortText: (words: number) =>
      `Note: The text has only ${plural(words, "word", "words")} – the indices are not very meaningful.`,
    indices: "Indices",
    index: "Index",
    value: "Value",
    rating: "Level",
    formulas: "Formulas with inserted values",
    none: "None.",
    longWordInfo: (count: number, syllables: number, letters: number) =>
      `(${n(count)}×, ${plural(syllables, "syllable", "syllables")}, ${plural(letters, "letter", "letters")})`,
    hint: "Hint",
    share: "Share",
    topMatches: "Most frequent matches",
    shareOfWords: (share: string, count: number) => `${share} of words (${n(count)})`,
    shareOfSentences: (share: string, count: number, total: number) =>
      `${share} of sentences (${n(count)} of ${n(total)})`,
    baseline: (
      date: string,
      scope: string,
      excludesHeadingsAndLists: boolean,
      words: number,
      start: string
    ) =>
      `Baseline from ${date}: ${scope}` +
      (excludesHeadingsAndLists ? " without headings and lists" : "") +
      `, ${plural(words, "word", "words")}, text start “${start}”.`,
    baselineMismatch:
      "Note: The baseline and the current analysis refer to different text ranges or settings.",
    disclaimer:
      "The indices only measure sentence and word length. They show where sentences or words are notably long – " +
      "a better score does not automatically mean a better text.",
  },
};
