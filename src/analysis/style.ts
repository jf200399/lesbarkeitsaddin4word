/*
 * Stil-Hinweise („Blabla“-Indikatoren): Nominalstil, Füllwörter, Passiv.
 * Eigene, bewusst einfache Heuristiken – sie zeigen Auffälligkeiten, keine Fehler,
 * und können sich irren. Regeln siehe CLAUDE.md, Abschnitt „Stil-Hinweise“.
 * Sprachneutral: Listen und Regeln kommen aus dem Sprachprofil (Standard: Deutsch).
 * Rein, ohne Office.js.
 */

import { de } from "./languages/de";
import { nfc } from "./languages/shared";
import type { StyleRules } from "./languages/types";
import type { Sentence } from "./tokenize";

// Deutsche Passiv-Heuristik, hier weiter exportiert (bisheriger Ort, Tests)
export { hasPassiveHint, isParticiple } from "./languages/de-passive";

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

  /**
   * Weitere Passiv-Form des Profils (pt: „vendem-se“), getrennt gezählt;
   * null, wenn das Profil keine hat (StyleRules.secondaryPassive).
   */
  secondaryPassive: SentenceHits | null;
}

export interface SentenceHits {
  /** Sätze mit Treffer. */
  sentences: number;
  /** Anteil an allen Sätzen in Prozent (0–100). */
  share: number;
  /** Erste Sätze mit Treffer in Textreihenfolge (max. STYLE_LIST_COUNT). */
  examples: string[];
}

// ---------------------------------------------------------------------------
// Unicode-Normalisierung
// ---------------------------------------------------------------------------

/** Listen eines Profils in NFC (einmal je Regelobjekt berechnet). */
interface NormalizedStyleRules {
  fillerWords: ReadonlySet<string>;
  fillerNotBefore: ReadonlyMap<string, ReadonlySet<string>>;
  fillerPhrases: readonly (readonly string[])[];
  fillerPhrasesNotAfter: ReadonlySet<string>;
  fillerWordsNotAfter: ReadonlySet<string>;
  fillerNotBeforeNumber: ReadonlySet<string>;
  fillerNotAfter: ReadonlyMap<string, ReadonlySet<string>>;
  fillerPhrasesNotBefore: ReadonlyMap<string, ReadonlySet<string>>;
  fillerPhrasesNotInSentenceWith: ReadonlyMap<string, ReadonlySet<string>>;
  passiveClauseConjunctions: ReadonlySet<string> | null;
  nominalEndings: readonly string[];
  nominalExceptions: ReadonlySet<string>;
  nominalConditional: {
    endings: readonly string[];
    pluralEndings: readonly string[];
    determiners: ReadonlySet<string>;
  } | null;
}

const normalizedCache = new WeakMap<StyleRules, NormalizedStyleRules>();

/**
 * Text (tokenize.ts) und Wortlisten werden vor dem Vergleich in Unicode-NFC gebracht,
 * damit „ción“ mit vorkomponiertem ó und mit kombinierendem Akzent gleich zählt.
 */
