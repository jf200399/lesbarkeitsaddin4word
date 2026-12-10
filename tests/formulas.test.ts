import { describe, expect, it } from "vitest";
import {
  fleschAmstad,
  lix,
  wienerSachtextformel1,
  wienerSachtextformel2,
  wienerSachtextformel3,
  wienerSachtextformel4,
} from "../src/analysis/formulas";

describe("fleschAmstad", () => {
  it("berechnet 180 − ASL − 58,5 × ASW", () => {
    // 180 − 15 − 58,5 × 1,8 = 59,7
    const result = fleschAmstad(15, 1.8);
    expect(result.value).toBeCloseTo(59.7, 10);
    expect(result.label).toBe("mittelschwer");
  });

  it("begrenzt auf 0–100 und behält den unbegrenzten Wert", () => {
    const high = fleschAmstad(4.5, 1); // 180 − 4,5 − 58,5 = 117
    expect(high.value).toBe(100);
    expect(high.unclampedValue).toBeCloseTo(117, 10);
    expect(high.label).toBe("sehr leicht");

    const low = fleschAmstad(40, 2.5); // 180 − 40 − 146,25 = −6,25
    expect(low.value).toBe(0);
    expect(low.unclampedValue).toBeCloseTo(-6.25, 10);
    expect(low.label).toBe("sehr schwer (wissenschaftlich)");
  });

  it.each([
    [29.9, "sehr schwer (wissenschaftlich)"],
    [30, "schwer"],
    [49.9, "schwer"],
    [50, "mittelschwer"],
    [60, "mittel"],
    [70, "mittelleicht"],
    [80, "leicht"],
    [89.9, "leicht"],
    [90, "sehr leicht"],
  ])("ordnet %d als „%s“ ein (Grenzwert gehört zur höheren Stufe)", (value, label) => {
    // ASW = 0 → Wert = 180 − ASL
    expect(fleschAmstad(180 - value, 0).label).toBe(label);
  });

  it.each([
    [100, "green"],
    [60, "green"],
    [59.9, "yellow"],
    [50, "yellow"],
    [49.9, "red"],
    [0, "red"],
  ])("Ampel: %d → %s (grün ab 60, rot unter 50)", (value, traffic) => {
    expect(fleschAmstad(180 - value, 0).traffic).toBe(traffic);
  });

  it("ordnet den angezeigten (gerundeten) Wert ein", () => {
    // 59,96 wird als „60,0“ angezeigt → grün und „mittel“
    const result = fleschAmstad(180 - 59.96, 0);
    expect(result.traffic).toBe("green");
    expect(result.label).toBe("mittel");
  });
});

describe("wienerSachtextformel1", () => {
  it("berechnet 0,1935·MS + 0,1672·SL + 0,1297·IW − 0,0327·ES − 0,875", () => {
    // 0,1935·20 + 0,1672·15 + 0,1297·30 − 0,0327·50 − 0,875
    // = 3,87 + 2,508 + 3,891 − 1,635 − 0,875 = 7,759
    const result = wienerSachtextformel1(20, 15, 30, 50);
    expect(result.value).toBeCloseTo(7.759, 10);
    expect(result.label).toBe("≈ Schulstufe 8");
    expect(result.traffic).toBe("green");
  });

  // ES = 100 % ergibt −3,27 − 0,875 = −4,145; SL so wählen, dass der gewünschte Wert entsteht
  const wstfWithValue = (target: number) =>
    wienerSachtextformel1(0, (target + 4.145) / 0.1672, 0, 100);

  it.each([
    [7.9, "green"],
    [8, "yellow"],
    [10.9, "yellow"],
    [11, "red"],
  ])("Ampel: %d → %s (grün unter 8, rot ab 11)", (value, traffic) => {
    const result = wstfWithValue(value);
    expect(result.value).toBeCloseTo(value, 10);
    expect(result.traffic).toBe(traffic);
  });

  it("ordnet den angezeigten (gerundeten) Wert ein: 7,96 → „8,0“ → gelb", () => {
    expect(wstfWithValue(7.96).traffic).toBe("yellow");
  });
});

describe("wienerSachtextformel2–4", () => {
  // MS = 20, SL = 15, IW = 30
  it("WSTF2 = 0,2007·MS + 0,1682·SL + 0,1373·IW − 2,779", () => {
    // 4,014 + 2,523 + 4,119 − 2,779 = 7,877
    expect(wienerSachtextformel2(20, 15, 30).value).toBeCloseTo(7.877, 10);
  });

  it("WSTF3 = 0,2963·MS + 0,1905·SL − 1,1144", () => {
    // 5,926 + 2,8575 − 1,1144 = 7,6691
    expect(wienerSachtextformel3(20, 15).value).toBeCloseTo(7.6691, 10);
  });

  it("WSTF4 = 0,2744·MS + 0,2656·SL − 1,693", () => {
    // 5,488 + 3,984 − 1,693 = 7,779
    const result = wienerSachtextformel4(20, 15);
    expect(result.value).toBeCloseTo(7.779, 10);
    expect(result.label).toBe("≈ Schulstufe 8");
    expect(result.traffic).toBe("green"); // 7,8 < 8
  });
});

describe("lix", () => {
  it("berechnet ASL + Anteil langer Wörter in Prozent", () => {
    const result = lix(12, 25);
    expect(result.value).toBe(37);
    expect(result.label).toBe("leicht");
  });

  it.each([
    [39.9, "leicht", "green"],
    [40, "mittel", "yellow"],
    [49.9, "mittel", "yellow"],
    [50, "schwer", "red"],
    [59.9, "schwer", "red"],
    [60, "sehr schwer (Fachtext)", "red"],
  ])("ordnet %d als „%s“ / %s ein", (value, label, traffic) => {
    const result = lix(value, 0);
    expect(result.label).toBe(label);
    expect(result.traffic).toBe(traffic);
  });
});
