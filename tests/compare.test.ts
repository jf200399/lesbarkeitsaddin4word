import { describe, expect, it } from "vitest";
import { analyzeText } from "../src/analysis";
import {
  BASELINE_VERSION,
  compareWithBaseline,
  createBaseline,
  parseBaseline,
  textStart,
} from "../src/analysis/compare";

const before =
  "Die Verständlichkeit amtlicher Bekanntmachungen wird durch die Verwendung von " +
  "Substantivierungen erheblich beeinträchtigt. Bürger verstehen den Text oft nicht.";
const after =
  "Amtliche Texte sind oft schwer. Viele Bürger verstehen sie nicht. Kurze Sätze helfen.";

const fixedDate = new Date("2026-12-10T14:30:00Z");

describe("textStart", () => {
  it("lässt kurze Texte unverändert und fasst Leerraum zusammen", () => {
    expect(textStart("  Ein\r\nkurzer   Text. ")).toBe("Ein kurzer Text.");
  });

  it("kürzt an einer Wortgrenze und hängt „…“ an", () => {
    expect(textStart("Eins zwei drei vier fünf", 12)).toBe("Eins zwei …");
  });

  it("kürzt hart, wenn das erste Wort sehr lang ist", () => {
    expect(textStart("Donaudampfschifffahrtsgesellschaft", 10)).toBe("Donaudampf …");
  });
});

describe("createBaseline", () => {
  it("speichert Version, Zeitpunkt, Bereich, Textanfang, Wortzahl und Kennzahlen", () => {
    const result = analyzeText(before);
    const baseline = createBaseline(result, "selection", before, fixedDate);

    expect(baseline.version).toBe(BASELINE_VERSION);
    expect(baseline.createdAt).toBe("2026-12-10T14:30:00.000Z");
    expect(baseline.scope).toBe("selection");
    expect(baseline.textStart).toBe(
      "Die Verständlichkeit amtlicher Bekanntmachungen wird durch die Verwendung von …"
    );
    expect(baseline.words).toBe(18);
    expect(baseline.metrics.fleschAmstad).toBeCloseTo(34.5, 10);
    expect(baseline.metrics.words).toBe(18);
  });

  it("speichert null für Indizes eines Textes ohne Wörter", () => {
    const baseline = createBaseline(analyzeText(""), "document", "", fixedDate);
    expect(baseline.metrics.fleschAmstad).toBeNull();
    expect(baseline.metrics.words).toBe(0);
  });
});

describe("parseBaseline", () => {
  const valid = createBaseline(analyzeText(before), "document", before, fixedDate);

  it("akzeptiert einen gültigen Ausgangswert, auch nach JSON-Umwandlung", () => {
    expect(parseBaseline(JSON.parse(JSON.stringify(valid)))).toEqual(valid);
  });

  it.each([
    ["undefined", undefined],
    ["null", null],
    ["Zeichenkette", "kaputt"],
    ["andere Version", { ...valid, version: 99 }],
    ["ungültiges Datum", { ...valid, createdAt: "gestern" }],
    ["unbekannter Bereich", { ...valid, scope: "absatz" }],
    ["fehlende Kennzahlen", { ...valid, metrics: undefined }],
    ["Kennzahl kein Zahlwert", { ...valid, metrics: { ...valid.metrics, lix: "53" } }],
  ])("lehnt ab: %s", (_name, value) => {
    expect(parseBaseline(value)).toBeNull();
  });
});

describe("compareWithBaseline", () => {
  const baseline = createBaseline(analyzeText(before), "selection", before, fixedDate);
  const comparison = compareWithBaseline(baseline, analyzeText(after), "selection");
  const row = (key: string) => comparison.rows.find((r) => r.key === key)!;

  it("liefert pro Kennzahl Ausgangswert, aktuellen Wert und Differenz", () => {
    const words = row("words");
    expect(words.baseline).toBe(18);
    expect(words.current).toBe(13); // 5 + 5 + 3
    expect(words.delta).toBe(-5);
  });

  it("bewertet Flesch: höher ist besser", () => {
    const flesch = row("fleschAmstad");
    expect(flesch.delta).toBeGreaterThan(0);
    expect(flesch.assessment).toBe("better");
  });

  it("bewertet WSTF und LIX: niedriger ist besser", () => {
    for (const key of ["wstf1", "wstf2", "wstf3", "wstf4", "lix"]) {
      expect(row(key).delta).toBeLessThan(0);
      expect(row(key).assessment).toBe("better");
    }
  });

  it("bewertet eine Verschlechterung als „worse“", () => {
    const reverse = compareWithBaseline(
      createBaseline(analyzeText(after), "selection", after, fixedDate),
      analyzeText(before),
      "selection"
    );
    expect(reverse.rows.find((r) => r.key === "fleschAmstad")!.assessment).toBe("worse");
    expect(reverse.rows.find((r) => r.key === "lix")!.assessment).toBe("worse");
  });

  it("wertet Rohwerte nicht", () => {
    for (const key of [
      "sentences",
      "words",
      "syllables",
      "characters",
      "avgSentenceLength",
      "longWordShare",
    ]) {
      expect(row(key).assessment).toBeNull();
    }
  });

  it("bewertet eine auf die Anzeigegenauigkeit gerundete Differenz von 0 als „unchanged“", () => {
    const same = compareWithBaseline(baseline, analyzeText(before), "selection");
    expect(same.rows.every((r) => r.delta === 0)).toBe(true);
    expect(same.rows.find((r) => r.key === "lix")!.assessment).toBe("unchanged");
  });

  it("rundet die Differenz auf die Nachkommastellen der Kennzahl", () => {
    const lixRow = row("lix");
    expect(lixRow.decimals).toBe(1);
    expect(lixRow.delta).toBe(Math.round((lixRow.current! - lixRow.baseline!) * 10) / 10);
  });

  it("liefert delta und assessment null, wenn ein Wert fehlt", () => {
    const empty = compareWithBaseline(baseline, analyzeText(""), "selection");
    const flesch = empty.rows.find((r) => r.key === "fleschAmstad")!;
    expect(flesch.current).toBeNull();
    expect(flesch.delta).toBeNull();
    expect(flesch.assessment).toBeNull();
  });

  it("meldet einen abweichenden Analysebereich", () => {
    expect(comparison.scopeChanged).toBe(false);
    expect(compareWithBaseline(baseline, analyzeText(after), "document").scopeChanged).toBe(true);
  });
});
