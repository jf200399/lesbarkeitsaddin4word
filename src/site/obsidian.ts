/*
 * Seite zum Obsidian-Plugin (obsidian.html, en/obsidian.html) in beiden Sprachen, als
 * vertrauenswürdiges HTML. Grundlage ist die Installationsanleitung obsidian/README.md;
 * bei Änderungen beide nachziehen. Version und Mindestversion kommen aus obsidian/manifest.json.
 */

import type { UiLanguage } from "../analysis/languages/types";
import { OBSIDIAN_EXPLAINED } from "./explain";

export interface ObsidianInfo {
  /** Weg zur Wurzel der Seite („“ oder „../“). */
  root: string;
  version: string;
  minAppVersion: string;
  /** Dateiname des ZIP-Archivs unter obsidian/. */
  zipName: string;
  /** Link zur Startseite in derselben Sprache (Sprachtabelle). */
  languagesHref: string;
}

/** Ordner des Plugins im Tresor und im Download (Plugin-ID aus manifest.json). */
export const OBSIDIAN_PLUGIN_ID = "lesbarkeit";
export const OBSIDIAN_FILES = ["main.js", "manifest.json", "styles.css"] as const;

function downloads(i: ObsidianInfo, zipLabel: string, singleLabel: string): string {
  const files = OBSIDIAN_FILES.map(
    (f) =>
      `<a href="${i.root}obsidian/${OBSIDIAN_PLUGIN_ID}/${f}" download="${f}"><code>${f}</code></a>`
  ).join(" · ");
  return `<div class="download">
  <a class="button" href="${i.root}obsidian/${i.zipName}" download="${i.zipName}">${zipLabel}</a>
  <p>${singleLabel} ${files}</p>
</div>`;
}

