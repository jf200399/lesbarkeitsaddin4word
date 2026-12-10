import { describe, expect, it } from "vitest";
import {
  countCharacters,
  countLetters,
  splitSentences,
  tokenize,
  tokenizeWords,
} from "../src/analysis/tokenize";

describe("splitSentences", () => {
  it("trennt an . ! ? vor Großbuchstaben", () => {
    expect(splitSentences("Das ist gut. Ist das gut? Ja! Sehr gut.")).toEqual([
      "Das ist gut.",
      "Ist das gut?",
      "Ja!",
      "Sehr gut.",
    ]);
  });

  it("trennt nicht, wenn ein Kleinbuchstabe folgt", () => {
    expect(splitSentences("Warum? weil es so ist.")).toEqual(["Warum? weil es so ist."]);
  });

  it("erkennt Auslassungspunkte (… und ...) als Satzende vor Großbuchstaben", () => {
    expect(splitSentences("Er wartete … Dann ging er. Sie wartete... Dann kam sie.")).toEqual([
      "Er wartete …",
      "Dann ging er.",
      "Sie wartete...",
      "Dann kam sie.",
    ]);
  });

  it("wertet Absatz- und Zeilenumbrüche als Satzgrenze", () => {
    expect(
      splitSentences("Überschrift\nErster Absatz\r\nZweiter Absatz\rDritter\vVierter")
    ).toEqual(["Überschrift", "Erster Absatz", "Zweiter Absatz", "Dritter", "Vierter"]);
  });

  it("wertet Tabellenzellen-Enden aus Word (\\u0007) als Satzgrenze", () => {
    expect(splitSentences("Zelle eins\u0007Zelle zwei\u0007")).toEqual([
      "Zelle eins",
      "Zelle zwei",
    ]);
  });

  it("behält schließende Anführungszeichen beim Satz", () => {
    expect(splitSentences("Er sagte: „Komm her.“ Dann ging er.")).toEqual([
      "Er sagte: „Komm her.“",
      "Dann ging er.",
    ]);
  });

  it("erkennt Satzanfänge mit öffnendem Anführungszeichen", () => {
    expect(splitSentences("Er ging. „Warte!“, rief sie.")).toEqual([
      "Er ging.",
      "„Warte!“, rief sie.",
    ]);
  });

  it("verwirft leere Sätze", () => {
    expect(splitSentences("\n\n  Satz eins.  \n\n")).toEqual(["Satz eins."]);
  });

  describe("Abkürzungen", () => {
    it.each([
      ["Das gilt z. B. für Äpfel.", 1],
      ["Das gilt z.B. für Äpfel.", 1],
      ["Das heißt d. h. Nichts.", 1],
      ["Wir trafen Dr. Müller und Prof. Schmidt.", 1],
      ["Siehe Nr. 5 und vgl. Abs. 3.", 1],
      ["Das kostet ca. 5 Euro, inkl. Steuer.", 1],
      ["Das steht auf S. 12 im Buch.", 1],
      ["Ein Gespräch mit Hr. Meier und Fr. Schulz.", 1],
      ["Thomas H. Mann schrieb Bücher.", 1],
    ])("%s → %i Satz", (text, count) => {
      expect(splitSentences(text)).toHaveLength(count);
    });

    it("nachgestellte Abkürzungen (usw., etc.) beenden den Satz vor einem Großbuchstaben", () => {
      expect(splitSentences("Wir kaufen Äpfel, Birnen usw. Danach gehen wir.")).toEqual([
        "Wir kaufen Äpfel, Birnen usw.",
        "Danach gehen wir.",
      ]);
      expect(splitSentences("Äpfel, Birnen etc. Danach nichts.")).toHaveLength(2);
      // vor einem Kleinbuchstaben kein Satzende
      expect(splitSentences("Äpfel, Birnen usw. sind gesund.")).toHaveLength(1);
    });

    it("andere Abkürzungen beenden nie einen Satz", () => {
      expect(splitSentences("Er kam mit Dr. Meier. Dann ging er.")).toHaveLength(2);
      expect(splitSentences("Das gilt bzw. Herr Meier sagt es so.")).toHaveLength(1);
    });
  });

  describe("Ordnungszahlen und Datumsangaben", () => {
    it.each([
      "Wir treffen uns am 3. Oktober im Büro.",
      "Das 1. Kapitel ist kurz.",
      "Am 24.12. Abends feiern wir.",
      "Zum 100. Geburtstag kamen alle.",
    ])("%s → 1 Satz", (text) => {
      expect(splitSentences(text)).toHaveLength(1);
    });

    it("trennt nach einer Jahreszahl (4 Ziffern)", () => {
      expect(splitSentences("Er kam im Jahr 2024. Danach blieb er.")).toEqual([
        "Er kam im Jahr 2024.",
        "Danach blieb er.",
      ]);
    });

    it("trennt nach einem vollständigen Datum mit Jahr", () => {
      expect(splitSentences("Das war am 24.12.2026. Dann kam Neujahr.")).toHaveLength(2);
    });
  });

  it("trennt nach einer URL am Satzende", () => {
    expect(splitSentences("Siehe www.example.de. Dann weiter.")).toHaveLength(2);
  });
});

