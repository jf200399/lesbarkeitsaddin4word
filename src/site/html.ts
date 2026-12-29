/*
 * Grundgerüst der Seiten auf GitHub Pages (Startseite und Sprachseiten).
 * Statisches HTML ohne Skripte und ohne externe Ressourcen (Schriften, Zähler, CDNs):
 * Die Seiten laden nur sich selbst und das Icon. Ausnahme: die Seite zum Prüfen im Browser
 * (checker.ts) lädt ihr eigenes Skript und Stylesheet von derselben Adresse.
 */

import type { UiLanguage } from "../analysis/languages/types";

/** Text für HTML maskieren (Profiltexte, Wortlisten, Testtexte). */
export function esc(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

const CSS = `
:root {
  --text: #1f2328; --muted: #59636e; --bg: #ffffff; --panel: #f6f8fa; --border: #d1d9e0;
  --accent: #2b579a; --accent-text: #ffffff; --note: #fff8c5; --note-border: #d4a72c;
  --ok: #1a7f37; --fail: #cf222e;
}
@media (prefers-color-scheme: dark) {
  :root {
    --text: #e6edf3; --muted: #9198a1; --bg: #0d1117; --panel: #151b23; --border: #3d444d;
    --accent: #4f8ad6; --accent-text: #0d1117; --note: #2e2a14; --note-border: #9e7a1f;
    --ok: #3fb950; --fail: #f85149;
  }
}
* { box-sizing: border-box; }
body {
  margin: 0;
  font-family: "Segoe UI", system-ui, -apple-system, "Helvetica Neue", Arial, sans-serif;
  line-height: 1.6; color: var(--text); background: var(--bg);
}
main { max-width: 52rem; margin: 0 auto; padding: 1.5rem 1.25rem 4rem; }
nav.top {
  display: flex; flex-wrap: wrap; justify-content: space-between; gap: 0.5rem 1rem;
  font-size: 0.95rem; margin-bottom: 1.25rem;
}
header { display: flex; gap: 1rem; align-items: center; margin-bottom: 1rem; }
header img { width: 64px; height: 64px; flex: none; }
h1 { font-size: 1.9rem; line-height: 1.2; margin: 0; }
.subtitle { margin: 0.2rem 0 0; color: var(--muted); }
h2 { font-size: 1.35rem; margin: 2.5rem 0 0.75rem; padding-bottom: 0.3rem; border-bottom: 1px solid var(--border); }
h3 { font-size: 1.1rem; margin: 1.75rem 0 0.5rem; }
h4 { font-size: 1rem; margin: 1.25rem 0 0.4rem; }
a { color: var(--accent); }
code {
  font-family: Consolas, Menlo, monospace; font-size: 0.9em; background: var(--panel);
  border: 1px solid var(--border); border-radius: 4px; padding: 0.05em 0.3em; overflow-wrap: anywhere;
}
.note { background: var(--note); border-left: 4px solid var(--note-border); padding: 0.6rem 1rem; border-radius: 4px; margin: 1rem 0; }
.note p { margin: 0; }
.muted { color: var(--muted); }
.download { background: var(--panel); border: 1px solid var(--border); border-radius: 8px; padding: 1.25rem; margin: 1rem 0 1.5rem; }
.button {
  display: inline-block; background: var(--accent); color: var(--accent-text); text-decoration: none;
  font-weight: 600; padding: 0.6rem 1.2rem; border-radius: 6px;
}
.button:hover, .button:focus { filter: brightness(1.1); }
.download p { margin: 0.75rem 0 0; color: var(--muted); font-size: 0.95rem; }
nav.pills { display: flex; flex-wrap: wrap; gap: 0.5rem; margin: 0.5rem 0 0; }
nav.pills a {
  border: 1px solid var(--border); border-radius: 999px; padding: 0.25rem 0.9rem;
  text-decoration: none; background: var(--panel);
}
ol li, ul li { margin: 0.3rem 0; }
table { border-collapse: collapse; width: 100%; margin: 0.75rem 0; font-size: 0.95rem; }
th, td { text-align: left; vertical-align: top; border: 1px solid var(--border); padding: 0.4rem 0.6rem; }
th { background: var(--panel); }
td.num { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; }
.ok { color: var(--ok); font-weight: 600; }
.fail { color: var(--fail); font-weight: 600; }
.card { border: 1px solid var(--border); border-radius: 8px; padding: 0.75rem 1rem; margin: 1rem 0; }
.card h3, .card h4 { margin-top: 0.25rem; }
.card dl { display: grid; grid-template-columns: max-content 1fr; gap: 0.25rem 1rem; margin: 0.5rem 0 0; }
.card dt { color: var(--muted); }
.card dd { margin: 0; }
.formula { font-family: Consolas, Menlo, monospace; font-size: 0.95rem; overflow-wrap: anywhere; }
details { border: 1px solid var(--border); border-radius: 6px; padding: 0.4rem 0.8rem; margin: 0.5rem 0; }
summary { cursor: pointer; font-weight: 600; }
.words { overflow-wrap: anywhere; }
blockquote {
  margin: 0.75rem 0; padding: 0.5rem 1rem; border-left: 4px solid var(--border);
  background: var(--panel); border-radius: 4px;
}
blockquote p { margin: 0.4rem 0; }
figure { margin: 1.25rem 0; }
figure img {
  display: block; max-width: 100%; height: auto; border: 1px solid var(--border); border-radius: 6px;
}
figcaption { color: var(--muted); font-size: 0.95rem; margin-top: 0.4rem; }
pre {
  background: var(--panel); border: 1px solid var(--border); border-radius: 6px;
  padding: 0.75rem 1rem; overflow-x: auto; font-size: 0.9rem; line-height: 1.5;
}
pre code { background: none; border: 0; padding: 0; overflow-wrap: normal; }
kbd {
  font-family: inherit; font-size: 0.9em; border: 1px solid var(--border); border-bottom-width: 2px;
  border-radius: 4px; padding: 0 0.3em; background: var(--panel);
}
footer { margin-top: 3rem; padding-top: 1rem; border-top: 1px solid var(--border); color: var(--muted); font-size: 0.9rem; }
`;

export interface PageOptions {
  ui: UiLanguage;
  title: string;
  description: string;
  /** Pfad zur Wurzel der Seite („“, „../“, „../../“) für Icon und Links. */
  root: string;
  body: string;
  /** Content-Security-Policy (nur die Seite zum Prüfen); steht vor allen geladenen Ressourcen. */
  csp?: string;
  /** Zusätzliche Elemente im <head> (nur die Seite zum Prüfen: Stylesheet, Skript). */
  head?: string;
  /** Breite Seite (zwei Spalten), sonst Textbreite. */
  wide?: boolean;
}

export function page(o: PageOptions): string {
  return `<!doctype html>
<!-- Erzeugt von src/site/generate.ts beim Build – nicht von Hand ändern. -->
<html lang="${o.ui}">
  <head>
    <meta charset="utf-8" />${o.csp ? `\n    <meta http-equiv="Content-Security-Policy" content="${esc(o.csp)}" />` : ""}
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${esc(o.title)}</title>
    <meta name="description" content="${esc(o.description)}" />
    <link rel="icon" type="image/png" href="${o.root}assets/icon-32.png" />
    <style>${CSS}</style>${o.head ? `\n    ${o.head}` : ""}
  </head>
  <body>
    <main${o.wide ? ` class="wide"` : ""}>
${o.body}
    </main>
  </body>
</html>
`;
}
