import { describe, expect, it } from "vitest";
import { analyzeText, countWordSyllables } from "../src/analysis";
import { createBaseline, compareWithBaseline } from "../src/analysis/compare";
import { lixSvBand, ovix } from "../src/analysis/formulas";
import { getFormula } from "../src/analysis/languages";
import { sv } from "../src/analysis/languages/sv";
import {
  hasPassiveHintSv,
  isParticipleSv,
  isStandaloneSPassiveSv,
} from "../src/analysis/languages/sv-passive";
import { findFillers, isNominalization } from "../src/analysis/style";
import { splitSentences, tokenizeWords } from "../src/analysis/tokenize";
import { cardViews, formulaLines } from "../src/taskpane/format";

const words = (s: string) => tokenizeWords(s, {}, sv.text);
const passive = (s: string) => hasPassiveHintSv(words(s));

/** Text mit mindestens 100 Wörtern und Wortwiederholungen. */
const LONG_TEXT =
  "Elin bor i ett litet hus vid sjön och hon går ut med sin hund varje dag. ".repeat(7);

describe("Schwedische Formeln", () => {
  it("LIX: fünf schwedische Stufen, Grenzen halboffen", () => {
    expect(lixSvBand(29.9)).toBe("veryEasy");
    expect(lixSvBand(30)).toBe("easy");
    expect(lixSvBand(40)).toBe("medium");
    expect(lixSvBand(50)).toBe("difficult");
    expect(lixSvBand(60)).toBe("veryDifficult");
    const lix = getFormula(sv, "lix");
    expect(lix.level(55).de).toBe("schwer (Sach- und Behördentexte)");
    expect(lix.status).toBe("verified");
    expect(lix.ratingStatus).toBe("unverified");
  });

  it("OVIX = ln(W) / ln(2 − ln(V)/ln(W)); nicht definiert, wenn alle Wörter verschieden sind", () => {
    expect(ovix(29, 26)).toBeCloseTo(105.51, 2);
    expect(ovix(50, 44)).toBeCloseTo(121.66, 2);
    expect(ovix(10, 10)).toBeNaN();
    expect(ovix(1, 1)).toBeNaN();
  });

  it("OVIX: Wert erst ab 100 Wörtern, vorläufig, ohne Ampel", () => {
    const f = getFormula(sv, "ovix");
    expect(f.status).toBe("unverified");
    expect(f.traffic).toBeNull();
    const short = analyzeText("Elin bor i ett hus. Hon bor i ett hus.", {}, sv);
    expect(short.indices!.ovix.value).toBeNaN();
    const long = analyzeText(LONG_TEXT, {}, sv);
    expect(long.words).toBeGreaterThanOrEqual(100);
    expect(long.indices!.ovix.value).toBeCloseTo(ovix(long.words, long.wordTypes), 10);
  });

  it("Details: OVIX ohne Wert nennt den Grund", () => {
    const line = formulaLines(analyzeText("Elin bor i ett hus.", {}, sv)).find((l) =>
      l.name.startsWith("OVIX")
    )!;
    expect(line.preliminary).toBe(true);
    expect(line.substituted).toMatch(/= –$/);
    expect(line.note).toMatch(/100/);
  });

  it("Vorher-Nachher: OVIX ohne Wert ergibt keine Differenz", () => {
    const before = analyzeText("Elin bor i ett hus.", {}, sv);
    const baseline = createBaseline(before, "document", "Elin bor i ett hus.");
    const row = compareWithBaseline(baseline, analyzeText(LONG_TEXT, {}, sv), "document").rows.find(
      (r) => r.key === "ovix"
    )!;
    expect(row.baseline).toBeNull();
    expect(row.current).not.toBeNull();
    expect(row.delta).toBeNull();
  });

  it("Vorher-Nachher: OVIX ohne Wertung", () => {
    const long = analyzeText(LONG_TEXT, {}, sv);
    const longer = analyzeText(LONG_TEXT + "Hunden heter Bosse och är brun.", {}, sv);
    const baseline = createBaseline(long, "document", LONG_TEXT);
    const row = compareWithBaseline(baseline, longer, "document").rows.find(
      (r) => r.key === "ovix"
    )!;
    expect(row.delta).not.toBe(0);
    expect(row.assessment).toBeNull();
  });

  it("Karten: LIX, Hinweis Flesch, Hinweis Schulstufe; LIX-Einordnung vorläufig", () => {
    expect(sv.cards.map((c) => (c.kind === "formula" ? c.formula : c.id))).toEqual([
      "lix",
      "fleschSv",
      "schoolGradeSv",
    ]);
    const [card] = cardViews(analyzeText("Elin bor i ett litet hus.", {}, sv));
    expect(card.kind === "formula" && card.preliminary).toBe(false);
    expect(card.kind === "formula" && card.ratingPreliminary).toBe(true);
    expect(card.kind === "formula" && card.levelsOnlyPreliminary).toBe(true);
  });
});

