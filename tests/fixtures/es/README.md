# Test-Fixtures Spanisch (es)

Diese Dateien gehören nach `tests/fixtures/es/`. Karten laut Roadmap: Flesch-Szigriszt (INFLESZ-Skala), Crawford, LIX.

| Datei | Inhalt |
|---|---|
| `simple.txt` | einfacher Text |
| `difficult.txt` | schwieriger Sachtext mit Sonderfällen |
| `readability-expected-es.json` | erwartete Werte pro Text |
| `syllables-expected-es.json` | Silbenzahl jedes vorkommenden Wortes (inkl. Abkürzungen), von Hand geprüft |

Die Texte sind eigens für diese Tests geschrieben; es gibt **keine veröffentlichten Referenzwerte**. Die Erwartungswerte stammen aus einer unabhängigen Referenzimplementierung (Python) nach den Regeln unten.

## Ergebnisse

| Text | sentences | words | syllables | avgSentenceLength | avgSyllablesPerWord | fleschSzigrisztRaw | fleschSzigriszt | crawford | lix |
|---|---|---|---|---|---|---|---|---|---|
| simple | 5 | 29 | 52 | 5,8 | 1,793 | 89,32 | 89,32 | 1,84 | 12,7 |
| difficult | 4 | 57 | 160 | 14,25 | 2,807 | 17,71 | 17,71 | 8,91 | 58,11 |

Bei Formeln mit Skala 0–100 steht der ungekürzte Wert im Feld `…Raw`, der begrenzte ohne Zusatz.

## Gemeinsame Zählregeln (wie de/en)

- Wort = Folge von Buchstaben (`\p{L}`); **Zahlen und Prozentzeichen sind keine Wörter**.
- Bindestrich zwischen Buchstaben verbindet zu einem Wort.
- Abkürzungen aus der Liste zählen als **1 Wort**; ihre Silbenzahl richtet sich nach der gesprochenen Form; ihr Punkt beendet keinen Satz.
- Buchstaben: nur Buchstaben (Punkte, Apostrophe, Bindestriche, Ziffern zählen nicht). Langes Wort = mehr als 6 Buchstaben.
- Satzende: `.` `!` `?` (ggf. mit schließendem Anführungszeichen), danach Leerraum (auch U+00A0/U+202F) und – nach optionalen öffnenden Zeichen wie `« „ “ ¿ ¡` – ein Großbuchstabe; oder Absatzende. Doppelpunkt und Semikolon trennen nicht.
- **Wörter mit 0 Silben sind erlaubt** (z. B. Präpositionen ohne Vokal, elidierte Artikel). Sie zählen als Wort. Die deutsche Regel „mindestens 1 Silbe“ gilt hier nicht. Feld: `zeroSyllableWords`.

## Abkürzungen (es)

| Abkürzung | gesprochen | Silben |
|---|---|---|
| `Sra.` | señora | 3 |
| `etc.` | etcétera | 4 |

## Sonderfälle in diesen Texten

- Fragen und Ausrufe mit **¿ ¡** am Satzanfang: `¿Quieres venir mañana?` und `¡Claro que sí!` sind eigene Sätze.
- `«La claridad es una obligación democrática», afirmó.` = **1 Satz** (nach dem Anführungszeichen geht es mit Komma und Kleinbuchstabe weiter).
- `40 %` und `2023` sind keine Wörter.
- `etc.,` mitten im Satz beendet keinen Satz.

## Strittige oder auffällige Silbenzahlen

| Wort | Silben | Begründung |
|---|---|---|
| día, río, fría | 2 | Hiatus durch Akzent: dí-a, rí-o |
| ciudadanos | 4 | ciu-da-da-nos (iu = Diphthong) |
| conclusiones, oraciones | 4 | -sio-, -cio- = Diphthong |
| García | 3 | Gar-cí-a |

Bei Abweichungen gilt `syllables-expected-es.json`. Erwartungswerte nicht ohne Rückfrage ändern.

## Hinweis

Crawford ist an Grundschultexten kalibriert; beim schwierigen Text (8,91 Schuljahre) liegt der Wert außerhalb dieses Bereichs. Die Formel trotzdem exakt berechnen, die Oberfläche zeigt ihn ohne Ampel.

## Toleranzen

Zählwerte exakt, Indizes und Durchschnitte ±0,05.
