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
 * Kein Passiv-Verdacht bei Partizipien, die nach „ser“ fast immer Adjektive sind
 * („es complicado“), und bei „era/eras“ als Substantiv nach Artikel oder Demonstrativ
 * („la era dorada“).
 *
 * Grenzen (hingenommen): Die Passiv-Reflexiv-Form („se aprobó la ley“) und das Zustandspassiv
 * mit „estar“ („está cerrado“) zählen nicht. Weil das Spanische das Passiv mit „se“ sehr häufig
 * nutzt, sind die Werte eher zu niedrig (Hinweis in der Oberfläche, passiveNote im Profil).
 * Alle Listen und Wörter werden in Unicode-NFC verglichen.
 */

import { nfcSet } from "./shared";
import type { WordListDefinition } from "./types";

/** Alle vier Formen eines Partizips oder Adjektivs auf -o (-o, -a, -os, -as). */
function fourForms(words: string[]): string[] {
  return words.flatMap((w) => [w, w.slice(0, -1) + "a", w + "s", w.slice(0, -1) + "as"]);
}

const SER_FORMS: ReadonlySet<string> = nfcSet([
  "ser",
  "es",
  "son",
  "era",
  "eras",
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
const BETWEEN: ReadonlySet<string> = nfcSet([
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

/** „era“/„eras“ nach diesen Wörtern ist das Substantiv („la era dorada“), keine Form von „ser“. */
const ERA_NOUN_AFTER: ReadonlySet<string> = nfcSet([
  "la",
  "una",
  "esta",
  "esa",
  "aquella",
  "nueva",
  "las",
  "unas",
  "estas",
  "esas",
  "aquellas",
  "nuevas",
]);

/** Partizipien, die nach „ser“ fast immer Adjektive sind (alle vier Formen). */
const STATE_ADJECTIVES: ReadonlySet<string> = nfcSet(
  fourForms([
    "complicado",
    "adecuado",
    "apropiado",
    "privado",
    "sagrado",
    "delicado",
    "educado",
    "divertido",
    "aburrido",
    "atrevido",
    "parecido",
    "honrado",
    "exagerado",
    "desgraciado",
  ])
);

/** Wörter mit Partizip-Endung, die meist kein Partizip sind. */
const NON_PARTICIPLES: ReadonlySet<string> = nfcSet([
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
const IRREGULAR_PARTICIPLES: ReadonlySet<string> = nfcSet(
  fourForms([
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
    "envuelto",
    "disuelto",
    "absuelto",
    "provisto",
    "predicho",
    "contradicho",
    "reescrito",
    "transcrito",
    "reabierto",
    "encubierto",
  ])
);

const REGULAR_PARTICIPLE = /^\p{Ll}{2,}(?:ad|id)(?:o|a|os|as)$/u;

/** Mutmaßliches Partizip (kleingeschrieben). */
export function isParticipleEs(word: string): boolean {
  word = word.normalize("NFC");
  if (word !== word.toLowerCase()) return false;
  if (IRREGULAR_PARTICIPLES.has(word)) return true;
  if (NON_PARTICIPLES.has(word) || STATE_ADJECTIVES.has(word)) return false;
  return REGULAR_PARTICIPLE.test(word);
}

/** Passiv-Verdacht für einen Satz (Wörter in Textreihenfolge). */
export function hasPassiveHintEs(sentenceWords: string[]): boolean {
  const words = sentenceWords.map((w) => w.normalize("NFC"));
  for (let i = 0; i < words.length; i++) {
    const lower = words[i].toLowerCase();
    if (!SER_FORMS.has(lower)) continue;
    if (
      (lower === "era" || lower === "eras") &&
      i > 0 &&
      ERA_NOUN_AFTER.has(words[i - 1].toLowerCase())
    ) {
      continue;
    }
    for (let j = i + 1; j < words.length; j++) {
      if (isParticipleEs(words[j])) return true;
      if (!BETWEEN.has(words[j].toLowerCase())) break;
    }
  }
  return false;
}

/** Wortlisten der Heuristik für die Sprachseiten (nur Anzeige). */
export const PASSIVE_LISTS_ES: readonly WordListDefinition[] = [
  { title: { de: "Formen von „ser“", en: "Forms of “ser”" }, words: [...SER_FORMS] },
  {
    title: {
      de: "Erlaubt zwischen Hilfsverb und Partizip",
      en: "Allowed between auxiliary and participle",
    },
    words: [...BETWEEN],
  },
  {
    title: { de: "Unregelmäßige Partizipien", en: "Irregular participles" },
    words: [...IRREGULAR_PARTICIPLES],
  },
  {
    title: {
      de: "Keine Partizipien (gleich aussehende Wörter)",
      en: "Not participles (look-alike words)",
    },
    words: [...NON_PARTICIPLES],
  },
  {
    title: { de: "Zustandsadjektive (zählen nicht)", en: "State adjectives (not counted)" },
    words: [...STATE_ADJECTIVES],
  },
  {
    title: {
      de: "Begleiter vor „era“ (dann Substantiv)",
      en: "Determiners before “era” (then a noun)",
    },
    words: [...ERA_NOUN_AFTER],
  },
];
