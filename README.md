# Lesbarkeit – Add-in für Microsoft Word

Ein Add-in für Microsoft Word, das die Lesbarkeit eines Textes berechnet, für das ganze Dokument oder nur für die Markierung. Es zeigt, wo Sätze oder Wörter auffällig lang sind. Jede Kennzahl ist mit Formel und Rohwerten nachvollziehbar.

**Alles läuft lokal.** Der Text verlässt den Rechner nicht: kein Server, keine KI-Dienste, kein Tracking. Von GitHub Pages werden nur die Programmdateien des Add-ins geladen.

> Die Indizes messen nur Satz- und Wortlänge. Ein besserer Wert bedeutet nicht automatisch einen besseren Text.

## Funktionen

- **Lesbarkeitsindizes** mit Ampel (leicht / mittel / schwer) und Einordnung, je nach Sprache des Textes:

  | Sprache | Indizes |
  |---|---|
  | Deutsch | Flesch nach Amstad, Wiener Sachtextformel (WSTF1, in den Details auch WSTF2–4), LIX |
  | Englisch | Flesch Reading Ease, Flesch-Kincaid Grade, LIX; in den Details Coleman-Liau und ARI |
  | Französisch | Flesch nach Kandel & Moles (vorläufig), LIX |
  | Italienisch | Flesch-Vacca, Gulpease, LIX |
  | Niederländisch | Flesch-Douma, LIX; in den Details Leesindex Brouwer |
  | Polnisch | FOG-PL, LIX |
  | Portugiesisch | Flesch nach Martins, LIX |
  | Russisch | Flesch nach Oborneva, LIX |
  | Schwedisch | LIX (mit schwedischer Einordnung); in den Details OVIX (Wortvielfalt, vorläufig) |
  | Spanisch | Flesch-Szigriszt (Skala INFLESZ), Crawford, LIX |
  | Tschechisch | Flesch nach Bendová, LIX |
  | Ukrainisch | LIX (keine etablierte eigene Formel) |

- **Rohwerte**: Sätze, Wörter, Silben, Zeichen, Ø Wörter pro Satz, Ø Silben pro Wort, Anteil langer Wörter, längster Satz.
- **Details**: alle Formeln mit eingesetzten Werten.
- **Ursachen**: die längsten Sätze und die häufigsten langen Wörter. Ein Klick markiert die Stelle im Dokument.
- **Stil-Hinweise**: Nominalstil, Füllwörter, Passiv-Verdacht, je nach Sprache mit eigenen Wortlisten; im Portugiesischen, Polnischen, Russischen und Ukrainischen zusätzlich eine Zeile für dort typische unpersönliche Formen. Das sind einfache Heuristiken, keine Fehler.
- **Lange Sätze hervorheben**: alle Sätze ab einer einstellbaren Wortzahl im Dokument gelb markieren und die Markierungen wieder entfernen.
- **Vorher-Nachher-Vergleich**: ein Ergebnis als Ausgangswert merken und nach dem Überarbeiten vergleichen. Der Ausgangswert wird im Dokument gespeichert.
- **Export** des Ergebnisses als Markdown oder Text in die Zwischenablage.
- Option **„Überschriften und Listen ausschließen“**.

Die Oberfläche erscheint auf Deutsch, wenn Office auf Deutsch eingestellt ist, sonst auf Englisch. Die Sprache des Textes wählt man im Aufgabenbereich; sie wird im Dokument gespeichert. Eine automatische Spracherkennung gibt es nicht.

## Voraussetzungen

Word für Microsoft 365 (Windows oder Mac) oder Word im Web. Ältere Word-Versionen wie Word 2016 ohne Abonnement werden nicht unterstützt.

## Installation

Eine Anleitung zum Weitergeben, ohne die Entwicklungsdateien, steht auf der Startseite: **<https://jf200399.github.io/lesbarkeitsaddin4word/>** (englisch: <https://jf200399.github.io/lesbarkeitsaddin4word/en/>). Dort gibt es auch je Sprache eine Seite mit allen Regeln und Testtexten.

Das Add-in wird über eine **Manifest-Datei** eingebunden. Sie sagt Word, wo das Add-in liegt:

