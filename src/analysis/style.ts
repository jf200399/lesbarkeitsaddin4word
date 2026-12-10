/*
 * Stil-Hinweise („Blabla“-Indikatoren): Nominalstil, Füllwörter, Passiv.
 * Eigene, bewusst einfache Heuristiken – sie zeigen Auffälligkeiten, keine Fehler,
 * und können sich irren. Regeln siehe CLAUDE.md, Abschnitt „Stil-Hinweise“.
 * Rein, ohne Office.js.
 */

import { isFillerWord } from "./fillerWords";
import type { Sentence } from "./tokenize";

/** Anzahl der Einträge in den Listen der Stil-Hinweise. */
export const STYLE_LIST_COUNT = 10;

export interface WordCount {
  /** Schreibweise beim ersten Vorkommen; gezählt wird ohne Groß-/Kleinschreibung. */
  word: string;
  count: number;
}

export interface StyleResult {
  /** Wörter mit typischer Nominalisierungs-Endung (-ung, -heit, -keit, …). */
  nominalWords: number;
  /** Anteil an allen Wörtern in Prozent (0–100). */
  nominalShare: number;
  /** Häufigste Nominalisierungen (max. STYLE_LIST_COUNT). */
  frequentNominalWords: WordCount[];

  /** Füllwörter laut Liste in fillerWords.ts. */
  fillerWords: number;
  /** Anteil an allen Wörtern in Prozent (0–100). */
  fillerShare: number;
  /** Gefundene Füllwörter, häufigste zuerst (max. STYLE_LIST_COUNT). */
  frequentFillerWords: WordCount[];

  /** Sätze mit Passiv-Verdacht (Form von „werden“ + mutmaßliches Partizip II). */
  passiveSentences: number;
  /** Anteil an allen Sätzen in Prozent (0–100). */
  passiveShare: number;
  /** Erste Sätze mit Passiv-Verdacht in Textreihenfolge (max. STYLE_LIST_COUNT). */
  passiveExamples: string[];
}

// ---------------------------------------------------------------------------
// Nominalstil
// ---------------------------------------------------------------------------

/**
 * Typische Endungen von Nominalisierungen, jeweils mit Pluralformen.
 * Gezählt werden nur großgeschriebene Wörter (Substantive) ab 5 Buchstaben.
 */
const NOMINAL_ENDING =
  /(ung|ungen|heit|heiten|keit|keiten|ität|itäten|ion|ionen|ismus|ismen|nis|nisse|nissen)$/u;

const NOMINAL_MIN_LENGTH = 5;

export function isNominalization(word: string): boolean {
  // Bei Bindestrich-Komposita zählt der letzte Teil („Online-Bestellung“)
  const last = word.split(/[-\u2010\u2011]/).pop() ?? "";
  if (last.length < NOMINAL_MIN_LENGTH) return false;
  if (!/^\p{Lu}/u.test(word)) return false;
  return NOMINAL_ENDING.test(last.toLowerCase());
}

// ---------------------------------------------------------------------------
// Passiv
// ---------------------------------------------------------------------------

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

/** Adjektive (auch gebeugt), die wie ein Partizip mit „ge“ oder „be/er“ aussehen. */
const ADJECTIVE_LOOKALIKE =
  /^(?:gesamt|genau|gewiss|gering|gerecht|gesund|geheim|gemein|gemeinsam|gerade|gern|gelegentlich|bereit|ernst|berühmt|bekannt|beliebt)/u;

/**
 * Erkennt ein mutmaßliches Partizip II (kleingeschrieben):
 * - mit „ge“, ggf. nach trennbarer Vorsilbe: gebaut, gefunden, angepasst, eingegriffen
 * - untrennbare Vorsilbe + „-t“: verletzt, besucht, erkannt, entwickelt
 * - Fremdwort auf „-iert“: informiert, studiert
 *
 * Grenzen der Heuristik:
 * - Untrennbare Verben mit Partizip auf „-en“ („beschlossen“, „vergessen“) werden nicht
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
 * Passiv-Verdacht: Der Satz enthält eine Form von „werden“ und ein mutmaßliches
 * Partizip II – in beliebiger Reihenfolge („wird gebaut“, „…, weil es gebaut wird“).
 */
export function hasPassiveHint(words: string[]): boolean {
  const lower = words.map((w) => w.toLowerCase());
  return lower.some((w) => WERDEN_FORMS.has(w)) && words.some(isParticiple);
}

// ---------------------------------------------------------------------------
// Auswertung
// ---------------------------------------------------------------------------

function percent(part: number, total: number): number {
  return total === 0 ? 0 : (part * 100) / total;
}

/** Zählt Wörter ohne Groß-/Kleinschreibung; Reihenfolge des ersten Vorkommens bleibt erhalten. */
function countWords(words: string[]): WordCount[] {
  const counts = new Map<string, WordCount>();
  for (const word of words) {
    const key = word.toLowerCase();
    const entry = counts.get(key);
    if (entry) entry.count++;
    else counts.set(key, { word, count: 1 });
  }
  // stabile Sortierung: bei Gleichstand Reihenfolge des ersten Vorkommens
  return [...counts.values()].sort((a, b) => b.count - a.count).slice(0, STYLE_LIST_COUNT);
}

export function analyzeStyle(sentences: Sentence[]): StyleResult {
  const allWords = sentences.flatMap((s) => s.words);
  const nominal = allWords.filter(isNominalization);
  const fillers = allWords.filter(isFillerWord);
  const passive = sentences.filter((s) => hasPassiveHint(s.words));

  return {
    nominalWords: nominal.length,
    nominalShare: percent(nominal.length, allWords.length),
    frequentNominalWords: countWords(nominal),
    fillerWords: fillers.length,
    fillerShare: percent(fillers.length, allWords.length),
    frequentFillerWords: countWords(fillers),
    passiveSentences: passive.length,
    passiveShare: percent(passive.length, sentences.length),
    passiveExamples: passive.slice(0, STYLE_LIST_COUNT).map((s) => s.text),
  };
}
