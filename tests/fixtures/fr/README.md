# Test-Fixtures Französisch (fr)

Diese Dateien gehören nach `tests/fixtures/fr/`. Karten laut Roadmap: Flesch nach Kandel & Moles (unverified), Hinweis statt Klassenstufe, LIX.

| Datei | Inhalt |
|---|---|
| `simple.txt` | einfacher Text |
| `difficult.txt` | schwieriger Sachtext mit Sonderfällen |
| `readability-expected-fr.json` | erwartete Werte pro Text |
| `syllables-expected-fr.json` | Silbenzahl jedes vorkommenden Wortes (inkl. Abkürzungen), von Hand geprüft |

Die Texte sind eigens für diese Tests geschrieben; es gibt **keine veröffentlichten Referenzwerte**. Die Erwartungswerte stammen aus einer unabhängigen Referenzimplementierung (Python) nach den Regeln unten.

## Ergebnisse

| Text | sentences | words | syllables | avgSentenceLength | avgSyllablesPerWord | kandelMolesRaw | kandelMoles | lix |
|---|---|---|---|---|---|---|---|---|
| simple | 4 | 36 | 56 | 9,0 | 1,556 | 83,38 | 83,38 | 20,11 |
| difficult | 4 | 47 | 118 | 11,75 | 2,511 | 10,29 | 10,29 | 58,56 |

Bei Formeln mit Skala 0–100 steht der ungekürzte Wert im Feld `…Raw`, der begrenzte ohne Zusatz.

## Gemeinsame Zählregeln (wie de/en)

- Wort = Folge von Buchstaben (`\p{L}`); **Zahlen und Prozentzeichen sind keine Wörter**.
- Bindestrich zwischen Buchstaben verbindet zu einem Wort.
- Abkürzungen aus der Liste zählen als **1 Wort**; ihre Silbenzahl richtet sich nach der gesprochenen Form; ihr Punkt beendet keinen Satz.
- Buchstaben: nur Buchstaben (Punkte, Apostrophe, Bindestriche, Ziffern zählen nicht). Langes Wort = mehr als 6 Buchstaben.
- Satzende: `.` `!` `?` (ggf. mit schließendem Anführungszeichen), danach Leerraum (auch U+00A0/U+202F) und – nach optionalen öffnenden Zeichen wie `« „ “ ¿ ¡` – ein Großbuchstabe; oder Absatzende. Doppelpunkt und Semikolon trennen nicht.
- **Wörter mit 0 Silben sind erlaubt** (z. B. Präpositionen ohne Vokal, elidierte Artikel). Sie zählen als Wort. Die deutsche Regel „mindestens 1 Silbe“ gilt hier nicht. Feld: `zeroSyllableWords`.

## Abkürzungen (fr)

| Abkürzung | gesprochen | Silben |
|---|---|---|
| `M.` | monsieur | 2 |

## Sonderfälle in diesen Texten

- **Elision trennt**: `L'eau` = `l'` + `eau`; `qu'environ`, `d'adultes`, `l'affirment` ebenso. `l'`, `qu'`, `d'` haben **0 Silben**, zählen aber als Wort.
- **Ausnahme**: `aujourd'hui` ist ein Wort (Ausnahmeliste im Sprachprofil), 3 Silben.
- `Faut-il` = 1 Wort (Bindestrich verbindet), 2 Silben.
- **Schmales geschütztes Leerzeichen U+202F** vor `?` und `:` und innerhalb von `« »` (so wie Word es setzt). `… juridique ? Les …` = Satzgrenze.
- `Les spécialistes l'affirment : « Une phrase courte est une phrase respectée. »` = **1 Satz** (Doppelpunkt trennt nicht).
- `M.` (Monsieur) vor dem Namen beendet keinen Satz.

## Strittige oder auffällige Silbenzahlen

| Wort | Silben | Begründung |
|---|---|---|
| une, elle, phrase, plage | 2 | geschriebene Silben **mit** stummem End-e nach Konsonant (Konvention der Roadmap) |
| Marie, respectée, constitue | 2 / 3 / 3 | End-e nach Vokal zählt **nicht** |
| rentrent | 2 | stumme Verbendung -ent zählt als geschriebene Silbe |
| spécialistes | 4 | spé-cia-lis-tes |
| simplifier | 3 | sim-pli-fier |
| terminologie | 5 | ter-mi-no-lo-gie |

Bei Abweichungen gilt `syllables-expected-fr.json`. Erwartungswerte nicht ohne Rückfrage ändern.

## Hinweis

Die Kandel-Moles-Koeffizienten sind unverified. Falls die Originalarbeit gesprochene Silben zählt, ergäben sich mit dieser Konvention systematisch etwas niedrigere Werte. Bei einer späteren Korrektur der Formel bleiben die Zählwerte (Silben, Wörter, Sätze) gültig.

## Toleranzen

Zählwerte exakt, Indizes und Durchschnitte ±0,05.