function normalized(rules: StyleRules): NormalizedStyleRules {
  const cached = normalizedCache.get(rules);
  if (cached) return cached;
  const set = (words: Iterable<string> = []) => new Set([...words].map(nfc));
  const result: NormalizedStyleRules = {
    fillerWords: set(rules.fillerWords),
    fillerNotBefore: new Map(
      [...(rules.fillerNotBefore ?? [])].map(([word, next]) => [nfc(word), set(next)])
    ),
    fillerPhrases: (rules.fillerPhrases ?? []).map((p) => p.map(nfc)),
    fillerPhrasesNotAfter: set(rules.fillerPhrasesNotAfter),
    fillerWordsNotAfter: set(rules.fillerWordsNotAfter),
    fillerNotBeforeNumber: set(rules.fillerNotBeforeNumber),
    fillerNotAfter: new Map(
      [...(rules.fillerNotAfter ?? [])].map(([word, previous]) => [nfc(word), set(previous)])
    ),
    fillerPhrasesNotBefore: new Map(
      [...(rules.fillerPhrasesNotBefore ?? [])].map(([phrase, next]) => [nfc(phrase), set(next)])
    ),
    fillerPhrasesNotInSentenceWith: new Map(
      [...(rules.fillerPhrasesNotInSentenceWith ?? [])].map(([phrase, words]) => [
        nfc(phrase),
        set(words),
      ])
    ),
    passiveClauseConjunctions: rules.passiveClauseConjunctions
      ? set(rules.passiveClauseConjunctions)
      : null,
    nominalEndings: rules.nominalEndings.map(nfc),
    nominalExceptions: set(rules.nominalExceptions),
    nominalConditional: rules.nominalConditional
      ? {
          endings: rules.nominalConditional.endings.map(nfc),
          pluralEndings: rules.nominalConditional.pluralEndings.map(nfc),
          determiners: set(rules.nominalConditional.determiners),
        }
      : null,
  };
  normalizedCache.set(rules, result);
  return result;
}

// ---------------------------------------------------------------------------
// Nominalstil
// ---------------------------------------------------------------------------

/**
 * Nominalisierung laut Sprachprofil: Endung aus der Liste (Groß-/Kleinschreibung egal),
 * Mindestlänge, ggf. nur großgeschriebene Wörter. Bei Bindestrich-Komposita zählt der
 * letzte Teil („Online-Bestellung“).
 */
export function isNominalization(
  word: string,
  rules: StyleRules = de.style,
  previousWord?: string
): boolean {
  const n = normalized(rules);
  word = nfc(word);
  const last = word.split(/[-\u2010\u2011]/).pop() ?? "";
  if (last.length < rules.nominalMinLength) return false;
  if (rules.nominalCapitalizedOnly && !/^\p{Lu}/u.test(word)) return false;
  const lower = last.toLowerCase();
  if (n.nominalExceptions.has(lower)) return false;
  if (n.nominalEndings.some((ending) => lower.endsWith(ending))) return true;
  // bedingte Endungen (fr: -ment): Plural immer, Singular nur nach einem Begleiter
  const conditional = n.nominalConditional;
  if (!conditional) return false;
  if (conditional.pluralEndings.some((ending) => lower.endsWith(ending))) return true;
  return (
    conditional.endings.some((ending) => lower.endsWith(ending)) &&
    previousWord !== undefined &&
    conditional.determiners.has(nfc(previousWord).toLowerCase())
  );
}

/** Einzelwort aus der Füllwortliste (ohne Blick auf die Nachbarwörter). */
export function isFillerWord(word: string, rules: StyleRules = de.style): boolean {
  return normalized(rules).fillerWords.has(nfc(word).toLowerCase());
}

/**
 * Füllwörter eines Satzes in Textreihenfolge, in der Schreibweise des Textes.
 * Berücksichtigt Mehrwort-Füller („kind of“, nicht nach einem Artikel; „op zich“ nicht mit
 * „nemen“ im Satz), Ausnahmen für das folgende Wort („rather than“) und das vorige Wort
 * („een natuurlijk product“). Ein Mehrwort-Füller zählt als ein Füllwort.
 */
