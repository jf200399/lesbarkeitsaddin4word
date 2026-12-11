/*
 * Passiv-Verdacht für schwedische Sätze – bewusst einfache Heuristik (Entwurf, Phase 10).
 *
 * Schwedisch hat zwei Passivformen:
 * 1. s-Passiv (die häufigere): „byggdes“, „har genomförts“, „kan göras“, „används“.
 * 2. „bli“ + Partizip: „blev godkänd“, „har blivit kritiserad“.
 *
 * Ein Satz hat Passiv-Verdacht, wenn eines dieser Muster vorkommt (alle Wörter kleingeschrieben):
 * - Präteritum auf -des/-tes ab 6 Buchstaben („byggdes“, „målades“, „köptes“, „genomfördes“);
 * - Supinum auf -ts nach „har/hade/ha“ („har byggts“, „hade målats“, „har skrivits“);
 * - Infinitiv auf -s nach einem Modalverb („kan göras“, „måste lösas“, „bör undvikas“);
 * - Präsens auf -eras ab 7 Buchstaben („registreras“, „diskuteras“) oder aus der Liste
 *   PRESENT_S_PASSIVE („används“, „krävs“, „görs“, „behandlas“);
 * - eine Form von „bli“ und direkt danach ein mutmaßliches Partizip („blev godkänd“,
 *   „blir kritiserad“; Partizip = -ad/-at/-ade oder aus PARTICIPLES).
 * Zwischen Hilfs- bzw. Modalverb und Verbform dürfen nur Wörter aus BETWEEN stehen
 * („kan inte göras“, „har redan byggts“).
 *
 * Keine Passive: Deponentien und reziproke Verben, die auf -s enden und aktiv sind (finnas,
 * hoppas, lyckas, trivas, minnas, synas, kännas, träffas …, DEPONENTS), Substantive auf -tes
 * (hypotes, diabetes), Pronomen und Genitive auf -s („kan deras“, „har barnets“) und Adjektive
 * nach „bli“ (glad, intresserad, förvånad …).
 *
 * Kandidaten zählen nur kleingeschrieben (Namen wie „Sokrates“ fallen heraus). „ses“ direkt nach
 * vi, ni, de ist reziprok („Vi ses i morgon“). Genitive auf -eras (kameras, operas) zählen nicht.
 *
 * Grenzen: Das Präsens auf -s wird nur für -eras und die Liste erkannt („Huset byggs“ nicht);
 * Satzglieder zwischen Modalverb und Infinitiv unterbrechen („Kan detta göras?“). Das
 * Zustandspassiv mit „vara“ („är stängd“) zählt bewusst nicht. Alle Listen in NFC.
 */

import { nfcSet } from "./shared";
import type { WordListDefinition } from "./types";

/** Formen von „bli“. */
const BLI: ReadonlySet<string> = nfcSet(["bli", "blir", "blev", "blivit", "blitt"]);

/** Hilfsverb des Supinums („har byggts“). */
const HA: ReadonlySet<string> = nfcSet(["ha", "har", "hade"]);

/** Modalverben und ähnliche Verben mit Infinitiv ohne „att“ („kan göras“). */
const MODALS: ReadonlySet<string> = nfcSet([
  "kan",
  "kunde",
  "kunnat",
  "kunna",
  "ska",
  "skall",
  "skulle",
  "måste",
  "bör",
  "borde",
  "får",
  "fick",
  "fått",
  "vill",
  "ville",
  "velat",
  "behöver",
  "behövde",
  "brukar",
  "brukade",
  "lär",
  "torde",
  "måtte",
]);

/** Wörter, die zwischen Hilfsverb und Verbform stehen dürfen. */
const BETWEEN: ReadonlySet<string> = nfcSet([
  "inte",
  "ej",
  "icke",
  "aldrig",
  "alltid",
  "också",
  "även",
  "redan",
  "ofta",
  "sällan",
  "snart",
  "nog",
  "ju",
  "väl",
  "då",
  "nu",
  "sedan",
  "helt",
  "delvis",
  "fortfarande",
  "senare",
  "slutligen",
  "troligen",
  "troligtvis",
  "förmodligen",
  "kanske",
  "just",
  "bara",
  "alltså",
  "därför",
  "faktiskt",
  "nästan",
  "genast",
  "äntligen",
  "dock",
]);

