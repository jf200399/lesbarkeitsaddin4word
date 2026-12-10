# Test-Fixtures Polnisch (pl)

Diese Dateien gehören nach `tests/fixtures/pl/`. Karten laut Roadmap: Hinweis statt Flesch, FOG-PL (verified), LIX.

| Datei | Inhalt |
|---|---|
| `simple.txt` | einfacher Text |
| `difficult.txt` | schwieriger Sachtext mit Sonderfällen |
| `readability-expected-pl.json` | erwartete Werte pro Text |
| `syllables-expected-pl.json` | Silbenzahl jedes vorkommenden Wortes (inkl. Abkürzungen), von Hand geprüft |

Die Texte sind eigens für diese Tests geschrieben; es gibt **keine veröffentlichten Referenzwerte**. Die Erwartungswerte stammen aus einer unabhängigen Referenzimplementierung (Python) nach den Regeln unten.

## Ergebnisse

| Text | sentences | words | syllables | avgSentenceLength | avgSyllablesPerWord | fogPL | lix |
|---|---|---|---|---|---|---|---|
| simple | 4 | 25 | 44 | 6,25 | 1,76 | 2,5 | 26,25 |
| difficult | 4 | 34 | 105 | 8,5 | 3,088 | 19,87 | 70,26 |

Bei Formeln mit Skala 0–100 steht der ungekürzte Wert im Feld `…Raw`, der begrenzte ohne Zusatz.

## Gemeinsame Zählregeln (wie de/en)

- Wort = Folge von Buchstaben (`\p{L}`); **Zahlen und Prozentzeichen sind keine Wörter**.
- Bindestrich zwischen Buchstaben verbindet zu einem Wort.
- Abkürzungen aus der Liste zählen als **1 Wort**; ihre Silbenzahl richtet sich nach der gesprochenen Form; ihr Punkt beendet keinen Satz.
- Buchstaben: nur Buchstaben (Punkte, Apostrophe, Bindestriche, Ziffern zählen nicht). Langes Wort = mehr als 6 Buchstaben.
- Satzende: `.` `!` `?` (ggf. mit schließendem Anführungszeichen), danach Leerraum (auch U+00A0/U+202F) und – nach optionalen öffnenden Zeichen wie `« „ “ ¿ ¡` – ein Großbuchstabe; oder Absatzende. Doppelpunkt und Semikolon trennen nicht.
- **Wörter mit 0 Silben sind erlaubt** (z. B. Präpositionen ohne Vokal, elidierte Artikel). Sie zählen als Wort. Die deutsche Regel „mindestens 1 Silbe“ gilt hier nicht. Feld: `zeroSyllableWords`.

## Abkürzungen (pl)

| Abkürzung | gesprochen | Silben |
|---|---|---|
| `prof.` | profesora | 4 |
| `r.` | roku | 2 |
| `np.` | na przykład | 3 |

## Sonderfälle in diesen Texten

- Die Präpositionen `w` und `z` haben **0 Silben**, zählen aber als Wort.
- `i` vor Vokal ist kein eigener Silbenkern: `mieszka` = 2, `śniadanie` = 3, `codziennie` = 3.
- `prof.` vor dem Namen beendet keinen Satz; `r.` (roku) nach einer Zahl und `np.` ebenfalls nicht.
- `np.` = 1 Wort, Silben nach gesprochener Form „na przykład“ = 3.
- FOG-PL: „schwer“ = mindestens 4 Silben (Feld `wordsWith4PlusSyllables`). Bekannte Abweichung: Original zählt Grundformen und lässt Eigennamen und Konjunktionen weg; hier werden die Wortformen im Text gezählt.

## Strittige oder auffällige Silbenzahlen

| Wort | Silben | Begründung |
|---|---|---|
| przeprowadzono | 5 | prze-pro-wa-dzo-no |
| obywatelami | 6 | o-by-wa-te-la-mi |
| komunikację | 5 | ko-mu-ni-ka-cję |
| zrozumiałość | 4 | zro-zu-mia-łość |

Bei Abweichungen gilt `syllables-expected-pl.json`. Erwartungswerte nicht ohne Rückfrage ändern.

## Toleranzen

Zählwerte exakt, Indizes und Durchschnitte ±0,05.
