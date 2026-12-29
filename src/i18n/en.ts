/*
 * Englische Oberflächentexte. Typ `Messages` aus de.ts: TypeScript meldet
 * fehlende oder überzählige Schlüssel als Fehler.
 *
 * Formelnamen (Flesch (Amstad), Wiener Sachtextformel, LIX) bleiben Eigennamen;
 * die Abkürzungen der Formelgrößen (ASL, ASW, MS, SL, IW, ES) stammen aus der
 * deutschen Quelle und werden in der Legende erklärt.
 */

import type { RawMetricKey } from "../analysis/compare";
import type { Messages } from "./de";

const n = (value: number) => new Intl.NumberFormat("en-US").format(value);
const plural = (count: number, one: string, other: string) =>
  `${n(count)} ${count === 1 ? one : other}`;

/** Bezeichnungen der Rohwerte im Vorher-Nachher-Vergleich (Formeltitel stehen im Sprachprofil). */
const metrics: Record<RawMetricKey, string> = {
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
    analysisLanguage: "Text language",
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
  preliminary: "preliminary",
  preliminaryHint:
    "The coefficients of this formula have not yet been checked against the original source.",
  ratingPreliminary: "Rating and traffic light preliminary",
  ratingPreliminaryHint: "The formula source is verified; the rating thresholds are not yet.",
  levelsPreliminary: "Rating preliminary",
  levelsPreliminaryHint:
    "The rating thresholds are not yet verified. The traffic light is the same as for all languages.",
  trafficLabel: "Rating",
  metrics,

  formulas: {
    detailsSummary: "Details: formulas",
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
    },
    filler: {
      title: "Filler words",
    },
    passive: {
      title: "Possible passive",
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
    baselineInfo: (
      date: string,
      scope: string,
      language: string,
      excludesHeadingsAndLists: boolean,
      words: number
    ) =>
      `Baseline from ${date} · ${scope}` +
      (excludesHeadingsAndLists ? " without headings and lists" : "") +
      ` · ${language} · ${plural(words, "word", "words")}`,
    languageChanged: (baselineLanguage: string, currentLanguage: string) =>
      `The baseline was calculated with the text language “${baselineLanguage}”, the current ` +
      `analysis with “${currentLanguage}”. Values from different languages cannot be compared ` +
      "(different formulas and syllable rules). Set a new baseline if needed.",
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
    languageChanged: (language: string) => `Text language: ${language}. Please analyze again.`,
    languageSaveError: (message: string) =>
      `The text language applies to this session, but it could not be stored in the document: ${message}`,
  },

  export: {
    title: "Readability analysis",
    analyzedAt: (date: string, scope: string, language: string) =>
      `Analyzed on ${date}: ${scope}, text language: ${language}.`,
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
      language: string,
      excludesHeadingsAndLists: boolean,
      words: number,
      start: string
    ) =>
      `Baseline from ${date}: ${scope}` +
      (excludesHeadingsAndLists ? " without headings and lists" : "") +
      `, text language: ${language}, ${plural(words, "word", "words")}, text start “${start}”.`,
    baselineMismatch:
      "Note: The baseline and the current analysis refer to different text ranges or settings.",
    disclaimer:
      "The indices only measure sentence and word length. They show where sentences or words are notably long – " +
      "a better score does not automatically mean a better text.",
  },
  web: {
    page: {
      title: "Check readability in the browser",
      subtitle: "Paste text, choose the language, analyze",
      description:
        "Check the readability of a text directly in the browser, with disclosed formulas. The text never leaves your device.",
      intro:
        "Paste a text and click “Analyze”. You get the same figures as in the Word add-in: indices with traffic light, raw values, formulas, causes and style hints.",
      local:
        "Everything runs locally in the browser. The text is neither sent nor stored; it is gone when you close the page. Only the chosen language of the text is stored in the browser. The page forbids itself any outside connection (Content Security Policy in the page source).",
      experiment:
        "An experiment: this page is a test meant to show what is possible with AI. The software has not been reviewed by humans. Use at your own risk.",
      noscript: "This page needs JavaScript. The analysis then runs entirely in your browser.",
      textLabel: "Text",
      placeholder: "Paste your text here …",
      textHint:
        "Every line is a paragraph. Headings start with “# ”, list items with “- ” or “1. ” " +
        "(as in Markdown). This is how the page keeps headings and lists when you paste from Word, " +
        "Google Docs, Obsidian and web pages; bold, italics and links are dropped.",
      excludeHeadings: "Exclude headings and lists",
      highlightBefore: "Sentences with",
      highlightAfter: "words or more",
      showLong: "Reading view",
      editText: "Back to editing",
      highlightHint:
        "The reading view shows the text with headings and lists and marks all sentences of at least this length in yellow (not in headings and lists if that option is on). It also appears after pasting from Word, Google Docs or web pages. The text can only be edited in the text field.",
      scopeLegend: "Analyze",
      scopeAll: "Entire text",
      scopeSelection: "Only the selection in the text field",
      analysisLanguage: "Language of the text",
      analyze: "Analyze",
      clear: "Clear text",
      exportHeading: "Export results",
      exportMarkdown: "Copy as Markdown",
      exportText: "Copy as text",
      exportHint:
        "Copies the latest analysis to the clipboard, with the before/after comparison if a baseline is saved.",
      exportFallback:
        "The clipboard is not available here. Please select the text (Ctrl+A) and copy it (Ctrl+C):",
      disclaimer:
        "The indices only measure sentence and word length. They show where sentences or words are notably long – a better score does not automatically mean a better text.",
      addinLink:
        "The same analysis is available as an add-in for Word and as a plugin for Obsidian.",
    },
    overrides: {
      scope: { document: "entire text" },
      comparison: {
        intro:
          "Save the current analysis as a baseline, revise the text and analyze again. " +
          "The baseline is kept until you close or reload the page.",
      },
      results: {
        causesHint: "Click an entry to select it in the text field (first match).",
        markSentence: "Select sentence in the text field",
        markWord: "Select word in the text field",
      },
      style: {
        clickHint: "Click an entry to select it in the text field.",
      },
      status: {
        fellBack: "Nothing was selected in the text field – the entire text was analyzed.",
        baselineSaved: "Baseline saved. It is kept until you close or reload the page.",
        notFound:
          "The passage was not found in the text field – perhaps the text has changed since. Please analyze again.",
      },
    },
    status: {
      emptyText: "Please paste a text into the text field first.",
      pasted: (headings: number, listItems: number) =>
        `Pasted with ${plural(headings, "heading", "headings")} and ${plural(listItems, "list item", "list items")}.`,
      cleared: "Text and results cleared. A saved baseline is kept.",
      readingView: (count: number, minWords: number) =>
        count === 0
          ? `No sentences with ${n(minWords)} or more words.`
          : `${plural(count, "sentence", "sentences")} with ${n(minWords)} or more words marked in yellow.`,
    },
  },
};