describe("tokenizeWords", () => {
  it("zählt Wörter mit Umlauten und ß", () => {
    expect(tokenizeWords("Größe, Übel und Maß.")).toEqual(["Größe", "Übel", "und", "Maß"]);
  });

  it("wertet Bindestrich-Komposita als ein Wort", () => {
    expect(tokenizeWords("Meine E-Mail-Adresse ändert sich.")).toEqual([
      "Meine",
      "E-Mail-Adresse",
      "ändert",
      "sich",
    ]);
  });

  it("zählt Ergänzungsstriche nicht mit („Ein- und Ausgang“)", () => {
    expect(tokenizeWords("Ein- und Ausgang")).toEqual(["Ein", "und", "Ausgang"]);
  });

  it("behandelt Apostroph-Formen als ein Wort", () => {
    expect(tokenizeWords("Wie geht’s dir? Geht's gut?")).toEqual([
      "Wie",
      "geht’s",
      "dir",
      "Geht's",
      "gut",
    ]);
  });

  it("zählt Zahlen standardmäßig nicht", () => {
    expect(tokenizeWords("Er kam 2024 mit 3,5 Kilo zurück.")).toEqual([
      "Er",
      "kam",
      "mit",
      "Kilo",
      "zurück",
    ]);
  });

  it("zählt Zahlen mit countNumbers in Textreihenfolge", () => {
    expect(tokenizeWords("Er kam 2024 mit 3,5 Kilo.", { countNumbers: true })).toEqual([
      "Er",
      "kam",
      "2024",
      "mit",
      "3,5",
      "Kilo",
    ]);
  });

  it("zählt URLs und E-Mail-Adressen standardmäßig nicht – auch nicht ihre Bestandteile", () => {
    expect(
      tokenizeWords("Schreib an max.muster@example.de oder besuche https://www.example.de/seite.")
    ).toEqual(["Schreib", "an", "oder", "besuche"]);
    expect(tokenizeWords("Siehe www.beispiel.de für mehr.")).toEqual(["Siehe", "für", "mehr"]);
  });

  it("zählt URLs und E-Mail-Adressen mit den Optionen als je ein Wort", () => {
    expect(
      tokenizeWords("Mail an max@example.de, siehe www.example.de.", {
        countEmails: true,
        countUrls: true,
      })
    ).toEqual(["Mail", "an", "max@example.de", "siehe", "www.example.de"]);
  });

  it("erkennt zerlegte Umlaute (NFD) als einen Buchstaben", () => {
    expect(tokenizeWords("Mädchen")).toEqual(["Mädchen"]);
  });

  it("entfernt bedingte Trennstriche aus Word", () => {
    expect(tokenizeWords("Lese\u00ADbarkeit und Lese\u001Fbarkeit")).toEqual([
      "Lesebarkeit",
      "und",
      "Lesebarkeit",
    ]);
  });

  it("wertet den geschützten Bindestrich aus Word (\\u001E) als Bindestrich", () => {
    expect(tokenizeWords("E\u001EMail")).toEqual(["E-Mail"]);
  });
});

describe("tokenize", () => {
  it("liefert Sätze mit ihren Wörtern", () => {
    expect(tokenize("Das ist gut. Wir gehen z. B. heim.")).toEqual([
      { text: "Das ist gut.", words: ["Das", "ist", "gut"] },
      { text: "Wir gehen z. B. heim.", words: ["Wir", "gehen", "z", "B", "heim"] },
    ]);
  });

  it("verwirft Sätze ohne Wörter (nur Zahlen oder Zeichen)", () => {
    expect(tokenize("Kapitel\n2024\n***\nText.")).toEqual([
      { text: "Kapitel", words: ["Kapitel"] },
      { text: "Text.", words: ["Text"] },
    ]);
  });
});

describe("countLetters", () => {
  it("zählt nur Buchstaben, ohne Bindestriche und Apostrophe", () => {
    expect(countLetters("E-Mail-Adresse")).toBe(12);
    expect(countLetters("geht’s")).toBe(5);
    expect(countLetters("Größe")).toBe(5);
  });
});

describe("countCharacters", () => {
  it("zählt Zeichen ohne Leerraum und Steuerzeichen", () => {
    expect(countCharacters("Ab c.\r\nD\u0007")).toBe(5);
  });
});
