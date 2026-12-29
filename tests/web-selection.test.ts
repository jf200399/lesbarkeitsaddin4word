import { describe, expect, it } from "vitest";
import { findSentence, findWord, textToAnalyze } from "../src/web/selection";

describe("Webseite: welcher Text analysiert wird", () => {
  const value = "Erster Satz. Zweiter Satz.";

  it("ganzer Text, wenn keine Markierung gewünscht ist", () => {
    expect(textToAnalyze(value, { start: 0, end: 6 }, false)).toEqual({
      text: value,
      scope: "document",
      fellBackToDocument: false,
    });
  });

  it("nur die Markierung, wenn gewünscht und vorhanden", () => {
    expect(textToAnalyze(value, { start: 13, end: 26 }, true)).toEqual({
      text: "Zweiter Satz.",
      scope: "selection",
      fellBackToDocument: false,
    });
  });

  it("fällt auf den ganzen Text zurück, wenn nichts oder nur Leerraum markiert ist", () => {
    for (const range of [
      { start: 5, end: 5 },
      { start: 12, end: 13 },
    ]) {
      expect(textToAnalyze(value, range, true)).toEqual({
        text: value,
        scope: "document",
        fellBackToDocument: true,
      });
    }
  });
});

describe("Webseite: Satz im Textfeld finden", () => {
  it("findet den Satz wörtlich", () => {
    const text = "Kurz. Das ist ein langer Satz. Ende.";
    expect(findSentence(text, "Das ist ein langer Satz.")).toEqual({ start: 6, end: 30 });
  });

  it("findet den Satz trotz anderem Leerraum und weichem Trennstrich", () => {
    const text = "Vorher.\nDas  ist ein\nlan\u00ADger Satz.";
    const range = findSentence(text, "Das ist ein langer Satz.")!;
    expect(text.slice(range.start, range.end)).toBe("Das  ist ein\nlan\u00ADger Satz.");
  });

  it("nimmt den ersten Treffer und meldet null, wenn der Satz fehlt", () => {
    expect(findSentence("A b. A b.", "A b.")).toEqual({ start: 0, end: 4 });
    expect(findSentence("Ganz anderer Text.", "Das ist weg.")).toBeNull();
    expect(findSentence("Text", "   ")).toBeNull();
  });

  it("Sonderzeichen im Satz sind kein Regex", () => {
    const text = "Kostet das (wirklich) 3*4 $? Ja.";
    expect(findSentence(text.replace(/[()]/g, ""), "Kostet das (wirklich) 3*4 $?")).toBeNull();
    expect(findSentence(text, "Kostet das (wirklich) 3*4 $?")).toEqual({ start: 0, end: 28 });
  });
});

describe("Webseite: Wort im Textfeld finden", () => {
  it("ohne Groß-/Kleinschreibung, als ganzes Wort", () => {
    const text = "Die Verwaltungsvorschrift und die Vorschrift.";
    const range = findWord(text, "vorschrift")!;
    expect(text.slice(range.start, range.end)).toBe("Vorschrift");
  });

  it("nicht als Teil eines Bindestrich-Wortes", () => {
    const text = "Die E-Mail-Adresse und die Adresse.";
    expect(findWord(text, "Adresse")!.start).toBe(text.lastIndexOf("Adresse"));
    expect(findWord(text, "E-Mail-Adresse")).toEqual({ start: 4, end: 18 });
  });

  it("Wörter mit Umlaut, Apostroph und Abkürzungen", () => {
    expect(findWord("Über Öffentlichkeit.", "öffentlichkeit")).toEqual({ start: 5, end: 19 });
    expect(findWord("C'est l'économie.", "l'économie")).toEqual({ start: 6, end: 16 });
    expect(findWord("Das gilt z. B. hier.", "z. B.")).toEqual({ start: 9, end: 14 });
  });

  it("meldet null, wenn das Wort fehlt", () => {
    expect(findWord("Nichts davon.", "Haus")).toBeNull();
  });
});