describe("Schwedische Textregeln", () => {
  it("Abkürzungen: ein Wort, kein Satzende, feste Silben", () => {
    expect(words("Det gäller t.ex. skatter och bl.a. bidrag.")).toEqual([
      "Det",
      "gäller",
      "t.ex.",
      "skatter",
      "och",
      "bl.a.",
      "bidrag",
    ]);
    expect(countWordSyllables("t.ex.", sv)).toBe(4);
    expect(countWordSyllables("osv.", sv)).toBe(5);
    expect(countWordSyllables("dvs.", sv)).toBe(4);
    expect(countWordSyllables("kr", sv)).toBe(2);
    for (const [abbr, n] of [
      ["m.m.", 3],
      ["o.s.v.", 5],
      ["s.k.", 3],
      ["f.d.", 4],
      ["fr.o.m.", 3],
      ["t.o.m.", 3],
    ] as const) {
      expect(words(`Det gäller ${abbr} i dag`), abbr).toEqual(["Det", "gäller", abbr, "i", "dag"]);
      expect(countWordSyllables(abbr, sv), abbr).toBe(n);
    }
  });

  it("nachgestellte Abkürzungen (osv., etc.) beenden den Satz, vorangestellte nicht", () => {
    expect(splitSentences("Vi köpte äpplen, päron osv. Sedan gick vi hem.", sv.text)).toHaveLength(
      2
    );
    expect(splitSentences("Vi köpte äpplen etc. Sedan gick vi hem.", sv.text)).toHaveLength(2);
    expect(splitSentences("Vi köpte äpplen o.s.v. Sedan gick vi hem.", sv.text)).toHaveLength(2);
    expect(splitSentences("Vi köpte äpplen, päron m.m. Sedan gick vi hem.", sv.text)).toHaveLength(
      2
    );
    expect(splitSentences("Han är f.d. Minister i regeringen.", sv.text)).toHaveLength(1);
    expect(splitSentences("Enligt Dr. Lindqvist är det svårt.", sv.text)).toHaveLength(1);
    expect(splitSentences("Det sa J. Andersson i går.", sv.text)).toHaveLength(1);
  });

  it("Anführungszeichen ”…” und »…», Gedankenstrich vor wörtlicher Rede", () => {
    expect(splitSentences("Hon sa: ”Jag går hem.” Sedan gick hon.", sv.text)).toHaveLength(2);
    expect(splitSentences("Han sa: »Kom hit!» Ingen kom.", sv.text)).toHaveLength(2);
    expect(splitSentences("Han gick. – Vart ska du? frågade hon.", sv.text)).toHaveLength(2);
  });

  it("Zahlen sind keine Wörter; Jahreszahl vor Großbuchstaben beendet den Satz", () => {
    expect(words("År 2022 visade 1,5 miljoner")).toEqual(["År", "visade", "miljoner"]);
    expect(splitSentences("Det hände år 2022. Sedan blev det bättre.", sv.text)).toHaveLength(2);
  });
});