function de(i: ObsidianInfo): string {
  return `
<p>Das Plugin „Lesbarkeit“ bringt die Analyse des Word-Add-ins nach <strong>Obsidian</strong>. Es berechnet Lesbarkeitsindizes für eine ganze Notiz oder einen markierten Abschnitt und zeigt sie in einer Seitenleiste an, mit Formel und Rohwerten zu jedem Wert. Es rechnet nach denselben Regeln wie das Word-Add-in, in denselben zwölf Sprachen (<a href="${i.languagesHref}">Sprachen und Regeln</a>).</p>
<p><strong>Alles läuft lokal.</strong> Das Plugin verschickt keine Texte und braucht keine Internetverbindung.</p>
<div class="note"><p><strong>Ein Experiment:</strong> Auch dieses Plugin ist ein Test, der zeigen soll, was mit KI geht. Die Software wurde nicht von Menschen geprüft. Einsatz auf eigene Gefahr. Das Plugin ändert keine Notizen: Die Hervorhebung langer Sätze ist nur eine Anzeige im Editor.</p></div>

<figure><img src="${i.root}screenshots/obsidian-ganze-notiz.png" alt="Obsidian mit der Seitenleiste Lesbarkeit: eine englische Notiz, Flesch Reading Ease 30,8 (schwer), Flesch-Kincaid Grade 11,7, LIX 47,8" width="1008" height="796" loading="lazy" />
<figcaption>Obsidian unter Windows: eine ganze Notiz auf Englisch. Flesch Reading Ease 30,8, Ampel schwer.</figcaption></figure>

${OBSIDIAN_EXPLAINED.de()}
<h2 id="download">Herunterladen</h2>
<p>Version ${i.version}. Voraussetzung ist Obsidian für Windows oder macOS ab Version ${i.minAppVersion}. Auf iPhone, iPad und Android läuft das Plugin derzeit nicht. Das Plugin wird je Tresor (Vault) installiert.</p>
${downloads(i, `Plugin herunterladen (ZIP, ${i.version})`, "Einzelne Dateien:")}
<p>Das Plugin besteht aus einem Ordner <code>lesbarkeit</code> mit drei Dateien:</p>
<table><thead><tr><th scope="col">Datei</th><th scope="col">Inhalt</th></tr></thead><tbody>
<tr><td><code>main.js</code></td><td>das Programm</td></tr>
<tr><td><code>manifest.json</code></td><td>Name, Version und Kennung des Plugins</td></tr>
<tr><td><code>styles.css</code></td><td>das Aussehen der Seitenleiste</td></tr>
</tbody></table>
<p>Die ZIP-Datei enthält genau diesen Ordner. Er muss <code>lesbarkeit</code> heißen, ohne Versionsnummer oder Zusätze.</p>
<nav class="pills" aria-label="Installationsanleitungen">
  <a href="#windows">Windows</a> <a href="#mac">Mac</a> <a href="#aktivieren">Aktivieren</a> <a href="#erste-schritte">Erste Schritte</a> <a href="#probleme">Probleme lösen</a>
</nav>

<h2 id="windows">Installation unter Windows</h2>
<ol>
  <li>Obsidian öffnen und den Tresor auswählen, in dem du das Plugin nutzen willst.</li>
  <li>Den Tresor-Ordner finden: Unten links auf den Tresor-Namen klicken, dann <strong>Tresore verwalten</strong> öffnen. Beim Tresor auf das Drei-Punkte-Menü und <strong>Im Explorer anzeigen</strong> klicken.</li>
  <li>Im Tresor-Ordner den Ordner <code>.obsidian</code> öffnen, darin den Ordner <code>plugins</code>. Gibt es <code>plugins</code> noch nicht, lege ihn an (Rechtsklick → <strong>Neu</strong> → <strong>Ordner</strong>).</li>
  <li>Die ZIP-Datei entpacken (Rechtsklick → <strong>Alle extrahieren …</strong>) und den Ordner <code>lesbarkeit</code> mit den drei Dateien in <code>plugins</code> kopieren.</li>
</ol>
<p>Der fertige Pfad sieht so aus:</p>
<pre><code>C:\\Users\\&lt;Name&gt;\\Documents\\&lt;Tresor&gt;\\.obsidian\\plugins\\lesbarkeit\\main.js</code></pre>
<p>Der Tresor kann auch an einem anderen Ort liegen. Wichtig ist nur der Teil ab <code>.obsidian</code>.</p>

<h2 id="mac">Installation unter macOS</h2>
<ol>
  <li>Obsidian öffnen und den Tresor auswählen, in dem du das Plugin nutzen willst.</li>
  <li>Den Tresor-Ordner finden: Unten links auf den Tresor-Namen klicken, dann <strong>Tresore verwalten</strong> öffnen. Beim Tresor auf das Drei-Punkte-Menü und <strong>Im Finder anzeigen</strong> klicken.</li>
  <li>Der Ordner <code>.obsidian</code> ist im Finder versteckt. Mit <kbd>⇧⌘.</kbd> (Cmd + Umschalt + Punkt) blendest du versteckte Ordner ein. Dieselbe Tastenkombination blendet sie wieder aus.</li>
  <li>Den Ordner <code>.obsidian</code> öffnen, darin den Ordner <code>plugins</code>. Gibt es <code>plugins</code> noch nicht, lege ihn an (<strong>Ablage</strong> → <strong>Neuer Ordner</strong>).</li>
  <li>Die ZIP-Datei per Doppelklick entpacken und den Ordner <code>lesbarkeit</code> mit den drei Dateien in <code>plugins</code> kopieren.</li>
</ol>
<p>Der fertige Pfad sieht so aus:</p>
<pre><code>/Users/&lt;Name&gt;/Documents/&lt;Tresor&gt;/.obsidian/plugins/lesbarkeit/main.js</code></pre>
<p>Alternative ohne versteckte Ordner: Im Finder <strong>Gehe zu</strong> → <strong>Gehe zum Ordner …</strong> (<kbd>⇧⌘G</kbd>) wählen und den Pfad bis <code>.obsidian/plugins</code> eintippen.</p>

<h2 id="aktivieren">Plugin aktivieren</h2>
<p>Dieser Schritt ist unter Windows und macOS gleich.</p>
<ol>
  <li>In Obsidian die <strong>Einstellungen</strong> öffnen (Zahnrad unten links).</li>
  <li>Links <strong>Community-Plugins</strong> wählen.</li>
  <li>Falls Community-Plugins noch ausgeschaltet sind: <strong>Community-Plugins aktivieren</strong> klicken. Obsidian weist darauf hin, dass Plugins von Dritten Zugriff auf den Tresor haben. Das ist der übliche Hinweis bei jedem Plugin, das nicht von Obsidian selbst stammt.</li>
  <li>Unter <strong>Installierte Plugins</strong> auf das Symbol zum Neuladen klicken. Danach erscheint <strong>Lesbarkeit</strong> in der Liste.</li>
  <li>Den Schalter neben <strong>Lesbarkeit</strong> einschalten.</li>
</ol>
<p>Ist Obsidian während des Kopierens geöffnet und das Plugin taucht nicht auf, Obsidian einmal schließen und neu starten.</p>

<h2 id="erste-schritte">Erste Schritte</h2>
<ol>
  <li>Die Seitenleiste öffnen: über das Lesbarkeit-Symbol in der linken Leiste oder über die Befehlspalette (<kbd>Strg + P</kbd> unter Windows, <kbd>⌘P</kbd> auf dem Mac) und dort „Lesbarkeit“ eintippen.</li>
  <li>Eine Notiz öffnen.</li>
  <li>In der Seitenleiste den Bereich wählen: <strong>Markierung</strong> oder <strong>Ganze Notiz</strong>. Ist nichts markiert, wird die ganze Notiz analysiert.</li>
  <li>Unter <strong>Sprache des Textes</strong> die Sprache der Notiz einstellen. Die Sprache wird nicht automatisch erkannt, und eine falsche Einstellung verfälscht die Werte.</li>
  <li>Auf <strong>Analysieren</strong> klicken.</li>
</ol>
<p>Die Seitenleiste zeigt dann die Indizes mit Einordnung und Ampel (leicht, mittel, schwer) sowie die Rohwerte. Die Option <strong>Überschriften, Listen und Tabellen ausschließen</strong> lässt nur den Fließtext zählen.</p>
<p>Darunter zeigt die Seitenleiste, wo etwas auffällt:</p>
<ul>
  <li><strong>Wo fällt etwas auf?</strong> listet die längsten Sätze und die häufigsten langen Wörter.</li>
  <li><strong>Stil-Hinweise</strong> zeigen Nominalstil, Füllwörter und Passiv-Verdacht, jeweils aufklappbar mit Fundstellen.</li>
</ul>
<p>Ein Klick auf einen Eintrag springt zur Stelle in der Notiz und markiert sie. Bei Wörtern springt jeder weitere Klick zur nächsten Fundstelle. Wurde die Notiz seit der Analyse geändert, bittet die Seitenleiste um eine neue Analyse.</p>
<p>Unter <strong>Lange Sätze hervorheben</strong> lassen sich alle Sätze ab einer Wortzahl (Standard 25) in der Notiz farbig hinterlegen. Das ist nur eine Anzeige im Editor; die Notiz selbst wird nicht verändert. <strong>Hervorhebung entfernen</strong> nimmt sie wieder weg.</p>
<p>Die Indizes messen nur Satz- und Wortlänge. Bei Texten unter 100 Wörtern sind sie wenig aussagekräftig; die Seitenleiste weist dann darauf hin.</p>

<h2 id="aktualisieren">Aktualisieren und Entfernen</h2>
<p><strong>Neue Version installieren:</strong></p>
<ol>
  <li>Obsidian schließen.</li>
  <li>Im Ordner <code>.obsidian/plugins/lesbarkeit</code> die Dateien <code>main.js</code>, <code>manifest.json</code> und <code>styles.css</code> durch die neuen ersetzen.</li>
  <li>Eine Datei <code>data.json</code> in diesem Ordner stehen lassen. Sie enthält deine Einstellungen und die je Notiz gewählte Sprache.</li>
  <li>Obsidian wieder starten.</li>
</ol>
<p>Anders als das Word-Add-in aktualisiert sich das Plugin nicht von selbst. Die aktuelle Version steht immer auf dieser Seite.</p>
<p><strong>Plugin entfernen:</strong> In <strong>Einstellungen → Community-Plugins</strong> beim Plugin <strong>Lesbarkeit</strong> auf <strong>Deinstallieren</strong> klicken. Alternativ das Plugin ausschalten und den Ordner <code>lesbarkeit</code> löschen. Deine Notizen bleiben dabei unverändert.</p>

<h2 id="probleme">Probleme lösen</h2>
<table><thead><tr><th scope="col">Problem</th><th scope="col">Lösung</th></tr></thead><tbody>
<tr><td>Lesbarkeit fehlt in der Plugin-Liste</td><td>Prüfen, ob die drei Dateien direkt in <code>plugins/lesbarkeit</code> liegen und nicht in einem weiteren Unterordner (z. B. <code>plugins/lesbarkeit/lesbarkeit</code>). Dann Obsidian neu starten.</td></tr>
<tr><td>Ordner <code>.obsidian</code> nicht zu sehen (Mac)</td><td>Im Finder <kbd>⇧⌘.</kbd> drücken oder über <strong>Gehe zum Ordner</strong> gehen.</td></tr>
<tr><td>Plugin lässt sich nicht einschalten</td><td>Obsidian auf die neueste Version aktualisieren (mindestens ${i.minAppVersion}).</td></tr>
<tr><td>Lesbarkeit-Symbol fehlt in der linken Leiste</td><td>Die Leiste ist ausgeblendet: unter <strong>Einstellungen → Darstellung</strong> die Menüleiste (Ribbon) einblenden. Oder die Seitenleiste über die Befehlspalette öffnen (<kbd>Strg + P</kbd> bzw. <kbd>⌘P</kbd>, dann „Lesbarkeit: Seitenleiste öffnen“).</td></tr>
<tr><td>Befehle oder Aussehen entsprechen nicht der neuen Version</td><td>Obsidian ganz schließen und neu starten.</td></tr>
<tr><td>Plugin nur in einem Tresor sichtbar</td><td>Plugins gelten je Tresor. Für jeden weiteren Tresor den Ordner <code>lesbarkeit</code> dort ebenfalls nach <code>.obsidian/plugins</code> kopieren.</td></tr>
<tr><td>Werte wirken unplausibel</td><td>Prüfen, ob unter <strong>Sprache des Textes</strong> die richtige Sprache eingestellt ist.</td></tr>
</tbody></table>
`;
}