export function findFillers(
  words: string[],
  rules: StyleRules = de.style,
  text?: string
): string[] {
  const n = normalized(rules);
  const lower = words.map((w) => nfc(w).toLowerCase());
  const beforeNumber = text === undefined ? [] : followedByNumber(words, nfc(text));
  const found: string[] = [];
  let i = 0;
  while (i < words.length) {
    const phrase = n.fillerPhrases.find((p) => p.every((part, k) => lower[i + k] === part));
    if (phrase) {
      const notWith = n.fillerPhrasesNotInSentenceWith.get(phrase.join(" "));
      const excluded =
        (i > 0 && n.fillerPhrasesNotAfter.has(lower[i - 1])) ||
        (n.fillerPhrasesNotBefore.get(phrase.join(" "))?.has(lower[i + phrase.length] ?? "") ??
          false) ||
        (notWith !== undefined && lower.some((w) => notWith.has(w)));
      if (!excluded) {
        found.push(words.slice(i, i + phrase.length).join(" "));
      }
      i += phrase.length;
      continue;
    }
    if (
      n.fillerWords.has(lower[i]) &&
      !n.fillerNotBefore.get(lower[i])?.has(lower[i + 1] ?? "") &&
      !(i > 0 && n.fillerWordsNotAfter.has(lower[i - 1])) &&
      !(i > 0 && n.fillerNotAfter.get(lower[i])?.has(lower[i - 1])) &&
      !(n.fillerNotBeforeNumber.has(lower[i]) && beforeNumber[i])
    ) {
      found.push(words[i]);
    }
    i++;
  }
  return found;
}

// ---------------------------------------------------------------------------
// Passiv: Teilsätze
// ---------------------------------------------------------------------------

/** Satzzeichen, die Teilsätze trennen. */
const CLAUSE_PUNCTUATION = /[,;]/;

/**
 * Für jedes Wort: Folgt im Satztext direkt (nach Leerraum) eine Ziffer? Zahlen sind keine
 * gezählten Wörter, daher der Blick in den Text. Wörter stehen in Textreihenfolge.
 */
function followedByNumber(words: string[], text: string): boolean[] {
  let cursor = 0;
  return words.map((word) => {
    const start = text.indexOf(nfc(word), cursor);
    if (start < 0) return false;
    cursor = start + nfc(word).length;
    return /^\s+\d/u.test(text.slice(cursor));
  });
}

/**
 * Teilt einen Satz für den Passiv-Verdacht in Teilsätze (Wörter in Textreihenfolge, NFC):
 * an Komma und Semikolon zwischen zwei Wörtern und an den Konjunktionen des Profils
 * (die Konjunktion selbst gehört zu keinem Teilsatz). Ohne passiveClauseConjunctions
 * ist der ganze Satz ein Teilsatz.
 */
export function passiveClauses(sentence: Sentence, rules: StyleRules = de.style): string[][] {
  const words = sentence.words.map(nfc);
  const conjunctions = normalized(rules).passiveClauseConjunctions;
  if (!conjunctions) return [words];

  const text = nfc(sentence.text);
  const clauses: string[][] = [[]];
  let cursor = 0;
  for (const word of words) {
    // Satzzeichen zwischen dem vorigen und diesem Wort suchen (Wörter stehen in Textreihenfolge)
    const start = text.indexOf(word, cursor);
    if (start >= 0) {
      if (CLAUSE_PUNCTUATION.test(text.slice(cursor, start))) clauses.push([]);
      cursor = start + word.length;
    }
    if (conjunctions.has(word.toLowerCase())) {
      clauses.push([]);
      continue;
    }
    clauses[clauses.length - 1].push(word);
  }
  return clauses.filter((clause) => clause.length > 0);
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

export function analyzeStyle(sentences: Sentence[], rules: StyleRules = de.style): StyleResult {
  const allWords = sentences.flatMap((s) => s.words);
  const nominal = sentences.flatMap((s) =>
    s.words.filter((w, i) => isNominalization(w, rules, s.words[i - 1]))
  );
  const fillers = sentences.flatMap((s) => findFillers(s.words, rules, s.text));
  const passive = sentences.filter((s) =>
    passiveClauses(s, rules).some((clause) => rules.hasPassiveHint(clause))
  );
  const secondary = rules.secondaryPassive;
  const secondaryHits = secondary
    ? sentences.filter((s) => secondary.hasHint(s.words.map(nfc)))
    : null;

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
    secondaryPassive: secondaryHits
      ? {
          sentences: secondaryHits.length,
          share: percent(secondaryHits.length, sentences.length),
          examples: secondaryHits.slice(0, STYLE_LIST_COUNT).map((s) => s.text),
        }
      : null,
  };
}
