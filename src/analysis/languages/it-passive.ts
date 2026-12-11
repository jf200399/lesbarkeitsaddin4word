/*
 * Passiv-Verdacht für italienische Sätze – bewusst einfache Heuristik.
 * Aufbau wie im Spanischen (es-passive.ts).
 *
 * Ein Satz hat Passiv-Verdacht, wenn direkt auf eine Form von „essere“ oder „venire“ ein
 * mutmaßliches Partizip folgt („è approvato“, „vengono controllate“, „è stato scritto“).
 * Dazwischen dürfen nur Wörter aus BETWEEN stehen (Verneinung, häufige Adverbien, stato/stata …):
 * „non è mai stato approvato“.
 *
 * Partizip = kleingeschrieben und
 * - auf -ato/-ata/-ati/-ate, -ito/-ita/-iti/-ite, -uto/-uta/-uti/-ute
 *   (mindestens 2 Buchstaben davor), außer stato/stata/stati/state („è stato bello“),
 *   Substantiven wie „mercato, risultato, partito“ und Adjektiven wie „complicato“,
 * - oder aus der Liste unregelmäßiger Partizipien (fatto, scritto, preso …) – je vier Formen.
 *
 * „essere“ ist auch Hilfsverb des Perfekts intransitiver und reflexiver Verben. Deshalb:
 * - Nach einer Form von „essere“ (nicht nach „venire“) gelten die Partizipien aus
 *   INTRANSITIVE_ESSERE nicht („Marco è arrivato“, „I prezzi sono aumentati“) – außer es steht
 *   „stato/stata/stati/state“ dazwischen, dann ist es Passiv („Il sistema è stato migliorato“).
 * - Steht direkt vor der Form von „essere“ ein Reflexivpronomen (mi, ti, si, ci, vi, auch
 *   elidiert: s'), ist es kein Passiv („Lei si è svegliata presto“).
 *
 * Grenzen: Das Passiv mit „si“ („si vendono case“) und mit „andare“ („va fatto“) zählt nicht.
 * Weil das Passiv mit „si“ im Italienischen häufig ist, sind die Werte eher zu niedrig
 * (Hinweis in der Oberfläche, passiveNote im Profil). Alle Listen werden in NFC verglichen.
 */

import { nfcSet } from "./shared";
import type { WordListDefinition } from "./types";

/** Alle vier Formen eines Partizips oder Adjektivs auf -o (-o, -a, -i, -e). */
function fourForms(words: string[]): string[] {
  return words.flatMap((w) => {
    const stem = w.slice(0, -1);
    return [w, stem + "a", stem + "i", stem + "e"];
  });
}

/** Formen von „essere“. */
const ESSERE: ReadonlySet<string> = nfcSet([
  "essere",
  "è",
  "sono",
  "sei",
  "siamo",
  "siete",
  "era",
  "erano",
  "fu",
  "furono",
  "sarà",
  "saranno",
  "sarebbe",
  "sarebbero",
  "sia",
  "siano",
  "fosse",
  "fossero",
  "essendo",
]);

/** Formen von „venire“ (Vorgangspassiv, nie Perfekt-Hilfsverb). */
const VENIRE: ReadonlySet<string> = nfcSet([
  "venire",
  "viene",
  "vengono",
  "veniva",
  "venivano",
  "venne",
  "vennero",
  "verrà",
  "verranno",
  "verrebbe",
  "verrebbero",
  "venga",
  "vengano",
  "venisse",
  "venissero",
]);

/** Reflexivpronomen direkt vor „essere“: reflexives Perfekt, kein Passiv (ohne Apostroph verglichen). */
const REFLEXIVE_PRONOUNS: ReadonlySet<string> = new Set([
  "mi",
  "ti",
  "si",
  "ci",
  "vi",
  "m",
  "t",
  "s",
  "c",
  "v",
]);

/** „stato/stata/stati/state“: danach ist das Partizip Passiv, auch bei intransitiven Verben. */
const STATO: ReadonlySet<string> = nfcSet(["stato", "stata", "stati", "state"]);

/**
 * Partizipien von Verben, die das Perfekt mit „essere“ bilden (Bewegung, Zustandsänderung …):
 * direkt nach „essere“ kein Passiv. Nach „venire“ zählen sie weiter (alle vier Formen).
 */
const INTRANSITIVE_ESSERE: ReadonlySet<string> = nfcSet(
  fourForms([
    "andato",
    "arrivato",
    "venuto",
    "nato",
    "caduto",
    "diventato",
    "uscito",
    "entrato",
    "tornato",
    "ritornato",
    "cresciuto",
    "sembrato",
    "piaciuto",
    "vissuto",
    "salito",
    "riuscito",
    "accaduto",
    "capitato",
    "costato",
    "durato",
    "bastato",
    "mancato",
    "scappato",
    "fuggito",
    "sparito",
    "svanito",
    "esistito",
    "restato",
    "guarito",
    "dimagrito",
    "ingrassato",
    "invecchiato",
    "cambiato",
    "aumentato",
    "diminuito",
    "migliorato",
    "peggiorato",
  ])
);

/** Wörter, die zwischen Hilfsverb und Partizip stehen dürfen (kleingeschrieben). */
const BETWEEN: ReadonlySet<string> = nfcSet([
  "non",
  "già",
  "anche",
  "sempre",
  "mai",
  "ancora",
  "spesso",
  "poi",
  "ora",
  "subito",
  "stato",
  "stata",
  "stati",
  "state",
  "recentemente",
  "finalmente",
  "generalmente",
  "frequentemente",
  "completamente",
  "totalmente",
  "solitamente",
  "rapidamente",
  "ufficialmente",
]);

