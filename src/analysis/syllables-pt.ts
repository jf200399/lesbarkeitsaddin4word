/*
 * Silbenzählung für portugiesische Wörter (ROADMAP-Sprachen.md, Phase 6).
 * Zählregeln der Fixtures: tests/fixtures/pt/README.md.
 *
 * Verfahren (Vokalgruppen, ähnlich wie Spanisch):
 * - Starke Vokale: a, e, o und alle mit Akzent außer í, ú (á à â ã é ê ó ô õ).
 *   Schwache Vokale: i, u.
 * - Benachbarte Vokale bilden eine Silbe (Diphthonge und Nasalvokale: de-pois, mos-trou, não,
 *   ci-da-dãos, in-for-ma-ções, na-cio-nal, o-fi-ciais).
 * - Hiatus:
 *   - zwei starke Vokale nebeneinander (com-pre-en-são, po-e-si-a, te-a-tro), außer den
 *     Nasalverbindungen ão, ãe, õe;
 *   - betontes í oder ú nach einem Vokal (sa-í-da, sa-ú-de, pa-ís);
 *   - i nach einem Vokal vor nh (ra-i-nha, mo-i-nho);
 *   - i oder u vor a, e, o am Wortende, auch mit -s oder -m (ri-o, di-as, de-sa-fi-o,
 *     con-ti-nu-a, ter-mi-no-lo-gi-a) – außer u nach g oder q (á-gua, lín-gua).
 * - u nach q sowie in gue/gui ist stumm (que, pes-qui-sa, guer-ra).
 * - Kein Trennmuster (hyphen/pt): Die Regeln oben treffen die Fixtures vollständig, die
 *   Trennmuster trennen den Hiatus am Wortende nicht.
 * - Bindestrich-Wörter: Teile einzeln zählen und summieren (re-co-men-da-se = 5).
 * - Wörter ohne Vokal zählen 0 (keine Mindestsilbe). Ausnahmeliste hat Vorrang (ao = 1).
 */

import { nfc } from "./languages/shared";

/** Bindestrich-Varianten, an denen Komposita aufgeteilt werden. */
const HYPHEN_SPLIT = /[-\u2010\u2011]/;

const APOSTROPHES = /['’]/g;

const STRONG = "aeoáàâãéêóôõ";
const WEAK = "iuü";
const ACCENTED_WEAK = "íú";

/** Nasalverbindungen aus zwei starken Vokalen, die eine Silbe bilden. */
const NASAL_PAIRS = new Set(["ão", "ãe", "õe"]);

/** Wörter mit abweichender Silbenzahl (kleingeschrieben). Vorrang vor der Berechnung. */
export const SYLLABLE_EXCEPTIONS_PT: ReadonlyMap<string, number> = new Map([
  // Kontraktion a + o: eine Silbe
  ["ao", 1],
  ["aos", 1],
]);

const cache = new Map<string, number>();

type Kind = "strong" | "weak" | "accentedWeak" | null;

function kindAt(part: string, i: number): Kind {
  const c = part[i];
  if (STRONG.includes(c)) return "strong";
  if (ACCENTED_WEAK.includes(c)) return "accentedWeak";
  if (!WEAK.includes(c)) return null;
  // stummes u: qu, gue, gui (que, pesquisa, guerra); vor a/o bleibt es Gleitlaut (água, quando)
  if (c === "u" && (part[i - 1] === "q" || part[i - 1] === "g")) {
    const next = part[i + 1] ?? "";
    if (next === "e" || next === "i" || next === "é" || next === "ê" || next === "í") return null;
  }
  return "weak";
}

/** i/u vor a, e, o am Wortende (mit -s/-m): Hiatus (ri-o, di-as, con-ti-nu-a). */
const FINAL_HIATUS = /[iu][aeo][sm]?$/;

function countPart(part: string): number {
  const exception = SYLLABLE_EXCEPTIONS_PT.get(part);
  if (exception !== undefined) return exception;

  const finalHiatus = FINAL_HIATUS.exec(part);
  // Position des schwachen Vokals, nach dem getrennt wird (nicht nach g/q: água, língua)
  const finalWeak =
    finalHiatus &&
    !(part[finalHiatus.index] === "u" && /[gq]/.test(part[finalHiatus.index - 1] ?? ""))
      ? finalHiatus.index
      : -1;

  let syllables = 0;
  let prev: Kind = null;
  for (let i = 0; i < part.length; i++) {
    const kind = kindAt(part, i);
    if (kind === null) {
      prev = null;
      continue;
    }
    const newSyllable =
      prev === null ||
      (prev === "strong" && kind === "strong" && !NASAL_PAIRS.has(part.slice(i - 1, i + 1))) ||
      kind === "accentedWeak" ||
      (part[i] === "i" && part.startsWith("nh", i + 1)) ||
      i - 1 === finalWeak;
    if (newSyllable) syllables++;
    prev = kind;
  }
  return syllables;
}

/** Zählt die Silben eines portugiesischen Wortes. Wörter ohne Vokal ergeben 0. */
export function countSyllablesPt(word: string): number {
  const key = nfc(word.trim()).toLowerCase().replace(APOSTROPHES, "");
  const cached = cache.get(key);
  if (cached !== undefined) return cached;

  const exception = SYLLABLE_EXCEPTIONS_PT.get(key);
  const result =
    exception ??
    key
      .split(HYPHEN_SPLIT)
      .filter((part) => /\p{L}/u.test(part))
      .reduce((sum, part) => sum + countPart(part), 0);

  cache.set(key, result);
  return result;
}
