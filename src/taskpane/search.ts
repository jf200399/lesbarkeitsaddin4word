/*
 * Suchtexte für Word (body.search) erzeugen. Rein, ohne Office.js – testbar in Node.
 *
 * Word-Suche ohne Platzhalter:
 * - Der Suchtext darf höchstens 255 Zeichen lang sein.
 * - „^“ leitet Sonderzeichen ein (^p, ^t …) und muss als „^^“ geschrieben werden.
 * - Ein Tabulator wird als „^t“ gesucht.
 */

/** Maximale Länge eines Suchtextes in Word. */
export const WORD_SEARCH_MAX_LENGTH = 255;

/** Länge des kurzen Ersatz-Suchtextes, falls der lange nicht gefunden wird. */
export const SHORT_SEARCH_LENGTH = 40;

/** Maskiert Zeichen, die in der Word-Suche eine Sonderbedeutung haben. */
export function escapeForWordSearch(text: string): string {
  return text.replace(/\^/g, "^^").replace(/\t/g, "^t");
}

/**
 * Längster Anfang des Textes, der maskiert höchstens `maxLength` Zeichen hat.
 * Wird gekürzt, endet er an einer Wortgrenze (sofern sinnvoll möglich).
 * Liefert den bereits maskierten Suchtext.
 */
export function searchPrefix(text: string, maxLength = WORD_SEARCH_MAX_LENGTH): string {
  const clean = text.trim();
  if (escapeForWordSearch(clean).length <= maxLength) return escapeForWordSearch(clean);

  // Zeichenweise kürzen, bis die maskierte Länge passt
  let end = Math.min(clean.length, maxLength);
  while (end > 0 && escapeForWordSearch(clean.slice(0, end)).length > maxLength) end--;

  let prefix = clean.slice(0, end);
  const lastSpace = prefix.search(/\s\S*$/);
  if (lastSpace > end / 2) prefix = prefix.slice(0, lastSpace);
  // Maskiert wird erst nach dem Kürzen, so entsteht kein halbes „^^“ am Ende.
  return escapeForWordSearch(prefix.trimEnd());
}

/**
 * Suchtexte für einen Satz, in der Reihenfolge, in der sie versucht werden:
 * erst der lange Satzanfang (max. 255 Zeichen), dann ein kurzer Anfang als Ersatz –
 * falls der lange Text im Dokument z. B. wegen bedingter Trennstriche nicht wörtlich vorkommt.
 */
export function sentenceSearchCandidates(sentence: string): string[] {
  const candidates = [searchPrefix(sentence), searchPrefix(sentence, SHORT_SEARCH_LENGTH)];
  return candidates.filter((c, i) => c !== "" && candidates.indexOf(c) === i);
}
