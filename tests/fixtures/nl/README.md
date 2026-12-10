# Test-Fixtures Niederländisch (nl)

Diese Dateien gehören nach `tests/fixtures/nl/`. Karten laut Roadmap: Flesch-Douma, (Details: Brouwer), LIX.

| Datei | Inhalt |
|---|---|
| `simple.txt` | einfacher Text |
| `difficult.txt` | schwieriger Sachtext mit Sonderfällen |
| `readability-expected-nl.json` | erwartete Werte pro Text |
| `syllables-expected-nl.json` | Silbenzahl jedes vorkommenden Wortes (inkl. Abkürzungen), von Hand geprüft |

Die Texte sind eigens für diese Tests geschrieben; es gibt **keine veröffentlichten Referenzwerte**. Die Erwartungswerte stammen aus einer unabhängigen Referenzimplementierung (Python) nach den Regeln unten.

## Ergebnisse

| Text | sentences | words | syllables | avgSentenceLength | avgSyllablesPerWord | fleschDoumaRaw | fleschDouma | brouwer | lix |
|---|---|---|---|---|---|---|---|---|---|
| simple | 4 | 35 | 42 | 8,75 | 1,2 | 106,3 | 100 | 97,1 | 14,46 |
| difficult | 6 | 51 | 105 | 8,5 | 2,059 | 40,41 | 40,41 | 40,06 | 43,79 |

Bei Formeln mit Skala 0–100 steht der ungekürzte Wert im Feld `…Raw`, der begrenzte ohne Zusatz.

## Gemeinsame Zählregeln (wie de/en)

- Wort = Folge von Buchstaben (`\p{L}`); **Zahlen und Prozentzeichen sind keine Wörter**.
- Bindestrich zwischen Buchstaben verbindet zu einem Wort.
- Abkürzungen aus der Liste zählen als **1 Wort**; ihre Silbenzahl richtet sich nach der gesprochenen Form; ihr Punkt beendet keinen Satz.
- Buchstaben: nur Buchstaben (Punkte, Apostrophe, Bindestriche, Ziffern zählen nicht). Langes Wort = mehr als 6 Buchstaben.
- Satzende: `.` `!` `?` (ggf. mit schließendem Anführungszeichen), danach Leerraum (auch U+00A0/U+202F) und – nach optionalen öffnenden Zeichen wie `« „ “ ¿ ¡` – ein Großbuchstabe; oder Absatzende. Doppelpunkt und Semikolon trennen nicht.
- **Wörter mit 0 Silben sind erlaubt** (z. B. Präpositionen ohne Vokal, elidierte Artikel). Sie zählen als Wort. Die deutsche Regel „mindestens 1 Silbe“ gilt hier nicht. Feld: `zeroSyllableWords`.

## Abkürzungen (nl)

| Abkürzung | gesprochen | Silben |
|---|---|---|
| `dr.` | dokter | 2 |
| `bijv.` | bijvoorbeeld | 3 |

## Sonderfälle in diesen Texten

- `dr.` (kleingeschrieben) vor dem Namen `De Vries` beendet keinen Satz; ebenso `bijv.`.
- `2,5` und `2021` sind keine Wörter.
- **Apostroph gehört zum Wort**: `auto's` = 1 Wort, 2 Silben.
- **Trema** trennt Silben: `België` = Bel-gi-ë = 3.

## Strittige oder auffällige Silbenzahlen

| Wort | Silben | Begründung |
|---|---|---|
| moeite | 2 | moei-te (oei = eine Silbe) |
| overheidsbrieven | 5 | o-ver-heids-brie-ven (korrigiert, vorher fälschlich 4) |
| realistisch | 4 | re-a-lis-tisch |
| ministerie | 4 | mi-nis-te-rie |

Bei Abweichungen gilt `syllables-expected-nl.json`. Erwartungswerte nicht ohne Rückfrage ändern.

## Hinweis

Der einfache Text liegt mit Flesch-Douma 106,3 über 100 und testet die Begrenzung.

## Toleranzen

Zählwerte exakt, Indizes und Durchschnitte ±0,05.
