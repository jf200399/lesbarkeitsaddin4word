/*
 * Aufbau der Anzeige im Task Pane.
 * Texte aus dem Dokument werden ausschließlich über textContent eingefügt (kein innerHTML).
 */

/* global document, Document, HTMLElement, HTMLButtonElement, Node */

import {
  type AnalysisResult,
  MIN_WORDS_FOR_RELIABLE_INDICES,
  type StyleResult,
  type WordCount,
} from "../analysis";
import { type Baseline, type Comparison, textStart } from "../analysis/compare";
import { getProfile } from "../analysis/languages";
import type { StyleRules } from "../analysis/languages/types";
import { type Messages, t } from "../i18n";
import type { ExcludedParagraphs } from "./paragraphs";
import {
  assessmentLabel,
  type CardView,
  cardViews,
  excludedSummary,
  formatDateTime,
  formatDelta,
  formatNumber,
  formatPercent,
  formulaLines,
  languageLabel,
  localized,
  metricLabel,
  profileOf,
  rawValueRows,
  scopeLabel,
  trafficColor,
  shortTextNotice,
  trafficLabel,
} from "./format";

/** Schlüssel der festen HTML-Texte (Attribut data-i18n). */
export type StaticTextKey = keyof Messages["html"];

/**
 * Setzt die festen Texte im HTML (Elemente mit data-i18n="schlüssel"), den Titel und
 * das lang-Attribut in der aktuellen Oberflächensprache. Liefert unbekannte Schlüssel zurück.
 */
export function applyStaticTexts(doc: Document): string[] {
  const m = t();
  const unknown: string[] = [];
  doc.documentElement.lang = m.htmlLang;
  doc.title = m.html.title;
  for (const element of Array.from(doc.querySelectorAll<HTMLElement>("[data-i18n]"))) {
    const key = element.dataset.i18n ?? "";
    if (key in m.html) element.textContent = m.html[key as StaticTextKey];
    else unknown.push(key);
  }
  return unknown;
}

type Child = Node | string | null | undefined | false;

/** Erzeugt ein Element mit Klassen und Kindern; Zeichenketten werden als Text eingefügt. */
function h(tag: string, className?: string, ...children: Child[]): HTMLElement {
  const element = document.createElement(tag);
  if (className) element.className = className;
  for (const child of children) {
    if (child === null || child === undefined || child === false) continue;
    element.append(typeof child === "string" ? document.createTextNode(child) : child);
  }
  return element;
}

function button(
  label: string,
  className: string,
  onClick: () => void,
  title?: string
): HTMLElement {
  const b = h("button", className, label) as HTMLButtonElement;
  b.type = "button";
  if (title) b.title = title;
  b.addEventListener("click", onClick);
  return b;
}

// ---------------------------------------------------------------------------
// Ergebnisse
// ---------------------------------------------------------------------------

export interface ResultHandlers {
  onSentenceClick: (sentence: string) => void;
  onWordClick: (word: string) => void;
}

/** Kennzeichnung „vorläufig“ für Formeln mit ungeprüften Koeffizienten. */
function preliminaryBadge(): HTMLElement {
  const badge = h("span", "preliminary", t().preliminary);
  badge.title = t().preliminaryHint;
  return badge;
}

function indexCard(view: CardView): HTMLElement {
  if (view.kind === "hint") {
    // Reiner Hinweis: grau, ohne Wert und Ampel
    return h(
      "div",
      "card hint-card",
      h("div", "card-head", h("span", "card-name", view.title)),
      h("div", "card-explanation", view.text)
    );
  }
  const card = h(
    "div",
    "card",
    h(
      "div",
      "card-head",
      h("span", "card-name", view.title),
      view.preliminary && preliminaryBadge(),
      view.traffic &&
        h(
          "span",
          `card-traffic ${view.traffic}`,
          `${t().trafficLabel}: ${trafficLabel(view.traffic)}`
        )
    ),
    h("div", "card-value", formatNumber(view.value, 1)),
    h("div", "card-label", view.level),
    h("div", "card-explanation", view.explanation)
  );
  if (view.ratingPreliminary) {
    const levelsOnly = view.levelsOnlyPreliminary;
    const line = h(
      "div",
      "card-rating-preliminary",
      levelsOnly ? t().levelsPreliminary : t().ratingPreliminary
    );
    line.title = levelsOnly ? t().levelsPreliminaryHint : t().ratingPreliminaryHint;
    card.append(line);
  }
  if (view.tooltip) card.title = view.tooltip;
  if (view.traffic) card.style.borderLeftColor = trafficColor(view.traffic);
  return card;
}

function rawValuesTable(r: AnalysisResult): HTMLElement {
  const rows = rawValueRows(r);
  const table = h("table", "raw");
  for (const [label, value] of rows) {
    table.append(h("tr", undefined, h("th", undefined, label), h("td", undefined, value)));
  }
  return table;
}

