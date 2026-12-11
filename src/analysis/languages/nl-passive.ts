/*
 * Passiv-Verdacht für niederländische Teilsätze – bewusst einfache Heuristik.
 * Aufbau wie im Deutschen (de-passive.ts): Hilfsverb und Partizip irgendwo im selben Teilsatz,
 * Reihenfolge egal, weil das Partizip im Niederländischen meist am Ende steht
 * („Het formulier wordt door de gemeente aangepast.“). Geteilt wird in style.ts an Komma,
 * Semikolon und den Konjunktionen aus CLAUSE_CONJUNCTIONS_NL („Het is duidelijk | dit veel
 * betekent“ = kein Treffer).
 *
 * Ein Teilsatz hat Passiv-Verdacht, wenn er
 * 1. eine Form von „worden“ und ein mutmaßliches Partizip enthält („wordt gebouwd“, „werd verteld“), oder
 * 2. eine Form von „zijn“ und ein mutmaßliches Partizip, denn das Perfekt-Passiv kommt ohne „worden“
 *    aus („Het huis is gebouwd“ = „Das Haus ist gebaut worden“). Dabei gilt:
 *    - Partizipien von Verben mit Perfekt auf „zijn“ zählen nicht („Ze is gekomen“, „Het is gebeurd“),
 *    - steht eine Form von „hebben“ im Teilsatz, zählt die Form „zijn“ nicht: Sie ist dann meist das
 *      Possessivpronomen („Hij heeft zijn werk gedaan“). is, was, ben, bent, waren zählen weiter.
 *
 * Partizip = kleingeschrieben und
 * - mit „ge“, ggf. nach trennbarer Vorsilbe, auf -d, -t oder -en (gebouwd, gemaakt, geschreven,
 *   aangepast, opgelost, ingevuld) – außer Infinitiven wie „geven, gebeuren, gebruiken, opgeven“,
 * - oder untrennbare Vorsilbe be-, ver-, ont-, her-, er- + …d/…t (verteld, ontdekt, verbeterd),
 * - oder aus der Liste starker Partizipien mit untrennbarer Vorsilbe (besproken, verboden, ontvangen …),
 * außer Wörtern, die so aussehen, aber meist Substantiv oder Adjektiv sind (gebied, geld, bekend,
 * verschillend, geleden …).
 *
 * Grenzen: Starke Partizipien mit be-/ver-/ont-, die nicht in der Liste stehen, werden nicht erkannt
 * (sie gleichen dem Infinitiv). Zustandsformen („De winkel is gesloten“) zählen mit. „zijn“ als
 * Possessivpronomen ohne „hebben“ im Satz kann Fehltreffer geben. Alle Listen werden in NFC verglichen.
 */

import { nfcSet } from "./shared";
import type { WordListDefinition } from "./types";
import { alternatives } from "./shared";

/** Konjunktionen, an denen der Satz für den Passiv-Verdacht in Teilsätze geteilt wird. */
export const CLAUSE_CONJUNCTIONS_NL: ReadonlySet<string> = nfcSet([
  "dat",
  "die",
  "omdat",
  "als",
  "wanneer",
  "terwijl",
  "hoewel",
  "zodat",
  "want",
  "maar",
  "en",
  "of",
]);

/** Formen von „worden“ (nicht „geworden“: das ist Perfekt von „worden“ als Vollverb). */
const WORDEN: ReadonlySet<string> = nfcSet(["word", "wordt", "worden", "werd", "werden"]);

/** Formen von „zijn“ (auch Possessivpronomen „zijn“). */
const ZIJN: ReadonlySet<string> = nfcSet(["ben", "bent", "is", "zijn", "was", "waren", "geweest"]);

/** Formen von „hebben“: im Satz → Perfekt Aktiv, „zijn“ wird nicht gewertet. */
const HEBBEN: ReadonlySet<string> = nfcSet([
  "heb",
  "hebt",
  "heeft",
  "hebben",
  "had",
  "hadden",
  "gehad",
]);

