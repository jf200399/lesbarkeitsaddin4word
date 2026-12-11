/*
 * Zerlegung von Texten in Sätze und Wörter.
 * Regeln siehe CLAUDE.md, Abschnitt „Textverarbeitung“. Sprachabhängiges (Abkürzungen,
 * Apostroph, Anführungszeichen, Satzanfangszeichen, Ordnungszahlen) kommt aus den
 * TextRules des Sprachprofils; Standard ist Deutsch.
 */

import { de } from "./languages/de";
import type { TextRules } from "./languages/types";

export interface TokenizeOptions {
  /** Zahlen („2024“, „3,5“) als Wörter zählen. Standard: false. */
  countNumbers?: boolean;
  /** URLs („https://…“, „www.…“) als Wörter zählen. Standard: false. */
  countUrls?: boolean;
  /** E-Mail-Adressen als Wörter zählen. Standard: false. */
  countEmails?: boolean;
}

export interface Sentence {
  /** Satztext, ohne führenden/abschließenden Leerraum. */
  text: string;
  /** Die gezählten Wörter des Satzes. */
  words: string[];
}

/*
 * Absatz- und Zeilengrenzen. Word liefert in body.text:
 * \r Absatzende, \v (U+000B) manueller Zeilenumbruch, \f Seiten-/Abschnittsumbruch,
 * \u0007 Tabellenzellen-Ende. Dazu \n und die Unicode-Trenner U+2028/U+2029.
 */
// eslint-disable-next-line no-control-regex -- Steuerzeichen aus Word-Text sind hier gewollt
const PARAGRAPH_BREAK = /[\r\n\v\f\u0007\u2028\u2029]+/;

/**
 * Token direkt vor einem Punkt: Buchstaben, Ziffern und innere Punkte („z.B“, „24.12“, „usw“),
 * auch mit Apostroph im Wort („auto’s“, „it’s“) – sonst gälte das „s“ als Initiale.
 */
