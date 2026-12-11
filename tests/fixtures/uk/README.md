# Test-Fixtures Ukrainisch (uk)

Diese Dateien gehören nach `tests/fixtures/uk/`. Karten: Hinweis statt Flesch, Hinweis statt Klassenstufe, LIX.

| Datei | Inhalt |
|---|---|
| `simple.txt` | einfacher Text |
| `difficult.txt` | schwieriger Sachtext mit Sonderfällen |
| `readability-expected-uk.json` | erwartete Werte pro Text |
| `syllables-expected-uk.json` | Silbenzahl jedes vorkommenden Wortes (inkl. Abkürzungen), von Hand geprüft |

Die Texte sind eigens für diese Tests geschrieben; es gibt **keine veröffentlichten Referenzwerte**. Die Werte stammen aus einer unabhängigen Referenzimplementierung (Python); jede Silbenzahl ist von Hand geprüft und zusätzlich gegen die Vokalregel gegengezählt.

## Ergebnisse

| Text | sentences | words | syllables | avgSentenceLength | avgSyllablesPerWord | lix |
|---|---|---|---|---|---|---|
| simple | 4 | 22 | 52 | 5,5 | 2,364 | 32,77 |
| difficult | 4 | 37 | 108 | 9,25 | 2,919 | 66,01 |

## Gemeinsame Zählregeln

Wie in den übrigen Sprachen: Zahlen sind keine Wörter; Bindestrich verbindet; Abkürzungen aus der Liste = 1 Wort mit fester Silbenzahl (gesprochene Langform); nur Buchstaben zählen als Buchstaben; langes Wort = mehr als 6 Buchstaben; Wörter mit 0 Silben sind erlaubt. Satzende wie bisher, mit den neuen Regeln: **nachgestellte** Abkürzungen beenden einen Satz, wenn ein Großbuchstabe folgt; **Initialen** (einzelner Großbuchstabe mit Punkt) beenden keinen Satz.

## Silben

Silben = Anzahl der Vokalbuchstaben (а е є и і ї о у ю я).

## Abkürzungen (uk)

| Abkürzung | gesprochen | Silben | Klasse |
|---|---|---|---|
| `проф.` | професора | 4 | vorangestellt |
| `р.` | року | 2 | nachgestellt |
| `напр.` | наприклад | 3 | – |

Weitere Vorschläge (nicht in den Texten): див. = дивись 2, тис. = тисяч 2, млн = мільйонів 3, грн = гривень 2, вул. = вулиця 3, ім. = імені 3, і т. д. → „т. д.“ = так далі 3 (nachgestellt). „тощо“ ist ein normales Wort, keine Abkürzung.

## Sonderfälle in diesen Texten

- **Apostroph gehört zum Wort**, in allen drei Schreibweisen: `сім'я` (U+0027), `здоров’я` (U+2019), `пʼять` (U+02BC). Der Apostroph zählt **nicht** als Buchstabe (wichtig für LIX: `здоров’я` hat 7 Buchstaben und ist damit ein langes Wort). Achtung: U+02BC gilt in Unicode als Buchstabe und wird von `\p{L}` erfasst – beim Buchstabenzählen ausdrücklich ausnehmen.
- Die Präpositionen `в` und `з` haben **0 Silben**, zählen aber als Wort.
- `проф.` vor dem Namen ist vorangestellt; `р.` (року) nach der Zahl ist nachgestellt (folgt hier ein Kleinbuchstabe, also kein Satzende); `напр.` beendet keinen Satz.
- `«Треба писати простіше», — вважає експерт.` = **1 Satz**.

## Hinweise

Für Ukrainisch gibt es keine etablierte Lesbarkeitsformel; eine Studie von 2025 (QUASY/SyntaxFest) stellt fest, dass englische und andere slawische Formeln bei ukrainischen Texten deutliche Schwächen zeigen. Deshalb nur LIX. Die russische Oborneva-Formel bitte **nicht** übertragen.

## Toleranzen

Zählwerte exakt, Indizes und Durchschnitte ±0,05. Bei Abweichungen gilt `syllables-expected-uk.json`; Erwartungswerte nicht ohne Rückfrage ändern.
