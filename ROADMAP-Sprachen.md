# ROADMAP-Sprachen.md – Mehrsprachigkeit für das Lesbarkeits-Add-in

Diese Datei beschreibt, wie das Add-in schrittweise mehrsprachig wird. Sie ergänzt die CLAUDE.md.
**Arbeitsweise: Immer nur eine Phase umsetzen. Nach jeder Phase anhalten, Ergebnis zusammenfassen (was geändert, welche Tests, was offen) und auf mein OK warten, bevor die nächste Phase beginnt.**

---

## Zwei getrennte Sprachen

1. **Oberflächensprache (UI)** – Sprache der Bedienelemente, Erklärtexte und Einordnungen.
   - Ermittlung beim Start über `Office.context.displayLanguage` (Anzeigesprache von Office; entspricht normalerweise der Systemsprache). Fallback, falls nicht verfügbar: `navigator.language`.
   - Beginnt der Wert mit `de` → Deutsch, sonst → Englisch.
   - Keine manuelle Umschaltung der UI-Sprache nötig.
2. **Analysesprache (Dokumentprüfung)** – Sprache, nach deren Regeln der Text ausgewertet wird.
   - **Wird immer vom Nutzer gewählt** (Auswahlfeld im Aufgabenbereich). Keine automatische Spracherkennung.
   - Vorbelegung: zuletzt für dieses Dokument gewählte Sprache (`Office.context.document.settings`), sonst die Oberflächensprache.
   - Es werden nur Sprachen angeboten, die vollständig umgesetzt und getestet sind.

Beide Sprachen sind unabhängig: Deutsche Oberfläche + englischer Text ist ein normaler Fall. Kartentitel nennen die Formel (z. B. „Flesch Reading Ease“), Erklärtexte erscheinen in der UI-Sprache.

---

## Phase 0 – Umbau (noch keine neue Analysesprache)

Ziel: Architektur für viele Sprachen, ohne dass sich die deutschen Ergebnisse ändern.

### 0a – Oberfläche zweisprachig (de/en)
- Alle UI-Texte in Ressourcendateien `src/i18n/de.ts` und `src/i18n/en.ts` (typisiert, gleiche Schlüssel; TypeScript soll fehlende Schlüssel als Fehler melden). Keine fest verdrahteten Texte im HTML/TS.
- Zahlen mit `Intl.NumberFormat` in der UI-Sprache formatieren (de: 56,9 – en: 56.9).
- **Manifest lokalisieren**: `DisplayName`, `Description` und die Beschriftungen im Menüband („Lesbarkeit prüfen“, Gruppenname, Tooltips) mit `<Override Locale="en-US" …>` bzw. passenden Overrides auf Englisch; Deutsch als Standard, Englisch als Override – oder umgekehrt, je nachdem, was das XML-Manifest zulässt. Bitte prüfen und mir vorschlagen.
- Test: Oberfläche einmal mit deutscher und einmal mit englischer Anzeigesprache prüfen (für die Entwicklung eine Möglichkeit vorsehen, die UI-Sprache per Query-Parameter oder Konstante zu erzwingen).

### 0b – LanguageProfile
Jede Analysesprache ist ein Profil in `src/analysis/languages/<code>.ts` mit:
- `code`, Anzeigename (in beiden UI-Sprachen)
- `countSyllables(word)` – **eigene Funktion je Sprache** (verschiedene Strategien, siehe unten)
- Abkürzungsliste (für die Satzerkennung)
- Apostroph-Regel: `"joins"` (Apostroph gehört zum Wort: de, en, nl) oder `"splits"` (Elision trennt: fr, it, z. B. l'homme, l'acqua = 2 Wörter)
- Satzanfangszeichen zusätzlich zu Großbuchstaben (es: `¿ ¡`)
- Anführungszeichen (z. B. `„“ ‚‘ » « “ ” « »`)
- **Kartenliste**: je Karte Formel-ID, Titel, Einordnungsfunktion, **Ampelgrenzen**, Richtung (höher besser / niedriger besser), Hinweistext. Statt einer Formel kann eine Karte ein reiner Hinweis sein (grau, ohne Ampel, fällt im Vorher-Nachher-Vergleich weg).
- Füllwortliste und Nominalstil-Endungen (für die Blabla-Indikatoren)
- Status je Formel: `verified` (Quelle geprüft) oder `unverified` (Koeffizient noch gegen Originalquelle prüfen). `unverified`-Formeln werden in der UI mit einem kleinen Hinweis „vorläufig“ gekennzeichnet.

### 0c – Sprachneutrale Kernlogik korrigieren
- Satzanfang: Großbuchstabe über `\p{Lu}` (nicht `[A-ZÄÖÜ]`), damit Ł, Č, Ř, kyrillische Buchstaben usw. funktionieren.
- Geschützte Leerzeichen (U+00A0, U+202F) vor `? ! : ;` zulassen (Französisch).
- Wortsuche bleibt `\p{L}`-basiert.
- **Alle bestehenden deutschen Tests (inkl. tests/fixtures) müssen unverändert grün bleiben.**