const TOKEN_BEFORE_DOT = /[\p{L}\p{N}.]+(?:['’][\p{L}\p{N}.]+)*$/u;

/*
 * Ein Token ist (in dieser Vorrangreihenfolge) E-Mail-Adresse, URL, Wort oder Zahl.
 * - Wort: beginnt mit einem Buchstaben; Bindestrich-Komposita („E-Mail-Adresse“) bilden
 *   ein Wort; Ziffern im Wort sind erlaubt („H2O“). Apostroph laut Profil: "joins" →
 *   „geht’s“ ist ein Wort; "splits" → „l’homme“ sind zwei Wörter („l’“ + „homme“): Das
 *   Apostroph bleibt am elidierten Wort, wenn ein Buchstabe folgt (it: „dell'“, „un'“).
 * - Zahl: „2024“, „3,5“, „1.000“.
 * URLs und E-Mail-Adressen werden als Ganzes erkannt, damit ihre Bestandteile
 * nicht als Wörter zählen.
 */
const TOKEN_PARTS = {
  email: String.raw`(?<email>[\p{L}\p{N}._%+-]+@[\p{L}\p{N}-]+(?:\.[\p{L}\p{N}-]+)+)`,
  // URL ohne abschließendes Satzzeichen („Siehe www.example.de.“)
  url: String.raw`(?<url>(?:https?:\/\/|www\.)\S*[^\s.,;:!?)\]"'»«“”’])`,
  wordJoined: String.raw`(?<word>\p{L}[\p{L}\p{N}]*(?:[-\u2010\u2011'’][\p{L}\p{N}]+)*)`,
  wordSplit: String.raw`(?<word>\p{L}[\p{L}\p{N}]*(?:[-\u2010\u2011][\p{L}\p{N}]+)*(?:['’](?=\p{L}))?)`,
  number: String.raw`(?<number>\p{N}+(?:[.,]\p{N}+)*)`,
};

/** Ordnungszahlen/Datumsteile mit höchstens 3 Ziffern gelten nicht als Satzende („am 3. Oktober“), wenn das Profil es vorsieht. */
const MAX_ORDINAL_DIGITS = 3;

/*
 * Geschützte Leerzeichen (U+00A0, U+202F). Französische Typografie setzt sie vor ? ! : ;
 * und innerhalb von « ». Zwischen Satzende und schließendem bzw. nach öffnendem
 * Anführungszeichen sind deshalb nur sie erlaubt – ein normales Leerzeichen trennt dort
 * weiter, damit das öffnende Anführungszeichen des nächsten Satzes nicht am vorigen hängt.
 * Vor ? und ! brauchen sie keine Sonderregel: Das Satzende-Zeichen wird unabhängig vom
 * Zeichen davor erkannt, und Leerraum zählt nie als Wort oder Zeichen.
 */
const NO_BREAK_SPACE = String.raw`[\u00A0\u202F]`;

/** Zeichen für eine Zeichenklasse in einem regulären Ausdruck maskieren. */
function charClass(chars: string): string {
  return chars.replace(/[\\\]^[-]/g, (ch) => `\\${ch}`);
}

interface CompiledRules {
  /** Satzendezeichen, ggf. gefolgt von schließenden Anführungszeichen/Klammern (davor ggf. geschütztes Leerzeichen). */
  terminator: RegExp;
  /** Nach einem Satzende: Leerraum, optional öffnende Anführungszeichen/Klammern, dann Satzanfang. */
  nextSentenceStart: RegExp;
  /** E-Mail, URL, Wort oder Zahl (siehe TOKEN_PARTS). */
  token: RegExp;
  /** Abkürzungen, die als ein Wort zählen (abbreviationWords); null, wenn das Profil keine hat. */
  abbreviationWord: RegExp | null;
  /** abbreviationWords mit Schlüsseln in NFC. */
  abbreviationSyllables: ReadonlyMap<string, number>;
}

/** Zeichen für einen regulären Ausdruck maskieren. */
function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const compiledCache = new WeakMap<TextRules, CompiledRules>();

/** Baut die regulären Ausdrücke eines Profils einmal und merkt sie sich. */
function compile(rules: TextRules): CompiledRules {
  const cached = compiledCache.get(rules);
  if (cached) return cached;

  const sentenceStart = rules.sentenceStartChars
    ? String.raw`(?:\p{Lu}|[` + charClass(rules.sentenceStartChars) + "])"
    : String.raw`\p{Lu}`;
  const compiled: CompiledRules = {
    terminator: new RegExp(
      String.raw`(?:\.{3}|[.!?…])+(?:` +
        NO_BREAK_SPACE +
        "*[" +
        charClass(rules.closingQuotes) +
        String.raw`)\]])*`,
      "gu"
    ),
    nextSentenceStart: new RegExp(
      String.raw`^\s+(?:[` +
        charClass(rules.openingQuotes) +
        "([]" +
        NO_BREAK_SPACE +
        "*)*" +
        (rules.dialogueDash ? String.raw`(?:[—–]\s+)?` : "") +
        sentenceStart,
      "u"
    ),
    token: new RegExp(
      [
        TOKEN_PARTS.email,
        TOKEN_PARTS.url,
        rules.apostrophe === "joins" ? TOKEN_PARTS.wordJoined : TOKEN_PARTS.wordSplit,
        TOKEN_PARTS.number,
      ].join("|"),
      "giu"
    ),
    abbreviationWord: abbreviationWordPattern(rules),
    abbreviationSyllables: new Map(
      [...(rules.abbreviationWords ?? [])].map(([spelling, syllables]) => [
        spelling.normalize("NFC"),
        syllables,
      ])
    ),
  };
  compiledCache.set(rules, compiled);
  return compiled;
}

/**
 * Muster für Abkürzungen, die als ein Wort zählen: genaue Schreibweise (ohne Flag i),
 * nicht innerhalb eines Wortes, einer Zahl, URL oder E-Mail-Adresse. Längere zuerst.
 */
function abbreviationWordPattern(rules: TextRules): RegExp | null {
  const spellings = [...(rules.abbreviationWords?.keys() ?? [])].map((s) => s.normalize("NFC"));
  if (spellings.length === 0) return null;
  const alternatives = spellings
    .sort((a, b) => b.length - a.length)
    .map(escapeRegExp)
    .join("|");
  return new RegExp(
    String.raw`(?<![\p{L}\p{N}._%+@/-])(?:` + alternatives + String.raw`)(?![\p{L}\p{N}@])`,
    "gu"
  );
}

/**
 * Bereinigt Word-spezifische Sonderzeichen und normalisiert Unicode (NFC),
 * damit zerlegte Umlaute (u + ¨) als ein Buchstabe gelten.
 */
function normalize(text: string): string {
  return (
    text
      .normalize("NFC")
      // eslint-disable-next-line no-control-regex -- bedingter Trennstrich aus Word
      .replace(/[\u00AD\u001F]/g, "") // bedingter Trennstrich (weich / Word)
      // eslint-disable-next-line no-control-regex -- geschützter Bindestrich aus Word
      .replace(/\u001E/g, "-")
  ); // geschützter Bindestrich in Word
}

/**
 * Entscheidet, ob ein einzelner Punkt an Position `dotIndex` ein Satzende ist.
 * Kein Satzende bei Abkürzungen, Einzelbuchstaben (Initialen, „z. B.“)
 * und – falls das Profil es vorsieht – Zahlen mit höchstens 3 Ziffern
 * (Ordnungszahlen, Datumsangaben).
 */
function isSentenceEndingDot(paragraph: string, dotIndex: number, rules: TextRules): boolean {
  const match = TOKEN_BEFORE_DOT.exec(paragraph.slice(0, dotIndex));
  if (!match) return true;

  const token = match[0];
  // Nachgestellte Abkürzungen (Aufzählungsende: „usw.“, „etc.“) beenden den Satz, wenn ein
  // Großbuchstabe folgt (das prüft der Aufrufer): „… Birnen usw. Dann …“ = zwei Sätze.
  if (endsWithTrailingAbbreviation(paragraph.slice(0, dotIndex + 1), rules)) return true;
  if (rules.abbreviations.has(token.toLowerCase())) return false;
  // Übrige Abkürzungen (vorangestellte Titel und Anreden: „Prof.“, „Dr.“) beenden nie einen Satz.
  // Bekannte Grenze: Steht eine solche Abkürzung am echten Satzende („… on Main St. The next day …“),
  // trennt das den Satz nicht.
  if (compile(rules).abbreviationSyllables.has(token + ".")) return false;

  const lastPart = token.split(".").pop() ?? "";
  if (/^\p{L}$/u.test(lastPart)) return false;
  if (rules.ordinalDot && /^\p{N}+$/u.test(lastPart) && lastPart.length <= MAX_ORDINAL_DIGITS) {
    return false;
  }

  return true;
}

/**
 * Endet der Text (bis einschließlich Punkt) auf eine nachgestellte Abkürzung des Profils?
 * Davor muss ein Wortanfang stehen (kein Buchstabe, keine Ziffer, kein Punkt).
 */
function endsWithTrailingAbbreviation(textUpToDot: string, rules: TextRules): boolean {
  for (const spelling of rules.trailingAbbreviations ?? []) {
    const normalized = spelling.normalize("NFC");
    if (!textUpToDot.endsWith(normalized)) continue;
    const before = textUpToDot.charAt(textUpToDot.length - normalized.length - 1);
    if (before === "" || !/[\p{L}\p{N}.]/u.test(before)) return true;
  }
  return false;
}

/** Zerlegt einen Absatz (ohne Zeilenumbrüche) in Satztexte. */
function splitParagraph(paragraph: string, rules: TextRules): string[] {
  const { terminator, nextSentenceStart } = compile(rules);
  const sentences: string[] = [];
  let start = 0;

  for (const match of paragraph.matchAll(terminator)) {
    const end = match.index + match[0].length;
    const rest = paragraph.slice(end);

    const followedBySentence = rest.trim() === "" || nextSentenceStart.test(rest);
    if (!followedBySentence) continue;

    if (match[0].startsWith(".") && !match[0].startsWith("..")) {
      if (!isSentenceEndingDot(paragraph, match.index, rules)) continue;
    }

    sentences.push(paragraph.slice(start, end));
    start = end;
  }
  sentences.push(paragraph.slice(start));

  return sentences.map((s) => s.trim()).filter((s) => s !== "");
}

/**
 * Zerlegt einen Text in Satztexte. Absatz- und Zeilenumbrüche sind immer
 * Satzgrenzen (Überschriften, Listenpunkte).
 */
export function splitSentences(text: string, rules: TextRules = de.text): string[] {
  return normalize(text)
    .split(PARAGRAPH_BREAK)
    .flatMap((paragraph) => splitParagraph(paragraph, rules));
}

/** Liefert die Wörter eines Textes in Textreihenfolge gemäß den Optionen. */
export function tokenizeWords(
  text: string,
  options: TokenizeOptions = {},
  rules: TextRules = de.text
): string[] {
  const words: string[] = [];
  const normalized = normalize(text);
  const compiled = compile(rules);
  // Abkürzungen, die als ein Wort zählen, verdrängen die Buchstabenteile („e.g.“ statt „e“ + „g“)
  const abbreviations = compiled.abbreviationWord
    ? [...normalized.matchAll(compiled.abbreviationWord)].map((m) => ({
        start: m.index,
        end: m.index + m[0].length,
        text: m[0],
      }))
    : [];
  let next = 0;
  for (const match of normalized.matchAll(compiled.token)) {
    while (next < abbreviations.length && abbreviations[next].end <= match.index) {
      words.push(abbreviations[next++].text);
    }
    const inside = abbreviations.some((a) => match.index >= a.start && match.index < a.end);
    if (inside) continue;
    const groups = match.groups ?? {};
    if (
      groups.word !== undefined ||
      (groups.number !== undefined && options.countNumbers) ||
      (groups.url !== undefined && options.countUrls) ||
      (groups.email !== undefined && options.countEmails)
    ) {
      words.push(match[0]);
    }
  }
  while (next < abbreviations.length) words.push(abbreviations[next++].text);
  return words;
}

/**
 * Zerlegt einen Text in Sätze mit ihren Wörtern.
 * Sätze ohne gezählte Wörter (z. B. nur „***“ oder eine Zahl) werden verworfen.
 */
export function tokenize(
  text: string,
  options: TokenizeOptions = {},
  rules: TextRules = de.text
): Sentence[] {
  return splitSentences(text, rules)
    .map((sentence) => ({ text: sentence, words: tokenizeWords(sentence, options, rules) }))
    .filter((sentence) => sentence.words.length > 0);
}

/** Feste Silbenzahl einer Abkürzung aus abbreviationWords (Vergleich in NFC); sonst undefined. */
export function abbreviationSyllables(word: string, rules: TextRules): number | undefined {
  return compile(rules).abbreviationSyllables.get(word.normalize("NFC"));
}

/**
 * Anzahl der Buchstaben eines Wortes (ohne Bindestriche, Apostrophe, Ziffern).
 * U+02BC (Modifikator-Apostroph, uk: „пʼять“) gilt in Unicode als Buchstabe, ist aber ein Apostroph.
 */
export function countLetters(word: string): number {
  return word.match(/(?!\u02BC)\p{L}/gu)?.length ?? 0;
}

/** Anzahl der Zeichen ohne Leerzeichen (wie die Word-Statistik), ohne Steuerzeichen. */
export function countCharacters(text: string): number {
  return Array.from(normalize(text)).filter((ch) => !/[\s\p{Cc}]/u.test(ch)).length;
}