/** Trennbare Vorsilben, die vor dem „ge“ eines Partizips stehen können („aan-ge-past“). */
const SEPARABLE_PREFIX =
  "(?:aan|achter|af|bij|binnen|buiten|door|in|mee|na|neer|om|onder|op|over|rond|samen|tegen|terug|toe|uit|vast|voor|voorbij|weg)?";

const GE_PARTICIPLE = new RegExp(`^${SEPARABLE_PREFIX}ge\\p{Ll}{2,}(?:d|t|en)$`, "u");
const INSEPARABLE_PARTICIPLE = new RegExp(
  `^${SEPARABLE_PREFIX}(?:be|ver|ont|her|er)\\p{Ll}{2,}(?:d|t)$`,
  "u"
);

/** Infinitive, die mit „ge“ beginnen und wie ein Partizip aussehen (auch mit trennbarer Vorsilbe). */
const GE_INFINITIVE = new RegExp(
  `^${SEPARABLE_PREFIX}ge(?:ven|beuren|bruiken|loven|nieten|lden|wennen|raken|nezen)$`,
  "u"
);

/** Starke Partizipien mit untrennbarer Vorsilbe (gleichen sonst dem Infinitiv). */
const IRREGULAR_PARTICIPLES: ReadonlySet<string> = nfcSet([
  "besproken",
  "beschreven",
  "besloten",
  "bevolen",
  "bewezen",
  "verboden",
  "verbonden",
  "verkregen",
  "verloren",
  "verworpen",
  "verzonden",
  "vergeten",
  "ontvangen",
  "ontworpen",
  "onderzocht",
  "herschreven",
  "begrepen",
  "behouden",
  "bekeken",
  "bevonden",
  "verkozen",
  "verdreven",
  "verweten",
  "verschoven",
  "ontnomen",
  "ondernomen",
  "onderschreven",
  "overwogen",
]);

/** Wörter, die wie ein Partizip aussehen, aber meist Substantiv oder Adjektiv sind. */
const LOOKALIKES: ReadonlySet<string> = nfcSet([
  // Substantive
  "gebied",
  "gebed",
  "gebod",
  "geld",
  "geest",
  "gezicht",
  "gewicht",
  "gedicht",
  "gerecht",
  "gevecht",
  "geslacht",
  "geweld",
  "geduld",
  "beleid",
  "bestand",
  "verband",
  "verstand",
  "verbod",
  "verlet",
  // Pluralformen auf ge…en (sähen sonst wie ein Partizip aus)
  "gevolgen",
  "gedachten",
  "gemeenten",
  "gesprekken",
  "getallen",
  "gebouwen",
  "gebieden",
  "gedeelten",
  "gewoonten",
  "geheimen",
  "gebreken",
  "gedichten",
  "gezichten",
  "gerechten",
  "gevechten",
  "geslachten",
  "bericht",
  "beeld",
  "bezit",
  "ernst",
  "herfst",
  "ontbijt",
  "geheugen",
  "geluid",
  "genot",
  // Adverbien mit „er-“
  "eruit",
  "ernaast",
  // Adjektive und Adverbien
  "gezond",
  "geschikt",
  "gewend",
  "gemiddeld",
  "geleden",
  "geliefd",
  "gerust",
  "bekend",
  "beroemd",
  "bezorgd",
  "bereid",
  "bevriend",
  "verliefd",
  "verbaasd",
  "verwant",
  "verkeerd",
  "verplicht",
  "getrouwd",
  "gescheiden",
  "geïnteresseerd",
  "gespannen",
  "gemotiveerd",
  "geconcentreerd",
  // Partizip Präsens
  "verschillend",
  "betreffend",
  "beslissend",
  "bevredigend",
  "verrassend",
  "vervelend",
  "bestaand",
  "voldoend",
  "ontbrekend",
]);

/** Partizipien von Verben mit Perfekt auf „zijn“ (auch mit Vorsilbe: aangekomen, weggegaan). */
const ZIJN_PERFECT_SUFFIXES: readonly string[] = [
  "gekomen",
  "gegaan",
  "gebleven",
  "geworden",
  "gestorven",
  "gevallen",
  "gestegen",
  "gedaald",
  "gegroeid",
  "gebeurd",
  "gelukt",
  "geslaagd",
  "gereisd",
  "gevlogen",
  "gezwommen",
  "gelopen",
  "gereden",
  "gevaren",
  "gebleken",
  "gezakt",
  "gekeerd",
  "geland",
  "gestopt",
  "geboren",
];

