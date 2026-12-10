import { describe, expect, it } from "vitest";
import { analyzeText } from "../src/analysis";
import { parseBaseline } from "../src/analysis/compare";
import { isFillerWord } from "../src/analysis/fillerWords";
import {
  analyzeStyle,
  hasPassiveHint,
  isNominalization,
  isParticiple,
  passiveClauses,
} from "../src/analysis/style";
import { tokenize } from "../src/analysis/tokenize";

describe("isNominalization", () => {
  it.each([
    "Verwaltung",
    "Freiheit",
    "Verständlichkeit",
    "Qualität",
    "Information",
    "Kapitalismus",
    "Ergebnis",
    "Bestimmungen",
    "Möglichkeiten",
    "Prioritäten",
    "Situationen",
    "Ergebnisse",
    "Online-Bestellung",
  ])("erkennt %s", (word) => {
    expect(isNominalization(word)).toBe(true);
  });

  it.each([
    ["jung", "kleingeschrieben"],
    ["Jung", "zu kurz"],
    ["Haus", "keine Endung"],
    ["entwicklung", "kleingeschrieben"],
    ["Ion", "zu kurz"],
  ])("erkennt %s nicht (%s)", (word) => {
    expect(isNominalization(word)).toBe(false);
  });
});

describe("isFillerWord", () => {
  it("erkennt Füllwörter ohne Groß-/Kleinschreibung", () => {
    expect(isFillerWord("eigentlich")).toBe(true);
    expect(isFillerWord("Eigentlich")).toBe(true);
    expect(isFillerWord("gewissermaßen")).toBe(true);
  });

  it("zählt mehrdeutige Partikeln nicht", () => {
    for (const word of ["ja", "doch", "mal", "eben", "halt", "praktisch"]) {
      expect(isFillerWord(word)).toBe(false);
    }
  });
});

describe("isParticiple", () => {
  it.each([
    "gebaut",
    "gemacht",
    "gefunden",
    "geschrieben",
    "angepasst",
    "eingegriffen",
    "zurückgegeben",
    "gegeben",
    "gegangen",
    "verletzt",
    "besucht",
    "erkannt",
    "entwickelt",
    "informiert",
    "studiert",
  ])("erkennt %s", (word) => {
    expect(isParticiple(word)).toBe(true);
  });

  it.each([
    ["gehen", "Infinitiv mit ge-"],
    ["geben", "Infinitiv mit ge-"],
    ["aufgeben", "Infinitiv mit trennbarer Vorsilbe"],
    ["gegen", "Präposition"],
    ["gesamten", "Adjektiv"],
    ["allgemeinen", "„all“ ist keine trennbare Vorsilbe"],
    ["gemeinsamen", "Adjektiv"],
    ["ernst", "Adjektiv"],
    ["bereit", "Adjektiv"],
    ["werdet", "Form von „werden“"],
    ["Gebaut", "großgeschrieben"],
  ])("erkennt %s nicht (%s)", (word) => {
    expect(isParticiple(word)).toBe(false);
  });
});

describe("hasPassiveHint", () => {
  const words = (text: string) => tokenize(text)[0].words;

  it.each([
    "Das Haus wird gebaut.",
    "Der Antrag wurde gestern geprüft.",
    "Die Daten werden automatisch gespeichert.",
    "Er ist verletzt worden.",
    "Wir wissen, dass das Gesetz geändert wurde.",
    "Die Mitarbeiter werden informiert.",
    "Wird das Haus gebaut?",
  ])("erkennt Passiv: %s", (text) => {
    expect(hasPassiveHint(words(text))).toBe(true);
  });

  it.each([
    ["Er wird morgen gehen.", "Futur"],
    ["Sie wird Ärztin.", "„werden“ als Vollverb"],
    ["Die gesamten Kosten werden steigen.", "Adjektiv + Futur"],
    ["Das Haus ist gebaut.", "Zustandspassiv mit „sein“ wird nicht gezählt"],
    ["Wir gehen heute ins Kino.", "kein „werden“"],
  ])("erkennt kein Passiv: %s (%s)", (text) => {
    expect(hasPassiveHint(words(text))).toBe(false);
  });
});

