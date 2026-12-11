// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { analyzeText } from "../src/analysis";
import { compareWithBaseline, createBaseline } from "../src/analysis/compare";
import { es } from "../src/analysis/languages/es";
import { it as italian } from "../src/analysis/languages/it";
import { pt } from "../src/analysis/languages/pt";
import { renderComparison, renderResults } from "../src/taskpane/render";
import { fixtures } from "./fixtures/texts";

const noop = { onSentenceClick: () => {}, onWordClick: () => {} };

let container: HTMLElement;
beforeEach(() => {
  container = document.createElement("div");
});

describe("renderResults", () => {
  it("zeigt die drei Index-Karten mit Wert und Einordnung", () => {
    renderResults(container, analyzeText(fixtures[1].text), noop);
    const cards = [...container.querySelectorAll(".card")];
    expect(cards.map((c) => c.querySelector(".card-name")!.textContent)).toEqual([
      "Flesch (Amstad)",
      "Wiener Sachtextformel",
      "LIX",
    ]);
    expect(cards[0].querySelector(".card-value")!.textContent).toBe("34,5");
    expect(cards[0].querySelector(".card-label")!.textContent).toBe("schwer");
    expect(cards[1].querySelector(".card-label")!.textContent).toBe("≈ Schulstufe 13");
  });

  it("zeigt den Hinweis für kurze Texte", () => {
    renderResults(container, analyzeText(fixtures[1].text), noop);
    expect(container.querySelector(".notice")!.textContent).toContain("nur 18 Wörter");
  });

  it("Italienisch: Gulpease mit Zeile „Einordnung und Ampel vorläufig“ samt Tooltip, Ampel bleibt", () => {
    renderResults(container, analyzeText("La legge è stata approvata ieri.", {}, italian), noop);
    const cards = [...container.querySelectorAll(".card")];
    const marks = cards.map((c) => c.querySelector(".card-rating-preliminary"));
    expect(marks.map((m) => m !== null)).toEqual([false, true, false]);
    expect(marks[1]!.textContent).toBe("Einordnung und Ampel vorläufig");
    expect(marks[1]!.getAttribute("title")).toBe(
      "Die Quelle der Formel ist geprüft, die Grenzwerte der Einordnung noch nicht."
    );
    expect(cards[1].querySelector(".card-label")!.textContent).not.toContain("vorläufig");
    expect(cards[1].querySelector(".card-traffic")!.className).toMatch(/green|yellow|red/);
  });

  it("Italienisch: Kurztext-Hinweis nennt Gulpease", () => {
    renderResults(container, analyzeText("La legge è stata approvata ieri.", {}, italian), noop);
    const notice = container.querySelector(".notice")!.textContent!;
    expect(notice).toContain("wenig aussagekräftig");
    expect(notice).toContain("Gulpease ist für Textproben ab 100 Wörtern gedacht.");
    renderResults(container, analyzeText(fixtures[1].text), noop);
    expect(container.querySelector(".notice")!.textContent).not.toContain("Gulpease");
  });

  it("zeigt bei Text ohne Wörter nur einen Hinweis", () => {
    renderResults(container, analyzeText("123 456"), noop);
    expect(container.querySelector(".card")).toBeNull();
    expect(container.textContent).toContain("keine Wörter");
  });

  it("ruft beim Klick auf Satz und Wort die Handler mit dem vollen Text auf", () => {
    const onSentenceClick = vi.fn();
    const onWordClick = vi.fn();
    renderResults(container, analyzeText(fixtures[1].text), { onSentenceClick, onWordClick });

    const [sentenceList, wordList] = container.querySelectorAll(".cause-list");
    (sentenceList.querySelector("button") as HTMLButtonElement).click();
    expect(onSentenceClick).toHaveBeenCalledWith(
      expect.stringMatching(/^Die Verständlichkeit amtlicher .* beeinträchtigt\.$/)
    );

    (wordList.querySelector("button") as HTMLButtonElement).click();
    expect(onWordClick).toHaveBeenCalledWith("Verständlichkeit");
  });

  it("fügt Text aus dem Dokument nur als Text ein, nicht als HTML", () => {
    renderResults(container, analyzeText("Ein <img src=x onerror=alert(1)> Satz."), noop);
    expect(container.querySelector("img")).toBeNull();
    expect(container.textContent).toContain("<img");
  });

  it("enthält die Details-Ansicht mit WSTF 2–4", () => {
    renderResults(container, analyzeText(fixtures[1].text), noop);
    const details = container.querySelector("details")!;
    expect(details.textContent).toContain("Wiener Sachtextformel 4");
    expect(details.open).toBe(false);
  });
});