describe("Schwedische Stil-Hinweise", () => {
  it("Nominalstil: Endungen ab 7 Buchstaben in allen Formen, Ausnahmen", () => {
    for (const w of [
      "undersökning",
      "undersökningar",
      "möjligheten",
      "information",
      "diskussionerna",
      "kapacitet",
      "byråkratism",
      "betydelse",
      "förklaringens",
      "utvecklingen",
    ]) {
      expect(isNominalization(w, sv.style), w).toBe(true);
    }
    for (const w of [
      "tidning",
      "tidningar",
      "regeringen",
      "meningar",
      "lägenhet",
      "nyheter",
      "station",
      "universitetet",
      "myndighet",
      "myndigheternas",
      "händelser",
      "flyktingar",
      "omkring",
      "hund",
    ]) {
      expect(isNominalization(w, sv.style), w).toBe(false);
    }
  });

  it("Füllwörter: totalt/absolut nicht vor einer Zahl", () => {
    const fillers = (s: string) =>
      analyzeText(s, {}, sv).style.frequentFillerWords.map((w) => w.word);
    expect(fillers("Totalt 1,5 miljoner vuxna läser dåligt.")).toEqual([]);
    expect(fillers("Det är absolut 0 grader ute.")).toEqual([]);
    expect(fillers("Det var totalt fel och absolut omöjligt.")).toEqual(["totalt", "absolut"]);
  });

  it("Füllwörter, auch mehrteilig", () => {
    expect(findFillers(words("Det är faktiskt i princip helt enkelt bra."), sv.style)).toEqual([
      "faktiskt",
      "i princip",
      "helt enkelt",
    ]);
  });

  it("s-Passiv ohne Hilfsverb: Präteritum -des/-tes, Präsens -eras und Liste", () => {
    for (const w of ["byggdes", "målades", "köptes", "genomfördes", "registreras", "används"]) {
      expect(isStandaloneSPassiveSv(w), w).toBe(true);
    }
    for (const w of [
      "fanns",
      "hoppades",
      "lyckades",
      "kändes",
      "syntes",
      "träffades",
      "hypotes",
      "diabetes",
      "deras",
      "Byggdes",
      "Sokrates",
      "kameras",
      "operas",
      "eras",
    ]) {
      expect(isStandaloneSPassiveSv(w), w).toBe(false);
    }
  });

  it("Partizipien nach „bli“", () => {
    for (const w of ["godkänd", "kritiserad", "skriven", "byggt", "stängda"]) {
      expect(isParticipleSv(w), w).toBe(true);
    }
    for (const w of ["glad", "intresserad", "resultat", "trött", "sjuk"]) {
      expect(isParticipleSv(w), w).toBe(false);
    }
  });

  it("Passiv-Verdacht: Treffer", () => {
    for (const s of [
      "Huset byggdes förra året.",
      "Beslutet har redan genomförts.",
      "Rapporten har skrivits av två experter.",
      "Problemet kan inte lösas i dag.",
      "Svåra ord bör undvikas.",
      "Ansökan blev godkänd i går.",
      "Förslaget har blivit kritiserat.",
      "Uppgifterna registreras automatiskt.",
      "Blanketten används av alla.",
      "Huset byggdes 1950.",
      "Beslutet har genomförts.",
      "Detta bör undvikas.",
      "Filmen kan ses på SVT.",
    ]) {
      expect(passive(s), s).toBe(true);
    }
  });

  it("Passiv-Verdacht: keine Treffer", () => {
    for (const s of [
      "Det finns många experter.",
      "Hon hoppas på bättre väder.",
      "Han lyckades till slut.",
      "Vi träffades i Stockholm.",
      "Det kan finnas problem.",
      "Hon har barnets bästa i fokus.",
      "Han ville deras bästa.",
      "Hon blev glad.",
      "Han blev intresserad av frågan.",
      "Elin bor i ett litet hus vid sjön.",
      "Huset är stängt.",
      "Vi ses i morgon.",
      "Det finns många problem.",
      "Hon hoppas på svar.",
      "Deras hus är stort.",
      "Sokrates var en filosof.",
      "Hon tog bilder med flera kameras objektiv.",
    ]) {
      expect(passive(s), s).toBe(false);
    }
  });
});
