/*
 * Passiv-Verdacht für portugiesische Sätze – bewusst einfache Heuristik (Entwurf, noch zu prüfen).
 * Aufbau wie im Spanischen (es-passive.ts).
 *
 * Ein Satz hat Passiv-Verdacht, wenn direkt auf eine Form von „ser“ ein mutmaßliches Partizip
 * folgt („foi aprovado“, „são vendidas“, „tem sido criticado“). Dazwischen dürfen nur Wörter aus
 * BETWEEN stehen (Verneinung, häufige Adverbien, sido): „não foi ainda publicado“.
 *
 * Anders als im Französischen und Italienischen bildet „ser“ kein Perfekt (das macht „ter“):
 * eine Liste intransitiver Verben ist daher nicht nötig.
 *
 * Partizip = kleingeschrieben und
 * - auf -ado/-ada/-ados/-adas oder -ido/-ida/-idos/-idas (mindestens 2 Buchstaben davor),
 *   außer Substantiven wie „estado, resultado, partido, sentido“ und Adjektiven wie
 *   „complicado, obrigado, casado“,
 * - oder aus der Liste unregelmäßiger Partizipien (feito, dito, escrito, aberto …) – je vier Formen.
 *
 * „era/eras“ nach einem Begleiter ist das Substantiv („a era digital“) – kein Hilfsverb.
 *
 * Grenzen: Das Passiv mit „se“ und „estar“/„ficar“ + Partizip zählen hier nicht. Das Passiv mit
 * nachgestelltem -se („vendem-se casas“) zählt getrennt (hasSePassiveHintPt, eigene Zeile). Alle Listen werden in NFC verglichen.
 */

import { nfcSet } from "./shared";
import type { WordListDefinition } from "./types";

/** Alle vier Formen eines Partizips oder Adjektivs auf -o (-o, -a, -os, -as). */
function fourForms(words: string[]): string[] {
  return words.flatMap((w) => {
    const stem = w.slice(0, -1);
    return [w, stem + "a", stem + "os", stem + "as"];
  });
}

/** Formen von „ser“. */
const SER: ReadonlySet<string> = nfcSet([
  "ser",
  "sou",
  "és",
  "é",
  "somos",
  "sois",
  "são",
  "era",
  "eras",
  "éramos",
  "eram",
  "fui",
  "foste",
  "foi",
  "fomos",
  "foram",
  "fora",
  "seria",
  "seriam",
  "será",
  "serão",
  "seja",
  "sejam",
  "fosse",
  "fossem",
  "for",
  "forem",
  "sendo",
  "sido",
]);

/** Begleiter, nach denen „era/eras“ das Substantiv ist („a era digital“). */
const ERA_DETERMINERS: ReadonlySet<string> = nfcSet([
  "a",
  "as",
  "uma",
  "umas",
  "esta",
  "estas",
  "essa",
  "essas",
  "aquela",
  "aquelas",
  "nova",
  "novas",
  "da",
  "das",
  "na",
  "nas",
]);

/** Wörter, die zwischen Hilfsverb und Partizip stehen dürfen (kleingeschrieben). */
const BETWEEN: ReadonlySet<string> = nfcSet([
  "não",
  "já",
  "também",
  "sempre",
  "nunca",
  "ainda",
  "muito",
  "bem",
  "mal",
  "sido",
  "frequentemente",
  "geralmente",
  "normalmente",
  "recentemente",
  "rapidamente",
  "finalmente",
  "totalmente",
  "completamente",
  "oficialmente",
  "amplamente",
]);

/** Wörter mit Partizip-Endung, die nach „ser“ meist kein Partizip sind. */
const NON_PARTICIPLES: ReadonlySet<string> = nfcSet([
  "estado",
  "estados",
  "resultado",
  "resultados",
  "mercado",
  "mercados",
  "partido",
  "partidos",
  "sentido",
  "sentidos",
  "lado",
  "lados",
  "dado",
  "dados",
  "soldado",
  "soldados",
  "advogado",
  "advogada",
  "advogados",
  "advogadas",
  "deputado",
  "deputada",
  "deputados",
  "deputadas",
  "senado",
  "pecado",
  "pecados",
  "cuidado",
  "cuidados",
  "significado",
  "significados",
  "vestido",
  "vestidos",
  "ouvido",
  "ouvidos",
  "marido",
  "maridos",
  "apelido",
  "apelidos",
  "vida",
  "vidas",
  "saída",
  "saídas",
  "comida",
  "comidas",
  "bebida",
  "bebidas",
  "medida",
  "medidas",
  "ida",
  "nada",
  "cada",
  "entrada",
  "entradas",
  "estrada",
  "estradas",
  "jornada",
  "jornadas",
  "chegada",
  "chegadas",
  "década",
  "décadas",
]);

/** Partizipien, die nach „ser“ fast immer Adjektive sind (alle vier Formen). */
const STATE_ADJECTIVES: ReadonlySet<string> = nfcSet(
  fourForms([
    "complicado",
    "adequado",
    "apropriado",
    "privado",
    "sagrado",
    "delicado",
    "educado",
    "divertido",
    "aborrecido",
    "atrevido",
    "parecido",
    "honrado",
    "exagerado",
    "casado",
    "obrigado",
    "querido",
    "animado",
    "ocupado",
    "preocupado",
    "interessado",
    "apaixonado",
  ])
);

