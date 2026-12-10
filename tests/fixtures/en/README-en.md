# Englische Test-Fixtures

Diese Dateien gehören nach `tests/fixtures/en/`.

| Datei | Inhalt |
|---|---|
| `simple.txt` | Einfacher Erzähltext, 6 Sätze, viele Verben auf -ed |
| `difficult.txt` | Schwieriger Sachtext, 4 Sätze, viele mehrsilbige Wörter, enthält „e.g.“ und „i.e.“ |
| `special-cases.txt` | Sonderfälle: Dr., Mr., U.S., p.m., Zahlen, Datumsangabe, wörtliche Rede mit Fragezeichen, Ausrufesatz, Bindestrichwort, Genitiv-Apostroph, Wörter auf -es und -ed |
| `readability-expected-en.json` | Erwartete Werte pro Text |
| `syllables-expected-en.json` | Silbenzahl aller 125 vorkommenden Wörter, von Hand nach Wörterbuchtrennung geprüft |

Die Texte sind eigens für diese Tests geschrieben. Es gibt dafür **keine veröffentlichten Referenzwerte**. Die Erwartungswerte stammen aus einer unabhängigen Referenzimplementierung nach den Regeln unten, jede Silbenzahl ist einzeln geprüft.

## Ergebnisse auf einen Blick

| Text | Sätze | Wörter | Silben | Flesch (roh → begrenzt) | Flesch-Kincaid | LIX | Coleman-Liau | ARI |
|---|---|---|---|---|---|---|---|---|
| simple | 6 | 49 | 54 | 105,31 → 100 | 0,60 | 16,33 | 3,74 | 1,20 |
| difficult | 4 | 63 | 164 | −29,38 → 0 | 21,27 | 74,48 | 24,79 | 20,46 |
| special-cases | 5 | 41 | 57 | 80,90 | 4,01 | 22,83 | 5,54 | 2,66 |

`simple` und `difficult` liegen bewusst außerhalb der Flesch-Skala und testen damit die Begrenzung auf 0–100.

## Zählregeln (Englisch)

**Wörter**
- Wort = Folge von Buchstaben; Apostroph oder Bindestrich zwischen Buchstaben gehört zum Wort: `Brown's` = 1 Wort, `well-known` = 1 Wort.
- **Zahlen sind keine Wörter**: `March 3, 2024` = 1 Wort; `25 boxes` = 1 Wort.
- **Abkürzungen aus der Liste zählen als je 1 Wort**, auch wenn sie Punkte enthalten: `e.g.` = 1 Wort (nicht „e“ + „g“), `U.S.` = 1 Wort.
- Abkürzungsliste (Groß-/Kleinschreibung beachten): `Dr. Mr. Mrs. Ms. e.g. i.e. etc. U.S. p.m. a.m.`

**Silben von Abkürzungen** (gesprochene Form):

| Abkürzung | Silben | gesprochen |
|---|---|---|
| Dr. | 2 | doc-tor |
| Mr. | 2 | mis-ter |
| e.g. | 2 | e-g (Buchstaben) |
| i.e. | 2 | i-e (Buchstaben) |
| U.S. | 2 | U-S (Buchstaben) |
| p.m. | 2 | p-m (Buchstaben) |

Mrs., Ms., etc. und a.m. kommen in den Texten nicht vor. Vorschlag: Mrs. = 2, Ms. = 1, etc. = 4 (et cet-er-a), a.m. = 2.

**Buchstaben**: nur Buchstaben zählen; bei Abkürzungen ohne Punkte (`U.S.` = 2 Buchstaben). Langes Wort = mehr als 6 Buchstaben. ARI rechnet hier ebenfalls nur mit Buchstaben (Ziffern zählen nicht).

**Sätze**
- Satzende: `.`, `!`, `?`, ggf. gefolgt von schließendem Anführungszeichen, danach Leerraum und Großbuchstabe (ggf. mit öffnendem Anführungszeichen davor) – oder Absatzende.
- **Punkt einer Abkürzung beendet keinen Satz**: `Dr. Jones` bleibt ein Satz.
- Satzende nach einer Zahl zählt normal: `… March 3, 2024. She studies …` = 2 Sätze.
- Wörtliche Rede: `“Who mailed these?” she asked.` = **1 Satz**, weil nach dem Fragezeichen kleingeschrieben weitergeht.
- Die Wortzahl jedes Satzes steht in `sentenceWordCounts`.

## Strittige Silbenzahlen

Ein paar Wörter werden unterschiedlich ausgesprochen. Festgelegt ist die Wörterbuchtrennung:

| Wort | Silben | Anmerkung |
|---|---|---|
| average | 3 | av-er-age (gesprochen oft 2) |
| everyone | 3 | ev-ery-one |
| general | 3 | gen-er-al |
| require | 2 | re-quire |
| ideas | 3 | i-de-as |
| systematically | 6 | sys-tem-at-i-cal-ly |

Bei Abweichungen gilt `syllables-expected-en.json`. Bitte nicht die Erwartungswerte anpassen, sondern Rückfrage.

## Toleranzen

- Zählwerte: exakt.
- Indizes und Durchschnitte: ±0,05.