### 0d – Auswahlfeld Analysesprache
- Dropdown im Aufgabenbereich, vorerst nur „Deutsch“ (Englisch folgt in Phase 1).
- Speichern der Wahl in den Dokumenteinstellungen.
- Der gespeicherte Ausgangswert (Vorher-Nachher) merkt sich die Analysesprache; bei anderer Sprache keinen Vergleich anzeigen, sondern Hinweis.

---

## Phasen 1–9 – je eine Analysesprache

Für **jede** Sprachphase gilt:
1. Profil anlegen, Silbenzählung mit eigener Testtabelle (≥ 20 Wörter inkl. Sonderfälle).
2. Formeln umsetzen, Einordnungen und Ampelgrenzen laut Tabelle unten.
3. **Fertig ist die Phase erst, wenn Fixtures mit Referenzwerten vorliegen und grün sind.** Die Fixtures liefere ich (tests/fixtures/<code>/). Fehlen sie, die Phase bis auf die Fixture-Tests umsetzen und mich darauf hinweisen.
4. Erst dann die Sprache im Dropdown freischalten.
5. Bei `unverified`-Koeffizienten: nicht eigenmächtig ändern, sondern mich fragen.

| Phase | Sprache | Silben-Strategie | Besonderheiten |
|---|---|---|---|
| 1 | Englisch (en) | Trennmuster `hyphen/en-us` + Vokalgruppen + Regeln: stummes End-e, -ed (eigene Silbe nur nach t/d), -es, Konsonant + -le; Ausnahmeliste | Abkürzungen Mr., Mrs., Dr., e.g., i.e., etc., U.S. |
| 2 | Spanisch (es) | Vokalgruppen; Diphthong vs. Hiatus über Akzent (día = 2, diario: dia = 1) | Satzanfang ¿ ¡; eigene Ampelgrenzen (INFLESZ) |
| 3 | Italienisch (it) | Vokalgruppen; Diphthonge (ia, ie, io, iu, ua, ue, uo, ai, ei, oi, au …) = 1, Hiatus bei betontem Vokal (mio, paura, via = 2) über Ausnahmeliste; „i“ nach c/g vor Vokal ist stumm (ciao = 1, giorno = 2) | Apostroph `"splits"` (l'acqua, dell'anno = 2 Wörter); Gulpease braucht **keine** Silben, nur Buchstaben |
| 4 | Niederländisch (nl) | Vokalgruppen; Digraphen aa, ee, oo, uu, ie, oe, eu, ui, ei, ij, ou, au = 1 (auch aai, ooi, oei, ieu, eeuw); Trema trennt (België = 3, ruïne = 3) | Apostroph `"joins"` ('s avonds, auto's); „IJ“ am Satzanfang als ein Großbuchstabe behandeln (IJsland) |
| 5 | Französisch (fr) | Trennmuster `hyphen/fr` + Vokalgruppen; geschriebene Silben **inkl.** stummem End-e zählen (Konvention dokumentieren); Vokalverbindungen ai, au, eau, ou, oi, eu, œu = 1 | Apostroph `"splits"`; « » und geschützte Leerzeichen. **Passiv-Verdacht:** „être“ ist auch Perfekt-Hilfsverb intransitiver und reflexiver Verben („il est arrivé“, „elle s’est levée“) – wie im Italienischen behandeln: Liste der Verben mit être-Perfekt nur nach être ausschließen (nicht nach „été“: „il a été construit“), Reflexivpronomen direkt davor (me, te, se, nous, vous, auch elidiert m’, t’, s’) = kein Passiv |
| 6 | Portugiesisch (pt) | Trennmuster `hyphen/pt` + Vokalgruppen; Nasalvokale ão, õe, ãe = 1 | Pronomen mit Bindestrich (recomenda-se) = 1 Wort |
| 7 | Polnisch (pl) | Vokale zählen (a ą e ę i o ó u y); „i“ vor Vokal ist kein eigener Silbenkern (nie = 1) | — |
| 8 | Tschechisch (cs) | Silbenkerne: Vokale, Diphthonge (ou, au, eu), **silbisches r/l** zwischen Konsonanten oder am Wortrand nach Konsonant (vlk = 1, Brno = 2, krk = 1) | — |
| 9 | Russisch (ru) | Jeder Vokalbuchstabe = 1 Silbe (а е ё и о у ы э ю я) | Kyrillisch; « » und Gedankenstrich bei wörtlicher Rede |

### Karten und Formeln je Sprache

ASL = Wörter/Sätze, ASW = Silben/Wörter. Flesch-Skalen: 0–100, höher = leichter.

