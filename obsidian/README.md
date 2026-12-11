# Lesbarkeit für Obsidian – Installationsanleitung

Dec 11, 2026 · @Jan Fischbach

## Überblick und Voraussetzungen

Das Plugin „Lesbarkeit“ berechnet Lesbarkeitsindizes für eine ganze Notiz oder einen markierten Abschnitt und zeigt sie in einer Seitenleiste an. Zu jedem Wert gibt es die Formel und die Rohwerte. Unterstützt werden Texte auf Deutsch, Englisch, Französisch, Italienisch, Niederländisch, Polnisch, Portugiesisch, Russisch, Schwedisch, Spanisch, Tschechisch und Ukrainisch.

Alles wird lokal auf dem Rechner berechnet. Das Plugin verschickt keine Texte und braucht keine Internetverbindung.

Du brauchst:

- Obsidian für Windows oder macOS ab Version 1.8.7. Auf iPhone, iPad und Android läuft das Plugin derzeit nicht.
- Einen Tresor (Vault), in dem du das Plugin nutzen willst. Das Plugin wird je Tresor installiert.
- Die drei Plugin-Dateien aus dem nächsten Abschnitt.

## Was ist ein Obsidian-Plugin?

Ein Plugin ist ein JavaScript-Programm (`main.js`) mit Beschreibung (`manifest.json`) und Aussehen (`styles.css`). Obsidian lädt es beim Start aus dem Ordner `.obsidian/plugins` des Tresors und führt es aus. Es liegt ganz auf dem Rechner, funktioniert ohne Internet und aktualisiert sich nicht von selbst.

Ein Plugin läuft ohne Sandbox mit denselben Rechten wie Obsidian: Es kann alle Notizen lesen und ändern, auf Dateien des Rechners zugreifen, ins Internet verbinden und zusätzliche Programme installieren. Deshalb startet Obsidian im eingeschränkten Modus, und Plugins von Dritten laufen erst nach „Community-Plugins aktivieren“. Plugins im offiziellen Community-Verzeichnis prüft Obsidian automatisch auf Schadcode; dieses Plugin steht nicht darin und wird nicht geprüft. Wer es einschaltet, vertraut dem Autor.

Dieses Plugin rechnet nur lokal; `main.js` enthält keine Internetzugriffe und keine Internetadressen. Es ändert keine Notizen und schreibt nur seine Einstellungen in `data.json`.