describe("Passiv-Verdacht je Teilsatz", () => {
  const passive = (text: string) => analyzeStyle(tokenize(text)).passiveSentences;

  it.each([
    "Es wird klar, dass das viel bedeutet.",
    "Es wurde deutlich, dass er verletzt war.",
    "Er wurde krank; der Arzt hat ihn besucht.",
  ])("kein Treffer, wenn Hilfsverb und Partizip in verschiedenen Teilsätzen stehen: %s", (text) => {
    expect(passive(text)).toBe(0);
  });

  it.each([
    "Wir wissen, dass das Gesetz geändert wurde.",
    "Der Antrag, den wir gestellt haben, wird geprüft.",
    "Der Antrag wird geprüft und genehmigt.",
    "Das Haus wird gebaut, weil es gebraucht wird.",
  ])("Treffer im selben Teilsatz: %s", (text) => {
    expect(passive(text)).toBe(1);
  });

  it("teilt an Komma und Konjunktion", () => {
    expect(passiveClauses(tokenize("Es wird klar, dass das viel bedeutet.")[0])).toEqual([
      ["Es", "wird", "klar"],
      ["das", "viel", "bedeutet"],
    ]);
  });
});

describe("analyzeStyle", () => {
  const text =
    "Die Verwaltung prüft eigentlich die Umsetzung der Bestimmungen. " +
    "Der Antrag wird geprüft. " +
    "Eigentlich ist das quasi erledigt. " +
    "Wir gehen heim.";
  const style = analyzeStyle(tokenize(text));

  it("zählt Nominalisierungen und ihren Anteil an allen Wörtern", () => {
    // 20 Wörter (8 + 4 + 5 + 3); Verwaltung, Umsetzung, Bestimmungen
    expect(style.nominalWords).toBe(3);
    expect(style.nominalShare).toBe(15);
    expect(style.frequentNominalWords.map((w) => w.word)).toEqual([
      "Verwaltung",
      "Umsetzung",
      "Bestimmungen",
    ]);
  });

  it("zählt Füllwörter, gruppiert ohne Groß-/Kleinschreibung, häufigste zuerst", () => {
    expect(style.fillerWords).toBe(3);
    expect(style.frequentFillerWords).toEqual([
      { word: "eigentlich", count: 2 },
      { word: "quasi", count: 1 },
    ]);
  });

  it("zählt Sätze mit Passiv-Verdacht und ihren Anteil an allen Sätzen", () => {
    expect(style.passiveSentences).toBe(1);
    expect(style.passiveShare).toBe(25);
    expect(style.passiveExamples).toEqual(["Der Antrag wird geprüft."]);
  });

  it("liefert für leeren Text Nullen", () => {
    expect(analyzeStyle([])).toMatchObject({
      nominalWords: 0,
      nominalShare: 0,
      fillerWords: 0,
      passiveSentences: 0,
      passiveShare: 0,
      passiveExamples: [],
    });
  });

  it("ist Teil von analyzeText", () => {
    expect(analyzeText(text).style).toEqual(style);
  });
});

describe("Ausgangswert ohne Stil-Kennzahlen (älteres Format)", () => {
  it("bleibt gültig; die neuen Kennzahlen gelten als fehlend", () => {
    const old = {
      version: 1,
      createdAt: "2026-12-10T14:30:00.000Z",
      scope: "document",
      textStart: "Text",
      words: 10,
      metrics: { fleschAmstad: 50, lix: 40, words: 10 },
    };
    const parsed = parseBaseline(old);
    expect(parsed).not.toBeNull();
    expect(parsed!.metrics.fleschAmstad).toBe(50);
    expect(parsed!.metrics.nominalShare).toBeNull();
  });
});
