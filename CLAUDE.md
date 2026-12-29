# CLAUDE.md – Lesbarkeits-Add-in für Microsoft Word

## Ziel des Projekts

Ein modernes Office Add-in (Office.js, Aufgabenbereich/Task Pane) für Microsoft Word, das die **Lesbarkeit von Texten** berechnet und anzeigt – in zwölf Analysesprachen (Deutsch, Englisch, Französisch, Italienisch, Niederländisch, Polnisch, Portugiesisch, Russisch, Schwedisch, Spanisch, Tschechisch, Ukrainisch), wahlweise für das **gesamte Dokument** oder für den **markierten Text**.

Vorbild ist das Blablameter, aber mit **offengelegten, nachvollziehbaren Formeln**. Jede angezeigte Kennzahl muss im Add-in erklärt werden können (Formel + Rohwerte).

Zielgruppe: der Entwickler selbst und ggf. Kolleg:innen. Kein Store-Release; das Add-in liegt auf GitHub Pages und wird über eine Manifest-Datei eingebunden (Sideloading, siehe README).

**Mehrsprachigkeit:** Der Ausbau ist in [ROADMAP-Sprachen.md](ROADMAP-Sprachen.md) beschrieben; alle Phasen (0–9) sind umgesetzt. Eine weitere Sprache folgt demselben Ablauf: Fixtures mit Referenzwerten, Profil mit Formeln, Silbenzählung und Textregeln, Stil-Listen als Entwurf (im Bericht vollständig zeigen), zusätzliche Abkürzungen als „Vorschlag“ markieren. Danach anhalten und auf Freigabe warten.

**Prüfen im Browser:** Eine Seite auf GitHub Pages, auf der man Text einfügt und dieselbe Analyse bekommt (siehe „Seite zum Prüfen im Browser“ unter „Technischer Rahmen“). Ausbau in [ROADMAP-Webseite.md](ROADMAP-Webseite.md): alle drei Phasen umgesetzt (reiner Text; Überschriften und Listen beim Einfügen; Leseansicht und Vorher-Nachher). Je Phase anhalten und auf Freigabe warten.

## Grundsätze

- **Alles läuft lokal.** Kein Text verlässt das Gerät, keine externen APIs, kein Tracking, keine KI-Dienste.
- **Regeln je Sprache, Kern sprachneutral.** Formeln, Silbenzählung, Abkürzungen und Stil-Hinweise stehen im Sprachprofil; Satz- und Worterkennung sind sprachneutral. Deutsch ist Standard und Rückfall.
- **Transparenz.** Neben jedem Index werden die Rohwerte angezeigt (Sätze, Wörter, Silben, Ø Satzlänge usw.).
- **Ehrliche Einordnung.** Die Indizes messen nur Satz- und Wortlänge. Das Add-in soll zeigen, wo diese auffällig sind, aber nicht suggerieren, dass ein besserer Wert automatisch einen besseren Text bedeutet. Formulierungen im UI entsprechend vorsichtig wählen (z. B. „längere Sätze als …“ statt „schlechter Text“).
- **Berechnungslogik ist von Office.js getrennt** und als reines TypeScript-Modul testbar (läuft auch in Node ohne Word).
- Code-Kommentare auf Deutsch, Bezeichner (Variablen, Funktionen) auf Englisch. UI-Texte stehen in `src/i18n/` (Deutsch und Englisch, siehe „Oberflächensprache“).

## Technischer Rahmen

