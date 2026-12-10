/*
 * Abkürzungen, deren Punkt kein Satzende ist.
 *
 * Schreibweise: kleingeschrieben, ohne abschließenden Punkt, mehrteilige
 * Abkürzungen ohne Leerzeichen („z.b“ steht für „z. B.“ und „z.B.“).
 *
 * Einzelbuchstaben mit Punkt („z.“, „B.“, Initialen wie „Thomas H. Mann“)
 * werden in tokenize.ts generell nicht als Satzende gewertet und müssen hier
 * nicht stehen. Mehrteilige Abkürzungen wie „z. B.“ sind dadurch auch
 * abgedeckt; sie stehen zur Dokumentation trotzdem in der Liste.
 *
 * Abkürzungen haben immer Vorrang: Endet ein Satz mit einer Abkürzung
 * („… Äpfel, Birnen usw. Danach …“), wird er mit dem Folgesatz zusammengezogen.
 */
export const ABBREVIATIONS: ReadonlySet<string> = new Set([
  // mehrteilig
  "z.b",
  "d.h",
  "u.a",
  "o.ä",
  "u.ä",
  "z.t",
  "u.u",
  "s.o",
  "s.u",
  "i.d.r",
  "v.a",
  // einteilig
  "abs",
  "art",
  "bzw",
  "ca",
  "dr",
  "etc",
  "evtl",
  "fr",
  "ggf",
  "hr",
  "inkl",
  "nr",
  "prof",
  "usw",
  "vgl",
  "bspw",
  "sog",
  "zzgl",
  "ebd",
  "jh",
  "mio",
  "mrd",
  "str",
  "tel",
]);

/** Prüft, ob ein Token (ohne abschließenden Punkt) eine bekannte Abkürzung ist. */
export function isAbbreviation(token: string): boolean {
  return ABBREVIATIONS.has(token.toLowerCase());
}
