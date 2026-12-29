# Lesbarkeit – Add-in für Microsoft Word

Ein Add-in für Microsoft Word, das die Lesbarkeit eines Textes berechnet, für das ganze Dokument oder nur für die Markierung. Es zeigt, wo Sätze oder Wörter auffällig lang sind. Jede Kennzahl ist mit Formel und Rohwerten nachvollziehbar.

**Alles läuft lokal.** Der Text verlässt den Rechner nicht: kein Server, keine KI-Dienste, kein Tracking. Von GitHub Pages werden nur die Programmdateien des Add-ins geladen.

> Die Indizes messen nur Satz- und Wortlänge. Ein besserer Wert bedeutet nicht automatisch einen besseren Text.

> **Ein Experiment:** Dieses Add-in ist ein Test, der zeigen soll, was mit KI geht. Die Software wurde nicht von Menschen geprüft. Einsatz auf eigene Gefahr.
>
> Das Add-in liest den Text und ändert ihn nicht. Nur auf ausdrücklichen Klick markiert es lange Sätze gelb (lässt sich mit „Hervorhebungen entfernen“ wieder aufheben) und wählt Fundstellen im Dokument aus. Die gewählte Sprache und ein gemerkter Ausgangswert werden in den Dokumenteinstellungen gespeichert.

## Ohne Installation: im Browser prüfen

Wer nur schnell einen Text prüfen will, braucht Word nicht: Auf **<https://jf200399.github.io/lesbarkeitsaddin4word/pruefen.html>** (englisch: <https://jf200399.github.io/lesbarkeitsaddin4word/en/check.html>) fügen Sie den Text ein und bekommen dieselbe Analyse wie im Add-in. Auch dort läuft alles im Browser: Der Text wird nicht gesendet und nicht gespeichert, und eine Content-Security-Policy im Quelltext der Seite verbietet jede Verbindung nach außen. Gespeichert wird nur die gewählte Sprache des Textes (im Browser). Überschriften und Listen aus Word, Google Docs, Obsidian und Webseiten übernimmt die Seite beim Einfügen (als „# “ und „- “ am Zeilenanfang, wie in Markdown); auf Wunsch bleiben sie bei der Analyse außen vor. Eine Leseansicht zeigt den Text formatiert (Überschriften, Listen) und markiert lange Sätze gelb, und ein Vorher-Nachher-Vergleich zeigt, was eine Überarbeitung an den Werten ändert (der Ausgangswert gilt bis zum Schließen der Seite).

## So sieht es aus

![Word unter Windows mit dem Aufgabenbereich Lesbarkeit: ein markierter Märchentext, Flesch 71,9 (leicht)](docs/screenshots/windows-einfacher-text.png)

*Word unter Windows: ein markierter einfacher Text (Märchen). Flesch 71,9, Ampel leicht.*

![Word unter Windows mit dem Aufgabenbereich Lesbarkeit: markierte Artikel des Grundgesetzes, Flesch 47,0 (schwer)](docs/screenshots/windows-schwieriger-text.png)

*Word unter Windows: ein markierter schwieriger Text (Grundgesetz, Art. 1–3). Flesch 47,0, Ampel schwer.*

![Word im Web mit dem Aufgabenbereich Lesbarkeit: gesamtes Dokument ohne Überschriften und Listen](docs/screenshots/web-ganzes-dokument.png)

*Word im Web: das gesamte Dokument, Überschriften und Listen ausgeschlossen.*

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

## Was ist ein Word-Add-in?

Ein Office-Add-in ist eine kleine Webanwendung aus HTML, CSS und JavaScript, die Word neben dem Dokument in einem Aufgabenbereich anzeigt – im Grunde eine Webseite in einer Seitenleiste, die über eine Programmierschnittstelle mit dem Dokument sprechen darf.

**So funktioniert es**

- **Die Manifest-Datei ist nur eine Beschreibung:** Name, Symbol, Schaltfläche im Menüband, benötigte Rechte und vor allem die Internetadresse des Programms. Das Programm selbst steckt nicht darin.
- **Das Programm liegt auf einem Webserver,** hier auf GitHub Pages. Word lädt es bei jedem Öffnen des Aufgabenbereichs von dort. Deshalb kommen Updates von selbst, und das Öffnen braucht eine Internetverbindung.
- **Word zeigt es in einem eingebetteten Browser an** (Windows: Microsoft Edge, Mac: Safari/WebKit, Word im Web: abgeschotteter Rahmen im eigenen Browser). Es läuft dort in einer Sandbox, getrennt von Word und vom übrigen Rechner.
- **Auf das Dokument greift es nur über Office.js zu,** mit den Rechten aus dem Manifest. Dieses Add-in fordert `ReadWriteDocument`: Es darf das geöffnete Dokument lesen und ändern, aber auf keine anderen Dateien oder Programme zugreifen. Office.js selbst lädt jedes Add-in von Microsoft.

