/*
 * Beispieltexte mit von Hand gezählten Erwartungswerten.
 * Silbenzahlen und Buchstaben pro Wort stehen in den Kommentaren, damit sich
 * jede Zahl nachprüfen lässt.
 */

export interface Fixture {
  name: string;
  text: string;
  expected: {
    raw: {
      sentences: number;
      words: number;
      syllables: number;
      characters: number;
      longWords: number;
      polysyllables: number;
      monosyllables: number;
      longestSentenceWords: number;
    };
    fleschAmstad: number;
    wstf1: number;
    wstf2: number;
    wstf3: number;
    wstf4: number;
    lix: number;
    /** Häufigste lange Wörter in erwarteter Reihenfolge. */
    frequentLongWords: string[];
  };
}

export const fixtures: Fixture[] = [
  {
    name: "Einfacher Text",
    // Der(1/3) Hund(1/4) bellt(1/5).
    // Die(1/3) Katze(2/5) schläft(1/7) auf(1/3) dem(1/3) Sofa(2/4).
    // (Silben/Buchstaben)
    text: "Der Hund bellt. Die Katze schläft auf dem Sofa.",
    expected: {
      raw: {
        sentences: 2,
        words: 9,
        syllables: 11,
        characters: 39, // 13 + 26 Zeichen ohne Leerzeichen
        longWords: 1, // schläft
        polysyllables: 0,
        monosyllables: 7,
        longestSentenceWords: 6,
      },
      // ASL = 4,5; ASW = 11/9; 180 − 4,5 − 58,5 × 11/9 = 104 → begrenzt auf 100
      fleschAmstad: 100,
      // MS = 0; SL = 4,5; IW = 11,11 %; ES = 77,78 %
      // 0,1672 × 4,5 + 0,1297 × 11,11 − 0,0327 × 77,78 − 0,875 = −1,2248
      wstf1: -1.22482,
      // WSTF2: 0,1682 × 4,5 + 0,1373 × 11,11 − 2,779 = −0,49654
      wstf2: -0.49654,
      // WSTF3: 0,1905 × 4,5 − 1,1144 = −0,25715
      wstf3: -0.25715,
      // WSTF4: 0,2656 × 4,5 − 1,693 = −0,4978
      wstf4: -0.4978,
      // 4,5 + 11,11 = 15,61
      lix: 15.6111,
      frequentLongWords: ["schläft"],
    },
  },
  {
    name: "Nominalstil",
    // Die(1/3) Verständlichkeit(4/16) amtlicher(3/9) Bekanntmachungen(5/16) wird(1/4)
    // durch(1/5) die(1/3) Verwendung(3/10) von(1/3) Substantivierungen(6/18)
    // erheblich(3/9) beeinträchtigt(4/14).
    // Bürger(2/6) verstehen(3/9) den(1/3) Text(1/4) oft(1/3) nicht(1/5).
    text:
      "Die Verständlichkeit amtlicher Bekanntmachungen wird durch die Verwendung von " +
      "Substantivierungen erheblich beeinträchtigt. Bürger verstehen den Text oft nicht.",
    expected: {
      raw: {
        sentences: 2,
        words: 18,
        syllables: 42, // 33 + 9
        characters: 142, // 110 Buchstaben + 1 Punkt; 30 Buchstaben + 1 Punkt
        longWords: 8,
        polysyllables: 8,
        monosyllables: 9,
        longestSentenceWords: 12,
      },
      // ASL = 9; ASW = 42/18; 180 − 9 − 58,5 × 2,333 = 34,5
      fleschAmstad: 34.5,
      // MS = 44,44 %; SL = 9; IW = 44,44 %; ES = 50 %
      // 8,6 + 1,5048 + 5,7644 − 1,635 − 0,875 = 13,3592
      wstf1: 13.35924,
      // WSTF2: 0,2007 × 44,44 + 0,1682 × 9 + 0,1373 × 44,44 − 2,779 = 8,92 + 1,5138 + 6,1022 − 2,779 = 13,757
      wstf2: 13.75702,
      // WSTF3: 0,2963 × 44,44 + 0,1905 × 9 − 1,1144 = 13,1689 + 1,7145 − 1,1144 = 13,769
      wstf3: 13.76899,
      // WSTF4: 0,2744 × 44,44 + 0,2656 × 9 − 1,693 = 12,1956 + 2,3904 − 1,693 = 12,893
      wstf4: 12.89296,
      // 9 + 44,44 = 53,44
      lix: 53.4444,
      // alle je einmal → Reihenfolge des ersten Vorkommens; „Bürger“ (2 Silben, 6 Buchstaben) zählt nicht
      frequentLongWords: [
        "Verständlichkeit",
        "amtlicher",
        "Bekanntmachungen",
        "Verwendung",
        "Substantivierungen",
        "erheblich",
        "beeinträchtigt",
        "verstehen",
      ],
    },
  },
];
