import { describe, expect, it } from "vitest";
import { analyzeText, computeIndex, countWordSyllables } from "../src/analysis";
import { crawford, fleschSzigriszt } from "../src/analysis/formulas";
import { getFormula } from "../src/analysis/languages";
import { es } from "../src/analysis/languages/es";
import { hasPassiveHintEs, isParticipleEs } from "../src/analysis/languages/es-passive";
import type { TextStatistics } from "../src/analysis/languages/types";
import { analyzeStyle, findFillers, isNominalization } from "../src/analysis/style";
import { splitSentences, tokenize, tokenizeWords } from "../src/analysis/tokenize";

function stats(partial: Partial<TextStatistics>): TextStatistics {
  return {
    sentences: 1,
    words: 1,
    syllables: 1,
    letters: 1,
    longWords: 0,
    polysyllables: 0,
    monosyllables: 0,
    fourPlusSyllableWords: 0,
    wordTypes: 1,
    avgSentenceLength: 0,
    avgSyllablesPerWord: 0,
    longWordShare: 0,
    polysyllableShare: 0,
    monosyllableShare: 0,
    ...partial,
  };
}

describe("Spanische Formeln", () => {
  it("Flesch-Szigriszt = 206,835 − 62,3·ASW − ASL", () => {
    expect(fleschSzigriszt(10, 2)).toBeCloseTo(206.835 - 124.6 - 10, 10);
  });

  it("Crawford = −0,205·OF + 0,049·SP − 3,407", () => {
    // 100 Wörter, 5 Sätze, 200 Silben → OF = 5, SP = 200
    expect(crawford(5, 100, 200)).toBeCloseTo(-0.205 * 5 + 0.049 * 200 - 3.407, 10);
  });

  it("Flesch-Szigriszt: Begrenzung 0–100, Ampel nach INFLESZ (grün ab 55, rot unter 40)", () => {
    const f = getFormula(es, "fleschSzigriszt");
    // ASW = 0 → Wert = 206,835 − ASL
    const at = (value: number) => computeIndex(f, stats({ avgSentenceLength: 206.835 - value }));
    expect(at(120).value).toBe(100);
    expect(at(-3).value).toBe(0);
    expect(at(55).traffic).toBe("green");
    expect(at(54.9).traffic).toBe("yellow");
    expect(at(40).traffic).toBe("yellow");
    expect(at(39.9).traffic).toBe("red");
  });

  it("INFLESZ-Stufen", () => {
    const level = (v: number) => getFormula(es, "fleschSzigriszt").level(v).de;
    expect(level(39.9)).toBe("sehr schwer (muy difícil)");
    expect(level(40)).toBe("etwas schwer (algo difícil)");
    expect(level(55)).toBe("normal");
    expect(level(65)).toBe("ziemlich leicht (bastante fácil)");
    expect(level(80)).toBe("sehr leicht (muy fácil)");
  });

  it("Crawford ohne Ampel, Einordnung als Schuljahr", () => {
    const f = getFormula(es, "crawford");
    expect(f.traffic).toBeNull();
    expect(computeIndex(f, stats({ words: 100, sentences: 5, syllables: 200 })).traffic).toBeNull();
    expect(f.level(8.91)).toEqual({ de: "≈ Schuljahr 9", en: "≈ school year 9" });
  });

  it("alle Formeln geprüft (verified), Karten Flesch-Szigriszt, Crawford, LIX", () => {
    expect(es.formulas.map((f) => [f.id, f.status])).toEqual([
      ["fleschSzigriszt", "verified"],
      ["crawford", "verified"],
      ["lix", "verified"],
    ]);
    expect(es.cards.map((c) => (c.kind === "formula" ? c.formula : c.id))).toEqual([
      "fleschSzigriszt",
      "crawford",
      "lix",
    ]);
  });
});

