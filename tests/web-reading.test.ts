import { describe, expect, it } from "vitest";
import { getProfile } from "../src/analysis/languages";
import { readingView } from "../src/web/reading";

const rules = getProfile("de").text;
const long = "Dieser Satz hat ganz genau acht Wörter hier.";
const short = "Kurz ist gut.";

const view = (value: string, minWords: number, exclude = false) =>
  readingView(value, minWords, rules, exclude);
const marked = (value: string, minWords: number, exclude = false) =>
  view(value, minWords, exclude).blocks.flatMap((b) =>
    b.segments.filter((s) => s.long).map((s) => s.text)
  );

describe("Webseite: Leseansicht", () => {
  it("zeigt Überschriften mit Ebene, Listen und Absätze ohne die Zeichen am Anfang", () => {
    const value = `# Titel\r\n## Unter\n${short}\n\n- Punkt\n* Stern\n1. Eins\na) Buchstabe\n> Zitat.`;
    expect(
      view(value, 25).blocks.map((b) => [b.kind, b.level, b.segments.map((s) => s.text).join("")])
    ).toEqual([
      ["heading", 1, "Titel"],
      ["heading", 2, "Unter"],
      ["paragraph", 0, short],
      ["bullet", 0, "Punkt"],
      ["bullet", 0, "Stern"],
      ["numbered", 0, "Eins"],
      ["numbered", 0, "Buchstabe"],
      ["paragraph", 0, "Zitat."],
    ]);
  });

  it("Abschnitte einer Zeile ergeben ihren Text", () => {
    const line = `${short} ${long}  ${short}`;
    const [block] = view(line, 5).blocks;
    expect(block.segments.map((s) => s.text).join("")).toBe(line);
  });

  it("markiert Sätze ab der Wortgrenze, auch mehrfach vorkommende", () => {
    const value = `${short} ${long} ${short}\n${long}`;
    expect(marked(value, 8)).toEqual([long, long]);
    expect(view(value, 8).longSentences).toBe(2);
    expect(marked(value, 9)).toEqual([]);
    expect(marked(value, 3)).toEqual([short, long, short, long]);
  });

  it("markiert in Überschriften und Listen nur ohne Ausschluss", () => {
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

  it("leerer Text ergibt keine Blöcke", () => {
    expect(view("\n  \n", 25)).toEqual({ blocks: [], longSentences: 0 });
  });
});
