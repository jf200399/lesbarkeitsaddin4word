/*
 * Leseansicht der Webseite: der Text des Textfelds in Abschnitte zerlegt, lange Sätze markiert
 * (Gegenstück zur Satz-Hervorhebung im Add-in, highlight.ts). Rein, ohne DOM – testbar in Node.
 *
 * Die Abschnitte ergeben zusammen genau den Text des Textfelds (mit „# “, „- “ und Zeilenumbrüchen),
 * damit die Leseansicht dem Textfeld Zeichen für Zeichen entspricht.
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

export interface ReadingView {
  segments: ReadingSegment[];
  /** Zahl der markierten Sätze. */
  longSentences: number;
}

/** Hängt Text an; benachbarte Abschnitte derselben Art werden zusammengelegt. */
function push(segments: ReadingSegment[], text: string, long: boolean): void {
  if (text === "") return;
  const last = segments[segments.length - 1];
  if (last && last.long === long && !long) last.text += text;
  else segments.push({ text, long });
}

/**
 * Zerlegt den Text und markiert alle Sätze mit mindestens `minWords` Wörtern.
 * Mit `excludeHeadingsAndLists` bleiben Überschriften und Listenpunkte unmarkiert
 * (wie die Hervorhebung im Add-in bei aktiver Option).
 */
export function readingView(
  value: string,
  minWords: number,
  rules: TextRules,
  excludeHeadingsAndLists: boolean
): ReadingView {
  const segments: ReadingSegment[] = [];
  let longSentences = 0;

  // Zeilen samt Trennzeichen, damit nichts verloren geht
  for (const part of value.split(/(\r\n|[\r\n\v\f\u2028\u2029])/)) {
    if (part === "") continue;
    if (/^(?:\r\n|[\r\n\v\f\u2028\u2029])$/.test(part)) {
      push(segments, part, false);
      continue;
    }
    // parseLines entfernt nur am Anfang Zeichen – der Rest ist ein Ende der Zeile
    const line = parseLines(part)[0];
    const prefix = part.slice(0, part.length - line.text.length);
    push(segments, prefix, false);
    if (excludeHeadingsAndLists && line.kind !== "normal") {
      push(segments, line.text, false);
      continue;
    }

    let cursor = 0;
    for (const sentence of tokenize(line.text, {}, rules)) {
      const found = findSentence(line.text.slice(cursor), sentence.text);
      if (!found) continue;
      const start = cursor + found.start;
      const end = cursor + found.end;
      const long = sentence.words.length >= minWords;
      push(segments, line.text.slice(cursor, start), false);
      push(segments, line.text.slice(start, end), long);
      if (long) longSentences++;
      cursor = end;
    }
    push(segments, line.text.slice(cursor), false);
  }
  return { segments, longSentences };
}
