import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { formatLines, parseLines, prepareText } from "../src/web/structure";

const kinds = (text: string) => parseLines(text).map((line) => [line.kind, line.text]);

describe("Webseite: Überschriften und Listen im Textfeld", () => {
  it("erkennt Markdown-Überschriften und -Listen", () => {
    expect(
      kinds("# Titel\n## Unter\nText.\n- Punkt\n* Stern\n+ Plus\n1. Eins\n2) Zwei\na) Buchstabe")
    ).toEqual([
      ["heading", "Titel"],
      ["heading", "Unter"],
      ["normal", "Text."],
      ["list", "Punkt"],
      ["list", "Stern"],
      ["list", "Plus"],
      ["list", "Eins"],
      ["list", "Zwei"],
      ["list", "Buchstabe"],
    ]);
  });

  it("erkennt Aufgaben und Zitate aus Obsidian", () => {
    expect(kinds("- [ ] offen\n- [x] erledigt\n> Zitat.\n> - Punkt im Zitat")).toEqual([
      ["list", "offen"],
      ["list", "erledigt"],
      ["normal", "Zitat."],
      ["list", "Punkt im Zitat"],
    ]);
  });

  it("erkennt Aufzählungszeichen aus Word als reinen Text (Probe)", () => {
    const plain = readFileSync(resolve(__dirname, "fixtures/paste/word-windows.txt"), "utf8");
    const lines = parseLines(plain).filter((line) => line.text !== "");
    expect(lines.map((line) => line.kind)).toEqual([
      "normal", // Titel: als reiner Text nicht erkennbar
      "normal",
      "list", // „1)“ vor der nummerierten Überschrift: als reiner Text nicht unterscheidbar
      "normal",
      "normal",
      "list",
      "list",
      "list",
      "list",
      "normal",
    ]);
    expect(lines[5].text).toBe("Erster Punkt der Aufzählung");
    expect(lines[7].text).toBe("Erster nummerierter Punkt");
  });

  it("Gedankenstriche, Wörter und Zahlen im Satz sind keine Listen", () => {
    expect(
      kinds("— Куда? — спросил он.\n– Hej, sa han.\no weh\n#hashtag\n2024 war ein Jahr.")
    ).toEqual([
      ["normal", "— Куда? — спросил он."],
      ["normal", "– Hej, sa han."],
      ["normal", "o weh"],
      ["normal", "#hashtag"],
      ["normal", "2024 war ein Jahr."],
    ]);
  });

  it("formatLines ist das Gegenstück zu parseLines", () => {
    const lines = [
      { kind: "heading" as const, text: "Titel" },
      { kind: "normal" as const, text: "Text." },
      { kind: "list" as const, text: "Punkt" },
    ];
    expect(formatLines(lines)).toBe("# Titel\nText.\n- Punkt");
    expect(parseLines(formatLines(lines))).toEqual(lines);
  });
});

describe("Webseite: Text für die Analyse vorbereiten", () => {
  const text =
    "# Titel\nErster Satz. Zweiter Satz.\n- Punkt eins\n- Punkt zwei\n\n## Leer\nSchluss.";

  it("entfernt ohne Option nur die Zeichen am Zeilenanfang", () => {
    expect(prepareText(text, false)).toEqual({
      text: "Titel\nErster Satz. Zweiter Satz.\nPunkt eins\nPunkt zwei\n\nLeer\nSchluss.",
      excluded: null,
    });
  });

  it("lässt mit Option Überschriften und Listenpunkte weg und zählt sie", () => {
    expect(prepareText(text, true)).toEqual({
      text: "Erster Satz. Zweiter Satz.\n\nSchluss.",
      excluded: { headings: 2, listItems: 2 },
    });
  });

  it("zählt leere Überschriften und Listenpunkte nicht", () => {
    expect(prepareText("# \n- \nText.", true).excluded).toEqual({ headings: 0, listItems: 0 });
  });
});