/** Wörter mit Partizip-Endung, die nach „essere“ meist kein Passiv sind. */
const NON_PARTICIPLES: ReadonlySet<string> = nfcSet([
  ...fourForms(["stato"]),
  "mercato",
  "mercati",
  "risultato",
  "risultati",
  "contenuto",
  "contenuti",
  "partito",
  "partiti",
  "minuto",
  "minuti",
  "sito",
  "siti",
  "lato",
  "lati",
  "senato",
  "avvocato",
  "avvocati",
  "candidato",
  "candidati",
  "deputato",
  "deputati",
  "soldato",
  "soldati",
  "gelato",
  "salute",
]);

/** Partizipien, die nach „essere“ fast immer Adjektive sind (alle vier Formen). */
const STATE_ADJECTIVES: ReadonlySet<string> = nfcSet(
  fourForms([
    "complicato",
    "adeguato",
    "appropriato",
    "privato",
    "delicato",
    "educato",
    "preoccupato",
    "interessato",
    "sposato",
    "arrabbiato",
    "abituato",
    "innamorato",
    "occupato",
    "fortunato",
    "sfortunato",
  ])
);

/** Unregelmäßige Partizipien (alle vier Formen). */
const IRREGULAR_PARTICIPLES: ReadonlySet<string> = nfcSet(
  fourForms([
    "fatto",
    "detto",
    "scritto",
    "letto",
    "preso",
    "messo",
    "visto",
    "chiuso",
    "aperto",
    "offerto",
    "scelto",
    "risolto",
    "rotto",
    "prodotto",
    "ridotto",
    "condotto",
    "tradotto",
    "introdotto",
    "discusso",
    "permesso",
    "promesso",
    "concesso",
    "espresso",
    "compreso",
    "deciso",
    "diviso",
    "ucciso",
    "eletto",
    "corretto",
    "diretto",
    "protetto",
    "costretto",
    "posto",
    "proposto",
    "composto",
    "imposto",
    "esposto",
    "disposto",
    "richiesto",
    "risposto",
    "nascosto",
    "raggiunto",
    "spento",
    "vinto",
    "dipinto",
    "spinto",
    "assunto",
    "svolto",
    "coinvolto",
    "raccolto",
    "tolto",
    "accolto",
    "sciolto",
  ])
);

const REGULAR_PARTICIPLE = /^\p{Ll}{2,}(?:at|it|ut)(?:o|a|i|e)$/u;

/** Mutmaßliches Partizip (kleingeschrieben). */
export function isParticipleIt(word: string): boolean {
  word = word.normalize("NFC");
  if (word !== word.toLowerCase()) return false;
  if (IRREGULAR_PARTICIPLES.has(word)) return true;
  if (NON_PARTICIPLES.has(word) || STATE_ADJECTIVES.has(word)) return false;
  return REGULAR_PARTICIPLE.test(word);
}

const APOSTROPHES = /['’]/gu;

/** Passiv-Verdacht für einen Satz (Wörter in Textreihenfolge). */
export function hasPassiveHintIt(sentenceWords: string[]): boolean {
  const words = sentenceWords.map((w) => w.normalize("NFC"));
  for (let i = 0; i < words.length; i++) {
    const auxiliary = words[i].toLowerCase();
    const essere = ESSERE.has(auxiliary);
    if (!essere && !VENIRE.has(auxiliary)) continue;
    // reflexives Perfekt („si è svegliata“, „s'è svegliata“)
    if (
      essere &&
      i > 0 &&
      REFLEXIVE_PRONOUNS.has(words[i - 1].toLowerCase().replace(APOSTROPHES, ""))
    ) {
      continue;
    }
    let afterStato = false;
    for (let j = i + 1; j < words.length; j++) {
      const word = words[j];
      if (isParticipleIt(word)) {
        // Perfekt intransitiver Verben mit „essere“ („è arrivato“), aber „è stato migliorato“ = Passiv
        if (essere && !afterStato && INTRANSITIVE_ESSERE.has(word)) break;
        return true;
      }
      const lower = word.toLowerCase();
      if (!BETWEEN.has(lower)) break;
      if (STATO.has(lower)) afterStato = true;
    }
  }
  return false;
}

/** Wortlisten der Heuristik für die Sprachseiten (nur Anzeige). */
export const PASSIVE_LISTS_IT: readonly WordListDefinition[] = [
  { title: { de: "Formen von „essere“", en: "Forms of “essere”" }, words: [...ESSERE] },
  { title: { de: "Formen von „venire“", en: "Forms of “venire”" }, words: [...VENIRE] },
  { title: { de: "Formen von „stato“", en: "Forms of “stato”" }, words: [...STATO] },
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
      de: "Partizipien mit Perfekt auf „essere“ (zählen direkt nach „essere“ nicht)",
      en: "Participles forming the perfect with “essere” (not counted directly after “essere”)",
    },
    words: [...INTRANSITIVE_ESSERE],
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
      de: "Reflexivpronomen davor = kein Treffer",
      en: "Reflexive pronoun before = no match",
    },
    words: [...REFLEXIVE_PRONOUNS],
  },
];