function detailsSection(r: AnalysisResult): HTMLElement {
  const details = h("details", "details", h("summary", undefined, t().formulas.detailsSummary));
  for (const line of formulaLines(r)) {
    details.append(
      h(
        "div",
        "formula",
        h(
          "div",
          "formula-name",
          line.name,
          line.preliminary && " ",
          line.preliminary && preliminaryBadge()
        ),
        h("code", undefined, line.formula),
        h("code", "formula-substituted", line.substituted),
        line.note ? h("div", "formula-note", line.note) : null
      )
    );
  }
  details.append(h("p", "hint", localized(profileOf(r).formulaLegend)));
  return details;
}

function causesSection(r: AnalysisResult, handlers: ResultHandlers): HTMLElement {
  const m = t();
  const section = h("section", "causes", h("h2", undefined, m.results.causesHeading));
  section.append(h("p", "hint", m.results.causesHint));

  section.append(h("h3", undefined, m.results.longestSentences));
  const sentences = h("ol", "cause-list");
  for (const s of r.longestSentences) {
    const b = button("", "cause", () => handlers.onSentenceClick(s.text), m.results.markSentence);
    b.append(
      h("span", "cause-text", textStart(s.text, 70)),
      h("span", "cause-count", m.words(s.words))
    );
    sentences.append(h("li", undefined, b));
  }
  section.append(sentences);

  section.append(h("h3", undefined, m.results.frequentLongWords));
  if (r.frequentLongWords.length === 0) {
    section.append(h("p", "hint", m.results.noLongWords));
  } else {
    const words = h("ol", "cause-list");
    for (const w of r.frequentLongWords) {
      const b = button("", "cause", () => handlers.onWordClick(w.word), m.results.markWord);
      b.append(
        h("span", "cause-text", w.word),
        h("span", "cause-count", m.results.longWordInfo(w.count, w.syllables, w.letters))
      );
      words.append(h("li", undefined, b));
    }
    section.append(words);
  }
  return section;
}

/** Aufklappbare Liste mit klickbaren Wörtern (Wort + Häufigkeit). */
function wordList(words: WordCount[], onClick: (word: string) => void): HTMLElement {
  const list = h("ol", "cause-list");
  for (const w of words) {
    const b = button("", "cause", () => onClick(w.word), t().results.markWord);
    b.append(h("span", "cause-text", w.word), h("span", "cause-count", t().times(w.count)));
    list.append(h("li", undefined, b));
  }
  return list;
}

/** Aufklappbare Liste mit klickbaren Sätzen (Satzanfang); null, wenn leer. */
function sentenceList(
  sentences: string[],
  onClick: (sentence: string) => void
): HTMLElement | null {
  if (sentences.length === 0) return null;
  const list = h("ol", "cause-list");
  for (const sentence of sentences) {
    const b = button("", "cause", () => onClick(sentence), t().results.markSentence);
    b.append(h("span", "cause-text", textStart(sentence, 70)));
    list.append(h("li", undefined, b));
  }
  return list;
}

/** Eine Zeile der Stil-Hinweise: Überschrift mit Kennzahl, aufklappbar mit den Fundstellen. */
function styleIndicator(
  title: string,
  summary: string,
  explanation: string,
  content: HTMLElement | null,
  note?: string
): HTMLElement {
  const details = h(
    "details",
    "style-indicator",
    h("summary", undefined, h("span", "style-title", title), h("span", "style-value", summary))
  );
  details.append(h("p", "hint", explanation));
  if (note) details.append(h("p", "style-note", note));
  details.append(content ?? h("p", "hint", t().style.noMatches));
  return details;
}

function styleSection(
  style: StyleResult,
  rules: StyleRules,
  sentenceCount: number,
  handlers: ResultHandlers
): HTMLElement {
  const m = t().style;
  const section = h("section", "style", h("h2", undefined, m.heading));
  section.append(h("p", "hint", `${m.hint} ${m.clickHint}`));

  section.append(
    styleIndicator(
      m.nominal.title,
      m.wordShare(formatPercent(style.nominalShare), style.nominalWords),
      localized(rules.explanations.nominal),
      style.frequentNominalWords.length > 0
        ? wordList(style.frequentNominalWords, handlers.onWordClick)
        : null
    ),
    styleIndicator(
      m.filler.title,
      m.wordShare(formatPercent(style.fillerShare), style.fillerWords),
      localized(rules.explanations.filler),
      style.frequentFillerWords.length > 0
        ? wordList(style.frequentFillerWords, handlers.onWordClick)
        : null
    )
  );

  section.append(
    styleIndicator(
      m.passive.title,
      m.sentenceShare(style.passiveSentences, sentenceCount, formatPercent(style.passiveShare)),
      localized(rules.explanations.passive),
      sentenceList(style.passiveExamples, handlers.onSentenceClick),
      rules.passiveNote ? localized(rules.passiveNote) : undefined
    )
  );

  // Weitere Passiv-Form des Profils (pt: „vendem-se“) als eigene Zeile
  const secondary = rules.secondaryPassive;
  if (secondary && style.secondaryPassive) {
    const hits = style.secondaryPassive;
    section.append(
      styleIndicator(
        localized(secondary.title),
        m.sentenceShare(hits.sentences, sentenceCount, formatPercent(hits.share)),
        localized(secondary.explanation),
        sentenceList(hits.examples, handlers.onSentenceClick),
        secondary.note ? localized(secondary.note) : undefined
      )
    );
  }
  return section;
}

