/*
 * Passiv-Verdacht für französische Sätze – bewusst einfache Heuristik.
 * Aufbau wie im Italienischen (it-passive.ts).
 *
 * Ein Satz hat Passiv-Verdacht, wenn direkt auf eine Form von „être“ oder auf „été“ ein
 * mutmaßliches Partizip folgt („est publié“, „sont vendues“, „a été construit“, „sera fait“).
 * Dazwischen dürfen nur Wörter aus BETWEEN stehen (Verneinung, häufige Adverbien, été):
 * „n'est pas encore publié“, „ont toujours été critiqués“.
 *
 * „être“ ist auch Perfekt-Hilfsverb intransitiver und reflexiver Verben (Roadmap). Deshalb:
 * - Nach einer Form von „être“ gelten die Partizipien aus INTRANSITIVE_ETRE nicht („il est arrivé“,
 *   „elle est partie“) – nach „été“ schon („il a été retourné“ ist Passiv).
 * - Steht direkt vor der Form von „être“ ein Reflexivpronomen (me, te, se, auch elidiert m', t', s'),
 *   ist es kein Passiv („elle s'est levée“). „nous“/„vous“ nur, wenn davor noch einmal nous/vous
 *   steht („nous nous sommes levés“) – sonst sind sie Subjekt („nous sommes invités“ = Passiv).
 *
 * Partizip = kleingeschrieben und
 * - auf -é/-ée/-és/-ées, -i/-ie/-is/-ies, -u/-ue/-us/-ues (mindestens 2 Buchstaben davor),
 *   außer Wörtern wie „ici, plus, tous, rue, vue“ und Adjektiven wie „fatigué, occupé“,
 * - oder aus der Liste unregelmäßiger Partizipien (fait, dit, écrit, pris, mis, ouvert …) – je vier Formen.
 *
 * Grenzen: Das Passiv mit „se“ („ce livre se vend bien“) und Sätze mit „on“ zählen nicht.
 * Alle Listen werden in NFC verglichen.
 */

import { nfcSet } from "./shared";
import type { WordListDefinition } from "./types";

/** Alle vier Formen eines Partizips oder Adjektivs (-, -e, -s, -es; auf -s endend: -, -e, -es). */
function fourForms(words: string[]): string[] {
  return words.flatMap((w) =>
    w.endsWith("s") ? [w, w + "e", w + "es"] : [w, w + "e", w + "s", w + "es"]
  );
}

/**
 * Formen von „être“. Vollständige Liste: suis, es, est, sommes, êtes, sont, étais, était, étions,
 * étiez, étaient, fus, fut, furent, serai, seras, sera, serons, serez, seront, serais, serait,
 * serions, seriez, seraient, sois, soit, soyons, soyez, soient, fût, étant, être, été.
 * „été“ steht getrennt in ETE (danach zählen auch intransitive Partizipien als Passiv);
 * zusätzlich hier „fûmes“.
 */
const ETRE: ReadonlySet<string> = nfcSet([
  "être",
  "suis",
  "es",
  "est",
  "sommes",
  "êtes",
  "sont",
  "étais",
  "était",
  "étions",
  "étiez",
  "étaient",
  "fus",
  "fut",
  "fûmes",
  "furent",
  "serai",
  "seras",
  "sera",
  "serons",
  "serez",
  "seront",
  "serais",
  "serait",
  "serions",
  "seriez",
  "seraient",
  "sois",
  "soit",
  "soyons",
  "soyez",
  "soient",
  "fût",
  "étant",
]);

/** „été“ (Partizip von être): danach ist das Partizip Passiv, auch bei intransitiven Verben. */
const ETE: ReadonlySet<string> = nfcSet(["été"]);

/** Reflexivpronomen direkt vor „être“ (ohne Apostroph verglichen). */
const REFLEXIVE: ReadonlySet<string> = nfcSet(["me", "te", "se", "m", "t", "s"]);

