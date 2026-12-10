/*
 * Export der Ergebnisse als Markdown oder reiner Text (zum Kopieren).
 * Rein, ohne DOM und Office.js – testbar in Node.
 *
 * Der Inhalt wird einmal als neutrale Struktur (Blöcke) aufgebaut und dann
 * als Markdown oder Text ausgegeben – beide Formate enthalten dasselbe.
 */

import type { AnalysisResult } from "../analysis";
import { textStart, type AnalysisScope, type Comparison } from "../analysis/compare";
import {
  assessmentLabel,
  excludedSummary,
  formatDateTime,
  formatDelta,
  formatNumber,
  formatPercent,
  formulaLines,
  rawValueRows,
  scopeLabel,
  trafficLabel,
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

const DISCLAIMER =
  "Die Indizes messen nur Satz- und Wortlänge. Sie zeigen, wo Sätze oder Wörter auffällig lang sind – " +
  "ein besserer Wert bedeutet nicht automatisch einen besseren Text.";

function buildBlocks(input: ExportInput): Block[] {
  const { result: r, comparison } = input;
  const blocks: Block[] = [{ kind: "heading", level: 1, text: "Lesbarkeitsanalyse" }];

  let context = `Analysiert am ${formatDateTime(input.analyzedAt.toISOString())}: ${scopeLabel(input.scope)}.`;
  if (input.fellBackToDocument) context += " (Die Markierung war leer.)";
  blocks.push({ kind: "paragraph", text: context });
  if (input.excluded) blocks.push({ kind: "paragraph", text: excludedSummary(input.excluded) });

  if (!r.fleschAmstad || !r.wstf1 || !r.lix) {
    blocks.push({
      kind: "paragraph",
      text: "Der Text enthält keine Wörter, die sich auswerten lassen.",
    });
    return blocks;
  }
  if (r.isShortText) {
    blocks.push({
      kind: "paragraph",
      text: `Hinweis: Der Text hat nur ${formatNumber(r.words, 0)} Wörter – die Indizes sind wenig aussagekräftig.`,
    });
  }

  blocks.push(
    { kind: "heading", level: 2, text: "Indizes" },
    {
      kind: "table",
      head: ["Index", "Wert", "Einordnung", "Ampel"],
      rows: [
        [
          "Flesch (Amstad)",
          formatNumber(r.fleschAmstad.value, 1),
          r.fleschAmstad.label,
          trafficLabel(r.fleschAmstad.traffic),
        ],
        [
          "Wiener Sachtextformel 1",
          formatNumber(r.wstf1.value, 1),
          r.wstf1.label,
          trafficLabel(r.wstf1.traffic),
        ],
        ["LIX", formatNumber(r.lix.value, 1), r.lix.label, trafficLabel(r.lix.traffic)],
      ],
    },
    { kind: "heading", level: 2, text: "Rohwerte" },
    { kind: "table", head: ["Kennzahl", "Wert"], rows: rawValueRows(r) },
    { kind: "heading", level: 2, text: "Formeln mit eingesetzten Werten" },
    {
      kind: "list",
      ordered: false,
      items: formulaLines(r).map(
        (l) => `${l.name}: ${l.formula} → ${l.substituted}${l.note ? ` (${l.note})` : ""}`
      ),
    },
    { kind: "heading", level: 2, text: "Längste Sätze" },
    {
      kind: "list",
      ordered: true,
      items: r.longestSentences.map(
        (s) => `„${textStart(s.text, SENTENCE_START_LENGTH)}“ (${formatNumber(s.words, 0)} Wörter)`
      ),
    },
    { kind: "heading", level: 2, text: "Häufigste lange Wörter" }
  );
  blocks.push(
    r.frequentLongWords.length > 0
      ? {
          kind: "list",
          ordered: true,
          items: r.frequentLongWords.map(
            (w) =>
              `${w.word} (${formatNumber(w.count, 0)}×, ${w.syllables} Silben, ${w.letters} Buchstaben)`
          ),
        }
      : { kind: "paragraph", text: "Keine." }
  );

  const s = r.style;
  const top = (words: { word: string; count: number }[]) =>
    words.length > 0
      ? words.map((w) => `${w.word} (${formatNumber(w.count, 0)}×)`).join(", ")
      : "–";
  blocks.push(
    { kind: "heading", level: 2, text: "Stil-Hinweise" },
    {
      kind: "paragraph",
      text: "Einfache Heuristiken – sie zeigen Auffälligkeiten, keine Fehler, und können sich irren.",
    },
    {
      kind: "table",
      head: ["Hinweis", "Anteil", "Häufigste Fundstellen"],
      rows: [
        [
          "Nominalstil",
          `${formatPercent(s.nominalShare)} der Wörter (${formatNumber(s.nominalWords, 0)})`,
          top(s.frequentNominalWords),
        ],
        [
          "Füllwörter",
          `${formatPercent(s.fillerShare)} der Wörter (${formatNumber(s.fillerWords, 0)})`,
          top(s.frequentFillerWords),
        ],
        [
          "Passiv-Verdacht",
          `${formatPercent(s.passiveShare)} der Sätze (${formatNumber(s.passiveSentences, 0)} von ${formatNumber(r.sentences, 0)})`,
          s.passiveExamples.length > 0
            ? s.passiveExamples
                .slice(0, 3)
                .map((t) => `„${textStart(t, 60)}“`)
                .join(", ")
            : "–",
        ],
      ],
    }
  );

  if (comparison) {
    const b = comparison.baseline;
    blocks.push(
      { kind: "heading", level: 2, text: "Vorher-Nachher" },
      {
        kind: "paragraph",
        text:
          `Ausgangswert vom ${formatDateTime(b.createdAt)}: ${scopeLabel(b.scope)}` +
          (b.excludesHeadingsAndLists ? " ohne Überschriften und Listen" : "") +
          `, ${formatNumber(b.words, 0)} Wörter, Textanfang „${b.textStart}“.`,
      }
    );
    if (comparison.scopeChanged || comparison.exclusionChanged) {
      blocks.push({
        kind: "paragraph",
        text: "Achtung: Ausgangswert und aktuelle Analyse beziehen sich auf unterschiedliche Textbereiche oder Einstellungen.",
      });
    }
    const fmt = (v: number | null, decimals: number) =>
      v === null ? "–" : formatNumber(v, decimals);
    blocks.push({
      kind: "table",
      head: ["Kennzahl", "vorher", "jetzt", "Differenz"],
      rows: comparison.rows.map((row) => [
        row.label,
        fmt(row.baseline, row.decimals),
        fmt(row.current, row.decimals),
        row.delta === null
          ? "–"
          : `${formatDelta(row.delta, row.decimals)}${row.assessment ? ` ${assessmentLabel(row.assessment)}` : ""}`,
      ]),
    });
  }

  blocks.push({ kind: "paragraph", text: DISCLAIMER });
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