/**
 * Deponentien und reziproke Verben: enden auf -s, sind aber aktiv (finnas = es gibt,
 * hoppas = hoffen, träffas = sich treffen). Alle Formen: Infinitiv, Präsens, Präteritum, Supinum.
 */
const DEPONENTS: ReadonlySet<string> = nfcSet([
  ...["finnas", "finns", "fanns", "funnits"],
  ...["hoppas", "hoppades", "hoppats"],
  ...["lyckas", "lyckades", "lyckats"],
  ...["trivas", "trivs", "trivdes", "trivts"],
  ...["minnas", "minns", "mindes", "mints", "minnts"],
  ...["synas", "syns", "syntes", "synts"],
  ...["kännas", "känns", "kändes", "känts"],
  ...["andas", "andades", "andats"],
  ...["låtsas", "låtsades", "låtsats"],
  ...["svettas", "svettades", "svettats"],
  ...["brottas", "brottades", "brottats"],
  ...["åldras", "åldrades", "åldrats"],
  ...["skämmas", "skäms", "skämdes", "skämts"],
  ...["umgås", "umgicks", "umgåtts"],
  ...["slåss", "slogs", "slagits"],
  ...["tyckas", "tycks", "tycktes", "tyckts"],
  ...["kräkas", "kräks", "kräktes", "kräkts"],
  ...["envisas", "envisades", "envisats"],
  ...["träffas", "träffades", "träffats"],
  ...["mötas", "möts", "möttes", "mötts"],
]);

/** Substantive und andere Wörter auf -des/-tes, die keine Verbformen sind. */
const NOT_VERB_DES_TES: ReadonlySet<string> = nfcSet([
  "diabetes",
  "hypotes",
  "hypotesen",
  "syntes",
  "protes",
  "antites",
  "parentes",
  "artes",
  "andes",
  "annorledes",
  "likaledes",
]);

/** Wörter auf -eras, die Genitive von Substantiven sind (kameras, operas). */
const NOT_ERAS: ReadonlySet<string> = nfcSet(["kameras", "operas", "eras", "deras"]);

/** Pronomen, nach denen „ses“ reziprok ist („Vi ses i morgon“ = wir sehen uns). */
const RECIPROCAL_SUBJECTS: ReadonlySet<string> = nfcSet(["vi", "ni", "de"]);

/** Pronomen und Genitive auf -s, die nach einem Modalverb oder „har“ stehen können. */
const NOT_S_FORMS: ReadonlySet<string> = nfcSet([
  "deras",
  "hennes",
  "dess",
  "vems",
  "ens",
  "andras",
  "alls",
  "plats",
]);

/** Genitive: definite Plurale (flickornas, myndigheternas) und Neutra (landets, barnets). */
const GENITIVE = /(?:arnas|ernas|ornas|rnas|ets)$/;

/** Häufige Präsensformen des s-Passivs (außer -eras, das allgemein erkannt wird). */
const PRESENT_S_PASSIVE: ReadonlySet<string> = nfcSet([
  "används",
  "behövs",
  "krävs",
  "görs",
  "ges",
  "ses",
  "sägs",
  "anses",
  "anges",
  "skrivs",
  "byggs",
  "läggs",
  "tas",
  "behandlas",
  "betalas",
  "beslutas",
  "utreds",
  "prövas",
  "bedöms",
  "genomförs",
  "föreslås",
  "fastställs",
  "tillämpas",
  "godkänns",
  "beviljas",
  "avslås",
  "ersätts",
  "ändras",
  "skickas",
  "lämnas",
  "följs",
  "visas",
  "nämns",
  "räknas",
  "betraktas",
  "kallas",
  "väljs",
  "säljs",
]);