/** nous/vous: nur reflexiv, wenn davor noch einmal nous/vous steht („nous nous sommes levés“). */
const REFLEXIVE_PLURAL: ReadonlySet<string> = nfcSet(["nous", "vous"]);

/** Wörter, die zwischen Hilfsverb und Partizip stehen dürfen (kleingeschrieben). */
const BETWEEN: ReadonlySet<string> = nfcSet([
  "pas",
  "plus",
  "jamais",
  "toujours",
  "déjà",
  "souvent",
  "encore",
  "aussi",
  "bien",
  "mal",
  "très",
  "alors",
  "ensuite",
  "désormais",
  "également",
  "généralement",
  "rarement",
  "parfois",
  "régulièrement",
  "entièrement",
  "totalement",
  "complètement",
  "largement",
  "notamment",
  "récemment",
  "actuellement",
  "ainsi",
  "certainement",
  "probablement",
  "été",
]);

/**
 * Partizipien von Verben mit Perfekt auf „être“ (Bewegung, Zustandsänderung): direkt nach
 * „être“ kein Passiv, nach „été“ schon (alle vier Formen).
 */
const INTRANSITIVE_ETRE: ReadonlySet<string> = nfcSet(
  fourForms([
    "allé",
    "arrivé",
    "venu",
    "devenu",
    "revenu",
    "parvenu",
    "intervenu",
    "survenu",
    "né",
    "mort",
    "tombé",
    "entré",
    "rentré",
    "sorti",
    "parti",
    "reparti",
    "resté",
    "retourné",
    "monté",
    "descendu",
    "passé",
    "décédé",
    "apparu",
    "disparu",
    "accouru",
    "demeuré",
    "retombé",
    "remonté",
    "redescendu",
    "ressorti",
    "réapparu",
  ])
);

/** Wörter mit Partizip-Endung, die nach „être“ meist kein Partizip sind. */
const NON_PARTICIPLES: ReadonlySet<string> = nfcSet([
  // kurze Wörter auf -i/-u („C'est lui“, „C'est du bon travail“)
  "du",
  "tu",
  "lui",
  "qui",
  "oui",
  "ceci",
  "celui",
  "ami",
  "amie",
  "amis",
  "amies",
  // auf -i
  "ici",
  "ainsi",
  "parmi",
  "voici",
  "merci",
  "midi",
  "lundi",
  "mardi",
  "mercredi",
  "jeudi",
  "vendredi",
  "samedi",
  "souci",
  "soucis",
  "ennui",
  "ennuis",
  "appui",
  "aujourd'hui",
  "aujourd’hui",
  // auf -u/-us/-ue
  "plus",
  "tous",
  "dessus",
  "dessous",
  "refus",
  "virus",
  "bonus",
  "campus",
  "processus",
  "consensus",
  "rue",
  "rues",
  "vue",
  "vues",
  "revue",
  "revues",
  "avenue",
  "avenues",
  "statue",
  "statues",
  "tenue",
  "tenues",
  "bienvenu",
  "bienvenue",
  "bienvenus",
  "bienvenues",
  "têtu",
  "têtue",
  "têtus",
  "têtues",
  // auf -é (Substantive)
  "été",
  "côté",
  "société",
  "santé",
  "liberté",
  "beauté",
  "qualité",
  "réalité",
  "vérité",
  "clé",
  "café",
  "marché",
  "comité",
  "année",
  "idée",
  "journée",
  "entrée",
  "musée",
  "armée",
  "pensée",
  "durée",
]);

/** Partizipien, die nach „être“ fast immer Adjektive sind (alle vier Formen). */
const STATE_ADJECTIVES: ReadonlySet<string> = nfcSet(
  fourForms([
    "fatigué",
    "occupé",
    "désolé",
    "âgé",
    "marié",
    "intéressé",
    "compliqué",
    "privé",
    "fâché",
    "pressé",
    "habitué",
    "épuisé",
    "ravi",
    "joli",
    "poli",
    "gentil",
    "connu",
    "inconnu",
    "absolu",
    "aigu",
  ])
);

