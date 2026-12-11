/*
 * Export der Ergebnisse als Markdown oder reiner Text (zum Kopieren).
 * Rein, ohne DOM und Office.js – testbar in Node. Sprache = Oberflächensprache.
 *
 * Der Inhalt wird einmal als neutrale Struktur (Blöcke) aufgebaut und dann
 * als Markdown oder Text ausgegeben – beide Formate enthalten dasselbe.
 */

import type { AnalysisResult } from "../analysis";
import { textStart, type AnalysisScope, type Comparison } from "../analysis/compare";
import { getProfile } from "../analysis/languages";
import { t } from "../i18n";
import {
  assessmentLabel,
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
  shortTextNotice,
  trafficLabel,
  withStatus,
} from "./format";
import type { ExcludedParagraphs } from "./paragraphs";

export interface ExportInput {
  result: AnalysisResult;
  scope: AnalysisScope;
  fellBackToDocument: boolean;
  excluded: ExcludedParagraphs | null;
  analyzedAt: Date;
  /** Vergleich mit dem Ausgangswert; null, wenn keiner gemerkt ist. */
  comparison: Comparison | null;
}

type Block =
  | { kind: "heading"; level: 1 | 2; text: string }
  | { kind: "paragraph"; text: string }
  | { kind: "table"; head: string[]; rows: string[][] }
  | { kind: "list"; ordered: boolean; items: string[] };

/** Länge der Satzanfänge im Export. */
const SENTENCE_START_LENGTH = 100;

function buildBlocks(input: ExportInput): Block[] {
  const m = t();
  const x = m.export;
  const { result: r, comparison } = input;
  const blocks: Block[] = [{ kind: "heading", level: 1, text: x.title }];

  let context = x.analyzedAt(
    formatDateTime(input.analyzedAt.toISOString()),
    scopeLabel(input.scope),
    languageLabel(r.language)
  );
  if (input.fellBackToDocument) context += ` ${x.selectionWasEmpty}`;
  blocks.push({ kind: "paragraph", text: context });
  if (input.excluded) blocks.push({ kind: "paragraph", text: excludedSummary(input.excluded) });

  if (!r.indices) {
    blocks.push({ kind: "paragraph", text: m.results.noWords });
    return blocks;
  }
  if (r.isShortText) {
    blocks.push({ kind: "paragraph", text: shortTextNotice(x.shortText(r.words), r) });
  }

  blocks.push(
    { kind: "heading", level: 2, text: x.indices },
    {
      kind: "table",
      head: [x.index, x.value, x.rating, m.trafficLabel],
      // Karten laut Sprachprofil; reine Hinweiskarten ohne Wert und Ampel
      rows: cardViews(r).map((card) =>
        card.kind === "hint"
          ? [card.title, "–", card.text, "–"]
          : [
              withStatus(card.title, card.preliminary ? "unverified" : "verified"),
              formatNumber(card.value, 1),
              card.ratingPreliminary
                ? `${card.level} (${card.levelsOnlyPreliminary ? m.levelsPreliminary : m.ratingPreliminary})`
                : card.level,
              card.traffic ? trafficLabel(card.traffic) : "–",
            ]
      ),
    },
    { kind: "heading", level: 2, text: m.raw.heading },
    { kind: "table", head: [m.comparison.metric, x.value], rows: rawValueRows(r) },
    { kind: "heading", level: 2, text: x.formulas },
    {
      kind: "list",
      ordered: false,
      items: formulaLines(r).map(
        (l) =>
          `${withStatus(l.name, l.preliminary ? "unverified" : "verified")}: ${l.formula} → ${l.substituted}${l.note ? ` (${l.note})` : ""}`
      ),
    },
    { kind: "heading", level: 2, text: m.results.longestSentences },
    {
      kind: "list",
      ordered: true,
      items: r.longestSentences.map(
        (s) => `${m.quote(textStart(s.text, SENTENCE_START_LENGTH))} (${m.words(s.words)})`
      ),
    },
    { kind: "heading", level: 2, text: m.results.frequentLongWords }
  );
  blocks.push(
    r.frequentLongWords.length > 0
      ? {
          kind: "list",
          ordered: true,
          items: r.frequentLongWords.map(
            (w) => `${w.word} ${x.longWordInfo(w.count, w.syllables, w.letters)}`
          ),
        }
      : { kind: "paragraph", text: x.none }
  );

  const s = r.style;
  const top = (words: { word: string; count: number }[]) =>
    words.length > 0 ? words.map((w) => `${w.word} (${m.times(w.count)})`).join(", ") : "–";
  const examples = (sentences: string[]) =>
    sentences.length > 0
      ? sentences
          .slice(0, 3)
          .map((e) => m.quote(textStart(e, 60)))
          .join(", ")
      : "–";
  const secondaryRule = profileOf(r).style.secondaryPassive;
  const secondaryRows: string[][] =
    secondaryRule && s.secondaryPassive
      ? [
          [
            localized(secondaryRule.title),
            x.shareOfSentences(
              formatPercent(s.secondaryPassive.share),
              s.secondaryPassive.sentences,
              r.sentences
            ),
            examples(s.secondaryPassive.examples),
          ],
        ]
      : [];
  blocks.push(
    { kind: "heading", level: 2, text: m.style.heading },
    { kind: "paragraph", text: m.style.hint },
    {
      kind: "table",
      head: [x.hint, x.share, x.topMatches],
      rows: [
        [
          m.style.nominal.title,
          x.shareOfWords(formatPercent(s.nominalShare), s.nominalWords),
          top(s.frequentNominalWords),
        ],
        [
          m.style.filler.title,
          x.shareOfWords(formatPercent(s.fillerShare), s.fillerWords),
          top(s.frequentFillerWords),
        ],
        [
          m.style.passive.title,
          x.shareOfSentences(formatPercent(s.passiveShare), s.passiveSentences, r.sentences),
          examples(s.passiveExamples),
        ],
        ...secondaryRows,
      ],
    }
  );

  if (comparison) {
    const b = comparison.baseline;
    blocks.push(
      { kind: "heading", level: 2, text: m.comparison.heading },
      {
        kind: "paragraph",
        text: x.baseline(
          formatDateTime(b.createdAt),
          scopeLabel(b.scope),
          languageLabel(b.language),
          b.excludesHeadingsAndLists,
          b.words,
          b.textStart
        ),
      }
    );
    if (comparison.languageChanged) {
      // Kein Vergleich über Sprachgrenzen hinweg, nur der Hinweis
      blocks.push({
        kind: "paragraph",
        text: m.comparison.languageChanged(
          languageLabel(b.language),
          languageLabel(comparison.language)
        ),
      });
      blocks.push({ kind: "paragraph", text: x.disclaimer });
      return blocks;
    }
    if (comparison.scopeChanged || comparison.exclusionChanged) {
      blocks.push({ kind: "paragraph", text: x.baselineMismatch });
    }
    const fmt = (v: number | null, decimals: number) =>
      v === null ? "–" : formatNumber(v, decimals);
    blocks.push({
      kind: "table",
      head: [m.comparison.metric, m.comparison.before, m.comparison.now, m.comparison.delta],
      rows: comparison.rows.map((row) => [
        metricLabel(row.key, getProfile(comparison.language)),
        fmt(row.baseline, row.decimals),
        fmt(row.current, row.decimals),
        row.delta === null
          ? "–"
          : `${formatDelta(row.delta, row.decimals)}${row.assessment ? ` ${assessmentLabel(row.assessment)}` : ""}`,
      ]),
    });
  }

  blocks.push({ kind: "paragraph", text: x.disclaimer });
  return blocks;
}