/** Häufige Partizipien ohne Endung -ad/-at/-ade (stark und unregelmäßig), je alle Formen. */
const PARTICIPLES: ReadonlySet<string> = nfcSet([
  ...forms("bygg", ["d", "t", "da"]),
  ...forms("köp", ["t", "ta"]),
  ...forms("gjor", ["d", "t", "da"]),
  ...forms("sag", ["d", "t", "da"]),
  ...forms("skriv", ["en", "et", "na"]),
  ...forms("giv", ["en", "et", "na"]),
  ...forms("tag", ["en", "et", "na"]),
  ...forms("antag", ["en", "et", "na"]),
  ...forms("avslag", ["en", "et", "na"]),
  ...forms("grip", ["en", "et", "na"]),
  ...forms("stul", ["en", "et", "na"]),
  ...forms("skjut", ["en", "et", "na"]),
  ...forms("slag", ["en", "et", "na"]),
  ...forms("bjud", ["en", "et", "na"]),
  ...forms("sed", ["d", "da"]),
  "sett",
  ...forms("föd", ["d", "da"]),
  "fött",
  ...forms("utsed", ["d", "da"]),
  "utsett",
  ...forms("val", ["d", "t", "da"]),
  ...forms("stäng", ["d", "t", "da"]),
  ...forms("använ", ["d", "t", "da"]),
  ...forms("godkän", ["d", "t", "da"]),
  ...forms("döm", ["d", "t", "da"]),
  ...forms("anstäl", ["ld", "lt", "lda"]),
  ...forms("lag", ["d", "da"]),
  "lagt",
  ...forms("hör", ["d", "t", "da"]),
  ...forms("glöm", ["d", "t", "da"]),
  ...forms("upptäck", ["t", "ta"]),
  ...forms("skad", ["ad", "at", "ade"]),
]);

/** Wörter auf -ad/-at/-ade, die nach „bli“ Adjektive oder Substantive sind. */
const NOT_PARTICIPLES: ReadonlySet<string> = nfcSet([
  ...forms("glad", ["", "a"]),
  "glatt",
  ...forms("privat", ["", "a"]),
  ...forms("intresserad", ["", "e"]),
  "intresserat",
  ...forms("förvånad", ["", "e"]),
  "förvånat",
  ...forms("förälskad", ["", "e"]),
  "förälskat",
  ...forms("förvirrad", ["", "e"]),
  "förvirrat",
  ...forms("imponerad", ["", "e"]),
  "imponerat",
  ...forms("irriterad", ["", "e"]),
  "irriterat",
  ...forms("uttråkad", ["", "e"]),
  "uttråkat",
  ...forms("komplicerad", ["", "e"]),
  "komplicerat",
  ...forms("avancerad", ["", "e"]),
  "avancerat",
  ...forms("engagerad", ["", "e"]),
  "engagerat",
  ...forms("motiverad", ["", "e"]),
  "motiverat",
  ...forms("kvalificerad", ["", "e"]),
  "kvalificerat",
  ...forms("sofistikerad", ["", "e"]),
  "sofistikerat",
  "resultat",
  "kandidat",
  "soldat",
  "kamrat",
  "sallad",
  "format",
  "citat",
  "klimat",
  "apparat",
  "mandat",
  "senat",
  "demokrat",
  "diplomat",
]);

function forms(stem: string, endings: string[]): string[] {
  return endings.map((e) => stem + e);
}

function isLowercaseWord(word: string): boolean {
  return word === word.toLowerCase() && /^\p{L}/u.test(word);
}

/** Deponens (aktiv trotz -s): finns, hoppas, lyckades, har funnits. */
export function isDeponentSv(word: string): boolean {
  return DEPONENTS.has(word.toLowerCase());
}

/** Mutmaßliches Partizip nach „bli“: -ad/-at/-ade oder aus der Liste, ohne Adjektive. */
export function isParticipleSv(word: string): boolean {
  if (!isLowercaseWord(word) || NOT_PARTICIPLES.has(word)) return false;
  if (PARTICIPLES.has(word)) return true;
  return word.length >= 5 && /(?:ad|at|ade)$/.test(word);
}