/** Unregelmäßige Partizipien (alle vier Formen). */
const IRREGULAR_PARTICIPLES: ReadonlySet<string> = nfcSet(
  fourForms([
    "feito",
    "dito",
    "escrito",
    "descrito",
    "aberto",
    "coberto",
    "descoberto",
    "posto",
    "proposto",
    "composto",
    "imposto",
    "exposto",
    "visto",
    "previsto",
    "revisto",
    "morto",
    "pago",
    "ganho",
    "gasto",
    "aceito",
    "eleito",
    "preso",
    "suspenso",
    "impresso",
    "expresso",
    "aceso",
    "salvo",
    "solto",
    "entregue",
    "envolto",
  ])
);

const REGULAR_PARTICIPLE = /^\p{Ll}{2,}(?:ad|id)(?:o|a|os|as)$/u;

/** Mutmaßliches Partizip (kleingeschrieben). */
export function isParticiplePt(word: string): boolean {
  word = word.normalize("NFC");
  if (word !== word.toLowerCase()) return false;
  if (IRREGULAR_PARTICIPLES.has(word)) return true;
  if (NON_PARTICIPLES.has(word) || STATE_ADJECTIVES.has(word)) return false;
  return REGULAR_PARTICIPLE.test(word);
}

/** Passiv-Verdacht für einen Satz (Wörter in Textreihenfolge). */
export function hasPassiveHintPt(sentenceWords: string[]): boolean {
  const words = sentenceWords.map((w) => w.normalize("NFC"));
  const lower = words.map((w) => w.toLowerCase());
  for (let i = 0; i < words.length; i++) {
    if (!SER.has(lower[i])) continue;
    // „a era digital“: Substantiv
    if ((lower[i] === "era" || lower[i] === "eras") && ERA_DETERMINERS.has(lower[i - 1] ?? "")) {
      continue;
    }
    for (let j = i + 1; j < words.length; j++) {
      if (isParticiplePt(words[j])) return true;
      if (!BETWEEN.has(lower[j])) break;
    }
  }
  return false;
}

// ---------------------------------------------------------------------------
// Passiv mit nachgestelltem -se (eigene Zeile, nicht im Passiv-Verdacht)
// ---------------------------------------------------------------------------

/*
 * Treffer: Verb + Bindestrich + „se“ („vendem-se“, „recomenda-se“, „aprovou-se“).
 * Kein Treffer:
 * - wenn direkt „de“ folgt („trata-se de“, „precisa-se de“): unbestimmtes Subjekt, kein Passiv;
 * - bei typisch reflexiven Verben (alle konjugierten Formen, „chama-se“, „lembrou-se“).
 * Die vorangestellte Form („Aqui se vendem casas“), im brasilianischen Portugiesisch häufig,
 * wird nicht erkannt (Hinweis in der Oberfläche).
 */

/** Wort mit nachgestelltem -se; Gruppe 1 = Verbteil. */
const ENCLITIC_SE = /^(\p{L}+)[-\u2010\u2011]se$/u;

/**
 * Stämme typisch reflexiver Verben: chamar, lembrar, esquecer (esqueç-), sentar/sentir,
 * levantar, queixar, arrepender, tornar, encontrar, deitar, vestir, preocupar.
 * Verglichen wird der Anfang des Verbteils (alle Zeitformen).
 */
const REFLEXIVE_STEMS: readonly string[] = [
  "cham",
  "lembr",
  "esquec",
  "esqueç",
  "sent",
  "levant",
  "queix",
  "arrepend",
  "torn",
  "encontr",
  "deit",
  "vest",
  "preocup",
].map((stem) => stem.normalize("NFC"));

/** Formen von „dar“ (Stamm zu kurz für den Vergleich über den Anfang). */
const DAR_FORMS: ReadonlySet<string> = nfcSet([
  "dar",
  "dá",
  "dão",
  "dava",
  "davam",
  "deu",
  "deram",
  "dera",
  "daria",
  "dariam",
  "dará",
  "darão",
  "dê",
  "deem",
  "dêem",
  "desse",
  "dessem",
  "der",
  "derem",
  "dando",
]);

function isReflexiveVerbPt(verb: string): boolean {
  return DAR_FORMS.has(verb) || REFLEXIVE_STEMS.some((stem) => verb.startsWith(stem));
}

/** Passiv mit nachgestelltem -se in einem Satz (Wörter in Textreihenfolge). */
export function hasSePassiveHintPt(sentenceWords: string[]): boolean {
  const lower = sentenceWords.map((w) => w.normalize("NFC").toLowerCase());
  return lower.some((word, i) => {
    const match = ENCLITIC_SE.exec(word);
    if (!match) return false;
    if (lower[i + 1] === "de") return false;
    return !isReflexiveVerbPt(match[1]);
  });
}

/** Wortlisten der Heuristik für die Sprachseiten (nur Anzeige). */
export const PASSIVE_LISTS_PT: readonly WordListDefinition[] = [
  { title: { de: "Formen von „ser“", en: "Forms of “ser”" }, words: [...SER] },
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
    words: [...ERA_DETERMINERS],
  },
  {
    title: {
      de: "-se: reflexive Verben (Wortanfänge)",
      en: "-se: reflexive verbs (word beginnings)",
    },
    words: [...REFLEXIVE_STEMS],
  },
  { title: { de: "-se: Formen von „dar“", en: "-se: forms of “dar”" }, words: [...DAR_FORMS] },
];
