# Test-Fixtures Deutsch (de)

Diese Dateien gehören nach `tests/fixtures/de/`. Sie ersetzen das erste deutsche Set (`tests/fixtures/*.txt`, `readability-expected.json`, `syllables-expected.json`) im einheitlichen Format der anderen Sprachen. Karten: Flesch nach Amstad, WSTF1 (Details: WSTF2–4), LIX.

| Datei | Inhalt |
|---|---|
| `entchen.txt` | Erste Zeile „Alle meine Entchen“ – einziger Text mit **veröffentlichtem** Referenzwert (Wikipedia: 14 Wörter, 22 Silben, WSTF1 3,8) |
| `sterntaler.txt` | „Die Sterntaler“ (Grimm), einfacher Erzähltext mit wörtlicher Rede |
| `grundgesetz-art1-3.txt` | Grundgesetz Art. 1–3, schwieriger Sachtext |
| `special-cases.txt` | **neu**: Sonderfälle der Satz- und Wortzählung (siehe unten) |
| `readability-expected-de.json` | erwartete Werte für alle vier Texte |
| `syllables-expected-de.json` | Silbenzahl jedes vorkommenden Wortes (300 Einträge inkl. Abkürzungen), von Hand geprüft |

Die Werte für entchen, sterntaler und grundgesetz-art1-3 sind **unverändert** gegenüber dem ersten Set (nachgeprüft).

## Ergebnisse

| Text | Sätze | Wörter | Silben | Flesch (Amstad) | WSTF1 | LIX |
|---|---|---|---|---|---|---|
| entchen | 1 | 14 | 22 | 74,07 | 3,77 | 42,57 |
| sterntaler | 11 | 296 | 399 | 74,23 | 3,71 | 38,06 |
| grundgesetz-art1-3 | 13 | 172 | 352 | 47,05 | 9,39 | 48,11 |
| special-cases | 6 | 57 | 111 | 56,58 | 6,93 | 32,31 |

WSTF2–4, MS/IW/ES und die Rohwerte stehen in der JSON-Datei.

## Sonderfälle in `special-cases.txt`

```
Laut Dr. Meier wurde der Antrag am 3. Oktober 2024 genehmigt. Die Unterlagen, z. B. Meldebescheinigung, Lohn- und Gehaltsabrechnung usw., müssen bis Ende des Monats vorliegen. Danach prüft die Behörde alle Angaben, d. h. Einkommen, Miete, Nebenkosten usw. Wer Fragen hat, schreibt eine E-Mail an Frau A. K. Schulz. „Bitte rufen Sie uns an!“, sagt sie. Ist das wirklich so kompliziert?
```

| Fall | Erwartung |
|---|---|
| `Dr. Meier` | vorangestellte Abkürzung → kein Satzende; `Dr.` = 1 Wort, 2 Silben (Doktor) |
| `am 3. Oktober 2024` | **Ordnungszahl**: 1–3 Ziffern + Punkt beenden keinen Satz, auch wenn ein Großbuchstabe folgt (im Deutschen folgt fast immer ein großgeschriebener Monatsname oder ein Substantiv: „der 2. Platz“, „im 19. Jahrhundert“). Vierstellige Zahlen (Jahre) + Punkt können einen Satz beenden („… im Jahr 2024. Danach …“). Zahlen sind keine Wörter. |
| `z. B.` | Abkürzung **mit Leerzeichen**; enthält „. B“, das sonst wie ein Satzende aussieht. = 1 Wort, 3 Silben (zum Beispiel). Auch die Schreibung `z.B.` erkennen. |
| `usw.,` | nachgestellte Abkürzung mit folgendem Komma → kein Satzende |
| `Nebenkosten usw. Wer …` | nachgestellte Abkürzung, danach Großbuchstabe → **Satzende** |
| `d. h.` | Abkürzung mit Leerzeichen = 1 Wort, 2 Silben (das heißt) |
| `Lohn- und Gehaltsabrechnung` | Ergänzungsstrich: `Lohn` ist ein eigenes Wort (1 Silbe); der Strich am Wortende verbindet nichts |
| `E-Mail` | Bindestrich zwischen Buchstaben → 1 Wort, 2 Silben |
| `Frau A. K. Schulz.` | **Initialen**: einzelner Großbuchstabe + Punkt beenden keinen Satz. Initialen zählen als Wort mit 1 Silbe (A, Ka). Ausnahme beim Buchstabennamen: Y (Ypsilon) = 3 Silben. |
| `„Bitte rufen Sie uns an!“, sagt sie.` | **1 Satz**: Nach `!“` folgt ein Komma |
| `Danach … Angaben,` / `… Schulz. „Bitte` | Satzende vor öffnendem „ (U+201E) |

Hinweis: Im Deutschen ist das **schließende** Anführungszeichen “ (U+201C). Es muss in der Liste der schließenden Zeichen stehen, sonst werden in `sterntaler.txt` zwei Satzgrenzen übersehen (`… so hungrig.“ Es reichte …`). Erwartet sind dort 11 Sätze.

## Abkürzungen (de)

| Abkürzung | gesprochen | Silben | Klasse |
|---|---|---|---|
| `Dr.` | Doktor | 2 | vorangestellt |
| `z. B.` / `z.B.` | zum Beispiel | 3 | – |
| `d. h.` / `d.h.` | das heißt | 2 | – |
| `usw.` | und so weiter | 4 | nachgestellt |

Vorschläge (nicht in den Texten): Prof. = Professor 3 (vorangestellt), Hr. = Herr 1 und Fr. = Frau 1 (vorangestellt), etc. = et cetera 4 (nachgestellt), bzw. = beziehungsweise 5, ca. = circa 2, u. a. = unter anderem 5, vgl. = vergleiche 4, Nr. = Nummer 2, S. = Seite 2, Abs. = Absatz 2, Art. = Artikel 3, ggf. = gegebenenfalls 5, evtl. = eventuell 4, inkl. = inklusive 4, z. T. = zum Teil 2, u. U. = unter Umständen 5, o. Ä. = oder Ähnliches 5. Achtung: `S.` und `Art.` vor Zahlen („S. 12“) beenden keinen Satz.

## Zählregeln

Wie im ersten deutschen Set: Wort = Buchstabenfolge, Apostroph und Bindestrich zwischen Buchstaben verbinden (`dir's`, `E-Mail`); Zahlen sind keine Wörter; jedes Wort hat mindestens 1 Silbe; nur Buchstaben zählen als Buchstaben; langes Wort = mehr als 6 Buchstaben. Satzende: `.` `!` `?` (ggf. mit schließendem Anführungszeichen), dann Leerraum und – nach optionalen öffnenden Zeichen – ein Großbuchstabe; oder Absatzende. Neu: Ordnungszahlen, Initialen, vorangestellte und nachgestellte Abkürzungen wie oben.

## Toleranzen

Zählwerte exakt, Indizes und Durchschnitte ±0,05. Bei Abweichungen gilt `syllables-expected-de.json`; Erwartungswerte nicht ohne Rückfrage ändern.
