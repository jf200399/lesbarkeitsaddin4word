/*
 * Aufbau der Anzeige im Task Pane.
 * Texte aus dem Dokument werden ausschließlich über textContent eingefügt (kein innerHTML).
 */

/* global document, HTMLElement, HTMLButtonElement, Node */

import { type AnalysisResult, MIN_WORDS_FOR_RELIABLE_INDICES, type Rating } from "../analysis";
import { type Baseline, type Comparison, textStart } from "../analysis/compare";
import {
  assessmentLabel,
  difficultyColor,
  formatDateTime,
  formatDelta,
  formatNumber,
  formatPercent,
  formulaLines,
  scopeLabel,
} from "./format";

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

function indexCard(
  name: string,
  rating: Rating,
  valueText: string,
  explanation: string
): HTMLElement {
  const card = h(
    "div",
    "card",
    h("div", "card-name", name),
    h("div", "card-value", valueText),
    h("div", "card-label", rating.label),
    h("div", "card-explanation", explanation)
  );
  card.style.borderLeftColor = difficultyColor(rating.difficulty);
  return card;
}

function rawValuesTable(r: AnalysisResult): HTMLElement {
  const rows: [string, string][] = [
    ["Sätze", formatNumber(r.sentences, 0)],
    ["Wörter", formatNumber(r.words, 0)],
    ["Silben", formatNumber(r.syllables, 0)],
    ["Zeichen (ohne Leerzeichen)", formatNumber(r.characters, 0)],
    ["Ø Wörter pro Satz (ASL)", formatNumber(r.avgSentenceLength, 1)],
    ["Ø Silben pro Wort (ASW)", formatNumber(r.avgSyllablesPerWord, 2)],
    [
      "Wörter mit > 6 Buchstaben (IW)",
      `${formatNumber(r.longWords, 0)} · ${formatPercent(r.longWordShare)}`,
    ],
    [
      "Wörter mit ≥ 3 Silben (MS)",
      `${formatNumber(r.polysyllables, 0)} · ${formatPercent(r.polysyllableShare)}`,
    ],
    [
      "Einsilbige Wörter (ES)",
      `${formatNumber(r.monosyllables, 0)} · ${formatPercent(r.monosyllableShare)}`,
    ],
    [
      "Längster Satz",
      r.longestSentence ? `${formatNumber(r.longestSentence.words, 0)} Wörter` : "–",
    ],
  ];
  const table = h("table", "raw");
  for (const [label, value] of rows) {
    table.append(h("tr", undefined, h("th", undefined, label), h("td", undefined, value)));
  }
  return table;
}

function detailsSection(r: AnalysisResult): HTMLElement {
  const details = h("details", "details", h("summary", undefined, "Details: Formeln und WSTF 2–4"));
  for (const line of formulaLines(r)) {
    details.append(
      h(
        "div",
        "formula",
        h("div", "formula-name", line.name),
        h("code", undefined, line.formula),
        h("code", "formula-substituted", line.substituted),
        line.note ? h("div", "formula-note", line.note) : null
      )
    );
  }
  details.append(
    h(
      "p",
      "hint",
      "MS = Anteil Wörter mit ≥ 3 Silben, SL = ASL = Ø Wörter pro Satz, IW = Anteil Wörter mit > 6 Buchstaben, " +
        "ES = Anteil einsilbiger Wörter (jeweils in Prozent). Eingesetzte Werte sind gerundet. " +
        "WSTF 2–4 sind Varianten der Wiener Sachtextformel mit weniger Größen; maßgeblich ist WSTF 1."
    )
  );
  return details;
}

function causesSection(r: AnalysisResult, handlers: ResultHandlers): HTMLElement {
  const section = h("section", "causes", h("h2", undefined, "Wo fällt etwas auf?"));
  section.append(h("p", "hint", "Ein Klick markiert die Stelle im Dokument (erster Treffer)."));

  section.append(h("h3", undefined, "Längste Sätze"));
  const sentences = h("ol", "cause-list");
  for (const s of r.longestSentences) {
    const b = button(
      "",
      "cause",
      () => handlers.onSentenceClick(s.text),
      "Satz im Dokument markieren"
    );
    b.append(
      h("span", "cause-text", textStart(s.text, 70)),
      h("span", "cause-count", `${formatNumber(s.words, 0)} Wörter`)
    );
    sentences.append(h("li", undefined, b));
  }
  section.append(sentences);

  section.append(h("h3", undefined, "Häufigste lange Wörter"));
  if (r.frequentLongWords.length === 0) {
    section.append(h("p", "hint", "Keine Wörter mit ≥ 3 Silben oder > 6 Buchstaben."));
  } else {
    const words = h("ol", "cause-list");
    for (const w of r.frequentLongWords) {
      const b = button(
        "",
        "cause",
        () => handlers.onWordClick(w.word),
        "Wort im Dokument markieren"
      );
      b.append(
        h("span", "cause-text", w.word),
        h(
          "span",
          "cause-count",
          `${formatNumber(w.count, 0)}× · ${w.syllables} Silben · ${w.letters} Buchstaben`
        )
      );
      words.append(h("li", undefined, b));
    }
    section.append(words);
  }
  return section;
}

