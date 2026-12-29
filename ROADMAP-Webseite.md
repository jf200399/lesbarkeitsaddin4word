# ROADMAP-Webseite.md – Lesbarkeit direkt im Browser prüfen

Diese Datei beschreibt eine Seite auf GitHub Pages, auf der man Text einfügt und dieselbe Analyse wie im Word-Add-in bekommt. Sie ergänzt die CLAUDE.md.
**Arbeitsweise: Immer nur eine Phase umsetzen. Nach jeder Phase anhalten, Ergebnis zusammenfassen (was geändert, welche Tests, was offen) und auf Freigabe warten. Nicht pushen ohne ausdrückliche Anweisung (Push = Veröffentlichung).**

---

## Ziel

- Eigene Seite `pruefen.html` (de) und `en/check.html` (en) auf GitHub Pages: Text einfügen, Sprache des Textes wählen, „Analysieren“ – Anzeige wie im Aufgabenbereich (Karten mit Ampel, Rohwerte, Details mit Formeln, Ursachen, Stil-Hinweise, Export).
- **Alles läuft lokal im Browser.** Der Text verlässt das Gerät nicht, keine externen Ressourcen, kein Tracking.
- Startseite (de/en), README und CLAUDE.md verlinken die Seite („Im Browser ausprobieren“). Der Hinweis „Ein Experiment“ gilt auch hier.

## Was wiederverwendet wird

| Teil | Verwendung |
|---|---|
| `src/analysis/` (alle Sprachen, Formeln, Stil-Hinweise, Vergleich) | unverändert |
| `src/taskpane/render.ts` (Anzeige, Klick-Rückrufe) | unverändert oder mit kleinen Optionen (z. B. Bereichsanzeige ausblenden) |
| `src/taskpane/format.ts`, `export.ts`, `src/i18n/` | unverändert; neue UI-Texte unter eigenem Schlüssel (z. B. `web`) in `de.ts`/`en.ts` |
| `taskpane.css` | gemeinsam, ergänzt um Layout für die breitere Seite |
| `word.ts`, `search.ts`, `highlight.ts`, `paragraphs.ts` | nicht verwendet (Office.js bzw. Word-Suche) |

Neu: `src/web/web.ts` (Steuerung, Gegenstück zu `taskpane.ts`), `src/web/web.html`, reine, getestete Hilfsmodule (z. B. `src/web/selection.ts` für Textpositionen, später `src/web/paste.ts` für eingefügtes HTML).

## Technischer Rahmen

- Zusätzlicher Einstiegspunkt in `webpack.config.js` (wie `taskpane`, ohne Office.js und ohne Polyfill für Office). Zwei HTML-Seiten aus derselben Vorlage, die Oberflächensprache steht fest in der Seite (`setUiLanguage`), nicht aus `Office.context.displayLanguage`.
- **Content-Security-Policy** als `<meta http-equiv>` (GitHub Pages setzt keine eigenen Header): `default-src 'self'; connect-src 'none'; img-src 'self'; style-src 'self'; script-src 'self'; form-action 'none'; base-uri 'none'`. So verhindert der Browser selbst, dass die Seite Daten verschickt. Kurzer Hinweis auf der Seite, wie man das nachprüft.
- **Analysesprache:** Auswahlfeld wie im Add-in (`AVAILABLE_LANGUAGES`, `sortedLanguageCodes`), Vorbelegung: in `localStorage` gespeicherte Wahl, sonst Sprache der Seite. Gespeichert wird nur der Sprachcode, nie der Text.
- **Tests:** Die bestehende Regel „keine Skripte“ in `tests/site.test.ts` bleibt für alle erzeugten Seiten. Die Prüfseiten bekommen einen eigenen Test: Skripte nur von derselben Adresse, CSP vorhanden, keine externen Ressourcen, keine festen Texte außerhalb `data-i18n`, Rücklinks zur Startseite und Umschaltung de/en. DOM-Tests mit jsdom für die Steuerung.

---

## Phase 1 – Grundversion mit reinem Text (umgesetzt)

Umgesetzt wie unten beschrieben, mit zwei Abweichungen: Statt der stillen Regel „Markierung vorhanden → nur Markierung“ gibt es wie im Add-in die Wahl „Gesamter Text“ / „Nur Markierung im Textfeld“ (sonst würde nach einem Klick auf eine Ursache nur das markierte Wort analysiert). Das Seitengerüst erzeugt der Seitengenerator (`src/site/checker.ts`), webpack baut nur das Skript; Dateien und Tests siehe CLAUDE.md.