describe("Stil-Hinweise", () => {
  const text =
    "Die Verwaltung prüft eigentlich die Umsetzung. Der Antrag wird geprüft. Eigentlich ist alles gut.";

  it("zeigt die drei Indikatoren mit Kennzahl", () => {
    renderResults(container, analyzeText(text), noop);
    const indicators = [...container.querySelectorAll(".style-indicator")];
    expect(indicators.map((d) => d.querySelector(".style-title")!.textContent)).toEqual([
      "Nominalstil",
      "Füllwörter",
      "Passiv-Verdacht",
    ]);
    expect(indicators[2].querySelector(".style-value")!.textContent).toBe(
      "1 von 3 Sätzen · 33,3 %"
    );
  });

  it("markiert per Klick Wörter und Passiv-Sätze", () => {
    const onSentenceClick = vi.fn();
    const onWordClick = vi.fn();
    renderResults(container, analyzeText(text), { onSentenceClick, onWordClick });
    const [nominal, filler, passive] = container.querySelectorAll(".style-indicator");

    (nominal.querySelector("button") as HTMLButtonElement).click();
    expect(onWordClick).toHaveBeenLastCalledWith("Verwaltung");
    (filler.querySelector("button") as HTMLButtonElement).click();
    expect(onWordClick).toHaveBeenLastCalledWith("eigentlich");
    (passive.querySelector("button") as HTMLButtonElement).click();
    expect(onSentenceClick).toHaveBeenCalledWith("Der Antrag wird geprüft.");
  });

  it("Spanisch: Hinweis „Passiv mit se wird nicht erkannt.“ beim Passiv-Verdacht", () => {
    renderResults(container, analyzeText("Se aprobó la ley. La ley fue aprobada.", {}, es), noop);
    const passive = container.querySelectorAll(".style-indicator")[2];
    expect(passive.querySelector(".style-note")!.textContent).toBe(
      "Passiv mit se wird nicht erkannt."
    );
    // Deutsch hat keinen solchen Hinweis
    renderResults(container, analyzeText("Der Antrag wird geprüft."), noop);
    expect(container.querySelector(".style-note")).toBeNull();
  });

  it("Portugiesisch: eigene Zeile „Passiv mit -se (Verdacht)“ mit Hinweis und Liste", () => {
    const onSentenceClick = vi.fn();
    renderResults(
      container,
      analyzeText("Vendem-se casas. A lei foi aprovada. Ele chama-se Pedro.", {}, pt),
      { onSentenceClick, onWordClick: vi.fn() }
    );
    const indicators = [...container.querySelectorAll(".style-indicator")];
    expect(indicators.map((d) => d.querySelector(".style-title")!.textContent)).toEqual([
      "Nominalstil",
      "Füllwörter",
      "Passiv-Verdacht",
      "Passiv mit -se (Verdacht)",
    ]);
    const se = indicators[3];
    expect(se.querySelector(".style-value")!.textContent).toBe("1 von 3 Sätzen · 33,3 %");
    expect(se.querySelector(".style-note")!.textContent).toBe(
      "Passiv mit vorangestelltem se wird nicht erkannt."
    );
    (se.querySelector("button") as HTMLButtonElement).click();
    expect(onSentenceClick).toHaveBeenCalledWith("Vendem-se casas.");
    // andere Sprachen: keine vierte Zeile
    renderResults(container, analyzeText("Der Antrag wird geprüft."), noop);
    expect(container.querySelectorAll(".style-indicator")).toHaveLength(3);
  });

  it("zeigt „Keine Fundstellen.“, wenn nichts gefunden wurde", () => {
    renderResults(container, analyzeText("Wir gehen heim. Es ist spät."), noop);
    const passive = container.querySelectorAll(".style-indicator")[2];
    expect(passive.textContent).toContain("Keine Fundstellen.");
  });
});

describe("renderComparison", () => {
  const handlers = { onSetBaseline: vi.fn(), onClearBaseline: vi.fn() };
  const before = analyzeText(fixtures[1].text);
  const after = analyzeText(fixtures[0].text);
  const baseline = createBaseline(
    before,
    "selection",
    fixtures[1].text,
    new Date("2026-12-10T14:30:00Z")
  );

  it("zeigt ohne Ausgangswert nur den Button zum Merken", () => {
    renderComparison(container, null, null, true, handlers);
    const buttons = [...container.querySelectorAll("button")];
    expect(buttons.map((b) => b.textContent)).toEqual(["Als Ausgangswert merken"]);
    expect(buttons[0].disabled).toBe(false);
  });

  it("deaktiviert den Button, solange es keine Analyse gibt", () => {
    renderComparison(container, null, null, false, handlers);
    expect(container.querySelector("button")!.disabled).toBe(true);
  });

  it("beschreibt den Ausgangswert, damit er ohne Vorwissen verständlich ist", () => {
    renderComparison(container, baseline, null, true, handlers);
    const info = container.querySelector(".baseline-info")!.textContent!;
    expect(info).toContain("10.12.2026");
    expect(info).toContain("Markierung");
    expect(info).toContain("18 Wörter");
    expect(info).toContain("Die Verständlichkeit amtlicher");
  });

  it("zeigt vorher, jetzt und Differenz mit Bewertung", () => {
    renderComparison(
      container,
      baseline,
      compareWithBaseline(baseline, after, "selection"),
      true,
      handlers
    );
    const fleschRow = [...container.querySelectorAll("tr")].find((tr) =>
      tr.textContent!.startsWith("Flesch")
    )!;
    const cells = [...fleschRow.querySelectorAll("td")].map((td) => td.textContent);
    expect(cells[0]).toBe("34,5");
    expect(cells[1]).toBe("100,0");
    expect(cells[2]).toBe("+65,5 leichter");
    expect(fleschRow.querySelector(".delta")!.classList.contains("better")).toBe(true);
  });

  it("warnt bei abweichendem Analysebereich", () => {
    renderComparison(
      container,
      baseline,
      compareWithBaseline(baseline, after, "document"),
      true,
      handlers
    );
    expect(container.textContent).toContain("bezieht sich auf Markierung");
  });

  it("bietet mit Ausgangswert Neu-Merken und Verwerfen an", () => {
    renderComparison(container, baseline, null, true, handlers);
    const buttons = [...container.querySelectorAll("button")];
    expect(buttons.map((b) => b.textContent)).toEqual([
      "Aktuelle Analyse als neuen Ausgangswert merken",
      "Ausgangswert verwerfen",
    ]);
    buttons[1].click();
    expect(handlers.onClearBaseline).toHaveBeenCalled();
  });
});
