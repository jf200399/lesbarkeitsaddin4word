/*
 * Füllwörter für den Stil-Hinweis „Füllwörter“ (pflegbare Liste).
 *
 * Schreibweise: kleingeschrieben, je ein einzelnes Wort (keine Wendungen wie „im Grunde“).
 * Verglichen wird ohne Groß-/Kleinschreibung, damit auch „Eigentlich …“ am Satzanfang zählt.
 *
 * Bewusst NICHT in der Liste, weil sie zu oft eine eigene Bedeutung haben:
 * „ja“, „doch“, „mal“, „eben“, „halt“, „wohl“, „eher“, „nur“, „schon“, „auch“,
 * „praktisch“, „relativ“, „absolut“ (oft Adjektiv: „Das ist praktisch.“).
 */
export const FILLER_WORDS: ReadonlySet<string> = new Set([
  "eigentlich",
  "quasi",
  "gewissermaßen",
  "durchaus",
  "sozusagen",
  "irgendwie",
  "ziemlich",
  "letztlich",
  "letztendlich",
  "schlichtweg",
  "gleichsam",
  "einigermaßen",
  "regelrecht",
  "bekanntlich",
  "grundsätzlich",
  "selbstverständlich",
  "natürlich",
  "tatsächlich",
  "wirklich",
]);

export function isFillerWord(word: string): boolean {
  return FILLER_WORDS.has(word.toLowerCase());
}