- Eingabe: `<textarea>`; Zeilenumbrüche (`\n`) sind Absatzgrenzen (der Tokenizer kennt `\n` schon).
- Ist im Textfeld etwas markiert, wird nur die Markierung analysiert (Anzeige wie „Markierung“ im Add-in), sonst der ganze Text.
- Anzeige über `renderResults`: Karten, Rohwerte, Details, Ursachen, Stil-Hinweise, Hinweis bei kurzen Texten.
- Klick auf eine Ursache (Satz, Wort, Fundstelle eines Stil-Hinweises) markiert die erste Stelle im Textfeld (`setSelectionRange`, Fokus, Scrollen). Positionssuche rein in `src/web/selection.ts`, getestet.
- Export als Markdown / Text (gleiche Funktionen wie im Add-in).
- Seiten de/en, Link von der Startseite, Abschnitt in README und `start.ts`, Eintrag in CLAUDE.md.

## Phase 2 – Text mit Formatierung übernehmen (umgesetzt)

Umgesetzt mit einer Vereinfachung: Statt einer bearbeitbaren Fläche mit eigenen Absatzarten bleibt das Textfeld; Überschriften und Listenpunkte stehen darin wie in Markdown („# “, „- “). Das bleibt bearbeitbar, sichtbar und passt zu Text aus Obsidian. Echte Proben: Word unter Windows, Webseite aus Edge. Google Docs: Aufbau einer echten Probe im Test (h1, ul/li > p), von Hand geprüft wie Word und Obsidian. Noch ohne echte Probe: Word im Web und auf dem Mac (Word im Web nachgebaut).


Nutzen für die Analyse: Absatzgrenzen sowie Überschriften und Listen erkennen, damit die Option „Überschriften und Listen ausschließen“ auch hier funktioniert. Fett, kursiv, Farben usw. sind für die Indizes ohne Bedeutung.

Vorgehen, wenn gewünscht:
1. **Proben sammeln:** Zwischenablage (`text/html` und `text/plain`) aus Word (Windows, Mac, Web), Google Docs, LibreOffice, einer Webseite und Obsidian (Bearbeiten- und Leseansicht) als Testdateien ablegen.
2. **Einfügen abfangen** (`paste`-Ereignis, `clipboardData.getData("text/html")`), mit `DOMParser` lesen (führt keine Skripte aus) und in ein eigenes, einfaches Modell übersetzen: Liste von Absätzen `{ text, kind: "heading" | "title" | "list" | "normal" }`. Fremdes HTML wird nie übernommen; angezeigt wird nur das eigene Modell (über `textContent`).
3. Erkennung je Quelle (an den Proben prüfen): `h1`–`h6`, `li`, Word-Klassen wie `MsoTitle`, `MsoListParagraph…` bzw. `mso-list` im Stil, Google-Docs-Absätze. Fehlt `text/html`, reiner Text; optional Markdown-Regeln (`#`, `-`, `1.`) für Text aus Obsidian.
4. Eingabe dann als bearbeitbare Fläche, die nur die eigenen Absatzarten enthält; Option „Überschriften und Listen ausschließen“ mit Zählung wie im Add-in.

## Phase 3 – Lange Sätze hervorheben und Vorher-Nachher-Vergleich (umgesetzt)

- Leseansicht des Textes mit gelb markierten langen Sätzen (`<mark>`, Grenze einstellbar 5–100, Voreinstellung 25), umschaltbar zurück zum Textfeld.
- „Als Ausgangswert merken“: Ausgangswert nur im Speicher der Seite (kein `sessionStorage`, weil er den Textanfang enthält); Anzeige über `renderComparison`, Export mit Vergleich.

## Nachtrag – formatierte Leseansicht (umgesetzt)

- Die Leseansicht zeigt Überschriften (fett, nach Ebene größer) und Listen (`ul`/`ol`), lange Sätze weiter gelb. Nur anzeigen, nicht bearbeiten; bearbeitet wird im Textfeld.
- Nach dem Einfügen mit Überschriften oder Listen erscheint sie automatisch.
- Das Einfügen behält Überschriftenebenen (`#`, `##`) und Nummerierung (`1.`, `2.`).
- Bewusst nicht: Fett und Kursiv übernehmen (für die Indizes ohne Bedeutung) und formatiert bearbeiten (`contenteditable`, aufwendig und fehleranfällig).

## Entscheidungen

- Adresse: `pruefen.html` und `en/check.html`.
- Der Text bleibt beim Neuladen nicht erhalten; gespeichert wird nur die Sprache des Textes.
- Formatierung aus der Zwischenablage: `text/html` auswerten, sonst reiner Text. Von Hand geprüft mit Word, Google Docs und Obsidian; echte Proben in `tests/fixtures/paste/`, weitere mit `tools/zwischenablage-probe.html`.