**Potenzial:** Add-ins erweitern Word mit gewöhnlicher Webtechnik, ohne Installation und ohne Administratorrechte, unter Windows, auf dem Mac und im Web, und lassen sich im Team oder in der ganzen Organisation verteilen.

**Mögliche Gefahren**

- **Das Add-in sieht den Text.** Wie jede Webseite kann es grundsätzlich Daten ins Internet schicken; ob es das tut, entscheidet allein sein Programmcode.
- **Der Code kann sich ändern.** Weil Word das Programm bei jedem Öffnen vom Server lädt, kann der Betreiber es jederzeit unbemerkt austauschen. Man vertraut dem Betreiber, nicht einer einmal geprüften Version.
- **Niemand hat es geprüft.** Microsoft prüft Add-ins aus seinem offiziellen Store; ein selbst über eine Manifest-Datei eingebundenes Add-in wie dieses prüft niemand.
- **Schreibrecht.** Ein Add-in mit Schreibrecht kann das Dokument verändern, auch durch einen Fehler. Rückgängig machen und Sicherungskopien helfen.

**Was dieses Add-in tut:** Es rechnet nur im Aufgabenbereich auf dem eigenen Rechner und verschickt den Text nicht (nachprüfbar im Quellcode unter [`src/`](src/)). Beim Laden sehen GitHub und Microsoft die Internetadresse des Rechners, nicht den Text. Das Schreibrecht braucht es nur für die Hervorhebung langer Sätze, das Auswählen von Fundstellen und die Dokumenteinstellungen (Sprache, Ausgangswert).