**[manifest.xml herunterladen](https://jf200399.github.io/lesbarkeitsaddin4word/manifest.xml)** (Rechtsklick → „Link speichern unter …“)

> **Achtung:** Nur diese Datei verwenden. Die `manifest.xml` im Quellcode dieses Repos ist die Entwicklerversion: Sie verweist auf `localhost` und funktioniert auf anderen Rechnern nicht.

Nach der Installation steht auf der Registerkarte **Start** die Schaltfläche **„Lesbarkeit prüfen“**.

### Word im Web

1. Ein Dokument öffnen.
2. **Start → Add-Ins → Weitere Add-Ins** (je nach Version auch **Einfügen → Add-Ins**).
3. **Meine Add-Ins → Mein Add-In hochladen** und die `manifest.xml` auswählen.

### Word unter Windows (über einen freigegebenen Ordner)

Word unter Windows lädt Add-ins aus einem freigegebenen Netzwerkordner. Ein solcher Ordner kann auch für ein ganzes Team dienen.

1. Einen Ordner anlegen, `manifest.xml` hineinlegen und den Ordner freigeben (Eigenschaften → Freigabe). Den Netzwerkpfad notieren, z. B. `\\MEIN-PC\Addins`.
2. In Word: **Datei → Optionen → Trust Center → Einstellungen für das Trust Center → Kataloge vertrauenswürdiger Add-Ins**.
3. Den Netzwerkpfad als **Katalog-URL** eintragen, **Katalog hinzufügen**, Haken bei **Im Menü anzeigen**, mit OK bestätigen.
4. Word neu starten.
5. **Start → Add-Ins → Weitere Add-Ins → Freigegebener Ordner** (bzw. **Einfügen → Meine Add-Ins → Freigegebener Ordner**) → **Lesbarkeit** → **Hinzufügen**.

### Word auf dem Mac

1. Den Ordner `~/Library/Containers/com.microsoft.Word/Data/Documents/wef` öffnen (im Finder: **Gehe zu → Gehe zum Ordner …**). Existiert `wef` nicht, ihn anlegen.
2. `manifest.xml` hineinkopieren.
3. Word neu starten. Das Add-in steht dann unter **Start → Add-Ins** (bzw. **Einfügen → Meine Add-Ins**).

### Für eine ganze Organisation

Wer Administrator in Microsoft 365 ist, kann das Add-in zentral bereitstellen: Microsoft 365 Admin Center → **Einstellungen → Integrierte Apps → Benutzerdefinierte Apps hochladen** und dort die `manifest.xml` angeben.

## Updates

Neue Versionen werden automatisch auf GitHub Pages veröffentlicht. Word lädt sie beim nächsten Öffnen des Add-ins, ohne dass man etwas tun muss. Nur wenn sich die Manifest-Datei selbst ändert, muss man sie neu herunterladen und einbinden.

Zeigt Word eine alte Version, hilft es, den Office-Cache zu leeren:

- **Windows:** Word schließen und den Inhalt von `%LOCALAPPDATA%\Microsoft\Office\16.0\Wef\` löschen.
- **Mac:** Word schließen und den Inhalt von `~/Library/Containers/com.microsoft.Word/Data/Library/Caches/` löschen.

## Wie gerechnet wird

- **Wörter** sind Buchstabenfolgen. Bindestrich-Wörter („E-Mail-Adresse“) zählen als ein Wort, Zahlen, URLs und E-Mail-Adressen zählen nicht.
- **Sätze** enden an `.`, `!`, `?`, `…` vor einem Großbuchstaben und an Absatzumbrüchen. Abkürzungen („z. B.“, „Dr.“) und Initialen („J. K. Rowling“) beenden keinen Satz; Abkürzungen am Ende einer Aufzählung („usw.“, „etc.“) schon, wenn ein Großbuchstabe folgt. Im Deutschen beenden auch Ordnungszahlen („3. Oktober“) keinen Satz.
- **Silben** werden je Sprache eigens gezählt. Im Deutschen geschieht das mit Silbentrennmustern und Vokalgruppen, in den anderen Sprachen nach den Regeln der jeweiligen Sprache.
- Unter 100 Wörtern weist das Add-in darauf hin, dass die Indizes wenig aussagekräftig sind.

Alle Formeln stehen mit Quelle im Add-in selbst (Bereich „Details“) und im Quellcode unter [`src/analysis/`](src/analysis/). Formeln oder Grenzwerte, die noch nicht gegen die Originalquelle geprüft sind, kennzeichnet das Add-in als „vorläufig“.

## Entwicklung

Voraussetzung: [Node.js](https://nodejs.org/) (aktuelle LTS-Version).

```bash
npm install      # Abhängigkeiten
npm start        # Dev-Server (https://localhost:3000) und Word mit dem Add-in starten
npm stop         # beenden
npm test         # Tests
npm run lint     # Linting
npm run build    # Produktionsbuild nach dist/
```

Die Berechnung (`src/analysis/`) ist reines TypeScript ohne Office.js und lässt sich ohne Word testen. Jede Analysesprache ist ein Sprachprofil in `src/analysis/languages/`, geprüft gegen Beispieltexte mit Referenzwerten in `tests/fixtures/`. Die Anbindung an Word steckt in `src/taskpane/word.ts`, die Oberflächentexte stehen in `src/i18n/`. Projektregeln und Details zu allen Formeln: [CLAUDE.md](CLAUDE.md); Ausbau der Sprachen: [ROADMAP-Sprachen.md](ROADMAP-Sprachen.md).

**Veröffentlichung:** Jeder Push auf `main` startet den Workflow [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml). Er führt Tests, Linting und Typprüfung aus, baut das Add-in und veröffentlicht `dist/` auf GitHub Pages. Die Seiten dort erzeugt `npm run build` aus dem Code (`src/site/`): eine Startseite auf Deutsch und Englisch, die den Nutzerteil dieser README wiederholt (Text in `src/site/start.ts`, bei Änderungen mitpflegen), und je Analysesprache eine Seite mit Formeln, Zählregeln, Abkürzungen, allen Wortlisten der Stil-Hinweise und den Testtexten samt Referenzwerten. Schlägt ein Schritt fehl, bleibt die bisherige Version online. Die Adresse für den Produktionsbuild steht in `webpack.config.js` (`urlProd`).