export function renderResults(
  container: HTMLElement,
  r: AnalysisResult,
  handlers: ResultHandlers
): void {
  container.replaceChildren();

  if (!r.fleschAmstad || !r.wstf1 || !r.lix) {
    container.append(h("p", "notice", "Der Text enthält keine Wörter, die sich auswerten lassen."));
    return;
  }

  if (r.isShortText) {
    container.append(
      h(
        "p",
        "notice",
        `Der Text hat nur ${formatNumber(r.words, 0)} Wörter. Unter ${MIN_WORDS_FOR_RELIABLE_INDICES} Wörtern ` +
          "sind die Indizes wenig aussagekräftig – ein einzelner Satz verschiebt sie stark."
      )
    );
  }

  container.append(
    h(
      "div",
      "cards",
      indexCard(
        "Flesch (Amstad)",
        r.fleschAmstad,
        formatNumber(r.fleschAmstad.value, 1),
        "0–100, höher = leichter lesbar. Aus Satzlänge und Silben pro Wort."
      ),
      indexCard(
        "Wiener Sachtextformel",
        r.wstf1,
        formatNumber(r.wstf1.value, 1),
        "Ungefähre Schulstufe, für die der Text geeignet ist (4 = sehr leicht, 15 = sehr schwer)."
      ),
      indexCard(
        "LIX",
        r.lix,
        formatNumber(r.lix.value, 1),
        "Ø Satzlänge + Anteil Wörter mit > 6 Buchstaben. Niedriger = leichter."
      )
    ),
    h("h2", undefined, "Rohwerte"),
    rawValuesTable(r),
    detailsSection(r),
    causesSection(r, handlers)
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
  return h(
    "div",
    "baseline-info",
    h(
      "div",
      undefined,
      `Ausgangswert vom ${formatDateTime(b.createdAt)} · ${scopeLabel(b.scope)} · ${formatNumber(b.words, 0)} Wörter`
    ),
    h("div", "baseline-text", `„${b.textStart}“`)
  );
}

function comparisonTable(c: Comparison): HTMLElement {
  const table = h(
    "table",
    "comparison",
    h(
      "tr",
      undefined,
      h("th", undefined, "Kennzahl"),
      h("th", "num", "vorher"),
      h("th", "num", "jetzt"),
      h("th", "num", "Differenz")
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
        h("th", undefined, row.label),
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
  container.replaceChildren(h("h2", undefined, "Vorher-Nachher"));

  if (!baseline) {
    container.append(
      h(
        "p",
        "hint",
        "Merken Sie die aktuelle Analyse als Ausgangswert, überarbeiten Sie den Text und analysieren Sie erneut. " +
          "Der Ausgangswert wird mit dem Dokument gespeichert."
      )
    );
  } else {
    container.append(baselineInfo(baseline));
    if (comparison) {
      if (comparison.scopeChanged) {
        container.append(
          h(
            "p",
            "notice",
            `Achtung: Der Ausgangswert bezieht sich auf ${scopeLabel(baseline.scope)}, ` +
              "die aktuelle Analyse auf einen anderen Bereich. Der Vergleich ist nur bedingt aussagekräftig."
          )
        );
      }
      container.append(
        comparisonTable(comparison),
        h(
          "p",
          "hint",
          "„leichter“/„schwerer“ bezieht sich nur auf Satz- und Wortlänge. Rohwerte werden nicht bewertet."
        )
      );
    } else {
      container.append(
        h("p", "hint", "Analysieren Sie erneut, um mit dem Ausgangswert zu vergleichen.")
      );
    }
  }

  const actions = h("div", "actions");
  const setButton = button(
    baseline ? "Aktuelle Analyse als neuen Ausgangswert merken" : "Als Ausgangswert merken",
    "secondary",
    handlers.onSetBaseline
  ) as HTMLButtonElement;
  setButton.disabled = !canSetBaseline;
  actions.append(setButton);
  if (baseline)
    actions.append(button("Ausgangswert verwerfen", "secondary", handlers.onClearBaseline));
  container.append(actions);
}
