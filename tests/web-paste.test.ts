// @vitest-environment jsdom
/*
 * Einfügen aus der Zwischenablage. Die Proben in tests/fixtures/paste/ sind echt:
 * word-windows.html aus Word für Microsoft 365 unter Windows (Titel, Untertitel, nummerierte
 * Überschrift 1, Überschrift 2, Aufzählung, nummerierte Liste, Fett, Kursiv), webseite-edge.html
 * aus Microsoft Edge (Webseite markiert und kopiert; so kopiert auch Obsidian in der Leseansicht).
 * Google Docs und Word im Web sind nachgebaut, bis echte Proben vorliegen.
 */

import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { htmlToLines, pastedText } from "../src/web/paste";

const sample = (name: string) => readFileSync(resolve(__dirname, "fixtures/paste", name), "utf8");
const lines = (html: string) => htmlToLines(html, new DOMParser()).map((l) => [l.kind, l.text]);

describe("Einfügen: Word (Windows, echte Probe)", () => {
  it("erkennt Titel, Überschriften und Listen, ohne Aufzählungszeichen", () => {
    expect(lines(sample("word-windows.html"))).toEqual([
      ["heading", "Ein Titel für den Test"],
      ["heading", "Ein Untertitel"],
      ["heading", "Erste Überschrift"],
      ["normal", "Das ist ein normaler Absatz mit fettem und kursivem Text. Er hat zwei Sätze."],
      ["heading", "Zweite Überschrift"],
      ["list", "Erster Punkt der Aufzählung"],
      ["list", "Zweiter Punkt der Aufzählung"],
      ["list", "Erster nummerierter Punkt"],
      ["list", "Zweiter nummerierter Punkt"],
      ["normal", "Noch ein normaler Absatz am Ende."],
    ]);
  });

  it("liefert Text mit # und - für das Textfeld", () => {
    expect(pastedText(sample("word-windows.html"), new DOMParser())).toBe(
      [
        "# Ein Titel für den Test",
        "# Ein Untertitel",
        "# Erste Überschrift",
        "Das ist ein normaler Absatz mit fettem und kursivem Text. Er hat zwei Sätze.",
        "# Zweite Überschrift",
        "- Erster Punkt der Aufzählung",
        "- Zweiter Punkt der Aufzählung",
        "- Erster nummerierter Punkt",
        "- Zweiter nummerierter Punkt",
        "Noch ein normaler Absatz am Ende.",
      ].join("\n")
    );
  });
});

describe("Einfügen: Webseite (Edge, echte Probe)", () => {
  it("erkennt h1/h2, ul/ol/li, Zitat, div und Zeilenumbruch", () => {
    expect(lines(sample("webseite-edge.html"))).toEqual([
      ["heading", "Überschrift der Seite"],
      ["normal", "Ein Absatz mit fettem und kursivem Text und einem Link. Zweiter Satz."],
      ["heading", "Unterüberschrift"],
      ["list", "Erster Punkt"],
      ["list", "Zweiter Punkt mit fett"],
      ["list", "Nummer eins"],
      ["list", "Nummer zwei"],
      ["normal", "Ein Zitat als Absatz."],
      ["normal", "Ein Div ohne p."],
      ["normal", "Zeile nach br."],
      ["normal", "Letzter Absatz."],
    ]);
  });

  it("so wie der Browser beim Einfügen liefert: mit meta und StartFragment", () => {
    const html = `<html><body><!--StartFragment--><meta charset="utf-8"><h2>Kopf</h2><p>Text.</p><!--EndFragment--></body></html>`;
    expect(lines(html)).toEqual([
      ["heading", "Kopf"],
      ["normal", "Text."],
    ]);
  });
});

describe("Einfügen: nachgebaute Proben", () => {
  it("Google Docs: Hülle <b id=docs-internal-guid>, li > p, Titel-Klasse", () => {
    const html =
      `<meta charset="utf-8"><b style="font-weight:normal;" id="docs-internal-guid-1234">` +
      `<p dir="ltr" class="title" style="line-height:1.38"><span style="font-size:26pt">Dokumenttitel</span></p>` +
      `<h1 dir="ltr"><span>Kapitel</span></h1>` +
      `<p dir="ltr"><span>Ein Satz im </span><span style="font-weight:700">Absatz</span><span>.</span></p>` +
      `<ul><li dir="ltr" aria-level="1"><p dir="ltr" role="presentation"><span>Punkt A</span></p></li>` +
      `<li dir="ltr" aria-level="1"><p dir="ltr" role="presentation"><span>Punkt B</span></p></li></ul>` +
      `<br /><p dir="ltr"><span>Ende.</span></p></b>`;
    expect(lines(html)).toEqual([
      ["heading", "Dokumenttitel"],
      ["heading", "Kapitel"],
      ["normal", "Ein Satz im Absatz."],
      ["list", "Punkt A"],
      ["list", "Punkt B"],
      ["normal", "Ende."],
    ]);
  });

  it("Word im Web: Überschrift als role=heading, Listen als ul/li", () => {
    const html =
      `<div class="OutlineElement"><p role="heading" aria-level="2" class="Paragraph"><span class="TextRun">Abschnitt</span></p></div>` +
      `<div class="ListContainerWrapper"><ul><li role="listitem"><p class="Paragraph"><span>Punkt</span></p></li></ul></div>` +
      `<div class="OutlineElement"><p class="Paragraph"><span>Normaler Text.</span></p></div>`;
    expect(lines(html)).toEqual([
      ["heading", "Abschnitt"],
      ["list", "Punkt"],
      ["normal", "Normaler Text."],
    ]);
  });

  it("Tabellenzellen werden eigene Absätze", () => {
    expect(lines("<table><tr><td>Eins.</td><td>Zwei.</td></tr></table>")).toEqual([
      ["normal", "Eins."],
      ["normal", "Zwei."],
    ]);
  });
});

describe("Einfügen: Sicherheit und Rückfall", () => {
  it("übernimmt keinen Text aus Skripten und Stilen und führt nichts aus", () => {
    (globalThis as { pwned?: boolean }).pwned = false;
    const html =
      `<h1>Kopf</h1><script>globalThis.pwned = true; geheim</script><style>p{color:red}</style>` +
      `<img src="x" onerror="globalThis.pwned = true"><p>Text.</p>`;
    expect(lines(html)).toEqual([
      ["heading", "Kopf"],
      ["normal", "Text."],
    ]);
    expect((globalThis as { pwned?: boolean }).pwned).toBe(false);
  });

  it("ohne Überschriften und Listen bleibt es beim normalen Einfügen", () => {
    expect(pastedText("<p>Nur ein Absatz.</p><p>Noch einer.</p>", new DOMParser())).toBeNull();
    expect(pastedText("", new DOMParser())).toBeNull();
  });
});