function en(i: ObsidianInfo): string {
  return `
<p>The “Lesbarkeit” plugin brings the analysis of the Word add-in to <strong>Obsidian</strong>. It computes readability indices for a whole note or a selected passage and shows them in a sidebar, with the formula and raw values for each figure. It uses the same rules as the Word add-in, in the same twelve languages (<a href="${i.languagesHref}">languages and rules</a>).</p>
<p><strong>Everything runs locally.</strong> The plugin sends no text anywhere and needs no internet connection.</p>
<div class="note"><p><strong>An experiment:</strong> this plugin, too, is a test meant to show what is possible with AI. The software has not been reviewed by humans. Use at your own risk. The plugin does not change notes: highlighting long sentences is only a display in the editor.</p></div>

<figure><img src="${i.root}screenshots/obsidian-ganze-notiz.png" alt="Obsidian with the Lesbarkeit sidebar: an English note, Flesch Reading Ease 30.8 (hard), Flesch-Kincaid Grade 11.7, LIX 47.8" width="1008" height="796" loading="lazy" />
<figcaption>Obsidian on Windows: a whole note in English (German interface). Flesch Reading Ease 30.8, traffic light hard.</figcaption></figure>

${OBSIDIAN_EXPLAINED.en()}
<h2 id="download">Download</h2>
<p>Version ${i.version}. You need Obsidian for Windows or macOS, version ${i.minAppVersion} or later. The plugin does not currently run on iPhone, iPad or Android. It is installed per vault.</p>
${downloads(i, `Download plugin (ZIP, ${i.version})`, "Single files:")}
<p>The plugin consists of a folder <code>lesbarkeit</code> with three files:</p>
<table><thead><tr><th scope="col">File</th><th scope="col">Content</th></tr></thead><tbody>
<tr><td><code>main.js</code></td><td>the program</td></tr>
<tr><td><code>manifest.json</code></td><td>name, version and ID of the plugin</td></tr>
<tr><td><code>styles.css</code></td><td>the look of the sidebar</td></tr>
</tbody></table>
<p>The ZIP file contains exactly this folder. It must be called <code>lesbarkeit</code>, without a version number or anything added.</p>
<nav class="pills" aria-label="Installation guides">
  <a href="#windows">Windows</a> <a href="#mac">Mac</a> <a href="#enable">Enable</a> <a href="#getting-started">Getting started</a> <a href="#troubleshooting">Troubleshooting</a>
</nav>

<h2 id="windows">Installation on Windows</h2>
<ol>
  <li>Open Obsidian and choose the vault in which you want to use the plugin.</li>
  <li>Find the vault folder: click the vault name at the bottom left, then open <strong>Manage vaults</strong>. Click the three-dot menu next to the vault and <strong>Reveal in Explorer</strong>.</li>
  <li>In the vault folder open the folder <code>.obsidian</code>, and in it the folder <code>plugins</code>. If <code>plugins</code> does not exist yet, create it (right-click → <strong>New</strong> → <strong>Folder</strong>).</li>
  <li>Unpack the ZIP file (right-click → <strong>Extract All …</strong>) and copy the folder <code>lesbarkeit</code> with the three files into <code>plugins</code>.</li>
</ol>
<p>The finished path looks like this:</p>
<pre><code>C:\\Users\\&lt;name&gt;\\Documents\\&lt;vault&gt;\\.obsidian\\plugins\\lesbarkeit\\main.js</code></pre>
<p>The vault can be somewhere else, too. Only the part from <code>.obsidian</code> on matters.</p>

<h2 id="mac">Installation on macOS</h2>
<ol>
  <li>Open Obsidian and choose the vault in which you want to use the plugin.</li>
  <li>Find the vault folder: click the vault name at the bottom left, then open <strong>Manage vaults</strong>. Click the three-dot menu next to the vault and <strong>Reveal in Finder</strong>.</li>
  <li>The folder <code>.obsidian</code> is hidden in the Finder. <kbd>⇧⌘.</kbd> (Cmd + Shift + period) shows hidden folders; the same shortcut hides them again.</li>
  <li>Open the folder <code>.obsidian</code>, and in it the folder <code>plugins</code>. If <code>plugins</code> does not exist yet, create it (<strong>File</strong> → <strong>New Folder</strong>).</li>
  <li>Double-click the ZIP file to unpack it and copy the folder <code>lesbarkeit</code> with the three files into <code>plugins</code>.</li>
</ol>
<p>The finished path looks like this:</p>
<pre><code>/Users/&lt;name&gt;/Documents/&lt;vault&gt;/.obsidian/plugins/lesbarkeit/main.js</code></pre>
<p>Alternative without hidden folders: in the Finder choose <strong>Go</strong> → <strong>Go to Folder …</strong> (<kbd>⇧⌘G</kbd>) and type the path up to <code>.obsidian/plugins</code>.</p>

<h2 id="enable">Enable the plugin</h2>
<p>This step is the same on Windows and macOS.</p>
<ol>
  <li>In Obsidian open <strong>Settings</strong> (gear icon at the bottom left).</li>
  <li>Choose <strong>Community plugins</strong> on the left.</li>
  <li>If community plugins are still turned off: click <strong>Turn on community plugins</strong>. Obsidian points out that third-party plugins have access to the vault. This is the usual notice for any plugin that does not come from Obsidian itself.</li>
  <li>Under <strong>Installed plugins</strong> click the reload icon. <strong>Lesbarkeit</strong> then appears in the list.</li>
  <li>Turn on the switch next to <strong>Lesbarkeit</strong>.</li>
</ol>
<p>If Obsidian was open while you copied the files and the plugin does not appear, close Obsidian once and start it again.</p>

<h2 id="getting-started">Getting started</h2>
<ol>
  <li>Open the sidebar: with the Lesbarkeit icon in the left ribbon, or with the command palette (<kbd>Ctrl + P</kbd> on Windows, <kbd>⌘P</kbd> on a Mac) by typing “Lesbarkeit”.</li>
  <li>Open a note.</li>
  <li>In the sidebar choose the scope: the selection or the whole note. If nothing is selected, the whole note is analyzed.</li>
  <li>Set the language of the note. The language is not detected automatically, and a wrong setting distorts the values.</li>
  <li>Click the analyze button.</li>
</ol>
<p>The sidebar then shows the indices with rating and traffic light (easy, medium, hard) and the raw values. An option excludes headings, lists and tables so that only running text counts.</p>
<p>Below that the sidebar shows what stands out: the longest sentences, the most frequent long words, and style hints (nominal style, filler words, possible passive), each expandable with the passages found. A click on an entry jumps to the passage in the note and selects it; for words, each further click jumps to the next occurrence. If the note was changed since the analysis, the sidebar asks for a new analysis.</p>
<p>The sidebar can also highlight all sentences from a given word count (default 25) in the note. This is only a display in the editor; the note itself is not changed, and the highlighting can be removed again.</p>
<p>The indices measure only sentence and word length. For texts under 100 words they are not very meaningful; the sidebar points this out.</p>

<h2 id="update">Update and remove</h2>
<p><strong>Installing a new version:</strong></p>
<ol>
  <li>Close Obsidian.</li>
  <li>In the folder <code>.obsidian/plugins/lesbarkeit</code> replace the files <code>main.js</code>, <code>manifest.json</code> and <code>styles.css</code> with the new ones.</li>
  <li>Leave a file <code>data.json</code> in that folder. It contains your settings and the language chosen for each note.</li>
  <li>Start Obsidian again.</li>
</ol>
<p>Unlike the Word add-in, the plugin does not update itself. The current version is always on this page.</p>
<p><strong>Removing the plugin:</strong> in <strong>Settings → Community plugins</strong> click <strong>Uninstall</strong> next to <strong>Lesbarkeit</strong>. Or turn the plugin off and delete the folder <code>lesbarkeit</code>. Your notes remain unchanged.</p>

<h2 id="troubleshooting">Troubleshooting</h2>
<table><thead><tr><th scope="col">Problem</th><th scope="col">Solution</th></tr></thead><tbody>
<tr><td>Lesbarkeit is missing from the plugin list</td><td>Check that the three files are directly in <code>plugins/lesbarkeit</code> and not in another subfolder (e.g. <code>plugins/lesbarkeit/lesbarkeit</code>). Then restart Obsidian.</td></tr>
<tr><td>Folder <code>.obsidian</code> not visible (Mac)</td><td>Press <kbd>⇧⌘.</kbd> in the Finder or use <strong>Go to Folder</strong>.</td></tr>
<tr><td>The plugin cannot be turned on</td><td>Update Obsidian to the latest version (at least ${i.minAppVersion}).</td></tr>
<tr><td>The Lesbarkeit icon is missing from the left ribbon</td><td>The ribbon is hidden: show it under <strong>Settings → Appearance</strong>. Or open the sidebar with the command palette (<kbd>Ctrl + P</kbd> or <kbd>⌘P</kbd>, then “Lesbarkeit”).</td></tr>
<tr><td>Commands or look do not match the new version</td><td>Close Obsidian completely and start it again.</td></tr>
<tr><td>Plugin visible in one vault only</td><td>Plugins apply per vault. For each further vault copy the folder <code>lesbarkeit</code> into its <code>.obsidian/plugins</code> as well.</td></tr>
<tr><td>Values look implausible</td><td>Check that the right language of the text is set.</td></tr>
</tbody></table>
`;
}

export const OBSIDIAN_BODY: Record<UiLanguage, (info: ObsidianInfo) => string> = { de, en };