/** s-Passiv, das ohne Hilfsverb erkannt wird: Präteritum -des/-tes, Präsens -eras und Liste. */
export function isStandaloneSPassiveSv(word: string): boolean {
  if (!isLowercaseWord(word) || isDeponentSv(word) || NOT_VERB_DES_TES.has(word)) return false;
  if (PRESENT_S_PASSIVE.has(word)) return true;
  if (word.length >= 7 && word.endsWith("eras") && !NOT_ERAS.has(word)) return true;
  return word.length >= 6 && /(?:des|tes)$/.test(word);
}

/** Index des nächsten Wortes nach `i`, das nicht in BETWEEN steht; -1 am Satzende. */
function nextContentWord(words: string[], i: number): number {
  for (let j = i + 1; j < words.length; j++) {
    if (!BETWEEN.has(words[j].toLowerCase())) return j;
  }
  return -1;
}

export function hasPassiveHintSv(words: string[]): boolean {
  for (let i = 0; i < words.length; i++) {
    const word = words[i];
    const lower = word.toLowerCase();
    const previous = i > 0 ? words[i - 1].toLowerCase() : "";
    const reciprocal = lower === "ses" && RECIPROCAL_SUBJECTS.has(previous);
    if (isStandaloneSPassiveSv(word) && !reciprocal) return true;

    const j = nextContentWord(words, i);
    if (j < 0) continue;
    const next = words[j];
    if (!isLowercaseWord(next) || isDeponentSv(next)) continue;
    if (NOT_S_FORMS.has(next) || GENITIVE.test(next)) continue;

    // Supinum des s-Passivs: „har byggts“, „hade målats“
    if (HA.has(lower) && next.length >= 5 && next.endsWith("ts")) return true;
    // Infinitiv des s-Passivs nach Modalverb: „kan göras“, „bör undvikas“, „ska ses“
    if (MODALS.has(lower) && next.length >= 3 && /(?:as|es|ås|ys)$/.test(next)) return true;
    // „bli“ + Partizip: „blev godkänd“
    if (BLI.has(lower) && isParticipleSv(next)) return true;
  }
  return false;
}

/** Wortlisten der Heuristik für die Sprachseiten (nur Anzeige). */
export const PASSIVE_LISTS_SV: readonly WordListDefinition[] = [
  { title: { de: "Formen von „bli“", en: "Forms of “bli”" }, words: [...BLI] },
  { title: { de: "Hilfsverb des Supinums", en: "Auxiliary of the supine" }, words: [...HA] },
  { title: { de: "Modalverben", en: "Modal verbs" }, words: [...MODALS] },
  {
    title: {
      de: "Erlaubt zwischen Hilfsverb und Partizip",
      en: "Allowed between auxiliary and participle",
    },
    words: [...BETWEEN],
  },
  {
    title: { de: "s-Passiv im Präsens (Liste)", en: "Present-tense s-passive (list)" },
    words: [...PRESENT_S_PASSIVE],
  },
  {
    title: { de: "Partizipien nach „bli“ (Liste)", en: "Participles after “bli” (list)" },
    words: [...PARTICIPLES],
  },
  {
    title: {
      de: "Deponentien und reziproke Verben (zählen nicht)",
      en: "Deponent and reciprocal verbs (not counted)",
    },
    words: [...DEPONENTS],
  },
  {
    title: { de: "Keine Verbformen auf -des/-tes", en: "Not verb forms in -des/-tes" },
    words: [...NOT_VERB_DES_TES],
  },
  {
    title: { de: "Keine Verbformen auf -eras", en: "Not verb forms in -eras" },
    words: [...NOT_ERAS],
  },
  {
    title: {
      de: "Pronomen und andere Wörter auf -s (zählen nicht)",
      en: "Pronouns and other words in -s (not counted)",
    },
    words: [...NOT_S_FORMS],
  },
  {
    title: {
      de: "„ses“ nach diesen Pronomen ist reziprok",
      en: "“ses” after these pronouns is reciprocal",
    },
    words: [...RECIPROCAL_SUBJECTS],
  },
  {
    title: {
      de: "Adjektive und Substantive nach „bli“ (zählen nicht)",
      en: "Adjectives and nouns after “bli” (not counted)",
    },
    words: [...NOT_PARTICIPLES],
  },
];
