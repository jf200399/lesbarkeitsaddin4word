import { describe, expect, it } from "vitest";

// Smoke-Test: prüft nur, dass Vitest läuft und Unicode-Regex (\p{L}, Flag u) funktioniert.
// Kann entfernt werden, sobald echte Tests für src/analysis existieren.
describe("Testsetup", () => {
  it("erkennt deutsche Buchstaben per Unicode-Regex", () => {
    const words = "Größe, Übel und Maß".match(/\p{L}+/gu);
    expect(words).toEqual(["Größe", "Übel", "und", "Maß"]);
  });
});