**Weiterlesen:** [Übersicht über Office-Add-Ins](https://learn.microsoft.com/de-de/office/dev/add-ins/overview/office-add-ins) · [Datenschutz und Sicherheit](https://learn.microsoft.com/de-de/office/dev/add-ins/concepts/privacy-and-security) · [Laufzeiten](https://learn.microsoft.com/de-de/office/dev/add-ins/testing/runtimes) · [Berechtigungen](https://learn.microsoft.com/de-de/office/dev/add-ins/develop/requesting-permissions-for-api-use-in-content-and-task-pane-add-ins) · selbst bauen: [Schnellstart](https://learn.microsoft.com/de-de/office/dev/add-ins/quickstarts/word-quickstart-yo) und [Tutorial: Word-Add-in erstellen](https://learn.microsoft.com/de-de/office/dev/add-ins/tutorials/word-tutorial) (Microsoft Learn).

## Auch für Obsidian

Dieselbe Analyse gibt es als Plugin für **Obsidian** (Windows und macOS, ab Obsidian 1.8.7): Lesbarkeitsindizes, Rohwerte, Ursachen und Stil-Hinweise für eine Notiz oder einen markierten Abschnitt, in einer Seitenleiste. Download (ZIP mit dem Ordner `lesbarkeit`) und Installationsanleitung: **<https://jf200399.github.io/lesbarkeitsaddin4word/obsidian.html>**. Die Plugin-Dateien und die Anleitung liegen auch im Ordner [`obsidian/`](obsidian/).

**Anders als ein Word-Add-in** liegt ein Obsidian-Plugin ganz auf dem eigenen Rechner (`main.js` im Ordner `.obsidian/plugins` des Tresors) und läuft ohne Sandbox mit allen Rechten von Obsidian: Es könnte alle Notizen lesen und ändern, auf Dateien zugreifen und ins Internet verbinden. Deshalb startet Obsidian im eingeschränkten Modus. Plugins aus dem offiziellen Community-Verzeichnis prüft Obsidian automatisch; dieses Plugin steht nicht darin und wird nicht geprüft. Es rechnet nur lokal, `main.js` enthält keine Internetzugriffe, und es ändert keine Notizen. Weiterlesen: [Plugin-Sicherheit](https://obsidian.md/de/help/plugin-security) (Obsidian-Hilfe) · [Developer Documentation](https://docs.obsidian.md/Home) · Tutorial [Build a plugin](https://docs.obsidian.md/Plugins/Getting+started/Build+a+plugin).

![Obsidian mit der Seitenleiste Lesbarkeit: eine englische Notiz, Flesch Reading Ease 30,8 (schwer)](docs/screenshots/obsidian-ganze-notiz.png)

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

Word auf dem Mac lädt eigene Add-ins aus einem Ordner namens `wef` in seinem Programmordner:

`~/Library/Containers/com.microsoft.Word/Data/Documents/wef`

> Den Ordner `wef` gibt es meist noch nicht. Wer gleich den ganzen Pfad mit `wef` eingibt, bekommt deshalb eine Fehlermeldung. Also erst den Ordner darüber öffnen (Pfad ohne `/wef`) und `wef` dort anlegen. Word muss vorher mindestens einmal gestartet worden sein, sonst fehlt auch dieser Ordner.

Die heruntergeladene `manifest.xml` liegt meist im Ordner **Downloads**. Zwei Wege führen ans Ziel:

**Mit dem Finder**

1. Im Finder **Gehe zu → Gehe zum Ordner …** wählen (oder ⇧⌘G), diesen Pfad *ohne* `wef` eingeben und mit Return bestätigen: `~/Library/Containers/com.microsoft.Word/Data/Documents`
2. Gibt es darin keinen Ordner `wef`: **Ablage → Neuer Ordner** (⇧⌘N) und ihn `wef` nennen (klein geschrieben).
3. Den Ordner `wef` öffnen und `manifest.xml` hineinkopieren: in einem zweiten Finder-Fenster unter **Downloads** die Datei auswählen, ⌘C drücken, im Ordner `wef` ⌘V.
4. Word ganz beenden (⌘Q) und neu starten. Das Add-in steht dann unter **Start → Add-Ins** (bzw. **Einfügen → Meine Add-Ins**).

**Mit dem Terminal**

Das Terminal öffnen: ⌘ + Leertaste drücken, „Terminal“ eingeben, Return. Dann die Befehle einzeln einfügen und jeweils mit Return bestätigen:

```bash
cd ~/Downloads
pwd
ls manifest.xml
mkdir -p ~/Library/Containers/com.microsoft.Word/Data/Documents/wef
cp manifest.xml ~/Library/Containers/com.microsoft.Word/Data/Documents/wef/
open ~/Library/Containers/com.microsoft.Word/Data/Documents/wef
```

- `cd ~/Downloads` wechselt in den Ordner Downloads, in dem der Browser Dateien meist ablegt.
- `pwd` zeigt, in welchem Ordner man gerade ist (z. B. `/Users/name/Downloads`).
- `ls manifest.xml` prüft, ob die Datei dort liegt. Meldet es „No such file or directory“, liegt sie woanders oder heißt anders. `open .` öffnet den aktuellen Ordner im Finder, dort sieht man den Namen. Heißt die Datei z. B. `manifest (1).xml`, im nächsten Schritt `cp "manifest (1).xml" ~/Library/Containers/com.microsoft.Word/Data/Documents/wef/manifest.xml` verwenden.
- `mkdir -p …` legt den Ordner `wef` an; gibt es ihn schon, passiert nichts.
- `cp …` kopiert die Datei hinein.
- `open …` zeigt den Ordner `wef` im Finder; dort sollte jetzt `manifest.xml` liegen.

Fragt macOS, ob das Terminal auf den Ordner Downloads oder auf Daten anderer Apps zugreifen darf, mit **Erlauben** bestätigen. Danach Word ganz beenden (⌘Q) und neu starten.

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

Die Berechnung (`src/analysis/`) ist reines TypeScript ohne Office.js und lässt sich ohne Word testen. Jede Analysesprache ist ein Sprachprofil in `src/analysis/languages/`, geprüft gegen Beispieltexte mit Referenzwerten in `tests/fixtures/`. Die Anbindung an Word steckt in `src/taskpane/word.ts`, die Oberflächentexte stehen in `src/i18n/`. Die Seite zum Prüfen im Browser nutzt dieselbe Analyse und Anzeige; ihre Steuerung liegt in `src/web/` (Einfügen aus der Zwischenablage, Leseansicht), das Seitengerüst in `src/site/checker.ts`. Projektregeln und Details zu allen Formeln: [CLAUDE.md](CLAUDE.md); Ausbau der Sprachen: [ROADMAP-Sprachen.md](ROADMAP-Sprachen.md); Seite zum Prüfen im Browser: [ROADMAP-Webseite.md](ROADMAP-Webseite.md).

**Veröffentlichung:** Jeder Push auf `main` startet den Workflow [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml). Er führt Tests, Linting und Typprüfung aus, baut das Add-in und veröffentlicht `dist/` auf GitHub Pages. Die Seiten dort erzeugt `npm run build` aus dem Code (`src/site/`): eine Startseite auf Deutsch und Englisch, die den Nutzerteil dieser README wiederholt (Text in `src/site/start.ts`, bei Änderungen mitpflegen), je Analysesprache eine Seite mit Formeln, Zählregeln, Abkürzungen, allen Wortlisten der Stil-Hinweise und den Testtexten samt Referenzwerten, die Seite zum Obsidian-Plugin und die Seite zum Prüfen im Browser (die einzige mit Skript, mit einer Content-Security-Policy ohne Verbindungen nach außen). Schlägt ein Schritt fehl, bleibt die bisherige Version online. Die Adresse für den Produktionsbuild steht in `webpack.config.js` (`urlProd`).

---

Ein Test, der zeigen soll, was mit KI geht. Die Software wurde nicht von Menschen geprüft; Einsatz auf eigene Gefahr. Das Add-in ändert keine Texte.

[Impressum](https://www.teamworkblog.de/p/impressum.html) (Teamworkblog)
