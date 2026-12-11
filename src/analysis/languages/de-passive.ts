/*
 * Passiv-Verdacht für deutsche Texte (Stil-Hinweis des deutschen Sprachprofils).
 * Bewusst einfache Heuristik – Regeln und Grenzen siehe CLAUDE.md, Abschnitt „Stil-Hinweise“.
 */

import type { WordListDefinition } from "./types";
import { alternatives } from "./shared";

/**
 * Konjunktionen, an denen der Satz für den Passiv-Verdacht in Teilsätze geteilt wird (dazu Komma
 * und Semikolon, siehe style.ts): „Es wird klar, | dass das viel bedeutet“ = kein Treffer.
 */
export const CLAUSE_CONJUNCTIONS_DE: ReadonlySet<string> = new Set([
  "dass",
  "weil",
  "wenn",
  "als",
  "obwohl",
  "damit",
  "während",
  "aber",
  "und",
  "oder",
  "denn",
]);

/** Formen von „werden“ (Präsens, Präteritum, Konjunktiv II, Partizip „worden“). */
const WERDEN_FORMS = new Set([
  "werde",
  "wirst",
  "wird",
  "werden",
  "werdet",
  "wurde",
  "wurdest",
  "wurden",
  "wurdet",
  "würde",
  "würdest",
  "würden",
  "würdet",
  "worden",
]);

/** Trennbare Vorsilben, die vor dem „ge“ eines Partizips stehen können („an-ge-passt“). */
const SEPARABLE_PREFIX =
  "(?:ab|an|auf|aus|bei|dar|durch|ein|fest|fort|frei|her|heraus|herein|hin|hinaus|hinein|los|mit|nach|nieder|über|um|unter|vor|voran|voraus|vorbei|weg|weiter|wieder|zu|zurück|zusammen)?";

const GE_PARTICIPLE = new RegExp(`^${SEPARABLE_PREFIX}ge\\p{Ll}{2,}(?:t|en)$`, "u");
const INSEPARABLE_PARTICIPLE = new RegExp(
  `^${SEPARABLE_PREFIX}(?:be|er|ver|zer|ent|emp|miss)\\p{Ll}{2,}t$`,
  "u"
);
const IERT_PARTICIPLE = /^\p{Ll}{3,}iert$/u;

/**
 * Infinitive von Verben, die mit „ge“ beginnen und auf „-en“ enden – sie sehen aus wie
 * ein Partizip II, sind es aber nicht („wird gehen“ ist Futur, kein Passiv).
 * Gilt auch mit trennbarer Vorsilbe („wird aufgeben“). Am Wortanfang verankert, damit
 * echte Partizipien wie „gegeben“ oder „zurückgegeben“ nicht ausgeschlossen werden.
 */
const GE_INFINITIVE = new RegExp(
  `^${SEPARABLE_PREFIX}ge(?:hen|ben|lten|nießen|winnen|schehen|stehen|hören|langen|brauchen|denken|nesen|stalten|wöhnen)$`,
  "u"
);

/** Adjektive (auch gebeugt), die wie ein Partizip mit „ge“ oder „be/er“ aussehen (Wortanfänge). */
const ADJECTIVE_LOOKALIKE_STEMS = [
  "gesamt",
  "genau",
  "gewiss",
  "gering",
  "gerecht",
  "gesund",
  "geheim",
  "gemein",
  "gemeinsam",
  "gerade",
  "gern",
  "gelegentlich",
  "bereit",
  "ernst",
  "berühmt",
  "bekannt",
  "beliebt",
];
// Aus der Liste gebaut statt als Regex-Literal: Babel schreibt Literale mit Flag „u“ um
// (ü → \xFC), dann stünde die Escape-Form in den Wortlisten der Sprachseiten.
const ADJECTIVE_LOOKALIKE = new RegExp(`^(?:${ADJECTIVE_LOOKALIKE_STEMS.join("|")})`, "u");

/**
 * Erkennt ein mutmaßliches Partizip II (kleingeschrieben):
 * - mit „ge“, ggf. nach trennbarer Vorsilbe: gebaut, gefunden, angepasst, eingegriffen
 * - untrennbare Vorsilbe + „-t“: verletzt, besucht, erkannt, entwickelt
 * - Fremdwort auf „-iert“: informiert, studiert
 *
 * Grenzen der Heuristik:
 * - Untrennbare Verben mit Partizip auf „-en“ („vergessen“, „erhalten“, „empfangen“) werden nicht
 *   erkannt, weil sie vom Infinitiv nicht zu unterscheiden sind → eher zu wenig Treffer.
 * - Finite Verbformen wie „erzählt“ („er erzählt“) sehen aus wie Partizipien → vereinzelt
 *   Fehltreffer, wenn im selben Satz eine Form von „werden“ steht.
 */
export function isParticiple(word: string): boolean {
  if (!/^\p{Ll}+$/u.test(word)) return false;
  if (WERDEN_FORMS.has(word) || ADJECTIVE_LOOKALIKE.test(word)) return false;
  if (GE_PARTICIPLE.test(word)) return !GE_INFINITIVE.test(word);
  return INSEPARABLE_PARTICIPLE.test(word) || IERT_PARTICIPLE.test(word);
}

/**
 * Passiv-Verdacht: Der Teilsatz enthält eine Form von „werden“ und ein mutmaßliches
 * Partizip II – in beliebiger Reihenfolge („wird gebaut“, „…, weil es gebaut wird“).
 * Ohne Teilsätze (direkter Aufruf) gilt die Liste als ein Teilsatz.
 */
export function hasPassiveHint(words: string[]): boolean {
  const lower = words.map((w) => w.toLowerCase());
  return lower.some((w) => WERDEN_FORMS.has(w)) && words.some(isParticiple);
}

/** Wortlisten der Heuristik für die Sprachseiten (nur Anzeige). */
export const PASSIVE_LISTS_DE: readonly WordListDefinition[] = [
  { title: { de: "Formen von „werden“", en: "Forms of “werden”" }, words: [...WERDEN_FORMS] },
  {
    title: { de: "Teilsatz-Grenzen (Konjunktionen)", en: "Clause boundaries (conjunctions)" },
    words: [...CLAUSE_CONJUNCTIONS_DE],
  },
  {
    title: { de: "Trennbare Vorsilben vor „ge-“", en: "Separable prefixes before “ge-”" },
    words: alternatives(SEPARABLE_PREFIX),
  },
  {
    title: {
      de: "Infinitive mit „ge-“ (keine Partizipien)",
      en: "Infinitives starting with “ge-” (not participles)",
    },
    words: alternatives(GE_INFINITIVE.source).map((w) => "ge" + w),
  },
  {
    title: { de: "Keine Partizipien (Wortanfänge)", en: "Not participles (word beginnings)" },
    words: [...ADJECTIVE_LOOKALIKE_STEMS],
  },
];
