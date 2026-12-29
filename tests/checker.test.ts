// @vitest-environment jsdom
/*
 * Seite „Lesbarkeit im Browser prüfen“: erzeugtes HTML laden, Steuerung starten, bedienen.
 */

import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { getProfile } from "../src/analysis/languages";
import type { UiLanguage } from "../src/analysis/languages/types";
import { messagesFor, setSurface, setUiLanguage, t } from "../src/i18n";
import { renderChecker } from "../src/site/pages";
import { LANGUAGE_STORAGE_KEY, startChecker } from "../src/web/checker";
/** Kurzer deutscher Text mit einem langen Satz in der Mitte. */
const SAMPLE =
  "Der Bericht liegt vor. Die Arbeitsgruppe hat in den vergangenen Monaten zahlreiche " +
  "Stellungnahmen aus Verwaltung, Wissenschaft und Zivilgesellschaft ausgewertet und daraus " +
  "Empfehlungen für eine verständlichere Kommunikation abgeleitet. Sie werden nun beraten.";

function load(ui: UiLanguage): void {
  const parsed = new DOMParser().parseFromString(renderChecker(ui), "text/html");
  document.documentElement.lang = parsed.documentElement.lang;
  document.body.innerHTML = parsed.body.innerHTML;
  startChecker();
}

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const field = () => $<HTMLTextAreaElement>("text-input");

function click(id: string): void {
  $(id).click();
}

beforeEach(() => {
  window.localStorage.clear();
  // jsdom kennt scrollIntoView nicht
  Element.prototype.scrollIntoView = () => {};
});

afterEach(() => {
  setSurface("addin");
  setUiLanguage("de");
});

describe("Seite zum Prüfen im Browser", () => {
  it("startet mit der Sprache der Seite und zeigt die Bedienung", () => {
    load("de");
    expect($("app").hidden).toBe(false);
    const select = $<HTMLSelectElement>("analysis-language");
    expect(select.value).toBe("de");
    expect(select.options).toHaveLength(12);
    expect(select.options[0].textContent).toBe("Deutsch");

    load("en");
    expect($<HTMLSelectElement>("analysis-language").value).toBe("en");
    expect($<HTMLSelectElement>("analysis-language").options[0].textContent).toBe("Czech");
  });

  it("verlangt einen Text", () => {
    load("de");
    click("analyze");
    expect($("status").textContent).toBe(messagesFor("de").web.status.emptyText);
    expect($("results").childElementCount).toBe(0);
    expect($("export").hidden).toBe(true);
  });

  it("analysiert den Text wie das Add-in und spricht vom Textfeld statt vom Dokument", () => {
    load("de");
    field().value = SAMPLE;
    click("analyze");
    const results = $("results");
    expect(results.querySelectorAll(".card").length).toBeGreaterThan(0);
    expect(results.textContent).toContain("Flesch");
    expect(results.textContent).toContain("Textfeld");
    expect(results.textContent).not.toContain("Dokument");
    expect($("status").textContent).toBe("Analysiert: gesamter Text.");
    expect($("export").hidden).toBe(false);
  });

  it("analysiert auf Wunsch nur die Markierung, sonst mit Hinweis den ganzen Text", () => {
    load("de");
    field().value = "Ein Satz. Noch ein Satz mit mehr Wörtern.";
    $<HTMLInputElement>("scope-selection").checked = true;
    field().setSelectionRange(0, 9);
    click("analyze");
    expect($("status").textContent).toBe("Analysiert: Markierung.");
    expect($("results").querySelector("table.raw")!.textContent).toContain("Wörter2");

    field().setSelectionRange(3, 3);
    click("analyze");
    expect($("status").textContent).toBe(t().status.fellBack);
  });

  it("Klick auf eine Ursache markiert die Stelle im Textfeld", () => {
    load("de");
    const text = "Kurz. " + SAMPLE;
    field().value = text;
    click("analyze");
    const sentence = $("results").querySelector<HTMLButtonElement>(".causes .cause")!;
    sentence.click();
    const selected = text.slice(field().selectionStart, field().selectionEnd);
    expect(selected.length).toBeGreaterThan(20);
    expect(sentence.textContent).toContain(selected.slice(0, 20));

    field().value = "Ganz anderer Text.";
    sentence.click();
    expect($("status").textContent).toBe(t().status.notFound);
  });

  it("merkt sich die Sprache des Textes, nicht den Text", () => {
    load("de");
    const select = $<HTMLSelectElement>("analysis-language");
    select.value = "fr";
    select.dispatchEvent(new Event("change"));
    expect(window.localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe("fr");

    field().value = "Le chat dort. Il fait beau aujourd'hui.";
    click("analyze");
    expect($("results").textContent).toContain(getProfile("fr").formulas[0].title.de);
    expect(Object.values(window.localStorage).join(" ")).not.toContain("chat");

    load("de");
    expect($<HTMLSelectElement>("analysis-language").value).toBe("fr");
  });

  it("Text löschen leert Textfeld und Ergebnis", () => {
    load("de");
    field().value = SAMPLE;
    click("analyze");
    click("clear");
    expect(field().value).toBe("");
    expect($("results").childElementCount).toBe(0);
    expect($("export").hidden).toBe(true);
  });
});

describe("Texte für die Webseite", () => {
  it("ersetzen nur auf der Webseite die Texte, die vom Dokument sprechen", () => {
    setUiLanguage("de");
    expect(t().results.causesHint).toContain("Dokument");
    setSurface("web");
    expect(t().results.causesHint).toContain("Textfeld");
    expect(t().scope.document).toBe("gesamter Text");
    expect(t().scope.selection).toBe("Markierung");
    setUiLanguage("en");
    expect(t().results.causesHint).toContain("text field");
    setSurface("addin");
    expect(t().results.causesHint).toContain("document");
  });
});
