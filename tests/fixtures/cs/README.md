# Test-Fixtures Tschechisch (cs)

Diese Dateien gehören nach `tests/fixtures/cs/`. Karten laut Roadmap: Flesch nach Bendová, Hinweis statt Klassenstufe, LIX.

| Datei | Inhalt |
|---|---|
| `simple.txt` | einfacher Text |
| `difficult.txt` | schwieriger Sachtext mit Sonderfällen |
| `readability-expected-cs.json` | erwartete Werte pro Text |
| `syllables-expected-cs.json` | Silbenzahl jedes vorkommenden Wortes (inkl. Abkürzungen), von Hand geprüft |

Die Texte sind eigens für diese Tests geschrieben; es gibt **keine veröffentlichten Referenzwerte**. Die Erwartungswerte stammen aus einer unabhängigen Referenzimplementierung (Python) nach den Regeln unten.

## Ergebnisse

| Text | sentences | words | syllables | avgSentenceLength | avgSyllablesPerWord | fleschBendovaRaw | fleschBendova | lix |
|---|---|---|---|---|---|---|---|---|
| simple | 4 | 27 | 41 | 6,75 | 1,519 | 98,63 | 98,63 | 14,16 |
| difficult | 4 | 39 | 94 | 9,75 | 2,41 | 36,42 | 36,42 | 45,65 |

Bei Formeln mit Skala 0–100 steht der ungekürzte Wert im Feld `…Raw`, der begrenzte ohne Zusatz.

## Gemeinsame Zählregeln (wie de/en)

- Wort = Folge von Buchstaben (`\p{L}`); **Zahlen und Prozentzeichen sind keine Wörter**.
- Bindestrich zwischen Buchstaben verbindet zu einem Wort.
- Abkürzungen aus der Liste zählen als **1 Wort**; ihre Silbenzahl richtet sich nach der gesprochenen Form; ihr Punkt beendet keinen Satz.
- Buchstaben: nur Buchstaben (Punkte, Apostrophe, Bindestriche, Ziffern zählen nicht). Langes Wort = mehr als 6 Buchstaben.
- Satzende: `.` `!` `?` (ggf. mit schließendem Anführungszeichen), danach Leerraum (auch U+00A0/U+202F) und – nach optionalen öffnenden Zeichen wie `« „ “ ¿ ¡` – ein Großbuchstabe; oder Absatzende. Doppelpunkt und Semikolon trennen nicht.
- **Wörter mit 0 Silben sind erlaubt** (z. B. Präpositionen ohne Vokal, elidierte Artikel). Sie zählen als Wort. Die deutsche Regel „mindestens 1 Silbe“ gilt hier nicht. Feld: `zeroSyllableWords`.

## Abkürzungen (cs)

| Abkürzung | gesprochen | Silben |
|---|---|---|
| `tzv.` | takzvané | 4 |
| `např.` | například | 3 |

## Sonderfälle in diesen Texten

- Die Präpositionen `v`, `k`, `s` haben **0 Silben**, zählen aber als Wort.
- **Silbisches r/l**: `vlk` = 1, `Brně` = 2 (Br-ně).
- **Ausnahme**: `proběhl` = **2** (pro-běhl). Eine starre Regel „l am Wortende nach Konsonant ist Silbenkern“ ergäbe 3. Die Silbenzählung braucht hier eine Ausnahme bzw. Feinregel (Partizipformen auf -hl, -kl usw.).
- `jsou` = 1 (ou = Diphthong).
- `tzv.` vor dem großgeschriebenen `Evropské` beendet keinen Satz; `např.` ebenso nicht.

## Strittige oder auffällige Silbenzahlen

| Wort | Silben | Begründung |
|---|---|---|
| seniory | 4 | se-ni-o-ry (Hiatus) |
| nejsrozumitelnější | 7 | nej-sro-zu-mi-tel-něj-ší |
| například | 3 | na-pří-klad |

Bei Abweichungen gilt `syllables-expected-cs.json`. Erwartungswerte nicht ohne Rückfrage ändern.

## Toleranzen

Zählwerte exakt, Indizes und Durchschnitte ±0,05.