Weiterlesen: [Plugin-Sicherheit](https://obsidian.md/de/help/plugin-security) (Obsidian-Hilfe) · [Community plugins](https://obsidian.md/help/community-plugins) · [Developer Documentation](https://docs.obsidian.md/Home) · Tutorial [Build a plugin](https://docs.obsidian.md/Plugins/Getting+started/Build+a+plugin)

## Lieferumfang

Das Plugin besteht aus einem Ordner `lesbarkeit` mit drei Dateien:

| Datei | Inhalt |
| --- | --- |
| `main.js` | das Programm |
| `manifest.json` | Name, Version und Kennung des Plugins |
| `styles.css` | das Aussehen der Seitenleiste |

Die Dateien kommen meist als ZIP-Datei. Entpacke sie so, dass am Ende ein Ordner `lesbarkeit` mit genau diesen drei Dateien entsteht. Der Ordner muss `lesbarkeit` heißen, ohne Versionsnummer oder Zusätze.

## Installation unter Windows

1. Obsidian öffnen und den Tresor auswählen, in dem du das Plugin nutzen willst.
2. Den Tresor-Ordner finden: Unten links auf den Tresor-Namen klicken, dann **Tresore verwalten** öffnen. Beim Tresor auf das Drei-Punkte-Menü und **Im Explorer anzeigen** klicken.
3. Im Tresor-Ordner den Ordner `.obsidian` öffnen, darin den Ordner `plugins`. Gibt es `plugins` noch nicht, lege ihn an (Rechtsklick → **Neu** → **Ordner**).
4. Den Ordner `lesbarkeit` mit den drei Dateien in `plugins` kopieren.

Der fertige Pfad sieht so aus:

```
C:\Users\<Name>\Documents\<Tresor>\.obsidian\plugins\lesbarkeit\main.js
```

Der Tresor kann auch an einem anderen Ort liegen. Wichtig ist nur der Teil ab `.obsidian`.

## Installation unter macOS

1. Obsidian öffnen und den Tresor auswählen, in dem du das Plugin nutzen willst.
2. Den Tresor-Ordner finden: Unten links auf den Tresor-Namen klicken, dann **Tresore verwalten** öffnen. Beim Tresor auf das Drei-Punkte-Menü und **Im Finder anzeigen** klicken.
3. Der Ordner `.obsidian` ist im Finder versteckt. Mit `Cmd + Umschalt + .` (Punkt) blendest du versteckte Ordner ein. Dieselbe Tastenkombination blendet sie wieder aus.
4. Den Ordner `.obsidian` öffnen, darin den Ordner `plugins`. Gibt es `plugins` noch nicht, lege ihn an (**Ablage** → **Neuer Ordner**).
5. Den Ordner `lesbarkeit` mit den drei Dateien in `plugins` kopieren.

Der fertige Pfad sieht so aus:

```
/Users/<Name>/Documents/<Tresor>/.obsidian/plugins/lesbarkeit/main.js
```

Alternative ohne versteckte Ordner: Im Finder **Gehe zu** → **Gehe zum Ordner …** (`Cmd + Umschalt + G`) wählen und den Pfad bis `.obsidian/plugins` eintippen.

## Plugin aktivieren

Dieser Schritt ist unter Windows und macOS gleich.

1. In Obsidian die **Einstellungen** öffnen (Zahnrad unten links).
2. Links **Community-Plugins** wählen.
3. Falls Community-Plugins noch ausgeschaltet sind: **Community-Plugins aktivieren** klicken. Obsidian weist darauf hin, dass Plugins von Dritten Zugriff auf den Tresor haben. Das ist der übliche Hinweis bei jedem Plugin, das nicht von Obsidian selbst stammt.
4. Unter **Installierte Plugins** auf das Symbol zum Neuladen klicken. Danach erscheint **Lesbarkeit** in der Liste.
5. Den Schalter neben **Lesbarkeit** einschalten.

Ist Obsidian während des Kopierens geöffnet und das Plugin taucht nicht auf, Obsidian einmal schließen und neu starten.

## Erste Schritte

1. Die Seitenleiste öffnen: über das Lesbarkeit-Symbol in der linken Leiste oder über die Befehlspalette (`Strg + P` unter Windows, `Cmd + P` auf dem Mac) und dort „Lesbarkeit“ eintippen.
2. Eine Notiz öffnen.
3. In der Seitenleiste den Bereich wählen: **Markierung** oder **Ganze Notiz**. Ist nichts markiert, wird die ganze Notiz analysiert.
4. Unter **Sprache des Textes** die Sprache der Notiz einstellen. Die Sprache wird nicht automatisch erkannt, und eine falsche Einstellung verfälscht die Werte.
5. Auf **Analysieren** klicken.

Die Seitenleiste zeigt dann die Indizes mit Einordnung und Ampel (leicht, mittel, schwer) sowie die Rohwerte. Die Option **Überschriften, Listen und Tabellen ausschließen** lässt nur den Fließtext zählen.

Darunter zeigt die Seitenleiste, wo etwas auffällt:

- **Wo fällt etwas auf?** listet die längsten Sätze und die häufigsten langen Wörter.
- **Stil-Hinweise** zeigen Nominalstil, Füllwörter und Passiv-Verdacht, jeweils aufklappbar mit Fundstellen.

Ein Klick auf einen Eintrag springt zur Stelle in der Notiz und markiert sie. Bei Wörtern springt jeder weitere Klick zur nächsten Fundstelle. Wurde die Notiz seit der Analyse geändert, bittet die Seitenleiste um eine neue Analyse.

Unter **Lange Sätze hervorheben** lassen sich alle Sätze ab einer Wortzahl (Standard 25) in der Notiz farbig hinterlegen. Das ist nur eine Anzeige im Editor; die Notiz selbst wird nicht verändert. **Hervorhebung entfernen** nimmt sie wieder weg.

Die Indizes messen nur Satz- und Wortlänge. Bei Texten unter 100 Wörtern sind sie wenig aussagekräftig; die Seitenleiste weist dann darauf hin.

## Aktualisieren und Entfernen

**Neue Version installieren:**

1. Obsidian schließen.
2. Im Ordner `.obsidian/plugins/lesbarkeit` die Dateien `main.js`, `manifest.json` und `styles.css` durch die neuen ersetzen.
3. Eine Datei `data.json` in diesem Ordner stehen lassen. Sie enthält deine Einstellungen und die je Notiz gewählte Sprache.
4. Obsidian wieder starten.

**Plugin entfernen:** In **Einstellungen → Community-Plugins** beim Plugin **Lesbarkeit** auf **Deinstallieren** klicken. Alternativ das Plugin ausschalten und den Ordner `lesbarkeit` löschen. Deine Notizen bleiben dabei unverändert.

## Probleme lösen

| Problem | Lösung |
| --- | --- |
| Lesbarkeit fehlt in der Plugin-Liste | Prüfen, ob die drei Dateien direkt in `plugins/lesbarkeit` liegen und nicht in einem weiteren Unterordner (z. B. `plugins/lesbarkeit/lesbarkeit`). Dann Obsidian neu starten. |
| Ordner `.obsidian` nicht zu sehen (Mac) | Im Finder `Cmd + Umschalt + .` drücken oder über **Gehe zum Ordner** gehen. |
| Plugin lässt sich nicht einschalten | Obsidian auf die neueste Version aktualisieren (mindestens 1.8.7). |
| Lesbarkeit-Symbol fehlt in der linken Leiste | Die Leiste ist ausgeblendet: unter **Einstellungen → Darstellung** die Menüleiste (Ribbon) einblenden. Oder die Seitenleiste über die Befehlspalette öffnen (`Strg + P` bzw. `Cmd + P`, dann „Lesbarkeit: Seitenleiste öffnen“). |
| Befehle oder Aussehen entsprechen nicht der neuen Version | Obsidian ganz schließen und neu starten. |
| Plugin nur in einem Tresor sichtbar | Plugins gelten je Tresor. Für jeden weiteren Tresor den Ordner `lesbarkeit` dort ebenfalls nach `.obsidian/plugins` kopieren. |
| Werte wirken unplausibel | Prüfen, ob unter **Sprache des Textes** die richtige Sprache eingestellt ist. |