| Sprache | Karte 1 (Flesch-Typ) | Karte 2 (Klassenstufe) | Karte 3 |
|---|---|---|---|
| de | Flesch nach Amstad: 180 − ASL − 58,5·ASW (verified) | WSTF1 (verified) | LIX |
| en | Flesch Reading Ease: 206,835 − 1,015·ASL − 84,6·ASW (verified) | Flesch-Kincaid Grade: 0,39·ASL + 11,8·ASW − 15,59 (verified) | LIX |
| es | Flesch-Szigriszt: 206,835 − 62,3·ASW − ASL (verified) | Crawford: Schuljahre = −0,205·OF + 0,049·SP − 3,407 (OF = Sätze/100 Wörter, SP = Silben/100 Wörter) – Hinweis „kalibriert an Grundschultexten“, ohne Ampel (verified) | LIX |
| it | Flesch-Vacca: 206 − 60·ASW − ASL (Original: 206 − 0,6·Silben pro 100 Wörter − Wörter pro Satz) (verified). Achtung: Manche Open-Source-Bibliotheken verwenden für Italienisch fälschlich die russischen Oborneva-Koeffizienten – nicht übernehmen. | **Gulpease** (Lucisano & Piemontese 1988): 89 + (300·Sätze − 10·Buchstaben) / Wörter (verified). Skala 0–100, höher = leichter; Einordnung nach Schulstufe (elementare/mittlere/höhere Schule) – Grenzwerte der Interpretationsskala **unverified**, gegen Quelle prüfen | LIX |
| nl | Flesch-Douma (1960): 206,84 − 0,93·ASL − 77·ASW (verified); eigene Skala nach Douma (Onze Taal 1977): unter 30 sehr schwer (Universität), 30–45 schwer, 45–60 ziemlich schwer, 60–70 normal, 70–80 ziemlich leicht, 80–90 leicht, ab 90 sehr leicht. In Details: Leesindex Brouwer (1963): 195 − 2·ASL − 67·ASW (verified), begrenzt auf 0–100; belegt sind nur die Ränder der Skala (sehr leicht 80–100, sehr schwer 0–25), daher ohne Einordnung und Ampel | Hinweis: Die niederländischen Schulstufen-Formeln (z. B. CLIB von Staphorsius) brauchen Worthäufigkeitslisten, die das Add-in nicht enthält | LIX |
| fr | Kandel & Moles: 207 − 1,015·ASL − 73,6·ASW (**unverified**) | Hinweis: keine einfache, anerkannte Formel | LIX |
| pt | Martins et al.: 248,835 − 1,015·ASL − 84,6·ASW (verified; Skala nach Martins: 75–100 sehr leicht, 50–75 leicht, 25–50 ziemlich schwer, 0–25 sehr schwer) | Hinweis | LIX |
| pl | Hinweis: keine etablierte Flesch-Anpassung | FOG-PL: 0,4·(ASL + % Wörter mit ≥ 4 Silben) (verified; Skala: 1–6 Grundschule, 7–9 Mittelstufe, 10–12 Oberstufe, 13–15 Bachelor, 16–17 Master, 18–21 Promotionsstudium, ab 22 erfordert Promotion) | LIX |
| cs | Bendová 2021: 206,835 − 1,388·ASL − 65,090·ASW (verified) | Hinweis | LIX |
| ru | Oborneva 2006: 206,835 − 1,3·ASL − 60,1·ASW (verified) | Hinweis | LIX |

Optional nur für en (Details-Ansicht): Gunning Fog, Coleman-Liau (0,0588·L − 0,296·S − 15,8), ARI (4,71·Buchstaben/Wörter + 0,5·Wörter/Sätze − 21,43).

### Ampelgrenzen

| Karte | Grün | Gelb | Rot |
|---|---|---|---|
| Flesch-Typ (de, en, it, fr, pt, cs, ru) | ≥ 60 | 50 bis < 60 | < 50 |
| Flesch-Douma (nl, passend zu Doumas Skala) | ≥ 60 | 45 bis < 60 | < 45 |
| Brouwer (nl, nur Details) | keine Ampel, keine Einordnung | | |
| Gulpease (it) – vorläufig, nach Prüfung der Interpretationsskala anpassen | ≥ 60 | 40 bis < 60 | < 40 |
| Flesch-Szigriszt (es, INFLESZ) | ≥ 55 | 40 bis < 55 | < 40 |
| WSTF1, Flesch-Kincaid | < 8 | 8 bis < 11 | ≥ 11 |
| FOG-PL (pl, polnische Empfehlung für öffentliche Kommunikation: FOG 9–10) | < 11 | 11 bis < 13 | ≥ 13 |
| Crawford (es) | keine Ampel, neutral | | |
| LIX (alle) | < 40 | 40 bis < 50 | ≥ 50 |

Ampelfarben nie als einziges Signal: immer Zahl + Wort (leicht/mittel/schwer bzw. easy/medium/hard).

---

## Dokumentation

Nach jeder Phase in der CLAUDE.md aktualisieren: unterstützte Sprachen, Formeltabelle mit Quelle und Status (verified/unverified), Zählkonventionen der Sprache.
