/*
 * Sprachneutrale Kernlogik (ROADMAP-Sprachen.md, Phase 0c): Großbuchstaben anderer
 * Schriften als Satzanfang, geschützte Leerzeichen (U+00A0, U+202F) vor ? ! : ;
 * und an Anführungszeichen (französische Typografie).
 *
 * Die Textregeln für Französisch entstehen erst in Phase 5; hier genügt eine
 * Abwandlung der deutschen Regeln, um die Kernlogik zu prüfen.
 */
import { describe, expect, it } from "vitest";
import { analyzeText } from "../src/analysis";
import { de } from "../src/analysis/languages/de";
import type { TextRules } from "../src/analysis/languages/types";
import { countCharacters, splitSentences, tokenizeWords } from "../src/analysis/tokenize";

const NBSP = " ";
const NNBSP = " ";

const frenchLike: TextRules = {
  ...de.text,
  abbreviations: new Set(),
  apostrophe: "splits",
  ordinalDot: false,
};

describe("Satzanfang mit Großbuchstaben aller Schriften", () => {
  it.each([
    ["Tschechisch", "To je řeka. Čas běží. Řeka teče.", 3],
    ["Polnisch", "Miasto jest duże. Łódź leży w Polsce.", 2],
    ["Russisch", "Это дом. Он большой. Ёлка стоит.", 3],
    ["Griechisch", "Αυτό είναι. Ένα σπίτι.", 2],
    ["Türkisch", "Bu bir ev. İstanbul büyük.", 2],
  ])("%s", (_, text, count) => {
    expect(splitSentences(text)).toHaveLength(count);
  });

  it("Kleinbuchstaben nach einem Punkt beginnen keinen neuen Satz (auch kyrillisch)", () => {
    expect(splitSentences("Это т. е. дом.")).toHaveLength(1);
  });

  it("zählt Wörter mit Buchstaben aller Schriften", () => {
    expect(tokenizeWords("Łódź, Brno, Москва")).toEqual(["Łódź", "Brno", "Москва"]);
  });
});

describe.each([
  ["geschütztes Leerzeichen", NBSP],
  ["schmales geschütztes Leerzeichen", NNBSP],
])("%s", (_, space) => {
  it("vor ? und ! beendet den Satz wie ohne Leerzeichen", () => {
    const text = `Quoi${space}? Vraiment${space}! Oui.`;
    expect(splitSentences(text, frenchLike)).toEqual([
      `Quoi${space}?`,
      `Vraiment${space}!`,
      "Oui.",
    ]);
  });

  it("vor : und ; trennt keinen Satz und zählt nicht als Wort", () => {
    const text = `Il dit${space}: oui${space}; puis non.`;
    expect(splitSentences(text, frenchLike)).toEqual([text]);
    expect(tokenizeWords(text, {}, frenchLike)).toEqual(["Il", "dit", "oui", "puis", "non"]);
  });

  it("vor dem schließenden Anführungszeichen: es bleibt beim Satz", () => {
    const text = `Il dit${space}: «${space}Bonjour${space}!${space}» Puis il part.`;
    expect(splitSentences(text, frenchLike)).toEqual([
      `Il dit${space}: «${space}Bonjour${space}!${space}»`,
      "Puis il part.",
    ]);
  });

  it("nach dem öffnenden Anführungszeichen: neuer Satz wird erkannt", () => {
    const text = `Il part. «${space}Bonjour.${space}» Puis rien.`;
    expect(splitSentences(text, frenchLike)).toEqual([
      "Il part.",
      `«${space}Bonjour.${space}»`,
      "Puis rien.",
    ]);
  });

  it("zählt nicht als Zeichen (wie Leerzeichen)", () => {
    expect(countCharacters(`Oui${space}!`)).toBe(4);
  });

  it("verändert Wortzahl und Silben nicht", () => {
    const plain = analyzeText("Quoi? Vraiment! Oui.", {}, { ...de, text: frenchLike });
    const spaced = analyzeText(
      `Quoi${space}? Vraiment${space}! Oui.`,
      {},
      { ...de, text: frenchLike }
    );
    expect(spaced.words).toBe(plain.words);
    expect(spaced.sentences).toBe(plain.sentences);
    expect(spaced.syllables).toBe(plain.syllables);
  });
});

describe("Deutsch mit geschützten Leerzeichen (z. B. aus Word)", () => {
  it("„z. B.“ und „S. 12“ mit geschütztem Leerzeichen beenden keinen Satz", () => {
    const text = `Das gilt z.${NBSP}B. für Bücher. Siehe S.${NBSP}12 im Anhang.`;
    expect(splitSentences(text)).toEqual([
      `Das gilt z.${NBSP}B. für Bücher.`,
      `Siehe S.${NBSP}12 im Anhang.`,
    ]);
  });

  it("geschütztes Leerzeichen vor einem öffnenden Anführungszeichen", () => {
    const text = `Er ging.${NBSP}„Halt!“, rief sie.`;
    expect(splitSentences(text)).toEqual(["Er ging.", "„Halt!“, rief sie."]);
  });
});
