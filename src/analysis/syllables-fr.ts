/*
 * Silbenzählung für französische Wörter (ROADMAP-Sprachen.md, Phase 5).
 * Zählregeln der Fixtures: tests/fixtures/fr/README.md.
 *
 * Konvention: **geschriebene** Silben. Ein stummes End-e nach Konsonant zählt mit (une = u-ne = 2,
 * phrase = 2), ebenso die stumme Verbendung -ent (rentrent = 2). Ein End-e nach Vokal bildet mit
 * diesem eine Gruppe und zählt nicht extra (Marie = 2, respectée = 3, constitue = 3).
 *
 * Verfahren (Vokalgruppen):
 * - Vokale: a e i o u y und alle mit Akzent, Trema oder Ligatur (é è ê à â î ô û ù œ æ …).
 * - Benachbarte Vokale bilden eine Gruppe (eau, ou, ai, oi, eu, œu, ui, ie, ia, io: mai-son,
 *   spé-cia-lis-tes, mil-lions, au-jour-d'hui).
 * - u nach q ist kein Vokal (que, quête, „qu'“ = 0).
 * - y vor einem Vokal ist ein Konsonant (pa-yer, yeux), sonst Vokal (sys-tè-me).
 * - Trema beginnt eine neue Silbe (No-ël, na-ïf, ma-ïs).
 * - Hiatus an é: Nach é beginnt jeder Vokal eine neue Silbe (ré-a-li-té, thé-â-tre, cré-er),
 *   außer der Endung -e/-es/-ent (respectée, créées, agréent); vor é/è/ê trennt a, o, e
 *   (a-é-ro-port, po-è-te). Nach i, u, ou bleibt é/è in der Gruppe (lu-miè-re, so-cié-té).
 * - Kein Trennmuster (hyphen/fr): Die französische Silbentrennung trennt nie zwischen zwei
 *   Vokalen und hilft daher weder beim Hiatus noch beim stummen e.
 * - Apostrophe zählen nicht; elidierte Formen ohne Vokal haben 0 Silben („l'“, „d'“, „qu'“).
 *   Keine Mindestsilbe.
 * - Bindestrich-Wörter: Teile einzeln zählen und summieren (Faut-il = 2).
 */

import { nfc } from "./languages/shared";

/** Bindestrich-Varianten, an denen Komposita aufgeteilt werden. */
const HYPHEN_SPLIT = /[-\u2010\u2011]/;

const APOSTROPHES = /['’]/g;

const VOWELS = "aeiouyàâäéèêëîïôöùûüœæ";

/** Vokale mit Trema: beginnen immer eine eigene Silbe. */
const DIAERESIS = "ëïüäö";

/** Vokale, nach denen é/è/ê eine neue Silbe beginnt (a-é, po-è-te). */
const HIATUS_BEFORE_ACCENT = "aoeâô";

/** Akzentvokale, an denen ein Hiatus liegen kann. */
const ACCENTED_E = "éèê";

/** Wörter mit abweichender Silbenzahl (kleingeschrieben, ohne Apostroph). Vorrang vor der Berechnung. */
export const SYLLABLE_EXCEPTIONS_FR: ReadonlyMap<string, number> = new Map<string, number>([]);

const cache = new Map<string, number>();

function isVowelAt(part: string, i: number): boolean {
  const c = part[i];
  if (!VOWELS.includes(c)) return false;
  // u nach q ist stumm (que, quête, qu')
  if (c === "u" && part[i - 1] === "q") return false;
  // y vor Vokal ist Konsonant (payer, yeux)
  if (c === "y" && i + 1 < part.length && VOWELS.includes(part[i + 1])) return false;
  return true;
}

/** Beginnt der Vokal an Position i eine neue Silbe, obwohl davor ein Vokal steht? */
function startsNewSyllable(part: string, i: number): boolean {
  const c = part[i];
  const prev = part[i - 1];
  if (DIAERESIS.includes(c)) return true;
  if (prev === "é") {
    // respectée, créées, agréent: stummes End-e bleibt in der Gruppe
    const rest = part.slice(i);
    return !(rest === "e" || rest === "es" || rest === "ent");
  }
  return ACCENTED_E.includes(c) && HIATUS_BEFORE_ACCENT.includes(prev);
}

function countPart(part: string): number {
  const exception = SYLLABLE_EXCEPTIONS_FR.get(part);
  if (exception !== undefined) return exception;

  let syllables = 0;
  let inGroup = false;
  for (let i = 0; i < part.length; i++) {
    if (!isVowelAt(part, i)) {
      inGroup = false;
      continue;
    }
    if (!inGroup || startsNewSyllable(part, i)) syllables++;
    inGroup = true;
  }
  return syllables;
}

/** Zählt die (geschriebenen) Silben eines französischen Wortes. Wörter ohne Vokal ergeben 0. */
export function countSyllablesFr(word: string): number {
  const key = nfc(word.trim()).toLowerCase().replace(APOSTROPHES, "");
  const cached = cache.get(key);
  if (cached !== undefined) return cached;

  const exception = SYLLABLE_EXCEPTIONS_FR.get(key);
  const result =
    exception ??
    key
      .split(HYPHEN_SPLIT)
      .filter((part) => /\p{L}/u.test(part))
      .reduce((sum, part) => sum + countPart(part), 0);

  cache.set(key, result);
  return result;
}
