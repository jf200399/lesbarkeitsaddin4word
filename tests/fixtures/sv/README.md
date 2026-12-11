# Test-Fixtures Schwedisch (sv)

Diese Dateien gehören nach `tests/fixtures/sv/`. Karten: Hinweis statt Flesch, Hinweis statt Klassenstufe, LIX (Hauptmaß, schwedische Einordnung); Details: OVIX.

| Datei | Inhalt |
|---|---|
| `simple.txt` | einfacher Text |
| `difficult.txt` | schwieriger Sachtext mit Sonderfällen |
| `readability-expected-sv.json` | erwartete Werte pro Text |
| `syllables-expected-sv.json` | Silbenzahl jedes vorkommenden Wortes (inkl. Abkürzungen), von Hand geprüft |

Die Texte sind eigens für diese Tests geschrieben; es gibt **keine veröffentlichten Referenzwerte**. Die Werte stammen aus einer unabhängigen Referenzimplementierung (Python); jede Silbenzahl ist von Hand geprüft und zusätzlich gegen die Vokalregel gegengezählt.

## Ergebnisse

| Text | sentences | words | syllables | avgSentenceLength | avgSyllablesPerWord | lix | types | ovix |
|---|---|---|---|---|---|---|---|---|
| simple | 4 | 29 | 39 | 7,25 | 1,345 | 14,15 | 26 | 105,51 |
| difficult | 5 | 50 | 108 | 10,0 | 2,16 | 40,0 | 44 | 121,66 |

## Gemeinsame Zählregeln

Wie in den übrigen Sprachen: Zahlen sind keine Wörter; Bindestrich verbindet; Abkürzungen aus der Liste = 1 Wort mit fester Silbenzahl (gesprochene Langform); nur Buchstaben zählen als Buchstaben; langes Wort = mehr als 6 Buchstaben; Wörter mit 0 Silben sind erlaubt. Satzende wie bisher, mit den neuen Regeln: **nachgestellte** Abkürzungen beenden einen Satz, wenn ein Großbuchstabe folgt; **Initialen** (einzelner Großbuchstabe mit Punkt) beenden keinen Satz.

## Silben

Silben = Vokalbuchstaben (a e i o u y å ä ö), mit zwei Ausnahmen:
- `io` in den Endungen -tion/-sion zählt als **eine** Silbe: `information` = in-for-ma-tion = 4.
- `au` und `eu` in Lehnwörtern zählen als **eine** Silbe: `Europa` = Eu-ro-pa = 3.
- Sonst bilden zwei Vokale nebeneinander zwei Silben: `realistiskt` = re-a-lis-tiskt = 4.

## Abkürzungen (sv)

| Abkürzung | gesprochen | Silben | Klasse |
|---|---|---|---|
| `Dr.` | doktor | 2 | vorangestellt |
| `t.ex.` | till exempel | 4 | – |
| `osv.` | och så vidare | 5 | nachgestellt |

Weitere Vorschläge (nicht in den Texten): bl.a. = bland annat 3, dvs. = det vill säga 4, etc. = etcetera 4 (nachgestellt), ca = circa 2, kr = kronor 2, nr = nummer 2.

## Sonderfälle in diesen Texten

- `osv.` (och så vidare) ist **nachgestellt**: `… förkortningar osv. Är det realistiskt?` = Satzgrenze. `t.ex.` mitten im Satz beendet keinen Satz.
- `Dr.` vor dem Namen ist vorangestellt und beendet keinen Satz.
- `1,5` und `2022` sind keine Wörter.
- Der schwierige Text hat **LIX = 40,00 genau auf einer Grenze**. Er testet die Regel „ab Untergrenze“: 40 gehört zur Stufe 40–50 (gelb).

## Hinweise

**OVIX** (Ordvariationsindex) misst die Wortvielfalt: ln(Wörter) / ln(2 − ln(verschiedene Wörter)/ln(Wörter)). Verschiedene Wörter = ohne Groß-/Kleinschreibung gezählt; Abkürzungen zählen als eigenes Wort. Die Formel bitte vor dem Einbau gegen eine Quelle prüfen (Status: zu prüfen). OVIX hängt stark von der Textlänge ab und ist bei kurzen Texten wenig aussagekräftig; die Werte hier dienen nur dem Test der Rechnung. Werden alle Wörter nur einmal verwendet, ist OVIX nicht definiert (Division durch 0) – dann keinen Wert anzeigen.

LIX-Einordnung für Schwedisch (nach Björnsson, in der Literatur leicht unterschiedlich angegeben): unter 30 sehr leicht (Kinderbücher), 30–40 leicht (Belletristik), 40–50 mittel (Zeitungstexte), 50–60 schwer (Sach- und Behördentexte), ab 60 sehr schwer (Fachtexte). Ampel wie bei allen Sprachen: grün < 40, gelb 40 bis < 50, rot ≥ 50.

## Toleranzen

Zählwerte exakt, Indizes und Durchschnitte ±0,05. Bei Abweichungen gilt `syllables-expected-sv.json`; Erwartungswerte nicht ohne Rückfrage ändern.