export function renderResults(
  container: HTMLElement,
  r: AnalysisResult,
  handlers: ResultHandlers,
  excluded: ExcludedParagraphs | null = null
): void {
  const m = t();
  container.replaceChildren();

  if (excluded) container.append(h("p", "info", excludedSummary(excluded)));

  if (!r.indices) {
    container.append(h("p", "notice", m.results.noWords));
    return;
  }

  if (r.isShortText) {
    container.append(
      h(
        "p",
        "notice",
        shortTextNotice(m.results.shortText(r.words, MIN_WORDS_FOR_RELIABLE_INDICES), r)
      )
    );
  }

  container.append(
    h("div", "cards", ...cardViews(r).map(indexCard)),
    h("h2", undefined, m.raw.heading),
    rawValuesTable(r),
    detailsSection(r),
    causesSection(r, handlers),
    styleSection(r.style, profileOf(r).style, r.sentences, handlers)
  );
}

// ---------------------------------------------------------------------------
// Vorher-Nachher-Vergleich
// ---------------------------------------------------------------------------

export interface ComparisonHandlers {
  onSetBaseline: () => void;
  onClearBaseline: () => void;
}

function baselineInfo(b: Baseline): HTMLElement {
  const m = t();
  return h(
    "div",
    "baseline-info",
    h(
      "div",
      undefined,
      m.comparison.baselineInfo(
        formatDateTime(b.createdAt),
        scopeLabel(b.scope),
        languageLabel(b.language),
        b.excludesHeadingsAndLists,
        b.words
      )
    ),
    h("div", "baseline-text", m.quote(b.textStart))
  );
}

function comparisonTable(c: Comparison): HTMLElement {
  const m = t().comparison;
  const table = h(
    "table",
    "comparison",
    h(
      "tr",
      undefined,
      h("th", undefined, m.metric),
      h("th", "num", m.before),
      h("th", "num", m.now),
      h("th", "num", m.delta)
    )
  );
  for (const row of c.rows) {
    const fmt = (v: number | null) => (v === null ? "–" : formatNumber(v, row.decimals));
    const deltaCell = h(
      "td",
      `num delta ${row.assessment ?? "neutral"}`,
      row.delta === null ? "–" : formatDelta(row.delta, row.decimals)
    );
    const label = assessmentLabel(row.assessment);
    if (label) deltaCell.append(h("span", "delta-label", ` ${label}`));
    table.append(
      h(
        "tr",
        row.assessment === null ? "raw-row" : "index-row",
        h("th", undefined, metricLabel(row.key, getProfile(c.language))),
        h("td", "num", fmt(row.baseline)),
        h("td", "num", fmt(row.current)),
        deltaCell
      )
    );
  }
  return table;
}

/**
 * Bereich „Vorher-Nachher“: ohne Ausgangswert nur der Button zum Merken,
 * mit Ausgangswert dessen Beschreibung und – nach einer Analyse – der Vergleich.
 */
export function renderComparison(
  container: HTMLElement,
  baseline: Baseline | null,
  comparison: Comparison | null,
  canSetBaseline: boolean,
  handlers: ComparisonHandlers
): void {
  const m = t().comparison;
  container.replaceChildren(h("h2", undefined, m.heading));

  if (!baseline) {
    container.append(h("p", "hint", m.intro));
  } else {
    container.append(baselineInfo(baseline));
    if (comparison?.languageChanged) {
      // Kein Vergleich über Sprachgrenzen hinweg, nur der Hinweis
      container.append(
        h(
          "p",
          "notice",
          m.languageChanged(languageLabel(baseline.language), languageLabel(comparison.language))
        )
      );
    } else if (comparison) {
      if (comparison.exclusionChanged) {
        container.append(h("p", "notice", m.exclusionChanged(baseline.excludesHeadingsAndLists)));
      }
      if (comparison.scopeChanged) {
        container.append(h("p", "notice", m.scopeChanged(scopeLabel(baseline.scope))));
      }
      container.append(comparisonTable(comparison), h("p", "hint", m.deltaHint));
    } else {
      container.append(h("p", "hint", m.analyzeAgain));
    }
  }

  const actions = h("div", "actions");
  const setButton = button(
    baseline ? m.setNewBaseline : m.setBaseline,
    "secondary",
    handlers.onSetBaseline
  ) as HTMLButtonElement;
  setButton.disabled = !canSetBaseline;
  actions.append(setButton);
  if (baseline) actions.append(button(m.clearBaseline, "secondary", handlers.onClearBaseline));
  container.append(actions);
}