/** Weitere Partizipien mit Perfekt auf „zijn“ (genaue Form). */
const ZIJN_PERFECT_WORDS: ReadonlySet<string> = nfcSet([
  "mislukt",
  "overleden",
  "vertrokken",
  "verdwenen",
  "verschenen",
  "ontstaan",
  "ontsnapt",
  "ontwaakt",
  "verhuisd",
  "veranderd",
  "begonnen",
  "opgestaan",
  "opgehouden",
  "toegenomen",
  "afgenomen",
]);

/** Mutmaßliches Partizip (kleingeschrieben). */
export function isParticipleNl(word: string): boolean {
  word = word.normalize("NFC");
  if (!/^\p{Ll}+$/u.test(word)) return false;
  if (IRREGULAR_PARTICIPLES.has(word)) return true;
  if (LOOKALIKES.has(word) || WORDEN.has(word) || ZIJN.has(word) || HEBBEN.has(word)) return false;
  if (GE_PARTICIPLE.test(word)) return !GE_INFINITIVE.test(word);
  return INSEPARABLE_PARTICIPLE.test(word);
}

/** Partizip eines Verbs mit Perfekt auf „zijn“ („gekomen“, „aangekomen“, „vertrokken“). */
function isZijnPerfect(word: string): boolean {
  return ZIJN_PERFECT_WORDS.has(word) || ZIJN_PERFECT_SUFFIXES.some((s) => word.endsWith(s));
}

/** Passiv-Verdacht für einen Teilsatz (Wörter in Textreihenfolge). */
export function hasPassiveHintNl(clauseWords: string[]): boolean {
  const words = clauseWords.map((w) => w.normalize("NFC"));
  const lower = words.map((w) => w.toLowerCase());
  const participles = words.filter(isParticipleNl);
  if (participles.length === 0) return false;
  if (lower.some((w) => WORDEN.has(w))) return true;
  // „zijn“ neben „hebben“ ist meist das Possessivpronomen; die anderen Formen zählen immer
  const withHebben = lower.some((w) => HEBBEN.has(w));
  const zijnAuxiliary = lower.some((w) => ZIJN.has(w) && !(w === "zijn" && withHebben));
  return zijnAuxiliary && participles.some((p) => !isZijnPerfect(p));
}

/** Wortlisten der Heuristik für die Sprachseiten (nur Anzeige). */
export const PASSIVE_LISTS_NL: readonly WordListDefinition[] = [
  { title: { de: "Formen von „worden“", en: "Forms of “worden”" }, words: [...WORDEN] },
  { title: { de: "Formen von „zijn“", en: "Forms of “zijn”" }, words: [...ZIJN] },
  { title: { de: "Formen von „hebben“", en: "Forms of “hebben”" }, words: [...HEBBEN] },
  {
    title: { de: "Teilsatz-Grenzen (Konjunktionen)", en: "Clause boundaries (conjunctions)" },
    words: [...CLAUSE_CONJUNCTIONS_NL],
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
    title: { de: "Unregelmäßige Partizipien", en: "Irregular participles" },
    words: [...IRREGULAR_PARTICIPLES],
  },
  {
    title: {
      de: "Keine Partizipien (gleich aussehende Wörter)",
      en: "Not participles (look-alike words)",
    },
    words: [...LOOKALIKES],
  },
  {
    title: {
      de: "Partizipien mit Perfekt auf „zijn“ (Endungen)",
      en: "Participles forming the perfect with “zijn” (endings)",
    },
    words: [...ZIJN_PERFECT_SUFFIXES],
  },
  {
    title: {
      de: "Partizipien mit Perfekt auf „zijn“ (Wörter)",
      en: "Participles forming the perfect with “zijn” (words)",
    },
    words: [...ZIJN_PERFECT_WORDS],
  },
];
