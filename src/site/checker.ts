/*
 * Seite „Lesbarkeit im Browser prüfen“ (pruefen.html, en/check.html): Gerüst mit Textfeld,
 * Bedienelementen und leerem Ergebnisbereich. Die Texte kommen aus src/i18n (web.page),
 * die Steuerung aus src/web/checker.ts (gebündelt als checker.js, webpack.config.js).
 *
 * Einzige Seite mit Skript. Die Content-Security-Policy erlaubt nur Skript, Stylesheet und
 * Bilder von derselben Adresse und verbietet jede Verbindung nach außen (connect-src 'none',
 * form-action 'none'): Der Browser selbst verhindert, dass die Seite Text verschickt.
 */

import type { UiLanguage } from "../analysis/languages/types";
import { messagesFor } from "../i18n";
import { esc } from "./html";

/** Content-Security-Policy der Seite. 'unsafe-inline' nur für das <style> des Seitengerüsts. */
export const CHECKER_CSP = [
  "default-src 'none'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self'",
  "connect-src 'none'",
  "form-action 'none'",
  "base-uri 'none'",
].join("; ");

/** Skript und Stylesheet der Seite (im Wurzelordner von dist/). */
export const CHECKER_FILES = { script: "checker.js", style: "checker.css" } as const;

export function checkerHead(root: string): string {
  return [
    `<link rel="stylesheet" href="${root}${CHECKER_FILES.style}" />`,
    `<script defer src="${root}${CHECKER_FILES.script}"></script>`,
  ].join("\n    ");
}

export interface CheckerParts {
  /** Link zur Startseite (Add-in) und zur Seite des Obsidian-Plugins. */
  indexHref: string;
  obsidianHref: string;
}

export function checkerBody(ui: UiLanguage, parts: CheckerParts): string {
  const p = messagesFor(ui).web.page;
  const addinName = ui === "de" ? "Word-Add-in" : "Word add-in";
  const obsidianName = ui === "de" ? "Obsidian-Plugin" : "Obsidian plugin";
  return `
<p>${esc(p.intro)}</p>
<div class="note"><p>${esc(p.local)}</p></div>
<div class="note"><p>${esc(p.experiment)}</p></div>
<noscript><p class="note">${esc(p.noscript)}</p></noscript>

<div id="app" class="checker" hidden>
<section class="input">
<div class="controls">
<fieldset>
<legend>${esc(p.scopeLegend)}</legend>
<label><input type="radio" name="scope" id="scope-all" value="document" checked /> ${esc(p.scopeAll)}</label>
<label><input type="radio" name="scope" id="scope-selection" value="selection" /> ${esc(p.scopeSelection)}</label>
</fieldset>
<label>${esc(p.analysisLanguage)}<select id="analysis-language"></select></label>
<label><input type="checkbox" id="exclude-headings" /> ${esc(p.excludeHeadings)}</label>
</div>
<div class="actions">
<button type="button" id="analyze" class="primary">${esc(p.analyze)}</button>
<button type="button" id="clear" class="secondary">${esc(p.clear)}</button>
</div>
<p id="status" class="status" role="status" hidden></p>
<label class="text-label" for="text-input">${esc(p.textLabel)}</label>
<textarea id="text-input" spellcheck="false" placeholder="${esc(p.placeholder)}"></textarea>
<div id="reading-view" class="reading-view" tabindex="0" hidden></div>
<p class="hint">${esc(p.textHint)}</p>
<div class="long-sentences">
<label class="threshold">${esc(p.highlightBefore)} <input type="number" id="highlight-min-words" min="5" max="100" step="1" /> ${esc(p.highlightAfter)}</label>
<button type="button" id="show-long" class="secondary">${esc(p.showLong)}</button>
<button type="button" id="edit-text" class="secondary" hidden>${esc(p.editText)}</button>
</div>
<p class="hint">${esc(p.highlightHint)}</p>
</section>

<section class="output">
<div id="results" class="results"></div>
<section id="comparison" class="comparison-area" hidden></section>
<section id="export" class="export" hidden>
<h2>${esc(p.exportHeading)}</h2>
<div class="actions">
<button type="button" id="export-markdown" class="secondary">${esc(p.exportMarkdown)}</button>
<button type="button" id="export-text" class="secondary">${esc(p.exportText)}</button>
</div>
<p class="hint">${esc(p.exportHint)}</p>
<div id="export-fallback" hidden>
<p class="hint">${esc(p.exportFallback)}</p>
<textarea id="export-output" rows="10" readonly></textarea>
</div>
</section>
</section>
</div>

<p class="muted">${esc(p.disclaimer)}</p>
<p>${esc(p.addinLink)} <a href="${parts.indexHref}">${addinName}</a> · <a href="${parts.obsidianHref}">${obsidianName}</a></p>`;
}
