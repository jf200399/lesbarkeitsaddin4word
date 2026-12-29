/*
 * Leseansicht der Webseite: der Text des Textfelds formatiert (Überschriften, Listen) und mit
 * markierten langen Sätzen (Gegenstück zur Satz-Hervorhebung im Add-in, highlight.ts).
 * Nur zum Lesen; bearbeitet wird im Textfeld. Rein, ohne DOM – testbar in Node.
 */

import type { TextRules } from "../analysis/languages/types";
import { tokenize } from "../analysis/tokenize";
import { findSentence } from "./selection";
import { parseLines } from "./structure";

export interface ReadingSegment {
  text: string;
  /** Langer Satz (mindestens minWords Wörter). */
  long: boolean;
}

export type ReadingBlockKind = "heading" | "bullet" | "numbered" | "paragraph";

export interface ReadingBlock {
  kind: ReadingBlockKind;
  /** Ebene der Überschrift (Zahl der „#“, 1–6); sonst 0. */
  level: number;
  /** Text der Zeile ohne Zeichen am Anfang, in Abschnitte zerlegt. */
  segments: ReadingSegment[];
}

export interface ReadingView {
  /** Nichtleere Zeilen des Textfelds in ihrer Reihenfolge. */
  blocks: ReadingBlock[];
  /** Zahl der markierten Sätze. */
  longSentences: number;
}

/** Hängt Text an; benachbarte normale Abschnitte werden zusammengelegt. */
function push(segments: ReadingSegment[], text: string, long: boolean): void {
  if (text === "") return;
  const last = segments[segments.length - 1];
  if (last && !last.long && !long) last.text += text;
  else segments.push({ text, long });
}

/** Art des Blocks aus der Zeilenart und den Zeichen am Anfang der Zeile. */
function blockKind(kind: string, prefix: string): { kind: ReadingBlockKind; level: number } {
  if (kind === "heading") return { kind: "heading", level: (/#+/.exec(prefix)?.[0] ?? "#").length };
  if (kind === "list") return { kind: /\d|\w\)/.test(prefix) ? "numbered" : "bullet", level: 0 };
  return { kind: "paragraph", level: 0 };
}

/**
 * Zerlegt den Text in Blöcke und markiert alle Sätze mit mindestens `minWords` Wörtern.
 * Mit `excludeHeadingsAndLists` bleiben Überschriften und Listenpunkte unmarkiert
 * (wie die Hervorhebung im Add-in bei aktiver Option). Leere Zeilen entfallen.
 */
export function readingView(
  value: string,
  minWords: number,
  rules: TextRules,
  excludeHeadingsAndLists: boolean
): ReadingView {
  const blocks: ReadingBlock[] = [];
  let longSentences = 0;

  for (const raw of value.split(/\r\n|[\r\n\v\f\u2028\u2029]/)) {
    const line = parseLines(raw)[0];
    const text = line.text.trim();
    if (text === "") continue;
    // parseLines entfernt nur am Anfang Zeichen – der Rest ist ein Ende der Zeile
    const prefix = raw.slice(0, raw.length - line.text.length);
    const segments: ReadingSegment[] = [];
    blocks.push({ ...blockKind(line.kind, prefix), segments });

    if (excludeHeadingsAndLists && line.kind !== "normal") {
      push(segments, text, false);
      continue;
    }
    let cursor = 0;
    for (const sentence of tokenize(text, {}, rules)) {
      const found = findSentence(text.slice(cursor), sentence.text);
      if (!found) continue;
      const start = cursor + found.start;
      const end = cursor + found.end;
      const long = sentence.words.length >= minWords;
      push(segments, text.slice(cursor, start), false);
      push(segments, text.slice(start, end), long);
      if (long) longSentences++;
      cursor = end;
    }
    push(segments, text.slice(cursor), false);
  }
  return { blocks, longSentences };
}
