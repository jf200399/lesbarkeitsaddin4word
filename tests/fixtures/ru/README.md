# Test-Fixtures Russisch (ru)

Diese Dateien gehören nach `tests/fixtures/ru/`. Karten laut Roadmap: Flesch nach Oborneva, Hinweis statt Klassenstufe, LIX.

| Datei | Inhalt |
|---|---|
| `simple.txt` | einfacher Text |
| `difficult.txt` | schwieriger Sachtext mit Sonderfällen |
| `readability-expected-ru.json` | erwartete Werte pro Text |
| `syllables-expected-ru.json` | Silbenzahl jedes vorkommenden Wortes (inkl. Abkürzungen), von Hand geprüft |

Die Texte sind eigens für diese Tests geschrieben; es gibt **keine veröffentlichten Referenzwerte**. Die Erwartungswerte stammen aus einer unabhängigen Referenzimplementierung (Python) nach den Regeln unten.

## Ergebnisse

| Text | sentences | words | syllables | avgSentenceLength | avgSyllablesPerWord | fleschObornevaRaw | fleschOborneva | lix |
|---|---|---|---|---|---|---|---|---|
| simple | 4 | 22 | 47 | 5,5 | 2,136 | 71,29 | 71,29 | 23,68 |
| difficult | 4 | 30 | 91 | 7,5 | 3,033 | 14,78 | 14,78 | 64,17 |

Bei Formeln mit Skala 0–100 steht der ungekürzte Wert im Feld `…Raw`, der begrenzte ohne Zusatz.

## Gemeinsame Zählregeln (wie de/en)

- Wort = Folge von Buchstaben (`\p{L}`); **Zahlen und Prozentzeichen sind keine Wörter**.
- Bindestrich zwischen Buchstaben verbindet zu einem Wort.
- Abkürzungen aus der Liste zählen als **1 Wort**; ihre Silbenzahl richtet sich nach der gesprochenen Form; ihr Punkt beendet keinen Satz.
- Buchstaben: nur Buchstaben (Punkte, Apostrophe, Bindestriche, Ziffern zählen nicht). Langes Wort = mehr als 6 Buchstaben.
- Satzende: `.` `!` `?` (ggf. mit schließendem Anführungszeichen), danach Leerraum (auch U+00A0/U+202F) und – nach optionalen öffnenden Zeichen wie `« „ “ ¿ ¡` – ein Großbuchstabe; oder Absatzende. Doppelpunkt und Semikolon trennen nicht.
- **Wörter mit 0 Silben sind erlaubt** (z. B. Präpositionen ohne Vokal, elidierte Artikel). Sie zählen als Wort. Die deutsche Regel „mindestens 1 Silbe“ gilt hier nicht. Feld: `zeroSyllableWords`.

## Abkürzungen (ru)

| Abkürzung | gesprochen | Silben |
|---|---|---|
| `проф.` | профессора | 4 |
| `г.` | года | 2 |

## Sonderfälle in diesen Texten

- Silben = Anzahl der Vokalbuchstaben (а е ё и о у ы э ю я).
- Die Präpositionen `в` und `с` haben **0 Silben**, zählen aber als Wort.
- `проф.` vor dem großgeschriebenen Namen beendet keinen Satz; `г.` (года) nach der Zahl ebenfalls nicht.
- `«Нужно писать проще», — считает эксперт.` = **1 Satz**.
- Satzanfang wird über Großbuchstaben erkannt – das muss für Kyrillisch funktionieren (`\p{Lu}`).

## Strittige oder auffällige Silbenzahlen

| Wort | Silben | Begründung |
|---|---|---|
| – | – | keine strittigen Fälle |

Bei Abweichungen gilt `syllables-expected-ru.json`. Erwartungswerte nicht ohne Rückfrage ändern.

## Toleranzen

Zählwerte exakt, Indizes und Durchschnitte ±0,05.
