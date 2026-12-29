import { describe, expect, it } from "vitest";
import { getProfile } from "../src/analysis/languages";
import { readingView } from "../src/web/reading";

const rules = getProfile("de").text;
const long = "Dieser Satz hat ganz genau acht Wörter hier.";
const short = "Kurz ist gut.";

const marked = (value: string, minWords: number, exclude = false) =>
  readingView(value, minWords, rules, exclude)
    .segments.filter((s) => s.long)
    .map((s) => s.text);

describe("Webseite: Leseansicht mit langen Sätzen", () => {
  it("die Abschnitte ergeben genau den Text des Textfelds", () => {
    const value = `# Titel\r\n${short} ${long}\n\n- ${long}\n  ${short}  `;
    const view = readingView(value, 5, rules, false);
    expect(view.segments.map((s) => s.text).join("")).toBe(value);
  });

  it("markiert Sätze ab der Wortgrenze, auch mehrfach vorkommende", () => {
    const value = `${short} ${long} ${short}\n${long}`;
    expect(marked(value, 8)).toEqual([long, long]);
    expect(readingView(value, 8, rules, false).longSentences).toBe(2);
    expect(marked(value, 9)).toEqual([]);
    expect(marked(value, 3)).toEqual([short, long, short, long]);
  });

  it("markiert in Überschriften und Listen nur ohne Ausschluss, das Zeichen nie", () => {
    const value = `# ${long}\n- ${long}\n${long}`;
    expect(marked(value, 8)).toEqual([long, long, long]);
    expect(marked(value, 8, true)).toEqual([long]);
  });

  it("findet Sätze mit weichem Trennstrich und Abkürzungen", () => {
    const value =
      "Das ist z. B. ein Ver\u00ADwaltungs\u00ADvorgang mit sehr vielen Wörtern darin. Ende.";
    expect(marked(value, 8)).toEqual([
      "Das ist z. B. ein Ver\u00ADwaltungs\u00ADvorgang mit sehr vielen Wörtern darin.",
    ]);
  });

  it("leerer Text ergibt keine Abschnitte", () => {
    expect(readingView("", 25, rules, false)).toEqual({ segments: [], longSentences: 0 });
  });
});
