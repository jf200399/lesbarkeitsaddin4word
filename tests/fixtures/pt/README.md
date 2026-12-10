# Test-Fixtures Portugiesisch (pt)

Diese Dateien gehören nach `tests/fixtures/pt/`. Karten laut Roadmap: Flesch nach Martins (verified), Hinweis statt Klassenstufe, LIX.

| Datei | Inhalt |
|---|---|
| `simple.txt` | einfacher Text |
| `difficult.txt` | schwieriger Sachtext mit Sonderfällen |
| `readability-expected-pt.json` | erwartete Werte pro Text |
| `syllables-expected-pt.json` | Silbenzahl jedes vorkommenden Wortes (inkl. Abkürzungen), von Hand geprüft |

Die Texte sind eigens für diese Tests geschrieben; es gibt **keine veröffentlichten Referenzwerte**. Die Erwartungswerte stammen aus einer unabhängigen Referenzimplementierung (Python) nach den Regeln unten.

## Ergebnisse

| Text | sentences | words | syllables | avgSentenceLength | avgSyllablesPerWord | fleschMartinsRaw | fleschMartins | lix |
|---|---|---|---|---|---|---|---|---|
| simple | 4 | 29 | 52 | 7,25 | 1,793 | 89,78 | 89,78 | 14,15 |
| difficult | 3 | 39 | 103 | 13,0 | 2,641 | 12,21 | 12,21 | 66,85 |

Bei Formeln mit Skala 0–100 steht der ungekürzte Wert im Feld `…Raw`, der begrenzte ohne Zusatz.

## Gemeinsame Zählregeln (wie de/en)

- Wort = Folge von Buchstaben (`\p{L}`); **Zahlen und Prozentzeichen sind keine Wörter**.
- Bindestrich zwischen Buchstaben verbindet zu einem Wort.
- Abkürzungen aus der Liste zählen als **1 Wort**; ihre Silbenzahl richtet sich nach der gesprochenen Form; ihr Punkt beendet keinen Satz.
- Buchstaben: nur Buchstaben (Punkte, Apostrophe, Bindestriche, Ziffern zählen nicht). Langes Wort = mehr als 6 Buchstaben.
- Satzende: `.` `!` `?` (ggf. mit schließendem Anführungszeichen), danach Leerraum (auch U+00A0/U+202F) und – nach optionalen öffnenden Zeichen wie `« „ “ ¿ ¡` – ein Großbuchstabe; oder Absatzende. Doppelpunkt und Semikolon trennen nicht.
- **Wörter mit 0 Silben sind erlaubt** (z. B. Präpositionen ohne Vokal, elidierte Artikel). Sie zählen als Wort. Die deutsche Regel „mindestens 1 Silbe“ gilt hier nicht. Feld: `zeroSyllableWords`.

## Abkürzungen (pt)

| Abkürzung | gesprochen | Silben |
|---|---|---|
| `Dra.` | doutora | 3 |

## Sonderfälle in diesen Texten

- `Recomenda-se` = 1 Wort (Bindestrich verbindet), 5 Silben.
- `30%` und `2019` sind keine Wörter.
- `Dra.` vor dem Namen beendet keinen Satz.

## Strittige oder auffällige Silbenzahlen

| Wort | Silben | Begründung |
|---|---|---|
| compreensão | 4 | com-pre-en-são (ee = Hiatus) |
| continua | 4 | con-ti-nu-a (Verb) |
| rio, fria, dias | 2 | Hiatus |
| cidadãos | 3 | ci-da-dãos (ão = eine Silbe) |
| oficiais | 3 | o-fi-ciais |

Bei Abweichungen gilt `syllables-expected-pt.json`. Erwartungswerte nicht ohne Rückfrage ändern.

## Hinweis

Martins-Koeffizienten sind verified (Martins et al. 1996: englische Flesch-Formel + 42 Punkte); die Zählwerte bleiben bei einer späteren Formelkorrektur gültig.

## Toleranzen

Zählwerte exakt, Indizes und Durchschnitte ±0,05.
