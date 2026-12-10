// @vitest-environment jsdom
/*
 * Anzeige von Profil-Eigenschaften, die das deutsche Profil nicht nutzt:
 * Formeln mit Status „unverified“ und reine Hinweiskarten. Dafür ersetzt ein
 * Testprofil (Kopie des deutschen mit Änderungen) das Register.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import type { LanguageProfile } from "../src/analysis/languages/types";

vi.mock("../src/analysis/languages", async (importOriginal) => {
  const original = await importOriginal<typeof import("../src/analysis/languages")>();
  const de = original.getProfile("de");
  const testProfile: LanguageProfile = {
    ...de,
    formulas: de.formulas.map((f) => (f.id === "lix" ? { ...f, status: "unverified" } : f)),
    cards: [
      ...de.cards.filter((c) => c.kind === "formula" && c.formula !== "wstf1"),
      {
        kind: "hint",
        id: "noGrade",
        title: { de: "Klassenstufe", en: "School grade" },
        text: { de: "Keine einfache, anerkannte Formel.", en: "No simple, accepted formula." },
      },
    ],
  };
  return { ...original, getProfile: () => testProfile };
});

const { analyzeText } = await import("../src/analysis");
const { getProfile } = await import("../src/analysis/languages");
const { exportMarkdown } = await import("../src/taskpane/export");
const { renderResults } = await import("../src/taskpane/render");
const { setUiLanguage } = await import("../src/i18n");
const { fixtures } = await import("./fixtures/texts");

const noop = { onSentenceClick: () => {}, onWordClick: () => {} };

afterEach(() => setUiLanguage("de"));

describe("Karten aus dem Sprachprofil", () => {
  const result = analyzeText(fixtures[1].text, {}, getProfile("de"));

  it("zeigt Karten in der Reihenfolge des Profils, Hinweiskarte grau ohne Wert", () => {
    const container = document.createElement("div");
    renderResults(container, result, noop);
    const cards = [...container.querySelectorAll(".card")];
    expect(cards.map((c) => c.querySelector(".card-name")!.textContent)).toEqual([
      "Flesch (Amstad)",
      "LIX",
      "Klassenstufe",
    ]);
    const hint = cards[2];
    expect(hint.classList.contains("hint-card")).toBe(true);
    expect(hint.querySelector(".card-value")).toBeNull();
    expect(hint.querySelector(".card-traffic")).toBeNull();
    expect(hint.textContent).toContain("Keine einfache, anerkannte Formel.");
  });

  it("kennzeichnet ungeprüfte Formeln als „vorläufig“ (Karte und Details)", () => {
    const container = document.createElement("div");
    renderResults(container, result, noop);
    const cards = [...container.querySelectorAll(".card")];
    expect(cards[0].querySelector(".preliminary")).toBeNull();
    expect(cards[1].querySelector(".preliminary")!.textContent).toBe("vorläufig");
    const lixDetail = [...container.querySelectorAll(".formula-name")].find((e) =>
      e.textContent!.startsWith("LIX")
    )!;
    expect(lixDetail.querySelector(".preliminary")).not.toBeNull();
  });

  it("Export: „vorläufig“ und Hinweiskarte, auch auf Englisch", () => {
    setUiLanguage("en");
    const md = exportMarkdown({
      result,
      scope: "document",
      fellBackToDocument: false,
      excluded: null,
      analyzedAt: new Date(2026, 11, 10),
      comparison: null,
    });
    expect(md).toMatch(/\| LIX \(preliminary\) \| [\d.]+ \|/);
    expect(md).toContain("| School grade | – | No simple, accepted formula. | – |");
  });
});
