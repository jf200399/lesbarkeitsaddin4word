/*
 * Passiv-Verdacht für italienische Sätze – bewusst einfache Heuristik (Entwurf, noch zu prüfen).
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
 * Grenzen: Das Passiv mit „si“ („si vendono case“) und mit „andare“ („va fatto“) zählt nicht.
 * Weil das Passiv mit „si“ im Italienischen häufig ist, sind die Werte eher zu niedrig
 * (Hinweis in der Oberfläche, passiveNote im Profil). Alle Listen werden in NFC verglichen.
 */

import { nfcSet } from "./shared";

/** Alle vier Formen eines Partizips oder Adjektivs auf -o (-o, -a, -i, -e). */
function fourForms(words: string[]): string[] {
  return words.flatMap((w) => {
    const stem = w.slice(0, -1);
    return [w, stem + "a", stem + "i", stem + "e"];
  });
}

/** Formen von „essere“ und „venire“, die ein Passiv bilden. */
const AUXILIARIES: ReadonlySet<string> = nfcSet([
  // essere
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
  // venire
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

/** Passiv-Verdacht für einen Satz (Wörter in Textreihenfolge). */
export function hasPassiveHintIt(sentenceWords: string[]): boolean {
  const words = sentenceWords.map((w) => w.normalize("NFC"));
  for (let i = 0; i < words.length; i++) {
    if (!AUXILIARIES.has(words[i].toLowerCase())) continue;
    for (let j = i + 1; j < words.length; j++) {
      if (isParticipleIt(words[j])) return true;
      if (!BETWEEN.has(words[j].toLowerCase())) break;
    }
  }
  return false;
}
