/*
 * Passiv-Verdacht für spanische Sätze – bewusst einfache Heuristik (Entwurf, noch zu prüfen).
 * Aufbau wie im Englischen (en-passive.ts).
 *
 * Ein Satz hat Passiv-Verdacht, wenn direkt auf eine Form von „ser“ ein mutmaßliches
 * Partizip folgt („fue aprobado“, „son revisadas“, „ha sido escrito“). Dazwischen dürfen nur
 * Wörter aus BETWEEN stehen (Verneinung, häufige Adverbien): „no fue finalmente aprobado“.
 *
 * Partizip = kleingeschrieben und
 * - auf -ado/-ada/-ados/-adas oder -ido/-ida/-idos/-idas (mindestens 5 Buchstaben),
 *   außer Wörtern wie „nada, cada, todo“ und Substantiven wie „estado, partido“,
 * - oder aus der Liste unregelmäßiger Partizipien (hecho, escrito, visto …).
 *
 * Grenzen (wie im Englischen hinzunehmen): Die Passiv-Reflexiv-Form („se aprobó la ley“)
 * und das Zustandspassiv mit „estar“ („está cerrado“) zählen nicht.
 */

const SER_FORMS: ReadonlySet<string> = new Set([
  "ser",
  "es",
  "son",
  "era",
  "eran",
  "fue",
  "fueron",
  "será",
  "serán",
  "sería",
  "serían",
  "sea",
  "sean",
  "fuera",
  "fueran",
  "fuese",
  "fuesen",
  "sido",
  "siendo",
]);

/** Wörter, die zwischen der Form von „ser“ und dem Partizip stehen dürfen (kleingeschrieben). */
const BETWEEN: ReadonlySet<string> = new Set([
  "no",
  "ya",
  "también",
  "siempre",
  "nunca",
  "sido",
  "finalmente",
  "rápidamente",
  "recientemente",
  "previamente",
  "posteriormente",
  "generalmente",
  "frecuentemente",
  "actualmente",
  "completamente",
  "totalmente",
]);

/** Wörter mit Partizip-Endung, die meist kein Partizip sind. */
const NON_PARTICIPLES: ReadonlySet<string> = new Set([
  "estado",
  "estados",
  "partido",
  "partidos",
  "sentido",
  "sentidos",
  "contenido",
  "contenidos",
  "resultado",
  "resultados",
  "mercado",
  "mercados",
  "cuidado",
  "lado",
  "lados",
  "pasado",
  "vida",
  "vidas",
  "comida",
  "comidas",
  "salida",
  "salidas",
  "medida",
  "medidas",
  "partida",
  "llegada",
]);

/** Unregelmäßige Partizipien. */
const IRREGULAR_PARTICIPLES: ReadonlySet<string> = new Set(
  [
    "hecho",
    "dicho",
    "escrito",
    "visto",
    "puesto",
    "abierto",
    "cubierto",
    "descubierto",
    "resuelto",
    "vuelto",
    "devuelto",
    "roto",
    "muerto",
    "impreso",
    "propuesto",
    "compuesto",
    "dispuesto",
    "impuesto",
    "expuesto",
    "previsto",
    "satisfecho",
    "deshecho",
    "rehecho",
    "revisto",
    "suscrito",
    "descrito",
    "inscrito",
  ].flatMap((w) => [w, w.slice(0, -1) + "a", w + "s", w.slice(0, -1) + "as"])
);

const REGULAR_PARTICIPLE = /^\p{Ll}{2,}(?:ad|id)(?:o|a|os|as)$/u;

/** Mutmaßliches Partizip (kleingeschrieben). */
export function isParticipleEs(word: string): boolean {
  if (word !== word.toLowerCase()) return false;
  if (IRREGULAR_PARTICIPLES.has(word)) return true;
  if (NON_PARTICIPLES.has(word)) return false;
  return REGULAR_PARTICIPLE.test(word);
}

/** Passiv-Verdacht für einen Satz (Wörter in Textreihenfolge). */
export function hasPassiveHintEs(words: string[]): boolean {
  for (let i = 0; i < words.length; i++) {
    if (!SER_FORMS.has(words[i].toLowerCase())) continue;
    for (let j = i + 1; j < words.length; j++) {
      if (isParticipleEs(words[j])) return true;
      if (!BETWEEN.has(words[j].toLowerCase())) break;
    }
  }
  return false;
}