describe("Spanische Textregeln", () => {
  it("¿ und ¡ am Satzanfang, danach Großbuchstabe", () => {
    expect(splitSentences("Hola. ¿Qué tal? ¡Muy bien! Adiós.", es.text)).toEqual([
      "Hola.",
      "¿Qué tal?",
      "¡Muy bien!",
      "Adiós.",
    ]);
    // nach ¿ kleingeschrieben: kein neuer Satz
    expect(splitSentences("Hola. ¿qué tal?", es.text)).toEqual(["Hola. ¿qué tal?"]);
  });

  it("«…», afirmó bleibt ein Satz; Doppelpunkt und Semikolon trennen nicht", () => {
    expect(splitSentences("«La claridad es clave», afirmó. Luego salió.", es.text)).toEqual([
      "«La claridad es clave», afirmó.",
      "Luego salió.",
    ]);
    expect(splitSentences("Dijo: Vamos; Ahora.", es.text)).toHaveLength(1);
  });

  it("Abkürzungen: ein Wort, kein Satzende, feste Silben", () => {
    const text = "La Sra. García y el Dr. Pérez leen libros, revistas, etc., en casa.";
    expect(splitSentences(text, es.text)).toEqual([text]);
    expect(tokenizeWords(text, {}, es.text)).toContain("Sra.");
    expect(tokenizeWords(text, {}, es.text)).toContain("etc.");
    expect(countWordSyllables("Sra.", es)).toBe(3);
    expect(countWordSyllables("etc.", es)).toBe(4);
    expect(countWordSyllables("Dr.", es)).toBe(2);
  });

  it("ergänzte Abkürzungen Sres., Lic., aprox.", () => {
    const text = "Los Sres. Ruiz y el Lic. Gómez llegaron aprox. a las tres.";
    expect(splitSentences(text, es.text)).toEqual([text]);
    expect(countWordSyllables("Sres.", es)).toBe(3);
    expect(countWordSyllables("Lic.", es)).toBe(4);
    expect(countWordSyllables("aprox.", es)).toBe(7);
  });

  it("Zahlen und Prozentzeichen sind keine Wörter", () => {
    expect(tokenizeWords("En 2023 el 40 % no vino.", {}, es.text)).toEqual([
      "En",
      "el",
      "no",
      "vino",
    ]);
  });

  it("Wörter ohne Vokal zählen als Wort mit 0 Silben", () => {
    const r = analyzeText("Pst, ven.", {}, es);
    expect(r.words).toBe(2);
    expect(r.syllables).toBe(1);
  });
});