// ---------------------------------------------------------------------------
// Markdown
// ---------------------------------------------------------------------------

/** Maskiert Zeichen mit Markdown-Bedeutung, damit Dokumenttext unverändert erscheint. */
export function escapeMarkdown(text: string): string {
  return text.replace(/[\\`*_[\]<>#|]/g, (ch) => `\\${ch}`).replace(/\s*[\r\n]+\s*/g, " ");
}

function blockToMarkdown(block: Block): string {
  switch (block.kind) {
    case "heading":
      return `${"#".repeat(block.level)} ${escapeMarkdown(block.text)}`;
    case "paragraph":
      return escapeMarkdown(block.text);
    case "list":
      return block.items
        .map((item, i) => `${block.ordered ? `${i + 1}.` : "-"} ${escapeMarkdown(item)}`)
        .join("\n");
    case "table": {
      const row = (cells: string[]) => `| ${cells.map(escapeMarkdown).join(" | ")} |`;
      return [
        row(block.head),
        `|${block.head.map(() => " --- |").join("")}`,
        ...block.rows.map(row),
      ].join("\n");
    }
  }
}

export function exportMarkdown(input: ExportInput): string {
  return buildBlocks(input).map(blockToMarkdown).join("\n\n") + "\n";
}

// ---------------------------------------------------------------------------
// Reiner Text
// ---------------------------------------------------------------------------

function blockToText(block: Block): string {
  switch (block.kind) {
    case "heading":
      return `${block.text}\n${(block.level === 1 ? "=" : "-").repeat(block.text.length)}`;
    case "paragraph":
      return block.text;
    case "list":
      return block.items
        .map((item, i) => `${block.ordered ? `${i + 1}.` : "-"} ${item}`)
        .join("\n");
    case "table":
      // Erste Spalte als Bezeichnung, übrige Spalten mit Spaltenname
      return block.rows
        .map((cells) => {
          if (cells.length === 2) return `${cells[0]}: ${cells[1]}`;
          const rest = cells.slice(1).map((cell, i) => `${block.head[i + 1]} ${cell}`);
          return `${cells[0]}: ${rest.join(" · ")}`;
        })
        .join("\n");
  }
}

export function exportText(input: ExportInput): string {
  return buildBlocks(input).map(blockToText).join("\n\n") + "\n";
}