/** Unregelmäßige Partizipien (alle vier Formen). */
const IRREGULAR_PARTICIPLES: ReadonlySet<string> = nfcSet(
  fourForms([
    "fait",
    "dit",
    "écrit",
    "décrit",
    "inscrit",
    "prescrit",
    "pris",
    "compris",
    "repris",
    "appris",
    "surpris",
    "mis",
    "permis",
    "promis",
    "soumis",
    "admis",
    "transmis",
    "commis",
    "ouvert",
    "couvert",
    "découvert",
    "offert",
    "souffert",
    "construit",
    "produit",
    "conduit",
    "détruit",
    "réduit",
    "traduit",
    "introduit",
    "instruit",
    "inclus",
    "exclu",
    "conclu",
    "peint",
    "craint",
    "atteint",
    "éteint",
    "joint",
    "rejoint",
    "contraint",
    "acquis",
    "conquis",
    "assis",
    "dissous",
    "résolu",
  ])
);

const REGULAR_PARTICIPLE = /^\p{Ll}{2,}(?:é|ée|és|ées|i|ie|is|ies|u|ue|us|ues)$/u;

const APOSTROPHES = /['’]/gu;

/** Mutmaßliches Partizip (kleingeschrieben). */
export function isParticipleFr(word: string): boolean {
  word = word.normalize("NFC");
  if (word !== word.toLowerCase()) return false;
  if (IRREGULAR_PARTICIPLES.has(word)) return true;
  if (NON_PARTICIPLES.has(word) || STATE_ADJECTIVES.has(word)) return false;
  // Demonstrativa mit -ci/-là (celle-ci, celui-là)
  if (/[-\u2010\u2011](?:ci|là)$/u.test(word)) return false;
  return REGULAR_PARTICIPLE.test(word);
}

/** Steht vor der Form von „être“ an Position i ein Reflexivpronomen? */
function reflexiveBefore(lower: string[], i: number): boolean {
  const prev = (lower[i - 1] ?? "").replace(APOSTROPHES, "");
  if (REFLEXIVE.has(prev)) return true;
  return REFLEXIVE_PLURAL.has(prev) && REFLEXIVE_PLURAL.has(lower[i - 2] ?? "");
}

/** Passiv-Verdacht für einen Satz (Wörter in Textreihenfolge). */
export function hasPassiveHintFr(sentenceWords: string[]): boolean {
  const words = sentenceWords.map((w) => w.normalize("NFC"));
  const lower = words.map((w) => w.toLowerCase());
  for (let i = 0; i < words.length; i++) {
    const etre = ETRE.has(lower[i]);
    const ete = ETE.has(lower[i]);
    if (!etre && !ete) continue;
    // reflexives Perfekt („s'est levée“, „nous nous sommes levés“)
    if (etre && reflexiveBefore(lower, i)) continue;
    let afterEte = ete;
    for (let j = i + 1; j < words.length; j++) {
      if (isParticipleFr(words[j])) {
        // Perfekt intransitiver Verben mit „être“ („est arrivé“), aber „a été retourné“ = Passiv
        if (!afterEte && INTRANSITIVE_ETRE.has(words[j])) break;
        return true;
      }
      if (!BETWEEN.has(lower[j])) break;
      if (ETE.has(lower[j])) afterEte = true;
    }
  }
  return false;
}

/** Wortlisten der Heuristik für die Sprachseiten (nur Anzeige). */
export const PASSIVE_LISTS_FR: readonly WordListDefinition[] = [
  { title: { de: "Formen von „être“", en: "Forms of “être”" }, words: [...ETRE] },
  { title: { de: "Formen von „été“", en: "Forms of “été”" }, words: [...ETE] },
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
      de: "Partizipien mit Perfekt auf „être“ (zählen direkt nach „être“ nicht)",
      en: "Participles forming the perfect with “être” (not counted directly after “être”)",
    },
    words: [...INTRANSITIVE_ETRE],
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
    words: [...REFLEXIVE, ...REFLEXIVE_PLURAL],
  },
];
