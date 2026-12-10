# Test-Fixtures Italienisch (it)

Diese Dateien gehören nach `tests/fixtures/it/`. Karten laut Roadmap: Flesch-Vacca, Gulpease, LIX.

| Datei | Inhalt |
|---|---|
| `simple.txt` | einfacher Text |
| `difficult.txt` | schwieriger Sachtext mit Sonderfällen |
| `readability-expected-it.json` | erwartete Werte pro Text |
| `syllables-expected-it.json` | Silbenzahl jedes vorkommenden Wortes (inkl. Abkürzungen), von Hand geprüft |

Die Texte sind eigens für diese Tests geschrieben; es gibt **keine veröffentlichten Referenzwerte**. Die Erwartungswerte stammen aus einer unabhängigen Referenzimplementierung (Python) nach den Regeln unten.

## Ergebnisse

| Text | sentences | words | syllables | avgSentenceLength | avgSyllablesPerWord | fleschVaccaRaw | fleschVacca | gulpease | lix |
|---|---|---|---|---|---|---|---|---|---|
| simple | 4 | 32 | 56 | 8,0 | 1,75 | 93,0 | 93,0 | 88,06 | 23,62 |
| difficult | 3 | 51 | 156 | 17,0 | 3,059 | 5,47 | 5,47 | 37,04 | 71,9 |

Bei Formeln mit Skala 0–100 steht der ungekürzte Wert im Feld `…Raw`, der begrenzte ohne Zusatz.

## Gemeinsame Zählregeln (wie de/en)

- Wort = Folge von Buchstaben (`\p{L}`); **Zahlen und Prozentzeichen sind keine Wörter**.
- Bindestrich zwischen Buchstaben verbindet zu einem Wort.
- Abkürzungen aus der Liste zählen als **1 Wort**; ihre Silbenzahl richtet sich nach der gesprochenen Form; ihr Punkt beendet keinen Satz.
- Buchstaben: nur Buchstaben (Punkte, Apostrophe, Bindestriche, Ziffern zählen nicht). Langes Wort = mehr als 6 Buchstaben.
- Satzende: `.` `!` `?` (ggf. mit schließendem Anführungszeichen), danach Leerraum (auch U+00A0/U+202F) und – nach optionalen öffnenden Zeichen wie `« „ “ ¿ ¡` – ein Großbuchstabe; oder Absatzende. Doppelpunkt und Semikolon trennen nicht.
- **Wörter mit 0 Silben sind erlaubt** (z. B. Präpositionen ohne Vokal, elidierte Artikel). Sie zählen als Wort. Die deutsche Regel „mindestens 1 Silbe“ gilt hier nicht. Feld: `zeroSyllableWords`.

## Abkürzungen (it)

| Abkürzung | gesprochen | Silben |
|---|---|---|
| `dott.` | dottore | 3 |
| `ecc.` | eccetera | 4 |

## Sonderfälle in diesen Texten

- **Elision trennt**: `L'acqua` = 2 Wörter (`l'` + `acqua`), `un'indagine` = `un'` + `indagine`, `dell'amministrazione` = `dell'` + `amministrazione`.
- Elidierte Formen haben so viele Silben wie Vokalgruppen: `l'` = **0**, `un'` = 1, `dell'` = 1. Wörter mit 0 Silben zählen trotzdem als Wort.
- `dott.` vor dem Namen beendet keinen Satz; `ecc.,` mitten im Satz ebenfalls nicht.
- Gulpease rechnet mit Buchstaben, nicht mit Silben; Apostrophe zählen nicht als Buchstaben.

## Strittige oder auffällige Silbenzahlen

| Wort | Silben | Begründung |
|---|---|---|
| terminologia | 6 | ter-mi-no-lo-gì-a (betontes i, Hiatus) |
| erroneamente | 6 | er-ro-ne-a-men-te |
| necessario | 4 | ne-ces-sà-rio (unbetontes io = Diphthong) |
| spiaggia | 2 | spiag-gia (gi = ein Laut) |
| lui, poi, dei | 1 | Diphthong |

Bei Abweichungen gilt `syllables-expected-it.json`. Erwartungswerte nicht ohne Rückfrage ändern.

## Hinweis

Gulpease-Interpretationsskala ist laut Roadmap noch unverified; die Formel selbst ist geprüft.

## Toleranzen

Zählwerte exakt, Indizes und Durchschnitte ±0,05.