- Projekt erzeugt mit dem Yeoman-Generator: `yo office` → „Office Add-in Task Pane project“, **TypeScript**, Anwendung **Word**.
- **Manifest: XML (add-in only manifest)**, nicht das Unified Manifest (für Word noch Preview).
- Build: webpack (wie vom Generator vorgegeben), Dev-Server über HTTPS (`npm start`).
- Tests: **Vitest** (`npm test`), DOM-Tests mit jsdom. Unter Windows Vitest in PowerShell starten, nicht in Git Bash.
- UI: schlichtes HTML/CSS ohne Framework.
- Mindestanforderung: Word für Microsoft 365 (Windows, Mac) und Word im Web, `WordApi 1.3` oder höher.
- **Veröffentlichung:** Jeder Push auf `main` startet `.github/workflows/deploy.yml` (Tests, Linting, Typprüfung, Build) und veröffentlicht `dist/` auf GitHub Pages. Ein Push ist also eine Veröffentlichung: nur auf ausdrückliche Anweisung pushen. Prüfen, ob die neue Version online ist: `curl https://jf200399.github.io/lesbarkeitsaddin4word/taskpane.js | grep <Merkmal>`. Die Produktionsadresse steht in `webpack.config.js` (`urlProd`); die `manifest.xml` im Repo ist die Entwicklerversion (localhost).
- **Seiten auf GitHub Pages:** werden beim Build erzeugt (`npm run build` ruft `build:site` auf: `webpack.site.config.js` bündelt `src/site/generate.ts` für Node nach `.site-build/`, das Skript schreibt nach `dist/`). Statisches HTML ohne Skripte (Ausnahme: Seite zum Prüfen im Browser) und externe Ressourcen, auf Deutsch und Englisch: Startseite `index.html` bzw. `en/index.html` (Nutzerteil der README: Funktionen, Installation für Windows, Mac, Web und Organisation, Updates, Tabelle der Sprachen; Fließtext in `src/site/start.ts`) und je Analysesprache eine Seite `sprachen/<code>.html` bzw. `en/languages/<code>.html`. Die Sprachseiten kommen aus dem Profil (Formeln mit Quelle, Status, Ampel und abgetasteten Stufen der Einordnung, Hinweiskarten, Textregeln, Abkürzungen, alle Stil-Listen vollständig, Wortlisten der Passiv-Heuristik über `StyleRules.passiveLists`) und den Fixtures (Text, Referenzwert neben dem Wert des Add-ins, Silben je Wort); Silbenzählung und Grenzen als Text in `src/site/content.ts` (`LANGUAGE_NOTES`). Jede Seite hat oben und unten einen Rücklink zur Startseite und oben die Umschaltung auf die andere Sprache. Test `tests/site.test.ts` (Links, Rücklinks, keine externen Ressourcen, keine Abweichung in den Testtexten). Ändern sich Funktionen oder die Installation, README und `start.ts` gemeinsam nachziehen; neue Sprachen brauchen einen Eintrag in `LANGUAGE_NOTES`.
- **Seite zum Prüfen im Browser:** `pruefen.html` bzw. `en/check.html` (`checkerPath`): Textfeld, Sprache des Textes, Bereich „Gesamter Text“ / „Nur Markierung im Textfeld“ (leere Markierung → ganzer Text mit Hinweis), Analyse und Anzeige wie im Add-in (`renderResults`), Klick auf eine Ursache markiert die erste Fundstelle im Textfeld, Export, Strg+Enter analysiert. **Struktur im Textfeld** wie in Markdown (`src/web/structure.ts`): „# “ = Überschrift, „- “, „* “, „+ “, „1. “, „1) “, „a) “ (auch Aufgaben „- [ ] “) und Aufzählungszeichen aus Word als reiner Text („•“ usw. mit Tabulator) = Listenpunkt, „> “ (Zitat) wird entfernt; Gedankenstriche zählen nicht (wörtliche Rede). Vor der Analyse werden die Zeichen entfernt; Option „Überschriften und Listen ausschließen“ (`#exclude-headings`) lässt die Zeilen weg und zählt sie über `filterParagraphs` wie im Add-in. **Einfügen** (`src/web/paste.ts`): Enthält `text/html` der Zwischenablage Überschriften oder Listen, wird es mit `DOMParser` gelesen (nie in die Seite eingefügt) und als Text mit „# “/„## “ (Ebene: h1–h6, `aria-level`, Titel = 1, Untertitel = 2, MsoHeadingN), „- “ bzw. „1. “ (nummeriert: `ol`, Word-Klasse MsoListNumber oder Nummer im Span `mso-list:Ignore`) per `execCommand("insertText")` eingefügt, bei Bedarf mit Zeilenumbruch davor und danach (Strg+Z geht); sonst fügt der Browser den reinen Text ein. Erkannt: h1–h6, `role="heading"`, Word-Klassen MsoTitle/MsoSubtitle/MsoHeading, Google-Docs-Klassen title/subtitle; li, Word-Klassen MsoList…, `mso-list` im Stil (Spans mit `mso-list:Ignore` = Aufzählungszeichen, entfernt); nummerierte Überschriften bleiben Überschriften. Echte Proben in `tests/fixtures/paste/` (Word unter Windows, Webseite aus Edge), Google Docs nach dem Aufbau einer echten Probe im Test, Word im Web nachgebaut; von Hand geprüft: Word, Google Docs, Obsidian; Proben aufnehmen mit `tools/zwischenablage-probe.html` (lokal, nicht veröffentlicht). Gerüst und feste Texte erzeugt der Seitengenerator (`src/site/checker.ts`, Texte unter `web.page` in `src/i18n/`), die Steuerung ist `src/web/checker.ts` (Einstieg `main.ts`, Fundstellen rein in `selection.ts`), gebündelt von `webpack.config.js` als `checker.js`; Stylesheet `src/web/checker.css` (nach `dist/checker.css` kopiert). Oberflächensprache aus dem `lang`-Attribut der Seite; `setSurface("web")` ersetzt Texte, die vom Dokument sprechen (`web.overrides`: „Stelle im Textfeld“, „gesamter Text“). Gespeichert wird nur die Sprache des Textes (`localStorage`, `lesbarkeit.analysisLanguage`), nie der Text. **Leseansicht** (Knopf „Leseansicht“, Wortgrenze 5–100, Voreinstellung 25; nur anzeigen, nicht bearbeiten): ersetzt das Textfeld durch den formatierten Text – Überschriften fett und nach Ebene größer (`#`–`###`, Klassen `rv-heading rv-h1…3`), Listen als `ul`/`ol` (aufeinanderfolgende Punkte gruppiert), Zeichen am Zeilenanfang ausgeblendet, leere Zeilen entfallen, lange Sätze gelb (`<mark>`); alles über `createElement`/`textContent`. Planung rein in `src/web/reading.ts` (Blöcke mit Art, Ebene, Abschnitten; bei aktiver Option keine Markierung in Überschriften und Listen). Erscheint auch automatisch nach dem Einfügen mit Struktur; „Zurück zum Bearbeiten“ oder ein Klick auf eine Ursache führt ins Textfeld (Strg+Z geht dort weiter). **Vorher-Nachher-Vergleich** wie im Add-in (`createBaseline`, `compareWithBaseline`, `renderComparison`, auch im Export), Ausgangswert nur im Speicher der Seite (bis zum Schließen oder Neuladen; Texte über `web.overrides.comparison`); „Text löschen“ behält ihn. Einzige Seite mit Skript; Content-Security-Policy als `<meta>` direkt nach `charset` (`CHECKER_CSP`: `default-src none`, nur Skript, Stylesheet und Bilder von `self`, `connect-src none`, `form-action none`, kein `unsafe-eval`). Tests `tests/checker.test.ts` (jsdom), `tests/web-selection.test.ts`, `tests/web-structure.test.ts`, `tests/web-paste.test.ts`, `tests/web-reading.test.ts`, Abschnitt in `tests/site.test.ts`. Startseite (Abschnitt „Ohne Installation: im Browser prüfen“) und README verlinken die Seite.
- **Obsidian-Plugin:** Es gibt dieselbe Analyse als Plugin für Obsidian (Desktop). Das fertige Plugin liegt in `obsidian/` (`main.js`, `manifest.json`, `styles.css`, gebündelt in einem eigenen Projekt außerhalb dieses Repos; hier nicht bauen oder ändern, nur von Hand ersetzen) mit der Installationsanleitung `obsidian/README.md`; Screenshot `docs/screenshots/obsidian-ganze-notiz.png`. `obsidian/` ist von Typprüfung und Prettier ausgenommen (`tsconfig.json`, `.prettierignore`). Der Build legt die drei Dateien unter `dist/obsidian/lesbarkeit/` ab und dazu `dist/obsidian/lesbarkeit-obsidian-<version>.zip` mit dem Ordner `lesbarkeit` (`src/site/obsidian-release.ts`, ZIP ohne Abhängigkeit in `src/site/zip.ts`); Version und Mindestversion von Obsidian kommen aus `obsidian/manifest.json` (Plugin-ID muss `lesbarkeit` sein). Seite `obsidian.html` bzw. `en/obsidian.html` (Text in `src/site/obsidian.ts`, Grundlage `obsidian/README.md`; bei Änderungen beide nachziehen) mit Download, Installation unter Windows und macOS, Aktivieren, Erste Schritte, Aktualisieren und Problemen; Rücklinks und Sprachumschaltung wie die übrigen Seiten. Neue Plugin-Version: die drei Dateien in `obsidian/` ersetzen, Anleitung prüfen, bauen.
- **Pflichtinhalte von README und Startseite (de/en)** – bei Änderungen erhalten:
  - **Hinweis „Ein Experiment“** oben: Test, der zeigen soll, was mit KI geht; die Software wurde nicht von Menschen geprüft; Einsatz auf eigene Gefahr. Dazu genau: Das Add-in liest den Text und ändert ihn nicht; nur auf ausdrücklichen Klick hebt es lange Sätze gelb hervor (Inhaltssteuerelemente, mit „Hervorhebungen entfernen“ aufhebbar) und wählt Fundstellen aus; Sprache und Ausgangswert stehen in den Dokumenteinstellungen. Nicht pauschal „ändert nichts am Dokument“ schreiben.
  - **Screenshots** in `docs/screenshots/` (windows-einfacher-text, windows-schwieriger-text, web-ganzes-dokument; deutsche Oberfläche). Die README bindet sie relativ ein, der Build kopiert sie nach `dist/screenshots/` (`webpack.config.js`), die Startseite zeigt sie im Abschnitt „So sieht es aus“ mit Bildunterschrift und Alternativtext. Neue Screenshots dort ablegen und in README und `start.ts` eintragen.
  - **Mac-Installation ausführlich:** Der Ordner `wef` fehlt meist, der ganze Pfad mit `wef` gibt dann einen Fehler. Deshalb zuerst `…/com.microsoft.Word/Data/Documents` öffnen und `wef` anlegen; Weg über den Finder (Gehe zum Ordner, Neuer Ordner, kopieren) und über das Terminal mit erklärten Befehlen (`cd`, `pwd`, `ls`, `mkdir -p`, `cp`, `open`/`open .`, Hinweis auf `manifest (1).xml` und die Zugriffsfrage von macOS).
  - **Obsidian-Plugin:** Startseite (Abschnitt „Auch für Obsidian“) und README verlinken auf die Seite zum Plugin.
  - **Prüfen im Browser:** Startseite (Abschnitt „Ohne Installation: im Browser prüfen“ mit Knopf) und README (gleichnamiger Abschnitt) verlinken auf `pruefen.html` bzw. `en/check.html`; die Seite selbst trägt den Hinweis „Ein Experiment“ und den Hinweis, dass alles lokal läuft und nur die Sprache des Textes gespeichert wird (Test in `tests/site.test.ts`).
  - **Wie funktioniert das?** Startseite und README erklären vor der Installation, was ein Word-Add-in ist (Webanwendung im Aufgabenbereich, Programm vom Server bei jedem Öffnen, eingebetteter Browser mit Sandbox, Zugriff nur über Office.js mit den Rechten aus dem Manifest, hier `ReadWriteDocument`), Potenzial, mögliche Gefahren (sieht den Text, Code kann sich unbemerkt ändern, selbst eingebundene Add-ins prüft niemand, Schreibrecht) und was dieses Add-in konkret tut. Die Seite zum Plugin, die README und `obsidian/README.md` tun dasselbe für Obsidian-Plugins (lokal, keine Sandbox, volle Rechte von Obsidian, eingeschränkter Modus, Prüfung nur im Community-Verzeichnis). Je mit Links zur offiziellen Dokumentation und zu einem Tutorial (`docLinks` in `content.ts`, Text in `src/site/explain.ts`). Externe Links nur aus `EXTERNAL_LINKS` (Test). Aussagen über die Plattformen vorsichtig und belegt halten.
  - **Ende der Seite:** Hinweis auf den Test und Link zum Impressum des Teamworkblogs (https://www.teamworkblog.de/p/impressum.html, `IMPRESSUM_URL` in `content.ts`, Fußzeile aller Seiten). Externe Adressen nur als Link (GitHub, Impressum), nie als geladene Ressource (Test).

### Sprachprofile

- Jede Analysesprache ist ein `LanguageProfile` in `src/analysis/languages/<code>.ts`, angemeldet im Register `languages/index.ts` (`getProfile`, `ALL_LANGUAGES`, `AVAILABLE_LANGUAGES`). Typen in `languages/types.ts`. Profile und freigeschaltet (`AVAILABLE_LANGUAGES`, `isAvailableLanguage`): `de`, `en`, `es`, `it`, `nl`, `fr`, `pt`, `pl`, `cs`, `ru`, `sv`, `uk`. Eine Sprache wird erst freigeschaltet, wenn ihre Fixtures (`tests/fixtures/<code>/`) vorliegen und grün sind. Bekannte, nicht freigeschaltete Profile gelten für Ausgangswerte und Sprachnamen (`isLanguageCode`).
- Ein Profil enthält: `code`, `name` (de/en), `countSyllables`, Textregeln (`abbreviations`, `abbreviationWords`, `trailingAbbreviations`, `apostrophe` "joins"/"splits", `sentenceStartChars`, `openingQuotes`/`closingQuotes`, `ordinalDot`, `dialogueDash`), `formulas` (ID, Titel, Quelle, Status `verified`/`unverified`, Richtung `easier`, Ampelgrenzen `{ lower, upper }` oder `null`, `clamp`, `compute` (NaN = kein Wert: Details zeigen „–“ mit Grund, Vergleich `null`), `level`, `describe`), `cards` (Formelkarte, optional mit `tooltip`, oder reine Hinweiskarte), `formulaLegend` und Stil-Regeln (`StyleRules`: Füllwörter und ihre Ausnahmen, Nominal-Endungen und -Ausnahmen, Passiv-Heuristik, optional `secondaryPassive`, Erklärtexte; siehe „Stil-Hinweise“).
- Die Kernlogik ist sprachneutral: `tokenize`, `analyzeStyle` und `analyzeText` bekommen Regeln bzw. Profil übergeben (Standard: Deutsch). `analyzeText` liefert `language` und die Indizes allgemein als `indices[formelId]` (`value`, `unclampedValue`, `traffic`); Ampel und Begrenzung rechnet `computeIndex` einheitlich.
- Texte, die an der Analysesprache hängen (Formeltitel, Einordnungen, Kartenerklärungen, Legende, Erklärungen der Stil-Hinweise), stehen im Profil als `LocalizedText` (`{ de, en }`, TypeScript erzwingt beide). Allgemeine Oberflächentexte bleiben in `src/i18n/`.
- `unverified`-Formeln zeigen in Karte, Details und Export „vorläufig“. Ist nur die Einordnung ungeprüft (`ratingStatus: "unverified"` bei geprüfter Formel), steht unter der Karte einmal die kleine Zeile „Einordnung und Ampel vorläufig“ (mit `trafficStatus: "verified"` nur „Einordnung vorläufig“, sv: LIX) mit Tooltip „Die Quelle der Formel ist geprüft, die Grenzwerte der Einordnung noch nicht.“ (Klasse `.card-rating-preliminary`); die Ampelfarbe bleibt, der Export hängt „(Einordnung und Ampel vorläufig)“ an die Einordnung. Hinweiskarten sind grau, ohne Wert und Ampel.
- Optional `shortTextNote` im Profil: Zusatz zum Hinweis bei kurzen Texten (it: „Gulpease ist für Textproben ab 100 Wörtern gedacht.“).
- Die deutschen Formeln selbst stehen weiter in `formulas.ts`; das deutsche Profil ruft sie auf. LIX ist für alle Sprachen gemeinsam (`languages/shared.ts`), die Passiv-Heuristik liegt in `languages/de-passive.ts`.
- Vorher-Nachher: Formel-IDs sind die Schlüssel im Ausgangswert (de: `fleschAmstad`, `wstf1`–`wstf4`, `lix` wie bisher, ältere Ausgangswerte bleiben gültig).

### Auswahl der Analysesprache

- Auswahlfeld „Sprache des Textes“ (`#analysis-language`) unter dem Analysebereich; angeboten werden nur Sprachen aus `AVAILABLE_LANGUAGES`, alphabetisch nach ihrem Namen in der Oberflächensprache (`sortedLanguageCodes` in `format.ts`; de: Deutsch, Englisch, Französisch, Italienisch, Niederländisch, Polnisch, Portugiesisch, Russisch, Schwedisch, Spanisch, Tschechisch, Ukrainisch). Keine automatische Spracherkennung.
- Die Wahl wird in `Office.context.document.settings` unter `lesbarkeit.analysisLanguage` gespeichert. Vorbelegung (`initialLanguage`): gespeicherte Sprache, sonst die Oberflächensprache, falls verfügbar, sonst Deutsch.
- Analyse und Satz-Hervorhebung verwenden das Profil der gewählten Sprache.
- Der Ausgangswert speichert `language` (ältere Ausgangswerte gelten als `de`; unbekannte Codes aus neueren Versionen bleiben erhalten). Weicht die Sprache ab, zeigen Vergleich und Export keine Tabelle, sondern einen Hinweis (`languageChanged`). Ausgangswert-Info und Export nennen die Sprache des Textes.

### Oberflächensprache

- UI-Sprache = Office-Anzeigesprache (`Office.context.displayLanguage`), Rückfall `navigator.language`. Beginnt der Wert mit `de` → Deutsch, sonst Englisch. Keine manuelle Umschaltung.
- Alle sichtbaren Texte in `src/i18n/de.ts` und `src/i18n/en.ts`. Der Typ `Messages` wird aus `de` abgeleitet; `en` muss dieselben Schlüssel haben (TypeScript-Fehler sonst). Keine fest verdrahteten Texte in HTML oder TS: Feste HTML-Texte tragen `data-i18n="schlüssel"` (Schlüssel unter `html`), der Test prüft, dass kein Text außerhalb solcher Elemente steht.
- Die Analyse (`src/analysis/`) liefert Zahlen und Schlüssel, keine Texte in der aktuellen Oberflächensprache. Texte, die an der Analysesprache hängen, stehen zweisprachig im Sprachprofil; `format.ts` wählt die passende Sprache (`localized`, `cardViews`, `formulaLines`, `metricLabel`).
- Zahlen und Datum über `Intl.NumberFormat` / `Intl.DateTimeFormat` mit fester Locale je UI-Sprache (`de-DE`: 56,9 – `en-US`: 56.9), auch die Koeffizienten in den Formeln.
- Ampel immer zusätzlich als Wort: leicht/mittel/schwer bzw. easy/medium/hard.
- Formelnamen (Flesch (Amstad), Wiener Sachtextformel, LIX) und die Größen ASL, ASW, MS, SL, IW, ES bleiben in beiden Sprachen gleich.
- Für die Entwicklung: `FORCED_UI_LANGUAGE` in `src/i18n/index.ts` (in Word) oder `taskpane.html?uiLang=en` (im Browser). Für die Auslieferung muss die Konstante `null` sein (Test).
- Manifest: `DefaultLocale` en-US mit englischen Texten; deutsche Texte als `Override` bzw. `bt:Override` für de-DE, de-AT, de-CH, de-LU und de-LI (DisplayName, Description, Gruppe, Button, Tooltip, GetStarted). `ProviderName` lässt sich nicht lokalisieren. Nach Manifest-Änderungen den Office-Cache leeren (`%LOCALAPPDATA%\Microsoft\Office\16.0\Wef\`).

## Funktionsumfang

### Grundfunktionen

1. **Analysebereich wählen**: Umschalter „Markierung“ / „Gesamtes Dokument“.
   - Markierung: `context.document.getSelection()` → `.text`
   - Dokument: `context.document.body` → `.text`
   - Ist die Markierung leer, automatisch auf das gesamte Dokument zurückfallen und das im UI anzeigen.
   - Option **„Überschriften und Listen ausschließen“** (standardmäßig aus): Text dann absatzweise über `paragraphs` (`text`, `styleBuiltIn`, `isListItem`) lesen statt über `.text`. Weggelassen werden Absätze mit integrierter Formatvorlage Überschrift 1–9, Titel oder Untertitel sowie Listenpunkte; nummerierte Überschriften zählen als Überschrift. Bei einer Markierung zählt je Absatz nur der markierte Teil (Schnittmenge). Das Ergebnis nennt die Zahl der ausgeschlossenen Absätze (mit Text), aufgeteilt nach Überschriften/Titeln und Listenpunkten. Die Option gilt auch für die Satz-Hervorhebung; der Ausgangswert merkt sie sich, der Vergleich warnt bei Abweichung. Eigene Überschrift-Formatvorlagen (`styleBuiltIn` = „Other“) werden nicht erkannt.
2. **Button „Analysieren“** startet die Berechnung.
3. **Anzeige der Kennzahlen** (siehe unten) mit farbiger Einordnung (leicht → schwer) und kurzer Erläuterung.
4. **Rohwerte**: Anzahl Sätze, Wörter, Silben, Zeichen (ohne Leerzeichen, wie die Word-Statistik); Ø Wörter/Satz, Ø Silben/Wort; Anteil langer Wörter; längster Satz.
5. **Details-Ansicht** (aufklappbar): Formeln, die nur dort stehen (de: WSTF2–4, en: Coleman-Liau, ARI, nl: Brouwer, sv: OVIX), und alle Formeln mit eingesetzten Rohwerten.
6. **Hinweis bei kurzen Texten**: Unter 100 Wörtern einen Hinweis anzeigen, dass die Indizes bei kurzen Texten wenig aussagekräftig sind. Die Werte werden trotzdem angezeigt.
7. **Ursachen-Ansicht**:
   - die 5 längsten Sätze: Satzanfang + Wortzahl
   - die 10 häufigsten langen Wörter (≥ 3 Silben **oder** > 6 Buchstaben) mit Häufigkeit
   - Ein Klick auf einen Eintrag markiert die Stelle im Dokument (`body.search()`, Suchstring max. 255 Zeichen; bei langen Sätzen nur den Satzanfang suchen). Bei mehreren Treffern den ersten markieren.
8. **Vorher-Nachher-Vergleich**:
   - Button „Als Ausgangswert merken“ speichert das aktuelle `AnalysisResult` im Speicher und in `Office.context.document.settings` (wird mit dem Dokument gespeichert; `saveAsync()` aufrufen).
   - Danach zeigt jede Analyse pro Kennzahl **Ausgangswert, aktuellen Wert und Differenz**. Annahme: Wer erneut prüft, kennt weder die früheren Werte noch den früheren Text – der Vergleich muss also für sich allein verständlich sein, nicht nur ein „+3,2“.
   - Zum Ausgangswert werden mitgespeichert und angezeigt: Datum/Uhrzeit, Analysebereich (Markierung / gesamtes Dokument), Wortzahl und der Textanfang (ca. 80 Zeichen), damit erkennbar ist, worauf sich der Vergleich bezieht.
   - Weicht der aktuelle Analysebereich vom Bereich des Ausgangswerts ab, einen Hinweis anzeigen („Ausgangswert bezieht sich auf …“).
   - Farbe nach besser/schlechter nur bei den Indizes, nach der Richtung der Formel (`easier`: bei Flesch-Formeln ist **höher** leichter, bei WSTF, LIX, FOG-PL **niedriger**). Rohwerte (Wörter, Sätze usw.) und Stil-Hinweise zeigen die Differenz ohne Wertung.
   - Gespeichert wird ein Versionsfeld mit, damit ein späteres, geändertes Format erkannt wird. Ausgangswert kann verworfen werden.

### Erweiterungen

- **Satz-Hervorhebung**: alle langen Sätze im **gesamten Dokument** dauerhaft hervorheben – mit Funktion zum Entfernen. Geht über die Einzelmarkierung per Klick in der Ursachen-Ansicht hinaus.
  - Lang = mindestens N Wörter; N im Task Pane einstellbar (5–100), Voreinstellung 25 (`DEFAULT_LONG_SENTENCE_WORDS`).
  - Jeder Satz bekommt ein unsichtbares Inhaltssteuerelement mit Tag `lesbarkeit-langer-satz` und gelbe Hervorhebung. „Entfernen“ löscht nur Steuerelemente mit diesem Tag (Inhalt bleibt) und deren Hervorhebung – eigene Hervorhebungen bleiben unberührt.
  - Sätze, die schon (ganz oder teilweise) farbig hervorgehoben sind, werden übersprungen. Erneutes Hervorheben entfernt zuerst die bisherigen Markierungen des Add-ins.
  - Sätze über 255 Zeichen: Anfang und Ende getrennt suchen (Ende im selben Absatz, nach dem Anfang) und mit `expandTo` verbinden. Gleiche Sätze werden über die Trefferposition einzeln markiert.
  - Planung rein in `src/taskpane/highlight.ts` (getestet), Word-Zugriff in `word.ts`.
- **Stil-Hinweise** („Blabla“-Indikatoren) in `src/analysis/style.ts`, siehe Abschnitt „Stil-Hinweise“.
- **Export**: Buttons „Als Markdown kopieren“ / „Als Text kopieren“ nach einer Analyse. Inhalt: Zeitpunkt, Bereich, ausgeschlossene Absätze, Indizes mit Ampel, Rohwerte, Formeln mit eingesetzten Werten, Ursachen, Stil-Hinweise und – falls ein Ausgangswert gemerkt ist – der Vorher-Nachher-Vergleich. Beide Formate entstehen aus derselben Blockstruktur in `src/taskpane/export.ts` (rein, getestet); Dokumenttext wird im Markdown maskiert. Kopiert wird über `navigator.clipboard`, ersatzweise `execCommand("copy")`; scheitert beides, erscheint der Text in einem Feld zum manuellen Kopieren.

### Offen (nicht umgesetzt)

- **Live-Aktualisierung** bei Änderung der Markierung (`Office.EventType.DocumentSelectionChanged`, mit Debounce ~500 ms).

## Deutsche Fixtures und Abkürzungen

Fixtures in `tests/fixtures/de/` (Zählregeln in `README.md`): entchen (einziger Text mit veröffentlichtem Referenzwert), sterntaler, grundgesetz-art1-3, special-cases; Test `tests/fixtures-de.test.ts` (Flesch roh und begrenzt, WSTF1–4, LIX). `tests/fixtures/texts.ts` mit den deutschen Beispieltexten der übrigen Tests bleibt bestehen.

**Abkürzungen** (`ABBREVIATION_WORDS_DE` in `languages/de.ts`): zählen wie in den anderen Sprachen als **ein** Wort mit fester Silbenzahl, mehrteilige mit und ohne Leerzeichen. Alle bestätigt: Dr. 2, z. B./z.B. 3, d. h./d.h. 2, usw. 4 (README), Prof. 3, Hr. 1, Fr. 1 (Frau, nicht Freitag), etc. 4, bzw. 5, ca. 2, u. a./u.a. 5, vgl. 4, Nr. 2, Abs. 2, Art. 3, ggf. 5, evtl. 4, inkl. 4, z. T./z.T. 2, u. U./u.U. 5, o. Ä./o.Ä. 5, dazu am Satzanfang Z. B., Z.B., D. h., D.h., Vgl., Ggf., Evtl. „S.“ (Seite) fehlt bewusst (bestätigt), weil es mit Initialen kollidiert („Herr S. Müller“). Nachgestellt: usw., etc. Die übrigen Einträge von `ABBREVIATIONS` (abbreviations.ts, z. B. sog., bspw.) beenden weiter keinen Satz, ihre Teile zählen aber als eigene Wörter.

## Kennzahlen und Formeln (Deutsch)

Die Formeln der übrigen Sprachen stehen in ihren Abschnitten unter „Analysesprachen außer Deutsch“.

Definitionen:
- **ASL** = Wörter / Sätze (durchschnittliche Satzlänge)
- **ASW** = Silben / Wörter (durchschnittliche Silben pro Wort)

### 1. Flesch-Lesbarkeitsindex, deutsche Fassung nach Amstad (1978)

```
FRE_de = 180 − ASL − 58,5 × ASW
```
Wert auf 0–100 begrenzen (clamp). Einordnung:

| Wert | Lesbarkeit |
|---|---|
| 0–30 | sehr schwer (wissenschaftlich) |
| 30–50 | schwer |
| 50–60 | mittelschwer |
| 60–70 | mittel |
| 70–80 | mittelleicht |
| 80–90 | leicht |
| 90–100 | sehr leicht |

### 2. Erste Wiener Sachtextformel (Bamberger & Vanecek, 1984)

```
WSTF1 = 0,1935 × MS + 0,1672 × SL + 0,1297 × IW − 0,0327 × ES − 0,875
```
- **MS** = Prozentanteil der Wörter mit ≥ 3 Silben
- **SL** = mittlere Satzlänge in Wörtern (= ASL)
- **IW** = Prozentanteil der Wörter mit > 6 Buchstaben
- **ES** = Prozentanteil einsilbiger Wörter

Ergebnis ≈ Schulstufe (4 = sehr leicht, 15 = sehr schwer).

**Weitere Wiener Sachtextformeln** (gleiche Quelle) – nur intern berechnen und in der Details-Ansicht zeigen; WSTF1 bleibt die Hauptformel:

```
WSTF2 = 0,2007 × MS + 0,1682 × SL + 0,1373 × IW − 2,779
WSTF3 = 0,2963 × MS + 0,1905 × SL − 1,1144
WSTF4 = 0,2744 × MS + 0,2656 × SL − 1,693
```

Anzeige: „≈ Schulstufe N“ plus Ampel (siehe unten).

### 3. LIX (Björnsson)

```
LIX = (Wörter / Sätze) + (lange Wörter × 100 / Wörter)
```
Lange Wörter = mehr als 6 Buchstaben. Einordnung: < 40 leicht, 40–50 mittel, 50–60 schwer, > 60 sehr schwer (Fachtext).

### Ampel (Festlegung im Projekt)

Damit die drei Indizes zusammenpassen, gilt für alle eine dreistufige Ampel. Grenzwerte sind halboffen; eingeordnet wird der auf eine Nachkommastelle gerundete, also der angezeigte Wert.

| Index | grün | gelb | rot |
|---|---|---|---|
| Flesch (Amstad) – höher ist leichter | ab 60 | 50 bis unter 60 | unter 50 |
| Wiener Sachtextformel (alle vier) – niedriger ist leichter | unter 8 | 8 bis unter 11 | ab 11 |
| LIX – niedriger ist leichter | unter 40 | 40 bis unter 50 | ab 50 |

Die Textstufen (z. B. Flesch „mittelschwer“, LIX „sehr schwer (Fachtext)“) bleiben daneben bestehen. Die Ampel erscheint zusätzlich als Wort (leicht/mittel/schwer), damit die Farbe nie das einzige Signal ist.

Alle Formeln zentral in `src/analysis/formulas.ts`, jeweils mit Quellenangabe im Kommentar.

## Textverarbeitung

### Tokenisierung von Wörtern
- Wort = Folge von Buchstaben inkl. Umlauten und ß, Bindestrich-Komposita zählen als **ein** Wort („E-Mail-Adresse“).
- Zahlen, reine Satzzeichen, URLs und E-Mail-Adressen **nicht** als Wörter zählen (`TokenizeOptions` könnte sie zuschalten; das Add-in nutzt das nicht).
- Unicode-sicher arbeiten: Regex mit `\p{L}` und Flag `u`. Text und Wortlisten werden vor jedem Vergleich in **Unicode-NFC** gebracht (alle Sprachen): `tokenize.ts` normalisiert den Text, `style.ts` die Stil-Listen und die Wörter, `tokenize.ts` die Abkürzungen, die Silbenzählungen und Passiv-Heuristiken ihre Eingaben (Hilfen `nfc`, `nfcSet` in `languages/shared.ts`). „ción“ mit vorkomponiertem ó und mit o + U+0301 zählt gleich (Test in `spanish.test.ts`).

### Satzerkennung
- Satzende: `.`, `!`, `?`, `…` gefolgt von Leerraum + Großbuchstabe oder Textende; außerdem Absatz- und Zeilenumbrüche als Satzgrenze (Überschriften, Listenpunkte). Aus Word kommen dabei `\r` (Absatz), `\v` (manueller Zeilenumbruch), `\f` (Seitenumbruch) und `\u0007` (Tabellenzellen-Ende).
- Satzende-Zeichen dürfen schließende Anführungszeichen/Klammern folgen; der nächste Satz darf mit einem öffnenden Anführungszeichen beginnen.
- Sprachneutral: Satzanfang ist jeder Großbuchstabe (`\p{Lu}`, also auch Ł, Č, Ř, kyrillisch, griechisch), Wörter bestehen aus `\p{L}`. Geschützte Leerzeichen (U+00A0, U+202F) vor `? ! : ;` stören nicht: Satzende-Zeichen werden unabhängig vom Zeichen davor erkannt, Leerraum zählt nie als Wort oder Zeichen. Zwischen Satzende und schließendem Anführungszeichen sowie nach einem öffnenden Anführungszeichen ist ein geschütztes Leerzeichen erlaubt (« Bonjour ! »), ein normales Leerzeichen dort nicht. Tests in `tests/core.test.ts`.
- **Abkürzungen nicht als Satzende werten** (`src/analysis/abbreviations.ts`): Abkürzungen fallen in zwei Klassen (alle Sprachen): **Nachgestellte** (Aufzählungsende, `TextRules.trailingAbbreviations`: de usw., etc.; en, es, fr, pt etc.; it ecc.; nl enz.; pl itd., itp.; cs atd., apod., aj.) beenden einen Satz, wenn danach Leerraum und ein Großbuchstabe folgen („… Birnen usw. Danach …“ = 2 Sätze). Alle **übrigen** (vorangestellte Titel und Anreden wie Dr., Prof., Ing., M., Mme, Sr., dott.) beenden nie einen Satz; steht eine davon am echten Satzende, wird der Satz mit dem Folgesatz zusammengezogen (bekannte Grenze). Einzelbuchstaben mit Punkt (Initialen, Teile von „z. B.“) gelten nie als Satzende, auch vor einem Großbuchstaben und in allen Schriften („J. K. Rowling“, „А. С. Пушкин“ = 1 Satz); Vorrang hat nur eine nachgestellte Abkürzung des Profils (ru „г.“). Liste pflegen, z. B. `z. B., d. h., u. a., usw., bzw., ca., Dr., Prof., Nr., S., vgl., ggf., evtl., inkl., etc., Abs., Art., Hr., Fr.`
- Ordnungszahlen und Datumsangaben („am 3. Oktober“, „1. Kapitel“) nicht als Satzende werten (nur Deutsch, `ordinalDot: true`; die anderen Profile werten „Zahl + Punkt“ nur vor einem Großbuchstaben als Satzende). Heuristik: Zahl mit höchstens 3 Ziffern vor dem Punkt = kein Satzende; Jahreszahlen (4 Ziffern, „im Jahr 2024.“) beenden den Satz.
- Leere Sätze verwerfen; ebenso Sätze ohne gezählte Wörter (z. B. nur eine Zahl oder „***“).

### Silbenzählung (Deutsch)
Kombination aus Silbentrennmustern und Vokalgruppen, in `src/analysis/syllables.ts`, Funktion `countSyllables(word: string): number` (rein, ohne Office.js):

1. **Bindestrich-Komposita** („E-Mail-Adresse“) an den Bindestrichen aufteilen und jeden Teil einzeln zählen; die Summe ist die Silbenzahl des Wortes.
2. **Trennmuster:** Jeden Teil mit dem npm-Paket `hyphen` und den Mustern für die reformierte Rechtschreibung (`hyphen/de-1996`) in Segmente trennen. Synchrone Variante `hyphenateSync`, Trennzeichen weicher Trennstrich `\u00AD`, Option `minWordLength: 1` (Standard ist 5 – dann würden kurze Wörter wie „Eule“ gar nicht getrennt).
3. **Vokalgruppen pro Segment:** Vokale sind `a e i o u ä ö ü y`. Die Paare `ei, ai, au, eu, äu, ie, aa, ee, oo` zählen als **eine** Gruppe, jeder andere Vokal als eigene Gruppe (also auch in nicht gelisteten Folgen wie `ea`, `oe`: „Thea“ = 2). Jedes Segment zählt mindestens 1.
4. **Silben** = Summe über alle Segmente.
5. **Ausnahmeliste** (Map Wort → Silbenzahl, kleingeschrieben) hat Vorrang vor der Berechnung, z. B. „idee“ → 3.
6. Ergebnisse pro Wort cachen (Map), da Wörter in Texten oft wiederkehren.

Hintergrund: Trennmuster finden Wortfugen und schwierige Fälle zuverlässig (Bier-fla-sche, Mu-se-um), trennen aber keine Einzelbuchstaben am Wortrand ab (Abend, Ofen, Idee) und lassen bewusst manche Trennstellen aus. Die Vokalgruppen-Zählung pro Segment gleicht das aus.

**Testfälle (müssen bestehen; Erwartungswerte nur nach Rücksprache ändern):**

| Wort | Silben |
|---|---|
| Haus | 1 |
| Schreibtisch | 2 |
| Lesbarkeit | 3 |
| Abend | 2 |
| Bierflasche | 3 |
| Verständlichkeitsindex | 6 |
| Museum | 3 |
| Idee | 3 |
| Ozean | 3 |
| Eule | 2 |
| Häuser | 2 |
| Zeitungsartikel | 5 |
| Ofen | 2 |
| Ufer | 2 |
| Abenteuer | 4 |
| Kindergarten | 4 |
| Bundesverfassungsgericht | 7 |
| Theater | 3 |
| Poesie | 3 |
| Familie | 3 |
| Linie | 2 |

## Stil-Hinweise („Blabla“-Indikatoren)

Eigene, bewusst einfache Heuristiken in `src/analysis/style.ts`. Sie zeigen Auffälligkeiten, keine Fehler, und bekommen **keine Ampel und keine Wertung** im Vorher-Nachher-Vergleich. Die Regeln stehen je Sprache im Profil (`StyleRules`); hier die deutschen, die übrigen in den Sprachabschnitten.

Allgemeine Bausteine (`StyleRules`): Füllwort-Ausnahmen `fillerNotBefore`, `fillerNotAfter`, `fillerWordsNotAfter`, Mehrwort-Füller `fillerPhrases` mit `fillerPhrasesNotAfter`, `fillerPhrasesNotBefore`, `fillerPhrasesNotInSentenceWith`; Nominalstil `nominalEndings`, `nominalExceptions`, `nominalConditional`, `nominalMinLength`, `nominalCapitalizedOnly`; Passiv `hasPassiveHint`, `passiveClauseConjunctions`, `passiveNote` (Hinweis unter der aufgeklappten Liste, Klasse `.style-note`) und `secondaryPassive` (eigene Zeile unter dem Passiv-Verdacht mit Titel, Erklärung, Hinweis; nicht mitgezählt, nicht im Vorher-Nachher-Vergleich, aber im Export; pt -se, pl -no/-to, ru kurzes Partizip, uk -но/-то).

- **Nominalstil**: großgeschriebene Wörter ab 5 Buchstaben mit Endung `-ung, -heit, -keit, -ität, -ion, -ismus, -nis` (auch Plural: `-ungen, -heiten, -keiten, -itäten, -ionen, -ismen, -nisse, -nissen`); bei Bindestrich-Komposita zählt der letzte Teil. Kennzahl: Anteil an allen Wörtern.
- **Füllwörter**: Liste in `src/analysis/fillerWords.ts` (einzelne Wörter, Vergleich ohne Groß-/Kleinschreibung). Mehrdeutige Partikeln wie „ja, doch, mal, eben, halt“ stehen bewusst nicht darin. Kennzahl: Anteil an allen Wörtern.
- **Passiv-Verdacht**: Ein **Teilsatz** enthält eine Form von „werden“ (inkl. „würde“, „worden“) **und** ein mutmaßliches Partizip II, Reihenfolge egal. Teilsätze: Der Satz wird an Komma, Semikolon und den Konjunktionen dass, weil, wenn, als, obwohl, damit, während, aber, und, oder, denn geteilt (`CLAUSE_CONJUNCTIONS_DE`, allgemein `StyleRules.passiveClauseConjunctions` und `passiveClauses` in style.ts): „Es wird klar, dass das viel bedeutet“ = kein Treffer. Niederländisch prüft ebenfalls je Teilsatz; die übrigen Sprachen prüfen den ganzen Satz (dort muss das Partizip ohnehin direkt auf das Hilfsverb folgen). Partizip II = kleingeschrieben und
  - `ge…t` / `ge…en`, optional nach trennbarer Vorsilbe (gebaut, gefunden, angepasst, eingegriffen) – außer Infinitiven wie „gehen, geben, aufgeben“ und Adjektiven wie „gesamt…, gemeinsam…“,
  - oder untrennbare Vorsilbe `be-, er-, ver-, zer-, ent-, emp-, miss-` + `…t` (verletzt, erkannt) – außer „bereit, ernst, bekannt …“,
  - oder Fremdwort auf `-iert`.
  - Grenzen: Partizipien wie „vergessen, erhalten, empfangen“ werden nicht erkannt (gleich dem Infinitiv); finite Formen wie „erzählt“ können Fehltreffer geben. Zustandspassiv („ist gebaut“) zählt nicht.
  - Kennzahl: Anteil der Sätze.
- Je Indikator eine aufklappbare Liste der Fundstellen (max. 10); Klick markiert die Stelle im Dokument.

## Analysesprachen außer Deutsch

Je Sprache: Formeln mit Quelle, Status und Ampel, Silbenzählung, Textregeln und Stil-Hinweise. Fixtures mit Referenzwerten liegen in `tests/fixtures/<code>/` (Zählregeln in der README dort), geprüft über `fixtureSuite` (`tests/fixture-suite.ts`): Zählwerte exakt, Indizes und Durchschnitte ±0,05. **Fixture-Dateien nicht ändern** (auch nicht umformatieren, `.prettierignore`); bei Abweichungen nachfragen.

### Englisch (Profil `en`)

Fixtures in `tests/fixtures/en/` (Texte, `readability-expected-en.json`, `syllables-expected-en.json`, Zählregeln in `README-en.md`), Test `tests/fixtures-en.test.ts` (Flesch roh und begrenzt).

| Karte | Formel | Quelle | Status | Ampel (grün / gelb / rot) |
|---|---|---|---|---|
| Flesch Reading Ease (`fleschReadingEase`) | 206,835 − 1,015 × ASL − 84,6 × ASW, begrenzt auf 0–100; Stufen wie Flesch/Amstad | Flesch (1948), J. Appl. Psychol. 32(3) | verified | ab 60 / 50 bis unter 60 / unter 50 |
| Flesch-Kincaid Grade (`fleschKincaid`) | 0,39 × ASL + 11,8 × ASW − 15,59; „≈ US-Klassenstufe N“ | Kincaid et al. (1975), Research Branch Report 8-75 | verified | unter 8 / 8 bis unter 11 / ab 11 |
| LIX (`lix`) | wie Deutsch | Björnsson (1968) | verified | wie Deutsch |
| nur Details: Coleman-Liau (`colemanLiau`) | 0,0588 × L − 0,296 × S − 15,8 (L = Buchstaben, S = Sätze je 100 Wörter); ≈ US-Klassenstufe | Coleman & Liau (1975), J. Appl. Psychol. 60(2) | verified | keine |
| nur Details: ARI (`ari`) | 4,71 × Buchstaben / Wörter (Original: Zeichen inkl. Ziffern; bewusst nur Buchstaben) + 0,5 × ASL − 21,43; ≈ US-Klassenstufe | Senter & Smith (1967), AMRL-TR-66-220 | verified | keine |

Buchstaben = nur Buchstaben der gezählten Wörter (keine Ziffern, Punkte, Apostrophe). Gunning Fog (optional laut Roadmap) ist nicht umgesetzt.

**Silbenzählung** (`src/analysis/syllables-en.ts`, Tests `tests/syllables-en.test.ts`): gezählt werden gesprochene Silben wie im Wörterbuch (Merriam-Webster), nicht geschriebene.
- Kleinschreiben, Apostrophe entfernen, an Bindestrichen aufteilen; Ausnahmeliste (`SYLLABLE_EXCEPTIONS_EN`, ganzes Wort oder Trennsegment) hat Vorrang.
- Trennmuster `hyphen/en-us`, je Segment Vokalgruppen (a e i o u, auch mit Akzent). y ist Vokal, außer vor einem Vokal (yes, play|er); u nach q bzw. nach g vor Vokal ist kein Vokal (queen, guess). ia, io, iu, ua zählen doppelt (radio, lion), außer i nach c, g, s, t, x (social, region, nation). Trema beginnt eine neue Silbe (naïve).
- Stummes End-e (Konsonant + e) zählt nicht, außer Konsonant + -le am Wortende (table). -ed am Wortende nur nach t/d eine Silbe (jumped 1, wanted 2). -es am Wortende nur nach s, x, z, c, g, ch, sh oder Konsonant + l eine Silbe (makes 1, boxes 2, tables 2). -sm am Wortende +1 (prism). Mindestens 1 je Segment.

**Abkürzungen** (`ABBREVIATION_WORDS_EN` in `en.ts`, Feld `TextRules.abbreviationWords`; die README der Fixtures ist die Mindestliste). Jede Abkürzung der Liste wird einheitlich behandelt: Sie zählt in genau dieser Schreibweise (Groß-/Kleinschreibung zählt) als **ein** Wort, ihr Punkt beendet keinen Satz, ihre Silbenzahl ist fest (gesprochene Form, bei Buchstabenkürzeln die Buchstaben; `countWordSyllables`). Als Buchstaben zählen nur die Buchstaben (U.S. = 2). Nicht innerhalb von Wörtern, URLs oder E-Mail-Adressen.

| Abkürzung | Silben | Abkürzung | Silben | Abkürzung | Silben |
|---|---|---|---|---|---|
| Dr. | 2 | e.g. | 2 | Prof. | 3 |
| Mr. | 2 | i.e. | 2 | St. | 1 |
| Mrs. | 2 | etc. | 4 | Jr. | 3 |
| Ms. | 1 | U.S. | 2 | Sr. | 2 |
| a.m. | 2 | p.m. | 2 | vs. | 2 |
| cf. | 2 | fig. | 2 | approx. | 5 |
| U.K. | 2 | vol. | 2 | | |

Bekannter, hingenommener Fehler: Steht eine vorangestellte Abkürzung am Satzende („… on Main St. The next day …“), wird der Satz nicht getrennt; „etc.“ ist nachgestellt und trennt vor einem Großbuchstaben (Test in `english.test.ts`). Deutsch hat seit den Fixtures `tests/fixtures/de/` ebenfalls eine solche Liste (`ABBREVIATION_WORDS_DE`, siehe „Deutsche Fixtures“).

**Textregeln:** Apostroph gehört zum Wort; keine Ordnungszahl-Regel (`ordinalDot: false`: „chapter 3.“ beendet den Satz); Anführungszeichen " ' “ ” ‘ ’.

**Stil-Hinweise** (Anzeige wie im Deutschen: Anteil in Prozent plus aufklappbare Liste, keine Markierung im Dokument):
- **Nominalstil:** Wörter ab 7 Buchstaben (auch kleingeschrieben) auf -tion, -sion, -ment, -ness, -ity, -ance, -ence (auch Plural); bei Bindestrich-Wörtern zählt der letzte Teil. Ausnahmeliste `NOMINAL_EXCEPTIONS_EN` (je auch Plural): station, question, section, mention, comment, element, segment, moment, apartment, department, instrument, document, balance, distance, instance, finance, science, sentence, evidence, audience, experience, business, witness, quality, community, university, city, activity.
- **Füllwörter:** `FILLER_WORDS_EN` (actually, basically, essentially, literally, really, very, quite, rather, somewhat, simply, totally, definitely, certainly, obviously, practically, virtually, absolutely, extremely). „rather“ zählt nicht vor „than“ (`fillerNotBefore`). Mehrwort-Füller „kind of“, „sort of“ (`fillerPhrases`) zählen als **ein** Füllwort, aber nicht nach einem Artikel oder Begleiter (a, an, the, this, that, what, which, any, some, every, each, no, another, same, my, your, his, her, its, our, their – „a kind of tree“). Allgemein in `findFillers` (style.ts); Deutsch nutzt diese Felder nicht.
- **Passiv-Verdacht** (`languages/en-passive.ts`, in der UI „Passiv-Verdacht“, nicht „Passiv“): Form von „be“ (am, is, are, was, were, be, been, being, isn't, aren't, wasn't, weren't), **direkt** gefolgt von einem mutmaßlichen Partizip. Dazwischen dürfen nur stehen: not, n't, never, always, also, often, usually, already, still, just, really, rarely, generally, typically, being, been, then, now, sometimes, frequently, quickly, carefully, recently, currently, fully, widely, clearly – jedes andere Wort unterbricht („The problem is that we needed more time“ = kein Treffer). Partizip = kleingeschrieben und aus der Liste unregelmäßiger Partizipien (inkl. shed) oder auf -ed ab 4 Buchstaben, außer need, speed, hundred … und Zustandsadjektiven (tired, interested, bored, excited, worried, pleased, satisfied, surprised, concerned, married, retired, experienced, qualified, ashamed, crowded, detailed, advanced, sophisticated, complicated, supposed). Hingenommene Grenzen: get-Passiv und Kurzformen („it's done“) werden nicht erkannt; Grundformen wie cut, put, set, read, left können Fehltreffer geben.

### Spanisch (Profil `es`)

Fixtures in `tests/fixtures/es/` (Zählregeln in `README.md`), Test `tests/fixtures-es.test.ts`; eigene Silbentabelle `tests/syllables-es.test.ts`, Profil `tests/spanish.test.ts`.

| Karte | Formel | Quelle | Status | Ampel (grün / gelb / rot) |
|---|---|---|---|---|
| Flesch-Szigriszt (`fleschSzigriszt`) | 206,835 − 62,3 × ASW − ASL, begrenzt auf 0–100; Stufen nach INFLESZ (unter 40 muy difícil, 40–55 algo difícil, 55–65 normal, 65–80 bastante fácil, ab 80 muy fácil) | Szigriszt Pazos (1993), Diss. Univ. Complutense Madrid; Skala: Barrio-Cantalejo u. a. (2008), An. Sist. Sanit. Navar. 31(2) | verified | ab 55 / 40 bis unter 55 / unter 40 |
| Crawford (`crawford`) | −0,205 × OF + 0,049 × SP − 3,407 (OF = Sätze, SP = Silben je 100 Wörter); „≈ Schuljahr N“; Hinweis „kalibriert an Grundschultexten“ in der Karte | Crawford (1984), Bilingual Education Paper Series 7(8) | verified | keine |
| LIX (`lix`) | wie Deutsch | Björnsson (1968) | verified | wie Deutsch |

**Silbenzählung** (`src/analysis/syllables-es.ts`): Vokalgruppen. Starke Vokale a, e, o und alle mit Akzent (á é í ó ú); schwache i, u, ü und y, wenn kein Vokal folgt (y, hoy, muy). Benachbarte Vokale = eine Silbe (Diphthong/Triphthong: pue-blo, ciu-dad, buey), außer zwei starke nebeneinander (Hiatus: le-er, dí-a, rí-o). u nach q und in gue/gui ist stumm, ü gesprochen. h trennt Vokalgruppen (Grenze: „ahumado“ zählt eine Silbe zu viel). Bindestrich-Teile einzeln. **Wörter ohne Vokal zählen 0 Silben** (keine Mindestsilbe, laut Fixtures). Ausnahmeliste `SYLLABLE_EXCEPTIONS_ES` (vorerst leer).

**Textregeln:** ¿ ¡ stehen bei den öffnenden Zeichen (nach ihnen muss ein Großbuchstabe folgen), dazu « “ ‘ " '; schließend » ” ’ " '. Keine Ordnungszahl-Regel. Abkürzungen (`ABBREVIATION_WORDS_ES`, einheitlich wie Englisch: ein Wort, kein Satzende, feste Silben), alle bestätigt: Sra. 3, etc. 4 (README-Mindestliste), Sr. 2, Sres. 3, Srta. 4, Dr. 2, Dra. 3, Ud. 2, Uds. 3, pág. 3, núm. 3, Lic. 4, aprox. 7. „etc.“ ist nachgestellt (beendet den Satz vor einem Großbuchstaben).

**Stil-Hinweise** (geprüft):
- Nominalstil = Wörter ab 7 Buchstaben (auch kleingeschrieben) auf -ción, -sión, -miento, -dad, -encia, -anza (auch Plural). Ausnahmen `NOMINAL_EXCEPTIONS_ES` (je mit Plural): estación, sección, canción, habitación, oración, ciudad, universidad, comunidad, actividad, calidad, verdad, experiencia, ciencia, audiencia, evidencia, sociedad, cantidad, propiedad, voluntad, Navidad, televisión, religión, ocasión.
- Füllwörter `FILLER_WORDS_ES` (realmente, básicamente, simplemente, sencillamente, literalmente, prácticamente, totalmente, absolutamente, verdaderamente, francamente, obviamente, evidentemente, ciertamente, definitivamente, digamos) plus „o sea“, „en realidad“; „muy“ bewusst nicht.
- Passiv-Verdacht (`languages/es-passive.ts`): Form von „ser“ (inkl. era, eras) direkt vor mutmaßlichem Partizip (-ado/-ada/-ido/-ida …, unregelmäßige wie hecho, escrito, envuelto, encubierto – je vier Formen), dazwischen nur Wörter aus `BETWEEN` (no, ya, también, siempre, nunca, sido, Adverbien auf -mente aus der Liste). Nicht als Partizip: Adjektive nach „ser“ (complicado, adecuado, apropiado, privado, sagrado, delicado, educado, divertido, aburrido, atrevido, parecido, honrado, exagerado, desgraciado – je vier Formen) und Substantive wie estado, resultado. „era/eras“ nach la, una, esta, esa, aquella, nueva (und Pluralformen) ist das Substantiv („La era dorada terminó.“ = kein Treffer). Grenzen: Passiv mit „se“ und „estar“ + Partizip zählen nicht; weil das Passiv mit „se“ im Spanischen sehr häufig ist, zeigt der aufgeklappte Passiv-Verdacht den Hinweis „Passiv mit se wird nicht erkannt.“ (`StyleRules.passiveNote`, Klasse `.style-note`).

### Italienisch (Profil `it`)

Fixtures in `tests/fixtures/it/` (Zählregeln in `README.md`), Test `tests/fixtures-it.test.ts`; Silbentabelle `tests/syllables-it.test.ts`, Profil `tests/italian.test.ts`.

| Karte | Formel | Quelle | Status | Ampel (grün / gelb / rot) |
|---|---|---|---|---|
| Flesch-Vacca (`fleschVacca`) | 206 − 60 × ASW − ASL, begrenzt auf 0–100; Stufen wie Flesch. Nicht die russischen Oborneva-Koeffizienten | Franchina & Vacca (1986), Linguaggi 3 | verified | ab 60 / 50 bis unter 60 / unter 50 |
| Gulpease (`gulpease`) | 89 + (300 × Sätze − 10 × Buchstaben) / Wörter, begrenzt auf 0–100; ohne Silben. Rohwert `gulpeaseRaw` wie bei Flesch. Einordnung nach Schulbildung (ab 80 Grundschule, 60–80 Mittelschule, 40–60 höhere Schule, unter 40 schwer auch mit höherer Schulbildung); unter der Karte „Einordnung und Ampel vorläufig“. Gedacht für Textproben ab 100 Wörtern (`shortTextNote`) | Lucisano & Piemontese (1988), Scuola e città 39(3) | `status` verified, `ratingStatus` **unverified** (Interpretationsskala und Ampel) | vorläufig: ab 60 / 40 bis unter 60 / unter 40 |
| LIX (`lix`) | wie Deutsch | Björnsson (1968) | verified | wie Deutsch |

**Silbenzählung** (`src/analysis/syllables-it.ts`): Vokalgruppen. Starke Vokale a, e, o und alle mit Akzent; schwache i, u (y). Benachbarte Vokale = eine Silbe, sobald ein schwacher beteiligt ist (Diphthonge ia, ie, io, iu, ua, ue, uo, ai, ei, oi, au, eu, ui; Triphthonge miei, tuoi); zwei starke nebeneinander = Hiatus (er-ro-ne-a-men-te). i nach c/g vor Vokal ist stumm (spiag-gia, gior-no). Hiatus am betonten -ìa/-ìe am Wortende über Suffix-Regeln (`HIATUS_SUFFIXES`, +1 Silbe): -logia, -grafia, -sofia, -nomia, -crazia, -patia, -terapia, -scopia, -fobia und Plural auf -ie (ter-mi-no-lo-gì-a = 6, de-mo-cra-zì-a = 5, e-co-no-mì-a = 5); Gegentests mit Diphthong: storia 2, gloria 2, Italia 3, grazia 2, camicia 3, valigia 3. Einzelwörter über die Ausnahmeliste `SYLLABLE_EXCEPTIONS_IT` (alle bestätigt): io, mio, mia, mie, via, vie, paura(e), magia, farmacia(e), polizia, allegria, energia(e), zia, zio, biologia(e) = 5 (bi-o-lo-gì-a) sowie ciao = 1. Apostrophe zählen nicht; elidierte Formen haben so viele Silben wie Vokalgruppen (`l'` = 0, `un'` = 1, `dell'` = 1); 0 Silben sind erlaubt.

**Textregeln:** Apostroph `"splits"`: Elision trennt, das Apostroph bleibt am elidierten Wort, wenn ein Buchstabe folgt (`L'acqua` = `L'` + `acqua`); gilt für alle Profile mit `"splits"`. Anführungszeichen « » “ ” ‘ ’ ". Keine Ordnungszahl-Regel. Abkürzungen (`ABBREVIATION_WORDS_IT`, alle bestätigt; Silben nach der vollen Form, nicht nach „dottor Rossi“; Formen mit Punkt in der Mitte sind ein Token): dott. 3, ecc. 4 (README), Dott. 3, dott.ssa/Dott.ssa 4, sig./Sig. 3, sig.ra/Sig.ra 3, prof./Prof. 4, prof.ssa/Prof.ssa 5, avv./Avv. 4, ing./Ing. 4, arch. 4, pag. 3, art. 4, cfr. 3, es. 3.

**Stil-Hinweise** (geprüft): Nominalstil = Wörter ab 7 Buchstaben (auch kleingeschrieben) auf -zione, -sione, -mento, -ità, -ezza, -anza, -enza (auch Plural), Ausnahmen `NOMINAL_EXCEPTIONS_IT` (u. a. stazione, documento, momento, televisione, occasione, nazione, pensione, pavimento, monumento – je mit Plural). Füllwörter `FILLER_WORDS_IT` plus „in pratica“, „di fatto“, „per così dire“, „in un certo senso“. Passiv-Verdacht (`languages/it-passive.ts`): Form von „essere“ oder „venire“ direkt vor mutmaßlichem Partizip (-ato/-ito/-uto in vier Formen, unregelmäßige wie fatto, scritto, preso), dazwischen nur Wörter aus `BETWEEN` (non, già, anche, sempre, mai, stato/stata/stati/state, Adverbien aus der Liste); nicht als Partizip: stato …, Substantive (mercato, risultato …), Adjektive (complicato, sposato …). „essere“ ist auch Perfekt-Hilfsverb: Partizipien aus `INTRANSITIVE_ESSERE` (andato, arrivato, nato, tornato, cambiato, aumentato, migliorato … – je vier Formen) zählen direkt nach „essere“ nicht, nach „venire“ und nach „stato/stata …“ schon („I prezzi sono aumentati“ = kein Treffer, „Il sistema è stato migliorato“ = Treffer); ein Reflexivpronomen direkt vor der essere-Form (mi, ti, si, ci, vi, auch elidiert s') = kein Treffer („Lei si è svegliata presto“). Grenzen: Passiv mit „si“ und „andare“ zählen nicht; Hinweis „Passiv mit si wird nicht erkannt.“ (`passiveNote`).

### Niederländisch (Profil `nl`)

Fixtures in `tests/fixtures/nl/` (Zählregeln in `README.md`), Test `tests/fixtures-nl.test.ts`; Silbentabelle `tests/syllables-nl.test.ts`, Profil `tests/dutch.test.ts`.

| Karte | Formel | Quelle | Status | Ampel (grün / gelb / rot) |
|---|---|---|---|---|
| Flesch-Douma (`fleschDouma`) | 206,84 − 0,93 × ASL − 77 × ASW, begrenzt auf 0–100 (Rohwert `fleschDoumaRaw`); 206,84 statt 206,83 (beides Rundung von 206,835). Eigene Skala nach Douma: unter 30 sehr schwer (Universität), 30–45 schwer, 45–60 ziemlich schwer, 60–70 normal, 70–80 ziemlich leicht, 80–90 leicht, ab 90 sehr leicht | Douma (1960), Bulletin 17, Landbouwhogeschool Wageningen; Skala: Onze Taal 1977 (DBNL) | verified | ab 60 / 45 bis unter 60 / unter 45 |
| Hinweiskarte Schulstufe (`schoolGradeNl`) | CLIB (Staphorsius) u. a. brauchen Worthäufigkeitslisten | – | – | – |
| LIX (`lix`) | wie Deutsch | Björnsson (1968) | verified | wie Deutsch |
| nur Details: Leesindex Brouwer (`brouwer`) | 195 − 2 × ASL − 67 × ASW, begrenzt auf 0–100 (Rohwert `brouwerRaw`); keine Einordnung (belegt nur die Ränder 80–100 / 0–25), in den Details der Satz „0–100, höher = leichter.“ | Brouwer (1963), Pedagogische Studiën 40 | verified | keine |

**Silbenzählung** (`src/analysis/syllables-nl.ts`): Vokaleinheiten, längste zuerst: aai, ooi, oei, ieu, eeu, aa, ee, oo, uu, ie, oe, eu, ui, ei, ij, ou, au, ai = je eine Silbe; jede andere Vokalfolge getrennt (re-a-lis-tisch). Trema beginnt eine neue Silbe (Bel-gi-ë, ru-ï-ne, ma-ïs). Apostrophe zählen nicht, 0 Silben erlaubt. Ausnahmeliste `SYLLABLE_EXCEPTIONS_NL` (leer).

**Textregeln:** Apostroph `"joins"` (auto's = 1 Wort). Ein Apostroph im Wort gehört auch beim Satzende zum Token vor dem Punkt (alle Sprachen): „auto's.“ und „it's.“ beenden den Satz, das „s“ gilt nicht als Initiale. Anführungszeichen „ “ ” ‘ ’ " '. Keine Ordnungszahl-Regel. Abkürzungen (`ABBREVIATION_WORDS_NL`, alle bestätigt; mehrteilige Kürzel wie o.a., d.w.z., m.a.w. = 1 Wort mit den Silben der gesprochenen Langform): dr. 2, bijv. 3 (README), Dr. 2, Bijv. 3, bv. 3, enz. 3, o.a. 5, d.w.z. 4, m.a.w. 6, i.p.v. 3, t.o.v. 5, m.b.t. 5, blz. 3, nr. 2, ca. 2, evt. 4, vgl. 3, prof./Prof. 3, mevr./Mevr. 2, dhr./Dhr. 2.

**Stil-Hinweise** (geprüft): Nominalstil = Wörter ab 7 Buchstaben auf -ing, -heid, -tie, -teit, -isme, -nis (auch Plural), Ausnahmen `NOMINAL_EXCEPTIONS_NL` (u. a. woning, overheid, vakantie, universiteit, regering, rekening, richting, afdeling, vergadering, kleding, omgeving, verzekering, opleiding, ervaring – je mit Plural). Füllwörter `FILLER_WORDS_NL` plus „in principe“, „in feite“, „als het ware“, „op zich“; ein Füllwort direkt nach „een“ oder „geen“ zählt nicht (Adjektiv: „een natuurlijk product“, `fillerWordsNotAfter`), „op zich“ nicht mit einer Form von „nemen“ im Satz („hij nam de taak op zich“, `fillerPhrasesNotInSentenceWith`). Passiv-Verdacht (`languages/nl-passive.ts`) **je Teilsatz** (`CLAUSE_CONJUNCTIONS_NL`: Komma, Semikolon, dat, die, omdat, als, wanneer, terwijl, hoewel, zodat, want, maar, en, of), Reihenfolge im Teilsatz egal: Form von „worden“ + mutmaßliches Partizip, oder Form von „zijn“ + Partizip (Perfekt-Passiv „is gebouwd“); Partizipien von Verben mit Perfekt auf „zijn“ zählen nicht (gekomen, gegaan, gebeurd …); steht eine Form von „hebben“ im Teilsatz, zählt nur die Form „zijn“ nicht (Possessivpronomen: „Hij heeft zijn werk gedaan“), is/was/ben/bent/waren schon. Substantiv-Plurale auf ge…en (gevolgen, gebouwen …), Adjektive (gespannen, gemotiveerd …) und Partizip Präsens sind keine Partizipien; starke Partizipien mit be-/ver-/ont-/onder-/over- über eine Liste (besproken, begrepen, overwogen …). Grenzen: Zustandsformen („De winkel is gesloten“) zählen mit.

### Französisch (Profil `fr`)

Fixtures in `tests/fixtures/fr/` (Zählregeln in `README.md`), Test `tests/fixtures-fr.test.ts`; Silbentabelle `tests/syllables-fr.test.ts`, Profil `tests/french.test.ts`.

| Karte | Formel | Quelle | Status | Ampel (grün / gelb / rot) |
|---|---|---|---|---|
| Flesch (Kandel & Moles) (`kandelMoles`) | 207 − 1,015 × ASL − 73,6 × ASW, begrenzt auf 0–100 (Rohwert `kandelMolesRaw`); Stufen wie Flesch | Kandel & Moles (1958), Cahiers d'études de radio-télévision 19 | **unverified** („vorläufig“) | ab 60 / 50 bis unter 60 / unter 50 |
| Hinweiskarte Schulstufe (`schoolGradeFr`) | keine einfache, anerkannte Formel | – | – | – |
| LIX (`lix`) | wie Deutsch | Björnsson (1968) | verified | wie Deutsch |

**Silbenzählung** (`src/analysis/syllables-fr.ts`): **geschriebene** Silben (Konvention der Roadmap). Vokalgruppen ohne Trennmuster (die französische Trennung trennt nie zwischen Vokalen): benachbarte Vokale = eine Gruppe (eau, ai, oi, ou, eu, ui, ie, ia, io: spé-cia-lis-tes, mil-lions); stummes End-e nach Konsonant zählt (une = 2), nach Vokal nicht (Marie = 2, respectée = 3); -ent zählt (rentrent = 2). u nach q ist stumm (que, „qu'“ = 0); y vor Vokal ist Konsonant (pa-yer); Trema trennt (No-ël); Hiatus an é: nach é beginnt jeder Vokal eine neue Silbe außer End-e/-es/-ent (ré-a-li-té, cré-er, aber respectée), vor é/è/ê trennen a, o, e (a-é-ro-port, po-è-te). Apostrophe zählen nicht, 0 Silben erlaubt. Ausnahmeliste `SYLLABLE_EXCEPTIONS_FR` (leer).

**Textregeln:** Apostroph `"splits"` (L'eau = `L'` + `eau`). Wörter mit Apostroph, die ein Wort bleiben, stehen wie Abkürzungen in `abbreviationWords` (je mit ' und ’, klein und groß): aujourd'hui 3 (README), quelqu'un 2, quelqu'une 3, presqu'île 3, prud'homme(s) 3 (bestätigt). Anführungszeichen « » “ ” ‘ ’ " (U+202F innen erlaubt). Keine Ordnungszahl-Regel. Abkürzungen (`ABBREVIATION_WORDS_FR`, alle bestätigt; Silben der vollen Form nach der französischen Konvention, stummes End-e nach Konsonant zählt): M. 2 (README), MM. 2, Mme 3 (ma-da-me), Mmes 3, Mlle 5 (ma-de-moi-sel-le), Mlles 5, Dr/Dr. 2, Pr 3, etc. 4, cf. 2, env. 3, art. 3, vol. 3 (vo-lu-me), av. 3.

**Stil-Hinweise** (geprüft): Nominalstil = Wörter ab 7 Buchstaben auf -tion, -sion, -ité, -isme, -ance, -ence (auch Plural), Ausnahmen `NOMINAL_EXCEPTIONS_FR` (u. a. question, société, expérience, silence, enfance). Dazu -ment bedingt (`StyleRules.nominalConditional`, weil Adverbien auch auf -ment enden): Plural -ments zählt immer, Singular nur direkt nach einem Begleiter (le, la, l', les, un, une, des, du, au, aux, ce, cet, cette, ces, son, sa, ses, leur, leurs, mon, ma, mes, notre, nos, votre, vos) – „le gouvernement“ ja, „rapidement“ nein; Ausnahmen moment, comment, appartement, élément, document, monument, instrument, aliment, vêtement, bâtiment (je mit Plural). `isNominalization` bekommt dafür das vorige Wort. Füllwörter `FILLER_WORDS_FR` plus „en fait“, „du coup“, „en quelque sorte“, „pour ainsi dire“, „quand même“. Passiv-Verdacht (`languages/fr-passive.ts`): Form von „être“ oder „été“ direkt vor mutmaßlichem Partizip (-é/-i/-u in vier Formen, unregelmäßige wie fait, écrit, pris, ouvert), dazwischen nur Wörter aus `BETWEEN` (pas, plus, jamais, déjà, encore, été, Adverbien); Partizipien aus `INTRANSITIVE_ETRE` (arrivé, parti, né, resté …) zählen nach „être“ nicht, nach „été“ schon; Reflexivpronomen direkt vor être (me, te, se, m', t', s'; nous/vous nur doppelt) = kein Treffer. Keine Partizipien: kurze Wörter wie du, tu, lui, qui, oui, ceci, celui, ami(e)(s) und Wörter auf -ci/-là (celle-ci, celui-là). être-Perfekt auch mit re- (retombé, remonté, redescendu, ressorti, réapparu). Grenzen: Passiv mit „se“ und Sätze mit „on“; Hinweis „Passiv mit se und Sätze mit on werden nicht erkannt.“ (`passiveNote`).

### Portugiesisch (Profil `pt`)

Fixtures in `tests/fixtures/pt/` (Zählregeln in `README.md`), Test `tests/fixtures-pt.test.ts`; Silbentabelle `tests/syllables-pt.test.ts`, Profil `tests/portuguese.test.ts`.

| Karte | Formel | Quelle | Status | Ampel (grün / gelb / rot) |
|---|---|---|---|---|
| Flesch (Martins) (`fleschMartins`) | 248,835 − 1,015 × ASL − 84,6 × ASW (englischer Flesch + 42 Punkte), begrenzt auf 0–100 (Rohwert `fleschMartinsRaw`). Skala nach Martins: 75–100 sehr leicht (1.–4. Schuljahr), 50–75 leicht (5.–8. Schuljahr), 25–50 ziemlich schwer (Oberstufe und Studium; „fairly difficult“), 0–25 sehr schwer (wissenschaftliche Texte). Für brasilianisches Portugiesisch entwickelt, für europäisches gibt es keine eigene Skala | Martins, Ghiraldelo, Nunes, Oliveira Jr. (1996), Readability Formulas Applied to Textbooks in Brazilian Portuguese, Notas do ICMSC Nr. 28, USP São Carlos | verified | ab 50 / 25 bis unter 50 / unter 25 (grün = verständlich mit Abschluss der 8. Klasse) |
| Hinweiskarte Schulstufe (`schoolGradePt`) | keine einfache, anerkannte Formel | – | – | – |
| LIX (`lix`) | wie Deutsch | Björnsson (1968) | verified | wie Deutsch |

**Silbenzählung** (`src/analysis/syllables-pt.ts`): Vokalgruppen ohne Trennmuster. Starke Vokale a, e, o und alle mit Akzent außer í, ú; schwache i, u. Benachbarte Vokale = eine Silbe (de-pois, não, ci-da-dãos, na-cio-nal, o-fi-ciais). Hiatus: zwei starke Vokale (com-pre-en-são, po-e-si-a) außer ão, ãe, õe; betontes í/ú nach Vokal (sa-í-da, sa-ú-de); i nach Vokal vor nh (ra-i-nha); i/u vor a, e, o am Wortende, auch mit -s/-m (ri-o, di-as, con-ti-nu-a, ter-mi-no-lo-gi-a), außer u nach g/q (á-gua, lín-gua). u in que/qui/gue/gui stumm. Bindestrich-Teile einzeln (re-co-men-da-se = 5). 0 Silben erlaubt. Ausnahmen `SYLLABLE_EXCEPTIONS_PT`: ao, aos = 1.

**Textregeln:** Apostroph `"joins"`; Pronomen mit Bindestrich (recomenda-se) = 1 Wort. Anführungszeichen « » “ ” ‘ ’ ". Keine Ordnungszahl-Regel. Abkürzungen (`ABBREVIATION_WORDS_PT`, alle bestätigt; Silben der ausgeschriebenen Form): Dra. 3 (README), Dr. 2, Sr. 2, Sra. 3, Srta. 4, Prof. 3, Profa. 4, etc. 4, pág. 3, art. 3, cf. 3 (confira/confronte), aprox. 7, Av. 4.

**Stil-Hinweise:** Nominalstil = Wörter ab 7 Buchstaben auf -ção, -são, -mento, -dade, -ência, -ância, -ismo (auch Plural), Ausnahmen `NOMINAL_EXCEPTIONS_PT`. Füllwörter `FILLER_WORDS_PT` plus „na verdade“, „de fato“, „por assim dizer“, „digamos assim“. Passiv-Verdacht (`languages/pt-passive.ts`): Form von „ser“ (inkl. sido) direkt vor mutmaßlichem Partizip (-ado/-ido in vier Formen, unregelmäßige wie feito, escrito, aberto, pago), dazwischen nur Wörter aus `BETWEEN`; nicht als Partizip: Substantive (estado, resultado, vida, nada …), Adjektive (complicado, obrigado, casado …); „era/eras“ nach Begleiter = Substantiv. „ser“ bildet kein Perfekt, daher keine Liste intransitiver Verben. Grenzen: „estar“/„ficar“ + Partizip; Hinweis beim Passiv-Verdacht „Passiv mit se zählt hier nicht, siehe „Passiv mit -se (Verdacht)“.“ (`passiveNote`).

**Passiv mit -se (Verdacht)** (`hasSePassiveHintPt` in `pt-passive.ts`, allgemein `StyleRules.secondaryPassive`, Ergebnis `StyleResult.secondaryPassive`): eigene Zeile unter dem Passiv-Verdacht (Stil-Hinweise, aufklappbar, auch im Export), nicht mit ihm zusammengezählt und nicht im Vorher-Nachher-Vergleich. Treffer: Verb + Bindestrich + „se“ („vendem-se“, „recomenda-se“, „aprovou-se“). Kein Treffer, wenn direkt „de“ folgt („trata-se de“, „precisa-se de“: unbestimmtes Subjekt), und bei typisch reflexiven Verben in allen Formen (Stämme cham-, lembr-, esquec-/esqueç-, sent- (sentar, sentir), levant-, queix-, arrepend-, torn-, encontr-, deit-, vest-, preocup-; dar über eine Formenliste). Die vorangestellte Form („Aqui se vendem casas“) wird nicht erkannt; Hinweis „Passiv mit vorangestelltem se wird nicht erkannt.“

### Polnisch (Profil `pl`)

Fixtures in `tests/fixtures/pl/` (Zählregeln in `README.md`), Test `tests/fixtures-pl.test.ts`; Silbentabelle `tests/syllables-pl.test.ts`, Profil `tests/polish.test.ts`.

| Karte | Formel | Quelle | Status | Ampel (grün / gelb / rot) |
|---|---|---|---|---|
| Hinweiskarte Flesch (`fleschPl`) | keine etablierte Flesch-Anpassung | – | – | – |
| FOG-PL (`fogPl`) | 0,4 × (ASL + 100 × Wörter mit ≥ 4 Silben / Wörter); keine Begrenzung; Größe `TextStatistics.fourPlusSyllableWords`. Skala: unter 7 Grundschule, 7–10 Mittelstufe (früher Gymnasium), 10–13 Oberstufe, 13–16 Bachelorstudium, 16–18 Masterstudium, 18–22 Promotionsstudium, ab 22 erfordert Promotion. Bekannte Abweichung (Code-Kommentar und Tooltip an der Karte, Feld `tooltip` der Formelkarte): Das Original zählt Grundformen und lässt Eigennamen und Konjunktionen weg, wir zählen gebeugte Formen – Werte eher etwas höher | Polnische Fog-Adaptation, Pracownia Prostej Polszczyzny, Universität Wrocław (logios.pl, Jasnopis) | verified | unter 11 / 11 bis unter 13 / ab 13 (Empfehlung öffentliche Kommunikation: FOG 9–10) |
| LIX (`lix`) | wie Deutsch | Björnsson (1968) | verified | wie Deutsch |

**Silbenzählung** (`src/analysis/syllables-pl.ts`): jeder Vokal (a ą e ę i o ó u y) ein Silbenkern, auch nebeneinander (na-u-ka, mu-ze-um); i vor Vokal kein Silbenkern (nie = 1, mie-szka, co-dzien-nie, hi-sto-ria); au/eu am Wortanfang = eine Silbe (au-tor, Eu-ro-pa), im Inneren getrennt (na-u-ka, za-u-fa-nie), außer Lehnwörtern über die Stammliste `INNER_DIPHTHONG_STEMS` (pauz-, restaurac-, neutral-, terapeut-, farmaceut-, reumat-; alle Formen: pau-za = 2). Bindestrich-Teile einzeln, 0 Silben erlaubt (w, z). Ausnahmeliste `SYLLABLE_EXCEPTIONS_PL` (leer).

**Textregeln:** Apostroph `"joins"`. Anführungszeichen „ ” « » ". Keine Ordnungszahl-Regel (`ordinalDot: false`): „Zahl + Punkt“ beendet den Satz nur vor einem Großbuchstaben („3. maja“ = kein Satzende, Monatsnamen klein). Abkürzungen (`ABBREVIATION_WORDS_PL`, alle bestätigt; Silben der ausgeschriebenen Form): prof. 4, r. 2, np. 3 (README), Prof. 4, Np. 3, dr/Dr 2, mgr 3, inż. 3, ul. 3, nr/Nr 2, tj. 2, tzn. 3, itd. 4, itp. 5, m.in. 5, ok. 3, tys. 3, mln 3, mld 3, godz. 3, wg 2, por. 3, zob. 2, św. 2. itd. und itp. sind nachgestellt (beenden den Satz vor einem Großbuchstaben).

**Stil-Hinweise (geprüft):** Nominalstil = Wörter ab 7 Buchstaben auf -anie, -enie, -ość, -acja, -izm/-yzm in allen Fällen (inkl. Gen. Pl. -ań/-eń), Ausnahmen `NOMINAL_EXCEPTIONS_PL` (śniadanie, mieszkanie, pytanie, zadanie, ubranie, jedzenie, wiadomość, przyszłość, przeszłość, wakacje, kolacja, Monate auf -eń, tydzień, pierścień). Füllwörter `FILLER_WORDS_PL` plus „tak naprawdę“, „po prostu“, „w zasadzie“, „w sumie“, „tak jakby“; „bardzo“ bewusst nicht. Passiv-Verdacht (`languages/pl-passive.ts`): Form von „być“, „zostać“ oder „zostawać“ direkt vor mutmaßlichem Passivpartizip (-any/-ony/-ęty/-yty/-uty/-ity/-arty mit -y/-a/-e, Personalform -ani/-eni/-ęci/-yci/-uci/-arci), dazwischen nur `BETWEEN`; Adjektive mit gleicher Endung ausgenommen (zielony, drewniany, święty, zmęczony …). Hinweis „Passiv mit się wird nicht erkannt.“ (`passiveNote`). Eigene Zeile „Unpersönliche Form auf -no/-to (Verdacht)“ (`hasImpersonalHintPl`, `secondaryPassive`, bestätigt): Wörter ab 6 Buchstaben auf -ano/-ono/-ęto/-yto/-uto/-ito (am Satzanfang auch großgeschrieben), außer zielono, czerwono, szalono, święto, koryto, kopyto („rano“, „miasto“ fallen ohnehin heraus).

### Tschechisch (Profil `cs`)

Fixtures in `tests/fixtures/cs/` (Zählregeln in `README.md`), Test `tests/fixtures-cs.test.ts`; Silbentabelle `tests/syllables-cs.test.ts`, Profil `tests/czech.test.ts`.

| Karte | Formel | Quelle | Status | Ampel (grün / gelb / rot) |
|---|---|---|---|---|
| Flesch (Bendová) (`fleschBendova`) | 206,835 − 1,388 × ASL − 65,090 × ASW, begrenzt auf 0–100 (Rohwert `fleschBendovaRaw`); Stufen wie Flesch | Bendová & Cinková (2021), TSD 2021, LNCS 12848 | verified | ab 60 / 50 bis unter 60 / unter 50 |
| Hinweiskarte Schulstufe (`schoolGradeCs`) | keine einfache, anerkannte Formel | – | – | – |
| LIX (`lix`) | wie Deutsch | Björnsson (1968) | verified | wie Deutsch |

**Silbenzählung** (`src/analysis/syllables-cs.ts`): Vokale (a á e é ě i í o ó u ú ů y ý) sind Kerne, auch nebeneinander (se-ni-o-ry); ou, au, eu = ein Kern (Grenze: Vorsilbe vor u, po-u-čit). Silbisches r/l zwischen Konsonanten (vlk = 1, Br-no = 2, srd-ce = 2); am Wortende nach Konsonant nur r (ví-tr = 2), l nicht (Vergangenheitsform: pro-běhl = 2, řekl = 1, laut Fixtures). Bindestrich-Teile einzeln, 0 Silben erlaubt (v, k, s, z). Ausnahmeliste `SYLLABLE_EXCEPTIONS_CS` (leer).

**Textregeln:** Apostroph `"joins"`. Anführungszeichen „ “ ‚ ‘ » « ". Keine Ordnungszahl-Regel (wie Polnisch: „28. října“ = kein Satzende, vor Großbuchstaben schon). Abkürzungen (`ABBREVIATION_WORDS_CS`, alle bestätigt; Silben der gesprochenen Langform): tzv. 4, např. 3 (README), Např. 3, tj. 2, atd. 4, apod. 4, aj. 3, resp. 4, mj. 4, popř. 4, příp. 3, č. 2, str. 2, ul. 3, nám. 3, tel. 3, tis. 2, mil. 4, mld. 3, cca 2, Kč 4, prof./Prof. 3, doc./Doc. 2, Ing. 3, Mgr. 3, Bc. 3, MUDr./JUDr./PhDr. 2. Nachgestellt: atd., apod., aj.

**Stil-Hinweise (geprüft):** Nominalstil = Wörter ab 7 Buchstaben auf -ání, -ení, -ost, -ace, -ismus in allen Fällen, Ausnahmen `NOMINAL_EXCEPTIONS_CS` (je mit Kasusformen: starost, minulost, budoucnost, přítomnost, mladost, povolání, bydlení, zaměstnání, vzdělání, umění, místnost, radost, společnost, situace, organizace). Füllwörter `FILLER_WORDS_CS` plus „v podstatě“, „v zásadě“, „de facto“, „tak nějak“, „tak říkajíc“. Passiv-Verdacht (`languages/cs-passive.ts`): Form von „být“ (auch verneint) direkt vor Partizip-Kurzform (-án/-en/-ěn/-at/-yt/-it/-ut mit -, -a, -o, -i, -y), dazwischen nur `BETWEEN` (Klitika jsem, jsi …, Adverbien); nach dem Futur (budu, bude …) zählen endungslose Formen auf -t nicht (Infinitiv: „bude pracovat“); Langformen („je otevřený“) zählen nicht; mindestens zwei Buchstaben vor der Endung; ausgenommen jen, ten, den, sen, onen, Substantive (jeden, týden, plán …) und Zustandsformen (spokojen, unaven, ženat, nemocen, vinen, svoboden, bohat …). Hinweis „Passiv mit se wird nicht erkannt.“ (`passiveNote`).

### Russisch (Profil `ru`)

Fixtures in `tests/fixtures/ru/` (Zählregeln in `README.md`), Test `tests/fixtures-ru.test.ts`; Silbentabelle `tests/syllables-ru.test.ts`, Profil `tests/russian.test.ts`.

| Karte | Formel | Quelle | Status | Ampel (grün / gelb / rot) |
|---|---|---|---|---|
| Flesch (Oborneva) (`fleschOborneva`) | 206,835 − 1,3 × ASL − 60,1 × ASW, begrenzt auf 0–100 (Rohwert `fleschObornevaRaw`); Stufen wie Flesch | Oborneva (2006), Dissertation, Moskau. Formel und Herleitung belegt über Bendová (2021), Journal of Linguistics 72(2), S. 477–487; russisches Original nicht eingesehen | verified | ab 60 / 50 bis unter 60 / unter 50 |
| Hinweiskarte Schulstufe (`schoolGradeRu`) | keine einfache, anerkannte Formel | – | – | – |
| LIX (`lix`) | wie Deutsch | Björnsson (1968) | verified | wie Deutsch |

**Silbenzählung** (`src/analysis/syllables-ru.ts`): jeder Vokalbuchstabe (а е ё и о у ы э ю я) eine Silbe; vorher NFC (й, ё aus Kombinationszeichen). Bindestrich-Wörter als Ganzes, 0 Silben erlaubt (в, с, к). Ausnahmeliste `SYLLABLE_EXCEPTIONS_RU` (leer).

**Textregeln:** Apostroph `"joins"`. Anführungszeichen « » „ “ ". Keine Ordnungszahl-Regel. Gedankenstrich vor wörtlicher Rede (`TextRules.dialogueDash`): nach einem Satzende darf „— “ vor dem Großbuchstaben stehen („Он ушёл. — Куда?“ = 2 Sätze); «…», — считает … bleibt ein Satz. Abkürzungen (`ABBREVIATION_WORDS_RU`, alle bestätigt): проф. 4, г. 2 (README), Проф. 4, гг. 2, т. д./т.д. 4, т. п./т.п. 6, т. е./т.е. 2, др. 3, пр. 3, см. 2, ср. 2, напр. 3, стр. 3, руб. 2, тыс. 2, млн 4, млрд 4, ул. 3, им. 3, акад. 5, доц. 3, г-н 3, г-жа 3. Nachgestellt (beenden den Satz vor einem Großbuchstaben): т. д., т. п., др., пр., г., гг., руб., тыс. (mehrteilige Schreibweisen mit Leerzeichen sind in `trailingAbbreviations` erlaubt; млн, млрд ohne Punkt). Vorangestellt: проф., акад., доц., г-н, г-жа; übrige (т. е., см., ср., напр., стр., ул., им.) beenden nie einen Satz.

**Stil-Hinweise (geprüft):** Nominalstil = Wörter ab 7 Buchstaben auf -ние, -ость, -ция, -изм in allen Fällen, Ausnahmen `NOMINAL_EXCEPTIONS_RU` (здание, задание, желание, название, расписание, свидание, внимание, мнение, растение, образование, собрание, настроение, новость, радость, молодость, старость, крепость, станция, полиция, лекция, секция, порция, организация, редакция – je alle Kasus). Füllwörter `FILLER_WORDS_RU` plus „как бы“, „в принципе“, „на самом деле“, „так сказать“, „в общем“, „в некотором роде“; „очень“ bewusst nicht. „просто“ zählt nicht direkt nach это, было, не, очень, так, совсем, довольно (`StyleRules.fillerNotAfter`), „как бы“ nicht vor „ни“ (`fillerPhrasesNotBefore`). Passiv-Verdacht (`languages/ru-passive.ts`): Form von „быть“ direkt vor kurzem Partizip (-ан/-ян/-ен/-ён/-ыт/-ит/-ят/-ут/-ат, ohne Endung oder -а/-о/-ы), dazwischen nur `BETWEEN` (не, бы, уже …); Substantive (план, страна, цена, результат, опыт …) und Kurzadjektive (должен, нужен, интересен, занят, богат, женат, виноват, силён, умён, голоден, склонен, равен, верен, благодарен, ответствен …; auch mit „не-“: недоволен, неуверен) ausgenommen. Hinweis „Passiv mit -ся wird nicht erkannt.“ Eigene Zeile „Kurzes Partizip ohne Hilfsverb (Verdacht)“ (`hasShortParticipleHintRu`, `secondaryPassive`): Neutrum auf -ано/-яно/-ено/-ёно/-ато/-ято/-ыто/-ито/-уто (Vokal vor н/т, am Satzanfang auch groß: „Принято решение“), übrige Formen mit denselben Ausschlusslisten; endungslos auf -ит/-ят/-ут/-ат nur aus `BARE_T_PARTICIPLES` (принят, взят, убит, начат …), weil Verbformen so enden (говорит, идут); kein Treffer, wenn davor (ggf. über `BETWEEN`) eine Form von „быть“ steht.

### Schwedisch (Profil `sv`)

Fixtures in `tests/fixtures/sv/` (Zählregeln in `README.md`), Test `tests/fixtures-sv.test.ts`; Silbentabelle `tests/syllables-sv.test.ts`, Profil `tests/swedish.test.ts`.

| Karte | Formel | Quelle | Status | Ampel (grün / gelb / rot) |
|---|---|---|---|---|
| LIX (`lix`, Hauptkarte, zuerst) | wie Deutsch; eigene fünfstufige Einordnung: unter 30 sehr leicht (Kinderbücher), 30–40 leicht (Belletristik), 40–50 mittel (Zeitungstexte), 50–60 schwer (Sach- und Behördentexte), ab 60 sehr schwer (Fachtexte); unter der Karte „Einordnung vorläufig“ (ohne „und Ampel“, `trafficStatus: "verified"`, Feld `levelsOnlyPreliminary` der Karte, Tooltip „Die Grenzwerte der Einordnung sind noch nicht geprüft. Die Ampel gilt wie für alle Sprachen.“) | Björnsson (1968) | `status` verified, `ratingStatus` **unverified** (Grenzen in der Literatur uneinheitlich) | wie Deutsch |
| Hinweiskarte Flesch (`fleschSv`) | „Für Schwedisch ist LIX das übliche Maß.“ | – | – | – |
| Hinweiskarte Schulstufe (`schoolGradeSv`) | keine einfache, anerkannte Formel | – | – | – |
| nur Details: OVIX (`ovix`) | ln(W) / ln(2 − ln(V) / ln(W)), W = Wörter, V = verschiedene Wörter (`TextStatistics.wordTypes`, ohne Groß-/Kleinschreibung, Abkürzungen eigene Wörter); Wortvielfalt, höher = vielfältiger. Kein Wert (NaN) unter 100 Wörtern (`OVIX_MIN_WORDS`) oder wenn alle Wörter verschieden sind; die Details nennen den Grund. Im Vorher-Nachher-Vergleich ohne Wertung (`neutralInComparison`) | Hultman & Westman (1977), Gymnasistsvenska | **unverified** | keine |

**Silbenzählung** (`src/analysis/syllables-sv.ts`): jeder Vokalbuchstabe (a e i o u y å ä ö) eine Silbe; Vokale mit Akzent zählen wie der Grundvokal (i-dé-er, ar-mé, mü-sli); auch nebeneinander (re-a-lis-tiskt); io in -tion/-sion mit Buchstaben davor = 1 (in-for-ma-tion; aber ti-o, ti-on-de); au/eu = 1 (Eu-ro-pa, neu-tral), außer be-u… (be-und-ra) und -eum (mu-se-um). Bindestrich-Teile einzeln, 0 Silben erlaubt. Ausnahmeliste `SYLLABLE_EXCEPTIONS_SV` (bestätigt): buchstabierte Kürzel EU 2, FN 2, TV 2, SVT 3, USA 3. Grenze: andere Buchstabenkürzel zählen nach Vokalen.

**Textregeln:** Apostroph `"joins"`. Anführungszeichen ” » ’ " (vorn und hinten gleich). Keine Ordnungszahl-Regel. Gedankenstrich vor wörtlicher Rede (`dialogueDash`). Abkürzungen (`ABBREVIATION_WORDS_SV`, alle bestätigt): Dr. 2, t.ex. 4, osv. 5 (README), bl.a. 3, dvs. 4, etc. 4, ca 2, kr 2, nr 2, T.ex. 4, Bl.a. 3, m.m. 3, o.s.v. 5, s.k. 3, f.d. 4, fr.o.m. 3, t.o.m. 3. Nachgestellt: osv., o.s.v., etc., m.m.

**Stil-Hinweise (geprüft):** Nominalstil = Wörter ab 7 Buchstaben auf -ing, -het, -tion, -sion, -itet, -ism, -else in allen Formen (bestimmt, Plural, Genitiv-s), Ausnahmen `NOMINAL_EXCEPTIONS_SV` (tidning, regering, mening, sanning, lägenhet, nyhet, enhet, station, nation, lektion, region, religion, version, pension, television, kvalitet, universitet, händelse, myndighet; Personen und Wörter auf -ing wie flykting, främling, kyckling, omkring). Füllwörter `FILLER_WORDS_SV` plus „helt enkelt“, „i princip“, „i stort sett“, „i själva verket“, „på sätt och vis“, „så att säga“, „mer eller mindre“, „praktiskt taget“; „totalt“ und „absolut“ zählen nicht, wenn im Text direkt eine Zahl folgt (`StyleRules.fillerNotBeforeNumber`, `findFillers` bekommt dafür den Satztext: „totalt 1,5 miljoner“ = insgesamt). Passiv-Verdacht (`languages/sv-passive.ts`): s-Passiv im Präteritum (-des/-tes ab 6 Buchstaben), Supinum auf -ts nach har/hade, Infinitiv auf -s nach Modalverb, Präsens auf -eras und eine Liste häufiger Formen (används, krävs …) sowie „bli“ + Partizip; dazwischen nur `BETWEEN`. Kandidaten nur kleingeschrieben („Sokrates“ zählt nicht). Ausgenommen: Deponentien und reziproke Verben (finnas, hoppas, lyckas, träffas …), „ses“ direkt nach vi, ni, de („Vi ses i morgon“), Substantive auf -tes, Genitive auf -eras (kameras, operas, eras), Pronomen und Genitive auf -s, Adjektive nach „bli“. Hinweis „Das s-Passiv im Präsens wird nur bei häufigen Verben erkannt“ (`passiveNote`).

### Ukrainisch (Profil `uk`)

Fixtures in `tests/fixtures/uk/` (Zählregeln in `README.md`), Test `tests/fixtures-uk.test.ts`; Silbentabelle `tests/syllables-uk.test.ts`, Profil `tests/ukrainian.test.ts`.

| Karte | Formel | Quelle | Status | Ampel (grün / gelb / rot) |
|---|---|---|---|---|
| Hinweiskarte Flesch (`fleschUk`) | keine etablierte Lesbarkeitsformel; die russische Oborneva-Formel wird bewusst nicht übertragen | – | – | – |
| Hinweiskarte Schulstufe (`schoolGradeUk`) | keine etablierte Formel | – | – | – |
| LIX (`lix`) | wie Deutsch | Björnsson (1968) | verified | wie Deutsch |

**Silbenzählung** (`src/analysis/syllables-uk.ts`): jeder Vokalbuchstabe (а е є и і ї о у ю я) eine Silbe; vorher NFC (й, ї aus Kombinationszeichen). Bindestrich-Wörter als Ganzes, 0 Silben erlaubt (в, з). Ausnahmeliste `SYLLABLE_EXCEPTIONS_UK` (leer).

**Textregeln:** Apostroph `"joins"` in allen Schreibweisen (U+0027, U+2019, U+02BC: сім'я, здоров’я, пʼять). Der Apostroph zählt nie als Buchstabe; U+02BC gilt in Unicode als Buchstabe und wird in `countLetters` (alle Sprachen) ausdrücklich ausgenommen. Der Fixture-Test vereinheitlicht Apostrophe beim Nachschlagen auf beiden Seiten. Anführungszeichen « » „ “ ". Keine Ordnungszahl-Regel. Gedankenstrich vor wörtlicher Rede (`dialogueDash`); «…», — вважає … bleibt ein Satz. Abkürzungen (`ABBREVIATION_WORDS_UK`, alle bestätigt): проф. 4, р. 2, напр. 3 (README), див. 2, тис. 2, млн 3, грн 2, вул. 3, ім. 3, т. д./т.д. 3, т. ін./т.ін. 4, рр. 2, Проф. 4, Напр. 3, Див. 2. Nachgestellt: р., рр., т. д., т. ін.

**Stil-Hinweise (geprüft):** Nominalstil = Wörter ab 7 Buchstaben auf -ння, -ість, -ація, -ізм/-изм in allen Fällen (ausdrücklich „ізм“/„изм“, damit -азм wie сарказм nicht zählt) (ohne Gen. Pl. -нь, der mit Monaten wie „вересень“ zusammenfällt), Ausnahmen `NOMINAL_EXCEPTIONS_UK` (завдання, питання, запитання, навчання, бажання, побачення, кохання, радість, молодість, старість, юність, кількість, власність, організація, ситуація, організм – je alle Formen). Füllwörter `FILLER_WORDS_UK` plus „в/у принципі“, „по суті“, „так би мовити“, „загалом кажучи“, „у певному сенсі“, „в/у цілому“; „просто“ nicht nach це, було, не, дуже, так, зовсім, досить; „дуже“ bewusst nicht; ein Mehrwort-Füller hat Vorrang vor seinen Einzelwörtern („загалом кажучи“ zählt einmal). Passiv-Verdacht (`languages/uk-passive.ts`): Form von „бути“ direkt vor Passivpartizip in der Langform (-ан-/-ен-/-єн- mit einfachem н, also nicht старанний, законний, щоденний; oder -ит-/-ут-/-ят-; + Adjektivendung, mind. drei Buchstaben davor), dazwischen nur `BETWEEN`; -ян- (Stoffadjektive) zählt nicht; Adjektive (зелений, вчений, поганий, святий, п'ятий …) und Zustandsformen (задоволений, впевнений, одружений …) ausgenommen. Hinweis „Passiv mit -ся wird nicht erkannt.“ Eigene Zeile „Unpersönliche Form auf -но/-то (Verdacht)“ (`hasImpersonalHintUk`, `secondaryPassive`, bestätigt): Wörter ab 6 Buchstaben auf -ано/-ено/-єно/-ито/-уто/-ято (am Satzanfang auch groß), außer Adverbien gleicher Form (погано, бажано, небажано, скажено, впевнено …) und свято. Steht „було“/„буде“ davor („було підписано“), zählt der Fund nur in dieser Zeile, nicht zusätzlich im Passiv-Verdacht. Bekannte Grenze: Adverbien wie „організовано“ können mitgezählt werden (Hinweis in der Oberfläche).

## Projektstruktur

`<code>` steht für de, en, es, fr, it, nl, pl, pt, cs, ru, sv, uk.

```
src/
  analysis/              # reine Logik, kein Office.js
    tokenize.ts          # Wörter, Sätze
    syllables.ts         # Silbenzählung Deutsch
    syllables-<code>.ts  # Silbenzählung der übrigen Sprachen
    formulas.ts          # Formeln und Einordnungen (alle Sprachen)
    style.ts             # Nominalstil, Füllwörter, Passiv-Verdacht
    index.ts             # analyzeText(text, profile): AnalysisResult
    compare.ts           # Ausgangswert anlegen/prüfen, Vorher-Nachher-Vergleich
    abbreviations.ts     # deutsche Abkürzungsliste
    fillerWords.ts       # deutsche Füllwortliste
    languages/
      types.ts           # LanguageProfile und zugehörige Typen
      index.ts           # Register: getProfile, AVAILABLE_LANGUAGES, initialLanguage
      <code>.ts          # Sprachprofil
      <code>-passive.ts  # Passiv-Heuristik (und secondaryPassive, wo vorhanden)
      shared.ts          # LIX, nfc-Hilfen
  i18n/
    de.ts                # deutsche UI-Texte; daraus der Typ Messages
    en.ts                # englische UI-Texte (Typ Messages)
    index.ts             # UI-Sprache ermitteln, t() liefert die aktiven Texte
  taskpane/
    taskpane.html, taskpane.css
    taskpane.ts          # Steuerung: Bedienelemente, Analyse, Vergleich
    word.ts              # einzige Office.js-Schicht: Text lesen, markieren, Einstellungen
    render.ts            # Anzeige (DOM), Dokumenttext nur per textContent
    format.ts            # Zahlen-/Formelformatierung, Sprachnamen (rein, getestet)
    search.ts            # Suchtexte für body.search (rein, getestet)
    highlight.ts         # Planung der Satz-Hervorhebung (rein, getestet)
    paragraphs.ts        # Filter „Überschriften und Listen ausschließen“ (rein, getestet)
    export.ts            # Export als Markdown/Text (rein, getestet)
  web/                   # Seite zum Prüfen im Browser: checker.ts (Steuerung), main.ts (Einstieg), selection.ts, structure.ts, reading.ts (rein, getestet), paste.ts (HTML einfügen), checker.css
  commands/              # Ribbon-Befehle (vom Generator)
  site/                  # Seiten auf GitHub Pages: generate.ts (Build), pages.ts (rein), start.ts, checker.ts, explain.ts, obsidian.ts, content.ts, html.ts, fixtures.ts, obsidian-release.ts, zip.ts
tests/
  syllables.test.ts, tokenize.test.ts, formulas.test.ts, analyze.test.ts,
  compare.test.ts, style.test.ts            # Deutsch und Kernlogik
  core.test.ts           # sprachneutrale Kernlogik: Schriften, geschützte Leerzeichen
  taskpane.test.ts       # format.ts, search.ts
  render.test.ts         # Anzeige mit jsdom
  highlight.test.ts, paragraphs.test.ts, export.test.ts
  site.test.ts           # Seiten auf GitHub Pages
  checker.test.ts, web-*.test.ts  # Seite zum Prüfen im Browser
  i18n.test.ts           # Spracherkennung, Vollständigkeit, HTML ohne feste Texte, Anzeige de/en
  languages.test.ts      # Profile vollständig, deutsches Profil = formulas.ts, Textregeln
  languages-ui.test.ts   # „vorläufig“ und Hinweiskarten (Testprofil)
  analysis-language.test.ts # Analysesprache: Vorbelegung, Reihenfolge, Ausgangswert, kein Vergleich über Sprachgrenzen
  syllables-<code>.test.ts  # Silbentabelle je Sprache
  english.test.ts, spanish.test.ts, italian.test.ts, dutch.test.ts, french.test.ts,
  portuguese.test.ts, polish.test.ts, czech.test.ts, russian.test.ts, swedish.test.ts, ukrainian.test.ts  # Profil je Sprache
  fixtures-<code>.test.ts   # Fixtures je Sprache
  fixture-suite.ts       # gemeinsamer Fixture-Test (fixtureSuite)
  fixtures/              # <code>/ mit Texten und Referenzwerten; texts.ts mit deutschen Beispieltexten
.github/workflows/deploy.yml  # Tests, Build, Veröffentlichung auf GitHub Pages
manifest.xml             # Entwicklerversion (localhost)
obsidian/                # Obsidian-Plugin (fertig gebündelt) und seine Installationsanleitung
docs/screenshots/        # Screenshots für README und Startseite
tools/                   # Werkzeuge für die Entwicklung (zwischenablage-probe.html)
```

`AnalysisResult` enthält mindestens: `language, sentences, words, syllables, letters, characters, avgSentenceLength, avgSyllablesPerWord, longWordShare, polysyllableShare, monosyllableShare, fourPlusSyllableWords, wordTypes, longestSentence` und `indices` (je Formel-ID des Sprachprofils `value`, `unclampedValue`, `traffic`; de: `fleschAmstad, wstf1, wstf2, wstf3, wstf4, lix`); für die Ursachen-Ansicht außerdem die längsten Sätze und die häufigsten langen Wörter. Anteile (`longWordShare`, `polysyllableShare`, `monosyllableShare`) sind Prozentwerte 0–100. `indices` ist `null`, wenn der Text keine Wörter enthält. Zur farbigen Darstellung liefert jeder Index `traffic` (`green` / `yellow` / `red`, `null` bei Formeln ohne Ampel); die Einordnungstexte liefert das Profil (`level`).

## Arbeitsweise

1. Änderungen an der Analyse zuerst in `src/analysis/` mit Tests umsetzen (ohne Word), danach die Anzeige.
2. Kleine, überprüfbare Schritte. Nach jeder Änderung `npm test`, `npm run lint` und `npx tsc --noEmit`; vor einer Veröffentlichung auch `npm run build`.
3. Bei Unsicherheit zu einer Formel oder einem Grenzwert: nachfragen statt raten, und die Quelle im Code angeben. Formeln mit Status `unverified` bleiben so, bis die Quelle geprüft ist.
4. Erwartungswerte in Tests (Silbentabellen, Fixtures) nur nach Rücksprache ändern.
5. CLAUDE.md, README und die Startseite (`src/site/start.ts`, bei Sprachen `src/site/content.ts`) bei neuen Funktionen oder Sprachen nachziehen.

## Befehle

```bash
npm install          # Abhängigkeiten
npm start            # Dev-Server + Word mit Sideloading starten
npm stop             # Sideloading beenden
npm run build        # Produktionsbuild
npm test             # Tests (Vitest)
npm run validate     # Manifest prüfen
npm run lint         # Linting
```

## Hinweise zu Office.js

- Immer `Word.run(async (context) => { … await context.sync(); })` verwenden; Eigenschaften vor dem Lesen mit `.load("text")` laden.
- Große Dokumente: Text über `body.text` in einem Rutsch lesen statt Absatz für Absatz synchronisieren.
- Fehler (z. B. Dokument gesperrt, keine Berechtigung) abfangen und verständlich im Task Pane anzeigen.
- Für die Ursachen-Ansicht und die Satz-Hervorhebung: `body.search()` hat eine Längenbegrenzung des Suchstrings (255 Zeichen) – bei langen Sätzen nur den Satzanfang suchen, ggf. über Absatz-Ranges lokalisieren.
- Ausgangswert für den Vorher-Nachher-Vergleich: `Office.context.document.settings.set(…)` + `saveAsync()`; die Einstellungen werden erst beim Speichern des Dokuments dauerhaft.

## Nicht-Ziele

- Kein zusammenfassender „Blabla-Score“: Die Stil-Hinweise bleiben einzelne, nachvollziehbare Kennzahlen.
- Keine Rechtschreib- oder Grammatikprüfung.
- Keine automatische Umformulierung von Texten.
- Keine Cloud-Anbindung, kein Login.