describe("Spanische Stil-Hinweise", () => {
  it("Nominalstil: Endungen ab 7 Buchstaben, Ausnahmen", () => {
    expect(isNominalization("investigación", es.style)).toBe(true);
    expect(isNominalization("notificaciones", es.style)).toBe(true);
    expect(isNominalization("comprensibilidad", es.style)).toBe(true);
    expect(isNominalization("procedimiento", es.style)).toBe(true);
    expect(isNominalization("universidad", es.style)).toBe(false);
    expect(isNominalization("experiencias", es.style)).toBe(false);
    expect(isNominalization("canción", es.style)).toBe(false);
    for (const w of [
      "sociedades",
      "cantidad",
      "propiedad",
      "voluntades",
      "Navidad",
      "televisión",
      "religiones",
      "ocasión",
    ]) {
      expect(isNominalization(w, es.style), w).toBe(false);
    }
  });

  it("Unicode-NFC: zerlegtes „ó“ (o + U+0301) zählt wie vorkomponiertes", () => {
    const decomposed = "investigacio\u0301n";
    expect(decomposed).not.toBe("investigación");
    expect(isNominalization(decomposed, es.style)).toBe(true);
    // Ausnahmeliste und Silben greifen auch bei zerlegter Schreibweise
    expect(isNominalization("televisio\u0301n", es.style)).toBe(false);
    expect(countWordSyllables("ri\u0301o", es)).toBe(2);
    expect(isParticipleEs("encubierta")).toBe(true);
    // ganzer Text: Nominalstil, Silben und Passiv-Verdacht wie bei vorkomponiertem Text
    const text = "La investigacio\u0301n fue aprobada. El ri\u0301o es fri\u0301o.";
    const composed = text.normalize("NFC");
    const a = analyzeText(text, {}, es);
    const b = analyzeText(composed, {}, es);
    expect(a.syllables).toBe(b.syllables);
    expect(a.letters).toBe(b.letters);
    const styleA = analyzeStyle(tokenize(text, {}, es.text), es.style);
    expect(styleA.nominalWords).toBe(1);
    expect(styleA.passiveSentences).toBe(1);
  });

  it("Füllwörter, auch „o sea“ und „en realidad“", () => {
    const fillers = (s: string) => findFillers(tokenizeWords(s, {}, es.text), es.style);
    expect(fillers("Es realmente fácil, o sea, muy simple.")).toEqual(["realmente", "o sea"]);
    expect(fillers("En realidad no lo sé.")).toEqual(["En realidad"]);
  });

  it("Partizipien", () => {
    for (const w of ["aprobado", "revisadas", "construidos", "escrito", "hechas", "resuelta"]) {
      expect(isParticipleEs(w), w).toBe(true);
    }
    for (const w of ["nada", "cada", "vida", "estado", "resultados", "Aprobado", "casa"]) {
      expect(isParticipleEs(w), w).toBe(false);
    }
  });

  it("Passiv-Verdacht: Form von „ser“ direkt vor Partizip, dazwischen nur Liste", () => {
    const words = (s: string) => tokenizeWords(s, {}, es.text);
    expect(hasPassiveHintEs(words("La ley fue aprobada ayer."))).toBe(true);
    expect(hasPassiveHintEs(words("El informe ha sido escrito por Ana."))).toBe(true);
    expect(hasPassiveHintEs(words("La ley no fue finalmente aprobada."))).toBe(true);
    expect(hasPassiveHintEs(words("El problema es que nadie ha terminado."))).toBe(false);
    expect(hasPassiveHintEs(words("Ana aprobó la ley."))).toBe(false);
    expect(hasPassiveHintEs(words("Es un resultado claro."))).toBe(false);
  });

  it("Adjektive nach „ser“ sind kein Passiv (alle vier Formen)", () => {
    const words = (s: string) => tokenizeWords(s, {}, es.text);
    expect(hasPassiveHintEs(words("El tema es complicado."))).toBe(false);
    expect(hasPassiveHintEs(words("Las clases son aburridas."))).toBe(false);
    expect(hasPassiveHintEs(words("Los niños son muy educados."))).toBe(false);
    for (const w of ["adecuada", "privados", "parecidas", "desgraciado"]) {
      expect(isParticipleEs(w), w).toBe(false);
    }
  });

  it("„era/eras“ nach Artikel oder Demonstrativ ist das Substantiv", () => {
    const words = (s: string) => tokenizeWords(s, {}, es.text);
    expect(hasPassiveHintEs(words("La era dorada terminó."))).toBe(false);
    expect(hasPassiveHintEs(words("Esa era pasada fue difícil."))).toBe(false);
    expect(hasPassiveHintEs(words("Las eras glaciales cambiaron todo."))).toBe(false);
    // als Form von „ser“ weiterhin Verdacht
    expect(hasPassiveHintEs(words("El puente era construido por obreros."))).toBe(true);
  });

  it("ergänzte unregelmäßige Partizipien (alle vier Formen)", () => {
    for (const w of [
      "envuelto",
      "disuelta",
      "absueltos",
      "provistas",
      "predicho",
      "contradicha",
      "reescritos",
      "transcritas",
      "reabierto",
      "encubierta",
    ]) {
      expect(isParticipleEs(w), w).toBe(true);
    }
  });

  it("analyzeStyle mit spanischen Regeln", () => {
    const style = analyzeStyle(
      tokenize("La propuesta fue aprobada. Realmente es la mejor solución.", {}, es.text),
      es.style
    );
    expect(style.passiveSentences).toBe(1);
    expect(style.fillerWords).toBe(1);
    expect(style.nominalWords).toBe(1);
  });
});
